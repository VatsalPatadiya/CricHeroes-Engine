import { BallEvent, MatchEvent } from '../types/events';

/**
 * Resolve supersession chains (spec §13) and return events in effective chronological order.
 *
 * Only ball events carry `id`/`supersedes`; a correction is appended to the log (so it sorts
 * after the original by array position) but logically replaces its target in place — the
 * corrected ball must fold in at the position of the ball it replaces, or every event after it
 * would see the wrong over/strike state until the correction's own (later) position. So each
 * surviving ball is placed at the *earliest* array index anywhere in its supersession chain.
 *
 * Assumes well-formed input (acyclic, single-parent chains) — rejecting malformed chains is
 * validate()'s job, not reduce()'s (principle 4).
 */
export function resolveSupersession(events: MatchEvent[]): MatchEvent[] {
  type BallEntry = { event: BallEvent; index: number };

  const ballEntries: BallEntry[] = [];
  const nonBallEntries: { event: MatchEvent; index: number }[] = [];

  events.forEach((event, index) => {
    if (event.type === 'ball') {
      ballEntries.push({ event, index });
    } else {
      nonBallEntries.push({ event, index });
    }
  });

  const byId = new Map<string, BallEntry>();
  ballEntries.forEach((entry) => byId.set(entry.event.id, entry));

  const supersededIds = new Set<string>();
  ballEntries.forEach((entry) => {
    if (entry.event.supersedes) supersededIds.add(entry.event.supersedes);
  });

  const earliestIndexInChain = (entry: BallEntry): number => {
    let earliest = entry.index;
    let current = entry.event;
    const visited = new Set<string>([current.id]);
    while (current.supersedes && byId.has(current.supersedes) && !visited.has(current.supersedes)) {
      const parent = byId.get(current.supersedes)!;
      earliest = Math.min(earliest, parent.index);
      visited.add(parent.event.id);
      current = parent.event;
    }
    return earliest;
  };

  const survivingBalls = ballEntries
    .filter((entry) => !supersededIds.has(entry.event.id))
    .map((entry) => ({ event: entry.event as MatchEvent, index: earliestIndexInChain(entry) }));

  return [...nonBallEntries, ...survivingBalls]
    .sort((a, b) => a.index - b.index)
    .map((entry) => entry.event);
}
