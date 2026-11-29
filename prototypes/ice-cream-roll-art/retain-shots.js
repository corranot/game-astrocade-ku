// PROTOTYPE - NOT FOR PRODUCTION
// Screenshots and measurements of the gift box, the two little tasks, the seven-day daily gift, the Next ring and the
// words under every button: a real played flow at 360x780, fixtures for the rarer states, every language at 360x640,
// Arabic, Indonesian and a tablet, plus 2x crops of each new control. Layout is measured inside the controls.
// Usage: node retain-shots.js <out folder>        (Playwright; SwiftShader, so timings are a bot's, not a phone's)
// FLOW_ONLY=1 FLOW_VP=360x640 runs only the played flow at that size; GAME_DIR serves another build (a before shot).
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const { driver, playCup, types } = require('./playtest.js');
const out = process.argv[2] || fs.mkdtempSync(path.join(require('os').tmpdir(), 'icr-rt-')); fs.mkdirSync(out, { recursive: true });
const server = http.createServer((q, s) => { const f = path.join(process.env.GAME_DIR || __dirname, q.url.split('?')[0] === '/' ? 'index.html' : q.url.split('?')[0]); fs.readFile(f, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'content-type': types[path.extname(f)] || 'text/plain' }); s.end(d); }); });
let failed = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) failed++; };
const LANGS = ['en', 'ar', 'es', 'vi', 'hi', 'bn', 'id'];
const LEARNED = { pour: 1, fruit: 1, chop: 1, spread: 1, draw: 1, freeze: 1, roll: 1, topping: 1 };

