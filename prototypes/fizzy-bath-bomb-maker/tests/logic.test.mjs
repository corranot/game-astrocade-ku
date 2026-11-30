import assert from 'node:assert/strict';
import * as L from '../logic.js';

const test = (name, fn) => { try { fn(); console.log('ok  ', name); } catch (e) { console.error('FAIL', name); throw e; } };

test('pour stars reward stopping on the line', () => {
  assert.equal(L.pourStars(1.0), 3);
  assert.equal(L.pourStars(0.96), 3);
  assert.equal(L.pourStars(1.1), 2);
  assert.equal(L.pourStars(0.88), 2);
  assert.equal(L.pourStars(1.15), 1);
  assert.ok(L.inPourZone(0.9) && !L.inPourZone(0.5));
});
test('color stars count distinct colors, 1..3', () => {
  assert.equal(L.colorStars([]), 1);
  assert.equal(L.colorStars([2, 2]), 1);
  assert.equal(L.colorStars([0, 1, 4]), 3);
});
test('stir stars use the smooth share', () => {
  assert.equal(L.stirStars(80, 100), 3);
  assert.equal(L.stirStars(50, 100), 2);
  assert.equal(L.stirStars(0, 0), 1);
  assert.ok(L.isSmoothStir(800) && !L.isSmoothStir(5000) && !L.isSmoothStir(50));
});
test('press ring timing', () => {
  assert.ok(Math.abs(L.pressPhase(0.45, 0.9) - 0.5) < 1e-9);
  assert.ok(L.isPerfectPress(0.85, 0.9));
  assert.ok(!L.isPerfectPress(0.2, 0.9));
  assert.ok(L.pressPhase(-0.1, 1) >= 0);
  assert.equal(L.pressStars(4, 6), 3);
  assert.equal(L.pressStars(2, 6), 2);
  assert.equal(L.pressStars(0, 6), 1);
});
test('topping spread uses sectors', () => {
  const ring = [0, 1, 2, 3, 4, 5].map(i => ({ dx: Math.cos(i + 0.3) * 0.7, dy: Math.sin(i + 0.3) * 0.7 }));
  assert.equal(L.topStars(ring), 3);
  assert.equal(L.topStars([{ dx: 0.5, dy: 0 }, { dx: 0.55, dy: 0.02 }]), 1);
  assert.equal(L.topStars([{ dx: 0, dy: 0 }, { dx: 0.6, dy: 0 }, { dx: -0.6, dy: 0.1 }]), 2);
});
test('grade, tip, luck, vip', () => {
  assert.equal(L.craftGrade([3, 3, 3, 2, 3]), 3);
  assert.equal(L.craftGrade([2, 2, 2, 1, 3]), 2);
  assert.equal(L.craftGrade([1, 1, 2]), 1);
  assert.equal(L.craftGrade([]), 3);
  assert.equal(L.tipCoins(3, [0, 10, 25]), 25);
  assert.equal(L.tipCoins(3, [0, 10, 25], true), 50);
  assert.equal(L.tipCoins(1, [0, 10, 25]), 0);
  assert.equal(L.gradeLuck(1), 0);
  assert.ok(L.isVip(4, 4) && !L.isVip(3, 4) && !L.isVip(0, 4));
});
test('daily streak', () => {
  assert.equal(L.prevDay('2025-03-01'), '2025-02-28');
  let r = L.dailyCheck(null, '2025-01-01', 10);
  assert.deepEqual(r.daily, { last: '2025-01-01', streak: 1 }); assert.equal(r.bonus, 10);
  r = L.dailyCheck(r.daily, '2025-01-01', 10); assert.equal(r.bonus, 0); assert.equal(r.first, false);
  r = L.dailyCheck(r.daily, '2025-01-02', 10); assert.equal(r.daily.streak, 2); assert.equal(r.bonus, 20);
  r = L.dailyCheck({ last: '2025-01-02', streak: 9 }, '2025-01-03', 10); assert.equal(r.bonus, 70);
  r = L.dailyCheck(r.daily, '2025-01-09', 10); assert.equal(r.daily.streak, 1);
});
test('decor income, spa score and rush scoring/clock', () => {
  assert.equal(L.decorIncome([0, 2], 3), 6);
  assert.equal(L.decorIncome(undefined, 3), 0);
  assert.equal(L.spaScore(100, 4), 200);
  assert.ok(L.spaScore(10000, 32) > 32);
  assert.equal(L.rushRemaining(1, 0.25), 0.75);
  assert.equal(L.rushRemaining(0.1, 1), 0);
  assert.equal(L.rushRemaining(1, -4), 1);
  assert.equal(L.rushBombPoints(3, true, 2), 300);
  assert.equal(L.rushBombPoints(0, false, 0), 125);
  const layout = L.clampSceneLayout({ x: 500, y: -500, scale: 2 });
  assert.equal(layout.scale, 1.04); assert.equal(layout.x, 48);
  assert.ok(layout.y >= 228 * 1.04 - 240 && layout.y <= 255 - 245 * 1.04);
  assert.deepEqual(L.clampSceneLayout({}), { x: 0, y: 0, scale: 1 });
});
