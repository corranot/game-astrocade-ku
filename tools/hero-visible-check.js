#!/usr/bin/env node
// Hero-visible + no-clip + comfort gate (Larisha, 4 Dec 2026: "kitty gak nembus objek & karakter selalu keliatan di
// layar pemain, tanpa terhalang benda apapun & tanpa bikin pemain pusing"). No game code is touched.
// With REAL CDP touch at 360x780 the hero is steered by the stick (1:1, camera relative) to each plan target (a prop:
// lamp, tree, bench, rock...) and pushed into it for pushMs. Every tick (~150 ms):
//  - visible: three small renders of the game's own scene and camera (hero only, full, full without the hero); a hero
//    pixel counts when hiding the hero changes it, so shader dissolves and real occluders are both judged by what the
//    player would see. A frame is visible when >= 30% of the hero's silhouette shows. PASS needs >= 98% of frames.
//  - no clip (only while the plan's `pen` expression is true, default: always): 16 horizontal rays at 0.5 and 1.0 m
//    above the hero's feet against the scene (minus the hero, the plan's `ignore` objects, points, sprites, lines and
//    see-through materials); a near-vertical surface (|normal.y| < 0.6) closer than 0.2 m, or 90% of the rays meeting
//    a side within 1.2 m (the hero inside a prop), is a penetration. PASS needs zero.
//  - comfort: camera roll < 0.5 deg, field of view never more than 6 deg wider than at the start.
// Plan (tools/gates/plans/<game>.json): "stick", "radius", "hero" (expr -> [x,y,z] feet) and
//   "visible": { "heroObj": "<expr -> Object3D>", "ignore": "<expr -> Object3D[]>", "pen": "<expr -> bool>",
//                "visit": [[x, z], [x, z, 0], ...], "pushMs": 1600, "reach": 3.5 }   ([x, z, 0] = a waypoint around a
//   ramp or wall: steered to within 2 m, no push, no shot)
// Usage: node tools/hero-visible-check.js <gameDir>   (N/A in tools/feel-gates.js when the plan has no visible.visit)
const path = require('path'), fs = require('fs');
const { open, startFlow, outDir } = require('./gates/common');

