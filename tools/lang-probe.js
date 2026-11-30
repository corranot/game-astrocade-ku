// Which device languages a game really shows. Input: a captured srcdoc and RUN_WITH_CONFIG (tools/live-capture.js).
// For each locale it runs the page as the host does (iframe srcdoc, RUN_WITH_CONFIG on IFRAME_READY, empty save),
// watches 5 s, taps the centre once, watches 2.5 s more, and records every text the game drew: canvas fillText /
// strokeText strings and the iframe's visible DOM text. A locale whose text set equals English's is not translated.
// Prints one JSON line: { id, texts: {locale: n}, same: [locales identical to en], dir: {locale: html dir} }.
// SHOTS=prefix also saves <prefix>-<locale>.jpg after the tap (360x780 CSS, 2x).
// Usage: node tools/lang-probe.js <srcdoc.html> <msgs.json> [locales=en-US,fr-FR,es-ES,id-ID,ar-SA]
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs');
const [sdPath, msgPath, locArg] = process.argv.slice(2);
const locales = (locArg || 'en-US,fr-FR,es-ES,id-ID,ar-SA').split(',');
const sd = fs.readFileSync(sdPath);
const rwc = JSON.parse(fs.readFileSync(msgPath, 'utf8')).find(m => m.type === 'RUN_WITH_CONFIG');
const parent = `<!doctype html><meta name=viewport content="width=device-width,initial-scale=1"><style>html,body{margin:0;height:100%;background:#000}iframe{border:0;width:100%;height:100%;display:block}</style><body><script>
const RWC = ${JSON.stringify(rwc)};
const R = { USER_GAME_STATE_GET: 'USER_GAME_STATE_RESPONSE', USER_GAME_STATE_SET: 'USER_GAME_STATE_RESPONSE', USER_GAME_STATE_DELETE: 'USER_GAME_STATE_RESPONSE', LEADERBOARD_ADD_SCORE: 'LEADERBOARD_RESPONSE', LEADERBOARD_GET_SCORES: 'LEADERBOARD_RESPONSE' };
fetch('/sd').then(r => r.text()).then(t => { const f = document.createElement('iframe'); f.allow = 'autoplay; fullscreen'; f.sandbox = 'allow-scripts allow-same-origin allow-pointer-lock allow-popups'; f.srcdoc = t; document.body.appendChild(f);
 addEventListener('message', e => { const d = e.data || {};
  if (d.type === 'IFRAME_READY') f.contentWindow.postMessage({ ...RWC, runId: 'r' + Date.now() }, '*');
  else if (R[d.type] && d.messageId) f.contentWindow.postMessage({ type: R[d.type], messageId: d.messageId, response: d.type === 'USER_GAME_STATE_GET' ? { data: { success: true, state: null } } : {} }, '*'); }); });
</script>`;
const srv = http.createServer((q, r) => { if (q.url === '/sd') { r.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }); return r.end(sd); }
  r.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }); r.end(parent); }).listen(0, async () => {
  const port = srv.address().port;
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
  const texts = {}, dir = {}, errs = {};
  for (const loc of locales) {
    const ctx = await b.newContext({ viewport: { width: 360, height: 780 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: loc });
    await ctx.addInitScript(() => { if (window === top) return; const T = window.__tx = new Set();
      const C = CanvasRenderingContext2D.prototype;
      for (const k of ['fillText', 'strokeText']) { const f = C[k]; C[k] = function (s, ...a) { try { const v = String(s).trim(); if (v && T.size < 3000) T.add(v); } catch (e) { } return f.call(this, s, ...a); }; } });
    const p = await ctx.newPage(); const pe = []; p.on('pageerror', e => pe.push(e.message.slice(0, 120)));
    await p.goto(`http://127.0.0.1:${port}/`, { waitUntil: 'commit' });
    await p.waitForTimeout(5000);
    await p.touchscreen.tap(180, 470).catch(() => { });
    await p.waitForTimeout(2500);
    if (process.env.SHOTS) await p.screenshot({ path: `${process.env.SHOTS}-${loc}.jpg`, quality: 60, scale: 'css' }).catch(() => { });
    const f = p.frames().find(x => x !== p.mainFrame());
    const got = f ? await f.evaluate(() => { const s = new Set(window.__tx || []); const w = document.createTreeWalker(document.body || document.documentElement, NodeFilter.SHOW_TEXT);
      for (let n; (n = w.nextNode());) { const v = n.nodeValue.trim(); const el = n.parentElement; if (!v || !el || /^(SCRIPT|STYLE)$/.test(el.tagName)) continue;
        const cs = getComputedStyle(el); if (cs.display === 'none' || cs.visibility === 'hidden' || +cs.opacity === 0) continue; s.add(v); }
      return { t: [...s], dir: document.documentElement.dir || (document.body && document.body.dir) || '' }; }).catch(() => ({ t: [], dir: '?' })) : { t: [], dir: '?' };
    texts[loc] = got.t.filter(v => /\p{L}/u.test(v)); dir[loc] = got.dir; errs[loc] = pe.length;
    await ctx.close();
  }
  const en = new Set(texts[locales[0]]); const key = (a) => [...new Set(a)].sort().join('\u0001');
  const same = locales.slice(1).filter(l => key(texts[l]) === key([...en]));
  console.log(JSON.stringify({ id: sdPath.split('/').slice(-2)[0], n: Object.fromEntries(locales.map(l => [l, texts[l].length])), same, dir, errs,
    sample: Object.fromEntries(locales.map(l => [l, texts[l].slice(0, 6)])) }));
  await b.close(); srv.close();
});
