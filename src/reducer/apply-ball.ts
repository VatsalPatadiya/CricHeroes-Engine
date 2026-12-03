import { MatchRules } from '../types/rules';
import { BallEvent } from '../types/events';
import { InningsState } from '../types/state';
import { ensureBatter, ensureBowler } from './accumulators';
import { oversDisplay } from './overs';
import { runsPhysicallyRun, swapStrike } from './strike';

/** Per-innings scratch state for maiden tracking — not part of the public MatchState shape. */
export interface OverTracker {
  runsChargedInCurrentOver: number;
  hadIllegalDeliveryInCurrentOver: boolean;
  bowlerIdOfCurrentOver: string | null;
}

export function newOverTracker(): OverTracker {
  return {
    runsChargedInCurrentOver: 0,
    hadIllegalDeliveryInCurrentOver: false,
    bowlerIdOfCurrentOver: null,
  };
}

export function applyBall(
  rules: MatchRules,
  innings: InningsState,
  ball: BallEvent,
  tracker: OverTracker,
): void {
  const bowler = ensureBowler(innings, ball.bowlerId);
  const batter = ensureBatter(innings, ball.strikerId);
  ensureBatter(innings, ball.nonStrikerId);

  // --- Runs and extras (spec §5.1, §5.2, §8) ---
  const extrasTotal =
    ball.extras.wide +
    ball.extras.noBall +
    ball.extras.bye +
    ball.extras.legBye +
    ball.extras.penalty;
  innings.runs += ball.runsOffBat + extrasTotal;
  innings.extras.wide += ball.extras.wide;
  innings.extras.noBall += ball.extras.noBall;
  innings.extras.bye += ball.extras.bye;
  innings.extras.legBye += ball.extras.legBye;
  innings.extras.penalty += ball.extras.penalty;

  batter.runs += ball.runsOffBat;
  if (ball.runsOffBat === 4) batter.fours += 1;
  if (ball.runsOffBat === 6) batter.sixes += 1;

  // Balls faced: legal balls, plus no-balls (spec §5.2 [DECISION]). Wides are never faced.
  if (ball.legal || ball.deliveryType === 'noball') {
    batter.ballsFaced += 1;
  }

  // Bowler-charged runs exclude byes and leg-byes (spec §8, invariant #8).
  const bowlerCharged = ball.runsOffBat + ball.extras.wide + ball.extras.noBall;
  bowler.runsConceded += bowlerCharged;
  if (ball.deliveryType === 'wide') bowler.wides += 1;
  if (ball.deliveryType === 'noball') bowler.noBalls += 1;
  if (ball.legal && bowlerCharged === 0) bowler.dotBalls += 1;

  if (ball.legal) {
    innings.legalBalls += 1;
    bowler.legalBalls += 1;
  }

  // --- Maiden tracking (spec §7.3) ---
  if (tracker.bowlerIdOfCurrentOver === null) tracker.bowlerIdOfCurrentOver = ball.bowlerId;
  if (!ball.legal) tracker.hadIllegalDeliveryInCurrentOver = true;
  tracker.runsChargedInCurrentOver += bowlerCharged;

  // --- Strike rotation for runs physically run (spec §5.3.1-3) ---
  if (runsPhysicallyRun(ball, rules) % 2 === 1) {
    swapStrike(innings);
  }

  // --- Dismissal bookkeeping (legality of the dismissal is validate()'s job, not reduce()'s) ---
  if (ball.dismissal) {
    const outBatter = ensureBatter(innings, ball.dismissal.outBatterId);
    outBatter.notOut = false;
    outBatter.dismissal = ball.dismissal;
    innings.wickets += 1;
    innings.fallOfWickets.push({
      wicketNumber: innings.wickets,
      score: innings.runs,
      overs: oversDisplay(innings.legalBalls, rules.ballsPerOver),
      batterOutId: ball.dismissal.outBatterId,
    });
    if (ball.dismissal.bowlerCredited) bowler.wickets += 1;
    if (innings.strikerId === ball.dismissal.outBatterId) innings.strikerId = null;
    if (innings.nonStrikerId === ball.dismissal.outBatterId) innings.nonStrikerId = null;
  }

  // --- Over completion: close the maiden, swap strike, reset the tracker (spec §7.1-3) ---
  if (ball.legal && innings.legalBalls % rules.ballsPerOver === 0) {
    if (!tracker.hadIllegalDeliveryInCurrentOver && tracker.runsChargedInCurrentOver === 0) {
      // Set unconditionally above, before any `break`/`return` in this function — always non-null here.
      ensureBowler(innings, tracker.bowlerIdOfCurrentOver as string).maidens += 1;
    }
    swapStrike(innings);
    tracker.runsChargedInCurrentOver = 0;
    tracker.hadIllegalDeliveryInCurrentOver = false;
    tracker.bowlerIdOfCurrentOver = null;
  }

  // --- Free hit flag for the *next* delivery (spec §7.4) ---
  // A no-ball starts a free hit; a free hit that is itself illegal (e.g. a wide) carries the
  // free hit forward to the next delivery instead of clearing it.
  innings.isFreeHitNext =
    (rules.freeHitOnNoBall && ball.deliveryType === 'noball') || (ball.isFreeHit && !ball.legal);

  innings.currentBowlerId = ball.bowlerId;
}
