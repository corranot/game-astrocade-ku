// Pure shop economy & progression rules. No DOM / window / lib access.
import { CARDS, SERIES, RARITY_VALUE, MAX_TIER, DECOR, cardsInSeries } from '../cards/catalog.js';

export const DEFAULTS = {
  startCoins: 40,
  packCostMult: 1,
  priceMult: 1,
  prismHours: 8,
  raiseChance: 0.6,
};

const DUPE_FLAKES = { common: 4, rare: 8, epic: 15, mythic: 30 };
const SALE_FLAKES = { common: 2, rare: 3, epic: 5, mythic: 8 };
const POLISH_COST = [0, 0, 6, 14, 28, 45, 70]; // flakes to reach tier index (163 total)
export const OFFLINE_CAP_HOURS = 8;

export function createState(opts = {}) {
  return {
    v: 1,
    coins: opts.startCoins ?? DEFAULTS.startCoins,
    flakes: 0,
    level: 1,
    xp: 0,
    owned: CARDS.map(() => [0, 0]), // [count, tier]
    display: [-1, -1, -1],
    packs: 0,
    freePacks: SERIES.map((_, i) => (i === 0 ? 1 : 0)), // starter pack is on the house
    prism: { card: -1, t: 0 },
    vip: { day: 0, last: '' },
    chests: SERIES.map(() => false),
    missions: { day: '', list: [] },
    tut: { sold: false, display: false, polish: false },
    lastSeen: 0,
    clashDay: '',
    decor: DECOR.map(() => false),
    sold: 0,
    customers: 0,
  };
}

/** Repair a loaded save so missing/old fields never crash the game. */
export function normalizeState(s, opts) {
  const base = createState(opts);
  if (!s || typeof s !== 'object') return base;
  const out = { ...base, ...s };
  out.owned = CARDS.map((_, i) => {
    const o = Array.isArray(s.owned) && Array.isArray(s.owned[i]) ? s.owned[i] : [0, 0];
    return [Math.max(0, o[0] | 0), Math.max(0, Math.min(MAX_TIER, o[1] | 0))];
  });
  out.display = [0, 1, 2].map((i) => (Array.isArray(s.display) && Number.isInteger(s.display[i]) ? s.display[i] : -1));
  out.freePacks = SERIES.map((_, i) => (Array.isArray(s.freePacks) ? s.freePacks[i] | 0 : 0));
  out.chests = SERIES.map((_, i) => !!(Array.isArray(s.chests) && s.chests[i]));
  out.decor = DECOR.map((_, i) => !!(Array.isArray(s.decor) && s.decor[i]));
  out.prism = { ...base.prism, ...(s.prism || {}) };
  out.vip = { ...base.vip, ...(s.vip || {}) };
  out.tut = { ...base.tut, ...(s.tut || {}) };
  out.missions = s.missions && Array.isArray(s.missions.list) ? s.missions : base.missions;
  out.lastSeen = Number(s.lastSeen) || 0;
  return out;
}

// ---------- levels ----------
export function xpForLevel(level) {
  return Math.round(40 * Math.pow(level, 1.35));
}

/** Adds xp; returns number of level-ups (level-up bonus coins applied). */
export function addXp(state, n) {
  state.xp += n;
  let ups = 0;
  while (state.xp >= xpForLevel(state.level)) {
    state.xp -= xpForLevel(state.level);
    state.level += 1;
    state.coins += 25 * state.level;
    ups++;
  }
  return ups;
}

export function isSeriesUnlocked(state, sid) {
  return state.level >= SERIES[sid].unlock;
}
export function unlockedSeries(state) {
  return SERIES.filter((s) => isSeriesUnlocked(state, s.id)).map((s) => s.id);
}

// ---------- packs ----------
export function packCost(sid, mult = 1) {
  return Math.round(SERIES[sid].cost * mult);
}

/** Pays for a pack (free pack first). Returns 'free' | 'paid' | false. */
export function buyPack(state, sid, mult = 1) {
  if (state.freePacks[sid] > 0) {
    state.freePacks[sid]--;
    return 'free';
  }
  if (!isSeriesUnlocked(state, sid)) return false;
  const cost = packCost(sid, mult);
  if (state.coins < cost) return false;
  state.coins -= cost;
  return 'paid';
}

function pick(arr, rng) {
  return arr[Math.floor(rng() * arr.length) % arr.length];
}

function rollRarityGroup(rng) {
  const r = rng();
  if (r < 0.06) return 'epic';
  if (r < 0.32) return 'rare';
  return 'common';
}

function cardsOfGroup(sid, group) {
  const list = cardsInSeries(sid);
  if (group === 'epic') return list.filter((c) => c.rarity === 'epic' || c.rarity === 'mythic');
  return list.filter((c) => c.rarity === group);
}

