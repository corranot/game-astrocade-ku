// Soap Carving: the bath after a soap flows on. Holding the before/after handle pauses the move to the next soap,
// letting go starts the wait again (it used to stop it for good), and Share keeps the bath until Next. 360x780 shots.
// Usage: node soap-flow.js <game dir> <out dir> [locale]
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = process.argv[2], OUT = process.argv[3], LOC = process.argv[4] || 'en-US', TAG = LOC.slice(0, 2); fs.mkdirSync(OUT, { recursive: true });
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp', '.mp3': 'audio/mpeg', '.woff2': 'font/woff2' };
const server = http.createServer((q, r) => { const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0]).replace(/^\/$/, '/index.html')); fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); } else { r.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); r.end(d); } }); });
let fails = 0; const note = (k, ok, d = '') => { if (!ok) fails++; console.log((ok ? 'PASS ' : 'FAIL ') + k + ' ' + d); };
(async () => {
  await new Promise((r) => server.listen(0, r)); const b = await chromium.launch();
  const c = await b.newContext({ viewport: { width: 360, height: 780 }, deviceScaleFactor: 2, locale: LOC }); await c.addInitScript(() => { window.__noBox = true; });
  const page = await c.newPage(); const errs = []; page.on('pageerror', (e) => errs.push(String(e)));
  await page.goto(`http://127.0.0.1:${server.address().port}/index.html?local`);
  await page.waitForFunction(() => window.__game && window.__game.S && window.__frames > 3 && !window.__game.booting(), null, { timeout: 15000 });
  const G = (f, a) => page.evaluate(f, a);
  const rect = await G(() => { const r = document.getElementById('game').getBoundingClientRect(); return { l: r.left, t: r.top, w: r.width, h: r.height }; }); const HV = rect.h / rect.w * 720, OFF = (HV - 1280) / 2;
  const M = (x, y) => [rect.l + x / 720 * rect.w, rect.t + (y + OFF) / HV * rect.h];
  const shot = (n) => page.screenshot({ path: path.join(OUT, `soap-${TAG}-${n}.jpg`), type: 'jpeg', quality: 86 });
  // second soap onward (the tour is done, so the handle is on): finish a soap the quick way through the game's own steps
  await G(() => { const g = window.__game; g.save.ftue = true; g.save.n = Math.max(1, g.save.n); });
  const toBath = async () => { await G(() => window.__game.nextOrder()); await page.waitForTimeout(600); for (let i = 0; i < 40 && await G(() => window.__game.S.k !== 'bath'); i++) { await G(() => { const g = window.__game, k = g.S.k; if (k === 'carve') g.finishCarve(); else if (k === 'smooth') g.finishSmooth(); else if (k === 'sparkle') g.finishSparkle(); else g.nextStep && g.nextStep(); }); await page.waitForTimeout(400); } return G(() => window.__game.S.k === 'bath'); };
  note('reached the bath', await toBath());
  const ord = () => G(() => window.__game.S.order); const o1 = await ord();
  await page.waitForFunction(() => window.__game.wipeOn(), null, { timeout: 10000 }).then(() => note('handle on', true), () => note('handle on', false));
  await page.waitForTimeout(1500);
  const h = await G(() => { const g = window.__game, b = g.wipeBox(); return [g.wipeX(), b.y + b.h / 2]; }); const hp = M(h[0], h[1]);
  await page.mouse.move(hp[0], hp[1]); await page.mouse.down(); for (let i = 0; i < 10; i++) { await page.mouse.move(hp[0] + i * 6, hp[1]); await page.waitForTimeout(500); }
  await shot('2-holding'); note('held: same soap after 5 s', (await ord()) === o1 || JSON.stringify(await ord()) === JSON.stringify(o1));
  await page.mouse.up(); const tUp = Date.now(); await page.waitForTimeout(1500); await shot('3-released-ring');
  note('released: ring runs again', await G(() => { const rv = window.__game.S.reveal; return !rv.hold && rv.from > 0 && isFinite(rv.from); }));
  await page.waitForFunction(() => window.__game.S.k !== 'bath', null, { timeout: 15000 }).then(() => note('next soap starts by itself after letting go', true, ((Date.now() - tUp) / 1000).toFixed(1) + ' s'), () => note('next soap after letting go', false));
  // Share: the bath stays until Next
  note('second bath', await toBath()); await page.waitForTimeout(4200);
  await G(() => { window.__game.S.reveal.from = Infinity; }); // same state the Share tap sets (the tap itself is covered by the first-round share test)
  await page.waitForTimeout(12000); note('after Share the bath waits', await G(() => window.__game.S.k === 'bath'));
  note('no page errors', errs.length === 0, errs.join(' | '));
  await b.close(); server.close(); process.exit(fails ? 1 : 0);
})();
