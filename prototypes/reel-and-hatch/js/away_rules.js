/* Pure, testable rules for offline farm pay. Away time is counted up to a full day, so an overnight player comes
   back to a full day's pay, but each stretch pays less: half the farm rate for the first 2 h, a quarter up to 8 h,
   then a tenth up to 24 h. A full day pays about 1.6x what 8 h pays, so a changed device clock gains little. */
export const AWAY = { MIN: 60, MAX: 86400, FULL: 7200, SHARE: 0.5, MID: 28800, TAIL: 0.25, LATE: 0.1 };

/** Seconds away that count: 0 below the minimum, never more than the cap, 0 for a clock that went backwards. */
export function awaySecs(seenAt, now) {
  if (!(seenAt > 0)) return 0;
  const s = (now - seenAt) / 1000;
  return s < AWAY.MIN ? 0 : Math.min(AWAY.MAX, s);
}

/** Offline pay for a farm earning `rate` per second, away for `away` seconds. */
export function awayPay(rate, away) {
  const a = Math.min(Math.max(0, away), AWAY.MAX);
  return rate * (AWAY.SHARE * Math.min(a, AWAY.FULL)
    + AWAY.TAIL * Math.max(0, Math.min(a, AWAY.MID) - AWAY.FULL)
    + AWAY.LATE * Math.max(0, a - AWAY.MID));
}
