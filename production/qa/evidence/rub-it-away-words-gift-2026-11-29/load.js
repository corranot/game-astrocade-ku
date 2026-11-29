// Load time of a game folder on a phone profile: 360x780, 4x CPU slowdown, 3 Mbps down, 60 ms latency.
// Prints ms from navigation to the first canvas frame of the menu (window.__rub().scr === 'menu'). Modules are served unbundled, so compare runs with each other.
// Usage: node load.js <game dir> [runs]
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path'), zlib = require('zlib');
const ROOT = process.argv[2], RUNS = +process.argv[3] || 3, types = { '.js': 'text/javascript', '.html': 'text/html', '.json': 'application/json' };
const srv = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]), f = path.join(ROOT, u === '/' ? 'index.html' : u); fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': types[path.extname(f)] || 'application/octet-stream', 'content-encoding': 'gzip' }); r.end(zlib.gzipSync(d)); }); });
const assetMap = fs.readFileSync(path.join(ROOT, 'asset_map.json'), 'utf8');
srv.listen(0, async () => {
  const b = await chromium.launch(), out = [];
  for (let i = 0; i < RUNS; i++) {
    const ctx = await b.newContext({ viewport: { width: 360, height: 780 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }), p = await ctx.newPage(), c = await ctx.newCDPSession(p);
    await c.send('Network.enable'); await c.send('Network.emulateNetworkConditions', { offline: false, latency: 60, downloadThroughput: 3e6 / 8, uploadThroughput: 1e6 / 8 }); await c.send('Emulation.setCPUThrottlingRate', { rate: 4 });
    await p.addInitScript((am) => { const A = JSON.parse(am); window.__RUB_DEV = 1; window.lib = { getAsset: (id) => A[id] || null, log() {}, haptics() {}, getUserGameState: async () => ({ state: null }), saveUserGameState: async () => ({ success: true }), share: async () => ({}), showGameParameters() {} }; window.addEventListener('load', () => window.run('play')); }, assetMap);
    p.on('pageerror', (e) => console.log('pageerror', e.message)); p.on('console', (m) => { if (m.type() === 'error') console.log('console', m.text()); });
    const t0 = Date.now(); await p.goto(`http://127.0.0.1:${srv.address().port}/index.html`);
    await p.waitForFunction(() => window.__rub && window.__rub().scr === 'menu', null, { timeout: 60000, polling: 16 }); out.push(Date.now() - t0); await ctx.close();
  }
  out.sort((a, c) => a - c); console.log(path.basename(path.dirname(ROOT + '/x')), 'menu ms', out.join(' '), 'median', out[Math.floor(out.length / 2)]);
  await b.close(); srv.close();
});
