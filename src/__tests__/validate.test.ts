import { reduce } from '../reducer/reduce';
import { DEFAULT_RULES } from '../types/rules';
import { validate } from '../validate/validate';
import { ball, extras, inningsStart } from './helpers';

describe('validate (spec principle 4)', () => {
  it('rejects a ball event when no innings has started', () => {
    const state = reduce(DEFAULT_RULES, []);
    const result = validate(DEFAULT_RULES, state, ball({ over: 0, ballInOver: 0 }));
    expect(result).toEqual({ ok: false, reason: 'no_innings_started' });
  });

  it('accepts a well-formed ball on a live innings', () => {
    const state = reduce(DEFAULT_RULES, [inningsStart()]);
    const result = validate(DEFAULT_RULES, state, ball({ over: 0, ballInOver: 0 }));
    expect(result).toEqual({ ok: true });
  });

  it('rejects a ball once the innings has ended', () => {
    const state = reduce(DEFAULT_RULES, [
      inningsStart(),
      { type: 'innings_end', inningsIndex: 0, reason: 'overs_complete' },
    ]);
    const result = validate(DEFAULT_RULES, state, ball({ over: 0, ballInOver: 0 }));
    expect(result).toEqual({ ok: false, reason: 'innings_already_ended' });
  });

  it('rejects ballInOver outside the configured balls-per-over range', () => {
    const state = reduce(DEFAULT_RULES, [inningsStart()]);
    const result = validate(DEFAULT_RULES, state, ball({ over: 0, ballInOver: 6 }));
    expect(result).toEqual({ ok: false, reason: 'ball_in_over_out_of_range' });
  });

  it('rejects negative runs off the bat', () => {
    const state = reduce(DEFAULT_RULES, [inningsStart()]);
    const result = validate(DEFAULT_RULES, state, ball({ over: 0, ballInOver: 0, runsOffBat: -1 }));
    expect(result).toEqual({ ok: false, reason: 'negative_runs_off_bat' });
  });

  it('rejects negative extras', () => {
    const state = reduce(DEFAULT_RULES, [inningsStart()]);
    const result = validate(
      DEFAULT_RULES,
      state,
      ball({ over: 0, ballInOver: 0, extras: extras({ bye: -1 }) }),
    );
    expect(result).toEqual({ ok: false, reason: 'negative_extras' });
  });

  it('rejects runs off the bat recorded on a wide', () => {
    const state = reduce(DEFAULT_RULES, [inningsStart()]);
    const result = validate(
      DEFAULT_RULES,
      state,
      ball({
        over: 0,
        ballInOver: 0,
        deliveryType: 'wide',
        legal: false,
        runsOffBat: 1,
        extras: extras({ wide: 1 }),
      }),
    );
    expect(result).toEqual({ ok: false, reason: 'runs_off_bat_on_wide' });
  });

  it('rejects a bowled dismissal on a no-ball (only run-out-family stands)', () => {
    const state = reduce(DEFAULT_RULES, [inningsStart()]);
    const result = validate(
      DEFAULT_RULES,
      state,
      ball({
        over: 0,
        ballInOver: 0,
        deliveryType: 'noball',
        legal: false,
        extras: extras({ noBall: 1 }),
        dismissal: {
          kind: 'bowled',
          outBatterId: 'A',
          bowlerCredited: true,
          runsCompletedBeforeWicket: 0,
        },
      }),
    );
    expect(result).toEqual({ ok: false, reason: 'dismissal_not_allowed_on_this_delivery' });
  });

  it('accepts a run-out dismissal on a no-ball', () => {
    const state = reduce(DEFAULT_RULES, [inningsStart()]);
    const result = validate(
      DEFAULT_RULES,
      state,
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
    );
    expect(result).toEqual({ ok: true });
  });

  it('a dismissal on a wide is allowed without the no-ball restriction (e.g. stumped off a wide)', () => {
    const state = reduce(DEFAULT_RULES, [inningsStart()]);
    const result = validate(
      DEFAULT_RULES,
      state,
      ball({
        over: 0,
        ballInOver: 0,
        deliveryType: 'wide',
        legal: false,
        extras: extras({ wide: 1 }),
        dismissal: {
          kind: 'stumped',
          outBatterId: 'A',
          bowlerCredited: true,
          runsCompletedBeforeWicket: 0,
        },
      }),
    );
    expect(result).toEqual({ ok: true });
  });

  it('rejects new_batter when no innings has started', () => {
    const state = reduce(DEFAULT_RULES, []);
    const result = validate(DEFAULT_RULES, state, {
      type: 'new_batter',
      inningsIndex: 0,
      batterId: 'C',
      atEnd: 'striker',
    });
    expect(result).toEqual({ ok: false, reason: 'no_innings_started' });
  });

  it('accepts a match_result event unconditionally (no innings bound to it)', () => {
    const state = reduce(DEFAULT_RULES, [inningsStart()]);
    const result = validate(DEFAULT_RULES, state, {
      type: 'match_result',
      result: { kind: 'tie' },
    });
    expect(result).toEqual({ ok: true });
  });
});
