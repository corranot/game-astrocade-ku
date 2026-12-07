#!/usr/bin/env node
// Smooth-FPS gate, POTATO PHONE profile by default (Larisha, 4 Dec 2026: "acuan fps pake hp kentang aja", the FPS
// reference is a potato phone; CLAUDE.md "Potato phone is the FPS reference", .claude/rules/potato-perf.md).
// The old 4x-CPU profile passed Sunset Carnival while her real phone lagged and booted slowly, so it was too lenient.
// Potato = a low-end Android phone (Galaxy J2 / Android Go class): CPU 10x slower than this host (Lighthouse's
// recommended multiplier from a desktop-class host to "Low-End Mobile", range 5-20, [INFERRED]), an HD+ 720x1560
// screen (360x780 CSS at DPR 2) and Lighthouse "Slow 4G" (150 ms RTT, 1.6 Mbps down, 750 kbps up; the preset once
// labelled "Fast 3G" [INFERRED]). No game code is touched (tools/gates/common.js hooks rAF, three.js and WebGL).
// Phase 1, cold load (Astrocade-shaped: game.js bundled inline as the feed does, three.js from a local CDN copy, gzip):
//  - time to title (first contentful paint: a title or loading screen the player sees) <= 2000 ms; time to
//    interactive (first 3D frame, then the first 1 s with no frame > 50 ms of main-thread work and no gap > 100 ms)
//    <= 5000 ms. Both from navigation start; the first 3D frame is reported too.
// Phase 2, real play for 12 s (stick held in a slow circle when the plan has one) at 10x CPU:
//  - main-thread time per frame p50 <= 16.7 ms (60 FPS median on the potato) and p95 <= 25 ms (40 FPS floor, the
//    platform's Optimal band [SEEN: FEED_GAME_FPS Optimal 40+, playbook §0.1]); old 4x budgets scaled to 10x were
//    25 / 41.75 ms, so this is stricter, never looser.
//  - no hitch: zero frame gaps > 100 ms after the first 3 s of play.
//  - GPU proxy (software GL is not a phone GPU): draw calls p95 <= 150 and triangles p95 <= 200k per frame, and a
//    drawing buffer <= 360x780 at DPR 1.5 (631,800 px, kit maxDpr) by the end of the run (adaptive quality must get
//    there on a potato) [STUDIO RULE budgets from INFERRED low-end GPU guidance].
//  - adaptive quality seen or in code; zero shader/program compile errors or WebGL warnings.
// Noise guard: a fixed reference scene (tools/fixtures/perf-ref) runs before and after; a slow host gives
// NOT ASSESSED, never PASS. Real-device FPS stays NOT ASSESSED here (memory real-gpu-fps-probe).
// Usage: node tools/perf-gate.js <gameDir> [seconds=12]
const path = require('path'), fs = require('fs'), http = require('http'), zlib = require('zlib'), os = require('os');
const { execFileSync } = require('child_process'); const { chromium } = require('playwright');
const { open, startFlow, outDir, HOST, loadPlan } = require('./gates/common');
const POTATO = { name: 'potato', cpu: 10, dpr: 2, net: { latency: 150, down: 1.6e6, up: 750e3 } };
const B = { p50: 16.7, p95: 25, hitchMs: 100, calls: 150, tris: 200000, buf: Math.round(360 * 780 * 1.5 * 1.5), dprMax: 2, titleMs: 2000, ttiMs: 5000 };
const STATE = () => { const r = window.__gates.renderer, c2 = window.__gates.c2d; if (!r && c2) return { firstPr: window.__gates.firstPr, pr: +(c2.width / c2.clientWidth).toFixed(2), shadows: false, buf: c2.width * c2.height }; // a 2D canvas game: its backing store is the buffer
  if (!r) return null; const c = r.getContext && r.getContext(); return { firstPr: window.__gates.firstPr, pr: r.getPixelRatio(), shadows: !!(r.shadowMap && r.shadowMap.enabled), buf: c ? c.drawingBufferWidth * c.drawingBufferHeight : 0 }; };
