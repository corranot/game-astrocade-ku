// PROTOTYPE - NOT FOR PRODUCTION
// Real CDP touch audit for Sunset Carnival at 360x780 (MODE=plain|stuck|held|reuse in tools/touch-audit/audit.js).
// From the real start: tutorial (walk, look, GRAB, SPRAY), all seven restoration stages with the action button held or
// tapped by touch, the coaster test ride, the ribbon cut and the BEFORE | AFTER wipe, then every park button (Shop,
// Decor + PLACE, Night, Photo + Snap + Share, Ride, Vault claim), the menu (sound, map, language incl. Arabic RTL,
// rank + speedrun start/quit), blur + visibilitychange, and a save -> reload round trip.
// The player is moved next to each target by a probe (walking there by stick would only make the run slow); every
// press, hold, drag and button is a real touch.
module.exports = async function steps(A) {
  const g = (f, a) => A.probe(f, a);
  const W = 560; // > 450 ms so the lost-lift shim has fired in reuse mode
  const stage = () => g(() => window.__game.prog.stage);
  const center = (sel) => g((s) => { const e = document.querySelector(s); if (!e || !e.offsetParent) return null; const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, sel);
  const tapSel = async (sel) => { await A.tapEl(sel); await A.wait(W); };
  /** Stand at (px, pz) looking at (tx, ty, tz). */
  const stand = (px, pz, tx, ty, tz) => g(([px, pz, tx, ty, tz]) => {
    const G = window.__game, P = G.player; P.x = px; P.z = pz;
    P.yaw = Math.atan2(-(tx - px), -(tz - pz)); P.pitch = Math.atan2(ty - 1.65, Math.hypot(tx - px, tz - pz));
  }, [px, pz, tx, ty, tz]);
  /** Holds the action button by touch for ms. */
  const hold = async (ms) => { const c = await center('#h-abtn'); await A.press(c[0], c[1]); await A.wait(ms); await A.lift(); await A.wait(120); };

  await A.until(() => window.__game && window.__started && window.__game.readDone, null, 40000);
  await A.wait(1500);
  await A.shot('start');
  A.check(await g(() => !document.querySelector('#h-ftue').hidden), 'tutorial spotlight shows on first start');
  A.check(await g(() => window.__game.prog.stage === 'clear'), 'a new park starts at Clear Midway');
  await A.lostLift(180, 420);
  await A.wait(300);

  // 1. tutorial: walk with the left stick
  const z0 = await g(() => window.__game.player.z);
  const pts = [[90, 600]]; for (let i = 1; i <= 8; i++) pts.push([90, 600 - i * 8]); for (let i = 0; i < 40; i++) pts.push([91, 536]);
  await A.drag(pts, 30);
  await A.wait(300);
  const z1 = await g(() => window.__game.player.z);
  A.check(z0 - z1 > 0.6, 'drag on the left walks forward (' + z0.toFixed(1) + ' -> ' + z1.toFixed(1) + ')');
  A.check(await g(() => window.__game.s.ftue >= 1), 'tutorial step 1 done by walking');
  // 2. look with the right side
  const y0 = await g(() => window.__game.player.yaw);
  const lp = [[230, 420]]; for (let i = 1; i <= 20; i++) lp.push([230 + i * 5, 420]);
  await A.drag(lp, 24);
  await A.wait(300);
  const y1 = await g(() => window.__game.player.yaw);
  A.check(Math.abs(y1 - y0) > 0.2, 'drag on the right turns the view (' + y0.toFixed(2) + ' -> ' + y1.toFixed(2) + ')');
  A.check(await g(() => window.__game.s.ftue >= 2), 'tutorial step 2 done by looking');
  await A.shot('ftue-act');

  // 2b. Hint button
  await tapSel('#h-hint');
  A.check(await g(() => document.querySelector('#h-hintp').classList.contains('on') || !document.querySelector('#h-hintp').classList.contains('off')), 'Hint shows the stage hint');

  // 3. CLEAR: aim at every glowing junk pile and tap GRAB
  const debris = await g(() => window.__game.props.debris.map((d) => [d.x, d.z]));
  for (let i = 0; i < debris.length; i++) {
    const [x, z] = debris[i]; await stand(x, z + 2.6, x, 0.35, z); await A.wait(250);
    await tapSel('#h-abtn');
    if (i === 0) { await A.shot('grab'); A.check(await g(() => window.__game.s.ftue >= 3), 'tutorial step 3 done by a real GRAB'); }
  }
  await A.until(() => window.__game.prog.stage === 'wash', null, 8000).catch(() => {});
  A.check((await stage()) === 'wash', 'ten GRABs clear the midway -> Power Clean Plaza');
  await A.wait(1200);

  // 4. WASH: hold SPRAY over the plaza (real hold), then the rest of the dirt is wiped by probe
  await stand(0, 9, 0, 0, 5); await A.wait(200);
  const w0 = await g(() => window.__game.prog.wash);
  await hold(1500);
  await A.shot('wash');
  const w1 = await g(() => window.__game.prog.wash);
  A.check(w1 > w0, 'holding SPRAY cleans the stones (' + (w0 * 100).toFixed(1) + '% -> ' + (w1 * 100).toFixed(1) + '%)');
  A.check(await g(() => window.__game.s.ftue >= 4 && document.querySelector('#h-ftue').hidden), 'tutorial step 4 done by a real SPRAY, spotlight gone');
  await g(() => { for (const s of window.__game.world.surfaces) { s.grid.finishAll(); } });
  await hold(400);
  await A.until(() => window.__game.prog.stage === 'repair', null, 8000).catch(() => {});
  A.check((await stage()) === 'repair', 'a clean plaza -> Repair Rides');
  await A.wait(1200);

  // 5. REPAIR: hold WELD on each broken part
  const n = await g(() => window.__game.props.targets.length);
  for (let i = 0; i < n; i++) {
    const p = await g((i) => { const G = window.__game, v = G.props.targetPos(G.props.targets[i], new THREE.Vector3()); return [v.x, v.y, v.z]; }, i);
    const dx = p[0] - 0, dz = p[2] - 8; const d = Math.hypot(dx, dz) || 1; const k = Math.max(0, d - 4.2) / d;
    await stand(0 + dx * k, 8 + dz * k, p[0], p[1], p[2]); await A.wait(250);
    await hold(1100);
    if (i === 0) await A.shot('weld');
  }
  await A.until(() => window.__game.prog.stage === 'paint', null, 8000).catch(() => {});
  A.check((await stage()) === 'paint', 'eight welds repair the rides -> Paint Attractions (' + (await stage()) + ')');
  await A.wait(1200);

  // 6. PAINT: pick a colour by touch, hold PAINT on the coaster rails, the rest is finished by probe
  const sw = await g(() => document.querySelectorAll('#h-pal .sw').length);
  A.check(sw >= 6, 'paint palette shows ' + sw + ' swatches');
  await tapSel('#h-pal > div:nth-child(3) .sw');
  A.check(await g(() => window.__game.paintSel === 2), 'tapping a swatch picks Teal');
  const at = await g(() => { const a = window.__game.paintTargets[0].at; return [a.x, a.y, a.z]; });
  await stand(at[0] - 3, at[2] + 3, at[0], at[1], at[2]); await A.wait(250);
  const p0 = await g(() => window.__game.paintTargets.reduce((a, p) => a + p.grid.fraction(), 0));
  await hold(1500);
  await A.shot('paint');
  const p1 = await g(() => window.__game.paintTargets.reduce((a, p) => a + p.grid.fraction(), 0));
  A.check(p1 > p0, 'holding PAINT on the rails paints them');
  await g(() => { for (const p of window.__game.paintTargets) p.grid.finishAll(); });
  await hold(400);
  await A.until(() => window.__game.prog.stage === 'power', null, 8000).catch(() => {});
  A.check((await stage()) === 'power', 'painted rides -> Pull the Power Switch');
  await A.wait(1200);

  // 7. POWER: walk up to the tower, tap POWER -> 3 s cascade
  await stand(-6.5, 8, -6.5, 1.6, 5.7); await A.wait(400);
  A.check(await g(() => !!document.querySelector('#h-abtn').offsetParent), 'POWER button shows next to the tower');
  await tapSel('#h-abtn');
  await A.wait(900); await A.shot('power-cascade');
  await A.until(() => window.__game.prog.stage === 'testride', null, 15000).catch(() => {});
  A.check((await stage()) === 'testride', 'the power cascade lights the park -> Board the Coaster');
  await A.wait(800);

  // 8. TEST RIDE: BOARD at the gate, ride, finish
  await stand(10.7, 6.0, 12, 1.2, 4); await A.wait(400);
  await tapSel('#h-abtn');
  A.check(await g(() => window.__game.mode === 'rideC'), 'BOARD starts the first-person coaster ride');
  await A.until(() => window.__game.coaster.sim.phase === 'ride', null, 20000).catch(() => {});
  await A.wait(1500); await A.shot('coaster-ride');
  await tapSel('#h-abtn'); // CHEER
  A.check(await g(() => window.__game.ride && window.__game.ride.cheer > 0), 'CHEER on the ride throws confetti');
  await g(() => { const s = window.__game.coaster.sim; s.s = Math.max(s.s, s.t.L - 6); });
  await A.until(() => window.__game.mode === 'walk', null, 30000).catch(() => {});
  await A.until(() => window.__game.prog.stage === 'open', null, 5000).catch(() => {});
  A.check((await stage()) === 'open', 'a finished ride certifies the coaster -> Cut the Ribbon');

  // 9. OPEN: CUT at the arch, the BEFORE | AFTER wipe, Open Park!
  await stand(0, 11.8, 0, 1.3, 13.5); await A.wait(400);
  await tapSel('#h-abtn');
  await A.until(() => !!document.querySelector('.ba'), null, 8000).catch(() => {});
  A.check(await g(() => !!document.querySelector('.ba')), 'CUT shows the BEFORE | AFTER wipe');
  const pr = await center('.ba .pics');
  const wp = [[pr[0] + 80, pr[1]]]; for (let i = 1; i <= 10; i++) wp.push([pr[0] + 80 - i * 16, pr[1]]);
  await A.drag(wp, 24); await A.wait(300);
  A.check(await g(() => parseFloat(getComputedStyle(document.querySelector('.ba')).getPropertyValue('--cut')) < 45), 'dragging moves the wipe handle');
  await A.shot('before-after');
  await tapSel('#ba-open');
  await A.until(() => !document.querySelector('.ba') && window.__game.prog.stage === 'done', null, 6000).catch(() => {});
  A.check((await stage()) === 'done' && await g(() => window.__game.s.opened), 'Open Park! opens the tycoon');
  await A.wait(2500);
  await A.shot('park-open');

  // 10. park buttons
  await g(() => { window.__game.s.eco.cash = 5000; });
  await tapSel('#h-shop');
  A.check(await g(() => !!document.querySelector('.modal')), 'Shop opens');
  await tapSel('.modal .rb');
  A.check(await g(() => window.__game.s.eco.up.coaster === 1), 'buying Coaster Thrill by touch');
  await A.shot('shop');
  await tapSel('.modal .cbtn');
  A.check(await g(() => !document.querySelector('.modal')), 'Close shuts the shop');

  await stand(0, 9, 0, 0, 5);
  await tapSel('#h-decor');
  A.check(await g(() => window.__game.mode === 'decor'), 'Decor enters the elevated placing camera');
  await A.wait(700);
  await tapSel('.dc[data-id="umbrella"]');
  const dd = [[180, 360]]; for (let i = 1; i <= 8; i++) dd.push([180 + i * 3, 360 + i * 4]);
  await A.drag(dd, 24);
  const nd0 = await g(() => window.__game.s.decor.length);
  await tapSel('#h-abtn');
  A.check(await g((n) => window.__game.s.decor.length === n + 1, nd0), 'PLACE buys and places the umbrella');
  await A.shot('decor');
  await tapSel('#h-sub .hb:nth-child(1)');
  A.check(await g(() => window.__game.decorRot > 0), 'Turn rotates the piece');
  await tapSel('#h-sub .hb:nth-child(2)');
  A.check(await g(() => window.__game.mode === 'walk'), 'Done leaves decor mode');

  await tapSel('#h-night');
  await A.wait(2500);
  A.check(await g(() => window.__game.s.night && window.__game.night > 0.5), 'Night turns the park to night');
  await A.shot('night');
  await tapSel('#h-night');
  A.check(await g(() => !window.__game.s.night), 'Day turns it back');

  await tapSel('#h-photo');
  A.check(await g(() => window.__game.mode === 'photo'), 'Photo opens the camera bar');
  A.check(await g(() => window.__game.photoDrone), 'Photo opens on the drone view (whole park)');
  await tapSel('#h-pbar .hb:nth-child(1)');
  A.check(await g(() => !window.__game.photoDrone), 'Eye View switches to the eye view');
  await tapSel('#h-pbar .hb:nth-child(1)');
  A.check(await g(() => window.__game.photoDrone), 'Drone switches back to the drone view');
  await tapSel('#h-pbar .snap');
  A.check(await g(() => !!document.querySelector('.pol')), 'Snap makes the Polaroid card');
  await A.shot('polaroid');
  await tapSel('#pol-share');
  A.check(await g(() => (window.__shares || []).length > 0 && window.__shares[0].image), 'Share hands the Polaroid image to lib.share');
  await tapSel('#pol-close');
  await tapSel('#h-pbar .hb:nth-child(4)');
  A.check(await g(() => window.__game.mode === 'walk'), 'Exit leaves photo mode');

  await tapSel('#h-ride');
  await tapSel('.modal .grid2 .big:nth-child(2)');
  A.check(await g(() => window.__game.mode === 'rideF'), 'Ride -> Ferris boards a cabin');
  await A.wait(1500); await A.shot('ferris');
  await tapSel('#h-sub .hb');
  A.check(await g(() => window.__game.mode === 'walk'), 'Exit steps off the Ferris wheel');

  await tapSel('#h-vault');
  await tapSel('.modal .big');
  A.check(await g(() => window.__game.s.retention.streak >= 1 && window.__game.s.retention.rushUntil > Date.now()), 'Vault Claim pays out and starts the 2x rush');
  await A.wait(800); await A.shot('vault');
  await tapSel('.modal .cbtn');

  // 11. menu: sound, map, language (Arabic RTL and back), rank -> speedrun
  await tapSel('#h-menu');
  await tapSel('.modal .grid2 .lang:nth-child(1)');
  A.check(await g(() => window.__game.s.mute), 'Sound toggles to Muted');
  await tapSel('.modal .grid2 .lang:nth-child(1)');
  A.check(await g(() => !window.__game.s.mute), 'Muted toggles back to Sound');
  await tapSel('.modal .lang[lang="ar"]');
  A.check(await g(() => document.querySelector('#ui').dir === 'rtl' && window.__game.s.lang === 'ar'), 'Arabic switches the HUD to right-to-left');
  await A.shot('menu-ar');
  await tapSel('.modal .lang[lang="' + A.lang + '"]');
  A.check(await g((l) => window.__game.s.lang === l, A.lang), 'language back to ' + A.lang);
  await tapSel('.modal .grid2 .lang:nth-child(2)');
  A.check(await g(() => !!document.querySelector('.modal .park.p2')), 'Map shows the Frostbite Carnival slot');
  await tapSel('.modal .cbtn');
  await tapSel('#h-menu');
  await tapSel('.modal .grid2 .lang:nth-child(3)');
  await A.wait(600);
  A.check(await g(() => document.querySelectorAll('.modal .list .row').length > 0), 'Rank lists the weekly leaderboard');
  await A.shot('rank');
  await tapSel('.modal > .big, .modal .big');
  A.check(await g(() => !!window.__game.run && window.__game.prog.stage === 'clear'), 'Start Run begins a fresh speedrun park');
  await tapSel('#h-menu');
  await tapSel('.modal .grid2 .lang:nth-child(4)');
  A.check(await g(() => !window.__game.run && window.__game.prog.stage === 'done'), 'Quit Run returns to the saved park');

  // 12. blur + visibilitychange release every finger and save
  await A.press(260, 420); await A.wait(150); // a finger left on the look side
  await g(() => { window.dispatchEvent(new Event('blur')); Object.defineProperty(document, 'hidden', { value: true, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); });
  A.check(await g(() => window.__game.input.pointers.size === 0), 'blur + hidden release held fingers');
  await g(() => { Object.defineProperty(document, 'hidden', { value: false, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); });
  await A.lift();
  await A.wait(800);
  // a stick finger whose lift was lost under ANOTHER pointer id: the next lone touch elsewhere must stop the walk
  if (process.env.MODE !== 'held') {
    await g(() => { const c = document.querySelector('canvas'); const ev = (ty, y) => c.dispatchEvent(new PointerEvent(ty, { pointerId: 91, isPrimary: true, pointerType: 'touch', clientX: 70, clientY: y, bubbles: true, cancelable: true })); ev('pointerdown', 620); ev('pointermove', 560); });
    A.check(await g(() => window.__game.input.move.y < -0.2), 'lost stick finger (other id) was walking');
    await A.tap(300, 170); await A.wait(200); // sky: a world tap there selects no placed decor
    A.check(await g(() => !window.__game.input.pointers.has(91) && window.__game.input.move.y === 0), 'next lone touch releases a lost stick finger');
  }
  await tapSel('#h-shop'); await tapSel('.modal .cbtn');
  A.check(await g(() => !document.querySelector('.modal')), 'buttons still answer after blur/visibility');

  // 13. save -> reload restores the opened park
  await A.wait(1200);
  const snap = await g(() => { const w = window.__writes || []; return w.length ? JSON.stringify(w[w.length - 1]) : null; });
  A.check(!!snap && JSON.parse(snap).stage === 'done' && JSON.parse(snap).decor.length >= 1, 'progress saved through lib.saveUserGameState');
  await A.page.addInitScript((s) => { window.__saved = JSON.parse(s); }, snap);
  await A.page.reload();
  await A.until(() => window.__game && window.__game.readDone, null, 40000);
  await A.wait(2500);
  await A.lostLift(180, 420); // a fresh launch: the lost finger is re-pressed on the new page (held mode releases the old one first)
  A.check(await g(() => window.__game.prog.stage === 'done' && window.__game.s.decor.length >= 1 && window.__game.s.eco.up.coaster === 1), 'reload restores the open park, decor and upgrades');
  A.check(await g(() => document.querySelector('#h-ftue').hidden), 'a finished tutorial never repeats');
  await A.shot('reloaded');
  await tapSel('#h-photo');
  A.check(await g(() => window.__game.mode === 'photo'), 'buttons answer after reload');
  await tapSel('#h-pbar .hb:nth-child(4)');
};
