import { ApplicationStatusEnum } from '@prisma/client';
import {
  applyWaitlistMoves,
  assignWaitlistPositions,
  BulkWaitlistApplication,
  WaitlistCandidate,
  WaitlistHolder,
} from '../../../src/utilities/automated-waitlist-utilities';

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
