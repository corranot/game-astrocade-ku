// PROTOTYPE - NOT FOR PRODUCTION
// Arcade skate physics: fixed 1/60 s steps, analytic ground sampler (no raycasts), magnetic rails, trick catalog,
// combo and forgiving bail. Pure logic with no THREE, so Node tests run it directly. Zero allocations per tick.

import { AIR_CYCLE, BOUNDS, ICE_ZONES, RAILS, SURFACES, TRICKS, TURBO_PADS, zoneAt } from './kws-config.js';

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const QP_U = 0.97, QP_N = 1 - Math.sqrt(1 - QP_U * QP_U);
const DISH_U = 0.9, DISH_N = 1 - Math.sqrt(1 - DISH_U * DISH_U);

/** Precomputes surface frames and rail segments from the layout. */
export function makeWorld(surfaces = SURFACES, rails = RAILS) {
  const surfs = surfaces.map((s) => {
    const o = { ...s, vert: s.type === 'dish' || (s.type === 'ramp' && s.prof === 'qp') };
    if (s.type === 'ramp') {
      const dx = s.x1 - s.x0, dz = s.z1 - s.z0, L = Math.hypot(dx, dz);
      Object.assign(o, { L, dx: dx / L, dz: dz / L, px: -dz / L, pz: dx / L });
      const hw = s.w / 2, xs = [s.x0, s.x1], zs = [s.z0, s.z1];
      o.bx0 = Math.min(...xs) - hw; o.bx1 = Math.max(...xs) + hw; o.bz0 = Math.min(...zs) - hw; o.bz1 = Math.max(...zs) + hw;
    } else if (s.type === 'cyl' || s.type === 'dish') { o.bx0 = s.x - s.r; o.bx1 = s.x + s.r; o.bz0 = s.z - s.r; o.bz1 = s.z + s.r; }
    else { o.bx0 = s.x0; o.bx1 = s.x1; o.bz0 = s.z0; o.bz1 = s.z1; }
    return o;
  });
  const rl = rails.map((r, i) => {
    const segs = []; let acc = 0;
    for (let k = 0; k < r.pts.length - 1; k++) {
      const a = r.pts[k], b = r.pts[k + 1], dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], lxz = Math.hypot(dx, dz), L = Math.hypot(lxz, dy);
      segs.push({ a, b, dx, dy, dz, lxz, L, s0: acc }); acc += L;
    }
    return { ...r, idx: i, segs, len: acc };
  });
  // solids the skater's body (BODY_R) must never enter: tall blocks and posts from the layout (the snow globe is left out:
  // its quarter pipes ride up to its wall and launch at the lip); the park adds its props (lamps, snowmen, pines...)
  const solids = { c: [], b: [] };
  for (const s of surfaces) {
    if (s.type === 'box' && s.h > 1) solids.b.push({ x0: s.x0, x1: s.x1, z0: s.z0, z1: s.z1, y1: s.h });
    else if (s.type === 'cyl' && s.h > 1 && s.id !== 'globe') solids.c.push({ x: s.x, z: s.z, r: s.r, y0: 0, y1: s.h, zone: s.zone });
  }
  return { surfs: oneShape(surfs), rails: rl, locked: { 2: true, 3: true }, solids };
}

/** Body radius of the skater (m): props and block sides keep the board and body this far out. */
export const BODY_R = 0.45;

/**
 * Pushes the skater out of every solid it overlaps (circles {x,z,r,y0,y1} and boxes {x0,x1,z0,z1,y1}), so the body never
 * passes through a prop. The push is along the surface normal, so a skater driving into a wall slides along it; the
 * velocity part into the wall is removed (air) or the heading turns along the surface (ground, keeping the tangent share of the speed). A solid whose top is under the
 * skater's feet is ridden over (roofs, benches when airborne). Returns true on contact.
 */
