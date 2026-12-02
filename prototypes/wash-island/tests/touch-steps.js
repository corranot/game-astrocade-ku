// PROTOTYPE - NOT FOR PRODUCTION
// Real CDP touch audit steps for Wash Island at 360x780 (runs under MODE=plain, stuck, and held/STUCK=1).
module.exports = async function steps(A) {
  await A.until(() => window.__game && window.__started, null, 20000);
  await A.wait(500);
  await A.shot('start');

  // Inject lost finger lift before testing gameplay and HUD buttons.
  await A.lostLift(180, 440);
  await A.wait(480);

  // Drag right-upward to move hero toward Sunny Pup and wash mud off it.
  const x0 = await A.probe(() => window.__game.world.heroX);
  await A.drag([[160, 560], [185, 520], [210, 490], [215, 480], [215, 480], [215, 480], [215, 480], [215, 480], [215, 480], [215, 480]], 110);
  const x1 = await A.probe(() => window.__game.world.heroX);
  A.check(Math.abs(x1 - x0) > 0.25, 'drag moved hero (' + x0.toFixed(2) + ' -> ' + x1.toFixed(2) + ')');
  A.check(await A.probe(() => window.__game.hasInteracted), 'first touch marked interacted');
  await A.shot('wash-action');

  // Hold near Sunny Pup to verify pet rescue and Daily Gift or progress.
  await A.drag([[180, 560], [200, 535], [200, 535], [200, 535], [200, 535], [200, 535], [200, 535], [200, 535], [200, 535], [200, 535]], 120);
  await A.wait(300);
  // If Daily Gift modal appeared after rescue, claim it by real touch.
  const hasClaim = await A.probe(() => !!document.querySelector('#m-claim'));
  if (hasClaim) {
    await A.shot('daily-gift');
    await A.tapEl('#m-claim');
    await A.wait(250);
  }
  const hasModClose = await A.probe(() => !!document.querySelector('#m-close'));
  if (hasModClose) {
    await A.tapEl('#m-close');
    await A.wait(200);
  }

  // Verify every HUD button responds to real touch (even under STUCK=1 held finger).
  await A.tapEl('#btn-up');
  await A.wait(250);
  A.check(await A.probe(() => window.__game.activeModal === 'upgrades'), 'Upgrades button opens modal');
  await A.shot('upgrades-modal');
  await A.tapEl('#m-close');
  await A.wait(200);
  A.check(await A.probe(() => window.__game.activeModal === null), 'Close button dismisses modal');

  await A.tapEl('#btn-pets');
  await A.wait(250);
  A.check(await A.probe(() => window.__game.activeModal === 'pets'), 'Pets button opens modal');
  await A.shot('pets-modal');
  await A.tapEl('#m-close');
  await A.wait(200);

  // Sound toggle responds.
  const m0 = await A.probe(() => window.__game.state.muted);
  await A.tapEl('#btn-snd');
  await A.wait(200);
  const m1 = await A.probe(() => window.__game.state.muted);
  A.check(m1 !== m0, 'Sound button toggles mute');

  // Language switcher cycles en -> ar (RTL) cleanly.
  await A.tapEl('#btn-lang');
  await A.wait(250);
  const dirAr = await A.probe(() => document.getElementById('app').getAttribute('dir'));
  A.check(dirAr === 'rtl', 'Language button switches to Arabic RTL');
  await A.shot('arabic-rtl');

  // Switch back to en (6 more taps) or check FTUE skip button if still visible.
  const skipVis = await A.probe(() => !document.getElementById('ftue').hidden);
  if (skipVis) {
    await A.tapEl('#btn-skip');
    await A.wait(200);
    A.check(await A.probe(() => window.__game.state.ftueDone), 'Skip button finishes FTUE');
  }
  await A.shot('final-play');
};
