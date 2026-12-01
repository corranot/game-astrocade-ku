// PROTOTYPE - NOT FOR PRODUCTION
// Every town friend fits the sprite My Town paints it into (x -170..170, y -300..20 around its feet), across a
// few moments and both moods, so no roof, flag or tail is cut off. Usage: node resident-fit.js
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json' };
const server = http.createServer((q, r) => { const f = path.join(__dirname, decodeURIComponent(q.url.split('?')[0]).replace(/^\/$/, '/index.html')); fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); } else { r.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); r.end(d); } }); });
(async () => {
  await new Promise((r) => server.listen(0, r));
  const browser = await chromium.launch(), page = await browser.newPage();
  await page.goto(`http://127.0.0.1:${server.address().port}/index.html?local`); await page.waitForFunction(() => window.__game && window.__frames > 3);
  const bad = await page.evaluate(async () => {
    const { resident, TOWN_KINDS, RARES } = await import('./levels.js'), out = [];
    const c = document.createElement('canvas'); c.width = 700; c.height = 600; const g = c.getContext('2d');
    for (const kind of [...TOWN_KINDS, ...RARES]) for (const [t, mood, act] of [[0.3, 'happy', 0], [0.3, 'happy', 0.6], [1.7, 'happy', 0.6]]) {
      g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, 700, 600); g.translate(350, 450); resident(g, kind, t, mood, act); g.setTransform(1, 0, 0, 1, 0, 0);
      const d = g.getImageData(0, 0, 700, 600).data; let worst = 0;
      for (let y = 0; y < 600; y += 2) for (let x = 0; x < 700; x += 2) { if (d[(y * 700 + x) * 4 + 3] < 40) continue; const dx = x - 350, dy = y - 450; const o = Math.max(dx - 170, -170 - dx, -300 - dy, dy - 20, 0); if (o > worst) worst = o; }
      if (worst > 6) { out.push(`${kind} (t ${t}, act ${act}) spills ${worst}px past its sprite`); break; }
    }
    return out;
  });
  for (const b of bad) console.log('  FAIL ' + b);
  console.log(bad.length ? `${bad.length} friends do not fit` : 'all friends fit their sprite');
  await browser.close(); server.close(); process.exit(bad.length ? 1 : 0);
})();
