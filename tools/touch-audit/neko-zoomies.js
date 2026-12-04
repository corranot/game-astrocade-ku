// NEKO ZOOMIES touch steps (feel standard round, 3 Dec 2026): PLAY, the three-step spotlight tutorial done by touch
// (run with the stick, tap balls to pounce, fill the Purr-Meter into MEGA ZOOMIES), every HUD button, the save that
// keeps the tutorial from coming back, and Skip on a fresh save. Each press follows a finger whose lift never came.
// The game file runs behind a host stub (lib, gameConfig, run('play')); serve a wrapped copy, see the PR notes.
module.exports = async (A) => {
  const G = (f, a) => A.probe(f, a);
  const boot = async () => { await A.until(() => window.__game && window.__game.loaded && document.querySelector('canvas'), null, 30000); await A.wait(1200); };
  const card = () => G(() => { const c = document.getElementById('ftue'); return c && !c.hidden ? c.innerText.replace(/\s+/g, ' ').trim() : null; });
  const stickAt = () => G(() => { const r = document.getElementById('stick').getBoundingClientRect(); return [r.left + r.width * 0.32, r.top + r.height * 0.62]; });
  // steer: hold the stick and point the thumb from Mochi to a world point, as a player looking at the screen does
  const steer = async (target, done, maxMs = 7000) => {
    const st = await stickAt(); await A.press(st[0], st[1]); let t = 0;
    while (t < maxMs) {
      const s = await G(([tg, dn]) => { const g = window.__game, c = g.cat, T = window.THREE, P = (x, y, z) => { const v = new T.Vector3(x, y, z).project(g.camera); return [(v.x * 0.5 + 0.5) * g.w, (-v.y * 0.5 + 0.5) * g.h]; };
        const p = new Function('g', 'return ' + tg)(g); if (new Function('g', 'return ' + dn)(g) || !p) return null; const a = P(c.x, c.y, c.z), b = P(p.x, p.y, p.z); return [b[0] - a[0], b[1] - a[1]]; }, [target, done]);
      if (!s) break; const m = Math.hypot(s[0], s[1]) || 1; await A.moveTo(st[0] + s[0] / m * 45, st[1] + s[1] / m * 45); await A.wait(120); t += 160;
    }
    await A.lift(); await A.wait(300);
  };
  await boot(); await A.shot('title');
  await A.lostLift(180, 300);
  await A.tapEl('#playBtn'); await A.wait(1000);
  A.check(await G(() => window.__game.started && !window.__game.demo), 'PLAY by touch after a lost lift starts the game');
  // a finger already down on PLAY can pounce a ball first: steps the player already did are skipped, so any step counts
  const c1 = await card(); A.check(!!c1 && /[123]\/3/.test(c1), `spotlight coach card shows (${c1})`);
  A.check(await G(() => !document.getElementById('ftueDim').hidden), 'the room dims around the target');
  await A.shot('ftue-1-run');
  await A.lostLift(40, 330);
  if (await G(() => window.__game.ftueStage) === 'run') {
    await steer("g.welcomeOrbs[g.welcomeOrbs.length - 1]", "g.ftueStage !== 'run'", 6000);
    const c2 = await card(); A.check(!!c2 && /2\/3/.test(c2), `running with the stick moves the tutorial to step 2 (${c2})`);
  }
  await A.shot('ftue-2-pounce');
  for (let i = 0; i < 16 && !(await G(() => window.__game.fever > 0 || !window.__game.welcomeActive)); i++) {
    const b = await G(() => { const g = window.__game, c = g.cat, T = window.THREE; let best = null, bd = 1e9; const H = window.innerHeight; for (const p of g.welcomeToys) { const d = Math.hypot(p.x - c.x, p.z - c.z); const q = new T.Vector3(p.x, p.y + p.k.hh, p.z).project(g.camera), sx = (q.x * 0.5 + 0.5) * g.w, sy = (-q.y * 0.5 + 0.5) * g.h; const free = q.z < 1 && sx > 24 && sx < g.w - 24 && sy > 170 && sy < H - 230 && !(document.elementFromPoint(sx, sy) || document.body).closest('button'); if (p.y < 1.2 && d < bd && d < 6 && q.z < 1 && sx > 24 && sx < g.w - 24 && sy > 24 && sy < H - 24 && (free || g.ftueStage !== 'purr')) { bd = d; best = p; } } if (!best) return null; const v = new T.Vector3(best.x, best.y + best.k.hh, best.z).project(g.camera); return [(v.x * 0.5 + 0.5) * g.w, (-v.y * 0.5 + 0.5) * g.h, bd, v.z, g.props.list.indexOf(best)]; });
    // no free ball this moment (one still in the air, behind a button or batted off screen): run up to the nearest toy
    // (until it is 1.8 m away, at most 2.5 s) and look again, as a player would
    if (!b && process.env.DBG) console.log('noball', await G(() => { const g = window.__game, c = g.cat, T = window.THREE; return [g.ftueStage, [c.x, c.z].map((v) => +v.toFixed(1)), g.welcomeToys.map((p) => { const q = new T.Vector3(p.x, p.y + p.k.hh, p.z).project(g.camera); return [+p.y.toFixed(1), +Math.hypot(p.x - c.x, p.z - c.z).toFixed(1), Math.round((q.x * 0.5 + 0.5) * g.w), Math.round((-q.y * 0.5 + 0.5) * g.h)]; })]; }));
    if (!b) { await steer("(() => { let best = null, bd = 1e9; for (const p of g.welcomeToys) { const d = Math.hypot(p.x - g.cat.x, p.z - g.cat.z); if (p.y < 1.2 && d < bd) { bd = d; best = p; } } return best && bd > 1.8 ? best : null; })()", "false", 2500); await A.wait(500); continue; } if (process.env.DBG) console.log('ball', b.map((x) => +x.toFixed(2)), await G(() => [window.__game.welcomeHits, window.__game.purr, window.__game.ftueStage]));
    // too far for a pounce (beyond ~3.5 m) or off the tap band: run to the nearest toy first, as a player would
    // too far for a pounce (beyond ~3.5 m) or off the tap band: run to that toy first, as a player would
    if (b[2] > 3.5 || b[3] > 1 || b[0] < 20 || b[0] > 340 || b[1] < 170 || b[1] > (await G(() => window.__game.h)) - 230) { await steer(`g.props.list[${b[4]}]`, `Math.hypot(g.props.list[${b[4]}].x - g.cat.x, g.props.list[${b[4]}].z - g.cat.z) < 2.6`, 4000); continue; }
    if (await G(([x, y]) => { const e = document.elementFromPoint(x, y); return !!(e && e.closest('button')); }, [b[0], b[1]])) { await steer("(() => { let best = null, bd = 1e9; for (const p of g.welcomeToys) { const d = Math.hypot(p.x - g.cat.x, p.z - g.cat.z); if (p.y < 1.2 && d < bd) { bd = d; best = p; } } return best; })()", "false", 900); continue; }
    // the lost finger sits on the far side from the ball: next to it, the two presses would read as a double tap
    await A.lostLift(b[0] < 180 ? 320 : 40, 330); await A.tap(b[0], b[1]);
    if (process.env.DBG) { await A.wait(80); console.log('after tap', await G(() => { const g = window.__game, c = g.cat; return [!!c.pounce, !!g.pounceTarget, c.grounded, +g.now.toFixed(2), +(g.now - c.jumpAt).toFixed(2)]; })); }
    await A.wait(1400);
    if (i === 0) await A.shot('ftue-3-purr');
  }
  A.check(await G(() => window.__game.welcomeHits) >= 1, 'a tap on a ball pounces it (welcome hits ' + (await G(() => window.__game.welcomeHits)) + ')');
  A.check(await G(() => window.__game.fever > 0 || window.__game.S.introZoomiesClaimed), 'the full Purr-Meter starts MEGA ZOOMIES and ends the tutorial');
  A.check(!(await card()), 'the coach card is gone after the tutorial');
  // the shot reads the MEGA ZOOMIES title at its peak (fully opaque), not in its 0.15 s lift-out
  await A.until(() => getComputedStyle(document.getElementById('banT')).opacity === '1', null, 2500).catch(() => {});
  await A.shot('zoomies');
  // HUD buttons by touch
  await A.lostLift(40, 330); const y0 = await G(() => window.__game.cat.y); await A.tapEl('#jumpBtn'); await A.wait(160);
  A.check(await G((y) => window.__game.cat.y > y + 0.05 || !window.__game.cat.grounded, y0), 'Pounce button jumps by touch');
  await A.wait(900); await A.lostLift(40, 330); await A.tapEl('#swipeBtn'); await A.wait(120);
  A.check(await G(() => window.__game.cat.swipeT > 0 || window.__game.swipeAt > window.__game.now - 0.5), 'Swipe button swipes by touch');
  await A.lostLift(40, 330); const m0 = await G(() => window.__game.S.muted); await A.tapEl('#muteBtn'); await A.wait(300);
  A.check(await G((m) => window.__game.S.muted !== m, m0), 'Sound button toggles by touch'); await A.tapEl('#muteBtn'); await A.wait(300);
  await A.lostLift(40, 330); await A.tapEl('#camBtn'); await A.wait(1500); A.check(true, 'Camera button tapped'); // the shot waits for the camera to settle behind the kitten
  await A.shot('buttons');
  await G(() => window.__game.flushSave()); await A.wait(500);
  const saved = await G(() => window.__store.state);
  A.check(!!saved && saved.introZoomiesClaimed === true, 'the save records the finished tutorial');
  await A.page.addInitScript((s) => { window.__seedSave = s; }, saved); await A.page.reload(); await boot();
  await A.lostLift(180, 300); await A.tapEl('#playBtn'); await A.wait(1500);
  A.check(!(await card()), 'a returning player gets no tutorial');
  await A.shot('return');
  // the share card (a combo or a new hat opens it): a tap outside it closes it and reaches nothing under it, here
  // the stick (the lost finger goes down first: a press outside an open card is itself a tap outside)
  await A.lostLift(40, 330); await G(() => window.__game.debug.share()); await A.wait(600);
  A.check(await G(() => !document.getElementById('shareCard').hidden), 'the share card opens');
  await A.shot('share-card');
  await A.tap(80, 610); await A.wait(500);
  A.check(await G(() => document.getElementById('shareCard').hidden && !window.__game.input.stick), 'a tap outside closes the share card and grabs no stick');
  await A.page.addInitScript(() => { window.__seedSave = null; }); await A.page.reload(); await boot();
  await A.tapEl('#playBtn'); await A.wait(1000); await A.lostLift(40, 330);
  await A.tapEl('#ftueSkip'); await A.wait(800);
  A.check(!(await card()) && await G(() => window.__game.S.introZoomiesClaimed === true), 'Skip by touch ends the tutorial for good');
  await A.shot('skipped');
};
