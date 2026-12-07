// Shared harness for the feel gates (tools/joystick-check.js, tools/perf-gate.js, tools/panel-close-check.js).
// Serves a game folder as-is (no game code changes), injects a host shim first in <head>: a lib stub with an empty
// save, the game config, run('play') on load, a three.js devtools hook that captures the renderer, scenes and the
// camera of each main render, rAF callback timing, and input counters. Input is REAL touch through CDP
// (Input.dispatchTouchEvent: touchstart + pointerdown with pointerType "touch"), at the 360x780 phone shape.
// Per-game start flow and control positions: tools/gates/plans/<game>.json
//   { "bootMs": 9000, "start": [[x, y, waitMs], ...], "stick": [x, y], "radius": 60, "cam": [x, y, dx, dy],
//     "save": {...} (optional returning-player save), "ready": "js expr true when playable",
//     "query": "?local" (optional URL query, for a 2D canvas game whose state hooks need it) }
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');

const HOST = (cfg, save) => `<script>
(() => {
window.__errs = []; addEventListener('error', (e) => __errs.push(String(e.message))); addEventListener('unhandledrejection', (e) => __errs.push('rejection: ' + (e.reason && e.reason.message || e.reason)));
// three.js announces every WebGLRenderer and Scene to __THREE_DEVTOOLS__ (r187: 'observe' events)
const T = window.__gates = { renderers: [], scenes: [], cam: null, scene: null, frames: [] };
const dt = new EventTarget(); window.__THREE_DEVTOOLS__ = dt;
dt.addEventListener('observe', (e) => { const o = e.detail; if (!o) return;
  if (o.isWebGLRenderer || (o.domElement && typeof o.render === 'function' && typeof o.setPixelRatio === 'function')) { T.renderers.push(o); const r = o.render;
    o.render = function (scene, camera) { if (camera && camera.isPerspectiveCamera && scene && scene.isScene) { if (!T.scene || T.scene === scene || scene.children.length >= T.scene.children.length) { T.scene = scene; T.cam = camera; T.renderer = this; if (T.firstPr == null) { T.firstPr = this.getPixelRatio(); T.firstAt = performance.now(); } } } return r.apply(this, arguments); }; }
  else if (o.isScene) T.scenes.push(o); });
// 2D canvas games (no three.js): the first large on-page canvas that gets a 2d context and draws counts as the render;
// T.c2d is that canvas, T.firstAt its first draw. A 3D render, when present, still wins (T.cam).
const gc = HTMLCanvasElement.prototype.getContext;
HTMLCanvasElement.prototype.getContext = function (kind, o) { const c = gc.call(this, kind, o);
  if (kind === '2d' && c && !c.__gated) { c.__gated = true; const cv = this; for (const m of ['drawImage', 'fill', 'fillRect', 'stroke']) { const f = c[m]; c[m] = function () {
    if (!T.c2d && cv.isConnected && cv.clientWidth >= 200 && cv.clientHeight >= 200) { T.c2d = cv; if (T.firstAt == null) { T.firstAt = performance.now(); T.firstPr = cv.width / cv.clientWidth; } }
    return f.apply(this, arguments); }; } }
  return c; };
// rAF: main-thread time of all callbacks run for one frame
const raf = window.requestAnimationFrame.bind(window); let cur = null;
window.requestAnimationFrame = (cb) => raf((ts) => { const t0 = performance.now(); try { cb(ts); } finally { const d = performance.now() - t0; if (!cur || cur.ts !== ts) { cur = { ts, ms: 0 }; T.frames.push(cur); if (T.frames.length > 4000) T.frames.splice(0, 1000); } cur.ms += d; } });
T.long = 0; try { new PerformanceObserver((l) => { T.long += l.getEntries().length; }).observe({ entryTypes: ['longtask'] }); } catch (e) {}
// input counters for the panel gate: what a tap reached
T.hits = []; addEventListener('pointerdown', (e) => T.hits.push({ tag: e.target.tagName, id: e.target.id || '', cls: String(e.target.className || '').slice(0, 40) }), true);
T.clicks = []; addEventListener('click', (e) => { const b = e.target.closest && e.target.closest('button,[role=button]'); T.clicks.push(b ? (b.id || b.className || b.tagName) : e.target.tagName); }, true);
const none = async () => ({}), off = { supported: false, async start() { return 'unavailable'; }, stop() {} };
let state = ${JSON.stringify(save || null)};
window.gameConfig = ${cfg};
window.lib = { showGameParameters() {}, log() {}, getUserGameState: async () => ({ state }), saveUserGameState: async (s) => { state = s; T.saves = (T.saves || 0) + 1; }, deleteUserGameState: none,
  addPlayerScoreToLeaderboard: async () => ({ userRank: 5 }), getTopNEntriesFromLeaderboard: async () => ({ entries: [], userRank: null }), async share() {},
  shouldUseTouchControls: () => true, isMobile: () => true, getAsset: () => null, getAssetUrl: () => null,
  haptics: { supported: false, play() {}, start() {}, stop() {} },
  motion: Object.assign({ tilt: { x: 0, y: 0, source: 'touch' }, rotationRate: { x: 0, y: 0, z: 0 }, recenter() {}, onShake: () => () => {}, onSample: () => () => {} }, off),
  camera: Object.assign({ video: null, stream: null, async snapshot() { return null; } }, off),
  mic: Object.assign({ level: 0, stream: null, onPeak: () => () => {}, onWord: () => () => {}, async wordSupport() { return 'unavailable'; } }, off) };
T.state = () => state;
addEventListener('load', () => { try { window.run && window.run('play'); } catch (e) { __errs.push('run: ' + e.message); } });
})();
</script>`;

