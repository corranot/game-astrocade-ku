// PROTOTYPE - NOT FOR PRODUCTION
// Frame cost (node tests/frame-time.js [cpuThrottle]): finished park at night-ready 'done' stage, walking and turning, CPU
// throttled by CDP; reports main-thread ms per frame (p50/p95), draw calls, triangles and the adaptive tier steps taken.
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const dir = path.join(__dirname, '..'), thr = +(process.argv[2] || 4);
const T = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json' };
const srv = http.createServer((q, r) => { const f = path.join(dir, decodeURIComponent(q.url.split('?')[0]).replace(/^\/$/, '/index.html')); fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); } else { r.writeHead(200, { 'content-type': T[path.extname(f)] || 'application/octet-stream' }); r.end(d); } }); });
(async () => {
  await new Promise((r) => srv.listen(0, r));
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  const ctx = await b.newContext({ viewport: { width: 360, height: 780 }, deviceScaleFactor: 1, hasTouch: true, isMobile: true });
  await ctx.addInitScript(() => { window.lib = { getUserGameState: async () => ({ state: { v: 1, park: 1, stage: 'done', ftue: 99, eco: { cash: 500 } } }), saveUserGameState: async () => ({}) }; });
  const p = await ctx.newPage(); p.on('pageerror', (e) => console.log('ERR', String(e)));
  await p.goto(`http://localhost:${srv.address().port}/?local`); await p.evaluate(() => window.run('play')); await p.waitForFunction(() => window.__game && window.__game.readDone, null, { timeout: 60000 });
  await p.waitForTimeout(2500); await p.evaluate(() => window.__game.hud.closeModal());
  const c = await ctx.newCDPSession(p); await c.send('Emulation.setCPUThrottlingRate', { rate: thr });
  await p.keyboard.down('w');
  const r = await p.evaluate(() => new Promise((res) => {
    const G = window.__game, f0 = G.frame.bind(G), ms = [], steps = []; let last = 0;
    G.frame = (n) => { const t = performance.now(); f0(n); ms.push(performance.now() - t); const a = G.ar; const k = a.dpr + '/' + a.bloom + '/' + a.shadowEvery; if (k !== last) { steps.push(k); last = k; } G.player.yaw += 0.01; };
    setTimeout(() => { G.frame = f0; ms.sort((x, y) => x - y); const q = (v) => +ms[Math.floor(ms.length * v)].toFixed(1); const i = G.renderer.info.render; res({ frames: ms.length, p50: q(0.5), p95: q(0.95), calls: i.calls, tris: i.triangles, tier: G.tier, steps }); }, 8000);
  }));
  await p.keyboard.up('w');
  console.log(JSON.stringify({ cpuThrottle: thr, ...r }));
  await b.close(); srv.close();
})();
