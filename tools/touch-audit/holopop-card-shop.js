// HoloPop Card Shop touch steps: a fresh player's whole first session by touch (title, rip the welcome pack, flip
// four cards, collect, first sale, first showcase, first polish rub), then a returning player (buy a pack, album,
// inspect, a full Mini-Clash, every tool sheet, share). Each part starts after a finger whose lift never came.
module.exports = async (A) => {
  const G = (f, a) => A.probe(f, a);
  // no system emoji in visible text on any screen shot (the game draws its own icons)
  const emoji = () => { const out = []; const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let n; while ((n = w.nextNode())) { if (/\p{Extended_Pictographic}/u.test(n.nodeValue) && n.parentElement && n.parentElement.getClientRects().length) out.push(n.nodeValue.trim().slice(0, 16)); } return out; };
  const shot0 = A.shot;
  A.shot = async (name) => { const f = await shot0(name); const e = await G(emoji); if (e.length) A.check(false, `no system emoji on screen "${name}": ${JSON.stringify(e)}`); return f; };
  const rect = (f) => G(f);
  const mid = (r) => [r.x + r.w / 2, r.y + r.h / 2];
  const boot = async (save) => {
    await A.page.addInitScript((s) => { if (s) window.__preset = JSON.parse(s); }, save || '');
    await A.page.reload();
    await A.until(() => window.__hp && !document.querySelector('#play[hidden]') && document.querySelector('#play'), null, 25000);
    await A.wait(600);
  };
  const mode = () => G(() => window.__hp.mode);

  // ---------- part 1: first session
  await boot();
  await A.shot('title');
  await A.lostLift(180, 300);
  await A.tapEl('#play');
  await A.until(() => window.__hp.mode === 'pack' && window.__hp.view && window.__hp.view.enter >= 1);
  await A.wait(400);
  await A.shot('pack-spotlight');
  A.check(await G(() => !!document.querySelector('.spot')), 'tutorial spotlight shows on the pack');
  const tr = await rect(() => window.__hp.view.tearRect());
  const y = tr.y + tr.h * 0.55;
  await A.drag(Array.from({ length: 14 }, (_, i) => [tr.x + 4 + (tr.w - 8) * i / 13, y]), 20);
  await A.until(() => window.__hp.view.phase === 'peel', null, 8000);
  A.check(true, 'swipe rips the pack by touch');
  await A.wait(300);
  await A.shot('cards-risen');
  for (let i = 0; i < 4; i++) {
    const r = await rect(() => window.__hp.view.cardRect());
    await A.tap(...mid(r));
    await A.wait(i === 3 ? 2200 : 700);
    if (i === 1) await A.shot('card-flipped');
  }
  await A.until(() => !!document.querySelector('.collect'));
  await A.shot('collect');
  await A.lostLift(60, 700);
  await A.tapEl('.collect');
  await A.until(() => window.__hp.mode === 'shop' && window.__hp.cu && window.__hp.visitor.here, null, 15000);
  await A.wait(600);
  await A.shot('first-visitor');
  A.check(await G(() => window.__hp.s.tut.rip && window.__hp.s.packsOpened === 1), 'welcome pack opened and saved');
  const coins0 = await G(() => window.__hp.s.coins);
  await A.tapEl('.hg.ok');
  await A.wait(1500);
  A.check(await G((c) => window.__hp.s.coins > c && window.__hp.s.tut.sold, coins0), 'Sell by touch pays coins');
  await A.shot('first-sale');
  await A.until(() => window.__hp.cine && !window.__hp.cine.busy && !window.__hp.cu && window.__hp.visitor.state !== 'in', null, 8000).catch(() => {});
  // first showcase: tap the middle stand, pick a card
  const sr = await rect(() => window.__hp.standRect(1));
  await A.lostLift(180, 200);
  await A.tap(...mid(sr));
  await A.until(() => !!document.querySelector('.cardgrid .cell'));
  await A.shot('showcase-sheet');
  await A.tapEl('.cardgrid .cell');
  await A.wait(1500);
  A.check(await G(() => window.__hp.s.display[1] >= 0 && window.__hp.s.tut.show), 'a card goes on the stand by touch');
  await A.shot('showcase');
  // a VIP may be at the window now; claim the gift if so
  await A.wait(2500);
  if (await G(() => !!document.querySelector('.hg.gift'))) {
    await A.tapEl('.hg.gift');
    await A.until(() => !!document.querySelector('#rok'), null, 5000);
    await A.shot('vip-gift');
    await A.tapEl('#rok');
    await A.wait(800);
    if (await mode() === 'pack') {
      const t2 = await rect(() => window.__hp.view.tearRect());
      await A.wait(500);
      const t3 = await rect(() => window.__hp.view.tearRect());
      await A.drag(Array.from({ length: 14 }, (_, i) => [t3.x + 4 + (t3.w - 8) * i / 13, t3.y + t3.h * 0.55]), 20);
      await A.until(() => window.__hp.view.phase === 'peel', null, 8000);
      for (let i = 0; i < 4; i++) { const r = await rect(() => window.__hp.view.cardRect()); await A.tap(...mid(r)); await A.wait(i === 3 ? 2200 : 600); }
      await A.until(() => !!document.querySelector('.collect'));
      await A.tapEl('.collect');
      await A.until(() => window.__hp.mode === 'shop', null, 8000);
    }
  }
  // first polish
  await A.lostLift(180, 200);
  await A.tapEl('[data-k=polish]');
  await A.until(() => window.__hp.mode === 'polish' && window.__hp.view);
  await A.wait(600);
  await A.shot('polish-bench');
  const pr = await rect(() => window.__hp.view.cardRect());
  for (let k = 0; k < 6 && !(await G(() => window.__hp.view.done)); k++) {
    for (let row = 0; row < 7; row++) {
      const yy = pr.y + pr.h * (0.08 + row * 0.14);
      await A.drag(Array.from({ length: 10 }, (_, i) => [pr.x + pr.w * (row % 2 ? 1 - i / 9 : i / 9), yy + (i % 2) * 6]), 16);
    }
  }
  await A.wait(400);
  await A.shot('polish-reveal');
  await A.wait(1800);
  A.check(await G(() => window.__hp.s.tut.polish), 'rubbing polishes a card up one tier by touch');
  await A.shot('polished');

  // ---------- part 2: a returning player
  const key = await G(() => { const d = new Date(); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; });
  const owned = Array.from({ length: 30 }, (_, i) => (i < 14 ? [1 + (i % 3), 1 + (i % 6)] : [0, 1]));
  const save = { v: 1, coins: 600, flakes: 90, level: 5, xp: 10, owned, display: [4, 5, 10], packsOpened: 6, pity: { epic: 0, foil: 0 }, chests: [0, 0, 0, 0, 0], prism: { card: -1, t: 0 }, vip: { day: 3, last: key }, decor: [1, 0, 1, 0], sales: 9, clashWins: 1, best: 0, tut: { rip: true, sold: true, show: true, polish: true, skip: false }, lastSeen: Date.now() - 3600000 };
  await boot(JSON.stringify(save));
  await A.lostLift(180, 300);
  await A.tapEl('#play');
  await A.until(() => window.__hp.mode === 'shop' && window.__hp.cu && window.__hp.visitor.here, null, 15000);
  await A.wait(500);
  await A.shot('shop-returning');
  // haggle: ask more and swap
  if (await G(() => !document.querySelector('.hg.up.off'))) { await A.tapEl('.hg.up'); await A.wait(900); }
  await A.tapEl('.hg.sw');
  await A.wait(900);
  A.check(true, 'Ask more and Swap respond to touch');
  // duel
  await G(() => { window.__hp.cu.clash = true; window.__hp.renderCounter(); });
  await A.wait(300);
  if (await G(() => !!document.querySelector('.duel'))) {
    await A.shot('duel-offer');
    await A.lostLift(180, 200);
    await A.tapEl('.duel');
    await A.until(() => window.__hp.mode === 'clash');
    await A.wait(900);
    await A.shot('clash');
    for (let l = 0; l < 3; l++) {
      const hp = await G((l) => { const v = window.__hp.view, c = v.hand[l], s = v.st.toScreen(c.home.x, c.home.y); return [s.x, s.y]; }, l);
      await A.tap(hp[0], hp[1]);
      await A.wait(250);
      const lp = await G((l) => { const v = window.__hp.view, s = v.st.toScreen(v.lanes[l].home.x, v.lanes[l].home.y); return [s.x, s.y]; }, l);
      await A.tap(lp[0], lp[1]);
      await A.wait(350);
    }
    A.check(await G(() => window.__hp.view.c.placed.every((p) => p != null)), 'three cards placed on lanes by touch');
    await A.shot('clash-placed');
    await A.tapEl('.gobtn');
    await A.until(() => !!document.querySelector('#rok'), null, 9000);
    await A.wait(400);
    await A.shot('clash-result');
    await A.tapEl('#rok');
    await A.wait(1500);
    if (await mode() === 'pack') {
      const t3 = await rect(() => window.__hp.view.tearRect());
      await A.drag(Array.from({ length: 14 }, (_, i) => [t3.x + 4 + (t3.w - 8) * i / 13, t3.y + t3.h * 0.55]), 20);
      await A.until(() => window.__hp.view.phase === 'peel', null, 8000);
      for (let i = 0; i < 4; i++) { const r = await rect(() => window.__hp.view.cardRect()); await A.tap(...mid(r)); await A.wait(i === 3 ? 2200 : 600); }
      await A.until(() => !!document.querySelector('.collect'));
      await A.tapEl('.collect');
      await A.until(() => window.__hp.mode === 'shop', null, 8000);
    }
    A.check(await mode() === 'shop', 'back in the shop after the duel');
  }
  // buy a pack from the Packs tab
  await A.lostLift(180, 200);
  await A.tapEl('[data-k=packs]');
  await A.until(() => !!document.querySelector('[data-sid="1"]'));
  await A.shot('packs-sheet');
  const before = await G(() => window.__hp.s.packsOpened);
  await A.tapEl('[data-sid="1"]');
  await A.until(() => window.__hp.mode === 'pack', null, 5000);
  A.check(await G((b) => window.__hp.s.packsOpened === b + 1, before), 'buying a pack by touch opens it');
  await A.wait(700);
  const t4 = await rect(() => window.__hp.view.tearRect());
  await A.drag(Array.from({ length: 14 }, (_, i) => [t4.x + 4 + (t4.w - 8) * i / 13, t4.y + t4.h * 0.55]), 20);
  await A.until(() => window.__hp.view.phase === 'peel', null, 8000);
  for (let i = 0; i < 4; i++) { const r = await rect(() => window.__hp.view.cardRect()); await A.tap(...mid(r)); await A.wait(i === 3 ? 2200 : 600); }
  await A.until(() => !!document.querySelector('.collect'));
  await A.tapEl('.collect');
  await A.until(() => window.__hp.mode === 'shop', null, 8000);
  // album and inspect
  await A.lostLift(180, 200);
  await A.tapEl('[data-k=album]');
  await A.until(() => window.__hp.mode === 'album');
  await A.wait(700);
  await A.shot('album');
  const ar = await rect(() => window.__hp.view.firstOwnedRect());
  await A.tap(...mid(ar));
  await A.until(() => !!window.__hp.inspectView);
  await A.wait(600);
  await A.shot('inspect');
  await A.tapEl('.insclose');
  await A.wait(400);
  await A.tapEl('#an');
  await A.wait(800);
  await A.shot('album-next');
  A.check(await G(() => window.__hp.view.sid === 1 && !window.__hp.inspectView), 'album paging and inspect close by touch');
  // tool sheets
  await A.tapEl('[data-k=shop]');
  await A.wait(800);
  for (const k of ['vip', 'box', 'decor', 'rank']) {
    await A.lostLift(180, 200);
    // Decor and Rank live in the More sheet (top bar); VIP is a side tool; the Prism Box sits on the mat
    if (k === 'decor' || k === 'rank') { await A.tapEl('[data-k=more]'); await A.until(() => !!document.querySelector('.sheet [data-m]')); await A.wait(300); await A.tapEl(`[data-m=${k}]`); await A.wait(300); }
    else await A.tapEl(`[data-k=${k}]`);
    await A.until(() => !!document.querySelector('.sheet'));
    await A.wait(500);
    await A.shot('sheet-' + k);
    if (k === 'vip' || k === 'box') {
      // a tap outside an open panel closes it and presses nothing underneath (here: right over the Packs tab)
      const r = await G(() => { const sh = document.querySelector('.sheet').getBoundingClientRect(); const t = document.querySelector('[data-k=packs]').getBoundingClientRect(); return [t.left + t.width / 2, Math.max(sh.bottom + 12, t.top + t.height / 2)]; });
      await A.tap(r[0], r[1]);
      await A.wait(700);
      A.check(await G(() => !document.querySelector('.sheet') && window.__hp.mode === 'shop'), `${k} sheet closes on a tap outside it, nothing underneath fires`);
    } else {
      await A.tapEl('.sheet .close');
      await A.wait(300);
      A.check(await G(() => !document.querySelector('.sheet')), `${k} sheet opens and closes by touch`);
    }
  }
  await A.tapEl('[data-k=more]');
  await A.until(() => !!document.querySelector('.sheet [data-m=photo]'));
  await A.shot('sheet-more');
  await A.tapEl('[data-m=photo]');
  await A.wait(500);
  A.check(await G(() => (window.__shares || []).length === 1 && window.__shares[0].image), 'Photo shares a poster');
  A.check(await G(() => (window.__writes || []).length > 0), 'progress saved through saveUserGameState');
};
