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
import { AutomatedWaitlistBulkUpdateDTO } from '../dtos/applications/automated-waitlist-bulk-update.dto';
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

export type BulkWaitlistApplication = {
  id: string;
  status: ApplicationStatusEnum;
  rank: number | null;
  submissionDate: Date | null;
  hasAccessibilityNeed: boolean;
  cuwl: number | null;
  auwl: number | null;
};

export type WaitlistNumbers = { cuwl: number | null; auwl: number | null };

type WaitlistList = keyof WaitlistNumbers;

const WAITLIST_LISTS: WaitlistList[] = ['cuwl', 'auwl'];

const RETURNING_STATUSES: ApplicationStatusEnum[] = [
  ApplicationStatusEnum.declined,
  ApplicationStatusEnum.waitlistDeclined,
];

/**
 * Orders applications by lottery position: ranked by rank, then unranked (new) applications by
 * submission date, then by id so the order is total.
 */
export const compareLotteryPosition = (
  a: BulkWaitlistApplication,
  b: BulkWaitlistApplication,
): number => {
  if ((a.rank === null) !== (b.rank === null)) {
    return a.rank === null ? 1 : -1;
  }
  // Raw lottery ranks are a permutation, so equal ranks should not occur; the tie-breaks below
  // only keep the order total.
  if (a.rank !== null && a.rank !== b.rank) {
    return a.rank - b.rank;
  }
  const aTime = a.submissionDate?.getTime() ?? Number.MAX_SAFE_INTEGER;
  const bTime = b.submissionDate?.getTime() ?? Number.MAX_SAFE_INTEGER;
  if (aTime !== bTime) {
    return aTime - bTime;
  }
  return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
};

/**
 * Computes the CUWL/AUWL changes caused by moving `targetIds` to `toStatus`:
 * - leaving the waitlist clears the target's numbers and moves up (-1) every holder with a
 *   greater lottery position on each list the target held;
 * - returning from declined / waitlistDeclined inserts the target at its lottery position and
 *   moves down (+1) every holder after it;
 * - submitted → waitlist uses part 1 numbering for ranked applications and puts unranked ones
 *   at the bottom;
 * - every other transition changes no numbers.
 * Unranked applications get no CUWL on AUWL-only listings. Returns only the changed applications.
 */
