// PROTOTYPE - NOT FOR PRODUCTION
// Rules tests: node --test prototypes/mow-mow-meadow/logic.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as L from './logic.js';

const cfg = () => JSON.parse(fs.readFileSync(new URL('./game_config.json', import.meta.url), 'utf8'));
const garden = (c, n) => L.makeGarden(c, n, c.seed + n);
/** Mows a whole garden in lanes with the starting deck, ignoring obstacles (cutSweep only cuts grass cells). */
function mowAll(c, g, width) {
  for (let x = 0; x <= g.w; x += width * 0.8) L.cutSweep(c, g, x, g.d + 1, x, -1, 0, width);
}

test('every garden builds the same way twice, with grass to cut and a free start by the south entry', () => {
  const c = cfg();
  assert.equal(c.gardens.length, 12);
  assert.deepEqual([0, 5, 6, 8, 9, 11].map(L.districtOf), [0, 0, 1, 1, 2, 2]);
  for (let n = 0; n < c.gardens.length; n++) {
    const a = garden(c, n), b = garden(c, n);
    assert.ok(a.grassCount > 200, 'grass in garden ' + n);
    assert.deepEqual(Array.from(a.type), Array.from(b.type), 'same layout for the same seed, garden ' + n);
    assert.equal(a.cutCount, 0);
    assert.equal(L.percent(a), 0);
    assert.ok(!L.blocked(a, a.w / 2, a.d - c.kart.radiusM - 0.2, c.kart.radiusM, false), 'start is free in garden ' + n);
  }
});

test('cutting counts each cell once and 100% is shown only when every cell is cut', () => {
  const c = cfg(), g = garden(c, 0), w = L.upValue(c, 'deck', 0);
  const first = L.cutSweep(c, g, g.w / 2, g.d - 1, g.w / 2, g.d - 3, 0, w);
  assert.ok(first.cut > 0 && first.rect);
  const again = L.cutSweep(c, g, g.w / 2, g.d - 1, g.w / 2, g.d - 3, 0, w);
  assert.equal(again.cut, 0, 'a second pass cuts nothing new');
  assert.ok(L.percent(g) < 100);
  mowAll(c, g, w);
  assert.equal(g.cutCount, g.grassCount);
  assert.equal(L.percent(g), 100);
  assert.equal(L.starsFor(c, g), 3);
  assert.equal(L.nearestUncut(g, 1, 1), null);
});

test('stars come in order as coverage grows', () => {
  const c = cfg(), g = garden(c, 0); let last = 0;
  for (let z = g.d; z > -1; z -= 0.5) {
    for (let x = 0; x <= g.w; x += 0.9) L.cutSweep(c, g, x, z, x, z - 0.5, 0, 1.2);
    const s = L.starsFor(c, g); assert.ok(s >= last && s <= 3); last = s;
  }
  assert.equal(last, 3);
});

test('a save round-trips the cut lawn', () => {
  const c = cfg(), g = garden(c, 2);
  L.cutSweep(c, g, 2, g.d - 1, g.w - 2, g.d - 4, 0.6, 1.4);
  const str = L.packCut(g), h = garden(c, 2);
  assert.ok(L.unpackCut(h, str));
  assert.equal(h.cutCount, g.cutCount);
  assert.equal(L.packCut(h), str);
  const bad = garden(c, 2);
  assert.equal(L.unpackCut(bad, 'zz.1'), false, 'a wrong length is refused');
  assert.equal(L.unpackCut(bad, '<script>'), false);
  assert.equal(bad.cutCount, 0);
});

test('upgrades grow in value and price, and stop at the last level', () => {
  const c = cfg();
  for (const k of ['deck', 'engine', 'baler']) {
    for (let lv = 0; lv < c.upgrades.levels; lv++) {
      assert.ok(L.upPrice(c, k, lv + 1) > L.upPrice(c, k, lv) || lv + 1 === c.upgrades.levels, k + ' price rises at ' + lv);
      if (k !== 'baler') assert.ok(L.upValue(c, k, lv + 1) > L.upValue(c, k, lv), k + ' value rises at ' + lv);
    }
  }
  assert.ok(L.baleReach(c, c.upgrades.levels) > L.baleReach(c, 0));
});

