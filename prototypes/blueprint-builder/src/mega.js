// Blueprint Builder — "Mega Build" boss levels: every 10th house is a showcase build.
// Pure rules (no window/document/lib access).

export const MEGA = Object.freeze({ every: 10, coinMul: 2, gold: 3, parMul: 1.25 });

/** Level index (0-based) → is it a Mega Build? Levels 10, 20, 30… (1-based). */
export function isMega(idx) {
  const i = Math.floor(Number(idx));
  return Number.isFinite(i) && i >= MEGA.every - 1 && (i + 1) % MEGA.every === 0;
}

/** Deterministically pick up to n non-base slot indices to turn golden. */
export function megaGoldSlots(slots, n = MEGA.gold, seed = 1) {
  const cand = [];
  (slots || []).forEach((s, i) => {
    if (s && s.kind !== 'base' && !s.gold) cand.push(i);
  });
  let h = (seed * 2654435761) >>> 0 || 1;
  const out = [];
  while (out.length < n && cand.length) {
    h ^= h << 13;
    h >>>= 0;
    h ^= h >>> 17;
    h ^= h << 5;
    h >>>= 0;
    out.push(cand.splice(h % cand.length, 1)[0]);
  }
  return out.sort((a, b) => a - b);
}
