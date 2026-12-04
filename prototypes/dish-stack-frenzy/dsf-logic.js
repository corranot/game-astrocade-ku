// PROTOTYPE - NOT FOR PRODUCTION
// Dish Stack Frenzy core rules: one dishwasher load ("shift"), tap-to-stack matching, the spring-damper stack wobble
// (fixed 1/60 s step, no allocations per tick), soft spill, Sparkle Fever, trips, the stack multiplier and coin math.
// Pure and deterministic (seeded rng passed in): no THREE, no DOM, unit-tested in Node.

import { DEFAULT_CFG, DISHES, KITCHENS, mult } from './dsf-config.js';

export const LOWER = 12;
export const UPPER = 4;
export const SLOTS = LOWER + UPPER;
/** Slot i of the lower rack: row 0 is the back (next to the stack), row 2 the front; 4 columns. Upper tray = 12..15. */
export const slotRow = (i) => (i < LOWER ? Math.floor(i / 4) : -1);
export const slotCol = (i) => (i < LOWER ? i % 4 : i - LOWER);

/** Small seeded generator (mulberry32). */
export function makeRng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** First load of a first-time player: 3 plates in a front row for the tutorial, 6 bowls, 3 mugs. */
const FIRST = ['bowl', 'mug', 'bowl', 'mug', 'mug', 'bowl', 'bowl', 'bowl', 'plate', 'plate', 'plate', 'bowl'];

/** Fewest trips that empty a wave when every stack stays at the safe height (gold counts as a plate). */
export function minTrips(types, safe) {
  const w = {};
  for (const t of types) { const k = t === 'gold' ? 'plate' : t; w[k] = (w[k] || 0) + DISHES[t].weight; }
  return Object.values(w).reduce((a, x) => a + Math.ceil(x / safe - 1e-9), 0);
}

/** Random dish list of size n over the kitchen's types: each type 2+, solvable with `trips - 1` trips at `safe`. */
export function makeWave(kitchen, n, safe, trips, rnd) {
  const types = kitchen.types;
  for (let tries = 0; tries < 200; tries++) {
    const counts = types.map(() => 2);
    for (let left = n - 2 * types.length; left > 0; left--) counts[Math.floor(rnd() * types.length)]++;
    const list = [];
    types.forEach((t, i) => { for (let k = 0; k < counts[i]; k++) list.push(t); });
    if (kitchen.gold) { const g = 1 + Math.floor(rnd() * 2); for (let k = 0; k < g; k++) { const j = list.findIndex((t) => t === 'plate'); if (j >= 0 && counts[0] > 2 + k) list[j] = 'gold'; } }
    if (minTrips(list, safe) <= Math.max(1, trips - 1)) {
      for (let i = list.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); const x = list[i]; list[i] = list[j]; list[j] = x; }
      return list;
    }
  }
  // fallback: as even as possible
  const list = [];
  for (let i = 0; i < n; i++) list.push(types[i % types.length]);
  return list;
}

/**
 * A new dishwasher load. opts: { kitchen (id), no (shift number in this session, from 1), first (tutorial layout),
 * mods (playerMods), rnd, cfg }.
 */
export function createShift(opts) {
  const cfg = opts.cfg || DEFAULT_CFG, k = KITCHENS.find((x) => x.id === opts.kitchen) || KITCHENS[0];
  const mods = opts.mods, rnd = opts.rnd;
  // every 3rd load is a two-wave rush in every kitchen (kitchen 4 from its first), so the first minutes escalate
  const rush = (k.rush || opts.no >= cfg.shift.masterRushEvery) && opts.no % cfg.shift.masterRushEvery === 0;
  const cap = k.upper ? SLOTS : LOWER;
  const sh = {
    kitchen: k.id, kmult: k.mult, types: k.types.slice(), upper: k.upper, no: opts.no, rush,
    slots: new Array(SLOTS).fill(null), trayOpen: false, waves: [], trips: mods.startTrips, tripsMax: mods.startTrips,
    stack: [], stackType: null, a: 0, v: 0, flip: 1,
    fever: { charge: opts.feverCharge || 0, on: false, t: 0, dur: mods.feverDur, readyT: 0 },
    phase: 'play', points: 0, coins: 0, delivered: 0, total: 0, clearCoins: 0
  };
  if (opts.first && k.id === 1) {
    FIRST.forEach((t, i) => { sh.slots[i] = { type: t, golden: false }; });
  } else {
    const sizes = rush ? [10, 10] : [cap];
    sh.waves = sizes.map((n) => makeWave(k, n, mods.safeHeight, rush ? (cfg.shift.rushWaveTrips || 4) + 1 : mods.startTrips, rnd));
    fillWave(sh, sh.waves.shift(), rnd);
    if (opts.no >= cfg.shift.goldenFromShift) {
      const used = sh.slots.map((d, i) => (d && d.type !== 'gold' ? i : -1)).filter((i) => i >= 0);
      sh.slots[used[Math.floor(rnd() * used.length)]].golden = true;
    }
  }
  sh.total = sh.slots.filter(Boolean).length + sh.waves.reduce((a, w) => a + w.length, 0);
  return sh;
}

