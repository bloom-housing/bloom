import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  ApplicationReviewStatusEnum,
  ApplicationStatusEnum,
  FlaggedSetStatusEnum,
  LotteryStatusEnum,
  Prisma,
} from '@prisma/client';
import { PrismaService } from './prisma.service';
import { PermissionService } from './permission.service';
import { SnapshotCreateService } from './snapshot-create.service';
import { EmailService } from './email.service';
import { permissionActions } from '../enums/permissions/permission-actions-enum';
import { AutomatedWaitlistDTO } from '../dtos/applications/automated-waitlist.dto';
import { SuccessDTO } from '../dtos/shared/success.dto';
import { User } from '../dtos/users/user.dto';

export const WAITLIST_CHUNK_SIZE = 100;
export const WAITLIST_JOB_STALE_AFTER_MS = 60 * 60 * 1000; // 1 hour

export const waitlistApplicationSelect = {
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
} satisfies Prisma.ApplicationsSelect;

export const stillEligibleForWaitlistWhere = (
  applicationId: string,
): Prisma.ApplicationsWhereInput => ({
  id: applicationId,
  deletedAt: null,
  status: ApplicationStatusEnum.submitted,
  markedAsDuplicate: false,
  reviewStatus: { not: ApplicationReviewStatusEnum.duplicate },
  applicationFlaggedSet: {
    none: { status: { not: FlaggedSetStatusEnum.resolved } },
  },
});

export type WaitlistApplicationRow = Prisma.ApplicationsGetPayload<{
  select: typeof waitlistApplicationSelect;
}>;

export type WaitlistCandidate = {
  id: string;
  rank: number;
  hasAccessibilityNeed: boolean;
};

export type WaitlistHolder = {
  id: string;
  rank: number;
  cuwl: number | null;
  auwl: number | null;
};

export type WaitlistPosition = { cuwl: number; auwl: number | null };

const hasAccessibilityNeed = (
  accessibility: WaitlistApplicationRow['accessibility'],
): boolean =>
  !!(
    accessibility?.mobility ||
    accessibility?.vision ||
    accessibility?.hearing ||
    accessibility?.hearingAndVision
  );

/**
 * Splits a listing's applications into the ones to move to the waitlist and the existing
 * waitlist number holders they are numbered against. Unranked applications are neither.
 */
export const selectAffectedApplications = (
  applications: WaitlistApplicationRow[],
  applicationIds?: string[],
): { affected: WaitlistCandidate[]; holders: WaitlistHolder[] } => {
  const requestedIds = applicationIds ? new Set(applicationIds) : null;
  const affected: WaitlistCandidate[] = [];
  const holders: WaitlistHolder[] = [];

  for (const application of applications) {
    const rank = application.applicationLotteryPositions[0]?.ordinal;
    if (rank === undefined) {
      continue;
    }

    const isAffected =
      application.status === ApplicationStatusEnum.submitted &&
      (!requestedIds || requestedIds.has(application.id)) &&
      !application.markedAsDuplicate &&
      application.reviewStatus !== ApplicationReviewStatusEnum.duplicate &&
      application.applicationFlaggedSet.length === 0;

    if (isAffected) {
      affected.push({
        id: application.id,
        rank,
        hasAccessibilityNeed: hasAccessibilityNeed(application.accessibility),
      });
    } else if (
      application.conventionalUnitWaitlistNumber !== null ||
      application.accessibleUnitWaitlistNumber !== null
    ) {
      holders.push({
        id: application.id,
        rank,
        cuwl: application.conventionalUnitWaitlistNumber,
        auwl: application.accessibleUnitWaitlistNumber,
      });
    }
  }

  return { affected, holders };
};

const numberByRank = (
  entries: { id: string; rank: number }[],
): Map<string, number> => {
  const sorted = [...entries].sort((a, b) => a.rank - b.rank);
  const numbers = new Map<string, number>();
  let previousRank: number | undefined;
  let previousNumber = 0;
  sorted.forEach((entry, index) => {
    const number = entry.rank === previousRank ? previousNumber : index + 1;
    numbers.set(entry.id, number);
    previousRank = entry.rank;
    previousNumber = number;
  });
  return numbers;
};

