// Reel & Hatch touch steps (run through reel-and-hatch.sh): a new player from the title through the whole tutorial
// (pier, cast, the "!" bite, reel, the run home, hatch, place, first rod, treadmill) by touch only, steering the
// stick toward the game's own guide target; then the treadmill tap boost, every HUD button and panel, and the
// waits a player sits through without input. Each part runs after a finger whose lift never came.
const { DOMCHK } = require('../findings-check.js');
module.exports = async (A) => {
  const P = A.page; const G = (f, a) => A.probe(f, a);
  await A.until(() => typeof window.__rh === 'function' && document.getElementById('tap') && document.getElementById('tap').offsetWidth > 0, null, 90000);
  await G(() => window.__rh()); await A.wait(1500); await A.shot('title');
  const st = () => G(() => { const { core: { S, DATA }, play: { GAME, PLAYER, TUT, INPUT }, fish: { FISH }, shop: { PANEL }, chase: { CHASE }, intro: { TOUR } } = window.__RH;
    return { phase: GAME.phase, tut: S.tut, done: TUT.DONE, speed: S.speed, cash: S.money, fish: FISH.st, panel: PANEL.open || '', chase: !!CHASE.on, tread: !!PLAYER.tread, tour: !!TOUR.on, hand: S.hand.length, farm: S.farm.length, caught: S.caught, lastIn: DATA.lastIn, x: +PLAYER.pos.x.toFixed(1), z: +PLAYER.pos.z.toFixed(1) }; });
  const vis = (id) => G((id) => { const e = document.getElementById(id); if (!e || !e.offsetWidth) return null; const cs = getComputedStyle(e); if (cs.display === 'none' || cs.visibility === 'hidden' || +cs.opacity === 0) return null; const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, id);
  const tapId = async (id) => { const c = await vis(id); if (!c) return false; await A.tap(c[0], c[1]); return true; };
  // the stick: thumb down in the lower left, pushed toward the guide target for ms milliseconds
  const SX = 90, SY = A.page.viewportSize().height - 90, R = 46;
  const stickDir = () => G(() => { const { play: { guideTarget, PLAYER, CAM, NAV } } = window.__RH; const g = guideTarget(); if (!g || !g.to) return null; if (Math.hypot(g.to[0] - PLAYER.pos.x, g.to[1] - PLAYER.pos.z) < 0.6) return null; const r = NAV.route, last = r && r[r.length - 1]; let w = g.to; if (last && Math.hypot(last[0] - g.to[0], last[1] - g.to[1]) < 1.5) w = r.find((q, i) => i > 0 && Math.hypot(q[0] - PLAYER.pos.x, q[1] - PLAYER.pos.z) > 0.7) || g.to; const dx = w[0] - PLAYER.pos.x, dz = w[1] - PLAYER.pos.z, d = Math.hypot(dx, dz) || 1; const y = CAM.yaw, fx = -Math.sin(y), fz = -Math.cos(y), rx = Math.cos(y), rz = -Math.sin(y); const f = (dx * fx + dz * fz) / d, s = (dx * rx + dz * rz) / d; return [s, -f]; });
  const drive = async (ms) => { let d = await stickDir(); if (!d) return false; await A.press(SX, SY); const t0 = Date.now(); while (Date.now() - t0 < ms) { d = await stickDir(); if (!d) break; await A.moveTo(SX + d[0] * R, SY + d[1] * R); await A.wait(120); } await A.lift(); return true; };

  // 1. title -> play
  await A.tapEl('#tap'); await A.wait(400);
  let s = await st(); A.check(['tour', 'play'].includes(s.phase), `TAP TO PLAY starts the game by touch (phase ${s.phase})`);
  const tour0 = Date.now(); await A.until(() => !window.__RH.intro.TOUR.on, null, 8000).catch(() => {}); const tourS = (Date.now() - tour0) / 1000 + 0.4;
  A.check(tourS < 5, `a player who never taps is in control ${tourS.toFixed(1)} s after the start tap, inside the 5 s input window (old tour 5.9 s)`);
  await A.lostLift(180, 300); await A.shot('play-after-lost-lift');
  // 2. the tutorial by touch: answer what the game asks (its own hand hint, the bite, the reel), else walk to its goal
  const guide = () => G(() => { const g = window.__RH.play.guideTarget(); return g ? { tx: g.tx, hand: g.hand || '', mode: g.mode || '', to: !!g.to } : null; });
  const tapSel = async (sel) => { const c = await G((sel) => { const e = sel[0] === '#' || sel[0] === '.' ? document.querySelector(sel) : document.getElementById(sel); if (!e || !e.offsetWidth) return null; const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, sel); if (!c) return false; await A.tap(c[0], c[1]); return true; };
  const seen = new Set(); const tutAt = []; const waits = []; let castAt = 0, biteByBang = null, stuckTicks = 0, lastPos = '';
  const t0 = Date.now();
  while (Date.now() - t0 < 300000) {
    s = await st(); if (s.tut >= s.done) break;
    if (!seen.has(s.tut)) { seen.add(s.tut); tutAt.push(s.tut + '@' + ((Date.now() - t0) / 1000).toFixed(1) + 's/$' + Math.round(s.cash)); await A.shot('tut-' + s.tut); }
    if (s.fish === 'wait' && !castAt) castAt = Date.now();
    if (s.fish === 'bite') { // the "!" shows on the frame after the bite starts, so the tap waits for it
      if (castAt) { waits.push((Date.now() - castAt) / 1000); castAt = 0; }
      if (biteByBang === null) { for (let i = 0; i < 8 && !(await tapId('bite')); i++) await A.wait(40); for (let i = 0; i < 6; i++) { await A.wait(80); biteByBang = (await st()).fish; if (biteByBang !== 'bite') break; } if (biteByBang === 'bite') console.log('  bite tap missed: ' + JSON.stringify(await G(() => { const e = document.getElementById('bite'), r = e.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2, t = document.elementFromPoint(x, y); const { fish: { FISH }, play: { INPUT } } = window.__RH; return { at: [x | 0, y | 0], top: t && (t.id || t.className || t.tagName), hide: e.classList.contains('hide'), t: FISH.t, win: FISH.win, cpd: INPUT.castPointerDown, held: INPUT.castHeld }; }))); await A.shot('bite-tapped'); } else await tapId('bCast');
      continue;
    }
    if (['hook', 'reel'].includes(s.fish)) { await tapId('bCast'); await A.wait(90); continue; }
    if (['cast', 'wait', 'catch', 'recover', 'charge'].includes(s.fish)) { await A.wait(150); continue; }
    if (s.panel === 'pnShop' && await tapSel('#shopList [data-act="run"]')) { await A.wait(500); continue; } // the treadmill stall: Run! steps on the belt
    if (s.panel) { const g = await guide(); if (!(g && g.hand && g.mode === 'tap' && await tapSel(g.hand))) { await A.shot('panel-' + s.panel); await tapSel('#' + s.panel + ' .x') || await tapSel('#' + s.panel + ' .close') || await A.tap(180, 60); } await A.wait(500); continue; }
    if (await vis('cutGo') && await tapId('cutGo')) { await A.wait(300); continue; }
    const g = await guide();
    if (g && g.hand && g.mode === 'tap' && await tapSel(g.hand)) { await A.wait(350); continue; }
    if (await vis('bAct') && !s.chase && await G(() => { const { play: { guideTarget, PLAYER } } = window.__RH, g = guideTarget(); return !g || !g.to || Math.hypot(g.to[0] - PLAYER.pos.x, g.to[1] - PLAYER.pos.z) < 3.5; })) { await tapId('bAct'); await A.wait(400); const s2 = await st(); if (JSON.stringify(s2) !== JSON.stringify(s)) continue; }
    if (!(await drive(1500))) { await A.tap(270, 330); await A.wait(300); }
    const pos = s.x + ',' + s.z + ',' + s.tut; stuckTicks = pos === lastPos ? stuckTicks + 1 : 0; lastPos = pos; if (stuckTicks > 20) break;
    if (stuckTicks === 12) { await A.shot('stuck-' + s.tut); console.log('  stuck', JSON.stringify(s), JSON.stringify(g), JSON.stringify(await G(() => { const { play: { currentSpot, PLAYER }, ftue: { FTUE }, core: { S } } = window.__RH; const sp = currentSpot(); const b = document.getElementById('bAct'); return { sp: sp && { id: sp.id, label: sp.label }, unl: S.unl, q: FTUE.queue, bAct: b.className, farm: S.farm.map((f) => f.kind), held: PLAYER.held && PLAYER.held.kind }; }))); }
  }
  s = await st(); await A.shot('tutorial-done');
  A.check(s.tut >= s.done, `the whole tutorial is finished by touch (step ${s.tut}/${s.done}, ${((Date.now() - t0) / 1000) | 0} s, caught ${s.caught})`);
  A.check(['hook', 'reel', 'catch'].includes(biteByBang), `tapping the "!" itself hooks the bite (state after tap: ${biteByBang})`);
  A.check(waits.length > 0 && Math.max(...waits) <= 3.6, `cast-to-bite waits stay short (${waits.map((w) => w.toFixed(1)).join(', ')} s)`);
  console.log('  state', JSON.stringify(s));
  { const ev = await G(() => (window.__ftue && window.__ftue.ev) || []); const first = {}; for (const [t, n] of ev) if (!(n in first)) first[n] = +(t / 1000).toFixed(1); console.log('  PACE ' + JSON.stringify(first) + ' steps ' + tutAt.join(' ')); }
  // 3. the HUD at 360x780: every visible piece on screen and no two overlapping (the left column, right grid, hint, controls)
  const hudCheck = async (tag) => { const r = await G(() => { const ids = ['pCash', 'pLuck', 'evChip', 'pMis', 'festivalHud', 'tGear', 'tInc', 'tFarm', 'tCodex', 'tRanks', 'tGift', 'hint', 'banner', 'offer', 'hotbar', 'bAct', 'bCast', 'stk', 'meter', 'rareShare'];
    const box = ids.map((id) => { const e = document.getElementById(id); if (!e || !e.offsetWidth) return null; const cs = getComputedStyle(e); if (cs.display === 'none' || cs.visibility === 'hidden' || +cs.opacity < 0.05) return null; const q = e.getBoundingClientRect(); return { id, l: q.left, t: q.top, r: q.right, b: q.bottom }; }).filter(Boolean);
    const out = box.filter((q) => q.l < -1 || q.t < -1 || q.r > innerWidth + 1 || q.b > innerHeight + 1).map((q) => q.id), hit = [];
    for (let i = 0; i < box.length; i++) for (let j = i + 1; j < box.length; j++) { const a = box[i], b = box[j], w = Math.min(a.r, b.r) - Math.max(a.l, b.l), h = Math.min(a.b, b.b) - Math.max(a.t, b.t); if (w > 2 && h > 2) hit.push(a.id + '/' + b.id); }
    const left = box.filter((q) => q.l < 120 && q.t < 400 && ['pCash', 'pSpeed', 'pLuck', 'evChip', 'pMis', 'festivalHud'].includes(q.id)); return { n: box.length, out, hit, leftH: left.length ? Math.round(Math.max(...left.map((q) => q.b)) - Math.min(...left.map((q) => q.t))) : 0 }; });
    A.check(!r.out.length && !r.hit.length, `${tag}: ${r.n} HUD pieces on screen, none clipped (${r.out.join(',') || '-'}), none overlapping (${r.hit.join(',') || '-'}), left column ${r.leftH} px`); };
  for (let i = 0; i < 20 && await vis('cut'); i++) await A.wait(500); // let an unlock card finish first
  await hudCheck('HUD after the tutorial'); await A.shot('hud');
  /* heavy HUD (coordinator review r4: ~35% with speed, festival and 2x2 tiles): the opaque HUD stays at or under 22% of the screen, standing still and on the belt */
  const cover = async (tag) => { /* a modal (Aura Roll, a card) is not the HUD: measure once it is gone and the HUD has settled */ let busy = ''; for (let i = 0; i < 60; i++) { const q = await st(); busy = q.panel || (await vis('cut') ? 'card' : ''); if (!busy) break; await A.wait(500); } if (busy) { console.log(`  NOT ASSESSED ${tag}: ${busy} still open`); return; } await A.wait(1500); const c = (await A.page.evaluate(DOMCHK)).hudCover; A.check(c <= 0.22, `${tag}: opaque HUD covers ${Math.round(c * 100)}% of the screen (max 22%)`); };
  await cover('HUD standing still after the tutorial');
  const rects = (tag) => G((tag) => { const o = {}; for (const id of ['pCash', 'pSpeed', 'pLuck', 'bgLuck', 'pMis', 'evChip', 'festivalHud', 'tGear', 'tInc', 'tFarm', 'tGift', 'hint', 'plate', 'bAct', 'bCast', 'stk', 'hotbar']) { const e = document.getElementById(id); if (!e || !e.offsetWidth || getComputedStyle(e).display === 'none' || +getComputedStyle(e).opacity < 0.05) continue; const q = e.getBoundingClientRect(); o[id] = [q.left, q.top, q.width, q.height].map(Math.round); } console.log('RECTS ' + tag + ' ' + JSON.stringify(o)); return o; }, tag);
  const r0 = await rects('hud'); console.log('  RECTS hud ' + JSON.stringify(r0));
  const slot = []; for (let i = 0; i < 12; i++) { slot.push(await G(() => ['evChip', 'festivalHud'].map((id) => { const e = document.getElementById(id); return !!e && e.offsetWidth > 0 && getComputedStyle(e).display !== 'none' && +getComputedStyle(e).opacity > 0.05; }).join('/'))); await A.wait(1000); }
  A.check(!slot.includes('true/true'), `Golden Spot and the festival badge share one row (12 s: ${[...new Set(slot)].join(' ')})`); await A.shot('hud-slot');
  const lb = r0.bgLuck, lp = r0.pLuck; if (lb && lp) A.check(lb[0] >= lp[0] && lb[1] >= lp[1] && lb[0] + lb[2] <= lp[0] + lp[2] && lb[1] + lb[3] <= lp[1] + lp[3], `the luck boost badge sits inside the Lucky pill (${lb} in ${lp})`);
  const lefts = ['pCash', 'pMis', 'evChip', 'festivalHud'].filter((id) => r0[id]).map((id) => r0[id][0]); A.check(new Set(lefts).size <= 1, `left stack shares one left edge (${lefts.join(',')})`);

  // 4. treadmill: walk to it, step on, then compare speed gained with and without taps
  for (let i = 0; i < 40 && !(await st()).tread; i++) { /* a celebration card (the free Aura Roll's NEW AURA) hides the HUD and stick for its beat; a player waits it out */ for (let k = 0; k < 30 && await vis('cut'); k++) await A.wait(250); const g = await guide(); if ((await st()).panel === 'pnShop' && await tapSel('#shopList [data-act="run"]')) { await A.wait(500); continue; } { const pn = (await st()).panel; if (pn) { /* a panel left open by the last tutorial step (the Rod Shop after the rod buy) is closed the way a player does */ await tapSel('#' + pn + ' .close'); await A.wait(500); continue; } } if (await vis('bAct') && await G(() => { const { play: { guideTarget, PLAYER } } = window.__RH, g = guideTarget(); return !g || !g.to || Math.hypot(g.to[0] - PLAYER.pos.x, g.to[1] - PLAYER.pos.z) < 3.5; })) { await tapId('bAct'); await A.wait(400); continue; } if (g && g.hand && g.mode === 'tap' && await tapSel(g.hand)) { await A.wait(350); continue; } if ((await st()).panel === 'pnShop' && await tapSel('#shopList [data-act="run"]')) { await A.wait(500); continue; } if (!(await drive(1500))) break; }
  s = await st();
  if (s.tread) {
    await A.shot('treadmill'); let a = (await st()).speed; await A.wait(3000); const idle = (await st()).speed - a;
    a = (await st()).speed; for (let i = 0; i < 10; i++) { await A.tap(270, 330); await A.wait(300); } const tapped = (await st()).speed - a;
    A.check(idle > 0 && tapped >= idle * 1.6, `treadmill: 3 s idle +${idle.toFixed(0)} speed, 3 s tapping +${tapped.toFixed(0)}`);
    for (let i = 0; i < 30 && await vis('cut'); i++) await A.wait(500); // a random Golden Run card can play here
    A.check((await st()).tread, 'tapping keeps the player on the belt'); await A.shot('treadmill-tapping'); await cover('HUD on the treadmill'); { const r = await rects('tread'); console.log('  RECTS tread ' + JSON.stringify(r)); }
    /* reuse mode: no lift ever comes, so the press acts through the 450 ms lost-lift fallback plus a frame; poll up to 2 s */ { /* an unlock card (NEW! MISSIONS) can start on the belt and hide the HUD for its beat; a player waits it out */ for (let i = 0; i < 30 && await vis('cut'); i++) await A.wait(250); const t0 = Date.now(); await tapId('bAct'); for (let i = 0; i < 20 && (await st()).tread; i++) await A.wait(100); const offOk = !(await st()).tread; if (!offOk) console.log('  hop-off diag: ' + JSON.stringify(await G(() => { const e = document.getElementById('bAct'), r = e.getBoundingClientRect(), h = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); const { play: { INPUT } } = window.__RH; return { hit: h && (h.id || h.className), txt: e.textContent, cut: !!document.querySelector('.cutting'), act: [INPUT.actDown, INPUT.actUp, INPUT.actHeld, INPUT.act], dream: window.__RH.dream ? window.__RH.dream.DREAM.on : '?' }; }))); A.check(offOk, `HOP OFF leaves the belt by touch (${Date.now() - t0} ms)`); }
    // the free Aura Roll (the tutorial-finish reward) plays once the player is off the belt: check it, then let it close
    { let roll = false; /* the roll waits for any card or beat by design; on a slow host a 3 s beat can take 15 s of wall time, so only cut-free time counts toward the 15 s budget (hard cap 60 s) */ for (let i = 0, w = 0; i < 60 && w < 240 && !roll; w++) { roll = (await st()).panel === 'pnSpin' || await G(() => window.__RH.core.S.rollSeen); if (!roll) { if (!(await G(() => !!window.__RH.cut.CUT.on))) i++; await A.wait(250); } }
      if (!roll) console.log('  roll blocked by ' + JSON.stringify(await G(() => { const R = window.__RH; return { rollT: R.core.S.rollT, seen: R.core.S.rollSeen, panel: R.shop.PANEL.open || '', tread: !!R.play.PLAYER.tread, chase: !!R.chase.CHASE.on, phase: R.play.GAME.phase, cut: !!R.cut.CUT.on, dream: !!R.dream.DREAM.on, due: R.roll.AROLL.due, lastTut: R.roll.AROLL.lastTut, tut: R.core.S.tut }; })));
      A.check(roll, 'the free Aura Roll plays after the tutorial, once off the belt'); if (roll) { await A.shot('aura-roll'); for (let i = 0; i < 30 && (await st()).panel === 'pnSpin'; i++) { await tapSel('#pnSpin'); await A.wait(400); } } }
  } else A.check(false, `the guide leads to the treadmill and it is mounted by touch (${JSON.stringify(s)})`);

  // 5. every HUD button opens its panel by touch and its close button shuts it, after another lost lift
  await A.lostLift(60, 300);
  for (let i = 0; i < 30 && await vis('cut'); i++) await A.wait(500);
  { const o = (await st()).panel; if (o) { console.log('  (closing ' + o + ' first)'); await tapSel('#' + o + ' .close'); await A.wait(500); } }
  for (const [b, pn] of [['tGear', 'pnSet'], ['tInc', 'pnInc'], ['tFarm', 'pnFarm'], ['tCodex', 'pnCodex'], ['tRanks', 'pnRanks'], ['tGift', 'pnGift']]) {
    const locked = await G((b) => { const e = document.getElementById(b); return !e || !e.offsetWidth || e.classList.contains('lock'); }, b);
    if (locked) { console.log('  (' + b + ' locked or hidden)'); continue; }
    /* a player waits out a celebration card (the HUD is hidden under it) before the next button */
    for (let i = 0; i < 30 && await vis('cut'); i++) await A.wait(250);
    await tapId(b); await A.wait(500); const open = (await st()).panel; A.check(open === pn, `${b} opens ${pn} by touch (open: ${open || 'none'})`); await A.shot('panel-' + pn);
    for (let i = 0; i < 30 && await vis('cut'); i++) await A.wait(250);
    await tapSel('#' + pn + ' .close'); await A.wait(500); A.check(!(await st()).panel, `${pn} closes by its close button by touch`);
  }
  // a tap on the dim area outside an open panel closes it, and nothing under the panel fires (cast, stick, buttons)
  for (const [b, pn] of [['tGear', 'pnSet'], ['tFarm', 'pnFarm'], ['tGift', 'pnGift']]) {
    if (!(await vis(b))) continue; await tapId(b); await A.wait(500); if ((await st()).panel !== pn) continue;
    for (let i = 0; i < 30 && await vis('cut'); i++) await A.wait(250); /* a card over the open panel takes the outside tap first; wait it out like a player */ const vh = P.viewportSize().height; let pt = null;
    for (const [x, y] of [[340, vh - 20], [180, vh - 12], [20, vh - 20], [340, 12]]) if (await G(([x, y, pn]) => document.elementFromPoint(x, y) === document.getElementById(pn), [x, y, pn])) { pt = [x, y]; break; }
    if (!pt) { console.log('  dim diag: ' + JSON.stringify(await G(([vh]) => [[340, vh - 20], [180, vh - 12], [20, vh - 20], [340, 12]].map(([x, y]) => { const e = document.elementFromPoint(x, y); return e ? (e.id || e.className || e.tagName) + '' : null; }).concat([document.documentElement.className]), [vh]))); await A.shot('dim-miss-' + pn); A.check(false, `${pn}: found a dim area outside the panel to tap`); continue; }
    const s0 = await st(); await A.tap(pt[0], pt[1]); await A.wait(500); const s1 = await st();
    const under = await G(() => ({ stick: !!window.__RH.play.INPUT.stick, cast: !!window.__RH.play.INPUT.castPointerDown }));
    A.check(!s1.panel && s1.fish === 'idle' && s1.fish === s0.fish && !under.stick && !under.cast, `tap outside ${pn} at ${pt} closes it and fires nothing under it (panel ${s1.panel || 'none'}, fish ${s1.fish}, stick ${under.stick}, cast ${under.cast})`);
    if (s1.panel) await tapSel('#' + s1.panel + ' .close');
  }
  await A.shot('after-outside-taps');
  const before = await st(); let push = 0, walked = 0; for (const dy of [-R, R]) { const a0 = await st(); await A.press(SX, SY); for (let i = 0; i < 8; i++) { await A.moveTo(SX + (i % 2 ? 2 : 0), SY + dy); await A.wait(120); } push = Math.max(push, await G(() => { const I = window.__RH.play.INPUT; return I.stick ? Math.hypot(I.fwd, I.str) : 0; })); await A.lift(); const a1 = await st(); walked = Math.max(walked, Math.hypot(a1.x - a0.x, a1.z - a0.z)); } const after = await st();
  A.check(push > 0.5 && walked > 0.5, `the stick still walks after the second lost lift (stick ${push.toFixed(2)}, best push ${walked.toFixed(2)} m, ${before.x},${before.z} -> ${after.x},${after.z})`); // up then down can cancel out, so each push counts on its own
  // 6. input heartbeat: the game saw every touch we made (its own last-input clock moved during the run)
  A.check(after.lastIn > before.lastIn, 'touches reach the game input clock (DATA.lastIn advanced)');
  await A.shot('end'); console.log('  final', JSON.stringify(await st()));
};
