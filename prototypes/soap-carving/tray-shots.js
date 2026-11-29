// PROTOTYPE - NOT FOR PRODUCTION
// Tray screenshots (dev only, not uploaded): sparkle and stamp trays. Usage: node tray-shots.js <out folder> [WxH] [lang]
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const out = process.argv[2] || 'shots', [vw, vh] = (process.argv[3] || '360x780').split('x').map(Number), lang = process.argv[4] || 'en'; fs.mkdirSync(out, { recursive: true });
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp', '.mp3': 'audio/mpeg', '.woff2': 'font/woff2' };
const server = http.createServer((q, r) => { const f = path.join(__dirname, decodeURIComponent(q.url.split('?')[0]).replace(/^\/$/, '/index.html')); fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); } else { r.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); r.end(d); } }); });
(async () => {
  await new Promise((r) => server.listen(0, r));
  const b = await chromium.launch(), c = await b.newContext({ viewport: { width: vw, height: vh }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
  const p = await c.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(String(e)));
  await p.goto(`http://127.0.0.1:${server.address().port}/index.html?local`);
  await p.waitForFunction(() => window.__game && window.__game.S && window.__game.cfg && !window.__game.booting(), null, { timeout: 15000 });
  await p.evaluate((l) => window.__game.setLang(l), lang); await p.waitForTimeout(2500);
  for (const k of ['sparkle', 'stamp']) {
    await p.evaluate((k) => { const G = window.__game; if (!G.S.steps.includes(k)) G.S.steps.splice(2, 0, k); G.S.si = G.S.steps.indexOf(k); G.S.k = k; G.S.edges = new Int32Array(0); }, k);
    await p.waitForTimeout(700); await p.screenshot({ path: path.join(out, `tray-${k}-${vw}x${vh}-${lang}.jpg`), quality: 90, type: 'jpeg' });
    if (process.env.RECTS) console.log(k, JSON.stringify(await p.evaluate(() => window.__game.trayRects())));
  }
  if (errs.length) { console.log(errs); process.exitCode = 1; }
  await b.close(); server.close();
})();
