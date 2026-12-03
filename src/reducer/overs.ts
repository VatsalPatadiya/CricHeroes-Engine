/**
 * Cricket overs are displayed as "overs.balls" (e.g. 14.3 = 14 overs and 3 balls), not a true
 * decimal — 14.3 is not 14 + 3/6. Encode that convention explicitly so nothing downstream divides
 * this value as a real fraction of an over.
 */
export function oversDisplay(legalBalls: number, ballsPerOver: number): number {
  const overs = Math.floor(legalBalls / ballsPerOver);
  const balls = legalBalls % ballsPerOver;
  return overs + balls / 10;
}

/** True overs as a real fraction, for rate math (SR, economy, RR, RRR, NRR — spec §11). */
export function oversFraction(legalBalls: number, ballsPerOver: number): number {
  return legalBalls / ballsPerOver;
}
