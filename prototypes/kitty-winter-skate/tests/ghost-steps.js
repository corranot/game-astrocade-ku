// PROTOTYPE - NOT FOR PRODUCTION
// Ghost-touch audit for Kitty Winter Skate (run by tools/touch-audit/audit.js in every MODE: plain|stuck|held|reuse).
// One press = one action: long presses (~1 s, past the lost-lift shim's 450 ms click) on HUD and menu buttons fire
// once, a gear row that re-renders under the finger buys once, and a finger kept down across an app pause never
// steers the kitty after resume. Normal taps still work.
module.exports = async function steps(A) {
  const g = (f, a) => A.probe(f, a);
  await A.until(() => window.__game && window.__started, null, 30000);
  await A.wait(1500);
  await g(() => { const G = window.__game; window.__n = {}; for (const m of ['openModal', 'closeModal', 'toggleMute', 'share']) { const o = G[m]; G[m] = function (...a) { window.__n[m] = (window.__n[m] || 0) + 1; return o.apply(this, a); }; } });
  const reset = () => g(() => { window.__n = {}; });
  const n = () => g(() => window.__n);
  const fmt = (c) => JSON.stringify(c);
  const centre = (sel) => g((s) => { const e = document.querySelector(s); if (!e) return null; const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, sel);
  const longPress = async (sel, ms = 950) => { const p = await centre(sel); if (!p) return false; await A.tap(p[0], p[1], ms); await A.wait(700); return true; };
  await A.lostLift(180, 420);
  await A.wait(300);

  // 1. long press on the tutorial Skip: the tutorial ends, nothing else fires
  A.check(await longPress('#btn-skip'), 'tutorial Skip is on screen');
  A.check(await g(() => document.querySelector('#ftue').hidden), 'long press on Skip ends the tutorial');

  // 2. long press on Quests opens it once
  await reset(); await longPress('#btn-quests');
  let c = await n(); A.check(c.openModal === 1 && !c.closeModal, 'long press on Quests opens it once (' + fmt(c) + ')');
  await g(() => window.__game.closeModal()); await A.wait(400);

  // 3. Gear: a tap and a long press on a buy row each buy exactly one item (the list re-renders under the finger)
  await g(() => { const G = window.__game; G.s.coins = 1e6; }); await A.tapEl('#btn-gear'); await A.wait(700);
  await A.tapEl('#tab-decks'); await A.wait(600);
  for (const [i, ms] of [[2, 60], [3, 950]]) {
    const before = await g(() => { const s = window.__game.s; return { n: s.owned.decks.length, coins: s.coins }; });
    await longPress(`.list .row:nth-child(${i}) .rb`, ms);
    const after = await g(() => { const s = window.__game.s; return { n: s.owned.decks.length, coins: s.coins, eq: s.equipped.deck }; });
    A.check(after.n - before.n === 1, `${ms} ms press on deck row ${i} buys one deck (${before.n} -> ${after.n}, equipped ${after.eq})`);
  }
  await A.shot('gear-buy-once');
  await g(() => window.__game.closeModal()); await A.wait(400);

  // 4. Menu: long press opens once; long press on Sound toggles it once
  await reset(); await longPress('#btn-opts');
  c = await n(); A.check(c.openModal === 1, 'long press on Menu opens it once (' + fmt(c) + ')');
  const m0 = await g(() => window.__game.s.muted);
  await reset(); await longPress('#btn-snd');
  c = await n(); const m1 = await g(() => window.__game.s.muted);
  A.check(c.toggleMute === 1 && m1 !== m0, 'long press on Sound toggles it once (' + fmt(c) + ')');
  if (m1 !== m0) { await g(() => window.__game.toggleMute()); }
  await A.shot('menu-sound-once');
  await g(() => window.__game.closeModal()); await A.wait(400);

  // 5. a finger on the stick when the app pauses, moved after resume: the kitty does not steer from it
  await g(() => { const k = window.__game.sk; Object.assign(k, { x: -10, y: 0, z: -22, yaw: 0, speed: 0, mode: 'GROUND', vy: 0 }); });
  await A.wait(300);
  await A.press(80, 600); await A.wait(80);
  await g(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); document.dispatchEvent(new Event('visibilitychange')); });
  await A.wait(200);
  await g(() => { delete document.hidden; document.dispatchEvent(new Event('visibilitychange')); });
  const p0 = await g(() => { const k = window.__game.sk; return [k.x, k.z]; });
  for (let k = 1; k <= 10; k++) { await A.moveTo(80, 600 - k * 8); await A.wait(40); }
  await A.wait(600);
  const st = await g((p) => { const G = window.__game, k = G.sk; return { stick: !!G.stick, moved: Math.hypot(k.x - p[0], k.z - p[1]) }; }, p0);
  await A.lift(); await A.wait(400);
  A.check(!st.stick && st.moved < 0.5, `finger kept down across a pause does not steer after resume (stick ${st.stick}, moved ${st.moved.toFixed(2)} m)`);
  await A.shot('resume');

  // 6. pagehide also ends a held stick
  await A.press(80, 600); await A.wait(80); await A.moveTo(80, 560); await A.wait(100);
  await g(() => window.dispatchEvent(new Event('pagehide')));
  const ph = await g(() => !!window.__game.stick); await A.lift(); await A.wait(300);
  A.check(!ph, 'pagehide ends a held stick');

  // 7. normal taps still work (no dead tap from the fix)
  await reset(); await A.tapEl('#btn-quests'); await A.wait(700);
  c = await n(); A.check(c.openModal === 1, 'a normal tap on Quests still opens it (' + fmt(c) + ')');
  await A.tapEl('#m-close'); await A.wait(600);
  A.check(await g(() => window.__game.modalKind === null), 'Close closes the panel');
};