export const applyWaitlistMoves = (
  applications: BulkWaitlistApplication[],
  targetIds: string[],
  toStatus: ApplicationStatusEnum,
  options: { auwlOnly: boolean },
): Map<string, WaitlistNumbers> => {
  const numbers = new Map<string, WaitlistNumbers>(
    applications.map((application) => [
      application.id,
      { cuwl: application.cuwl, auwl: application.auwl },
    ]),
  );
  const targetSet = new Set(targetIds);
  const targets = applications
    .filter((application) => targetSet.has(application.id))
    .sort(compareLotteryPosition);

  const shiftAfter = (
    list: WaitlistList,
    pivot: BulkWaitlistApplication,
    delta: 1 | -1,
  ) => {
    for (const other of applications) {
      const current = numbers.get(other.id);
      if (
        other.id !== pivot.id &&
        current[list] !== null &&
        compareLotteryPosition(other, pivot) > 0
      ) {
        current[list] += delta;
      }
    }
  };

  const insertAt = (list: WaitlistList, target: BulkWaitlistApplication) => {
    let ahead = 0;
    for (const other of applications) {
      if (
        other.id !== target.id &&
        numbers.get(other.id)[list] !== null &&
        compareLotteryPosition(other, target) < 0
      ) {
        ahead++;
      }
    }
    shiftAfter(list, target, 1);
    numbers.get(target.id)[list] = ahead + 1;
  };

  const bottomOf = (list: WaitlistList) =>
    applications.reduce(
      (max, application) =>
        Math.max(max, numbers.get(application.id)[list] ?? 0),
      0,
    ) + 1;

  const getsCuwl = (application: BulkWaitlistApplication) =>
    !(options.auwlOnly && application.rank === null);

  if (toStatus !== ApplicationStatusEnum.waitlist) {
    // Shifts follow lottery position, not current numbers, so exits can run in any order.
    const exits = targets.filter(
      (target) => target.status === ApplicationStatusEnum.waitlist,
    );
    for (const target of exits) {
      const own = numbers.get(target.id);
      for (const list of WAITLIST_LISTS) {
        if (own[list] !== null) {
          shiftAfter(list, target, -1);
          own[list] = null;
        }
      }
    }
  } else {
    const returning = targets.filter((target) =>
      RETURNING_STATUSES.includes(target.status),
    );
    const submitted = targets.filter(
      (target) => target.status === ApplicationStatusEnum.submitted,
    );
    // Applications outside the waitlist hold no position; drop any stale numbers before
    // anyone is inserted so they are never counted or shifted.
    for (const target of [...returning, ...submitted]) {
      numbers.set(target.id, { cuwl: null, auwl: null });
    }

    for (const target of returning) {
      if (getsCuwl(target)) {
        insertAt('cuwl', target);
      }
      if (target.hasAccessibilityNeed) {
        insertAt('auwl', target);
      }
    }

    const rankedSubmitted = submitted.filter((target) => target.rank !== null);
    if (rankedSubmitted.length > 0) {
      const rankedIds = new Set(rankedSubmitted.map((target) => target.id));
      const holders: WaitlistHolder[] = applications
        .filter(
          (application) =>
            !rankedIds.has(application.id) && application.rank !== null,
        )
        .map((application) => ({
          id: application.id,
          rank: application.rank as number,
          ...numbers.get(application.id),
        }))
        .filter((holder) => holder.cuwl !== null || holder.auwl !== null);
      const positions = assignWaitlistPositions(
        holders,
        rankedSubmitted.map((target) => ({
          id: target.id,
          rank: target.rank as number,
          hasAccessibilityNeed: target.hasAccessibilityNeed,
        })),
      );
      positions.forEach((position, id) =>
        numbers.set(id, { cuwl: position.cuwl, auwl: position.auwl }),
      );
    }

    for (const target of submitted.filter((s) => s.rank === null)) {
      const own = numbers.get(target.id);
      if (getsCuwl(target)) {
        own.cuwl = bottomOf('cuwl');
      }
      if (target.hasAccessibilityNeed) {
        own.auwl = bottomOf('auwl');
      }
    }
  }

  const changed = new Map<string, WaitlistNumbers>();
  for (const application of applications) {
    const current = numbers.get(application.id);
    if (
      current.cuwl !== application.cuwl ||
      current.auwl !== application.auwl
    ) {
      changed.set(application.id, current);
    }
  }
  return changed;
};

export const bulkUpdateApplicationSelect = {
  ...waitlistApplicationSelect,
  submissionDate: true,
} satisfies Prisma.ApplicationsSelect;

export type BulkUpdateApplicationRow = Prisma.ApplicationsGetPayload<{
  select: typeof bulkUpdateApplicationSelect;
}>;

export const toBulkWaitlistApplication = (
  row: BulkUpdateApplicationRow,
): BulkWaitlistApplication => ({
  id: row.id,
  status: row.status,
  rank: row.applicationLotteryPositions[0]?.ordinal ?? null,
  submissionDate: row.submissionDate,
  hasAccessibilityNeed: hasAccessibilityNeed(row.accessibility),
  cuwl: row.conventionalUnitWaitlistNumber,
  auwl: row.accessibleUnitWaitlistNumber,
});

const waitlistNumberFields = (numbers: WaitlistNumbers | undefined) =>
  numbers
    ? {
        conventionalUnitWaitlistNumber: numbers.cuwl,
        accessibleUnitWaitlistNumber: numbers.auwl,
      }
    : {};

type BulkUpdateWrite = {
  id: string;
  isTarget: boolean;
  data: Prisma.ApplicationsUpdateInput;
};

export type WaitlistListing = {
  id: string;
  name: string;
  jurisdictionId: string;
};