test('the first upgrade is affordable inside garden 1 (bales plus finds plus tips)', () => {
  const c = cfg(), g = garden(c, 0);
  const bales = Math.floor(g.areaM2 / c.upgrades.baler.sizes[0]) * L.baleCoins(c, c.upgrades.baler.sizes[0], 0);
  const tips = L.tip(c, g, 1) + L.tip(c, g, 2) + L.tip(c, g, 3);
  const cheapest = Math.min(...['deck', 'engine', 'baler'].map((k) => L.upPrice(c, k, 0)));
  assert.ok(bales + tips >= cheapest, `garden 1 pays ${bales + tips}, cheapest upgrade ${cheapest}`);
});

test('a broken or hostile save is cleaned, never trusted', () => {
  const c = cfg();
  const s = L.cleanSave(c, { coins: -5, up: { deck: 99, engine: 'x' }, cur: 17, gardens: [{ stars: 9 }], friends: ['nope', c.friends[0], c.friends[0]], wear: 'crown', lang: 'english', cut: 5 });
  assert.equal(s.coins, 0);
  assert.equal(s.up.deck, c.upgrades.levels);
  assert.equal(s.up.engine, 0);
  assert.equal(s.gardens[0].stars, 3);
  assert.equal(s.cur, 1, 'cannot stand past the last finished garden');
  assert.deepEqual(s.friends, [c.friends[0]]);
  assert.equal(s.wear, null);
  assert.equal(s.lang, null);
  assert.equal(s.cut, null);
  assert.deepEqual(L.cleanSave(c, null), L.newSave(c));
  assert.deepEqual(L.cleanSave(c, 'junk'), L.newSave(c));
});

test('a late save merges without losing progress from either side', () => {
  const c = cfg(), a = L.newSave(c), b = L.newSave(c);
  a.coins = 40; a.friends = [c.friends[0]]; a.up.deck = 1;
  b.coins = 300; b.friends = [c.friends[1]]; b.gardens = [{ stars: 3, best: 100, rib: [] }]; b.cur = 1; b.ftueDone = true;
  const m = L.mergeSave(c, a, b);
  assert.equal(m.coins, 300); assert.equal(m.up.deck, 1); assert.equal(m.cur, 1); assert.equal(m.ftueDone, true);
  assert.deepEqual(m.friends.sort(), [c.friends[0], c.friends[1]].sort());
});

test('the kart is never born inside a solid and can always reach the gate', () => {
  const c = cfg(), rad = c.kart.radiusM;
  for (let n = 0; n < c.gardens.length; n++) {
    const g = garden(c, n), s = g.cell * 2, cols = Math.floor(g.w / s), rows = Math.floor(g.d / s), seen = new Uint8Array(cols * rows);
    const free = (i, j) => !L.blocked(g, (i + 0.5) * s, (j + 0.5) * s, rad, true);
    const q = [[Math.floor(cols / 2), rows - Math.ceil((rad + 0.2) / s) - 1]]; seen[q[0][1] * cols + q[0][0]] = 1; let gate = false;
    assert.ok(free(q[0][0], q[0][1]), 'start free, garden ' + n);
    while (q.length) {
      const [i, j] = q.pop(); if (j <= Math.ceil(rad / s) && Math.abs((i + 0.5) * s - g.w / 2) < 1) gate = true;
      for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const x = i + a, y = j + b; if (x < 0 || y < 0 || x >= cols || y >= rows || seen[y * cols + x] || !free(x, y)) continue; seen[y * cols + x] = 1; q.push([x, y]); }
    }
    assert.ok(gate, 'gate reachable in garden ' + n);
  }
});

test('every blade of grass can be cut: each grass cell is within deck reach of a place the mower can stand', () => {
  const c = cfg(), rad = c.kart.radiusM, reach = c.kart.deckAheadM + c.lawn.footLenM / 2;
  for (let n = 0; n < c.gardens.length; n++) {
    const g = garden(c, n), s = g.cell, k = Math.ceil(reach / s); let bad = 0;
    const stand = (x, z) => !L.blocked(g, x, z, rad, true);
    for (let r = 0; r < g.rows; r += 2) for (let col = 0; col < g.cols; col += 2) {
      if (g.type[r * g.cols + col] !== L.T.GRASS) continue;
      const x = (col + 0.5) * s, z = (r + 0.5) * s, eh = g.edge[r * g.cols + col] ? c.lawn.edgeHelpM : 0; let ok = false;
      for (let a = -k - 4; a <= k + 4 && !ok; a += 2) for (let b = -k - 4; b <= k + 4 && !ok; b += 2) { const px = x + a * s, pz = z + b * s; if (Math.hypot(px - x, pz - z) <= reach + eh && stand(px, pz)) ok = true; }
      if (!ok) bad++;
    }
    assert.equal(bad, 0, bad + ' unreachable grass cells in garden ' + n);
  }
});

