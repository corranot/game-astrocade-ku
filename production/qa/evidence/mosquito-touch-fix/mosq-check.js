// Real-touch audit of 50 Ways to Kill an Immortal Mosquito: the pulled game in the host's sandboxed srcdoc iframe at
// 360x780, CDP touch only. A script-dispatched lost lift is injected first; STUCK=1 also keeps a browser-held finger
// down for the whole run (every later touch is non-primary). The game's state is read for timing and aim only.
// Usage: [STUCK=1] node mosq-check.js <game folder> <shots folder>
const { execFileSync } = require('child_process');
const fs = require('fs'), path = require('path'), os = require('os');
const { chromium } = require('playwright');
const dir = path.resolve(process.argv[2]), out = path.resolve(process.argv[3]); fs.mkdirSync(out, { recursive: true });
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'mq-')); fs.cpSync(dir, tmp, { recursive: true });
fs.appendFileSync(path.join(tmp, 'game.js'), '\nwindow.__G = () => G; window.__way = () => (G && G.state === "play" ? currentWay() : null);\n');
const bundle = execFileSync('npx', ['--yes', 'esbuild@0.24.0', path.join(tmp, 'game.js'), '--bundle', '--format=iife'], { encoding: 'utf8', maxBuffer: 64 << 20 });
const config = fs.readFileSync(path.join(dir, 'game_config.json'), 'utf8'), assets = fs.readFileSync(path.join(dir, 'asset_map.json'), 'utf8');
const host = `<script>
window.__errs = []; addEventListener('error', (e) => __errs.push(String(e.message))); addEventListener('unhandledrejection', (e) => __errs.push('rejection: ' + (e.reason && e.reason.message || e.reason)));
window.__g = { touchstart: 0, pointerdown: 0 }; for (const t of ['touchstart', 'pointerdown']) document.addEventListener(t, () => __g[t]++, true);
const assets = ${assets}, none = async () => ({});
window.gameConfig = ${config};
window.lib = { showGameParameters() {}, log() {}, getUserGameState: none, deleteUserGameState: none, saveUserGameState: none,
  addPlayerScoreToLeaderboard: none, getTopNEntriesFromLeaderboard: async () => [], async share() {}, shouldUseTouchControls: () => true,
  getAsset: (id) => assets[id], haptics: { supported: false, play() {}, start() {}, stop() {} } };
addEventListener('load', () => window.run && window.run('play'));
</script>`;
let page = fs.readFileSync(path.join(dir, 'index.html'), 'utf8')
  .replace(/<script(?: type="module")? src="\.\/game\.js"><\/script>/, () => `<script>${bundle.replace(/<\/script/gi, '<\\/script')}</script>`)
  .replace(/<head>/i, (m) => m + host);
const VW = 360, VH = 780;
const outer = `<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"></head><body style="margin:0;overflow:hidden;background:#000"><iframe id="g" sandbox="allow-scripts allow-pointer-lock" allow="autoplay *" style="border:0;width:${VW}px;height:${VH}px" srcdoc="${page.replace(/&/g, '&amp;').replace(/"/g, '&quot;')}"></iframe><div id="dot" style="position:fixed;width:18px;height:18px;margin:-9px;border-radius:50%;background:rgba(255,0,60,.75);border:2px solid #fff;pointer-events:none;display:none;z-index:9"></div></body></html>`;
const STUCK = !!process.env.STUCK, held = [{ x: 30, y: 390, id: 9 }];
const issues = []; let step = 0;
const ok = (c, what) => { console.log((c ? '  ok  ' : '  FAIL ') + what); if (!c) issues.push(what); };

