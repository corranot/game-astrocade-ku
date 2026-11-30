// PROTOTYPE - NOT FOR PRODUCTION
// The playing world of one Block Smash Crew level, without any drawing: the hero who runs to where the player taps
// and smashes everything in the way, the six tools and their flights, pieces that lose their support and fall, the
// treasure chest in its steel vault and the smash-time finale. step() returns events for the look and the sound.
// Pure (no Three.js), so whole levels can be played by a bot in Node.
import { raycast, smashSphere, collapse, weakLayer } from './voxels.js';
import { buildLevel, matIds, KINDS, levelInfo } from './levels.js';
export { KINDS, levelInfo };
import { makeBots, stepBots, knockBots, knock } from './bots.js';
import { coinsFor, createCombo, comboHit, comboTick, smashWord, cooldownOf, wreckOf, toolAt, flatBonus } from './logic.js';

const SWING_HIT = 0.4; // share of the swing at which the hammer lands

/**
 * A new world for level n. opts: {demo: the attract mode (nothing pays), owned: tool ids the player has}.
 */
export function createWorld(cfg0, n, opts = {}) {
  // upgraded tools: a copy of the config with each tool's size and cooldown at the player's level for it
  const cfg = opts.lv ? { ...cfg0, tools: cfg0.tools.map((t) => ({ ...t, ...toolAt(cfg0, t, opts.lv[t.id] || 1) })) } : cfg0;
  const L = buildLevel(cfg, n, { firstCrash: !!opts.firstCrash }), g = L.grid, mats = [null, ...cfg.materials];
  // the building as built: what a storey is measured against when it is asked to carry the rest
  g.orig = g.data.slice();
  const ids = matIds(cfg);
  const H = cfg.hero;
  const W = {
    cfg, n, g, mats, kind: L.kind, total: L.total, left: L.total, need: L.stars.length + 1, got: 0, starCells: L.stars, kegCells: L.keg, boomBox: L.boomBox, box: L.box, top: L.top,
    chest: { x: L.chest.x, z: L.chest.z, open: false, t: 0 },
    hero: { x: L.spawn.x, y: 0, z: L.spawn.z, vy: 0, yaw: Math.PI, moving: false, swingT: -1, swingCell: null, cool: 0, goal: null, aim: null, hold: false, happy: 0, stepT: 0, bump: 0 },
    shots: [], falls: [], fuses: [], cool: {}, owned: (opts.owned || ['hammer', 'bomb']).slice(), tried: new Set(),
    combo: createCombo(cfg), coins: 0, smashed: 0, demo: !!opts.demo, phase: 'play', fever: 0, feverT: 0, flat: false, t: 0, ev: [], nextId: 1,
    // the daily's ×2 never stacks with a boss
    hardT: 0, used: new Set(), ids, lastHard: null, coinMult: (opts.coinMult || 1) * (L.boss && !opts.daily ? cfg.boss.mult : 1), daily: !!opts.daily, boss: !!L.boss && !opts.daily, theme: L.theme,
    tutorial: L.tutorialTower ? { tower: L.tutorialTower, target: { x: L.tutorialTower.x, y: 1, z: L.tutorialTower.z }, hits: 0, toppled: false } : null,
  };
  // toy robots strolling around the building: targets that fly and get back up
  W.bots = []; W.waves = []; W.wave = { n: 0, t: 0 };
  if (cfg.bots) makeBots(W, cfg, n);
  return W;
}

const isHard = (W, m) => !!(W.mats[m] && W.mats[m].hard);
const tool = (W, id) => W.cfg.tools.find((t) => t.id === id);
const heroChest = (W) => [W.hero.x, W.hero.y + 1.3, W.hero.z];
const distToCell = (W, c) => { const [x, y, z] = heroChest(W); return Math.hypot(c.x + 0.5 - x, c.y + 0.5 - y, c.z + 0.5 - z); };

