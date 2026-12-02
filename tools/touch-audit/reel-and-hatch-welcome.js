// Reel & Hatch welcome-back touch steps (STEPS=reel-and-hatch-welcome.js through reel-and-hatch.sh): a player back
// after 20 h with a full Tide Vault gets the WELCOME BACK card with the vault line and the Tide Frenzy line, the
// x2 Luck and x2 Speed chips run on the HUD, and the chest meter reads its count.
module.exports = async (A) => {
  const G = (f, a) => A.probe(f, a);
  await A.until(() => typeof window.__rh === 'function' && document.getElementById('tap') && document.getElementById('tap').offsetWidth > 0, null, 90000);
  await G(() => window.__rh());
  await G(() => { const { core: { S }, play: { TUT } } = window.__RH; S.tut = TUT.DONE; S.unl = 0xffff; S.seenAt = Date.now() - 20 * 3600e3; S.vault = { n: 1, at: Date.now() - 21 * 3600e3 }; S.mis.n = 5; S.chest = 0; S.boosts = {}; });
  await A.tapEl('#tap'); await A.wait(400);
  await A.until(() => !window.__RH.intro.TOUR.on, null, 8000).catch(() => {});
  let card = null;
  for (let i = 0; i < 20 && !card; i++) { card = await G(() => { const c = document.getElementById('cut'), s = document.getElementById('cutS'); return c && c.classList.contains('on') && { t: document.getElementById('cutT').textContent, s: s.textContent, fit: s.scrollHeight <= s.clientHeight + 1 && s.scrollWidth <= s.clientWidth + 1 }; }); if (!card) await A.wait(300); }
  A.check(!!card && /WELCOME BACK/.test(card.t), `welcome back card shows ("${card && card.t}")`);
  A.check(!!card && /TIDE VAULT FULL/.test(card.s) && /TIDE FRENZY/.test(card.s), `card lists the full vault and the Tide Frenzy ("${card && card.s}")`);
  A.check(!!card && card.fit, 'card text fits without clipping');
  await A.wait(700); await A.shot('welcome-frenzy');
  const bo = await G(() => { const { core: { S } } = window.__RH; const n = Date.now(); return { luck: (S.boosts.luck2 || 0) - n, speed: (S.boosts.speed2 || 0) - n }; });
  A.check(bo.luck > 280e3 && bo.speed > 280e3, `x2 Luck and x2 Speed run for 5 min (${Math.round(bo.luck / 1e3)} s, ${Math.round(bo.speed / 1e3)} s)`);
  await A.wait(3000);
  const chips = await G(() => ['bgLuck', 'bgSpeed'].map((id) => { const e = document.getElementById(id); return e && e.offsetWidth && !e.classList.contains('hide') ? e.textContent : ''; }));
  A.check(chips.every((t) => /^x2 \d/.test(t)), `HUD chips show the timers (${chips.join(' | ')})`);
  const pip = await G(() => document.getElementById('misPipN').textContent);
  A.check(/^\d\/2$/.test(pip), `chest meter reads ${pip}`);
  await A.shot('hud-frenzy');
};