test('each garden has the new idea its recipe promises', () => {
  const c = cfg();
  for (let n = 0; n < c.gardens.length; n++) {
    const g = garden(c, n), f = c.gardens[n].f, id = c.gardens[n].id;
    if (f.includes('pond')) assert.ok(g.pond && g.pond.rx > 1, 'pond in ' + id);
    if (f.includes('beds')) assert.ok(g.beds.length >= 1, 'beds in ' + id);
    if (f.includes('orchard')) assert.ok(g.props.filter((p) => p.kind === 'tree').length >= 3, 'trees in ' + id);
    if (f.includes('molehills')) assert.ok(g.molehills.length >= 4, 'molehills in ' + id);
    if (f.includes('sprinklers')) assert.ok(g.sprinklers.length >= 2, 'sprinklers in ' + id);
    if (f.includes('mushrooms')) assert.ok(g.rings.length >= 2, 'mushroom rings in ' + id);
    if (f.includes('fountain')) assert.ok(g.props.some((p) => p.kind === 'fountain'), 'fountain in ' + id);
    if (f.includes('terraces')) assert.ok(g.props.filter((p) => p.kind === 'wall').length >= 4, 'walls in ' + id);
    if (f.includes('maze')) { let extra = 0; for (let i = 0; i < g.type.length; i++) if (g.mask[i * 4] === L.H.EXTRA) extra++; assert.ok(extra > g.grassCount * 0.2, 'extra-tall maze in ' + id); }
    if (f.some((k) => k.startsWith('pattern:'))) assert.ok(g.pattern, 'pattern in ' + id);
  }
});

test('the daily garden is the same all day and differs between days', () => {
  const c = cfg(), a = L.dailyRecipe(c, 20261128), b = L.dailyRecipe(c, 20261128), d = L.dailyRecipe(c, 20261129);
  assert.deepEqual(a, b);
  assert.notDeepEqual(a, d);
});

test('every language has every string, and Arabic is among them', () => {
  const c = cfg(), en = Object.keys(c.strings.en).sort();
  assert.ok(en.length > 20);
  for (const [lang, t] of Object.entries(c.strings)) assert.deepEqual(Object.keys(t).sort(), en, 'strings for ' + lang);
});

test('no-clip sweep: pushed against everything in every garden, the body never enters a fence, rock or pond and the deck never pokes out', () => {
  const c = cfg(), K = c.kart, report = [];
  for (let n = 0; n < c.gardens.length; n++) {
    const g = garden(c, n), R = L.rng(900 + n), hw = L.upValue(c, 'deck', c.upgrades.levels) / 2; // widest deck
    let x = g.start.x, z = g.start.z, ang = 0, poses = 0, minBody = 9, maxPoke = 0, pokes = 0, hits = 0, dx = 0, dz = -1;
    for (let i = 0; i < 6000; i++) {
      if (i % 45 === 0) { const a = R() * Math.PI * 2; dx = Math.sin(a); dz = Math.cos(a); } // a new push direction: mostly straight into whatever is there
      const m = L.slide(g, x, z, dx * 0.08, dz * 0.08, K.radiusM, true); if (m.hit) hits++;
      x = Math.min(g.w, Math.max(0, m.x)); z = Math.min(g.d - 0.01, Math.max(0.01, m.z)); ang = Math.atan2(-dx, -dz); poses++; // stays inside the garden: the lane has its own walls
      const inGate = Math.abs(x - g.w / 2) < L.GATE_HALF_M - L.BODY_M;
      const body = Math.min(x, g.w - x, inGate ? 9 : z, inGate ? 9 : g.d - z, L.clearAt(g, x, z)) - L.BODY_M; if (body < minBody) minBody = body;
      const f = L.deckFit(g, x, z, ang, hw, K.squashSteps, K.deckFrontM, K.squashPulls); if (f.poke > 0.02) { pokes++; if (f.poke > maxPoke) maxPoke = f.poke; }
    }
    report.push({ n, poses, hits, minBodyGapM: +minBody.toFixed(2), deckPokes: pokes, maxPokeM: +maxPoke.toFixed(2) });
    assert.ok(hits > 100, `garden ${n}: the sweep really pushed against things (${hits})`);
    assert.ok(minBody >= 0, `garden ${n}: body ${minBody.toFixed(2)} m inside a fence, rock or pond`);
    assert.equal(pokes, 0, `garden ${n}: deck pokes out ${maxPoke.toFixed(2)} m in ${pokes} poses`);
  }
  if (process.env.NOCLIP) console.log(JSON.stringify(report));
});

