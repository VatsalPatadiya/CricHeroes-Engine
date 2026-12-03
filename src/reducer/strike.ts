import { MatchRules } from '../types/rules';
import { BallEvent } from '../types/events';
import { InningsState } from '../types/state';

/**
 * Runs that were physically run (as opposed to the wide penalty, which is a fixed addition and
 * never rotates strike). Spec §5.3: odd runs physically run swap the strike; even runs (including
 * boundary 4s/6s, which are always even) do not.
 */
export function runsPhysicallyRun(ball: BallEvent, rules: MatchRules): number {
  if (ball.deliveryType === 'wide') {
    return Math.max(0, ball.extras.wide - rules.widePenalty);
  }
  return ball.runsOffBat + ball.extras.bye + ball.extras.legBye;
}

export function swapStrike(innings: InningsState): void {
  if (innings.strikerId !== null && innings.nonStrikerId !== null) {
    const tmp = innings.strikerId;
    innings.strikerId = innings.nonStrikerId;
    innings.nonStrikerId = tmp;
  }
}
