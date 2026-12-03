#!/usr/bin/env node
// Smooth-FPS gate (Larisha, 3 Dec 2026; CLAUDE.md "Smooth on every device"). Proxy for a slow phone: Chrome's CPU
// slowed 4x (CDP Emulation.setCPUThrottlingRate) on software GL, a 3x-DPR 360x780 phone, real gameplay (the stick
// held in a slow circle when the plan has one). No game code is touched (tools/gates/common.js hooks rAF and the
// three.js renderer). Checks:
//  - main-thread time per frame (all rAF callbacks of one frame) at 4x CPU: p50 <= 10 ms and p95 <= 16.7 ms
//    (budget for 60 FPS on a phone CPU 4x slower than this host). Long tasks (> 50 ms) counted.
//  - DPR cap: renderer pixel ratio <= 2 on a 3x screen (kit target 1.5).
//  - adaptive quality: a tier drop seen at runtime (pixel ratio, shadow map, drawing-buffer size) under the slow
//    run, OR adaptive code in the game (frame-time monitor + tier switch). None = FAIL.
//  - no GL trouble: any shader/program compile error or WebGL warning on the console during the run = FAIL (a
//    quality tier whose shader fails drops scenery silently; Sunset Carnival low tier, 3 Dec 2026).
// Real-device FPS is NOT ASSESSED here (software GL frame rate is not a phone GPU); see memory real-gpu-fps-probe.
// Usage: node tools/perf-gate.js <gameDir> [seconds=12]
const path = require('path'), fs = require('fs');
const { open, startFlow, outDir } = require('./gates/common');
const P50 = 10, P95 = 16.7, DPR_MAX = 2;
const STATE = () => { const r = window.__gates.renderer; if (!r) return null; const c = r.getContext && r.getContext(); return { firstPr: window.__gates.firstPr, pr: r.getPixelRatio(), shadows: !!(r.shadowMap && r.shadowMap.enabled), buf: c ? c.drawingBufferWidth * c.drawingBufferHeight : 0 }; };
function adaptiveInCode(dir) {
  let src = ''; const walk = (d) => { for (const f of fs.readdirSync(d, { withFileTypes: true })) { if (/node_modules|vendor|tests?$|^\./.test(f.name)) continue; const p = path.join(d, f.name); if (f.isDirectory()) walk(p); else if (/\.m?js$|\.html$/.test(f.name) && fs.statSync(p).size < 3e6) src += fs.readFileSync(p, 'utf8'); } }; walk(dir);
  const frameTime = /(frameTime|frameMs|avgDt|fpsAvg|slowFrames|emaDt|dtAvg|\bfps\b|frame_?ms)/i.test(src), tierSwitch = /(AdaptiveQuality|setTier|quality\s*[=:]|tier\s*[=:]|downgrade|lowQuality|qualityLevel)/i.test(src);
  const dprCap = /setPixelRatio\(\s*Math\.min\(/.test(src) || /maxDpr|dprCap|MAX_DPR/i.test(src);
  return { frameTime, tierSwitch, dprCap, adaptive: frameTime && tierSwitch };
}
async function run(dir, secs = 12) {
  const A = await open(dir, { dpr: 3 }), out = outDir('perf', A.name), rep = { game: A.name, gate: 'perf-smooth', budget: { p50: P50, p95: P95, dprMax: DPR_MAX }, realDeviceFps: 'NOT ASSESSED' };
  try {
    await startFlow(A); await A.wait(1500);
    rep.code = adaptiveInCode(A.dir); rep.before = await A.ev(STATE);
    await A.cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
    await A.ev(() => { window.__gates.frames.length = 0; window.__gates.long = 0; });
    const st = A.plan.stick, R = A.plan.radius || 60, t0 = Date.now();
    if (st) { await A.down(st[0], st[1]); let k = 0; while (Date.now() - t0 < secs * 1000) { const th = k++ * 0.12; await A.move(st[0] + Math.cos(th) * R, st[1] + Math.sin(th) * R); await A.wait(100); } await A.up(st[0], st[1]); }
    else await A.wait(secs * 1000);
    const f = await A.ev(() => ({ ms: window.__gates.frames.map((x) => x.ms), ts: window.__gates.frames.map((x) => x.ts), long: window.__gates.long }));
    await A.cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
    rep.after = await A.ev(STATE); await A.shot(path.join(out, 'perf-play.jpg'));
    const s = f.ms.slice().sort((a, b) => a - b), q = (p) => +(s[Math.min(s.length - 1, Math.floor(s.length * p))] || 0).toFixed(1);
    rep.frames = s.length; rep.mainThreadMs = { p50: q(0.5), p95: q(0.95), max: q(1) }; rep.longTasks = f.long;
    rep.softwareGlFps = f.ts.length > 1 ? +((f.ts.length - 1) / ((f.ts[f.ts.length - 1] - f.ts[0]) / 1000)).toFixed(1) : 0;
    const drop = rep.before && rep.after && (rep.after.pr < rep.before.pr || (rep.before.shadows && !rep.after.shadows) || rep.after.buf < rep.before.buf);
    rep.runtimeDowngradeSeen = !!drop;
    const fails = [];
    if (!s.length) fails.push('no frames measured');
    rep.glErrors = [...new Set(A.gl)].slice(0, 5); if (A.gl.length) fails.push(`${A.gl.length} shader/program compile error(s) or WebGL warning(s) in the run (a tier that fails to compile drops what it draws): ${rep.glErrors[0]}`);
    if (rep.mainThreadMs.p50 > P50) fails.push(`main thread p50 ${rep.mainThreadMs.p50} ms > ${P50}`);
    if (rep.mainThreadMs.p95 > P95) fails.push(`main thread p95 ${rep.mainThreadMs.p95} ms > ${P95}`);
    const pr = Math.max(rep.before ? Math.max(rep.before.pr, rep.before.firstPr || 0) : 0, rep.after ? rep.after.pr : 0); if (pr > DPR_MAX) fails.push(`pixel ratio ${pr} on a 3x screen (cap <= ${DPR_MAX}, kit 1.5)`);
    if (!drop && !rep.code.adaptive) fails.push('no adaptive quality (no runtime tier drop, no frame-time monitor + tier switch in code)');
    rep.verdict = fails.length ? 'FAIL' : 'PASS'; rep.why = fails;
  } catch (e) { rep.verdict = 'NOT ASSESSED'; rep.why = ['harness: ' + String(e.message).slice(0, 200)]; }
  finally { rep.errors = [...new Set(A.errs.concat(await A.ev(() => window.__errs).catch(() => [])))].slice(0, 5); await A.close(); }
  return rep;
}
module.exports = { run };
if (require.main === module) run(process.argv[2], +(process.argv[3] || 12)).then((r) => { console.log(JSON.stringify(r, null, 1)); fs.writeFileSync(path.join(outDir('perf', r.game), 'perf.json'), JSON.stringify(r, null, 1)); });
