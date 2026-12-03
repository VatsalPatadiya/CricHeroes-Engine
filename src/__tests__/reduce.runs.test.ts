import { reduce } from '../reducer/reduce';
import { DEFAULT_RULES } from '../types/rules';
import { ball, extras, inningsStart } from './helpers';

describe('reduce — runs off the bat', () => {
  it('starts an innings with the opening pair on strike', () => {
    const state = reduce(DEFAULT_RULES, [inningsStart()]);
    expect(state.innings[0]?.strikerId).toBe('A');
    expect(state.innings[0]?.nonStrikerId).toBe('B');
    expect(state.innings[0]?.currentBowlerId).toBe('X');
  });

  it('a dot ball adds no runs and faces one ball', () => {
    const state = reduce(DEFAULT_RULES, [inningsStart(), ball({ over: 0, ballInOver: 0 })]);
    const innings = state.innings[0]!;
    expect(innings.runs).toBe(0);
    expect(innings.batters['A']?.ballsFaced).toBe(1);
  });

  it('a single is credited to the striker and rotates strike', () => {
    const state = reduce(DEFAULT_RULES, [
      inningsStart(),
      ball({ over: 0, ballInOver: 0, runsOffBat: 1 }),
    ]);
    const innings = state.innings[0]!;
    expect(innings.runs).toBe(1);
    expect(innings.batters['A']?.runs).toBe(1);
    expect(innings.strikerId).toBe('B');
    expect(innings.nonStrikerId).toBe('A');
  });

  it('a double does not rotate strike', () => {
    const state = reduce(DEFAULT_RULES, [
      inningsStart(),
      ball({ over: 0, ballInOver: 0, runsOffBat: 2 }),
    ]);
    const innings = state.innings[0]!;
    expect(innings.strikerId).toBe('A');
  });

  it('a boundary four counts as 4 runs, even, and does not rotate strike', () => {
    const state = reduce(DEFAULT_RULES, [
      inningsStart(),
      ball({ over: 0, ballInOver: 0, runsOffBat: 4 }),
    ]);
    const innings = state.innings[0]!;
    expect(innings.runs).toBe(4);
    expect(innings.batters['A']?.fours).toBe(1);
    expect(innings.strikerId).toBe('A');
  });

  it('a six counts as 6 runs and does not rotate strike', () => {
    const state = reduce(DEFAULT_RULES, [
      inningsStart(),
      ball({ over: 0, ballInOver: 0, runsOffBat: 6 }),
    ]);
    const innings = state.innings[0]!;
    expect(innings.runs).toBe(6);
    expect(innings.batters['A']?.sixes).toBe(1);
    expect(innings.strikerId).toBe('A');
  });

  it('a three rotates strike (odd)', () => {
    const state = reduce(DEFAULT_RULES, [
      inningsStart(),
      ball({ over: 0, ballInOver: 0, runsOffBat: 3 }),
    ]);
    expect(state.innings[0]?.strikerId).toBe('B');
  });

  it('accumulates team total across several balls', () => {
    const state = reduce(DEFAULT_RULES, [
      inningsStart(),
      ball({ over: 0, ballInOver: 0, runsOffBat: 1 }),
      ball({ over: 0, ballInOver: 1, runsOffBat: 4, strikerId: 'B', nonStrikerId: 'A' }),
      ball({ over: 0, ballInOver: 2, runsOffBat: 0, strikerId: 'B', nonStrikerId: 'A' }),
    ]);
    expect(state.innings[0]?.runs).toBe(5);
  });

  it('bowler-charged runs equal runs off bat when there are no extras', () => {
    const state = reduce(DEFAULT_RULES, [
      inningsStart(),
      ball({ over: 0, ballInOver: 0, runsOffBat: 4 }),
    ]);
    expect(state.innings[0]?.bowlers['X']?.runsConceded).toBe(4);
  });

  it('counts a dot ball toward the bowler dot-ball tally', () => {
    const state = reduce(DEFAULT_RULES, [inningsStart(), ball({ over: 0, ballInOver: 0 })]);
    expect(state.innings[0]?.bowlers['X']?.dotBalls).toBe(1);
  });

  it('invariant: team total equals sum of batter runs plus all extras', () => {
    const events = [
      inningsStart(),
      ball({ over: 0, ballInOver: 0, runsOffBat: 1 }),
      ball({ over: 0, ballInOver: 1, runsOffBat: 4, strikerId: 'B', nonStrikerId: 'A' }),
      ball({
        over: 0,
        ballInOver: 2,
        strikerId: 'B',
        nonStrikerId: 'A',
        deliveryType: 'wide' as const,
        legal: false,
        extras: extras({ wide: 1 }),
      }),
    ];
    const state = reduce(DEFAULT_RULES, events);
    const innings = state.innings[0]!;
    const batterSum = Object.values(innings.batters).reduce((sum, b) => sum + b.runs, 0);
    const extrasSum =
      innings.extras.wide +
      innings.extras.noBall +
      innings.extras.bye +
      innings.extras.legBye +
      innings.extras.penalty;
    expect(innings.runs).toBe(batterSum + extrasSum);
  });
});