export function pushOut(W, sk) {
  const S = W.solids; if (!S) return false;
  const R = BODY_R, feet = sk.y, head = sk.y + 1.6; let hit = false;
  for (let i = 0; i < S.c.length; i++) {
    const c = S.c[i]; if (feet >= c.y1 - 0.25 || head <= c.y0 || (c.zone && W.locked[c.zone])) continue;
    const dx = sk.x - c.x, dz = sk.z - c.z, d2 = dx * dx + dz * dz, m = c.r + R; if (d2 >= m * m) continue;
    const d = Math.sqrt(d2), nx = d > 1e-6 ? dx / d : Math.sin(sk.yaw + Math.PI), nz = d > 1e-6 ? dz / d : Math.cos(sk.yaw + Math.PI);
    sk.x = c.x + nx * m; sk.z = c.z + nz * m; slide(sk, nx, nz); hit = true;
  }
  for (let i = 0; i < S.b.length; i++) {
    const b = S.b[i]; if (feet >= b.y1 - 0.25) continue;
    const qx = clamp(sk.x, b.x0, b.x1), qz = clamp(sk.z, b.z0, b.z1), dx = sk.x - qx, dz = sk.z - qz, d2 = dx * dx + dz * dz;
    if (d2 >= R * R) continue;
    let nx, nz;
    if (d2 > 1e-10) { const d = Math.sqrt(d2); nx = dx / d; nz = dz / d; sk.x = qx + nx * R; sk.z = qz + nz * R; }
    else { // centre inside: out through the nearest face
      const e = [sk.x - b.x0, b.x1 - sk.x, sk.z - b.z0, b.z1 - sk.z], k = e.indexOf(Math.min(...e));
      nx = k === 0 ? -1 : k === 1 ? 1 : 0; nz = k === 2 ? -1 : k === 3 ? 1 : 0;
      if (k < 2) sk.x = (k ? b.x1 : b.x0) + nx * R; else sk.z = (k === 3 ? b.z1 : b.z0) + nz * R;
    }
    slide(sk, nx, nz); hit = true;
  }
  return hit;
}

function slide(sk, nx, nz) {
  if (sk.mode === 'AIR') { const vn = sk.vx * nx + sk.vz * nz; if (vn < 0) { sk.vx -= vn * nx; sk.vz -= vn * nz; } return; }
  // ground: the heading turns onto the surface's tangent and keeps the tangent share of the speed, so a skater pressing
  // into a prop glides around it instead of sticking (the stick turns her back toward it a little each frame: a slide)
  const hx = Math.sin(sk.yaw), hz = Math.cos(sk.yaw), vn = hx * nx + hz * nz; if (vn >= 0) return;
  const tx = hx - vn * nx, tz = hz - vn * nz, tl = Math.hypot(tx, tz);
  if (tl > 1e-3) sk.yaw = Math.atan2(tx, tz);
  sk.speed *= Math.max(0.15, tl);
}

/**
 * Rebuilds the surfaces with one hidden class: every key in the same order, numbers stored as doubles. Mixed shapes made
 * every `s.bx0` read in sampleGround megamorphic, and V8 boxes a double read that way (about 20 kB of garbage a frame).
 */
function oneShape(list) {
  const keys = [], num = {};
  for (const o of list) for (const k of Object.keys(o)) { if (!keys.includes(k)) keys.push(k); if (typeof o[k] === 'number') num[k] = true; }
  return list.map((o) => {
    const n = {};
    for (const k of keys) n[k] = num[k] ? 0.5 : null; // 0.5 fixes the field as a double before the real value lands
    for (const k of keys) if (k in o) n[k] = o[k];
    return n;
  });
}

/** Height and slope of one ramp profile at t in [0,1]: writes [h, dh/dt] into out. */
export function rampProfile(s, t, out) {
  const d = s.h1 - s.h0;
  if (s.prof === 'cos') { out[0] = s.h0 + d * (1 - Math.cos(Math.PI * t)) / 2; out[1] = d * Math.PI * Math.sin(Math.PI * t) / 2; }
  else if (s.prof === 'kick') { out[0] = s.h0 + d * Math.pow(t, 1.7); out[1] = d * 1.7 * Math.pow(Math.max(t, 1e-4), 0.7); }
  else if (s.prof === 'qp') { const u = t * QP_U, q = Math.sqrt(1 - u * u); out[0] = s.h0 + d * (1 - q) / QP_N; out[1] = d * u * QP_U / q / QP_N; }
  else { out[0] = s.h0 + d * t; out[1] = d; }
}
const PR = [0, 0];

/**
 * Ground under (x, z) for a body at height y: the highest solid top at or below y + stepUp. Writes
 * { y, gx, gz (height gradient), wall (a solid too tall to step on), surf, ice } into out and returns it.
 */
