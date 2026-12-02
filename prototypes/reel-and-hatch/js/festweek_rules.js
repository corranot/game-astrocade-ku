/* Pure, testable rules for the weekly Festival checklist: three goals a player can finish in any festival week.
   "Play on 3 days" gives a reason to return mid-week; the last reward is the biggest. A new festival week starts
   the list over. Saved as S.fw = {wk, l, h, d, got}: week number, Lantern creatures caught, festival hatches,
   a bit per festival day played, and a bit per reward claimed. */
export const FW_GOALS = Object.freeze([
  Object.freeze({ k: "l", need: 3, reward: "cash" }),
  Object.freeze({ k: "h", need: 1, reward: "lantern" }),
  Object.freeze({ k: "d", need: 3, reward: "mythic" }),
]);

export function fwFresh(wk) {
  return { wk: Number.isFinite(wk) ? wk : 0, l: 0, h: 0, d: 0, got: 0 };
}

const bits = n => { let c = 0; for (let x = n >>> 0; x; x &= x - 1) c++; return c; };

/** A saved checklist, cleaned, and started over when the festival week moved on. */
export function fwFor(raw, wk) {
  const r = raw && typeof raw === "object" ? raw : {};
  if (!Number.isFinite(r.wk) || r.wk !== wk) return fwFresh(wk);
  const int = (v, hi) => Number.isFinite(v) ? Math.max(0, Math.min(hi, Math.floor(v))) : 0;
  return { wk, l: int(r.l, 999), h: int(r.h, 999), d: int(r.d, 127), got: int(r.got, 7) };
}

/** Marks the festival day (0..6 within the week) as played. */
export function fwPlayDay(fw, day) {
  if (Number.isFinite(day) && day >= 0 && day < 7) fw.d |= 1 << Math.floor(day);
  return fw;
}

export function fwHave(fw, i) {
  const g = FW_GOALS[i];
  if (!g || !fw) return 0;
  return Math.min(g.need, g.k === "d" ? bits(fw.d) : fw[g.k] || 0);
}

export const fwDone = (fw, i) => !!fw && (fw.got >> i & 1) === 1;
export const fwReady = (fw, i) => !fwDone(fw, i) && fwHave(fw, i) >= FW_GOALS[i].need;
export const fwReadyCount = fw => FW_GOALS.reduce((n, _, i) => n + (fwReady(fw, i) ? 1 : 0), 0);

/** Two sessions of one player in the same week: keep the larger counts and every day and claim from both. */
export function fwMerge(a, b, wk) {
  const x = fwFor(a, wk), y = fwFor(b, wk);
  return { wk, l: Math.max(x.l, y.l), h: Math.max(x.h, y.h), d: x.d | y.d, got: x.got | y.got };
}
