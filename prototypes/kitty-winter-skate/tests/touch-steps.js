// PROTOTYPE - NOT FOR PRODUCTION
// Real CDP touch audit for Kitty Winter Skate at 360x780 (MODE=plain|stuck|held|reuse in tools/touch-audit/audit.js).
// Covers the start flow, joystick, JUMP/trick, GRIND/manual/rail, BOOST, right-side camera swipe (no tap-jump), tutorial, all four
// menus (and their inner buttons), share, sound, language (RTL), the Frost Vault claim a two-finger stick + jump and a held stick with a second-finger camera swipe.
module.exports = async function steps(A) {
  const g = (f, a) => A.probe(f, a);
  const W = 560; // > 450 ms so the lost-lift shim has fired in reuse mode
  await A.until(() => window.__game && window.__started, null, 30000);
  await A.wait(1500);
  await A.shot('start');
  A.check(await g(() => !document.querySelector('#ftue').hidden), 'tutorial spotlight shows on first start');

  const sx = (await g(() => document.getElementById('app').dir === 'rtl')) ? 270 : 90; // the stick lives on the side away from the buttons
  await A.lostLift(180, 420);
  await A.wait(300);

  // 1. joystick: drag up on the left side
  const z0 = await g(() => window.__game.sk.z);
  const pts = [[sx, 620]]; for (let i = 1; i <= 8; i++) pts.push([sx, 620 - i * 8]); for (let i = 0; i < 70; i++) pts.push([sx + 2, 556]);
  await A.drag(pts, 30);
  await A.wait(300);
  const z1 = await g(() => window.__game.sk.z);
  A.check(z1 - z0 > 1.5, 'drag on the left skates forward (' + z0.toFixed(1) + ' -> ' + z1.toFixed(1) + ')');
  A.check(await g(() => window.__game.did.move), 'tutorial step 1 done by skating');
  await A.shot('skating');

  // 2. JUMP then JUMP in the air = trick
  await g(() => { const k = window.__game.sk; Object.assign(k, { x: -10, y: 0, z: -22, yaw: 0, speed: 8, mode: 'GROUND', vy: 0, gx: 0, gz: 0, surf: null, trick: null }); });
  await A.wait(300);
  await A.tapEl('#btn-jump');
  await A.until(() => window.__game.sk.mode === 'AIR', null, 3000).catch(() => {});
  A.check(await g(() => window.__game.sk.mode === 'AIR'), 'JUMP ollies');
  await g(() => { const k = window.__game.sk; k.y += 2; k.vy = 8; }); // headless frames are slow: give the trick room to finish
  await A.tapEl('#btn-jump');
  await A.until(() => window.__game.did.trick, null, 4000).catch(() => {});
  A.check(await g(() => window.__game.did.trick), 'JUMP in the air does a trick');
  await A.shot('trick');
  await A.wait(1500);

  // 3. GRIND near the candy rail snaps onto it
  await g(() => { const k = window.__game.sk; Object.assign(k, { x: 8.8, y: 0, z: -2, yaw: 0, speed: 8, mode: 'GROUND', vy: 0, gx: 0, gz: 0, surf: null, trick: null, railCool: 0 }); });
  await A.tapEl('#btn-grind');
  await A.until(() => window.__game.did.grind, null, 3000).catch(() => {});
  A.check(await g(() => window.__game.did.grind), 'GRIND near a rail grinds');
  await A.shot('grind');
  await A.wait(800);
  await A.until(() => window.__game.s.ftueDone, null, 3000).catch(() => {});
  A.check(await g(() => window.__game.s.ftueDone && document.querySelector('#ftue').hidden), 'tutorial finishes after the real actions and hides');

  // 4. GRIND on flat snow = manual
  await A.wait(1200);
  await g(() => { const k = window.__game.sk; Object.assign(k, { x: -20, y: 0, z: -26, yaw: 1.57, speed: 8, mode: 'GROUND', vy: 0, gx: 0, gz: 0, surf: null, trick: null }); });
  const gr = await g(() => { const r = document.querySelector('#btn-grind').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; });
  await A.press(gr[0], gr[1]);
  await A.wait(120);
  A.check(await g(() => window.__game.sk.mode === 'MANUAL'), 'GRIND on flat snow starts a manual');
  await A.until(() => window.__game.sk.manualT > 1.6 || window.__game.sk.mode !== 'MANUAL', null, 5000).catch(() => {});
  A.check(await g(() => window.__game.sk.mode === 'MANUAL' && window.__game.sk.manualT > 1.6), 'holding GRIND keeps the manual going');
  await A.lift();
  await A.wait(1600);

  // 5. BOOST when full
  await g(() => { window.__game.sk.boost = 1; });
  await A.tapEl('#btn-boost');
  await A.wait(120);
  A.check(await g(() => window.__game.sk.boostT > 0), 'BOOST fires when full');
  await A.wait(2500);

  // 6. right-side canvas: a tap never jumps (JUMP is the button) and a swipe turns the camera
  await g(() => { const G = window.__game, k = G.sk; Object.assign(k, { x: -10, y: 0, z: -22, yaw: 0, speed: 4, mode: 'GROUND', vy: 0, gx: 0, gz: 0, surf: null, trick: null }); G.camYaw = 0; });
  await A.tap(300, 430);
  await A.wait(150);
  A.check(await g(() => window.__game.sk.mode !== 'AIR'), 'tap on the empty right side does not jump');
  const cy0 = await g(() => window.__game.camYaw);
  await A.drag([[300, 430], [280, 432], [255, 434], [230, 436], [205, 438]], 30);
  await A.wait(150);
  const cy1 = await g(() => window.__game.camYaw);
  A.check(Math.abs(cy1 - cy0) > 0.3 && await g(() => window.__game.sk.mode !== 'AIR'), 'swipe on the right turns the camera (' + cy0.toFixed(2) + ' -> ' + cy1.toFixed(2) + ') and does not jump');
  await A.wait(1600);

  // 7. Quests: open, Go pins a goal and closes
  await A.tapEl('#btn-quests'); await A.wait(W);
  A.check(await g(() => window.__game.modalKind === 'quests'), 'Quests opens');
  await A.shot('quests');
  await A.tapEl('.list .row:nth-child(3) .rb'); await A.wait(W);
  A.check(await g(() => window.__game.modalKind === null && window.__game.pinned === 'q3_bags'), 'Go pins that quest and closes');

  // 8. Gear: tabs, buy + equip
  await g(() => { window.__game.s.coins = 600; });
  await A.tapEl('#btn-gear'); await A.wait(W);
  A.check(await g(() => window.__game.modalKind === 'gear'), 'Gear opens');
  await A.tapEl('#tab-decks'); await A.wait(W);
  A.check(await g(() => window.__game.gearTab === 'decks'), 'Decks tab switches');
  await A.tapEl('.list .row:nth-child(2) .rb'); await A.wait(W);
  A.check(await g(() => window.__game.s.owned.decks.includes('candy') && window.__game.s.equipped.deck === 'candy'), 'Buy buys and equips a deck');
  await A.shot('gear');
  await A.tapEl('#m-close'); await A.wait(W);
  A.check(await g(() => window.__game.modalKind === null), 'Close shuts Gear');

  // 9. Rank (inside the Menu) + share (no image)
  await A.tapEl('#btn-opts'); await A.wait(900);
  A.check(await g(() => window.__game.modalKind === 'opts' && !!document.querySelector('#m-rank')), 'Menu opens with a Rank row');
  await A.tapEl('#m-rank'); await A.wait(900);
  A.check(await g(() => window.__game.modalKind === 'rank'), 'Rank opens');
  await A.shot('rank');
  await A.tapEl('#m-share'); await A.wait(W);
  const sh = await g(() => { const p = (window.__shares || []).slice(-1)[0]; return p ? { title: p.title, text: p.text, image: p.image && { width: p.image.width, height: p.image.height } } : null; });
  A.check(!!(sh && sh.title && sh.text && sh.image && sh.image.width === 720 && sh.image.height === 1080), 'Share calls lib.share with title, text and a 720x1080 card');
  await A.tapEl('#m-close'); await A.wait(W);

  // 9b. a tap outside an open panel closes it and presses nothing underneath (aimed over the Quests pill)
  for (const [btn, kind] of [['#btn-quests', 'quests'], ['#btn-gear', 'gear'], ['#m-rank', 'rank'], ['#btn-opts', 'opts']]) {
    if (kind === 'rank') { await A.tapEl('#btn-opts'); await A.wait(900); }
    await A.tapEl(btn); await A.wait(900);
    const pt = await g(() => { const m = document.querySelector('.modal').getBoundingClientRect(), q = document.querySelector('#btn-quests').getBoundingClientRect(); return [q.left + q.width / 2, Math.min(q.top + q.height / 2, m.top / 2)]; });
    const before = await g(() => [window.__game.s.muted, window.__game.langNow(), window.__game.pinned]);
    await A.tap(pt[0], pt[1]); await A.wait(W);
    A.check(await g((b) => window.__game.modalKind === null && JSON.stringify([window.__game.s.muted, window.__game.langNow(), window.__game.pinned]) === JSON.stringify(b), before), 'tap outside ' + kind + ' closes it and triggers nothing under it');
  }

  // 9c. joystick 1:1: 8 drag directions; the board turns to exactly the camera-relative drag direction and the
  // camera keeps its heading while the thumb steers
  const errs = [];
  for (let a = 0; a < 8; a++) {
    const ang = a * Math.PI / 4, ddx = Math.round(Math.sin(ang) * 50), ddy = Math.round(-Math.cos(ang) * 50);
    await g(() => { const G = window.__game, k = G.sk; Object.assign(k, { x: -10, y: 0, z: -22, yaw: 0, speed: 0, mode: 'GROUND', vy: 0, gx: 0, gz: 0, surf: null, trick: null }); G.camYaw = 0; });
    await A.wait(200);
    await A.press(sx, 620);
    for (let i = 1; i <= 5; i++) { await A.moveTo(sx + ddx * i / 5, 620 + ddy * i / 5); await A.wait(30); }
    // keep the board on open ice so a wall bounce never masks the steering under test
    for (let i = 0; i < 7; i++) { await A.wait(100); await g(() => Object.assign(window.__game.sk, { x: -10, y: 0, z: -22, vy: 0, mode: 'GROUND' })); }
    // on-screen angle of the board's heading at the skater's spot vs the drag angle (what the player sees)
    const r = await g(([dx, dy]) => {
      const G = window.__game, k = G.sk, c = G.camera, V = c.position.constructor, w = (v) => Math.atan2(Math.sin(v), Math.cos(v));
      c.updateMatrixWorld(); const a = new V(k.x, k.y, k.z).project(c), b = new V(k.x + Math.sin(k.yaw) * 0.05, k.y, k.z + Math.cos(k.yaw) * 0.05).project(c);
      const W = G.root.clientWidth, H = G.root.clientHeight, scr = Math.atan2((a.y - b.y) * H, (b.x - a.x) * W);
      return { err: w(scr - Math.atan2(dy, dx)) * 180 / Math.PI, cam: G.camYaw * 180 / Math.PI };
    }, [ddx, ddy]);
    await A.lift(); await A.wait(300);
    errs.push(Math.abs(r.err).toFixed(1));
    A.check(Math.abs(r.err) < 3 && Math.abs(r.cam) < 0.5, `joystick ${a * 45} deg: on-screen error ${r.err.toFixed(1)} deg, camera turned ${r.cam.toFixed(1)} deg`);
  }
  console.log('  joystick 8-angle heading errors (deg): ' + errs.join(', '));

  // 10. Frost Vault: armed yesterday -> button shows -> claim pays and starts Frenzy
  await g(() => { const s = window.__game.s, y = Date.now() - 864e5; s.vault.armed = true; s.vault.armedAt = y; const d = new Date(y); s.vault.armedDate = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`; });
  await A.wait(300);
  A.check(await g(() => document.querySelector('#btn-opts').classList.contains('hi')), 'Menu button glows when the vault is ready');
  await A.tapEl('#btn-opts'); await A.wait(900);
  A.check(await g(() => !!document.querySelector('#m-vault.hi')), 'Menu shows the ready Vault row');
  await A.tapEl('#m-vault'); await A.wait(W);
  A.check(await g(() => window.__game.modalKind === 'vault'), 'Vault opens');
  const c0 = await g(() => window.__game.s.coins);
  await A.tapEl('#m-claim'); await A.wait(W);
  A.check(await g((c) => window.__game.s.coins >= c + 250 && window.__game.s.vault.streak === 1, c0), 'Open vault pays 250 and starts the streak');
  await A.shot('vault');
  await A.tapEl('#m-close'); await A.wait(W);
  A.check(await g(() => !document.querySelector('#p-frenzy').hidden), '2x Frenzy pill shows');

  // 11. the Menu holds rank, vault, sound and language; sound toggles once
  await A.wait(2500); // a peak moment (the vault's reward) offers the Share sheet once the thumb is free: Later closes it
  if (await g(() => window.__game.modalKind === 'share')) { await A.wait(400); await A.tapEl('#m-later'); await A.wait(W); A.check(await g(() => window.__game.modalKind === null), 'Later closes the Share sheet'); }
  await A.tapEl('#btn-opts'); await A.wait(900);
  A.check(await g(() => window.__game.modalKind === 'opts'), 'Menu opens');
  await A.shot('options');
  const m0 = await g(() => window.__game.s.muted);
  await A.tapEl('#btn-snd'); await A.wait(W);
  A.check(await g((m) => window.__game.s.muted !== m, m0), 'Sound toggles once');
  await A.tapEl('#btn-snd'); await A.wait(W);

  // 12. Language cycles (Arabic: RTL text, same LTR layout) and comes back to the starting language after 8 taps
  const l0 = await g(() => window.__game.langNow());
  await A.tapEl('#btn-lang'); await A.wait(W);
  A.check(await g((l) => { const n = window.__game.langNow(); const app = document.getElementById('app'); return n !== l && app.dir === 'ltr' && app.classList.contains('txt-rtl') === (n === 'ar'); }, l0), 'Language button switches language (Arabic: RTL text, LTR layout)');
  A.check(await g((l) => document.querySelector('#p-coins .lbl').textContent !== 'Coins' || window.__game.langNow() === 'en', l0), 'HUD labels follow the new language');
  if (await g(() => window.__game.langNow() === 'ar')) await A.shot('arabic');
  for (let i = 0; i < 7; i++) { await A.tapEl('#btn-lang'); await A.wait(W); }
  A.check(await g((l) => window.__game.langNow() === l, l0), 'Language cycles back to ' + l0);
  await A.tapEl('#m-close'); await A.wait(W);
  A.check(await g(() => window.__game.modalKind === null), 'Menu closes');

  // 13. two fingers: hold the stick on the left while tapping JUMP on the right
  const cdp = await A.page.context().newCDPSession(A.page);
  const jr = await g(() => { const r = document.querySelector('#btn-jump').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; });
  // fixed start: open snow, camera behind the board, so earlier steps' heading never sends it into the house wall
  await g(() => { const G = window.__game, k = G.sk; Object.assign(k, { x: -10, y: 0, z: -22, yaw: 0, speed: 6, mode: 'GROUND', vy: 0, gx: 0, gz: 0, surf: null, trick: null }); G.camYaw = 0; });
  const T = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts });
  await T('touchStart', [{ x: sx, y: 620, id: 5 }]);
  for (let i = 1; i <= 6; i++) { await T('touchMove', [{ x: sx, y: 620 - i * 10, id: 5 }]); await A.wait(30); }
  await T('touchStart', [{ x: sx, y: 560, id: 5 }, { x: jr[0], y: jr[1], id: 6 }]);
  await A.wait(120);
  const st13 = await g(() => { const G = window.__game; return { modal: G.modalKind, mode: G.sk.mode, vy: +G.sk.vy.toFixed(1), stick: !!G.stick, x: +G.sk.x.toFixed(1), z: +G.sk.z.toFixed(1) }; });
  const air = st13.mode === 'AIR';
  await T('touchEnd', [{ x: jr[0], y: jr[1], id: 6 }]);
  await A.wait(200);
  const stickKept = await g(() => !!window.__game.stick);
  await T('touchEnd', [{ x: sx, y: 560, id: 5 }]);
  A.check(air, 'two fingers: JUMP works while the stick is held ' + JSON.stringify(st13));
  // in reuse mode every finger shares one id, so the JUMP press legitimately takes the stick over
  A.check(stickKept || process.env.MODE === 'reuse', 'two fingers: the stick survives the JUMP tap');
  await A.wait(800);

  // 13b. true multi-touch: the stick held still for 2+ s while another finger swipes the camera; the stick survives,
  // nothing jumps, the camera turns (in reuse mode every finger shares one id, so this case cannot exist there)
  if (process.env.MODE !== 'reuse') {
    await g(() => { const G = window.__game, k = G.sk; Object.assign(k, { x: -10, y: 0, z: -22, yaw: 0, speed: 6, mode: 'GROUND', vy: 0, gx: 0, gz: 0, surf: null, trick: null }); G.camYaw = 0; });
    await T('touchStart', [{ x: sx, y: 620, id: 7 }]);
    for (let i = 1; i <= 5; i++) { await T('touchMove', [{ x: sx, y: 620 - i * 10, id: 7 }]); await A.wait(30); }
    await A.wait(2200); // held still
    const yaw0 = await g(() => window.__game.camYaw);
    await T('touchStart', [{ x: sx, y: 570, id: 7 }, { x: 300, y: 300, id: 8 }]);
    for (let i = 1; i <= 6; i++) { await T('touchMove', [{ x: sx, y: 570, id: 7 }, { x: 300 - i * 15, y: 300, id: 8 }]); await A.wait(30); }
    await T('touchEnd', [{ x: 210, y: 300, id: 8 }]);
    await A.wait(150);
    const mt = await g((y0) => { const G = window.__game; return { stick: !!G.stick, air: G.sk.mode === 'AIR', turned: +Math.abs(G.camYaw - y0).toFixed(2) }; }, yaw0);
    await T('touchEnd', [{ x: sx, y: 570, id: 7 }]);
    A.check(mt.stick && !mt.air && mt.turned > 0.3, 'stick held 2 s + camera swipe with a second finger: stick kept, no jump, camera turned ' + JSON.stringify(mt));
    await A.wait(600);
  }

  // the raw two-finger touches above replaced the harness's held finger: press it again so held/stuck stay real
  await A.lostLift(180, 420); await A.wait(300);

  // 14. every open quest's Go pins that quest and closes (rows scrolled into view first)
  const nq = await g(() => { window.__game.openModal('quests'); const n = document.querySelectorAll('.list .row').length; window.__game.closeModal(); return n; });
  await A.wait(W);
  const pins = new Set();
  for (let i = 1; i <= nq; i++) {
    await A.tapEl('#btn-quests'); await A.wait(W);
    const st = await g((i) => { const b = document.querySelector(`.list .row:nth-child(${i}) .rb`); if (!b) return 'none'; b.scrollIntoView({ block: 'center' }); return b.className; }, i);
    await A.wait(250);
    if (/\b(ok|off)\b/.test(st) || st === 'none') { await A.tapEl('#m-close'); await A.wait(W); continue; }
    await A.tapEl(`.list .row:nth-child(${i}) .rb`); await A.wait(W);
    const pin = await g(() => window.__game.modalKind === null ? window.__game.pinned : null);
    A.check(!!pin && !pins.has(pin), 'quest row ' + i + ' Go pins ' + pin);
    pins.add(pin);
  }
  A.check(await g(() => window.__game.modalKind === null), 'quests closed after the Go loop');

  // 15. Gear: buy and equip a hat and a jacket (a jacket change rebuilds the skater)
  for (const tab of ['hats', 'jackets']) {
    await g(() => { window.__game.s.coins = 5000; });
    await A.tapEl('#btn-gear'); await A.wait(W);
    await A.tapEl('#tab-' + tab); await A.wait(W);
    const key = tab === 'hats' ? 'hat' : 'jacket';
    const before = await g((k) => window.__game.s.equipped[k], key);
    await A.tapEl('.list .row:nth-child(2) .rb'); await A.wait(W);
    const gs = await g(([k, b]) => { const G = window.__game; return { ok: G.s.equipped[k] !== b && G.s.owned[k + 's'].includes(G.s.equipped[k]) && G.skater.gear[k] === G.s.equipped[k], b, eq: G.s.equipped[k], kind: G.modalKind, tab: G.gearTab, coins: G.s.coins }; }, [key, before]);
    A.check(gs.ok, 'Gear ' + tab + ': buy equips and the skater wears it ' + JSON.stringify(gs));
    await A.tapEl('#m-close'); await A.wait(W);
  }
  await A.shot('gear-worn');

  // 16. weekly leaderboard: a banked trick score reaches lib.addPlayerScoreToLeaderboard
  const sc = await g(() => (window.__scores || []).slice());
  A.check(sc.length > 0 && sc.every((v) => Number.isInteger(v) && v > 0), 'weekly score submitted to the leaderboard (' + sc.join(',') + ')');
  await A.tapEl('#btn-opts'); await A.wait(900);
  A.check(await g(() => /#\d+/.test(document.querySelector('#m-rank').textContent)), 'Menu Rank row shows a rank number');
  await A.tapEl('#m-close'); await A.wait(W);

  // 17. save then reload: progress comes back, the tutorial does not repeat
  await A.wait(1500);
  const saved = await g(() => { const w = window.__writes || []; return w.length ? JSON.stringify(w[w.length - 1]) : null; });
  A.check(!!saved, 'game saved through lib.saveUserGameState');
  const want = await g(() => { const s = window.__game.s; return { coins: s.coins, owned: JSON.stringify(s.owned), eq: JSON.stringify(s.equipped), streak: s.vault.streak, ftue: s.ftueDone }; });
  await A.page.addInitScript((j) => { window.__saved = JSON.parse(j); }, saved);
  await A.page.reload();
  await A.until(() => window.__game && window.__started, null, 30000);
  await A.lostLift(180, 420); // a fresh page: the held finger is pressed again on it
  await A.wait(2500);
  const got = await g(() => { const s = window.__game.s; return { coins: s.coins, owned: JSON.stringify(s.owned), eq: JSON.stringify(s.equipped), streak: s.vault.streak, ftue: s.ftueDone }; });
  A.check(got.coins === want.coins && got.owned === want.owned && got.eq === want.eq && got.streak === want.streak, 'reload restores coins, gear and vault streak (' + got.coins + '/' + want.coins + ')');
  A.check(got.ftue && await g(() => document.querySelector('#ftue').hidden), 'reload: finished tutorial stays hidden');
  await A.tapEl('#btn-opts'); await A.wait(900);
  A.check(await g(() => /#\d+/.test(document.querySelector('#m-rank').textContent)), 'reload: Menu Rank row shows the saved week\'s rank');
  await A.tapEl('#m-close'); await A.wait(W);
  await A.shot('reloaded');
  await A.tapEl('#btn-quests'); await A.wait(W);
  A.check(await g(() => window.__game.modalKind === 'quests'), 'after reload: Quests still opens by touch');
  await A.tapEl('#m-close'); await A.wait(W);
  await A.shot('end');
  A.check(await g(() => window.__game.modalKind === null && !document.querySelector('.modal-bg')), 'no overlay left blocking taps');
};