/** Every new control measured in design units (720 wide): margins, gaps, inner padding, words that fit, nothing overlapping. */
const measure = async (page) => { const st = await page.addStyleTag({ content: '#hud *,#hud *::before,#shop *,#shop *::before{animation:none!important;transition:none!important}' }); await page.waitForTimeout(60); const res = await measure0(page); await st.evaluate((e) => e.remove()); return res; }; // at rest, not mid-pulse
const measure0 = (page) => page.evaluate(() => {
  // design units: the app fills the screen and the 720x1280 layout is scaled by --u to fit inside it
  const a = document.querySelector('#app').getBoundingClientRect(), k = 1 / parseFloat(getComputedStyle(document.querySelector('#app')).getPropertyValue('--u')), W = a.width * k, H = a.height * k;
  const box = (el) => { const r = el.getBoundingClientRect(); return { l: (r.left - a.left) * k, r: (r.right - a.left) * k, t: (r.top - a.top) * k, b: (r.bottom - a.top) * k }; };
  const vis = (el) => el && el.offsetParent && el.getBoundingClientRect().width > 0;
  const textW = (el) => { const rg = document.createRange(); rg.selectNodeContents(el); return rg.getBoundingClientRect().width; }; // the words, not the block they sit in
  /** Ink of an element's text and pictures (children that draw), as one box. */
  const ink = (el) => { const bs = [...el.querySelectorAll('.ci,.lbl,.cb,.cn,.cr,.gi,.gring,.ico,.si')].filter(vis).map(box); return { l: Math.min(...bs.map((b) => b.l)), r: Math.max(...bs.map((b) => b.r)), t: Math.min(...bs.map((b) => b.t)), b: Math.max(...bs.map((b) => b.b)) }; };
  const overflow = [...document.querySelectorAll('#hud .lbl, #hud .cap, #panel .lbl')].filter(vis).filter((el) => el.scrollWidth > el.clientWidth + 1 || (el.dataset.w && textW(el) * k > +el.dataset.w + 1)).map((el) => el.textContent);
  // the smallest word on screen, in design units (18 units = 9 px on a 360-wide phone)
  const words = [...document.querySelectorAll('#hud .lbl, #hud .cap, #panel .lbl, #panel .legend span')].filter(vis);
  const r = { overflow, minFont: Math.round(Math.min(...words.map((el) => parseFloat(getComputedStyle(el).fontSize) * k)) * 10) / 10, smallest: (words.find((el) => parseFloat(getComputedStyle(el).fontSize) * k < 18) || {}).textContent || '' };
  const top = [...document.querySelectorAll('#hud .top > *:not(.sp)')].filter(vis).sort((x, y) => box(x).l - box(y).l), caps = top.map((el) => el.querySelector('.cap')).filter(vis).map(box);
  r.topH = top.map((el) => Math.round(el.offsetHeight * k)); // layout size (a pulsing pill is not taller)
  r.capGaps = caps.slice(1).map((c, i) => Math.round(c.l - caps[i].r));
  r.capBelow = top.map((el, i) => Math.round(caps[i].t - box(el).b));
  const bub = document.querySelector('#bubble'), cust = document.querySelector('#cust');
  r.capToBubble = Math.round(box(bub).t - Math.max(...caps.map((c) => c.b)));
  const badge = document.querySelector('#bubble .badge'); if (vis(badge)) { const bb = box(badge); r.badge = { toCaps: Math.round(bb.t - Math.max(...caps.filter((c) => c.r > bb.l && c.l < bb.r).map((c) => c.b), 0)), inBubble: bb.r <= box(bub).r + 0.5 && bb.l >= box(bub).l - 0.5 }; }
  const g = document.querySelector('#goals');
  if (vis(g)) {
    const items = [...g.children].map(box).sort((x, y) => x.l - y.l), gb = box(g), low = [...document.querySelectorAll('#hud .low > *')].filter(vis).map(box);
    r.goals = { l: Math.round(gb.l), r: Math.round(W - gb.r), bottom: Math.round(H - gb.b), h: items.map((b) => Math.round(b.b - b.t)), gaps: items.slice(1).map((b, i) => Math.round(b.l - items[i].r)),
      toLow: low.length ? Math.round(gb.t - Math.max(...low.map((b) => b.b))) : null,
      pads: [...g.children].map((el) => { const b = box(el), n = ink(el); return [Math.round(n.l - b.l), Math.round(b.r - n.r), Math.round(n.t - b.t), Math.round(b.b - n.b)]; }) };
    // nothing in the chip row sits on a neighbour or on the strawberry dish's tray buttons
    r.goals.lowestButton = Math.max(0, ...[...document.querySelectorAll('#hud .low button')].filter(vis).map((el) => box(el).b));
  }
  const slots = [...document.querySelectorAll('#hud .slot')].filter(vis);
  r.slotPads = slots.map((el) => { const b = box(el), l = box(el.querySelector('.lbl')); return Math.round(Math.min(l.l - b.l, b.r - l.r)); });
  const nw = document.querySelector('#panel .nextw'); if (vis(nw)) { const ring = box(nw.querySelector('svg')), btn = box(nw.querySelector('button')), sh = document.querySelector('#shareBtn'); r.ring = { around: ring.l < btn.l && ring.r > btn.r && ring.t < btn.t && ring.b > btn.b, toShare: sh ? Math.round(Math.min(Math.abs(ring.l - box(sh).r), Math.abs(box(sh).l - ring.r))) : null, left: getComputedStyle(nw.querySelector('.rf')).strokeDashoffset }; }
  const dly = document.querySelector('#panel .daily'); if (vis(dly)) { const d = box(dly), c = box(document.querySelector('#panel .card')); r.daily = { centred: Math.round((d.l - c.l) - (c.r - d.r)), pad: [Math.round(ink2(dly).l - d.l), Math.round(d.r - ink2(dly).r)] }; }
  function ink2(el) { const bs = [...el.children].filter(vis).map(box); return { l: Math.min(...bs.map((b) => b.l)), r: Math.max(...bs.map((b) => b.r)) }; }
  const card = document.querySelector('#panel .card'); if (vis(card)) { const c = box(card); r.card = { t: Math.round(c.t), b: Math.round(H - c.b) }; }
  // the order bubble: a word under every item, 8 px (16 units) or more inside its edge, under the words of the top bar
  if (vis(bub)) { const bb = box(bub), tiles = [...bub.querySelectorAll('.oi')].map((el) => ({ b: box(el), w: el.querySelector('.lbl') && el.querySelector('.lbl').textContent.trim() })); r.bubble = { n: tiles.length, words: tiles.filter((t) => t.w).length, pad: Math.round(Math.min(...tiles.map((t) => Math.min(t.b.l - bb.l, bb.r - t.b.r, t.b.t - bb.t, bb.b - t.b.b)))), side: [Math.round(Math.min(...tiles.map((t) => t.b.l)) - bb.l), Math.round(bb.r - Math.max(...tiles.map((t) => t.b.r)))], edge: Math.round(document.documentElement.dir === 'rtl' || getComputedStyle(bub).direction === 'rtl' ? bb.l : W - bb.r) }; }
  // a count sits on its tile's corner, over no art and no word
  const cnts = [...document.querySelectorAll('#bubble .cnt')].filter(vis);
  if (cnts.length) { const hit = (x, y) => x.l < y.r - 0.5 && y.l < x.r - 0.5 && x.t < y.b - 0.5 && y.t < x.b - 0.5; r.cnt = cnts.map((c) => { const t = c.parentElement, cb = box(c), art = [...t.querySelectorAll('.oic > *')].filter(vis).map(box), w = box(t.querySelector('.lbl')); return { over: art.some((a) => hit(cb, a)) || hit(cb, w), corner: Math.round(cb.t - box(t).t) < 0 }; }); }
  // the bar under the order says what it measures
  const barEl = document.querySelector('#bar'); if (vis(barEl)) r.barWord = (barEl.querySelector('.lbl') || {}).textContent || '';
  // the plate's far rim stays 8 px or more under the order and its bar (plate steps, view settled)
  const G0 = window.__game; if (vis(bub) && G0 && G0.S && ['pour', 'fruit', 'chop', 'spread', 'draw', 'freeze', 'roll'].includes(G0.S.step) && G0.scene.fit && G0.scene.fit.z === G0.scene.fit.tz) {
    const sc = G0.scene, cvb = document.querySelector('#cv').getBoundingClientRect(), u = 1 / k;
    const far = cvb.top + sc.screenOf(new sc.camera.position.constructor(0, 0.12, -2.24))[1] * cvb.height;
    r.rim = Math.round(far - (bub.getBoundingClientRect().bottom + 52 * u));
  }
  const parts = [...document.querySelectorAll('#panel .pt')]; if (parts.length) r.parts = { n: parts.length, words: parts.filter((p) => (p.querySelector('.lbl') || {}).textContent).length, legend: [...document.querySelectorAll('#panel .legend span')].map((x) => x.textContent.trim()) };
  return r;
});
/** Pass/fail of the measurements against the HUD rules. */
function judge(tag, m) {
  ok(m.minFont >= 18, `${tag}: no word smaller than 18 units, 9 px on a 360-wide phone (smallest ${m.minFont}${m.smallest ? ': ' + m.smallest : ''})`);
  if (m.bubble) ok(m.bubble.words === m.bubble.n && m.bubble.pad >= 16 && m.bubble.side.every((x) => Math.abs(x - 16) <= 1) && m.bubble.edge === 16, `${tag}: order bubble: a word under each of ${m.bubble.n} items, ${m.bubble.pad} inside, as wide as its tiles (${m.bubble.side.join('/')}), ${m.bubble.edge} from the screen edge`);
  if (m.cnt) ok(m.cnt.every((c) => !c.over && c.corner), `${tag}: item counts sit on the tile corner, over no art or word`);
  if (m.barWord !== undefined) ok(m.barWord.length > 1, `${tag}: the bar under the order has a word (${m.barWord})`);
  if (m.rim !== undefined) ok(m.rim >= 7.5, `${tag}: the plate's far rim is ${m.rim} px under the order and its bar`);
  if (m.parts) ok(m.parts.words === m.parts.n && m.parts.legend.length === 2 && m.parts.legend.every((x) => x.length > 1), `${tag}: rating card: a word under each of ${m.parts.n} checks, and a key (${m.parts.legend.join(' · ')})`);
  ok(!m.overflow.length, `${tag}: every word fits its control (${m.overflow.join(', ') || 'none cut'})`);
  if (m.topH.length) ok(Math.max(...m.topH) - Math.min(...m.topH) <= 1, `${tag}: top-bar items share one height (${m.topH.join(', ')})`);
  if (m.capGaps.length) ok(m.capGaps.every((x) => x >= 8), `${tag}: words under the top bar keep 8 or more apart (${m.capGaps.join(', ')})`);
  if (m.capBelow.length) ok(Math.max(...m.capBelow) - Math.min(...m.capBelow) <= 1 && m.capToBubble >= 8, `${tag}: words sit the same distance under their buttons (${[...new Set(m.capBelow)].join(', ')}) and ${m.capToBubble} above the order`);
  if (m.badge) ok(m.badge.toCaps >= 8 && m.badge.inBubble, `${tag}: the order badge sits inside the bubble's edge, ${m.badge.toCaps} under the words`);
  if (m.goals) {
    const G = m.goals;
    ok(G.l === 16 && G.r === 16 && G.bottom === 16, `${tag}: task row on the page margins (${G.l} / ${G.r} / bottom ${G.bottom})`);
    ok(new Set(G.h).size === 1 && G.gaps.every((x) => x === 16), `${tag}: gift tile and chips share one height (${G.h.join(', ')}) and 16 gaps (${G.gaps.join(', ')})`);
    ok(G.pads.every((p) => p.every((x) => x >= 8)), `${tag}: 8 or more inside every tile and chip (${G.pads.map((p) => p.join('/')).join(' | ')})`);
    if (G.toLow !== null) ok(G.toLow >= 16, `${tag}: ${G.toLow} clear between the play buttons and the task row`);
  }
  if (m.slotPads.length) ok(m.slotPads.every((x) => x >= 8), `${tag}: item names keep 8 or more inside their buttons (min ${Math.min(...m.slotPads)})`);
  if (m.ring) ok(m.ring.around && (m.ring.toShare === null || m.ring.toShare >= 8), `${tag}: the ring runs round Next, ${m.ring.toShare} clear of Share`);
  if (m.daily) ok(Math.abs(m.daily.centred) <= 1 && m.daily.pad.every((x) => x >= 16), `${tag}: daily row centred (${m.daily.centred}) with ${m.daily.pad.join('/')} inside`);
  if (m.card) ok(m.card.t >= 16 && m.card.b >= 16, `${tag}: the card stays on screen (${m.card.t} top, ${m.card.b} bottom)`);
}

