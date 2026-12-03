// PROTOTYPE - NOT FOR PRODUCTION
// Plays the saved upload set with real touch only (CDP touch events, no mouse), the way a phone does: the host's
// bundle in a sandboxed srcdoc iframe, sized like the app's game area (360x780) or like the web feed (720x1280
// scaled). The game's state is read for timing only; every action is a touch at the spot the button is drawn.
// PLAIN=1 skips the swallowed lift; STUCK=1 also keeps a browser-held finger down for the whole run. REUSE=1: no lift
// ever reaches the game (no pointerup, touchend or click) and every finger carries the same pointer id, what the
// Android app does after a lost lift (lesson 160).
// Usage: [FEED=1] [PLAIN=1] [STUCK=1] [REUSE=1] node touch-check.js <upload set folder> <shots folder>
const { execFileSync } = require('child_process');
const fs = require('fs'), path = require('path');
const { chromium } = require('playwright');

const dir = path.resolve(process.argv[2]), out = path.resolve(process.argv[3] || 'touch-shots');
fs.mkdirSync(out, { recursive: true });
const FEED = !!process.env.FEED;
// state is read through the game's own local-preview handle; nothing else in the code changes
const src = fs.readFileSync(path.join(dir, 'game.js'), 'utf8');
const tail = src.lastIndexOf('if (DEBUG) {');
if (tail < 0) throw new Error('no preview block');
const patched = src.slice(0, tail) + src.slice(tail).replace('if (DEBUG) {', 'if (true) {').replace(/\n\s*window\.lib = [^\n]*/, '').replace(/\n\s*const q = new URLSearchParams[^\n]*/, '').replace(/\n\s*fetch\('game_config\.json'\)[^\n]*/, '');
const tmp = fs.mkdtempSync(path.join(require('os').tmpdir(), 'tc-'));
for (const f of fs.readdirSync(dir)) fs.copyFileSync(path.join(dir, f), path.join(tmp, f));
fs.writeFileSync(path.join(tmp, 'game.js'), patched);
const bundle = execFileSync('npx', ['--yes', 'esbuild@0.24.0', path.join(tmp, 'game.js'), '--bundle', '--format=iife'], { encoding: 'utf8', maxBuffer: 64 << 20 });
const config = fs.readFileSync(path.join(dir, 'game_config.json'), 'utf8');
const host = `<script>
${process.env.REUSE ? "for (const ty of ['pointerdown', 'pointermove', 'pointerup', 'pointercancel']) addEventListener(ty, (e) => { if (!e.isTrusted) return; e.stopImmediatePropagation(); if (ty === 'pointerup' || ty === 'pointercancel') return; e.target.dispatchEvent(new PointerEvent(ty, { pointerId: 1, isPrimary: true, pointerType: 'touch', clientX: e.clientX, clientY: e.clientY, bubbles: true, cancelable: true })); }, true); for (const ty of ['click', 'touchend']) addEventListener(ty, (e) => { if (e.isTrusted) { e.stopImmediatePropagation(); e.preventDefault(); } }, true);" : ''}
window.__errs = []; addEventListener('error', (e) => __errs.push(String(e.message))); addEventListener('unhandledrejection', (e) => __errs.push('rejection: ' + (e.reason && e.reason.message || e.reason)));
window.__g = { touchstart: 0, touchend: 0, pointerdown: 0 }; for (const t of ['touchstart', 'touchend', 'pointerdown']) document.addEventListener(t, () => __g[t]++);
window.__calls = { save: 0, share: 0, board: [] }; window.__saved = null; window.__rects = [];
window.gameConfig = ${config};
const none = async () => ({}), off = { supported: false, async start() { return 'unavailable'; }, stop() {} };
window.lib = { showGameParameters() {}, log() {}, getUserGameState: none, deleteUserGameState: none,
  async saveUserGameState(s) { __calls.save++; __saved = JSON.parse(JSON.stringify(s)); return {}; }, async share() { __calls.share++; }, async addPlayerScoreToLeaderboard(n) { __calls.board.push(n); return { entries: [] }; }, shouldUseTouchControls: () => true,
  getAsset: () => undefined, haptics: { supported: false, play() {}, start() {}, stop() {} } };
addEventListener('load', () => window.run && window.run('play'));
</script>`;
let page0 = fs.readFileSync(path.join(dir, 'index.html'), 'utf8');
page0 = page0.replace(/<script(?: type="module")? src="\.\/game\.js"><\/script>/, () => `<script>${bundle.replace(/<\/script/gi, '<\\/script')}</script>`).replace(/<head>/i, (m) => m + host);
const VW = 360, VH = +process.env.VH || 780; // VH=640 for the short phone
const frame = FEED ? `width:720px;height:1280px;transform:scale(${VW / 720});transform-origin:0 0` : `width:${VW}px;height:${VH}px`;
const outer = `<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1,user-scalable=no"></head><body style="margin:0;overflow:hidden;background:#000"><iframe id="g" sandbox="allow-scripts allow-pointer-lock" allow="autoplay *" style="border:0;${frame}" srcdoc="${page0.replace(/&/g, '&amp;').replace(/"/g, '&quot;')}"></iframe><div id="dot" style="position:fixed;width:18px;height:18px;margin:-9px;border-radius:50%;border:3px solid rgba(255,0,60,.9);box-shadow:0 0 0 1px #fff;pointer-events:none;display:none;z-index:9"></div></body></html>`;

