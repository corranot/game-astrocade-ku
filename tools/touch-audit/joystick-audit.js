// Touch audit for the tap-lock bug: a control that latches one finger id and ignores new fingers until that one
// lifts. The Astrocade Android app can swallow a lift, so such a control goes dead for the rest of the session.
// The game runs the way the host serves it (sandboxed srcdoc iframe, web lib), at the phone shape the owner tests
// on (360x780), driven only by real CDP touch events (touchstart/pointerdown with pointerType touch).
// Steps: start flow taps; then for each control (joystick, camera): one touch whose lift is swallowed inside the
// game (pointerup/pointercancel/touchend/touchcancel/lostpointercapture never reach it), then a fresh drag on the
// same control; then (type 2) a finger the browser keeps down while a new finger drags the same control. The drag is measured as the share of pixels changed between "before drag" and "mid drag" against
// an idle baseline of the same length; a dead control shows about the idle number. Then the extra flow taps.
// Usage: node tools/touch-audit/audit.js <game folder> <out dir> <plan.json>
// plan.json: { "bootMs": 20000, "holdAt": [x,y], "flowHeld": [...same as flow, default flow], "start": [[x,y,waitMs],...], "joy": [x,y,dx,dy], "cam": [x,y,dx,dy], "flow": [["label",x,y,waitMs],...] }
// (CSS px in the 360x780 view). Prints JSON observations, writes JPG shots per step into <out dir>.
const { execFileSync } = require('child_process');
const fs = require('fs'), path = require('path');
const { chromium } = require('playwright');

const [dirArg, outArg, planArg] = process.argv.slice(2);
const dir = path.resolve(dirArg), out = path.resolve(outArg), plan = JSON.parse(fs.readFileSync(planArg, 'utf8'));
fs.mkdirSync(out, { recursive: true });
const W = 360, H = 780;
const read = (f) => (fs.existsSync(path.join(dir, f)) ? fs.readFileSync(path.join(dir, f), 'utf8') : null);
const config = read('game_config.json') || '{}', assets = read('asset_map.json') || '{}';
const host = `<script>
window.__errs = []; addEventListener('error', (e) => __errs.push(String(e.message))); addEventListener('unhandledrejection', (e) => __errs.push('rejection: ' + (e.reason && e.reason.message || e.reason)));
// the lost lift: while __swallow is on, every end-of-touch event dies at window before the game sees it
window.__swallow = false;
// every click a button receives, by id/class, to prove taps on click-only buttons land (also with a held finger)
window.__clicks = []; addEventListener('click', (e) => { const b = e.target.closest && e.target.closest('button'); if (b) __clicks.push((window.__phase || '') + (b.id || b.className || b.tagName)); }, true);
for (const t of ['pointerup', 'pointercancel', 'touchend', 'touchcancel', 'lostpointercapture', 'mouseup'])
  addEventListener(t, (e) => { if (__swallow) { e.stopImmediatePropagation(); e.preventDefault && t !== 'lostpointercapture' && e.cancelable && e.preventDefault(); } }, true);
const assets = ${assets}, none = async () => ({});
const off = { supported: false, async start() { return 'unavailable'; }, stop() {} };
window.gameConfig = ${config};
window.lib = { showGameParameters() {}, log() {}, getUserGameState: none, deleteUserGameState: none, saveUserGameState: none,
  addPlayerScoreToLeaderboard: none, getTopNEntriesFromLeaderboard: async () => [], async share() {}, shouldUseTouchControls: () => true,
  isMobile: () => true, getAsset: (id) => assets[id], getAssetUrl: (id) => assets[id] && assets[id].url,
  haptics: { supported: false, play() {}, start() {}, stop() {} },
  motion: Object.assign({ tilt: { x: 0, y: 0, source: 'touch' }, rotationRate: { x: 0, y: 0, z: 0 }, recenter() {}, onShake: () => () => {}, onSample: () => () => {} }, off),
  camera: Object.assign({ video: null, stream: null, async snapshot() { return null; } }, off),
  mic: Object.assign({ level: 0, stream: null, onPeak: () => () => {}, onWord: () => () => {}, async wordSupport() { return 'unavailable'; } }, off) };
addEventListener('load', () => window.run && window.run('play'));
</script>`;
let page = read('index.html');
const tag = /<script(?: type="module")? src="\.\/game\.js"><\/script>/;
if (tag.test(page) && fs.statSync(path.join(dir, 'game.js')).size > 400) {
  const bundle = execFileSync('npx', ['--yes', 'esbuild@0.24.0', path.join(dir, 'game.js'), '--bundle', '--format=iife'], { encoding: 'utf8', maxBuffer: 64 << 20 });
  page = page.replace(tag, () => `<script>${bundle.replace(/<\/script/gi, '<\\/script')}</script>`);
}
page = page.replace(/<head>/i, (m) => m + host);
const outer = `<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"></head><body style="margin:0;overflow:hidden;background:#000"><iframe id="g" sandbox="allow-scripts allow-pointer-lock" allow="autoplay *" style="border:0;width:${W}px;height:${H}px" srcdoc="${page.replace(/&/g, '&amp;').replace(/"/g, '&quot;')}"></iframe></body></html>`;

