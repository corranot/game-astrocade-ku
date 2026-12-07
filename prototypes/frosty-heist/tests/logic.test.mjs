import assert from 'node:assert/strict';
import {
  ARENA, basePos, tryPurchase, upgradeCost, deliveryReward, inVisionCone, resolveTerrain,
  onBridge, planWaypoint, guidePath, introBlend, auroraState, canTackle, loosePosition, AURORA, springStep, comboReward, rankings, moveSpeed, pushOutCircles, defaultDecor, formatTime,
} from '../src/logic.js';
import { FTUE_STEPS, nextFtueStep, clampToward } from '../src/ftue.js';

let n = 0;
const test = (name, fn) => { fn(); n++; console.log('ok -', name); };

test('base positions sit on the base ring', () => {
  for (let t = 0; t < 4; t++) {
    const b = basePos(t);
    assert.ok(Math.abs(Math.hypot(b.x, b.z) - ARENA.baseRadius) < 1e-9);
  }
  assert.ok(basePos(0).z > 40); // player at the bottom of the screen
});

test('purchases spend coins and cap levels', () => {
  let s = { coins: 1000, speedLevel: 0, incubator: 0, shields: 0, snowballs: 0 };
  for (let i = 0; i < 5; i++) s = tryPurchase(s, 'speed').state;
  assert.equal(s.speedLevel, 5);
  assert.equal(upgradeCost('speed', 5), null);
  const r = tryPurchase(s, 'speed');
  assert.equal(r.ok, false);
  assert.equal(s.coins, 1000 - (30 + 60 + 100 + 150 + 220));
  const poor = tryPurchase({ ...s, coins: 5 }, 'shield');
  assert.equal(poor.ok, false);
  const sb = tryPurchase(s, 'snowballs').state;
  assert.equal(sb.snowballs, 3);
});

test('incubator multiplies coins but not points', () => {
  assert.deepEqual(deliveryReward('rare', 0), { points: 25, coins: 20 });
  assert.deepEqual(deliveryReward('rare', 3), { points: 25, coins: 60 });
});

test('vision cone respects range and angle', () => {
  const g = { x: 0, z: 0, angle: 0, range: 10, halfAngle: 0.5 };
  assert.equal(inVisionCone(g, { x: 0, z: 5 }), true);
  assert.equal(inVisionCone(g, { x: 0, z: 11 }), false);
  assert.equal(inVisionCone(g, { x: 5, z: 0.5 }), false);
  assert.equal(inVisionCone(g, { x: 0, z: -5 }), false);
});

test('river blocks except on bridges', () => {
  const p = resolveTerrain(0, 22.5, 0, 26.5);
  assert.ok(Math.hypot(p.x, p.z) >= ARENA.riverOuter);
  const a = ARENA.bridgeAngles[0];
  const bx = Math.sin(a) * 22.5, bz = Math.cos(a) * 22.5;
  assert.equal(onBridge(bx, bz), true);
  const q = resolveTerrain(bx, bz, bx, bz);
  assert.ok(Math.abs(q.x - bx) < 1e-9);
  const edge = resolveTerrain(100, 0, 0, 0);
  assert.ok(Math.hypot(edge.x, edge.z) < ARENA.islandRadius);
});

test('bots route over a bridge to the center', () => {
  const from = basePos(0);
  const wp = planWaypoint(from, { x: 0, z: 0 });
  assert.ok(Math.hypot(wp.x, wp.z) > ARENA.riverOuter, 'first go to outer bridge end');
  const wp2 = planWaypoint(wp, { x: 0, z: 0 });
  assert.ok(Math.hypot(wp2.x, wp2.z) < ARENA.riverInner);
  const opp = planWaypoint(basePos(0), basePos(2));
  assert.ok(Math.hypot(opp.x, opp.z) > ARENA.riverOuter + 5, 'go around the ring');
});

test('carrying slows, dashing speeds', () => {
  assert.ok(moveSpeed(0, true, false) < moveSpeed(0, false, false));
  assert.ok(moveSpeed(0, false, true) > moveSpeed(5, false, false));
});

test('rankings and helpers', () => {
  const r = rankings([{ name: 'b', points: 5 }, { name: 'a', points: 9 }, { name: 'c', points: 5 }]);
  assert.deepEqual(r.map((x) => x.name), ['a', 'b', 'c']);
  const p = pushOutCircles(0.5, 0, 0.8, [{ x: 0, z: 0, r: 1 }]);
  assert.ok(Math.hypot(p.x, p.z) >= 1.8 - 1e-9);
  assert.equal(formatTime(65.2), '1:06');
  const d = defaultDecor();
  assert.ok(d.length > 20);
  for (let t = 0; t < 4; t++) {
    const b = basePos(t);
    for (const o of d) assert.ok(Math.hypot(o.x - b.x, o.z - b.z) >= 13);
  }
});

