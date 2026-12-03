// Touch playtest audit for any game folder: serves it, opens it on a 360x780 phone with real touch (CDP
// Input.dispatchTouchEvent, so the page sees touchstart and pointerdown with pointerType "touch"), first presses one
// finger whose lift never arrives (a script pointerdown, or with STUCK=1 a touch the browser itself keeps holding, so
// every later touch is non-primary), then runs the game's own step file and
// saves a full-size shot of every step. Exits 1 when a step's check fails or the page logs an error.
// Usage: node tools/touch-audit/audit.js <game dir> <steps.js> <shot dir> [lang] [save json]
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const [dir, stepsFile, out, lang = 'en', saveJson] = process.argv.slice(2);
// MODE=plain: no lost lift; stuck (default): a script pointerdown that never lifts; held: the browser itself keeps a
// finger down, so every later touch is non-primary and gets no click (STUCK=1 is the old name for held); reuse: no lift
// reaches the game and every finger reuses pointer id 1 (the Android app after a lost lift, as tools/live-play.js)
const MODE = process.env.MODE || (process.env.STUCK ? 'held' : 'stuck'); fs.mkdirSync(out, { recursive: true });
const T = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.mp3': 'audio/mpeg', '.woff2': 'font/woff2' };
const srv = http.createServer((q, r) => { const f = path.join(dir, decodeURIComponent(q.url.split('?')[0]).replace(/^\/$/, '/index.html')); fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); } else { r.writeHead(200, { 'content-type': T[path.extname(f)] || 'application/octet-stream' }); r.end(d); } }); });
(async () => {
  await new Promise((r) => srv.listen(0, r)); const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  const ctx = await b.newContext({ viewport: { width: +(process.env.VW || 360), height: +(process.env.VH || 780) }, deviceScaleFactor: 2, hasTouch: true, isMobile: true, locale: lang });
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(String(e))); p.on('console', (m) => { if (m.type() === 'error' && !/favicon|404/.test(m.text())) errs.push(m.text()); });
  if (saveJson) await p.addInitScript((s) => { window.__saved = JSON.parse(s); }, saveJson);
  const cdp = await ctx.newCDPSession(p); let at = [0, 0], held = [];
  // a touch the browser still holds (STUCK=1) stays in every event's list, so each new finger is a second, non-primary touch
  const send = (type) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [{ x: at[0], y: at[1], id: 1 }] : [...held.map((q) => ({ ...q })), { x: at[0], y: at[1], id: 1 }] }); // touchEnd lists only the finger that lifts
  let n = 0, fails = 0; const log = [];
  const A = {
    page: p, lang,
    wait: (ms) => p.waitForTimeout(ms),
    until: (f, a, timeout = 15000) => p.waitForFunction(f, a, { timeout }),
    probe: (f, a) => p.evaluate(f, a),
    /** A tap at viewport point (x, y). */
    tap: async (x, y, hold = 50) => { at = [x, y]; await send('touchStart'); await p.waitForTimeout(hold); await send('touchEnd'); },
    /** A finger drag through viewport points, one move every ms. */
    drag: async (pts, ms = 16) => { at = pts[0]; await send('touchStart'); for (const q of pts.slice(1)) { at = q; await send('touchMove'); await p.waitForTimeout(ms); } await send('touchEnd'); },
    /** A finger pressed at (x, y) and kept down until lift(). */
    press: async (x, y) => { at = [x, y]; await send('touchStart'); },
    lift: () => send('touchEnd'),
    /** Moves the finger kept down by press() to (x, y). */
    moveTo: async (x, y) => { at = [x, y]; await send('touchMove'); },
    /** Taps the centre of the element matched by sel (by touch, not click). */
    tapEl: async (sel) => { const r = await p.evaluate((s) => { const e = document.querySelector(s); if (!e) return null; const q = e.getBoundingClientRect(); return [q.left + q.width / 2, q.top + q.height / 2]; }, sel); if (!r) throw new Error('no element ' + sel); await A.tap(r[0], r[1]); },
    /** The lost lift: a finger goes down on whatever is at (x, y) and never comes up. */
    lostLift: async (x = 180, y = 420) => { if (MODE === 'plain' || MODE === 'reuse') return; if (MODE === 'held') { if (held.length) { held = []; await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [{ x: 0, y: 0, id: 0 }] }); } at = [x, y]; await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y, id: 0 }] }); held = [{ x, y, id: 0 }]; return; } return A.scriptLift(x, y); },
    scriptLift: (x = 180, y = 420) => p.evaluate(([x, y]) => { const e = document.elementFromPoint(x, y) || document.body; e.dispatchEvent(new PointerEvent('pointerdown', { pointerId: 77, isPrimary: true, pointerType: 'touch', clientX: x, clientY: y, bubbles: true, cancelable: true })); }, [x, y]),
    shot: async (name) => { n++; const f = `${String(n).padStart(2, '0')}-${name}.jpg`; await p.screenshot({ path: path.join(out, f), quality: 85 }); return f; },
    check: (cond, what) => { log.push((cond ? 'ok   ' : 'FAIL ') + what); console.log((cond ? '  ok  ' : '  FAIL ') + what); if (!cond) fails++; },
  };
  // MODE=reuse (as tools/live-play.js): no lift reaches the game (no pointerup, touchend or click) and every finger reuses pointer id 1
  if (MODE === 'reuse') await p.addInitScript(() => { for (const ty of ['pointerdown', 'pointermove', 'pointerup', 'pointercancel']) addEventListener(ty, (e) => { if (!e.isTrusted) return; e.stopImmediatePropagation(); if (ty === 'pointerup' || ty === 'pointercancel') return; e.target.dispatchEvent(new PointerEvent(ty, { pointerId: 1, isPrimary: true, pointerType: 'touch', clientX: e.clientX, clientY: e.clientY, bubbles: true, cancelable: true })); }, true); for (const ty of ['click', 'touchend']) addEventListener(ty, (e) => { if (e.isTrusted) { e.stopImmediatePropagation(); if (e.cancelable) e.preventDefault(); } }, true); });
  await p.goto(`http://127.0.0.1:${srv.address().port}/index.html?local`);
  try { await require(path.resolve(stepsFile))(A); } catch (e) { fails++; console.log('  FAIL step threw: ' + String(e).slice(0, 300)); await A.shot('threw').catch(() => {}); }
  if (errs.length) { fails++; console.log('  FAIL page errors: ' + errs.slice(0, 5).join(' | ')); }
  console.log(fails ? `touch audit: ${fails} failed` : 'touch audit: all ok'); process.exitCode = fails ? 1 : 0;
  await b.close(); srv.close();
})();