function fillWave(sh, list, rnd) {
  const cap = sh.upper ? SLOTS : LOWER, free = [];
  for (let i = 0; i < cap; i++) if (!sh.slots[i]) free.push(i);
  for (let i = free.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); const x = free[i]; free[i] = free[j]; free[j] = x; }
  // fill lower slots first so a short wave sits in the rack, not only the tray
  free.sort((a, b) => (a >= LOWER) - (b >= LOWER));
  list.forEach((t, i) => { if (i < free.length) sh.slots[free[i]] = { type: t, golden: false }; });
}

/** Stack height in dish units (nested espresso cups count half). */
export function stackHeight(sh) {
  let h = 0;
  for (const d of sh.stack) h += DISHES[d.type].weight;
  return h;
}
export const rackLeft = (sh) => sh.slots.reduce((a, d) => a + (d ? 1 : 0), 0);
export const dishesLeft = (sh) => rackLeft(sh) + sh.waves.reduce((a, w) => a + w.length, 0);
/** True when the dish matches the stack being built (gold is wild). */
export const matches = (sh, d) => !sh.stack.length || d.type === 'gold' || d.type === sh.stackType;
/** Safe height right now (Fever locks the stack up to feverSafeHeight). */
export const safeNow = (sh, mods, cfg = DEFAULT_CFG) => (sh.fever.on ? cfg.stack.feverSafeHeight : mods.safeHeight);

function push(sh, i, mods, cfg) {
  const d = sh.slots[i];
  sh.slots[i] = null;
  if (!sh.stack.length) sh.stackType = d.type === 'gold' ? 'plate' : d.type;
  sh.stack.push({ type: d.type, golden: d.golden, from: i });
  sh.flip = -sh.flip;
  if (!sh.fever.on) {
    const n = sh.stack.length;
    sh.v += sh.flip * (cfg.stack.impulseBase + cfg.stack.impulsePerDish * n) * DISHES[d.type].instab * mods.impulseMul * cfg.stack.impulseScale;
  }
}

/** Nearest occupied slot (by grid distance) whose dish matches the stack, excluding `not`. */
function nearestMatch(sh, from, not) {
  let best = -1, bd = 1e9;
  for (let i = 0; i < SLOTS; i++) {
    const d = sh.slots[i];
    if (!d || not.includes(i) || (i >= LOWER && !sh.trayOpen) || !matches(sh, d)) continue;
    if (d.type === 'gold' && sh.stackType !== 'plate') continue; // the magnet never spends a wild plate
    const dd = Math.abs(slotRow(i) - slotRow(from)) + Math.abs(slotCol(i) - slotCol(from)) + (i >= LOWER ? 3 : 0);
    if (dd < bd) { bd = dd; best = i; }
  }
  return best;
}

/**
 * The player taps slot i. Returns { kind: 'add' | 'tray' | 'mismatch' | 'full' | 'empty' | 'busy', moved: [slots],
 * spill: null | { dropped: [{ type, golden, to }] } }.
 */
