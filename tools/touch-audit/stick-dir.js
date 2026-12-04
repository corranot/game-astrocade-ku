// Stick direction check for Paws & Chaos and NEKO ZOOMIES (3 Dec 2026): run as a touch-audit step file
//   MODE=plain VH=780 node tools/touch-audit/audit.js <wrapped dir> tools/touch-audit/stick-dir.js <outdir>
// GAME=paws-and-chaos|neko-zoomies. Real CDP touch holds the stick at 16 thumb angles, then 8 more after the camera
// is turned 70 deg; each reading is the kitten's own velocity projected through the game's camera (the screen
// direction the player sees), sampled 5 times over the hold. The kitten starts each angle on open floor with the
// room's furniture out of the way, so the number is the stick mapping, not a slide along a sofa.
// Pass: every reading within 3 deg of the thumb (the owner rule; the shared gate allows 5).
const GAMES = {
  'paws-and-chaos': { stick: [80, 680], dbg: 'window.__game', loaded: 'g.state.loaded', spot: [2.5, 1.5] },
  'neko-zoomies': { stick: [80, 610], dbg: 'window.__game.debug', loaded: 'window.__game.loaded', spot: [3, -2] },
};
module.exports = async (A) => {
  const cfg = GAMES[process.env.GAME || 'paws-and-chaos'], G = (f, a) => A.probe(f, a);
  await A.until((c) => { const g = new Function('return ' + c.dbg)(); return g && new Function('g', 'return ' + c.loaded)(g) && document.querySelector('canvas'); }, cfg, 30000);
  await A.wait(1200); await A.tapEl('#playBtn'); await A.wait(1500);
  await A.until(() => { const c = document.getElementById('ftue'); return c && !c.hidden; }, null, 6000).catch(() => {});
  if (await G(() => !document.getElementById('ftue').hidden)) await A.tapEl('#ftueSkip');
  await A.wait(2500);
  const read = (c) => G((c) => { const g = new Function('return ' + c.dbg)(), k = g.cat; if (Math.hypot(k.vx, k.vz) < 0.3) return null;
    const a = g.screen(k.x, k.y, k.z), b = g.screen(k.x + k.vx * 0.05, k.y, k.z + k.vz * 0.05); return Math.atan2(-(b[1] - a[1]), b[0] - a[0]) * 180 / Math.PI; }, c);
  const rows = [];
  const angle = async (deg, phase) => {
    await G((c) => { const g = new Function('return ' + c.dbg)(), k = g.cat, W = g.world; W.__cols = W.__cols || W.colliders.slice(); W.colliders.length = 0; for (const t of g.props) { t.y = -30; t.asleep = true; } k.x = c.spot[0]; k.z = c.spot[1]; k.vx = k.vz = 0; }, cfg);
    await A.wait(900); // the follow camera settles on the moved kitten
    const th = deg * Math.PI / 180, [x0, y0] = cfg.stick;
    await A.press(x0, y0); await A.wait(50); await A.moveTo(x0 + Math.cos(th) * 50, y0 - Math.sin(th) * 50);
    const r = []; for (let i = 0; i < 6; i++) { await A.wait(140); const v = await read(cfg); if (v != null && i) r.push(v); }
    await A.lift(); await A.wait(400);
    const err = r.map((v) => ((v - deg + 540) % 360) - 180), worst = err.reduce((m, e) => (Math.abs(e) > Math.abs(m) ? e : m), 0);
    rows.push({ deg, phase, n: r.length, worst: +worst.toFixed(2) });
  };
  for (let i = 0; i < 16; i++) await angle(i * 22.5, 'start');
  await A.shot('stick-start');
  await G((c) => { const g = new Function('return ' + c.dbg)(); g.setYaw((g.cam ? Math.atan2(g.cam.x - g.cam.tx, g.cam.z - g.cam.tz) : 0) + 1.22); }, cfg);
  await A.wait(1200);
  for (let i = 0; i < 8; i++) await angle(i * 45 + 10, 'after camera turn');
  await A.shot('stick-after-turn');
  await G(() => { const g = window.__game.debug || window.__game, W = g.world; if (W.__cols) { W.colliders.push(...W.__cols); W.__cols = null; } });
  console.log(JSON.stringify(rows));
  const bad = rows.filter((x) => x.n < 3 || Math.abs(x.worst) > 3);
  A.check(!bad.length, `stick direction 1:1 at ${rows.length} angles (worst ${Math.max(...rows.map((x) => Math.abs(x.worst))).toFixed(2)} deg${bad.length ? ', off: ' + JSON.stringify(bad) : ''})`);
};
