import { BallEvent, ExtraBreakdown, InningsStartEvent, ZERO_EXTRAS } from '../types/events';

let idCounter = 0;
export function nextId(): string {
  idCounter += 1;
  return `ball-${idCounter}`;
}

export function extras(overrides: Partial<ExtraBreakdown> = {}): ExtraBreakdown {
  return { ...ZERO_EXTRAS, ...overrides };
}

export function ball(
  overrides: Partial<BallEvent> & { over: number; ballInOver: number },
): BallEvent {
  return {
    type: 'ball',
    id: overrides.id ?? nextId(),
    inningsIndex: 0,
    strikerId: 'A',
    nonStrikerId: 'B',
    bowlerId: 'X',
    legal: true,
    deliveryType: 'normal',
    runsOffBat: 0,
    extras: extras(),
    isFreeHit: false,
    ...overrides,
  };
}

export function inningsStart(overrides: Partial<InningsStartEvent> = {}): InningsStartEvent {
  return {
    type: 'innings_start',
    inningsIndex: 0,
    battingTeamId: 'team-A',
    openingStrikerId: 'A',
    openingNonStrikerId: 'B',
    openingBowlerId: 'X',
    ...overrides,
  };
}
