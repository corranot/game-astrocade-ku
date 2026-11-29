// Flow test for Mow Mow Meadow's restoration garden: a bot plays the whole journey (mow, rake, trim, fix, water, plant,
// the before/after reveal and the opening) from a save standing at its gate, in a real browser. It fails when a stage
// does not advance, the gate opens early, coins are not paid, a reload loses the stage, or the page throws. It prints
// the simulated seconds each stage took.
// Usage: node tools/mow-restore-test.js [outDir] [lang] [w] [h]   (with an output folder it saves screens at 2x)
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const dir = path.resolve(process.env.GAME_DIR || path.join(__dirname, '../prototypes/mow-mow-meadow')), out = process.argv[2], lang = process.argv[3] || 'en', VW = +(process.argv[4] || 360), VH = +(process.argv[5] || 780);
if (out) fs.mkdirSync(out, { recursive: true });
// two gardens done, first upgrades bought: where a first session stands after about a minute and a half
const SAVE = { v: 1, coins: 40, up: { deck: 1, engine: 1, baler: 0 }, cur: 2, gardens: [{ stars: 2, best: 97, rib: [] }, { stars: 1, best: 92, rib: [] }], friends: ['ladybird', 'snail'], toys: ['ball'], gifts: [], ftue: 9, ftueDone: true, lang, dg: { day: 1, ymd: 99990101 } };
let fails = 0; const ok = (what, pass, got) => { console.log(pass ? 'ok  ' : 'FAIL', what, got === undefined ? '' : JSON.stringify(got)); if (!pass) fails++; };
const srv = http.createServer((req, res) => { const f = path.join(dir, decodeURIComponent(req.url.split('?')[0])); fs.readFile(f, (e, d) => { if (e) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'content-type': f.endsWith('.js') ? 'text/javascript' : f.endsWith('.json') ? 'application/json' : 'text/html' }); res.end(d); }); });

// the bot: drives to the guide's goal when there is one (the restoration spots, the ribbon), else to the nearest grass still standing
const BOT = () => {
  // mowing: lanes up and down the garden, then the nearest grass left, skipping a target it cannot reach in 3 s
  const B = { n: -1, pts: [], i: 0, at: 0, skip: new Set(), goal: null, gt: 0 };
  window.__botTick = () => {
    const G = window.__game, S = G.S, s = G.slot(), k = S.kart; if (!s) return;
    let goal = G.restGoal(s);
    // a cover stage with no progress for 4 s (the nearest patch is behind the pond): 3 s toward a random patch left
    const ly = s.layers && s.layers[S.save.rest.st];
    if (ly && S.save.rest.st >= 1 && S.save.rest.st <= 5) {
      if (ly.left !== B.left) { B.left = ly.left; B.lt = S.t; }
      if (S.t - B.lt > 4 && ly.left > 0) { const on = []; for (let k = 0; k < ly.m.length; k++) if (ly.m[k]) on.push(k); const k = on[Math.floor(Math.random() * on.length)]; B.alt = { x: s.ox + (k % ly.cols + 0.5) * ly.cell, z: s.oz + (Math.floor(k / ly.cols) + 0.5) * ly.cell, until: S.t + 3 }; B.lt = S.t; }
      if (B.alt && S.t < B.alt.until) goal = B.alt;
    }
    if (!goal && S.save.rest.st === 0 && G.L.coverage(s.g) < 1) {
      if (B.n !== s.n) { B.n = s.n; B.i = 0; B.pts = []; const lane = G.L.upValue(G.cfg, 'deck', S.save.up.deck) * 0.75; let up = true; for (let x = 0.7; x < s.g.w - 0.5; x += lane, up = !up) for (const z of up ? [s.g.d - 0.7, 0.7] : [0.7, s.g.d - 0.7]) B.pts.push({ x: s.ox + x, z: s.oz + z }); }
      if (B.i < B.pts.length) { goal = B.pts[B.i]; if (Math.hypot(goal.x - k.x, goal.z - k.z) < 0.7 || S.t - B.at > 6) { B.i++; B.at = S.t; } }
      else { if (!B.goal || S.t - B.gt > 3 || Math.hypot(B.goal.x - k.x, B.goal.z - k.z) < 0.4) { if (B.goal && S.t - B.gt > 3) B.skip.add(B.goal.key); const p = G.L.nearestUncut(s.g, k.x - s.ox, k.z - s.oz); B.goal = p ? { x: s.ox + p.x, z: s.oz + p.z, key: Math.round(p.x * 2) + ',' + Math.round(p.z * 2) } : null; B.gt = S.t; if (B.goal && B.skip.has(B.goal.key)) B.goal = { x: s.ox + Math.random() * s.g.w, z: s.oz + Math.random() * s.g.d, key: 'r' }; } goal = B.goal; }
    }
    if (!goal || (S.restBusy && S.save.rest.st !== 0)) { S.auto = null; return; }
    const dx = goal.x - k.x, dz = goal.z - k.z, d = Math.hypot(dx, dz) || 1;
    // a little sideways wiggle unsticks the bot from a rock or the pond edge
    // stuck against the pond or a rock for a second: a short detour to one side, the other side the next time
    S.botStuck = S.idle > 0.2 ? (S.botStuck || 0) + 1 / 60 : 0;
    if (S.botStuck > 1 && !(B.det && S.t < B.det.until)) { B.sgn = -(B.sgn || 1); B.det = { x: k.x - dz / d * 3 * B.sgn - dx / d, z: k.z + dx / d * 3 * B.sgn - dz / d, until: S.t + 1.6 }; S.botStuck = 0; }
    const tg = B.det && S.t < B.det.until ? B.det : null, ex = tg ? tg.x - k.x : dx, ez = tg ? tg.z - k.z : dz, e = Math.hypot(ex, ez) || 1;
    S.auto = { dx: ex / e, dz: ez / e };
  };
};


