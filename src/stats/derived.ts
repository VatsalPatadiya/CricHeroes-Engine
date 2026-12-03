/** Derived statistics, spec §11. Always computed on demand — never stored as truth. */

import { MatchRules } from '../types/rules';
import { BatterInningsStats, BowlerInningsStats } from '../types/state';
import { oversFraction } from '../reducer/overs';

export function battingStrikeRate(batter: BatterInningsStats): number {
  if (batter.ballsFaced === 0) return 0;
  return (batter.runs / batter.ballsFaced) * 100;
}

export function bowlingEconomy(bowler: BowlerInningsStats, rules: MatchRules): number {
  const overs = oversFraction(bowler.legalBalls, rules.ballsPerOver);
  if (overs === 0) return 0;
  return bowler.runsConceded / overs;
}

export function runRate(runs: number, legalBalls: number, rules: MatchRules): number {
  const overs = oversFraction(legalBalls, rules.ballsPerOver);
  if (overs === 0) return 0;
  return runs / overs;
}

/** Required run rate for the chasing side. `target` is runs still needed (not the innings total). */
export function requiredRunRate(
  target: number,
  currentRuns: number,
  legalBallsRemaining: number,
  rules: MatchRules,
): number {
  const oversRemaining = oversFraction(legalBallsRemaining, rules.ballsPerOver);
  if (oversRemaining <= 0) return Infinity;
  return (target - currentRuns) / oversRemaining;
}

/**
 * Net run rate. `oversFacedForNrr` must use the full quota when a side was bowled out, not the
 * overs actually used (spec §11 [LAW] — standard NRR convention) — callers pass that in rather
 * than this function inferring all-out from innings state.
 */
export function netRunRate(
  runsScored: number,
  oversFacedForNrr: number,
  runsConceded: number,
  oversBowled: number,
): number {
  const scoredRate = oversFacedForNrr > 0 ? runsScored / oversFacedForNrr : 0;
  const concededRate = oversBowled > 0 ? runsConceded / oversBowled : 0;
  return scoredRate - concededRate;
}
