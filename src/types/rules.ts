/** Match configuration, frozen on the match at start. Spec §3. */

export type MatchFormat = 'T20' | 'ODI' | 'TEST' | 'CUSTOM';

export type ReducedTargetMode = 'MANUAL';

export interface MatchRules {
  format: MatchFormat;
  /** null = unlimited (Test-style), out of Part 1 scope. */
  oversPerInnings: number | null;
  ballsPerOver: number;
  playersPerSide: number;
  widePenalty: number;
  noBallPenalty: number;
  freeHitOnNoBall: boolean;
  lastManStanding: boolean;
  reducedTargetMode: ReducedTargetMode;
  superOverOnTie: boolean;
  powerplayOvers: number | null;
}

export const DEFAULT_RULES: MatchRules = {
  format: 'T20',
  oversPerInnings: 20,
  ballsPerOver: 6,
  playersPerSide: 11,
  widePenalty: 1,
  noBallPenalty: 1,
  freeHitOnNoBall: true,
  lastManStanding: false,
  reducedTargetMode: 'MANUAL',
  superOverOnTie: true,
  powerplayOvers: null,
};
