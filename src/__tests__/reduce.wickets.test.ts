import { reduce } from '../reducer/reduce';
import { DEFAULT_RULES } from '../types/rules';
import { ball, extras, inningsStart } from './helpers';

describe('reduce — dismissals (spec §6)', () => {
  it('bowled: credited to the bowler, batter marked not-out=false, wickets += 1', () => {
    const state = reduce(DEFAULT_RULES, [
      inningsStart(),
      ball({
        over: 0,
        ballInOver: 0,
        dismissal: {
          kind: 'bowled',
          outBatterId: 'A',
          bowlerCredited: true,
          runsCompletedBeforeWicket: 0,
        },
      }),
    ]);
    const innings = state.innings[0]!;
    expect(innings.wickets).toBe(1);
    expect(innings.batters['A']?.notOut).toBe(false);
    expect(innings.bowlers['X']?.wickets).toBe(1);
    expect(innings.strikerId).toBeNull();
  });

  it('run out: not credited to the bowler, runs completed before the wicket stand', () => {
    const state = reduce(DEFAULT_RULES, [
      inningsStart(),
      ball({
        over: 0,
        ballInOver: 0,
        runsOffBat: 1,
        dismissal: {
          kind: 'run_out',
          outBatterId: 'B',
          bowlerCredited: false,
          runsCompletedBeforeWicket: 1,
        },
      }),
    ]);
    const innings = state.innings[0]!;
    expect(innings.runs).toBe(1);
    expect(innings.bowlers['X']?.wickets).toBe(0);
    expect(innings.batters['B']?.notOut).toBe(false);
    // The single's odd-run parity swaps ends first (B moves into the striker slot), then B's
    // (now the striker's) slot is cleared because B is the batter named out.
    expect(innings.strikerId).toBeNull();
    expect(innings.nonStrikerId).toBe('A');
  });

  it('a run-out on a no-ball still stands even though the delivery is illegal', () => {
    const state = reduce(DEFAULT_RULES, [
      inningsStart(),
      ball({
        over: 0,
        ballInOver: 0,
        deliveryType: 'noball',
        legal: false,
        extras: extras({ noBall: 1 }),
        dismissal: {
          kind: 'run_out',
          outBatterId: 'A',
          bowlerCredited: false,
          runsCompletedBeforeWicket: 0,
        },
      }),
    ]);
    expect(state.innings[0]?.wickets).toBe(1);
  });

  it('records fall of wickets with the score and overs at the moment of dismissal', () => {
    const state = reduce(DEFAULT_RULES, [
      inningsStart(),
      ball({ over: 0, ballInOver: 0, runsOffBat: 4 }),
      ball({
        over: 0,
        ballInOver: 1,
        dismissal: {
          kind: 'bowled',
          outBatterId: 'A',
          bowlerCredited: true,
          runsCompletedBeforeWicket: 0,
        },
      }),
    ]);
    const fow = state.innings[0]?.fallOfWickets[0];
    expect(fow?.score).toBe(4);
    expect(fow?.wicketNumber).toBe(1);
    expect(fow?.batterOutId).toBe('A');
  });

  it('obstructing the field is not credited to the bowler', () => {
    const state = reduce(DEFAULT_RULES, [
      inningsStart(),
      ball({
        over: 0,
        ballInOver: 0,
        dismissal: {
          kind: 'obstructing_field',
          outBatterId: 'A',
          bowlerCredited: false,
          runsCompletedBeforeWicket: 0,
        },
      }),
    ]);
    expect(state.innings[0]?.bowlers['X']?.wickets).toBe(0);
    expect(state.innings[0]?.wickets).toBe(1);
  });

  it('a run-out of the non-striker (strike unchanged) clears the non-striker slot', () => {
    const state = reduce(DEFAULT_RULES, [
      inningsStart(),
      ball({
        over: 0,
        ballInOver: 0,
        runsOffBat: 0, // even: no strike rotation, so B stays the non-striker throughout
        dismissal: {
          kind: 'run_out',
          outBatterId: 'B',
          bowlerCredited: false,
          runsCompletedBeforeWicket: 0,
        },
      }),
    ]);
    expect(state.innings[0]?.strikerId).toBe('A');
    expect(state.innings[0]?.nonStrikerId).toBeNull();
  });

  it('a caught dismissal clears the striker slot', () => {
    const state = reduce(DEFAULT_RULES, [
      inningsStart(),
      ball({
        over: 0,
        ballInOver: 0,
        dismissal: {
          kind: 'caught',
          outBatterId: 'A',
          fielderId: 'F1',
          bowlerCredited: true,
          runsCompletedBeforeWicket: 0,
        },
      }),
    ]);
    expect(state.innings[0]?.strikerId).toBeNull();
    expect(state.innings[0]?.nonStrikerId).toBe('B');
  });
});

