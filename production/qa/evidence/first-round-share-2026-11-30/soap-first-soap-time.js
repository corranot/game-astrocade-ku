// human-paced first soap: wall seconds from first frame to the Share button
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = process.argv[2]; const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp', '.mp3': 'audio/mpeg', '.woff2': 'font/woff2' };
const server = http.createServer((q, r) => { const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0]).replace(/^\/$/, '/index.html')); fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); } else { r.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); r.end(d); } }); });
const BAR = JSON.parse(fs.readFileSync(path.join(ROOT, 'game_config.json'), 'utf8')).bar;
const PACE = +(process.env.PACE || 40), GAP = +(process.env.GAP || 400), ROWSTEP = +(process.env.ROWSTEP || 26);
(async () => {
  await new Promise((r) => server.listen(0, r)); const b = await chromium.launch();
  const VW = +(process.env.VW || 720), VH = +(process.env.VH || 1280), OUT = process.env.OUT || '.'; const c = await b.newContext({ viewport: { width: VW, height: VH }, deviceScaleFactor: VW < 500 ? 2 : 1 }); await c.addInitScript(() => { window.__noBox = true; });
  const page = await c.newPage(); const errs = []; page.on('pageerror', (e) => errs.push(String(e)));
  await page.goto(`http://127.0.0.1:${server.address().port}/index.html?local`);
  await page.waitForFunction(() => window.__game && window.__game.S && window.__frames > 3 && !window.__game.booting(), null, { timeout: 15000 });
  const G = (f, a) => page.evaluate(f, a); const t0 = Date.now(); const T = () => ((Date.now() - t0) / 1000).toFixed(1); const marks = [];
  const rect = await G(() => { const r = document.getElementById('game').getBoundingClientRect(); return { l: r.left, t: r.top, w: r.width, h: r.height }; }); const HV = rect.h / rect.w * 720, OFF = (HV - 1280) / 2;
  const M = (x, y) => [rect.l + x / 720 * rect.w, rect.t + (y + OFF) / HV * rect.h];
  const click = async (x, y) => { const q = M(x, y); await page.mouse.click(q[0], q[1]); };
  const shot = (n) => page.screenshot({ path: path.join(OUT, n + '.jpg'), type: 'jpeg', quality: 86 });
  const crop = (n, x, y, w, h) => { const a = M(x, y), z = M(x + w, y + h); return page.screenshot({ path: path.join(OUT, n + '.jpg'), type: 'jpeg', quality: 90, clip: { x: a[0], y: a[1], width: z[0] - a[0], height: z[1] - a[1] } }); };
  const drag = async (pts, ms) => { pts = pts.map((p) => M(p[0], p[1])); await page.mouse.move(pts[0][0], pts[0][1]); await page.mouse.down(); for (const p of pts.slice(1)) { await page.mouse.move(p[0], p[1]); await page.waitForTimeout(ms); } await page.mouse.up(); await page.waitForTimeout(GAP); };
  const row = (y) => Array.from({ length: 16 }, (_, j) => [BAR.x - 24 + (BAR.w + 48) * j / 15, y + (j % 2) * 6]);
  await page.waitForTimeout(1500); // reading the first frame
  if (process.env.SHOTS) await shot('s1-first-frame');
  await G(() => new Promise((r) => { const f = () => (window.__game.S.enter <= 0 && !window.__game.S.trim ? r() : setTimeout(f, 50)); f(); }));
  let strokes = 0; if (process.env.SHOTS) page.waitForFunction(() => window.__game.S.trim && window.__game.S.trim.t > 0.3, null, { timeout: 60000, polling: 16 }).then(() => shot('s2a-magic-trim-sweep')).catch(() => {});
  for (let y = BAR.y - 6; y < BAR.y + BAR.h + 12 && await G(() => window.__game.S.k === 'carve' && !window.__game.S.trim); y += ROWSTEP) { await drag(row(y), PACE); strokes++; if (process.env.SHOTS && strokes === 5) await shot('s1b-carving'); marks.push("  s" + strokes + " " + T() + " " + (await G(() => { const s = window.__game.S.soap; return (s.removedOut / s.outside).toFixed(2); }))); }
  marks.push(`carved ${T()} strokes ${strokes}`);
  if (process.env.SHOTS) { await page.waitForTimeout(250); await shot('s2b-after-trim-smooth'); }
  await page.waitForFunction(() => window.__game.S.k === 'smooth' && !window.__game.S.trim, null, { timeout: 15000 });
  let k = 0;
  while (k < 14 && await G(() => window.__game.S.k === 'smooth')) {
    const pts = await G(() => { const S = window.__game.S, s = S.soap, c = window.__game.cfg.bar, e = S.edges, out = []; let cx = 0, cy = 0; for (let i = 0; i < e.length; i += 9) { const x = e[i] % s.w, y = (e[i] - x) / s.w; out.push([x, y]); cx += x; cy += y; } cx /= out.length; cy /= out.length; out.sort((a, b) => Math.atan2(a[1] - cy, a[0] - cx) - Math.atan2(b[1] - cy, b[0] - cx)); return out.filter((_, i) => i % 3 === 0).map(([x, y]) => [c.x + x, c.y + y]); });
    await drag(pts.concat(pts.slice(0, 3)), PACE * 0.6); k++;
    if (k >= 3 && await G(() => window.__game.S.k === 'smooth')) { const ch = await G(() => window.__game.CHECK()); await click(ch.x + 56, ch.y + 56); await page.waitForTimeout(300); }
  }
  marks.push(`smoothed ${T()} loops ${k}`);
  await page.waitForFunction(() => window.__game.S.k === 'sparkle', null, { timeout: 15000 }); await page.waitForTimeout(800);
  const zig = Array.from({ length: 30 }, (_, j) => [260 + 200 * (j % 2) + Math.sin(j) * 20, 530 + 220 * j / 29]); await drag(zig, PACE);
  for (let i = 0; i < 2; i++) { const [x, y] = await G(() => window.__game.slotXY(1, 0)); await click(x, y); await page.waitForTimeout(500); await click(330 + i * 60, 620); await page.waitForTimeout(600); }
  marks.push(`sparkled ${T()}`);
  if (process.env.SHOTS) await shot('s3-sparkled');
  await page.waitForFunction(() => window.__game.S.k === 'bath', null, { timeout: 20000 }); marks.push(`bath ${T()}`);
  await page.waitForFunction(() => window.__game.S.reveal && window.__game.S.reveal.t > 3.5, null, { timeout: 20000 }); marks.push(`share-visible ${T()}`);
  if (process.env.SHOTS) { for (const [tt, nm] of [[4.45, 's4a-photo-slide'], [4.75, 's4a-photo-rise'], [5.1, 's4a-photo-drop']]) { await page.waitForFunction((tt) => window.__game.S.reveal.t > tt, tt); await shot(nm); } await page.waitForTimeout(500); await shot('s4-finish-share'); await crop('s4b-crop2x-share-next', 0, 900, 720, 200); await crop('s4c-crop2x-stars-verdict', 140, 90, 440, 270); }
  const sc = await G(() => window.__game.S.score); marks.push(`stars ${sc.stars} shape ${sc.shape.toFixed(2)} smooth ${sc.smooth.toFixed(2)} v ${sc.v.toFixed(2)}`);
  await click(144, 1028); await page.waitForTimeout(400); marks.push('share-call ' + JSON.stringify(await G(() => window.__shared || null)));
  console.log(marks.join('\n')); console.log('errs', errs.join(' | ')); await b.close(); server.close();
})();
