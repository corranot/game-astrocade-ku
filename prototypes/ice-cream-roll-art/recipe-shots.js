// PROTOTYPE - NOT FOR PRODUCTION
// Recipe book evidence: a returning player's recipe cup played with real pointer input at 360x780 (touch phone
// emulation), its order badge, the rating card with the book row, a missed recipe, the full-book card, and Indonesian
// and Arabic cards, plus 2x crops. Usage: node recipe-shots.js <out folder>
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const { driver, playCup, types } = require('./playtest.js');
const out = process.argv[2]; fs.mkdirSync(out, { recursive: true });
const server = http.createServer((q, s) => { const f = path.join(__dirname, q.url.split('?')[0] === '/' ? 'index.html' : q.url.split('?')[0]); fs.readFile(f, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'content-type': types[path.extname(f)] || 'text/plain' }); s.end(d); }); });
let failed = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) failed++; };
const LEARNED = { pour: 1, fruit: 1, chop: 1, spread: 1, draw: 1, freeze: 1, roll: 1, topping: 1 };
const d0 = new Date(), today = d0.getFullYear() * 10000 + (d0.getMonth() + 1) * 100 + d0.getDate();
const ALL = ['matcha', 'ocean', 'taro', 'cookie', 'blueberry', 'dragonfruit', 'wafer', 'gummy'];
const preset = (o) => ({ coins: 120, cups: 4, owned: [], learned: LEARNED, lastDaily: today, todayDone: today, book: [], ...o });

