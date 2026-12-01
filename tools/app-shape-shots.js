// App-shape screenshots: like astrocade-bundle-test.js, but the iframe is 720 CSS px wide and as tall as the phone
// (360x780 shown at scale 0.5, the way the app sizes it), with scripted touch steps from STEPS (JSON:
// ["tap",x,y] ["hold",x,y,ms] ["drag",[[x,y],...],ms] ["circle",cx,cy,r,turns] ["wait",ms] ["shot",tag]), coordinates
// in 360x780 phone px. Usage: STEPS='[...]' node tools/app-shape-shots.js <game folder> <out prefix>
// (Header of the bundle test follows.)
// Runs a multi-file game the way Astrocade's feed does, to catch what only shows up there. The host's own code
// (captured 2026-11-22, production/market/2026-11-22-platform/) was followed:
// - esbuild bundles game.js and its imports into one classic script (format iife), and the page goes into an
//   iframe srcdoc with sandbox="allow-scripts allow-pointer-lock" (origin null: browser storage throws),
//   exactly 720x1280 CSS px scaled down with a transform; three.js still loads from the CDN;
// - lib is the web host's: share exists, device features (haptics, motion, camera, mic) report supported:false;
// - run('play') is called once; gestures are counted by touch listeners on document (bubble phase), so a game
//   that stops touch events before document plays as "no interaction" for the host.
// It then plays like a feed visitor: watches the first frames untouched, taps once with a real touch, and
// measures the frame rate from second 5 (when Astrocade starts grading it; headless SwiftShader is far slower
// than a phone, so the number only compares runs).
// Usage: [LOCALE=fr-FR] node tools/astrocade-bundle-test.js <game folder> [screenshot.png]   (LOCALE: device language)
// Prints JSON observations (feed.gpu: draw calls and triangles per frame; feed.pixels: colour, edge and contrast
// metrics of the view after the tap, read with the threejs-qa-release skill). `fail` lists breaks of the platform's hard rules (CI fails on them): the game did
// not start, threw errors, or hid the player's tap from the host.
const { execFileSync } = require('child_process');
const fs = require('fs'), path = require('path');
const { chromium } = require('playwright');

const dir = path.resolve(process.argv[2] || '.'), outp = process.argv[3];
const bundle = execFileSync('npx', ['--yes', 'esbuild@0.24.0', path.join(dir, 'game.js'), '--bundle', '--format=iife'], { encoding: 'utf8', maxBuffer: 64 << 20 });
const config = fs.readFileSync(path.join(dir, 'game_config.json'), 'utf8');
const assets = fs.existsSync(path.join(dir, 'asset_map.json')) ? fs.readFileSync(path.join(dir, 'asset_map.json'), 'utf8') : '{}';
const host = `<script>
window.__errs = []; addEventListener('error', (e) => __errs.push(String(e.message))); addEventListener('unhandledrejection', (e) => __errs.push('rejection: ' + (e.reason && e.reason.message || e.reason)));
// what the host counts: touch gestures on document (bubble), console.error reports, rAF cadence
window.__g = { touchstart: 0, touchend: 0 }; for (const t of ['touchstart', 'touchend']) document.addEventListener(t, () => __g[t]++);
window.__consoleErrors = 0; { const ce = console.error.bind(console); console.error = (...a) => { __consoleErrors++; ce(...a); }; }
// WebGL work per frame, counted at the draw calls (any renderer, no game hook): [calls, triangles] per rAF tick
window.__gl = { calls: 0, tris: 0, frames: [] };
for (const C of [window.WebGLRenderingContext, window.WebGL2RenderingContext]) if (C) for (const [m, ci, ii] of [['drawArrays', 2, -1], ['drawElements', 1, -1], ['drawArraysInstanced', 2, 3], ['drawElementsInstanced', 1, 4]]) {
  const o = C.prototype[m]; if (!o) continue;
  C.prototype[m] = function (...a) { const n = a[ci], k = ii < 0 ? 1 : a[ii]; __gl.calls++; __gl.tris += (a[0] === 4 ? n / 3 : a[0] === 5 || a[0] === 6 ? Math.max(0, n - 2) : 0) * k; return o.apply(this, a); };
}
window.__fr = []; (function f(t) { __fr.push(t); if (__gl.calls) __gl.frames.push([__gl.calls, __gl.tris]); __gl.calls = __gl.tris = 0; requestAnimationFrame(f); })(0);
window.__calls = { save: 0, share: 0, score: 0, device: 0 };
const assets = ${assets}, none = async () => ({});
const off = { supported: false, async start() { __calls.device++; return 'unavailable'; }, stop() {} };
window.gameConfig = ${config};
window.lib = { showGameParameters() {}, log() {}, getUserGameState: none, deleteUserGameState: none,
  async saveUserGameState() { __calls.save++; return {}; }, async addPlayerScoreToLeaderboard() { __calls.score++; return {}; }, getTopNEntriesFromLeaderboard: none,
  async share() { __calls.share++; }, shouldUseTouchControls: () => true, getAsset: (id) => assets[id],
  haptics: { supported: false, play() {}, start() {}, stop() {} },
  motion: Object.assign({ tilt: { x: 0, y: 0, source: 'touch' }, rotationRate: { x: 0, y: 0, z: 0 }, recenter() {}, onShake: () => () => {}, onSample: () => () => {} }, off),
  camera: Object.assign({ video: null, stream: null, async snapshot() { return null; } }, off),
  mic: Object.assign({ level: 0, stream: null, onPeak: () => () => {}, onWord: () => () => {}, async wordSupport() { return 'unavailable'; } }, off) };
addEventListener('load', () => window.run && window.run('play'));
</script>`;
let page = fs.readFileSync(path.join(dir, 'index.html'), 'utf8');
// the entry tag may be a module or a classic script (older multi-file games); the host bundles game.js either way
const tag = /<script(?: type="module")? src="\.\/game\.js"><\/script>/;
if (!tag.test(page)) throw new Error('index.html has no <script src="./game.js"> entry tag');
page = page.replace(tag, () => `<script>${bundle.replace(/<\/script/gi, '<\\/script')}</script>`).replace(/<head>/i, (m) => m + host);