export function sampleGround(W, x, z, y, out, stepUp = 0.55) {
  let base = 0, gx = 0, gz = 0, surf = null, wall = false;
  const ss = W.surfs;
  for (let i = 0; i < ss.length; i++) {
    const s = ss[i];
    if (x < s.bx0 || x > s.bx1 || z < s.bz0 || z > s.bz1) continue;
    if (s.type === 'dish') {
      const ddx = x - s.x, ddz = z - s.z, d = Math.hypot(ddx, ddz);
      if (d >= s.r) continue;
      const u = d <= s.r0 ? 0 : (d - s.r0) / (s.r - s.r0) * DISH_U, q = Math.sqrt(1 - u * u);
      const h = -s.depth + s.depth * (1 - q) / DISH_N;
      if (h < base) { base = h; const k = d > 1e-4 ? s.depth * u / q / DISH_N * DISH_U / (s.r - s.r0) / d : 0; gx = ddx * k; gz = ddz * k; surf = s; }
    } else if (s.type === 'trough') {
      const w = s.x1 - s.x0, t = (x - s.x0) / w, h = -s.depth * Math.sin(Math.PI * t);
      if (h < base) { base = h; gx = -s.depth * Math.PI * Math.cos(Math.PI * t) / w; gz = 0; surf = s; }
    }
  }
  let top = base;
  for (let i = 0; i < ss.length; i++) {
    const s = ss[i];
    if (x < s.bx0 || x > s.bx1 || z < s.bz0 || z > s.bz1 || s.type === 'dish' || s.type === 'trough') continue;
    if (W.locked[s.zone]) continue;
    let h, sgx = 0, sgz = 0;
    if (s.type === 'ramp') {
      const rx = x - s.x0, rz = z - s.z0, t = (rx * s.dx + rz * s.dz) / s.L, lat = rx * s.px + rz * s.pz;
      if (t < 0 || t > 1 || Math.abs(lat) > s.w / 2) continue;
      rampProfile(s, t, PR); h = PR[0]; sgx = s.dx * PR[1] / s.L; sgz = s.dz * PR[1] / s.L;
    } else if (s.type === 'cyl') {
      if (Math.hypot(x - s.x, z - s.z) > s.r) continue;
      h = s.h;
    } else h = s.h;
    if (h <= y + stepUp) { if (h > top) { top = h; gx = sgx; gz = sgz; surf = s; } }
    else wall = true;
  }
  let ice = false;
  for (const r of ICE_ZONES) if (x >= r.x0 && x <= r.x1 && z >= r.z0 && z <= r.z1) ice = true;
  out.y = top; out.gx = gx; out.gz = gz; out.wall = wall; out.surf = surf; out.ice = ice;
  return out;
}

/** True when (x, z) is outside the park or inside a zone that is still locked. */
export function blocked(W, x, z) {
  return Math.abs(x) > BOUNDS || Math.abs(z) > BOUNDS || !!W.locked[zoneAt(x, z)];
}

/** Closest rail point to (x, y, z) within the magnet radii; writes into out ({rail:-1} when none). */
export function nearestRail(W, x, y, z, rXZ, rY, out) {
  out.rail = -1; let best = rXZ;
  for (const r of W.rails) {
    if (W.locked[r.zone]) continue;
    for (const g of r.segs) {
      const t = g.lxz > 0 ? clamp(((x - g.a[0]) * g.dx + (z - g.a[2]) * g.dz) / (g.lxz * g.lxz), 0, 1) : 0;
      const px = g.a[0] + g.dx * t, pz = g.a[2] + g.dz * t, py = g.a[1] + g.dy * t, d = Math.hypot(x - px, z - pz);
      if (d <= best && Math.abs(y - py) <= rY) { best = d; out.rail = r.idx; out.s = g.s0 + g.L * t; out.x = px; out.y = py; out.z = pz; out.dist = d; }
    }
  }
  return out;
}

/** Position and unit direction (xz plus slope dy/ds) on a rail at arc length s. */
export function railPoint(rail, s, out) {
  s = clamp(s, 0, rail.len);
  let g = rail.segs[0];
  for (const q of rail.segs) if (s >= q.s0) g = q;
  const t = g.L > 0 ? (s - g.s0) / g.L : 0;
  out.x = g.a[0] + g.dx * t; out.y = g.a[1] + g.dy * t; out.z = g.a[2] + g.dz * t;
  out.dx = g.dx / g.lxz; out.dz = g.dz / g.lxz; out.slope = g.dy / g.L;
  return out;
}

/** Fresh skater at the rooftop spawn. */
export function createSkater(spawn) {
  return {
    x: spawn.x, y: spawn.y, z: spawn.z, yaw: spawn.yaw, speed: 0, vx: 0, vy: 0, vz: 0, mode: 'GROUND',
    surf: null, ice: false, trick: null, trickQ: null, airTricks: 0, airIds: [], cycle: 0, backflips: 0, airTime: 0, launchSurf: null,
    grabT: 0, grabbed: false, grabbing: false, rail: -1, railS: 0, railDir: 1, railCool: 0, grindT: 0, grindDist: 0, lastRail: -1,
    manualT: 0, bailT: 0, assist: false, graceT: 0, coyote: 0, jumpBuf: 0, boost: 0.6, boostT: 0, gx: 0, gz: 0,
    combo: { sum: 0, ids: [], uniq: 0, maxManual: 0, rails: [], tricks: 0 }, comboIdle: 0, flipFrac: 0, events: [], moved: 0,
    land: 0, trickSpin: 0
  };
}

