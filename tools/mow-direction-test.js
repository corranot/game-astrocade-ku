#!/usr/bin/env node
// Mow Mow Meadow: checks that Buzzy drives where the thumb points. It drags the stick at 16 angles in every camera
// state (a garden in each district, the pads street, after a camera beat, during a turning beat) and measures, on the
// screen, the angle between the thumb's direction and Buzzy's travel, and how long travel and heading take to settle.
// It also checks the dead zone, that speed grows with drag distance, and that the stick's ring stays where the thumb
// came down. Fails above 3 degrees or 150 ms.
// usage: node tools/mow-direction-test.js [gameDir] [outDir]   (outDir: direction.json and 8 pictures with the thumb vector and Buzzy's path)
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const dir = path.resolve(process.argv[2] || 'prototypes/mow-mow-meadow'), out = process.argv[3] ? path.resolve(process.argv[3]) : null;
const MAX_DEG = 3, MAX_DIR_MS = 100, MAX_HEAD_MS = 150; if (out) fs.mkdirSync(out, { recursive: true });
const SAVE = (cur) => ({ v: 1, coins: 500, up: { deck: 1, engine: 1, baler: 1 }, cur, gardens: Array.from({ length: cur }, () => ({ stars: 3, best: 100, rib: [] })), ftue: 7, ftueDone: true });
const fails = [], rep = {};
// runs in the page: sets the scene, then drags at each angle and samples travel and heading on the screen
const MEASURE = async ([mode, angles, frames]) => {
  const G = window.__game, S = G.S, cv = document.querySelector('#cv'), L = G.L; S.manual = true; await new Promise((r) => setTimeout(r, 300));
  let now = performance.now() + 1e6; const tick = (n = 1) => { for (let i = 0; i < n; i++) { now += 1000 / 60; G.frame(now); } }; window.__tick = tick;
  const s = G.slot(), g = s.g; let best = null; for (const f of g.finds) f.found = true; // no find pops a camera beat in the middle of a measurement
  if (mode === 'lane') { best = { x: s.ox + g.w / 2, z: s.oz - 2.5 }; s.gateOpen = true; }
  else { let bc = -1; for (let r = 0; r < g.rows; r += 2) for (let c = 0; c < g.cols; c += 2) { const cl = L.clearAt(g, (c + 0.5) * g.cell, (r + 0.5) * g.cell), ed = Math.min(c, g.cols - c, r, g.rows - r) * g.cell, k = Math.min(cl, ed); if (k > bc) { bc = k; best = { x: s.ox + (c + 0.5) * g.cell, z: s.oz + (r + 0.5) * g.cell }; } } }
  const ev = (type, x, y) => cv.dispatchEvent(new PointerEvent(type, { pointerId: 7, clientX: x, clientY: y, bubbles: true }));
  const J = () => { const k = S.kart, p0 = G.toScreen(k.x, 0, k.z), px = G.toScreen(k.x + 0.5, 0, k.z), pz = G.toScreen(k.x, 0, k.z + 0.5); return [(px.x - p0.x) * 2, (pz.x - p0.x) * 2, (px.y - p0.y) * 2, (pz.y - p0.y) * 2]; };
  const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)) * 180 / Math.PI, k = S.kart, rows = [], cx = innerWidth / 2, cy = innerHeight * 0.72, R = innerWidth * 0.25;
  const beat = () => (mode === 'shot' ? G.director.play({ id: 'gift', pri: 9, len: 3, hero: true, force: true, cut: true, shot: () => ({ from: [k.x + 4, 2.2, k.z - 4], to: [k.x, 1, k.z] }) }) : G.director.play({ id: 'rare', pri: 9, len: 1.4, at: () => ({ x: k.x, z: k.z }), dist: 10, yaw: 0.7, orbit: true, force: true })), held = mode === 'during' || mode === 'shot';
  const park = () => { k.x = best.x; k.z = best.z; k.vx = k.vz = k.speed = 0; k.ang = 0; };
  park(); tick(24); if (mode === 'after') { beat(); tick(120); }
  for (let a = 0; a < angles; a++) {
    const th = a * 2 * Math.PI / angles; if (held) { G.director.cancel(); tick(20); } park(); tick(held ? 30 : 12); const j0 = J();
    // a beat that starts while the thumb is already down keeps playing (a new touch would skip it)
    ev('pointerdown', cx, cy); if (held) { G.cfg.cine.cancelDragPx = 1e6; beat(); tick(30); } ev('pointermove', cx + Math.cos(th) * R * 0.3, cy + Math.sin(th) * R * 0.3); ev('pointermove', cx + Math.cos(th) * R, cy + Math.sin(th) * R);
    const samples = [];
    for (let f = 1; f <= frames; f++) {
      const x0 = k.x, z0 = k.z, j = mode === 'shot' ? j0 : J(); tick(1); const dx = k.x - x0, dz = k.z - z0, sx = j[0] * dx + j[1] * dz, sy = j[2] * dx + j[3] * dz;
      const err = Math.hypot(sx, sy) > 0.05 ? wrap(Math.atan2(sy, sx) - th) : 999, hx = -Math.sin(k.ang), hz = -Math.cos(k.ang);
      samples.push([err, wrap(Math.atan2(j[2] * hx + j[3] * hz, j[0] * hx + j[1] * hz) - th)]);
    }
    ev('pointerup', cx + Math.cos(th) * R, cy + Math.sin(th) * R);
    const stay = (i, lim) => { for (let f = samples.length - 1; f >= 0; f--) if (Math.abs(samples[f][i]) > lim) return f + 1; return 0; }, last = samples[samples.length - 1];
    rows.push({ deg: Math.round(th * 180 / Math.PI), err: +last[0].toFixed(1), head: +last[1].toFixed(1), msDir: Math.round((stay(0, 5) + 1) * 1000 / 60), msHead: Math.round((stay(1, 10) + 1) * 1000 / 60), beat: G.director.id() });
  }
  park(); tick(12); return rows;
};
// the feel of the stick: dead zone, speed against drag distance, the ring under the thumb
const FEEL = async () => {
  const G = window.__game, S = G.S, cv = document.querySelector('#cv'), k = S.kart, tick = window.__tick, K = G.cfg.kart, u = G.ui.unit(), full = K.stickFullPx * u * 2, dead = K.stickDeadPx * u * 2, cx = innerWidth / 2, cy = innerHeight * 0.72;
  const ev = (type, x, y) => cv.dispatchEvent(new PointerEvent(type, { pointerId: 9, clientX: x, clientY: y, bubbles: true }));
  const x0 = k.x, z0 = k.z, run = (px) => { k.x = x0; k.z = z0; k.vx = k.vz = k.speed = 0; tick(6); ev('pointerdown', cx, cy); ev('pointermove', cx + px, cy); tick(40); const sp = k.speed, ox = S.stick.ox, oy = S.stick.oy, ring = document.querySelector('.stick').getBoundingClientRect(), on = document.querySelector('.stick').classList.contains('on'); ev('pointerup', cx + px, cy); tick(30); return { sp, ox, oy, ring: [ring.left, ring.top], on }; };
  const a = run(dead * 0.8), b = run(full * 0.5), c = run(full), d = run(full * 3), r = cv.getBoundingClientRect();
  return { fullPx: +full.toFixed(1), deadPx: +dead.toFixed(1), speedInsideDeadZone: +a.sp.toFixed(2), speedAtHalf: +b.sp.toFixed(2), speedAtFull: +c.sp.toFixed(2), speedBeyondFull: +d.sp.toFixed(2), ringShown: c.on, originDriftPx: +Math.max(Math.abs(d.ox - (cx - r.left)), Math.abs(d.oy - (cy - r.top))).toFixed(1) };
};
const srv = http.createServer((req, res) => { const f = path.join(dir, decodeURIComponent(req.url.split('?')[0])); fs.readFile(f, (e, d) => { if (e) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'content-type': f.endsWith('.js') ? 'text/javascript' : f.endsWith('.json') ? 'application/json' : 'text/html' }); res.end(d); }); }).listen(0, async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const open = async (cur, w = 240, h = 520, tier = 0) => { const p = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1 }); p.on('pageerror', (e) => { console.log('[pageerror]', e.message); fails.push('page error: ' + e.message); }); await p.addInitScript((s) => { window.__seedSave = s; }, SAVE(cur)); await p.goto(`http://localhost:${srv.address().port}/index.html?local&keep&tier=${tier}`); await p.waitForFunction(() => window.__game && window.__game.S.frames > 3 && window.__game.S.loaded, null, { timeout: 240000 }); return p; };
  const states = [['garden 1, follow camera', 0, '', 45], ['district 2 garden', 6, '', 45], ['district 3 garden', 9, '', 45], ['pads street', 2, 'lane', 30], ['after a camera beat', 2, 'after', 45], ['during a turning beat', 2, 'during', 40], ['during a free-camera shot', 2, 'shot', 40]].filter((q) => !process.env.ONLY || q[0].includes(process.env.ONLY));
  for (const [name, cur, mode, frames] of process.env.PICS_ONLY ? [] : states) {
    const p = await open(cur), res = await p.evaluate(MEASURE, [mode, 16, frames]), mx = (k) => Math.max(...res.map((r) => Math.abs(r[k])));
    rep[name] = { maxTravelErrDeg: mx('err'), maxHeadingErrDeg: mx('head'), travelSettlesMs: mx('msDir'), headingSettlesMs: mx('msHead'), rows: res };
    if ((mode === 'during' || mode === 'shot') && !res.every((r) => r.beat)) fails.push(`${name}: the beat was not running while measured`);
    if (mx('err') > MAX_DEG) fails.push(`${name}: travel is ${mx('err')} degrees off the thumb`); if (mx('head') > MAX_DEG && mode !== 'during' && mode !== 'shot') fails.push(`${name}: heading is ${mx('head')} degrees off the thumb`);
    if (mx('msDir') > MAX_DIR_MS) fails.push(`${name}: travel direction takes ${mx('msDir')} ms`); if (mx('msHead') > MAX_HEAD_MS) fails.push(`${name}: heading takes ${mx('msHead')} ms`);
    console.log(name.padEnd(26), `travel ${mx('err')} deg off | heading ${mx('head')} deg off | travel settles ${mx('msDir')} ms | heading settles ${mx('msHead')} ms`);
    if (mode === '' && cur === 0) { const f = await p.evaluate(FEEL); rep.feel = f; console.log('stick feel', JSON.stringify(f));
      if (f.speedInsideDeadZone > 0.05) fails.push(`dead zone: Buzzy creeps at ${f.speedInsideDeadZone} m/s`); if (!(f.speedAtHalf > f.speedAtFull * 0.35 && f.speedAtHalf < f.speedAtFull * 0.65)) fails.push(`speed does not follow drag distance: half ${f.speedAtHalf}, full ${f.speedAtFull}`);
      if (Math.abs(f.speedBeyondFull - f.speedAtFull) > 0.05) fails.push(`speed has no clear top: ${f.speedAtFull} at full, ${f.speedBeyondFull} beyond`); if (!f.ringShown) fails.push('the stick ring is not shown'); if (f.originDriftPx > 1) fails.push(`the ring drifts ${f.originDriftPx} px from the touch-down point`); }
    await p.close();
  }
  if (out) { // eight pictures: the thumb vector (white) and the path Buzzy took (coral), drawn over the game
    const p = await open(2, 390, 844, 1);
    await p.evaluate(() => { const G = window.__game, S = G.S; S.manual = true; let now = performance.now() + 1e6; window.__tick = (n = 1) => { for (let i = 0; i < n; i++) { now += 1000 / 60; G.frame(now); } }; const c = document.createElement('canvas'); c.id = 'ov'; c.width = innerWidth; c.height = innerHeight; c.style.cssText = 'position:fixed;inset:0;z-index:99;pointer-events:none'; document.body.appendChild(c); });
    for (let a = 0; a < 8; a++) {
      const info = await p.evaluate((a) => { const G = window.__game, S = G.S, L = G.L, k = S.kart, s = G.slot(), g = s.g, tick = window.__tick, cv = document.querySelector('#cv'), th = a * Math.PI / 4, cx = innerWidth / 2, cy = innerHeight * 0.74, R = 90;
        let best = null, bc = -1; for (let r = 0; r < g.rows; r += 2) for (let c = 0; c < g.cols; c += 2) { const cl = L.clearAt(g, (c + 0.5) * g.cell, (r + 0.5) * g.cell), ed = Math.min(c, g.cols - c, r, g.rows - r) * g.cell, q = Math.min(cl, ed); if (q > bc) { bc = q; best = { x: s.ox + (c + 0.5) * g.cell, z: s.oz + (r + 0.5) * g.cell }; } }
        k.x = best.x; k.z = best.z; k.vx = k.vz = k.speed = 0; k.ang = 0; tick(40);
        const ev = (type, x, y) => cv.dispatchEvent(new PointerEvent(type, { pointerId: 7, clientX: x, clientY: y, bubbles: true })), pts = [[k.x, k.z]];
        ev('pointerdown', cx, cy); ev('pointermove', cx + Math.cos(th) * R, cy + Math.sin(th) * R); for (let f = 0; f < 36; f++) { tick(1); pts.push([k.x, k.z]); }
        const c2 = document.getElementById('ov').getContext('2d'); c2.clearRect(0, 0, innerWidth, innerHeight); c2.lineCap = 'round';
        const sp = pts.map(([x, z]) => G.toScreen(x, 0.1, z)); c2.strokeStyle = '#ff5a3c'; c2.lineWidth = 7; c2.beginPath(); sp.forEach((q, i) => (i ? c2.lineTo(q.x, q.y) : c2.moveTo(q.x, q.y))); c2.stroke();
        c2.strokeStyle = '#ffffff'; c2.lineWidth = 5; c2.beginPath(); c2.moveTo(cx, cy); c2.lineTo(cx + Math.cos(th) * R, cy + Math.sin(th) * R); c2.stroke(); c2.fillStyle = '#ffffff'; c2.beginPath(); c2.arc(cx + Math.cos(th) * R, cy + Math.sin(th) * R, 9, 0, 7); c2.fill();
        const pa = Math.atan2(sp[sp.length - 1].y - sp[6].y, sp[sp.length - 1].x - sp[6].x); return { thumbDeg: Math.round(th * 180 / Math.PI), pathDeg: Math.round(((pa * 180 / Math.PI) + 360) % 360) }; }, a);
      await p.screenshot({ path: path.join(out, `dir-${a}.png`), timeout: 180000 }); await p.evaluate(() => document.querySelector('#cv').dispatchEvent(new PointerEvent('pointerup', { pointerId: 7, bubbles: true }))); (rep.pictures = rep.pictures || []).push(info);
    }
    await p.close();
  }
  rep.limits = { travelDeg: MAX_DEG, travelSettlesMs: MAX_DIR_MS, headingSettlesMs: MAX_HEAD_MS }; rep.fails = fails;
  if (out) fs.writeFileSync(path.join(out, 'direction.json'), JSON.stringify(rep, null, 1));
  console.log(fails.length ? 'FAIL\n' + fails.join('\n') : 'direction ok'); await b.close(); srv.close(); process.exit(fails.length ? 1 : 0);
});
