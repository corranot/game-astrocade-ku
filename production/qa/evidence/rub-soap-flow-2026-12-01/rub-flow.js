// Rub It Away: the result card flows into the next picture by itself. Plays world 1 without ever tapping NEXT,
// checks a finger on the card restarts the countdown, SHARE on the world card stops it, and takes 360x780 shots.
// Usage: node rub-flow.js <game dir> <out dir> [locale]
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = process.argv[2], OUT = process.argv[3], LOC = process.argv[4] || 'en-US', TAG = LOC.slice(0, 2);
fs.mkdirSync(OUT, { recursive: true });
const types = { '.js': 'text/javascript', '.html': 'text/html', '.json': 'application/json' };
const srv = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]), f = path.join(ROOT, u === '/' ? 'index.html' : u); fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': types[path.extname(f)] || 'application/octet-stream' }); r.end(d); }); });
const assetMap = fs.readFileSync(path.join(ROOT, 'asset_map.json'), 'utf8');
let fails = 0; const note = (k, ok, d = '') => { if (!ok) fails++; console.log((ok ? 'PASS ' : 'FAIL ') + k + ' ' + d); };
(async () => {
  await new Promise((r) => srv.listen(0, r));
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 360, height: 780 }, deviceScaleFactor: 2, locale: LOC });
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.addInitScript((am) => { const A = JSON.parse(am); window.__RUB_DEV = 1; window.__shares = []; let st = null;
    window.lib = { getAsset: (id) => A[id] || null, log: () => {}, haptics: () => {}, getUserGameState: async () => ({ state: st }), saveUserGameState: async (s) => { st = s; return { success: true }; }, share: async (o) => { window.__shares.push(o); return { success: true }; }, showGameParameters: () => {} };
    window.addEventListener('load', () => setTimeout(() => window.run('play'), 50)); }, assetMap);
  await p.goto(`http://127.0.0.1:${srv.address().port}/index.html`);
  await p.waitForFunction(() => window.__rub && window.__rub().scr === 'menu', null, { timeout: 30000 });
  const st = () => p.evaluate(() => window.__rub());
  const toClient = (pt) => p.evaluate((pt) => { const r = document.getElementById('c').getBoundingClientRect(); return { x: r.left + pt.x * r.width / 720, y: r.top + pt.y * r.height / 1280 }; }, pt);
  const click = async (pt) => { const c = await toClient(pt); await p.mouse.click(c.x, c.y); };
  const hit = (n) => p.evaluate(async (n) => { const ui = await import('./modules/ui.js'); const h = ui.hits.find((h) => h.fn === window.__rubGoFn[n]); return h ? { x: h.x + h.w / 2, y: h.y + h.h / 2 } : null; }, n);
  const rub = async () => { for (let k = 0; k < 40; k++) { const s = await p.evaluate(() => { const l = window.__rubLv(); return l && l.target ? { fixed: l.fixed, c: l.target.center(l.t), w: l.target.w, h: l.target.h } : null; }); if (!s) return false; if (s.fixed) return true; const r = Math.min(s.w, s.h) * 0.3, a0 = await toClient(s.c); await p.mouse.move(a0.x, a0.y); await p.mouse.down(); for (let a = 0; a < 24; a++) { const q = await toClient({ x: s.c.x + Math.cos(a) * r, y: s.c.y + Math.sin(a * 1.3) * r }); await p.mouse.move(q.x, q.y, { steps: 2 }); } await p.mouse.up(); } return false; };
  const shot = (n) => p.screenshot({ path: path.join(OUT, `rub-${TAG}-${n}.jpg`), type: 'jpeg', quality: 86 });
  const crop = async (n, x, y, w, h) => { const a = await toClient({ x, y }), c = await toClient({ x: x + w, y: y + h }); await p.screenshot({ path: path.join(OUT, `rub-${TAG}-${n}.jpg`), type: 'jpeg', quality: 90, clip: { x: a.x, y: a.y, width: c.x - a.x, height: c.y - a.y } }); };
  await p.waitForTimeout(600); await click({ x: 360, y: 640 });
  // level 1 is the tour: its card keeps waiting for the real tap on NEXT
  await p.waitForFunction(() => window.__rub().scr === 'play' && window.__rub().n === 1);
  await rub(); await p.waitForFunction(() => window.__rub().result); await p.waitForTimeout(6000);
  note('L1 tour card waits for NEXT', (await st()).n === 1);
  await click(await hit('next'));
  const t0 = Date.now();
  for (let n = 2; n <= 6; n++) {
    await p.waitForFunction((n) => window.__rub().scr === 'play' && window.__rub().n === n, n, { timeout: 15000 });
    await p.waitForTimeout(800); if (!(await rub())) { note('L' + n + ' solved', false); break; }
    await p.waitForFunction(() => window.__rub().result); const tr = Date.now();
    if (n === 3) { await p.waitForTimeout(2600); await shot('L3-countdown'); await crop('L3-crop2x-next-bar', 40, 1080, 640, 150); }
    if (n === 4) { // a finger anywhere restarts the wait: hold the handle 5 s, release, the card is still there
      await p.waitForTimeout(3000); const a = await toClient({ x: 200, y: 430 }); await p.mouse.move(a.x, a.y); await p.mouse.down(); await p.waitForTimeout(5000);
      note('L4 held card stays', (await st()).n === 4); await p.mouse.up(); await p.waitForTimeout(2500); note('L4 restarts after release', (await st()).n === 4);
    }
    if (n === 6) { await p.waitForTimeout(3500); await shot('L6-world-card'); await crop('L6-crop2x-next-share', 40, 1080, 640, 150);
      note('world card still up at 3.5 s', (await st()).n === 6); const sh = await hit('share'); note('SHARE on world card', !!sh); if (sh) await click(sh); await p.waitForTimeout(8000); note('after SHARE the card waits', (await st()).n === 6, JSON.stringify(await p.evaluate(() => window.__shares.length))); await click(await hit('next')); break; }
    if (n === 2) { const sh = await hit('share'); await p.waitForTimeout(1500); note('L2 3-star card: no SHARE', !sh && !(await hit('share')), 'stars ' + (await st()).stars); }
    await p.waitForFunction((n) => window.__rub().n === n + 1, n, { timeout: 15000 }).then(() => note(`L${n} -> L${n + 1} by itself`, true, ((Date.now() - tr) / 1000).toFixed(1) + ' s after card'), () => note(`L${n} auto`, false));
  }
  await p.waitForFunction(() => window.__rub().n === 7, null, { timeout: 15000 }).then(() => note('NEXT on world card opens world 2', true), () => note('world 2', false));
  note('first world, no taps on NEXT', true, ((Date.now() - t0) / 1000).toFixed(1) + ' s for L2-L6 (bot)');
  note('no page errors', errs.length === 0, errs.join(' | '));
  await b.close(); srv.close(); process.exit(fails ? 1 : 0);
})();
