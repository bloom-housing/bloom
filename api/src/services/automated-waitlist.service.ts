import {
  ApplicationReviewStatusEnum,
  ApplicationStatusEnum,
} from '@prisma/client';

export type WaitlistApplicationRow = {
  id: string;
  status: ApplicationStatusEnum;
  conventionalUnitWaitlistNumber: number | null;
  accessibleUnitWaitlistNumber: number | null;
  markedAsDuplicate: boolean;
  reviewStatus: ApplicationReviewStatusEnum;
  accessibility: {
    mobility: boolean | null;
    vision: boolean | null;
    hearing: boolean | null;
    hearingAndVision: boolean | null;
  } | null;
  // Only the raw (non-preference) lottery position, so at most one entry
  applicationLotteryPositions: { ordinal: number }[];
  // Only flagged sets that are not resolved
  applicationFlaggedSet: { id: string }[];
};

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

// number = 1 + how many entries have a strictly lower rank, so tied ranks share a number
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

  const positions = new Map<string, WaitlistPosition>();
  for (const application of affected) {
    positions.set(application.id, {
      cuwl: cuwlNumbers.get(application.id),
      auwl: application.hasAccessibilityNeed
        ? auwlNumbers.get(application.id)
        : null,
    });
  }
  return positions;
};
