// PROTOTYPE - NOT FOR PRODUCTION
// HoloPop Card Shop: the 35-second Mini-Clash, kid friendly and pure. Three coaster lanes each carry one bonus
// (an element +2, a star ×2, or "first card +3"). Both sides put one card on each lane; the side with more power
// wins a lane, two lanes win the clash. Losing still pays (zero punishment). No DOM, no three.js.
import { CARDS } from './CardCatalog.js';

export const CLASH_SECONDS = 35;

/** Lane bonuses on offer; three are drawn per clash. */
export const LANE_BONUSES = [
  { kind: 'element', element: 'fire', add: 2 },
  { kind: 'element', element: 'water', add: 2 },
  { kind: 'element', element: 'bolt', add: 2 },
  { kind: 'element', element: 'star', mul: 2 },
  { kind: 'first', add: 3 },
];

/** Card power in a clash: base power plus one per visual tier above Matte (polishing pays off here). */
export function cardPower(id, tier) {
  return CARDS[id].power + (tier - 1);
}

/**
 * Builds a clash: three lane bonuses, the player's hand of four (best owned cards with a little variety) and an
 * opponent line-up scaled to the shop level. One opponent card is shown up front so the player can plan.
 */
export function createClash(state, rng) {
  const bag = LANE_BONUSES.slice();
  const lanes = [];
  for (let i = 0; i < 3; i++) lanes.push(bag.splice(Math.floor(rng() * bag.length) % bag.length, 1)[0]);
  const owned = CARDS.filter((c) => state.owned[c.id][0] > 0)
    .map((c) => ({ id: c.id, tier: state.owned[c.id][1] }))
    .sort((a, b) => cardPower(b.id, b.tier) - cardPower(a.id, a.tier));
  const hand = owned.slice(0, 4);
  while (hand.length < 4) hand.push({ id: Math.floor(rng() * 6), tier: 1 }); // loaner starter cards
  // the rival is matched to your three best cards at 80-95 % of their power: close, but winnable with lane bonuses
  const lvl = state.level;
  const maxSeries = Math.min(4, Math.floor((lvl - 1) / 2));
  const pool = [];
  CARDS.forEach((c) => {
    if (c.series > maxSeries || c.rarity === 'mythic') return;
    for (let t = 1; t <= 4; t++) pool.push({ id: c.id, tier: t, p: cardPower(c.id, t) });
  });
  const foe = [];
  for (let i = 0; i < 3; i++) {
    const mine = hand[i] ? cardPower(hand[i].id, hand[i].tier) : 4;
    const target = Math.max(2, Math.round(mine * (0.8 + rng() * 0.15)));
    const close = pool.filter((x) => Math.abs(x.p - target) <= 1 && !foe.some((f) => f.id === x.id));
    const pick = close.length ? close[Math.floor(rng() * close.length) % close.length] : pool.reduce((a, b) => (Math.abs(b.p - target) < Math.abs(a.p - target) ? b : a));
    foe.push({ id: pick.id, tier: pick.tier });
  }
  return { lanes, hand, foe, shown: Math.floor(rng() * 3), placed: [null, null, null], order: [] };
}

/** Puts hand card h on lane l (or moves it there). */
export function place(clash, h, l) {
  clash.placed = clash.placed.map((p) => (p === h ? null : p));
  if (clash.placed[l] == null) clash.placed[l] = h;
  clash.order = clash.order.filter((x) => x !== h).concat([h]);
}

/** Fills empty lanes with the remaining hand cards (when time runs out). */
export function autoFill(clash) {
  for (let l = 0; l < 3; l++) {
    if (clash.placed[l] != null) continue;
    const free = [0, 1, 2, 3].find((h) => !clash.placed.includes(h));
    place(clash, free, l);
  }
}

function lanePower(card, laneIdx, lanes, isFirst, side) {
  const c = CARDS[card.id];
  const b = lanes[laneIdx];
  let p = cardPower(card.id, card.tier);
  if (b.kind === 'element' && b.element === c.element) {
    if (b.add) p += b.add;
    if (b.mul) p *= b.mul;
    if (c.effect === 'double') p += cardPower(card.id, card.tier);
  }
  if (b.kind === 'first' && isFirst) p += b.add;
  // buddies on the neighbouring lanes
  side.forEach((other, k) => {
    if (other && Math.abs(k - laneIdx) === 1 && CARDS[other.id].effect === 'buddy') p += 2;
  });
  return p;
}

/** Scores every lane: { lanes: [{ me, foe, win }], wins, win }. Ties go to a shield card, else to the player. */
export function resolve(clash) {
  const mine = clash.placed.map((h) => (h == null ? null : clash.hand[h]));
  const firstHand = clash.order[0];
  const res = clash.lanes.map((b, l) => {
    const me = mine[l] ? lanePower(mine[l], l, clash.lanes, clash.placed[l] === firstHand, mine) : 0;
    const foe = lanePower(clash.foe[l], l, clash.lanes, l === 0, clash.foe);
    let win = me > foe;
    if (me === foe) win = !(CARDS[clash.foe[l].id].effect === 'shield' && !(mine[l] && CARDS[mine[l].id].effect === 'shield'));
    return { me, foe, win };
  });
  const wins = res.filter((r) => r.win).length;
  return { lanes: res, wins, win: wins >= 2 };
}

/** Rewards: a win gives a gold pack of the best unlocked series (the first win a Rainbow Foil too); a loss still pays. */
export function clashReward(state, result) {
  const unlocked = [0, 1, 2, 3, 4].filter((sid) => state.level >= [1, 2, 4, 6, 8][sid]);
  // the first win also turns your best card Rainbow Foil (GDD: gold pack + first Rainbow Foil card)
  if (result.win) return { pack: unlocked[unlocked.length - 1], coins: 10 * result.wins, flakes: 8, foil: state.clashWins === 0 };
  return { pack: -1, coins: 12 + 6 * result.wins, flakes: 5 + 3 * result.wins };
}
