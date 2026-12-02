// Touch playtest audit of a game page as Astrocade serves it, at the phone shape the owner tests on (360x780).
// Input: a srcdoc (the page the host puts in the game iframe; tools/live-capture.js saves the live one) and the
// host's RUN_WITH_CONFIG message. A local parent page sets the srcdoc on a full-screen iframe, answers the lib's
// requests (a new player's empty save; SAVE=<json> for a returning one) and starts the game on IFRAME_READY.
// All input is REAL touch: CDP Input.dispatchTouchEvent, so the browser makes touchstart/pointerdown with
// pointerType "touch", as in the Android app. A flow file drives the play; its stuck(x, y) helper injects a finger
// whose lift never arrives (a pointerdown with no pointerup/pointercancel, as when the app swallows a gesture),
// which is how a tap-lock bug is reproduced before the real flow starts.
// Usage: node tools/touch-audit/served.js <srcdoc.html> <msgs.json> <out dir> <flow.js>   (flows: served-flows/)
// VW=720 VH=1560: the host's 720 CSS px wide frame on the same phone (games laid out in 720 px; lesson 107).
// For a game folder in the repo, use audit.js; this one runs the exact page the host serves (tools/live-capture.js).
//   flow.js: module.exports = async (A) => { await A.tap(x, y); await A.shot('2-play'); ... }
// Prints one JSON line: steps, page errors, and what the flow logged with A.log(). Shots are JPG, 2x.
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const [sdPath, msgPath, out, flowPath] = process.argv.slice(2);
const sd = fs.readFileSync(sdPath, 'utf8'), flow = require(path.resolve(flowPath));
const rwc = JSON.parse(fs.readFileSync(msgPath, 'utf8')).find((m) => m.type === 'RUN_WITH_CONFIG');
fs.mkdirSync(out, { recursive: true });
const parent = `<!doctype html><meta name=viewport content="width=device-width,initial-scale=1"><style>html,body{margin:0;height:100%;background:#000}iframe{border:0;width:100%;height:100%;display:block}</style><body><script>
const RWC = ${JSON.stringify(rwc)}; const R = { USER_GAME_STATE_GET: 'USER_GAME_STATE_RESPONSE', USER_GAME_STATE_SET: 'USER_GAME_STATE_RESPONSE', USER_GAME_STATE_DELETE: 'USER_GAME_STATE_RESPONSE', LEADERBOARD_ADD_SCORE: 'LEADERBOARD_RESPONSE', LEADERBOARD_GET_ENTRIES: 'LEADERBOARD_RESPONSE', DEVICE_REQUEST: 'DEVICE_RESPONSE', SHARE_REQUEST: 'SHARE_RESPONSE' };
window.__saves = 0;
fetch('/sd').then(r => r.text()).then(t => { const f = document.createElement('iframe'); f.allow = 'autoplay; fullscreen'; f.sandbox = 'allow-scripts allow-same-origin allow-pointer-lock allow-popups'; f.srcdoc = t; document.body.appendChild(f);
 addEventListener('message', e => { const d = e.data || {}; if (d.type === 'IFRAME_READY') f.contentWindow.postMessage({ ...RWC, runId: 'r' + Date.now() }, '*');
  else if (R[d.type] && d.messageId) { if (d.type === 'USER_GAME_STATE_SET') __saves++; f.contentWindow.postMessage({ type: R[d.type], messageId: d.messageId, response: d.type === 'USER_GAME_STATE_GET' ? { data: { success: true, state: ${process.env.SAVE || 'null'} } } : {} }, '*'); }
  else if (d.type === 'GAME_ERROR') (window.__errs = window.__errs || []).push(String(d.error && d.error.message).slice(0, 160)); }); });
</script>`;
const srv = http.createServer((q, r) => { if (q.url === '/sd') { r.writeHead(200, { 'content-type': 'text/html' }); return r.end(sd); } r.writeHead(200, { 'content-type': 'text/html' }); r.end(parent); });
srv.listen(0, async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
  const ctx = await b.newContext({ viewport: { width: +process.env.VW || 360, height: +process.env.VH || 780 }, deviceScaleFactor: +process.env.VW > 360 ? 1 : 2, isMobile: true, hasTouch: true });
  const p = await ctx.newPage(), errs = [], steps = [], logs = {};
  p.on('pageerror', (e) => errs.push(String(e).slice(0, 200))); p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text().slice(0, 200)); });
  await p.goto('http://127.0.0.1:' + srv.address().port + '/');
  const cdp = await ctx.newCDPSession(p);
  // LOST=2: the first stuck() is a real browser touch that never ends (the browser itself holds it), so every
  // later touch is a second finger (isPrimary false). Ids: the held finger is 0, the flow's fingers 1, 2, ...
  let ghost = null;
  const touch = function touch(type, pts) {
    if (!ghost) return cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y], i) => ({ x, y, id: i })) });
    if (type === 'touchStart' && !touch.live) { touch.base = (touch.base || 0) + 10; touch.live = true; } // a new gesture gets fresh finger ids
    if (type === 'touchEnd') { touch.live = false; return cdp.send('Input.dispatchTouchEvent', { type, touchPoints: touch.last || [] }); } // lists only the released fingers
    touch.last = pts.map(([x, y], i) => ({ x, y, id: touch.base + i }));
    return cdp.send('Input.dispatchTouchEvent', { type, touchPoints: [{ x: ghost[0], y: ghost[1], id: 0 }].concat(touch.last) });
  };
  let frame = null;
  for (let i = 0; i < 120 && !frame; i++) { await p.waitForTimeout(250); frame = p.frames().find((f) => f !== p.mainFrame()); }
  await frame.waitForLoadState('domcontentloaded').catch(() => {});
  await frame.evaluate(() => addEventListener('pointerdown', (e) => { window.__prim = (window.__prim || []).concat(e.pointerType + ':' + e.isPrimary).slice(-4); }, true)).catch(() => {});
  const A = {
    p, frame, touch, wait: (ms) => p.waitForTimeout(ms),
    tap: async (x, y, ms = 60) => { await touch('touchStart', [[x, y]]); await p.waitForTimeout(ms); await touch('touchEnd', []); await p.waitForTimeout(80); },
    hold: async (x, y, ms) => { await touch('touchStart', [[x, y]]); await p.waitForTimeout(ms); await touch('touchEnd', []); },
    drag: async (pts, ms = 30) => { await touch('touchStart', [pts[0]]); for (const q of pts.slice(1)) { await touch('touchMove', [q]); await p.waitForTimeout(ms); } await touch('touchEnd', []); },
    // two fingers: hold the first (e.g. a joystick) while the second drags
    stickAndDrag: async (s, pts, ms = 30) => { await touch('touchStart', [s]); for (const q of pts) { await touch('touchMove', [s, q]); await p.waitForTimeout(ms); } await touch('touchEnd', []); },
    stickHold: async (s, to, ms) => { await touch('touchStart', [s]); const n = Math.max(2, Math.round(ms / 50)); for (let i = 1; i <= n; i++) { await touch('touchMove', [[s[0] + (to[0] - s[0]) * Math.min(1, i / 4), s[1] + (to[1] - s[1]) * Math.min(1, i / 4)]]); await p.waitForTimeout(50); } await touch('touchEnd', []); },
    // a finger whose lift never arrives: pointerdown (and touchstart) on whatever is at (x, y), no up or cancel ever
    stuck: async (x, y, id = 9001) => { if (process.env.LOST === '2' && !ghost) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y, id: 0 }] }); ghost = [x, y]; await p.waitForTimeout(100); return 'held'; } return A.stuck1(x, y, id); },
    stuck1: (x, y, id = 9001) => frame.evaluate(([x, y, id]) => { const el = document.elementFromPoint(x, y); if (!el) return null;
      const o = { pointerId: id, isPrimary: true, pointerType: 'touch', clientX: x, clientY: y, bubbles: true, cancelable: true, composed: true, button: 0, buttons: 1 };
      el.dispatchEvent(new PointerEvent('pointerdown', o)); return el.id || el.className || el.tagName; }, [x, y, id]),
    primary: () => frame.evaluate(() => window.__prim || null),
    shot: async (name) => { await p.screenshot({ path: path.join(out, name + '.jpg'), type: 'jpeg', quality: 72 }); steps.push(name); },
    ev: (fn, arg) => frame.evaluate(fn, arg),
    box: (sel) => frame.evaluate((s) => { const e = document.querySelector(s); if (!e) return null; const r = e.getBoundingClientRect(); return r.width ? { x: r.x + r.width / 2, y: r.y + r.height / 2, w: r.width, h: r.height } : null; }, sel),
    log: (k, v) => { logs[k] = v; },
  };
  try { await flow(A); } catch (e) { errs.push('flow: ' + String(e).slice(0, 300)); }
  const hostErrs = await p.evaluate(() => window.__errs || []).catch(() => ['page closed']), saves = await p.evaluate(() => window.__saves).catch(() => null);
  const prim = await frame.evaluate(() => window.__prim || []).catch(() => []);
  console.log(JSON.stringify({ steps, saves, lastPointerdowns: prim, errs: errs.concat(hostErrs), logs }));
  await b.close(); srv.close();
});