(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const ctx = await b.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1, hasTouch: true, isMobile: true });
  const p = await ctx.newPage();
  const cdp = await ctx.newCDPSession(p);
  const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.setContent(outer);
  const f = p.frames().find((x) => x !== p.mainFrame());
  let n = 0; const shots = [];
  const shot = async (label) => { const file = path.join(out, `${String(++n).padStart(2, '0')}-${label}.jpg`); await p.screenshot({ path: file, type: 'jpeg', quality: 80, timeout: 60000 }); shots.push(path.basename(file)); };
  const png = () => p.screenshot({ timeout: 60000 });
  // held: touch points the browser still thinks are down (lost lift type 2); CDP takes the full list of live points
  // in every event, so they ride along and the new finger arrives as a second, non-primary pointer
  let held = [];
  const pt = (x, y, id) => ({ x, y, id, radiusX: 8, radiusY: 8, force: 1 });
  const touch = (type, x, y, id = 1) => cdp.send('Input.dispatchTouchEvent', type === 'touchEnd' && held.length
    ? { type: 'touchEnd', touchPoints: [pt(x, y, id)] } // touchEnd lists only the released finger: the held ones stay down
    : { type, touchPoints: type === 'touchEnd' || type === 'touchCancel' ? [] : [...held, pt(x, y, id)] });
  const tap = async (x, y) => { await touch('touchStart', x, y); await p.waitForTimeout(60); await touch('touchEnd', x, y); };
  const drag = async (x, y, dx, dy, holdMs, mid) => { // press, move out in steps, hold, (mid callback), release
    await touch('touchStart', x, y); for (let i = 1; i <= 8; i++) { await touch('touchMove', x + dx * i / 8, y + dy * i / 8); await p.waitForTimeout(25); }
    for (let t = 0; t < holdMs; t += 100) { await touch('touchMove', x + dx + (t / 100 % 2), y + dy); await p.waitForTimeout(100); }
    const r = mid ? await mid() : null; await touch('touchEnd', x + dx, y + dy); return r; };
  const diff = (a, c) => p.evaluate(async ([a64, c64]) => { // share of 90x195 cells whose colour moved by > 24
    const im = async (s) => createImageBitmap(await (await fetch('data:image/png;base64,' + s)).blob());
    const cols = 90, rows = 195, cv = new OffscreenCanvas(cols, rows), g = cv.getContext('2d', { willReadFrequently: true });
    g.drawImage(await im(a64), 0, 0, cols, rows); const A = g.getImageData(0, 0, cols, rows).data;
    g.drawImage(await im(c64), 0, 0, cols, rows); const C = g.getImageData(0, 0, cols, rows).data;
    let k = 0; for (let i = 0; i < A.length; i += 4) if (Math.abs(A[i] - C[i]) + Math.abs(A[i + 1] - C[i + 1]) + Math.abs(A[i + 2] - C[i + 2]) > 24) k++;
    return Math.round(k / (cols * rows) * 1000) / 1000; }, [a.toString('base64'), c.toString('base64')]);

  await p.waitForTimeout(plan.bootMs || 9000);
  await shot('boot');
  for (const [x, y, w] of plan.start || []) { await tap(x, y); await p.waitForTimeout(w || 1200); }
  await shot('playing');
  const res = { controls: {} };
  for (const k of ['joy', 'cam']) {
    if (!plan[k]) continue;
    const [x, y, dx, dy] = plan[k], hold = 1200;
    // idle baseline of the same length
    const i0 = await png(); await p.waitForTimeout(hold + 300); const i1 = await png();
    // control works before the lost lift? (sanity: the plan points at the real control)
    const f0 = await png(); const fresh = await drag(x, y, dx, dy, hold, async () => { const m = await png(); await shot(`${k}-fresh-drag`); return m; });
    await p.waitForTimeout(500);
    // the lost lift
    await f.evaluate(() => { window.__swallow = true; });
    await touch('touchStart', x, y, 7); await p.waitForTimeout(150); await touch('touchEnd', x, y, 7); // a still finger: a stuck control shows no motion
    await p.waitForTimeout(150); await f.evaluate(() => { window.__swallow = false; });
    await p.waitForTimeout(300);
    const s0 = await png(); const after = await drag(x, y, dx, dy, hold, async () => { const m = await png(); await shot(`${k}-after-lost-lift`); return m; });
    await p.waitForTimeout(600);
    // lost lift type 2: the browser itself keeps a finger down (no touchEnd ever), so every later finger is
    // isPrimary:false and the game still sees the old pointer as live; a fix must not depend on isPrimary
    await f.evaluate(() => { window.__ptr = []; window.__ups = 0; addEventListener('pointerdown', (e) => __ptr.push(e.isPrimary), true); addEventListener('pointerup', () => __ups++, true); });
    held = [pt(x, y, 9)]; await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: held });
    await p.waitForTimeout(700); // longer than a 0.4 s idle takeover window
    const h0 = await png(); const afterHeld = await drag(x, y, dx, dy, hold, async () => { const m = await png(); await shot(`${k}-with-held-finger`); return m; });
    const prim = await f.evaluate(() => __ptr.concat(['ups ' + __ups])); // the drag finger's lift must arrive (ups >= 1)
    held = []; await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    res.controls[k] = { idle: await diff(i0, i1), freshDrag: await diff(f0, fresh), afterLostLift: await diff(s0, after),
      withHeldFinger: await diff(h0, afterHeld), heldPointerdownIsPrimary: prim };
    await p.waitForTimeout(600);
  }
  for (const [label, x, y, w] of plan.flow || []) { await tap(x, y); await p.waitForTimeout(w || 1200); await shot(label); }
  // the same flow with a finger the browser keeps down: every tap is non-primary and gets no click from the browser,
  // so DOM buttons that only listen to click go dead unless the game handles it
  if (plan.flow && plan.flow.length) {
    const [hx, hy] = plan.holdAt || [180, 300];
    await f.evaluate(() => { window.__phase = 'held:'; });
    // test-only setup before the held flow, e.g. a hook the TEST COPY exposes to end a round (never shipped code)
    if (plan.preHeldEval) { await f.evaluate(plan.preHeldEval); await p.waitForTimeout(plan.preHeldWait || 2000); await shot('held-setup'); }
    held = [pt(hx, hy, 9)]; await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: held }); await p.waitForTimeout(500);
    for (const [label, x, y, w] of plan.flowHeld || plan.flow) { await tap(x, y); await p.waitForTimeout(w || 1200); await shot('held-' + label); }
    held = []; await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  }
  res.errors = [...new Set([...(await f.evaluate(() => window.__errs).catch(() => ['frame not reachable'])), ...errs])];
  res.clicks = await f.evaluate(() => window.__clicks).catch(() => null);
  res.shots = shots;
  console.log(JSON.stringify(res, null, 1));
  await b.close();
})();