const G = { y: 0, gx: 0, gz: 0, wall: false, surf: null, ice: false };
const G2 = { y: 0, gx: 0, gz: 0, wall: false, surf: null, ice: false };
const RN = { rail: -1, s: 0, x: 0, y: 0, z: 0, dist: 0 };
const RP = { x: 0, y: 0, z: 0, dx: 0, dz: 0, slope: 0 };

function addCombo(sk, id, score) {
  const c = sk.combo;
  if (!c.ids.includes(id)) { c.ids.push(id); c.uniq++; }
  c.sum += score; if (id !== 'grind' && id !== 'manual' && id !== 'ollie') c.tricks++;
}
function emit(sk, type, a, b) { sk.events.push({ type, a, b }); }

/** Ends the combo: emits bank with its total (unique-trick multiplier, frenzy x2) or nothing when empty. */
export function bankCombo(sk, cap = 12, frenzy = false) {
  const c = sk.combo;
  if (c.sum > 0) {
    const mult = clamp(c.uniq, 1, cap), total = Math.round(c.sum * mult * (frenzy ? 2 : 1));
    emit(sk, 'bank', total, { mult, ids: c.ids.slice(), tricks: c.tricks, maxManual: c.maxManual, rails: c.rails.slice() });
  }
  c.sum = 0; c.ids.length = 0; c.uniq = 0; c.maxManual = 0; c.rails.length = 0; c.tricks = 0; sk.comboIdle = 0;
}
/** Combo value as shown live (before banking). */
export const comboPreview = (sk, cap = 12, frenzy = false) => Math.round(sk.combo.sum * clamp(sk.combo.uniq, 1, cap) * (frenzy ? 2 : 1));

function startTrick(sk, id, mods) {
  const d = TRICKS[id];
  sk.trick = { id, t: 0, dur: d.dur, score: Math.round(d.score * mods.trick) };
  if (id.endsWith('backflip')) sk.backflips++; else if (id !== 'aurora') sk.cycle++;
}
function finishTrick(sk, mods) {
  const tr = sk.trick; sk.trick = null;
  addCombo(sk, tr.id, tr.score); sk.airTricks++; sk.airIds.push(tr.id);
  sk.boost = Math.min(1, sk.boost + mods.boostPerTrick);
  emit(sk, 'trick', tr.id, tr.score);
  if (sk.trickQ) { const q = sk.trickQ; sk.trickQ = null; startTrick(sk, q, mods); }
}

function goAir(sk, vx, vy, vz, surf) {
  sk.mode = 'AIR'; sk.vx = vx; sk.vy = vy; sk.vz = vz; sk.airTime = 0; sk.airTricks = 0; sk.airIds.length = 0; sk.backflips = 0;
  sk.grabT = 0; sk.grabbed = false; sk.launchSurf = surf; sk.coyote = 0.12;
}

/** Ollie from ground or manual: vertical pop plus the slope's own vertical motion. */
function ollie(sk, cfg, mods) {
  const fx = Math.sin(sk.yaw), fz = Math.cos(sk.yaw), along = sk.gx * fx + sk.gz * fz;
  const vy = cfg.ollieImpulse * mods.ollie + Math.max(0, along * sk.speed) * 0.6;
  goAir(sk, fx * sk.speed, vy, fz * sk.speed, sk.surf);
  addCombo(sk, 'ollie', Math.round(TRICKS.ollie.score * mods.trick)); sk.comboIdle = 0;
  emit(sk, 'ollie', vy);
}

/**
 * One fixed physics step. inp = { dx, dz, mag (desired world direction, 0..1), back (stick pulled back),
 * jump, grind (pressed this step), grindHeld, boost } ; mods = perk multipliers; frenzy doubles banked combos.
 */
