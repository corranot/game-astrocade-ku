// FPS check for Mow Mow Meadow in the real game loop: the game runs on its own requestAnimationFrame (so the browser
// gets control between frames), the restoration bot drives in garden 3, Chrome's CPU is slowed 4x, and no screenshot
// is taken while it measures. It prints the frame rate, the 5% low and the quality tier over each run.
// Software GL draws on the CPU, so the frame rate mostly measures software drawing, not a phone GPU. The useful number is
// the main-thread time inside each frame callback (game code plus three.js command encoding) with the CPU slowed 4x,
// which stands in for a slow phone's CPU budget: under 16.7 ms leaves room for 60 fps there.
// Usage: node tools/mow-fps-test.js [seconds]   (env SIZES='[[360,780,2,"auto"],[360,780,2,0]]': width, height, dpr, tier)
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const dir = path.resolve(process.env.GAME_DIR || path.join(__dirname, '../prototypes/mow-mow-meadow')), SECS = +(process.argv[2] || 20);
const RUNS = process.env.SIZES ? JSON.parse(process.env.SIZES) : [[360, 780, 2, 'auto'], [360, 780, 2, 0], [360, 780, 1, 0]];
const SAVE = { v: 1, coins: 400, up: { deck: 1, engine: 1, baler: 0 }, cur: 2, gardens: [{ stars: 2, best: 97, rib: [] }, { stars: 1, best: 92, rib: [] }], friends: ['ladybird'], toys: ['ball'], gifts: [], ftue: 9, ftueDone: true, lang: 'en', dg: { day: 1, ymd: 99990101 } };
const srv = http.createServer((req, res) => { const f = path.join(dir, decodeURIComponent(req.url.split('?')[0])); fs.readFile(f, (e, d) => { if (e) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'content-type': f.endsWith('.js') ? 'text/javascript' : f.endsWith('.json') ? 'application/json' : 'text/html' }); res.end(d); }); });

const BOT = () => {
  // mowing: lanes up and down the garden, then the nearest grass left, skipping a target it cannot reach in 3 s
  const B = { n: -1, pts: [], i: 0, at: 0, skip: new Set(), goal: null, gt: 0 };
  window.__botTick = () => {
    const G = window.__game, S = G.S, s = G.slot(), k = S.kart; if (!s) return;
    let goal = G.restGoal(s);
    // a cover stage with no progress for 4 s (the nearest patch is behind the pond): 3 s toward a random patch left
    const ly = s.layers && s.layers[S.save.rest.st];
    if (ly && S.save.rest.st >= 1 && S.save.rest.st <= 5) {
      if (ly.left !== B.left) { B.left = ly.left; B.lt = S.t; }
      if (S.t - B.lt > 4 && ly.left > 0) { const on = []; for (let k = 0; k < ly.m.length; k++) if (ly.m[k]) on.push(k); const k = on[Math.floor(Math.random() * on.length)]; B.alt = { x: s.ox + (k % ly.cols + 0.5) * ly.cell, z: s.oz + (Math.floor(k / ly.cols) + 0.5) * ly.cell, until: S.t + 3 }; B.lt = S.t; }
      if (B.alt && S.t < B.alt.until) goal = B.alt;
    }
    if (!goal && S.save.rest.st === 0 && G.L.coverage(s.g) < 1) {
      if (B.n !== s.n) { B.n = s.n; B.i = 0; B.pts = []; const lane = G.L.upValue(G.cfg, 'deck', S.save.up.deck) * 0.75; let up = true; for (let x = 0.7; x < s.g.w - 0.5; x += lane, up = !up) for (const z of up ? [s.g.d - 0.7, 0.7] : [0.7, s.g.d - 0.7]) B.pts.push({ x: s.ox + x, z: s.oz + z }); }
      if (B.i < B.pts.length) { goal = B.pts[B.i]; if (Math.hypot(goal.x - k.x, goal.z - k.z) < 0.7 || S.t - B.at > 6) { B.i++; B.at = S.t; } }
      else { if (!B.goal || S.t - B.gt > 3 || Math.hypot(B.goal.x - k.x, B.goal.z - k.z) < 0.4) { if (B.goal && S.t - B.gt > 3) B.skip.add(B.goal.key); const p = G.L.nearestUncut(s.g, k.x - s.ox, k.z - s.oz); B.goal = p ? { x: s.ox + p.x, z: s.oz + p.z, key: Math.round(p.x * 2) + ',' + Math.round(p.z * 2) } : null; B.gt = S.t; if (B.goal && B.skip.has(B.goal.key)) B.goal = { x: s.ox + Math.random() * s.g.w, z: s.oz + Math.random() * s.g.d, key: 'r' }; } goal = B.goal; }
    }
    if (!goal || (S.restBusy && S.save.rest.st !== 0)) { S.auto = null; return; }
    const dx = goal.x - k.x, dz = goal.z - k.z, d = Math.hypot(dx, dz) || 1;
    // a little sideways wiggle unsticks the bot from a rock or the pond edge
    // stuck against the pond or a rock for a second: a short detour to one side, the other side the next time
    S.botStuck = S.idle > 0.2 ? (S.botStuck || 0) + 1 / 60 : 0;
    if (S.botStuck > 1 && !(B.det && S.t < B.det.until)) { B.sgn = -(B.sgn || 1); B.det = { x: k.x - dz / d * 3 * B.sgn - dx / d, z: k.z + dx / d * 3 * B.sgn - dz / d, until: S.t + 1.6 }; S.botStuck = 0; }
    const tg = B.det && S.t < B.det.until ? B.det : null, ex = tg ? tg.x - k.x : dx, ez = tg ? tg.z - k.z : dz, e = Math.hypot(ex, ez) || 1;
    S.auto = { dx: ex / e, dz: ez / e };
  };
};

