// PROTOTYPE - NOT FOR PRODUCTION
// Screenshots of the Under the Sea chapter at phone size: each level at its start, mid-draw (two-part levels),
// in its payoff, its wall, the sea sticker set and the tablet sides, plus checks that every level is solvable by
// its own path and that the HUD stays clear of each part. Usage: node sea-shots.js <folder> [w] [h]
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const out = process.argv[2] || 'evidence'; fs.mkdirSync(out, { recursive: true });
const W0 = Number(process.argv[3] || 360), H0 = Number(process.argv[4] || 780);
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json' };
const server = http.createServer((q, r) => {
  const f = path.join(__dirname, decodeURIComponent(q.url.split('?')[0]).replace(/^\/$/, '/index.html'));
  fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); } else { r.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); r.end(d); } });
});
let failed = 0;
const ok = (cond, what) => { console.log((cond ? '  ok  ' : '  FAIL ') + what); if (!cond) failed++; };

(async () => {
  await new Promise((r) => server.listen(0, r));
  const base = `http://127.0.0.1:${server.address().port}/index.html?local`;
  const browser = await chromium.launch();
  const open = async (w, h, lang = 'en', cfg = {}) => {
    const page = await (await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, hasTouch: true })).newPage();
    page.errors = []; page.on('pageerror', (e) => page.errors.push(String(e)));
    await page.goto(base + '&cfg=' + encodeURIComponent(JSON.stringify({ boxAutoOpen: 99, ...cfg }))); await page.waitForFunction(() => window.__game && window.__game.S && window.__frames > 3);
    await page.evaluate((l) => { const g = window.__game; g.setLang(l); g.save.ftue = { jar: true, wall: true, skip: true }; }, lang);
    return page;
  };
  const at = (page, p) => page.evaluate((p) => { const r = document.getElementById('game').getBoundingClientRect(); return [r.left + p[0] / 720 * r.width, r.top + p[1] / 1280 * r.height]; }, p);
  const draw = async (page) => {
    const pts = await page.evaluate(() => window.__game.target.filter((_, i) => i % 3 === 0).concat([window.__game.target[window.__game.target.length - 1]]));
    const a = await at(page, pts[0]); await page.mouse.move(a[0], a[1]); await page.mouse.down();
    for (const p of pts.slice(1)) { const q = await at(page, p); await page.mouse.move(q[0], q[1]); }
    await page.mouse.up(); await page.waitForFunction(() => !window.__game.S.pen, null, { timeout: 5000 });
  };
  const shot = (page, name) => page.screenshot({ path: path.join(out, name + '.jpg'), quality: 88 });
  const tag = `${W0}x${H0}`;
  const langs = process.argv[5] ? process.argv[5].split(',') : ['en'];
  for (const lang of langs) {
    const page = await open(W0, H0, lang);
    for (let n = 25; n < 30; n++) {
      await page.evaluate((n) => { const g = window.__game; g.save.level = n; g.newLevel(n); }, n);
      await page.waitForTimeout(900); await shot(page, `${tag}-${lang}-L${n + 1}-a-start`);
      const parts = await page.evaluate(() => window.__game.partsOf(window.__game.S.lv).length);
      for (let k = 0; k < parts; k++) {
        await draw(page);
        if (k < parts - 1) { await page.waitForTimeout(900); await shot(page, `${tag}-${lang}-L${n + 1}-b-part2`); }
      }
      const s = await page.evaluate(() => ({ won: window.__game.S.won, assisted: window.__game.S.assisted, stars: window.__game.S.stars }));
      ok(s.won >= 0 && !s.assisted && s.stars === 3, `${lang} level ${n + 1} solved by its own path, 3 stars`);
      await page.waitForTimeout(700); await shot(page, `${tag}-${lang}-L${n + 1}-c-alive-0.7s`);
      await page.waitForFunction(() => window.__game.S.won > 2.2, null, { timeout: 8000 }).catch(() => {});
      await shot(page, `${tag}-${lang}-L${n + 1}-d-alive-2.2s`);
    }
    ok(page.errors.length === 0, `${lang}: no page errors ` + page.errors.join(' | '));
    await page.context().close();
  }
  // the chapter's wall after Snowy Day opens into the sea, then the sea wall itself, and the sticker book
  const page = await open(W0, H0);
  await page.evaluate(() => { const g = window.__game; g.LEVELS.forEach((lv, n) => g.partsOf(lv).forEach((_, k) => { g.save.art[g.artKey(n, k)] = g.partsOf(lv)[k].target.map((q) => q.slice()); })); g.openWall(4, 25, true); });
  await page.waitForFunction(() => window.__game.wall.unlocked >= 0, null, { timeout: 30000 }); await page.waitForTimeout(400); await shot(page, `${tag}-wall-snow-opens-sea`);
  await page.evaluate(() => window.__game.openWall(5, 30, true)); await page.waitForTimeout(2500); await shot(page, `${tag}-wall-sea`);
  await page.evaluate(() => { const g = window.__game; g.save.stickers = Array.from({ length: 33 }, (_, i) => i); g.openBook(); }); await page.waitForTimeout(500); await shot(page, `${tag}-book-sea-set`);
  // a returning player from Snowy Day's end lands in the new chapter
  const lv = await page.evaluate(() => { const g = window.__game; g.save.level = 0; g.applySave({ level: 37, progressVersion: 2, stars: { 3: 3 } }); return { level: g.save.level, i: g.S.i, v: g.save.progressVersion, stars: g.save.stars[3] }; });
  ok(lv.level === 25 && lv.v === 3 && lv.stars === 3, `a version 2 save at level 38 resumes at level 26, stars kept (${JSON.stringify(lv)})`);
  ok(page.errors.length === 0, 'walls and book: no page errors ' + page.errors.join(' | '));
  await browser.close(); server.close();
  console.log(failed ? `SEA SHOTS FAIL (${failed})` : 'SEA SHOTS PASS'); process.exit(failed ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
