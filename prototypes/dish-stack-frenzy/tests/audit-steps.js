// PROTOTYPE - NOT FOR PRODUCTION
// Browser guard for the 5 Dec 2026 pre-release audit. Run (repo copy, dev hooks on):
//   node prototypes/dish-stack-frenzy/tests/audit-steps.js prototypes/dish-stack-frenzy [shotDir]
// 1 one WebGL context at boot; the cloud's software GL boots the low tier at DPR <= 1.25 on a DPR 2 screen.
// 2 #chip-n / #chip-w visible with 1-6 dishes in the stack, hidden with none and while the shift card is open.
// 3 lib.showGameParameters runs in play and in edit.
// 4 a sheet the player opens takes a tap at once; a sheet that opened by itself ignores presses for 0.3 s.
// 5 rumble stops on blur, reset and destroy.
// 6 BGM bgm_cozy_kitchen: no asset = silent; one looping track; music/sfx/master 1.0; track back to 0.65 after a
//   fanfare; two resets and a restart never stack two tracks; offline = no track, no console error.
const path = require('path');
const { open, startFlow } = require('../../../tools/gates/common');
const wav = (() => { const n = 22050 * 1.5, b = Buffer.alloc(44 + n * 2); b.write('RIFF', 0); b.writeUInt32LE(36 + n * 2, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(22050, 24); b.writeUInt32LE(44100, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n * 2, 40); for (let i = 0; i < n; i++) b.writeInt16LE(Math.round(Math.sin(i / 20) * 300), 44 + i * 2); return 'data:audio/wav;base64,' + b.toString('base64'); })();
const init = () => {
  // a strong CPU: the tier then rests on the GPU name alone (a <= 4 core host would hide a second context)
  Object.defineProperty(navigator, 'hardwareConcurrency', { get: () => 8 }); Object.defineProperty(navigator, 'deviceMemory', { get: () => 8 });
  window.__gl = 0; const gc = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function (k, ...a) { if (/webgl/i.test(String(k))) window.__gl++; return gc.call(this, k, ...a); };
  window.__bgm = []; const P = AudioBufferSourceNode.prototype, st = P.start, sp = P.stop;
  P.start = function (...a) { if (this.loop && this.buffer && this.buffer.duration > 1) window.__bgm.push(this); return st.apply(this, a); };
  P.stop = function (...a) { this.__stopped = true; return sp.apply(this, a); };
  window.__bgmLive = () => window.__bgm.filter((s) => !s.__stopped && s.context.state !== 'closed').length;
};
(async () => {
  const dir = process.argv[2] || 'prototypes/dish-stack-frenzy', shots = process.argv[3];
  const A = await open(dir, { dpr: 2, init }); let bad = 0; const ok = (c, m) => { console.log((c ? '  ok  ' : '  FAIL ') + m); if (!c) bad++; };
  const shot = (n) => (shots ? A.shot(path.join(shots, n + '.jpg')) : null);
  try {
    await startFlow(A); await A.wait(800);
    // ---- 1. one context, low tier capped
    const t = await A.ev(() => { const G = window.__game; return { gl: window.__gl, q: G.quality, cap: G.dprCap, pr: G.renderer.getPixelRatio(), buf: G.renderer.domElement.width * G.renderer.domElement.height, gpu: G.gpu }; });
    ok(t.gl === 1, 'one WebGL context at boot (' + t.gl + ')');
    ok(t.q === 'low' && t.cap <= 1.25 && t.pr <= 1.25 && t.buf <= 631800, `software GL boots low, DPR ${t.pr} (cap ${t.cap}), buffer ${t.buf} px [${String(t.gpu || '').slice(0, 40)}]`);
    // ---- 2. chips
    await A.ev(() => { const G = window.__game; if (G.ftue) G.endFtue(false); });
    await A.wait(300);
    const chip = () => A.ev(() => ({ n: document.getElementById('chip-n').hidden, w: document.getElementById('chip-w').hidden, len: window.__game.shift.stack.length, nt: document.getElementById('chip-n').textContent }));
    let c = await chip(); ok(c.len === 0 && c.n && c.w, 'chips hidden with an empty stack');
    let seen = 0, most = 0;
    for (let k = 0; k < 6; k++) {
      const did = await A.ev(() => { const G = window.__game, sh = G.shift; const type = sh.stack.length ? sh.stackType : null; const i = sh.slots.findIndex((d, j) => d && (!type || d.type === type) && (j < 12 || sh.trayOpen)); if (i < 0) return false; G.tapDish(i); return true; });
      if (!did) break; await A.wait(350); c = await chip();
      if (c.len > 0 && !c.n && !c.w) seen++; most = Math.max(most, c.len);
      if (k === 0) await shot('chips-1'); if (k === 3) await shot('chips-4');
    }
    ok(seen >= 1 && seen === Math.min(6, most) && most >= 1, `chips visible with 1-${most} dishes (${seen} checks)`);
    await shot('chips-stack');
    await A.ev(() => { const G = window.__game; G.wrapOpen = true; }); await A.wait(200); c = await chip();
    ok(c.n && c.w, 'chips hidden while the shift card is open');
    await A.ev(() => { const G = window.__game; G.wrapOpen = false; G.dropAll(); }); await A.wait(600); c = await chip();
    ok(c.len === 0 && c.n && c.w, 'chips hidden after the stack is dropped');
    // ---- 3. showGameParameters in play and edit
    const sp = await A.ev(async () => { let n = 0; const f = window.lib.showGameParameters; window.lib.showGameParameters = () => { n++; }; window.run('play'); window.run('edit'); window.run('play'); window.lib.showGameParameters = f; await new Promise((r) => setTimeout(r, 2500)); return n; });
    ok(sp === 3, 'showGameParameters called in play and edit (' + sp + ' of 3 runs)');
    await A.ev(() => { const G = window.__game; if (G.ftue) G.endFtue(false); }); await A.wait(500);
    // ---- 4. panel guard only for self-opening sheets
    const closeTap = async (auto) => {
      await A.ev((a) => window.__game.openModal('menu', a), auto); await A.wait(150); // the sheet has settled, still inside the 0.3 s guard
      const r = await A.ev(() => { const b = document.querySelector('#modal [data-a="close"]').getBoundingClientRect(); return { x: b.x + b.width / 2, y: b.y + b.height / 2 }; });
      await A.tap(r.x, r.y); await A.wait(120);
      const open = await A.ev(() => !!window.__game.modal); await A.wait(400); await A.ev(() => { if (window.__game.modal) window.__game.closeModal(); }); await A.wait(200);
      return open;
    };
    ok(!(await closeTap(false)), 'a sheet the player opened takes an immediate tap (Close)');
    ok(await closeTap(true), 'a sheet that opened by itself ignores a press in its first 0.3 s');
    // ---- 5. rumble stops
    const rm = await A.ev(async () => {
      const G = window.__game, log = []; window.lib.haptics = Object.assign(window.lib.haptics || {}, { start: () => log.push('start'), stop: () => log.push('stop'), play() {} });
      const out = {};
      G.rumble(true); window.dispatchEvent(new Event('blur')); out.blur = log.slice(); window.dispatchEvent(new Event('focus'));
      log.length = 0; G.rumble(true); G.openModal('menu'); out.modal = log.slice(); G.closeModal();
      log.length = 0; G.rumble(true); G.resetArmed = true; G.resetProgress(); out.reset = log.slice();
      await new Promise((r) => setTimeout(r, 1500));
      log.length = 0; G.rumble(true); G.destroy(); out.destroy = log.slice(); out.panelOpen = document.getElementById('app').classList.contains('panel-open');
      window.run('play'); await new Promise((r) => setTimeout(r, 2500));
      return out;
    });
    for (const k of ['blur', 'modal', 'reset', 'destroy']) ok(rm[k].join() === 'start,stop', 'rumble stops on ' + k + ' (' + rm[k].join() + ')');
    ok(!rm.panelOpen, 'destroy leaves no panel-open class');
    // ---- 6. BGM
    const b0 = await A.ev(() => { const a = window.__game.audio; return { asked: a.bgmAsked, src: !!a.bgmSrc }; });
    ok(b0.asked && !b0.src, 'no music asset: asked once after the first picture, silent, no error');
    await A.ev((u) => { window.lib.getAsset = (id) => (id === 'bgm_cozy_kitchen' ? { url: u, type: 'audio', loop: true } : null); }, wav);
    await A.tap(180, 120); await A.wait(300);
    await A.ev(() => { const a = window.__game.audio; a.bgmAsked = false; a.loadBgm(); }); await A.wait(1500);
    const b1 = await A.ev(() => { const a = window.__game.audio; return { live: window.__bgmLive(), loop: !!(a.bgmSrc && a.bgmSrc.loop), m: a.music.gain.value, s: a.sfx.gain.value, master: a.master.gain.value, bg: a.bgmGain.gain.value }; });
    ok(b1.live === 1 && b1.loop, 'BGM plays as one looping source (' + b1.live + ')');
    ok(b1.m === 1 && b1.s === 1 && b1.master === 1 && Math.abs(b1.bg - 0.65) < 0.01, `music/sfx/master 1.0, track 0.65 (${b1.m}/${b1.s}/${b1.master}, ${b1.bg})`);
    const duck = await A.ev(async () => { const a = window.__game.audio; a.fanfare(); await new Promise((r) => setTimeout(r, 500)); const low = a.bgmGain.gain.value; await new Promise((r) => setTimeout(r, 2600)); return { low, back: a.bgmGain.gain.value, m: a.music.gain.value }; });
    ok(duck.low < 0.4 && Math.abs(duck.back - 0.65) < 0.02 && duck.m === 1, `fanfare ducks the track (${duck.low.toFixed(2)}) and it returns to 0.65 (${duck.back.toFixed(3)}); music bus ${duck.m}`);
    const fv = await A.ev(async () => { const a = window.__game.audio; a.setFever(true); await new Promise((r) => setTimeout(r, 1500)); const on = a.bgmSrc.playbackRate.value; a.setFever(false); await new Promise((r) => setTimeout(r, 1500)); return { on, off: a.bgmSrc.playbackRate.value }; });
    ok(fv.on === 1 && fv.off === 1, `Fever keeps the track at 1.0 tempo and pitch (on ${fv.on}, off ${fv.off})`);
    // reset hygiene: one newShift, session leftovers gone
    const rs = await A.ev(async () => {
      const G = window.__game; G.pendingShare = 'best'; G.pendingSheet = 'kitchens'; G.metaSeen = new Set(['up']); G.toastQ.push({ msg: 'x', pri: 1, at: 0 }); G.lgoal = { done: false }; G.chefLine = 'hi'; G.cnt = { a: 1 };
      let n = 0; const ns = G.newShift; G.newShift = function (...a) { n++; return ns.apply(this, a); };
      G.resetArmed = true; G.resetProgress(); G.newShift = ns; await new Promise((r) => setTimeout(r, 300));
      return { n, ps: G.pendingShare, sh: G.pendingSheet, meta: G.metaSeen ? G.metaSeen.size : 0, q: G.toastQ.length, goal: G.lgoal, chef: G.chefLine, ftue: !!G.ftue };
    });
    ok(rs.n === 1 && rs.ps === null && rs.sh === null && rs.meta === 0 && rs.q === 0 && !rs.chef && rs.ftue, 'reset: one newShift, no leftover share/sheet/toasts/goal, tutorial on ' + JSON.stringify(rs));
    // a window blur with no focus back (Android WebView) must not leave the game "away" after the next press
    await A.ev(() => window.dispatchEvent(new Event('blur'))); await A.tap(180, 500); await A.wait(300);
    ok((await A.ev(() => window.__game.away)) === false, 'a press on the visible page clears a stuck away flag');
    for (let r = 0; r < 2; r++) { await A.ev(() => { const G = window.__game; G.resetArmed = true; G.resetProgress(); }); await A.wait(2500); await A.tap(180, 120); await A.wait(800); }
    await A.ev(async () => { window.run('play'); await new Promise((r) => setTimeout(r, 2500)); const a = window.__game.audio; a.unlock(); a.bgmAsked = false; a.loadBgm(); await new Promise((r) => setTimeout(r, 1500)); });
    const b2 = await A.ev(() => ({ live: window.__bgmLive(), total: window.__bgm.length }));
    ok(b2.live === 1, `after two resets and a restart one track plays (${b2.live} live of ${b2.total} started)`);
    await A.ev(async () => { window.lib.getAsset = () => ({ url: 'http://127.0.0.1:9/bgm.mp3', type: 'audio' }); const { SoundEngine } = await import('./dsf-audio.js'); const s = new SoundEngine(); s.unlock(); s.loadBgm(); window.__off = s; await new Promise((r) => setTimeout(r, 1500)); });
    const b3 = await A.ev(() => ({ src: !!window.__off.bgmSrc, el: !!window.__off.bgmEl }));
    ok(!b3.src && !b3.el, 'offline: no track, no fallback element');
    const cerr = A.cerr.filter((t) => !/Failed to load resource|net::ERR/i.test(t));
    ok(cerr.length === 0 && A.errs.length === 0, 'zero console errors and page errors ' + JSON.stringify(cerr.concat(A.errs).slice(0, 3)));
  } catch (e) { ok(false, 'ERR ' + String(e.message).slice(0, 300)); } finally { await A.close(); }
  console.log(bad ? `audit-steps: ${bad} failed` : 'audit-steps: all ok'); process.exitCode = bad ? 1 : 0;
})();
