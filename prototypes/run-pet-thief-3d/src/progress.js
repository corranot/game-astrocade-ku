// Pure player-progress logic: persisted play stats, the adaptive Golem assist after repeated losses, the perfect-escape
// bonus, collection progress and the reduce-motion shake scale. No window/document/lib access (unit-tested).

export const BIOME_N = 5;
const cnt = (v) => {
  const n = Math.floor(Number(v));
  return Number.isFinite(n) && n > 0 ? Math.min(n, 1e9) : 0;
};
const arr = (a) => Array.from({ length: BIOME_N }, (_, i) => cnt(Array.isArray(a) ? a[i] : 0));

/** persisted stats (save field `st`): sessions, finished runs, perfect escapes, per-biome steals / catches / falls */
export function sanitizeStats(o) {
  o = o && typeof o === 'object' ? o : {};
  return {
    sessions: cnt(o.sessions),
    runs: cnt(o.runs),
    perfect: cnt(o.perfect),
    steals: arr(o.steals),
    catches: arr(o.catches),
    falls: arr(o.falls),
  };
}

/** Golem speed factor after `fails` losses in a row (reset by any deposit): a gentle, invisible hand for stuck players */
export const golemAssist = (fails) => (fails >= 3 ? 0.88 : fails === 2 ? 0.94 : 1);

/** a deposit with no catch, no knock-loose and no shield pop pays +25% (at least 10) */
export const perfectBonus = (val) => Math.max(10, Math.round(val * 0.25));

/** owned pets out of 30: idx[species] is a 5-bit rarity mask */
export function collection(idx) {
  let n = 0;
  for (const m of idx || []) for (let r = 0; r < 5; r++) if (m & (1 << r)) n++;
  return n;
}
export const COLLECTION_MAX = 30;

/** camera shake amplitude, reduced to a quarter for players who switch on "reduce shake" */
export const shakeAmp = (shake, calm) => shake * shake * 0.5 * (calm ? 0.25 : 1);

/** never count a first-heist / previously knocked-loose or hurt deposit as flawless */
export const qualifiesPerfectEscape = (recapUsed, touched, completedHeists) => !recapUsed && !touched && completedHeists > 1;

/** deterministic one-temple daily marker; the core persists today's result so unlocking later cannot move it mid-day */
export function dailyGoldTemple(dayIndex, highestUnlockedBiome) {
  const day = Math.max(0, Math.floor(Number(dayIndex) || 0));
  const max = Math.min(4, Math.max(0, Math.floor(Number(highestUnlockedBiome) || 0)));
  return day % (max + 1);
}
