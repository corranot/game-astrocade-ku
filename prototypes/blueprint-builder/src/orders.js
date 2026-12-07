// Blueprint Builder — Client Orders: an optional request per house for bonus coins.
// Pure rules (no window/document/lib access).

export const CLIENTS = Object.freeze(['👵', '👨‍🍳', '👷', '🧑‍🎨', '👩‍🚀', '🧙', '🤠']);
export const ORDER_FROM = 2; // no orders during the first two (tutorial) houses

function h32(a, b) {
  let h = (Math.imul(a | 0, 2654435761) ^ Math.imul(b | 0, 1597334677)) >>> 0;
  h ^= h >>> 16;
  h = Math.imul(h, 2246822519) >>> 0;
  h ^= h >>> 13;
  return h >>> 0;
}

/**
 * The order for level `idx` (0-based) with `slots` pieces, deterministic per save seed.
 * { type: 'perfect'|'combo'|'speed', n, reward, client } or null.
 * perfect: n perfect snaps · combo: reach combo xn · speed: finish within n% of the target time.
 */
export function orderFor(idx, slots, seed = 0) {
  if (!(idx >= ORDER_FROM)) return null;
  const h = h32(idx + 17, seed);
  const types = ['perfect', 'combo', 'speed'];
  const type = types[h % 3];
  const S = Math.max(3, slots | 0);
  let n;
  if (type === 'perfect') n = Math.max(2, Math.min(5, Math.round(S / 4)));
  else if (type === 'combo') n = Math.max(3, Math.min(7, Math.round(S / 3)));
  else n = 80;
  const reward = 10 + Math.min(idx, 60) * 2;
  return { type, n, reward, client: CLIENTS[(h >>> 8) % CLIENTS.length] };
}

/** Live progress: { cur, need, done } from { perfects, maxCombo } (speed is judged at the end). */
export function orderProgress(o, st) {
  if (!o) return null;
  if (o.type === 'perfect') {
    const cur = Math.min(o.n, st.perfects | 0);
    return { cur, need: o.n, done: cur >= o.n };
  }
  if (o.type === 'combo') {
    const cur = Math.min(o.n, st.maxCombo | 0);
    return { cur, need: o.n, done: cur >= o.n };
  }
  return { cur: 0, need: 1, done: false };
}

/** Final verdict at house completion. time/par in seconds. */
export function orderDone(o, st, time, par) {
  if (!o) return false;
  if (o.type === 'speed') return time <= (par * o.n) / 100;
  return orderProgress(o, st).done;
}