/**
 * Assigns CUWL to every affected application and AUWL to the affected applications with an
 * accessibility need, counting existing holders without renumbering them.
 */
export const assignWaitlistPositions = (
  holders: WaitlistHolder[],
  affected: WaitlistCandidate[],
): Map<string, WaitlistPosition> => {
  const affectedIds = new Set(affected.map((application) => application.id));
  const otherHolders = holders.filter((h) => !affectedIds.has(h.id));

  const cuwlNumbers = numberByRank([
    ...otherHolders.filter((h) => h.cuwl !== null),
    ...affected,
  ]);
  const auwlNumbers = numberByRank([
    ...otherHolders.filter((h) => h.auwl !== null),
    ...affected.filter((application) => application.hasAccessibilityNeed),
  ]);

  const affectedPositions = new Map<string, WaitlistPosition>();
  for (const application of affected) {
    affectedPositions.set(application.id, {
      cuwl: cuwlNumbers.get(application.id),
      auwl: application.hasAccessibilityNeed
        ? auwlNumbers.get(application.id)
        : null,
    });
  }
  return affectedPositions;
};

export type WaitlistListing = {
  id: string;
  name: string;
  jurisdictionId: string;
};

@Injectable()
export class AutomatedWaitlistService {
  constructor(
    private prisma: PrismaService,
    private permissionService: PermissionService,
    private snapshotService: SnapshotCreateService,
    private emailService: EmailService,
  ) {}

  /**
   * Checks the request, starts moving the listing's applications to the waitlist in the
   * background, and returns without waiting. The requester is emailed when the work ends.
   */
  async waitlistApplications(
    dto: AutomatedWaitlistDTO,
    requestingUser: User,
  ): Promise<SuccessDTO> {
    const listing = await this.prisma.listings.findUnique({
      select: {
        id: true,
        name: true,
        jurisdictionId: true,
        lotteryLastRunAt: true,
        lotteryStatus: true,
      },
      where: { id: dto.listingId },
    });
    if (!listing) {
      throw new NotFoundException(
        `Listing with id: ${dto.listingId} can not be found`,
      );
    }

    await this.permissionService.canOrThrow(
      requestingUser,
      'application',
      permissionActions.update,
      { listingId: listing.id, jurisdictionId: listing.jurisdictionId },
    );

    if (
      !listing.lotteryLastRunAt ||
      listing.lotteryStatus === LotteryStatusEnum.errored
    ) {
      throw new BadRequestException(
        'Lottery has not been run for this listing',
      );
    }

    const jobStartedAt = await this.claimWaitlistJob(listing.id);

    this.runWaitlistJob(
      {
        id: listing.id,
        name: listing.name,
        jurisdictionId: listing.jurisdictionId,
      },
      dto.applicationIds,
      requestingUser,
    )
      .catch((e) =>
        console.error(
          `Automated waitlist job crashed for listing ${listing.id}:`,
          e,
        ),
      )
      .finally(() => this.releaseWaitlistJob(listing.id, jobStartedAt));
    return { success: true };
  }

  /**
   * Marks the listing as having a waitlist job running, so only one job at a time reads and
   * numbers its applications, across API instances.
   * Throws 409 when another job is running or the flag is not stale.
   */
  private async claimWaitlistJob(listingId: string): Promise<Date> {
    const startedAt = new Date();
    const { count } = await this.prisma.listings.updateMany({
      where: {
        id: listingId,
        OR: [
          { waitlistJobStartedAt: null },
          {
            waitlistJobStartedAt: {
              lt: new Date(startedAt.getTime() - WAITLIST_JOB_STALE_AFTER_MS),
            },
          },
        ],
      },
      data: { waitlistJobStartedAt: startedAt },
    });
    if (count === 0) {
      throw new ConflictException(
        'An automated waitlist job is already running for this listing',
      );
    }
    return startedAt;
  }

