import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import {
  ApplicationDeclineReasonEnum,
  ApplicationReviewStatusEnum,
  ApplicationStatusEnum,
  FlaggedSetStatusEnum,
  ListingsStatusEnum,
  LotteryStatusEnum,
  Prisma,
  RuleEnum,
} from '@prisma/client';
import request from 'supertest';
import cookieParser from 'cookie-parser';
import { randomUUID } from 'crypto';
import { AppModule } from '../../src/modules/app.module';
import { PrismaService } from '../../src/services/prisma.service';
import { EmailService } from '../../src/services/email.service';
import { applicationFactory } from '../../prisma/seed-helpers/application-factory';
import { jurisdictionFactory } from '../../prisma/seed-helpers/jurisdiction-factory';
import { listingFactory } from '../../prisma/seed-helpers/listing-factory';
import { reservedCommunityTypeFactoryAll } from '../../prisma/seed-helpers/reserved-community-type-factory';
import { userFactory } from '../../prisma/seed-helpers/user-factory';
import { Login } from '../../src/dtos/auth/login.dto';
import { waitForMockCall } from './permission-tests/helpers';
import { WAITLIST_JOB_STALE_AFTER_MS } from '../../src/services/automated-waitlist.service';

describe('Automated Waitlist Controller Tests', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let cookies = '';
  let jurisdictionId: string;
  let adminEmail: string;

  const testEmailService = {
    automatedWaitlistComplete: jest.fn(),
    automatedWaitlistBulkUpdateComplete: jest.fn(),
    automatedWaitlistBulkUpdateFailed: jest.fn(),
  };

  const accessibilityNeed = {
    create: {
      mobility: true,
      vision: false,
      hearing: false,
      hearingAndVision: false,
      other: false,
    },
  };

  const createListing = async (
    lotteryStatus: LotteryStatusEnum | null = LotteryStatusEnum.ran,
  ): Promise<string> => {
    const listing = await prisma.listings.create({
      data: {
        ...(await listingFactory(jurisdictionId, prisma, {
          status: ListingsStatusEnum.closed,
        })),
        lotteryStatus,
        lotteryLastRunAt: lotteryStatus ? new Date() : null,
      },
    });
    return listing.id;
  };

  const createApplication = async (
    listingId: string,
    options: {
      rank?: number;
      overrides?: Partial<Prisma.ApplicationsCreateInput>;
    } = {},
  ): Promise<string> => {
    const application = await prisma.applications.create({
      data: {
        ...(await applicationFactory({ listingId })),
        ...options.overrides,
      },
    });
    if (options.rank !== undefined) {
      await prisma.applicationLotteryPositions.create({
        data: {
          listingId,
          applicationId: application.id,
          ordinal: options.rank,
        },
      });
    }
    return application.id;
  };

  const createFlaggedSet = async (
    listingId: string,
    applicationId: string,
    status: FlaggedSetStatusEnum,
  ) =>
    prisma.applicationFlaggedSet.create({
      data: {
        listings: { connect: { id: listingId } },
        rule: RuleEnum.nameAndDOB,
        ruleKey: `automated-waitlist-${randomUUID()}`,
        status,
        applications: { connect: [{ id: applicationId }] },
      },
    });

  const waitlist = (body: Record<string, unknown>) =>
    request(app.getHttpServer())
      .put('/automatedWaitlist/waitlistApplications')
      .set({ passkey: process.env.API_PASS_KEY || '' })
      .set('Cookie', cookies)
      .send(body);

  const waitForJobFlagCleared = async (listingId: string) => {
    const startedAt = Date.now();
    for (;;) {
      const listing = await prisma.listings.findUnique({
        select: { waitlistJobStartedAt: true },
        where: { id: listingId },
      });
      if (listing.waitlistJobStartedAt === null) return;
      if (Date.now() - startedAt > 4_000) {
        throw new Error('The waitlist job flag was not cleared within 4000ms');
      }
      await new Promise((resolve) => setTimeout(resolve, 50));
    }
  };

  const loadWaitlistFields = async (listingId: string) => {
    const applications = await prisma.applications.findMany({
      select: {
        id: true,
        status: true,
        conventionalUnitWaitlistNumber: true,
        accessibleUnitWaitlistNumber: true,
      },
      where: { listingId },
    });
    return new Map(applications.map((a) => [a.id, a]));
  };

  const bulkUpdate = (body: Record<string, unknown>) =>
    request(app.getHttpServer())
      .put('/automatedWaitlist/bulkUpdateStatus')
      .set({ passkey: process.env.API_PASS_KEY || '' })
      .set('Cookie', cookies)
      .send(body);

  const loadBulkFields = async (listingId: string) => {
    const applications = await prisma.applications.findMany({
      select: {
        id: true,
        status: true,
        conventionalUnitWaitlistNumber: true,
        accessibleUnitWaitlistNumber: true,
        applicationDeclineReason: true,
        applicationDeclineReasonAdditionalDetails: true,
      },
      where: { listingId },
    });
    return new Map(applications.map((a) => [a.id, a]));
  };

  const snapshotCount = (id: string) =>
    prisma.applicationSnapshot.count({ where: { originalId: id } });

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(EmailService)
      .useValue(testEmailService)
      .compile();

    app = moduleFixture.createNestApplication();
    prisma = moduleFixture.get<PrismaService>(PrismaService);
    app.use(cookieParser());
    await app.init();

    const jurisdiction = await prisma.jurisdictions.create({
      data: jurisdictionFactory(`automated waitlist ${randomUUID()}`),
    });
    jurisdictionId = jurisdiction.id;
    await reservedCommunityTypeFactoryAll(jurisdictionId, prisma);

    const storedUser = await prisma.userAccounts.create({
      data: await userFactory({
        roles: { isAdmin: true },
        mfaEnabled: false,
        confirmedAt: new Date(),
      }),
    });
    adminEmail = storedUser.email;
    const resLogIn = await request(app.getHttpServer())
      .post('/auth/login')
      .set({ passkey: process.env.API_PASS_KEY || '' })
      .send({ email: storedUser.email, password: 'Abcdef12345!' } as Login)
      .expect(201);
    cookies = resLogIn.headers['set-cookie'];
  });

  beforeEach(() => {
    testEmailService.automatedWaitlistComplete.mockClear();
    testEmailService.automatedWaitlistBulkUpdateComplete.mockClear();
    testEmailService.automatedWaitlistBulkUpdateFailed.mockClear();
  });

  afterAll(async () => {
    await prisma.$disconnect();
    await app.close();
  });

  describe('test waitlistApplications endpoint', () => {
    it('should move eligible submitted applications to the waitlist', async () => {
      const listingId = await createListing();
      const holder = await createApplication(listingId, {
        rank: 5,
        overrides: {
          status: ApplicationStatusEnum.waitlist,
          conventionalUnitWaitlistNumber: 1,
          accessibleUnitWaitlistNumber: 1,
          accessibility: accessibilityNeed,
        },
      });
      const declined = await createApplication(listingId, {
        rank: 10,
        overrides: { status: ApplicationStatusEnum.declined },
      });
      // One application per duplicate signal, so each check is exercised on its own
      const markedDuplicate = await createApplication(listingId, {
        rank: 15,
        overrides: { markedAsDuplicate: true },
      });
      const reviewedDuplicate = await createApplication(listingId, {
        rank: 16,
        overrides: { reviewStatus: ApplicationReviewStatusEnum.duplicate },
      });
      const noNeed = await createApplication(listingId, { rank: 20 });
      const flagged = await createApplication(listingId, { rank: 30 });
      await createFlaggedSet(listingId, flagged, FlaggedSetStatusEnum.flagged);
      const needA = await createApplication(listingId, {
        rank: 40,
        overrides: { accessibility: accessibilityNeed },
      });
      const resolvedFlag = await createApplication(listingId, { rank: 50 });
      await createFlaggedSet(
        listingId,
        resolvedFlag,
        FlaggedSetStatusEnum.resolved,
      );
      const needB = await createApplication(listingId, {
        rank: 100,
        overrides: { accessibility: accessibilityNeed },
      });
      const unranked = await createApplication(listingId);

      const positionsBefore = await prisma.applicationLotteryPositions.findMany(
        {
          select: { applicationId: true, ordinal: true },
          where: { listingId },
          orderBy: { ordinal: 'asc' },
        },
      );

      const res = await waitlist({ listingId }).expect(200);
      expect(res.body).toEqual({ success: true });

      await waitForMockCall(testEmailService.automatedWaitlistComplete);
      expect(testEmailService.automatedWaitlistComplete).toHaveBeenCalledWith(
        expect.objectContaining({ email: adminEmail }),
        { id: jurisdictionId },
        expect.any(String),
        4,
      );

      const fields = await loadWaitlistFields(listingId);
      const waitlisted = (cuwl: number, auwl: number | null) => ({
        status: ApplicationStatusEnum.waitlist,
        conventionalUnitWaitlistNumber: cuwl,
        accessibleUnitWaitlistNumber: auwl,
      });
      expect(fields.get(noNeed)).toMatchObject(waitlisted(2, null));
      expect(fields.get(needA)).toMatchObject(waitlisted(3, 2));
      expect(fields.get(resolvedFlag)).toMatchObject(waitlisted(4, null));
      expect(fields.get(needB)).toMatchObject(waitlisted(5, 3));
      expect(fields.get(holder)).toMatchObject(waitlisted(1, 1));

      const untouched = (status: ApplicationStatusEnum) => ({
        status,
        conventionalUnitWaitlistNumber: null,
        accessibleUnitWaitlistNumber: null,
      });
      expect(fields.get(declined)).toMatchObject(
        untouched(ApplicationStatusEnum.declined),
      );
      for (const id of [
        markedDuplicate,
        reviewedDuplicate,
        flagged,
        unranked,
      ]) {
        expect(fields.get(id)).toMatchObject(
          untouched(ApplicationStatusEnum.submitted),
        );
      }

      const positionsAfter = await prisma.applicationLotteryPositions.findMany({
        select: { applicationId: true, ordinal: true },
        where: { listingId },
        orderBy: { ordinal: 'asc' },
      });
      expect(positionsAfter).toEqual(positionsBefore);

      for (const id of [noNeed, needA, resolvedFlag, needB]) {
        expect(
          await prisma.applicationSnapshot.count({ where: { originalId: id } }),
        ).toBe(1);
      }
      for (const id of [
        holder,
        declined,
        markedDuplicate,
        reviewedDuplicate,
        flagged,
        unranked,
      ]) {
        expect(
          await prisma.applicationSnapshot.count({ where: { originalId: id } }),
        ).toBe(0);
      }
    });

    it('should change only the requested applications when applicationIds is given', async () => {
      const listingId = await createListing();
      const first = await createApplication(listingId, { rank: 1 });
      const second = await createApplication(listingId, { rank: 2 });
      const third = await createApplication(listingId, { rank: 3 });

      await waitlist({
        listingId,
        applicationIds: [second, randomUUID()],
      }).expect(200);
      await waitForMockCall(testEmailService.automatedWaitlistComplete);

      const fields = await loadWaitlistFields(listingId);
      expect(fields.get(second)).toMatchObject({
        status: ApplicationStatusEnum.waitlist,
        conventionalUnitWaitlistNumber: 1,
        accessibleUnitWaitlistNumber: null,
      });
      for (const id of [first, third]) {
        expect(fields.get(id)).toMatchObject({
          status: ApplicationStatusEnum.submitted,
          conventionalUnitWaitlistNumber: null,
        });
      }
      expect(testEmailService.automatedWaitlistComplete.mock.calls[0][3]).toBe(
        1,
      );
    });

    it('should clear the job flag once the job finishes', async () => {
      const listingId = await createListing();
      await createApplication(listingId, { rank: 1 });

      await waitlist({ listingId }).expect(200);
      await waitForMockCall(testEmailService.automatedWaitlistComplete);

      await waitForJobFlagCleared(listingId);
    });

    it('should return 409 and change nothing while another job holds the listing', async () => {
      const listingId = await createListing();
      const applicationId = await createApplication(listingId, { rank: 1 });
      const heldSince = new Date();
      await prisma.listings.update({
        where: { id: listingId },
        data: { waitlistJobStartedAt: heldSince },
      });

      const res = await waitlist({ listingId }).expect(409);
      expect(res.body.message).toEqual(
        'An automated waitlist job is already running for this listing',
      );

      const fields = await loadWaitlistFields(listingId);
      expect(fields.get(applicationId).status).toBe(
        ApplicationStatusEnum.submitted,
      );
      const listing = await prisma.listings.findUnique({
        select: { waitlistJobStartedAt: true },
        where: { id: listingId },
      });
      expect(listing.waitlistJobStartedAt).toEqual(heldSince);
    });

    it('should take over a stale job flag', async () => {
      const listingId = await createListing();
      const applicationId = await createApplication(listingId, { rank: 1 });
      await prisma.listings.update({
        where: { id: listingId },
        data: {
          waitlistJobStartedAt: new Date(
            Date.now() - WAITLIST_JOB_STALE_AFTER_MS - 60_000,
          ),
        },
      });

      await waitlist({ listingId }).expect(200);
      await waitForMockCall(testEmailService.automatedWaitlistComplete);
      await waitForJobFlagCleared(listingId);

      const fields = await loadWaitlistFields(listingId);
      expect(fields.get(applicationId).status).toBe(
        ApplicationStatusEnum.waitlist,
      );
    });

    it('should return 400 when the lottery has not been run', async () => {
      const listingId = await createListing(null);
      await createApplication(listingId);

      const res = await waitlist({ listingId }).expect(400);
      expect(res.body.message).toEqual(
        'Lottery has not been run for this listing',
      );
    });

    it('should return 400 when the last lottery run errored', async () => {
      const listingId = await createListing(LotteryStatusEnum.errored);
      await createApplication(listingId, { rank: 1 });

      const res = await waitlist({ listingId }).expect(400);
      expect(res.body.message).toEqual(
        'Lottery has not been run for this listing',
      );
    });

    it('should return 400 for an empty applicationIds array', async () => {
      const listingId = await createListing();
      await createApplication(listingId, { rank: 1 });

      await waitlist({ listingId, applicationIds: [] }).expect(400);
    });

    it('should return 400 when listingId is missing', async () => {
      await waitlist({}).expect(400);
    });

    it('should return 404 for an unknown listing', async () => {
      await waitlist({ listingId: randomUUID() }).expect(404);
    });
  });

  describe('test bulkUpdateStatus endpoint', () => {
    const waitlisted = (cuwl: number | null, auwl: number | null) => ({
      status: ApplicationStatusEnum.waitlist,
      conventionalUnitWaitlistNumber: cuwl,
      accessibleUnitWaitlistNumber: auwl,
    });

    it('should decline a holder, shift the holders after it, and restore it on reinstatement', async () => {
      const listingId = await createListing();
      const holderA = await createApplication(listingId, {
        rank: 1,
        overrides: {
          ...waitlisted(1, 1),
          accessibility: accessibilityNeed,
        },
      });
      const holderB = await createApplication(listingId, {
        rank: 5,
        overrides: waitlisted(2, null),
      });
      const holderC = await createApplication(listingId, {
        rank: 9,
        overrides: {
          ...waitlisted(3, 2),
          accessibility: accessibilityNeed,
        },
      });
      const unrankedD = await createApplication(listingId, {
        overrides: {
          ...waitlisted(4, null),
          submissionDate: new Date('2026-06-01T00:00:00Z'),
        },
      });
      const duplicate = await createApplication(listingId, {
        rank: 20,
        overrides: { markedAsDuplicate: true },
      });
      const flagged = await createApplication(listingId, { rank: 21 });
      await createFlaggedSet(listingId, flagged, FlaggedSetStatusEnum.flagged);

      const res = await bulkUpdate({
        listingId,
        status: ApplicationStatusEnum.waitlistDeclined,
        applications: [
          {
            id: holderA,
            applicationDeclineReason:
              ApplicationDeclineReasonEnum.applicantDeclinedUnit,
            applicationDeclineReasonAdditionalDetails: 'moved away',
          },
          { id: duplicate },
          { id: flagged },
        ],
      }).expect(200);
      expect(res.body).toEqual({ success: true });

      await waitForMockCall(
        testEmailService.automatedWaitlistBulkUpdateComplete,
      );
      expect(
        testEmailService.automatedWaitlistBulkUpdateComplete,
      ).toHaveBeenCalledWith(
        expect.objectContaining({ email: adminEmail }),
        { id: jurisdictionId },
        expect.any(String),
        { updatedCount: 1, skippedCount: 2 },
      );

      let fields = await loadBulkFields(listingId);
      expect(fields.get(holderA)).toMatchObject({
        status: ApplicationStatusEnum.waitlistDeclined,
        conventionalUnitWaitlistNumber: null,
        accessibleUnitWaitlistNumber: null,
        applicationDeclineReason:
          ApplicationDeclineReasonEnum.applicantDeclinedUnit,
        applicationDeclineReasonAdditionalDetails: 'moved away',
      });
      expect(fields.get(holderB)).toMatchObject(waitlisted(1, null));
      expect(fields.get(holderC)).toMatchObject(waitlisted(2, 1));
      expect(fields.get(unrankedD)).toMatchObject(waitlisted(3, null));
      expect(fields.get(duplicate)).toMatchObject({
        status: ApplicationStatusEnum.submitted,
      });
      expect(fields.get(flagged)).toMatchObject({
        status: ApplicationStatusEnum.submitted,
      });

      for (const id of [holderA, holderB, holderC, unrankedD]) {
        expect(await snapshotCount(id)).toBe(1);
      }
      for (const id of [duplicate, flagged]) {
        expect(await snapshotCount(id)).toBe(0);
      }

      testEmailService.automatedWaitlistBulkUpdateComplete.mockClear();
      await bulkUpdate({
        listingId,
        status: ApplicationStatusEnum.waitlist,
        applications: [{ id: holderA }],
      }).expect(200);
      await waitForMockCall(
        testEmailService.automatedWaitlistBulkUpdateComplete,
      );

      fields = await loadBulkFields(listingId);
      expect(fields.get(holderA)).toMatchObject({
        ...waitlisted(1, 1),
        applicationDeclineReason: null,
        applicationDeclineReasonAdditionalDetails: null,
      });
      expect(fields.get(holderB)).toMatchObject(waitlisted(2, null));
      expect(fields.get(holderC)).toMatchObject(waitlisted(3, 2));
      expect(fields.get(unrankedD)).toMatchObject(waitlisted(4, null));
    });

    it('should waitlist submitted applications on an AUWL-only listing without a CUWL for new ones', async () => {
      const listingId = await createListing();
      await prisma.listings.update({
        where: { id: listingId },
        data: { accessibleUnitWaitlistOnly: true },
      });
      const holder = await createApplication(listingId, {
        rank: 1,
        overrides: {
          ...waitlisted(1, 1),
          accessibility: accessibilityNeed,
        },
      });
      const rankedSubmitted = await createApplication(listingId, {
        rank: 5,
        overrides: { accessibility: accessibilityNeed },
      });
      const newApplication = await createApplication(listingId, {
        overrides: {
          accessibility: accessibilityNeed,
          submissionDate: new Date('2026-06-01T00:00:00Z'),
        },
      });

      await bulkUpdate({
        listingId,
        status: ApplicationStatusEnum.waitlist,
        applications: [{ id: rankedSubmitted }, { id: newApplication }],
      }).expect(200);
      await waitForMockCall(
        testEmailService.automatedWaitlistBulkUpdateComplete,
      );

      const fields = await loadBulkFields(listingId);
      expect(fields.get(holder)).toMatchObject(waitlisted(1, 1));
      expect(fields.get(rankedSubmitted)).toMatchObject(waitlisted(2, 2));
      expect(fields.get(newApplication)).toMatchObject(waitlisted(null, 3));
      expect(
        testEmailService.automatedWaitlistBulkUpdateComplete.mock.calls[0][3],
      ).toEqual({ updatedCount: 2, skippedCount: 0 });
    });

    it('should return 400 for an empty applications array', async () => {
      const listingId = await createListing();

      await bulkUpdate({
        listingId,
        status: ApplicationStatusEnum.declined,
        applications: [],
      }).expect(400);
    });

    it('should return 400 for an invalid status', async () => {
      const listingId = await createListing();
      const applicationId = await createApplication(listingId, { rank: 1 });

      await bulkUpdate({
        listingId,
        status: 'notAStatus',
        applications: [{ id: applicationId }],
      }).expect(400);
    });

    it('should return 404 for an unknown listing', async () => {
      await bulkUpdate({
        listingId: randomUUID(),
        status: ApplicationStatusEnum.declined,
        applications: [{ id: randomUUID() }],
      }).expect(404);
    });
  });
});
