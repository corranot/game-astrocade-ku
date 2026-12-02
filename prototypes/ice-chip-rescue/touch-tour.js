// Touch tour of every HUD and village button with real CDP touch, in one mode (MODE=plain|stuck|held|reuse).
// Each step checks the game reacted. Usage: MODE=held node touch-tour.js <game dir> <shot dir>
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const dir = process.argv[2], out = process.argv[3], MODE = process.env.MODE || 'plain'; fs.mkdirSync(out, { recursive: true });
const TY = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp', '.mp3': 'audio/mpeg', '.woff2': 'font/woff2' };
const srv = http.createServer((q, r) => { const f = path.join(dir, decodeURIComponent(q.url.split('?')[0]).replace(/^\/$/, '/index.html')); fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); } else { r.writeHead(200, { 'content-type': TY[path.extname(f)] || 'application/octet-stream' }); r.end(d); } }); });
(async () => {
  await new Promise((r) => srv.listen(0, r)); const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 360, height: 780 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
  await ctx.addInitScript(() => { window.__saved = { game: 'ice', progressVersion: 1, n: 0, ftue: false, lang: 'en' }; window.__noBox = true; });
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(String(e)));
  await p.goto(`http://127.0.0.1:${srv.address().port}/index.html?local`);
  await p.waitForFunction(() => window.__game && window.__game.S && !window.__game.booting(), null, { timeout: 60000 }); await p.waitForTimeout(1500);
  const box = await p.evaluate(() => { const c = document.querySelector('canvas').getBoundingClientRect(); return { x: c.left, y: c.top, w: c.width, h: c.height }; });
  const off = await p.evaluate(() => window.__game.OFF || 0), X = (x) => box.x + x / 720 * box.w, Y = (y) => box.y + (y + off) / (1280 + 2 * off) * box.h;
  const c = await ctx.newCDPSession(p), T = (type, pts) => c.send('Input.dispatchTouchEvent', { type, touchPoints: pts }), hold = { x: box.x + 5, y: box.y + box.h / 2, id: 0 };
  if (MODE === 'held') await T('touchStart', [hold]);
  if (MODE === 'stuck') await p.evaluate(() => { const cv = document.querySelector('canvas'), r = cv.getBoundingClientRect(); cv.dispatchEvent(new PointerEvent('pointerdown', { pointerId: 77, isPrimary: true, pointerType: 'touch', clientX: r.left + 20, clientY: r.top + 200, bubbles: true })); });
  // reuse: no lift reaches the game and every new finger has the lost finger's pointer id (seen in the Android app)
  if (MODE === 'reuse') await p.evaluate(() => { for (const ty of ['pointerdown', 'pointermove', 'pointerup', 'pointercancel']) addEventListener(ty, (e) => { if (!e.isTrusted) return; e.stopImmediatePropagation(); if (ty === 'pointerup' || ty === 'pointercancel') return; e.target.dispatchEvent(new PointerEvent(ty, { pointerId: 1, isPrimary: true, pointerType: 'touch', clientX: e.clientX, clientY: e.clientY, bubbles: true })); }, true); });
  const tap = async (x, y) => { const q = { x: X(x), y: Y(y), id: 1 }; await T('touchStart', MODE === 'held' ? [hold, q] : [q]); await p.waitForTimeout(60); await T('touchEnd', [q]); await p.waitForTimeout(500); };
  const G = (f, a) => p.evaluate(f, a); let k = 0; const res = [];
  const step = async (name, act, check, arg) => { await act(); const ok = await G(check, arg); res.push({ name, ok }); await p.screenshot({ path: path.join(out, `${String(++k).padStart(2, '0')}-${name}.jpg`), quality: 80 }); };
  const ctr = (r) => (r.s ? [r.x + r.s / 2, r.y + r.s / 2] : [r.x + r.w / 2, r.y + r.h / 2]);
  let r = await G(() => window.__game.SKIPB()); await step('skip-lesson', () => tap(...ctr(r)), () => window.__game.save.ftue === true);
  r = await G(() => window.__game.MUTE()); await step('sound-off', () => tap(...ctr(r)), () => window.__game.save.muted === true);
  await step('sound-on', () => tap(...ctr(r)), () => window.__game.save.muted === false);
  await G(() => { const s = window.__game.save; s.n = 6; }); // the village needs a home region: six friends saved by the earlier runs of this audit
  await G(() => { const G = window.__game, ids = G.cfg.friends.map((f) => f.id); G.testShelf(6, ids, ids.map(() => ['hat'])); G.view = 'play'; });
  r = await G(() => window.__game.SHELFB()); await step('friends-open', () => tap(...ctr(r)), () => window.__game.view === 'shelf');
  await step('page-next', () => tap(656, 75), () => window.__game.vilPage === 1);
  await step('page-back', () => tap(64, 75), () => window.__game.vilPage === 0);
  await step('chip-3', () => tap(16 + 2 * 100 + 44, 1300), () => window.__game.vilPage === 2);
  await step('chip-1', () => tap(16 + 44, 1300), () => window.__game.vilPage === 0);
  const sp = await G(() => window.__game.villageSpots()[0]); await step('tap-friend', () => tap(sp[0], sp[1] - 110 * sp[2]), () => window.__game.save.learned.includes('vilTap'));
  r = await G(() => window.__game.LANGB()); const l0 = await G(() => window.__game.lang); await step('language', () => tap(...ctr(r)), (l0) => window.__game.lang !== l0, l0);
  for (let i = 0; i < 7; i++) await tap(...ctr(r)); res.push({ name: 'language-back-to-en', ok: await G(() => window.__game.lang === 'en') });
  r = await G(() => window.__game.SHELFB()); await step('friends-close', () => tap(...ctr(r)), () => window.__game.view === 'play');
  r = await G(() => window.__game.GIFTB()); await step('gift-pill', () => tap(...ctr(r)), () => window.__game.view === 'play' || window.__game.view === 'gift');
  if (MODE === 'held') await T('touchEnd', [hold]);
  console.log(JSON.stringify({ mode: MODE, errs, fails: res.filter((x) => !x.ok).map((x) => x.name), steps: res.length }));
  await b.close(); srv.close();
})();
