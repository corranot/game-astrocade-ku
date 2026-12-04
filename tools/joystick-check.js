#!/usr/bin/env node
// 1:1 joystick gate (Larisha, 3 Dec 2026; CLAUDE.md "Joystick 1:1"): the direction the thumb drags on the screen
// must be the direction the hero travels ON THE SCREEN, at every angle, after the camera turns too.
// No game code is touched: tools/gates/common.js captures the three.js scene and the camera of each main render.
// Steps, all with REAL CDP touch at 360x780:
//  1. find the hero: drag right, then left; the hero is the scene object (depth <= 4) that was still while idle and
//     moved one way, then back the opposite way (cos < -0.5, similar distance), shallowest of equals. This does not
//     assume the mapping is right, so a mirrored stick is still found and fails. If nothing reverses (steer-and-carve
//     controls under a chase camera), the drawn group that moves most under both drags is taken and flagged.
//  2. for 16 thumb angles (each followed by a closed-loop return to the first angle's start spot): press at the stick point,
//     slide out to the radius, hold 2.6 s (software GL runs ~10-20 FPS; games clamp dt, so game time lags wall
//     time and a turn-to-face vehicle needs the long hold); read the first settled window (3 steps within 3 deg) of the hero's world steps, project each at the hero's
//     own spot through the camera AS IT WAS AT THAT MOMENT (measured while the thumb is still down, ~every 150 ms), and compare
//     the on-screen travel angle with the thumb angle. A chase camera travels with a fast hero (Kitty: ~20 m per hold), so
//     projecting early steps through the end-of-hold camera saw them from another distance and pitch and bent diagonals
//     10-20 deg on games that are right frame by frame (Kitty, Reel, 3 Dec 2026).
//     Also logged: the same move against the camera's ground basis (yaw only), which hides perspective
//     foreshortening; the gate is the on-screen angle, as the player sees it.
//  3. turn the camera (the plan's "cam" drag, else 1.2 s down then 1.2 s up so a chase camera swings),
//     then 8 more angles.
// Rows short of 65% of the free run (75th percentile) in BOTH screen and world travel AND off the bar are 'obstructed' (a wall slide);
// every row not measured (obstructed, no travel) is retried once from the start spot.
// FAIL: 2 or more measured angles > MAX_DEG (5) off (one is allowed as a bump), with at least 6 measured; NOT ASSESSED: no hero found or < 75% of angles measurable (walls).
// Timing (how fast the direction settles) is logged only: software GL frame times are not a phone's.
// Usage: node tools/joystick-check.js <gameDir> [--json]   plan: tools/gates/plans/<game>.json (start, stick, radius, cam)
const path = require('path'), fs = require('fs');
const { open, startFlow, outDir } = require('./gates/common');
const MAX_DEG = 5, HOLD = +process.env.HOLD || 2600; // hold long enough that slow software-GL frames still reach the steady direction
const frames = [];

const SNAP = () => { // world positions of candidate objects, keyed by uuid
  const T = window.__gates, S = T.scene, out = {}; if (!S) return out; S.updateMatrixWorld(true);
  const v = new (T.cam.position.constructor)();
  // only objects that draw something (a visible mesh in their subtree): an empty helper (a camera target) is not the hero
  const draws = (o) => { let n = 0; o.traverseVisible((c) => { if (c.isMesh || c.isSkinnedMesh || c.isPoints || c.isSprite) n++; }); return n; };
  const walk = (o, d) => { if (d > 0 && !o.isCamera && !o.isLight && o.visible) { const n = draws(o); if (n) { o.getWorldPosition(v); out[o.uuid] = [v.x, v.y, v.z, d, n]; } } if (d < 4) for (const c of o.children) walk(c, d + 1); };
  walk(S, 0); T.cam.getWorldPosition(v); out.__cam = [v.x, v.y, v.z, 9, 0]; return out; // __cam: first-person games move the camera itself
};
const POS = (uuid) => { const T = window.__gates, o = uuid === '__cam' ? T.cam : T.scene && T.scene.getObjectByProperty('uuid', uuid); if (!o) return null; o.updateWorldMatrix(true, false); const v = new (T.cam.position.constructor)(); o.getWorldPosition(v); return [v.x, v.y, v.z]; };
// screen angle (y down) of the move a->b seen through the current camera, and the yaw-basis angle
const MEASURE = ([a, b]) => {
  const T = window.__gates, c = T.cam, V = c.position.constructor, cv = T.renderer.domElement.getBoundingClientRect(); c.updateMatrixWorld(true);
  const pr = (p) => { const v = new V(p[0], p[1], p[2]).project(c); return [cv.left + (v.x + 1) / 2 * cv.width, cv.top + (1 - v.y) / 2 * cv.height]; };
  const A = pr(a), B = pr(b), sx = B[0] - A[0], sy = B[1] - A[1];
  const f = new V(); c.getWorldDirection(f); const fl = Math.hypot(f.x, f.z) || 1, fx = f.x / fl, fz = f.z / fl, rx = -fz, rz = fx; // camera ground forward and right
  const dx = b[0] - a[0], dz = b[2] - a[2];
  return { px: Math.hypot(sx, sy), scr: Math.atan2(sy, sx), yaw: Math.atan2(-(dx * fx + dz * fz), dx * rx + dz * rz), world: Math.hypot(dx, dz) };
};
const wrap = (a) => { const d = Math.atan2(Math.sin(a), Math.cos(a)) * 180 / Math.PI; return Math.round(d * 10) / 10; };