const issues = [];
let step = 0;
const ok = (c, what) => { console.log((c ? '  ok  ' : '  FAIL ') + what); if (!c) issues.push(what); };

(async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: VW, height: VH }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
  const top = await ctx.newPage();
  await top.setContent(outer);
  const fr = await (await top.waitForSelector('#g')).contentFrame();
  await fr.waitForFunction(() => window.__game && window.__game.S && window.__game.S.lv, null, { timeout: 15000 });
  const cdp = await ctx.newCDPSession(top);
  const G = (fn, a) => fr.evaluate(fn, a);
  // stage point -> top-page CSS px, through the canvas rect and the iframe's own scale
  const toScreen = async (p) => {
    const r = await G(() => { const c = document.getElementById('game').getBoundingClientRect(); const g = window.__game; return { l: c.left, t: c.top, w: c.width, h: c.height, OY: g.OY || 0, TH: g.TH || document.getElementById('game').height }; });
    const k = FEED ? VW / 720 : 1;
    return [(r.l + p[0] / 720 * r.w) * k, (r.t + (p[1] + r.OY) / r.TH * r.h) * k];
  };
  const mark = (s) => top.evaluate(([x, y]) => { const d = document.getElementById('dot'); d.style.left = x + 'px'; d.style.top = y + 'px'; d.style.display = 'block'; }, s);
  const unmark = () => top.evaluate(() => { document.getElementById('dot').style.display = 'none'; });
  // STUCK=1: the browser itself keeps one finger down whose lift never came, so every later touch is non-primary
  const STUCK = !!process.env.STUCK, held = [{ x: 30, y: VH / 2, id: 9, radiusX: 6, radiusY: 6, force: 1 }];
  const touch = (type, s) => cdp.send('Input.dispatchTouchEvent', STUCK
    ? { type, touchPoints: type === 'touchEnd' ? [{ x: s[0], y: s[1], id: 1 }] : held.concat([{ x: s[0], y: s[1], id: 1, radiusX: 6, radiusY: 6, force: 1 }]) } // touchEnd lists the lifted point
    : { type, touchPoints: type === 'touchEnd' ? [] : [{ x: s[0], y: s[1], id: 1, radiusX: 6, radiusY: 6, force: 1 }] });
  const tap = async (p, name) => { const s = await toScreen(p); await mark(s); if (name) await shot(name); await touch('touchStart', s); await top.waitForTimeout(60); await touch('touchEnd', s); await top.waitForTimeout(250); await unmark(); };
  const drag = async (pts, holdShot) => {
    const ss = []; for (const p of pts) ss.push(await toScreen(p));
    await touch('touchStart', ss[0]);
    for (const s of ss.slice(1)) { await touch('touchMove', s); await top.waitForTimeout(8); }
    if (holdShot) await shot(holdShot);
    await touch('touchEnd', ss[ss.length - 1]);
  };
  // every shot also checks the frame's labels, pills and round buttons: no label may touch another drawn control
  const overlaps = [];
  const shot = async (name) => {
    await top.screenshot({ path: path.join(out, `${String(++step).padStart(2, '0')}-${name}.jpg`), quality: 85 });
    const rs = (await G(() => (window.__rects || []).slice())).filter((r) => r.alpha > 0.5)
      .filter((r, i, all) => all.findIndex((q) => q.kind === r.kind && q.str === r.str && Math.abs(q.x0 - r.x0) < 3 && Math.abs(q.y0 - r.y0) < 3) === i); // a word drawn again on top of itself (over the spotlight) is one label
    for (let i = 0; i < rs.length; i++) for (let j = i + 1; j < rs.length; j++) {
      const a = rs[i], b = rs[j]; if (a.kind === 'button' && b.kind === 'button') continue;
      if (a.kind !== 'label' && b.kind !== 'label' && !(a.kind === 'pill' || b.kind === 'pill')) continue;
      const w = Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0), h = Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0);
      if (w > 1 && h > 1) overlaps.push(`${step}-${name}: ${a.kind} "${a.str}" x ${b.kind} "${b.str}" (${Math.round(w)}x${Math.round(h)})`);
    }
  };
  const view = () => G(() => window.__game.view);
  const until = async (fn, a, ms = 15000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await G(fn, a)) return true; await top.waitForTimeout(150); } return false; };
  const wobble = (pts) => pts.map((p, i) => [p[0] + Math.sin(i * 1.3) * 12, p[1] + Math.cos(i * 0.9) * 12]);
  const btn = (b) => [b.x + b.s / 2, b.y + b.s / 2];
  const bt = (name) => G((n) => { const b = window.__game[n]; return [b.x + (b.s || b.w) / 2, b.y + (b.s || b.h) / 2]; }, name);
  const playLevel = async (n, shots) => {
    ok(await until(() => { const g = window.__game; return g.view === 'play' && g.S.won < 0 && g.S.lv; }), `level ${n}: ready to draw`);
    await top.waitForTimeout(600);
    if (shots) await shot(`L${n}-start`);
    const parts = await G(() => window.__game.partsOf(window.__game.S.lv).length);
    for (let k = 0; k < parts; k++) {
      const t = await G(() => window.__game.target.filter((_, i) => i % 3 === 0).concat([window.__game.target.slice(-1)[0]]));
      await drag(wobble(t), shots && k === parts - 1 ? `L${n}-drawing` : null);
      await until(() => !window.__game.S.pen, null, 4000);
    }
    const won = await until(() => window.__game.S.won >= 0, null, 3000);
    ok(won, `level ${n}: solved by touch (${parts} part${parts > 1 ? 's' : ''})`);
    if (shots) { await top.waitForTimeout(900); await shot(`L${n}-alive`); }
  };
  const throughBoxes = async () => { for (let k = 0; k < 40; k++) { const v = await view(); if (v !== 'box') return v; await tap([360, 760]); await top.waitForTimeout(300); } return view(); };

  // a finger lift the app swallowed: one pointerdown that never ends (lesson 126), before any real touch
  // PLAIN=1 leaves it out (an ordinary phone)
  if (!process.env.PLAIN) await G(() => { const c = document.getElementById('game'), r = c.getBoundingClientRect(); c.dispatchEvent(new PointerEvent('pointerdown', { pointerId: 77, isPrimary: true, pointerType: 'touch', clientX: r.left + 5, clientY: r.top + r.height / 2, bubbles: true })); });
  if (STUCK) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: held }); await top.waitForTimeout(600); }
  // 1. first frame
  await top.waitForTimeout(1500);
  ok(await G(() => window.__game.S.i === 0 && window.__game.view === 'play'), 'first frame is picture 1, no menu');
  await shot('first-frame');
  // 2. picture 1 by touch, from a fresh save (draw spotlight up)
  await playLevel(1, true);
  ok(await G(() => window.__g.touchstart > 0 && window.__g.pointerdown > 0), 'touches reach the host (touchstart) and the canvas (pointerdown)');
  // celebration skip by tap
  await top.waitForTimeout(1500);
  await tap([360, 700], 'L1-tap-to-skip');
  // 3. picture 2
  await throughBoxes();
  await playLevel(2, true);
  // no forced wait: a tap 3 s into the celebration (2.8 s with the daily gift) already moves on (the platform counts play only while input comes)
  await until(() => window.__game.S.won > 3, null, 8000); const i2 = await G(() => window.__game.S.i); await tap([360, 700]);
  ok(await until((i) => window.__game.view !== 'play' || window.__game.S.i !== i || window.__game.S.won > 50, i2, 1500), 'a tap 3 s into the celebration moves on');
  const board = await G(() => window.__calls.board);
  if (/"leaderboard"/.test(config)) ok(board.length > 0 && board[board.length - 1] > 0 && board.every((v, k) => !k || v >= board[k - 1]), 'wins post a growing star total to the leaderboard ' + JSON.stringify(board));
  await throughBoxes();
  ok(await until(() => { const g = window.__game; return g.view === 'play' && g.S.won < 0; }), 'picture 3 up');
  await top.waitForTimeout(900); await shot('L3-buttons');
  // 4. every button on the play screen
  const muted0 = await G(() => !!window.__game.save.muted);
  await tap(await bt('MUTE'), 'tap-sound');
  ok(await G((m) => !!window.__game.save.muted !== m, muted0), 'sound button toggles');
  await tap(await bt('MUTE'));
  ok(await G((m) => !!window.__game.save.muted === m, muted0), 'sound button toggles back');
  const sh0 = await G(() => window.__calls.share);
  await tap(await bt('SHAREB'), 'tap-share');
  ok(await until((s) => window.__calls.share > s, sh0, 2000), 'share button calls share');
  await tap(await bt('JAR'), 'tap-jar');
  ok(await until(() => window.__game.view === 'book', null, 2000), 'jar opens the sticker book');
  await top.waitForTimeout(700); await shot('book');
  const l0 = await G(() => window.__game.lang);
  await tap(await bt('LANGB'), 'tap-language');
  ok(await G((l) => window.__game.lang !== l, l0), 'language button changes the language');
  await top.waitForTimeout(400); await shot('book-next-language');
  while (await G((l) => window.__game.lang !== l, l0)) await tap(await bt('LANGB'));
  await tap(await bt('BACK'), 'tap-book-back');
  ok(await until(() => window.__game.view === 'play', null, 2000), 'book back returns to the picture');
  const hasTown = await G(() => !!window.__game.town);
  await tap(await bt('WALLB'), hasTown ? 'tap-town' : 'tap-wall-button');
  if (hasTown) {
    ok(await until(() => window.__game.view === 'town', null, 2000), 'town button opens My Town');
    await top.waitForTimeout(2500); await shot('town');
    const TB = await G(() => window.__game.town.TB);
    await tap(btn(TB.back), 'tap-town-back');
    ok(await until(() => window.__game.view === 'play', null, 3000), 'town back returns to the picture');
  } else ok(await G(() => window.__game.view === 'play'), 'no wall button before the first chapter is done (a tap there draws)');
  // 5. pictures 3-5, then the wall
  for (let n = 3; n <= 5; n++) { await playLevel(n, n === 5); await until(() => window.__game.S.won > 3, null, 8000); await tap([360, 700]); await throughBoxes(); }
  ok(await until(() => window.__game.view === 'wall', null, 20000), 'chapter 1 ends on the wall');
  await top.waitForTimeout(400); await shot('wall-open-at-once');
  ok(await G(() => window.__game.wall.unlocked >= 0), 'Next is open the moment the wall shows (no lock)');
  await top.waitForTimeout(2100); await shot('wall');
  ok(await G(() => { const w = window.__game.wall, drawn = w.cards.filter((c) => c.s.lines.length); return drawn.length > 1 && drawn.every((c) => w.t - c.t0 < window.__game.cfg.cardRestSeconds) && drawn.every((c) => c.t0 === drawn[0].t0); }), 'every picture on the wall moves at the same time');
  const c2 = await G(() => { const g = window.__game, p = g.cardAt(2); return [p.x + g.CARD.w / 2, p.y + g.CARD.h / 2]; });
  await tap(c2, 'tap-wall-card');
  ok(await G(() => window.__game.wall.big === 2), 'a card tap shows it large');
  await top.waitForTimeout(800); await shot('wall-card-big');
  await tap([360, 640]);
  const nx = await G(() => { const g = window.__game, p = g.cardAt(5); return [p.x + g.CARD.w / 2, p.y + g.CARD.h / 2]; });
  await tap(nx, 'tap-wall-next');
  ok(await until(() => window.__game.view !== 'wall', null, 1500), 'one tap on Next leads on');
  await top.waitForTimeout(2500); await shot('after-wall-' + await view());
  if (await view() === 'town') { const TB2 = await G(() => window.__game.town.TB); await top.waitForTimeout(3000); await shot('town-after-wall'); await tap(btn(TB2.back), 'tap-town-back-2'); }
  await throughBoxes();
  if (!hasTown) { // the base game's wall button shows from chapter 2: it opens the wall, whose next card leads back
    ok(await until(() => { const g = window.__game; return g.view === 'play' && g.S.won < 0; }), 'picture 6 up');
    await top.waitForTimeout(800);
    await tap(await bt('WALLB'), 'tap-wall-button');
    ok(await until(() => window.__game.view === 'wall', null, 2000), 'wall button opens the picture wall');
    await top.waitForTimeout(2000); await shot('wall-from-button');
    const nb = await G(() => { const g = window.__game, p = g.cardAt(5); return [p.x + g.CARD.w / 2, p.y + g.CARD.h / 2]; });
    await tap(nb, 'tap-wall-back');
    ok(await until(() => window.__game.view === 'play', null, 3000), 'wall leads back to the picture');
  }
  // 6. chapter 2, picture 6
  await playLevel(6, true);
  const errs = await G(() => window.__errs);
  ok(!errs.length, 'no page errors ' + JSON.stringify(errs));
  ok(!overlaps.length, 'no label overlaps ' + JSON.stringify(overlaps));
  ok(await G(() => window.__calls.save > 0), 'progress saved');
  console.log(JSON.stringify({ mode: (FEED ? 'feed 720x1280 scaled' : `app 360x${VH}`) + (process.env.REUSE ? ' reuse' : STUCK ? ' held' : process.env.PLAIN ? ' plain' : ' stuck'), issues, touches: await G(() => window.__g), board: await G(() => window.__calls.board), shots: step }));
  await browser.close();
  process.exit(issues.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
