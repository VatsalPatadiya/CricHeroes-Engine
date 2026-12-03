import { MatchRules } from '../types/rules';
import { MatchEvent } from '../types/events';
import { MatchState } from '../types/state';

export type ValidationResult = { ok: true } | { ok: false; reason: string };

/**
 * validate(rules, state, event) -> accept / reject with a reason.
 *
 * This is the gatekeeper in front of the API and the app's local write path (spec principle 4) —
 * reduce() trusts its input; this is where illegal events get turned away before they're
 * appended to the log.
 *
 * SCOPE: this is a skeleton covering the checks needed to keep reduce()'s invariants (spec §14)
 * from being violated by obviously malformed input. It intentionally does NOT yet enforce every
 * playing-condition rule (e.g. "same bowler can't bowl consecutive overs", dismissal-type
 * legality on a free hit, run-out crossing consistency) — those are tracked as follow-up work
 * once the wickets/innings-end reducer work (spec §6, §9) lands.
 */
export function validate(
  rules: MatchRules,
  state: MatchState,
  event: MatchEvent,
): ValidationResult {
  if (event.type === 'ball') {
    const innings = state.innings[event.inningsIndex];
    if (!innings) {
      return { ok: false, reason: 'no_innings_started' };
    }
    if (innings.ended) {
      return { ok: false, reason: 'innings_already_ended' };
    }
    if (event.ballInOver < 0 || event.ballInOver >= rules.ballsPerOver) {
      return { ok: false, reason: 'ball_in_over_out_of_range' };
    }
    if (event.runsOffBat < 0) {
      return { ok: false, reason: 'negative_runs_off_bat' };
    }
    const extrasValues = Object.values(event.extras);
    if (extrasValues.some((value) => value < 0)) {
      return { ok: false, reason: 'negative_extras' };
    }
    if (event.deliveryType === 'wide' && event.runsOffBat !== 0) {
      return { ok: false, reason: 'runs_off_bat_on_wide' };
    }
    if (
      event.dismissal &&
      !event.legal &&
      event.deliveryType !== 'wide' &&
      !['run_out', 'obstructing_field', 'hit_ball_twice'].includes(event.dismissal.kind)
    ) {
      // No-ball / free hit: only run-out-family dismissals stand (spec §5.2, §7.4).
      return { ok: false, reason: 'dismissal_not_allowed_on_this_delivery' };
    }
    return { ok: true };
  }

  if (event.type === 'retire' || event.type === 'new_batter' || event.type === 'new_bowler') {
    const innings = state.innings[event.inningsIndex];
    if (!innings) return { ok: false, reason: 'no_innings_started' };
  }

  return { ok: true };
}
