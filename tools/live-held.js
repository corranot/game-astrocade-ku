// Held-finger probe on a live game as Astrocade serves it: loads a captured srcdoc (tools/live-capture.js) under an
// emulated host, holds finger 0, taps the first N visible DOM buttons with finger 1 (non-primary touches) and reports
// whether each one got its click. Usage: [N=3] [SHOT=x.jpg] node tools/live-held.js <srcdoc.html> <msgs.json>
// LOCALE=<bcp47> sets the device language (navigator.language), e.g. fr-FR to check a translation.
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), zlib = require('zlib');
const [sdPath, msgPath, runsArg, shot] = process.argv.slice(2); const runs = +runsArg || 1;
const sd = zlib.gzipSync(fs.readFileSync(sdPath), { level: 9 });
const rwc = JSON.parse(fs.readFileSync(msgPath, 'utf8')).find(m => m.type === 'RUN_WITH_CONFIG');
const prof = { slow4g: [150, 1.6e6], '3mbps': [100, 3e6] }[process.env.PROFILE] || [60, 9e6];
const [vw, vh] = (process.env.VP || '390x844').split('x').map(Number); // VP=360x780: another phone shape
const parent = `<!doctype html><meta name=viewport content="width=device-width,initial-scale=1"><style>html,body{margin:0;height:100%;background:#000}iframe{border:0;width:100%;height:100%;display:block}</style><body><script>
const RWC = ${JSON.stringify(rwc)}; const R = { USER_GAME_STATE_GET: 'USER_GAME_STATE_RESPONSE', USER_GAME_STATE_SET: 'USER_GAME_STATE_RESPONSE', USER_GAME_STATE_DELETE: 'USER_GAME_STATE_RESPONSE', LEADERBOARD_ADD_SCORE: 'LEADERBOARD_RESPONSE', LEADERBOARD_GET_ENTRIES: 'LEADERBOARD_RESPONSE', DEVICE_REQUEST: 'DEVICE_RESPONSE', SHARE_REQUEST: 'SHARE_RESPONSE' };
fetch('/sd').then(r => r.text()).then(t => { window.__sdAt = performance.now(); const f = document.createElement('iframe'); f.allow = 'autoplay; fullscreen'; f.sandbox = 'allow-scripts allow-same-origin allow-pointer-lock allow-popups'; f.srcdoc = t; document.body.appendChild(f);
 addEventListener('message', e => { const d = e.data || {}; if (d.type === 'IFRAME_READY') { window.__readyAt = performance.now();
   // HANDOVER=1: feed handover, the host first runs the game in edit mode, then switches to play
   if (${!!process.env.HANDOVER}) { f.contentWindow.postMessage({ ...RWC, mode: 'edit', runId: 'e' + Date.now() }, '*'); setTimeout(() => f.contentWindow.postMessage({ ...RWC, runId: 'r' + Date.now() }, '*'), 1500); }
   else f.contentWindow.postMessage({ ...RWC, runId: 'r' + Date.now() }, '*'); }
  else if (R[d.type] && d.messageId) f.contentWindow.postMessage({ type: R[d.type], messageId: d.messageId, response: d.type === 'USER_GAME_STATE_GET' ? { data: { success: true, state: ${process.env.SAVE || 'null'} } } : {} }, '*'); // a new player's empty save (SAVE=<json>: a returning player's), in the shape the lib unwraps
  else if (d.type === 'GAME_ERROR') (window.__errs = window.__errs || []).push(String(d.error && d.error.message).slice(0, 160)); }); });
</script>`;
// live held-finger probe: load served page, hold finger 0, tap each visible DOM button with finger 1, count clicks
const srv = http.createServer((q, r) => { if (q.url === '/sd') { r.writeHead(200, { 'content-type': 'text/html', 'content-encoding': 'gzip' }); return r.end(sd); } r.writeHead(200, { 'content-type': 'text/html' }); r.end(parent); }).listen(0, async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const ctx = await b.newContext({ viewport: { width: 360, height: 780 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
  const p = await ctx.newPage(); const c = await ctx.newCDPSession(p); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto(`http://127.0.0.1:${srv.address().port}/`); await p.waitForTimeout(12000);
  const T = (type, pts) => c.send('Input.dispatchTouchEvent', { type, touchPoints: pts });
  const fr = p.frames().find(f => f !== p.mainFrame());
  // dismiss an intro with one plain tap at the scene middle
  await T('touchStart', [{ x: 180, y: 300, id: 0 }]); await T('touchEnd', [{ x: 180, y: 300, id: 0 }]); await p.waitForTimeout(2500);
  await fr.evaluate(() => { window.__clk = []; addEventListener('click', (e) => { const b = e.target.closest && e.target.closest('button'); if (b) window.__clk.push(b.id || b.className || b.textContent.trim().slice(0, 12)); }, true); });
  // LATE=1: list the buttons after finger 0 is down (games where any touch starts play and swaps the screen)
  if (process.env.LATE && process.env.HOLD !== '0') { await T('touchStart', [{ x: +(process.env.HX || 180), y: +(process.env.HY || 420), id: 0 }]); await p.waitForTimeout(1500); }
  const btns = await fr.evaluate(() => [...document.querySelectorAll('button')].filter((b) => { const r = b.getBoundingClientRect(), s = getComputedStyle(b); if (!(r.width > 20 && r.height > 20 && s.visibility !== 'hidden' && s.display !== 'none' && r.top >= 0 && r.bottom <= innerHeight)) return false; const t = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); return t && b.contains(t); }).map((b) => { const r = b.getBoundingClientRect(); return { n: b.id || b.className || b.textContent.trim().slice(0, 12), x: r.x + r.width / 2, y: r.y + r.height / 2, down: b.matches('[data-down]') }; }));
  // HOLD=0: the control run, no finger held
  const H = process.env.HOLD !== '0', hold = { x: +(process.env.HX || 180), y: +(process.env.HY || 420), id: 0 }; if (H && !process.env.LATE) await T('touchStart', [hold]);
  const out = [];
  for (const bt of btns.slice(0, Number(process.env.N || 1))) {
    const pt = { x: bt.x, y: bt.y, id: 1 }; await fr.evaluate(() => { window.__clk = []; });
    await T('touchStart', H ? [hold, pt] : [pt]); await p.waitForTimeout(60); await T('touchEnd', [pt]); await p.waitForTimeout(500);
    out.push({ btn: bt.n, dataDown: bt.down, clicked: (await fr.evaluate(() => window.__clk)).length > 0 });
  }
  // DRAG=1: then drag finger 1 across the canvas and report the frame's window.__ptr log if a test copy keeps one
  if (process.env.DRAG) { await fr.evaluate(() => { window.__ptr = []; }); const q = (x, y) => ({ x, y, id: 1 }); await T('touchStart', H ? [hold, q(180, 600)] : [q(180, 600)]); for (let k = 1; k <= 10; k++) await T('touchMove', H ? [hold, q(180, 600 - k * 15)] : [q(180, 600 - k * 15)]); await p.waitForTimeout(300); await T('touchEnd', [q(180, 450)]); out.push({ ptr: await fr.evaluate(() => JSON.stringify(window.__ptr || null).slice(0, 300)) }); }
  if (H) await T('touchEnd', [hold]); await p.screenshot({ path: process.env.SHOT || 'held.jpg', quality: 60, type: 'jpeg' });
  console.log(JSON.stringify({ visibleButtons: btns.map((x) => x.n), held: out, errs: errs.slice(0, 3) }));
  await b.close(); srv.close();
});
