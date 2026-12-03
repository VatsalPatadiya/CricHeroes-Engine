import { MatchRules } from '../types/rules';
import { MatchEvent, MatchResult } from '../types/events';
import { InningsState, MatchState } from '../types/state';
import { applyBall, newOverTracker, OverTracker } from './apply-ball';
import { emptyInnings, ensureBatter, ensureBowler } from './accumulators';
import { oversDisplay } from './overs';
import { resolveSupersession } from './supersede';

/**
 * reduce(rules, events) -> MatchState
 *
 * Pure and deterministic (spec principle 2): same (rules, events) always yields the same state.
 * No clocks, no randomness, no I/O. Assumes a legal event stream — validate() is the separate
 * gatekeeper that checks events before they reach here (principle 4).
 *
 * Scope note: this covers ball-by-ball scoring, overs, strike rotation, extras, maidens, and
 * dismissal bookkeeping (spec §5-§8, §13). Automatic innings-end detection and match-result
 * computation (§9-§10) are NOT performed here — `innings_end` / `match_result` are explicit
 * events the caller appends once it (or the API) has decided the innings/match is over.
 */
export function reduce(rules: MatchRules, events: MatchEvent[]): MatchState {
  const inningsByIndex = new Map<number, InningsState>();
  const overTrackerByIndex = new Map<number, OverTracker>();
  let result: MatchResult | undefined;

  const ordered = resolveSupersession(events);

  for (const event of ordered) {
    switch (event.type) {
      case 'innings_start': {
        const innings = emptyInnings(event.inningsIndex, event.battingTeamId);
        innings.strikerId = event.openingStrikerId;
        innings.nonStrikerId = event.openingNonStrikerId;
        innings.currentBowlerId = event.openingBowlerId;
        ensureBatter(innings, event.openingStrikerId);
        ensureBatter(innings, event.openingNonStrikerId);
        ensureBowler(innings, event.openingBowlerId);
        inningsByIndex.set(event.inningsIndex, innings);
        overTrackerByIndex.set(event.inningsIndex, newOverTracker());
        break;
      }

      case 'ball': {
        const innings = inningsByIndex.get(event.inningsIndex);
        const tracker = overTrackerByIndex.get(event.inningsIndex);
        if (!innings || !tracker) break; // no innings_start yet; validate() rejects this upstream
        applyBall(rules, innings, event, tracker);
        break;
      }

      case 'new_batter': {
        const innings = inningsByIndex.get(event.inningsIndex);
        if (!innings) break;
        ensureBatter(innings, event.batterId);
        if (event.atEnd === 'striker') innings.strikerId = event.batterId;
        else innings.nonStrikerId = event.batterId;
        break;
      }

      case 'new_bowler': {
        const innings = inningsByIndex.get(event.inningsIndex);
        if (!innings) break;
        ensureBowler(innings, event.bowlerId);
        innings.currentBowlerId = event.bowlerId;
        break;
      }

      case 'retire': {
        const innings = inningsByIndex.get(event.inningsIndex);
        if (!innings) break;
        const batter = ensureBatter(innings, event.batterId);
        if (event.kind === 'out') {
          batter.notOut = false;
          batter.dismissal = {
            kind: 'retired_out',
            outBatterId: event.batterId,
            bowlerCredited: false,
            runsCompletedBeforeWicket: 0,
          };
          innings.wickets += 1;
          innings.fallOfWickets.push({
            wicketNumber: innings.wickets,
            score: innings.runs,
            overs: oversDisplay(innings.legalBalls, rules.ballsPerOver),
            batterOutId: event.batterId,
          });
        }
        // Retired hurt: not a dismissal (spec §6.12) — the batter just vacates their crease slot
        // and may return later via new_batter.
        if (innings.strikerId === event.batterId) innings.strikerId = null;
        if (innings.nonStrikerId === event.batterId) innings.nonStrikerId = null;
        break;
      }

      case 'penalty': {
        const innings = inningsByIndex.get(event.inningsIndex);
        if (!innings) break;
        if (event.toTeamId === innings.battingTeamId) {
          innings.runs += event.runs;
          innings.extras.penalty += event.runs;
        }
        // Fielding-side penalties applied to the opponent's innings are an open decision
        // (spec §8.6, open question #6) — not wired up until that's confirmed.
        break;
      }

      case 'revised_target': {
        const innings = inningsByIndex.get(event.inningsIndex);
        if (!innings) break;
        innings.target = event.target;
        innings.targetOvers = event.overs;
        break;
      }

      case 'innings_end': {
        const innings = inningsByIndex.get(event.inningsIndex);
        if (!innings) break;
        innings.ended = true;
        innings.endReason = event.reason;
        break;
      }

      case 'match_result': {
        result = event.result;
        break;
      }
    }
  }

  const innings = Array.from(inningsByIndex.keys())
    .sort((a, b) => a - b)
    .map((index) => inningsByIndex.get(index)!);

  return { innings, result };
}
