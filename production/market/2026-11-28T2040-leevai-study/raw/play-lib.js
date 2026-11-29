// Guest playtest helper for a live Astrocade game page at the tall narrow phone shape.
// const { open } = require('/tmp/re/leevai/tools/play-lib.js');
// const s = await open(gameId, outDir);  -> s.page, s.frame (game iframe), s.box (frame rect), s.shot(name), s.t() secs since nav, s.close()
// s.frame.evaluate(...) runs JS inside the game; s.tap(fx,fy) taps at a fraction of the game frame; s.drag(fx0,fy0,fx1,fy1,ms)
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
exports.open = async (id, out, opt = {}) => {
  fs.mkdirSync(out, { recursive: true });
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
  const c = await b.newContext({ viewport: { width: opt.w || 360, height: opt.h || 780 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  const page = await c.newPage(); const logs = [];
  page.on('console', m => logs.push(m.type() + ': ' + m.text().slice(0, 300)));
  page.on('pageerror', e => logs.push('pageerror: ' + String(e).slice(0, 300)));
  const t0 = Date.now(); const t = () => (Date.now() - t0) / 1000;
  await page.goto('https://www.astrocade.com/games/x/' + id, { waitUntil: 'domcontentloaded', timeout: 60000 });
  let frame = null;
  for (let i = 0; i < 60 && !frame; i++) { await page.waitForTimeout(500); for (const f of page.frames()) { if (f === page.mainFrame()) continue; try { if (await f.evaluate(() => !!document.body && (document.querySelector('canvas') || document.body.innerHTML.length > 2000))) { frame = f; break; } } catch {} } }
  const box = await page.evaluate(() => { const f = [...document.querySelectorAll('iframe')].sort((a, c) => c.getBoundingClientRect().height - a.getBoundingClientRect().height)[0]; if (!f) return null; const r = f.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; });
  const shot = (n) => page.screenshot({ path: path.join(out, n + '.jpg'), type: 'jpeg', quality: 80 });
  const at = (fx, fy) => [box.x + box.w * fx, box.y + box.h * fy];
  const tap = async (fx, fy) => { const [x, y] = at(fx, fy); await page.touchscreen.tap(x, y); };
  const drag = async (fx0, fy0, fx1, fy1, ms = 400) => { const [x0, y0] = at(fx0, fy0), [x1, y1] = at(fx1, fy1); await page.mouse.move(x0, y0); await page.mouse.down(); const n = Math.max(4, Math.round(ms / 30)); for (let j = 1; j <= n; j++) { await page.mouse.move(x0 + (x1 - x0) * j / n, y0 + (y1 - y0) * j / n); await page.waitForTimeout(ms / n); } await page.mouse.up(); };
  return { page, frame, box, shot, t, tap, drag, logs, frameFoundAt: t(), close: () => b.close() };
};