/** Removes blocks around a point and turns the result into events, coins, gems and falling pieces. */
function blast(W, x, y, z, r, canHard, by, flat) {
  const res = smashSphere(W.g, x, y, z, r, W.mats, canHard);
  // bombs still flying inside the blast, and lit boom barrel, go off a moment later (a chain)
  if (canHard) refuse(W, x, y, z, r);
  // bots near a blast fly (a bigger blast throws them harder)
  if (W.bots.length) knockBots(W, x, y, z, r + 1.2, W.cfg.bots.knock * Math.min(2, 0.6 + r / 3), by);
  if (res.removed.length) afterRemove(W, res.removed, by, x, y, z, r, flat);
  return res;
}
/** Bombs in flight and burning boom barrel fuses within r of a blast: they blow up 0.12–0.24 s later. */
function refuse(W, x, y, z, r) {
  for (const s of W.shots) if (s.kind === 'bomb' && s.refuse == null && Math.hypot(s.x - x, s.y - y, s.z - z) < r + 0.5) s.refuse = 0.12 + 0.12 * ((s.id * 0.618) % 1);
  for (const f of W.fuses) if (!f.held && Math.hypot(f.x + 0.5 - x, f.y - y, f.z + 0.5 - z) < r + 0.5) f.t = Math.min(f.t, 0.12 + 0.12 * ((f.x * 7 + f.z * 3) % 10) / 10);
}
function afterRemove(W, removed, by, x, y, z, r, flat) {
  // an upgraded tool earns more per block (×power per level); flat = thrown by a special barrel: no tool power and
  // no combo (a barrel's cluster bombs and hole ticks ran the combo to ×5 and paid four times a plain chain)
  const pw = flat ? 1 : (tool(W, by) || {}).power || 1;
  const mult = (flat ? 1 : comboHit(W.combo)) * (W.fever > 0 ? W.cfg.fever.mult : 1) * W.coinMult * pw;
  const coins = W.demo ? 0 : coinsFor(W.cfg, removed, mult);
  W.coins += coins; W.left -= removed.length; W.smashed += removed.length;
  feverAdd(W, removed.length);
  let gold = 0;
  for (const c of removed) if (c.m === W.ids.gold) gold++;
  W.ev.push({ type: 'smash', by, removed, x, y, z, r, coins, mult, word: smashWord(W.cfg, removed.length), gold });
  for (const c of removed) if (c.m === W.ids.star) gotStar(W, c.x + 0.5, c.y + 0.5, c.z + 0.5);
  lightFuses(W, removed.map((c) => ({ x: c.x + 0.5, y: c.y + 0.5, z: c.z + 0.5, m: c.m, k: kindAt(W, c) })));
  if (W.ids.boomBox && removed.some((c) => c.m === W.ids.boomBox)) detonateAll(W);
  // whatever lost its support falls as one piece and shatters where it lands; a tall thin piece tips over its base
  for (const cl of collapse(W.g, removed)) {
    if (W.tutorial && cl.cells.some((c) => c.x === W.tutorial.tower.x && c.z === W.tutorial.tower.z)) W.tutorial.toppled = true;
    W.left -= cl.total;
    const land = landingDrop(W.g, cl.cells);
    const f = { id: W.nextId++, cells: cl.cells, total: cl.total, y: 0, vy: 0, drop: land, spin: (cl.cells.length % 2 ? 1 : -1) * (0.3 + Math.min(1, cl.total / 400)), th: 0, thv: 0, t: 0 };
    f.topple = toppleOf(W, cl.cells, x, z);
    W.falls.push(f);
    W.ev.push({ type: f.topple ? 'topple' : 'fall', fall: f });
  }
  // a storey left with too few blocks gives way under the weight above it: what it carried then falls
  const K = W.cfg.crush, weak = K ? weakLayer(W.g, removed, K.ratio, K.minAbove) : [];
  if (weak.length) afterRemove(W, weak, 'crush', x, weak[0].y + 0.5, z, r, true);
}
/** How far a falling piece drops before its lowest block rests on something (or the ground). */
function landingDrop(g, cells) {
  let drop = Infinity;
  for (const c of cells) {
    let y = c.y - 1; while (y >= 0 && !g.get(c.x, y, c.z)) y--;
    drop = Math.min(drop, c.y - (y + 1));
  }
  return Number.isFinite(drop) ? drop : 0;
}

/** Can the hero stand at (x, z) with feet at y? Returns the first blocking cell (the one at chest height first) or null. */
function blockAt(W, x, z, y) {
  const r = W.cfg.hero.radius, g = W.g;
  let hit = null;
  const y0 = Math.floor(y + 0.05), y1 = Math.floor(y + W.cfg.hero.height);
  for (let cy = y1; cy >= y0; cy--) for (const [ox, oz] of [[0, 0], [r, 0], [-r, 0], [0, r], [0, -r], [r * 0.7, r * 0.7], [-r * 0.7, r * 0.7], [r * 0.7, -r * 0.7], [-r * 0.7, -r * 0.7]]) {
    const cx = Math.floor(x + ox), cz = Math.floor(z + oz);
    if (g.get(cx, cy, cz)) { if (!hit || cy === y0 + 1) hit = { x: cx, y: cy, z: cz }; }
  }
  return hit;
}
/** Height of the ground under the hero's feet (top of the highest block under his middle at most 1 step up). */
function supportY(W, x, z, y) {
  const cx = Math.floor(x), cz = Math.floor(z);
  for (let cy = Math.floor(y + 0.05) - 1; cy >= 0; cy--) if (W.g.get(cx, cy, cz)) return cy + 1;
  return 0;
}

/**
 * Aims the hammer: t = {type: 'block', x, y, z, nx, ny, nz} or {type: 'ground', x, z} or {type: 'chest'}.
 * walk = false (the player): only a block in reach is swung at, the hero never walks by itself.
 * walk = true (the demo and the bot): the hero walks there and smashes what is in the way.
 */
export function aimHammer(W, t, hold, walk = true) {
  const h = W.hero; h.hold = !!hold;
  if (!t) { h.goal = null; h.aim = null; return; }
  if (!walk) {
    h.goal = null;
    h.aim = t.type === 'block' && distToCell(W, t) <= W.cfg.hero.reach ? { x: t.x, y: t.y, z: t.z } : null;
    return;
  }
  if (t.type === 'chest') { h.goal = { x: W.chest.x, z: W.chest.z }; h.aim = null; return; }
  if (t.type === 'block') {
    h.aim = { x: t.x, y: t.y, z: t.z };
    // walk to the face that was tapped (on the ground in front of it)
    h.goal = { x: t.x + 0.5 + (t.nx || 0) * 0.9, z: t.z + 0.5 + (t.nz || 0) * 0.9 };
  } else { h.aim = null; h.goal = { x: t.x, z: t.z }; }
  const lim = (v, n) => Math.max(-12, Math.min(n + 12, v)); // a tap near the horizon still walks to the lot's edge, not 160 blocks away
  if (h.goal) { h.goal.x = lim(h.goal.x, W.g.W); h.goal.z = lim(h.goal.z, W.g.D); }
}
export function release(W) { W.hero.hold = false; }