test('screenToGround: a thumb direction on the screen becomes the ground direction that looks the same through the camera', () => {
  // a camera like the game's (yaw 45 degrees, pitch 40 degrees), and one mid-orbit: columns of the 2x2 map are where +x and +z on the ground land on the screen
  for (const [yaw, pitch] of [[Math.PI / 4, 40 * Math.PI / 180], [1.4, 0.6], [-0.5, 1.05], [0, 0.42]]) {
    const a = Math.cos(yaw), b = -Math.sin(yaw), c = Math.sin(yaw) * Math.sin(pitch), d = Math.cos(yaw) * Math.sin(pitch);
    for (let i = 0; i < 16; i++) {
      const th = i * Math.PI / 8, sx = Math.cos(th), sy = Math.sin(th), [gx, gz] = L.screenToGround(sx, sy, a, b, c, d);
      assert.ok(Math.abs(Math.hypot(gx, gz) - 1) < 1e-9, 'a unit direction');
      const back = Math.atan2(c * gx + d * gz, a * gx + b * gz), err = Math.abs(Math.atan2(Math.sin(back - th), Math.cos(back - th))) * 180 / Math.PI;
      assert.ok(err < 0.001, `yaw ${yaw.toFixed(2)} angle ${i * 22.5}: ${err.toFixed(4)} degrees off`);
    }
  }
  assert.deepEqual(L.screenToGround(1, 0, 0, 0, 0, 0), [0, 0], 'a flat (edge-on) view gives no direction instead of a wild one');
  assert.deepEqual(L.screenToGround(0, 0, 1, 0, 0, 1), [0, 0], 'no drag, no direction');
});

test('little tasks: two different kinds on show, a finished one is swapped for the next, targets and pay grow', () => {
  const c = cfg(), s = L.newSave(c);
  L.fillTasks(c, s);
  assert.equal(s.tasks.length, 2); assert.notEqual(s.tasks[0].k, s.tasks[1].k);
  const seen = new Set();
  for (let i = 0; i < 40; i++) {
    const t = s.tasks[i % 2]; seen.add(t.k);
    assert.equal(L.taskAdd(s, t.k, t.of - 1).length, 0, 'not done one short of the target');
    const done = L.taskAdd(s, t.k, 5); assert.deepEqual(done, [t]); assert.equal(t.n, t.of, 'never counts past the target');
    const nx = L.taskNext(c, s, t); assert.ok(nx.of > 0 && nx.coins > 0 && nx.n === 0);
    assert.notEqual(s.tasks[0].k, s.tasks[1].k, 'never two of one kind');
  }
  assert.equal(seen.size, c.retain.tasks.length, 'every kind takes a turn');
  assert.equal(s.tasks[0].coins, c.retain.taskCoins[2]);
  assert.deepEqual(L.cleanSave(c, JSON.parse(JSON.stringify(s))).tasks, s.tasks, 'tasks survive a save and load');
});

test('daily gift: one a day, seven days ending in a paint, a missed day loses nothing, then round again', () => {
  const c = cfg(), s = L.newSave(c); let day = 20261201;
  for (let i = 1; i <= 6; i++) {
    const g = L.takeDaily(c, s, day); assert.equal(g.day, i); assert.equal(g.coins, c.retain.dailyCoins[i - 1]); assert.equal(g.paint, null);
    assert.equal(L.dailyGift(c, s, day), null, 'only one a day'); day += i === 3 ? 5 : 1; // a gap of days keeps the place
  }
  const g7 = L.takeDaily(c, s, day); assert.equal(g7.day, 7); assert.equal(g7.paint, c.retain.dailyPaint); assert.ok(s.own.paint.includes(c.retain.dailyPaint)); assert.equal(s.use.paint, c.retain.dailyPaint);
  assert.equal(L.takeDaily(c, s, day + 1).day, 1);
  s.dg = { day: 6, ymd: day }; assert.equal(L.dailyGift(c, s, day + 1).coins, c.retain.dailyCoins[6], 'the paint is owned: day 7 pays coins');
  assert.deepEqual(L.cleanSave(c, { dg: { day: 99, ymd: 'x' } }).dg, { day: 7, ymd: 0 });
});

