// Voxel Wonderland: title -> play -> lost lifts on the stick and the look area -> walk, look, mine, jump, build mode, hotbar, home
const cnt = (A) => A.ev(() => [...document.querySelectorAll('.slot .cnt')].reduce((s, e) => s + (+e.textContent || 0), 0));
module.exports = async (A) => {
  await A.wait(6000); await A.shot('1-title');
  const play = await A.box('.play'); await A.tap(play.x, play.y); await A.wait(2500); await A.shot('2-play');
  A.log('touchUi', await A.ev(() => !document.querySelector('.touch').hidden));
  A.log('stuckStick', await A.stuck(60, 640, 9001)); A.log('stuckLook', await A.stuck(200, 330, 9002)); await A.wait(300);
  // walk: a new finger on the stick zone must move the stick
  await A.touch('touchStart', [[70, 650]]); for (let i = 1; i <= 8; i++) { await A.touch('touchMove', [[70, 650 - i * 10]]); await A.wait(60); }
  A.log('stickOn', await A.ev(() => document.querySelector('.stick').classList.contains('on')));
  A.log('stickLeft', await A.ev(() => document.querySelector('.stick').style.left)); await A.wait(800); await A.shot('3-walk-stick');
  await A.touch('touchEnd', []); await A.wait(300);
  // look: drag in the open sky area
  await A.drag([[230, 300], [200, 300], [170, 305], [140, 310], [120, 310]], 40); await A.wait(400); await A.shot('4-look-drag');
  // mine: tap the crosshair block several times (tap = one swing), then hold to mine
  const c0 = await cnt(A); A.log('blocksBefore', c0);
  await A.drag([[180, 330], [180, 380], [180, 430]], 40); await A.wait(300); // look down at the ground
  for (let i = 0; i < 6; i++) { await A.tap(180, 390); await A.wait(450); }
  await A.hold(180, 390, 2500); await A.wait(600); await A.shot('5-mine');
  A.log('blocksAfterMine', await cnt(A));
  const jump = await A.box('.b-jump'); await A.tap(jump.x, jump.y); await A.wait(250); await A.shot('6-jump');
  const mode = await A.box('.b-mode'); await A.tap(mode.x, mode.y); await A.wait(300); A.log('buildMode', await A.ev(() => document.querySelector('.b-mode').classList.contains('on')));
  await A.tap(180, 390); await A.wait(500); await A.shot('7-build-place'); A.log('blocksAfterPlace', await cnt(A));
  await A.tap(mode.x, mode.y); await A.wait(200);
  const slots = await A.ev(() => [...document.querySelectorAll('.slot')].map((e) => { const r = e.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }));
  if (slots[2]) { await A.tap(slots[2][0], slots[2][1]); await A.wait(200); A.log('slot3Selected', await A.ev(() => document.querySelectorAll('.slot')[2].classList.contains('sel'))); }
  await A.shot('8-hotbar');
  // second lost lift mid-play, then the stick again
  await A.stuck(70, 650, 9003); await A.touch('touchStart', [[80, 660]]); for (let i = 1; i <= 5; i++) { await A.touch('touchMove', [[80 + i * 10, 660]]); await A.wait(60); }
  A.log('stickOn2', await A.ev(() => document.querySelector('.stick').classList.contains('on'))); await A.touch('touchEnd', []);
  const home = await A.box('.b-home'); if (home) { await A.tap(home.x, home.y); await A.wait(1500); await A.shot('9-home'); A.log('titleBack', await A.ev(() => !!document.querySelector('.title:not(.gone)'))); }
};
