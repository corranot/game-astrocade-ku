// Unit tests for logic.js — run: node tests/logic.test.mjs
import assert from 'node:assert/strict';
import * as L from '../logic.js';

// combo: chains within the window, breaks after it, tiers every 4 pickups, capped at x5
{
  let c = { n: 0, t: 0, best: 0 };
  for (let i = 0; i < 4; i++) c = L.comboAdd(c, i * 1);
  assert.equal(c.n, 4);
  assert.equal(L.comboMult(c.n), 2);
  assert.equal(c.up, true);
  c = L.comboAdd(c, 3 + L.COMBO_WINDOW + 0.1);
  assert.equal(c.n, 1);
  assert.equal(c.best, 4);
  assert.equal(L.comboMult(100), 5);
  assert.equal(L.comboAlive(c, c.t + 1), true);
  assert.equal(L.comboAlive(c, c.t + L.COMBO_WINDOW + 1), false);
}

// near miss: only a clean, grounded pass inside the near band
assert.equal(L.isNearMiss(2.0, false, 0), true);
assert.equal(L.isNearMiss(-2.2, false, 0), true);
assert.equal(L.isNearMiss(1.0, false, 0), false);
assert.equal(L.isNearMiss(2.0, true, 0), false);
assert.equal(L.isNearMiss(2.0, false, 0.3), false);
assert.equal(L.isNearMiss(4, false, 0), false);

// close call fires once after escaping from a very close wave
{
  let cc = { armed: false };
  cc = L.closeCall(cc, 20);
  assert.equal(cc.fire, false);
  cc = L.closeCall(cc, 3);
  assert.equal(cc.armed, true);
  cc = L.closeCall(cc, 10);
  assert.equal(cc.fire, false);
  cc = L.closeCall(cc, 15);
  assert.equal(cc.fire, true);
  cc = L.closeCall(cc, 16);
  assert.equal(cc.fire, false);
}

// surge: calm start, warn -> surge -> ebb, and the ebb pays the surge back
{
  assert.equal(L.surge(5).phase, 'calm');
  const t0 = L.SURGE_START;
  assert.equal(L.surge(t0 + 1).phase, 'warn');
  assert.equal(L.surge(t0 + L.SURGE_WARN + 1).phase, 'surge');
  assert.equal(L.surge(t0 + L.SURGE_WARN + L.SURGE_LEN + 1).phase, 'ebb');
  assert.equal(L.surge(t0 + L.SURGE_EVERY - 0.5).phase, 'calm');
  assert.equal(L.surge(t0 + L.SURGE_EVERY + 1).k, 1);
  let net = 0;
  for (let t = t0; t < t0 + L.SURGE_EVERY; t += 0.01) net += (L.surge(t).mult - 1) * 0.01;
  assert.ok(Math.abs(net) < 0.05, 'surge cycle is speed-neutral, got ' + net);
}

// power-ups
assert.ok(L.POWER_KEYS.includes(L.pickPower(0.99, 50)));
assert.equal(L.pickPower(0.2, 10), 'surf');
assert.ok(L.nextPowerGap(0) >= 150 && L.nextPowerGap(1) <= 260);

// missions: deterministic per day, 3 distinct kinds, progress + completion
{
  const a = L.genMissions('2026-01-01'),
    b = L.genMissions('2026-01-01');
  assert.deepEqual(a, b);
  assert.equal(a.length, 3);
  assert.equal(new Set(a.map((m) => m.k)).size, 3);
  assert.deepEqual(a.map((m) => m.tier), [0, 1, 2]);
  const ms = [
    { k: 'dist', per: 'run', goal: 300, tier: 0, p: 0, done: 0, claimed: 0 },
    { k: 'grab', per: 'day', goal: 10, tier: 1, p: 6, done: 0, claimed: 0 },
    { k: 'jump', per: 'day', goal: 5, tier: 2, p: 0, done: 0, claimed: 0 },
  ];
  const base = ms.map((m) => m.p);
  let f = L.progressMissions(ms, { dist: 120, grab: 2, jump: 1 }, base);
  assert.deepEqual(f, []);
  assert.equal(ms[0].p, 120);
  assert.equal(ms[1].p, 8);
  f = L.progressMissions(ms, { dist: 320, grab: 4, jump: 1 }, base);
  assert.deepEqual(f, [0, 1]);
  f = L.progressMissions(ms, { dist: 400, grab: 9, jump: 1 }, base);
  assert.deepEqual(f, [], 'completed missions do not fire twice');
  assert.equal(ms[1].p, 10);
  assert.equal(L.missionReward(2, 2), 3000);
}

