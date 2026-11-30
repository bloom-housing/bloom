import {
  ApplicationReviewStatusEnum,
  ApplicationStatusEnum,
} from '@prisma/client';
import { randomUUID } from 'crypto';
import {
  assignWaitlistPositions,
  selectAffectedApplications,
  WaitlistApplicationRow,
  WaitlistCandidate,
  WaitlistHolder,
} from '../../../src/services/automated-waitlist.service';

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

describe('assignWaitlistPositions', () => {
  it('gives rank 100 with three lower-ranked holders CUWL 4', () => {
    const positions = assignWaitlistPositions(
      [holder('h1', 5, 1), holder('h2', 10, 2), holder('h3', 50, 3)],
      [candidate('x', 100)],
    );

    expect(positions.get('x')).toEqual({ cuwl: 4, auwl: null });
  });

  it('numbers the worked example from the spec', () => {
    const positions = assignWaitlistPositions(
      [holder('h', 5, 1)],
      [candidate('a', 20), candidate('b', 40, true), candidate('c', 100, true)],
    );

    expect(positions).toEqual(
      new Map([
        ['a', { cuwl: 2, auwl: null }],
        ['b', { cuwl: 3, auwl: 1 }],
        ['c', { cuwl: 4, auwl: 2 }],
      ]),
    );
  });

  it('counts existing holders but never returns numbers for them', () => {
    const positions = assignWaitlistPositions(
      [holder('h', 50, 1)],
      [candidate('a', 10)],
    );

    expect(positions.get('a')).toEqual({ cuwl: 1, auwl: null });
    expect(positions.has('h')).toBe(false);
  });

  it('gives AUWL only to applications with an accessibility need', () => {
    const positions = assignWaitlistPositions(
      [holder('h', 1, 1, 1)],
      [candidate('noNeed', 10), candidate('need', 20, true)],
    );

    expect(positions.get('noNeed')).toEqual({ cuwl: 2, auwl: null });
    expect(positions.get('need')).toEqual({ cuwl: 3, auwl: 2 });
  });

  it('numbers CUWL and AUWL independently', () => {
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

  it('returns an empty map when nothing is affected', () => {
    expect(assignWaitlistPositions([holder('h', 1, 1)], []).size).toBe(0);
  });
});

describe('selectAffectedApplications', () => {
  it('only selects submitted applications', () => {
    const submitted = row({ rank: 1 });
    const declined = row({ rank: 2, status: ApplicationStatusEnum.declined });
    const waitlisted = row({ rank: 3, status: ApplicationStatusEnum.waitlist });

    const { affected } = selectAffectedApplications([
      submitted,
      declined,
      waitlisted,
    ]);

    expect(affected.map((a) => a.id)).toEqual([submitted.id]);
  });

  it('narrows to applicationIds and ignores ids not on the listing', () => {
    const first = row({ rank: 1 });
    const second = row({ rank: 2 });

    const { affected } = selectAffectedApplications(
      [first, second],
      [second.id, randomUUID()],
    );

    expect(affected.map((a) => a.id)).toEqual([second.id]);
  });

  it('skips applications marked as duplicate or reviewed as duplicate', () => {
    const marked = row({ rank: 1, markedAsDuplicate: true });
    const reviewed = row({
      rank: 2,
      reviewStatus: ApplicationReviewStatusEnum.duplicate,
    });
    const clean = row({ rank: 3 });

    const { affected } = selectAffectedApplications([marked, reviewed, clean]);

    expect(affected.map((a) => a.id)).toEqual([clean.id]);
  });

  it('skips applications in an unresolved flagged set', () => {
    const flagged = row({ rank: 1, applicationFlaggedSet: [{ id: 'afs' }] });
    const clean = row({ rank: 2 });

    const { affected } = selectAffectedApplications([flagged, clean]);

    expect(affected.map((a) => a.id)).toEqual([clean.id]);
  });

  it('skips unranked applications', () => {
    const unranked = row({ rank: null });
    const ranked = row({ rank: 4 });

    const { affected } = selectAffectedApplications([unranked, ranked]);

    expect(affected).toEqual([
      { id: ranked.id, rank: 4, hasAccessibilityNeed: false },
    ]);
  });

  it('detects an accessibility need from mobility, vision, hearing or hearingAndVision', () => {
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

  it('returns ranked non-affected applications with a number as holders, and ignores unranked ones', () => {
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