/** Uses a throwable tool at a target point; returns false when it is cooling down or locked (and the free try is used). */
/** A tap on a shining star: a free star bomb flies to it (its own short cooldown). */
export function starShot(W, c) {
  if (W.phase === 'done' || (W.cool.star || 0) > 0 || W.g.get(c.x, c.y, c.z) !== W.ids.star) return false;
  W.cool.star = W.cfg.hero.starShotCd; W.clangs = 0;
  const [hx, hy, hz] = heroChest(W), p = { x: c.x + 0.5, y: c.y + 0.5, z: c.z + 0.5 };
  const shot = { id: W.nextId++, kind: 'bomb', t: 0, x: hx, y: hy + 0.6, z: hz, sx: hx, sy: hy + 0.6, sz: hz, tx: p.x, ty: p.y, tz: p.z, r: tool(W, 'bomb').r, free: true, star: true };
  shot.dur = Math.max(0.35, Math.min(0.8, Math.hypot(p.x - hx, p.z - hz) / 22));
  W.hero.swingT = 0; W.hero.swingCell = null; W.hero.throwKind = 'bomb';
  W.shots.push(shot); (W.queued = W.queued || []).push({ type: 'throw', shot });
  return true;
}
export function useTool(W, id, p) {
  const tl = tool(W, id); if (!tl || id === 'hammer' || W.phase === 'done') return false;
  if ((W.cool[id] || 0) > 0) return false;
  const owned = W.owned.includes(id);
  if (!owned && W.fever <= 0 && !W.demo) { if (W.tried.has(id)) return false; W.tried.add(id); } // (the attract mode shows any tool) // a locked tool: one free try per level; smash time lends them all
  W.cool[id] = cooldownOf(W.cfg, id, W.fever > 0);
  W.used.add(id);
  const h = W.hero, [hx, hy, hz] = heroChest(W);
  h.yaw = Math.atan2(p.x - h.x, p.z - h.z); h.swingT = 0; h.swingCell = null; h.throwKind = id; // throw animation with that tool in the hand
  const shot = { id: W.nextId++, kind: id, t: 0, x: hx, y: hy + 0.6, z: hz, sx: hx, sy: hy + 0.6, sz: hz, tx: p.x, ty: p.y, tz: p.z, r: tl.r, free: !owned };
  if (id === 'bomb') { shot.dur = Math.max(0.35, Math.min(0.8, Math.hypot(p.x - hx, p.z - hz) / 22)); }
  else if (id === 'rocket') { const d = Math.hypot(p.x - hx, p.y - shot.y, p.z - hz) || 1; shot.dx = (p.x - hx) / d; shot.dy = (p.y - shot.y) / d; shot.dz = (p.z - hz) / d; shot.dist = 0; }
  // the ball leaves the hand (never lower than resting on the ground) at ball.speed along the ground and ball.lift upwards
  else if (id === 'ball') { const d = Math.hypot(p.x - hx, p.z - hz) || 1; shot.dx = (p.x - hx) / d; shot.dz = (p.z - hz) / d; shot.y = Math.max(tl.r, shot.sy); shot.v = tl.speed; shot.vy = tl.lift; shot.dist = 0; shot.x = h.x + shot.dx * (tl.r + tl.ahead); shot.z = h.z + shot.dz * (tl.r + tl.ahead); }
  else if (id === 'hole') { shot.x = p.x; shot.y = Math.max(1.5, p.y); shot.z = p.z; shot.dur = tl.dur; shot.tick = 0; }
  else if (id === 'meteor') { [shot.sx, shot.sy, shot.sz] = meteorStart(W, p.x, p.y, p.z); shot.x = shot.sx; shot.y = shot.sy; shot.z = shot.sz; shot.dur = 0.9; }
  W.shots.push(shot);
  (W.queued = W.queued || []).push({ type: 'throw', shot }); // used between frames: delivered by the next step()
  return true;
}

