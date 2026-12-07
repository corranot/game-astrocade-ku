// Pure game rules for Frosty Heist — no DOM, no three.js, no lib.
// Everything here is unit-tested in tests/logic.test.mjs.

export const ARENA = {
  islandRadius: 60,
  riverInner: 20,
  riverOuter: 25,
  baseRadius: 44,
  bridgeHalfWidth: 2.4,
  bridgeAngles: [Math.PI / 4, (3 * Math.PI) / 4, (5 * Math.PI) / 4, (7 * Math.PI) / 4],
  baseAngles: [0, Math.PI / 2, Math.PI, (3 * Math.PI) / 2],
  nestRadius: 2.6,
  shopOffset: { x: -7, z: 2 },
  shopRadius: 2.2,
};

export const EGG_TYPES = {
  common: { points: 10, coins: 8, color: 0x5ff3ff, scale: 1 },
  rare: { points: 25, coins: 20, color: 0xff6ad5, scale: 1.15 },
  golden: { points: 100, coins: 60, color: 0xffd23a, scale: 1.5 },
  mythic: { points: 250, coins: 150, color: 0xff66ff, scale: 1.75 },
};

/** Blizzard Aurora Event: every `interval` s of round time a Mythic Rainbow Egg spawns + speed frenzy. */
export const AURORA = { interval: 90, warn: 8, frenzy: 15, speedMult: 1.35 };

/** State of the aurora event cycle at `elapsed` seconds into the round. */
export function auroraState(elapsed, a = AURORA) {
  const index = Math.floor(elapsed / a.interval);          // events that have started
  const since = elapsed - index * a.interval;              // time since last event start
  const nextIn = a.interval - since;
  return {
    index,
    frenzy: index > 0 && since < a.frenzy,
    frenzyLeft: index > 0 ? Math.max(0, a.frenzy - since) : 0,
    warning: nextIn <= a.warn,
    nextIn,
  };
}

/** Guard spotting wind-up before the chase, and loose-egg timings. */
export const STEALTH = { alertTime: 0.45, looseReturn: 10, looseGrabRadius: 1.7, regrabDelay: 0.8, tackleRadius: 2.1 };

/** A dashing racer tackles another if they overlap and the target isn't shielded/stunned. */
export function canTackle(att, tgt) {
  if (att === tgt || att.dash <= 0 || tgt.stun > 0 || tgt.shield > 0) return false;
  return Math.hypot(att.x - tgt.x, att.z - tgt.z) < STEALTH.tackleRadius;
}

/** Where a knocked-loose egg lands: popped away from the hit direction, kept on the island and off the river. */
export function loosePosition(victim, hitAngle, dist = 2.6) {
  const x = victim.x + Math.sin(hitAngle) * dist;
  const z = victim.z + Math.cos(hitAngle) * dist;
  return resolveTerrain(x, z, victim.x, victim.z, 0.6);
}

export const PLAYER = {
  baseSpeed: 7.2,
  carrySlow: 0.78,
  speedPerLevel: 0.11,
  dashMult: 2.5,
  dashTime: 0.32,
  dashCooldown: 3,
  throwCooldown: 0.9,
  shieldTime: 10,
  stunTime: 1.6,
  radius: 0.8,
};

export const UPGRADES = {
  speed: { costs: [30, 60, 100, 150, 220], max: 5 },
  incubator: { costs: [50, 120, 250], max: 3 },
  shield: { cost: 40 },
  snowballs: { cost: 20, amount: 3 },
};

/** Base position for a team index (0 = player). Direction convention: (sin a, cos a). */
export function basePos(team, r = ARENA.baseRadius) {
  const a = ARENA.baseAngles[team];
  return { x: Math.sin(a) * r, z: Math.cos(a) * r };
}

export function shopPos() {
  const b = basePos(0);
  return { x: b.x + ARENA.shopOffset.x, z: b.z + ARENA.shopOffset.z };
}

