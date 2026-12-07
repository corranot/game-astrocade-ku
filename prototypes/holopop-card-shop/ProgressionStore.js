// HoloPop Card Shop: the whole economy as pure functions over one compact, JSON-safe state object (what
// lib.saveUserGameState stores). Packs with a kid-friendly pity system, duplicates to starflakes, customers and
// 3-icon haggling, polish costs, shop levels, showcase tips, album chests, the overnight Prism Box, the cumulative
// 7-day VIP festival and Collector Power. Randomness comes in through an injected rng() so tests are deterministic.
import { CARDS, SERIES, MAX_TIER, cardsInSeries } from './CardCatalog.js';

export const SAVE_VERSION = 1;

/** Tuning defaults; game_config.json overrides them through `opts`. */
export const DEFAULTS = {
  startCoins: 0,
  rarityWeights: { common: 60, rare: 27, epic: 10, mythic: 3 },
  dupFlakes: { common: 3, rare: 5, epic: 9, mythic: 15 },
  polishCost: [0, 0, 6, 14, 28, 45, 70], // starflakes to reach tier n
  offerBase: { common: 9, rare: 17, epic: 34, mythic: 70 },
  raiseChance: 0.7,
  raiseBonus: 0.3,
  xpPack: 10, xpSale: 6, xpPolish: 12, xpClash: 15, xpChest: 30,
  prismHours: 12,
  decorCost: [60, 120, 200, 320],
};

/** Shop level n needs this much xp to reach n + 1. */
export function xpForLevel(level) {
  return 40 + 30 * (level - 1);
}

export function createState(opts = {}) {
  return {
    v: SAVE_VERSION,
    coins: opts.startCoins ?? DEFAULTS.startCoins,
    flakes: 0,
    level: 1,
    xp: 0,
    owned: CARDS.map(() => [0, 1]), // [count, visual tier 1..6]
    display: [-1, -1, -1], // 3 showcase stands
    packsOpened: 0,
    pity: { epic: 0, foil: 0 },
    chests: [0, 0, 0, 0, 0],
    prism: { card: -1, t: 0 },
    vip: { day: 0, last: '' }, // VIP days claimed (0, 1, 2 ... the week repeats after day 7) and the last claim's day
    pendingPacks: [], // gift packs owed but not opened yet (saved with the claim, so closing the app loses nothing)
    duelSeen: false, // the first, scripted Mini-Duel has been offered
    decor: [0, 0, 0, 0],
    sales: 0,
    clashWins: 0,
    best: 0, // best Collector Power sent to the leaderboard
    tut: { rip: false, sold: false, show: false, polish: false, skip: false },
    lastSeen: 0,
  };
}

/** Repairs and upgrades any saved state; unknown or broken fields fall back to a fresh state's. */
export function normalizeState(raw, opts = {}) {
  const base = createState(opts);
  if (!raw || typeof raw !== 'object' || raw.v !== SAVE_VERSION) return base;
  const out = { ...base, ...raw };
  out.owned = base.owned.map((d, i) => {
    const o = Array.isArray(raw.owned) ? raw.owned[i] : null;
    if (!Array.isArray(o)) return d;
    return [Math.max(0, Math.floor(+o[0] || 0)), Math.min(MAX_TIER, Math.max(1, Math.floor(+o[1] || 1)))];
  });
  out.display = base.display.map((d, i) => {
    const v = Array.isArray(raw.display) ? +raw.display[i] : -1;
    return Number.isInteger(v) && v >= 0 && v < CARDS.length && out.owned[v][0] > 0 ? v : -1;
  });
  out.chests = base.chests.map((d, i) => (Array.isArray(raw.chests) && raw.chests[i] ? 1 : 0));
  out.decor = base.decor.map((d, i) => (Array.isArray(raw.decor) && raw.decor[i] ? 1 : 0));
  out.pity = { ...base.pity, ...(raw.pity || {}) };
  out.prism = { ...base.prism, ...(raw.prism || {}) };
  out.vip = { ...base.vip, ...(raw.vip || {}) };
  out.tut = { ...base.tut, ...(raw.tut || {}) };
  out.pendingPacks = (Array.isArray(raw.pendingPacks) ? raw.pendingPacks : []).map((x) => Math.floor(+x)).filter((x) => x >= 0 && x < SERIES.length).slice(0, 10);
  out.duelSeen = !!raw.duelSeen;
  for (const k of ['coins', 'flakes', 'level', 'xp', 'packsOpened', 'sales', 'clashWins', 'best']) {
    out[k] = Math.max(k === 'level' ? 1 : 0, Math.floor(+out[k] || 0));
  }
  return out;
}