export function tapSlot(sh, i, mods, rnd, cfg = DEFAULT_CFG) {
  const res = { kind: 'empty', moved: [], spill: null, need: null };
  if (sh.phase !== 'play') { res.kind = 'busy'; return res; }
  const d = sh.slots[i];
  if (!d) return res;
  if (i >= LOWER && !sh.trayOpen) { sh.trayOpen = true; res.kind = 'tray'; return res; }
  if (!matches(sh, d)) { res.kind = 'mismatch'; res.need = sh.stackType; return res; }
  const room = sh.fever.on ? cfg.stack.feverSafeHeight : cfg.stack.maxStack;
  if (stackHeight(sh) + DISHES[d.type].weight > room + 1e-9) { res.kind = 'full'; return res; }
  push(sh, i, mods, cfg); res.moved.push(i); res.kind = 'add';
  // espresso cups nest: a second one comes along; the Magnet Shelf may pull one more matching dish
  const extra = [];
  if (d.type === 'espresso') extra.push(1);
  if (mods.magnet > 0 && rnd() < mods.magnet) extra.push(1);
  for (let k = 0; k < extra.length; k++) {
    const j = nearestMatch(sh, i, res.moved);
    if (j < 0 || stackHeight(sh) + DISHES[sh.slots[j].type].weight > room + 1e-9) break;
    push(sh, j, mods, cfg); res.moved.push(j);
  }
  if (!sh.fever.on && stackHeight(sh) > mods.safeHeight + 2 + 1e-9) res.spill = spill(sh, mods);
  return res;
}

/** Soft spill: the top 1-2 dishes hop back into empty slots (never a game over). */
export function spill(sh, mods) {
  const n = sh.stack.length;
  const k = Math.max(1, Math.min(mods.spillDrop, n - 2));
  const dropped = [];
  for (let q = 0; q < k && sh.stack.length; q++) {
    const d = sh.stack.pop();
    let to = !sh.slots[d.from] ? d.from : -1;
    if (to < 0) for (let i = 0; i < (sh.upper ? SLOTS : LOWER); i++) if (!sh.slots[i]) { to = i; break; }
    if (to >= LOWER) sh.trayOpen = true;
    sh.slots[to] = { type: d.type, golden: d.golden };
    dropped.push({ type: d.type, golden: d.golden, to });
  }
  if (!sh.stack.length) sh.stackType = null;
  sh.a *= 0.25; sh.v = 0;
  return { dropped };
}

/** Puts the whole stack back (Drop pill): no trip spent. Returns the slots refilled. */
export function dropStack(sh) {
  const to = [];
  while (sh.stack.length) {
    const d = sh.stack.pop();
    let j = !sh.slots[d.from] ? d.from : -1;
    if (j < 0) for (let i = 0; i < SLOTS; i++) if (!sh.slots[i] && (sh.upper || i < LOWER)) { j = i; break; }
    sh.slots[j] = { type: d.type, golden: d.golden }; to.push(j);
  }
  sh.stackType = null; sh.a = 0; sh.v = 0;
  return to;
}

/** Score, coins and flags a delivery of the current stack would give (no state change). */
export function stackValue(sh, mods, cfg = DEFAULT_CFG) {
  const n = sh.stack.length;
  let base = 0, gold = 0;
  for (const d of sh.stack) { base += cfg.score.dishBase * DISHES[d.type].pts * (d.golden ? cfg.shift.goldenMult : 1); if (d.type === 'gold') gold++; }
  const m = mult(n, cfg.score.multCap);
  const points = Math.round(base * m * sh.kmult * (sh.fever.on ? 2 : 1) * mods.scoreMul);
  const goldMul = n ? 1 + (cfg.shift.goldenMult - 1) * gold / n : 1;
  const coins = n ? Math.max(cfg.score.minCoins, Math.floor(points / cfg.score.coinDiv * mods.coinMul * goldMul)) : 0;
  return { n, m, points, coins, gold };
}

/** Stars (1-3) for a cleared load from the trips left: more trips left, more stars. */
export function loadStars(trips, cfg = DEFAULT_CFG) {
  const [two, three] = cfg.shift.starTrips || [1, 2];
  return trips >= three ? 3 : trips >= two ? 2 : 1;
}

/** Combo label for a stack of n dishes. */
export function stackLabel(n) { return n >= 8 ? 'legendStack' : n >= 6 ? 'megaStack' : n >= 5 ? 'greatStack' : n >= 3 ? 'niceStack' : 'stack'; }

/**
 * Delivers the stack to its cabinet. Returns null when nothing to deliver, else
 * { type, n, m, points, coins, bonusTrip, freeTrip, label, mega, feverGain, refill, end: '' | 'clear' | 'wrap', clearCoins }.
 */
