// Reel & Hatch Wave 2 touch steps (run with STEPS=reel-and-hatch-vault.js through reel-and-hatch.sh): a player past
// the tutorial whose Tide Vault is full walks to it by stick (the game's own guide), opens it with the action button
// by touch, sees the egg reveal and gets the egg in hand; then the vault shows its countdown and refuses a second open.
module.exports = async (A) => {
  const G = (f, a) => A.probe(f, a);
  await A.until(() => typeof window.__rh === 'function' && document.getElementById('tap') && document.getElementById('tap').offsetWidth > 0, null, 90000);
  await G(() => window.__rh());
  const vis = (id) => G((id) => { const e = document.getElementById(id); if (!e || !e.offsetWidth) return null; const cs = getComputedStyle(e); if (cs.display === 'none' || cs.visibility === 'hidden' || +cs.opacity === 0) return null; const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, id);
  const calm = async () => { for (let i = 0; i < 30 && await vis('cut'); i++) await A.wait(500); }; // unlock and Golden Run cards finish first
  const SX = 90, SY = A.page.viewportSize().height - 90, R = 46;
  const stickDir = () => G(() => { const { play: { guideTarget, PLAYER, CAM, NAV } } = window.__RH; const g = guideTarget(); if (!g || !g.to) return null; if (Math.hypot(g.to[0] - PLAYER.pos.x, g.to[1] - PLAYER.pos.z) < 0.8) return null; const r = NAV.route, last = r && r[r.length - 1]; let w = g.to; if (last && Math.hypot(last[0] - g.to[0], last[1] - g.to[1]) < 1.5) w = r.find((q, i) => i > 0 && Math.hypot(q[0] - PLAYER.pos.x, q[1] - PLAYER.pos.z) > 0.7) || g.to; const dx = w[0] - PLAYER.pos.x, dz = w[1] - PLAYER.pos.z, d = Math.hypot(dx, dz) || 1; const y = CAM.yaw, fx = -Math.sin(y), fz = -Math.cos(y), rx = Math.cos(y), rz = -Math.sin(y); return [(dx * rx + dz * rz) / d, -(dx * fx + dz * fz) / d]; });
  const st = () => G(() => { const { core: { S }, play: { PLAYER, currentSpot, guideTarget }, shop: { PANEL } } = window.__RH; const sp = currentSpot(), g = guideTarget(); return { vault: S.vault, hand: S.hand.length, panel: PANEL.open || '', spot: sp && sp.id, label: sp && sp.label, guide: g && g.tx, x: +PLAYER.pos.x.toFixed(1), z: +PLAYER.pos.z.toFixed(1) }; });
  await A.tapEl('#tap'); await A.wait(400);
  await A.until(() => !window.__RH.intro.TOUR.on, null, 8000).catch(() => {});
  await A.lostLift(180, 300);
  // a returning player: tutorial done, everything unlocked, an empty hand, the first vault started 3 h ago (full)
  await G(() => { const { core: { S }, play: { TUT } } = window.__RH; S.tut = TUT.DONE; S.unl = 0xffff; S.hand = []; S.vault = { n: 0, at: Date.now() - 3 * 3600e3 }; S.dreamSeen = true; const R = window.__RH; if (R.dream.DREAM.on) R.dream.DREAM.on = false; }); // the Golden Run sprint is not this test's subject
  await A.wait(600); await calm();
  let s = await st(); A.check(s.guide === 'OPEN THE TIDE VAULT', `a full vault leads the guide (guide "${s.guide}")`);
  // a lost lift keeps the stick up to 600 ms: count the arrival only once the hero has stopped there
  for (let i = 0; i < 40; i++) { if ((await st()).spot === 'vault') { await A.wait(800); if ((await st()).spot === 'vault') break; } await calm(); let d = await stickDir(); if (!d) break; await A.press(SX, SY); const t0 = Date.now(); while (Date.now() - t0 < 1200) { d = await stickDir(); if (!d) break; await A.moveTo(SX + d[0] * R, SY + d[1] * R); await A.wait(120); } await A.lift(); }
  await A.wait(500); await calm(); s = await st();
  A.check(s.spot === 'vault' && s.label === 'Open', `walked to the vault by touch; button says "${s.label}" (at ${s.x},${s.z})`);
  await A.shot('vault-full');
  let b = null; for (let i = 0; i < 10 && !(b = await vis('bAct')); i++) { await calm(); await A.wait(300); } // a card can hide the controls for a moment
  A.check(!!b, 'action button visible at the vault');
  if (b) await A.tap(b[0], b[1]);
  await A.wait(700); s = await st();
  if (s.panel !== 'pnSpin' && await vis('cut')) { await calm(); const b1 = await vis('bAct'); if (b1) await A.tap(b1[0], b1[1]); await A.wait(700); s = await st(); } // a random card covered the first tap
  A.check(s.panel === 'pnSpin', `tapping the button opens the egg reveal (panel ${s.panel})`);
  await A.shot('vault-spin');
  await A.until(() => !window.__RH.shop.PANEL.open, null, 12000).catch(() => {});
  await A.wait(600); await calm(); s = await st();
  A.check(s.hand === 1 && s.vault.n === 1, `the egg is in hand (${s.hand}) and vault 2 started (n ${s.vault.n})`);
  const egg = await G(() => { const { core: { S } } = window.__RH; return S.hand[0] && S.hand[0].id; });
  A.check(!!egg, `vault egg id ${egg}`);
  const fz = await G(() => { const { core: { S } } = window.__RH; const n = Date.now(); return [(S.boosts.luck2 || 0) - n, (S.boosts.speed2 || 0) - n]; });
  A.check(fz[0] > 280e3 && fz[1] > 280e3, `opening the vault starts the Tide Frenzy: x2 Luck ${Math.round(fz[0] / 1e3)} s, x2 Speed ${Math.round(fz[1] / 1e3)} s`);
  const pl = await G(() => { const e = document.getElementById('plate'); const sp = e.querySelector('span'), b = e.querySelector('b'); return { fit: e.scrollWidth <= e.clientWidth + 1, lines: sp && b && b.getBoundingClientRect().top > sp.getBoundingClientRect().top + 4 ? 2 : 1, fs: getComputedStyle(e).fontSize, tx: e.textContent }; });
  A.check(pl.fit && pl.lines === 2, `item plate fits: "${pl.tx}" in ${pl.lines} lines at ${pl.fs}`);
  A.check(s.label && /\d/.test(s.label) && s.guide !== 'OPEN THE TIDE VAULT', `then a countdown on the button ("${s.label}") and the guide moves on ("${s.guide}")`);
  await A.shot('vault-countdown');
  const b2 = await vis('bAct'); if (b2) await A.tap(b2[0], b2[1]); await A.wait(500); s = await st();
  A.check(s.hand === 1 && s.panel === '', 'a second tap does not open it again');
  // weekly Festival checklist: three lanterns caught this week, so goal 1 is ready to claim
  await G(() => { const { core: { S } } = window.__RH; S.fw = { wk: S.fw ? S.fw.wk : 1, l: 3, h: 0, d: 1, got: 0 }; });
  await A.wait(800); await calm();
  for (let i = 0; i < 24 && !(await G(() => { const e = document.getElementById('festivalHud'); return e && e.classList.contains('on') && !e.classList.contains('slotOff') && e.classList.contains('fwReady'); })); i++) await A.wait(500);
  const fb = await vis('festivalHud'); A.check(!!fb, 'festival badge shows "REWARD READY! Tap"');
  const bt = await G(() => { const t = document.querySelector('#festivalHud .fhT'), l = document.querySelector('#festivalHud .fwLine'); return t && l && { fit: t.scrollWidth <= t.clientWidth + 1, one: t.getBoundingClientRect().height < 20, below: l.getBoundingClientRect().top >= t.getBoundingClientRect().bottom - 2, fs: t.style.fontSize || '12px' }; });
  A.check(!!bt && bt.fit && bt.one && bt.below, `badge title on one line (${bt && bt.fs}) with the goal line under it`);
  await A.shot('festival-badge-ready');
  await G(() => { window.__evs = []; for (const t of ['pointerdown', 'pointerup', 'click', 'touchend']) document.addEventListener(t, (e) => window.__evs.push(t + ':' + (e.target.id || e.target.className) + ':' + (e.pointerType || '') + ':' + (e.isPrimary === undefined ? '' : e.isPrimary) + ':' + e.defaultPrevented), true); });
  if (fb) await A.tap(fb[0], fb[1]);
  await A.wait(600); s = await st(); A.check(s.panel === 'pnFest', `tapping the badge opens the festival goals (panel ${s.panel})`);
  if (s.panel !== 'pnFest') console.log('  events', JSON.stringify(await G(() => window.__evs)), JSON.stringify(fb), await G((p) => { const e = document.elementFromPoint(p[0], p[1]); return e && (e.id || e.className); }, fb));
  await A.shot('festival-goals');
  const cash0 = await G(() => window.__RH.core.S.money);
  const cb = await G(() => { const e = document.querySelector('#fwList [data-act="fw:0"]'); if (!e || e.disabled) return null; const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; });
  A.check(!!cb, 'CLAIM button is live on the ready goal');
  const prog = await G(() => [...document.querySelectorAll('#fwList .fwProg')].map((e) => e.textContent));
  A.check(prog.length === 2 && prog.every((t) => /^\d\/\d$/.test(t)), `unfinished goals show progress, not a button (${prog.join(', ')})`);
  if (cb) await A.tap(cb[0], cb[1]);
  await A.wait(600);
  const after = await G(() => { const { core: { S } } = window.__RH; const e = document.querySelector('#fwList .fwProg[data-fw="0"]'); return { cash: S.money, got: S.fw.got, btns: document.querySelectorAll('#fwList button').length, tx: e && e.textContent, done: !!(e && e.classList.contains('done')) }; });
  A.check(after.cash > cash0 && after.got === 1 && after.done && after.btns === 0, `CLAIM pays $${after.cash - cash0} and turns into "${after.tx}"; no dead buttons left (${after.btns})`);
  await A.shot('festival-claimed');
  const cl = await vis('pnFest') && await G(() => { const e = document.querySelector('#pnFest .close'); const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; });
  if (cl) await A.tap(cl[0], cl[1]);
  await A.wait(500); s = await st(); A.check(s.panel === '', 'close button closes the goals panel');
};