const W = 360, H = 780;
const outer = `<!doctype html><html><body style="margin:0;overflow:hidden;background:#000"><iframe id="g" sandbox="allow-scripts allow-pointer-lock" allow="autoplay *" style="border:0;width:${W*2}px;height:${H*2}px;transform:scale(.5);transform-origin:0 0" srcdoc="${page.replace(/&/g, '&amp;').replace(/"/g, '&quot;')}"></iframe></body></html>`;
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await (await b.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 2, hasTouch: true, locale: process.env.LOCALE || 'en-US' })).newPage();
  const errs = []; p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => m.type() === 'error' && errs.push('console: ' + m.text()));
  await p.setContent(outer);
  const f = p.frames().find((x) => x !== p.mainFrame());
  let n = 0; const shot = async (tag) => { await p.screenshot({ path: `${outp}-${String(++n).padStart(2, '0')}-${tag}.jpg`, type: 'jpeg', quality: 80, timeout: 60000 }).catch(() => {}); };
  const sleep = (ms) => p.waitForTimeout(ms);
  const cdp = await p.context().newCDPSession(p);
  const touch = async (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y]) => ({ x, y })) });
  const drag = async (path, ms = 600) => { await touch('touchStart', [path[0]]); const steps = 20; for (let i = 1; i <= steps; i++) { const t = i / steps, k = Math.min(path.length - 2, Math.floor(t * (path.length - 1))), u = t * (path.length - 1) - k; const a = path[k], c = path[k + 1]; await touch('touchMove', [[a[0] + (c[0] - a[0]) * u, a[1] + (c[1] - a[1]) * u]]); await sleep(ms / steps); } await touch('touchEnd', []); };
  const hold = async (x, y, ms) => { await touch('touchStart', [[x, y]]); await sleep(ms); await touch('touchEnd', []); };
  const tap = (x, y) => hold(x, y, 60);
  await sleep(1200); await shot('t1s'); await sleep(2500); await shot('t4s');
  const steps = JSON.parse(process.env.STEPS || '[]');
  for (const s of steps) {
    if (s[0] === 'tap') await tap(s[1], s[2]);
    else if (s[0] === 'hold') await hold(s[1], s[2], s[3]);
    else if (s[0] === 'drag') await drag(s[1], s[2] || 600);
    else if (s[0] === 'wait') await sleep(s[1]);
    else if (s[0] === 'shot') await shot(s[1]);
    else if (s[0] === 'circle') { const [cx, cy, r, turns] = s.slice(1); const pts = []; for (let i = 0; i <= 24 * turns; i++) pts.push([cx + r * Math.cos(i / 24 * 6.283), cy + r * Math.sin(i / 24 * 6.283)]); await drag(pts, 900 * turns); }
  }
  const e2 = await f.evaluate(() => window.__errs).catch(() => []);
  console.log(JSON.stringify({ shots: n, errors: [...new Set([...e2, ...errs])] }));
  await b.close();
})();
