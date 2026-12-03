import { BatterInningsStats, BowlerInningsStats, InningsState } from '../types/state';

export function emptyInnings(inningsIndex: number, battingTeamId: string): InningsState {
  return {
    inningsIndex,
    battingTeamId,
    runs: 0,
    wickets: 0,
    legalBalls: 0,
    extras: { wide: 0, noBall: 0, bye: 0, legBye: 0, penalty: 0 },
    strikerId: null,
    nonStrikerId: null,
    currentBowlerId: null,
    isFreeHitNext: false,
    batters: {},
    bowlers: {},
    fallOfWickets: [],
    partnerships: [],
    ended: false,
  };
}

export function ensureBatter(innings: InningsState, batterId: string): BatterInningsStats {
  let batter = innings.batters[batterId];
  if (!batter) {
    batter = { batterId, runs: 0, ballsFaced: 0, fours: 0, sixes: 0, notOut: true };
    innings.batters[batterId] = batter;
  }
  return batter;
}

export function ensureBowler(innings: InningsState, bowlerId: string): BowlerInningsStats {
  let bowler = innings.bowlers[bowlerId];
  if (!bowler) {
    bowler = {
      bowlerId,
      legalBalls: 0,
      runsConceded: 0,
      wickets: 0,
      maidens: 0,
      dotBalls: 0,
      wides: 0,
      noBalls: 0,
    };
    innings.bowlers[bowlerId] = bowler;
  }
  return bowler;
}
