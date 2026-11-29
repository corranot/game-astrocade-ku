// PROTOTYPE - NOT FOR PRODUCTION
// Screenshots of the task chips, the seven-day gift, the labelled buttons and the wall's Next, on phone shapes and
// in every language, plus layout checks that measure inside the controls. Usage: node retain-shots.js <folder>
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const out = process.argv[2] || 'evidence'; fs.mkdirSync(out, { recursive: true });
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json' };
const server = http.createServer((q, r) => {
  const f = path.join(__dirname, decodeURIComponent(q.url.split('?')[0]).replace(/^\/$/, '/index.html'));
  fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); } else { r.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); r.end(d); } });
});
let failed = 0;
const ok = (cond, what) => { console.log((cond ? '  ok  ' : '  FAIL ') + what); if (!cond) failed++; };
const SHAPES = [[360, 780], [360, 640], [430, 932], [768, 1024]];
const LANGS = ['en', 'ar', 'es', 'vi', 'hi', 'bn', 'id'];

(async () => {
  await new Promise((r) => server.listen(0, r));
  const base = `http://127.0.0.1:${server.address().port}/index.html?local`;
  const browser = await chromium.launch();
  const open = async (w, h, lang, cfg = {}) => {
    const page = await (await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, hasTouch: true })).newPage();
    page.errors = []; page.on('pageerror', (e) => page.errors.push(String(e)));
    await page.goto(base + '&cfg=' + encodeURIComponent(JSON.stringify(cfg))); await page.waitForFunction(() => window.__game && window.__game.S && window.__frames > 3);
    await page.evaluate((l) => window.__game.setLang(l), lang);
    return page;
  };
  // canvas point -> page point, and a drag along the part to draw
  const at = (page, p) => page.evaluate((p) => { const r = document.getElementById('game').getBoundingClientRect(); return [r.left + p[0] / 720 * r.width, r.top + p[1] / 1280 * r.height]; }, p);
  const draw = async (page) => {
    const pts = await page.evaluate(() => window.__game.target.filter((_, i) => i % 3 === 0).concat([window.__game.target[window.__game.target.length - 1]]));
    const a = await at(page, pts[0]); await page.mouse.move(a[0], a[1]); await page.mouse.down();
    for (const p of pts.slice(1)) { const q = await at(page, p); await page.mouse.move(q[0], q[1]); }
    await page.mouse.up();
  };
  const shot = (page, name) => page.screenshot({ path: path.join(out, name + '.jpg'), quality: 88 });
  const finished = (page) => page.evaluate(() => { const g = window.__game; g.LEVELS.forEach((lv, n) => g.partsOf(lv).forEach((_, k) => { g.save.art[g.artKey(n, k)] = g.partsOf(lv)[k].target.map((q) => q.slice()); })); });

  for (const [w, h] of SHAPES) for (const lang of (w === 360 && h === 780 ? LANGS : ['en', 'ar'])) {
    const tagName = `${w}x${h}-${lang}`;
    console.log(tagName);
    // 1. the real flow: level 1 is drawn, the chips arrive with the jar; level 2 pays day 1 of the gift and a task
    let page = await open(w, h, lang, { boxAutoOpen: 99 });
    await page.waitForTimeout(300); if (lang === 'en') await shot(page, `${tagName}-01-first-frame`);
    await draw(page); await page.waitForFunction(() => window.__game.S.i === 1 && window.__game.S.won < 0, null, { timeout: 15000 });
    await page.waitForTimeout(700); await shot(page, `${tagName}-02-level2-chips`);
    // layout, measured inside the controls on the live screen
    const lay = await page.evaluate(() => {
      const g = window.__game, res = [];
      for (let i = 0; i < 2; i++) {
        const c = g.chipAt(i), ink = g.chipInk[i].slice().sort((a, b) => a[0] - b[0]);
        res.push({ padL: Math.round(ink[0][0] - c.x), padR: Math.round(c.x + c.w - ink[ink.length - 1][1]), gaps: ink.slice(1).map((s, j) => Math.round(s[0] - ink[j][1])) });
      }
      const b0 = g.chipAt(0), b1 = g.chipAt(1);
      return { res, between: b1.x - b0.x - b0.w, toWall: g.WALLB.x - b1.x - b1.w, left: b0.x, bottom: [b0.y + b0.h, g.WALLB.y + g.WALLB.s], n: g.chipInk.map((k) => k.length) };
    });
    for (const [i, r] of lay.res.entries()) {
      ok(r.padL >= 8 && r.padR >= 8, `${tagName}: chip ${i + 1} words keep 8 px or more inside the pill (${r.padL} px and ${r.padR} px)`);
      ok(r.gaps.every((x) => x >= 6) && Math.abs(r.padL - r.padR) <= 2, `${tagName}: chip ${i + 1} content is centred, with 6 px or more between word, count and reward (gaps ${r.gaps.join(', ')} px)`);
    }
    ok(lay.between === 8 && lay.toWall === 24 && lay.left === 24 && lay.bottom[0] === lay.bottom[1], `${tagName}: chips on the grid (8 px apart, 24 px margins, same bottom edge as the wall button)`);
    await draw(page); await page.waitForFunction(() => window.__game.S.won > 2.3, null, { timeout: 8000 }); await shot(page, `${tagName}-03-daily-day1-task-done`);
    const s = await page.evaluate(() => ({ daily: window.__game.S.daily, day: window.__game.S.dailyDay, taskN: window.__game.rt().taskN, tasks: window.__game.rt().tasks }));
    ok(s.daily === 3 && s.day === 1, `${tagName}: the second picture of the first day pays day 1 of the gift (${s.daily} drops, day ${s.day})`);
    ok(s.taskN === 2 && s.tasks.length === 2 && s.tasks[0].k !== s.tasks[1].k, `${tagName}: two tasks are done and paid by the second picture, and new ones took their place (${JSON.stringify(s.tasks)})`);
    ok(page.errors.length === 0, `${tagName}: no page errors ` + page.errors.join(' | '));
    await page.context().close();
    // 2. fixtures: day 5 of the strip, the wall with its Next ring, the book, the tutorial hints
    page = await open(w, h, lang, { boxAutoOpen: 99 });
    await page.evaluate(() => { const g = window.__game; g.save.level = 7; g.save.day = g.today() - 1; g.rt().dg = { day: 4, ymd: g.today() - 1 }; g.save.ftue = { jar: true, wall: true }; g.newLevel(7); });
    await page.waitForTimeout(400); await shot(page, `${tagName}-04-gift-waiting`);
    await draw(page); await page.waitForFunction(() => window.__game.S.won > 2.3, null, { timeout: 8000 }); await shot(page, `${tagName}-05-daily-day5`);
    await finished(page);
    await page.evaluate(() => { const g = window.__game; g.save.level = 5; g.openWall(0, 5, true); }); await page.waitForTimeout(6000); await shot(page, `${tagName}-06-wall-next-ring`);
    const pr = await page.evaluate(() => window.__game.wallProgress());
    ok(pr > 0.1 && pr < 0.6, `${tagName}: the ring is part way while the pictures play (${pr.toFixed(2)})`);
    await page.evaluate(() => { const g = window.__game; g.save.stickers = [0, 1, 2, 3, 4, 5, 6, 8, 12, 13, 24]; g.newLevel(7); g.openBook(); }); await page.waitForTimeout(300); await shot(page, `${tagName}-07-book`);
    await page.evaluate(() => { const g = window.__game; g.save.ftue = {}; g.newLevel(7); }); await page.waitForTimeout(900); await shot(page, `${tagName}-08-hint-jar`);
    await page.evaluate(() => { const g = window.__game; g.save.ftue = { jar: true }; g.newLevel(8); }); await page.waitForTimeout(900); await shot(page, `${tagName}-09-hint-wall`);
    await page.evaluate(() => { const g = window.__game; g.save.ftue = { jar: true, wall: true }; g.save.drops = 6; g.newLevel(8); g.openBox(() => g.newLevel(8)); }); await page.waitForTimeout(500); await shot(page, `${tagName}-10-box`);
    ok(page.errors.length === 0, `${tagName}: no page errors on the fixture screens ` + page.errors.join(' | '));
    await page.context().close();
  }

  // 3. on every level the chips and the gift strip are clear of every part to draw
  console.log('levels');
  const page = await open(360, 780, 'en');
  const clear = await page.evaluate(() => {
    const g = window.__game, bad = [];
    g.LEVELS.forEach((lv, n) => g.partsOf(lv).forEach((p) => p.target.forEach((q) => {
      for (const flip of [0, 1]) { const x = flip ? 720 - q[0] : q[0];
        for (let i = 0; i < 2; i++) { const c = g.chipAt(i); if (x > c.x - 40 && x < c.x + c.w + 40 && q[1] > c.y - 40) bad.push(n + 1); } }
    })));
    return [...new Set(bad)];
  });
  const busy = await page.evaluate(() => {
    const g = window.__game, out = [];
    for (let n = 0; n < g.LEVELS.length; n++) { g.save.level = 25; g.newLevel(n); const b = g.backLayer.getContext('2d'), d = b.getImageData(g.CHIP.x - 8, g.CHIP.y - 8, 2 * g.CHIP.w + g.CHIP.gap + 16, g.CHIP.h + 16).data, count = new Map();
      for (let k = 0; k < d.length; k += 16) { const c = d[k] + ',' + d[k + 1] + ',' + d[k + 2]; count.set(c, (count.get(c) || 0) + 1); }
      const base = [...count.entries()].sort((x, y) => y[1] - x[1])[0][0].split(',').map(Number); let other = 0, all = 0;
      for (let k = 0; k < d.length; k += 16) { all++; if (Math.abs(d[k] - base[0]) + Math.abs(d[k + 1] - base[1]) + Math.abs(d[k + 2] - base[2]) > 90) other++; }
      out.push(Math.round(other / all * 100)); }
    return out;
  });
  console.log('  scenery under the chip row, % of area per level: ' + busy.join(' '));
  ok(clear.length === 0, 'no level has a part to draw within 40 px of the chips, mirrored rounds included (' + clear.join(', ') + ')');
  for (const n of [0, 4, 9, 14, 19, 24]) { await page.evaluate((n) => { const g = window.__game; g.save.level = 25; g.newLevel(n); }, n); await page.waitForTimeout(400); await shot(page, `360x780-en-level${n + 1}-hud`); }
  await browser.close(); server.close();
  console.log(failed ? `${failed} FAILED` : 'retain-shots: all ok'); process.exit(failed ? 1 : 0);
})();
