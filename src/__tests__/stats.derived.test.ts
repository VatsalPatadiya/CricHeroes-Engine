import {
  battingStrikeRate,
  bowlingEconomy,
  netRunRate,
  requiredRunRate,
  runRate,
} from '../stats/derived';
import { DEFAULT_RULES } from '../types/rules';

describe('derived stats (spec §11)', () => {
  it('batting strike rate is runs/balls*100', () => {
    expect(
      battingStrikeRate({
        batterId: 'A',
        runs: 50,
        ballsFaced: 40,
        fours: 0,
        sixes: 0,
        notOut: true,
      }),
    ).toBe(125);
  });

  it('strike rate is 0 with no balls faced, not NaN', () => {
    expect(
      battingStrikeRate({
        batterId: 'A',
        runs: 0,
        ballsFaced: 0,
        fours: 0,
        sixes: 0,
        notOut: true,
      }),
    ).toBe(0);
  });

  it('bowling economy is runs conceded per over', () => {
    const economy = bowlingEconomy(
      {
        bowlerId: 'X',
        legalBalls: 24,
        runsConceded: 24,
        wickets: 0,
        maidens: 0,
        dotBalls: 0,
        wides: 0,
        noBalls: 0,
      },
      DEFAULT_RULES,
    );
    expect(economy).toBe(6);
  });

  it('run rate scales with overs faced', () => {
    expect(runRate(120, 120, DEFAULT_RULES)).toBe(6);
  });

  it('required run rate accounts for balls remaining', () => {
    expect(requiredRunRate(150, 100, 60, DEFAULT_RULES)).toBe(5);
  });

  it('required run rate is Infinity with no balls remaining', () => {
    expect(requiredRunRate(150, 100, 0, DEFAULT_RULES)).toBe(Infinity);
  });

  it('net run rate is scored rate minus conceded rate', () => {
    expect(netRunRate(160, 20, 140, 20)).toBe(1);
  });

  it('economy is 0 with no legal balls bowled, not NaN', () => {
    const economy = bowlingEconomy(
      {
        bowlerId: 'X',
        legalBalls: 0,
        runsConceded: 0,
        wickets: 0,
        maidens: 0,
        dotBalls: 0,
        wides: 0,
        noBalls: 0,
      },
      DEFAULT_RULES,
    );
    expect(economy).toBe(0);
  });

  it('run rate is 0 with no legal balls, not NaN', () => {
    expect(runRate(0, 0, DEFAULT_RULES)).toBe(0);
  });

  it('net run rate treats an unfaced/unbowled side as rate 0 on that side', () => {
    expect(netRunRate(0, 0, 140, 20)).toBe(0 - 7);
    expect(netRunRate(160, 20, 0, 0)).toBe(8 - 0);
  });
});