const ROOT = path.resolve(__dirname, '../..');
function loadPlan(dir) { const f = path.join(__dirname, 'plans', path.basename(dir) + '.json'); return fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : {}; }

function serve(dir, plan) {
  const cfgF = path.join(dir, 'game_config.json'), cfg = fs.existsSync(cfgF) ? fs.readFileSync(cfgF, 'utf8') : '{}';
  const srv = http.createServer((req, res) => {
    let u = decodeURIComponent(req.url.split('?')[0]); if (u === '/') u = '/index.html';
    const f = path.join(dir, u); if (!f.startsWith(dir)) { res.writeHead(403); return res.end(); }
    fs.readFile(f, (e, d) => { if (e) { res.writeHead(404); return res.end(); }
      const ct = /\.m?js$/.test(f) ? 'text/javascript' : f.endsWith('.json') ? 'application/json' : f.endsWith('.css') ? 'text/css' : f.endsWith('.webp') ? 'image/webp' : f.endsWith('.png') ? 'image/png' : f.endsWith('.glb') ? 'model/gltf-binary' : 'text/html';
      if (u === '/index.html') d = Buffer.from(String(d).replace(/<head[^>]*>/i, (m) => m + HOST(cfg, plan.save)));
      res.writeHead(200, { 'content-type': ct }); res.end(d); }); });
  return new Promise((ok) => srv.listen(0, () => ok(srv)));
}

/** Opens the game at 360x780 with real touch; returns helpers. opts: { dpr, init (script run before the page, e.g. GL counters) } */
async function open(dir, opts = {}) {
  dir = path.resolve(dir); const plan = Object.assign(loadPlan(dir), opts.plan || {}), srv = await serve(dir, plan);
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
  const ctx = await b.newContext({ viewport: { width: 360, height: 780 }, deviceScaleFactor: opts.dpr || 1, isMobile: true, hasTouch: true });
  if (opts.init) await ctx.addInitScript(opts.init);
  const p = await ctx.newPage(), cdp = await ctx.newCDPSession(p), errs = [];
  p.on('pageerror', (e) => errs.push(String(e.message).slice(0, 200)));
  // GL trouble the game survives silently (a tier whose shader fails to compile draws nothing): shader/program compile
  // errors from three.js and Chrome's WebGL warnings. Cloud software-GL notices (readback stalls, the swiftshader
  // fallback notice) are not the game's and are left out.
  const gl = []; p.on('console', (m) => { const t = m.text(); if ((m.type() === 'error' || m.type() === 'warning') && /shader|program|webgl|GL_INVALID|GL_OUT_OF|compile|link/i.test(t) && !/GPU stall|fallback to software|swiftshader|ReadPixels|extension not supported/i.test(t)) gl.push(t.replace(/\s+/g, ' ').slice(0, 240)); });
  // every console error (findings gate: zero errors in play, aaa-studio-standard 10.2), same software-GL noise filter
  const cerr = []; p.on('console', (m) => { const t = m.text(); if (m.type() === 'error' && !/favicon/.test((m.location() || {}).url || '') && !/GPU stall|fallback to software|swiftshader|ReadPixels|extension not supported/i.test(t)) cerr.push(t.replace(/\s+/g, ' ').slice(0, 200)); });
  const touch = (type, x, y, id = 1) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' || type === 'touchCancel' ? [] : [{ x, y, id, radiusX: 6, radiusY: 6, force: 1 }] });
  const A = {
    p, cdp, plan, errs, gl, cerr, dir, name: path.basename(dir),
    wait: (ms) => p.waitForTimeout(ms),
    ev: (fn, a) => p.evaluate(fn, a),
    tap: async (x, y) => { await touch('touchStart', x, y); await p.waitForTimeout(70); await touch('touchEnd', x, y); },
    down: (x, y) => touch('touchStart', x, y), move: (x, y) => touch('touchMove', x, y), up: (x, y) => touch('touchEnd', x, y),
    shot: (file) => p.screenshot({ path: file, type: 'jpeg', quality: 75, timeout: 60000 }).catch(() => null),
    close: async () => { await b.close(); srv.close(); },
  };
  await p.goto(`http://127.0.0.1:${srv.address().port}/index.html${plan.query || ''}`, { timeout: 120000 }); // plan.query: e.g. '?local' for a 2D game whose state hooks live behind its local flag
  await p.waitForFunction(() => window.__gates && (window.__gates.cam || window.__gates.c2d), null, { timeout: plan.bootTimeout || 90000 }).catch(() => errs.push('no perspective render seen'));
  await p.waitForTimeout(plan.bootMs || 4000);
  return A;
}

/** Runs the plan's start taps (title, play, FTUE skips) and waits for its ready expression. */
async function startFlow(A) {
  for (const [x, y, w] of A.plan.start || []) { await A.tap(x, y); await A.wait(w || 1200); }
  if (A.plan.ready) await A.p.waitForFunction(A.plan.ready, null, { timeout: 30000 }).catch(() => A.errs.push('ready expr never true'));
  if (A.plan.afterStart) { await A.ev(A.plan.afterStart); await A.wait(500); }
}

const outDir = (gate, name) => { const d = path.join(ROOT, 'production/qa/evidence/feel-gates', name); fs.mkdirSync(d, { recursive: true }); return d; };
module.exports = { open, startFlow, outDir, ROOT, HOST, loadPlan, serve };