(async () => {
  await new Promise((r) => server.listen(0, r));
  const url = `http://localhost:${server.address().port}/?local`;
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const open = async (w, h, lang, preset) => {
    const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 2, locale: lang, hasTouch: false });
    page.errs = []; page.on('pageerror', (e) => page.errs.push(String(e)));
    await page.addInitScript((p) => { if (p) window.__preset = p; }, preset || null);
    await page.goto(url); await page.waitForFunction(() => window.__game && __game.saveLoaded && __game.S, null, { timeout: 40000 });
    await page.evaluate(() => document.fonts.ready); await page.waitForTimeout(400);
    return page;
  };
  const shot = (page, name) => page.screenshot({ path: path.join(out, name + '.jpg'), quality: 90 });
  const crop = async (page, name, sel, pad = 6, below = 0) => { const el = await page.$(sel); if (!el) return; const b = await el.boundingBox(); await page.screenshot({ path: path.join(out, name + '.jpg'), quality: 92, clip: { x: Math.max(0, b.x - pad), y: Math.max(0, b.y - pad), width: b.width + 2 * pad, height: b.height + 2 * pad + below } }); };
  const quietShot = async (page, name) => { await page.addStyleTag({ content: '.big,.cust,.oi.now,.unlock.ready{animation:none!important}' }); await shot(page, name); };
  /** Serve the cup at the topping step at once (fixtures only). */
  const serveNow = async (page) => { await page.evaluate(() => { __game.go(__game.S.steps.indexOf('topping')); __game.addTop(__game.S.order.toppings[0]); }); await page.click('#action', { force: true }); await page.waitForSelector('#panel:not([hidden]) #nextBtn', { timeout: 45000 }); };

  // ---- 1. the real flow for a new player at 360x780: first cup, its card, the second cup with tasks, day 1, a task paid
  {
    const [fw, fh] = (process.env.FLOW_VP || '360x780').split('x').map(Number), page = await open(fw, fh, 'en', null), d = driver(page);
    const t0 = Date.now(); await page.waitForTimeout(600); await shot(page, '01-flow-first-cup');
    ok(await page.evaluate(() => document.querySelector('#goals').hidden), 'first cup: no task row (the hook cup stays clean)');
    { const wt = page.waitForTimeout; await playCup(page, d, 'a', false); page.waitForTimeout = wt; } const tCup1 = (Date.now() - t0) / 1000;
    await page.waitForTimeout(1200); await shot(page, '02-flow-first-card');
    ok(!(await page.$('#panel .daily')), 'first card: no daily row yet (it starts from the second cup)');
    await page.click('#nextBtn', { force: true });
    await page.waitForFunction(() => __game.S.n === 1 && __game.S.step === 'pour', null, { timeout: 15000 }); await page.waitForTimeout(700);
    await shot(page, '03-flow-cup2-tasks'); const m3 = await measure(page); judge('360x780 cup 2 pour', m3);
    // every paid chip that shows (a task can finish mid-cup, so its payout may show before cup 3)
    await page.evaluate(() => { window.__paidSeen = []; new MutationObserver(() => { for (const c of document.querySelectorAll('#goals .chip.paid')) if (document.querySelector('#panel').hidden && !window.__paidSeen.includes(c.textContent)) window.__paidSeen.push(c.textContent); }).observe(document.querySelector('#goals'), { subtree: true, childList: true, attributes: true }); });
    const t1 = Date.now(); { const wt = page.waitForTimeout; await playCup(page, d, 'b', false); page.waitForTimeout = wt; } const tCup2 = (Date.now() - t1) / 1000;
    await page.waitForTimeout(2200); await shot(page, '04-flow-card-day1-next-ring');
    const card = await page.evaluate(() => ({ daily: __game.S.daily, txt: (document.querySelector('#panel .daily') || {}).textContent, rt: __game.rt, coins: __game.save.coins }));
    ok(card.daily && card.daily.day === 1 && /Day 1/.test(card.txt), `second cup: the card pays day 1 of the daily gift (${card.txt})`);
    const ringLeft = await page.evaluate(() => parseFloat(getComputedStyle(document.querySelector('#panel .rf')).strokeDashoffset));
    judge('360x780 rating day 1', await measure(page));
    ok(ringLeft > 5 && ringLeft < 90, `the Next ring is part way down while the card waits (${ringLeft.toFixed(0)} of 100 gone)`);
    // after the card: a gift if the box filled during play, then cup 3 where the paid task shows its payout
    await page.click('#nextBtn', { force: true }); await page.waitForTimeout(300);
    if (await page.$('#openBtn')) { await shot(page, '05-flow-gift-box'); await page.click('#openBtn', { force: true }); await page.waitForTimeout(900); await shot(page, '06-flow-gift-open'); await page.click('#nextBtn', { force: true }); }
    await page.waitForFunction(() => __game.S.n === 2 && document.querySelector('#panel').hidden && document.querySelector('#goals .chip.paid'), null, { timeout: 15000, polling: 'raf' }).catch(() => {});
    await shot(page, '07-flow-cup3-task-paid');
    const paid = await page.evaluate(() => window.__paidSeen);
    ok(paid.length >= 1, `cup 2-3: a finished task shows its payout on its chip, in view of play (${paid.join(' | ')})`);
    await page.waitForTimeout(1800); await shot(page, '08-flow-cup3-next-task');
    const after = await page.evaluate(() => ({ paid: document.querySelectorAll('#goals .chip.paid').length, tasks: __game.rt.tasks, box: __game.rt.box, boxes: __game.rt.boxes, ready: __game.rt.ready }));
    ok(after.paid === 0 && after.tasks.length === 2 && after.tasks[0].k !== after.tasks[1].k, `then the next task takes its place (${JSON.stringify(after.tasks)})`);
    console.log(`timing (bot): first cup ${tCup1.toFixed(1)} s, second cup ${tCup2.toFixed(1)} s; gift box ${after.box.toFixed(1)} s filled, ${after.boxes} opened or waiting`);
    ok(page.errs.length === 0, 'flow: no page errors ' + page.errs.join(' | '));
    await page.close();
  }

  if (!process.env.FLOW_ONLY) {
  // ---- 2. fixtures at 360x780: gift ready and open, a task paid mid-cup, a VIP freeze, the shelf
  {
    const page = await open(360, 780, 'en', { cups: 4, coins: 70, owned: [], lastDaily: 29991231, todayDone: 29991231, learned: LEARNED });
    await page.evaluate(() => { __game.rt.box = __game.RC.boxFirstS - 0.3; }); await page.waitForTimeout(900);
    await shot(page, '09-fixture-gift-ready'); await crop(page, 'c01-crop-task-row', '#goals', 8);
    ok(await page.evaluate(() => __game.rt.ready && document.querySelector('#giftT').classList.contains('ready')), 'a full gift box shows Ready on its tile');
    // idle does not fill: no input for longer than the idle limit
    const idle = await page.evaluate(async () => { const r = __game.rt; r.ready = false; r.box = 0; __game.S.idle = 99; const b0 = r.box; await new Promise((res) => setTimeout(res, 600)); return r.box - b0; });
    ok(idle === 0, `an idle player's gift box does not fill (${idle.toFixed(2)} s added)`);
    // a slow test machine must not let the 6 s auto-next run out during the crops
    await page.evaluate(() => { window.gameConfig.ratingAutoNext = 20; __game.rt.ready = true; __game.renderGoals(true); });
    await serveNow(page); await page.waitForTimeout(2600); await crop(page, 'c02-crop-daily-tomorrow-next-ring', '#panel .daily', 10);
    await crop(page, 'c03-crop-next-ring', '#panel .rating-actions', 10);
    await page.click('#nextBtn', { force: true }); await page.waitForSelector('#openBtn', { timeout: 5000 }); await page.waitForTimeout(500);
    await shot(page, '10-fixture-gift-card'); await page.click('#openBtn', { force: true }); await page.waitForTimeout(1200);
    await shot(page, '11-fixture-gift-open'); await crop(page, 'c14-crop-gift-next-ring', '#panel .nextw', 14); judge('360x780 gift open', await measure(page));
    await page.click('#nextBtn', { force: true }); await page.waitForFunction(() => __game.S.step === 'pour' && document.querySelector('#panel').hidden, null, { timeout: 10000 });
    // a topping task finished mid-cup pays at once
    await page.evaluate(() => { const r = __game.rt; r.tasks[1] = { k: 'top', n: 2, of: 3, coins: 25 }; __game.renderGoals(true); __game.go(__game.S.steps.indexOf('topping')); });
    const c0 = await page.evaluate(() => __game.save.coins);
    await page.click('#hud .slot:not(:has(.lock))', { force: true }); await page.waitForTimeout(350);
    await shot(page, '12-fixture-task-paid'); await crop(page, 'c04-crop-chip-paid', '#chip1', 8); await crop(page, 'c05-crop-tray-names', '#tray', 8);
    const c1 = await page.evaluate(() => __game.save.coins);
    ok(c1 - c0 === 25, `a finished task pays its coins once (${c0} -> ${c1})`);
    judge('360x780 topping', await measure(page));
    // a VIP order at the freeze step: the badge and the freeze button carry words
    await page.evaluate(() => { __game.save.cups = 6; __game.newCup(); __game.go(__game.S.steps.indexOf('freeze')); }); await page.waitForTimeout(900);
    await quietShot(page, '13-fixture-vip-freeze'); await crop(page, 'c06-crop-top-bar', '#hud .top', 4, 30); await crop(page, 'c07-crop-badge', '#bubble .badge', 6); await crop(page, 'c08-crop-freeze', '#hold', 8);
    judge('360x780 freeze', await measure(page));
    await page.evaluate(() => { __game.go(__game.S.steps.indexOf('draw')); }); await page.waitForTimeout(500); await shot(page, '14-fixture-draw'); judge('360x780 draw', await measure(page));
    const cover = await page.evaluate(() => { const [, y] = __game.client(0.5, 0.87), a = document.querySelector('#app').getBoundingClientRect(); return { sheet: Math.round((y - a.top) * 720 / a.width), low: Math.round((document.querySelector('#hud .low').getBoundingClientRect().top - a.top) * 720 / a.width) }; });
    ok(cover.low >= cover.sheet, `draw step: shapes, syrups and Done stay below the cream sheet (sheet ends ${cover.sheet}, buttons start ${cover.low})`);
    await page.evaluate(() => { __game.go(__game.S.steps.indexOf('pour')); __game.openShelf(); }); await page.waitForTimeout(600);
    await shot(page, '15-fixture-shelf'); await crop(page, 'c09-crop-shelf-close', '#closeShelf', 8); await crop(page, 'c10-crop-shelf-styles', '#panel .styles', 8);
    ok(page.errs.length === 0, 'fixtures: no page errors ' + page.errs.join(' | '));
    await page.close();
  }

  // ---- 3. every language at 360x640 (the shortest phone): words fit; shots for Arabic 360x780, Indonesian 360x640, a tablet
  for (const [w, h, langs] of [[360, 640, LANGS], [360, 780, ['ar', 'en']], [430, 932, ['en']], [768, 1024, ['en']]]) for (const lang of langs) {
    const tag = `${w}x${h}-${lang}`, page = await open(w, h, lang, { cups: 4, coins: 70, owned: [], lastDaily: 0, todayDone: 29991231, learned: LEARNED });
    await page.evaluate(() => __game.renderGoals(true)); await page.waitForTimeout(300);
    const name = { '360x640-id': ['16-id-360x640', '17-id-360x640'], '360x780-ar': ['18-ar-360x780', '19-ar-360x780'], '768x1024-en': ['20-tablet-768x1024', '21-tablet-768x1024'],
      '360x780-en': ['22-en-360x780', '23-en-360x780'], '430x932-en': ['24-en-430x932', '25-en-430x932'], '360x640-en': ['26-en-360x640', '27-en-360x640'] }[`${w}x${h}-${lang}`], keep = !!name;
    // no letterbox: the app, the 3D view and a full-screen dim reach every edge of the screen
    const fill = await page.evaluate(() => { const a = document.querySelector('#app').getBoundingClientRect(), c = document.querySelector('#cv').getBoundingClientRect(); return [a.left, a.top, innerWidth - a.right, innerHeight - a.bottom, c.width - innerWidth, c.height - innerHeight].map((x) => Math.round(x)); });
    ok(fill.every((x) => x === 0), `${tag}: the game fills the whole screen, no bands (${fill.join(',')})`);
    if (keep) await crop(page, `c15-crop-order-words-${w}x${h}-${lang}`, '#bubble', 8);
    if (keep) await shot(page, `${name[0]}-pour-tasks`);
    judge(tag + ' pour', await measure(page)); // after the shot: measuring pauses and restarts the animations
    await page.evaluate(() => { window.gameConfig.ratingAutoNext = 20; }); // a slow machine must not let the card move on mid-shot
    await serveNow(page); await page.waitForTimeout(2600);
    if (keep) { await shot(page, `${name[1]}-card-day1`); await crop(page, `c16-crop-check-words-${w}x${h}-${lang}`, '#panel .parts', 10, 40); }
    const dim = await page.evaluate(() => { const r = document.querySelector('#panel').getBoundingClientRect(); return [r.left, r.top, innerWidth - r.right, innerHeight - r.bottom].map((x) => Math.round(x)); });
    ok(dim.every((x) => x === 0), `${tag}: the card's dim reaches every screen edge (${dim.join(',')})`);
    if (lang === 'ar' && h === 780) await crop(page, 'c11-crop-ar-daily-next', '#panel .card', 0);
    judge(tag + ' rating', await measure(page));
    ok(await page.evaluate(() => !!document.querySelector('#panel .daily.now')), `${tag}: day 1 of the daily gift on the card`);
    ok(page.errs.length === 0, `${tag}: no page errors ` + page.errs.join(' | '));
    await page.close();
  }
  {
    const page = await open(360, 780, 'ar', { cups: 4, coins: 70, owned: [], lastDaily: 29991231, todayDone: 29991231, learned: LEARNED });
    await page.evaluate(() => { __game.rt.box = 20; __game.renderGoals(true); }); await page.waitForTimeout(500); await crop(page, 'c12-crop-ar-task-row', '#goals', 8); await crop(page, 'c13-crop-ar-top-bar', '#hud .top', 4);
    await page.close();
  }
  }
  await browser.close(); server.close();
  console.log(failed ? `\n${failed} FAILED` : '\nretain-shots: all ok'); process.exit(failed ? 1 : 0);
})().catch((e) => { console.error(e); server.close(); process.exit(1); });