function stepShots(W, dt) {
  for (const s of W.shots) {
    s.t += dt;
    if (s.kind === 'bomb' && s.refuse != null) { s.refuse -= dt; if (s.refuse <= 0) { s.done = true; boom(W, s, s.x, s.y, s.z); } }
    else if (s.kind === 'bomb') {
      const k = Math.min(1, s.t / s.dur);
      // the arc's height over the straight line: tools.bomb.arc = [metres, metres per second of flight] (low enough to stay in a portrait view)
      const A = tool(W, 'bomb').arc;
      s.x = s.sx + (s.tx - s.sx) * k; s.z = s.sz + (s.tz - s.sz) * k; s.y = s.sy + (s.ty - s.sy) * k + Math.sin(k * Math.PI) * (A[0] + s.dur * A[1]);
      if (k >= 1) { s.done = true; boom(W, s, s.tx, s.ty, s.tz); }
    } else if (s.kind === 'rocket') {
      const sp = 34 * dt; let hit = raycast(W.g, s.x, s.y, s.z, s.dx, s.dy, s.dz, sp);
      // a robot in its way sets it off too (it used to fly through them and blow up on the wall behind)
      const px = s.x, pz = s.z;
      s.x += s.dx * sp; s.y += s.dy * sp; s.z += s.dz * sp; s.dist += sp;
      if (!hit) for (const b of W.bots) {
        if (b.state === 'down' || s.y > b.h + 0.4) continue;
        const ex = s.x - px, ez = s.z - pz, t = Math.max(0, Math.min(1, ((b.x - px) * ex + (b.z - pz) * ez) / (ex * ex + ez * ez || 1)));
        if (Math.hypot(px + ex * t - b.x, pz + ez * t - b.z) < W.cfg.bots.shotR * b.h / W.cfg.bots.height) { s.done = true; boom(W, s, px + ex * t, Math.max(0.6, s.y), pz + ez * t); break; }
      }
      if (s.done) continue;
      if (s.y <= 0.2) hit = hit || { x: Math.floor(s.x), y: 0, z: Math.floor(s.z) };
      if (hit) { s.done = true; boom(W, s, hit.x + 0.5, hit.y + 0.5, hit.z + 0.5); } else if (s.dist > 60) { s.done = true; boom(W, s, s.x, s.y, s.z); }
    } else if (s.kind === 'ball') {
      // a heavy ball: it falls under ball.gravity, comes down ('ballLand'), bounces once (ball.bounce of its fall speed),
      // comes down again ('ballBounce') and from then on rolls with its centre at ground height + r. Rolling friction
      // (ball.friction, m/s²) and every block it breaks (ball.loss, m/s each) slow it; under ball.stop it is over.
      const tl = tool(W, 'ball');
      if (s.ground) s.v = Math.max(0, s.v - tl.friction * dt);
      else {
        s.vy -= tl.gravity * dt; s.y += s.vy * dt;
        if (s.y <= s.r) {
          const fall = -s.vy; s.y = s.r;
          if (s.bounced) { s.ground = true; s.vy = 0; } else { s.bounced = true; s.vy = fall * tl.bounce; }
          W.ev.push({ type: s.ground ? 'ballBounce' : 'ballLand', x: s.x, y: 0, z: s.z, r: s.r, fall });
        }
      }
      const sp = s.v * dt; s.x += s.dx * sp; s.z += s.dz * sp; s.dist += sp; s.roll = (s.roll || 0) + sp / s.r;
      const res = smashSphere(W.g, s.x, s.y, s.z, s.r, W.mats, true);
      if (res.removed.length) { s.v = Math.max(0, s.v - tl.loss * res.removed.length); afterRemove(W, res.removed, 'ball', s.x, s.y, s.z, s.r); W.ev.push({ type: 'roll', x: s.x, y: s.y, z: s.z, n: res.removed.length, first: !s.rolled }); s.rolled = true; }
      // robots in its way are thrown onwards, along its travel (a slow ball knocks less)
      if (W.bots.length) knockBots(W, s.x, s.y - s.r * 0.5, s.z, s.r + 0.4, W.cfg.bots.knock * 1.3 * Math.min(1, 0.4 + s.v / tl.speed), 'ball', s.dx, s.dz);
      // (the hero can stand 12 past the grid: a ball thrown from there was "out" at once and never rolled)
      const out = s.x < -16 || s.z < -16 || s.x > W.g.W + 16 || s.z > W.g.D + 16;
      if (s.v < tl.stop || s.dist > tl.len || out) { s.done = true; W.ev.push({ type: 'pop', x: s.x, y: s.y, z: s.z, kind: 'ball' }); }
    } else if (s.kind === 'hole') {
      s.tick -= dt;
      const r = s.r * Math.min(1, s.t / (s.dur * 0.6));
      if (s.tick <= 0 && W.bots.length) knockBots(W, s.x, Math.min(s.y, 1), s.z, r + 0.6, W.cfg.bots.knock * 0.9, 'hole');
      if (s.tick <= 0) { s.tick = 0.1; const res = smashSphere(W.g, s.x, s.y, s.z, r, W.mats, true); if (res.removed.length) afterRemove(W, res.removed, 'hole', s.x, s.y, s.z, r, s.from === 'keg'); }
      if (s.t >= s.dur) { s.done = true; W.ev.push({ type: 'pop', x: s.x, y: s.y, z: s.z, kind: 'hole' }); }
    } else if (s.kind === 'meteor') {
      const k = Math.min(1, s.t / s.dur);
      s.x = s.sx + (s.tx - s.sx) * k; s.y = s.sy + (s.ty - s.sy) * k; s.z = s.sz + (s.tz - s.sz) * k;
      if (k >= 1) { s.done = true; boom(W, s, s.tx, s.ty, s.tz); }
    }
  }
  W.shots = W.shots.filter((s) => !s.done);
}
function boom(W, s, x, y, z) {
  W.ev.push({ type: 'boom', kind: s.kind, x, y, z, r: s.r });
  blast(W, x, y, z, s.r, true, s.kind, s.from === 'keg');
  scorch(W, x, y, z, s.r + 1.6);
}
/** Darkens the blocks left around a blast (the look reads g.scorch). */
function scorch(W, x, y, z, R) {
  const g = W.g; if (!g.scorch) g.scorch = new Uint8Array(g.data.length);
  for (let cy = Math.max(0, Math.floor(y - R)); cy <= Math.min(g.H - 1, y + R); cy++) for (let cz = Math.max(0, Math.floor(z - R)); cz <= Math.min(g.D - 1, z + R); cz++) for (let cx = Math.max(0, Math.floor(x - R)); cx <= Math.min(g.W - 1, x + R); cx++) {
    const i = g.idx(cx, cy, cz); if (!g.data[i]) continue;
    const d = Math.hypot(cx + 0.5 - x, cy + 0.5 - y, cz + 0.5 - z); if (d > R) continue;
    g.scorch[i] = Math.min(200, g.scorch[i] + Math.round(120 * (1 - d / R)));
  }
}
/** boom barrel blocks that were smashed or landed: each blows up a moment later (and can set off the next). */
function lightFuses(W, cells) {
  let k = 0;
  for (const c of cells) if (c.m === W.ids.keg) {
    // a barrel already lit by the BOOM box and now smashed by another blast: its own fuse goes off soon, no second one
    const held = W.fuses.find((f) => f.cell && Math.abs(f.x - c.x) < 0.01 && Math.abs(f.z - c.z) < 0.01);
    if (held) { held.cell = null; held.held = false; held.t = Math.min(held.t, W.cfg.keg.delay); continue; }
    W.fuses.push({ x: c.x, y: Math.max(0.5, c.y), z: c.z, k: c.k, t: W.cfg.keg.delay + k++ * W.cfg.keg.step }); W.ev.push({ type: 'fuse', x: c.x, y: c.y, z: c.z });
  }
}
/** The kind of the barrel that stood in cell c (cluster, hole, meteor), or undefined for a plain one. */
function kindAt(W, c) { const t = W.kegCells.find((q) => q.x === c.x && q.y === c.y && q.z === c.z); return t && t.k; }
/**
 * The BOOM box was smashed: every barrel still standing is lit, nearest first, one after the other (the whole chain
 * lasts at most cfg.keg.chainMax seconds). A lit barrel stays standing until its own fuse ends.
 */
