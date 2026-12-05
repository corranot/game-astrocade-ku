// PROTOTYPE - NOT FOR PRODUCTION
// Real CDP touch audit for Dish Stack Frenzy at 360x780 (MODE=plain|stuck|held|reuse in tools/touch-audit/audit.js).
// Covers the start flow, the 3-step spotlight tutorial, tapping dishes, delivery by swipe, by cabinet tap and by
// SHELF IT!, Drop, a mismatch, Sparkle Fever, a full load to the clear or wrap card and the next load, every menu and
// its buttons (kitchen unlock, upgrade, dish set, vault claim, rank, share), sound, language (RTL) and the save.
module.exports = async function steps(A) {
  const g = (f, a) => A.probe(f, a);
  const W = 560; // > 450 ms so the lost-lift shim has fired in reuse mode
  const slotXY = (i) => g((i) => { const G = window.__game, v = G.views[i]; if (!v) return null; const p = G.project(v.x, v.y + 0.08, v.z); return [p.x, p.y]; }, i);
  const tapSlot = async (i) => { const p = await slotXY(i); if (!p) return false; await A.tap(p[0], p[1]); await A.wait(260); return true; };
  const cabXY = (ci) => g((ci) => { const G = window.__game, c = G.kitchen.cabinetRect(ci), p = G.project(c.cx, (c.y0 + c.y1) / 2, c.z); return [p.x, p.y]; }, ci);
  // a point on the dim outside the open panel (below it, else above it), over the play area
  const outsideXY = (sel) => g((sel) => { const p = document.querySelector(sel + ' .modal').getBoundingClientRect(), H = innerHeight; const y = H - p.bottom > 40 ? Math.round((p.bottom + H) / 2) : Math.max(8, Math.round(p.top / 2)); return [Math.round(innerWidth / 2), y]; }, sel);
  const stackN = () => g(() => window.__game.shift.stack.length);
  const trips = () => g(() => window.__game.shift.trips);

  await A.until(() => window.__game && window.__started, null, 30000);
  await A.wait(1500);
  await A.shot('start');
  A.check(await g(() => !document.querySelector('#ftue').hidden && window.__game.ftue === 1), 'tutorial spotlight shows step 1 on first start');
  await A.lostLift(180, 420);
  await A.wait(300);

  // 1. tutorial step 1: tap the matching plates (slots 8, 9, 10 in the first load)
  const plates = await g(() => window.__game.shift.slots.map((d, i) => (d && d.type === 'plate' ? i : -1)).filter((i) => i >= 0));
  for (const i of plates.slice(0, 3)) await tapSlot(i);
  A.check((await stackN()) >= 3, 'tapping 3 plates stacks them (' + (await stackN()) + ')');
  A.check(await g(() => window.__game.ftue === 2), 'tutorial moves to step 2 after the real stacking');
  await A.wait(500);
  await A.shot('stack3');

  // 2. swipe up delivers mid-move
  const t0 = await trips();
  const sp = (await slotXY(plates[3] !== undefined ? plates[3] : 0)) || [180, 600];
  const pts = []; for (let i = 0; i <= 10; i++) pts.push([sp[0], sp[1] - i * 9]);
  await g(() => { window.__s0 = window.__game.shift.stack.length; });
  await A.drag(pts, 20);
  await A.wait(300);
  A.check((await stackN()) === 0 && (await trips()) <= t0, 'swipe up shelves the stack (trips ' + t0 + ' -> ' + (await trips()) + ')');
  A.check(await g(() => window.__game.ftue === 3), 'tutorial moves to step 3 after the delivery');
  await A.shot('swiped');
  await A.wait(900);

  // 3. bowls, delivered by tapping the glowing cabinet
  const bowls = await g(() => window.__game.shift.slots.map((d, i) => (d && d.type === 'bowl' && i < 12 ? i : -1)).filter((i) => i >= 0));
  for (const i of bowls.slice(0, 2)) await tapSlot(i);
  A.check((await stackN()) === 2, 'tapping 2 bowls stacks them');
  await A.shot('bowls');
  const bi = await g(() => window.__game.shift.types.indexOf('bowl'));
  const cb = await cabXY(bi);
  await A.tap(cb[0], cb[1]);
  await A.wait(400);
  A.check((await stackN()) === 0, 'tapping the Bowls cabinet shelves the stack');
  A.check(await g(() => window.__game.s.ftueDone && document.querySelector('#ftue').hidden), 'tutorial finishes after the real actions and is saved');
  await A.wait(900);

  // 4. a mismatch keeps the stack; Drop empties it
  const mugs = await g(() => window.__game.shift.slots.map((d, i) => (d && d.type === 'mug' && i < 12 ? i : -1)).filter((i) => i >= 0));
  const rest = await g(() => window.__game.shift.slots.map((d, i) => (d && d.type === 'bowl' && i < 12 ? i : -1)).filter((i) => i >= 0));
  if (mugs.length && rest.length) {
    await tapSlot(mugs[0]);
    await tapSlot(rest[0]);
    A.check((await stackN()) === 1, 'a mismatched dish does not join the stack');
    await A.shot('mismatch');
    await A.tapEl('#b-drop');
    await A.wait(W);
    A.check((await stackN()) === 0, 'Drop puts the stack back in the rack');
  }

  // 5. SHELF IT! button
  const m2 = await g(() => window.__game.shift.slots.map((d, i) => (d && d.type === 'mug' && i < 12 ? i : -1)).filter((i) => i >= 0));
  for (const i of m2.slice(0, 2)) await tapSlot(i);
  A.check(await g(() => !document.querySelector('#b-shelf').hidden), 'SHELF IT! shows while a stack is held');
  await A.shot('shelf-btn');
  await A.tapEl('#b-shelf');
  await A.wait(400);
  A.check((await stackN()) === 0, 'SHELF IT! shelves the stack (on press)');
  await A.wait(800);

  // 6. Sparkle Fever by tapping the meter when full
  await g(() => { window.__game.shift.fever.charge = 1; });
  await A.wait(200);
  await A.tapEl('#c-fever');
  await A.wait(300);
  A.check(await g(() => window.__game.shift.fever.on), 'the full Fever meter starts Sparkle Fever');
  await A.shot('fever');

  // 7. finish the load: tap any dish, then shelve, until the clear or wrap card
  for (let guard = 0; guard < 40; guard++) {
    const st = await g(() => ({ phase: window.__game.shift.phase, wrap: window.__game.wrapOpen }));
    if (st.phase !== 'play' || st.wrap) break;
    const i = await g(() => { const G = window.__game, sh = G.shift; const t = sh.stack.length ? sh.stackType : null; const ok = (d, j) => d && (j < 12 || sh.trayOpen) && (!t || d.type === t || d.type === 'gold'); let k = sh.slots.findIndex(ok); if (k < 0 && !t) k = sh.slots.findIndex((d) => d); return k; });
    if (i >= 12 && !(await g(() => window.__game.shift.trayOpen))) { await A.tapEl('#b-tray'); await A.wait(W); continue; }
    if (i >= 0 && (await stackN()) < 3) { await tapSlot(i); continue; }
    if (await stackN()) { await A.tapEl('#b-shelf'); await A.wait(450); } else break;
  }
  await A.until(() => window.__game.wrapOpen || window.__game.shift.phase !== 'play' || window.__game.shiftNo > 1, null, 8000).catch(() => {});
  await A.wait(700);
  await A.shot('load-end');
  const wrap = await g(() => window.__game.wrapOpen);
  if (wrap) { await A.wait(500); const o = await outsideXY('#wrap'); await A.tap(o[0], o[1]); await A.wait(W); A.check(await g(() => !window.__game.wrapOpen), 'a tap outside the wrap card moves on to the next load'); }
  await A.until(() => window.__game.shiftNo > 1 && window.__game.shift.phase === 'play', null, 8000).catch(() => {});
  A.check(await g(() => window.__game.shiftNo > 1 && window.__game.s.weeklyScore > 0), 'the load ends and the next load starts');
  await A.shot('next-load');

  // 8. menus: Upgrades sits on the HUD; Kitchens, Sets, Vault, Rank, Sound and Language live in the Menu sheet
  const viaMenu = async (sel) => {
    if (sel !== '#b-up') { await A.tapEl('#b-menu'); await A.wait(W); A.check(await g(() => window.__game.modal === 'menu'), 'Menu opens (for ' + sel + ')'); }
    await A.tapEl(sel); await A.wait(W);
  };
  await g(() => { window.__game.s.coins = 5000; });
  // the load break may have opened an Upgrades or unlock sheet by itself (pumpSheets): tap outside it first, as a player
  // would (a tap on Menu while it shows only closes it, the outside-tap rule)
  if (await g(() => !!window.__game.modal)) { const o = await outsideXY('#modal'); await A.tap(o[0], o[1]); await A.wait(W); }
  await A.tapEl('#b-menu'); await A.wait(W);
  A.check(await g(() => window.__game.modal === 'menu' && document.querySelectorAll('#modal .menu-grid .tile').length === 7 && !!document.querySelector('#modal #b-reset')), 'Menu opens with its six labelled tiles plus Reset progress');
  await A.shot('menu');
  { const o = await outsideXY('#modal'); await A.wait(500); await A.tap(o[0], o[1]); await A.wait(W); A.check(await g(() => !window.__game.modal), 'a tap outside the Menu closes it'); }
  for (const [btn, kind, act] of [['#b-up', 'upgrades', '[data-a="up"]'], ['#b-sets', 'sets', '[data-a="set"]'], ['#b-kitchen', 'kitchens', '[data-a="k-buy"]']]) {
    await viaMenu(btn);
    A.check(await g((k) => window.__game.modal === k, kind), kind + ' opens');
    await A.shot(kind);
    const c0 = await g(() => window.__game.s.coins);
    await A.tapEl(act); await A.wait(W);
    A.check((await g(() => window.__game.s.coins)) < c0, kind + ': buying works by touch');
    if (await g(() => !!window.__game.modal)) { await A.tapEl('.close-btn'); await A.wait(W); }
    A.check(await g(() => !window.__game.modal), kind + ' closes');
  }
  A.check(await g(() => window.__game.s.activeKitchen === 2), 'the Farmhouse kitchen is unlocked and active');
  await A.wait(1500);
  await A.shot('kitchen2');

  await g(() => { const G = window.__game; G.s.vault.unlockedAt = 1; G.s.vault.lastClaimDate = ''; });
  await viaMenu('#b-vault');
  await A.shot('vault');
  const c1 = await g(() => window.__game.s.coins);
  await A.tapEl('[data-a="claim"]'); await A.wait(W);
  A.check((await g(() => window.__game.s.coins)) > c1, 'the vault claim pays out by touch');
  const before = await g(() => [window.__game.shift.stack.length, window.__game.s.coins, window.__game.shift.slots.filter(Boolean).length].join());
  const o = await outsideXY('#modal'); await A.wait(500); await A.tap(o[0], o[1]); await A.wait(W);
  A.check(await g(() => !window.__game.modal), 'a tap outside an open panel closes it');
  A.check((await g(() => [window.__game.shift.stack.length, window.__game.s.coins, window.__game.shift.slots.filter(Boolean).length].join())) === before, 'that tap does not reach the dishes or buttons under the panel');
  await A.shot('outside-closed');

  await viaMenu('#b-rank'); await A.wait(700);
  A.check(await g(() => window.__game.modal === 'rank'), 'Rank opens');
  await A.shot('rank');
  const sh0 = await g(() => (window.__shares || []).length);
  await A.tapEl('[data-a="share"]'); await A.wait(W);
  A.check((await g(() => (window.__shares || []).length)) > sh0 && (await g(() => !!(window.__shares || []).slice(-1)[0].image)), 'Share calls lib.share with a picture card');
  if (await g(() => !!window.__game.modal)) { await A.tapEl('.close-btn'); await A.wait(W); }

  // 9. sound and language (inside the Menu, which stays open while they toggle)
  await viaMenu('#b-snd');
  A.check(await g(() => window.__game.s.muted === true), 'Sound toggles mute');
  await A.tapEl('#b-snd'); await A.wait(W);
  for (let k = 0; k < 7 && (await g(() => !document.getElementById('app').classList.contains('txt-rtl'))); k++) { await A.tapEl('#b-lang'); await A.wait(W); }
  A.check(await g(() => document.getElementById('app').classList.contains('txt-rtl') && document.getElementById('app').dir === 'ltr'), 'language button reaches Arabic (RTL text, layout not mirrored)');
  await A.shot('arabic');
  for (let k = 0; k < 7 && (await g(() => document.documentElement.lang !== (window.__startLang || 'en'))); k++) { await A.tapEl('#b-lang'); await A.wait(W); }
  if (await g(() => !!window.__game.modal)) { await A.tapEl('.close-btn'); await A.wait(W); }

  // 10. the save holds progress
  await A.wait(1500);
  A.check(await g(() => { const w = (window.__writes || []).slice(-1)[0]; return !!w && w.ftueDone && w.activeKitchen === 2 && w.weeklyScore > 0; }), 'the latest save holds tutorial, kitchen and score');
  await A.shot('end');
};