test('guide trail follows bridges to the fountain and stops short', () => {
  const { points, total } = guidePath(basePos(0, 39), { x: 0, z: 0 }, { count: 40 });
  assert.ok(points.length > 5);
  assert.ok(total > 39, 'route is longer than straight line');
  for (const p of points) {
    const r = Math.hypot(p.x, p.z);
    if (r > ARENA.riverInner && r < ARENA.riverOuter) assert.ok(onBridge(p.x, p.z), 'trail crosses on a bridge');
  }
  const short = guidePath({ x: 0, z: 40 }, { x: 0, z: 42 });
  assert.equal(short.points.length, 0, 'no trail when already at target');
});

test('intro blend eases from 0 to 1', () => {
  assert.equal(introBlend(0), 0);
  assert.equal(introBlend(0.5), 0);
  assert.equal(introBlend(2), 1);
  assert.ok(introBlend(1.3) > 0 && introBlend(1.3) < 1);
});

test('aurora event fires every 90 s with a frenzy window and warning', () => {
  assert.equal(auroraState(10).frenzy, false);
  assert.equal(auroraState(85).warning, true);
  const at = auroraState(AURORA.interval + 2);
  assert.equal(at.index, 1); assert.equal(at.frenzy, true);
  assert.equal(auroraState(AURORA.interval + AURORA.frenzy + 1).frenzy, false);
  assert.equal(auroraState(AURORA.interval * 2 + 1).index, 2);
});

test('dash tackles only nearby unshielded rivals; loose eggs land on dry snow', () => {
  const a = { x: 0, z: 40, dash: 0.2 }, b = { x: 1, z: 40, stun: 0, shield: 0 };
  assert.equal(canTackle(a, b), true);
  assert.equal(canTackle({ ...a, dash: 0 }, b), false);
  assert.equal(canTackle(a, { ...b, shield: 2 }), false);
  assert.equal(canTackle(a, { ...b, x: 5 }), false);
  const p = loosePosition({ x: 0, z: 26.5 }, Math.PI, 3); // would land in the river
  const r = Math.hypot(p.x, p.z);
  assert.ok(r <= 20 || r >= 25);
});

test('egg-pack spring is damped, stable, and settles after a turn', () => {
  let s = { x: 0, v: 0 };
  for (let i = 0; i < 90; i++) s = springStep(s, 0.7, 1 / 60);
  assert.ok(Number.isFinite(s.x) && Number.isFinite(s.v));
  assert.ok(Math.abs(s.x - 0.7) < 0.03);
  assert.ok(Math.abs(s.v) < 0.08);
  let slow = { x: 0, v: 0 }, fast = { x: 0, v: 0 };
  for (let i = 0; i < 30; i++) slow = springStep(slow, 1, 1 / 30);
  for (let i = 0; i < 60; i++) fast = springStep(fast, 1, 1 / 60);
  assert.ok(Math.abs(slow.x - fast.x) < 1e-6, 'fixed substeps are frame-rate stable');
});

test('combo bank rewards ascend and cap cleanly', () => {
  assert.deepEqual(comboReward({ points: 10, coins: 8 }, 1), { points: 10, coins: 8, multiplier: 1 });
  assert.deepEqual(comboReward({ points: 10, coins: 8 }, 2), { points: 11, coins: 9, multiplier: 1.15 });
  assert.deepEqual(comboReward({ points: 100, coins: 60 }, 99), { points: 160, coins: 96, multiplier: 1.6 });
});

test('tutorial steps follow the core loop and skip finished ones', () => {
  assert.deepEqual(FTUE_STEPS.map((s) => s.id), ['grab', 'bank', 'throw', 'shop']);
  assert.equal(nextFtueStep({}).id, 'grab');
  assert.equal(nextFtueStep({ grab: true, throw: true }).id, 'bank');
  assert.equal(nextFtueStep({ grab: true, bank: true, throw: true }).id, 'shop');
  assert.equal(nextFtueStep({ grab: true, bank: true, throw: true, shop: true }), null);
});

test('off-screen tutorial goal is marked on the hero-to-goal line', () => {
  const rect = { l: 100, r: 600, t: 200, b: 1000 };
  assert.deepEqual(clampToward({ x: 300, y: 600 }, { x: 400, y: 700 }, rect), { x: 400, y: 700, edge: false });
  const c = clampToward({ x: 300, y: 600 }, { x: 300, y: -400 }, rect);
  assert.deepEqual(c, { x: 300, y: 200, edge: true });
  const d = clampToward({ x: 360, y: 640 }, { x: 1360, y: 640 + 500 }, rect);
  assert.equal(d.x, 600); assert.ok(Math.abs(d.y - 760) < 1e-9);
});

console.log(`${n} tests passed`);
