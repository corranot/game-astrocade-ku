// PROTOTYPE - NOT FOR PRODUCTION
// The finale after picture 60 in the real flow: the last chapter's wall, the town raising the last building, then the
// Town Hero medal and the rolling cast, and play going on. Phone shape 360 x 780. Usage: node hero-shots.js <folder>
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const [out = 'hero'] = process.argv.slice(2); fs.mkdirSync(out, { recursive: true });
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json' };
const server = http.createServer((q, r) => { const f = path.join(__dirname, decodeURIComponent(q.url.split('?')[0]).replace(/^\/$/, '/index.html')); fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); } else { r.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); r.end(d); } }); });
let failed = 0; const ok = (c, what) => { console.log((c ? '  ok  ' : '  FAIL ') + what); if (!c) failed++; };
(async () => {
  await new Promise((r) => server.listen(0, r));
  const browser = await chromium.launch(), page = await (await browser.newContext({ viewport: { width: 360, height: 780 }, deviceScaleFactor: 2 })).newPage();
  const errors = []; page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto(`http://127.0.0.1:${server.address().port}/index.html?local&cfg=` + encodeURIComponent(JSON.stringify({ cardRestSeconds: 0.4 })));
  await page.waitForFunction(() => window.__game && window.__game.S && window.__frames > 3);
  const shot = (name) => page.screenshot({ path: path.join(out, name + '.jpg'), quality: 82 });
  const tapMid = async () => { const r = await page.evaluate(() => { const b = document.querySelector('canvas').getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height * 0.55]; }); await page.mouse.click(r[0], r[1]); };
  await page.evaluate(() => { const g = window.__game; g.save.ftue = { jar: true, town: true, wall: true, box: true }; g.LEVELS.forEach((lv, n) => g.partsOf(lv).forEach((_, k) => { g.save.art[g.artKey(n, k)] = [[100, 600], [300, 620], [500, 600]]; })); g.tw().blds = g.LEVELS.length / 5 - 1; g.openWall(g.LEVELS.length / 5 - 1, g.LEVELS.length, true); });
  // the wall waits for a tap on Next (no auto-advance since the open-Next change)
  await page.waitForTimeout(1500);
  const nx = await page.evaluate(() => { const g = window.__game, p = g.cardAt(5), c = document.querySelector('canvas').getBoundingClientRect(); return [c.left + (p.x + g.CARD.w / 2) / 720 * c.width, c.top + (p.y + g.CARD.h / 2 + g.OY) / g.TH * c.height]; });
  await page.mouse.click(nx[0], nx[1]);
  await page.waitForFunction(() => window.__game.view === 'town', null, { timeout: 15000 });
  await page.waitForTimeout(2500); await shot('hero-0-last-building');
  await page.evaluate(() => { const t = window.__game.town, b = t.TB.back; t.tap([b.x + b.s / 2, b.y + b.s / 2]); }); // the town's Play button
  await page.waitForFunction(() => window.__game.view === 'hero', null, { timeout: 5000 }).catch(() => {});
  ok(await page.evaluate(() => window.__game.view === 'hero'), 'after the last building the Town Hero finale opens');
  await page.waitForTimeout(1200); await shot('hero-1-medal');
  await page.waitForTimeout(4000); await shot('hero-2-cast');
  await page.waitForTimeout(5000); await shot('hero-3-cast-late');
  await tapMid(); await page.waitForTimeout(800); await shot('hero-4-thanks');
  ok(await page.evaluate(() => window.__game.save.ftue.hero === true), 'the finale is saved as seen');
  await tapMid(); await page.waitForTimeout(800);
  ok(await page.evaluate(() => window.__game.view === 'play' && window.__game.S.i === window.__game.LEVELS.length), 'a tap at the end plays on into round 2');
  await shot('hero-5-round2');
  ok(errors.length === 0, 'no page errors: ' + errors.join(' | '));
  await browser.close(); server.close(); console.log(failed ? `${failed} FAILED` : 'all passed'); process.exit(failed ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
