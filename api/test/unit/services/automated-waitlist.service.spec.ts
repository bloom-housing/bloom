import {
  BadRequestException,
  ConflictException,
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
  AutomatedWaitlistService,
  selectAffectedApplications,
  stillEligibleForWaitlistWhere,
  WAITLIST_JOB_STALE_AFTER_MS,
  WaitlistApplicationRow,
} from '../../../src/services/automated-waitlist.service';
import { EmailService } from '../../../src/services/email.service';
import { PermissionService } from '../../../src/services/permission.service';
import { PrismaService } from '../../../src/services/prisma.service';
import { SnapshotCreateService } from '../../../src/services/snapshot-create.service';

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

describe('Testing automated waitlist service', () => {
  let service: AutomatedWaitlistService;
  let prisma: PrismaService;
  const canOrThrowMock = jest.fn();
  const createApplicationSnapshotMock = jest.fn();
  const automatedWaitlistCompleteMock = jest.fn();
  const automatedWaitlistFailedMock = jest.fn();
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
            automatedWaitlistFailed: automatedWaitlistFailedMock,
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
      prisma.listings.updateMany = jest.fn().mockResolvedValue({ count: 1 });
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
      expect(prisma.listings.updateMany).not.toHaveBeenCalled();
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

    it('should claim the listing only when no fresh job flag is set', async () => {
      jest
        .spyOn(service, 'runWaitlistJob')
        .mockReturnValue(new Promise(() => undefined));

      await service.waitlistApplications(
        { listingId: listing.id },
        requestingUser,
      );

      expect(prisma.listings.updateMany).toHaveBeenCalledTimes(1);
      const { where, data } = (prisma.listings.updateMany as jest.Mock).mock
        .calls[0][0];
      expect(data.waitlistJobStartedAt).toBeInstanceOf(Date);
      expect(where).toEqual({
        id: listing.id,
        OR: [
          { waitlistJobStartedAt: null },
          {
            waitlistJobStartedAt: {
              lt: new Date(
                data.waitlistJobStartedAt.getTime() -
                  WAITLIST_JOB_STALE_AFTER_MS,
              ),
            },
          },
        ],
      });
    });

    it('should throw 409 and not start a job when another job holds the listing', async () => {
      prisma.listings.updateMany = jest.fn().mockResolvedValue({ count: 0 });
      const jobSpy = jest.spyOn(service, 'runWaitlistJob');

      await expect(
        service.waitlistApplications({ listingId: listing.id }, requestingUser),
      ).rejects.toThrow(
        new ConflictException(
          'An automated waitlist job is already running for this listing',
        ),
      );
      expect(jobSpy).not.toHaveBeenCalled();
    });

    it('should clear its own job flag once the job finishes', async () => {
      let finishJob: () => void;
      jest.spyOn(service, 'runWaitlistJob').mockReturnValue(
        new Promise<void>((resolve) => {
          finishJob = resolve;
        }),
      );

      await service.waitlistApplications(
        { listingId: listing.id },
        requestingUser,
      );
      expect(prisma.listings.updateMany).toHaveBeenCalledTimes(1);
      const startedAt = (prisma.listings.updateMany as jest.Mock).mock
        .calls[0][0].data.waitlistJobStartedAt;

      finishJob();
      await new Promise(setImmediate);

      expect(prisma.listings.updateMany).toHaveBeenCalledTimes(2);
      expect(prisma.listings.updateMany).toHaveBeenLastCalledWith({
        where: { id: listing.id, waitlistJobStartedAt: startedAt },
        data: { waitlistJobStartedAt: null },
      });
    });

    it('should clear the job flag when the job rejects', async () => {
      jest.spyOn(console, 'error').mockImplementation(() => undefined);
      jest
        .spyOn(service, 'runWaitlistJob')
        .mockRejectedValue(new Error('boom'));

      await service.waitlistApplications(
        { listingId: listing.id },
        requestingUser,
      );
      await new Promise(setImmediate);

      expect(prisma.listings.updateMany).toHaveBeenLastCalledWith(
        expect.objectContaining({ data: { waitlistJobStartedAt: null } }),
      );
    });

    it('should log when clearing the job flag fails', async () => {
      const consoleErrorSpy = jest
        .spyOn(console, 'error')
        .mockImplementation(() => undefined);
      jest.spyOn(service, 'runWaitlistJob').mockResolvedValue(undefined);
      prisma.listings.updateMany = jest
        .fn()
        .mockResolvedValueOnce({ count: 1 })
        .mockRejectedValueOnce(new Error('database unavailable'));

      await service.waitlistApplications(
        { listingId: listing.id },
        requestingUser,
      );
      await new Promise(setImmediate);

      expect(consoleErrorSpy).toHaveBeenCalledWith(
        expect.stringContaining(
          'Failed to clear the automated waitlist job flag',
        ),
        expect.any(Error),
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
      prisma.applications.findFirst = jest
        .fn()
        .mockImplementation(async (args) => ({ id: args.where.id }));
      prisma.applications.updateMany = jest
        .fn()
        .mockResolvedValue({ count: 1 });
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
      prisma.applications.updateMany = jest
        .fn()
        .mockImplementation(async (args) => {
          calls.push(`update:${args.where.id}`);
          return { count: 1 };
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

      expect(prisma.applications.updateMany).toHaveBeenCalledTimes(3);
      expect(prisma.applications.updateMany).toHaveBeenCalledWith({
        where: stillEligibleForWaitlistWhere(rank20.id),
        data: {
          status: ApplicationStatusEnum.waitlist,
          conventionalUnitWaitlistNumber: 2,
          accessibleUnitWaitlistNumber: null,
        },
      });
      expect(prisma.applications.updateMany).toHaveBeenCalledWith({
        where: stillEligibleForWaitlistWhere(rank40.id),
        data: {
          status: ApplicationStatusEnum.waitlist,
          conventionalUnitWaitlistNumber: 3,
          accessibleUnitWaitlistNumber: 1,
        },
      });
      expect(prisma.applications.updateMany).toHaveBeenCalledWith({
        where: stillEligibleForWaitlistWhere(rank100.id),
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
      prisma.applications.updateMany = jest
        .fn()
        .mockImplementation(async () => {
          inFlight--;
          return { count: 1 };
        });

      await service.runWaitlistJob(listing, undefined, requestingUser);

      expect(maxInFlight).toBe(100);
      expect(prisma.applications.updateMany).toHaveBeenCalledTimes(150);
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
      expect(automatedWaitlistFailedMock).not.toHaveBeenCalled();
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

    it('should log and email the partial count when an update fails', async () => {
      prisma.applications.updateMany = jest
        .fn()
        .mockImplementation(async (args) => {
          if (args.where.id === rank40.id) {
            throw new Error('database unavailable');
          }
          return { count: 1 };
        });

      await expect(
        service.runWaitlistJob(listing, undefined, requestingUser),
      ).resolves.toBeUndefined();

      expect(automatedWaitlistCompleteMock).not.toHaveBeenCalled();
      expect(automatedWaitlistFailedMock).toHaveBeenCalledWith(
        requestingUser,
        { id: listing.jurisdictionId },
        listing.name,
        2,
      );
      expect(consoleErrorSpy).toHaveBeenCalledWith(
        expect.stringContaining('after moving 2 applications'),
        expect.any(Error),
      );
    });

    it('should log and email a zero count when loading fails', async () => {
      prisma.applications.findMany = jest
        .fn()
        .mockRejectedValue(new Error('database unavailable'));

      await expect(
        service.runWaitlistJob(listing, undefined, requestingUser),
      ).resolves.toBeUndefined();

      expect(automatedWaitlistCompleteMock).not.toHaveBeenCalled();
      expect(automatedWaitlistFailedMock).toHaveBeenCalledWith(
        requestingUser,
        { id: listing.jurisdictionId },
        listing.name,
        0,
      );
      expect(consoleErrorSpy).toHaveBeenCalledWith(
        expect.stringContaining('after moving 0 applications'),
        expect.any(Error),
      );
    });

    it('should not update or count an application whose snapshot fails, and email the failure', async () => {
      createApplicationSnapshotMock.mockImplementation(async (id: string) => {
        if (id === rank40.id) {
          throw new Error('snapshot failed');
        }
        return { success: true };
      });

      await service.runWaitlistJob(listing, undefined, requestingUser);

      expect(prisma.applications.updateMany).toHaveBeenCalledTimes(2);
      expect(prisma.applications.updateMany).not.toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({ id: rank40.id }),
        }),
      );
      expect(automatedWaitlistCompleteMock).not.toHaveBeenCalled();
      expect(automatedWaitlistFailedMock).toHaveBeenCalledWith(
        requestingUser,
        { id: listing.jurisdictionId },
        listing.name,
        2,
      );
      expect(consoleErrorSpy).toHaveBeenCalledWith(
        expect.stringContaining('after moving 2 applications'),
        expect.any(Error),
      );
    });

    it('should recheck eligibility at write time with the selection rules', () => {
      expect(stillEligibleForWaitlistWhere('app-id')).toEqual({
        id: 'app-id',
        deletedAt: null,
        status: ApplicationStatusEnum.submitted,
        markedAsDuplicate: false,
        reviewStatus: { not: ApplicationReviewStatusEnum.duplicate },
        applicationFlaggedSet: {
          none: { status: { not: FlaggedSetStatusEnum.resolved } },
        },
      });
    });

    it('should skip, without a snapshot or update, an application no longer eligible when its turn comes', async () => {
      prisma.applications.findFirst = jest
        .fn()
        .mockImplementation(async (args) =>
          args.where.id === rank40.id ? null : { id: args.where.id },
        );

      await service.runWaitlistJob(listing, undefined, requestingUser);

      expect(prisma.applications.findFirst).toHaveBeenCalledWith({
        select: { id: true },
        where: stillEligibleForWaitlistWhere(rank40.id),
      });
      expect(createApplicationSnapshotMock).not.toHaveBeenCalledWith(rank40.id);
      expect(prisma.applications.updateMany).toHaveBeenCalledTimes(2);
      expect(prisma.applications.updateMany).toHaveBeenCalledWith({
        where: stillEligibleForWaitlistWhere(rank100.id),
        data: {
          status: ApplicationStatusEnum.waitlist,
          conventionalUnitWaitlistNumber: 4,
          accessibleUnitWaitlistNumber: null,
        },
      });
      expect(automatedWaitlistCompleteMock).toHaveBeenCalledWith(
        requestingUser,
        { id: listing.jurisdictionId },
        listing.name,
        2,
      );
    });

    it('should not count an application that stops being eligible between its snapshot and update', async () => {
      prisma.applications.updateMany = jest
        .fn()
        .mockImplementation(async (args) => ({
          count: args.where.id === rank40.id ? 0 : 1,
        }));

      await service.runWaitlistJob(listing, undefined, requestingUser);

      expect(automatedWaitlistCompleteMock).toHaveBeenCalledWith(
        requestingUser,
        { id: listing.jurisdictionId },
        listing.name,
        2,
      );
    });

    it('should move only the requested applications', async () => {
      await service.runWaitlistJob(listing, [rank20.id], requestingUser);

      expect(prisma.applications.updateMany).toHaveBeenCalledTimes(1);
      expect(prisma.applications.updateMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: stillEligibleForWaitlistWhere(rank20.id),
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
