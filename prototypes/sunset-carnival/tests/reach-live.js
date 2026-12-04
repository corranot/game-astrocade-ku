// PROTOTYPE - NOT FOR PRODUCTION
// Live reach check (node tests/reach-live.js [outPrefix]): in the running game, walks from the spawn to every quest
// target (each piece of debris, each cracked coaster joint, the power tower, coaster gate and ribbon arch) with real
// CDP touch on the walk stick, following a grid path around the game's own colliders, then checks the game's own aim
// test (_aim, same range and cone as the quest) passes once the view turns to the target. Larisha, 4 Dec 2026: quests
// out at the far corners could not be finished. Prints one row per target and exits 1 if any is out of reach.
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const dir = path.join(__dirname, '..'), out = process.argv[2] || '/tmp/reach';
const T = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json' };
const srv = http.createServer((q, r) => { const f = path.join(dir, decodeURIComponent(q.url.split('?')[0]).replace(/^\/$/, '/index.html')); fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); } else { r.writeHead(200, { 'content-type': T[path.extname(f)] || 'application/octet-stream' }); r.end(d); } }); });
(async () => {
  await new Promise((r) => srv.listen(0, r));
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  const ctx = await b.newContext({ viewport: { width: 360, height: 780 }, deviceScaleFactor: 1, hasTouch: true, isMobile: true });
  await ctx.addInitScript(() => { window.lib = { getUserGameState: async () => ({ state: { v: 1, park: 1, stage: 'clear', ftue: 99, eco: { cash: 0 } } }), saveUserGameState: async () => ({}) }; });
  const p = await ctx.newPage(); p.on('pageerror', (e) => console.log('ERR', String(e)));
  await p.goto(`http://localhost:${srv.address().port}/?local`); await p.evaluate(() => window.run('play')); await p.waitForFunction(() => window.__game && window.__game.readDone, null, { timeout: 90000 });
  await p.waitForTimeout(1000);
  const c = await ctx.newCDPSession(p), tp = (type, x, y) => c.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y, id: 1 }] });
  const targets = await p.evaluate(() => { const G = window.__game, T = window.THREE, v = new T.Vector3(), o = [];
    G.props.debris.forEach((d, i) => o.push({ id: 'debris' + i, x: d.x, y: 0.35, z: d.z, range: 7.5, cone: 16 }));
    G.props.targets.forEach((tg, i) => { G.props.targetPos(tg, v); o.push({ id: 'joint' + i, x: v.x, y: v.y, z: v.z, range: 8.5, cone: 20 }); });
    o.push({ id: 'tower', x: -6.5, y: 1.6, z: 5.7, range: 5, cone: 30 }, { id: 'gate', x: 11.1, y: 1.0, z: 5.4, range: 3.2, cone: 180 }, { id: 'arch', x: 0, y: 1.3, z: 13.5, range: 3.2, cone: 180 });
    return o; });
  const rows = []; let bad = 0;
  for (const t of targets) {
    // fresh start at the spawn, path on a 0.25 m grid around the game's colliders (radius 0.4)
    const path0 = await p.evaluate((t) => { const G = window.__game, W = G.world, P = G.player, S = 0.25, R = 0.4; P.x = 0; P.z = 11.5;
      const free = (x, z) => x >= W.bounds.x0 + R && x <= W.bounds.x1 - R && z >= W.bounds.z0 + R && z <= W.bounds.z1 - R && W.colliders.every((c) => c.kind === 'circle' ? Math.hypot(x - c.x, z - c.z) > c.r + R : !(x > c.x0 - R && x < c.x1 + R && z > c.z0 - R && z < c.z1 + R));
      const key = (i, j) => i + ',' + j, from = new Map(), s = [0, Math.round(11.5 / S)], q = [s]; from.set(key(...s), null);
      let goal = null, gd = 1e9;
      while (q.length) { const [i, j] = q.shift(), x = i * S, z = j * S, d = Math.hypot(x - t.x, z - t.z);
        if (d < gd) { gd = d; goal = [i, j]; } if (d < Math.min(t.range - 1.5, 2.2)) { goal = [i, j]; break; }
        for (const [a, bb] of [[i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]]) { const k = key(a, bb); if (from.has(k) || !free(a * S, bb * S)) continue; from.set(k, [i, j]); q.push([a, bb]); } }
      const pts = []; for (let n = goal; n; n = from.get(key(...n))) pts.unshift([n[0] * S, n[1] * S]);
      return pts.filter((_, k) => k % 4 === 0 || k === pts.length - 1); }, t);
    const sx = 90, sy = 600; await tp('touchStart', sx, sy); let k = 0, t0 = Date.now(), last = null, still = 0;
    while (k < path0.length && Date.now() - t0 < 30000) {
      const st = await p.evaluate(() => { const P = window.__game.player; return [P.x, P.z, P.yaw]; });
      while (k < path0.length && Math.hypot(path0[k][0] - st[0], path0[k][1] - st[1]) < 0.45) k++;
      if (k >= path0.length) break;
      const dx = path0[k][0] - st[0], dz = path0[k][1] - st[1], y = st[2], L = Math.hypot(dx, dz);
      const fwd = (dx * -Math.sin(y) + dz * -Math.cos(y)) / L, side = (dx * Math.cos(y) + dz * -Math.sin(y)) / L;
      await tp('touchMove', sx + side * 50, sy - fwd * 50); await p.waitForTimeout(90);
      if (last && Math.hypot(st[0] - last[0], st[1] - last[1]) < 0.01) { if (++still > 12) break; } else still = 0; last = st;
    }
    await tp('touchEnd'); await p.waitForTimeout(250);
    const r = await p.evaluate((t) => { const G = window.__game, P = G.player, e = { x: P.x, y: 1.65, z: P.z };
      P.yaw = Math.atan2(-(t.x - e.x), -(t.z - e.z)); P.pitch = Math.max(-1.1, Math.min(0.75, Math.atan2(t.y - e.y, Math.hypot(t.x - e.x, t.z - e.z))));
      return { at: [+P.x.toFixed(2), +P.z.toFixed(2)], dist: +Math.hypot(t.x - e.x, t.y - e.y, t.z - e.z).toFixed(2), ok: G._aim(t, t.range, t.cone) > 0 }; }, t);
    if (!r.ok) bad++; rows.push(Object.assign({ id: t.id, target: [+t.x.toFixed(1), +t.z.toFixed(1)] }, r));
  }
  for (const r of rows) console.log(r.ok ? 'ok ' : 'FAIL', r.id, 'target', r.target.join(','), 'stood', r.at.join(','), 'dist', r.dist);
  console.log(bad ? `FAIL ${bad} of ${rows.length} out of reach` : `PASS ${rows.length}/${rows.length} reached by walking`);
  fs.writeFileSync(out + '-reach.json', JSON.stringify(rows, null, 1));
  await b.close(); srv.close(); process.exit(bad ? 1 : 0);
})();
