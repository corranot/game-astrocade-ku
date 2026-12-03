// Reel & Hatch joystick and frame-time audit (run through reel-and-hatch.sh with STEPS=reel-and-hatch-stick.js).
// 1:1 check: for 8 stick angles under 3 camera yaws, a real touch drag on the stick must move the hero in exactly the
// screen direction of the drag, as seen through the camera (on-screen velocity and path angle error under 3 degrees),
// with no curve while turning. Frame time: rAF intervals while walking, normal and with 4x CPU throttling.
module.exports = async (A) => {
  const G = (f, a) => A.probe(f, a);
  await A.until(() => typeof window.__rh === 'function' && document.getElementById('tap') && document.getElementById('tap').offsetWidth > 0, null, 90000);
  await G(() => window.__rh()); await A.wait(1500); await A.tapEl('#tap');
  await A.until(() => !window.__RH.intro.TOUR.on, null, 10000).catch(() => {}); await A.wait(1500);
  const vh = A.page.viewportSize().height; const SX = 90, SY = vh - 90, R = 46;
  const home = () => G(() => { const { play: { PLAYER } } = window.__RH; PLAYER.pos.x = -27; PLAYER.pos.z = 62; PLAYER.vx = PLAYER.vz = 0; const R = window.__RH; R.core.S.dreamSeen = true; if (R.dream.DREAM.on) R.dream.DREAM.on = false; });
  const deg = (r) => r * 180 / Math.PI; const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
  let worst = 0; const rows = [];
  for (const camYaw of [0, 0.9, -2.2]) {
    for (let i = 0; i < 8; i++) {
      const th = i * Math.PI / 4; await home(); await G((y) => { window.__RH.play.CAM.yaw = y; }, camYaw); await A.wait(150);
      await A.press(SX, SY); for (let k = 1; k <= 4; k++) { await A.moveTo(SX + Math.sin(th) * R * k / 4, SY - Math.cos(th) * R * k / 4); await A.wait(30); }
      await A.wait(250); const p0 = await G(() => { const P = window.__RH.play.PLAYER; return [P.pos.x, P.pos.z]; });
      for (let k = 0; k < 4; k++) { await A.moveTo(SX + Math.sin(th) * R + (k % 2), SY - Math.cos(th) * R); await A.wait(80); }
      // on-screen angles (y down) of the hero's velocity and of its path, projected at its feet through the live camera,
      // against the thumb's own screen angle: what the player sees, perspective included
      const r = await G((p0) => { const { play: { PLAYER: P, CAM } } = window.__RH, c = CAM.cam, V = c.position.constructor, y = P.pos.y;
        const pr = (x, z) => { const v = new V(x, y, z).project(c); return [v.x * c.aspect, -v.y]; }, ang = (a, b) => Math.atan2(b[1] - a[1], b[0] - a[0]);
        const L = Math.hypot(P.vx, P.vz) || 1, k = 0.05 / L, h = pr(P.pos.x, P.pos.z);
        return { scrV: ang(h, pr(P.pos.x + P.vx * k, P.pos.z + P.vz * k)), scrP: ang(pr(p0[0], p0[1]), h), x: P.pos.x, z: P.pos.z }; }, p0);
      await A.lift(); await A.wait(200);
      const want = Math.atan2(-Math.cos(th), Math.sin(th)), ev = Math.abs(deg(wrap(r.scrV - want))), ep = Math.abs(deg(wrap(r.scrP - want)));
      const moved = Math.hypot(r.x - p0[0], r.z - p0[1]); worst = Math.max(worst, ev, ep);
      rows.push(`cam ${camYaw} ang ${i * 45}: vel ${ev.toFixed(2)} deg, path ${ep.toFixed(2)} deg, moved ${moved.toFixed(2)} m`);
      A.check(moved > 0.3 && ev < 3 && ep < 3, `stick ${i * 45} deg at camera ${camYaw}: hero goes 1:1 (vel err ${ev.toFixed(2)}, path err ${ep.toFixed(2)}, moved ${moved.toFixed(2)} m)`);
    }
  }
  console.log('  STICK worst error ' + worst.toFixed(2) + ' deg\n  ' + rows.join('\n  '));
  // a sharp 180 turn while running: the hero reverses on the spot direction, no wide arc
  await home(); await G(() => { window.__RH.play.CAM.yaw = 0; });
  await A.press(SX, SY); await A.moveTo(SX, SY - R); await A.wait(500); await A.moveTo(SX, SY + R); await A.wait(60);
  const rev = await G(() => { const P = window.__RH.play.PLAYER; return { vx: P.vx, vz: P.vz }; }); await A.lift();
  const revErr = deg(Math.abs(Math.atan2(rev.vx, Math.abs(rev.vz)))); A.check(rev.vz > 0.5 && revErr < 3, `a 180 degree flip runs straight back, no sideways arc (vx ${rev.vx.toFixed(3)}, vz ${rev.vz.toFixed(2)}, ${revErr.toFixed(2)} deg)`);
  // frame time while walking: normal, then 4x CPU throttle
  // main-thread cost of the game's own frame callback (update + render submit), timed by wrapping requestAnimationFrame;
  // headless SwiftShader rasterises on the CPU, so the raw frame interval says little about a phone GPU
  await G(() => { if (window.__cbT) return; window.__cbT = []; const raf = window.requestAnimationFrame.bind(window); window.requestAnimationFrame = (cb) => raf((t) => { const a = performance.now(); cb(t); window.__cbT.push(performance.now() - a); }); });
  const frames = async (ms) => { await A.press(SX, SY); await A.moveTo(SX + R * 0.7, SY - R * 0.7); await G(() => { window.__cbT.length = 0; });
    await A.wait(ms); const r = await G(() => window.__cbT.slice());
    await A.lift(); r.sort((a, b) => a - b); const q = (p) => r[Math.min(r.length - 1, Math.floor(r.length * p))]; return { n: r.length, p50: q(0.5), p95: q(0.95), fps: 1000 / q(0.5) }; };
  const cdp = await A.page.context().newCDPSession(A.page);
  await home(); const n1 = await frames(4000);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 }); await home(); const n4 = await frames(4000); await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
  const tier = await G(() => { try { return JSON.stringify(window.__RH.play.W && window.__RH.play.W.tier || null); } catch (e) { return null; } });
  console.log(`  FRAME CPU (game callback) normal p50 ${n1.p50.toFixed(1)} ms p95 ${n1.p95.toFixed(1)} ms (${n1.fps.toFixed(0)} fps, ${n1.n} frames); 4x CPU p50 ${n4.p50.toFixed(1)} ms p95 ${n4.p95.toFixed(1)} ms (${n4.fps.toFixed(0)} fps); tier ${tier}`);
  await A.shot('stick-end');
  // the tutorial spotlight and its SKIP TUTORIAL pill: visible while the tutorial runs; one tap ends hand + spotlight for good
  await G(() => { const { core: { S }, play: { PLAYER } } = window.__RH; PLAYER.pos.x = 0; PLAYER.pos.z = 59; }); await A.wait(1500);
  const sp0 = await G(() => ({ tut: window.__RH.core.S.tut, spot: +getComputedStyle(document.getElementById('spot')).opacity, skip: !!document.getElementById('tutSkip').offsetWidth }));
  A.check(sp0.tut < 7 && sp0.skip, `SKIP TUTORIAL shows while the tutorial runs (step ${sp0.tut}, spotlight ${sp0.spot.toFixed(2)})`); await A.shot('spotlight');
  const sk = await G(() => { const r = document.getElementById('tutSkip').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; });
  await A.tap(sk[0], sk[1]); await A.wait(900);
  const sp1 = await G(() => ({ bit: (window.__RH.core.S.coach & 128) !== 0, spot: +getComputedStyle(document.getElementById('spot')).opacity, skip: !!document.getElementById('tutSkip').offsetWidth, coach: document.getElementById('coach').className, hint: document.getElementById('hintTx').textContent }));
  A.check(sp1.bit && !sp1.skip && sp1.spot < 0.05 && !/on/.test(sp1.coach), `SKIP TUTORIAL ends spotlight and hand for good (saved ${sp1.bit}, spotlight ${sp1.spot.toFixed(2)}, coach '${sp1.coach}')`);
  A.check(!!sp1.hint, `guidance stays on after skipping (hint '${sp1.hint}')`); await A.shot('after-skip');
};
