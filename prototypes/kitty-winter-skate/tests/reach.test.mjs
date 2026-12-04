// Reachability: every quest and goal spot can be reached by a player. Ground cells are flood-filled from the spawn
// with the real ground sampler (step up to an ollie's 2 m, drop anywhere, all zones unlocked); spots higher up count
// when a real physics run (step) over a ramp or bowl, at three speeds, with and without boost and an ollie at the lip,
// passes within the game's own pickup radius, or when they sit on a rail whose end is reachable (a grind rides it).
import test from 'node:test';
import assert from 'node:assert/strict';
const P = await import('../kws-physics.js'), C = await import('../kws-config.js');
const W = P.makeWorld(); W.locked = {};
const CLIMB = 2.0, STEP = 0.5, N = Math.round(C.BOUNDS * 2 / STEP) + 1, idx = (x) => Math.round((x + C.BOUNDS) / STEP);
const best = new Float32Array(N * N).fill(-1e9), g = {}, q = [];
const push = (i, j, y) => { const k = i * N + j; if (y <= best[k] + 0.05) return; best[k] = y; q.push([i, j, y]); };
// best[] keeps the highest standing height reached per cell; a lower path is still explored when higher was not
const seen = new Set();
const sx = idx(C.SPAWN.x), sz = idx(C.SPAWN.z); q.push([sx, sz, P.sampleGround(W, C.SPAWN.x, C.SPAWN.z, 0, g).y]);
const ys = new Map(); // cell -> set of heights
while (q.length) { const [i, j, y] = q.pop(); const key = i * N + j, hk = key * 64 + Math.round(y * 2); if (seen.has(hk)) continue; seen.add(hk);
  if (!ys.has(key)) ys.set(key, []); ys.get(key).push(y);
  for (const [di, dj] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]]) { const ni = i + di, nj = j + dj; if (ni < 0 || nj < 0 || ni >= N || nj >= N) continue;
    const x = ni * STEP - C.BOUNDS, z = nj * STEP - C.BOUNDS; const s = P.sampleGround(W, x, z, y, g, CLIMB); if (seen.has((ni * N + nj) * 64 + Math.round(s.y * 2))) continue; q.push([ni, nj, s.y]); } }
const reach = (t, r = 1.5, up = CLIMB + 1.0) => { let bestY = -1e9; for (let i = idx(t.x - r); i <= idx(t.x + r); i++) for (let j = idx(t.z - r); j <= idx(t.z + r); j++) { const a = ys.get(i * N + j); if (a) bestY = Math.max(bestY, ...a); }
  return { ok: bestY > -1e8 && (t.y == null || bestY + up >= t.y), top: +bestY.toFixed(2) }; };
const T = [];
C.LETTERS.forEach((t) => T.push(['letter ' + t.l, t])); C.BAGS.forEach((t, i) => T.push(['bag ' + i, t])); C.GATES.forEach((t, i) => T.push(['gate ' + i, t]));
T.push(['cocoa pick', C.COCOA.pick], ['cocoa drop', C.COCOA.drop], ['vault', C.VAULT_POS], ['ball', C.SOCCER.ball]); C.UNLOCK_PADS.forEach((t) => T.push(['unlock ' + t.zone, t])); C.TURBO_PADS.forEach((t, i) => T.push(['turbo ' + i, t]));
C.RAILS.forEach((r) => { const a = r.pts[0], b = r.pts[r.pts.length - 1]; T.push(['rail ' + r.id + ' start', { x: a[0], y: a[1], z: a[2] }], ['rail ' + r.id + ' end', { x: b[0], y: b[1], z: b[2] }]); });
C.coinSpots().forEach((t, i) => T.push(['coin ' + i, t])); T.push(['ring (launch)', C.RING]);
// ---- launches: ride every ramp at full speed (with/without boost, with/without an ollie at the lip), record the path
const Q = await import('../kws-quests.js');
const cfg = C.mergeCfg(C.DEFAULT_CFG, {}), mods = Q.playerMods(Q.createState(0)), path = [];
for (const s of W.surfs) {
  let ax, az, dx, dz, L;
  if (s.type === 'ramp') { dx = s.dx; dz = s.dz; ax = s.x0; az = s.z0; L = s.L; }
  else if (s.type !== 'dish') continue;
  for (const axis of s.type === 'dish' ? [0, 1] : [0]) for (const spf of [0.45, 0.7, 1]) {
  if (s.type === 'dish') { dx = axis ? 0 : 1; dz = axis ? 1 : 0; ax = s.x - s.r * dx; az = s.z - s.r * dz; L = 2 * s.r; }
  for (const lat of [-0.3, 0, 0.3]) for (const boost of [false, true]) for (const ol of [false, true]) for (const back of [false, true]) {
    const ddx = back ? -dx : dx, ddz = back ? -dz : dz, w = (s.w || 6) * lat;
    let run = 16, bx, bz; do { bx = (back ? ax + dx * L : ax) - ddx * run + (-dz) * w; bz = (back ? az + dz * L : az) - ddz * run + dx * w; run -= 1; } while (run > 3 && (Math.abs(bx) > C.BOUNDS - 1 || Math.abs(bz) > C.BOUNDS - 1));
    const sk = P.createSkater({ x: bx, y: 0, z: bz, yaw: Math.atan2(ddx, ddz) });
    sk.y = P.sampleGround(W, bx, bz, 2, g).y; sk.speed = (boost ? cfg.skate.boostSpeed : cfg.skate.maxSpeed) * spf; sk.boost = boost ? 1 : 0;
    let air = 0;
    for (let i = 0; i < 60 * 5; i++) {
      const lip = sk.mode === 'GROUND' && sk.surf === s && Math.hypot(sk.gx, sk.gz) > 0.3;
      P.step(W, sk, { dx: ddx, dz: ddz, mag: 1, back: false, jump: ol && lip, grind: false, grindHeld: false, boost: boost && i === 0 }, cfg, mods, 1 / 60); sk.events.length = 0;
      path.push([sk.x, sk.y + 0.8, sk.z]); if (sk.mode === 'AIR') air++; else if (air > 30) break;
    }
  }
  }
}
// rails: a grind reaches every point of a rail whose start or end is reachable
const railPts = []; for (const r of C.RAILS) { const a = r.pts[0], b = r.pts[r.pts.length - 1]; if (reach({ x: a[0], y: a[1], z: a[2] }).ok || reach({ x: b[0], y: b[1], z: b[2] }).ok) for (let k = 0; k + 1 < r.pts.length; k++) for (let t = 0; t <= 1; t += 0.02) { const p = r.pts[k], q2 = r.pts[k + 1]; railPts.push([p[0] + (q2[0] - p[0]) * t, p[1] + (q2[1] - p[1]) * t + 0.6, p[2] + (q2[2] - p[2]) * t]); } }
const near = (t, pts, R) => pts.some((p) => Math.hypot(p[0] - t.x, (t.y ?? p[1]) - p[1], p[2] - t.z) < R);
const radius = (n, t) => n.startsWith('letter') ? 2 : n.startsWith('bag') ? 1.8 : n.startsWith('coin') ? 1.4 : n.startsWith('ring') ? t.r : 1.6;
const missing = T.filter(([n, t]) => !reach(t).ok && !near(t, path, radius(n, t)) && !near(t, railPts, radius(n, t))).map(([n]) => n);
test('every letter, bag, gate, pad, rail, coin and the aurora ring is reachable from the spawn', () => {
  assert.ok(T.length >= 88, 'all targets listed');
  assert.deepEqual(missing, []);
});