srv.listen(0, async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  for (const [w, h, dpr, tier] of RUNS) {
    const p = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: dpr }); p.on('pageerror', (e) => console.log('[pageerror]', e.message));
    await p.addInitScript((s) => { window.__seedSave = s; window.__busy = []; const raf = window.requestAnimationFrame.bind(window); window.__raf0 = raf; window.requestAnimationFrame = (cb) => raf((t) => { const a = performance.now(); cb(t); if (window.__busyOn) window.__busy.push(performance.now() - a); }); }, SAVE);
    await p.goto(`http://localhost:${srv.address().port}/index.html?local&keep${tier === 'auto' ? '' : '&tier=' + tier}`);
    await p.waitForFunction(() => window.__game && window.__game.S.loaded && window.__game.S.frames > 10, null, { timeout: 240000 });
    await p.evaluate(BOT); await p.evaluate(() => { window.__game.S.botGoal = true; setInterval(() => window.__botTick(), 16); });
    const cdp = await p.context().newCDPSession(p); await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
    await p.waitForTimeout(3000); // settle (and let the adaptive tier react)
    // the frame counter below runs on the original requestAnimationFrame, so only the game's own frames are timed
    await p.evaluate(() => { window.__busy.length = 0; window.__busyOn = true; });
    const r = await p.evaluate((secs) => new Promise((done) => { const dts = [], tiers = []; let last = performance.now(); const t0 = last;
      const tick = (now) => { dts.push(now - last); last = now; if (dts.length % 30 === 0) tiers.push(window.__game.world.tier); if (now - t0 < secs * 1000) window.__raf0(tick); else done({ dts, tiers }); }; window.__raf0(tick); }), SECS);
    const busy = (await p.evaluate(() => { window.__busyOn = false; return window.__busy; })).sort((a, z) => a - z);
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
    const d = r.dts.slice(1).sort((a, z) => a - z), n = d.length, mean = d.reduce((a, x) => a + x, 0) / n, p95 = d[Math.floor(n * 0.95)];
    console.log(`${w}x${h} dpr ${dpr} tier ${tier}: ${(1000 / mean).toFixed(1)} fps, 5% low ${(1000 / p95).toFixed(1)} fps, median frame ${d[n >> 1].toFixed(1)} ms, frames ${n}, main thread per frame median ${busy[busy.length >> 1].toFixed(1)} ms p95 ${busy[Math.floor(busy.length * 0.95)].toFixed(1)} ms, tiers seen ${[...new Set(r.tiers)].join('/')}, stage ${await p.evaluate(() => window.__game.S.save.rest.st)}`);
    await p.close();
  }
  await b.close(); srv.close();
});