describe('reduce — retirements (spec §6.12)', () => {
  it('retired hurt is not a dismissal: wickets unchanged, batter stays not-out', () => {
    const state = reduce(DEFAULT_RULES, [
      inningsStart(),
      { type: 'retire', inningsIndex: 0, batterId: 'A', kind: 'hurt' },
    ]);
    const innings = state.innings[0]!;
    expect(innings.wickets).toBe(0);
    expect(innings.batters['A']?.notOut).toBe(true);
    expect(innings.strikerId).toBeNull();
  });

  it('retired out counts as a wicket with no bowler credit', () => {
    const state = reduce(DEFAULT_RULES, [
      inningsStart(),
      { type: 'retire', inningsIndex: 0, batterId: 'A', kind: 'out' },
    ]);
    const innings = state.innings[0]!;
    expect(innings.wickets).toBe(1);
    expect(innings.batters['A']?.notOut).toBe(false);
    expect(innings.batters['A']?.dismissal?.kind).toBe('retired_out');
  });

  it('a batter can resume after retiring hurt via new_batter', () => {
    const state = reduce(DEFAULT_RULES, [
      inningsStart(),
      { type: 'retire', inningsIndex: 0, batterId: 'A', kind: 'hurt' },
      { type: 'new_batter', inningsIndex: 0, batterId: 'C', atEnd: 'striker' },
      { type: 'new_batter', inningsIndex: 0, batterId: 'A', atEnd: 'striker' },
    ]);
    expect(state.innings[0]?.strikerId).toBe('A');
    expect(state.innings[0]?.batters['A']?.notOut).toBe(true);
  });
});

describe('reduce — new_batter / new_bowler', () => {
  it('a new batter fills the vacant striker slot after a wicket', () => {
    const state = reduce(DEFAULT_RULES, [
      inningsStart(),
      ball({
        over: 0,
        ballInOver: 0,
        dismissal: {
          kind: 'bowled',
          outBatterId: 'A',
          bowlerCredited: true,
          runsCompletedBeforeWicket: 0,
        },
      }),
      { type: 'new_batter', inningsIndex: 0, batterId: 'C', atEnd: 'striker' },
    ]);
    expect(state.innings[0]?.strikerId).toBe('C');
  });

  it('a new bowler updates currentBowlerId', () => {
    const state = reduce(DEFAULT_RULES, [
      inningsStart(),
      { type: 'new_bowler', inningsIndex: 0, bowlerId: 'Y' },
    ]);
    expect(state.innings[0]?.currentBowlerId).toBe('Y');
  });

  it('a new batter can fill the non-striker end', () => {
    const state = reduce(DEFAULT_RULES, [
      inningsStart(),
      ball({
        over: 0,
        ballInOver: 0,
        runsOffBat: 0,
        dismissal: {
          kind: 'run_out',
          outBatterId: 'B',
          bowlerCredited: false,
          runsCompletedBeforeWicket: 0,
        },
      }),
      { type: 'new_batter', inningsIndex: 0, batterId: 'C', atEnd: 'nonStriker' },
    ]);
    expect(state.innings[0]?.nonStrikerId).toBe('C');
  });
});

describe('reduce — multiple innings', () => {
  it('returns innings sorted by index regardless of start order', () => {
    const state = reduce(DEFAULT_RULES, [
      inningsStart({ inningsIndex: 1, battingTeamId: 'team-B' }),
      inningsStart({ inningsIndex: 0, battingTeamId: 'team-A' }),
    ]);
    expect(state.innings.map((i) => i.inningsIndex)).toEqual([0, 1]);
    expect(state.innings[0]?.battingTeamId).toBe('team-A');
    expect(state.innings[1]?.battingTeamId).toBe('team-B');
  });
});