  private async releaseWaitlistJob(
    listingId: string,
    startedAt: Date,
  ): Promise<void> {
    try {
      await this.prisma.listings.updateMany({
        where: { id: listingId, waitlistJobStartedAt: startedAt },
        data: { waitlistJobStartedAt: null },
      });
    } catch (e) {
      console.error(
        `Failed to clear the automated waitlist job flag for listing ${listingId}:`,
        e,
      );
    }
  }

  /**
   * Moves the affected applications to the waitlist in rank order, then emails the requester the count.
   * If the job fails, it emails the requester how many applications were moved before the error.
   */
  async runWaitlistJob(
    listing: WaitlistListing,
    applicationIds: string[] | undefined,
    requestingUser: User,
  ): Promise<void> {
    let movedCount = 0;

    try {
      const applications = await this.prisma.applications.findMany({
        select: waitlistApplicationSelect,
        where: { listingId: listing.id, deletedAt: null },
      });

      const { affected, holders } = selectAffectedApplications(
        applications,
        applicationIds,
      );

      const affectedPositions = assignWaitlistPositions(holders, affected);
      const inRankOrder = [...affected].sort((a, b) => a.rank - b.rank);

      for (
        let start = 0;
        start < inRankOrder.length;
        start += WAITLIST_CHUNK_SIZE
      ) {
        const chunk = inRankOrder.slice(start, start + WAITLIST_CHUNK_SIZE);
        const results = await Promise.allSettled(
          chunk.map((application) =>
            this.moveToWaitlist(
              application.id,
              affectedPositions.get(application.id),
            ),
          ),
        );
        movedCount += results.filter(
          (result) => result.status === 'fulfilled' && result.value,
        ).length;
        let firstFailure: PromiseRejectedResult | undefined;
        results.forEach((result, i) => {
          if (result.status === 'rejected') {
            console.error(
              `Automated waitlist failed to move application ${chunk[i].id}:`,
              result.reason,
            );
            firstFailure ??= result;
          }
        });
        if (firstFailure) {
          throw firstFailure.reason;
        }
      }
    } catch (e) {
      console.error(
        `Automated waitlist failed for listing ${listing.id} after moving ${movedCount} applications:`,
        e,
      );
      await this.sendWaitlistEmail(listing, () =>
        this.emailService.automatedWaitlistFailed(
          requestingUser,
          { id: listing.jurisdictionId },
          listing.name,
          movedCount,
        ),
      );
      return;
    }

    await this.sendWaitlistEmail(listing, () =>
      this.emailService.automatedWaitlistComplete(
        requestingUser,
        { id: listing.jurisdictionId },
        listing.name,
        movedCount,
      ),
    );
  }

  private async sendWaitlistEmail(
    listing: WaitlistListing,
    send: () => Promise<void>,
  ): Promise<void> {
    try {
      await send();
    } catch (e) {
      console.error(
        `Failed to send the automated waitlist email for listing ${listing.id}:`,
        e,
      );
    }
  }

  /**
   * Snapshots and waitlists one application if it is still eligible. Returns false, without
   * writing, when it stopped being eligible after the job loaded it.
   */
  private async moveToWaitlist(
    applicationId: string,
    position: WaitlistPosition,
  ): Promise<boolean> {
    const where = stillEligibleForWaitlistWhere(applicationId);
    const stillEligible = await this.prisma.applications.findFirst({
      select: { id: true },
      where,
    });
    if (!stillEligible) {
      return false;
    }
    await this.snapshotService.createApplicationSnapshot(applicationId);
    const { count } = await this.prisma.applications.updateMany({
      where,
      data: {
        status: ApplicationStatusEnum.waitlist,
        conventionalUnitWaitlistNumber: position.cuwl,
        accessibleUnitWaitlistNumber: position.auwl,
      },
    });
    return count === 1;
  }
}
