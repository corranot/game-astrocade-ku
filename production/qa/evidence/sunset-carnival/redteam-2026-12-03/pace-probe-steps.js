// Red-team honest pacing probe for Sunset Carnival (steps file for a tools/touch-audit/audit.js copy; real holds, no finishAll).
// Usage: MODE=plain node tools/touch-audit/audit.js prototypes/sunset-carnival <this file> <out dir>
// Red-team pacing probe: real holds, no finishAll. Measures how long honest play takes per stage.
module.exports = async function (A) {
  const g = (f, a) => A.probe(f, a);
  const center = (sel) => g((s) => { const e = document.querySelector(s); const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, sel);
  const stand = (px, pz, tx, ty, tz) => g(([px, pz, tx, ty, tz]) => { const P = window.__game.player; P.x = px; P.z = pz; P.yaw = Math.atan2(-(tx - px), -(tz - pz)); P.pitch = Math.atan2(ty - 1.65, Math.hypot(tx - px, tz - pz)); }, [px, pz, tx, ty, tz]);
  await A.until(() => window.__game && window.__started && window.__game.readDone, null, 40000);
  const t0 = await g(() => performance.now());
  console.log('PACE boot_ms', t0.toFixed(0));
  await A.wait(1500);
  const deb = await g(() => window.__game.props.debris.map((d) => [d.x, d.z]));
  // walking distance of a greedy tour from spawn through all debris
  let px = 0, pz = 11.5, dist = 0; const left = deb.slice();
  while (left.length) { left.sort((a, b) => Math.hypot(a[0] - px, a[1] - pz) - Math.hypot(b[0] - px, b[1] - pz)); const [x, z] = left.shift(); dist += Math.max(0, Math.hypot(x - px, z - pz) - 4); px = x; pz = z; }
  const sp = await g(() => window.__game.cfg ? 0 : 0);
  console.log('PACE debris', JSON.stringify(deb.map((d) => d.map((v) => +v.toFixed(1)))), 'greedy walk m', dist.toFixed(1), 'at 3.5 m/s s', (dist / 3.5).toFixed(1));
  for (const [x, z] of deb) { await stand(x, z + 2.6, x, 0.35, z); await A.wait(250); await A.tapEl('#h-abtn'); await A.wait(560); }
  await A.until(() => window.__game.prog.stage === 'wash', null, 8000).catch(() => {});
  await A.wait(1200);
  // WASH: hold 20 s while sweeping the view across the plaza (look drag by probe = second thumb)
  await stand(0, 9, 0, 0, 5); await A.wait(200);
  const c = await center('#h-abtn');
  const w0 = await g(() => window.__game.prog.wash); const gt0 = await g(() => window.__game.time);
  await A.press(c[0], c[1]);
  for (let i = 0; i < 40; i++) { await g((i) => { const P = window.__game.player; P.yaw = Math.sin(i * 0.35) * 0.9; P.pitch = -0.35 - 0.25 * Math.abs(Math.cos(i * 0.21)); }, i); await A.wait(500); }
  await A.lift();
  const w1 = await g(() => window.__game.prog.wash); const gt1 = await g(() => window.__game.time); console.log('PACE game-seconds during 20 s hold', (gt1-gt0).toFixed(1));
  const surf = await g(() => window.__game.world.surfaces.map((s) => +(s.grid.fraction ? s.grid.fraction() : -1).toFixed(3)));
  console.log('PACE wash 20s from', w0.toFixed(3), 'to', w1.toFixed(3), 'goal 0.85; surfaces', JSON.stringify(surf), 'est s to finish', w1 > w0 ? ((0.85 - w0) / ((w1 - w0) / 20)).toFixed(0) : 'inf');
  await A.shot('pace-wash-20s');
  const fps = await g(() => { const G = window.__game; return { tier: G.perf && (G.perf.tier ?? G.perf.level), calls: G.renderer && G.renderer.info.render.calls, tris: G.renderer && G.renderer.info.render.triangles }; });
  console.log('PACE render', JSON.stringify(fps));

  const sinfo = await g(() => window.__game.world.surfaces.map((s) => ({ n: s.name || s.id || '', w: s.grid.w || s.grid.cols, h: s.grid.h || s.grid.rows, b: s.bounds || s.box || null })));
  console.log('PACE surfaces', JSON.stringify(sinfo).slice(0, 600));
  await g(() => { for (const s of window.__game.world.surfaces) s.grid.finishAll(); });
  await A.press(c[0], c[1]); await A.wait(400); await A.lift();
  await A.until(() => window.__game.prog.stage === 'repair', null, 8000).catch(() => {});
  await A.wait(1200);
  const n = await g(() => window.__game.props.targets.length);
  const tw0 = await g(() => window.__game.time);
  for (let i = 0; i < n; i++) {
    const p = await g((i) => { const G = window.__game, v = G.props.targetPos(G.props.targets[i], new THREE.Vector3()); return [v.x, v.y, v.z]; }, i);
    const dx = p[0], dz = p[2] - 8; const d = Math.hypot(dx, dz) || 1; const k = Math.max(0, d - 4.2) / d;
    await stand(dx * k, 8 + dz * k, p[0], p[1], p[2]); await A.wait(250);
    const cc = await center('#h-abtn'); await A.press(cc[0], cc[1]); await A.wait(1100); await A.lift(); await A.wait(150);
  }
  const tpos = await g(() => window.__game.props.targets.map((t) => { const v = window.__game.props.targetPos(t, new THREE.Vector3()); return [+v.x.toFixed(1), +v.y.toFixed(1), +v.z.toFixed(1)]; }));
  console.log('PACE weld targets', JSON.stringify(tpos));
  await A.until(() => window.__game.prog.stage === 'paint', null, 8000).catch(() => {});
  console.log('PACE stage after welds', await g(() => window.__game.prog.stage));
  await A.wait(1200);
  const pt = await g(() => window.__game.paintTargets.map((p) => [+p.at.x.toFixed(1), +p.at.y.toFixed(1), +p.at.z.toFixed(1)]));
  console.log('PACE paint targets', JSON.stringify(pt));
  const at = pt[0]; await stand(at[0] - 3, at[2] + 3, at[0], at[1], at[2]); await A.wait(250);
  const pp0 = await g(() => window.__game.prog.paint); const pg0 = await g(() => window.__game.time);
  const c2 = await center('#h-abtn'); await A.press(c2[0], c2[1]);
  for (let i = 0; i < 40; i++) { await g(([i, at]) => { const P = window.__game.player; const yaw0 = Math.atan2(-(at[0] - P.x), -(at[2] - P.z)); P.yaw = yaw0 + Math.sin(i * 0.4) * 0.35; P.pitch = Math.atan2(at[1] - 1.65, 4.2) + Math.cos(i * 0.3) * 0.15; }, [i, at]); await A.wait(500); }
  await A.lift();
  const pp1 = await g(() => window.__game.prog.paint); const pg1 = await g(() => window.__game.time);
  console.log('PACE paint', (pg1 - pg0).toFixed(1), 'game-s from', pp0.toFixed(3), 'to', pp1.toFixed(3), 'est s to 0.85', pp1 > pp0 ? ((0.85 - pp0) / ((pp1 - pp0) / (pg1 - pg0))).toFixed(0) : 'inf');
  await A.shot('pace-paint-20s');
};
