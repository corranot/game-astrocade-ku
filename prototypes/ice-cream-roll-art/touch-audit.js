// PROTOTYPE - NOT FOR PRODUCTION
// Touch audit: plays whole cups at 360x780 with real touch events (CDP Input.dispatchTouchEvent), and before every
// step injects a "stuck finger" (a touch pointerdown whose pointerup the app swallowed). Every step must still respond.
// Usage: node touch-audit.js <out folder> [--old <game.js>]   (--old serves another game.js to show the bug)
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const { driver, playCup, types } = require('./playtest.js');
const args = process.argv.slice(2), out = args[0]; fs.mkdirSync(out, { recursive: true });
const oldIdx = args.includes('--old-index') ? fs.readFileSync(args[args.indexOf('--old-index') + 1]) : null;
const old = args.includes('--old') ? fs.readFileSync(args[args.indexOf('--old') + 1]) : null;
const server = http.createServer((q, s) => {
  const p = q.url.split('?')[0], f = path.join(__dirname, p === '/' ? 'index.html' : p);
  if (oldIdx && (p === '/' || p === '/index.html')) { s.writeHead(200, { 'content-type': types['.html'] }); return s.end(oldIdx); }
  if (old && p === '/game.js') { s.writeHead(200, { 'content-type': types['.js'] }); return s.end(old); }
  fs.readFile(f, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'content-type': types[path.extname(f)] || 'text/plain' }); s.end(d); });
});
let failed = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) failed++; };
const LEARNED = { pour: 1, fruit: 1, chop: 1, spread: 1, draw: 1, freeze: 1, roll: 1, topping: 1 };

/** page.mouse replaced by one touch finger, so the game only ever sees pointerType "touch". */
async function touchOnly(page) {
  const cdp = await page.context().newCDPSession(page); let x = 0, y = 0, down = false;
  // held: a touch the browser keeps forever (its touchEnd never comes), so every later touch is a second, non-primary one
  const held = page.__held ? [{ x: page.__held[0], y: page.__held[1], id: 9 }] : [];
  if (held.length) await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: held });
  const send = (type) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [{ x, y, id: 1 }] : [...held, { x, y, id: 1 }] }); // touchEnd lists the released point
  Object.defineProperty(page, 'mouse', { value: {
    async move(nx, ny, o = {}) { const n = o.steps || 1, sx = x, sy = y; for (let i = 1; i <= n; i++) { x = sx + (nx - sx) * i / n; y = sy + (ny - sy) * i / n; if (down) await send('touchMove'); } },
    async down() { down = true; await send('touchStart'); },
    async up() { down = false; await send('touchEnd'); },
    async click(cx, cy) { x = cx; y = cy; await this.down(); await page.waitForTimeout(40); await this.up(); },
  } });
  page.click = async (sel) => { const b = await (await page.$(sel)).boundingBox(); await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2); };
}

/** On every step change, a finger lands on the plate and its pointerup never arrives (what the app sometimes does). */
const STUCK = () => {
  let last = null, id = 70;
  setInterval(() => {
    const S = window.__game && __game.S; if (!S || S.step === last || S.busy) return; last = S.step;
    const el = document.querySelector('canvas'), r = el.getBoundingClientRect();
    el.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerId: ++id, pointerType: 'touch', isPrimary: true, clientX: r.left + r.width / 2, clientY: r.top + r.height * 0.45 }));
    window.__stuck = (window.__stuck || 0) + 1;
  }, 50);
};

(async () => {
  await new Promise((r) => server.listen(0, r));
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  for (const [name, stuck, cups, held] of (process.env.MODES || 'plain,stuck').split(',').map((m) => [m, m === 'stuck', 1, m === 'held'])) {
    const ctx = await browser.newContext({ viewport: { width: 360, height: 780 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true, locale: 'en' });
    const page = await ctx.newPage(); const errs = []; page.on('pageerror', (e) => errs.push(String(e)));
    await page.addInitScript((p) => { window.__preset = p; }, { coins: 120, cups: 4, owned: [], learned: LEARNED, book: [] });
    if (stuck) await page.addInitScript(STUCK);
    await page.goto(`http://localhost:${server.address().port}/?local`);
    await page.waitForFunction(() => window.__game && __game.saveLoaded && __game.S, null, { timeout: 40000 });
    await page.waitForFunction(() => !document.getElementById('load'), null, { timeout: 30000 }); // the loading screen covers taps until it is gone
    if (held) page.__held = [8, 380]; // a finger resting on the left edge of the plate, never lifted
    await touchOnly(page); const d = driver(page);
    if (held) { const pp = await page.evaluate(() => (window.__pp = [], addEventListener('pointerdown', (e) => __pp.push(e.isPrimary), true), 1)); }
    let seen = new Set(), watching = true;
    const watch = (async () => { while (watching) { const st = await page.evaluate(() => __game.S && !__game.S.busy && __game.S.step).catch(() => null); const k = `${name}-c${await page.evaluate(() => __game.S.n).catch(() => 0)}-${st}`; if (st && !seen.has(k)) { seen.add(k); await page.waitForTimeout(250); await page.screenshot({ path: path.join(out, `touch-${k}.jpg`), quality: 70 }).catch(() => {}); } await page.waitForTimeout(150); } })();
    for (let c = 0; c < cups; c++) {
      const n0 = await page.evaluate(() => __game.S.n);
      const res = await Promise.race([playCup(page, d, 'x', false).then(() => 'done', (e) => 'error: ' + String(e).split('\n')[0]), new Promise((r) => setTimeout(() => r('timeout'), +(process.env.CUP_MS || 300000)))]);
      const st = await page.evaluate(() => ({ step: __game.S.step, panel: !document.querySelector('#panel').hidden, stuck: window.__stuck || 0 }));
      ok(res === 'done' && st.panel, `${name} cup ${n0}: ${res}, rating card ${st.panel ? 'shown' : 'NOT shown'} at step ${st.step}, ${st.stuck} stuck fingers injected`);
      if (res !== 'done' || !st.panel) break;
      await page.waitForTimeout(1500); await page.screenshot({ path: path.join(out, `touch-${name}-c${n0}-result.jpg`), quality: 70 });
      await page.click('#nextBtn'); await page.waitForTimeout(500);
      if (await page.$('#openBtn')) { await page.click('#openBtn'); await page.waitForTimeout(900); await page.click('#nextBtn'); }
      const moved = await page.waitForFunction((n) => __game.S.n === n + 1 && document.querySelector('#panel').hidden, n0, { timeout: 15000 }).then(() => true, () => false);
      ok(moved, `${name}: Next by touch starts cup ${n0 + 1}`);
    }
    watching = false; await watch;
    if (held) { const pp = await page.evaluate(() => window.__pp); ok(pp.length > 0 && pp.every((v) => v === false), `held: all ${pp.length} later pointerdowns were non-primary`); }
    ok(errs.length === 0, `${name}: no page errors ${errs.join(' | ')}`);
    await ctx.close();
  }
  await browser.close(); server.close();
  console.log(failed ? `${failed} FAIL` : 'touch audit: all ok'); process.exit(failed ? 1 : 0);
})();
