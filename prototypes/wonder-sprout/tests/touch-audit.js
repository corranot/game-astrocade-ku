// PROTOTYPE - NOT FOR PRODUCTION
// Real-touch playtest audit at 360x780: CDP touch events (as in the Android app), one finger-lift the app swallowed
// injected first, then the real flow: first fling, nova tap, egg hatch, plant and evolve drawers, a raid, the dock
// drawers, sound and language. A shot per step. Exits 1 on any failed check.
// Usage: node prototypes/wonder-sprout/tests/touch-audit.js <outDir>   (PRE=1: only the stuck-finger check)
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const dir = path.join(__dirname, '..'), out = path.resolve(process.argv[2] || 'touch'); fs.mkdirSync(out, { recursive: true });
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json' };
const cfgJson = fs.readFileSync(path.join(dir, 'game_config.json'), 'utf8');
const stub = `window.gameConfig = ${cfgJson};
window.lib = { showGameParameters() {}, log() {}, haptics: { play() {}, start() {}, stop() {} }, shouldUseTouchControls: () => true,
  async getUserGameState() { return { state: null }; }, async saveUserGameState() { return {}; },
  async addPlayerScoreToLeaderboard() { return {}; }, async share() {} };
addEventListener('load', () => window.run('play'));`;
const server = http.createServer((q, r) => {
  let u = decodeURIComponent(q.url.split('?')[0]); if (u === '/') u = '/index.html';
  fs.readFile(path.join(dir, u), (e, d) => {
    if (e) { r.writeHead(404); return r.end(); }
    if (u === '/index.html') d = Buffer.from(String(d).replace('<script type="module"', `<script>${stub}</script><script type="module"`));
    r.writeHead(200, { 'content-type': TYPES[path.extname(u)] || 'application/octet-stream' }); r.end(d);
  });
});
let fails = 0; const ok = (what, pass, got) => { console.log(pass ? 'ok  ' : 'FAIL', what, got === undefined ? '' : JSON.stringify(got)); if (!pass) fails++; };

