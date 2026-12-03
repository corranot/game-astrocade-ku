// Mini-Clash: 3 lanes, each with a bonus. Place 3 cards, win 2 lanes to earn a Gold Pack.
// Pure logic — no DOM.
import { CARDS } from '../cards/catalog.js';
import { unlockedSeries, trackMission } from './shopLogic.js';

export const CLASH_SECONDS = 35;

export const LANE_POOL = [
  { id: 'fire', icon: '🔥', text: '+2', test: (c) => c.element === 'fire', add: 2 },
  { id: 'water', icon: '💧', text: '+2', test: (c) => c.element === 'water', add: 2 },
  { id: 'bolt', icon: '⚡', text: '+2', test: (c) => c.element === 'bolt', add: 2 },
  { id: 'star', icon: '⭐', text: '×2', test: (c) => c.element === 'star', mul: 2 },
  { id: 'first', icon: '①', text: '+3', first: true, add: 3 },
];

export function pickLanes(rng) {
  const pool = LANE_POOL.slice();
  const out = [];
  while (out.length < 3) out.push(pool.splice(Math.floor(rng() * pool.length) % pool.length, 1)[0]);
  return out;
}

export function tierBonus(tier) {
  return Math.floor((Math.max(1, tier) - 1) / 2);
}

/**
 * Computes lane totals. side = [{id, tier}|null ×3]; firstLane = index of the first card the
 * side placed (for the '①' lane), or -1.
 */
export function sidePowers(side, lanes, firstLane) {
  const base = side.map((s, i) => {
    if (!s) return 0;
    const c = CARDS[s.id];
    let p = c.power + tierBonus(s.tier) + (c.effect === 'spark' ? 1 : 0);
    const lane = lanes[i];
    if (lane.first) {
      if (firstLane === i) p += lane.add;
    } else if (lane.test(c)) {
      if (lane.mul) p *= lane.mul;
      else p += lane.add;
    }
    return p;
  });
  const out = base.slice();
  side.forEach((s, i) => {
    if (s && CARDS[s.id].effect === 'boost') {
      if (i > 0 && side[i - 1]) out[i - 1] += 2;
      if (i < 2 && side[i + 1]) out[i + 1] += 2;
    }
  });
  return out;
}

export function resolveClash(player, opp, lanes, playerFirst = -1, oppFirst = -1) {
  const pp = sidePowers(player, lanes, playerFirst);
  const op = sidePowers(opp, lanes, oppFirst);
  let wins = 0;
  const res = lanes.map((_, i) => {
    let w;
    if (pp[i] > op[i]) w = 'p';
    else if (pp[i] < op[i]) w = 'o';
    else {
      const ps = player[i] && CARDS[player[i].id].effect === 'shield';
      const os = opp[i] && CARDS[opp[i].id].effect === 'shield';
      w = ps && !os ? 'p' : os && !ps ? 'o' : 'tie';
    }
    if (w === 'p') wins++;
    return { p: pp[i], o: op[i], winner: w };
  });
  return { lanes: res, wins, win: wins >= 2 };
}

/** 4 cards from the player's collection (repeats allowed if the collection is tiny). */
export function dealHand(state, rng) {
  const owned = [];
  state.owned.forEach((o, i) => {
    if (o[0] > 0) owned.push({ id: i, tier: o[1] });
  });
  const hand = [];
  const pool = owned.slice();
  while (hand.length < 4 && owned.length) {
    if (!pool.length) pool.push(...owned);
    hand.push({ ...pool.splice(Math.floor(rng() * pool.length) % pool.length, 1)[0] }); // copies: repeats stay distinct
  }
  return hand;
}

/** Opponent cards scaled to the player's best hand, kid-friendly (slightly weaker on average). */
export function makeOpponent(state, rng, hand) {
  const unlocked = unlockedSeries(state);
  const pool = CARDS.filter((c) => unlocked.includes(c.series));
  const avg = hand.length ? hand.reduce((a, h) => a + CARDS[h.id].power + tierBonus(h.tier), 0) / hand.length : 2;
  const cards = [];
  for (let i = 0; i < 3; i++) {
    const near = pool.filter((c) => c.power >= avg - 1 && c.power <= avg + 2);
    const list = near.length ? near : pool;
    const c = list[Math.floor(rng() * list.length) % list.length];
    const top = Math.min(5, 1 + Math.floor(state.level / 2));
    cards.push({ id: c.id, tier: Math.max(1, top - Math.floor(rng() * 2)) });
  }
  return cards;
}

/** Fill empty lanes with remaining hand cards (used when the timer runs out). */
export function autoFill(placed, hand, used) {
  const out = placed.slice();
  const free = hand.filter((_, i) => !used.includes(i));
  for (let i = 0; i < 3; i++) if (!out[i] && free.length) out[i] = free.shift();
  return out;
}

/**
 * Rewards: 3/3 lanes or the first win of the day → free pack of the best unlocked series;
 * other wins → coins + starflakes; losses still pay a little (zero-punishment).
 */
export function clashReward(state, result, today = '') {
  const best = Math.max(...unlockedSeries(state));
  if (result.win) {
    trackMission(state, 'clash', 1);
    const firstToday = today && state.clashDay !== today;
    if (today) state.clashDay = today;
    if (result.wins >= 3 || firstToday) {
      state.freePacks[best] += 1;
      state.flakes += 15;
      return { pack: best, coins: 0, flakes: 15 };
    }
    const coins = 40 + state.level * 10;
    state.coins += coins;
    state.flakes += 25;
    return { pack: -1, coins, flakes: 25 };
  }
  const coins = 15 + state.level * 4;
  state.coins += coins;
  state.flakes += 8;
  return { pack: -1, coins, flakes: 8 };
}
