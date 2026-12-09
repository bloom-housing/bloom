import {
  BadRequestException,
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

/**
 * Runs `worker` over `items` in sequential chunks of WAITLIST_CHUNK_SIZE, in parallel within a
 * chunk. Reports each outcome, then throws the first failure of a chunk so later chunks never run.
 */
export const runInChunks = async <T>(
  items: T[],
  worker: (item: T) => Promise<void>,
  onSuccess: (item: T) => void,
  onFailure: (item: T, reason: unknown) => void,
): Promise<void> => {
  for (let start = 0; start < items.length; start += WAITLIST_CHUNK_SIZE) {
    const chunk = items.slice(start, start + WAITLIST_CHUNK_SIZE);
    const results = await Promise.allSettled(chunk.map((item) => worker(item)));
    let firstFailure: PromiseRejectedResult | undefined;
    results.forEach((result, i) => {
      if (result.status === 'fulfilled') {
        onSuccess(chunk[i]);
      } else {
        onFailure(chunk[i], result.reason);
        firstFailure ??= result;
      }
    });
    if (firstFailure) {
      throw firstFailure.reason;
    }
  }
};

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
 * True when the application must be skipped by bulk actions: it is marked or reviewed as a
 * duplicate, or it belongs to an unresolved flagged set (pending review).
 */
export const isPendingReviewOrDuplicate = (
  application: WaitlistApplicationRow,
): boolean =>
  application.markedAsDuplicate ||
  application.reviewStatus === ApplicationReviewStatusEnum.duplicate ||
  application.applicationFlaggedSet.length > 0;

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
      !isPendingReviewOrDuplicate(application);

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

    this.runWaitlistJob(
      {
        id: listing.id,
        name: listing.name,
        jurisdictionId: listing.jurisdictionId,
      },
      dto.applicationIds,
      requestingUser,
    ).catch((e) =>
      console.error(
        `Automated waitlist job crashed for listing ${listing.id}:`,
        e,
      ),
    );
    return { success: true };
  }

  /**
   * Moves the affected applications to the waitlist in rank order, then emails the requester the count.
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

      await runInChunks(
        inRankOrder,
        (application) =>
          this.moveToWaitlist(
            application.id,
            affectedPositions.get(application.id),
          ),
        () => {
          movedCount++;
        },
        (application, reason) =>
          console.error(
            `Automated waitlist failed to move application ${application.id}:`,
            reason,
          ),
      );
    } catch (e) {
      console.error(
        `Automated waitlist failed for listing ${listing.id} after moving ${movedCount} applications:`,
        e,
      );
      return;
    }

    try {
      await this.emailService.automatedWaitlistComplete(
        requestingUser,
        { id: listing.jurisdictionId },
        listing.name,
        movedCount,
      );
    } catch (e) {
      console.error(
        `Failed to send the automated waitlist email for listing ${listing.id}:`,
        e,
      );
    }
  }

  private async moveToWaitlist(
    applicationId: string,
    position: WaitlistPosition,
  ): Promise<void> {
    await this.snapshotService.createApplicationSnapshot(applicationId);
    await this.prisma.applications.update({
      where: { id: applicationId, status: ApplicationStatusEnum.submitted },
      data: {
        status: ApplicationStatusEnum.waitlist,
        conventionalUnitWaitlistNumber: position.cuwl,
        accessibleUnitWaitlistNumber: position.auwl,
      },
    });
  }
}