/** Rolls 4 pulls for a pack, applying pity rules. Does not mutate state. */
export function rollPack(state, sid, rng) {
  const packNo = state.packs + 1;
  const pulls = [];
  for (let i = 0; i < 4; i++) {
    const g = rollRarityGroup(rng);
    const c = pick(cardsOfGroup(sid, g), rng);
    const tier = c.rarity !== 'common' && rng() < 0.15 ? 2 : 1;
    pulls.push({ id: c.id, tier });
  }
  // every pack: at least one new card or rare+
  const anyGood = pulls.some((p) => state.owned[p.id][0] === 0 || CARDS[p.id].rarity !== 'common');
  if (!anyGood) {
    const unowned = cardsInSeries(sid).filter((c) => state.owned[c.id][0] === 0);
    const c = unowned.length ? pick(unowned, rng) : pick(cardsOfGroup(sid, 'rare'), rng);
    pulls[2] = { id: c.id, tier: 1 };
  }
  // first pack ever, and every 3rd pack: epic Frame Break as the last card
  if (packNo === 1 || packNo % 3 === 0) {
    const c = pick(cardsOfGroup(sid, 'epic'), rng);
    pulls[3] = { id: c.id, tier: Math.max(2, pulls[3].tier) };
  }
  // every 7th pack: Rainbow Foil spark
  if (packNo % 7 === 0) pulls[3].tier = 5;
  // keep the best card for last for drama
  return pulls;
}

/** Applies pulls to the collection. Returns detailed results. */
export function applyPulls(state, pulls) {
  const results = pulls.map((p) => {
    const card = CARDS[p.id];
    const o = state.owned[p.id];
    const isNew = o[0] === 0;
    let flakes = 0;
    if (!isNew) {
      flakes = DUPE_FLAKES[card.rarity];
      state.flakes += flakes;
    }
    o[0] += 1;
    const upgraded = p.tier > o[1];
    o[1] = Math.max(o[1], p.tier);
    return { id: p.id, tier: p.tier, isNew, flakes, upgraded };
  });
  state.packs += 1;
  trackMission(state, 'pack', 1);
  const ups = addXp(state, 10);
  return { results, levelUps: ups };
}

export function openPack(state, sid, rng) {
  return applyPulls(state, rollPack(state, sid, rng));
}

// ---------- values, customers & haggling ----------
export function cardValue(id, tier = 1) {
  const c = CARDS[id];
  return Math.round(c.power * 6 * RARITY_VALUE[c.rarity] * (1 + (Math.max(1, tier) - 1) * 0.35) + 14);
}

export function spare(state, id) {
  return Math.max(0, state.owned[id][0] - 1);
}

/** Coins customers tip for the cards on your 3 showcase stands. */
export function displayTip(state) {
  let t = 0;
  for (const id of state.display) {
    if (id < 0 || state.owned[id][0] === 0) continue;
    t += Math.round(CARDS[id].power * RARITY_VALUE[CARDS[id].rarity] * state.owned[id][1] * 0.5);
  }
  const n = decorCount(state);
  return Math.round(t * (1 + 0.2 * n) + 3 * n);
}

// ---------- counter decor ----------
export function decorCount(state) {
  return (state.decor || []).filter(Boolean).length;
}

export function buyDecor(state, i) {
  if (!state.decor || state.decor[i] || !DECOR[i]) return false;
  if (state.coins < DECOR[i].cost) return false;
  state.coins -= DECOR[i].cost;
  state.decor[i] = true;
  addXp(state, 15);
  return true;
}

export function setDisplay(state, slot, id) {
  for (let i = 0; i < 3; i++) if (state.display[i] === id) state.display[i] = -1;
  state.display[slot] = id;
}

export const CUSTOMER_COUNT = 7;

export function makeCustomer(state, rng, opts = {}) {
  const unlocked = unlockedSeries(state);
  const pool = CARDS.filter((c) => unlocked.includes(c.series));
  const spares = pool.filter((c) => spare(state, c.id) > 0);
  const singles = pool.filter((c) => state.owned[c.id][0] === 1 && !opts.noCollector);
  let collector = false;
  let want;
  if (singles.length && state.packs >= 3 && rng() < 0.1) {
    // the dilemma customer: pays 3× for your LAST copy
    want = pick(singles, rng);
    collector = true;
  } else {
    want = spares.length && rng() < 0.75 ? pick(spares, rng) : pick(pool, rng);
  }
  let offer = Math.round(cardValue(want.id, 1) * (0.9 + rng() * 0.3));
  const featured = opts.featured ?? -1;
  if (want.series === featured) offer = Math.round(offer * 1.5);
  if (collector) offer *= 3;
  state.customers += 1;
  const owns = state.owned.filter((o) => o[0] > 0).length;
  return {
    who: opts.who ?? Math.floor(rng() * CUSTOMER_COUNT),
    want: want.id,
    offer,
    raised: false,
    collector,
    featured: want.series === featured,
    clash: owns >= 3 && (state.customers % 4 === 0 || isStuck(state)),
  };
}

