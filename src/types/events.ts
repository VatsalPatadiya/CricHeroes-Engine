/** Event model. Spec §4. The engine only ever reads these — ids/timestamps are the caller's concern,
 *  except `id` itself, which the engine needs read-only to resolve supersession chains (§13). */

export type DeliveryType = 'normal' | 'wide' | 'noball';

export type DismissalKind =
  | 'bowled'
  | 'caught'
  | 'lbw'
  | 'run_out'
  | 'stumped'
  | 'hit_wicket'
  | 'obstructing_field'
  | 'hit_ball_twice'
  | 'timed_out'
  | 'retired_out';

export interface Dismissal {
  kind: DismissalKind;
  outBatterId: string;
  fielderId?: string;
  bowlerCredited: boolean;
  runsCompletedBeforeWicket: number;
  crossedBeforeCatch?: boolean;
}

export interface ExtraBreakdown {
  wide: number;
  noBall: number;
  bye: number;
  legBye: number;
  penalty: number;
}

export const ZERO_EXTRAS: ExtraBreakdown = {
  wide: 0,
  noBall: 0,
  bye: 0,
  legBye: 0,
  penalty: 0,
};

export interface BallEvent {
  type: 'ball';
  /** Caller-assigned, stable id for this delivery. Required so edits can supersede it (§13). */
  id: string;
  inningsIndex: number;
  over: number;
  ballInOver: number;
  strikerId: string;
  nonStrikerId: string;
  bowlerId: string;
  legal: boolean;
  deliveryType: DeliveryType;
  runsOffBat: number;
  extras: ExtraBreakdown;
  isFreeHit: boolean;
  dismissal?: Dismissal;
  /** id of an earlier ball event this one replaces. Spec §13. */
  supersedes?: string;
}

export type InningsEndReason =
  'overs_complete' | 'all_out' | 'target_reached' | 'declaration' | 'forfeit' | 'no_result';

export interface InningsStartEvent {
  type: 'innings_start';
  inningsIndex: number;
  battingTeamId: string;
  openingStrikerId: string;
  openingNonStrikerId: string;
  openingBowlerId: string;
}

export interface InningsEndEvent {
  type: 'innings_end';
  inningsIndex: number;
  reason: InningsEndReason;
}

export interface NewBatterEvent {
  type: 'new_batter';
  inningsIndex: number;
  batterId: string;
  atEnd: 'striker' | 'nonStriker';
}

export interface NewBowlerEvent {
  type: 'new_bowler';
  inningsIndex: number;
  bowlerId: string;
}

export interface RetireEvent {
  type: 'retire';
  inningsIndex: number;
  batterId: string;
  kind: 'hurt' | 'out';
}

export interface PenaltyEvent {
  type: 'penalty';
  inningsIndex: number;
  toTeamId: string;
  runs: number;
  reason: string;
}

export interface RevisedTargetEvent {
  type: 'revised_target';
  inningsIndex: number;
  target: number;
  overs: number;
}

export type MatchResultKind =
  | 'win_by_runs'
  | 'win_by_wickets'
  | 'tie'
  | 'super_over'
  | 'no_result'
  | 'revised_target_result'
  | 'awarded';

export interface MatchResult {
  kind: MatchResultKind;
  winningTeamId?: string;
  margin?: number;
  marginUnit?: 'runs' | 'wickets';
  ballsRemaining?: number;
  note?: string;
}

export interface MatchResultEvent {
  type: 'match_result';
  result: MatchResult;
}

export type InningsEvent =
  | InningsStartEvent
  | InningsEndEvent
  | NewBatterEvent
  | NewBowlerEvent
  | RetireEvent
  | PenaltyEvent
  | RevisedTargetEvent
  | MatchResultEvent;

export type MatchEvent = BallEvent | InningsEvent;
