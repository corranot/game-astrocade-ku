// Tiny Town Mayhem: title -> lost lifts on the stick and the camera area -> walk, look, tap the world, act, jump, tool, goals, pause
const st = (A) => A.ev(() => { const s = document.getElementById('stick'); return { on: s.classList.contains('on'), pos: s.style.left + ',' + s.style.top, knob: document.getElementById('knob').style.transform }; });
const taps = (A) => A.ev(() => (window.__taps || []).length);
module.exports = async (A) => {
  await A.wait(8000); await A.shot('1-title');
  await A.tap(180, 400); await A.wait(2500); await A.shot('2-play');
  const k = await A.ev(() => window.__stageK || 1), sb = await A.box('#stage'); A.log('stage', { k, sb });
  const P = (x, y) => [sb.x - sb.w / 2 + x * k, sb.y - sb.h / 2 + y * k]; // stage px (405 wide) -> page px
  A.log('stuckStick', await A.stuck(...P(80, 620), 9001)); A.log('stuckCam', await A.stuck(...P(250, 300), 9002)); await A.wait(300);
  A.log('afterStuck', await st(A)); A.log('taps0', await taps(A));
  const [sx, sy] = P(90, 600);
  await A.touch('touchStart', [[sx, sy]]); for (let i = 1; i <= 10; i++) { await A.touch('touchMove', [[sx, sy - i * 4]]); await A.wait(80); }
  A.log('walk', await st(A)); await A.shot('3-walk'); await A.wait(800); await A.touch('touchEnd', []);
  await A.drag([P(300, 300), P(270, 300), P(240, 302), P(210, 305)], 40); await A.wait(400); await A.shot('4-camera');
  for (const q of [P(200, 360), P(260, 420), P(150, 400)]) { await A.tap(q[0], q[1]); await A.wait(900); }
  A.log('tapsWorld', await taps(A)); await A.shot('5-world-taps');
  for (const id of ['bAct', 'bJump', 'bTool']) { const b = await A.box('#' + id); if (b) { await A.tap(b.x, b.y); await A.wait(700); } }
  await A.shot('6-buttons'); A.log('tapsBtns', await taps(A));
  const g = await A.box('#bGoals'); if (g) { await A.tap(g.x, g.y); await A.wait(900); await A.shot('7-goals'); await A.tap(g.x, g.y); await A.wait(400); }
  await A.stuck(sx, sy, 9003); await A.touch('touchStart', [[sx + 10, sy]]); for (let i = 1; i <= 6; i++) { await A.touch('touchMove', [[sx + 10 + i * 6, sy]]); await A.wait(80); }
  A.log('walk2', await st(A)); await A.touch('touchEnd', []);
  const p = await A.box('#bPause'); if (p) { await A.tap(p.x, p.y); await A.wait(800); await A.shot('8-pause'); const r = await A.box('#bResume'); if (r) { await A.tap(r.x, r.y); await A.wait(500); } }
  await A.shot('9-end'); A.log('tapsEnd', await taps(A));
};