export type BulkUpdateListing = WaitlistListing & {
  accessibleUnitWaitlistOnly: boolean;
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

  /**
   * Checks the request, starts the bulk status update in the background, and returns without
   * waiting. The requester is emailed the result when the work ends.
   */
  async bulkUpdateStatus(
    dto: AutomatedWaitlistBulkUpdateDTO,
    requestingUser: User,
  ): Promise<SuccessDTO> {
    const listing = await this.prisma.listings.findUnique({
      select: {
        id: true,
        name: true,
        jurisdictionId: true,
        accessibleUnitWaitlistOnly: true,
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

    this.runBulkUpdateJob(
      {
        id: listing.id,
        name: listing.name,
        jurisdictionId: listing.jurisdictionId,
        accessibleUnitWaitlistOnly: !!listing.accessibleUnitWaitlistOnly,
      },
      dto,
      requestingUser,
    ).catch((e) =>
      console.error(
        `Automated waitlist bulk update crashed for listing ${listing.id}:`,
        e,
      ),
    );
    return { success: true };
  }

  /**
   * Applies the requested status and reasons, renumbers CUWL/AUWL, snapshots and writes every
   * changed application, then emails the requester the result.
   */
  async runBulkUpdateJob(
    listing: BulkUpdateListing,
    dto: AutomatedWaitlistBulkUpdateDTO,
    requestingUser: User,
  ): Promise<void> {
    let updatedCount = 0;
    let affectedCount = 0;
    let skippedCount = 0;

    try {
      const rows = await this.prisma.applications.findMany({
        select: bulkUpdateApplicationSelect,
        where: { listingId: listing.id, deletedAt: null },
      });

      const requested = new Map(
        dto.applications.map((application) => [application.id, application]),
      );
      const targetIds: string[] = [];
      for (const row of rows) {
        if (!requested.has(row.id)) {
          continue;
        }
        if (isPendingReviewOrDuplicate(row)) {
          skippedCount++;
        } else {
          targetIds.push(row.id);
        }
      }

      const changedNumbers = applyWaitlistMoves(
        rows.map(toBulkWaitlistApplication),
        targetIds,
        dto.status,
        { auwlOnly: listing.accessibleUnitWaitlistOnly },
      );

      const targetSet = new Set(targetIds);
      const writes: BulkUpdateWrite[] = targetIds.map((id) => {
        const entry = requested.get(id);
        return {
          id,
          isTarget: true,
          data: {
            status: dto.status,
            applicationDeclineReason: entry.applicationDeclineReason ?? null,
            applicationDeclineReasonAdditionalDetails:
              entry.applicationDeclineReasonAdditionalDetails ?? null,
            ...waitlistNumberFields(changedNumbers.get(id)),
          },
        };
      });
      changedNumbers.forEach((numbers, id) => {
        if (!targetSet.has(id)) {
          writes.push({
            id,
            isTarget: false,
            data: waitlistNumberFields(numbers),
          });
        }
      });

      await runInChunks(
        writes,
        async (write) => {
          await this.snapshotService.createApplicationSnapshot(write.id);
          await this.prisma.applications.update({
            where: { id: write.id },
            data: write.data,
          });
        },
        (write) => {
          affectedCount++;
          if (write.isTarget) {
            updatedCount++;
          }
        },
        (write, reason) =>
          console.error(
            `Automated waitlist bulk update failed for application ${write.id}:`,
            reason,
          ),
      );
    } catch (e) {
      console.error(
        `Automated waitlist bulk update failed for listing ${listing.id} after changing ${affectedCount} applications:`,
        e,
      );
      await this.sendBulkUpdateEmail(listing, () =>
        this.emailService.automatedWaitlistBulkUpdateFailed(
          requestingUser,
          { id: listing.jurisdictionId },
          listing.name,
          { affectedCount },
        ),
      );
      return;
    }

    await this.sendBulkUpdateEmail(listing, () =>
      this.emailService.automatedWaitlistBulkUpdateComplete(
        requestingUser,
        { id: listing.jurisdictionId },
        listing.name,
        { updatedCount, skippedCount },
      ),
    );
  }

  private async sendBulkUpdateEmail(
    listing: BulkUpdateListing,
    send: () => Promise<void>,
  ): Promise<void> {
    try {
      await send();
    } catch (e) {
      console.error(
        `Failed to send the automated waitlist bulk update email for listing ${listing.id}:`,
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
