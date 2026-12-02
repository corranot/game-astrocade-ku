// PROTOTYPE - NOT FOR PRODUCTION
// Real CDP touch audit steps for Wash Island M2 at 360x780 (runs under MODE=plain and MODE=held/STUCK=1).
module.exports = async function steps(A) {
  await A.until(() => window.__game && window.__started, null, 20000);
  await A.wait(550);
  await A.shot('start');

  // Verify deferred Biomes 2-3 finished building cleanly after frame 1 (all 8 zones + 24 pets live).
  const counts = await A.probe(() => ({
    zones: Object.keys(window.__game.world.zones).length,
    pets: window.__game.world.pets.length
  }));
  A.check(counts.zones === 8, 'all 8 zones built (' + counts.zones + ')');
  A.check(counts.pets === 24, 'all 24 island pets built (' + counts.pets + ')');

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

  // Hold near Sunny Pup to finish rescuing it and confirm FTUE text transitions to fountain washing.
  await A.drag([[180, 560], [200, 535], [200, 535], [200, 535], [200, 535], [200, 535], [200, 535], [200, 535], [200, 535], [200, 535]], 120);
  await A.until(() => window.__game.state.pets.golden_pup.rescued, null, 8000);
  const pupRescued = await A.probe(() => window.__game.state.pets.golden_pup.rescued);
  A.check(pupRescued === true, 'Sunny Pup rescued by real spray');

  // Verify Weekly Shine Leaderboard modal + lib.share (strictly no image param!).
  await A.tapEl('#btn-rank');
  await A.wait(260);
  A.check(await A.probe(() => window.__game.activeModal === 'board'), 'Rank button opens Weekly Shine modal');
  await A.shot('board-modal');
  await A.tapEl('#m-share');
  await A.wait(200);
  const sharePayload = await A.probe(() => (window.__shares && window.__shares[window.__shares.length - 1]) || null);
  A.check(Boolean(sharePayload && sharePayload.title && sharePayload.text && !('image' in sharePayload)), 'Share fires lib.share without image param');
  await A.tapEl('#m-close');
  await A.wait(200);

  // Verify Upgrades modal + live touch close.
  await A.tapEl('#btn-up');
  await A.wait(250);
  A.check(await A.probe(() => window.__game.activeModal === 'upgrades'), 'Upgrades button opens modal');
  await A.shot('upgrades-modal');
  await A.tapEl('#m-close');
  await A.wait(200);
  A.check(await A.probe(() => window.__game.activeModal === null), 'Close button dismisses modal');

  // Verify 24-pet Island Album modal (with 8 Daily Rare Visitors).
  await A.tapEl('#btn-pets');
  await A.wait(250);
  A.check(await A.probe(() => window.__game.activeModal === 'pets'), 'Pets button opens 24-pet album modal');
  await A.shot('pets-modal');
  await A.tapEl('#m-close');
  await A.wait(200);

  // Sound toggle responds without double-toggle.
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

  // FTUE Skip button dismisses FTUE cleanly.
  const skipVis = await A.probe(() => !document.getElementById('ftue').hidden);
  if (skipVis) {
    await A.tapEl('#btn-skip');
    await A.wait(200);
    A.check(await A.probe(() => window.__game.state.ftueDone), 'Skip button finishes FTUE');
  }
  await A.shot('final-play');
};
