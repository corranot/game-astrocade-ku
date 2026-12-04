// Reel & Hatch: a card (GOLDEN RUN OVER!, NEW! MISSIONS) that opens between the press and the lift of HOP OFF hides
// the HUD under a still finger; the lift must still hop off the belt (plain-mode one-off fail, 4 Dec 2026).
module.exports = async (A) => {
  const G = (f, a) => A.probe(f, a);
  await A.until(() => typeof window.__rh === 'function' && document.getElementById('tap') && document.getElementById('tap').offsetWidth > 0, null, 90000);
  await G(() => window.__rh()); await A.wait(1000);
  await A.tapEl('#tap'); await A.until(() => window.__RH.play.GAME.phase === 'play' && !window.__RH.intro.TOUR.on, null, 15000);
  await G(() => { const R = window.__RH, { S } = R.core, { TUT, PLAYER } = R.play; S.tut = TUT.DONE; S.dreamSeen = true; R.dream.DREAM.on = false; PLAYER.tread = true; PLAYER.treadT = 0; });
  await A.wait(800);
  const at = await G(() => { const e = document.getElementById('bAct'); if (!e.offsetWidth) return null; const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2, e.textContent]; });
  A.check(!!at, `HOP OFF shows on the belt (${at && at[2]})`); if (!at) return;
  await A.press(at[0], at[1]); await A.wait(80);
  await G(() => document.documentElement.classList.add('cutting')); await A.wait(80);
  await A.lift(); await A.wait(400);
  await G(() => document.documentElement.classList.remove('cutting'));
  const tread = await G(() => window.__RH.play.PLAYER.tread);
  A.check(!tread, 'a card opening between the press and the lift does not swallow HOP OFF');
  await A.shot('after-hop');
};