export function step(W, sk, inp, cfg, mods, dt, frenzy = false) {
  const S = cfg.skate;
  if (inp.jump) sk.jumpBuf = S.jumpBufferMs / 1000;
  else sk.jumpBuf = Math.max(0, sk.jumpBuf - dt);
  sk.railCool = Math.max(0, sk.railCool - dt); sk.graceT = Math.max(0, sk.graceT - dt);
  sk.boost = Math.min(1, sk.boost + dt / S.boostRecharge);
  if (inp.boost && sk.boost >= 1 && sk.mode !== 'BAIL') { sk.boost = 0; sk.boostT = S.boostDuration * mods.boost; emit(sk, 'boost'); }
  sk.boostT = Math.max(0, sk.boostT - dt);
  const vmax = sk.boostT > 0 ? S.boostSpeed : S.maxSpeed * mods.speed;
  for (const p of TURBO_PADS) if (!W.locked[p.zone] && Math.hypot(sk.x - p.x, sk.z - p.z) < p.r && sk.y < 4) { sk.boostT = Math.max(sk.boostT, 1.4); if (sk.mode === 'GROUND') sk.speed = Math.max(sk.speed, S.boostSpeed); }

  // desired heading turn
  let dyaw = 0;
  if (inp.mag > 0.18) {
    const want = Math.atan2(inp.dx, inp.dz);
    dyaw = Math.atan2(Math.sin(want - sk.yaw), Math.cos(want - sk.yaw));
  }

  if (sk.mode === 'BAIL') {
    sk.bailT -= dt; sk.speed *= Math.pow(0.2, dt);
    moveGround(W, sk, S, dt);
    if (sk.bailT <= 0) { sk.mode = 'GROUND'; sk.graceT = S.bailGrace; emit(sk, 'recover'); }
    return;
  }

  if (sk.mode === 'GRIND') {
    const r = W.rails[sk.rail];
    sk.speed = Math.max(sk.speed, S.railGrindSpeed);
    railPoint(r, sk.railS, RP);
    if (RP.slope * sk.railDir < -0.05) sk.speed = Math.min(vmax, sk.speed + 2 * dt);
    const ds = sk.railDir * sk.speed * dt;
    sk.railS += ds; sk.grindT += dt; sk.grindDist += Math.abs(ds);
    const pts = 120 * mods.grind * dt; sk.combo.sum += pts; sk.comboIdle = 0;
    railPoint(r, sk.railS, RP);
    sk.x = RP.x; sk.y = RP.y; sk.z = RP.z; sk.yaw = Math.atan2(RP.dx * sk.railDir, RP.dz * sk.railDir);
    sk.boost = Math.min(1, sk.boost + dt * 0.08);
    const atEnd = sk.railS <= 0 || sk.railS >= r.len;
    if (sk.jumpBuf > 0 || atEnd) {
      const pop = sk.jumpBuf > 0 ? S.ollieImpulse * 0.9 * mods.ollie : 3.5;
      sk.jumpBuf = 0;
      const vy = pop + Math.max(0, RP.slope * sk.railDir * sk.speed);
      emit(sk, 'grindEnd', r.id, sk.grindDist);
      sk.lastRail = sk.rail; sk.rail = -1; sk.railCool = 0.3;
      goAir(sk, RP.dx * sk.railDir * sk.speed, vy, RP.dz * sk.railDir * sk.speed, null);
      if (pop > 4) emit(sk, 'ollie', vy);
    }
    return;
  }

  if (sk.mode === 'GROUND' || sk.mode === 'MANUAL') {
    sk.coyote = 0;
    // rail magnet when GRIND is pressed near a rail
    if ((inp.grind || inp.grindHeld) && sk.railCool <= 0 && tryRail(W, sk, S, true)) return;
    const rate = S.turnRate * (1 + 2 * (1 - Math.min(sk.speed / 8, 1)));
    sk.yaw += clamp(dyaw, -rate * dt, rate * dt);
    if (inp.mag > 0.18) {
      const cruise = S.baseCruiseSpeed * mods.speed;
      if (sk.speed < cruise) sk.speed = Math.min(cruise, sk.speed + S.pushAccel * dt);
    } else sk.speed = Math.max(0, sk.speed - (sk.ice ? S.iceFriction : S.friction) * dt);
    if (sk.boostT > 0) sk.speed = Math.min(vmax, sk.speed + 12 * dt);
    const fx = Math.sin(sk.yaw), fz = Math.cos(sk.yaw), along = sk.gx * fx + sk.gz * fz;
    sk.speed -= -S.gravity * along / Math.sqrt(1 + along * along) * dt;
    if (sk.speed < 0) { sk.yaw += Math.PI; sk.speed = -sk.speed; emit(sk, 'revert'); }
    sk.speed = Math.min(sk.speed, Math.max(vmax, sk.speed - 8 * dt));
    // manual
    if (sk.mode === 'GROUND' && inp.grind && sk.speed > 1) { sk.mode = 'MANUAL'; sk.manualT = 0; emit(sk, 'manualStart'); }
    if (sk.mode === 'MANUAL') {
      sk.manualT += dt; sk.combo.sum += 90 * mods.trick * dt; sk.comboIdle = 0;
      if (!sk.combo.ids.includes('manual')) { sk.combo.ids.push('manual'); sk.combo.uniq++; }
      sk.combo.maxManual = Math.max(sk.combo.maxManual, sk.manualT);
      if ((!inp.grindHeld && sk.manualT >= S.manualMinTime) || sk.manualT >= S.manualMaxTime * mods.balance) { sk.mode = 'GROUND'; emit(sk, 'manualEnd', sk.manualT); }
    }
    if (sk.jumpBuf > 0) { sk.jumpBuf = 0; sk.mode = 'GROUND'; ollie(sk, S, mods); return; }
    moveGround(W, sk, S, dt);
    if (sk.mode === 'GROUND') {
      sk.comboIdle += dt;
      if (sk.comboIdle >= S.comboBankDelay && sk.combo.sum > 0) bankCombo(sk, cfg.scoring.comboMultCap, frenzy);
    }
    return;
  }

  // AIR
  sk.airTime += dt; sk.coyote = Math.max(0, sk.coyote - dt);
  const rate = S.airTurnRate * dt, turn = clamp(dyaw, -rate, rate);
  if (turn) { const c = Math.cos(turn), s = Math.sin(turn), vx = sk.vx * c + sk.vz * s, vz = -sk.vx * s + sk.vz * c; sk.vx = vx; sk.vz = vz; }
  sk.yaw += turn;
  sk.vy += (Math.abs(sk.vy) < 2.5 ? S.apexGravity : S.gravity) * dt;
  // late ollie within coyote time after rolling off an edge
  if (sk.jumpBuf > 0 && sk.coyote > 0 && sk.airTricks === 0 && !sk.trick && sk.vy <= 0.5) {
    sk.jumpBuf = 0; sk.vy = S.ollieImpulse * mods.ollie; addCombo(sk, 'ollie', Math.round(TRICKS.ollie.score * mods.trick)); emit(sk, 'ollie', sk.vy); sk.coyote = 0;
  } else if (sk.jumpBuf > 0) {
    sk.jumpBuf = 0;
    sampleGround(W, sk.x, sk.z, sk.y, G);
    const high = sk.y - G.y;
    let id;
    if (inp.back && high > 2.2) id = sk.backflips >= 1 ? 'dbackflip' : 'backflip';
    else { id = AIR_CYCLE[sk.cycle % AIR_CYCLE.length]; }
    if (sk.trick) sk.trickQ = sk.trickQ || id;
    else startTrick(sk, id, mods);
  }
  if (sk.trick) { sk.trick.t += dt; sk.flipFrac = sk.trick.t / sk.trick.dur; if (sk.trick.t >= sk.trick.dur) finishTrick(sk, mods); } else sk.flipFrac = 0;
  // cat grab
  sk.grabbing = false;
  if (inp.grindHeld && !sk.trick) {
    nearestRail(W, sk.x, sk.y, sk.z, S.railMagnetXZ * 1.5, S.railMagnetY * 1.5, RN);
    if (RN.rail < 0) { sk.grabT += dt; sk.grabbing = true; if (sk.grabT >= 0.25 && !sk.grabbed) { sk.grabbed = true; const sc = Math.round(TRICKS.catgrab.score * mods.trick); addCombo(sk, 'catgrab', sc); sk.airTricks++; sk.airIds.push('catgrab'); emit(sk, 'trick', 'catgrab', sc); } }
  }
  // rails catch a falling skater (or one pressing GRIND)
  if (sk.railCool <= 0 && (sk.vy < 3 || inp.grind || inp.grindHeld) && tryRail(W, sk, S, inp.grind || inp.grindHeld)) return;
  const nx = sk.x + sk.vx * dt, nz = sk.z + sk.vz * dt, ny = sk.y + sk.vy * dt;
  if (blocked(W, nx, nz)) { bounceAir(sk, nx, nz, W); emit(sk, 'bump'); return; }
  sampleGround(W, nx, nz, Math.max(ny, sk.y), G);
  if (G.wall) {
    // hit the side of something tall: slide off it
    bounceAir(sk, nx, nz, W); emit(sk, 'bump'); return;
  }
  sk.x = nx; sk.z = nz; sk.y = ny;
  if (pushOut(W, sk)) sampleGround(W, sk.x, sk.z, sk.y, G);
  if (sk.y <= G.y) land(W, sk, S, cfg, mods, G, frenzy);
}

