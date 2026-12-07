// Blueprint Builder — Town Decor: one-time coin purchases that dress up "My Town".
// Pure catalogue, purchase rules and layout (no window/document/lib/THREE access).

export const DECOR = Object.freeze([
  { id: 'flowers', ic: '🌷', price: 120 },
  { id: 'lamps', ic: '💡', price: 240 },
  { id: 'fountain', ic: '⛲', price: 450 },
  { id: 'windmill', ic: '🌬️', price: 800 },
]);

export function sanitizeDecor(list) {
  if (!Array.isArray(list)) return [];
  const ok = new Set(DECOR.map((d) => d.id));
  return [...new Set(list.filter((x) => ok.has(x)))];
}

/** { ok, reason } for buying decor `id` with `coins` while owning `owned`. */
export function canBuyDecor(owned, id, coins) {
  const d = DECOR.find((x) => x.id === id);
  if (!d) return { ok: false, reason: 'unknown' };
  if ((owned || []).includes(id)) return { ok: false, reason: 'owned' };
  if (!(coins >= d.price)) return { ok: false, reason: 'coins', need: d.price - (coins || 0) };
  return { ok: true, price: d.price };
}

/**
 * Where each decor piece stands: between the build plot (half-extent `clear`) and the town
 * arcs (radius >= max(clear + 6, 13)), behind the plot (negative z) so the yard stays free.
 * Returns [{ x, z, rot, r }] where r is the footprint radius.
 */
export function decorLayout(id, clear = 3) {
  const R = Math.max(clear + 3.2, 8.5);
  const at = (a, r, fp, rot = 0) => ({ x: Math.sin(a) * r, z: Math.cos(a) * r, rot, r: fp });
  switch (id) {
    case 'fountain':
      return [at(Math.PI, R + 0.6, 1.6)];
    case 'lamps':
      return [-1.5, -0.3, 0.62, 1.5].map((o) => at(Math.PI + o, o === -0.3 ? R - 1.3 : R, 0.4));
    case 'flowers':
      return [0.3, 1.05].map((o) => at(Math.PI + o, R + 0.4, 0.9, o));
    case 'windmill':
      return [at(Math.PI - 0.5, R + 0.9, 1.5, -0.5)];
    default:
      return [];
  }
}