const SAMPLE = new Function('cfg', `
  const T = window.THREE, G = window.__gates, cam = G.cam, scene = G.scene, r = G.renderer; if (!T || !cam || !scene || !r) return null;
  const hero = (0, eval)(cfg.heroObj), feet = (0, eval)(cfg.hero); if (!hero || !feet) return null;
  const W = 120, H = 260, S = G.hv || (G.hv = { rt: new T.WebGLRenderTarget(W, H), a: new Uint8Array(W * H * 4), b: new Uint8Array(W * H * 4), c: new Uint8Array(W * H * 4), ray: new T.Raycaster() });
  const shot = (buf) => { r.setRenderTarget(S.rt); r.clear(); r.render(scene, cam); r.readRenderTargetPixels(S.rt, 0, 0, W, H, buf); };
  const prevT = r.getRenderTarget(), cc = r.getClearColor(new T.Color()), ca = r.getClearAlpha(), bg = scene.background, lay = cam.layers.mask;
  // hero-only mask: the hero on layer 30, the camera on 30 alone, transparent clear
  hero.traverse((o) => o.layers.enable(30)); cam.layers.set(30); scene.background = null; r.setClearColor(0, 0); shot(S.a);
  cam.layers.mask = lay; scene.background = bg; r.setClearColor(cc, ca); hero.traverse((o) => o.layers.disable(30));
  shot(S.b); hero.visible = false; shot(S.c); hero.visible = true; r.setRenderTarget(prevT);
  let area = 0, seen = 0;
  for (let i = 0; i < W * H * 4; i += 4) if (S.a[i + 3] > 0) { area++; if (Math.abs(S.b[i] - S.c[i]) + Math.abs(S.b[i + 1] - S.c[i + 1]) + Math.abs(S.b[i + 2] - S.c[i + 2]) > 6) seen++; }
  // comfort
  const right = new T.Vector3(1, 0, 0).applyQuaternion(cam.quaternion), roll = Math.asin(Math.max(-1, Math.min(1, right.y))) * 180 / Math.PI;
  // no clip
  let pen = null; const doPen = cfg.pen ? !!(0, eval)(cfg.pen) : true;
  if (doPen) {
    const ign = new Set(); hero.traverse((o) => ign.add(o)); if (cfg.ignore) for (const o of (0, eval)(cfg.ignore) || []) if (o) o.traverse((x) => ign.add(x));
    const objs = []; scene.traverse((o) => { if (!o.isMesh || ign.has(o) || !o.visible) return; let v = o; while (v) { if (!v.visible) return; v = v.parent; }
      const m = o.material; if (!m || Array.isArray(m) || m.transparent && m.opacity < 0.9 || m.depthWrite === false || m.colorWrite === false) return; objs.push(o); });
    const ray = S.ray, n = new T.Vector3(); let near = 9, hits = 0, tot = 0; // hits: rays that meet a side within 1.2 m
    for (const h of [0.5, 1.0]) for (let k = 0; k < 16; k++) {
      const a = k / 16 * Math.PI * 2; ray.set(new T.Vector3(feet[0], feet[1] + h, feet[2]), new T.Vector3(Math.sin(a), 0, Math.cos(a))); ray.far = 1.2; tot++;
      const xs = ray.intersectObjects(objs, false); let hit = false;
      for (const x of xs) { if (!x.face) continue; n.copy(x.face.normal).transformDirection(x.object.matrixWorld); if (Math.abs(n.y) >= 0.6) continue; hit = true; near = Math.min(near, x.distance); break; }
      if (hit) hits++;
    }
    pen = { near, hits, tot };
  }
  return { area, seen, roll, fov: cam.fov, cam: [cam.position.x, cam.position.y, cam.position.z], feet, pen };`);