function bounceAir(sk, nx, nz, W) {
  const bx = blocked(W, nx, sk.z) || sampleGround(W, nx, sk.z, sk.y, G2).wall;
  const bz = blocked(W, sk.x, nz) || sampleGround(W, sk.x, nz, sk.y, G2).wall;
  if (bx || (!bx && !bz)) sk.vx = -sk.vx * 0.5;
  if (bz || (!bx && !bz)) sk.vz = -sk.vz * 0.5;
  sk.yaw = Math.atan2(sk.vx, sk.vz);
}

function tryRail(W, sk, S, pressed) {
  nearestRail(W, sk.x, sk.y, sk.z, S.railMagnetXZ, S.railMagnetY, RN);
  if (RN.rail < 0) return false;
  if (!pressed && sk.y < RN.y - 0.6) return false;
  if (RN.rail === sk.lastRail && sk.railCool > 0) return false;
  const r = W.rails[RN.rail];
  railPoint(r, RN.s, RP);
  const hx = sk.mode === 'AIR' ? sk.vx : Math.sin(sk.yaw), hz = sk.mode === 'AIR' ? sk.vz : Math.cos(sk.yaw);
  const dot = hx * RP.dx + hz * RP.dz;
  sk.railDir = dot < 0 ? -1 : 1;
  // at a rail end facing off it: ride it the other way
  if ((RN.s <= 0.3 && sk.railDir < 0) || (RN.s >= r.len - 0.3 && sk.railDir > 0)) sk.railDir = -sk.railDir;
  const hs = sk.mode === 'AIR' ? Math.hypot(sk.vx, sk.vz) : sk.speed;
  if (sk.trick) { const f = sk.trick.t / sk.trick.dur; if (f > S.bailMin && f < S.bailMax) sk.trick = null; else finishTrick(sk, { trick: 1, boostPerTrick: S.boostPerTrick }); }
  sk.mode = 'GRIND'; sk.rail = RN.rail; sk.railS = RN.s; sk.speed = Math.max(hs, S.railGrindSpeed); sk.grindT = 0; sk.grindDist = 0; sk.vy = 0;
  sk.x = RN.x; sk.y = RN.y; sk.z = RN.z;
  if (!sk.combo.ids.includes('grind')) { sk.combo.ids.push('grind'); sk.combo.uniq++; }
  sk.combo.rails.push(r.id); sk.comboIdle = 0;
  emit(sk, 'grindStart', r.id);
  return true;
}

