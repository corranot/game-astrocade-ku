// PROTOTYPE - NOT FOR PRODUCTION
// Nozzle check (node tests/nozzle-move.js <outPrefix> [wash|paint]): moving capture: hold SPRAY (or PAINT) by real touch while walking (W) and turning; measure nozzle-to-stream gap in px each sample
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const dir = path.join(__dirname, '..'), out = process.argv[2], stage = process.argv[3] || 'wash';
const T = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json' };
const srv = http.createServer((q, r) => { const f = path.join(dir, decodeURIComponent(q.url.split('?')[0]).replace(/^\/$/, '/index.html')); fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); } else { r.writeHead(200, { 'content-type': T[path.extname(f)] || 'application/octet-stream' }); r.end(d); } }); });
(async () => {
  await new Promise((r) => srv.listen(0, r));
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  const ctx = await b.newContext({ viewport: { width: 360, height: 780 }, deviceScaleFactor: 1, hasTouch: true, isMobile: true });
  await ctx.addInitScript((st) => { window.lib = { getUserGameState: async () => ({ state: { v: 1, park: 1, stage: st, ftue: 99, eco: { cash: 0 } } }), saveUserGameState: async () => ({}) }; }, stage);
  const p = await ctx.newPage(); p.on('pageerror', (e) => console.log('ERR', String(e)));
  await p.goto(`http://localhost:${srv.address().port}/?local`); await p.evaluate(() => window.run('play')); await p.waitForFunction(() => window.__game && window.__game.readDone, null, { timeout: 60000 });
  await p.evaluate((st) => { const P = window.__game.player; if (st === 'paint') { P.x = -1; P.z = 6.5; P.yaw = 0.2; P.pitch = -0.12; } else { P.x = -3; P.z = 10; P.yaw = 0.3; P.pitch = -0.42; } }, stage);
  await p.waitForTimeout(1200);
  const box = await p.evaluate(() => { const r = document.querySelector('#h-abtn').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; });
  const c = await ctx.newCDPSession(p);
  await c.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: box[0], y: box[1], id: 1 }] });
  await p.keyboard.down('w');
  // turn while walking, like a second thumb on the look pad
  await p.evaluate(() => { const G = window.__game; G.__turn = setInterval(() => { const P = G.player; P.yaw += 0.018; P.pitch = (P.pitch < -0.3 ? -0.42 : -0.12) + Math.sin(G.time * 2) * 0.05; }, 16); });
  const gaps = [];
  for (let i = 0; i < 4; i++) {
    await p.waitForTimeout(700);
    // measure right after a rendered frame: nozzle tip vs the stream's first ring centre, in screen px
    const g = await p.evaluate(() => new Promise((res) => requestAnimationFrame(() => setTimeout(() => {
      const G = window.__game, R = G.rig, cam = G.camera, mesh = R.jet.visible ? R.jet : R.mist;
      if (!mesh.visible) return res(null);
      const pa = mesh.geometry.attributes.position.array, n = R.JR + 1, c0 = new THREE.Vector3();
      for (let r = 0; r < R.JR; r++) c0.x += pa[r * 3] / R.JR, c0.y += pa[r * 3 + 1] / R.JR, c0.z += pa[r * 3 + 2] / R.JR;
      const tip = R.tip(new THREE.Vector3()); const a = c0.clone().project(cam), bb = tip.clone().project(cam);
      // straightness: max distance of ring centres from the tip->end line, in metres
      const end = new THREE.Vector3(); for (let r = 0; r < R.JR; r++) { const i = (R.JL * n + r) * 3; end.x += pa[i] / R.JR; end.y += pa[i + 1] / R.JR; end.z += pa[i + 2] / R.JR; }
      let dev = 0; const line = new THREE.Line3(c0, end), q = new THREE.Vector3();
      for (let l = 1; l < R.JL; l++) { const m = new THREE.Vector3(); for (let r = 0; r < R.JR; r++) { const i = (l * n + r) * 3; m.x += pa[i] / R.JR; m.y += pa[i + 1] / R.JR; m.z += pa[i + 2] / R.JR; } line.closestPointToPoint(m, true, q); dev = Math.max(dev, q.distanceTo(m)); }
      res({ px: +Math.hypot((a.x - bb.x) * 180, (a.y - bb.y) * 390).toFixed(2), dev: +dev.toFixed(4), pos: [+G.player.x.toFixed(2), +G.player.z.toFixed(2), +G.player.yaw.toFixed(2)] });
    }, 0))));
    gaps.push(g);
    await p.screenshot({ path: `${out}-${i}.png` });
  }
  await p.keyboard.up('w');
  await c.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  console.log(JSON.stringify(gaps));
  await b.close(); srv.close();
  const bad = gaps.filter((g) => !g || g.px > 1 || g.dev > 0.001);
  console.log(bad.length ? `FAIL nozzle: ${bad.length} of ${gaps.length} frames detached or bent` : `ok  nozzle: ${stage} stream starts at the nozzle tip and stays straight in ${gaps.length} moving frames`);
  process.exitCode = bad.length ? 1 : 0;
})();