async function run(dir) {
  const A = await open(dir), cfg = Object.assign({ pushMs: 1600, reach: 3.5 }, A.plan.visible || {}, { hero: A.plan.hero });
  const rep = { game: A.name, gate: 'hero-visible', verdict: 'NOT ASSESSED', visits: [], frames: 0, visibleFrames: 0, pen: [], maxRoll: 0, fov0: null, maxFovDelta: 0, why: [] };
  const out = outDir('hero-visible', A.name);
  try {
    if (!cfg.visit || !cfg.visit.length || !cfg.heroObj || !cfg.hero || !A.plan.stick) { rep.verdict = 'N/A'; rep.why = 'plan has no visible.visit/heroObj/hero/stick'; return rep; }
    await startFlow(A);
    const [sx, sy] = A.plan.stick, R = A.plan.radius || 60;
    const sample = async (phase, vi) => {
      const s = await A.ev(SAMPLE, cfg).catch((e) => ({ err: String(e.message).slice(0, 120) })); if (!s || s.err) { if (s && s.err) rep.why.push('sample: ' + s.err); return null; }
      rep.frames++; const vis = s.area > 0 && s.seen / s.area >= 0.3; if (vis) rep.visibleFrames++; else if (rep.why.length < 12) rep.why.push(`hidden v${vi} ${phase}: ${s.seen}/${s.area} px at [${s.feet.map((v) => v.toFixed(1))}]`);
      if (rep.fov0 == null) rep.fov0 = s.fov; rep.maxFovDelta = Math.max(rep.maxFovDelta, s.fov - rep.fov0); rep.maxRoll = Math.max(rep.maxRoll, Math.abs(s.roll));
      if (s.pen && (s.pen.near < 0.2 || s.pen.hits >= s.pen.tot * 0.9)) rep.pen.push({ visit: vi, phase, near: +s.pen.near.toFixed(2), hits: s.pen.hits, at: s.feet.map((v) => +v.toFixed(2)) });
      return s;
    };
    for (let vi = 0; vi < cfg.visit.length; vi++) {
      const [tx, tz, push] = cfg.visit[vi], way = push === 0, row = { target: [tx, tz], reached: false, minDist: 1e9 };
      if (!rep.held) { await A.down(sx, sy); rep.held = true; } let pushEnd = 0; const t0 = Date.now();
      while (Date.now() - t0 < 16000) {
        // screen direction of the world step toward the target, through the game's own camera (the stick is 1:1)
        const d = await A.ev(({ tx, tz, hero }) => { const T = window.THREE, cam = window.__gates.cam, f = (0, eval)(hero); if (!T || !cam || !f) return null;
          const dx = tx - f[0], dz = tz - f[2], L = Math.hypot(dx, dz) || 1, a = new T.Vector3(f[0], f[1] + 0.5, f[2]).project(cam), b = new T.Vector3(f[0] + dx / L, f[1] + 0.5, f[2] + dz / L).project(cam);
          const ux = (b.x - a.x) * innerWidth, uy = -(b.y - a.y) * innerHeight, uL = Math.hypot(ux, uy) || 1; return { dist: L, ux: ux / uL, uy: uy / uL }; }, { tx, tz, hero: cfg.hero });
        if (!d) break; row.minDist = Math.min(row.minDist, d.dist);
        if (way && d.dist < 2) { row.reached = true; break; }
        if (!way && !pushEnd && d.dist < cfg.reach) { row.reached = true; pushEnd = Date.now() + cfg.pushMs; }
        await A.move(sx + d.ux * R, sy + d.uy * R); await A.wait(110);
        await sample(pushEnd ? 'push' : 'approach', vi);
        if (pushEnd && Date.now() > pushEnd) break;
      }
      row.minDist = +row.minDist.toFixed(2); if (way) { row.way = true; rep.visits.push(row); continue; } // the finger stays down into the next leg
      await A.up(sx, sy); rep.held = false; await A.wait(400); await sample('settle', vi);
      rep.visits.push(row); await A.shot(path.join(out, `hero-visible-${vi}.jpg`));
    }
    const pct = rep.frames ? rep.visibleFrames / rep.frames * 100 : 0; rep.visiblePct = +pct.toFixed(1); rep.maxRoll = +rep.maxRoll.toFixed(2); rep.maxFovDelta = +rep.maxFovDelta.toFixed(2);
    const props = rep.visits.filter((v) => !v.way), reached = props.filter((v) => v.reached).length, fails = []; delete rep.held;
    if (pct < 98) fails.push(`hero visible ${rep.visiblePct}% of ${rep.frames} frames (< 98%)`);
    if (rep.pen.length) fails.push(`${rep.pen.length} penetration samples`);
    if (rep.maxRoll >= 0.5) fails.push(`camera roll ${rep.maxRoll} deg`);
    if (rep.maxFovDelta > 6) fails.push(`fov widened ${rep.maxFovDelta} deg`);
    if (fails.length) { rep.verdict = 'FAIL'; rep.why = fails.concat(rep.why).slice(0, 14); }
    else if (rep.frames < 20 || reached < Math.ceil(props.length / 2)) { rep.verdict = 'NOT ASSESSED'; rep.why = [`only ${rep.frames} frames, ${reached}/${props.length} props reached`].concat(rep.why).slice(0, 14); }
    else { rep.verdict = 'PASS'; rep.why = `visible ${rep.visiblePct}% of ${rep.frames} frames, 0 clips, roll ${rep.maxRoll} deg, fov +${rep.maxFovDelta} deg, ${reached}/${props.length} props reached`; }
  } catch (e) { rep.verdict = 'NOT ASSESSED'; rep.why = 'harness: ' + String(e.message).slice(0, 200); }
  finally { rep.errors = [...new Set(A.errs.concat(await A.ev(() => window.__errs).catch(() => [])))].slice(0, 5); await A.close(); }
  return rep;
}
module.exports = { run };
if (require.main === module) run(process.argv[2]).then((r) => { console.log(JSON.stringify(r, null, 1)); fs.writeFileSync(path.join(outDir('hero-visible', r.game), 'hero-visible.json'), JSON.stringify(r, null, 1)); });