/** No spares, no free packs and can't afford the cheapest pack → offer a zero-punishment clash. */
export function isStuck(state, mult = 1) {
  const spares = state.owned.some((o) => o[0] > 1);
  const free = state.freePacks.some((n) => n > 0);
  return !spares && !free && state.coins < packCost(0, mult);
}

export function canSell(state, cust) {
  if (!cust) return false;
  return cust.collector ? state.owned[cust.want][0] > 0 : spare(state, cust.want) > 0;
}

export function sell(state, cust, priceMult = 1) {
  if (!canSell(state, cust)) return null;
  const tip = displayTip(state);
  const coins = Math.round(cust.offer * priceMult);
  state.coins += coins + tip;
  state.owned[cust.want][0] -= 1;
  state.sold += 1;
  const flakes = SALE_FLAKES[CARDS[cust.want].rarity];
  state.flakes += flakes;
  trackMission(state, 'sell', 1);
  const levelUps = addXp(state, 15);
  return { coins, tip, flakes, levelUps };
}

/** Yellow button: ask for more. Returns 'up' or 'leave'. */
export function haggleRaise(cust, rng, chance = DEFAULTS.raiseChance, state = null) {
  if (cust.raised) return 'leave';
  if (rng() < chance) {
    cust.offer = Math.round(cust.offer * 1.35);
    cust.raised = true;
    if (state) trackMission(state, 'haggle', 1);
    return 'up';
  }
  return 'leave';
}

/** Blue button: customer asks for a different card instead. */
export function swapRequest(state, cust, rng, featured = -1) {
  for (let i = 0; i < 8; i++) {
    const n = makeCustomer(state, rng, { who: cust.who, noCollector: true, featured });
    state.customers -= 1;
    if (n.want !== cust.want) {
      cust.collector = false;
      cust.featured = n.featured;
      cust.want = n.want;
      cust.offer = n.offer;
      cust.raised = false;
      return cust;
    }
  }
  return cust;
}

// ---------- polish bench ----------
export function polishCost(state, id) {
  const t = Math.max(1, state.owned[id][1]);
  if (t >= MAX_TIER) return null;
  return POLISH_COST[t + 1];
}

export function canPolish(state, id) {
  const cost = polishCost(state, id);
  return state.owned[id][0] > 0 && cost !== null && state.flakes >= cost;
}

/** Pays and evolves a card one tier. Returns new tier or null. */
export function polish(state, id) {
  if (!canPolish(state, id)) return null;
  state.flakes -= polishCost(state, id);
  state.owned[id][1] += 1;
  trackMission(state, 'polish', 1);
  addXp(state, 20);
  return state.owned[id][1];
}

// ---------- prism box ----------
export function putInPrism(state, id, now) {
  if (state.prism.card >= 0) return false;
  if (state.owned[id][0] === 0 || state.owned[id][1] >= MAX_TIER) return false;
  state.prism = { card: id, t: now };
  return true;
}

export function prismProgress(state, now, hours = DEFAULTS.prismHours) {
  if (state.prism.card < 0) return 0;
  return Math.max(0, Math.min(1, (now - state.prism.t) / (hours * 3600 * 1000)));
}

export function claimPrism(state, now, hours = DEFAULTS.prismHours) {
  if (state.prism.card < 0 || prismProgress(state, now, hours) < 1) return -1;
  const id = state.prism.card;
  state.owned[id][1] = MAX_TIER;
  state.prism = { card: -1, t: 0 };
  addXp(state, 30);
  return id;
}

// ---------- 7-day VIP festival ----------
export const VIP_REWARDS = [
  { who: 0, kind: 'pack', series: 0, coins: 50, decor: 0 },
  { who: 1, kind: 'pack', series: 1, decor: 1 },
  { who: 2, kind: 'flakes', flakes: 300, decor: 2 },
  { who: 3, kind: 'card', card: 20, tier: 2, decor: 3 },
  { who: 4, kind: 'pack', series: 2, decor: 4 },
  { who: 5, kind: 'foil' },
  { who: 6, kind: 'card', card: 29, tier: 6 },
];

/** Returns the pending VIP day index (0-6) for today, or -1. Cumulative: missing a day loses nothing. */
export function pendingVip(state, today) {
  if (state.vip.day >= VIP_REWARDS.length) return -1;
  if (state.vip.last === today) return -1;
  return state.vip.day;
}