/**
 * Merges a cloud save that arrived after the player already started playing:
 * keeps the higher progress across cards, tiers, level/XP, currencies, chests, decor, VIP, Prism Box, and tutorial flags
 * so a slow network read can never wipe an existing player's shop or lose fresh tutorial progress.
 */
export function mergeLateSave(live, stored, opts = {}) {
  const a = normalizeState(live, opts);
  const b = normalizeState(stored, opts);
  const out = b.level > a.level || (b.level === a.level && b.xp >= a.xp) ? { ...b } : { ...a };
  out.coins = Math.max(a.coins, b.coins);
  out.flakes = Math.max(a.flakes, b.flakes);
  out.packsOpened = Math.max(a.packsOpened, b.packsOpened);
  out.sales = Math.max(a.sales, b.sales);
  out.clashWins = Math.max(a.clashWins, b.clashWins);
  out.best = Math.max(a.best, b.best);
  out.duelSeen = a.duelSeen || b.duelSeen;
  out.owned = a.owned.map((oa, i) => {
    const ob = b.owned[i] || [0, 1];
    return [Math.max(oa[0], ob[0]), Math.max(oa[1], ob[1])];
  });
  out.display = [0, 1, 2].map((i) => {
    const pick = b.display[i] >= 0 ? b.display[i] : a.display[i];
    return pick >= 0 && out.owned[pick] && out.owned[pick][0] > 0 ? pick : -1;
  });
  out.chests = a.chests.map((v, i) => (v || b.chests[i] ? 1 : 0));
  out.decor = a.decor.map((v, i) => (v || b.decor[i] ? 1 : 0));
  out.pity = { epic: Math.max(a.pity.epic || 0, b.pity.epic || 0), foil: Math.max(a.pity.foil || 0, b.pity.foil || 0) };
  out.prism = b.prism.card >= 0 ? { ...b.prism } : { ...a.prism };
  out.vip = (b.vip.day || 0) >= (a.vip.day || 0) ? { ...b.vip } : { ...a.vip };
  out.pendingPacks = (b.pendingPacks.length >= a.pendingPacks.length ? b.pendingPacks : a.pendingPacks).slice(0, 10);
  out.tut = {
    rip: !!(a.tut.rip || b.tut.rip),
    sold: !!(a.tut.sold || b.tut.sold),
    show: !!(a.tut.show || b.tut.show),
    polish: !!(a.tut.polish || b.tut.polish),
    skip: !!(a.tut.skip || b.tut.skip),
  };
  out.mute = typeof b.mute === 'boolean' ? b.mute : a.mute;
  out.lastSeen = Math.max(a.lastSeen || 0, b.lastSeen || 0);
  return out;
}

