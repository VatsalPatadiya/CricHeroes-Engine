import { reduce } from '../reducer/reduce';
import { DEFAULT_RULES } from '../types/rules';
import { ball, inningsStart } from './helpers';

describe('reduce — edit and undo by supersession (spec §13)', () => {
  it('undo last ball: a correction with supersedes replaces the original', () => {
    const original = ball({ id: 'b1', over: 0, ballInOver: 0, runsOffBat: 4 });
    const correction = ball({ id: 'b2', over: 0, ballInOver: 0, runsOffBat: 1, supersedes: 'b1' });
    const state = reduce(DEFAULT_RULES, [inningsStart(), original, correction]);
    expect(state.innings[0]?.runs).toBe(1);
    expect(state.innings[0]?.batters['A']?.fours).toBe(0);
  });

  it('editing a past ball recomputes everything downstream deterministically', () => {
    const b1 = ball({ id: 'b1', over: 0, ballInOver: 0, runsOffBat: 1 });
    const b2 = ball({
      id: 'b2',
      over: 0,
      ballInOver: 1,
      runsOffBat: 4,
      strikerId: 'B',
      nonStrikerId: 'A',
    });
    const correctedB1 = ball({ id: 'b3', over: 0, ballInOver: 0, runsOffBat: 0, supersedes: 'b1' });

    const state = reduce(DEFAULT_RULES, [inningsStart(), b1, b2, correctedB1]);
    const innings = state.innings[0]!;
    // b1 corrected to a dot: no rotation after ball 1, so A still faces ball 2, not B.
    expect(innings.batters['A']?.runs).toBe(0);
    expect(innings.runs).toBe(0 + 4);
  });

  it('a chain of two corrections keeps only the final version', () => {
    const b1 = ball({ id: 'b1', over: 0, ballInOver: 0, runsOffBat: 1 });
    const b2 = ball({ id: 'b2', over: 0, ballInOver: 0, runsOffBat: 2, supersedes: 'b1' });
    const b3 = ball({ id: 'b3', over: 0, ballInOver: 0, runsOffBat: 6, supersedes: 'b2' });
    const state = reduce(DEFAULT_RULES, [inningsStart(), b1, b2, b3]);
    expect(state.innings[0]?.runs).toBe(6);
  });

  it('replaying the full event log twice yields identical state (determinism, invariant #6)', () => {
    const events = [
      inningsStart(),
      ball({ id: 'b1', over: 0, ballInOver: 0, runsOffBat: 1 }),
      ball({ id: 'b2', over: 0, ballInOver: 1, runsOffBat: 4, strikerId: 'B', nonStrikerId: 'A' }),
    ];
    const first = reduce(DEFAULT_RULES, events);
    const second = reduce(DEFAULT_RULES, events);
    expect(first).toEqual(second);
  });
});

describe('reduce — free hit (spec §7.4)', () => {
  it('flags the delivery after a no-ball as a free hit', () => {
    const state = reduce(DEFAULT_RULES, [
      inningsStart(),
      ball({
        over: 0,
        ballInOver: 0,
        deliveryType: 'noball',
        legal: false,
        extras: { wide: 0, noBall: 1, bye: 0, legBye: 0, penalty: 0 },
      }),
    ]);
    expect(state.innings[0]?.isFreeHitNext).toBe(true);
  });

  it('a free hit that is itself a wide carries the free hit forward', () => {
    const state = reduce(DEFAULT_RULES, [
      inningsStart(),
      ball({
        over: 0,
        ballInOver: 0,
        deliveryType: 'wide',
        legal: false,
        isFreeHit: true,
        extras: { wide: 1, noBall: 0, bye: 0, legBye: 0, penalty: 0 },
      }),
    ]);
    expect(state.innings[0]?.isFreeHitNext).toBe(true);
  });

  it('a normal legal delivery clears the free-hit flag', () => {
    const state = reduce(DEFAULT_RULES, [
      inningsStart(),
      ball({ over: 0, ballInOver: 0, isFreeHit: true }),
    ]);
    expect(state.innings[0]?.isFreeHitNext).toBe(false);
  });

  it('freeHitOnNoBall=false never sets the flag', () => {
    const rules = { ...DEFAULT_RULES, freeHitOnNoBall: false };
    const state = reduce(rules, [
      inningsStart(),
      ball({
        over: 0,
        ballInOver: 0,
        deliveryType: 'noball',
        legal: false,
        extras: { wide: 0, noBall: 1, bye: 0, legBye: 0, penalty: 0 },
      }),
    ]);
    expect(state.innings[0]?.isFreeHitNext).toBe(false);
  });
});

describe('reduce — innings_end and match_result passthrough', () => {
  it('marks an innings ended with its reason', () => {
    const state = reduce(DEFAULT_RULES, [
      inningsStart(),
      { type: 'innings_end', inningsIndex: 0, reason: 'overs_complete' },
    ]);
    expect(state.innings[0]?.ended).toBe(true);
    expect(state.innings[0]?.endReason).toBe('overs_complete');
  });

  it('records a match_result event verbatim', () => {
    const state = reduce(DEFAULT_RULES, [
      inningsStart(),
      {
        type: 'match_result',
        result: { kind: 'win_by_runs', winningTeamId: 'team-A', margin: 23, marginUnit: 'runs' },
      },
    ]);
    expect(state.result?.kind).toBe('win_by_runs');
    expect(state.result?.margin).toBe(23);
  });

  it('records a revised target on the chasing innings', () => {
    const state = reduce(DEFAULT_RULES, [
      inningsStart({ inningsIndex: 1 }),
      { type: 'revised_target', inningsIndex: 1, target: 142, overs: 16 },
    ]);
    expect(state.innings[0]?.target).toBe(142);
    expect(state.innings[0]?.targetOvers).toBe(16);
  });
});