function detonateAll(W) {
  const T = W.cfg.keg, b = W.boomBox, live = W.kegCells.filter((c) => W.g.get(c.x, c.y, c.z) === W.ids.keg);
  const d = (c) => Math.hypot(c.x - b.x, c.y - b.y, c.z - b.z);
  live.sort((p, q) => d(p) - d(q));
  const gap = Math.min(T.chainStep, T.chainMax / Math.max(1, live.length));
  // the box is two cells: whichever was not smashed goes with it
  for (let y = 0; y < 2; y++) if (W.g.get(b.x, y, b.z) === W.ids.boomBox) { W.g.set(b.x, y, b.z, 0); W.left--; }
  live.forEach((c, i) => {
    if (W.fuses.some((f) => f.cell === c)) return;
    W.fuses.push({ x: c.x + 0.5, y: c.y + 0.5, z: c.z + 0.5, k: c.k, t: T.delay + i * gap, held: true, cell: c });
    W.ev.push({ type: 'fuse', x: c.x + 0.5, y: c.y + 0.5, z: c.z + 0.5 });
  });
  W.ev.push({ type: 'detonate', x: b.x + 0.5, y: b.y + 0.5, z: b.z + 0.5, n: live.length });
}
/** True when no block lies between two points (looked up every half cell, the two ends left out). */
function clearLine(g, ax, ay, az, bx, by, bz) {
  const n = Math.ceil(Math.hypot(bx - ax, by - ay, bz - az) * 2);
  for (let i = 1; i < n; i++) { const k = i / n; if (g.get(Math.floor(ax + (bx - ax) * k), Math.floor(ay + (by - ay) * k), Math.floor(az + (bz - az) * k))) return false; }
  return true;
}
/**
 * Where a meteor aimed at (x, y, z) starts (the meteor tool's `from`), so that it falls inside the view instead of dropping from above its top edge:
 * `ahead` of the target as the hero sees it, `up` above it and `side` to the hero's right: a slant from far in front. When blocks hide the first
 * half of that fall from the hero (a wall that fills the view), it comes in on the hero's side of the target instead: `from.near`, in shares of
 * the hero's distance to the target (never less than `near.min`), so its path on the screen is the same from any distance.
 */
function meteorStart(W, x, y, z) {
  const F = W.cfg.tools.find((t) => t.id === 'meteor').from, N = F.near, h = W.hero, [ex, ey, ez] = heroChest(W), d = Math.hypot(x - h.x, z - h.z) || 1, ux = (x - h.x) / d, uz = (z - h.z) / d;
  const far = [x + ux * F.ahead - uz * F.side, y + F.up, z + uz * F.ahead + ux * F.side], n = Math.max(d, N.min);
  let seen = 0; for (let i = 1; i <= 4; i++) { const k = i / 10; if (clearLine(W.g, ex, ey + 0.6, ez, far[0] + (x - far[0]) * k, far[1] + (y - far[1]) * k, far[2] + (z - far[2]) * k)) seen++; }
  return seen >= 3 ? far : [x - ux * n * N.back - uz * n * N.side, y + n * N.up, z - uz * n * N.back + ux * n * N.side];
}
/** What a special barrel does on top of its own boom: scatter bombs, open a black hole, call a meteor. */
function special(W, f) {
  const K = (W.cfg.keg.kinds || []).find((k) => k.id === f.k); if (!K) return;
  const shot = (o) => { const s = { id: W.nextId++, t: 0, x: f.x, y: f.y, z: f.z, sx: f.x, sy: f.y, sz: f.z, r: K.r, free: true, from: 'keg', ...o }; W.shots.push(s); W.ev.push({ type: 'throw', shot: s }); };
  if (K.id === 'cluster') for (let i = 0; i < K.n; i++) { const a = (i / K.n) * Math.PI * 2 + f.x * 1.7 + f.z; shot({ kind: 'bomb', tx: f.x + Math.sin(a) * K.spread, ty: 0.5, tz: f.z + Math.cos(a) * K.spread, dur: 0.45 + 0.05 * (i % 3) }); }
  else if (K.id === 'hole') shot({ kind: 'hole', y: Math.max(1.5, f.y), dur: K.dur, tick: 0 });
  else if (K.id === 'meteor') { const [x, y, z] = meteorStart(W, f.x, f.y, f.z); shot({ kind: 'meteor', sx: x, sy: y, sz: z, x, y, z, tx: f.x, ty: f.y, tz: f.z, dur: 0.9 }); }
}
function stepFuses(W, dt) {
  for (const f of W.fuses) {
    f.t -= dt; if (f.t > 0) continue;
    f.done = true;
    // a barrel lit by the BOOM box stood until now: it goes with its boom
    if (f.cell && W.g.get(f.cell.x, f.cell.y, f.cell.z) === W.ids.keg) { W.g.set(f.cell.x, f.cell.y, f.cell.z, 0); W.left--; }
    boom(W, { kind: 'keg', r: W.cfg.keg.r }, f.x, f.y, f.z); special(W, f);
  }
  W.fuses = W.fuses.filter((f) => !f.done);
}
/**
 * A falling piece taller than it is wide tips over: it turns around the bottom edge on the side away from the blast
 * (axis 'z' tips along x, axis 'x' along z; s is the sign of the turn). null for a piece that just drops.
 */