srv.listen(0, async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const open = async (save) => {
    const p = await b.newPage({ viewport: { width: VW, height: VH }, deviceScaleFactor: out ? 2 : 1 }); p.on('pageerror', (e) => { console.log('[pageerror]', e.message); fails++; });
    await p.addInitScript((s) => { window.__seedSave = s; }, save);
    await p.goto(`http://localhost:${srv.address().port}/index.html?local&keep&tier=${out ? 1 : 0}`);
    await p.waitForFunction(() => window.__game && window.__game.S.frames > 3 && window.__game.S.loaded, null, { timeout: 240000 });
    await p.evaluate(BOT); await p.evaluate(() => { window.__game.S.manual = true; window.__game.S.botGoal = true; }); await p.waitForTimeout(100); return p; // the game runs only on the test's own steps
  };
  let p = await open(SAVE);
  const ev = (f, a) => p.evaluate(f, a);
  // runs the game at 60 steps a second of game time, with the bot, until `until` is true or `secs` pass; returns the game time used
  const chunk = (n, u) => ev(([n, u]) => { const G = window.__game, S = G.S, t0 = S.t, f = new Function('G', 'S', `return (${u || 'false'})`); let done = false; for (let i = 0; i < n; i++) { window.__botTick(); G.step(1 / 60); G.director.update(1 / 60); G.fx.update(1 / 60); if (u && i % 30 === 0 && f(G, S)) { done = true; break; } } return { t: S.t - t0, done, busy: S.restBusy }; }, [n, u]);
  // runs the game at 60 steps a second of game time, with the bot, until `until` is true or `secs` pass; real time passes while a stage change waits on its timers
  const play = async (secs, until) => { let used = 0; while (used < secs - 0.01) { const r = await chunk(Math.min(600, Math.round((secs - used) * 60)), until || ''); used += r.t; if (r.done) break; } return +used.toFixed(1); };
  const draw = (n = 3) => ev((n) => { const G = window.__game; G.S.auto = null; for (let i = 0; i < n; i++) G.frame(performance.now() + i * 17); }, n);
  const st = async () => { await draw(6); return ev(() => { const G = window.__game, S = G.S, s = G.slot(); return { cur: S.cur, st: S.save.rest.st, got: S.save.rest.got.slice(), coins: S.save.coins, gate: s.gateOpen, cov: +G.L.coverage(s.g).toFixed(3), tool: S.toolK || null, goal: G.ui.E.goal.textContent, pill: G.ui.E.prog.classList.contains('stg') ? G.ui.E.pct.textContent + ' ' + G.ui.E.prog.querySelector('.cap').textContent : null, card: G.ui.receiptOpen(), vis: (s.visitors || []).length, rv: G.ui.E.rv.classList.contains('on'), beat: G.director.id() }; }); };
  const shot = async (name, wait = 600) => { if (!out) return; await draw(Math.max(2, Math.round(wait / 17))); await p.screenshot({ path: path.join(out, `${VW}x${VH}-${lang}-${name}.jpg`), type: 'jpeg', quality: 88, timeout: 180000 }); };
  const times = {};

  let a = await st(); ok('the save stands in the restoration garden at the mow stage, gate shut', a.cur === 2 && a.st === 0 && !a.gate, a);
  await play(4); await shot('01-arrive', 2500); a = await st(); ok('the goal line asks to mow for the fix-up', a.goal.length > 0, a.goal);
  times.mow = await play(400, 'S.save.rest.st >= 1'); a = await st(); ok('mowing to 90% starts the rake stage and keeps the gate shut', a.st === 1 && !a.gate && a.cov >= 0.9, a);
  await play(1.6); await play(0.9); await shot('02-new-tool-rake', 400); a = await st(); ok('the rake rides on Buzzy, the pill shows the stage, the tool beat is on', a.tool === 'rake' && /%/.test(a.pill || '') && a.beat === 'tool', a);
  const names = ['rake', 'trim', 'fix', 'water', 'plant'];
  for (let i = 1; i <= 5; i++) {
    const c0 = (await st()).coins;
    if (i === 3) { // halfway through the fix stage: a reload resumes at the same stage with the same spots done
      times[names[i - 1]] = await play(240, 'S.save.rest.got.length >= 1 && !S.restBusy'); await shot(`0${i + 2}-${names[i - 1]}-mid`, 500);
      const snap = await ev(() => JSON.parse(JSON.stringify(window.__game.snapshot()))), was = snap.rest; await p.close(); // what was saved, not a later frame
      p = await open(snap); await p.waitForTimeout(500); const now = await st();
      ok('a reload keeps the stage and the spots done', now.st === 3 && JSON.stringify(now.got) === JSON.stringify([...was.got].sort((x, y) => x - y)) && now.cur === 2, [was.st, was.got, now.st, now.got]);
      ok('after the reload the fixed fence panel shows and the gate is still shut', !now.gate && await ev(() => { const s = window.__game.slot(), it = s.rest.items.filter((q) => q.i === 3); return it.filter((q) => q.post.visible).length === window.__game.S.save.rest.got.length; }));
      await play(1); times[names[i - 1]] += await play(240, `S.save.rest.st > ${i}`);
    } else { times[names[i - 1]] = await play(240, `S.save.rest.st > ${i}`); }
    a = await st(); ok(`${names[i - 1]}: every spot done moves to the next stage and pays`, a.st === i + 1 && a.coins > c0 && !a.gate, [a.st, c0, a.coins]);
    if (i < 5) { await play(1.6); await play(0.9); await shot(`0${i + 2}-new-tool-${names[i]}`, 400); }
  }
  // the reveal: the before picture covers the world, then wipes away
  await play(1.6); const rv = await ev(() => { const G = window.__game, c = G.ui.E.rv.querySelector('canvas'); if (!c) return null; const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let sum = 0, n = 0; for (let i = 0; i < d.length; i += 4 * 97) { sum += d[i] + d[i + 1] + d[i + 2]; n++; } return { on: G.ui.E.rv.classList.contains('on'), w: c.width, mean: sum / n / 3 }; });
  ok('the reveal shows a before picture that is not blank', rv && rv.on && rv.mean > 30 && rv.mean < 240, rv);
  if (out) { await draw(2); await p.screenshot({ path: path.join(out, `${VW}x${VH}-${lang}-08-reveal-before.jpg`), type: 'jpeg', quality: 88, timeout: 180000 }); await play(1.3); await draw(2); await p.screenshot({ path: path.join(out, `${VW}x${VH}-${lang}-09-reveal-wipe.jpg`), type: 'jpeg', quality: 88, timeout: 180000 }); }
  await play(5); a = await st(); ok('after the reveal: ready to open, the picture is gone, the gate still shut', a.st === 6 && !a.rv && !a.gate, a); await shot('10-ready-to-open', 500);
  const c6 = a.coins; times.open = await play(60, 'S.save.rest.st >= 7'); await play(0.8); await shot('11-opening', 300); a = await st();
  ok('driving through the ribbon opens the garden, pays and brings five visitors', a.st === 7 && a.gate && a.vis === 5 && a.coins >= c6 + 120, a);
  await ev(() => { window.__game.S.auto = null; window.__botTick = () => {}; }); const c7 = (await st()).coins; await play(20); a = await st();
  ok('the visitors pay while they are in the garden', a.coins > c7, [c7, a.coins, await ev(() => { const G = window.__game, s = G.slot(2); return (s.visitors || []).map((v) => [v.mode, +v.m.group.position.z.toFixed(1), +v.pay.toFixed(1)]).concat([G.S.kart.z.toFixed(1), s.oz]); })]); await ev(() => { window.__game.S.auto = { dx: 0, dz: 1 }; }); await play(1.4); await ev(() => { window.__game.S.auto = null; }); await play(1.5); await shot('12-visitors', 500); // back into the garden to see them
  await ev(() => { const G = window.__game; G.S.auto = { dx: 0, dz: -1 }; }); await play(4); a = await st(); ok('through the gate the finish card comes', a.card || a.cur === 3, a);
  const sv = await ev(() => { const G = window.__game; return G.L.cleanSave(G.cfg, JSON.parse(JSON.stringify(G.snapshot()))).rest; }); ok('the save holds the open garden', sv.st === 7, sv);
  console.log('stage seconds', JSON.stringify(times), 'total', Object.values(times).reduce((x, y) => x + y, 0).toFixed(0));
  console.log(fails ? `${fails} FAILED` : 'all passed'); await b.close(); srv.close(); process.exit(fails ? 1 : 0);
});