export function todayKey(d = new Date()) {
  const m = String(d.getMonth() + 1).padStart(2, '0'), day = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${m}-${day}`;
}

// ---------- levels ----------
export function isSeriesUnlocked(s, sid) {
  return s.level >= SERIES[sid].unlock;
}
/** Adds xp; returns the list of levels gained (usually empty). */
export function addXp(s, n) {
  const gained = [];
  s.xp += n;
  while (s.xp >= xpForLevel(s.level)) {
    s.xp -= xpForLevel(s.level);
    s.level += 1;
    s.coins += 20 * s.level;
    gained.push(s.level);
  }
  return gained;
}

// ---------- packs ----------
export function packCost(sid, mult = 1) {
  return Math.round(SERIES[sid].price * mult);
}

function pickRarity(rng, weights) {
  const total = weights.common + weights.rare + weights.epic + weights.mythic;
  let r = rng() * total;
  for (const k of ['common', 'rare', 'epic', 'mythic']) {
    r -= weights[k];
    if (r < 0) return k;
  }
  return 'common';
}
function pickOf(rng, list) {
  return list[Math.floor(rng() * list.length) % list.length];
}

/**
 * Rolls a 4-card pack of series sid (without changing the state). Each result is { id, tier }.
 * The very first pack is scripted for the first minute: two copies of the same common (one to keep, one for the
 * first customer) and a guaranteed epic that arrives already Frame Break. Pity: every pack has a new card or a
 * rare+, every 3rd pack ends with an epic+ at Frame Break, every 7th pack has a Rainbow Foil card.
 */
export function rollPack(s, sid, rng, weights = DEFAULTS.rarityWeights) {
  const pool = cardsInSeries(sid);
  if (s.packsOpened === 0 && sid === 0) {
    const c = pool.filter((c2) => c2.rarity === 'common');
    const ep = pool.find((c2) => c2.rarity === 'epic');
    return [{ id: c[0].id, tier: 1 }, { id: c[1].id, tier: 1 }, { id: c[0].id, tier: 1 }, { id: ep.id, tier: 2 }];
  }
  const res = [];
  for (let i = 0; i < 4; i++) {
    const r = pickRarity(rng, weights);
    const of = pool.filter((c) => c.rarity === r);
    res.push({ id: pickOf(rng, of.length ? of : pool).id, tier: 1 });
  }
  const n = s.packsOpened + 1;
  const owned = (id) => s.owned[id][0] > 0 || res.some((x, k) => k < 3 && x.id === id);
  // pity 1: something new or rare+
  if (!res.some((x) => !s.owned[x.id][0] || CARDS[x.id].rarity !== 'common')) {
    const fresh = pool.filter((c) => !owned(c.id));
    res[3] = { id: (fresh.length ? pickOf(rng, fresh) : pickOf(rng, pool.filter((c) => c.rarity === 'rare'))).id, tier: 1 };
  }
  // pity 2: every 3rd pack an epic or mythic at Frame Break
  if (n % 3 === 0) {
    const hi = pool.filter((c) => c.rarity === 'epic' || c.rarity === 'mythic');
    res[3] = { id: pickOf(rng, hi).id, tier: 2 };
  }
  // pity 3: every 7th pack a Rainbow Foil card (tier 5) or a mythic
  if (n % 7 === 0) {
    const myth = pool.find((c) => c.rarity === 'mythic');
    res[2] = s.owned[myth.id][0] ? { id: pickOf(rng, pool).id, tier: 5 } : { id: myth.id, tier: 2 };
  }
  return res;
}

/**
 * Opens a rolled pack into the collection. A card's visual tier only ever goes up. A duplicate also gives
 * starflakes. Returns the results annotated with { isNew, flakes } plus levels gained.
 */
export function openPack(s, results, opts = {}) {
  const dup = opts.dupFlakes || DEFAULTS.dupFlakes;
  const out = results.map((r) => {
    const o = s.owned[r.id];
    const isNew = o[0] === 0;
    o[0] += 1;
    o[1] = Math.max(o[1], r.tier);
    const flakes = isNew ? 0 : dup[CARDS[r.id].rarity];
    s.flakes += flakes;
    return { ...r, isNew, flakes };
  });
  s.packsOpened += 1;
  const levels = addXp(s, DEFAULTS.xpPack);
  return { results: out, levels };
}

export function buyPack(s, sid, mult = 1) {
  if (!isSeriesUnlocked(s, sid)) return false;
  const c = packCost(sid, mult);
  if (s.coins < c) return false;
  s.coins -= c;
  return true;
}

// ---------- customers ----------
/** Copies the player can sell: never the last one, never one on a showcase stand when it is the last two. */
export function spare(s, id) {
  return Math.max(0, s.owned[id][0] - 1);
}
export function offerFor(id, tier, mult = 1) {
  const c = CARDS[id];
  return Math.round(DEFAULTS.offerBase[c.rarity] * (1 + 0.25 * (tier - 1)) * mult);
}

/**
 * A new visitor and the card they want: preferably one the player has a spare of (so a sale is possible),
 * sometimes one they do not own yet (a reason to open more packs). The first visitor always wants the duplicate.
 */
export function makeCustomer(s, rng, opts = {}) {
  const spares = CARDS.filter((c) => spare(s, c.id) > 0);
  const unlocked = CARDS.filter((c) => isSeriesUnlocked(s, c.series));
  let want;
  if (spares.length && (s.sales === 0 || rng() < 0.78)) want = pickOf(rng, spares).id;
  else want = pickOf(rng, unlocked.length ? unlocked : CARDS).id;
  const who = Math.floor(rng() * (opts.visitors || 10));
  const offer = offerFor(want, 1, opts.priceMult || 1);
  // the first duel is scripted once the shop reaches level 2; after that a share of visitors challenge you
  const first = s.level >= 2 && !s.duelSeen && s.clashWins === 0;
  const clash = first || (s.packsOpened >= 2 && rng() < (opts.clashChance ?? 0.22));
  return { who, want, offer, raised: false, clash };
}

export function canSell(s, cu) {
  return !!cu && spare(s, cu.want) > 0;
}

/** Sells one copy; returns { coins, tip, flakes, levels }. The showcase adds a tip to every sale. */
export function sell(s, cu) {
  if (!canSell(s, cu)) return null;
  s.owned[cu.want][0] -= 1;
  const tip = displayTip(s);
  const coins = cu.offer;
  s.coins += coins + tip;
  s.sales += 1;
  const flakes = 1;
  s.flakes += flakes;
  const levels = addXp(s, DEFAULTS.xpSale);
  return { coins, tip, flakes, levels };
}

/** The yellow haggle icon: kid friendly, a miss never loses the sale, the visitor just keeps their offer. */
export function haggleRaise(cu, rng, chance = DEFAULTS.raiseChance) {
  if (cu.raised) return 'done';
  cu.raised = true;
  if (rng() < chance) {
    cu.offer = Math.round(cu.offer * (1 + DEFAULTS.raiseBonus));
    return 'up';
  }
  return 'kept';
}

/** The blue haggle icon: the visitor asks for a different card the player can actually sell, if there is one. */
export function swapRequest(s, cu, rng, mult = 1) {
  const spares = CARDS.filter((c) => spare(s, c.id) > 0 && c.id !== cu.want);
  if (!spares.length) return false;
  cu.want = pickOf(rng, spares).id;
  cu.offer = offerFor(cu.want, 1, mult);
  cu.raised = false;
  return true;
}

// ---------- showcase & decor ----------
export function setDisplay(s, slot, id) {
  const at = s.display.indexOf(id);
  if (at >= 0) s.display[at] = -1;
  s.display[slot] = id;
}
/** Coins every sale earns from the showcase: higher tiers and decor make visitors tip more. */
export function displayTip(s) {
  let t = 0;
  s.display.forEach((id) => {
    if (id >= 0 && s.owned[id][0] > 0) t += 1 + s.owned[id][1];
  });
  const decor = s.decor.reduce((a, b) => a + b, 0);
  return t ? Math.round(t * (1 + 0.25 * decor)) : 0;
}
export function buyDecor(s, i) {
  if (s.decor[i]) return false;
  const c = DEFAULTS.decorCost[i];
  if (s.coins < c) return false;
  s.coins -= c;
  s.decor[i] = 1;
  return true;
}

// ---------- polish bench ----------
export function polishCost(s, id) {
  const t = s.owned[id][1];
  return t >= MAX_TIER ? null : DEFAULTS.polishCost[t + 1];
}
export function canPolish(s, id) {
  const c = polishCost(s, id);
  return s.owned[id][0] > 0 && c !== null && s.flakes >= c;
}
/** Spends starflakes and raises the card one tier; returns { tier, levels } or null. */
export function polish(s, id) {
  if (!canPolish(s, id)) return null;
  s.flakes -= polishCost(s, id);
  s.owned[id][1] += 1;
  const levels = addXp(s, DEFAULTS.xpPolish);
  return { tier: s.owned[id][1], levels };
}

// ---------- album ----------
export function seriesOwnedCount(s, sid) {
  return cardsInSeries(sid).filter((c) => s.owned[c.id][0] > 0).length;
}
export function canClaimChest(s, sid) {
  return !s.chests[sid] && seriesOwnedCount(s, sid) === 6;
}
export function claimChest(s, sid) {
  if (!canClaimChest(s, sid)) return null;
  s.chests[sid] = 1;
  const coins = 80 + 60 * sid;
  const flakes = 30 + 20 * sid;
  s.coins += coins;
  s.flakes += flakes;
  const levels = addXp(s, DEFAULTS.xpChest);
  return { coins, flakes, levels };
}

// ---------- prism box ----------
export function putInPrism(s, id, now) {
  if (s.prism.card >= 0 || s.owned[id][0] === 0 || s.owned[id][1] >= MAX_TIER) return false;
  s.prism = { card: id, t: now };
  return true;
}
export function prismProgress(s, now, hours = DEFAULTS.prismHours) {
  if (s.prism.card < 0) return 0;
  return Math.max(0, Math.min(1, (now - s.prism.t) / (hours * 3600000)));
}
export function claimPrism(s, now, hours = DEFAULTS.prismHours) {
  if (s.prism.card < 0 || prismProgress(s, now, hours) < 1) return -1;
  const id = s.prism.card;
  s.owned[id][1] = MAX_TIER;
  s.prism = { card: -1, t: 0 };
  return id;
}

// ---------- 7-day VIP festival ----------
/** Day by day rewards; a missed day is never lost (the next visit claims the next day). */
export const VIP = [
  { who: 'vip_milo', pack: 0, decor: 0 },
  { who: 'vip_rexy', pack: 1, decor: 1 },
  { who: 'vip_bubu', flakes: 300, decor: 2 },
  { who: 'vip_volt', card: 20, tier: 2, decor: 3 },
  { who: 'vip_luma', pack: 2 },
  { who: 'vip_kiki', foil: true },
  { who: 'vip_astral', card: 29, tier: 6 },
];
/** The VIP day waiting today (0..6, the week repeats after day 7), or -1 once today's gift is claimed. */
export function pendingVip(s, key) {
  if (s.vip.last === key) return -1;
  if (/^\d{4}-\d{2}-\d{2}$/.test(key) && /^\d{4}-\d{2}-\d{2}$/.test(s.vip.last || '') && key < s.vip.last) return -1;
  return s.vip.day % VIP.length;
}
/** Which VIP week the next claim belongs to (1 = the first). */
export function vipWeek(s) {
  return Math.floor(s.vip.day / VIP.length) + 1;
}
/** What a VIP day gives, for the week calendar: { pack, flakes, card, tier, foil, decor } as claimable now. */
export function vipPreview(s, d) {
  const r = VIP[d];
  const out = {};
  if (r.pack != null) out.pack = r.pack;
  if (r.flakes) out.flakes = r.flakes;
  if (r.card != null) {
    if (s.owned[r.card][1] >= r.tier && s.owned[r.card][0] > 0) out.flakes = (out.flakes || 0) + 120;
    else Object.assign(out, { card: r.card, tier: r.tier });
  }
  if (r.foil) out.foil = true;
  if (r.decor != null && !s.decor[r.decor]) out.decor = r.decor;
  if (vipWeek(s) > 1) out.coins = 40 * vipWeek(s); // repeat weeks grow a little
  return out;
}
/** Claims today's VIP gift. Returns the reward description, or null. */
export function claimVip(s, key) {
  const d = pendingVip(s, key);
  if (d < 0) return null;
  const r = VIP[d];
  const pv = vipPreview(s, d);
  s.vip = { day: s.vip.day + 1, last: key };
  const out = { day: d, who: r.who };
  if (pv.coins) {
    s.coins += pv.coins;
    out.coins = pv.coins;
  }
  if (r.pack != null) {
    out.pack = r.pack;
    if (s.pendingPacks.length < 10) s.pendingPacks.push(r.pack); // owed until opened, bounded to 10
  }
  if (r.flakes) {
    s.flakes += r.flakes;
    out.flakes = r.flakes;
  }
  if (pv.card != null) {
    const o = s.owned[r.card];
    o[0] += 1;
    o[1] = Math.max(o[1], r.tier);
    out.card = r.card;
  } else if (r.card != null) {
    s.flakes += 120; // already owned at that tier: starflakes instead
    out.flakes = (out.flakes || 0) + 120;
  }
  if (r.foil) {
    const id = foilBest(s);
    if (id >= 0) out.card = id;
    else {
      s.flakes += 150;
      out.flakes = (out.flakes || 0) + 150;
    }
  }
  if (r.decor != null && !s.decor[r.decor]) {
    s.decor[r.decor] = 1;
    out.decor = r.decor;
  }
  return out;
}

// ---------- score ----------
/**
 * Collector Power, the leaderboard score: every owned card's power times its tier, plus chests, plus an uncapped
 * part from play (every sale and duel win), so a finished album still climbs the weekly board.
 */
export function collectorPower(s) {
  let p = 0;
  CARDS.forEach((c) => {
    const o = s.owned[c.id];
    if (o[0] > 0) p += c.power * o[1] * 10;
  });
  return p + s.chests.reduce((a, b) => a + b, 0) * 250 + s.sales * 5 + s.clashWins * 40;
}
/** Instant Rainbow Foil on the best owned card below it; returns its id, or -1 when every card is already there. */
export function foilBest(s) {
  const best = CARDS.filter((c) => s.owned[c.id][0] > 0 && s.owned[c.id][1] < 5).sort((a, b) => b.power - a.power)[0];
  if (!best) return -1;
  s.owned[best.id][1] = 5;
  return best.id;
}
/** Takes one owed gift pack of series sid off the list; true if it was owed. */
export function takePendingPack(s, sid) {
  const i = s.pendingPacks.indexOf(sid);
  if (i < 0) return false;
  s.pendingPacks.splice(i, 1);
  return true;
}
export function uniqueOwned(s) {
  return s.owned.filter((o) => o[0] > 0).length;
}
