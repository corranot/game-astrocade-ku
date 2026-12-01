// PROTOTYPE - NOT FOR PRODUCTION
// Plays pictures from..to (level indexes) at the phone shape (360 x 780): each picture waiting, mid-reveal and alive,
// solved with the player's own lines along each part, plus every resident in My Town. Fails on any page error or a
// picture that does not win. Usage: node ch-shots.js <folder> <from> <to>
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const [out = 'ch', from = '10', to = '14'] = process.argv.slice(2); fs.mkdirSync(out, { recursive: true });
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json' };
const server = http.createServer((q, r) => { const f = path.join(__dirname, decodeURIComponent(q.url.split('?')[0]).replace(/^\/$/, '/index.html')); fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); } else { r.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); r.end(d); } }); });
let failed = 0; const ok = (c, what) => { console.log((c ? '  ok  ' : '  FAIL ') + what); if (!c) failed++; };
(async () => {
  await new Promise((r) => server.listen(0, r));
  const browser = await chromium.launch(), page = await (await browser.newContext({ viewport: { width: 360, height: 780 }, deviceScaleFactor: 2 })).newPage();
  const errors = []; page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto(`http://127.0.0.1:${server.address().port}/index.html?local`); await page.waitForFunction(() => window.__game && window.__game.S && window.__frames > 3);
  await page.evaluate(() => { const g = window.__game; g.save.ftue = { jar: true, town: true, wall: true, box: true }; });
  const toClient = (pts) => page.evaluate((pts) => { const g = window.__game, r = document.querySelector('canvas').getBoundingClientRect(); return pts.map(([x, y]) => [r.left + x / 720 * r.width, r.top + (y + g.OY) / g.TH * r.height]); }, pts);
  const shot = (name) => page.screenshot({ path: path.join(out, name + '.jpg'), quality: 82 });
  const wob = (pts) => pts.map((p, i) => [p[0] + Math.sin(i * 1.3) * 8, p[1] + Math.cos(i * 0.9) * 8]);
  for (let i = +from; i <= +to; i++) {
    await page.evaluate((i) => { const g = window.__game; g.save.level = i; g.rt().tasks.forEach((t) => { t.n = 0; }); g.newLevel(i); }, i); // the real task targets; counts start fresh so no task pops mid-shot await page.waitForTimeout(900);
    const n = String(i + 1).padStart(2, '0'); await shot(`L${n}-a-waiting`);
    const parts = await page.evaluate(() => window.__game.partsOf(window.__game.S.lv).length);
    for (let k = 0; k < parts; k++) {
      const pts = await toClient(wob(await page.evaluate(() => window.__game.target.filter((_, j) => j % 2 === 0).concat([window.__game.target[window.__game.target.length - 1]]))));
      await page.mouse.move(pts[0][0], pts[0][1]); await page.mouse.down(); for (const p of pts.slice(1)) await page.mouse.move(p[0], p[1], { steps: 2 }); await page.mouse.up();
      await page.waitForFunction(() => !window.__game.S.pen, null, { timeout: 4000 }).catch(() => {}); await page.waitForTimeout(500);
    }
    const won = await page.evaluate(() => window.__game.S.won >= 0 && !window.__game.S.assisted);
    ok(won, `picture ${i + 1} is won by lines along its parts`);
    await page.waitForFunction(() => window.__game.S.won > 0.6, null, { timeout: 4000 }).catch(() => {}); await shot(`L${n}-b-reveal`);
    await page.waitForFunction(() => window.__game.S.won > 2.2, null, { timeout: 5000 }).catch(() => {}); await shot(`L${n}-c-alive`);
  }
  // the residents these pictures send to My Town, all together on the street
  await page.evaluate(async ([a, b]) => { const g = window.__game, kinds = g.TOWN_KINDS.slice(a, b + 1), items = [], { SLOTS } = await import('./town.js');
    kinds.forEach((kind, j) => items.push({ type: 'res', kind, n: a + j, rare: -1, x: SLOTS[j % SLOTS.length][0] - 420, row: SLOTS[j % SLOTS.length][1] })); // their real lots, scrolled into view
    g.townTest({ items, width: 1200, fresh: items.map(() => false), raise: -1, daily: 'done', wallOpen: true, hour: 12 }); }, [+from, +to]);
  await page.waitForTimeout(900); await shot(`town-${from}-${to}`);
  ok(errors.length === 0, 'no page errors: ' + errors.join(' | '));
  await browser.close(); server.close(); console.log(failed ? `${failed} FAILED` : 'all passed'); process.exit(failed ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
