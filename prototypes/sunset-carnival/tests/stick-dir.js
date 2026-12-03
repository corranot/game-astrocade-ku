// PROTOTYPE - NOT FOR PRODUCTION
// Joystick 1:1 check (node tests/stick-dir.js <outPrefix>): real CDP touch drags on the walk stick at 8 screen angles,
// at three camera headings (one reached by a real look swipe); the walk direction seen from the camera must match the
// drag direction within 1 degree.
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const dir = path.join(__dirname, '..'), out = process.argv[2] || '/tmp/stick';
const T = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json' };
const srv = http.createServer((q, r) => { const f = path.join(dir, decodeURIComponent(q.url.split('?')[0]).replace(/^\/$/, '/index.html')); fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); } else { r.writeHead(200, { 'content-type': T[path.extname(f)] || 'application/octet-stream' }); r.end(d); } }); });
(async () => {
  await new Promise((r) => srv.listen(0, r));
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  const ctx = await b.newContext({ viewport: { width: 360, height: 780 }, deviceScaleFactor: 1, hasTouch: true, isMobile: true });
  await ctx.addInitScript(() => { window.lib = { getUserGameState: async () => ({ state: { v: 1, park: 1, stage: 'wash', ftue: 99, eco: { cash: 0 } } }), saveUserGameState: async () => ({}) }; });
  const p = await ctx.newPage(); p.on('pageerror', (e) => console.log('ERR', String(e)));
  await p.goto(`http://localhost:${srv.address().port}/?local`); await p.evaluate(() => window.run('play')); await p.waitForFunction(() => window.__game && window.__game.readDone, null, { timeout: 60000 });
  await p.waitForTimeout(800);
  const c = await ctx.newCDPSession(p), tp = (type, x, y) => c.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y, id: 1 }] });
  // the most open spot on the plaza: walls and props would bend the path and hide the stick's own direction
  const spot = await p.evaluate(() => { const W = window.__game.world; let best = null;
    for (let x = W.bounds.x0 + 3; x < W.bounds.x1 - 3; x += 0.5) for (let z = W.bounds.z0 + 3; z < W.bounds.z1 - 3; z += 0.5) {
      let d = 99; for (const c of W.colliders) d = Math.min(d, c.kind === 'circle' ? Math.hypot(x - c.x, z - c.z) - c.r : Math.hypot(x - Math.max(c.x0, Math.min(x, c.x1)), z - Math.max(c.z0, Math.min(z, c.z1))));
      if (!best || d > best[2]) best = [x, z, d]; }
    return best; });
  if (process.env.SPOT === 'spawn') spot.splice(0, 3, 0, 11.5, 0); // the player's own start point (SPOT=spawn), every drag from a fresh start
  const N = process.env.SPOT === 'spawn' ? 16 : 8;
  const rows = []; let worst = 0;
  for (const head of ['swipe', 1.3, -2.4]) {
    await p.evaluate(() => { const P = window.__game.player; P.x = -3; P.z = 12; P.pitch = 0; });
    await p.evaluate((s) => { const P = window.__game.player; P.x = s[0]; P.z = s[1]; }, spot);
    if (head === 'swipe') { await tp('touchStart', 300, 420); for (let i = 1; i <= 8; i++) { await tp('touchMove', 300 - i * 8, 420); await p.waitForTimeout(30); } await tp('touchEnd'); await p.waitForTimeout(200); }
    else await p.evaluate((y) => { window.__game.player.yaw = y; }, head);
    for (let k = 0; k < N; k++) {
      const a = k * Math.PI * 2 / N, sx = 90, sy = 600, ex = sx + Math.cos(a) * 50, ey = sy - Math.sin(a) * 50;
      const p0 = await p.evaluate((s) => { const P = window.__game.player; P.x = s[0]; P.z = s[1]; return [P.x, P.z, P.yaw]; }, spot);
      await tp('touchStart', sx, sy); for (let i = 1; i <= 5; i++) { await tp('touchMove', sx + (ex - sx) * i / 5, sy + (ey - sy) * i / 5); await p.waitForTimeout(16); }
      await p.waitForTimeout(500);
      const p1 = await p.evaluate(() => { const P = window.__game.player; return [P.x, P.z, P.yaw]; });
      await tp('touchEnd'); await p.waitForTimeout(120);
      const dx = p1[0] - p0[0], dz = p1[1] - p0[1], y = p0[2];
      const fwd = dx * -Math.sin(y) + dz * -Math.cos(y), side = dx * Math.cos(y) + dz * -Math.sin(y);
      let err = (Math.atan2(fwd, side) - a) * 180 / Math.PI; err = ((err + 540) % 360) - 180;
      const dist = Math.hypot(dx, dz); worst = Math.max(worst, dist < 0.05 ? 999 : Math.abs(err));
      rows.push({ yaw: +y.toFixed(2), drag: +(k * 360 / N).toFixed(1), err: +err.toFixed(2), m: +dist.toFixed(2) });
    }
    if (head === 'swipe') await p.screenshot({ path: `${out}-swipe.png` });
  }
  console.log('spot', JSON.stringify(spot)); console.log(JSON.stringify(rows));
  await b.close(); srv.close();
  console.log(worst <= 1 ? `ok  stick: ${rows.length} drags (${N} angles x 3 headings, ${process.env.SPOT === "spawn" ? "from the spawn" : "open plaza"}) walk within ${worst.toFixed(2)} deg of the drag` : `FAIL stick: worst error ${worst.toFixed(2)} deg`);
  process.exitCode = worst <= 1 ? 0 : 1;
})();
