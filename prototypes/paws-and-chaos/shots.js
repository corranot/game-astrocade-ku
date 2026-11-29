// PROTOTYPE - NOT FOR PRODUCTION
// Evidence shots of the gift box, little tasks, daily gift and words on every control, played through the real game:
// phone 360x780 (2x), Arabic 360x780, Indonesian 360x640, tablet 768x1024, plus 2x crops of every new control.
// Usage: node shots.js <out folder>   (Playwright; SwiftShader GPU)
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const out = process.argv[2]; if (!out) { console.error('usage: node shots.js <out folder>'); process.exit(1); }
fs.mkdirSync(out, { recursive: true });
const types = { '.js': 'text/javascript', '.mjs': 'text/javascript', '.html': 'text/html', '.json': 'application/json' };
const srv = http.createServer((q, s) => {
  const f = path.join(__dirname, q.url.split('?')[0] === '/' ? 'index.html' : q.url.split('?')[0]);
  fs.readFile(f, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'content-type': types[path.extname(f)] || 'text/plain' }); s.end(d); });
}).listen(0);
const errors = [];
const until = (p, fn, arg, t) => p.waitForFunction(fn, arg, { timeout: t || 15000 }).then(() => true, () => false);

async function open(browser, { w = 360, h = 780, locale = 'en-US', save = { onboardingDone: true } } = {}) {
  const p = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 2, locale, hasTouch: true });
  p.on('pageerror', (e) => errors.push(e.message));
  await p.addInitScript(`window.__preset = ${JSON.stringify(save)};`);
  await p.goto(`http://localhost:${srv.address().port}/?local`);
  await p.waitForFunction(() => window.__game && window.__game.state.loaded, null, { timeout: 40000 });
  return p;
}
const shot = (p, name) => p.screenshot({ path: path.join(out, name + '.png') });
/** Clip of one element at 2x with a small margin around it. */
async function crop(p, sel, name, pad = 8) {
  const b = await p.evaluate((s) => { const e = document.querySelector(s); if (!e || !e.offsetParent) return null; const r = e.getBoundingClientRect(); return { x: r.left, y: r.top, width: r.width, height: r.height }; }, sel);
  if (!b) { console.log('no crop', sel); return; }
  await p.screenshot({ path: path.join(out, 'crop-' + name + '.png'), clip: { x: Math.max(0, b.x - pad), y: Math.max(0, b.y - pad), width: b.width + pad * 2, height: b.height + pad * 2 } });
}
/** Plays through the daily card, then waits for it to leave. */
async function pastDaily(p) { await until(p, () => !document.getElementById('daily').hidden, null, 8000); await until(p, () => document.getElementById('daily').hidden, null, 12000); }

