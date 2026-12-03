/** Derived match state. Never stored as truth — always reduce(rules, events) from scratch. Spec §8. */

import { Dismissal, InningsEndReason, MatchResult } from './events';

export interface BatterInningsStats {
  batterId: string;
  runs: number;
  ballsFaced: number;
  fours: number;
  sixes: number;
  dismissal?: Dismissal;
  notOut: boolean;
}

export interface BowlerInningsStats {
  bowlerId: string;
  legalBalls: number;
  runsConceded: number;
  wickets: number;
  maidens: number;
  dotBalls: number;
  wides: number;
  noBalls: number;
}

export interface FallOfWicket {
  wicketNumber: number;
  score: number;
  overs: number;
  batterOutId: string;
}

export interface PartnershipStats {
  wicketNumber: number;
  runs: number;
  balls: number;
  batterIds: [string, string];
}

export interface InningsState {
  inningsIndex: number;
  battingTeamId: string;
  runs: number;
  wickets: number;
  legalBalls: number;
  extras: { wide: number; noBall: number; bye: number; legBye: number; penalty: number };
  strikerId: string | null;
  nonStrikerId: string | null;
  currentBowlerId: string | null;
  isFreeHitNext: boolean;
  batters: Record<string, BatterInningsStats>;
  bowlers: Record<string, BowlerInningsStats>;
  fallOfWickets: FallOfWicket[];
  partnerships: PartnershipStats[];
  ended: boolean;
  endReason?: InningsEndReason;
  target?: number;
  targetOvers?: number;
}

export interface MatchState {
  innings: InningsState[];
  result?: MatchResult;
}
