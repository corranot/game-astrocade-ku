// Toy City Stomp touch steps: walk by dragging, smash, the skill button, the result card and Again, all by touch.
module.exports = async (A) => {
  await A.until(() => window.__game && window.__game.S && document.querySelector('canvas'), null, 30000); await A.wait(2500);
  await A.shot('start');
  await A.lostLift(180, 470);
  const pos = () => A.probe(() => ({ x: window.__game.S.x, z: window.__game.S.z, pts: window.__game.S.points, t: window.__game.S.time, touched: window.__game.S.touched }));
  const p0 = await pos();
  const walk = async (dx, dy, steps = 30) => { const pts = [[180, 520]]; for (let i = 1; i <= steps; i++) pts.push([180 + dx * Math.min(1, i / 6), 520 + dy * Math.min(1, i / 6)]); await A.drag(pts, 33); };
  await walk(0, -80); const p1 = await pos();
  A.check(Math.hypot(p1.x - p0.x, p1.z - p0.z) > 0.5, `a drag walks the monster after a lost lift (moved ${Math.hypot(p1.x - p0.x, p1.z - p0.z).toFixed(1)})`);
  await A.shot('walk');
  for (let i = 0; i < 10; i++) await walk([60, -60, 0, 70, -70][i % 5], [-70, -40, 80, 30, 20][i % 5], 24);
  const p2 = await pos(); A.check(p2.pts > p0.pts, `walking into the city smashes it (points ${p0.pts} -> ${p2.pts})`);
  await A.shot('smash');
  await A.tap(300, 400); await A.wait(400); const p3 = await pos(); A.check(p3.t > p2.t, 'a tap keeps the round running');
  const skill = await A.probe(() => { const e = document.getElementById('skill'); return e && !e.hidden && e.getBoundingClientRect().width > 0; });
  if (skill) { const cd0 = await A.probe(() => window.__game.S.skillCd); await A.tapEl('#skill'); await A.wait(300); const cd1 = await A.probe(() => window.__game.S.skillCd); A.check(cd1 > cd0, 'the skill button fires by touch'); await A.shot('skill'); }
  await A.probe(() => window.__game.finish()); await A.until(() => !document.getElementById('result').hidden, null, 15000); await A.wait(1500);
  await A.shot('result');
  await A.tapEl('#again'); await A.wait(2500);
  const r = await A.probe(() => ({ hidden: document.getElementById('result').hidden, fin: window.__game.S.finished }));
  A.check(r.hidden && !r.fin, 'Again starts a new round by touch');
  const q0 = await pos(); await walk(70, -50); const q1 = await pos();
  A.check(Math.hypot(q1.x - q0.x, q1.z - q0.z) > 0.5, 'the new round walks by touch');
  await A.shot('next-round');
};