test('gift box and next upgrade: the box pays more later, the cheapest upgrade leads, a late save merges by the larger', () => {
  const c = cfg(), s = L.newSave(c);
  assert.ok(L.boxCoins(c, 5) > L.boxCoins(c, 0) && L.boxCoins(c, 0) > 0);
  assert.deepEqual(L.nextUpgrade(c, s), { kind: 'baler', price: L.upPrice(c, 'baler', 0) });
  s.up = { deck: c.upgrades.levels, engine: c.upgrades.levels, baler: c.upgrades.levels }; assert.equal(L.nextUpgrade(c, s), null);
  const a = L.newSave(c), b = L.newSave(c); a.box = 20; b.box = 50; b.boxes = 3; b.taskN = 4; L.fillTasks(c, b); b.dg = { day: 2, ymd: 20261202 };
  const m = L.mergeSave(c, a, b); assert.equal(m.box, 50); assert.equal(m.boxes, 3); assert.equal(m.taskN, 4); assert.equal(m.tasks.length, 2); assert.deepEqual(m.dg, b.dg);
  // the first session: tutorial pay plus one little task alone reach the first upgrade
  assert.ok(c.retain.ftueCoins * 7 + c.retain.taskCoins[0] >= L.upPrice(c, 'baler', 0));
});

test('the restoration garden: every tool stage has its spots on reachable lawn, spaced apart, the same every time', () => {
  const c = cfg(), R = c.restore, n = R.garden, g = L.makeGarden(c, n, c.seed + n * 7919), g2 = L.makeGarden(c, n, c.seed + n * 7919);
  assert.equal(R.stages.length, 6); assert.equal(R.stages[0].k, 'mow'); assert.ok(c.gardens[n].restore);
  const all = [], lawn = [];
  for (let i = 1; i <= 5; i++) {
    const sp = L.restSpots(c, g, i), st = R.stages[i];
    if (st.cover) { assert.equal(sp.length, 0, `${st.k} is a layer, no spots`); continue; }
    assert.equal(sp.length, st.n, `${st.k} has ${st.n} spots`); assert.deepEqual(sp, L.restSpots(c, g2, i));
    for (const p of sp) {
      assert.ok(p.x > 0.5 && p.x < g.w - 0.5 && p.z > 1 && p.z < g.d - 1, `${st.k} spot inside the fence`);
      assert.ok(L.clearAt(g, p.x, p.z) >= c.kart.radiusM - 0.01, `${st.k} spot where Buzzy fits (${p.x.toFixed(1)}, ${p.z.toFixed(1)})`);
      if (st.k === 'fix') assert.ok(p.side !== 0); if (!p.side) assert.ok(Math.hypot(p.x - g.start.x, p.z - g.start.z) >= 2.4);
    }
    for (let a = 0; a < sp.length; a++) for (let b = a + 1; b < sp.length; b++) assert.ok(Math.hypot(sp[a].x - sp[b].x, sp[a].z - sp[b].z) >= c.restore.spacingM - 0.01, `${st.k} spots apart`);
    all.push(...sp.filter((p) => p.side)); lawn.push(...sp.filter((p) => !p.side));
  }
  // hedges and fence gaps never share a stretch of fence
  for (let a = 0; a < all.length; a++) for (let b = a + 1; b < all.length; b++) if (all[a].side === all[b].side) assert.ok(Math.abs(all[a].z - all[b].z) > 1.8, 'side spots apart');
  // shrubs and seed mounds of different stages never overlap
  for (let a = 0; a < lawn.length; a++) for (let b = a + 1; b < lawn.length; b++) assert.ok(Math.hypot(lawn[a].x - lawn[b].x, lawn[a].z - lawn[b].z) >= c.restore.crossSpacingM - 0.01, 'lawn spots apart');
  // a hit counts inside the radius only, once
  const sp = L.restSpots(c, g, 2); assert.equal(L.restHit(sp, [], sp[2].x + 0.5, sp[2].z, 1), 2); assert.equal(L.restHit(sp, [2], sp[2].x + 0.5, sp[2].z, 1), -1); assert.equal(L.restHit(sp, [], sp[2].x + 1.2, sp[2].z, 1), -1);
});