function toppleOf(W, cells, bx, bz) {
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity, z0 = Infinity, z1 = -Infinity, cx = 0, cz = 0;
  for (const c of cells) { x0 = Math.min(x0, c.x); x1 = Math.max(x1, c.x); y0 = Math.min(y0, c.y); y1 = Math.max(y1, c.y); z0 = Math.min(z0, c.z); z1 = Math.max(z1, c.z); cx += c.x + 0.5; cz += c.z + 0.5; }
  cx /= cells.length; cz /= cells.length;
  const h = y1 - y0 + 1, w = Math.max(x1 - x0, z1 - z0) + 1;
  if (h < W.cfg.topple.minH || h < w * W.cfg.topple.ratio) return null;
  let dx = cx - bx, dz = cz - bz; if (Math.abs(dx) < 0.01 && Math.abs(dz) < 0.01) dz = 1;
  if (Math.abs(dx) >= Math.abs(dz)) return dx > 0 ? { axis: 'z', s: -1, px: x1 + 1, py: y0, pz: cz, h } : { axis: 'z', s: 1, px: x0, py: y0, pz: cz, h };
  return dz > 0 ? { axis: 'x', s: 1, px: cx, py: y0, pz: z1 + 1, h } : { axis: 'x', s: -1, px: cx, py: y0, pz: z0, h };
}
/** Where cell c of falling piece f is now (its centre), turned and dropped. */
export function placeOf(f, c) {
  const x = c.x + 0.5, y = c.y + 0.5, z = c.z + 0.5, T = f.topple;
  if (!T) return [x, y + f.y, z];
  const a = T.s * f.th, co = Math.cos(a), si = Math.sin(a);
  if (T.axis === 'z') { const dx = x - T.px, dy = y - T.py; return [T.px + dx * co - dy * si, T.py + dx * si + dy * co + f.y, z]; }
  const dy = y - T.py, dz = z - T.pz; return [x, T.py + dy * co - dz * si + f.y, T.pz + dy * si + dz * co];
}

function stepFalls(W, dt) {
  for (const f of W.falls) {
    f.t += dt;
    if (f.topple) { // a rod tipping over its end: θ'' = 3g/2h · sin θ, dropping too if it was in the air
      f.thv += (45 / f.topple.h) * Math.sin(f.th + 0.06) * dt; f.th += f.thv * dt;
      if (-f.y < f.drop) { f.vy -= 30 * dt; f.y = Math.max(-f.drop, f.y + f.vy * dt); }
      if (f.th >= W.cfg.topple.landAt || f.t > 3) { f.done = true; land(W, f); }
      continue;
    }
    f.vy -= 30 * dt; f.y += f.vy * dt;
    if (-f.y >= f.drop) { f.done = true; f.y = -f.drop; land(W, f); }
  }
  W.falls = W.falls.filter((f) => !f.done);
}
function land(W, f) {
  let x = 0, y = 0, z = 0; for (const c of f.cells) { const p = placeOf(f, c); x += p[0] - 0.5; y += p[1] - 0.5; z += p[2] - 0.5; }
  const k = f.cells.length || 1;
  const removed = f.cells;
  const mult = (W.fever > 0 ? W.cfg.fever.mult : 1) * W.coinMult;
  const coins = W.demo ? 0 : coinsFor(W.cfg, removed, mult) + (removed.length < f.total ? coinsFor(W.cfg, [{ m: removed[0].m }], mult) * (f.total - removed.length) : 0);
  W.coins += coins; W.smashed += f.total;
  feverAdd(W, f.total);
  W.ev.push({ type: 'land', fall: f, x: x / k + 0.5, y: Math.max(0.5, y / k + 0.5), z: z / k + 0.5, coins, n: f.total, topple: !!f.topple });
  // a landing piece knocks over the bots under and around it
  if (W.bots.length) knockBots(W, x / k + 0.5, 0.8, z / k + 0.5, Math.min(4, 1.2 + Math.sqrt(f.total) * 0.35), W.cfg.bots.knock * 0.8, 'land');
  const at = (c) => { const p = placeOf(f, c); return [p[0], Math.max(0.5, p[1]), p[2]]; };
  for (const c of removed) if (c.m === W.ids.star) { const p = at(c); gotStar(W, p[0], p[1], p[2]); }
  lightFuses(W, removed.filter((c) => c.m === W.ids.keg).map((c) => { const p = at(c); return { x: p[0], y: p[1], z: p[2], m: c.m, k: kindAt(W, c) }; }));
}

/** Starts a hammer swing at cell c (it lands part way through); false while the last swing or its cooldown runs. */
function swingAt(W, c) {
  const h = W.hero; if (h.cool > 0 || h.swingT >= 0) return false;
  h.swingT = 0; h.cool = tool(W, 'hammer').cd; h.swingCell = c ? { x: c.x, y: c.y, z: c.z } : null; h.swingBot = null; h.throwKind = null;
  // started between frames (HIT button, Space, a tap on a robot): step() replaces W.ev, so the event waits in the queue
  (W.stepping ? W.ev : (W.queued = W.queued || [])).push({ type: 'swing' }); return true;
}
/** First person: the player swings at the block under the crosshair (null = a swing at the air). */
export function hitBlock(W, c) { if (W.phase === 'done') return false; return swingAt(W, c); }
/** First person: the player swings at bot i (it flies when the hammer lands); false while the hammer is busy. */
export function swingBot(W, i) { if (W.phase === 'done' || !W.bots[i] || !swingAt(W, null)) return false; W.hero.swingBot = W.bots[i]; return true; }
/** First person: the walking direction in world space, length 0..1 (null or 0 stops). */
export function setMove(W, x, z) { W.hero.move = { x, z }; }