// boss surge every 3rd cycle, still speed-neutral; music heat; moving obstacles; skins; achievements
{
  const t2 = L.SURGE_START + 2 * L.SURGE_EVERY + L.SURGE_WARN + 1;
  assert.equal(L.surge(t2).boss, true);
  assert.equal(L.surge(t2).mult, 1.5);
  assert.equal(L.surge(L.SURGE_START + L.SURGE_WARN + 1).boss, false);
  let net = 0;
  const s0 = L.SURGE_START + 2 * L.SURGE_EVERY;
  for (let t = s0; t < s0 + L.SURGE_EVERY; t += 0.01) net += (L.surge(t).mult - 1) * 0.01;
  assert.ok(Math.abs(net) < 0.05);
  assert.equal(L.musicHeat(0, 'calm', false), 0);
  assert.equal(L.musicHeat(0.2, 'surge', true), 1);
  assert.ok(L.musicBpm(1) > L.musicBpm(0));
  assert.equal(L.movingChance(100), 0);
  assert.ok(L.movingChance(5000) <= 0.45);
  assert.ok(Math.abs(L.movingX(4, 3, 0, 0.7)) <= 4.4);
  assert.equal(L.skinById('nope').id, 'dust');
  assert.equal(L.trailColor(L.skinById('fire'), 4), '#ffd24a');
  const got = L.checkAch({ best: 1200, combo: 3, boss: 1 }, ['d500']);
  assert.deepEqual(got, ['d1k', 'boss1']);
}

// first-run route: clear left collectible -> center jump -> right obstacle -> center power-up
{
  const r = L.INTRO_ROUTE;
  assert.deepEqual(Object.keys(r), ['orb', 'pickup', 'jump', 'obstacle', 'power']);
  assert.deepEqual([r.orb.d, r.pickup.d, r.jump.d, r.obstacle.d, r.power.d], [12, 18, 44, 66, 92]);
  assert.ok(r.pickup.x < 0 && r.jump.x === 0 && r.obstacle.x > 0 && r.power.x === 0);
  assert.equal(L.dailyWaveTheme('2025-06-01'), L.dailyWaveTheme('2025-06-01'));
  assert.notEqual(L.dailyWaveTheme('2025-06-01'), L.dailyWaveTheme('2025-06-02'));
  assert.ok(L.dailyWaveTheme('2025-06-01') >= 0 && L.dailyWaveTheme('2025-06-01') < L.DAILY_WAVE_THEMES.length);
  assert.equal(L.DAILY_WAVE_REWARD, 250);
  assert.deepEqual(L.dailyWaveClaim('', 0, '2025-06-01', true), { day: '2025-06-01', done: true, paid: true });
  assert.deepEqual(L.dailyWaveClaim('2025-06-01', 1, '2025-06-01', true), { day: '2025-06-01', done: true, paid: false });
  assert.deepEqual(L.dailyWaveClaim('2025-06-01', 1, '2025-06-02', false), { day: '2025-06-02', done: false, paid: false });
  for (let i = 1; i < Object.values(r).length; i++)
    assert.ok(Object.values(r)[i].d - Object.values(r)[i - 1].d >= 6, 'intro events should have breathing room');
}
console.log('logic tests passed');

// progressive unlocks, banner queue, economy guards, near goal
{
  const u0 = L.unlocks(0, 0);
  assert.equal(u0.surge || u0.moving || u0.missions || u0.boss, false);
  assert.equal(L.unlocks(1, 0).surge, true);
  assert.equal(L.unlocks(2, 300).boss, false);
  assert.equal(L.unlocks(2, 600).boss, true);
  let q = [];
  q = L.queueBanner(q, { a: 'A', b: '', p: 1 });
  q = L.queueBanner(q, { a: 'A', b: '', p: 1 });
  assert.equal(q.length, 1, 'dedupe');
  q = L.queueBanner(q, { a: 'B', b: '', p: 1 });
  q = L.queueBanner(q, { a: 'BOSS', b: '', p: 3 });
  assert.deepEqual(q.map((x) => x.a), ['BOSS', 'A'], 'high priority kept, overflow dropped');
  assert.equal(L.comboCoinBonus(100, 5), 100);
  assert.equal(L.comboCoinBonus(100, 1), 0);
  // a combo-heavy run (20 Rare grabs at x3) earns at most +50% Brainrot coins
  assert.ok(20 * L.comboCoinBonus(10, 3) <= 0.5 * 20 * 10);
  assert.equal(L.capReward(50000, 8000), 1600);
  assert.equal(L.capReward(300, 8000), 300);
  assert.deepEqual(L.nearGoal(80, 100, []), { k: 'best', left: 20 });
  assert.equal(L.nearGoal(10, 100, []), null);
  const g = L.nearGoal(10, 100, [{ p: 4, goal: 10, done: 0 }, { p: 9, goal: 10, done: 0 }, { p: 1, goal: 1, done: 1 }]);
  assert.deepEqual(g, { k: 'mis', i: 1, left: 1 });
}
console.log('stage tests passed');