(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const ctx = await b.newContext({ viewport: { width: VW, height: VH }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
  const top = await ctx.newPage(); await top.setContent(outer);
  const fr = await (await top.waitForSelector('#g')).contentFrame();
  const cdp = await ctx.newCDPSession(top);
  const G = (fn, a) => fr.evaluate(fn, a);
  await fr.waitForFunction(() => window.__G && window.__G() && window.__G().state !== 'boot', null, { timeout: 20000 });
  const shot = (name) => top.screenshot({ path: path.join(out, `${String(++step).padStart(2, '0')}-${name}.jpg`), quality: 85 });
  const touch = (type, s) => cdp.send('Input.dispatchTouchEvent', STUCK
    ? { type, touchPoints: type === 'touchEnd' ? [{ x: s[0], y: s[1], id: 1 }] : held.concat([{ x: s[0], y: s[1], id: 1 }]) }
    : { type, touchPoints: type === 'touchEnd' ? [] : [{ x: s[0], y: s[1], id: 1 }] });
  const mark = (s) => top.evaluate(([x, y]) => { const d = document.getElementById('dot'); d.style.left = x + 'px'; d.style.top = y + 'px'; d.style.display = 'block'; }, s);
  const tap = async (s, name) => { await mark(s); if (name) await shot(name); await touch('touchStart', s); await top.waitForTimeout(50); await touch('touchEnd', s); await top.waitForTimeout(200); };
  const game2screen = () => G(() => { const c = window.__G().canvas, r = c.getBoundingClientRect(), m = window.__G().m; return m ? [r.left + m.x / c.width * r.width, r.top + m.y / c.height * r.height] : null; });
  const elAt = (sel, text) => G(([sel, text]) => { const e = [...document.querySelectorAll(sel)].filter((x) => x.getClientRects().length && !x.closest('#hud') && (!text || x.textContent.includes(text))).pop(); if (!e) return null; const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, [sel, text]);
  const state = () => G(() => window.__G().state);
  const until = async (fn, a, ms = 15000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await G(fn, a)) return true; await top.waitForTimeout(150); } return false; };

  // the lift the app swallowed (script), then optionally the browser-held finger
  await G(() => { const c = window.__G().canvas, r = c.getBoundingClientRect(); c.dispatchEvent(new PointerEvent('pointerdown', { pointerId: 77, isPrimary: true, pointerType: 'touch', clientX: r.left + 5, clientY: r.top + r.height / 2, bubbles: true })); });
  if (STUCK) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: held }); await top.waitForTimeout(600); }
  await top.waitForTimeout(800); await shot('first-frame-' + await state());
  if (await state() === 'intro') await tap([180, 390], 'tap-skip-intro');
  ok(await until(() => window.__G().state === 'title', null, 8000), 'intro skipped by tap, title shows');
  await top.waitForTimeout(600); await shot('title');
  await tap(await elAt('button', 'PLAY'), 'tap-play');
  ok(await until(() => window.__G().state === 'rooms', null, 4000), 'PLAY opens the night list');
  await top.waitForTimeout(900); await shot('rooms');
  await tap(await elAt('.panel', 'NIGHT 1'), 'tap-night-1');
  ok(await until(() => window.__G().state === 'play', null, 4000), 'night 1 starts');
  await top.waitForTimeout(1200); await shot('play-start');
  // tutorial info steps advance on a tap anywhere; the live step needs a hit on the mosquito
  for (let k = 0; k < 4; k++) { if (!(await G(() => !!window.__G().tut))) break; await tap([180, 300], k === 0 ? 'tutorial-step' : null); await top.waitForTimeout(500); }
  // kills: aim at the mosquito with the current item's gesture until three ways are found
  const kills0 = await G(() => window.__G().progress.found.length);
  let tries = 0;
  while (tries++ < 120 && (await G(() => window.__G().progress.found.length)) < kills0 + 3) {
    const st = await state();
    if (st === 'card' || st === 'result') { await top.waitForTimeout(1200); const bt = await elAt('button'); if (bt) await tap(bt, (await G(() => window.__G().progress.found.length)) - kills0 === 1 ? 'tap-card-button' : null); continue; }
    if (st !== 'play' || await G(() => !!window.__G().seq || window.__G().spawnT > 0)) { await top.waitForTimeout(250); continue; }
    const way = await G(() => window.__way()), m = await game2screen();
    if (!way || !m) { await top.waitForTimeout(200); continue; }
    if (await G(() => window.__G().armorId === window.__way().id)) { const s = await G(() => { const e = [...document.querySelectorAll('#tray .slot')].find((x) => !x.querySelector('.lock') && !x.classList.contains('sel')); if (!e) return null; const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }); if (s) await tap(s, 'tap-tray-item'); continue; }
    const g = way.gesture;
    if (g === 'tap') await tap(m);
    else if (g === 'multi') { for (let i = 0; i < 3; i++) { await touch('touchStart', m); await top.waitForTimeout(30); await touch('touchEnd', m); await top.waitForTimeout(60); } }
    else if (g === 'hold') { await touch('touchStart', m); for (let i = 0; i < 25; i++) { await top.waitForTimeout(80); const q = await game2screen(); if (q) await touch('touchMove', q); } await touch('touchEnd', (await game2screen()) || m); }
    else if (g === 'swipe') { const a = [m[0] - 90, m[1] - 40]; await touch('touchStart', a); for (let i = 1; i <= 10; i++) { await touch('touchMove', [a[0] + i * 18, a[1] + i * 8]); await top.waitForTimeout(12); } await touch('touchEnd', [a[0] + 180, a[1] + 80]); }
    await top.waitForTimeout(350);
  }
  const kills = (await G(() => window.__G().progress.found.length)) - kills0;
  ok(kills >= 3, `three ways found by touch (${kills})`);
  await top.waitForTimeout(500); await shot('after-kills-' + await state());
  if (await state() === 'card') { await top.waitForTimeout(1200); const bt = await elAt('button'); if (bt) await tap(bt); }
  await until(() => window.__G().state === 'play', null, 6000);
  // pause and resume
  const pb = await G(() => { const e = document.querySelector('#hud button'); if (!e) return null; const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }); if (pb) await tap(pb, 'tap-pause');
  ok(await until(() => window.__G().state === 'paused', null, 3000), 'pause button pauses');
  await top.waitForTimeout(600); await shot('paused');
  const rb = await G(() => { const e = [...document.querySelectorAll('button')].find((x) => x.getClientRects().length && !x.closest('#hud') && /RESUME|PLAY|BACK/i.test(x.textContent)); if (!e) return null; const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; });
  if (rb) await tap(rb, 'tap-resume');
  ok(await until(() => window.__G().state === 'play', null, 3000), 'resume returns to the night');
  await top.waitForTimeout(800); await shot('resumed');
  const errs = await G(() => window.__errs); ok(!errs.length, 'no page errors ' + JSON.stringify(errs));
  console.log(JSON.stringify({ stuck: STUCK, issues, kills, touches: await G(() => window.__g), shots: step }));
  await b.close(); process.exit(issues.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