function stepHero(W, dt) {
  const h = W.hero, H = W.cfg.hero, hm = tool(W, 'hammer');
  h.cool -= dt; h.happy = Math.max(0, h.happy - dt); h.bump = Math.max(0, h.bump - dt);
  // the swing: the hammer lands part way through
  if (h.swingT >= 0) {
    const before = h.swingT; h.swingT += dt / hm.cd;
    // the hammer lands on a bot: away from the hero it goes
    // (the bot itself is kept, not its place in the list: robots leave and the list shifts during the swing)
    if (before < SWING_HIT && h.swingT >= SWING_HIT && h.swingBot) { const b = h.swingBot, j = W.bots.indexOf(b); if (j >= 0) { const c = b.pts ? b.pts[1] : [b.x, 1, b.z]; knock(W, j, c[0] - h.x, c[2] - h.z, W.cfg.bots.knock * 0.9, 'hammer'); } h.swingBot = null; }
    if (before < SWING_HIT && h.swingT >= SWING_HIT && h.swingCell) {
      const c = h.swingCell, m = W.g.get(c.x, c.y, c.z);
      if (m && isHard(W, m) && (W.clangs = (W.clangs || 0) + 1) >= W.cfg.hero.superAfter) {
        // no child stays stuck at the vault: after a few bounces the hammer breaks steel once
        W.clangs = 0; blast(W, c.x + 0.5, c.y + 0.5, c.z + 0.5, hm.r + 0.2, true, 'hammer'); W.ev.push({ type: 'super', x: c.x + 0.5, y: c.y + 0.5, z: c.z + 0.5 });
      } else if (m && isHard(W, m)) { W.ev.push({ type: 'clang', x: c.x + 0.5, y: c.y + 0.5, z: c.z + 0.5 }); tooHard(W, c); h.bump = 0.25; }
      else {
        const intro = W.tutorial, target = intro && intro.target;
        if (intro && intro.hits === 0 && c.x === target.x && c.z === target.z && c.y <= 2) {
          // First practice bonk is a harmless wobble; the second bonk breaks the base and lets the real tower physics run.
          intro.hits = 1; W.ev.push({ type: 'tutorialWobble', x: c.x + 0.5, y: c.y + 0.5, z: c.z + 0.5 });
          W.ev.push({ type: 'hit', x: c.x + 0.5, y: c.y + 0.5, z: c.z + 0.5, n: 0, tutorial: true });
        } else {
          const res = blast(W, c.x + 0.5, c.y + 0.5, c.z + 0.5, hm.r, false, 'hammer'); if (res.hard && !res.removed.length) tooHard(W, c); W.ev.push({ type: 'hit', x: c.x + 0.5, y: c.y + 0.5, z: c.z + 0.5, n: res.removed.length });
        }
      }
    }
    if (h.swingT >= 1) h.swingT = -1;
  }
  const swing = (c) => { const ok = swingAt(W, c); if (ok) h.yaw = Math.atan2(c.x + 0.5 - h.x, c.z + 0.5 - h.z); return ok; }; // tap/bot path: face the block
  // first person: the stick or the keys walk the hero directly (sliding along walls); the hammer is aimed by the view
  const mv = h.move;
  if (mv && (mv.x || mv.z)) {
    // walking drops a walk goal, not the aim: a block in reach can be smashed while walking
    h.goal = null;
    const sp = H.speed * Math.min(1.5, Math.hypot(mv.x, mv.z)) * dt, d = Math.hypot(mv.x, mv.z) || 1, ux = mv.x / d, uz = mv.z / d;
    const nx = h.x + ux * sp, nz = h.z + uz * sp, lim = (v, n) => Math.max(-12, Math.min(n + 12, v));
    if (!blockAt(W, nx, h.z, h.y)) h.x = lim(nx, W.g.W);
    if (!blockAt(W, h.x, nz, h.y)) h.z = lim(nz, W.g.D);
    h.moving = true; h.stepT += sp; if (h.stepT > 1.1) { h.stepT = 0; W.ev.push({ type: 'step' }); }
  }
  // the tapped block: smash it once it is in reach (and keep smashing while the finger holds)
  if (h.aim && !W.g.get(h.aim.x, h.aim.y, h.aim.z)) { h.aim = null; if (!h.hold) h.goal = null; }
  if (h.aim && distToCell(W, h.aim) <= H.reach) { h.goal = null; h.moving = !!(mv && (mv.x || mv.z)); if (swing(h.aim) && !h.hold) h.aim = null; } // a tap is one swing, a hold keeps swinging
  else if (h.aim && !h.goal) h.aim = null;
  else if (h.goal) {
    const dx = h.goal.x - h.x, dz = h.goal.z - h.z, d = Math.hypot(dx, dz);
    const near = W.phase !== 'done' && !W.chest.open && Math.hypot(W.chest.x - h.x, W.chest.z - h.z) < 1.0;
    if (d < 0.25 || near) { h.goal = null; h.moving = false; }
    else {
      const sp = Math.min(d, H.speed * dt), ux = dx / d, uz = dz / d;
      h.yaw = Math.atan2(ux, uz);
      const nx = h.x + ux * sp, nz = h.z + uz * sp;
      let b = blockAt(W, nx, nz, h.y);
      if (b && H.step > 0 && b.y === Math.floor(h.y + 0.05) && !blockAt(W, nx, nz, h.y + H.step)) { h.y += H.step; b = null; } // step up (off: the hero stays on the ground and smashes)
      if (!b) { h.x = nx; h.z = nz; h.moving = true; h.stepT += sp; if (h.stepT > 1.1) { h.stepT = 0; W.ev.push({ type: 'step' }); } }
      else {
        h.moving = false;
        // something in the way: smash through it (hard blocks need a tool)
        const m = W.g.get(b.x, b.y, b.z);
        if (isHard(W, m)) { if (swing(b) && !h.hold) h.goal = null; } // one clang, then stop: it needs a tool
        else swing(b);
      }
    }
  } else if (!(mv && (mv.x || mv.z))) h.moving = false;
  // gravity onto whatever is under the feet
  const sy = supportY(W, h.x, h.z, h.y);
  if (h.y > sy) { h.vy -= 30 * dt; h.y = Math.max(sy, h.y + h.vy * dt); } else { h.vy = 0; h.y = sy; }
  // the treasure: walk into the open vault and touch the chest
  if (!W.chest.open && Math.hypot(W.chest.x - h.x, W.chest.z - h.z) < 1.9 && Math.abs(h.y) < 1.2) openChest(W);
}
function tooHard(W, c, quiet) { W.lastHard = { x: c.x, y: c.y, z: c.z, t: W.t }; if (W.hardT > 0) return; W.hardT = quiet ? 1.2 : 2.5; W.ev.push({ type: 'tooHard', x: c.x + 0.5, y: c.y + 0.5, z: c.z + 0.5 }); }
function openChest(W) {
  W.chest.open = true; W.hero.happy = 2.5; W.hero.goal = null; W.hero.aim = null;
  const bonus = W.demo ? 0 : W.cfg.coins.level;
  W.coins += bonus;
  W.ev.push({ type: 'treasure', x: W.chest.x, z: W.chest.z, coins: bonus });
  gotStar(W, W.chest.x, 1.5, W.chest.z, true);
}
/** A star is found (from the chest, a smashed star block or one that fell); the last one starts smash time. */
function gotStar(W, x, y, z, chest = false) {
  W.got++; W.hero.happy = 2;
  W.ev.push({ type: 'star', x, y, z, got: W.got, need: W.need, chest });
  if (W.got >= W.need && W.phase === 'play' && !W.demo) { W.phase = 'fever'; W.fever = W.cfg.fever.dur; W.feverT = 0; for (const k of Object.keys(W.cool)) W.cool[k] = Math.min(W.cool[k], cooldownOf(W.cfg, k, true)); W.ev.push({ type: 'fever' }); }
}

