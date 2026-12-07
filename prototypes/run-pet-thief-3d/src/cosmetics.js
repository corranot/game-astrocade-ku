// Pure cosmetic-trail unlock/equip logic, tested without DOM/game state.
export const TRAILS = [
  { id: 1, price: 1200, color: 0xffd23f }, // Star Trail
  { id: 2, price: 4500, color: 0x67e8ff }, // Aurora Trail
];
export const trailById = (id) => TRAILS.find((t) => t.id === id) || null;
export const hasTrail = (unlocks, id) => !!(unlocks & (1 << id));

/** buys an absent trail or equips an unlocked one. Returns a fresh serializable state + changed/paid. */
export function trailAction(state, id) {
  const t = trailById(id);
  const s = {
    coins: Math.max(0, Math.floor(Number(state?.coins) || 0)),
    unlocks: Math.max(0, Math.floor(Number(state?.unlocks) || 0)),
    active: Math.max(0, Math.min(2, Math.floor(Number(state?.active) || 0))),
  };
  if (!t) return { ...s, changed: false, paid: 0 };
  if (hasTrail(s.unlocks, id)) return { ...s, active: id, changed: s.active !== id, paid: 0 };
  if (s.coins < t.price) return { ...s, changed: false, paid: 0 };
  return { coins: s.coins - t.price, unlocks: s.unlocks | (1 << id), active: id, changed: true, paid: t.price };
}

/** whether a purchased head start should be consumed on the next heist; new players retain the guaranteed first-heist flow */
export function consumeHeadStart(charges, completedHeists) {
  const n = Math.max(0, Math.floor(Number(charges) || 0));
  if (n > 0 && Number(completedHeists) > 0) return { charges: n - 1, delay: 2.5 };
  return { charges: n, delay: 0 };
}

export const DECORS = [
  { bit: 1, price: 3500, name: 'fountain', desc: 'fountainD', icon: 'fountain', bg: '#c9f6ff' },
  { bit: 2, price: 5500, name: 'lanterns', desc: 'lanternsD', icon: 'lanterns', bg: '#fff0b8' },
  { bit: 4, price: 8000, name: 'shelf', desc: 'shelfD', icon: 'shelf', bg: '#e0f4be' },
];
/** one-time purchase for a base-decor bit; old progress/other cosmetic bits are preserved */
export function decorAction(state, bit) {
  const d = DECORS.find((x) => x.bit === bit);
  const coins = Math.max(0, Math.floor(Number(state?.coins) || 0));
  const owned = Math.max(0, Math.floor(Number(state?.owned) || 0)) & 7;
  if (!d || (owned & bit) || coins < d.price) return { coins, owned, changed: false };
  return { coins: coins - d.price, owned: owned | bit, changed: true };
}