export function claimVip(state, today) {
  const d = pendingVip(state, today);
  if (d < 0) return null;
  const r = VIP_REWARDS[d];
  const out = { day: d, ...r };
  if (r.kind === 'pack') state.freePacks[r.series] += 1;
  if (r.coins) state.coins += r.coins;
  if (r.decor != null) {
    out.newDecor = !state.decor[r.decor];
    state.decor[r.decor] = true;
  }
  if (r.kind === 'flakes') state.flakes += r.flakes;
  if (r.kind === 'card') {
    const o = state.owned[r.card];
    o[0] += 1;
    o[1] = Math.max(o[1], r.tier);
  }
  if (r.kind === 'foil') {
    let best = -1;
    state.owned.forEach((o, i) => {
      if (o[0] > 0 && o[1] < 5 && (best < 0 || CARDS[i].power > CARDS[best].power)) best = i;
    });
    if (best >= 0) state.owned[best][1] = 5;
    else state.flakes += 150;
    out.card = best;
  }
  state.vip = { day: d + 1, last: today };
  return out;
}

// ---------- album ----------
export function seriesOwnedCount(state, sid) {
  return cardsInSeries(sid).filter((c) => state.owned[c.id][0] > 0).length;
}

export function canClaimChest(state, sid) {
  return !state.chests[sid] && seriesOwnedCount(state, sid) === 6;
}

export function claimChest(state, sid) {
  if (!canClaimChest(state, sid)) return null;
  state.chests[sid] = true;
  const coins = 150 * (sid + 1);
  const flakes = 40 * (sid + 1);
  state.coins += coins;
  state.flakes += flakes;
  addXp(state, 40);
  return { coins, flakes };
}

export function uniqueOwned(state) {
  return state.owned.filter((o) => o[0] > 0).length;
}

/** Leaderboard score. */
export function collectorPower(state) {
  let p = 0;
  state.owned.forEach((o, i) => {
    if (o[0] > 0) p += CARDS[i].power * o[1] * 10;
  });
  for (let s = 0; s < SERIES.length; s++) if (seriesOwnedCount(state, s) === 6) p += 500;
  return p;
}

// ---------- daily missions ----------
export const MISSION_POOL = [
  { k: 'sell', goal: 5, icon: '🪙' },
  { k: 'pack', goal: 3, icon: '🎴' },
  { k: 'polish', goal: 2, icon: '🧽' },
  { k: 'haggle', goal: 2, icon: '⬆' },
  { k: 'clash', goal: 1, icon: '⚔' },
];

export function ensureMissions(state, today, rng) {
  if (state.missions && state.missions.day === today && state.missions.list.length) return false;
  const pool = MISSION_POOL.slice();
  const list = [];
  while (list.length < 3) {
    const m = pool.splice(Math.floor(rng() * pool.length) % pool.length, 1)[0];
    list.push({ k: m.k, goal: m.goal, n: 0, claimed: false });
  }
  state.missions = { day: today, list };
  return true;
}

export function trackMission(state, k, amount = 1) {
  if (!state.missions) return;
  for (const m of state.missions.list) if (m.k === k && m.n < m.goal) m.n = Math.min(m.goal, m.n + amount);
}

export function claimableMissions(state) {
  return state.missions ? state.missions.list.filter((m) => !m.claimed && m.n >= m.goal).length : 0;
}

export function missionReward(state) {
  return { coins: 40 + state.level * 15, flakes: 20 };
}

export function claimMission(state, i) {
  const m = state.missions && state.missions.list[i];
  if (!m || m.claimed || m.n < m.goal) return null;
  m.claimed = true;
  const r = missionReward(state);
  state.coins += r.coins;
  state.flakes += r.flakes;
  addXp(state, 25);
  return r;
}

// ---------- offline shop income ----------
export function offlineRate(state) {
  return 20 + state.level * 10 + displayTip(state) * 4; // coins per hour
}

/** Coins earned while away (cap 8 h, nothing under 2 min or on first launch). */
export function offlineEarnings(state, now) {
  if (!state.lastSeen || state.packs === 0) return 0;
  const ms = now - state.lastSeen;
  if (ms < 120000) return 0;
  const h = Math.min(OFFLINE_CAP_HOURS, ms / 3600000);
  return Math.floor(h * offlineRate(state));
}

// ---------- weekly featured series ----------
export function weekIndex(now) {
  return Math.floor((now + 3 * 86400000) / (7 * 86400000)); // weeks start Monday (epoch was a Thursday)
}

/** The featured series this week: customers pay +50% for it. */
export function featuredSeries(state, now) {
  const u = unlockedSeries(state);
  return u[weekIndex(now) % u.length];
}

export function todayKey(date) {
  return `${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}`;
}

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
