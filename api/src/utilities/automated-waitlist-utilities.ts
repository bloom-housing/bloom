import { ApplicationStatusEnum } from '@prisma/client';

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

export const WAITLIST_CHUNK_SIZE = 100;

/**
 * Runs `worker` over `items` in sequential chunks of WAITLIST_CHUNK_SIZE, in parallel within a
 * chunk. Reports each outcome, then throws the first failure of a chunk so later chunks never run.
 */
export const runInChunks = async <T, R = void>(
  items: T[],
  worker: (item: T) => Promise<R>,
  onSuccess: (item: T, result: R) => void,
  onFailure: (item: T, reason: unknown) => void,
): Promise<void> => {
  for (let start = 0; start < items.length; start += WAITLIST_CHUNK_SIZE) {
    const chunk = items.slice(start, start + WAITLIST_CHUNK_SIZE);
    const results = await Promise.allSettled(chunk.map((item) => worker(item)));
    let firstFailure: PromiseRejectedResult | undefined;
    results.forEach((result, i) => {
      if (result.status === 'fulfilled') {
        onSuccess(chunk[i], result.value);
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
 * - submitted → waitlist numbers ranked applications with assignWaitlistPositions (no
 *   renumbering of existing holders) and puts unranked ones at the bottom;
 * - every other transition changes no numbers.
 * Unranked applications get no CUWL on AUWL-only listings. Returns only the changed applications.
 */
export const applyWaitlistMoves = (
  applications: BulkWaitlistApplication[],
  targetIds: string[],
  toStatus: ApplicationStatusEnum,
  options: { auwlOnly: boolean },
): Map<string, WaitlistNumbers> => {
  // Working copy of every application's numbers; the inputs stay untouched for the final diff.
  const numbers = new Map<string, WaitlistNumbers>(
    applications.map((application) => [
      application.id,
      { cuwl: application.cuwl, auwl: application.auwl },
    ]),
  );
  // Targets are processed in lottery order.
  const targetSet = new Set(targetIds);
  const targets = applications
    .filter((application) => targetSet.has(application.id))
    .sort(compareLotteryPosition);

  // Moves every holder on `list` that comes after `pivot` in lottery order by `delta`.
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

  // Puts `target` on `list` right after the holders ahead of it, pushing the rest down.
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

  // Next free number at the end of `list`.
  const bottomOf = (list: WaitlistList) =>
    applications.reduce(
      (max, application) =>
        Math.max(max, numbers.get(application.id)[list] ?? 0),
      0,
    ) + 1;

  const getsCuwl = (application: BulkWaitlistApplication) =>
    !(options.auwlOnly && application.rank === null);

  if (toStatus !== ApplicationStatusEnum.waitlist) {
    // Leaving the waitlist: free each held number and close the gap behind it.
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
    // Entering the waitlist: start from no numbers so stale ones are never counted or shifted.
    for (const target of [...returning, ...submitted]) {
      numbers.set(target.id, { cuwl: null, auwl: null });
    }

    // declined / waitlistDeclined → waitlist: insert at lottery position, push later holders down.
    for (const target of returning) {
      if (getsCuwl(target)) {
        insertAt('cuwl', target);
      }
      if (target.hasAccessibilityNeed) {
        insertAt('auwl', target);
      }
    }

    // Ranked submitted applications are numbered by rank; current holders keep their numbers.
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

    // Unranked new applications go to the bottom of each list they qualify for.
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

  // Report only the applications whose numbers actually changed.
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
