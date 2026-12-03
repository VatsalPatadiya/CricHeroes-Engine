import { reduce } from '../reducer/reduce';
import { MatchEvent } from '../types/events';
import { DEFAULT_RULES } from '../types/rules';
import { ball, extras, inningsStart } from './helpers';

describe('reduce — extras (spec §5.2)', () => {
  it('a wide adds the penalty to extras and the team total, not an off-bat run, and is not legal', () => {
    const state = reduce(DEFAULT_RULES, [
      inningsStart(),
      ball({
        over: 0,
        ballInOver: 0,
        deliveryType: 'wide',
        legal: false,
        extras: extras({ wide: 1 }),
      }),
    ]);
    const innings = state.innings[0]!;
    expect(innings.runs).toBe(1);
    expect(innings.extras.wide).toBe(1);
    expect(innings.legalBalls).toBe(0);
    expect(innings.batters['A']?.runs).toBe(0);
  });

  it('a wide does not count a ball faced', () => {
    const state = reduce(DEFAULT_RULES, [
      inningsStart(),
      ball({
        over: 0,
        ballInOver: 0,
        deliveryType: 'wide',
        legal: false,
        extras: extras({ wide: 1 }),
      }),
    ]);
    expect(state.innings[0]?.batters['A']?.ballsFaced).toBe(0);
  });

  it('a wide with one run run (total 2) rotates strike by the run-run parity', () => {
    const state = reduce(DEFAULT_RULES, [
      inningsStart(),
      ball({
        over: 0,
        ballInOver: 0,
        deliveryType: 'wide',
        legal: false,
        extras: extras({ wide: 2 }),
      }),
    ]);
    // widePenalty=1 + 1 run run => 1 run physically run => odd => rotates
    expect(state.innings[0]?.strikerId).toBe('B');
  });

  it('the wide penalty alone (no runs run) does not rotate strike', () => {
    const state = reduce(DEFAULT_RULES, [
      inningsStart(),
      ball({
        over: 0,
        ballInOver: 0,
        deliveryType: 'wide',
        legal: false,
        extras: extras({ wide: 1 }),
      }),
    ]);
    expect(state.innings[0]?.strikerId).toBe('A');
  });

  it('a wide is charged to the bowler', () => {
    const state = reduce(DEFAULT_RULES, [
      inningsStart(),
      ball({
        over: 0,
        ballInOver: 0,
        deliveryType: 'wide',
        legal: false,
        extras: extras({ wide: 1 }),
      }),
    ]);
    expect(state.innings[0]?.bowlers['X']?.runsConceded).toBe(1);
    expect(state.innings[0]?.bowlers['X']?.wides).toBe(1);
  });

  it('a no-ball with runs off the bat credits the striker and counts as faced', () => {
    const state = reduce(DEFAULT_RULES, [
      inningsStart(),
      ball({
        over: 0,
        ballInOver: 0,
        deliveryType: 'noball',
        legal: false,
        runsOffBat: 4,
        extras: extras({ noBall: 1 }),
      }),
    ]);
    const innings = state.innings[0]!;
    expect(innings.runs).toBe(5); // 4 off bat + 1 no-ball penalty
    expect(innings.batters['A']?.runs).toBe(4);
    expect(innings.batters['A']?.ballsFaced).toBe(1);
    expect(innings.legalBalls).toBe(0);
  });

  it('a no-ball does not count toward the over', () => {
    const events: MatchEvent[] = [inningsStart()];
    for (let i = 0; i < 6; i += 1) {
      events.push(ball({ over: 0, ballInOver: i === 0 ? 0 : i, legal: true, runsOffBat: 0 }));
    }
    events.splice(
      1,
      0,
      ball({
        over: 0,
        ballInOver: 0,
        deliveryType: 'noball',
        legal: false,
        extras: extras({ noBall: 1 }),
      }),
    );
    const state = reduce(DEFAULT_RULES, events);
    expect(state.innings[0]?.legalBalls).toBe(6);
  });

  it('a bye adds to extras and rotates strike by parity, no ball faced bonus beyond the normal one', () => {
    const state = reduce(DEFAULT_RULES, [
      inningsStart(),
      ball({ over: 0, ballInOver: 0, extras: extras({ bye: 1 }) }),
    ]);
    const innings = state.innings[0]!;
    expect(innings.runs).toBe(1);
    expect(innings.extras.bye).toBe(1);
    expect(innings.strikerId).toBe('B');
    expect(innings.batters['A']?.ballsFaced).toBe(1);
  });

  it('a leg-bye adds to extras and rotates strike by parity', () => {
    const state = reduce(DEFAULT_RULES, [
      inningsStart(),
      ball({ over: 0, ballInOver: 0, extras: extras({ legBye: 2 }) }),
    ]);
    const innings = state.innings[0]!;
    expect(innings.runs).toBe(2);
    expect(innings.extras.legBye).toBe(2);
    expect(innings.strikerId).toBe('A'); // even, no rotation
  });

  it('byes and leg-byes are not charged to the bowler', () => {
    const state = reduce(DEFAULT_RULES, [
      inningsStart(),
      ball({ over: 0, ballInOver: 0, extras: extras({ bye: 4 }) }),
    ]);
    expect(state.innings[0]?.bowlers['X']?.runsConceded).toBe(0);
  });

  it('a penalty to the batting side adds runs without touching balls/overs', () => {
    const state = reduce(DEFAULT_RULES, [
      inningsStart(),
      {
        type: 'penalty',
        inningsIndex: 0,
        toTeamId: 'team-A',
        runs: 5,
        reason: 'fielding infringement',
      },
    ]);
    const innings = state.innings[0]!;
    expect(innings.runs).toBe(5);
    expect(innings.extras.penalty).toBe(5);
    expect(innings.legalBalls).toBe(0);
  });
});
