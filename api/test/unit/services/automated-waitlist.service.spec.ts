import {
  BadRequestException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import {
  ApplicationDeclineReasonEnum,
  ApplicationReviewStatusEnum,
  ApplicationStatusEnum,
  FlaggedSetStatusEnum,
  LotteryStatusEnum,
} from '@prisma/client';
import { randomUUID } from 'crypto';
import { User } from '../../../src/dtos/users/user.dto';
import { AutomatedWaitlistBulkUpdateDTO } from '../../../src/dtos/applications/automated-waitlist-bulk-update.dto';
import { permissionActions } from '../../../src/enums/permissions/permission-actions-enum';
import {
  applyWaitlistMoves,
  assignWaitlistPositions,
  AutomatedWaitlistService,
  BulkWaitlistApplication,
  selectAffectedApplications,
  WaitlistApplicationRow,
  WaitlistCandidate,
  WaitlistHolder,
} from '../../../src/services/automated-waitlist.service';
import { EmailService } from '../../../src/services/email.service';
import { PermissionService } from '../../../src/services/permission.service';
import { PrismaService } from '../../../src/services/prisma.service';
import { SnapshotCreateService } from '../../../src/services/snapshot-create.service';

const candidate = (
  id: string,
  rank: number,
  hasAccessibilityNeed = false,
): WaitlistCandidate => ({ id, rank, hasAccessibilityNeed });

const holder = (
  id: string,
  rank: number,
  cuwl: number | null,
  auwl: number | null = null,
): WaitlistHolder => ({ id, rank, cuwl, auwl });

const row = (
  overrides: Partial<WaitlistApplicationRow> & { rank?: number | null } = {},
): WaitlistApplicationRow => {
  const { rank = 1, ...rest } = overrides;
  return {
    id: randomUUID(),
    status: ApplicationStatusEnum.submitted,
    conventionalUnitWaitlistNumber: null,
    accessibleUnitWaitlistNumber: null,
    markedAsDuplicate: false,
    reviewStatus: ApplicationReviewStatusEnum.pending,
    accessibility: null,
    applicationLotteryPositions: rank === null ? [] : [{ ordinal: rank }],
    applicationFlaggedSet: [],
    ...rest,
  };
};

const app = (
  id: string,
  overrides: Partial<BulkWaitlistApplication> = {},
): BulkWaitlistApplication => ({
  id,
  status: ApplicationStatusEnum.waitlist,
  rank: null,
  submissionDate: null,
  hasAccessibilityNeed: false,
  cuwl: null,
  auwl: null,
  ...overrides,
});

describe('Testing automated waitlist service', () => {
  let service: AutomatedWaitlistService;
  let prisma: PrismaService;
  const canOrThrowMock = jest.fn();
  const createApplicationSnapshotMock = jest.fn();
  const automatedWaitlistCompleteMock = jest.fn();
  const automatedWaitlistBulkUpdateCompleteMock = jest.fn();
  const automatedWaitlistBulkUpdateFailedMock = jest.fn();
  const requestingUser = {
    id: randomUUID(),
    email: 'partner@example.com',
  } as User;
  const listing = {
    id: randomUUID(),
    name: 'Example Listing',
    jurisdictionId: randomUUID(),
  };
  const storedListing = {
    ...listing,
    lotteryLastRunAt: new Date(),
    lotteryStatus: LotteryStatusEnum.ran,
  };

  beforeEach(async () => {
    jest.resetAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AutomatedWaitlistService,
        PrismaService,
        {
          provide: PermissionService,
          useValue: { canOrThrow: canOrThrowMock },
        },
        {
          provide: SnapshotCreateService,
          useValue: {
            createApplicationSnapshot: createApplicationSnapshotMock,
          },
        },
        {
          provide: EmailService,
          useValue: {
            automatedWaitlistComplete: automatedWaitlistCompleteMock,
            automatedWaitlistBulkUpdateComplete:
              automatedWaitlistBulkUpdateCompleteMock,
            automatedWaitlistBulkUpdateFailed:
              automatedWaitlistBulkUpdateFailedMock,
          },
        },
      ],
    }).compile();

    service = module.get<AutomatedWaitlistService>(AutomatedWaitlistService);
    prisma = module.get<PrismaService>(PrismaService);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  describe('waitlistApplications', () => {
    beforeEach(() => {
      prisma.listings.findUnique = jest.fn().mockResolvedValue(storedListing);
    });

    it('should throw 404 for an unknown listing', async () => {
      prisma.listings.findUnique = jest.fn().mockResolvedValue(null);

      await expect(
        service.waitlistApplications({ listingId: listing.id }, requestingUser),
      ).rejects.toThrow(NotFoundException);
      expect(canOrThrowMock).not.toHaveBeenCalled();
    });

    it('should throw 403 when the permission check fails', async () => {
      canOrThrowMock.mockRejectedValue(new ForbiddenException());

      await expect(
        service.waitlistApplications({ listingId: listing.id }, requestingUser),
      ).rejects.toThrow(ForbiddenException);
      expect(canOrThrowMock).toHaveBeenCalledWith(
        requestingUser,
        'application',
        permissionActions.update,
        { listingId: listing.id, jurisdictionId: listing.jurisdictionId },
      );
    });

    it('should throw 400 when the lottery has not been run', async () => {
      prisma.listings.findUnique = jest.fn().mockResolvedValue({
        ...listing,
        lotteryLastRunAt: null,
        lotteryStatus: null,
      });

      await expect(
        service.waitlistApplications({ listingId: listing.id }, requestingUser),
      ).rejects.toThrow(
        new BadRequestException('Lottery has not been run for this listing'),
      );
    });

    it('should throw 400 when the last lottery run errored', async () => {
      prisma.listings.findUnique = jest.fn().mockResolvedValue({
        ...storedListing,
        lotteryStatus: LotteryStatusEnum.errored,
      });

      await expect(
        service.waitlistApplications({ listingId: listing.id }, requestingUser),
      ).rejects.toThrow(
        new BadRequestException('Lottery has not been run for this listing'),
      );
    });

    it('should accept a listing whose lottery has expired after running', async () => {
      jest
        .spyOn(service, 'runWaitlistJob')
        .mockReturnValue(new Promise(() => undefined));
      prisma.listings.findUnique = jest.fn().mockResolvedValue({
        ...storedListing,
        lotteryStatus: LotteryStatusEnum.expired,
      });

      await expect(
        service.waitlistApplications({ listingId: listing.id }, requestingUser),
      ).resolves.toEqual({ success: true });
    });

    it('should return success without waiting for the job to finish', async () => {
      const jobSpy = jest
        .spyOn(service, 'runWaitlistJob')
        .mockReturnValue(new Promise(() => undefined));
      const applicationIds = [randomUUID()];

      await expect(
        service.waitlistApplications(
          { listingId: listing.id, applicationIds },
          requestingUser,
        ),
      ).resolves.toEqual({ success: true });
      expect(jobSpy).toHaveBeenCalledWith(
        listing,
        applicationIds,
        requestingUser,
      );
    });

    it('should still return success and log when the job rejects', async () => {
      const consoleErrorSpy = jest
        .spyOn(console, 'error')
        .mockImplementation(() => undefined);
      jest
        .spyOn(service, 'runWaitlistJob')
        .mockRejectedValue(new Error('boom'));

      await expect(
        service.waitlistApplications({ listingId: listing.id }, requestingUser),
      ).resolves.toEqual({ success: true });
      await new Promise(setImmediate);

      expect(consoleErrorSpy).toHaveBeenCalledWith(
        expect.stringContaining('Automated waitlist job crashed'),
        expect.any(Error),
      );
    });
  });

  describe('runWaitlistJob', () => {
    let consoleErrorSpy: jest.SpyInstance;
    const rank20 = row({ rank: 20 });
    const rank40 = row({
      rank: 40,
      accessibility: {
        mobility: true,
        vision: false,
        hearing: false,
        hearingAndVision: false,
      },
    });
    const rank100 = row({ rank: 100 });
    const holderRank5 = row({
      rank: 5,
      status: ApplicationStatusEnum.waitlist,
      conventionalUnitWaitlistNumber: 1,
    });

    beforeEach(() => {
      consoleErrorSpy = jest
        .spyOn(console, 'error')
        .mockImplementation(() => undefined);
      prisma.applications.findMany = jest
        .fn()
        .mockResolvedValue([rank100, holderRank5, rank40, rank20]);
      prisma.applications.update = jest.fn().mockResolvedValue({});
      createApplicationSnapshotMock.mockResolvedValue({ success: true });
    });

    it('should load live applications with the raw rank and only unresolved flagged sets', async () => {
      await service.runWaitlistJob(listing, undefined, requestingUser);

      expect(prisma.applications.findMany).toHaveBeenCalledWith({
        select: {
          id: true,
          status: true,
          conventionalUnitWaitlistNumber: true,
          accessibleUnitWaitlistNumber: true,
          markedAsDuplicate: true,
          reviewStatus: true,
          accessibility: {
            select: {
              mobility: true,
              vision: true,
              hearing: true,
              hearingAndVision: true,
            },
          },
          applicationLotteryPositions: {
            select: { ordinal: true },
            where: { multiselectQuestionId: null },
          },
          applicationFlaggedSet: {
            select: { id: true },
            where: { status: { not: FlaggedSetStatusEnum.resolved } },
          },
        },
        where: { listingId: listing.id, deletedAt: null },
      });
    });

    it('should snapshot each application before updating it', async () => {
      const calls: string[] = [];
      createApplicationSnapshotMock.mockImplementation(async (id: string) => {
        calls.push(`snapshot:${id}`);
        return { success: true };
      });
      prisma.applications.update = jest
        .fn()
        .mockImplementation(async (args) => {
          calls.push(`update:${args.where.id}`);
          return {};
        });

      await service.runWaitlistJob(listing, undefined, requestingUser);

      for (const id of [rank20.id, rank40.id, rank100.id]) {
        expect(calls.indexOf(`snapshot:${id}`)).toBeGreaterThanOrEqual(0);
        expect(calls.indexOf(`snapshot:${id}`)).toBeLessThan(
          calls.indexOf(`update:${id}`),
        );
      }
      expect(createApplicationSnapshotMock).not.toHaveBeenCalledWith(
        holderRank5.id,
      );
    });

    it('should update only status, CUWL and AUWL', async () => {
      await service.runWaitlistJob(listing, undefined, requestingUser);

      expect(prisma.applications.update).toHaveBeenCalledTimes(3);
      expect(prisma.applications.update).toHaveBeenCalledWith({
        where: { id: rank20.id, status: ApplicationStatusEnum.submitted },
        data: {
          status: ApplicationStatusEnum.waitlist,
          conventionalUnitWaitlistNumber: 2,
          accessibleUnitWaitlistNumber: null,
        },
      });
      expect(prisma.applications.update).toHaveBeenCalledWith({
        where: { id: rank40.id, status: ApplicationStatusEnum.submitted },
        data: {
          status: ApplicationStatusEnum.waitlist,
          conventionalUnitWaitlistNumber: 3,
          accessibleUnitWaitlistNumber: 1,
        },
      });
      expect(prisma.applications.update).toHaveBeenCalledWith({
        where: { id: rank100.id, status: ApplicationStatusEnum.submitted },
        data: {
          status: ApplicationStatusEnum.waitlist,
          conventionalUnitWaitlistNumber: 4,
          accessibleUnitWaitlistNumber: null,
        },
      });
    });

    it('should process applications in rank order', async () => {
      await service.runWaitlistJob(listing, undefined, requestingUser);

      expect(
        createApplicationSnapshotMock.mock.calls.map(([id]) => id),
      ).toEqual([rank20.id, rank40.id, rank100.id]);
    });

    it('should process no more than 100 applications at a time', async () => {
      const rows = Array.from({ length: 150 }, (_, i) => row({ rank: i + 1 }));
      prisma.applications.findMany = jest.fn().mockResolvedValue(rows);
      let inFlight = 0;
      let maxInFlight = 0;
      createApplicationSnapshotMock.mockImplementation(async () => {
        inFlight++;
        maxInFlight = Math.max(maxInFlight, inFlight);
        await new Promise((resolve) => setImmediate(resolve));
        return { success: true };
      });
      prisma.applications.update = jest.fn().mockImplementation(async () => {
        inFlight--;
        return {};
      });

      await service.runWaitlistJob(listing, undefined, requestingUser);

      expect(maxInFlight).toBe(100);
      expect(prisma.applications.update).toHaveBeenCalledTimes(150);
    });

    it('should email the requester the moved count on success', async () => {
      await service.runWaitlistJob(listing, undefined, requestingUser);

      expect(automatedWaitlistCompleteMock).toHaveBeenCalledTimes(1);
      expect(automatedWaitlistCompleteMock).toHaveBeenCalledWith(
        requestingUser,
        { id: listing.jurisdictionId },
        listing.name,
        3,
      );
    });

    it('should email a zero count when nothing is eligible', async () => {
      prisma.applications.findMany = jest.fn().mockResolvedValue([holderRank5]);

      await service.runWaitlistJob(listing, undefined, requestingUser);

      expect(automatedWaitlistCompleteMock).toHaveBeenCalledWith(
        requestingUser,
        { id: listing.jurisdictionId },
        listing.name,
        0,
      );
    });

    it('should log the partial count and send no email when an update fails', async () => {
      prisma.applications.update = jest
        .fn()
        .mockImplementation(async (args) => {
          if (args.where.id === rank40.id) {
            throw new Error('database unavailable');
          }
          return {};
        });

      await expect(
        service.runWaitlistJob(listing, undefined, requestingUser),
      ).resolves.toBeUndefined();

      expect(automatedWaitlistCompleteMock).not.toHaveBeenCalled();
      expect(consoleErrorSpy).toHaveBeenCalledWith(
        expect.stringContaining('after moving 2 applications'),
        expect.any(Error),
      );
    });

    it('should log and send no email when loading fails', async () => {
      prisma.applications.findMany = jest
        .fn()
        .mockRejectedValue(new Error('database unavailable'));

      await expect(
        service.runWaitlistJob(listing, undefined, requestingUser),
      ).resolves.toBeUndefined();

      expect(automatedWaitlistCompleteMock).not.toHaveBeenCalled();
      expect(consoleErrorSpy).toHaveBeenCalledWith(
        expect.stringContaining('after moving 0 applications'),
        expect.any(Error),
      );
    });

    it('should not update, email or count an application whose snapshot fails', async () => {
      createApplicationSnapshotMock.mockImplementation(async (id: string) => {
        if (id === rank40.id) {
          throw new Error('snapshot failed');
        }
        return { success: true };
      });

      await service.runWaitlistJob(listing, undefined, requestingUser);

      expect(prisma.applications.update).toHaveBeenCalledTimes(2);
      expect(prisma.applications.update).not.toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({ id: rank40.id }),
        }),
      );
      expect(automatedWaitlistCompleteMock).not.toHaveBeenCalled();
      expect(consoleErrorSpy).toHaveBeenCalledWith(
        expect.stringContaining('after moving 2 applications'),
        expect.any(Error),
      );
    });

    it('should move only the requested applications', async () => {
      await service.runWaitlistJob(listing, [rank20.id], requestingUser);

      expect(prisma.applications.update).toHaveBeenCalledTimes(1);
      expect(prisma.applications.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: rank20.id, status: ApplicationStatusEnum.submitted },
        }),
      );
      expect(createApplicationSnapshotMock.mock.calls).toEqual([[rank20.id]]);
      expect(automatedWaitlistCompleteMock).toHaveBeenCalledWith(
        requestingUser,
        { id: listing.jurisdictionId },
        listing.name,
        1,
      );
    });
  });

  describe('assignWaitlistPositions', () => {
    it('should give rank 100 with three lower-ranked holders CUWL 4', () => {
      const positions = assignWaitlistPositions(
        [holder('h1', 5, 1), holder('h2', 10, 2), holder('h3', 50, 3)],
        [candidate('x', 100)],
      );

      expect(positions.get('x')).toEqual({ cuwl: 4, auwl: null });
    });

    it('should number the worked example from the spec', () => {
      const positions = assignWaitlistPositions(
        [holder('h', 5, 1)],
        [
          candidate('a', 20),
          candidate('b', 40, true),
          candidate('c', 100, true),
        ],
      );

      expect(positions).toEqual(
        new Map([
          ['a', { cuwl: 2, auwl: null }],
          ['b', { cuwl: 3, auwl: 1 }],
          ['c', { cuwl: 4, auwl: 2 }],
        ]),
      );
    });

    it('should count existing holders but never return numbers for them', () => {
      const positions = assignWaitlistPositions(
        [holder('h', 50, 1)],
        [candidate('a', 10)],
      );

      expect(positions.get('a')).toEqual({ cuwl: 1, auwl: null });
      expect(positions.has('h')).toBe(false);
    });

    it('should give AUWL only to applications with an accessibility need', () => {
      const positions = assignWaitlistPositions(
        [holder('h', 1, 1, 1)],
        [candidate('noNeed', 10), candidate('need', 20, true)],
      );

      expect(positions.get('noNeed')).toEqual({ cuwl: 2, auwl: null });
      expect(positions.get('need')).toEqual({ cuwl: 3, auwl: 2 });
    });

    it('should number CUWL and AUWL independently', () => {
      const positions = assignWaitlistPositions(
        [
          holder('c1', 1, 1, null),
          holder('c2', 2, 2, null),
          holder('a1', 3, null, 1),
        ],
        [candidate('x', 10, true)],
      );

      expect(positions.get('x')).toEqual({ cuwl: 3, auwl: 2 });
    });

    it('should return an empty map when nothing is affected', () => {
      expect(assignWaitlistPositions([holder('h', 1, 1)], []).size).toBe(0);
    });
  });

  describe('selectAffectedApplications', () => {
    it('should only select submitted applications', () => {
      const submitted = row({ rank: 1 });
      const declined = row({ rank: 2, status: ApplicationStatusEnum.declined });
      const waitlisted = row({
        rank: 3,
        status: ApplicationStatusEnum.waitlist,
      });

      const { affected } = selectAffectedApplications([
        submitted,
        declined,
        waitlisted,
      ]);

      expect(affected.map((a) => a.id)).toEqual([submitted.id]);
    });

    it('should narrow to applicationIds and ignore ids not on the listing', () => {
      const first = row({ rank: 1 });
      const second = row({ rank: 2 });

      const { affected } = selectAffectedApplications(
        [first, second],
        [second.id, randomUUID()],
      );

      expect(affected.map((a) => a.id)).toEqual([second.id]);
    });

    it('should skip applications marked as duplicate or reviewed as duplicate', () => {
      const marked = row({ rank: 1, markedAsDuplicate: true });
      const reviewed = row({
        rank: 2,
        reviewStatus: ApplicationReviewStatusEnum.duplicate,
      });
      const clean = row({ rank: 3 });

      const { affected } = selectAffectedApplications([
        marked,
        reviewed,
        clean,
      ]);

      expect(affected.map((a) => a.id)).toEqual([clean.id]);
    });

    it('should skip applications in an unresolved flagged set', () => {
      const flagged = row({ rank: 1, applicationFlaggedSet: [{ id: 'afs' }] });
      const clean = row({ rank: 2 });

      const { affected } = selectAffectedApplications([flagged, clean]);

      expect(affected.map((a) => a.id)).toEqual([clean.id]);
    });

    it('should skip unranked applications', () => {
      const unranked = row({ rank: null });
      const ranked = row({ rank: 4 });

      const { affected } = selectAffectedApplications([unranked, ranked]);

      expect(affected).toEqual([
        { id: ranked.id, rank: 4, hasAccessibilityNeed: false },
      ]);
    });

    it('should detect an accessibility need from mobility, vision, hearing or hearingAndVision', () => {
      const needs = ['mobility', 'vision', 'hearing', 'hearingAndVision'].map(
        (field) =>
          row({
            accessibility: {
              mobility: false,
              vision: false,
              hearing: false,
              hearingAndVision: false,
              [field]: true,
            },
          }),
      );
      const noNeed = row({
        accessibility: {
          mobility: false,
          vision: null,
          hearing: false,
          hearingAndVision: null,
        },
      });
      const noAccessibility = row({ accessibility: null });

      const { affected } = selectAffectedApplications([
        ...needs,
        noNeed,
        noAccessibility,
      ]);

      expect(affected.map((a) => a.hasAccessibilityNeed)).toEqual([
        true,
        true,
        true,
        true,
        false,
        false,
      ]);
    });

    it('should return ranked non-affected applications with a number as holders, and ignore unranked ones', () => {
      const cuwlHolder = row({
        rank: 5,
        status: ApplicationStatusEnum.waitlist,
        conventionalUnitWaitlistNumber: 1,
      });
      const auwlHolder = row({
        rank: 6,
        status: ApplicationStatusEnum.waitlist,
        accessibleUnitWaitlistNumber: 1,
      });
      const unrankedHolder = row({
        rank: null,
        status: ApplicationStatusEnum.waitlist,
        conventionalUnitWaitlistNumber: 2,
      });
      const declinedWithoutNumber = row({
        rank: 7,
        status: ApplicationStatusEnum.declined,
      });

      const { holders } = selectAffectedApplications([
        cuwlHolder,
        auwlHolder,
        unrankedHolder,
        declinedWithoutNumber,
      ]);

      expect(holders).toEqual([
        { id: cuwlHolder.id, rank: 5, cuwl: 1, auwl: null },
        { id: auwlHolder.id, rank: 6, cuwl: null, auwl: 1 },
      ]);
    });
  });

  describe('bulkUpdateStatus', () => {
    const dto: AutomatedWaitlistBulkUpdateDTO = {
      listingId: listing.id,
      status: ApplicationStatusEnum.declined,
      applications: [{ id: randomUUID() }],
    };

    beforeEach(() => {
      prisma.listings.findUnique = jest.fn().mockResolvedValue({
        ...listing,
        accessibleUnitWaitlistOnly: null,
      });
    });

    it('should throw 404 for an unknown listing', async () => {
      prisma.listings.findUnique = jest.fn().mockResolvedValue(null);

      await expect(
        service.bulkUpdateStatus(dto, requestingUser),
      ).rejects.toThrow(NotFoundException);
      expect(canOrThrowMock).not.toHaveBeenCalled();
    });

    it('should throw 403 when the permission check fails', async () => {
      canOrThrowMock.mockRejectedValue(new ForbiddenException());

      await expect(
        service.bulkUpdateStatus(dto, requestingUser),
      ).rejects.toThrow(ForbiddenException);
      expect(canOrThrowMock).toHaveBeenCalledWith(
        requestingUser,
        'application',
        permissionActions.update,
        { listingId: listing.id, jurisdictionId: listing.jurisdictionId },
      );
    });

    it('should return success without waiting for the job to finish', async () => {
      const jobSpy = jest
        .spyOn(service, 'runBulkUpdateJob')
        .mockReturnValue(new Promise(() => undefined));

      await expect(
        service.bulkUpdateStatus(dto, requestingUser),
      ).resolves.toEqual({ success: true });
      expect(jobSpy).toHaveBeenCalledWith(
        { ...listing, accessibleUnitWaitlistOnly: false },
        dto,
        requestingUser,
      );
    });

    it('should still return success and log when the job rejects', async () => {
      const consoleErrorSpy = jest
        .spyOn(console, 'error')
        .mockImplementation(() => undefined);
      jest
        .spyOn(service, 'runBulkUpdateJob')
        .mockRejectedValue(new Error('boom'));

      await expect(
        service.bulkUpdateStatus(dto, requestingUser),
      ).resolves.toEqual({ success: true });
      await new Promise(setImmediate);

      expect(consoleErrorSpy).toHaveBeenCalledWith(
        expect.stringContaining('Automated waitlist bulk update crashed'),
        expect.any(Error),
      );
    });
  });

  describe('runBulkUpdateJob', () => {
    let consoleErrorSpy: jest.SpyInstance;
    const bulkListing = { ...listing, accessibleUnitWaitlistOnly: false };
    const bulkRow = (overrides: Parameters<typeof row>[0] = {}) => ({
      ...row(overrides),
      submissionDate: null,
    });
    // Waitlist A(1)=1, B(5)=2, C(9)=3; one duplicate and one flagged application
    const holderA = bulkRow({
      rank: 1,
      status: ApplicationStatusEnum.waitlist,
      conventionalUnitWaitlistNumber: 1,
    });
    const holderB = bulkRow({
      rank: 5,
      status: ApplicationStatusEnum.waitlist,
      conventionalUnitWaitlistNumber: 2,
    });
    const holderC = bulkRow({
      rank: 9,
      status: ApplicationStatusEnum.waitlist,
      conventionalUnitWaitlistNumber: 3,
    });
    const duplicate = bulkRow({ rank: 20, markedAsDuplicate: true });
    const flagged = bulkRow({
      rank: 21,
      applicationFlaggedSet: [{ id: 'afs' }],
    });
    const declineB: AutomatedWaitlistBulkUpdateDTO = {
      listingId: listing.id,
      status: ApplicationStatusEnum.waitlistDeclined,
      applications: [
        {
          id: holderB.id,
          applicationDeclineReason:
            ApplicationDeclineReasonEnum.applicantDeclinedUnit,
          applicationDeclineReasonAdditionalDetails: 'moved away',
        },
        { id: duplicate.id },
        { id: flagged.id },
        { id: randomUUID() },
      ],
    };

    beforeEach(() => {
      consoleErrorSpy = jest
        .spyOn(console, 'error')
        .mockImplementation(() => undefined);
      prisma.applications.findMany = jest
        .fn()
        .mockResolvedValue([holderA, holderB, holderC, duplicate, flagged]);
      prisma.applications.update = jest.fn().mockResolvedValue({});
      createApplicationSnapshotMock.mockResolvedValue({ success: true });
    });

    it('should load live applications including the submission date', async () => {
      await service.runBulkUpdateJob(bulkListing, declineB, requestingUser);

      expect(prisma.applications.findMany).toHaveBeenCalledWith({
        select: expect.objectContaining({
          id: true,
          status: true,
          submissionDate: true,
          applicationLotteryPositions: {
            select: { ordinal: true },
            where: { multiselectQuestionId: null },
          },
        }),
        where: { listingId: listing.id, deletedAt: null },
      });
    });

    it('should update the target status and reasons and shift the holders after it', async () => {
      await service.runBulkUpdateJob(bulkListing, declineB, requestingUser);

      expect(prisma.applications.update).toHaveBeenCalledTimes(2);
      expect(prisma.applications.update).toHaveBeenCalledWith({
        where: { id: holderB.id },
        data: {
          status: ApplicationStatusEnum.waitlistDeclined,
          applicationDeclineReason:
            ApplicationDeclineReasonEnum.applicantDeclinedUnit,
          applicationDeclineReasonAdditionalDetails: 'moved away',
          conventionalUnitWaitlistNumber: null,
          accessibleUnitWaitlistNumber: null,
        },
      });
      expect(prisma.applications.update).toHaveBeenCalledWith({
        where: { id: holderC.id },
        data: {
          conventionalUnitWaitlistNumber: 2,
          accessibleUnitWaitlistNumber: null,
        },
      });
    });

    it('should store null reasons when they are omitted and leave numbers alone when none change', async () => {
      const submitted = bulkRow({ rank: 30 });
      prisma.applications.findMany = jest.fn().mockResolvedValue([submitted]);

      await service.runBulkUpdateJob(
        bulkListing,
        {
          listingId: listing.id,
          status: ApplicationStatusEnum.declined,
          applications: [{ id: submitted.id }],
        },
        requestingUser,
      );

      expect(prisma.applications.update).toHaveBeenCalledWith({
        where: { id: submitted.id },
        data: {
          status: ApplicationStatusEnum.declined,
          applicationDeclineReason: null,
          applicationDeclineReasonAdditionalDetails: null,
        },
      });
    });

    it('should snapshot every changed application, including shifted holders, before updating it', async () => {
      const calls: string[] = [];
      createApplicationSnapshotMock.mockImplementation(async (id: string) => {
        calls.push(`snapshot:${id}`);
        return { success: true };
      });
      prisma.applications.update = jest
        .fn()
        .mockImplementation(async (args) => {
          calls.push(`update:${args.where.id}`);
          return {};
        });

      await service.runBulkUpdateJob(bulkListing, declineB, requestingUser);

      for (const id of [holderB.id, holderC.id]) {
        expect(calls.indexOf(`snapshot:${id}`)).toBeGreaterThanOrEqual(0);
        expect(calls.indexOf(`snapshot:${id}`)).toBeLessThan(
          calls.indexOf(`update:${id}`),
        );
      }
      for (const id of [holderA.id, duplicate.id, flagged.id]) {
        expect(createApplicationSnapshotMock).not.toHaveBeenCalledWith(id);
      }
    });

    it('should email the updated count and the pending-review and duplicate skipped count', async () => {
      await service.runBulkUpdateJob(bulkListing, declineB, requestingUser);

      expect(automatedWaitlistBulkUpdateCompleteMock).toHaveBeenCalledTimes(1);
      expect(automatedWaitlistBulkUpdateCompleteMock).toHaveBeenCalledWith(
        requestingUser,
        { id: listing.jurisdictionId },
        listing.name,
        { updatedCount: 1, skippedCount: 2 },
      );
      expect(automatedWaitlistBulkUpdateFailedMock).not.toHaveBeenCalled();
    });

    it('should give no CUWL to an unranked application on an AUWL-only listing', async () => {
      const unranked = bulkRow({
        rank: null,
        accessibility: {
          mobility: true,
          vision: false,
          hearing: false,
          hearingAndVision: false,
        },
      });
      prisma.applications.findMany = jest.fn().mockResolvedValue([unranked]);

      await service.runBulkUpdateJob(
        { ...bulkListing, accessibleUnitWaitlistOnly: true },
        {
          listingId: listing.id,
          status: ApplicationStatusEnum.waitlist,
          applications: [{ id: unranked.id }],
        },
        requestingUser,
      );

      expect(prisma.applications.update).toHaveBeenCalledWith({
        where: { id: unranked.id },
        data: expect.objectContaining({
          status: ApplicationStatusEnum.waitlist,
          conventionalUnitWaitlistNumber: null,
          accessibleUnitWaitlistNumber: 1,
        }),
      });
    });

    it('should send the failure email with the number of records changed when a write fails', async () => {
      prisma.applications.update = jest
        .fn()
        .mockImplementation(async (args) => {
          if (args.where.id === holderC.id) {
            throw new Error('database unavailable');
          }
          return {};
        });

      await expect(
        service.runBulkUpdateJob(bulkListing, declineB, requestingUser),
      ).resolves.toBeUndefined();

      expect(automatedWaitlistBulkUpdateCompleteMock).not.toHaveBeenCalled();
      expect(automatedWaitlistBulkUpdateFailedMock).toHaveBeenCalledWith(
        requestingUser,
        { id: listing.jurisdictionId },
        listing.name,
        { affectedCount: 1 },
      );
      expect(consoleErrorSpy).toHaveBeenCalledWith(
        expect.stringContaining('after changing 1 applications'),
        expect.any(Error),
      );
    });

    it('should shift a skipped duplicate holder and write only its numbers', async () => {
      const duplicateHolder = bulkRow({
        rank: 12,
        status: ApplicationStatusEnum.waitlist,
        conventionalUnitWaitlistNumber: 4,
        markedAsDuplicate: true,
      });
      prisma.applications.findMany = jest
        .fn()
        .mockResolvedValue([holderA, holderB, holderC, duplicateHolder]);

      await service.runBulkUpdateJob(
        bulkListing,
        {
          ...declineB,
          applications: [...declineB.applications, { id: duplicateHolder.id }],
        },
        requestingUser,
      );

      expect(prisma.applications.update).toHaveBeenCalledWith({
        where: { id: duplicateHolder.id },
        data: {
          conventionalUnitWaitlistNumber: 3,
          accessibleUnitWaitlistNumber: null,
        },
      });
      expect(createApplicationSnapshotMock).toHaveBeenCalledWith(
        duplicateHolder.id,
      );
      expect(automatedWaitlistBulkUpdateCompleteMock).toHaveBeenCalledWith(
        requestingUser,
        { id: listing.jurisdictionId },
        listing.name,
        { updatedCount: 1, skippedCount: 1 },
      );
    });

    it('should not update or count an application whose snapshot fails', async () => {
      createApplicationSnapshotMock.mockImplementation(async (id: string) => {
        if (id === holderC.id) {
          throw new Error('snapshot failed');
        }
        return { success: true };
      });

      await service.runBulkUpdateJob(bulkListing, declineB, requestingUser);

      expect(prisma.applications.update).not.toHaveBeenCalledWith(
        expect.objectContaining({ where: { id: holderC.id } }),
      );
      expect(automatedWaitlistBulkUpdateFailedMock).toHaveBeenCalledWith(
        requestingUser,
        { id: listing.jurisdictionId },
        listing.name,
        { affectedCount: 1 },
      );
    });

    it('should send the failure email with zero changed when loading fails', async () => {
      prisma.applications.findMany = jest
        .fn()
        .mockRejectedValue(new Error('database unavailable'));

      await service.runBulkUpdateJob(bulkListing, declineB, requestingUser);

      expect(automatedWaitlistBulkUpdateFailedMock).toHaveBeenCalledWith(
        requestingUser,
        { id: listing.jurisdictionId },
        listing.name,
        { affectedCount: 0 },
      );
    });

    it('should log and not throw when sending an email fails', async () => {
      automatedWaitlistBulkUpdateCompleteMock.mockRejectedValue(
        new Error('smtp down'),
      );

      await expect(
        service.runBulkUpdateJob(bulkListing, declineB, requestingUser),
      ).resolves.toBeUndefined();
      expect(consoleErrorSpy).toHaveBeenCalledWith(
        expect.stringContaining(
          'Failed to send the automated waitlist bulk update email',
        ),
        expect.any(Error),
      );
    });
  });
});

