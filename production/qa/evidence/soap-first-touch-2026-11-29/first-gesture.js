// When does the host hear a player's first gesture? Replays a captured live page (tools/live-capture.js) in a
// parent that answers the game library, touches the soap at START ms and drags for HOLD ms, and prints when the
// host-injected gesture tracker posts GAME_GESTURE_EVENT (ms from navigation). The host stores that event's
// timestamp as the play's first gesture time.
// Usage: START=2000 HOLD=6000 node first-gesture.js <srcdoc.html> <msgs.json>
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs');
const [sdPath, msgPath] = process.argv.slice(2); const START = +process.env.START || 2000, HOLD = +process.env.HOLD || 6000;
const rwc = JSON.parse(fs.readFileSync(msgPath, 'utf8')).find((m) => m.type === 'RUN_WITH_CONFIG');
const R = { USER_GAME_STATE_GET: 'USER_GAME_STATE_RESPONSE', USER_GAME_STATE_SET: 'USER_GAME_STATE_RESPONSE', LEADERBOARD_ADD_SCORE: 'LEADERBOARD_RESPONSE', LEADERBOARD_GET_ENTRIES: 'LEADERBOARD_RESPONSE', DEVICE_REQUEST: 'DEVICE_RESPONSE' };
const parent = `<!doctype html><meta name=viewport content="width=device-width,initial-scale=1"><style>html,body{margin:0;height:100%}iframe{border:0;width:100%;height:100%;display:block}</style><body><script>
const RWC = ${JSON.stringify(rwc)}, R = ${JSON.stringify(R)}; window.__g = [];
fetch('/sd').then(r => r.text()).then(t => { const f = document.createElement('iframe'); f.sandbox = 'allow-scripts allow-same-origin'; f.srcdoc = t; document.body.appendChild(f);
 addEventListener('message', e => { const d = e.data || {}; if (d.type === 'IFRAME_READY') f.contentWindow.postMessage({ ...RWC, runId: 'r1' }, '*');
  else if (d.type === 'GAME_GESTURE_EVENT') window.__g.push({ at: Math.round(performance.now()), type: d.gesture.type, duration: d.gesture.duration });
  else if (R[d.type] && d.messageId) f.contentWindow.postMessage({ type: R[d.type], messageId: d.messageId, response: d.type === 'USER_GAME_STATE_GET' ? { data: { success: true, state: null } } : {} }, '*'); }); });
</script>`;
const srv = http.createServer((q, r) => { r.writeHead(200, { 'content-type': 'text/html' }); r.end(q.url === '/sd' ? fs.readFileSync(sdPath) : parent); }).listen(0, async () => {
  const b = await chromium.launch(), ctx = await b.newContext({ viewport: { width: 360, height: 780 }, isMobile: true, hasTouch: true }), p = await ctx.newPage(), c = await ctx.newCDPSession(p);
  await p.goto(`http://127.0.0.1:${srv.address().port}/`); const t0 = Date.now();
  await p.waitForTimeout(START - (Date.now() - t0));
  const touch = (type, x, y) => c.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
  const down = await p.evaluate(() => Math.round(performance.now())); await touch('touchStart', 250, 300);
  for (let t = 0; t < HOLD; t += 50) { await touch('touchMove', 250 - 150 * Math.min(1, t / HOLD) + 8 * Math.sin(t / 60), 300 + 180 * (t / HOLD)); await p.waitForTimeout(50); } // carving down the soap's right side and along the bottom
  await touch('touchEnd'); await p.waitForTimeout(300);
  console.log(JSON.stringify({ touchDownAt: down, holdMs: HOLD, gestures: await p.evaluate(() => window.__g) }));
  if (process.env.SHOT) await p.screenshot({ path: process.env.SHOT, type: 'jpeg', quality: 80 });
  await b.close(); srv.close();
});