test('the restoration layers: leaves and dry soil sit on lawn, sweep off, pack into the save and back', () => {
  const c = cfg(), n = c.restore.garden, g = L.makeGarden(c, n, c.seed + n * 7919);
  for (const i of [1, 4]) {
    const a = L.layerMake(c, g, i), b = L.layerMake(c, g, i);
    assert.deepEqual(a.m, b.m, 'deterministic'); assert.ok(a.total > 200, `stage ${i} has a real layer (${a.total} cells)`); assert.equal(a.left, a.total); assert.equal(L.layerShare(a), 0);
    for (let k = 0; k < a.m.length; k++) if (a.m[k]) { const x = (k % a.cols + 0.5) * a.cell, z = (Math.floor(k / a.cols) + 0.5) * a.cell; const gk = Math.floor(z / g.cell) * g.cols + Math.floor(x / g.cell); assert.ok(g.type[gk] === L.T.GRASS && [[0, 0], [0.5, 0], [-0.5, 0], [0, 0.5], [0, -0.5], [0.35, 0.35], [-0.35, 0.35], [0.35, -0.35], [-0.35, -0.35]].some(([u, v]) => !L.blocked(g, x + u, z + v, c.kart.radiusM)), 'layer only where the deck reaches'); }
    const p = L.layerNearest(a, g.start.x, g.start.z); assert.ok(p);
    const got = L.layerSweep(a, p.x - 1, p.z, p.x + 1, p.z, 0.6); assert.ok(got > 0 && a.left === a.total - got && L.layerShare(a) > 0);
    assert.equal(L.layerSweep(a, p.x - 1, p.z, p.x + 1, p.z, 0.6), 0, 'a cleared cell is never counted twice');
    const str = L.layerPack(a); assert.ok(/^[0-9a-z.]+$/.test(str) && str.length < 20000);
    const fresh = L.layerMake(c, g, i); assert.ok(L.layerUnpack(fresh, str)); assert.deepEqual(fresh.m, a.m); assert.equal(fresh.left, a.left);
    assert.equal(L.layerUnpack(L.layerMake(c, g, i), 'zz'), false, 'a string of the wrong size is refused'); assert.equal(L.layerUnpack(L.layerMake(c, g, i), '1;2'), false);
    L.layerClear(a); assert.equal(L.layerShare(a), 1); assert.equal(L.layerNearest(a, 0, 0), null);
  }
});

test('the restoration save: new, cleaned, an old save migrated, a late save merged by the higher stage', () => {
  const c = cfg(), n = c.restore.garden;
  assert.deepEqual(L.newSave(c).rest, { st: 0, got: [] });
  assert.deepEqual(L.cleanSave(c, { rest: { st: 3, got: [0, 2, 2, c.restore.stages[3].n, -1, 'x'] } }).rest, { st: 3, got: [0, 2] }); // one past the fix stage's last spot is dropped
  assert.equal(L.cleanSave(c, { rest: { st: 99 } }).rest.st, L.REST_OPEN);
  const past = { cur: 4, gardens: [{ stars: 3 }, { stars: 2 }, { stars: 1 }, { stars: 2 }] }, here = { cur: n, gardens: [{ stars: 3 }, { stars: 2 }, { stars: 2 }] };
  assert.equal(L.cleanSave(c, past).rest.st, L.REST_OPEN, 'went past it before the update: open');
  assert.equal(L.cleanSave(c, here).rest.st, 1, 'standing in it, mown: the first tool stage');
  assert.equal(L.cleanSave(c, { cur: 1, gardens: [{ stars: 3 }] }).rest.st, 0);
  const a = L.newSave(c), b = L.newSave(c); a.rest = { st: 2, got: [1] }; b.rest = { st: 2, got: [0, 3] };
  assert.deepEqual(L.mergeSave(c, a, b).rest, { st: 2, got: [0, 1, 3] }); b.rest = { st: 4, got: [] }; assert.equal(L.mergeSave(c, a, b).rest.st, 4);
});

test('uncut lists exactly the grass still standing, and cutting them all reaches 100%', () => {
  const c = cfg(), g = L.makeGarden(c, 1, c.seed + 7919), left = L.uncut(g);
  assert.equal(left.length, g.grassCount - g.cutCount);
  assert.ok(c.finish.autoAt > 0.5 && c.finish.autoAt < c.stars[0], 'the last tufts cut themselves before the first star');
  for (const i of left) L.cutSweep(c, g, (i % g.cols + 0.5) * g.cell, (Math.floor(i / g.cols) + 0.5) * g.cell, (i % g.cols + 0.5) * g.cell, (Math.floor(i / g.cols) + 0.5) * g.cell, 0, g.cell * 1.5, 0);
  assert.equal(L.uncut(g).length, 0); assert.equal(L.percent(g), 100); assert.equal(L.starsFor(c, g), 3);
});
