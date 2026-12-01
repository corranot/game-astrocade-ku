// PROTOTYPE - NOT FOR PRODUCTION
// Checks that Draw It Alive 2 reads only its own saves: a part 1 save starts fresh, its own save resumes.
// Usage: node save-check.js <evidence folder>
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const out = process.argv[2] || 'evidence'; fs.mkdirSync(out, { recursive: true });
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json' };
const server = http.createServer((q, r) => {
  const f = path.join(__dirname, decodeURIComponent(q.url.split('?')[0]).replace(/^\/$/, '/index.html'));
  fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); } else { r.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); r.end(d); } });
});
let failed = 0;
const ok = (c, w) => { console.log((c ? '  ok  ' : '  FAIL ') + w); if (!c) failed++; };
(async () => {
  await new Promise((r) => server.listen(0, r));
  const base = `http://127.0.0.1:${server.address().port}/index.html?local`;
  const browser = await chromium.launch();
  const run = async (stored, vp = { width: 360, height: 780 }) => {
    const ctx = await browser.newContext({ viewport: vp }); const page = await ctx.newPage(); const errors = [];
    page.on('pageerror', (e) => errors.push(String(e)));
    await page.addInitScript((st) => { window.__writes = []; let l; Object.defineProperty(window, 'lib', { configurable: true, get: () => l, set: (v) => { l = v; v.getUserGameState = async () => ({ state: st }); v.saveUserGameState = async (s) => { window.__writes.push(JSON.parse(JSON.stringify(s))); }; } }); }, stored);
    await page.goto(base); await page.waitForFunction(() => window.__game && window.__game.S && window.__writes.length > 0);
    const r = await page.evaluate(() => ({ level: window.__game.save.level, i: window.__game.S.i, w: window.__writes[window.__writes.length - 1] }));
    return { page, ctx, r, errors };
  };
  const p1 = await run({ progressVersion: 7, level: 49, stars: { 0: 3 }, drops: 40, stickers: [1, 2] });
  ok(p1.r.level === 0 && p1.r.i === 0, 'a part 1 save is ignored: the player starts at picture 1');
  ok(p1.r.w.game === 'dia2' && p1.r.w.progressVersion === 1, 'the written save is marked as this game, version 1');
  ok(!Object.keys(p1.r.w.stars).length && p1.r.w.drops === 0 && !p1.r.w.stickers.length, 'no part 1 stars, drops or stickers carried over');
  ok(!p1.errors.length, 'no page errors ' + p1.errors.join(' '));
  await p1.page.waitForTimeout(700); await p1.page.screenshot({ path: path.join(out, 'm1-first-frame-360x780.jpg'), quality: 82 });
  await p1.ctx.close();
  const own = await run({ game: 'dia2', progressVersion: 1, level: 3 });
  ok(own.r.level === 3, 'its own save resumes at its level');
  await own.ctx.close();
  await browser.close(); server.close();
  console.log(failed ? `${failed} FAILED` : 'all passed'); process.exit(failed ? 1 : 0);
})();
