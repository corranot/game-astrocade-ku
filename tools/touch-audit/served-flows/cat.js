// NEKO ZOOMIES / Paws & Chaos: title -> FTUE -> lost lifts on the stick and the camera area -> move, turn, pounce taps, every button
const G = process.env.GAME; // neko | paws
const num = (A, id) => A.ev((id) => { const e = document.getElementById(id); return e ? e.textContent.trim() : null; }, id);
const stickState = (A) => A.ev(() => { const s = document.getElementById('stick'), b = document.getElementById('stickBase'), k = document.getElementById('knob'); return { held: s.classList.contains('held'), base: b.style.left + ',' + b.style.top, knob: k.style.transform }; });
module.exports = async (A) => {
  await A.wait(6000); await A.shot('1-title');
  const play = await A.box('#playBtn'); await A.tap(play.x, play.y); await A.wait(2000); await A.shot('2-play');
  A.log('stars0', await num(A, 'starN')); if (G === 'paws') A.log('fish0', await num(A, 'fishN'));
  // FTUE: Paws shows a paw button to pounce; NEKO asks for rug pounces (tap the world)
  if (G === 'paws') { const tp = await A.box('#tutorialPaw'); A.log('ftuePaw', !!tp); if (tp) { await A.shot('3-ftue'); for (let i = 0; i < 4; i++) { const t = await A.box('#tutorialPaw'); if (!t) break; await A.tap(t.x, t.y); await A.wait(1300); } } }
  else { await A.shot('3-ftue'); for (let i = 0; i < 3; i++) { await A.tap(180, 470); await A.wait(1300); } }
  await A.shot('4-after-ftue'); A.log('starsFtue', await num(A, 'starN'));
  const st = await A.box('#stick'); A.log('stickBox', st);
  A.log('stuckStick', await A.stuck(st.x - st.w / 4, st.y + st.h / 6, 9001)); A.log('stuckCam', await A.stuck(200, 300, 9002)); await A.wait(300);
  A.log('afterStuck', await stickState(A));
  // move: a new finger on the stick zone must take the stick
  const sx = st.x - st.w / 6, sy = st.y + st.h / 5;
  await A.touch('touchStart', [[sx, sy]]); for (let i = 1; i <= 10; i++) { await A.touch('touchMove', [[sx, sy - i * 6]]); await A.wait(80); }
  A.log('moveStick', await stickState(A)); await A.shot('5-move'); await A.wait(700); await A.touch('touchEnd', []);
  // turn the camera, then pounce taps around the room
  await A.drag([[250, 300], [220, 300], [190, 302], [160, 305], [130, 305]], 40); await A.wait(400); await A.shot('6-camera');
  for (const [x, y] of [[180, 420], [120, 380], [240, 400], [180, 330]]) { await A.tap(x, y); await A.wait(1100); }
  await A.shot('7-pounce-taps'); A.log('shareCard7', await A.ev(() => { const c = document.getElementById('shareCard'); return c ? !c.hidden : null; })); A.log('starsTaps', await num(A, 'starN'));
  for (const id of ['jumpBtn', G === 'paws' ? 'meowBtn' : 'swipeBtn']) { const bb = await A.box('#' + id); if (bb) { await A.tap(bb.x, bb.y); await A.wait(600); } }
  await A.shot('8-buttons');
  // a second lost lift mid-play, then move again
  await A.stuck(sx, sy, 9003); await A.touch('touchStart', [[sx + 10, sy]]); for (let i = 1; i <= 6; i++) { await A.touch('touchMove', [[sx + 10 + i * 8, sy]]); await A.wait(80); }
  A.log('moveStick2', await stickState(A)); await A.touch('touchEnd', []);
  const mute = await A.box('#muteBtn'); if (mute) { await A.tap(mute.x, mute.y); await A.wait(300); await A.tap(mute.x, mute.y); }
  if (G === 'neko') { const cam = await A.box('#camBtn'); if (cam) { await A.tap(cam.x, cam.y); await A.wait(500); } }
  if (G === 'paws') { const lb = await A.box('#langBtn'); if (lb) { await A.tap(lb.x, lb.y); await A.wait(500); await A.shot('9-lang'); A.log('langsOpen', await A.ev(() => !document.getElementById('langs').hidden)); await A.tap(180, 450); await A.wait(400); } }
  for (let i = 0; i < 6; i++) { await A.tap(150 + (i % 3) * 30, 380 + (i % 2) * 40); await A.wait(900); }
  await A.shot('10-end'); A.log('shareCard10', await A.ev(() => { const c = document.getElementById('shareCard'); return c ? !c.hidden : null; })); A.log('starsEnd', await num(A, 'starN')); if (G === 'paws') A.log('fishEnd', await num(A, 'fishN'));
};
