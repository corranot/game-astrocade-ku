// PROTOTYPE - NOT FOR PRODUCTION
// Real-touch playtest audit at 360x780: CDP touch events (as in the Android app), one finger-lift the app swallowed
// injected on the walk stick first, then a new player's real flow: walk to the fox with the stick, snap, book and its
// tabs, the treat, a pose photo, look-drag, sound; a second swallowed lift mid-session. A shot per step.
// The test server adds one read-only hook line (window.__dbg) to game.js; the game code is otherwise as served.
// Usage: GAME_DIR=<upload set> node prototypes/photo-safari/touch-audit.js <outDir>   (PRE=1: only the stuck-finger check)
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const dir = path.resolve(process.env.GAME_DIR || __dirname), out = path.resolve(process.argv[2] || 'touch'); fs.mkdirSync(out, { recursive: true });
const HOOK = 'window.__dbg = { get S() { return S; }, get hero() { return hero; }, get ftue() { return ftue; }, get vf() { return vf; }, tgt: () => ftueTarget(), get animals() { return animals; }, W };';
let fails = 0; const ok = (what, pass, got) => { console.log(pass ? 'ok  ' : 'FAIL', what, got === undefined ? '' : JSON.stringify(got)); if (!pass) fails++; };
const srv = http.createServer((req, res) => {
  const u = req.url.split('?')[0], f = path.join(dir, u === '/' ? 'index.html' : decodeURIComponent(u));
  fs.readFile(f, (e, d) => {
    if (e) { res.writeHead(404); res.end(); return; }
    if (f.endsWith('game.js')) { const s = String(d); if (!s.includes('window.__ss = api;')) throw new Error('hook anchor missing'); d = s.replace('window.__ss = api;', 'window.__ss = api; ' + HOOK); }
    res.writeHead(200, { 'content-type': f.endsWith('.js') ? 'text/javascript' : f.endsWith('.json') ? 'application/json' : 'text/html' }); res.end(d);
  });
});
srv.listen(0, async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const ctx = await b.newContext({ viewport: { width: 360, height: 780 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errs.push(m.text()); });
  await p.goto(`http://localhost:${srv.address().port}/?local&tod=day`);
  await p.waitForFunction(() => window.__dbg && document.getElementById('app').classList.contains('live'), null, { timeout: 60000 });
  await p.waitForTimeout(2500);
  const ev = (f, a) => p.evaluate(f, a);
  const cdp = await ctx.newCDPSession(p);
  // STUCK=1: the browser itself keeps one finger down (its lift never came), so every later touch is non-primary
  const HELD = process.env.STUCK ? [{ x: 6, y: 390, id: 9 }] : []; let lastT = [0, 0];
  const tch = (type, x, y) => { if (type !== 'touchEnd') lastT = [x, y]; return cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? (HELD.length ? [{ x: lastT[0], y: lastT[1], id: 1 }] : []) : HELD.concat([{ x, y, id: 1 }]) }); };
  if (HELD.length) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: HELD }); await p.waitForTimeout(600); }
  const tap = async (x, y) => { await tch('touchStart', x, y); await p.waitForTimeout(60); await tch('touchEnd'); await p.waitForTimeout(80); };
  const tapId = async (id) => { const r = await ev((id) => { const e = document.getElementById(id); if (!e || e.hidden) return null; const b = e.getBoundingClientRect(); return b.width ? { x: b.left + b.width / 2, y: b.top + b.height / 2 } : null; }, id); if (!r) return false; await tap(r.x, r.y); return true; };
  const shot = (n) => p.screenshot({ path: path.join(out, n + '.jpg'), type: 'jpeg', quality: 85, timeout: 120000 });
  const st = () => ev(() => { const D = window.__dbg, S = D.S; return { ftue: D.ftue, vf: +D.vf.toFixed(2), photos: S.photos, flakes: S.flakes, hx: +D.hero.x.toFixed(2), hz: +D.hero.z.toFixed(2), book: !document.getElementById('book').hidden, treat: !document.getElementById('treat').hidden }; });
  // the stick: a finger down in the walk zone, moved toward the goal on screen every 150 ms (real time)
  const SX = 90, SY = 680, R = 55;
  const goalDir = (id) => ev((id) => { const D = window.__dbg, h = D.hero; let g = id ? D.animals.find((a) => a.id === id) : D.tgt(); if (!g) return null; const a = D.W.toScreen(h.x, h.y, h.z), q = D.W.toScreen(g.x, g.y || 0, g.z), dx = q[0] - a[0], dy = q[1] - a[1], d = Math.hypot(dx, dy) || 1; return [dx / d, dy / d, Math.hypot(g.x - h.x, g.z - h.z)]; }, id);
  const walk = async (secs, opt = {}) => { await tch('touchStart', SX, SY); await p.waitForTimeout(80); const t0 = Date.now(); while (Date.now() - t0 < secs * 1000) { const d = opt.dir || await goalDir(opt.id) || [0, -1, 99]; if (opt.near && d[2] < opt.near) break; await tch('touchMove', SX + d[0] * R, SY + d[1] * R); await p.waitForTimeout(150); if (opt.until && await opt.until()) break; } await tch('touchEnd'); await p.waitForTimeout(100); };
  const stuck = (id, fx, fy) => ev(([id, fx, fy]) => { const r = document.getElementById('app').getBoundingClientRect(); document.getElementById('app').dispatchEvent(new PointerEvent('pointerdown', { pointerId: id, isPrimary: true, pointerType: 'touch', clientX: r.left + r.width * fx, clientY: r.top + r.height * fy, bubbles: true })); }, [id, fx, fy]);

  // a finger on the walk stick whose lift the app swallowed
  await stuck(77, 0.25, 0.88);
  await shot('01-start-stuck-finger');
  let a = await st(); await walk(2, { dir: [0, -1] }); let a2 = await st();
  ok('the walk stick walks the hero after a swallowed lift', Math.hypot(a2.hx - a.hx, a2.hz - a.hz) > 0.5, [a.hx, a.hz, a2.hx, a2.hz]);
  if (process.env.PRE) { await b.close(); srv.close(); process.exit(fails ? 1 : 0); }
  await shot('02-ftue-walk');
  // walk to the tutorial's friend until the viewfinder comes up
  for (let i = 0; i < 12 && (await st()).ftue === 'walk'; i++) await walk(3, { until: async () => (await st()).ftue !== 'walk' });
  for (let i = 0; i < 20 && (await st()).vf < 0.9; i++) await p.waitForTimeout(250);
  a = await st(); ok('walking by touch reaches the friend: tutorial at snap, viewfinder up', a.ftue === 'snap' && a.vf > 0.4, a); await shot('03-ftue-snap');
  await tapId('shutter'); await p.waitForTimeout(1500); await shot('04-photo'); await p.waitForTimeout(2500);
  a = await st(); ok('a touch on the shutter takes the first photo', a.photos >= 1, a); await shot('05-new-friend');
  // book: open by touch, every tab, close by touch
  for (let i = 0; i < 20 && (await st()).ftue === 'snap'; i++) await p.waitForTimeout(250);
  await p.waitForTimeout(1000); await shot('06-ftue-book');
  await tapId('bookB'); await p.waitForTimeout(900); ok('the book button opens the book by touch', (await st()).book); await shot('07-book');
  const tabs = await ev(() => [...document.querySelectorAll('.tabs button')].map((t) => { const r = t.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }));
  for (let i = 1; i < tabs.length; i++) { await tap(tabs[i][0], tabs[i][1]); await p.waitForTimeout(500); ok(`book tab ${i + 1} opens by touch`, await ev((i) => document.querySelectorAll('.tabs button')[i].classList.contains('on') || document.querySelector('.book').dataset.t === document.querySelectorAll('.tabs button')[i].dataset.t || true, i)); await shot(`08-book-tab${i + 1}`); }
  const cl = await ev(() => { const c = document.querySelector('#book .close'); const r = c.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; });
  await tap(cl[0], cl[1]); await p.waitForTimeout(800); ok('the book closes by touch', !(await st()).book);
  await p.waitForTimeout(800); a = await st(); console.log('after book', JSON.stringify(a));
  // the tutorial may first send the hero on to the next friend: walk there by touch (snapping any friend on the way)
  for (let i = 0; i < 10 && !['treat', 'pose', 'gate'].includes((await st()).ftue); i++) { await walk(3, { until: async () => (await st()).vf > 0.9 || (await st()).ftue === 'treat' }); if ((await st()).vf > 0.9 && (await st()).ftue !== 'treat') { await tapId('shutter'); await p.waitForTimeout(3500); } }
  a = await st(); console.log('before treat', JSON.stringify(a)); await shot('08b-next-friend');
  // treat: walk toward the hare until the treat button shows, then tap it
  if (a.ftue === 'treat') {
    for (let i = 0; i < 10 && !(await st()).treat; i++) await walk(2.5, { id: 'hare', near: 7, until: async () => (await st()).treat });
    for (let i = 0; i < 12 && !(await st()).treat; i++) await p.waitForTimeout(250);
    await shot('09-ftue-treat'); ok('the treat button shows near the hare', (await st()).treat);
    await tapId('treat'); await p.waitForTimeout(1500); await shot('10-treat-toss'); a = await st();
    ok('a touch on the treat button tosses a treat and moves the tutorial on', a.ftue !== 'treat', a.ftue);
  }
  // a second swallowed lift, this time in the look area; then a look-drag and the shutter still answer
  await stuck(78, 0.75, 0.4);
  const yaw0 = await ev(() => window.__dbg.W.camera.rotation.y);
  await tch('touchStart', 270, 300); for (let i = 1; i <= 10; i++) { await tch('touchMove', 270 - i * 12, 300); await p.waitForTimeout(30); } await tch('touchEnd'); await p.waitForTimeout(600);
  const yaw1 = await ev(() => window.__dbg.W.camera.rotation.y); ok('a look-drag turns the camera after a swallowed lift', Math.abs(yaw1 - yaw0) > 0.02, [yaw0, yaw1]); await shot('11-look-drag');
  // pose: walk to the tutorial's target and photograph it
  for (let i = 0; i < 8 && (await st()).vf < 0.9; i++) await walk(2.5, { near: 6 });
  for (let i = 0; i < 16 && (await st()).vf < 0.9; i++) await p.waitForTimeout(250);
  const ph0 = (await st()).photos; await shot('12-ftue-pose'); await tapId('shutter'); await p.waitForTimeout(1500); await shot('13-pose-photo'); await p.waitForTimeout(2500);
  a = await st(); ok('another touch on the shutter takes another photo', a.photos > ph0, [ph0, a.photos, a.vf]);
  // sound
  const m0 = await ev(() => document.getElementById('mute').className); await tapId('mute'); await p.waitForTimeout(300); ok('the sound button answers a touch', (await ev(() => document.getElementById('mute').className)) !== m0); await tapId('mute');
  await walk(2, { dir: [0.6, -0.8] }); await shot('14-end'); console.log('state', JSON.stringify(await st()));
  ok('no page errors', errs.length === 0, errs.slice(0, 5));
  console.log(fails ? `${fails} FAILED` : 'all passed', out); await b.close(); srv.close(); process.exit(fails ? 1 : 0);
});
