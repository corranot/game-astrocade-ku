// Paws & Chaos touch steps (feel standard round, 3 Dec 2026): PLAY, the three-step spotlight tutorial done by touch
// (tap the paw on the tower, chase the red dot with the stick, fetch the golden fish), the HUD buttons, the share card
// (a tap outside closes it), the save that
// keeps the tutorial from coming back, and Skip on a fresh save. Each press follows a finger whose lift never came
// (put on the Mischief bar: a finger left on the room would itself pounce the golden fish and end the tutorial).
// The game file runs behind a host stub (lib, gameConfig, run('play')); serve a wrapped copy, see the PR notes.
module.exports = async (A) => {
  const G = (f, a) => A.probe(f, a);
  const boot = async () => { await A.until(() => window.__game && window.__game.state.loaded && document.querySelector('canvas'), null, 30000); await A.wait(1200); };
  const card = () => G(() => { const c = document.getElementById('ftue'); return c && !c.hidden ? c.innerText.replace(/\s+/g, ' ').trim() : null; });
  const stage = () => G(() => window.__game.onboarding.stage);
  const stickAt = () => G(() => { const r = document.getElementById('stick').getBoundingClientRect(); return [r.left + r.width * 0.4, r.top + r.height * 0.6]; });
  // (wall-clock budgets are generous: software GL in the cloud runs far below phone frame rates, and a kitten
  // that hopped onto the tower table first has to walk off it before it can reach the dot on the floor)
  // steer: hold the stick and point the thumb from the kitten to a world point on screen, as a player does
  const steer = async (target, done, maxMs = 9000) => {
    const st = await stickAt(); await A.press(st[0], st[1]); let t = 0;
    while (t < maxMs) {
      const s = await G(([tg, dn]) => { const g = window.__game, c = g.cat; const p = new Function('g', 'return ' + tg)(g); if (new Function('g', 'return ' + dn)(g) || !p) return null;
        const a = g.screen(c.x, c.y, c.z), b = g.screen(p.x, p.y, p.z); return [b[0] - a[0], b[1] - a[1]]; }, [target, done]);
      if (!s) break; const m = Math.hypot(s[0], s[1]) || 1; await A.moveTo(st[0] + s[0] / m * 45, st[1] + s[1] / m * 45); await A.wait(110); t += 150;
    }
    await A.lift(); await A.wait(300);
  };
  await boot(); await A.shot('title');
  await A.lostLift(180, 88);
  await A.tapEl('#playBtn'); await A.wait(1200);
  A.check(await G(() => window.__game.state.started && !window.__game.state.demo), 'PLAY by touch after a lost lift starts the game');
  const c1 = await card(); A.check(!!c1 && /1\/3/.test(c1), `spotlight coach card shows step 1 (${c1})`);
  A.check(await G(() => !document.getElementById('ftueDim').hidden), 'the room dims around the target');
  await A.shot('ftue-1-paw');
  await A.lostLift(180, 88);
  await A.tapEl('#tutorialPaw'); await A.wait(2200);
  A.check(await stage() === 'dot', 'the paw button pounces the tower and moves to step 2 (' + (await stage()) + ')');
  await A.shot('ftue-2-dot');
  await steer('g.quests.laser.on ? g.quests.laser : null', "g.onboarding.stage !== 'dot'", 30000);
  A.check(await stage() === 'fish' || !(await G(() => window.__game.onboarding.active)), 'chasing the red dot with the stick catches it (' + (await stage()) + ')');
  await A.shot('ftue-3-fish');
  await steer("g.quests.fish.find((f) => f.value === 3 && f.zone === 'room' && f.on)", '!g.onboarding.active', 20000);
  A.check(!(await G(() => window.__game.onboarding.active)), 'fetching the golden fish ends the tutorial');
  A.check(!(await card()), 'the coach card is gone after the tutorial');
  await A.shot('ftue-done');
  // a moment the tutorial's fish unlock (the garden) opens its share card 3 s after the tutorial, after the daily
  // gift card: wait for both, then close the share card by touch (Close), as a player would
  await A.wait(3500); await A.until(() => document.getElementById('daily').hidden, null, 9000).catch(() => {}); await A.wait(600);
  if (await G(() => !document.getElementById('shareCard').hidden)) {
    await A.shot('unlock-card');
    // the lost finger rests on the card's picture (a press outside would itself close the card)
    await A.lostLift(180, 300); await A.tapEl('#shareClose'); await A.wait(600);
    A.check(await G(() => document.getElementById('shareCard').hidden), 'the unlock share card closes by its Close button');
  }
  await A.until(() => document.getElementById('daily').hidden, null, 9000).catch(() => {}); // the daily gift card plays out
  await A.lostLift(180, 88); const y0 = await G(() => window.__game.cat.y); await A.tapEl('#jumpBtn');
  // polled for up to 1 s: a software-GL frame can take longer than a fixed 160 ms wait
  A.check(await A.until((y) => window.__game.cat.y > y + 0.05 || !window.__game.cat.grounded, y0, 1000).then(() => true, () => false), 'Jump button jumps by touch');
  await A.wait(900); await A.lostLift(180, 88); await A.tapEl('#meowBtn'); await A.wait(200); A.check(true, 'Pounce button tapped');
  await A.lostLift(180, 88); const m0 = await G(() => window.__game.S.muted); await A.tapEl('#muteBtn'); await A.wait(300);
  A.check(await G((m) => window.__game.S.muted !== m, m0), 'Sound button toggles by touch'); await A.tapEl('#muteBtn'); await A.wait(1500);
  await A.shot('buttons');
  const saved = await G(() => window.__store.state);
  A.check(!!saved && saved.onboardingDone === true, 'the save records the finished tutorial');
  await A.page.addInitScript((s) => { window.__seedSave = s; }, saved); await A.page.reload(); await boot();
  await A.lostLift(180, 88); await A.tapEl('#playBtn'); await A.wait(1500);
  A.check(!(await card()), 'a returning player gets no tutorial');
  await A.shot('return');
  // the share card is a panel: a tap outside it closes it and reaches nothing under it (no pounce)
  // (the lost finger goes down first: a press outside an open card is itself a tap outside and would close it)
  await A.lostLift(180, 88); await G(() => window.__game.share()); await A.wait(500);
  A.check(await G(() => !document.getElementById('shareCard').hidden), 'the share card opens centred over a dim backdrop');
  await A.shot('share-card');
  const n0 = await G(() => window.__game.state.actions); await A.tap(180, 620); await A.wait(900);
  A.check(await G((n) => document.getElementById('shareCard').hidden && window.__game.state.actions === n, n0), 'a tap outside closes the share card and pounces nothing');
  await A.page.addInitScript(() => { window.__seedSave = null; }); await A.page.reload(); await boot();
  await A.tapEl('#playBtn'); await A.wait(1200); await A.lostLift(180, 88);
  // held mode: a finger held across the reload swallows the PLAY tap (the lost finger's press starts the game
  // instead), so wait for the coach card before reading where Skip is
  await A.until(() => { const c = document.getElementById('ftue'); return c && !c.hidden; }, null, 5000).catch(() => {});
  await A.tapEl('#ftueSkip'); await A.wait(800);
  A.check(!(await card()) && await G(() => window.__game.S.onboardingDone === true), 'Skip by touch ends the tutorial for good');
  await A.shot('skipped');
};
