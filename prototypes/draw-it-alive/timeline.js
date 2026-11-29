// PROTOTYPE - NOT FOR PRODUCTION
// Measures when a steady player reaches each level, box and wall, in real time, to read the session-length
// buckets against the game's own pacing. The bot waits `think` seconds, draws each part in about 1.5 s and
// never taps a box or the wall (the slowest honest path). Usage: node timeline.js [think seconds] [levels]
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const think = Number(process.argv[2] || 2), levels = Number(process.argv[3] || 25);
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json' };
const server = http.createServer((q, r) => {
  const f = path.join(__dirname, decodeURIComponent(q.url.split('?')[0]).replace(/^\/$/, '/index.html'));
  fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); } else { r.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); r.end(d); } });
});
(async () => {
  await new Promise((r) => server.listen(0, r));
  const browser = await chromium.launch();
  const page = await (await browser.newContext({ viewport: { width: 720, height: 1280 } })).newPage();
  await page.goto(`http://127.0.0.1:${server.address().port}/index.html?local`);
  await page.waitForFunction(() => window.__game && window.__game.S && window.__frames > 3);
  const t0 = Date.now(), at = () => ((Date.now() - t0) / 1000).toFixed(1);
  let lastView = 'play';
  for (let n = 0; n < levels; n++) {
    for (;;) { // wait for level n, noting the box and the wall on the way
      const v = await page.evaluate(() => ({ view: window.__game.view, i: window.__game.S.i, won: window.__game.S.won }));
      if (v.view !== lastView) { if (v.view !== 'play') console.log(`${at()} s  ${v.view}`); lastView = v.view; }
      if (v.view === 'play' && v.i === n && v.won < 0) break;
      await page.waitForTimeout(100);
    }
    console.log(`${at()} s  level ${n + 1}`);
    const parts = await page.evaluate(() => window.__game.partsOf(window.__game.S.lv).length);
    for (let k = 0; k < parts; k++) {
      await page.waitForTimeout(think * 1000);
      const pts = await page.evaluate(() => window.__game.target.filter((_, i) => i % 3 === 0).concat([window.__game.target[window.__game.target.length - 1]]));
      await page.mouse.move(pts[0][0], pts[0][1]); await page.mouse.down();
      for (const p of pts.slice(1)) { await page.mouse.move(p[0], p[1]); await page.waitForTimeout(1500 / pts.length); }
      await page.mouse.up();
      await page.waitForFunction((k) => window.__game.S.won >= 0 || window.__game.S.k > k, k, { timeout: 8000 });
    }
  }
  console.log(`${at()} s  all ${levels} drawn`);
  await browser.close(); server.close();
})();