(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  try {
    // 01: first seconds of a brand-new player: the tutorial paw is the one goal
    let p = await open(browser, { save: null });
    await p.waitForTimeout(1200); await shot(p, '00-attract');
    await p.mouse.click(180, 560); await p.waitForTimeout(1500); await shot(p, '01-first-seconds-tutorial');
    await p.close();
    // 02-09: a returning player's first play today
    p = await open(browser, { save: { onboardingDone: true, fish: 6, total: 6, laser: 1, stars: 30 } });
    await p.mouse.click(180, 560);
    await until(p, () => !document.getElementById('daily').hidden, null, 8000); await p.waitForTimeout(500);
    await shot(p, '02-daily-gift-first-play'); await crop(p, '#daily', 'daily-card');
    await until(p, () => document.getElementById('daily').hidden, null, 12000);
    await p.evaluate(() => { __game.tp(-2.2, 0, 2.6); __game.setYaw(0.3); }); await p.waitForTimeout(1800);
    await shot(p, '03-task-chips-in-play');
    for (const [s, n] of [['#fishPill', 'fish'], ['#giftPill', 'gift'], ['#muteBtn', 'sound'], ['#langBtn', 'language'], ['.starbar', 'mischief'], ['#chip0', 'task-1'], ['#chip1', 'task-2'], ['#meowBtn', 'pounce'], ['#jumpBtn', 'jump'], ['#lbMove', 'move']]) await crop(p, s, n);
    // a task paid by playing: catch the real red dot
    await p.evaluate(() => { __game.tp(0, 0, 3); __game.laserNow(); });
    await until(p, () => __game.quests.laser.on, null, 3000); await p.waitForTimeout(400);
    await shot(p, '04-dot-task-hot-guide');
    await crop(p, '#guideLb', 'guide-label', 6);
    await p.evaluate(() => { const L = __game.quests.laser; L.darts = 0; L.to = null; __game.tp(L.x, L.y, L.z); });
    await until(p, () => Object.keys(__game.paid).length > 0, null, 4000); await p.waitForTimeout(600);
    await shot(p, '05-task-paid');
    await crop(p, '.chip.paid', 'task-paid');
    await until(p, () => !Object.keys(__game.paid).length, null, 6000); await p.waitForTimeout(500);
    await shot(p, '06-next-task-in');
    // the gift box filling with play, ready, dropping in and bursting open
    await p.evaluate(() => { const c = document.getElementById('shareClose'); if (c && c.offsetParent) c.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); });
    await p.evaluate(() => { __game.tp(2, 0, 6.5); __game.setYaw(0); __game.boxTo(27); __game.idle(0); }); await p.waitForTimeout(1500);
    await shot(p, '07-gift-filling');
    await p.evaluate(() => { __game.holdGift(6); __game.boxTo(44.999); }); await p.waitForTimeout(900);
    await shot(p, '08-gift-ready'); await crop(p, '#giftPill', 'gift-ready');
    await p.evaluate(() => { __game.holdGift(0); __game.idle(0); });
    await until(p, () => __game.gift > 0.6, null, 8000); await shot(p, '09-gift-drop');
    await until(p, () => document.getElementById('banT').classList.contains('go') && /GIFT|HADIAH/i.test(document.getElementById('banT').textContent), null, 8000);
    // SwiftShader draws a frame in ~100 ms of wall time while the banner's CSS runs on wall time: hold the banner at
    // its 0.6 s pose (what a phone shows while the burst is on screen) so the frame and the words match
    await p.evaluate(() => { for (const a of document.getAnimations()) { a.pause(); a.currentTime = 600; } __game.ui.banUntil = performance.now() + 60000; });
    await shot(p, '10-gift-open');
    await crop(p, '#banner', 'gift-banner', 4);
    // the shop with a word on every look
    await p.evaluate(() => __game.give(20)); await p.waitForTimeout(300);
    await p.evaluate(() => { const c = document.getElementById('shareClose'); if (c && c.offsetParent) c.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); });
    await p.evaluate(() => __game.tp(9.9, 0, 4)); await until(p, () => __game.state.ward, null, 4000); await p.waitForTimeout(800);
    await shot(p, '11-shop-labels'); await crop(p, '.card[data-id="propeller"]', 'shop-card'); await crop(p, '#wardX', 'close');
    await p.close();
    // Arabic, right to left
    p = await open(browser, { locale: 'ar-SA' });
    await p.mouse.click(180, 560); await until(p, () => !document.getElementById('daily').hidden, null, 8000); await p.waitForTimeout(500);
    await shot(p, '12-ar-daily'); await until(p, () => document.getElementById('daily').hidden, null, 12000);
    await p.evaluate(() => { __game.tp(-2.2, 0, 2.6); __game.setYaw(0.3); }); await p.waitForTimeout(1500);
    await shot(p, '13-ar-tasks');
    await p.close();
    // Indonesian on a short phone
    p = await open(browser, { w: 360, h: 640, locale: 'id-ID' });
    await p.mouse.click(180, 480); await pastDaily(p);
    await p.evaluate(() => { __game.tp(-2.2, 0, 2.6); __game.setYaw(0.3); }); await p.waitForTimeout(1500);
    await shot(p, '14-id-360x640-tasks');
    await p.evaluate(() => { __game.give(30); __game.tp(9.9, 0, 4); }); await until(p, () => __game.state.ward, null, 4000); await p.waitForTimeout(800);
    await shot(p, '15-id-360x640-shop');
    await p.close();
    // tablet
    p = await open(browser, { w: 768, h: 1024 });
    await p.mouse.click(384, 700); await pastDaily(p);
    await p.evaluate(() => { __game.tp(-2.2, 0, 2.6); __game.setYaw(0.3); }); await p.waitForTimeout(1500);
    await shot(p, '16-tablet-768x1024');
    await p.close();
  } finally {
    await browser.close(); srv.close();
    console.log(errors.length ? 'page errors: ' + errors.join(' | ') : 'shots done, no page errors');
    process.exit(errors.length ? 1 : 0);
  }
})();
