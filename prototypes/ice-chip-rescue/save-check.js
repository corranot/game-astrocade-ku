// PROTOTYPE - NOT FOR PRODUCTION
// Checks that Ice Chip Rescue reads only its own saves: a save from another game starts fresh, its own save resumes.
// Usage: node save-check.js <evidence folder>
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const out = process.argv[2] || 'evidence'; fs.mkdirSync(out, { recursive: true });
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp', '.mp3': 'audio/mpeg', '.woff2': 'font/woff2' };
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
    const r = await page.evaluate(() => ({ n: window.__game.save.n, w: window.__writes[window.__writes.length - 1] }));
    return { page, ctx, r, errors };
  };
  const other = await run({ n: 40, coins: 900, stars: 100, owned: { marbles: ['gold'] }, shelf: [] });
  ok(other.r.n === 0 && other.r.w.coins === 0 && other.r.w.stars === 0, 'a save without game "ice" is ignored: the player starts fresh');
  ok(other.r.w.game === 'ice' && other.r.w.progressVersion === 1, 'the written save is marked as this game, version 1');
  ok(!other.errors.length, 'no page errors ' + other.errors.join(' '));
  await other.page.waitForTimeout(700); await other.page.screenshot({ path: path.join(out, 'm0-first-frame-360x780.jpg'), quality: 82 });
  await other.ctx.close();
  const own = await run({ game: 'ice', progressVersion: 1, n: 3, coins: 40 });
  ok(own.r.n === 3 && own.r.w.coins === 40, 'its own save resumes');
  await own.ctx.close();
  await browser.close(); server.close();
  console.log(failed ? `${failed} FAILED` : 'all passed'); process.exit(failed ? 1 : 0);
})();
