// PROTOTYPE - NOT FOR PRODUCTION
// Input-pacing audit: a player who draws each part as soon as it can and taps nothing else plays chapter 1 into
// chapter 2 at real speed. Every 100 ms the script notes whether the game is waiting for the player (a part to draw)
// or running on its own (win, box, wall), and prints each stretch that runs on its own, the longest one and where a tap
// is offered, and the longest time between two inputs. Usage: [TAP=1] node input-gaps.js
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json' };
const server = http.createServer((q, r) => {
  const f = path.join(__dirname, decodeURIComponent(q.url.split('?')[0]).replace(/^\/$/, '/index.html'));
  fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); } else { r.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); r.end(d); } });
});
(async () => {
  await new Promise((r) => server.listen(0, r));
  const b = await chromium.launch();
  const page = await (await b.newContext({ viewport: { width: 720, height: 1280 } })).newPage();
  const t0 = Date.now();
  await page.goto(`http://127.0.0.1:${server.address().port}/index.html?local` + (process.env.CFG ? '&cfg=' + encodeURIComponent(process.env.CFG) : ''));
  await page.waitForFunction(() => window.__game && window.__game.S && window.__frames > 3);
  const ready = (Date.now() - t0) / 1000;
  const TAP = !!process.env.TAP, inputs = [], now = () => page.evaluate(() => performance.now() / 1000);
  const log = []; let stop = false;
  const sample = (async () => { while (!stop) { log.push(await page.evaluate(() => { const g = window.__game, S = g.S, w = g.wall;
    return { t: performance.now() / 1000, v: g.view, i: S.i, wait: (g.view === 'play' && S.won < 0) || g.view === 'town' || (g.view === 'box' && !g.cfg.boxAutoOpen && (g.gift.open < 0 || g.gift.t - g.gift.open > g.cfg.skipAfter * 0.5)) || (g.view === 'wall' && w && w.opens && w.unlocked >= 0 && !g.cfg.wallSeconds), prompt: g.view === 'box' || (g.view === 'wall' && w && w.unlocked >= 0) || (g.view === 'play' && S.won > g.cfg.skipAfter) || g.view === 'town' }; })); await page.waitForTimeout(100); } })();
  const target = () => page.evaluate(() => window.__game.target.filter((_, i) => i % 3 === 0).concat([window.__game.target[window.__game.target.length - 1]]));
  for (let n = 0; n < 7; n++) {
    // between pictures: My Town's Back is tapped after its friends land; with TAP=1 every other tap offered is taken
    // too (skip the win, open the box and go on, the wall's way on), as soon as it is offered
    for (let k = 0; k < 600 && !(await page.evaluate((n) => window.__game.view === 'play' && window.__game.S.i === n && window.__game.S.won < 0, n)); k++) {
      const st = await page.evaluate(() => { const g = window.__game, w = g.wall, a = g.cardAt(5), B = g.town.TB.back;
        return { v: g.view, oy: g.OY, skip: g.view === 'play' && g.S.won > g.cfg.skipAfter, box: g.view === 'box' && (g.gift.open < 0 || g.gift.t - g.gift.open > g.cfg.skipAfter * 0.5), waitsBox: !g.cfg.boxAutoOpen, waitsWall: g.view === 'wall' && w.opens && w.unlocked >= 0 && !g.cfg.wallSeconds, next: [a.x + g.CARD.w / 2, a.y + g.CARD.h / 2], back: [B.x + B.s / 2, B.y + B.s / 2] }; });
      let at = null;
      if (st.v === 'town') { await page.waitForTimeout(TAP ? 300 : 1500); at = st.back; }
      else if (!TAP && ((st.box && st.waitsBox) || st.waitsWall)) { await page.waitForTimeout(1500); at = st.box ? [360, 640] : st.next; } // a tap the game waits for
      else if (TAP && (st.skip || st.box)) at = [360, 640];
      else if (TAP && st.v === 'wall') at = st.next;
      if (at) { inputs.push(await now()); await page.mouse.click(at[0], at[1] + st.oy); await page.waitForTimeout(150); }
      await page.waitForTimeout(100);
    }
    const parts = await page.evaluate(() => window.__game.partsOf(window.__game.S.lv).length);
    for (let k = 0; k < parts; k++) {
      const pts = await target(); inputs.push(await now()); await page.mouse.move(pts[0][0], pts[0][1]); await page.mouse.down();
      for (const p of pts.slice(1)) await page.mouse.move(p[0], p[1], { steps: 2 }); await page.mouse.up();
      await page.waitForFunction(() => !window.__game.S.pen, null, { timeout: 5000 });
    }
  }
  stop = true; await sample;
  const runs = []; let cur = null;
  for (const s of log) {
    if (s.wait) { if (cur) { runs.push(cur); cur = null; } continue; }
    if (!cur) cur = { from: s.t, views: new Set(), firstPrompt: null };
    cur.to = s.t; cur.views.add(s.v + (s.v === 'play' ? '(win L' + (s.i + 1) + ')' : ''));
    if (s.prompt && cur.firstPrompt === null) cur.firstPrompt = s.t - cur.from;
  }
  console.log(`first frame ready to draw: ${ready.toFixed(1)} s after load`);
  for (const r of runs) console.log(`runs on its own ${(r.to - r.from + 0.1).toFixed(1)} s: ${[...r.views].join(' > ')}; first tap offered at ${r.firstPrompt === null ? '-' : r.firstPrompt.toFixed(1) + ' s'}`);
  const longest = Math.max(...runs.map((r) => r.to - r.from + 0.1)), unprompted = Math.max(...runs.map((r) => (r.firstPrompt === null ? r.to - r.from + 0.1 : r.firstPrompt)));
  const gaps = inputs.slice(1).map((t, i) => t - inputs[i]);
  console.log(JSON.stringify({ mode: TAP ? 'takes every tap offered' : 'draws only', longestBetweenInputs: +Math.max(...gaps).toFixed(1), inputs: inputs.length, longest: +longest.toFixed(1), longestBeforeTapOffered: +unprompted.toFixed(1), stretches: runs.length }));
  await b.close(); server.close();
})().catch((e) => { console.error(e); process.exit(2); });
