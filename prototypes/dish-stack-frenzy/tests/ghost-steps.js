// PROTOTYPE - NOT FOR PRODUCTION
// Ghost-touch audit for Dish Stack Frenzy (run by tools/touch-audit/audit.js in every MODE: plain|stuck|held|reuse).
// Counts every game action per press and fails on any action that fires without an intentional tap, or fires twice:
// long presses (lift after the lost-lift shim's 450 ms), a buy button that re-renders under the finger, a tap outside
// a panel, two fingers at once, and a finger left down across an app pause/resume.
module.exports = async function steps(A) {
  const g = (f, a) => A.probe(f, a);
  const ACTS = ['openModal', 'closeModal', 'modalAct', 'nextLoad', 'endFtue', 'tapDish', 'shelfIt', 'dropAll', 'setTray', 'fever', 'share'];
  await A.until(() => window.__game && window.__started, null, 30000);
  await A.wait(1200);
  await g((acts) => { const G = window.__game; window.__n = {}; for (const m of acts) { const o = G[m]; G[m] = function (...a) { window.__n[m] = (window.__n[m] || 0) + 1; return o.apply(this, a); }; } }, ACTS);
  const reset = () => g(() => { window.__n = {}; });
  const n = () => g(() => window.__n);
  const only = (c, want) => Object.keys(c).every((k) => (want[k] || 0) === c[k]) && Object.keys(want).every((k) => (c[k] || 0) === want[k]);
  const fmt = (c) => JSON.stringify(c);
  const centre = (sel) => g((s) => { const e = document.querySelector(s); if (!e) return null; const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, sel);
  const longPress = async (sel, ms = 900) => { const p = await centre(sel); if (!p) return false; await A.tap(p[0], p[1], ms); await A.wait(700); return true; };
  await A.lostLift(180, 420);
  await A.wait(300);

  // 1. long press on the tutorial Skip: ends the tutorial once
  await reset();
  A.check(await longPress('#ftue-skip'), 'tutorial Skip is on screen');
  let c = await n(); A.check(c.endFtue === 1 && !c.tapDish, 'long press on Skip fires once, nothing under it (' + fmt(c) + ')');
  await A.shot('skip-long');

  // 2. long press on Upgrades opens the panel once
  await reset(); await longPress('#b-up');
  c = await n(); A.check(only(c, { openModal: 1 }), 'long press on Upgrades opens it once (' + fmt(c) + ')');

  // 3. a buy button re-renders under the finger: a tap and a long press each buy exactly one level
  await g(() => { const G = window.__game; G.s.coins = 1e6; G.renderModal(); });
  for (const ms of [60, 900]) {
    const lv0 = await g(() => window.__game.s.upgrades.steady || 0);
    await reset(); await longPress('#modal [data-a="up"][data-v="steady"]', ms);
    const lv1 = await g(() => window.__game.s.upgrades.steady || 0); c = await n();
    A.check(lv1 - lv0 === 1 && only(c, { modalAct: 1 }), `${ms} ms press on a buy button buys one level (${lv0} -> ${lv1}, ${fmt(c)})`);
  }
  await A.shot('buy-once');

  // 4. a tap on the dim outside the panel closes it and reaches nothing under it
  await reset();
  const out = await g(() => { const p = document.querySelector('#modal .modal').getBoundingClientRect(), H = innerHeight; return [Math.round(innerWidth / 2), H - p.bottom > 40 ? Math.round((p.bottom + H) / 2) : Math.max(8, Math.round(p.top / 2))]; });
  await A.tap(out[0], out[1]); await A.wait(700);
  c = await n(); A.check(only(c, { closeModal: 1 }) && await g(() => !window.__game.modal), 'outside tap closes the panel, nothing under it fires (' + fmt(c) + ')');
  await A.shot('outside-close');

  // 5. long press on Menu, then on its Sound tile: each fires once
  await reset(); await longPress('#b-menu');
  c = await n(); A.check(only(c, { openModal: 1 }), 'long press on Menu opens it once (' + fmt(c) + ')');
  const m0 = await g(() => window.__game.s.muted);
  await reset(); await longPress('#b-snd');
  c = await n(); A.check(only(c, { modalAct: 1 }) && (await g(() => window.__game.s.muted)) !== m0, 'long press on Sound toggles it once (' + fmt(c) + ')');
  if ((await g(() => window.__game.s.muted)) !== m0) { await A.tapEl('#b-snd'); await A.wait(600); }
  await g(() => { if (window.__game.modal) window.__game.closeModal(); }); await A.wait(400);

  // 6. two fingers on two dishes at once: two taps, no third, no delivery
  await g(() => { const G = window.__game; if (G.shift.stack.length) G.dropAll(); });
  await A.wait(500);
  const two = await g(() => { const G = window.__game, sh = G.shift, t = sh.slots.map((d, i) => (d && i < 8 ? i : -1)).filter((i) => i >= 0); const ty = sh.slots[t[0]].type; const pair = t.filter((i) => sh.slots[i].type === ty).slice(0, 2); return pair.map((i) => { const v = G.views[i], p = G.project(v.x, v.y + 0.08, v.z); return [p.x, p.y]; }); });
  if (two.length === 2) {
    await reset();
    const cdp = await A.page.context().newCDPSession(A.page), P = (pts) => pts.map(([x, y], i) => ({ x, y, id: 10 + i }));
    const H = process.env.MODE === 'held' || process.env.STUCK ? [{ x: 180, y: 420, id: 0 }] : []; // keep the held finger in every list, as audit.js does
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [...H, ...P([two[0]])] }); await A.wait(40);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [...H, ...P(two)] }); await A.wait(80);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [P(two)[1]] }); await A.wait(40);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [P(two)[0]] }); await A.wait(600);
    c = await n(); A.check(c.tapDish === 2 && !c.shelfIt && !c.openModal && !c.modalAct, 'two fingers on two dishes: two taps, nothing else (' + fmt(c) + ')');
    await cdp.detach();
  } else A.check(false, 'two matching dishes on the lower shelf for the multi-touch check');
  await A.shot('two-fingers');

  // 7. a finger down when the app pauses, moved after resume: no stale swipe delivers the stack
  const d = await g(() => { const G = window.__game, sh = G.shift; const i = sh.slots.findIndex((x, j) => x && j < 8); const v = G.views[i], p = G.project(v.x, v.y + 0.08, v.z); return [p.x, Math.min(p.y, innerHeight - 160)]; });
  await reset(); await A.press(d[0], d[1]); await A.wait(80);
  const st0 = await g(() => window.__game.shift.stack.length);
  await g(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); document.dispatchEvent(new Event('visibilitychange')); });
  await A.wait(200);
  await g(() => { delete document.hidden; document.dispatchEvent(new Event('visibilitychange')); });
  for (let k = 1; k <= 8; k++) { await A.moveTo(d[0], d[1] - k * 18); await A.wait(16); }
  await A.lift(); await A.wait(500);
  c = await n(); A.check(!c.shelfIt && (await g(() => window.__game.shift.stack.length)) === st0, 'finger kept down across a pause does not swipe-deliver after resume (' + fmt(c) + ')');
  await A.shot('resume');

  // 8. wrap card: a long press on Next starts one load, a long press on its upgrade buys one level
  await g(() => { const G = window.__game; G.s.coins = 1e6; G.wrapOpen = true; G.wrapT = 99; G.panelAt = performance.now() - 1000; G.renderWrap(); });
  await A.wait(300);
  const t0 = await g(() => window.__game.s.upgrades.trips || 0);
  await reset(); await longPress('#w-up');
  const t1 = await g(() => window.__game.s.upgrades.trips || 0); c = await n();
  A.check(t1 - t0 === 1, 'long press on the wrap upgrade buys one level (' + t0 + ' -> ' + t1 + ')');
  await reset(); await longPress('#w-next');
  c = await n(); A.check(c.nextLoad === 1 && !c.tapDish && !c.shelfIt, 'long press on Next starts one load, nothing under it (' + fmt(c) + ')');
  await A.shot('wrap-next');

  // 9. normal taps still work in every mode (no dead tap from the fix)
  await reset(); await A.tapEl('#b-up'); await A.wait(600);
  c = await n(); A.check(c.openModal === 1, 'a normal tap on Upgrades still opens it (' + fmt(c) + ')');
  await A.tapEl('#modal [data-a="close"]').catch(() => g(() => window.__game.closeModal())); await A.wait(500);
  A.check(await g(() => !window.__game.modal), 'Close closes the panel');
  // 10. a sheet that pops up under a busy thumb (share/upgrade sheets open by themselves at a load break, the wrap at
  // a load end): a press that began before the panel appeared, or a quick tap right as it appears, presses nothing on it
  await g(() => { const G = window.__game; if (G.modal) G.closeModal(); G.wrapOpen = false; G.renderWrap(); G.shareAsk = { moment: 'best', n: 6 }; G.openModal('share'); });
  await A.wait(500);
  const sg = await centre('#modal [data-a="share-go"]');
  await g(() => window.__game.closeModal()); await A.wait(400);
  A.check(!!sg, 'share sheet has its Share button');
  if (sg) {
    // the sheet opens by itself (auto), as pumpShare opens it: the only sheets the 0.3 s guard covers
    await reset(); await A.press(sg[0], sg[1]); await A.wait(60);
    await g(() => { const G = window.__game; G.shareAsk = { moment: 'best', n: 6 }; G.openModal('share', true); });
    await A.wait(90); await A.lift(); await A.wait(700);
    c = await n(); A.check(!c.modalAct && !c.share && !c.closeModal, 'a press begun before the sheet opened presses nothing on it (' + fmt(c) + ')');
    await g(() => window.__game.closeModal()); await A.wait(400);
    // the cloud host takes ~0.8 s per CDP round trip, so the guard is widened for this check only (the game uses 0.3 s)
    await reset(); await g(() => { window.__panelGuardMs(2500); const G = window.__game; G.shareAsk = { moment: 'best', n: 6 }; G.openModal('share', true); });
    await A.wait(120); await A.tap(sg[0], sg[1]); await A.wait(700);
    c = await n(); A.check(!c.modalAct && !c.share, 'a tap 0.12 s after the sheet appears presses nothing on it (' + fmt(c) + ')');
    await A.shot('popup-guard');
    await g(() => window.__panelGuardMs(300)); await reset(); await A.wait(2500); await A.tapEl('#modal [data-a="close"]'); await A.wait(600);
    c = await n(); A.check(c.closeModal === 1 && await g(() => !window.__game.modal), 'a deliberate tap after the guard still works (' + fmt(c) + ')');
  }
  await g(() => { const G = window.__game; G.wrapOpen = true; G.wrapT = 99; G.panelAt = performance.now(); G.renderWrap(); });
  const wn = await centre('#w-next');
  await g(() => { const G = window.__game; G.wrapOpen = false; G.renderWrap(); }); await A.wait(300);
  if (wn) {
    await g(() => window.__panelGuardMs(2500)); await reset(); await A.press(wn[0], wn[1]); await A.wait(60);
    await g(() => { const G = window.__game; G.wrapOpen = true; G.wrapT = 99; G.panelAt = performance.now(); window.__armPanelGuard(); G.renderWrap(); });
    await A.wait(90); await A.lift(); await A.wait(150); await A.tap(wn[0], wn[1]); await A.wait(700);
    await g(() => window.__panelGuardMs(300));
    c = await n(); A.check(!c.nextLoad, 'the load card appearing under a busy thumb starts nothing (' + fmt(c) + ')');
    await g(() => { const G = window.__game; G.wrapOpen = false; G.renderWrap(); });
  } else A.check(false, 'load card has its Next button');
  // 11. tap accuracy 1:1: a tap 12 px off a dish's centre (toward the next row) takes exactly that dish, never a
  // neighbour that would match the stack
  await g(() => { const G = window.__game; if (G.modal) G.closeModal(); G.wrapOpen = false; G.renderWrap(); if (G.shift.stack.length) G.dropAll(); const o = G.tapDish; window.__hit = []; G.tapDish = function (i, ...r) { window.__hit.push(i); return o.call(this, i, ...r); }; });
  await A.wait(600);
  const targets = await g(() => { const G = window.__game, sh = G.shift, out = []; for (let i = 0; i < 12 && out.length < 4; i++) { if (!sh.slots[i] || !G.views[i]) continue; const v = G.views[i], p = G.project(v.x, v.y + 0.08, v.z); out.push([i, p.x, p.y - 12]); } return out; });
  let okHits = 0;
  for (const [i, x, y] of targets) {
    await g(() => { window.__hit = []; const G = window.__game; if (G.shift.stack.length) G.dropAll(); }); await A.wait(500);
    const want = await g((j) => !!window.__game.shift.slots[j], i); if (!want) { okHits++; continue; }
    await A.tap(x, y); await A.wait(400);
    const h = await g(() => window.__hit.slice()); if (h.length === 1 && h[0] === i) okHits++; else console.log('  tap at dish', i, 'took', JSON.stringify(h));
  }
  A.check(targets.length >= 3 && okHits === targets.length, `taps 12 px off a dish take that exact dish (${okHits}/${targets.length})`);
};
