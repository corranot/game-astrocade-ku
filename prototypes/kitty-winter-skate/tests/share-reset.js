// PROTOTYPE - NOT FOR PRODUCTION
// Share sheet + picture card and Reset progress (Dish lessons, 4-5 Dec 2026). Run:
//   node prototypes/kitty-winter-skate/tests/share-reset.js prototypes/kitty-winter-skate
// Checks: a peak moment offers a Share sheet (preview image, Share, Later) once the thumb is free; Share sends a
// 720x1080 image with title/description/text in their limits; Later closes; Reset progress (two taps) rebuilds the game
// in place at the tutorial with 0 coins and sound on, without a page reload.
const { open, startFlow } = require('../../../tools/gates/common');
(async () => {
  const A = await open(process.argv[2], { dpr: 1 }); let bad = 0; const ok = (c, m) => { console.log((c ? '  ok  ' : '  FAIL ') + m); if (!c) bad++; };
  const errs = []; A.p.on('pageerror', (e) => errs.push(e.message));
  try {
    await startFlow(A); await A.wait(1500);
    await A.p.evaluate(() => { window.lib.share = async (p) => { (window.__shares = window.__shares || []).push(p); }; });
    await A.p.evaluate(() => { const g = window.__game; if (!g.s.ftueDone) g.finishFtue(true); g.s.coins = 500; g.time = Math.max(g.time, 61); g.queueShareAsk({ kind: 'best', n: 1234 }); });
    await A.wait(2600);
    const sheet = await A.p.evaluate(() => ({ kind: window.__game.modalKind, img: !!document.querySelector('.share-prev'), share: !!document.querySelector('#m-share'), later: !!document.querySelector('#m-later'), hud: getComputedStyle(document.querySelector('.top-bar')).opacity }));
    ok(sheet.kind === 'share' && sheet.img && sheet.share && sheet.later, 'peak moment opens the Share sheet with preview, Share and Later ' + JSON.stringify(sheet));
    ok(sheet.hud === '0', 'HUD behind the open panel is fully hidden (opacity ' + sheet.hud + ')');
    await A.wait(400);
    const b = await A.p.evaluate(() => { const r = document.querySelector('#m-share').getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; });
    await A.p.touchscreen.tap(b.x, b.y); await A.wait(600);
    const sh = await A.p.evaluate(() => { const p = (window.__shares || [])[0]; return p && { w: p.image && p.image.width, h: p.image && p.image.height, t: (p.title || '').length, d: (p.description || '').length, x: (p.text || '').length, title: p.title, open: window.__game.modalKind }; });
    ok(sh && sh.w === 720 && sh.h === 1080 && sh.t <= 48 && sh.d <= 120 && sh.x <= 140, 'Share sends a 720x1080 card and short texts ' + JSON.stringify(sh));
    ok(sh && sh.open === null, 'sheet closes after Share');
    await A.p.evaluate(() => { const g = window.__game; g.shareAskAt = -1e9; g.queueShareAsk({ kind: 'quest', id: 'q1_meow' }); });
    await A.wait(2600);
    const l = await A.p.evaluate(() => { const e = document.querySelector('#m-later'); if (!e) return null; const r = e.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; });
    if (l) { await A.wait(400); await A.p.touchscreen.tap(l.x, l.y); await A.wait(500); }
    ok(l && await A.p.evaluate(() => window.__game.modalKind === null && (window.__shares || []).length === 1), 'Later closes without sharing');
    // Reset progress
    await A.p.evaluate(() => { const g = window.__game; g.s.muted = true; g.openModal('opts'); window.__navs = 0; addEventListener('beforeunload', () => { window.__navs++; }); });
    await A.wait(500);
    const tapId = async (id) => { const r = await A.p.evaluate((id) => { const e = document.getElementById(id); if (!e) return null; const r = e.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; }, id); if (r) await A.p.touchscreen.tap(r.x, r.y); return !!r; };
    ok(await tapId('btn-reset'), 'Menu has a Reset progress button');
    await A.wait(300);
    const warn = await A.p.evaluate(() => { const e = document.getElementById('btn-reset'); return e && e.classList.contains('warn') && window.__game.s.coins === 500; });
    ok(warn, 'first tap only asks to confirm (nothing wiped)');
    await tapId('btn-reset'); await A.wait(2500);
    const after = await A.p.evaluate(() => { const g = window.__game; return { ftue: g.s.ftueDone, coins: g.s.coins, muted: g.s.muted, navs: window.__navs, ftueShown: !document.getElementById('ftue').hidden }; });
    ok(after.ftue === false && after.coins === 0 && after.muted === false && after.navs === 0, 'second tap resets in place: tutorial, 0 coins, sound on, no reload ' + JSON.stringify(after));
    const vis = await A.p.evaluate(() => { const h = document.getElementById('hud'), b = h && h.firstElementChild; const g = window.__game, a = g.audio; if (a.unlock) a.unlock();
      return { panelOn: h.classList.contains('panel-on'), op: b ? +getComputedStyle(b).opacity : 0, kids: h.children.length,
        vol: a && a.master ? [a.master.gain.value, a.music.gain.value, a.sfx.gain.value] : null }; });
    ok(!vis.panelOn && vis.op > 0.9 && vis.kids > 2, 'after reset the HUD and tutorial are visible (red team 5 Dec P0) ' + JSON.stringify(vis));
    ok(!vis.vol || vis.vol.every(v => v === 1), 'after reset music and sound buses are at 100% ' + JSON.stringify(vis.vol));
    // listener leak (5 Dec audit): two more resets must not grow the window's click listeners
    const cdp = await A.p.context().newCDPSession(A.p);
    const clicks = async () => { const { result } = await cdp.send('Runtime.evaluate', { expression: 'window' }); const { listeners } = await cdp.send('DOMDebugger.getEventListeners', { objectId: result.objectId }); return listeners.filter((l) => l.type === 'click').length; };
    const c0 = await clicks();
    for (let i = 0; i < 2; i++) { await A.p.evaluate(() => window.__game.resetProgress()); await A.wait(1800); }
    const c2 = await clicks();
    ok(c2 === c0, 'window click listeners do not pile up over 2 resets (' + c0 + ' -> ' + c2 + ')');
    // showGameParameters runs once per run(), in play and in edit
    const sgp = await A.p.evaluate(async () => { const n = []; window.lib.showGameParameters = (p) => n.push(p && p.name); window.run('edit'); await new Promise((r) => setTimeout(r, 300)); window.run('play'); await new Promise((r) => setTimeout(r, 300)); return n.length; });
    ok(sgp === 2, 'lib.showGameParameters is called in edit and in play (' + sgp + ' calls)');
    await A.wait(1500);
    ok(errs.length === 0, 'no page errors ' + JSON.stringify(errs.slice(0, 3)));
  } catch (e) { ok(false, 'ERR ' + e.message.slice(0, 300)); } finally { await A.close(); }
  console.log(bad ? 'share-reset: FAIL' : 'share-reset: ok'); process.exit(bad ? 1 : 0);
})();