/** Ground motion in sub-steps of <= 0.15 m (steep quarter pipes stay smooth at full speed). */
function moveGround(W, sk, S, dt) {
  const n = Math.max(1, Math.ceil(sk.speed * dt / 0.15)), h = dt / n;
  for (let i = 0; i < n && (sk.mode === 'GROUND' || sk.mode === 'MANUAL' || sk.mode === 'BAIL'); i++) moveGround1(W, sk, S, h);
}

/** One ground sub-step: slope following, lip launches (vert lips send the skater straight up) and wall bounces. */
function moveGround1(W, sk, S, dt) {
  const fx = Math.sin(sk.yaw), fz = Math.cos(sk.yaw), stepL = sk.speed * dt;
  const nx = sk.x + fx * stepL, nz = sk.z + fz * stepL;
  const along = sk.gx * fx + sk.gz * fz, predicted = sk.y + along * stepL, surf = sk.surf;
  const out = blocked(W, nx, nz);
  if (!out) sampleGround(W, nx, nz, sk.y + Math.max(0, along) * stepL * 2, G);
  const lipVert = surf && surf.vert && along > 1 && sk.speed > 1.5;
  if (lipVert && (out || G.wall || G.surf !== surf || G.y < predicted - 0.12)) {
    // vert lip: velocity into the wall becomes height, the skater comes back down facing the other way
    const gl = Math.hypot(sk.gx, sk.gz) || 1, ux = sk.gx / gl, uz = sk.gz / gl;
    const vn = sk.speed * (fx * ux + fz * uz), tx = sk.speed * fx - vn * ux, tz = sk.speed * fz - vn * uz;
    const hop = sk.jumpBuf > 0 || (sk.boostT > 0 && surf.type === 'dish');
    const keep = hop ? vn * 0.4 : -0.8;
    goAir(sk, tx + ux * keep, Math.max(4, vn * 0.95) + (hop ? 2 : 0), tz + uz * keep, surf);
    if (!hop) sk.yaw += Math.PI;
    sk.jumpBuf = 0;
    emit(sk, 'launch', sk.vy, surf.id);
    if (sk.boostT > 0 && sk.vy > 8) { sk.trick = null; startTrick(sk, 'aurora', { trick: 1 }); }
    return;
  }
  if (out || G.wall || G.y > sk.y + Math.max(0, along) * stepL * 2 + S.stepUp) { bounceGround(W, sk, nx, nz); emit(sk, 'bump'); return; }
  // the body's leading edge (BODY_R ahead) meets ramp sides and the frost barrier before the centre does, so the board
  // never sinks into them (vert surfaces are left to the lip launch above)
  if (!(surf && surf.vert)) {
    const lx = nx + fx * BODY_R, lz = nz + fz * BODY_R, reach = Math.max(0, along) * (stepL + BODY_R) * 2;
    if (blocked(W, lx, lz) || (sampleGround(W, lx, lz, sk.y + reach, G2), G2.wall || G2.y > sk.y + reach + S.stepUp)) { bounceGround(W, sk, nx, nz); emit(sk, 'bump'); return; }
  }
  if (G.y < predicted - 0.12 && sk.speed > 1.5) {
    const slope = Math.max(0, along), ang = Math.atan(slope);
    const boost = slope > 0.12 ? S.slopeLaunchBoost * clamp(slope / 0.6, 0, 1) : 0;
    sk.x = nx; sk.z = nz;
    goAir(sk, fx * sk.speed * Math.cos(ang), sk.speed * Math.sin(ang) + boost, fz * sk.speed * Math.cos(ang), surf);
    if (boost > 0) emit(sk, 'launch', sk.vy, surf && surf.id);
    if (sk.boostT > 0 && sk.vy > 8) { sk.trick = null; startTrick(sk, 'aurora', { trick: 1 }); }
    return;
  }
  sk.x = nx; sk.z = nz; sk.y = G.y; sk.gx = G.gx; sk.gz = G.gz; sk.surf = G.surf; sk.ice = G.ice; sk.moved += stepL;
  if (pushOut(W, sk)) { sampleGround(W, sk.x, sk.z, sk.y + 0.3, G); if (!G.wall) { sk.y = G.y; sk.gx = G.gx; sk.gz = G.gz; sk.surf = G.surf; } }
}