export function incubatorMult(tier) {
  return [1, 1.5, 2, 3][Math.max(0, Math.min(3, tier))];
}

export function deliveryReward(type, tier) {
  const e = EGG_TYPES[type];
  return { points: e.points, coins: Math.round(e.coins * incubatorMult(tier)) };
}

/** Passive coins per tick from eggs resting in the player's nest. */
export function passiveIncome(eggsInNest, tier) {
  return tier <= 0 ? 0 : eggsInNest * tier;
}

export function upgradeCost(id, level) {
  const u = UPGRADES[id];
  if (!u) return null;
  if (u.costs) return level >= u.max ? null : u.costs[level];
  return u.cost;
}

/** Returns a new economy state after attempting a purchase, plus ok flag. */
export function tryPurchase(state, id) {
  const level = id === 'speed' ? state.speedLevel : id === 'incubator' ? state.incubator : 0;
  const cost = upgradeCost(id, level);
  if (cost == null || state.coins < cost) return { ok: false, state };
  const s = { ...state, coins: state.coins - cost };
  if (id === 'speed') s.speedLevel++;
  else if (id === 'incubator') s.incubator++;
  else if (id === 'shield') s.shields++;
  else if (id === 'snowballs') s.snowballs += UPGRADES.snowballs.amount;
  return { ok: true, state: s };
}

export function moveSpeed(speedLevel, carrying, dashing) {
  let s = PLAYER.baseSpeed * (1 + PLAYER.speedPerLevel * speedLevel);
  if (carrying) s *= PLAYER.carrySlow;
  if (dashing) s *= PLAYER.dashMult;
  return s;
}