describe('applyWaitlistMoves', () => {
  const noAuwlOnly = { auwlOnly: false };
  const jan1 = new Date('2026-01-01T00:00:00Z');
  const jan2 = new Date('2026-01-02T00:00:00Z');

  // Worked example from the spec: A(1)=1, B(5)=2, C(9)=3, D(unranked)=4
  const workedExample = () => [
    app('A', { rank: 1, cuwl: 1 }),
    app('B', { rank: 5, cuwl: 2 }),
    app('C', { rank: 9, cuwl: 3 }),
    app('D', { submissionDate: jan1, cuwl: 4 }),
  ];

  it('should clear an exiting holder and move up everyone with a greater lottery position', () => {
    const changed = applyWaitlistMoves(
      workedExample(),
      ['B'],
      ApplicationStatusEnum.waitlistDeclined,
      noAuwlOnly,
    );

    expect(changed).toEqual(
      new Map([
        ['B', { cuwl: null, auwl: null }],
        ['C', { cuwl: 2, auwl: null }],
        ['D', { cuwl: 3, auwl: null }],
      ]),
    );
  });

  it('should reinsert an application returning from waitlistDeclined at its lottery position', () => {
    const changed = applyWaitlistMoves(
      [
        app('A', { rank: 1, cuwl: 1 }),
        app('B', { rank: 5, status: ApplicationStatusEnum.waitlistDeclined }),
        app('C', { rank: 9, cuwl: 2 }),
        app('D', { submissionDate: jan1, cuwl: 3 }),
      ],
      ['B'],
      ApplicationStatusEnum.waitlist,
      noAuwlOnly,
    );

    expect(changed).toEqual(
      new Map([
        ['B', { cuwl: 2, auwl: null }],
        ['C', { cuwl: 3, auwl: null }],
        ['D', { cuwl: 4, auwl: null }],
      ]),
    );
  });

  it('should treat declined like waitlistDeclined when returning to the waitlist', () => {
    const changed = applyWaitlistMoves(
      [
        app('A', { rank: 1, cuwl: 1 }),
        app('B', { rank: 5, status: ApplicationStatusEnum.declined }),
        app('C', { rank: 9, cuwl: 2 }),
      ],
      ['B'],
      ApplicationStatusEnum.waitlist,
      noAuwlOnly,
    );

    expect(changed.get('B')).toEqual({ cuwl: 2, auwl: null });
    expect(changed.get('C')).toEqual({ cuwl: 3, auwl: null });
  });

  it('should shift only the lists the exiting application held a number on', () => {
    const changed = applyWaitlistMoves(
      [
        app('A', { rank: 1, cuwl: 1 }),
        app('X', { rank: 3, cuwl: 2, auwl: 1 }),
        app('Y', { rank: 7, cuwl: 3, auwl: 2 }),
      ],
      ['A'],
      ApplicationStatusEnum.receivedUnit,
      noAuwlOnly,
    );

    expect(changed).toEqual(
      new Map([
        ['A', { cuwl: null, auwl: null }],
        ['X', { cuwl: 1, auwl: 1 }],
        ['Y', { cuwl: 2, auwl: 2 }],
      ]),
    );
  });

  it('should shift the AUWL when the exiting application held an AUWL number', () => {
    const changed = applyWaitlistMoves(
      [
        app('A', { rank: 1, cuwl: 1, auwl: 1 }),
        app('X', { rank: 3, cuwl: 2, auwl: 2 }),
      ],
      ['A'],
      ApplicationStatusEnum.waitlistDeclined,
      noAuwlOnly,
    );

    expect(changed.get('X')).toEqual({ cuwl: 1, auwl: 1 });
  });

  it('should give a returning application an AUWL only when it has an accessibility need', () => {
    const holders = () => [
      app('A', { rank: 1, cuwl: 1, auwl: 1 }),
      app('C', { rank: 9, cuwl: 2, auwl: 2 }),
    ];

    const withNeed = applyWaitlistMoves(
      [
        ...holders(),
        app('B', {
          rank: 5,
          status: ApplicationStatusEnum.declined,
          hasAccessibilityNeed: true,
        }),
      ],
      ['B'],
      ApplicationStatusEnum.waitlist,
      noAuwlOnly,
    );
    expect(withNeed.get('B')).toEqual({ cuwl: 2, auwl: 2 });
    expect(withNeed.get('C')).toEqual({ cuwl: 3, auwl: 3 });

    const withoutNeed = applyWaitlistMoves(
      [
        ...holders(),
        app('B', { rank: 5, status: ApplicationStatusEnum.declined }),
      ],
      ['B'],
      ApplicationStatusEnum.waitlist,
      noAuwlOnly,
    );
    expect(withoutNeed.get('B')).toEqual({ cuwl: 2, auwl: null });
    expect(withoutNeed.get('C')).toEqual({ cuwl: 3, auwl: 2 });
  });

  it('should order unranked applications by submission date', () => {
    const changed = applyWaitlistMoves(
      [
        app('A', { rank: 1, cuwl: 1 }),
        // Ids sort opposite to dates, so the test fails if the date tie-break is dropped
        app('a-late', { submissionDate: jan2, cuwl: 3 }),
        app('z-early', { submissionDate: jan1, cuwl: 2 }),
      ],
      ['z-early'],
      ApplicationStatusEnum.waitlistDeclined,
      noAuwlOnly,
    );

    expect(changed.get('a-late')).toEqual({ cuwl: 2, auwl: null });
    expect(changed.has('A')).toBe(false);
  });

  it('should not give an unranked returning application a CUWL on an AUWL-only listing', () => {
    const changed = applyWaitlistMoves(
      [
        app('A', { rank: 1, cuwl: 1, auwl: 1 }),
        app('U', {
          submissionDate: jan1,
          status: ApplicationStatusEnum.declined,
          hasAccessibilityNeed: true,
        }),
      ],
      ['U'],
      ApplicationStatusEnum.waitlist,
      { auwlOnly: true },
    );

    expect(changed.get('U')).toEqual({ cuwl: null, auwl: 2 });
  });

  it('should still give a ranked returning application a CUWL on an AUWL-only listing', () => {
    const changed = applyWaitlistMoves(
      [
        app('A', { rank: 1, cuwl: 1 }),
        app('B', { rank: 5, status: ApplicationStatusEnum.declined }),
      ],
      ['B'],
      ApplicationStatusEnum.waitlist,
      { auwlOnly: true },
    );

    expect(changed.get('B')).toEqual({ cuwl: 2, auwl: null });
  });

  it('should number ranked submitted applications with part 1 numbering, without shifting holders', () => {
    const changed = applyWaitlistMoves(
      [
        app('A', { rank: 1, cuwl: 1 }),
        app('C', { rank: 9, cuwl: 2 }),
        app('S', { rank: 5, status: ApplicationStatusEnum.submitted }),
      ],
      ['S'],
      ApplicationStatusEnum.waitlist,
      noAuwlOnly,
    );

    expect(changed).toEqual(new Map([['S', { cuwl: 2, auwl: null }]]));
  });

  it('should put unranked submitted applications at the bottom of each list they qualify for', () => {
    const applications = () => [
      app('A', { rank: 1, cuwl: 1, auwl: 1 }),
      app('D', { submissionDate: jan1, cuwl: 2 }),
      app('N', {
        submissionDate: jan2,
        status: ApplicationStatusEnum.submitted,
        hasAccessibilityNeed: true,
      }),
    ];

    expect(
      applyWaitlistMoves(
        applications(),
        ['N'],
        ApplicationStatusEnum.waitlist,
        noAuwlOnly,
      ).get('N'),
    ).toEqual({ cuwl: 3, auwl: 2 });
    expect(
      applyWaitlistMoves(
        applications(),
        ['N'],
        ApplicationStatusEnum.waitlist,
        { auwlOnly: true },
      ).get('N'),
    ).toEqual({ cuwl: null, auwl: 2 });
  });

  it('should give the same result for several exits regardless of input order', () => {
    const expected = new Map([
      ['B', { cuwl: null, auwl: null }],
      ['C', { cuwl: null, auwl: null }],
      ['D', { cuwl: 2, auwl: null }],
    ]);

    expect(
      applyWaitlistMoves(
        workedExample(),
        ['B', 'C'],
        ApplicationStatusEnum.waitlistDeclined,
        noAuwlOnly,
      ),
    ).toEqual(expected);
    expect(
      applyWaitlistMoves(
        workedExample().reverse(),
        ['C', 'B'],
        ApplicationStatusEnum.waitlistDeclined,
        noAuwlOnly,
      ),
    ).toEqual(expected);
  });

  it('should change no numbers for transitions the ticket does not cover', () => {
    const applications = [
      app('A', { rank: 1, cuwl: 1 }),
      app('S', { rank: 2, status: ApplicationStatusEnum.submitted }),
      app('R', { rank: 3, status: ApplicationStatusEnum.receivedUnit }),
    ];

    expect(
      applyWaitlistMoves(
        applications,
        ['S'],
        ApplicationStatusEnum.declined,
        noAuwlOnly,
      ).size,
    ).toBe(0);
    expect(
      applyWaitlistMoves(
        applications,
        ['R', 'A'],
        ApplicationStatusEnum.waitlist,
        noAuwlOnly,
      ).size,
    ).toBe(0);
  });

  it('should ignore target ids that are not in the list', () => {
    expect(
      applyWaitlistMoves(
        workedExample(),
        ['missing'],
        ApplicationStatusEnum.waitlistDeclined,
        noAuwlOnly,
      ).size,
    ).toBe(0);
  });
});