function bounceGround(W, sk, nx, nz) {
  const bx = blocked(W, nx, sk.z) || sampleGround(W, nx, sk.z, sk.y, G2).wall;
  const bz = blocked(W, sk.x, nz) || sampleGround(W, sk.x, nz, sk.y, G2).wall;
  let fx = Math.sin(sk.yaw), fz = Math.cos(sk.yaw);
  if (bx || !bz) fx = -fx;
  if (bz || !bx) fz = -fz;
  sk.yaw = Math.atan2(fx, fz); sk.speed *= 0.55;
}

function land(W, sk, S, cfg, mods, g, frenzy) {
  sk.y = g.y; sk.gx = g.gx; sk.gz = g.gz; sk.surf = g.surf; sk.ice = g.ice;
  const hs = Math.hypot(sk.vx, sk.vz);
  if (hs > 0.5) sk.yaw = Math.atan2(sk.vx, sk.vz);
  const fx = Math.sin(sk.yaw), fz = Math.cos(sk.yaw), along = g.gx * fx + g.gz * fz;
  sk.speed = Math.max(hs, -sk.vy * 0.7 * clamp(-along, 0, 1));
  const impact = -sk.vy;
  sk.vy = 0; sk.mode = 'GROUND'; sk.land = 1;
  if (sk.trick) {
    const f = sk.trick.t / sk.trick.dur, mid = f > S.bailMin && f < S.bailMax;
    // assist (after a run of bails): one mid-trick landing is saved and scores as a clean trick
    const saved = mid && sk.assist; if (saved) sk.assist = false;
    if (mid && !saved && sk.graceT <= 0) {
      sk.trick = null; sk.trickQ = null;
      const lost = comboPreview(sk, cfg.scoring.comboMultCap, frenzy);
      sk.combo.sum = 0; sk.combo.ids.length = 0; sk.combo.uniq = 0; sk.combo.maxManual = 0; sk.combo.rails.length = 0; sk.combo.tricks = 0;
      sk.mode = 'BAIL'; sk.bailT = S.bailDuration; sk.comboIdle = 0;
      emit(sk, 'bail', lost);
      return;
    }
    if (saved || f >= S.bailMax) finishTrick(sk, mods); else sk.trick = null;
    sk.trickQ = null;
  }
  sk.comboIdle = 0;
  emit(sk, 'land', impact, sk.airTricks);
}