async function run(dir) {
  const A = await open(dir), plan = A.plan, name = A.name, out = outDir('joystick', name), rep = { game: name, gate: 'joystick-1to1', maxDeg: MAX_DEG, rows: [] };
  try {
    await startFlow(A);
    const [sx, sy] = plan.stick || [90, 620], R = plan.radius || 60;
    const hold = async (th, ms, sample) => { // press, slide out, hold; sample(t) callbacks at given times
      await A.down(sx, sy); for (let i = 1; i <= 4; i++) { await A.move(sx + Math.cos(th) * R * i / 4, sy + Math.sin(th) * R * i / 4); await A.wait(30); }
      const t0 = Date.now(), got = {}; let k = 0;
      while (Date.now() - t0 < ms) { await A.move(sx + Math.cos(th) * R + (k++ % 2), sy + Math.sin(th) * R); const t = Date.now() - t0; for (const s of sample || []) if (!got[s.at] && t >= s.at) got[s.at] = await s.fn(); await A.wait(60); }
      for (const s of sample || []) if (!got[s.at]) got[s.at] = await s.fn();
      await A.up(sx + Math.cos(th) * R, sy + Math.sin(th) * R); return got; };
    // 1. find the hero
    const s0 = await A.ev(SNAP); await A.wait(900); const s1 = await A.ev(SNAP);
    const r = await hold(0, 1100, [{ at: 250, fn: () => A.ev(SNAP) }, { at: 1050, fn: () => A.ev(SNAP) }]); await A.wait(900);
    const l = await hold(Math.PI, 1100, [{ at: 250, fn: () => A.ev(SNAP) }, { at: 1050, fn: () => A.ev(SNAP) }]); await A.wait(900);
    const d = (a, b, k) => (a[k] && b[k] ? Math.hypot(b[k][0] - a[k][0], b[k][2] - a[k][2]) : 0);
    let best = null;
    for (const k of Object.keys(r[1050]).sort((a, b) => (a === '__cam') - (b === '__cam'))) {
      if (k === '__cam' && best) break; // the camera counts only when no drawn object follows the stick
      const v = (a, b) => (a[k] && b[k] ? [b[k][0] - a[k][0], b[k][1] - a[k][1], b[k][2] - a[k][2]] : null), R1 = v(r[250], r[1050]), L1 = v(l[250], l[1050]);
      if (!R1 || !L1) continue; const mr = Math.hypot(...R1), ml = Math.hypot(...L1), idle = d(s0, s1, k);
      // a hand, tool or HUD prop parented to the camera moves exactly with it: that is first person, not a hero
      const CR = k === '__cam' ? null : v.call(null, r[250], r[1050]) && [r[1050].__cam[0] - r[250].__cam[0], r[1050].__cam[1] - r[250].__cam[1], r[1050].__cam[2] - r[250].__cam[2]];
      const CL = k === '__cam' ? null : [l[1050].__cam[0] - l[250].__cam[0], l[1050].__cam[1] - l[250].__cam[1], l[1050].__cam[2] - l[250].__cam[2]];
      // ground plane only: a blob shadow or body under a first-person camera follows it in x/z while the camera bobs in y
      // only near the lens (< 2.5 world units): a tight follow camera also moves with its hero, but keeps it at a distance
      const camGap = CR ? Math.hypot(r[1050][k][0] - r[1050].__cam[0], r[1050][k][1] - r[1050].__cam[1], r[1050][k][2] - r[1050].__cam[2]) : 99;
      if (CR && camGap < 2.5) continue; // within 2.5 units of the lens: a held tool, a body or a blob under a first-person camera, never a third-person hero
      // over 30 units away: a sky dome, snowfall volume or backdrop riding with the camera, not a hero the player steers
      // (follow cameras sit about 5-25 units from their hero: Kitty 9.8, Reel 14.5, Mow 12.5)
      if (CR && camGap > 30) continue;
      if (mr < 0.25 || ml < 0.25 || mr > 40 || ml > 40) continue; // a hero the stick drives covers at least 0.25 units in 0.8 s // (a first-person camera: travel only, the look is not moved by the stick)
      if (idle > 0.1 * Math.min(mr, ml)) continue; // moves on its own (a rival, a pet, a bobbing prop): not the hero
      const cos = (R1[0] * L1[0] + R1[1] * L1[1] + R1[2] * L1[2]) / (mr * ml); // the hero goes one way, then the opposite way
      if (cos > -0.5 || Math.max(mr, ml) / Math.min(mr, ml) > 3) continue;
      const score = Math.min(mr, ml) * -cos - 3 * idle, dep = r[1050][k][3], n = r[1050][k][4];
      // among near-equal movers, the biggest drawn group (the whole hero, not a part or a particle), then the shallowest
      if (!best || score > best.score * 1.15 || (score > best.score * 0.85 && (n > best.n || (n === best.n && dep < best.dep)))) best = { k, score, dep, n, idle, mv: mr, mv2: ml, camGap };
    }
    if (!best) { // nothing reverses with the thumb (a steer-and-carve control): take the drawn group that moves most under both drags
      for (const k of Object.keys(r[1050])) { if (k === '__cam' || !r[250][k] || !l[250][k] || !l[1050][k]) continue;
        const mr = d(r[250], r[1050], k), ml = d(l[250], l[1050], k), idle = d(s0, s1, k), n = r[1050][k][4], score = Math.min(mr, ml) - 3 * idle;
        const cg = Math.hypot(r[1050][k][0] - r[1050].__cam[0], r[1050][k][1] - r[1050].__cam[1], r[1050][k][2] - r[1050].__cam[2]);
        if (cg < 2.5 || cg > 30 || Math.min(mr, ml) < 0.5 || Math.max(mr, ml) > 40 || idle > 0.1 * Math.min(mr, ml)) continue;
        if (!best || score > best.score * 1.15 || (score > best.score * 0.85 && n > best.n)) best = { k, score, dep: r[1050][k][3], n, idle, mv: mr, mv2: ml, noReverse: true, camGap: cg }; }
    }
    if (!best || best.score <= 0) { rep.verdict = 'NOT ASSESSED'; rep.why = 'no scene object follows the stick (check plan.stick / start flow)'; await A.shot(path.join(out, 'joystick-no-hero.jpg')); return rep; }
    const fp = best.k === '__cam'; rep.hero = { what: fp ? 'first-person camera (gate on the ground-yaw angle: thumb up = forward)' : await A.ev((u) => { const o = window.__gates.scene.getObjectByProperty('uuid', u); return o && (o.name || o.type) + ' children:' + o.children.length; }, best.k), depth: best.dep, meshes: best.n, idleMove: +best.idle.toFixed(3), moveRight: +best.mv.toFixed(2), moveLeft: +best.mv2.toFixed(2), reversesWithThumb: !best.noReverse, camGap: best.camGap != null ? +(+best.camGap).toFixed(2) : null };
    // re-centre (Sunset Carnival, 3 Dec 2026): back-to-back 2.6 s holds walk the hero ~5 m per angle, so later angles
    // started against rails and posts and read wall slides as direction error. After each angle, steer back to the
    // spot the first angle started from: short holds toward it along the camera's ground basis, re-aimed each step,
    // with a pause for momentum (ice, carts) to settle. Closed loop, so it works whatever the stick mapping.
    let spawn = null; const speed = Math.max(best.mv, best.mv2) / 0.8;
    const home = async () => { if (!spawn) return;
      for (let i = 0; i < 6; i++) { const q = await A.ev(POS, best.k); if (!q) return;
        const gap = Math.hypot(spawn[0] - q[0], spawn[2] - q[2]); if (gap < Math.max(0.3, speed * 0.08)) break;
        const m = await A.ev(MEASURE, [q, [spawn[0], q[1], spawn[2]]]); await hold(m.yaw, Math.max(150, Math.min(HOLD, gap / speed * 1000 * (i ? 0.7 : 1)))); await A.wait(450); } };
    const angle = async (th, phase) => {
      const q0 = spawn && await A.ev(POS, best.k), startGap = q0 ? +Math.hypot(spawn[0] - q0[0], spawn[2] - q0[2]).toFixed(2) : null; // logged: how far from the start spot this angle began
      // position reads every ~150 ms through the hold; each step's direction is projected at the hero's own spot (local
      // screen Jacobian, a 0.05-unit step, like tools/mow-direction-test.js), so camera follow lag and perspective drift
      // do not count as error. The reading is the FIRST settled window: three steps in a row whose directions agree
      // within 3 deg (a turn-to-face vehicle is still turning before it). Taking the first one keeps a later wall slide
      // out of the reading on small decks (Sunset Carnival: the back rail is 3.5 u from spawn, a hold walks ~7 u).
      // No settled window: the last three steps, as before.
      const at = []; for (let t = 300; t <= HOLD - 140; t += 150) at.push(t);
      // each sample measures the step since the previous one right away, through the live camera: direction by the local
      // screen Jacobian at the hero (a 0.05-unit step), screen travel by the chord; ground travel only (a hop is not a direction)
      let last = null;
      const g = await hold(th, HOLD, at.map((t) => ({ at: t, fn: async () => {
        const q = await A.ev(POS, best.k), fr = await A.ev(() => window.__gates.frames.length); let m = null;
        if (q && last) { const d = [q[0] - last[0], q[2] - last[2]], L = Math.hypot(d[0], d[1]);
          if (L < 1e-4) m = { L: 0 }; else { const k = 0.05 / L, dm = await A.ev(MEASURE, [q, [q[0] + d[0] * k, q[1], q[2] + d[1] * k]]), cm = await A.ev(MEASURE, [last, [q[0], last[1], q[2]]]); m = { scr: dm.scr, yaw: dm.yaw, L, px: cm.px }; } }
        last = q; return [q, fr, m]; } })));
      const p = at.map((t) => g[t][0]); if (p.some((x) => !x)) { await home(); return { deg: Math.round(th * 180 / Math.PI), phase, measured: false, why: 'hero gone' }; }
      const st = []; // [screenErr, yawErr, worldLen, screenPx] per step, null when the hero did not move
      for (let i = 0; i + 1 < p.length; i++) { const m = g[at[i + 1]][2]; st.push(m && m.L ? [wrap(m.scr - th), wrap(m.yaw - th), m.L, m.px] : null); }
      const gi = fp ? 1 : 0, spread = (w) => { const v = w.map((x) => x[gi]); return Math.max(...v.map((x) => Math.abs(wrap((x - v[0]) * Math.PI / 180)))); };
      let w0 = -1; for (let i = 0; i + 3 <= st.length; i++) { const w = st.slice(i, i + 3); if (w.every(Boolean) && spread(w) <= 3) { w0 = i; break; } }
      const settled = w0 >= 0; if (!settled) w0 = Math.max(0, st.length - 3);
      const win = st.slice(w0, w0 + 3), steps = win.filter(Boolean);
      frames.push(g[at[Math.min(at.length - 1, w0 + 3)]][1] - g[at[w0]][1]);
      const world = win.reduce((s2, x) => s2 + (x ? x[2] : 0), 0), px = win.reduce((s2, x) => s2 + (x ? x[3] : 0), 0), ms = at[Math.min(at.length - 1, w0 + 3)];
      await A.wait(300); await home(); // every angle starts from the same spot, so drift never turns a later angle into a wall slide
      // first person: px is the camera projecting its own position, meaningless; world travel decides
      if (steps.length < 2 || (!fp && px < 4) || world < 0.05) return { deg: Math.round(th * 180 / Math.PI), phase, measured: false, why: 'no travel (wall or stop)', px: Math.round(px) };
      const med = (i) => steps.map((x) => x[i]).sort((x, y) => Math.abs(x) - Math.abs(y))[steps.length >> 1];
      return { deg: Math.round(th * 180 / Math.PI), phase, measured: true, screenErr: med(0), yawErr: med(1), px: Math.round(px), world: +world.toFixed(2), settledBy: settled ? ms : null, startGap };
    };
    const order = []; for (let i = 0; i < 8; i++) order.push(i * Math.PI / 8 * 2 / 2, i * Math.PI / 8 + Math.PI); // 0,180,22.5,202.5,...
    spawn = await A.ev(POS, best.k);
    for (const th of order) rep.rows.push(await angle(th, 'start'));
    await A.shot(path.join(out, 'joystick-play.jpg'));
    if (plan.cam) { const [x, y, dx, dy] = plan.cam; await A.down(x, y); for (let i = 1; i <= 10; i++) { await A.move(x + dx * i / 10, y + dy * i / 10); await A.wait(40); } await A.up(x + dx, y + dy); await A.wait(600); }
    else { await hold(Math.PI / 2, 1200); await hold(-Math.PI / 2, 1200); } // a chase camera swings; out and back keeps the hero off the walls
    for (const th of [0, Math.PI, Math.PI / 2, -Math.PI / 2, Math.PI / 4, -3 * Math.PI / 4, 3 * Math.PI / 4, -Math.PI / 4]) rep.rows.push(await angle(th, 'after camera turn'));
    await A.shot(path.join(out, 'joystick-after-turn.jpg'));
    // a wall slide cuts both screen and world travel; depth alone cuts only pixels (moving away from a chase camera)
    // and a speed ramp alone only world travel, so an angle counts as obstructed only when both fall short
    const p75 = (f) => { const v = rep.rows.filter((x) => x.measured && x[f] != null).map((x) => x[f]).sort((a, b) => a - b); return v[Math.floor(v.length * 0.75)] || 0; };
    const freePx = p75('px'), freeW = p75('world'), dist = (x) => x.world, free = freeW; // first person: world travel (the camera's own projection is meaningless)
    // a short row whose direction still reads within the bar is measured (a slide that keeps the thumb's direction is
    // still 1:1); only a short row that is also off the bar is a wall slide. Every row not measured gets one retry from
    // the start spot, so a wall or a stop on the first try never leaves an angle unassessed (3 Dec 2026)
    const fr = plan.freeRunMin || 0.65, short = (x) => (fp || x.px < freePx * fr) && (x.world == null || x.world < freeW * fr);
    const slide = (x) => { if (x.measured && short(x) && Math.abs(fp ? x.yawErr : x.screenErr) > MAX_DEG) Object.assign(x, { measured: false, why: `obstructed: ${x.px} px / ${x.world} u vs ${freePx} px / ${freeW} u free run` }); return x; };
    rep.rows.forEach(slide);
    for (let i = 0; i < rep.rows.length; i++) { const x = rep.rows[i]; if (x.measured) continue;
      await home(); const y = slide(await angle(x.deg * Math.PI / 180, x.phase)); y.retryOf = x.why; rep.rows[i] = y; }
    if (fp) for (const x of rep.rows) if (x.measured) { x.thirdPersonScreenErr = x.screenErr; x.screenErr = x.yawErr; }
    const ok = rep.rows.filter((x) => x.measured), worst = ok.reduce((m, x) => Math.max(m, Math.abs(x.screenErr)), 0), over = ok.filter((x) => Math.abs(x.screenErr) > MAX_DEG);
    rep.measured = `${ok.length}/${rep.rows.length}`; rep.framesPerWindow = frames.slice().sort((a, b) => a - b)[frames.length >> 1]; rep.maxScreenErrDeg = worst; rep.maxYawErrDeg = ok.reduce((m, x) => Math.max(m, Math.abs(x.yawErr)), 0);
    rep.verdict = ok.length >= 6 && over.length >= 2 ? 'FAIL' : ok.length < rep.rows.length * 0.75 ? 'NOT ASSESSED' : over.length >= 2 ? 'FAIL' : 'PASS'; rep.anglesOver = over.length;
    if (rep.verdict === 'FAIL') rep.why = `${over.length} of ${ok.length} angles off by > ${MAX_DEG} deg (worst ${worst})` + (rep.maxYawErrDeg <= MAX_DEG ? ' (ground-yaw mapping is right: perspective foreshortening, map the stick through the camera projection)' : '');
    if (rep.verdict === 'NOT ASSESSED') rep.why = 'hero blocked at too many angles';
  } catch (e) { rep.verdict = 'NOT ASSESSED'; rep.why = 'harness: ' + String(e.message).slice(0, 200); }
  finally { rep.errors = [...new Set(A.errs.concat(await A.ev(() => window.__errs).catch(() => [])))].slice(0, 5); await A.close(); }
  return rep;
}
module.exports = { run };
if (require.main === module) run(process.argv[2]).then((r) => { console.log(JSON.stringify(r, null, process.argv.includes('--json') ? 0 : 1)); fs.writeFileSync(path.join(outDir('joystick', r.game), 'joystick.json'), JSON.stringify(r, null, 1)); });