(async () => {
  await new Promise((r) => server.listen(0, r));
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 360, height: 780 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
  const pg = await ctx.newPage(); const errs = [];
  pg.on('pageerror', (e) => errs.push(String(e))); pg.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  await pg.goto(`http://127.0.0.1:${server.address().port}/`);
  await pg.waitForFunction(() => window.__ws && window.__ws.loaded, null, { timeout: 30000 }); await pg.waitForTimeout(1500);
  const box = await pg.evaluate(() => { const r = document.getElementById('c').getBoundingClientRect(), v = __ws.VIEW, k = r.width / v.w; return { x: r.left + v.dx * k, y: r.top + v.dy * k, k }; });
  const P = (x, y) => [box.x + x * box.k, box.y + y * box.k];
  const cdp = await ctx.newCDPSession(pg);
  // STUCK=1: the browser itself keeps one finger down (its lift never came), so every later touch is non-primary
  const HELD = process.env.STUCK ? [{ x: 6, y: 390, id: 9 }] : []; let lastT = [0, 0];
  const tch = (type, x, y) => { if (type !== 'touchEnd') lastT = [x, y]; return cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? (HELD.length ? [{ x: lastT[0], y: lastT[1], id: 1 }] : []) : HELD.concat([{ x, y, id: 1 }]) }); };
  if (HELD.length) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: HELD }); await pg.waitForTimeout(600); }
  const tap = async (x, y) => { const [a, c] = P(x, y); await tch('touchStart', a, c); await pg.waitForTimeout(50); await tch('touchEnd'); await pg.waitForTimeout(60); };
  const drag = async (x0, y0, x1, y1) => { const [a, c] = P(x0, y0), [d, e] = P(x1, y1); await tch('touchStart', a, c); for (let i = 1; i <= 12; i++) { await tch('touchMove', a + (d - a) * i / 12, c + (e - c) * i / 12); await pg.waitForTimeout(20); } await pg.waitForTimeout(120); await tch('touchEnd'); };
  const ev = (f, a) => pg.evaluate(f, a);
  const shot = (n) => pg.screenshot({ path: path.join(out, n + '.jpg'), type: 'jpeg', quality: 85 });
  const rect = (k) => ev((k) => window.__ws.ui.rects[k], k);
  const st = () => ev(() => { const s = __ws.state; return { flings: s.stats.flings, gems: s.starGems, eggs: s.eggs.length, critters: s.critters.length, ftue: s.ftue.done, open: __ws.ui.open, sound: s.sound, hero: __ws.gameplay.hero.mode }; });

  // a finger whose lift the app swallowed: a pointerdown with no pointerup
  await ev(() => { const c = document.getElementById('c'), r = c.getBoundingClientRect(); c.dispatchEvent(new PointerEvent('pointerdown', { pointerId: 77, isPrimary: true, pointerType: 'touch', clientX: r.left + r.width / 2, clientY: r.top + r.height * 0.6, bubbles: true })); });
  await shot('01-start-stuck-finger');
  let a = await st();
  const hero = await ev(() => ({ x: __ws.gameplay.hero.x, y: __ws.gameplay.hero.y }));
  await drag(hero.x, hero.y, hero.x + 30, hero.y + 160); await pg.waitForTimeout(160); await shot('02-first-fling');
  let a2 = await st(); ok('a real touch fling works after a swallowed lift', a2.flings > a.flings, [a.flings, a2.flings]);
  if (process.env.PRE) { await b.close(); server.close(); process.exit(fails ? 1 : 0); }
  await pg.waitForFunction(() => __ws.gameplay.hero.mode === 'rest', null, { timeout: 15000 }); await pg.waitForTimeout(700);
  await shot('03-ftue-nova');
  // nova: tap the geode inside its rhythm window
  const g0 = (await st()).gems;
  for (let i = 0; i < 3; i++) {
    const t = await ev(() => new Promise((res) => { const R = __ws.cfg.rhythm; const f = () => { const g = __ws.gameplay.targets.filter((k) => k.alive && (k.type === 'geode' || k.type === 'pinata')).sort((p, q) => p.y - q.y).pop(); if (!g) return res(null); const u = (g.phase % R.period) / R.period; if (u > 1 - R.window + 0.03) res({ x: g.x, y: g.y }); else requestAnimationFrame(f); }; f(); }));
    if (!t) break; await tap(t.x, t.y); await pg.waitForTimeout(400);
  }
  await shot('04-nova-burst'); await pg.waitForTimeout(1500);
  // more real flings, aimed at a different angle each time
  for (let i = 0; i < 6; i++) {
    await pg.waitForFunction(() => __ws.gameplay.hero.mode === 'rest', null, { timeout: 15000 }).catch(() => {});
    const h = await ev(() => ({ x: __ws.gameplay.hero.x, y: __ws.gameplay.hero.y })); await drag(h.x, h.y, h.x + (i % 3 - 1) * 70, h.y + 170);
    if (i === 2) { await pg.waitForTimeout(150); await shot('05-fling-flight'); }
  }
  a = await st(); ok('flings and taps earn star gems', a.gems > g0 && a.flings >= 6, a);
  // the egg: fast-forward only the warm-up timer, hatch with real taps on the nest
  await ev(() => { if (!__ws.state.eggs.length) __ws.kingdom.addEgg('meadow', 360, 700); const e = __ws.state.eggs[0]; e.warm = Math.max(e.warm, __ws.cfg.eggs ? 9999 : 9999); });
  await pg.waitForTimeout(1200); await shot('06-egg-ready');
  const c0 = (await st()).critters;
  for (let i = 0; i < 6 && (await st()).critters === c0; i++) { await tap(128, 912 - 34); await pg.waitForTimeout(300); }
  await pg.waitForTimeout(500); await shot('07-hatch'); await pg.waitForTimeout(1200);
  a = await st(); ok('tapping the nest by touch hatches the egg', a.critters > c0, [c0, a.critters]);
  // dock drawers by touch (gems topped up so every button has something to buy)
  await ev(() => { __ws.state.starGems += 20000; }); await pg.waitForTimeout(800);
  for (const [i, n] of [[0, 'hatchery'], [1, 'kingdom'], [2, 'evolution']]) {
    await tap(24 + i * 232 + 104, 1040 + 88); await pg.waitForTimeout(800); a = await st();
    ok(`the ${n} dock button opens its drawer`, a.open === n, a.open); await shot(`08-drawer-${n}`);
    if (n === 'kingdom') { const r = await rect('plant'); if (r) { const p0 = await ev(() => __ws.state.landmarks.filter((l) => l.built).length + (__ws.state.planted ? 1 : 0)); await tap(r.x + r.w / 2, r.y + r.h / 2); await pg.waitForTimeout(900); const p1 = await ev(() => __ws.state.landmarks.filter((l) => l.built).length + (__ws.state.planted ? 1 : 0)); ok('the plant button works by touch', p1 > p0, [p0, p1]); await shot('09-planted'); }
      const rr = await rect('rush'); if (rr) { const g1 = (await st()).gems; await tap(rr.x + rr.w / 2, rr.y + rr.h / 2); await pg.waitForTimeout(900); const g2 = (await st()).gems; ok('the Fill it button spends gems on the landmark by touch', g2 < g1, [g1, g2]); await shot('09-fill-it'); } }
    if (n === 'evolution') { const r = await rect('evo0'); if (r) { const s0 = await ev(() => JSON.stringify(__ws.state.critters.map((c) => c.stage))); await tap(r.x + r.w / 2, r.y + r.h / 2); await pg.waitForTimeout(500); await shot('10-evolve'); await pg.waitForTimeout(1200); const s1 = await ev(() => JSON.stringify(__ws.state.critters.map((c) => c.stage))); ok('the evolve button works by touch', s0 !== s1, [s0, s1]); } }
    // close by tapping the same dock button again, else the open area
    await tap(24 + i * 232 + 104, 1040 + 88); await pg.waitForTimeout(600);
    if ((await st()).open) { await tap(360, 300); await pg.waitForTimeout(600); }
    ok(`the ${n} drawer closes by touch`, !(await st()).open, (await st()).open);
  }
  // sound button
  const sr = await rect('sound'); if (sr) { const s0 = (await st()).sound; await tap(sr.x + sr.w / 2, sr.y + sr.h / 2); ok('the sound button toggles by touch', (await st()).sound !== s0); await tap(sr.x + sr.w / 2, sr.y + sr.h / 2); }
  // sky pirates: weak points broken by touch
  await ev(() => __ws.gameplay.startRaid()); await pg.waitForTimeout(2500); await shot('11-raid');
  let hits = 0;
  for (let i = 0; i < 12; i++) { const wk = await ev(() => { const r = __ws.gameplay.raid; const k = r && r.weak.find((q) => q.hp > 0); return k ? { x: k.x, y: k.y } : null; }); if (!wk) break; await tap(wk.x, wk.y); hits++; await pg.waitForTimeout(250); }
  await shot('12-raid-break'); await pg.waitForTimeout(1500);
  ok('the raid is beaten with touch taps', await ev(() => { const r = __ws.gameplay.raid; return !r || r.weak.every((q) => q.hp <= 0); }), hits);
  // a second swallowed lift mid-session, then a fling still works
  await ev(() => { const c = document.getElementById('c'), r = c.getBoundingClientRect(); c.dispatchEvent(new PointerEvent('pointerdown', { pointerId: 78, isPrimary: true, pointerType: 'touch', clientX: r.left + 20, clientY: r.top + r.height * 0.5, bubbles: true })); });
  await pg.waitForFunction(() => __ws.gameplay.hero.mode === 'rest', null, { timeout: 15000 }).catch(() => {});
  a = await st(); const h2 = await ev(() => ({ x: __ws.gameplay.hero.x, y: __ws.gameplay.hero.y })); await drag(h2.x, h2.y, h2.x - 40, h2.y + 170); await pg.waitForTimeout(200);
  a2 = await st(); ok('a fling works after a second swallowed lift mid-session', a2.flings > a.flings, [a.flings, a2.flings]);
  // language sheet
  const tr = await rect('track'); if (tr) { await tap(tr.x + tr.w / 2, tr.y + tr.h / 2); await pg.waitForTimeout(700); ok('the progress track opens the language sheet by touch', await ev(() => !!__ws.ui.sheet)); await shot('13-language-sheet');
    const li = await rect('lang_id'); await tap(li.x + li.w / 2, li.y + li.h / 2); await pg.waitForTimeout(500); ok('a language button switches the language by touch', await ev(() => __ws.ui.lang === 'id' || __ws.state.lang === 'id')); await shot('13b-language-id');
    const le = await rect('lang_en'); await tap(le.x + le.w / 2, le.y + le.h / 2); await pg.waitForTimeout(300);
    const mu = await rect('music'); const m0 = await ev(() => !!__ws.state.musicOff); await tap(mu.x + mu.w / 2, mu.y + mu.h / 2); await pg.waitForTimeout(300); ok('the music button toggles by touch', (await ev(() => !!__ws.state.musicOff)) !== m0); await tap(mu.x + mu.w / 2, mu.y + mu.h / 2);
    await tap(360, 1150); await pg.waitForTimeout(500); ok('tapping outside closes the sheet by touch', await ev(() => !__ws.ui.sheet)); }
  await shot('14-end');
  ok('no page errors', errs.length === 0, errs.slice(0, 5));
  console.log(fails ? `${fails} FAILED` : 'all passed', out);
  await b.close(); server.close(); process.exit(fails ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