(async () => {
  await new Promise((r) => server.listen(0, r));
  const url = `http://localhost:${server.address().port}/?local`;
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const open = async (lang, p) => {
    const ctx = await browser.newContext({ viewport: { width: 360, height: 780 }, deviceScaleFactor: 2, locale: lang, hasTouch: true, isMobile: true });
    const page = await ctx.newPage(); page.errs = []; page.on('pageerror', (e) => page.errs.push(String(e)));
    await page.addInitScript((p) => { window.__preset = p; }, p);
    await page.goto(url); await page.waitForFunction(() => window.__game && __game.saveLoaded && __game.S, null, { timeout: 40000 });
    await page.evaluate(() => document.fonts.ready); await page.waitForTimeout(700);
    return page;
  };
  const shot = (page, name) => page.screenshot({ path: path.join(out, name + '.jpg'), quality: 88 });
  const crop = async (page, name, sel, pad = 8) => { const el = await page.$(sel); if (!el) return ok(false, 'crop target ' + sel); const b = await el.boundingBox(); await page.screenshot({ path: path.join(out, name + '.jpg'), quality: 92, clip: { x: Math.max(0, b.x - pad), y: Math.max(0, b.y - pad), width: Math.min(360, b.width + 2 * pad), height: b.height + 2 * pad } }); };
  // pads in CSS px: 8 px at 360 wide is the 16-unit grid margin
  const fits = (page) => page.evaluate(() => { const c = document.querySelector('#panel .card').getBoundingClientRect(), row = document.querySelector('#panel .book'); const r = row && row.getBoundingClientRect();
    const over = [...document.querySelectorAll('#panel .book .lbl, #bubble .badge .lbl')].filter((el) => el.scrollWidth > el.clientWidth + 1).map((e) => e.textContent);
    const kids = row ? [...row.children].map((e) => e.getBoundingClientRect()) : [];
    return { cardTop: Math.round(c.top), cardBottom: Math.round(innerHeight - c.bottom), inCard: !r || (r.left >= c.left && r.right <= c.right), padL: r ? Math.round(Math.min(...kids.map((k) => k.left)) - r.left) : 0, padR: r ? Math.round(r.right - Math.max(...kids.map((k) => k.right))) : 0, over }; });
  // a fixture cup made exactly to order (all steps right), served from the topping step
  const serveNow = async (page) => { await page.evaluate(() => { const S = __game.S, o = S.order; __game.go(S.steps.indexOf('topping')); Object.assign(S.made, { base: o.base, pour: 1, cover: 1, rolls: 1, art: o.art, fruits: o.fruits.flatMap((f) => Array(o.fruits.length > 1 ? 2 : 3).fill(f)) }); for (const t of o.toppings) __game.addTop(t); }); await page.click('#action', { force: true }); await page.waitForSelector('#panel:not([hidden]) #nextBtn', { timeout: 45000 }); await page.waitForTimeout(2200); };

  // 1. a real recipe cup: cup 5 of a returning player is the first recipe of the book
  {
    const page = await open('en', preset({})), d = driver(page);
    const o = await page.evaluate(() => __game.S.order);
    ok(o.special === 'recipe' && o.recipe === 'r_dream', `cup 5 is the first recipe order (${o.special} ${o.recipe})`);
    await shot(page, 'ice-01-recipe-order'); await crop(page, 'ice-c01-recipe-badge-2x', '#bubble', 10);
    const wt = page.waitForTimeout; await playCup(page, d, 'r', false); page.waitForTimeout = wt;
    await page.waitForSelector('#panel:not([hidden]) .book', { timeout: 30000 }); await page.waitForTimeout(2400);
    await shot(page, 'ice-02-recipe-learned-card'); await crop(page, 'ice-c02-book-row-2x', '#panel .book', 8);
    const st = await page.evaluate(() => ({ book: __game.save.book, stars: __game.S.result.stars, txt: document.querySelector('#panel .book').textContent }));
    ok(st.stars < 2 || st.book.includes('r_dream'), `played cup: ${st.stars} stars, book ${JSON.stringify(st.book)} (${st.txt})`);
    const f = await fits(page); ok(f.cardTop >= 8 && f.cardBottom >= 8 && f.inCard && f.padL >= 8 && f.padR >= 8 && !f.over.length, `card fits: ${JSON.stringify(f)}`);
    await page.click('#nextBtn', { force: true }); await page.waitForTimeout(400);
    if (await page.$('#openBtn')) { await page.click('#openBtn', { force: true }); await page.waitForTimeout(900); await page.click('#nextBtn', { force: true }); }
    await page.waitForFunction(() => __game.S.n === 5 && document.querySelector('#panel').hidden, null, { timeout: 15000 });
    ok((await page.evaluate(() => __game.S.order.special)) !== 'recipe', 'the cup after a recipe is a normal one');
    ok(page.errs.length === 0, 'flow: no page errors ' + page.errs.join(' | '));
    await page.context().close();
  }
  // 2. a missed recipe (1 star): the row says what it takes, nothing is learned
  {
    const page = await open('en', preset({ cups: 7, book: ['r_dream'] }));
    await page.evaluate(() => { __game.go(__game.S.steps.indexOf('topping')); __game.addTop('sprinkles'); }); await page.click('#action', { force: true });
    await page.waitForSelector('#panel:not([hidden]) .book', { timeout: 45000 }); await page.waitForTimeout(2200);
    const st = await page.evaluate(() => ({ book: __game.save.book, stars: __game.S.result.stars }));
    ok(!st.book.includes('r_chocoban') || st.stars >= 2, `missed recipe not learned (${st.stars} stars, ${JSON.stringify(st.book)})`);
    await shot(page, 'ice-03-recipe-missed-card'); await crop(page, 'ice-c03-book-row-missed-2x', '#panel .book', 8);
    await page.context().close();
  }
  // 3. the last recipe: full book bonus, once
  for (const lang of ['en', 'id', 'ar']) {
    const page = await open(lang, preset({ cups: 25, owned: ALL, book: ['r_dream', 'r_chocoban', 'r_mango', 'r_kiwi', 'r_cookies', 'r_matcha', 'r_ocean'] }));
    const o = await page.evaluate(() => __game.S.order); ok(o.recipe === 'r_dragon', `${lang}: last recipe ordered (${o.recipe})`);
    if (lang !== 'en') await crop(page, `ice-c05-badge-${lang}-2x`, '#bubble', 10);
    const c0 = await page.evaluate(() => __game.save.coins); await serveNow(page);
    const st = await page.evaluate(() => ({ coins: __game.save.coins, done: __game.save.bookDone, n: __game.save.book.length }));
    ok(st.done && st.n === 8 && st.coins - c0 >= 300, `${lang}: full book pays ${st.coins - c0} coins, done=${st.done}`);
    await shot(page, `ice-04-book-full-${lang}`); await crop(page, `ice-c04-book-full-${lang}-2x`, '#panel .book', 8);
    const f = await fits(page); ok(f.cardTop >= 8 && f.cardBottom >= 8 && f.inCard && f.padL >= 8 && f.padR >= 8 && !f.over.length, `${lang} card fits: ${JSON.stringify(f)}`);
    ok(page.errs.length === 0, `${lang}: no page errors ` + page.errs.join(' | '));
    await page.context().close();
  }
  await browser.close(); server.close();
  console.log(failed ? `${failed} FAILED` : 'all ok'); process.exit(failed ? 1 : 0);
})();
