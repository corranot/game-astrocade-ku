// PROTOTYPE - NOT FOR PRODUCTION
// Real-touch playtest audit at 360x780: CDP touch events (as in the Android app), one finger-lift the app swallowed
// injected first, then a new player's real flow: first screen, FTUE, mowing garden 1 with the touch stick, the
// result card and Next garden, garden 2, then Shop, gift, album, sound. A shot per step. Exits 1 on any failed check.
// Usage: node prototypes/mow-mow-meadow/touch-audit.js <outDir>   (PRE=1: only the stuck-finger check)
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const dir = path.resolve(process.env.GAME_DIR || __dirname), out = path.resolve(process.argv[2] || 'touch'); fs.mkdirSync(out, { recursive: true });
let fails = 0; const ok = (what, pass, got) => { console.log(pass ? 'ok  ' : 'FAIL', what, got === undefined ? '' : JSON.stringify(got)); if (!pass) fails++; };
const srv = http.createServer((req, res) => { const f = path.join(dir, decodeURIComponent(req.url.split('?')[0])); fs.readFile(f, (e, d) => { if (e) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'content-type': f.endsWith('.js') ? 'text/javascript' : f.endsWith('.json') ? 'application/json' : 'text/html' }); res.end(d); }); });
srv.listen(0, async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const ctx = await b.newContext({ viewport: { width: 360, height: 780 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.goto(`http://localhost:${srv.address().port}/index.html?local&tier=0`);
  await p.waitForFunction(() => window.__game && window.__game.S.frames > 3 && window.__game.S.loaded, null, { timeout: 240000 });
  await p.waitForTimeout(1500);
  const ev = (f, a) => p.evaluate(f, a);
  const cdp = await ctx.newCDPSession(p);
  // STUCK=1: the browser itself keeps one finger down (its lift never came), so every later touch is non-primary
  const HELD = process.env.STUCK ? [{ x: 6, y: 390, id: 9 }] : []; let lastT = [0, 0];
  const tch = (type, x, y) => { if (type !== 'touchEnd') lastT = [x, y]; return cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? (HELD.length ? [{ x: lastT[0], y: lastT[1], id: 1 }] : []) : HELD.concat([{ x, y, id: 1 }]) }); };
  if (HELD.length) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: HELD }); await p.waitForTimeout(600); }
  const tap = async (x, y) => { await tch('touchStart', x, y); await p.waitForTimeout(60); await tch('touchEnd'); await p.waitForTimeout(80); };
  const tapEl = async (sel) => { const r = await ev((s) => { const e = typeof s === 'string' ? document.querySelector(s) : null; if (!e) return null; const b = e.getBoundingClientRect(); return b.width ? { x: b.left + b.width / 2, y: b.top + b.height / 2 } : null; }, sel); if (!r) return false; await tap(r.x, r.y); return true; };
  const shot = (n) => p.screenshot({ path: path.join(out, n + '.jpg'), type: 'jpeg', quality: 85, timeout: 120000 });
  const st = () => ev(() => { const G = window.__game, S = G.S, s = G.slot(); return { cur: S.cur, cov: s ? +G.L.coverage(s.g).toFixed(3) : 0, stars: s ? s.stars : 0, gate: s ? s.gateOpen : false, coins: S.save.coins, ftue: S.save.ftue, ftueDone: S.save.ftueDone, card: !!G.ui.el.querySelector('.rcpt:not([hidden]) .nx'), kx: +S.kart.x.toFixed(2), kz: +S.kart.z.toFixed(2), sheet: G.ui.sheetOpen ? G.ui.sheetOpen() : null, muted: S.save.mute }; });
  // the stick: a finger down at (cx, cy), moved toward the goal each 150 ms while the game runs in real time
  const CX = 180, CY = 600, R = 60;
  const goalDir = () => ev(() => { const G = window.__game, S = G.S, s = G.slot(), k = S.kart; if (!s) return null; let g = G.restGoal ? G.restGoal(s) : null; const cov = G.L.coverage(s.g); if (!g && s.gateOpen && (cov >= 1 || s.stars >= 3)) { if (k.z > s.oz) g = { x: s.dress.gate.x, z: s.dress.gate.z - 1.5 }; else { const nx = S.slots.get(S.cur + 1); if (nx) g = { x: 0, z: nx.oz + nx.g.d - 1 }; } } if (!g && cov < 1) { const q = G.L.nearestUncut(s.g, k.x - s.ox, k.z - s.oz); if (q) g = { x: s.ox + q.x, z: s.oz + q.z }; } if (!g) return null; const a = G.toScreen(k.x, 0, k.z), b = G.toScreen(g.x, 0, g.z), dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1; return [dx / d, dy / d]; }); // toward the goal as seen on screen
  const drive = async (secs, until, dirOverride) => { await tch('touchStart', CX, CY); const t0 = Date.now(); let last = [0, 0]; while (Date.now() - t0 < secs * 1000) { const d = dirOverride || await goalDir() || [0, -1]; last = d; await tch('touchMove', CX + d[0] * R, CY + d[1] * R); await p.waitForTimeout(150); if (until && await until()) break; } await tch('touchEnd'); return last; };

  // a finger whose lift the app swallowed: a pointerdown on the canvas with no pointerup
  await ev(() => { const c = document.querySelector('canvas'), r = c.getBoundingClientRect(); c.dispatchEvent(new PointerEvent('pointerdown', { pointerId: 77, isPrimary: true, pointerType: 'touch', clientX: r.left + r.width / 2, clientY: r.top + r.height * 0.4, bubbles: true })); });
  await shot('01-start-stuck-finger');
  let a = await st(); await drive(2.5, null, [0, -1]); let a2 = await st();
  ok('the touch stick drives Buzzy after a swallowed lift', Math.hypot(a2.kx - a.kx, a2.kz - a.kz) > 0.3, [a.kx, a.kz, a2.kx, a2.kz]);
  if (process.env.PRE) { await b.close(); srv.close(); process.exit(fails ? 1 : 0); }
  await shot('02-first-drive');
  // garden 1: mow by touch until the gate opens
  let n = 0; while (!(await st()).gate && n < 30) { await drive(4); n++; if (n === 2) await shot('03-mowing'); }
  a = await st(); ok('garden 1 mowed by touch opens the gate', a.gate && a.stars > 0, a); await shot('04-garden1-done');
  // drive out through the gate (the guide goal) until the next garden or the result card
  n = 0; while ((await st()).cur === a.cur && !(await st()).card && n < 20) { await drive(3, async () => (await st()).card); n++; }
  await p.waitForTimeout(1200); a2 = await st(); await shot('05-result-or-next');
  ok('driving through the gate reaches garden 2', a2.cur === a.cur + 1, [a.cur, a2.cur]);
  if (a2.card) { const c0 = a2.coins; await tapEl('.rcpt .nx'); await p.waitForTimeout(1500); ok('the daily gift Open button pays by touch', (await st()).coins > c0, [c0, (await st()).coins]); await shot('05b-daily-opened'); await p.waitForTimeout(2000); }
  await p.waitForTimeout(2500); await shot('06-garden2');
  a = await st(); await drive(6); a2 = await st(); ok('garden 2 mows by touch', a2.cov > a.cov, [a.cov, a2.cov]); await shot('07-garden2-mowing');
  // a second swallowed lift mid-session
  await ev(() => { const c = document.querySelector('canvas'), r = c.getBoundingClientRect(); c.dispatchEvent(new PointerEvent('pointerdown', { pointerId: 78, isPrimary: true, pointerType: 'touch', clientX: r.left + 30, clientY: r.top + r.height * 0.5, bubbles: true })); });
  await p.waitForTimeout(300); a = await st(); await drive(3, null, [1, 0]); a2 = await st(); console.log('stick', JSON.stringify(await ev(() => window.__game.S.stick))); ok('the stick still drives after a second swallowed lift', Math.hypot(a2.kx - a.kx, a2.kz - a.kz) > 0.3, [a.kx, a.kz, a2.kx, a2.kz]);
  // HUD buttons by touch
  const m0 = (await st()).muted; await tapEl('#app .mute, .mute'); await p.waitForTimeout(300); ok('the sound button toggles by touch', (await st()).muted !== m0, [m0, (await st()).muted]); await tapEl('#app .mute, .mute');
  const shopSel = await ev(() => { const e = window.__game.ui.E.shop; if (!e) return null; e.id = e.id || 'aShop'; return '#' + e.id; });
  const shopVis = shopSel && await ev((s) => document.querySelector(s).offsetWidth > 0, shopSel); console.log('shop button visible:', shopVis);
  if (shopVis) { await tapEl(shopSel); await p.waitForTimeout(900); await shot('08-shop'); ok('the Shop opens by touch', await ev(() => { const G = window.__game; return G.ui.sheetOpen(); })); 
    const tabs = await ev(() => { const t = window.__game.ui.E.tabs; return t ? [...t.querySelectorAll('button')].map((b, i) => { b.id = b.id || 'aTab' + i; return '#' + b.id; }) : []; });
    for (let i = 1; i < tabs.length; i++) { await tapEl(tabs[i]); await p.waitForTimeout(500); await shot('09-shop-tab' + i); }
    if (tabs.length) { await tapEl(tabs[0]); await p.waitForTimeout(500); }
    const buy = await ev(() => { const s = window.__game.ui.E.sheet; const b = s && [...s.querySelectorAll('.buy')].find((q) => !q.disabled && q.offsetWidth); if (!b) return null; b.id = b.id || 'aBuy'; return '#' + b.id; });
    if (buy) { const c0 = (await st()).coins; await tapEl(buy); await p.waitForTimeout(600); ok('a buy button in the Shop works by touch', (await st()).coins !== c0, [c0, (await st()).coins]); await shot('10-shop-bought'); }
    await ev(() => { const s = window.__game.ui.E.sheet, x = s && s.querySelector('.x, .close, [aria-label="close"]'); if (x) x.id = x.id || 'aClose'; });
    if (!(await tapEl('#aClose'))) await tap(180, 120); await p.waitForTimeout(700); ok('the Shop closes by touch', !(await ev(() => window.__game.ui.sheetOpen())));
  }
  const alb = await ev(() => { const e = window.__game.ui.E.album; if (!e || e.hidden || !e.offsetWidth) return null; e.id = e.id || 'aAlbum'; return '#' + e.id; });
  if (alb) { await tapEl(alb); await p.waitForTimeout(900); await shot('11-album'); ok('the album opens by touch', await ev(() => window.__game.ui.sheetOpen())); await tap(180, 120); await p.waitForTimeout(700); if (await ev(() => window.__game.ui.sheetOpen())) await ev(() => window.__game.ui.closeSheet()); }
  await shot('12-end'); a = await st(); console.log('state', JSON.stringify(a));
  ok('no page errors', errs.length === 0, errs.slice(0, 5));
  console.log(fails ? `${fails} FAILED` : 'all passed', out); await b.close(); srv.close(); process.exit(fails ? 1 : 0);
});
