// PROTOTYPE - NOT FOR PRODUCTION
// Regression guard for the 5 Dec 2026 third-person camera / NPC / BGM round. Run:
//   node prototypes/kitty-winter-skate/tests/camera-npc-bgm.js prototypes/kitty-winter-skate
// 1 camera: behind the hero, pitch in bounds, arm >= minDist, lens never inside a solid, camera.up world up, no whip on a
//   180 degree bounce (yaw speed <= maxAutoYaw). 3 no #edge in the DOM, no coin toast or multiplier banner after a bank.
// 4 NPCs: 4 on the low tier, real states (ramp, rail, air), never inside a solid, 4 instanced meshes.
// 5 BGM: no asset or offline = silent with no error; a loop through bgmGain; two resets never stack two tracks; music,
//   effects and master gains stay 1.0. (Multi-touch stick + camera swipe lives in touch-steps.js, step 13b.)
const { open, startFlow } = require('../../../tools/gates/common');
// a 1.5 s quiet WAV as a data URL (no file to serve)
const wav = (() => { const n = 22050 * 1.5, b = Buffer.alloc(44 + n * 2); b.write('RIFF', 0); b.writeUInt32LE(36 + n * 2, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(22050, 24); b.writeUInt32LE(44100, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n * 2, 40); for (let i = 0; i < n; i++) b.writeInt16LE(Math.round(Math.sin(i / 20) * 300), 44 + i * 2); return 'data:audio/wav;base64,' + b.toString('base64'); })();
const init = () => { // count looping music sources that are playing in a live context
  window.__bgm = []; const P = AudioBufferSourceNode.prototype, st = P.start, sp = P.stop;
  P.start = function (...a) { if (this.loop && this.buffer && this.buffer.duration > 1) window.__bgm.push(this); return st.apply(this, a); };
  P.stop = function (...a) { this.__stopped = true; return sp.apply(this, a); };
  window.__bgmLive = () => window.__bgm.filter((s) => !s.__stopped && s.context.state !== 'closed').length;
};
(async () => {
  const A = await open(process.argv[2], { dpr: 1, init }); let bad = 0; const ok = (c, m) => { console.log((c ? '  ok  ' : '  FAIL ') + m); if (!c) bad++; };
  const cerr = []; A.p.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource|net::ERR|GPU stall|swiftshader|ReadPixels/i.test(m.text())) cerr.push(m.text().slice(0, 160)); });
  try {
    await startFlow(A); await A.wait(800);
    await A.ev(() => { const g = window.__game; if (!g.s.ftueDone) g.finishFtue(true); });
    // ---- 1. camera behind the hero while riding, bounds, never inside a solid
    const cam = await A.ev(async () => {
      const G = window.__game, C = G.cfg.camera, W = G.W, out = { behind: [], pitch: [], arm: [], inside: 0, up: true, maxYawRate: 0 };
      const inSolid = (c) => { for (const o of W.solids.c) { if ((o.zone && W.locked[o.zone]) || c.y > o.y1) continue; if (Math.hypot(c.x - o.x, c.z - o.z) < o.r) return true; } for (const o of W.solids.b) if (c.x > o.x0 && c.x < o.x1 && c.z > o.z0 && c.z < o.z1 && c.y < o.y1) return true; return false; };
      // ride: open snow, rail, halfpipe, roof (camera follows the heading); stand with the lens side against the chalet
      // (north, south, east walls) and the gear stand (the arm must pull in, tilt up, never enter the solid)
      const spots = [[-10, -22, 0, 0, 1], [8, -2, 0, 0, 1], [-14, 8, -1.57, 0, 1], [2, -30, 3.14, 4.2, 1], [-26, 0, 0, 0, 0], [-26, -12, 3.14, 0, 0], [-20, -6, 1.57, 0, 0], [-27, -17, 0.4, 0, 0]];
      out.armWall = 1e9;
      for (const [x, z, yaw, y, ride] of spots) {
        G.keys.w = !!ride;
        Object.assign(G.sk, { x, y, z, yaw, speed: ride ? 7 : 0, mode: 'GROUND', vy: 0, gx: 0, gz: 0, surf: null, trick: null }); G.camHomeNow(); G.camYaw = yaw;
        for (let i = 0; i < 70; i++) {
          if (!ride) Object.assign(G.sk, { x, y, z, yaw, speed: 0 });
          await new Promise((r) => requestAnimationFrame(r));
          const c = G.camera.position, piv = { x: G.sk.x, y: G.pivY, z: G.sk.z }, d = Math.hypot(c.x - piv.x, c.y - piv.y, c.z - piv.z);
          if (i > 40 && G.time > (G.camFlipT || -1) + 1.4) { out.arm.push(d); out.pitch.push(G.camPitch); if (ride) out.behind.push(Math.abs(Math.atan2(Math.sin(G.camYaw - G.sk.yaw), Math.cos(G.camYaw - G.sk.yaw)))); else out.armWall = Math.min(out.armWall, d); }
          if (inSolid(c)) out.inside++; if (G.camera.up.y !== 1) out.up = false;
        }
      }
      G.keys.w = false;
      // 180 degree bounce: the board turns round in one step; the camera may not whip
      Object.assign(G.sk, { x: -10, y: 0, z: -22, yaw: 0, speed: 9, mode: 'GROUND' }); G.camYaw = 0; G.camHome = false;
      for (let i = 0; i < 20; i++) await new Promise((r) => requestAnimationFrame(r));
      G.sk.yaw = Math.PI; G.sk.speed = 9; let last = G.camYaw, lt = performance.now();
      for (let i = 0; i < 90; i++) { G.sk.yaw = Math.PI; G.sk.speed = 9; G.sk.x = -10; G.sk.z = -22; await new Promise((r) => requestAnimationFrame(r)); const now = performance.now(), dt = Math.min(0.1, (now - lt) / 1000); lt = now; const dy = Math.abs(Math.atan2(Math.sin(G.camYaw - last), Math.cos(G.camYaw - last))); const gdt = G.dtFrame; if (gdt > 0.004) out.maxYawRate = Math.max(out.maxYawRate, dy / gdt); last = G.camYaw; }
      out.behind.sort((a, b) => a - b);
      return { behindMax: out.behind[Math.floor(out.behind.length * 0.9)], pMin: Math.min(...out.pitch), pMax: Math.max(...out.pitch), armMin: Math.min(...out.arm), armWall: out.armWall, inside: out.inside, up: out.up, maxYawRate: out.maxYawRate, lim: C.maxAutoYaw, minDist: C.minDist, pitchMin: C.pitchMin, pitchMax: C.pitchMax };
    });
    ok(cam.behindMax < 0.35, 'camera sits behind the hero while riding (p90 yaw gap ' + cam.behindMax.toFixed(2) + ' rad)');
    ok(cam.pMin >= cam.pitchMin - 1e-6 && cam.pMax <= cam.pitchMax + 1e-6, 'pitch stays in [' + cam.pitchMin + ', ' + cam.pitchMax + '] (' + cam.pMin.toFixed(2) + '-' + cam.pMax.toFixed(2) + ')');
    ok(cam.armMin >= cam.minDist - 0.05, 'camera arm never shorter than ' + cam.minDist + ' m (min ' + cam.armMin.toFixed(2) + ', against walls ' + cam.armWall.toFixed(2) + ')');
    ok(cam.inside === 0 && cam.up, 'lens never inside a solid (' + cam.inside + ' frames), camera.up stays world up');
    ok(cam.maxYawRate <= cam.lim + 0.05, '180 degree bounce: no whip (max ' + cam.maxYawRate.toFixed(2) + ' rad/s, limit ' + cam.lim + ')');
    // ---- 3. one indicator; no coin toast or multiplier banner in play
    const ui = await A.ev(async () => {
      const G = window.__game; G.onBanked(900, { tricks: 1, ids: ['kickflip'], rails: [], maxManual: 0, mult: 2 });
      for (let i = 0; i < 10; i++) await new Promise((r) => requestAnimationFrame(r));
      const toast = document.querySelector('#toast'), combo = document.querySelector('#combo');
      return { edge: !!document.querySelector('#edge,.edge'), spot: !!document.querySelector('.hint-spot'), toast: toast && !toast.hidden ? toast.textContent : '', combo: combo && !combo.hidden ? combo.textContent : '', tc: !!document.querySelector('#combo .tc'), chev: G.vfx.chev.count };
    });
    ok(!ui.edge && !ui.spot, 'no #edge arrow and no idle spot ring in the DOM');
    ok(!/×|\bx\d|coin/i.test(ui.toast + ui.combo) && !ui.tc, 'a bank shows no coin toast or multiplier banner (toast "' + ui.toast + '", combo "' + ui.combo + '")');
    // ---- 4. NPC riders
    const npc = await A.ev(async () => {
      const G = window.__game, gh = G.ghosts, W = G.W, seen = {}, start = performance.now(); let inside = 0, worst = '';
      while (performance.now() - start < 30000) {
        await new Promise((r) => setTimeout(r, 100));
        for (let i = 0; i < gh.n; i++) { const s = gh.st[i]; seen[s.ph] = (seen[s.ph] || 0) + 1; if (s.ph === 'RAIL' || s.ph === 'HOP') continue;
          for (const o of W.solids.c) { if ((o.zone && W.locked[o.zone]) || s.y >= o.y1 - 0.25) continue; const d = Math.hypot(s.x - o.x, s.z - o.z); if (d < o.r + 0.3) { inside++; worst = 'c' + o.x + ',' + o.z; } }
          for (const o of W.solids.b) if (s.y < o.y1 - 0.25 && s.x > o.x0 + 0.15 && s.x < o.x1 - 0.15 && s.z > o.z0 + 0.15 && s.z < o.z1 - 0.15) { inside++; worst = 'b' + o.x0 + ',' + o.z0; } }
      }
      return { q: G.quality, n: gh.n, meshes: gh.meshes.length, counts: gh.meshes.map((m) => m.count), seen, inside, worst, shadows: gh.meshes.some((m) => m.castShadow) };
    });
    ok(npc.q !== 'low' || npc.n === 4, 'low tier runs 4 NPC riders (' + npc.q + ', ' + npc.n + ')');
    ok(npc.meshes === 4 && npc.counts.every((c) => c === npc.n) && !npc.shadows, 'NPCs draw in 4 instanced meshes, no shadow cast off the high tier');
    ok(['GO', 'AIR', 'RAIL'].every((k) => npc.seen[k] > 0) && (npc.seen.RAMP > 0 || npc.seen.HOP > 0), 'NPC states run: ' + JSON.stringify(npc.seen));
    ok(npc.inside === 0, 'NPCs never inside a solid (' + npc.inside + ' samples' + (npc.worst ? ', ' + npc.worst : '') + ')');
    // ---- 5. BGM: missing asset = silent; a looped track; two resets never stack; buses at 1.0
    const b0 = await A.ev(() => { const a = window.__game.audio; return { asked: a.bgmAsked, src: !!a.bgmSrc }; });
    ok(b0.asked && !b0.src, 'no music asset: the game asked once and stays silent with no error');
    await A.ev((u) => { window.lib.getAsset = (id) => (id === 'bgm_snow_park' ? { url: u, type: 'audio', loop: true } : null); }, wav);
    await A.tap(300, 300); await A.wait(300); // a gesture unlocks the audio context
    await A.ev(() => { const a = window.__game.audio; a.bgmAsked = false; a.loadBgm(); });
    await A.wait(1500);
    const b1 = await A.ev(() => { const a = window.__game.audio; return { live: window.__bgmLive(), loop: !!(a.bgmSrc && a.bgmSrc.loop), m: a.music.gain.value, s: a.sfx.gain.value, master: a.master.gain.value, bg: a.bgmGain.gain.value }; });
    ok(b1.live === 1 && b1.loop, 'BGM plays as one looping source (' + b1.live + ')');
    ok(b1.m === 1 && b1.s === 1 && b1.master === 1, 'music, effects and master gains are 1.0 (' + b1.m + '/' + b1.s + '/' + b1.master + ', track ' + b1.bg + ')');
    for (let r = 0; r < 2; r++) {
      await A.ev(() => window.__game.resetProgress()); await A.wait(4500);
      await A.tap(300, 300); await A.wait(2500);
    }
    const b2 = await A.ev(() => ({ live: window.__bgmLive(), total: window.__bgm.length, hud: getComputedStyle(document.querySelector('.top-bar')).opacity }));
    ok(b2.live <= 1, 'after two resets at most one music track plays (' + b2.live + ' live of ' + b2.total + ' started)');
    // offline: the asset URL cannot be reached
    await A.ev(() => { window.lib.getAsset = () => ({ url: 'http://127.0.0.1:9/bgm.mp3', type: 'audio' }); const a = window.__game.audio; a.dispose(); });
    await A.ev(async () => { const { SoundEngine } = await import('./kws-audio.js'); const s = new SoundEngine(); s.unlock(); s.loadBgm(); window.__off = s; await new Promise((r) => setTimeout(r, 1500)); });
    const b3 = await A.ev(() => ({ src: !!window.__off.bgmSrc, el: !!window.__off.bgmEl }));
    ok(!b3.src && !b3.el, 'offline: no track, no fallback element');
    ok(cerr.length === 0 && A.errs.length === 0, 'zero console errors and page errors ' + JSON.stringify(cerr.concat(A.errs).slice(0, 3)));
  } catch (e) { ok(false, 'ERR ' + e.message.slice(0, 300)); } finally { await A.close(); }
  console.log(bad ? `camera-npc-bgm: ${bad} failed` : 'camera-npc-bgm: all ok'); process.exitCode = bad ? 1 : 0;
})();
