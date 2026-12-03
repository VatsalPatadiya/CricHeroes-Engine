import { applyBall, newOverTracker } from '../reducer/apply-ball';
import { oversDisplay, oversFraction } from '../reducer/overs';
import { reduce } from '../reducer/reduce';
import { MatchEvent } from '../types/events';
import { DEFAULT_RULES } from '../types/rules';
import { emptyInnings } from '../reducer/accumulators';
import { ball, extras, inningsStart } from './helpers';

describe('oversDisplay / oversFraction (spec §11, §14)', () => {
  it('formats whole overs with no partial balls as N.0', () => {
    expect(oversDisplay(12, 6)).toBe(2); // 12 legal balls = 2 complete overs
  });

  it('formats partial overs as overs.balls, not a true decimal', () => {
    expect(oversDisplay(15, 6)).toBeCloseTo(2.3, 5); // 2 overs + 3 balls
  });

  it('oversFraction gives the real fraction for rate math', () => {
    expect(oversFraction(15, 6)).toBeCloseTo(2.5, 5);
  });
});

describe('reduce — over completion and strike rotation at over end (spec §5.3.4, §7.1)', () => {
  it('an over closes after ballsPerOver legal deliveries', () => {
    const events: MatchEvent[] = [inningsStart()];
    for (let i = 0; i < 6; i += 1) {
      events.push(ball({ over: 0, ballInOver: i }));
    }
    const state = reduce(DEFAULT_RULES, events);
    expect(state.innings[0]?.legalBalls).toBe(6);
  });

  it('strike swaps at the end of an over even when the last ball was a dot', () => {
    const events: MatchEvent[] = [inningsStart()];
    for (let i = 0; i < 6; i += 1) {
      events.push(ball({ over: 0, ballInOver: i }));
    }
    const state = reduce(DEFAULT_RULES, events);
    // 6 dot balls: no run-based rotation, but the over-end swap still fires once.
    expect(state.innings[0]?.strikerId).toBe('B');
  });

  it('a single on the last ball of the over rotates twice (run swap + over-end swap) netting no change', () => {
    const events: MatchEvent[] = [inningsStart()];
    for (let i = 0; i < 5; i += 1) {
      events.push(ball({ over: 0, ballInOver: i }));
    }
    events.push(ball({ over: 0, ballInOver: 5, runsOffBat: 1 }));
    const state = reduce(DEFAULT_RULES, events);
    expect(state.innings[0]?.strikerId).toBe('A');
  });

  it('respects a configured ballsPerOver other than 6', () => {
    const rules = { ...DEFAULT_RULES, ballsPerOver: 8 };
    const events: MatchEvent[] = [inningsStart()];
    for (let i = 0; i < 8; i += 1) {
      events.push(ball({ over: 0, ballInOver: i }));
    }
    const state = reduce(rules, events);
    expect(state.innings[0]?.legalBalls).toBe(8);
  });
});

describe('reduce — maidens (spec §7.3)', () => {
  it('an over with zero bowler-charged runs is a maiden', () => {
    const events: MatchEvent[] = [inningsStart()];
    for (let i = 0; i < 6; i += 1) {
      events.push(ball({ over: 0, ballInOver: i }));
    }
    const state = reduce(DEFAULT_RULES, events);
    expect(state.innings[0]?.bowlers['X']?.maidens).toBe(1);
  });

  it('byes in an over do not break a maiden', () => {
    const events: MatchEvent[] = [inningsStart()];
    for (let i = 0; i < 6; i += 1) {
      events.push(
        ball({
          over: 0,
          ballInOver: i,
          extras: i === 2 ? extras({ bye: 2 }) : extras(),
          strikerId: i % 2 === 0 ? 'A' : 'B',
          nonStrikerId: i % 2 === 0 ? 'B' : 'A',
        }),
      );
    }
    const state = reduce(DEFAULT_RULES, events);
    expect(state.innings[0]?.bowlers['X']?.maidens).toBe(1);
  });

  it('a wide in the over breaks the maiden even if the penalty is configured to 0', () => {
    const rules = { ...DEFAULT_RULES, widePenalty: 0 };
    const events: MatchEvent[] = [inningsStart()];
    events.push(
      ball({ over: 0, ballInOver: 0, deliveryType: 'wide', legal: false, extras: extras() }),
    );
    for (let i = 0; i < 6; i += 1) {
      events.push(ball({ over: 0, ballInOver: i }));
    }
    const state = reduce(rules, events);
    expect(state.innings[0]?.bowlers['X']?.maidens).toBe(0);
  });

  it('runs off the bat in the over break the maiden', () => {
    const events: MatchEvent[] = [inningsStart()];
    for (let i = 0; i < 6; i += 1) {
      events.push(
        ball({
          over: 0,
          ballInOver: i,
          runsOffBat: i === 0 ? 1 : 0,
          strikerId: i === 0 ? 'A' : 'B',
          nonStrikerId: i === 0 ? 'B' : 'A',
        }),
      );
    }
    const state = reduce(DEFAULT_RULES, events);
    expect(state.innings[0]?.bowlers['X']?.maidens).toBe(0);
  });
});

describe('apply-ball unit: bowler-charged runs exclude byes/leg-byes (invariant #8)', () => {
  it('computes zero charged runs for an all-byes over', () => {
    const innings = emptyInnings(0, 'team-A');
    innings.strikerId = 'A';
    innings.nonStrikerId = 'B';
    const tracker = newOverTracker();
    applyBall(
      DEFAULT_RULES,
      innings,
      ball({ over: 0, ballInOver: 0, extras: extras({ bye: 1 }) }),
      tracker,
    );
    expect(innings.bowlers['X']?.runsConceded).toBe(0);
    expect(tracker.runsChargedInCurrentOver).toBe(0);
  });
});