export function deliver(sh, mods, rnd, cfg = DEFAULT_CFG) {
  if (sh.phase !== 'play' || !sh.stack.length) return null;
  if (sh.trips <= 0 && !sh.fever.on) return null;
  const val = stackValue(sh, mods, cfg), type = sh.stackType;
  const freeTrip = sh.fever.on;
  if (!freeTrip) sh.trips--;
  const bonusTrip = val.n >= mods.bonusThreshold;
  if (bonusTrip) { sh.trips++; sh.tripsMax = Math.max(sh.tripsMax, sh.trips); }
  let feverGain = 0;
  if (!sh.fever.on) {
    feverGain = cfg.fever.chargePerDish * val.n * mods.feverChargeMul + (val.n >= 5 ? cfg.fever.megaBonus : 0) + val.gold * cfg.fever.goldChefFill;
    sh.fever.charge = Math.min(1, sh.fever.charge + feverGain);
  }
  sh.points += val.points; sh.coins += val.coins; sh.delivered += val.n;
  sh.stack.length = 0; sh.stackType = null; sh.a = 0; sh.v = 0;
  const out = { type, n: val.n, m: val.m, points: val.points, coins: val.coins, bonusTrip, freeTrip, label: stackLabel(val.n),
    mega: val.n >= 5, feverGain, gold: val.gold, refill: false, end: '', clearCoins: 0 };
  if (!rackLeft(sh) && sh.waves.length) {
    fillWave(sh, sh.waves.shift(), rnd);
    sh.trips += cfg.shift.rushWaveTrips || 4; sh.tripsMax = Math.max(sh.tripsMax, sh.trips);
    out.refill = true;
  }
  out.end = endCheck(sh, cfg);
  out.clearCoins = sh.phase === 'clear' ? sh.clearCoins : 0;
  return out;
}

function endCheck(sh, cfg) {
  if (sh.phase !== 'play' || sh.stack.length) return '';
  if (!dishesLeft(sh)) {
    sh.phase = 'clear';
    sh.clearCoins = cfg.shift.clearBonusCoins + cfg.shift.coinsPerTripLeft * Math.max(0, sh.trips);
    return 'clear';
  }
  if (sh.trips <= 0 && !sh.fever.on) { sh.phase = 'wrap'; return 'wrap'; }
  return '';
}

/** Starts Sparkle Fever when the meter is full. */
export function startFever(sh, mods) {
  if (sh.fever.on || sh.fever.charge < 1 || sh.phase !== 'play') return false;
  sh.fever.on = true; sh.fever.t = mods.feverDur; sh.fever.dur = mods.feverDur; sh.fever.charge = 0; sh.fever.readyT = 0;
  return true;
}

/**
 * One fixed 1/60 s tick: wobble spring-damper, Fever timer and auto-fire. `ev` (reused object) gets
 * { spill, feverStart, feverEnd, end } set for this tick.
 */
export function stepShift(sh, dt, mods, ev, cfg = DEFAULT_CFG) {
  ev.spill = null; ev.feverStart = false; ev.feverEnd = false; ev.end = '';
  const st = cfg.stack;
  if (sh.fever.on) {
    sh.a *= 0.85; sh.v *= 0.85;
    sh.fever.t -= dt;
    if (sh.fever.t <= 0) { sh.fever.on = false; sh.fever.t = 0; ev.feverEnd = true; ev.end = endCheck(sh, cfg); }
  } else {
    const over = Math.max(0, stackHeight(sh) - mods.safeHeight);
    const torque = -st.stiffness * sh.a - st.damping * sh.v + st.topHeavyGain * over * sh.a;
    sh.v += torque * dt;
    sh.a += sh.v * dt;
    if (sh.stack.length && Math.abs(sh.a) > mods.spillAngle) ev.spill = spill(sh, mods);
    if (sh.fever.charge >= 1 && sh.phase === 'play') {
      sh.fever.readyT += dt;
      if (sh.fever.readyT >= cfg.fever.autoFireSec) ev.feverStart = startFever(sh, mods);
    }
  }
  if (!sh.stack.length) { sh.a *= 0.9; sh.v *= 0.9; }
  return ev;
}

/** Wobble state label for the HUD gauge. */
export function wobbleLevel(sh, cfg = DEFAULT_CFG) {
  const a = Math.abs(sh.a);
  return a >= cfg.stack.warnCoralDeg ? 2 : a >= cfg.stack.warnAmberDeg ? 1 : 0;
}
