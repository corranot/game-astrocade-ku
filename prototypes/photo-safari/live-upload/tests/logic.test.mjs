// Unit tests for the pure rules in logic.js. Run: node tests/logic.test.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as L from '../logic.js';

const cfg = JSON.parse(readFileSync(new URL('../game_config.json', import.meta.url)));
let n = 0; const test = (name, f) => { try { f(); n++; } catch (e) { console.error('FAIL', name); throw e; } };

test('fresh state rolls a day with valid requests', () => {
  const S = L.createState(cfg); const r = L.rollDay(cfg, S, 20250101);
  assert.equal(r.newDay, true); assert.equal(r.mail, false);
  assert.equal(S.req.length, cfg.daily.requests);
  assert.ok(S.req.every((q) => q.type !== 'area')); // only one area open
  assert.equal(L.rollDay(cfg, S, 20250101).newDay, false);
});

test('requests stay doable for many days and every open count', () => {
  for (let open = 1; open <= cfg.areas.length; open++) for (let d = 0; d < 200; d++) {
    for (const r of L.dailyRequests(cfg, 20250101 + d, open)) {
      if (r.type === 'species') { const sp = L.speciesById(cfg, r.arg); assert.ok(sp && sp.area < open && !sp.night && !sp.shy); }
      if (r.type === 'area') assert.ok(r.arg >= 1 && r.arg < open);
    }
  }
});

test('rating: framing, pose and the night cap', () => {
  const base = { cover: 0.4, occluded: false, inPose: false, night: false, flash: false };
  assert.equal(L.rate(cfg, base), 2);
  assert.equal(L.rate(cfg, { ...base, inPose: true }), 3);
  assert.equal(L.rate(cfg, { ...base, cover: 0.05 }), 1);
  assert.equal(L.rate(cfg, { ...base, occluded: true, inPose: true }), 2);
  assert.equal(L.rate(cfg, { ...base, inPose: true, night: true }), cfg.photo.nightCapNoFlash);
  assert.equal(L.rate(cfg, { ...base, inPose: true, night: true, flash: true }), 3);
});

test('photos fill slots, pay, and open areas at the stamp thresholds', () => {
  const S = L.createState(cfg); L.rollDay(cfg, S, 20250101);
  const r1 = L.applyPhoto(cfg, S, { id: 'fox', stars: 3, inPose: true, area: 0, others: 0 });
  assert.deepEqual(r1.filled, ['hello', 'pose', 'star']); assert.equal(S.slots.fox, 7); assert.ok(r1.flakes > 0);
  const r2 = L.applyPhoto(cfg, S, { id: 'fox', stars: 3, inPose: true, area: 0, others: 0 });
  assert.equal(r2.filled.length, 0); assert.ok(r2.flakes < r1.flakes);
  let opened = -1;
  for (const sp of L.areaSpecies(cfg, 0)) { const r = L.applyPhoto(cfg, S, { id: sp.id, stars: 3, inPose: true, area: 0, others: 0 }); if (r.opened >= 0) opened = r.opened; }
  assert.equal(opened, 1); assert.equal(S.open, 2); assert.ok(S.pages.includes(0));
});

test('scenery photos are capped per minute', () => {
  const S = L.createState(cfg); let paid = 0;
  for (let i = 0; i < 6; i++) if (L.applyPhoto(cfg, S, { id: null, now: 1000 + i }).flakes > 0) paid++;
  assert.equal(paid, cfg.photo.sceneryPerMin);
  assert.ok(L.applyPhoto(cfg, S, { id: null, now: 70000 }).flakes > 0);
});

test('rare visitor pays big only once a day', () => {
  const S = L.createState(cfg); L.rollDay(cfg, S, 20250101);
  const a = L.applyPhoto(cfg, S, { id: 'goldhare', stars: 2, area: 0, others: 0 });
  const b = L.applyPhoto(cfg, S, { id: 'goldhare', stars: 2, area: 0, others: 0 });
  assert.ok(a.flakes > b.flakes); assert.equal(S.rare.goldhare, 1);
});

