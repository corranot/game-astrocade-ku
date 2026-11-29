// PROTOTYPE - NOT FOR PRODUCTION
// Phone-shaped screenshots of the main screens (dev only, not uploaded). Usage: node shots.js <out folder> [WxH] [lang]
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const out = process.argv[2] || 'shots', [vw, vh] = (process.argv[3] || '360x780').split('x').map(Number), lang = process.argv[4] || 'en'; fs.mkdirSync(out, { recursive: true });
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp', '.mp3': 'audio/mpeg', '.woff2': 'font/woff2' };
const server = http.createServer((q, r) => { const f = path.join(__dirname, decodeURIComponent(q.url.split('?')[0]).replace(/^\/$/, '/index.html')); fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); } else { r.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); r.end(d); } }); });
(async () => {
  await new Promise((r) => server.listen(0, r));
  const b = await chromium.launch(), c = await b.newContext({ viewport: { width: vw, height: vh }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
  if (process.env.SAVED) await c.addInitScript((s) => { window.__saved = JSON.parse(s); }, process.env.SAVED);
  const p = await c.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(String(e)));
  await p.goto(`http://127.0.0.1:${server.address().port}/index.html?local`);
  await p.waitForFunction(() => window.__game && window.__game.S && window.__game.cfg && !window.__game.booting(), null, { timeout: 15000 });
  const G = (f, a) => p.evaluate(f, a), shot = (n) => p.screenshot({ path: path.join(out, `${n}-${vw}x${vh}${lang === 'en' ? '' : '-' + lang}.jpg`), quality: 88, type: 'jpeg' });
  await G((l) => window.__game.setLang(l), lang); await p.waitForTimeout(2500); // every sheet in
  await shot('01-carve');
  // carve by a real drag round the soap's edge (the play flow, not a fixture)
  const box = await G(() => { const r = document.getElementById('game').getBoundingClientRect(); return [r.left, r.top, r.width, r.height]; });
  const k = box[2] / 720, OFF = await G(() => window.__game.OFF), at = (x, y) => [box[0] + x * k, box[1] + (y + OFF) * k], B = await G(() => window.__game.cfg.bar);
  for (let y = B.y - 6; y < B.y + B.h + 12 && await G(() => window.__game.S.k === 'carve' && !window.__game.S.trim); y += 26) { const a = at(B.x - 24, y + 56); await p.mouse.move(a[0], a[1]); await p.mouse.down(); for (let j = 1; j <= 15; j++) { const q = at(B.x - 24 + (B.w + 48) * j / 15, y + 56 + (j % 2) * 6); await p.mouse.move(q[0], q[1]); await p.waitForTimeout(8); } await p.mouse.up(); if (y === B.y + 150) await shot('02-carving'); }
  await p.waitForFunction(() => window.__game.S.k !== 'carve' && !window.__game.S.trim && window.__game.S.enter <= 0, null, { timeout: 15000 });
  await p.waitForTimeout(600); await shot('03-smooth');
  await G(() => window.__game.finishSmooth()); await p.waitForTimeout(700); await shot('04-next-step');
  await G(() => { const g = window.__game; while (g.S.k !== 'sparkle') g.nextStep(); }); await p.waitForTimeout(700); await shot('05-sparkle');
  // GIFT=1: keep sprinkling with real strokes until the play-time gift box is full (about 45 s of play), so the gift shots come from the real flow
  if (process.env.GIFT) for (let i = 0; i < 80 && !(await G(() => window.__game.save.giftDue)); i++) { const a = at(B.x + 80 + (i % 5) * 50, B.y + 120 + (i % 4) * 60); await p.mouse.move(a[0], a[1]); await p.mouse.down(); await p.mouse.move(a[0] + 30, a[1] + 20, { steps: 4 }); await p.mouse.up(); await p.waitForTimeout(800); }
  await G(() => window.__game.finishSparkle());
  for (const t of [1.4, 3.0, 4.6, 6.5]) { await p.waitForFunction((t) => window.__game.S.reveal && window.__game.S.reveal.t >= t, t, { timeout: 15000 }); await shot('06-result-' + t); }
  if (process.env.MORE) await G(process.env.MORE);
  await p.waitForFunction(() => window.__game.view === 'gift' || (window.__game.S.k !== 'bath' && window.__game.S.enter <= 0), null, { timeout: 20000 });
  await p.waitForTimeout(500); await shot('07-after-result');
  if (await G(() => window.__game.view === 'gift')) { for (let i = 0; i < 3; i++) { const q = at(360, 640); await p.mouse.click(q[0], q[1]); await p.waitForTimeout(150); } await p.waitForTimeout(1200); await shot('08-gift-open'); const q = at(360, 640); await p.mouse.click(q[0], q[1]); await p.waitForTimeout(1500); await shot('09-order2'); }
  const s = await G(() => { const b = window.__game.SHELFB(); return [b.x + 48, b.y + 48]; }), sp = at(s[0], s[1]); await p.mouse.click(sp[0], sp[1]); await p.waitForTimeout(600); await shot('10-shelf');
  console.log('errors', errs.length, errs.slice(0, 3).join(' | ')); await b.close(); server.close();
})();
