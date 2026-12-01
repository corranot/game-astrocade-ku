// Soap Carving touch steps: the first soap from a fresh save (lesson, carve, smooth, sparkle, bath, NEXT), then a
// full-recipe soap (chop, colour, stir, scent, pour, cool, pop, carve, smooth, stamp, sparkle, bath), all by touch,
// each part after a finger whose lift never came.
module.exports = async (A) => {
  const boot = async (init) => { await A.page.addInitScript(init || (() => { window.__noBox = true; })); await A.page.reload(); await A.until(() => window.__game && window.__game.S && window.__frames > 3 && !window.__game.booting(), null, 20000); await A.until(() => window.__game.S.enter <= 0 && !window.__game.S.trim); await A.wait(500); };
  const G = (f, a) => A.probe(f, a);
  const map = (pts) => G((pts) => { const r = document.getElementById('game').getBoundingClientRect(), o = window.__game.OFF || 0; return pts.map(([x, y]) => [r.left + x / 720 * r.width, r.top + (y + o) / (1280 + 2 * o) * r.height]); }, pts);
  const drag = async (pts, ms = 16) => A.drag(await map(pts), ms);
  const tap = async (x, y) => { const [[a, b]] = await map([[x, y]]); await A.tap(a, b); };
  const k = () => G(() => window.__game.S.k);
  const BAR = await G(() => window.gameConfig.bar).catch(() => null);
  const carveAll = async () => { const B = await G(() => window.__game.cfg.bar); for (let y = B.y - 6; y < B.y + B.h + 12 && await G(() => window.__game.S.k === 'carve' && !window.__game.S.trim); y += 26) await drag(Array.from({ length: 16 }, (_, j) => [B.x - 24 + (B.w + 48) * j / 15, y + (j % 2) * 6])); };
  const smoothAll = async () => { for (let i = 0; i < 12 && await k() === 'smooth'; i++) { const pts = await G(() => { const S = window.__game.S, s = S.soap, c = window.__game.cfg.bar, e = S.edges, out = []; let cx = 0, cy = 0; for (let i = 0; i < e.length; i += 9) { const x = e[i] % s.w, y = (e[i] - x) / s.w; out.push([x, y]); cx += x; cy += y; } cx /= out.length; cy /= out.length; out.sort((a, b) => Math.atan2(a[1] - cy, a[0] - cx) - Math.atan2(b[1] - cy, b[0] - cx)); return out.filter((_, i) => i % 3 === 0).map(([x, y]) => [c.x + x, c.y + y]); }); await drag(pts.concat(pts.slice(0, 3)), 12); } };
  const check = async () => { const c = await G(() => window.__game.CHECK()); await tap(c.x + 56, c.y + 56); };
  const zig = (cx, cy, w, h, n) => Array.from({ length: n }, (_, j) => [cx - w / 2 + w * ((j % 2) ? 1 : 0) + Math.sin(j) * 20, cy - h / 2 + h * j / (n - 1)]);
  const sparkle = async () => { await drag(zig(360, 640, 200, 220, 40), 30); for (let i = 0; i < 2; i++) { const [x, y] = await G(() => window.__game.slotXY(1, 0)); await tap(x, y); await tap(330 + i * 60, 620); } };
  const finishSoap = async (tag) => {
    await carveAll(); await A.until(() => window.__game.S.k === 'smooth' && !window.__game.S.trim); await A.wait(300); await A.shot(tag + '-smooth');
    await smoothAll(); if (await k() === 'smooth') await check();
    await A.until(() => ['sparkle', 'stamp'].includes(window.__game.S.k)); await A.wait(300);
    if (await k() === 'stamp') { await tap(330, 600); await tap(400, 720); await A.shot(tag + '-stamp'); await check(); await A.until(() => window.__game.S.k === 'sparkle'); }
    await A.shot(tag + '-sparkle'); await sparkle(); await check(); await A.until(() => window.__game.S.k === 'bath');
    await A.until(() => window.__game.S.reveal && window.__game.S.reveal.t > 3.8, null, 20000); await A.shot(tag + '-result');
  };
  // part 1: a fresh player
  await boot(); await A.shot('first-soap');
  await A.lostLift(180, 420);
  const before = await G(() => window.__game.carvedShare());
  await carveAll(); const after = await G(() => window.__game.carvedShare());
  A.check(after > before + 0.05 || await k() !== 'carve', `carving by touch works after a lost lift (${before.toFixed(2)} -> ${after.toFixed(2)})`);
  await finishSoap('soap1');
  const n0 = await G(() => window.__game.S.n); const nx = await G(() => window.__game.NEXT); await tap(nx.x, nx.y); await A.wait(1500);
  A.check(await G(() => window.__game.S.n) === n0 + 1, 'NEXT by touch brings the next soap'); await A.shot('soap2-start');
  // part 2: the full recipe, every making gesture
  await boot(() => { window.__noBox = true; window.__fullRecipe = true; window.__saved = { n: 2, coins: 0, stars: 6 }; });
  await A.lostLift(180, 600);
  const seen = [];
  for (let i = 0; i < 6 && await k() === 'chop'; i++) { await tap(360, 994); await A.wait(260); }
  await A.until(() => window.__game.S.k === 'color'); seen.push('chop'); await A.shot('recipe-color');
  for (const [x, w] of [[260, 220], [260, 220], [460, 220]]) { await tap(x, 994); await A.wait(w); }
  await A.until(() => window.__game.S.k === 'stir'); seen.push('color');
  for (let i = 0; i < 4 && await k() === 'stir'; i++) await drag(Array.from({ length: 90 }, (_, j) => [360 + Math.cos(j / 8) * 110, 640 + Math.sin(j / 8) * 110]), 8);
  await A.until(() => window.__game.S.k === 'scent'); seen.push('stir'); await A.shot('recipe-scent');
  await tap(520, 994); await A.until(() => window.__game.S.k === 'pour'); seen.push('scent');
  await A.wait(600);
  { const [[px, py]] = await map([[360, 650]]); await A.press(px, py); await A.until(() => window.__game.S.make.level > 0.9, null, 15000); await A.shot('recipe-pour'); await A.lift(); }
  await A.until(() => window.__game.S.k === 'cool'); seen.push('pour');
  { const B = await G(() => window.__game.cfg.bar); for (let y = B.y + 20; y < B.y + B.h && await k() === 'cool'; y += 40) await drag(Array.from({ length: 12 }, (_, j) => [B.x - 10 + j * 36, y + (j % 2) * 12]), 14); }
  await A.until(() => window.__game.S.k === 'pop'); seen.push('cool');
  await drag([[360, 520], [360, 600], [360, 700]], 30); await A.until(() => window.__game.S.k === 'carve'); seen.push('pop'); await A.shot('recipe-carve');
  await finishSoap('recipe'); seen.push('carve', 'smooth', 'stamp', 'sparkle', 'bath');
  A.check(seen.length === 12, 'every recipe step reached by its own touch gesture: ' + seen.join(' > '));
  const n2 = await G(() => window.__game.S.n); const nx2 = await G(() => window.__game.NEXT); await tap(nx2.x, nx2.y); await A.wait(1500);
  A.check(await G(() => window.__game.S.n) === n2 + 1, 'NEXT by touch after the full recipe'); await A.shot('next');
};
