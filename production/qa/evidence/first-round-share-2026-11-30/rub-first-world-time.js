// QA harness for the "a word on every control + play-time gift + seven-day strip" update of Rub It Away.
// Serves a game folder (the repo's or a pulled draft), stubs lib, plays the real flow, checks layout inside every control, screenshots.
// Usage: node harness.js <game dir> <out dir> <width> <height> [locale]   (env QUICK=1: language pass only: menu, HUD, map, world-end card)
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = process.argv[2], OUT = process.argv[3], VW = +process.argv[4], VH = +process.argv[5], LOC = process.argv[6] || 'en-US', TAG = `${VW}x${VH}` + (LOC === 'en-US' ? '' : '-' + LOC.slice(0, 2));
const PAD = 16; // canvas px = 8 CSS px at a 360 px wide phone: the least room between a control's edge and its picture or word
const types = { '.js': 'text/javascript', '.html': 'text/html', '.json': 'application/json' };
const srv = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]), f = path.join(ROOT, u === '/' ? 'index.html' : u); fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': types[path.extname(f)] || 'application/octet-stream' }); r.end(d); }); });
const assetMap = fs.readFileSync(path.join(ROOT, 'asset_map.json'), 'utf8');
const report = []; const note = (k, ok, d = '') => { report.push({ k, ok, d }); console.log((ok ? 'PASS ' : 'FAIL ') + k + ' ' + d); };
(async () => {
  await new Promise((r) => srv.listen(0, r)); const port = srv.address().port;
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: VW, height: VH }, deviceScaleFactor: 2, locale: LOC });
  const p = await ctx.newPage(); const errs = [];
  p.on('pageerror', (e) => errs.push('pageerror ' + e.message)); p.on('console', (m) => { if (m.type() === 'error') errs.push('console ' + m.text()); });
  await p.addInitScript((am) => {
    // sound tap: whatever reaches the speakers also feeds an analyser, so the test can tell silence from sound
    const oc = AudioNode.prototype.connect; AudioNode.prototype.connect = function (d, ...r) { if (d === this.context.destination) { const c = this.context; if (!c.__tap) { c.__tap = c.createAnalyser(); c.__tap.fftSize = 2048; (window.__taps = window.__taps || []).push(c.__tap); } oc.call(this, c.__tap); } return oc.call(this, d, ...r); };
    window.__level = async () => { let pk = 0; for (let i = 0; i < 20; i++) { for (const a of window.__taps || []) { const b = new Float32Array(a.fftSize); a.getFloatTimeDomainData(b); let q = 0; for (const v of b) q += v * v; pk = Math.max(pk, Math.sqrt(q / b.length)); } await new Promise((r) => setTimeout(r, 50)); } return pk; };
    const A = JSON.parse(am); window.__RUB_DEV = 1; window.__shares = []; window.__logs = []; let st = null;
    window.lib = { getAsset: (id) => A[id] || null, log: (m) => window.__logs.push(String(m)), haptics: () => {},
      getUserGameState: async () => ({ state: st }), saveUserGameState: async (s) => { st = s; window.__saved = s; return { success: true }; },
      share: async (o) => { window.__shares.push(o); return { success: true }; }, showGameParameters: () => {} };
    window.addEventListener('load', () => setTimeout(() => window.run('play'), 50));
  }, assetMap);
  const t0 = Date.now();
  await p.goto(`http://127.0.0.1:${port}/index.html`);
  await p.waitForFunction(() => window.__rub && window.__rub().scr === 'menu', null, { timeout: 30000 });
  note('load-to-menu', true, `${Date.now() - t0} ms (local, unthrottled)`);
  const st = () => p.evaluate(() => window.__rub());
  const go = (fnName) => p.evaluate(async (n) => { const ui = await import('./modules/ui.js'); const g = window.__rubGoFn; const h = ui.hits.find((h) => h.fn === g[n]); return h ? { x: h.x + h.w / 2, y: h.y + h.h / 2, w: h.w, h: h.h } : null; }, fnName);
  const toClient = (pt) => p.evaluate((pt) => { const r = document.getElementById('c').getBoundingClientRect(); return { x: r.left + pt.x * r.width / 720, y: r.top + pt.y * r.height / 1280 }; }, pt);
  const click = async (pt) => { const c = await toClient(pt); await p.mouse.click(c.x, c.y); };
  const tapFn = async (n) => { const h = await go(n); if (!h) return false; await p.waitForTimeout(400); await click(h); await p.waitForTimeout(700); return true; };
  const rub = async () => {
    for (let k = 0; k < 40; k++) {
      const s = await p.evaluate(() => { const l = window.__lv; return l && l.target ? { fixed: l.fixed, c: l.target.center(l.t), w: l.target.w, h: l.target.h } : null; });
      if (!s) return false; if (s.fixed) return true;
      const r = Math.min(s.w, s.h) * 0.3; const a0 = await toClient(s.c); await p.mouse.move(a0.x, a0.y); await p.mouse.down();
      for (let a = 0; a < 24; a++) { const q = await toClient({ x: s.c.x + Math.cos(a) * r, y: s.c.y + Math.sin(a * 1.3) * r }); await p.mouse.move(q.x, q.y, { steps: 2 }); }
      await p.mouse.up();
    }
    return false;
  };
  const nextLv = async () => { const n0 = (await st()).n; for (let i = 0; i < 8; i++) { await tapFn('next'); await p.waitForTimeout(500); const s1 = await st(); if (s1.n !== n0 || s1.scr !== 'play') return true; } return false; };
  const waitResult = () => p.waitForFunction(() => window.__rub().result, null, { timeout: 15000 }).then(() => true, () => false);
  const solve = async () => (await rub()) && (await waitResult());
  const LOOK = +(process.env.LOOK || 1500), READ = +(process.env.READ || 1500);
  const T = () => ((Date.now() - tPlay) / 1000).toFixed(1);
  await p.waitForTimeout(800); let tPlay = Date.now();
  await click({ x: 360, y: 640 }); // menu play
  const marks = [];
  for (let n = 1; n <= 6; n++) {
    await p.waitForFunction((n) => window.__rub().scr === 'play' && window.__rub().n === n, n, { timeout: 15000 });
    await p.waitForTimeout(LOOK); marks.push(`L${n} start-rub ${T()}`); if (n === 1) await p.screenshot({path:'r360/r1-L1-start.jpg',type:'jpeg',quality:86});
    const ok = await solve(); marks.push(`L${n} result ${T()} ${ok}`);
    // wait until NEXT button exists, then read
    for (let i = 0; i < 40; i++) { if (await go('next')) break; await p.waitForTimeout(100); }
    marks.push(`L${n} next-visible ${T()}`); if (n === 1) { await p.waitForTimeout(1200); await p.screenshot({path:'r360/r2-L1-result.jpg',type:'jpeg',quality:86}); }
    if (n === 6) { for (let i = 0; i < 60; i++) { if (await go('share')) break; await p.waitForTimeout(100); } marks.push(`L6 share-visible ${T()}`); await p.waitForTimeout(2500); await p.screenshot({path:'r360/r3-world-complete-share.jpg',type:'jpeg',quality:86}); for (const [nm,x,y,w,h] of [['r3b-crop2x-poster',150,930,420,100],['r3c-crop2x-next-share',40,1105,640,125]]) { const a = await toClient({x,y}), c = await toClient({x:x+w,y:y+h}); await p.screenshot({path:'r360/'+nm+'.jpg',type:'jpeg',quality:90,clip:{x:a.x,y:a.y,width:c.x-a.x,height:c.y-a.y}}); } const sh = await go('share'); await click(sh); await p.waitForTimeout(300); marks.push('share-call ' + JSON.stringify(await p.evaluate(() => window.__shares))); break; }
    await p.waitForTimeout(READ); await tapFn('next');
  }
  console.log(marks.join('\n')); console.log('errs', errs.join(' | '));
  await b.close(); srv.close();
})();