// WebGL work per frame, counted at the draw calls (same counting as tools/astrocade-bundle-test.js)
const GL_INIT = `window.__gl = { calls: 0, tris: 0, frames: [] };
for (const C of [window.WebGLRenderingContext, window.WebGL2RenderingContext]) if (C) for (const [m, ci, ii] of [['drawArrays', 2, -1], ['drawElements', 1, -1], ['drawArraysInstanced', 2, 3], ['drawElementsInstanced', 1, 4]]) {
  const o = C.prototype[m]; if (!o) continue; C.prototype[m] = function (...a) { const n = a[ci], k = ii < 0 ? 1 : a[ii]; __gl.calls++; __gl.tris += (a[0] === 4 ? n / 3 : a[0] === 5 || a[0] === 6 ? Math.max(0, n - 2) : 0) * k; return o.apply(this, a); }; }
(function f() { if (__gl.calls) { __gl.frames.push([__gl.calls, __gl.tris]); if (__gl.frames.length > 4000) __gl.frames.splice(0, 1000); } __gl.calls = __gl.tris = 0; requestAnimationFrame(f); })();`;
const q = (arr, p) => { const s = arr.slice().sort((a, b) => a - b); return +(s[Math.min(s.length - 1, Math.floor(s.length * p))] || 0).toFixed(1); };
function adaptiveInCode(dir) {
  let src = ''; const walk = (d) => { for (const f of fs.readdirSync(d, { withFileTypes: true })) { if (/node_modules|vendor|tests?$|^\./.test(f.name)) continue; const p = path.join(d, f.name); if (f.isDirectory()) walk(p); else if (/\.m?js$|\.html$/.test(f.name) && fs.statSync(p).size < 3e6) src += fs.readFileSync(p, 'utf8'); } }; walk(dir);
  const frameTime = /(frameTime|frameMs|avgDt|fpsAvg|slowFrames|emaDt|dtAvg|\bfps\b|frame_?ms)/i.test(src), tierSwitch = /(AdaptiveQuality|setTier|quality\s*[=:]|tier\s*[=:]|downgrade|lowQuality|qualityLevel)/i.test(src);
  const dprCap = /setPixelRatio\(\s*Math\.min\(/.test(src) || /maxDpr|dprCap|MAX_DPR/i.test(src);
  return { frameTime, tierSwitch, dprCap, adaptive: frameTime && tierSwitch };
}
// Phase 1: cold load the way Astrocade serves it, on the potato CPU and network.
const CDN = 'https://cdnjs.cloudflare.com/', CACHE = path.join(os.tmpdir(), 'perf-gate-cdn');
function cdnFile(u) { const f = path.join(CACHE, u); if (!f.startsWith(CACHE)) return null; if (!fs.existsSync(f)) { fs.mkdirSync(path.dirname(f), { recursive: true }); try { execFileSync('curl', ['-sfo', f, CDN + u]); } catch (e) { return null; } } return f; }
async function coldLoad(dir, prof = POTATO) {
  dir = path.resolve(dir); const plan = loadPlan(dir), cfgF = path.join(dir, 'game_config.json');
  let page = fs.readFileSync(path.join(dir, 'index.html'), 'utf8'); const mod = /<script type="module" src="\.\/game\.js"><\/script>/;
  if (mod.test(page)) { const bundle = execFileSync('npx', ['--yes', 'esbuild@0.24.0', path.join(dir, 'game.js'), '--bundle', '--format=iife'], { encoding: 'utf8', maxBuffer: 64 << 20 }); page = page.replace(mod, () => '<script>' + bundle.replace(/<\/script/gi, '<\\/script') + '</script>'); }
  page = page.split(CDN).join('/__cdn/').replace(/<head[^>]*>/i, (m) => m + HOST(fs.existsSync(cfgF) ? fs.readFileSync(cfgF, 'utf8') : '{}', plan.save));
  const srv = http.createServer((req, res) => { let u = decodeURIComponent(req.url.split('?')[0]); if (u === '/') u = '/index.html';
    let f = u.startsWith('/__cdn/') ? cdnFile(u.slice(7)) : path.join(dir, u); if (!f || !f.startsWith(u.startsWith('/__cdn/') ? CACHE : dir) || (u !== '/index.html' && !fs.existsSync(f))) { res.writeHead(404); return res.end(); }
    let body = u === '/index.html' ? Buffer.from(page) : fs.readFileSync(f); if (u.startsWith('/__cdn/')) body = Buffer.from(String(body).split(CDN).join('/__cdn/'));
    res.writeHead(200, { 'content-type': /\.m?js$/.test(f) ? 'text/javascript' : f.endsWith('.json') ? 'application/json' : u === '/index.html' || f.endsWith('.html') ? 'text/html' : 'application/octet-stream', 'content-encoding': 'gzip' }); res.end(zlib.gzipSync(body)); });
  await new Promise((ok) => srv.listen(0, ok));
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const r = { kB: 0 };
  try {
    const ctx = await b.newContext({ viewport: { width: 360, height: 780 }, deviceScaleFactor: prof.dpr, isMobile: true, hasTouch: true }), p = await ctx.newPage(), c = await ctx.newCDPSession(p);
    await c.send('Network.enable'); await c.send('Network.emulateNetworkConditions', { offline: false, latency: prof.net.latency, downloadThroughput: prof.net.down / 8, uploadThroughput: prof.net.up / 8 });
    await c.send('Emulation.setCPUThrottlingRate', { rate: prof.cpu }); c.on('Network.loadingFinished', (e) => { r.kB += e.encodedDataLength / 1024; });
    await p.goto(`http://127.0.0.1:${srv.address().port}/index.html`, { waitUntil: 'commit', timeout: 60000 });
    await p.waitForFunction(() => window.__gates && window.__gates.firstAt, null, { timeout: 30000 }).catch(() => {});
    const get = () => p.evaluate(() => { const e = performance.getEntriesByName('first-contentful-paint')[0]; return { fcp: e ? e.startTime : null, first: window.__gates.firstAt || null, frames: window.__gates.frames.map((x) => [x.ts, x.ms]) }; });
    const tti = (t) => { const f = t.frames.filter((x) => x[0] >= t.first - 20); for (let i = 0; i < f.length; i++) { let ok = true, j = i; for (; j < f.length && f[j][0] - f[i][0] <= 1000; j++) if (f[j][1] > 50 || (j > i && f[j][0] - f[j - 1][0] > 100)) { ok = false; break; } if (ok && j < f.length) return Math.round(f[i][0]); } return null; };
    let t = await get(); for (let k = 0; k < 12 && t.first && !tti(t); k++) { await p.waitForTimeout(1000); t = await get(); }
    r.titleMs = t.fcp || t.first ? Math.round(Math.min(t.fcp || Infinity, t.first || Infinity)) : null; r.firstFrameMs = t.first ? Math.round(t.first) : null; r.ttiMs = t.first ? tti(t) : null;
  } finally { await b.close(); srv.close(); }
  r.kB = Math.round(r.kB); return r;
}
// Phase 2: real play on the potato CPU.
async function measure(dir, secs = 12, prof = POTATO) {
  const A = await open(dir, { dpr: prof.dpr, init: GL_INIT }), isRef = path.resolve(dir) === REF, out = isRef ? null : outDir('perf', A.name), rep = { game: A.name, gate: 'perf-smooth', profile: prof, budget: B, realDeviceFps: 'NOT ASSESSED' };
  try {
    await startFlow(A); await A.wait(1500);
    rep.code = adaptiveInCode(A.dir); rep.before = await A.ev(STATE);
    await A.cdp.send('Emulation.setCPUThrottlingRate', { rate: prof.cpu });
    await A.ev(() => { window.__gates.frames.length = 0; window.__gates.long = 0; window.__gl.frames.length = 0; });
    const st = A.plan.stick, R = A.plan.radius || 60, t0 = Date.now();
    if (st) { await A.down(st[0], st[1]); let k = 0; while (Date.now() - t0 < secs * 1000) { const th = k++ * 0.12; await A.move(st[0] + Math.cos(th) * R, st[1] + Math.sin(th) * R); await A.wait(100); } await A.up(st[0], st[1]); }
    else await A.wait(secs * 1000);
    const f = await A.ev(() => ({ ms: window.__gates.frames.map((x) => x.ms), ts: window.__gates.frames.map((x) => x.ts), long: window.__gates.long, gl: window.__gl.frames }));
    await A.cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
    rep.after = await A.ev(STATE); if (out) await A.shot(path.join(out, 'perf-play.jpg'));
    rep.frames = f.ms.length; rep.mainThreadMs = { p50: q(f.ms, 0.5), p95: q(f.ms, 0.95), max: q(f.ms, 1) }; rep.longTasks = f.long;
    rep.softwareGlFps = f.ts.length > 1 ? +((f.ts.length - 1) / ((f.ts[f.ts.length - 1] - f.ts[0]) / 1000)).toFixed(1) : 0;
    rep.hitches = f.ts.filter((t, i) => i && t - f.ts[0] > 3000 && t - f.ts[i - 1] > B.hitchMs).length;
    rep.gpu = { callsP95: q(f.gl.map((x) => x[0]), 0.95), trisP95: Math.round(q(f.gl.map((x) => x[1]), 0.95)), bufEnd: rep.after ? rep.after.buf : 0 };
    const drop = rep.before && rep.after && (rep.after.pr < rep.before.pr || (rep.before.shadows && !rep.after.shadows) || rep.after.buf < rep.before.buf);
    rep.runtimeDowngradeSeen = !!drop;
    const fails = [];
    if (!f.ms.length) fails.push('no frames measured');
    rep.glErrors = [...new Set(A.gl)].slice(0, 5); if (A.gl.length) fails.push(`${A.gl.length} shader/program compile error(s) or WebGL warning(s) in the run (a tier that fails to compile drops what it draws): ${rep.glErrors[0]}`);
    if (rep.mainThreadMs.p50 > B.p50) fails.push(`potato main thread p50 ${rep.mainThreadMs.p50} ms > ${B.p50}`);
    if (rep.mainThreadMs.p95 > B.p95) fails.push(`potato main thread p95 ${rep.mainThreadMs.p95} ms > ${B.p95}`);
    if (rep.hitches) fails.push(`${rep.hitches} hitch(es): frame gap > ${B.hitchMs} ms after the first 3 s`);
    if (rep.gpu.callsP95 > B.calls) fails.push(`draw calls p95 ${rep.gpu.callsP95} > ${B.calls}`);
    if (rep.gpu.trisP95 > B.tris) fails.push(`triangles p95 ${rep.gpu.trisP95} > ${B.tris}`);
    if (rep.gpu.bufEnd > B.buf) fails.push(`drawing buffer ${rep.gpu.bufEnd} px at the end > ${B.buf} (DPR 1.5 at 360x780)`);
    const pr = Math.max(rep.before ? Math.max(rep.before.pr, rep.before.firstPr || 0) : 0, rep.after ? rep.after.pr : 0); if (pr > B.dprMax) fails.push(`pixel ratio ${pr} (cap <= ${B.dprMax}, kit 1.5)`);
    if (!drop && !rep.code.adaptive) fails.push('no adaptive quality (no runtime tier drop, no frame-time monitor + tier switch in code)');
    rep.verdict = fails.length ? 'FAIL' : 'PASS'; rep.why = fails;
  } catch (e) { rep.verdict = 'NOT ASSESSED'; rep.why = ['harness: ' + String(e.message).slice(0, 200)]; }
  finally { rep.errors = [...new Set(A.errs.concat(await A.ev(() => window.__errs).catch(() => [])))].slice(0, 5); await A.close(); }
  return rep;
}
// Noise guard (lesson 220): the fixed reference (tools/fixtures/perf-ref, never edited) runs right before and after the
// game on the same profile. Healthy reference at potato 10x: p50 ~REF_P50 ms. If a reference run is over the budget, has
// a hitch, or is over REF_SLOW x its healthy p50, the play findings it could explain become NOT ASSESSED (never PASS).
// The same reference cold-loads once (healthy ~REF_TTI ms to interactive at potato); a slow one voids only load FAILs.
// A confirmed FAIL in either phase stands. Budgets unchanged.
const REF = path.join(__dirname, 'fixtures/perf-ref'), REF_P50 = 8, REF_SLOW = 1.5, REF_TTI = 2400;
async function run(dir, secs = 12) {
  const ref = async () => { try { const r = await measure(REF, secs); return r.mainThreadMs ? Object.assign({ hitches: r.hitches }, r.mainThreadMs) : null; } catch (e) { return null; } };
  const r0 = await ref(), rep = await measure(dir, secs), r1 = await ref(); rep.reference = { before: r0, after: r1, healthyP50: REF_P50 };
  const lref = await coldLoad(REF).catch(() => null); rep.loadReference = lref;
  try { rep.load = await coldLoad(dir); } catch (e) { rep.load = { error: String(e.message).slice(0, 200) }; }
  const lf = []; if (rep.load.error) lf.push('cold load did not run: ' + rep.load.error); else { if (!rep.load.titleMs || rep.load.titleMs > B.titleMs) lf.push(`potato cold load: title at ${rep.load.titleMs} ms > ${B.titleMs}`); if (!rep.load.ttiMs || rep.load.ttiMs > B.ttiMs) lf.push(`potato cold load: interactive at ${rep.load.ttiMs} ms > ${B.ttiMs}`); }
  // Each noise guard voids only the findings of its own phase: a noisy play reference never hides a load FAIL.
  const refs = [r0, r1].filter(Boolean), harness = rep.verdict === 'NOT ASSESSED';
  let play = harness ? [] : (rep.why || []), unsure = harness ? rep.why : [];
  if (refs.length < 2) { unsure = unsure.concat('play noise reference did not run'); if (play.length) unsure = unsure.concat(play.map((w) => 'unverified: ' + w)); play = []; }
  else { rep.reference.hostSlowdown = +(Math.max(...refs.map((m) => m.p50)) / REF_P50).toFixed(2);
    const over = refs.some((m) => m.p50 > B.p50 || m.p95 > B.p95), slow = refs.some((m) => m.p50 > REF_SLOW * REF_P50), refHitch = refs.some((m) => m.hitches);
    const drop = (w) => (over || slow) && /main thread|hitch/.test(w) || refHitch && /hitch/.test(w);
    const voided = play.filter(drop); if (voided.length || over) { unsure = unsure.concat(`host too noisy to judge play: reference p50 ${refs.map((m) => m.p50).join('/')} ms, p95 ${refs.map((m) => m.p95).join('/')} ms, hitches ${refs.map((m) => m.hitches).join('/')} (healthy ~${REF_P50}); re-run`).concat(voided.map((w) => 'unverified: ' + w)); play = play.filter((w) => !drop(w)); } }
  if (lf.length && !rep.load.error && (!lref || !lref.ttiMs || lref.ttiMs > REF_SLOW * REF_TTI)) { unsure = unsure.concat(`host too slow to judge load: reference interactive at ${lref && lref.ttiMs} ms (healthy ~${REF_TTI}); re-run`).concat(lf.map((w) => 'unverified: ' + w)); }
  else if (rep.load.error) unsure = unsure.concat(lf); else play = play.concat(lf);
  rep.verdictRaw = rep.verdict; rep.why = play.concat(unsure);
  rep.verdict = play.length ? 'FAIL' : unsure.length || harness ? 'NOT ASSESSED' : 'PASS';
  return rep;
}
module.exports = { run, measure, coldLoad, POTATO, BUDGET: B };
if (require.main === module) run(process.argv[2], +(process.argv[3] || 12)).then((r) => { console.log(JSON.stringify(r, null, 1)); fs.writeFileSync(path.join(outDir('perf', r.game), 'perf.json'), JSON.stringify(r, null, 1)); });
