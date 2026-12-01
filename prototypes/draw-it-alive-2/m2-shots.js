// PROTOTYPE - NOT FOR PRODUCTION
// M2 check: every picture of chapters 1-2 before, mid-reveal and alive, the four funny misses, on the phone shape (360 x 780). Usage: node m2-shots.js <evidence folder>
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
  const ctx = await browser.newContext({ viewport: { width: 360, height: 780 }, deviceScaleFactor: 2 });
  const page = await ctx.newPage(); const errors = []; page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto(base); await page.waitForFunction(() => window.__game && window.__game.S && window.__frames > 3);
  const rect = await page.evaluate(() => { const r = document.getElementById('game').getBoundingClientRect(); return { x: r.left, y: r.top, k: r.width / 720, oy: window.__game.OY || 0 }; });
  const to = (p) => [rect.x + p[0] * rect.k, rect.y + (p[1] + rect.oy) * rect.k]; // stage px to the page
  const drag = async (pts) => { const a = to(pts[0]); await page.mouse.move(a[0], a[1]); await page.mouse.down(); for (const p of pts.slice(1)) { const b = to(p); await page.mouse.move(b[0], b[1], { steps: 2 }); } await page.mouse.up(); await page.waitForTimeout(800); };
  const wobble = (pts) => pts.map((p, i) => [p[0] + Math.sin(i * 1.3) * 10, p[1] + Math.cos(i * 0.9) * 10]);
  const target = () => page.evaluate(() => window.__game.target.filter((_, i) => i % 3 === 0).concat([window.__game.target[window.__game.target.length - 1]]));
  const shot = (name) => page.screenshot({ path: path.join(out, name + '.jpg'), quality: 82 });
  const waitWon = (s) => page.waitForFunction((s) => window.__game.S.won >= s, s, { timeout: 8000 });
  for (let i = 0; i < 10; i++) {
    await page.evaluate((i) => window.__game.newLevel(i), i); await page.waitForTimeout(900);
    const n = String(i + 1).padStart(2, '0');
    await shot(`L${n}-a-before`);
    const parts = await page.evaluate(() => (window.__game.S.lv.parts || [0]).length);
    for (let k = 0; k < parts; k++) { await drag(wobble(await target())); if (k < parts - 1) { await page.waitForTimeout(300); if (k === 0 && parts > 1) await shot(`L${n}-b-first-part`); } }
    const won = await page.evaluate(() => window.__game.S.won);
    ok(won >= 0, `picture ${i + 1} comes alive from a wobbly line`);
    if (won < 0) continue;
    await waitWon(0.45).catch(() => {}); await shot(`L${n}-c-reveal`);
    await waitWon(1.7).catch(() => {}); await shot(`L${n}-d-alive`);
  }
  // the four funny misses, on picture 2 (frisbee at 500, 600)
  const gags = { worm: [[480, 700], [520, 700], [550, 702]], eyes: [[120, 420], [200, 430], [260, 470], [300, 520]],
    sneeze: Array.from({ length: 60 }, (_, j) => [220 + Math.sin(j * 1.7) * 100, 460 + Math.cos(j * 2.3) * 100]), jelly: Array.from({ length: 30 }, (_, j) => [500 + Math.cos(j / 29 * Math.PI * 2) * 64, 710 + Math.sin(j / 29 * Math.PI * 2) * 64]) };
  for (const [kind, pts] of Object.entries(gags)) {
    await page.evaluate(() => { window.__game.cfg.assistAfterEasy = 99; window.__game.newLevel(1); }); await page.waitForTimeout(500);
    const a = to(pts[0]); await page.mouse.move(a[0], a[1]); await page.mouse.down(); for (const p of pts.slice(1)) { const b = to(p); await page.mouse.move(b[0], b[1], { steps: 2 }); } await page.mouse.up();
    await page.waitForFunction(() => window.__game.S.gag, null, { timeout: 3000 }).catch(() => {});
    const got = await page.evaluate(() => window.__game.S.gag && window.__game.S.gag.kind);
    ok(got === kind, `a ${kind} line makes the ${kind} gag (got ${got})`);
    await page.waitForTimeout(kind === 'eyes' ? 300 : 450); await shot(`gag-${kind}`);
    const won = await page.evaluate(() => window.__game.S.won); ok(won < 0, `${kind}: the picture is not failed or ended`);
  }
  ok(!errors.length, 'no page errors ' + errors.join(' | '));
  await browser.close(); server.close();
  console.log(failed ? `${failed} FAILED` : 'all passed'); process.exit(failed ? 1 : 0);
})();
