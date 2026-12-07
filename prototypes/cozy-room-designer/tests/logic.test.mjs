import assert from 'node:assert/strict';
import * as P from '../src/logic/progress.js';
import * as F from '../src/logic/feedback.js';

// progression
assert.equal(P.xpNeed(1), 40);
assert.ok(P.xpNeed(5) > P.xpNeed(4));
let r = P.applyXP(1, 30, 15);
assert.deepEqual([r.lvl, r.xp, r.ups], [2, 5, 1]);
r = P.applyXP(1, 0, 10000);
assert.ok(r.ups <= 20);
assert.equal(P.starCost(0), 40);
assert.equal(P.starsFromVibe(10), 1);
assert.equal(P.starsFromVibe(45), 2);
assert.equal(P.starsFromVibe(90), 3);
assert.equal(P.comboBonus(1, false, 0), 0);
assert.equal(P.comboBonus(3, false, 0), 2);
assert.equal(P.comboBonus(9, true, 0), 8);
assert.equal(P.comboBonus(9, true, 58), 2);
assert.equal(P.comboBonus(9, false, 60), 0);
const now = new Date(2024, 4, 10, 12).getTime();
assert.equal(P.dayKey(now), '2024-5-10');
assert.equal(P.dayKey(now, 1), '2024-5-9');
assert.deepEqual(P.nextStreak('2024-5-9', 4, now), { streak: 5, bonus: 15, today: '2024-5-10' });
assert.equal(P.nextStreak('2024-5-1', 4, now).streak, 1);
assert.equal(P.nextStreak('2024-5-10', 4, now).bonus, 0);
assert.equal(P.nextStreak('2024-5-9', 20, now).bonus, 21);

// feel
assert.equal(F.materialOf({ id: 'bean_bag_pink', cat: 'seating', mount: 'floor' }), 'soft');
assert.equal(F.materialOf({ id: 'wall_neon_heart', mount: 'wall' }), 'wall');
assert.equal(F.materialOf({ id: 'desk_white_gold', cat: 'surfaces', mount: 'floor' }), 'hard');
const soft = F.hapticFor('place', { def: { id: 'cushion_pile' }, combo: 1 });
const hard = F.hapticFor('place', { def: { id: 'desk' }, combo: 1 });
assert.ok(soft.sharpness < hard.sharpness);
assert.ok(F.hapticFor('place', { def: { id: 'desk' }, combo: 6 }).intensity > hard.intensity);
assert.ok(F.hapticFor('combo', { combo: 9 }).length <= 4);
assert.ok(Array.isArray(F.hapticFor('visitor', { golden: true })));
assert.equal(F.hapticFor('nope'), null);
for (const e of ['pickup','rotate','delete','clear','buy','poor','star','levelup','sticker','photo','ui','invalid'])
  assert.ok(F.hapticFor(e), e);
assert.ok(F.placePitch({ id: 'rug' }, 1) < F.placePitch({ id: 'desk' }, 1));
const th = F.makeThrottle(50);
assert.ok(th('a', 0)); assert.ok(!th('a', 20)); assert.ok(th('a', 60));
console.log('all logic tests passed');

// placement animation
{
  const { popAnim, POP_MS } = F;
  assert.equal(popAnim(POP_MS), null);
  assert.equal(popAnim(-1), null);
  const start = popAnim(0, 40);
  assert.ok(start.dy < -30 && start.a === 0);
  const land = popAnim(POP_MS * 0.36, 40);
  assert.equal(land.dy, 0);
  const late = popAnim(POP_MS - 1, 40);
  assert.ok(Math.abs(late.sx - 1) < 0.05 && Math.abs(late.sy - 1) < 0.05);
  assert.equal(popAnim(0, 0).dy, 0); // wall decor pulses in place
  console.log('pop animation tests passed');
}

// staged unlocks + friendship
{
  const U = await import('../src/logic/unlocks.js');
  assert.ok(!U.isFeatureOn('btn-photo', 1));
  assert.ok(U.isFeatureOn('btn-photo', 2));
  assert.ok(U.isFeatureOn('btn-undo', 1)); // core tools are never gated
  assert.deepEqual(U.newlyUnlocked(1, 2).map((f) => f.id), ['btn-photo', 'btn-inspire', 'tab_shop', 'tab_look']);
  assert.equal(U.newlyUnlocked(2, 2).length, 0);
  assert.equal(U.newlyUnlocked(1, 9).length, U.FEATURES.filter((f) => f.name).length);
  assert.equal(U.nextUnlock(1).lvl, 2);
  assert.equal(U.nextUnlock(99), null);
  assert.deepEqual([0, 1, 2, 3, 6, 15, 99].map(U.friendLevel), [0, 1, 1, 2, 3, 5, 5]);
  console.log('unlock tests passed');
}

// weekly themes + parcels
{
  const S = await import('../src/logic/seasons.js');
  const mon = S.dayNum(new Date(Date.UTC(2024, 4, 13, 12)).getTime()); // Monday
  assert.equal(S.weeklyTheme(mon), S.weeklyTheme(mon + 6)); // same week
  assert.notEqual(S.weeklyTheme(mon), S.weeklyTheme(mon + 7)); // next week differs
  assert.notEqual(S.weeklyTheme(mon - 1), S.weeklyTheme(mon)); // Sunday is the previous week
  assert.equal(S.dayNum(86400000 * 2 + 1000, 0), 2);
  assert.equal(S.dayNum(86400000 * 2 + 1000, 60), 1); // UTC+? offset shifts day
  const t = S.THEMES[0];
  assert.equal(S.themeBonus(t, ['cute', 'sweet', 'elegant']), 4);
  assert.equal(S.themeBonus(t, Array(9).fill('cute')), 10);
  assert.ok(S.shouldScheduleParcel(0, 100));
  assert.ok(!S.shouldScheduleParcel(101, 100));
  assert.ok(!S.parcelReady(101, 100));
  assert.ok(S.parcelReady(101, 101) && S.parcelReady(101, 140));
  assert.ok(!S.parcelReady(0, 140));
  console.log('season tests passed');
}
