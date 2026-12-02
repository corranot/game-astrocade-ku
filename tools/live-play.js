// Touch playtest of a game as Astrocade serves it: loads a captured srcdoc (tools/live-capture.js) under an emulated
// host at 360x780 and plays it with real CDP touch input only. Steps: load, first tap, 25 s of taps and swipes on the
// play area, a tour of every visible DOM button (closing each panel it opens), 25 s more play. Each tap on a button
// records how many click events it got (1 is right; 0 = dead tap, 2+ = double fire). A screenshot per step.
// MODE=plain: one finger, every touch lifted. MODE=held: finger 0 stays down at the screen edge the whole run (a lift
// the browser lost), so every other touch is non-primary. MODE=stuck: a synthetic pointerdown that never lifts is
// sent into the game first (the game thinks a finger is down). MODE=reuse: no lift reaches the game (no pointerup,
// touchend or click) and every finger carries the same pointer id (the Android app after a lost lift).
// Usage: MODE=held OUT=dir node tools/live-play.js <srcdoc.html> <msgs.json>   -> one JSON line, shots in OUT
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), zlib = require('zlib');
const [sdPath, msgPath] = process.argv.slice(2); const MODE = process.env.MODE || 'plain', OUT = process.env.OUT || 'play';
fs.mkdirSync(OUT, { recursive: true });
const sd = zlib.gzipSync(fs.readFileSync(sdPath), { level: 9 });
const rwc = JSON.parse(fs.readFileSync(msgPath, 'utf8')).find(m => m.type === 'RUN_WITH_CONFIG');
const parent = `<!doctype html><meta name=viewport content="width=device-width,initial-scale=1"><style>html,body{margin:0;height:100%;background:#000}iframe{border:0;width:100%;height:100%;display:block}</style><body><script>
const RWC = ${JSON.stringify(rwc)}; const R = { USER_GAME_STATE_GET: 'USER_GAME_STATE_RESPONSE', USER_GAME_STATE_SET: 'USER_GAME_STATE_RESPONSE', USER_GAME_STATE_DELETE: 'USER_GAME_STATE_RESPONSE', LEADERBOARD_ADD_SCORE: 'LEADERBOARD_RESPONSE', LEADERBOARD_GET_ENTRIES: 'LEADERBOARD_RESPONSE', DEVICE_REQUEST: 'DEVICE_RESPONSE', SHARE_REQUEST: 'SHARE_RESPONSE' };
window.__msgs = {}; fetch('/sd').then(r => r.text()).then(t => { const f = document.createElement('iframe'); f.allow = 'autoplay; fullscreen'; f.sandbox = 'allow-scripts allow-same-origin allow-pointer-lock allow-popups'; f.srcdoc = t; document.body.appendChild(f);
 addEventListener('message', e => { const d = e.data || {}; if (d.type) window.__msgs[d.type] = (window.__msgs[d.type] || 0) + 1;
  if (d.type === 'IFRAME_READY') f.contentWindow.postMessage({ ...RWC, runId: 'r' + Date.now() }, '*');
  else if (R[d.type] && d.messageId) f.contentWindow.postMessage({ type: R[d.type], messageId: d.messageId, response: d.type === 'USER_GAME_STATE_GET' ? { data: { success: true, state: null } } : {} }, '*');
  else if (d.type === 'GAME_ERROR') (window.__errs = window.__errs || []).push(String(d.error && d.error.message).slice(0, 160)); }); });
</script>`;
const srv = http.createServer((q, r) => { if (q.url === '/sd') { r.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'content-encoding': 'gzip' }); return r.end(sd); } r.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }); r.end(parent); }).listen(0, async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
  const ctx = await b.newContext({ viewport: { width: 360, height: 780 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
  // MODE=reuse: installed in every frame at document start, so the game's listeners see only the re-sent events
  if (MODE === 'reuse') await ctx.addInitScript(() => { for (const ty of ['pointerdown', 'pointermove', 'pointerup', 'pointercancel']) addEventListener(ty, (e) => { if (!e.isTrusted) return; e.stopImmediatePropagation(); if (ty === 'pointerup' || ty === 'pointercancel') return; e.target.dispatchEvent(new PointerEvent(ty, { pointerId: 1, isPrimary: true, pointerType: 'touch', clientX: e.clientX, clientY: e.clientY, bubbles: true, cancelable: true })); }, true); for (const ty of ['click', 'touchend']) addEventListener(ty, (e) => { if (e.isTrusted) { e.stopImmediatePropagation(); e.preventDefault(); } }, true); });
  const p = await ctx.newPage(); const c = await ctx.newCDPSession(p); const errs = []; p.on('pageerror', e => errs.push(e.message.slice(0, 160)));
  await p.goto(`http://127.0.0.1:${srv.address().port}/`); await p.waitForTimeout(12000);
  const fr = p.frames().find(f => f !== p.mainFrame()); let n = 0; const shots = [];
  const shot = async (tag) => { const f = `${OUT}/${String(++n).padStart(2, '0')}-${tag}.jpg`; await p.screenshot({ path: f, quality: 55, type: 'jpeg' }); shots.push(f); };
  const H = MODE === 'held', hold = { x: 6, y: 390, id: 0 }, T = (type, pts) => c.send('Input.dispatchTouchEvent', { type, touchPoints: pts });
  const with0 = (pts) => (H ? [hold, ...pts] : pts);
  if (H) await T('touchStart', [hold]);
  if (MODE === 'stuck') await fr.evaluate(() => { const t = document.elementFromPoint(180, 500) || document.body; for (const ty of ['pointerdown']) t.dispatchEvent(new PointerEvent(ty, { pointerId: 77, isPrimary: true, pointerType: 'touch', bubbles: true, cancelable: true, clientX: 180, clientY: 500 })); });
  await fr.evaluate(() => { window.__clk = []; addEventListener('click', (e) => { const b = e.target.closest && e.target.closest('button,[role=button]'); if (b) window.__clk.push(b.id || b.className || b.textContent.trim().slice(0, 12)); }, true); });
  const tap = async (x, y, id = 1) => { const q = { x, y, id }; await T('touchStart', with0([q])); await p.waitForTimeout(70); await T('touchEnd', [q]); };
  const swipe = async (x0, y0, x1, y1, id = 1) => { for (let k = 0; k <= 8; k++) { const q = { x: x0 + (x1 - x0) * k / 8, y: y0 + (y1 - y0) * k / 8, id }; await T(k ? 'touchMove' : 'touchStart', with0([q])); await p.waitForTimeout(25); } await T('touchEnd', [{ x: x1, y: y1, id }]); };
  await shot('load');
  await tap(180, 450); await p.waitForTimeout(2500); await shot('first-tap');
  // deterministic play: taps and swipes over the lower play area
  let s = 7; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const play = async (ms, tag) => { const t0 = Date.now(); let k = 0, ls = t0; while (Date.now() - t0 < ms) { const x = 40 + rnd() * 280, y = 320 + rnd() * 360;
      if (k++ % 3 === 2) await swipe(x, y, 360 - x, y - 60 + rnd() * 120); else await tap(x, y); await p.waitForTimeout(500 + rnd() * 600);
      if (Date.now() - ls > 9000) { ls = Date.now(); await shot(tag + '-' + Math.round((ls - t0) / 1000) + 's'); } } };
  await play(25000, 'play-a');
  // button tour
  const vis = () => fr.evaluate(() => [...document.querySelectorAll('button,[role=button]')].filter((b) => { const r = b.getBoundingClientRect(), cs = getComputedStyle(b); if (!(r.width > 16 && r.height > 16 && cs.visibility !== 'hidden' && cs.display !== 'none' && +cs.opacity > 0.1 && r.top >= 0 && r.bottom <= innerHeight)) return false; const t = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); return t && b.contains(t); }).map((b) => { const r = b.getBoundingClientRect(); return { n: (b.id || b.className || '').toString().slice(0, 30) || b.textContent.trim().slice(0, 12), t: (b.textContent || b.getAttribute('aria-label') || '').trim().slice(0, 16), x: r.x + r.width / 2, y: r.y + r.height / 2 }; }));
  const done = new Set(), tour = []; const runTour = async (pre) => { const closeRe = /close|back|resume|ok|done|cancel|x$|^x|✕|×|continue|later|got/i;
  for (let i = 0; i < 14; i++) {
    const list = await vis(); const bt = list.find((x) => !done.has(x.n + x.t) && !/share/i.test(x.n + x.t)); if (!bt) break; done.add(bt.n + bt.t);
    await fr.evaluate(() => { window.__clk = []; }); await tap(bt.x, bt.y); await p.waitForTimeout(800);
    const clk = (await fr.evaluate(() => window.__clk)).length; tour.push({ btn: bt.n, label: bt.t, clicks: clk }); await shot(pre + 'btn-' + bt.n.replace(/[^a-z0-9]+/gi, '_').slice(0, 18));
    const after = await vis(); const cl = after.find((x) => closeRe.test(x.n) || closeRe.test(x.t)); if (cl && !list.some((x) => x.n === cl.n && x.t === cl.t)) { await fr.evaluate(() => { window.__clk = []; }); await tap(cl.x, cl.y); await p.waitForTimeout(700); tour.push({ btn: cl.n, label: cl.t, clicks: (await fr.evaluate(() => window.__clk)).length, close: true }); }
  } };
  await runTour('');
  // long play to reach a round's end or result, then tap through what is on screen (next, again) and play on
  await play(70000, 'play-b'); done.clear(); await runTour('2-'); await play(15000, 'play-c'); await shot('end');
  if (H) await T('touchEnd', [hold]);
  const host = await p.evaluate(() => ({ msgs: window.__msgs, errs: window.__errs || [] }));
  const gameErrs = await fr.evaluate(() => (window.__errs || []).map(String).slice(0, 4)).catch(() => []);
  console.log(JSON.stringify({ mode: MODE, errs: [...errs, ...host.errs, ...gameErrs].slice(0, 6), dead: tour.filter((t) => t.clicks === 0).map((t) => t.btn), double: tour.filter((t) => t.clicks > 1).map((t) => t.btn), tour, msgs: host.msgs, shots: shots.length }));
  await b.close(); srv.close();
});