/**
 * Smash time grows with the smashing: every block broken in it adds fever.addPerBlock seconds. The clock (W.fever)
 * never holds more than fever.dur at once, and never more than what is left of fever.maxTotal, so what it shows is
 * always the time really left to a player who stops.
 */
function feverAdd(W, n) {
  if (W.phase !== 'fever' || !(n > 0)) return;
  const F = W.cfg.fever;
  W.fever = Math.max(0, Math.min(F.dur, W.fever + (F.addPerBlock || 0) * n, (F.maxTotal || F.dur) - W.feverT));
}
/**
 * Smash time runs out (an idle player: after fever.dur; nobody: after fever.maxTotal), or ends at once when the
 * building is flat (fever.flatAt of it gone): FLATTENED pays coins.flat or coins.flatShare of the building's coins (logic.js flatBonus). Then the free phase: the level is over.
 */
function stepFever(W, dt) {
  const F = W.cfg.fever;
  W.fever -= dt; W.feverT += dt;
  const flat = F.flatAt > 0 && wreck(W) >= F.flatAt;
  if (!flat && W.fever > 0) return;
  if (flat) { const coins = flatBonus(W.cfg, W.coins, W.coinMult); W.coins += coins; W.flat = true; W.ev.push({ type: 'flat', coins }); }
  W.fever = 0; W.phase = 'free'; W.ev.push({ type: 'clear', flat });
}

/** Advances the world by dt seconds and returns what happened. */
export function step(W, dt) {
  W.ev = W.queued || []; W.queued = []; W.stepping = true;
  W.t += dt; W.hardT = Math.max(0, W.hardT - dt);
  for (const k of Object.keys(W.cool)) W.cool[k] = Math.max(0, W.cool[k] - dt);
  comboTick(W.combo, dt);
  if (W.phase !== 'done') stepHero(W, dt);
  stepShots(W, dt);
  stepFalls(W, dt);
  stepFuses(W, dt);
  stepBots(W, dt);
  if (W.phase === 'fever') stepFever(W, dt);
  W.stepping = false;
  return W.ev;
}

export const wreck = (W) => wreckOf(W.total, W.left);

/**
 * The bot: where a player who wants the treasure would tap next. Walks at the chest; when a hard block stops the
 * hero it throws a bomb at it. Used for the attract mode and for the tests.
 */
export function botTap(W) {
  const h = W.hero;
  if (W.phase === 'fever' || W.phase === 'free') { // smash time and after: bombs at the biggest piece left, else hammer the nearest block
    const t = nearestBlock(W, 9); if (t && (W.cool.bomb || 0) <= 0) return { tool: 'bomb', p: { x: t.x + 0.5, y: t.y + 0.5, z: t.z + 0.5 } };
    return t ? { tool: 'hammer', t: { type: 'block', ...t, nx: 0, ny: 0, nz: 1 } } : null;
  }
  // the hammer just bounced off steel: bomb that block
  const lh = W.lastHard;
  if (lh && W.t - lh.t < 1.5 && W.g.get(lh.x, lh.y, lh.z) && (W.cool.bomb || 0) <= 0) return { tool: 'bomb', p: { x: lh.x + 0.5, y: lh.y + 0.5, z: lh.z + 0.5 } };
  // the stars still in the building: a high one gets a bomb, the chest and low ones the hammer
  const left = W.starCells.filter((c) => W.g.get(c.x, c.y, c.z) === W.ids.star);
  const hi = left.find((c) => c.y > 3);
  if (hi && (W.cool.bomb || 0) <= 0) return { tool: 'bomb', p: { x: hi.x + 0.5, y: hi.y + 0.5, z: hi.z + 0.5 } };
  const lo = left.find((c) => c.y <= 3);
  if (lo && W.chest.open) return { tool: 'hammer', t: { type: 'block', ...lo, nx: 0, ny: 0, nz: 1 } };
    // a hard block right in front: bomb it
  const dx = W.chest.x - h.x, dz = W.chest.z - h.z, d = Math.hypot(dx, dz) || 1;
  const ahead = blockAt(W, h.x + dx / d * 0.9, h.z + dz / d * 0.9, h.y);
  if (ahead && isHard(W, W.g.get(ahead.x, ahead.y, ahead.z)) && (W.cool.bomb || 0) <= 0) return { tool: 'bomb', p: { x: ahead.x + 0.5, y: ahead.y + 0.5, z: ahead.z + 0.5 } };
  return { tool: 'hammer', t: { type: 'chest' } };
}
function nearestBlock(W, R) {
  const h = W.hero; let best = null, bd = Infinity;
  for (let y = 0; y < 6; y++) for (let z = Math.floor(h.z - R); z <= h.z + R; z++) for (let x = Math.floor(h.x - R); x <= h.x + R; x++) {
    if (!W.g.get(x, y, z)) continue; const d = Math.hypot(x + 0.5 - h.x, y - 1, z + 0.5 - h.z); if (d < bd) { bd = d; best = { x, y, z }; }
  }
  return best;
}
