// Flow test for Mow Mow Meadow's garden finish: a bot mows an ordinary garden from a save standing at its gate, in a real
// browser. It fails when the last tufts do not cut themselves from the set share, the three stars do not follow, the
// before picture is blank, the finish card does not come after the reveal, or the page throws.
// Usage: node tools/mow-finish-test.js [outDir] [lang] [w] [h]   (with an output folder it saves screens at 2x)
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const dir = path.resolve(process.env.GAME_DIR || path.join(__dirname, '../prototypes/mow-mow-meadow')), out = process.argv[2], lang = process.argv[3] || 'en', VW = +(process.argv[4] || 360), VH = +(process.argv[5] || 780);
if (out) fs.mkdirSync(out, { recursive: true });
// two gardens done, first upgrades bought: where a first session stands after about a minute and a half
const SAVE = { v: 1, coins: 40, up: { deck: 1, engine: 1, baler: 0 }, cur: 1, gardens: [{ stars: 2, best: 97, rib: [] }], friends: ['ladybird', 'snail'], toys: ['ball'], gifts: [], ftue: 9, ftueDone: true, lang, dg: { day: 1, ymd: 99990101 } };
const FRESH = !!process.env.FRESH, START = FRESH ? 0 : 1; if (FRESH) Object.assign(SAVE, { cur: 0, gardens: [], coins: 0, friends: [], toys: [], ftue: 0, ftueDone: false, up: { deck: 0, engine: 0, baler: 0 } }); // FRESH=1: a new player's first garden, tutorial on (it has no finish card)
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
  const info = () => ev(() => { const G = window.__game, S = G.S, s = G.slot(), pic = G.ui.E.rv.querySelector('canvas'); return { cur: S.cur, cov: +G.L.coverage(s.g).toFixed(3), stars: s.stars, auto: !!s.auto, fin: !!s.finale, gate: !!s.gateOpen, card: G.ui.receiptOpen(), rv: !!(pic && pic.offsetParent !== null && getComputedStyle(pic).display !== 'none'), beat: G.director.active() ? 1 : 0, t: +S.t.toFixed(1) }; });
  const AT = await ev(() => window.__game.cfg.finish.autoAt);
  let a = await info(); ok('the save stands in an ordinary garden, nothing mown', a.cur === START && a.cov < 0.2 && !a.auto, a);
  await play(150, 'G.slot().auto'); a = await info(); ok('the sweep starts at the set share, before the first star', a.auto && a.cov >= AT && a.cov < 0.9 + 0.02, a);
  await ev(() => { window.__botKeep = window.__botTick; window.__botTick = () => { window.__game.S.auto = { dx: 0, dz: 0 }; }; }); // Buzzy stands still: what is cut now, the wave cuts
  await play(0.7); await shot('01-sweep', 200); const mid = await info(); ok('the wave is cutting by itself', mid.cov > a.cov, [a.cov, mid.cov]);
  await play(0.6); await shot('02-sweep-late', 100);
  await play(4, 'G.slot().finale'); a = await info(); ok('all grass is cut, the three stars follow and the finale starts', a.cov === 1 && a.stars === 3 && a.gate && a.fin, a);
  await shot('03-reveal-before', 60); const vis = () => ev(() => { const E = window.__game.ui.E, v = (n) => getComputedStyle(n).visibility !== 'hidden'; return { strip: v(E.row2), quest: v(E.quest) }; }); let q = await vis(); ok('the goal line and the task row are hidden while the reveal plays', !q.strip && !q.quest, q); const pic = await ev(() => { const c = window.__game.ui.E.rv.querySelector('canvas'); if (!c) return null; const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let m = 0; for (let i = 0; i < d.length; i += 400) m += d[i]; return { w: c.width, mean: m / (d.length / 400) }; });
  ok('the reveal shows a before picture that is not blank', !!pic && pic.w > 50 && pic.mean > 20, pic);
  await play(1.0); await shot('04-reveal-wipe', 60); await play(2.6); await ev(() => { window.__botTick = window.__botKeep; }); await p.waitForTimeout(1600); await shot('05-after-card', 100); a = await info(); if (!FRESH) { const c = await ev(() => { const E = window.__game.ui.E, r = E.rcpt.getBoundingClientRect(), b = E.mute.getBoundingClientRect(); return { top: Math.round(r.top), gap: Math.round(b.left - r.right), on: E.rcpt.querySelectorAll('.stars svg.on').length }; }); ok('the card sits inside the screen, clear of the button column, with its three stars filled', c.top >= 16 && c.gap >= 8 && c.on === 3, c); } q = await vis(); ok('the goal line is back once the finish is over (a finish card keeps it hidden)', FRESH ? q.strip : !q.strip, q); ok('after the reveal the picture is gone and the finish card comes', (a.card || FRESH) && !a.rv, a);
  console.log(fails ? `${fails} FAILED` : 'all passed'); await b.close(); srv.close(); process.exit(fails ? 1 : 0);
});
