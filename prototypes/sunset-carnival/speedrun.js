// PROTOTYPE - NOT FOR PRODUCTION
// Pure Weekly Speedrun: single-park score (10000 - deciseconds, higher = faster), ISO week key that rolls over on
// Monday 00:00 UTC, and a pausable timer that ignores hidden-tab time.

export const MAX_DS = 9999; // 16:39.9 cap

/** Seconds -> leaderboard score. 0 means "no valid run". */
export function encodeSpeedrunScore(seconds) {
  if (!(seconds > 0)) return 0;
  const ds = Math.round(seconds * 10);
  return ds >= MAX_DS ? 0 : 10000 - Math.max(1, ds);
}
/** Score -> seconds (0.1 s precision), or null for an invalid score. */
export function decodeSpeedrunScore(score) {
  const s = Math.floor(Number(score) || 0);
  if (s <= 0 || s >= 10000) return null;
  return (10000 - s) / 10;
}

/** ISO-8601 week key 'YYYY-Www' in UTC (weeks start Monday 00:00 UTC). */
export function weekKey(ms) {
  const t = new Date(ms), d = new Date(Date.UTC(t.getUTCFullYear(), t.getUTCMonth(), t.getUTCDate()));
  const dayNum = d.getUTCDay() || 7; // Monday = 1 ... Sunday = 7
  d.setUTCDate(d.getUTCDate() + 4 - dayNum); // Thursday decides the ISO year
  const y = d.getUTCFullYear(), w = Math.ceil(((d - Date.UTC(y, 0, 1)) / 86400000 + 1) / 7);
  return `${y}-W${String(w).padStart(2, '0')}`;
}

/** m:ss.d text for a time in seconds. */
export function fmtTime(sec) {
  const ds = Math.max(0, Math.round(sec * 10)), m = Math.floor(ds / 600), s = Math.floor((ds % 600) / 10);
  return `${m}:${String(s).padStart(2, '0')}.${ds % 10}`;
}

export class SpeedrunTimer {
  constructor() { this.t = 0; this.running = false; }
  start() { this.t = 0; this.running = true; }
  /** dt is clamped so a hidden tab or a long hitch never counts. */
  tick(dt) { if (this.running) this.t += Math.min(dt, 0.1); }
  stop() { this.running = false; return this.t; }
}

/** Keeps the best time for the current week; a new week starts clean. Returns {best, isNew}. */
export function recordRun(sr, sec, now) {
  const wk = weekKey(now);
  if (sr.weekKey !== wk) { sr.weekKey = wk; sr.bestSec = 0; }
  const isNew = !(sr.bestSec > 0) || sec < sr.bestSec;
  if (isNew) sr.bestSec = Math.round(sec * 10) / 10;
  return { best: sr.bestSec, isNew };
}