export function wrapAngle(a) {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

export function angleTo(from, to) {
  return Math.atan2(to.x - from.x, to.z - from.z);
}

export function turnToward(cur, target, maxStep) {
  const d = wrapAngle(target - cur);
  if (Math.abs(d) <= maxStep) return target;
  return cur + Math.sign(d) * maxStep;
}

/** guard: {x,z,angle,range,halfAngle}; target: {x,z} */
export function inVisionCone(guard, target) {
  const dx = target.x - guard.x;
  const dz = target.z - guard.z;
  const d = Math.hypot(dx, dz);
  if (d > guard.range) return false;
  if (d < 0.8) return true;
  const a = Math.atan2(dx, dz);
  return Math.abs(wrapAngle(a - guard.angle)) <= guard.halfAngle;
}

export function onBridge(x, z) {
  for (const a of ARENA.bridgeAngles) {
    const dx = Math.sin(a), dz = Math.cos(a);
    const along = x * dx + z * dz;
    const perp = Math.abs(x * dz - z * dx);
    if (along > 0 && perp < ARENA.bridgeHalfWidth) return true;
  }
  return false;
}

/** Keep a mover out of the icy river (except on bridges) and on the island. */
export function resolveTerrain(x, z, prevX, prevZ, radius = 0.8, out = { x: 0, z: 0 }) {
  let r = Math.hypot(x, z);
  const { riverInner, riverOuter, islandRadius } = ARENA;
  const maxR = islandRadius - radius - 0.5;
  if (r > maxR) {
    x *= maxR / r; z *= maxR / r; r = maxR;
  }
  const inBand = r > riverInner - radius && r < riverOuter + radius;
  if (inBand && !onBridge(x, z)) {
    const prevR = Math.hypot(prevX, prevZ);
    const mid = (riverInner + riverOuter) / 2;
    const targetR = prevR < mid ? riverInner - radius : riverOuter + radius;
    const s = targetR / Math.max(r, 0.001);
    x *= s; z *= s;
  }
  out.x = x; out.z = z; return out;
}

/** obstacles: [{x,z,r}] — push the circle (x,z,radius) out of each. */
export function pushOutCircles(x, z, radius, obstacles, out = { x: 0, z: 0 }) {
  for (const o of obstacles) {
    const dx = x - o.x, dz = z - o.z;
    const min = radius + o.r;
    const d2 = dx * dx + dz * dz;
    if (d2 < min * min) {
      const d = Math.sqrt(d2) || 0.001;
      x = o.x + (dx / d) * min;
      z = o.z + (dz / d) * min;
    }
  }
  out.x = x; out.z = z; return out;
}

function segDistToOrigin(a, b) {
  const dx = b.x - a.x, dz = b.z - a.z;
  const len2 = dx * dx + dz * dz || 1;
  let t = -(a.x * dx + a.z * dz) / len2;
  t = Math.max(0, Math.min(1, t));
  return Math.hypot(a.x + dx * t, a.z + dz * t);
}

/** Next waypoint for an AI moving from -> to across the ring river. */
export function planWaypoint(from, to) {
  const { riverInner, riverOuter } = ARENA;
  const rf = Math.hypot(from.x, from.z);
  const rt = Math.hypot(to.x, to.z);
  const mid = (riverInner + riverOuter) / 2;
  const fromIn = rf < mid, toIn = rt < mid;
  if (fromIn === toIn) {
    if (!fromIn && segDistToOrigin(from, to) < riverOuter + 3) {
      const af = Math.atan2(from.x, from.z);
      const at = Math.atan2(to.x, to.z);
      let d = wrapAngle(at - af);
      if (Math.abs(Math.abs(d) - Math.PI) < 0.05) d = Math.PI; // opposite: pick a side
      const am = af + d * 0.45;
      return { x: Math.sin(am) * 35, z: Math.cos(am) * 35 };
    }
    return { x: to.x, z: to.z };
  }
  // crossing: choose best bridge
  let best = null, bestCost = Infinity;
  for (const a of ARENA.bridgeAngles) {
    const outer = { x: Math.sin(a) * (riverOuter + 2), z: Math.cos(a) * (riverOuter + 2) };
    const inner = { x: Math.sin(a) * (riverInner - 2), z: Math.cos(a) * (riverInner - 2) };
    const near = fromIn ? inner : outer;
    const far = fromIn ? outer : inner;
    const cost = Math.hypot(near.x - from.x, near.z - from.z) + Math.hypot(to.x - far.x, to.z - far.z);
    if (cost < bestCost) { bestCost = cost; best = { near, far }; }
  }
  const inBand = rf > riverInner - 1 && rf < riverOuter + 1;
  if (inBand || Math.hypot(best.near.x - from.x, best.near.z - from.z) < 1.5) return best.far;
  return best.near;
}

/** Sort racers by points, descending; stable by name. */
export function rankings(racers) {
  return [...racers].sort((a, b) => b.points - a.points || a.name.localeCompare(b.name));
}

/** Score a nest as a bot target: bigger eggs, closer, fewer guards = better. */
export function nestDesirability(bestEggPoints, distance, guardThreat) {
  if (bestEggPoints <= 0) return 0;
  return (bestEggPoints / (8 + distance)) * (1 - Math.min(0.8, guardThreat));
}

export function formatTime(sec) {
  const s = Math.max(0, Math.ceil(sec));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

/** Deterministic PRNG for decor layout. */
export function mulberry32(seed) {
  return function () {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Default decor (trees / candy canes / rocks) avoiding bases, bridges and the plaza. */
export function defaultDecor(seed = 7) {
  const rnd = mulberry32(seed);
  const out = [];
  let tries = 0;
  while (out.length < 46 && tries < 2000) {
    tries++;
    const a = rnd() * Math.PI * 2;
    const r = rnd() < 0.6 ? 47 + rnd() * 10 : 28 + rnd() * 11;
    const x = Math.sin(a) * r, z = Math.cos(a) * r;
    let ok = true;
    for (let t = 0; t < 4; t++) {
      const b = basePos(t);
      if (Math.hypot(b.x - x, b.z - z) < 13) ok = false;
    }
    for (const ba of ARENA.bridgeAngles) if (Math.abs(wrapAngle(a - ba)) < 0.26 && r < 42) ok = false;
    const s = shopPos();
    if (Math.hypot(s.x - x, s.z - z) < 5) ok = false;
    for (const o of out) if (Math.hypot(o.x - x, o.z - z) < 4.5) ok = false;
    if (!ok) continue;
    const k = rnd();
    out.push({ type: k < 0.72 ? 'tree' : k < 0.9 ? 'cane' : 'rock', x: +x.toFixed(2), z: +z.toFixed(2) });
  }
  return out;
}

export function decorRadius(type) {
  return type === 'tree' ? 1.3 : type === 'cane' ? 0.6 : 1.4;
}

/**
 * Points along the walkable route from -> to (bridge-aware via planWaypoint), for the ground
 * guide trail. Returns up to `count` samples {x,z,angle,d} starting `start` units from `from`,
 * spaced `spacing` apart, shifted by `offset` (0..spacing) so the trail can flow forward.
 */
export function guidePath(from, to, { count = 8, spacing = 1.7, start = 1.4, offset = 0, stopShort = 1.2 } = {}) {
  const pts = [{ x: from.x, z: from.z }];
  let cur = { x: from.x, z: from.z };
  for (let i = 0; i < 4; i++) {
    const wp = planWaypoint(cur, to);
    pts.push(wp);
    if (Math.hypot(wp.x - to.x, wp.z - to.z) < 0.01) break;
    cur = wp;
  }
  const last = pts[pts.length - 1];
  if (Math.hypot(last.x - to.x, last.z - to.z) > 0.01) pts.push({ x: to.x, z: to.z });
  const segs = [];
  let total = 0;
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i], b = pts[i + 1];
    const len = Math.hypot(b.x - a.x, b.z - a.z);
    if (len < 1e-6) continue;
    segs.push({ a, b, len, s: total });
    total += len;
  }
  const out = [];
  const end = total - stopShort;
  for (let k = 0; k < count; k++) {
    const d = start + offset + k * spacing;
    if (d > end) break;
    const seg = segs.find((g) => d >= g.s && d <= g.s + g.len) || segs[segs.length - 1];
    const f = (d - seg.s) / seg.len;
    out.push({
      x: seg.a.x + (seg.b.x - seg.a.x) * f,
      z: seg.a.z + (seg.b.z - seg.a.z) * f,
      angle: Math.atan2(seg.b.x - seg.a.x, seg.b.z - seg.a.z),
      d,
    });
  }
  return { points: out, total };
}

/** Intro camera: eased 0..1 blend; first `hold` fraction lingers on the fountain. */
export function introBlend(t, duration = 2, hold = 0.3) {
  const u = Math.max(0, Math.min(1, t / duration));
  if (u <= hold) return 0;
  const v = (u - hold) / (1 - hold);
  return v * v * (3 - 2 * v);
}

/** Frame-rate stable damped spring (semi-implicit with small fixed substeps). */
export function springStep(state, target, dt, stiffness = 95, damping = 17) {
  let x = state.x, v = state.v;
  const h = Math.min(0.1, Math.max(0, dt));
  const steps = Math.max(1, Math.ceil(h / (1 / 120)));
  const step = h / steps;
  for (let i = 0; i < steps; i++) {
    const a = (target - x) * stiffness - v * damping;
    v += a * step;
    x += v * step;
  }
  return { x, v };
}

/** Points/coin reward for a delivery chain (caps at a +60% combo bonus). */
export function comboReward(reward, combo = 1) {
  const rate = Math.min(0.6, Math.max(0, combo - 1) * 0.15);
  return {
    points: reward.points + Math.floor(reward.points * rate),
    coins: reward.coins + Math.floor(reward.coins * rate),
    multiplier: 1 + rate,
  };
}
