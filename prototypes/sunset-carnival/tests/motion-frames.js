// PROTOTYPE - NOT FOR PRODUCTION
// Multi-frame animation proof: opens the opened park (no input), grabs 4 frames 0.6 s apart and reports the share of
// pixels that changed between frames in the 3D view (HUD rows cropped off). A living park changes every frame.
// Usage: node motion-frames.js <url to index.html?local> <out dir>
const { chromium } = require('playwright'); const fs = require('fs');
(async () => {
  const [url, out] = process.argv.slice(2); fs.mkdirSync(out, { recursive: true });
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: 360, height: 780 }, deviceScaleFactor: 1 });
  await p.addInitScript(() => { window.__saved = { v: 1, stage: 'done', ftue: 9, opened: true }; });
  await p.goto(url); await p.waitForFunction(() => window.__game && window.__game.readDone, null, { timeout: 40000 }); await p.waitForTimeout(6000);
  const frames = [];
  for (let i = 0; i < 4; i++) { const f = `${out}/frame-${i}.png`; await p.screenshot({ path: f, clip: { x: 0, y: 120, width: 360, height: 520 } }); frames.push(f); await p.waitForTimeout(600); }
  const diffs = await p.evaluate(async (urls) => {
    const load = (u) => new Promise((r) => { const im = new Image(); im.onload = () => r(im); im.src = u; });
    const px = async (u) => { const im = await load(u); const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const g = c.getContext('2d'); g.drawImage(im, 0, 0); return g.getImageData(0, 0, c.width, c.height).data; };
    const d = []; let prev = await px(urls[0]);
    for (let i = 1; i < urls.length; i++) { const cur = await px(urls[i]); let n = 0; for (let k = 0; k < cur.length; k += 4) if (Math.abs(cur[k] - prev[k]) + Math.abs(cur[k + 1] - prev[k + 1]) + Math.abs(cur[k + 2] - prev[k + 2]) > 24) n++; d.push(+(100 * n / (cur.length / 4)).toFixed(1)); prev = cur; }
    return d;
  }, frames.map((f) => 'data:image/png;base64,' + fs.readFileSync(f).toString('base64')));
  console.log('changed pixels between frames (%):', diffs.join(', '));
  console.log(diffs.every((x) => x > 1) ? 'motion: ok' : 'motion: FAIL (a frame pair barely changed)');
  await b.close();
})();
