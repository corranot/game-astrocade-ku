// PROTOTYPE - NOT FOR PRODUCTION
// Ice Chip Rescue playtest: one full friend loop with real pointer input at 360x780 (chip, warm, dress, cocoa),
// a shot at each beat. Usage: node playtest.js [game dir] [shot dir] [friend n] [lang]. Exits 1 on any failed check.
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const dir = process.argv[2] || __dirname, out = process.argv[3] || require('os').tmpdir() + '/ice-playtest', n = +(process.argv[4] || 0), lang = process.argv[5] || 'en'; fs.mkdirSync(out, { recursive: true });
const T = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp', '.mp3': 'audio/mpeg', '.woff2': 'font/woff2' };
const srv = http.createServer((q, r) => { const f = path.join(dir, decodeURIComponent(q.url.split('?')[0]).replace(/^\/$/, '/index.html')); fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); } else { r.writeHead(200, { 'content-type': T[path.extname(f)] || 'application/octet-stream' }); r.end(d); } }); });
(async () => {
  await new Promise((r) => srv.listen(0, r)); const b = await chromium.launch();
  const TOUCH = !!process.env.TOUCH; // TOUCH=1: real touch events (as in the Android app), with one lost finger-lift injected first
  const ctx = await b.newContext({ viewport: { width: 360, height: 780 }, deviceScaleFactor: 2, hasTouch: TOUCH, isMobile: TOUCH });
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(String(e))); p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  const extra = JSON.parse(process.argv[6] || '{}'); // more save fields, e.g. '{"firstDay":20200101}' for a friend of the day
  await p.addInitScript(([n, lang, extra]) => { window.__saved = { game: 'ice', progressVersion: 1, n, ftue: n > 0, lang, ...extra }; window.__noBox = true; }, [n, lang, extra]);
  await p.goto(`http://127.0.0.1:${srv.address().port}/index.html?local`);
  await p.waitForFunction(() => window.__game && window.__game.S && !window.__game.booting(), null, { timeout: 15000 });
  await p.waitForTimeout(1500);
  const shot = (k) => p.screenshot({ path: path.join(out, `${k}.jpg`), quality: 85 });
  const box = await p.evaluate(() => { const c = document.querySelector('canvas').getBoundingClientRect(); return { x: c.left, y: c.top, w: c.width, h: c.height }; });
  const B = await p.evaluate(() => window.__game.cfg.bar), off = await p.evaluate(() => window.__game.OFF || 0);
  const X = (x) => box.x + x / 720 * box.w, Y = (y) => box.y + (y + off) / (1280 + 2 * off) * box.h;
  const st = () => p.evaluate(() => { const S = window.__game.S; return { k: S.k, n: S.n, mean: S.warm ? S.warm.mean : null, worn: S.stamps.length, rt: S.reveal ? S.reveal.t : 0, stars: S.score.stars, sc: S.score }; });
  const cdp = TOUCH ? await ctx.newCDPSession(p) : null, MODE = process.env.MODE || (process.env.STUCK ? 'held' : 'stuck'), held = MODE === 'held' ? [{ x: box.x + 5, y: box.y + box.h / 2, id: 0 }] : [], tch = (type, x = tch.x, y = tch.y) => { tch.x = x; tch.y = y; return cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [{ x, y, id: 1 }] : [...held, { x, y, id: 1 }] }); }; // touchEnd lists only the finger that lifts
  // STUCK=1: the browser itself holds a touch, so every later touch is a second, non-primary one
  if (TOUCH && MODE === 'held') await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: held });
  // MODE=reuse: the worst lost-lift case seen in the Android app: no lift ever reaches the game and every new finger
  // comes with the same pointer id as the lost one
  if (TOUCH && MODE === 'reuse') await p.evaluate(() => { for (const ty of ['pointerdown', 'pointermove', 'pointerup', 'pointercancel']) addEventListener(ty, (e) => { if (!e.isTrusted) return; e.stopImmediatePropagation(); if (ty === 'pointerup' || ty === 'pointercancel') return; e.target.dispatchEvent(new PointerEvent(ty, { pointerId: 1, isPrimary: true, pointerType: 'touch', clientX: e.clientX, clientY: e.clientY, bubbles: true })); }, true); });
  else if (TOUCH && MODE === 'stuck') await p.evaluate(() => { const c = document.querySelector('canvas'), r = c.getBoundingClientRect(); c.dispatchEvent(new PointerEvent('pointerdown', { pointerId: 77, isPrimary: true, pointerType: 'touch', clientX: r.left + 5, clientY: r.top + r.height / 2, bubbles: true })); }); // a lift the app swallowed
  const drag = TOUCH ? async (pts, ms = 16) => { await tch('touchStart', X(pts[0][0]), Y(pts[0][1])); for (const [x, y] of pts.slice(1)) { await tch('touchMove', X(x), Y(y)); await p.waitForTimeout(ms); } await tch('touchEnd'); } : async (pts, ms = 16) => { await p.mouse.move(X(pts[0][0]), Y(pts[0][1])); await p.mouse.down(); for (const [x, y] of pts.slice(1)) { await p.mouse.move(X(x), Y(y)); await p.waitForTimeout(ms); } await p.mouse.up(); };
  const tap = TOUCH ? async (x, y) => { await tch('touchStart', X(x), Y(y)); await p.waitForTimeout(40); await tch('touchEnd'); } : async (x, y) => { await p.mouse.move(X(x), Y(y)); await p.mouse.down(); await p.waitForTimeout(40); await p.mouse.up(); };
  await shot('1-start'); const t0 = Date.now(); const log = {};
  // chip: slow sweeps across every row (slow enough that the pick never slips inside the line)
  let pass = 0;
  while ((await st()).k === 'carve' && pass < 3) {
    for (let y = B.y - 6; y < B.y + B.h + 10 && (await st()).k === 'carve'; y += 20) {
      const pts = []; for (let j = 0; j <= 30; j++) pts.push([B.x - 14 + (B.w + 28) * j / 30, y + (j % 2) * 3]); await drag(pts, 14);
      if (pass === 0 && y > B.y + B.h * 0.5 && !log.mid) { log.mid = 1; await shot('2-chip-mid'); }
    }
    pass++;
    const done = await p.evaluate(() => { const G = window.__game; return G.S.k === 'carve' && G.checkShown && G.checkShown(); });
    if (done) { const c = await p.evaluate(() => window.__game.CHECK()); await tap(c.x + c.s / 2, c.y + c.s / 2); }
  }
  log.chipSecs = (Date.now() - t0) / 1000; await p.waitForTimeout(1300); await shot('3-warm-start'); const t1 = Date.now();
  const F = await p.evaluate(() => { const S = window.__game.S; return S.ffit; });
  let shotHalf = false;
  for (let i = 0; i < 40 && (await st()).k === 'smooth'; i++) {
    const pts = []; const yy = B.y + F.y + (i % 8) * F.h / 7; for (let j = 0; j <= 20; j++) pts.push([B.x + F.x - 10 + (F.w + 20) * j / 20, yy + 56 + Math.sin(j) * 14]); await drag(pts, 14);
    const s = await st(); if (!shotHalf && s.mean !== null && s.mean < 0.5) { shotHalf = true; await shot('4-warm-half'); }
  }
  log.warmSecs = (Date.now() - t1) / 1000; await p.waitForTimeout(700); await shot('5-dress-tray'); const t2 = Date.now();
  const trays = await p.evaluate(() => window.__game.trayRects());
  const fav = await p.evaluate(() => window.__game.S.friend.fav);
  const it = trays.find((r) => r.id === 'dress:' + fav) || trays[0]; await tap(it.x, it.y); await p.waitForTimeout(500);
  const it2 = trays.find((r) => r.id === 'dress:scarf' && r.id !== it.id) || trays.find((r) => r.id === 'dress:hat'); await tap(it2.x, it2.y); await p.waitForTimeout(350); await shot('6-dressed');
  for (let i = 0; i < 40 && (await st()).k === 'stamp'; i++) await p.waitForTimeout(100);
  log.dressSecs = (Date.now() - t2) / 1000; await p.waitForTimeout(900); await shot('7-cocoa-drop');
  for (let i = 0; i < 60 && (await st()).rt < 3.7; i++) await p.waitForTimeout(100);
  await shot('8-result'); log.revealAt = (Date.now() - t0) / 1000; log.state = await st();
  if (n % 6 === 5) { // the sixth friend: the region ribbon, then the village spotlight on the Friends button
    await p.waitForFunction(() => window.__game.S.reveal && window.__game.S.reveal.t > 3.3, null, { timeout: 10000 }); await shot('8b-region');
    await p.waitForFunction(() => window.__game.S.reveal && window.__game.S.reveal.t > 6.5, null, { timeout: 10000 }); await shot('8c-village-hint');
    await p.evaluate(() => { window.__game.S.reveal.hold = true; });
  }
  await tap(360, 1028); await p.waitForTimeout(1500); await shot('9-next-friend');
  log.loopSecs = (Date.now() - t0) / 1000; log.next = (await st());
  console.log(JSON.stringify({ errs, off, ...log }));
  const fails = [];
  if (errs.length) fails.push('page errors: ' + errs.join(' | '));
  if (log.state.k !== 'bath' || log.state.worn < 1) fails.push('the loop did not reach the cocoa with something worn');
  if (log.state.stars < 2) fails.push('a careful rescue earned fewer than 2 stars');
  if (log.loopSecs > 60) fails.push('one friend took over 60 s');
  if (log.next.n !== n + 1 || log.next.k !== 'carve') fails.push('Next did not bring the next frozen friend');
  console.log(fails.length ? 'FAIL\n' + fails.join('\n') : 'playtest: all ok'); process.exitCode = fails.length ? 1 : 0;
  await b.close(); srv.close();
})();
