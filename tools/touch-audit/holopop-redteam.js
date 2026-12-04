// Red-team probes for HoloPop Card Shop Studio, run through tools/touch-audit/audit.js (real CDP touch).
// Each probe records a check; a FAIL here is a defect finding, not a harness error.
module.exports = async (A) => {
  const G = (f, a) => A.probe(f, a);
  // every screen shot is also checked for system emoji in visible text: emoji differ per phone and read as generic,
  // so the game draws its own icon set (round 5 red team)
  const emoji = () => { const out = []; const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let n; while ((n = w.nextNode())) { if (/\p{Extended_Pictographic}/u.test(n.nodeValue) && n.parentElement && n.parentElement.getClientRects().length) out.push(n.nodeValue.trim().slice(0, 16)); } return out; };
  const shot0 = A.shot;
  A.shot = async (name) => { const f = await shot0(name); const e = await G(emoji); if (e.length) A.check(false, `no system emoji on screen "${name}": ${JSON.stringify(e)}`); return f; };
  const key = await G(() => { const d = new Date(); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; });
  const base = (o = {}) => Object.assign({ v: 1, coins: 2000, flakes: 400, level: 8, xp: 0, owned: Array.from({ length: 30 }, (_, i) => [i < 24 ? 2 : 0, 1 + (i % 4)]), display: [-1, -1, -1], packsOpened: 9, pity: { epic: 0, foil: 0 }, chests: [0, 0, 0, 0, 0], prism: { card: -1, t: 0 }, vip: { day: 7, last: key }, decor: [0, 0, 0, 0], sales: 9, clashWins: 1, best: 0, tut: { rip: true, sold: true, show: true, polish: true, skip: false }, lastSeen: Date.now() - 3600000 }, o);
  const boot = async (save, play = true) => {
    await A.page.addInitScript((s) => { window.__preset = s ? JSON.parse(s) : null; }, save ? JSON.stringify(save) : '');
    await A.page.reload();
    await A.until(() => window.__hp && document.querySelector('#play') && !document.querySelector('#play[hidden]'), null, 25000);
    await A.wait(600);
    if (play) { await A.tapEl('#play'); await A.until(() => window.__hp.mode !== 'title', null, 10000); await A.wait(1200); }
  };
  const swipeUp = async (sel) => {
    const r = await G((s) => { const e = document.querySelector(s); if (!e) return null; const q = e.getBoundingClientRect(); return [q.left + q.width / 2, q.top + q.height / 2]; }, sel);
    if (!r) return false;
    await A.drag(Array.from({ length: 10 }, (_, i) => [r[0], r[1] - i * 14]), 16);
    return true;
  };

  // 1. Scrolling the Packs list with a finger that starts on a buy button
  await boot(base());
  await A.tapEl('[data-k=packs]');
  await A.until(() => !!document.querySelector('[data-sid="4"]'));
  await A.wait(400);
  await A.shot('packs-sheet-lv8');
  const p0 = await G(() => window.__hp.s.packsOpened);
  await swipeUp('[data-sid="2"]');
  await A.wait(800);
  A.check(await G((p) => window.__hp.s.packsOpened === p, p0), 'a scroll swipe on the Packs list does not buy a pack');
  await A.shot('after-packs-scroll');

  // 2. Scrolling the Prism list: does a scroll lock a card in the Prism Box for 12 h?
  await boot(base());
  await A.tapEl('[data-k=box]');
  await A.until(() => !!document.querySelector('.sheet .cell'));
  await A.wait(400);
  await A.shot('prism-sheet');
  await swipeUp('.sheet .cell:nth-child(2)');
  await A.wait(800);
  A.check(await G(() => window.__hp.s.prism.card < 0), 'a scroll swipe on the Prism list does not lock a card in the box');
  await A.shot('after-prism-scroll');

  // 3. Showcase list scroll
  await boot(base());
  const sr = await G(() => window.__hp.standRect(0));
  await A.tap(sr.x + sr.w / 2, sr.y + sr.h / 2);
  await A.until(() => !!document.querySelector('.cardgrid .cell'));
  await A.wait(400);
  await swipeUp('.cardgrid .cell:nth-child(2)');
  await A.wait(1500);
  A.check(await G(() => window.__hp.s.display[0] < 0), 'a scroll swipe on the Showcase list does not place a card');

  // 4. VIP gift pack survives the app closing before the reward sheet is closed
  await boot(base({ vip: { day: 1, last: '2000-1-1' }, level: 3 }));
  let vipOk = false;
  for (let i = 0; i < 30 && !vipOk; i++) { vipOk = await G(() => !!document.querySelector('.hg.gift')); if (!vipOk) await A.wait(500); }
  A.check(vipOk, 'a returning player meets the VIP at the window');
  if (vipOk) {
    const before = await G(() => window.__hp.s.packsOpened);
    await A.tapEl('.hg.gift');
    await A.until(() => !!document.querySelector('#rok'), null, 5000);
    await A.wait(300);
    await A.shot('vip-day2-sheet');
    A.check(await G(() => document.querySelectorAll('.reward .it').length >= 2), 'VIP day 2 sheet lists its gifts (pack + mat)');
    const snap = await G(() => (window.__writes || []).slice(-1)[0]);
    // the app is closed here: reload from the last save
    await boot(snap, false);
    A.check(await G((b) => window.__hp.s.packsOpened > b || JSON.stringify(window.__hp.s).includes('pend'), before), 'the VIP pack is not lost when the app closes before Collect');
  }

  // 5. Skip tutorial by touch on a fresh save, and it stays skipped
  await boot(null);
  await A.until(() => !!document.querySelector('.skip'), null, 8000);
  await A.tapEl('.skip');
  await A.wait(800);
  A.check(await G(() => !document.querySelector('.spot') && window.__hp.s.tut.skip), 'Skip ends the tutorial by touch');
  await A.shot('after-skip');
  await A.wait(1200);
  const after = await G(() => ({ mode: window.__hp.mode, coins: window.__hp.s.coins, opened: window.__hp.s.packsOpened, goal: (document.querySelector('.goal') || {}).textContent }));
  A.check(after.mode === 'pack' || after.opened > 0 || after.coins >= 20, 'a player who skips still has a way to get a first pack: ' + JSON.stringify(after));
  await A.shot('skip-next');

  // 6. Level up beat and series unlock
  await boot(base({ level: 1, xp: 38, owned: Array.from({ length: 30 }, (_, i) => [i < 6 ? 3 : 0, 1]), coins: 0, packsOpened: 3 }));
  let cu = false;
  for (let i = 0; i < 30 && !cu; i++) { cu = await G(() => !!document.querySelector('.hg.ok') && window.__hp.cu); if (!cu) await A.wait(500); }
  if (cu) {
    await A.tapEl('.hg.ok');
    await A.wait(700);
    await A.shot('levelup-beat');
    await A.wait(2500);
    await A.shot('levelup-after');
    A.check(await G(() => window.__hp.s.level === 2), 'a sale crosses level 2');
  } else A.check(false, 'a visitor came to sell to');

  // 7. Album chest by touch
  await boot(base({ owned: Array.from({ length: 30 }, (_, i) => [i < 6 ? 1 : 0, 1]), level: 2 }));
  await A.tapEl('[data-k=album]');
  await A.until(() => window.__hp.mode === 'album');
  await A.wait(800);
  await A.shot('album-full-page');
  const ch = await G(() => { const e = document.querySelector('#ach'); if (!e) return null; const q = e.getBoundingClientRect(); return [q.left + q.width / 2, q.top + q.height / 2]; });
  if (ch) { await A.tap(ch[0], ch[1]); await A.wait(1500); await A.shot('chest-open'); }
  A.check(await G(() => window.__hp.s.chests[0] === 1), 'a full album page opens its chest by touch');

  // 8. Decor buy, mute toggle and the late game
  await boot(base({ coins: 1000 }));
  await A.tapEl('[data-k=more]');
  await A.until(() => !!document.querySelector('[data-m=decor]'));
  await A.tapEl('[data-m=decor]');
  await A.until(() => !!document.querySelector('[data-i="0"]'));
  await A.tapEl('[data-i="0"]');
  await A.wait(2200);
  A.check(await G(() => window.__hp.s.decor[0] === 1), 'decor buys by touch');
  await A.shot('decor-bought');
  await A.tapEl('[data-k=more]');
  await A.until(() => !!document.querySelector('[data-m=sound]'));
  await A.tapEl('[data-m=sound]');
  await A.wait(300);
  A.check(await G(() => window.__hp.s.mute === true), 'Sound toggles mute by touch');

  // 9. The finished collector: what is left to do
  const all = base({ owned: Array.from({ length: 30 }, () => [3, 6]), chests: [1, 1, 1, 1, 1], decor: [1, 1, 1, 1], coins: 50000, flakes: 9000, display: [29, 23, 17] });
  await boot(all);
  await A.wait(2500);
  await A.shot('endgame-shop');
  const g = await G(() => (document.querySelector('.goal') || {}).textContent || '');
  A.check(!!g.trim(), 'the finished collector still has a goal line: "' + g.trim() + '"');
};
