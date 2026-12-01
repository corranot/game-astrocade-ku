// Meteor Gems touch steps: skip the cold open, walk by dragging, tap the sparkle, the album, then CONTINUE after a
// reload, all by touch, each after a finger whose lift never came.
module.exports = async (A) => {
  const boot = async () => { await A.until(() => window.__game && window.__game.S && document.querySelector('canvas'), null, 30000); await A.wait(1500); };
  await boot(); await A.shot('cold-open');
  await A.lostLift(180, 300);
  await A.tap(180, 420); await A.wait(800);
  A.check(await A.probe(() => window.__game.phase) === 'play', 'a tap skips the cold open after a lost lift');
  await A.shot('play');
  const hx = () => A.probe(() => window.__game.S.hero.x);
  const hit = await A.probe(() => { window.__game.pause(); const h = window.__game.until('glint', 40); for (let i = 0; i < 20; i++) window.__game.frame(1 / 60); return h; });
  const g = await A.probe(() => window.__game.glintScreen()); console.log('glint', hit, g);
  if (g) { const b = await A.probe(() => window.__game.S.pile); await A.tap(g[0], g[1]); const a = await A.probe(() => { for (let i = 0; i < 3; i++) window.__game.frame(1 / 60); window.__game.pause(false); return window.__game.S.pile; }); A.check(a > b, `a tap on the sparkle lands a Perfect Strike (pile ${b} -> ${a})`); await A.shot('perfect'); }
  else { A.check(false, 'a sparkle appears on the meteor'); await A.probe(() => window.__game.pause(false)); }
  const x0 = await hx(); const pts = [[150, 560]]; for (let i = 1; i <= 40; i++) pts.push([150 + Math.min(80, i * 16), 560]); await A.drag(pts, 25);
  const x1 = await hx(); A.check(x1 > x0 + 0.5, `a drag right walks the hero (${x0.toFixed(2)} -> ${x1.toFixed(2)})`);
  await A.shot('walk');
  await A.probe(() => { window.__game.pause(); window.__game.run(150); window.__game.pause(false); window.__game.saveNow(); });
  await A.tapEl('.albumB'); await A.wait(600);
  A.check(await A.probe(() => !document.querySelector('.album').hidden), 'the album button opens the album by touch');
  await A.shot('album');
  await A.tapEl('.album .close'); await A.wait(400);
  A.check(await A.probe(() => document.querySelector('.album').hidden), 'the album closes by touch');
  const saved = await A.probe(() => window.__store.state);
  await A.page.addInitScript((s) => { window.__seedSave = s; }, saved); await A.page.reload(); await boot();
  await A.until(() => !document.getElementById('menu').hidden, null, 8000); await A.shot('continue-card');
  await A.lostLift(180, 700);
  await A.tapEl('#cont'); await A.wait(800);
  A.check(await A.probe(() => window.__game.phase) === 'play', 'CONTINUE by touch after a lost lift');
  const y0 = await hx(); const q = [[200, 560]]; for (let i = 1; i <= 40; i++) q.push([200 - Math.min(80, i * 16), 560]); await A.drag(q, 25);
  A.check(await hx() < y0 - 0.5, 'the continued town walks by touch'); await A.shot('continued');
};