test('shop: prices, prerequisites, wearing', () => {
  const S = L.createState(cfg);
  assert.equal(L.canBuy(cfg, S, 'zoom3'), 'needs'); assert.equal(L.canBuy(cfg, S, 'fish'), 'poor');
  S.flakes = 1000; assert.ok(L.buy(cfg, S, 'o_mint')); assert.equal(S.outfit, 'o_mint'); assert.equal(L.canBuy(cfg, S, 'o_mint'), 'owned');
  assert.ok(L.buy(cfg, S, 'zoom2')); assert.equal(L.lens(cfg, S).zoom, 2); assert.equal(L.canBuy(cfg, S, 'zoom3'), 'poor');
  assert.equal(S.flakes, 1000 - 80 - 300);
});

test('save round trip, bad saves and merge', () => {
  const S = L.createState(cfg); L.rollDay(cfg, S, 20250101); S.flakes = 500; L.buy(cfg, S, 'fish');
  L.applyPhoto(cfg, S, { id: 'fox', stars: 2, area: 0, others: 0 }); S.ftue = 3;
  const R = L.restore(cfg, JSON.parse(JSON.stringify(L.serialize(cfg, S))));
  assert.equal(R.flakes, S.flakes); assert.deepEqual(R.slots, S.slots); assert.deepEqual(R.owned, ['fish']); assert.equal(R.ftue, 3);
  assert.equal(L.restore(cfg, null).flakes, 0);
  assert.equal(L.restore(cfg, { v: cfg.save.version, flakes: 'x', slots: { bogus: 7 }, owned: ['nope'], open: 3 }).open, 1);
  const now = L.createState(cfg); now.day = S.day; now.flakes = 10; now.slots = { penguin: 1 }; now.photos = 1;
  const M = L.merge(cfg, L.serialize(cfg, S), now);
  assert.equal(M.flakes, S.flakes + 10); assert.equal(M.slots.penguin, 1); assert.equal(M.slots.fox, S.slots.fox);
});

test('merge keeps a done request when the save is from an older day', () => {
  const old = L.createState(cfg); L.rollDay(cfg, old, 20250101); old.photos = 3;
  const now = L.createState(cfg); L.rollDay(cfg, now, 20250102); now.req[0].done = true;
  const M = L.merge(cfg, L.serialize(cfg, old), now);
  assert.equal(M.day, 20250102); assert.equal(M.req[0].done, true);
  assert.equal(L.rollDay(cfg, M, 20250102).newDay, false);
});

test('tutorial advances in order and finishes', () => {
  const S = L.createState(cfg);
  assert.equal(L.ftueNow(S), 'snap');
  assert.equal(L.ftueDo(S, 'snap'), 'walk');
  for (const k of L.FTUE) L.ftueDo(S, k);
  assert.equal(L.ftueNow(S), null); assert.equal(S.ftueDone, true);
});

test('walkable valley: start spot open, outside closed, slide stays inside', () => {
  assert.ok(L.walkable(cfg, 1, 0, 3));
  assert.ok(!L.walkable(cfg, 1, 500, 500));
  const [x, z] = L.slide(cfg, 1, 0, 3, 1000, 0); assert.ok(L.walkable(cfg, 1, x, z));
});

test('push out of solids and separate bodies', () => {
  const p = L.pushOut([[0, 0, 1]], 0.5, 0, 0.5); assert.ok(Math.hypot(p[0], p[1]) >= 1.5 - 1e-3);
  const box = { x: 0, z: 0, hx: 1, hz: 0.5, yaw: 0.7 }; const q = L.pushOut([box], 0.1, 0.1, 0.3);
  assert.ok(L.overlapDepth([box], q[0], q[1], 0.3) < 1e-3);
  const b = [{ x: 0, z: 0, r: 1 }, { x: 0.5, z: 0, r: 1, fixed: true }]; L.separate(b);
  assert.ok(Math.abs(b[0].x - -1.5) < 1e-9 && b[1].x === 0.5);
});

test('clock phases and edge arrow', () => {
  assert.equal(L.clockAt(cfg, 10).name, 'day');
  const ph = cfg.clock.phases; assert.equal(L.clockAt(cfg, ph[0][1] + ph[1][1] + 5).night, true);
  assert.equal(L.clockAt(cfg, -5).name, L.clockAt(cfg, cfg.clock.dayS - 5).name);
  assert.equal(L.edgeArrow([0.5, 0.5], [0.5, 0.4, true]), null);
  const e = L.edgeArrow([0.5, 0.5], [2, 0.5, true]); assert.ok(Math.abs(e.x - 0.92) < 1e-9);
});

console.log(`${n} tests passed`);
