// Pure PRO rules: combo, Golden Hour, reward cap, ranks and missions.
import assert from 'node:assert/strict';
import { PRO_LOGIC as P } from '../src/pro-logic.js';

// Combo tier progression and timeout
const c = P.comboNew();
const ups = [];
for (let i = 0; i < 50; i++) {
  const u = P.comboHit(c);
  if (u >= 0) ups.push([c.n, u]);
  P.comboStep(c, 0.2);
}
assert.deepEqual(ups, [[10, 0], [25, 1], [50, 2]]);
assert.equal(P.comboMul(c), 1.5);
assert.equal(P.comboStep(c, P.COMBO_GAP + 0.01), 50);
assert.equal(c.n, 0);
assert.equal(P.comboMul(c), 1);
assert.equal(c.best, 50);

// Golden Hour schedule
const g = P.goldNew();
assert.equal(P.goldStep(g, 99), null);
assert.equal(P.goldStep(g, 1.5), 'start');
assert.ok(g.on);
assert.equal(P.goldStep(g, P.GOLD.len), 'end');
assert.ok(!g.on);

// Event-value ceiling: no-bonus, each bonus, and maximum simultaneous stack.
assert.equal(P.eventValueMul(), 1);
assert.equal(P.eventValueMul({ rare: true }), 10);
assert.equal(P.eventValueMul({ comboTier: 2 }), 1.5);
assert.equal(P.eventValueMul({ golden: true }), 3);
assert.equal(P.eventValueMul({ ended: true }), 2);
assert.equal(P.eventValueMul({ rare: true, comboTier: 2, golden: true, ended: true }), 20);
assert.equal(P.eventValueMul({ dailySweet: true }), 2);
assert.equal(P.eventValueMul({ rare: true, comboTier: 2, golden: true, ended: true, dailySweet: true }), 20);
assert.ok(P.eventValueMul({ rare: true, comboTier: 2, golden: true, ended: true, dailySweet: true }) <= P.EVENT_VALUE_CAP);
assert.equal(P.eventValueMul({ comboTier: 999 }), 1.5);

// Comfort controls preserve old saves and sanitize explicit values.
assert.deepEqual(P.sanitizeComfortSettings(), { reduceMotion: false, haptics: true });
assert.deepEqual(P.sanitizeComfortSettings({ reduceMotion: true, haptics: false }), {
  reduceMotion: true,
  haptics: false,
});
assert.deepEqual(P.sanitizeComfortSettings({ reduceMotion: 1, haptics: 'off' }), {
  reduceMotion: false,
  haptics: true,
});
const sweetCycle = [0, 1, 2, 3].map((day) => P.sweetTypeForDay(day));
assert.equal(new Set(sweetCycle).size, 4);
assert.equal(P.isDailySweet(2, 2, 9), true);
assert.equal(P.isDailySweet(2, 2, 10), false);
assert.equal(P.isDailySweet(4, 0, 0), false); // golden/rare slot is never a daily-sweet type

// Ranks
assert.equal(P.rankOf(0), 0);
assert.equal(P.rankOf(300), 1);
assert.equal(P.rankOf(1e9), P.RANKS.length - 1);

// Missions: finite scaled goals, one completion, and monotonic combo progress.
for (let i = 0; i < 16; i++) {
  const m = P.makeMission(i, { cap: 24, price: 60 });
  assert.ok(m.goal >= 1 && m.reward >= 15, JSON.stringify(m));
}
const m = P.makeMission(0, { cap: 24, price: 60 });
assert.equal(m.kind, 'suck');
assert.equal(P.missionEvent(m, 'coins', 999), false);
for (let i = 0; i < m.goal - 1; i++) assert.equal(P.missionEvent(m, 'suck', 1), false);
assert.equal(P.missionEvent(m, 'suck', 1), true);
assert.equal(P.missionEvent(m, 'suck', 1), false);
const mc = P.makeMission(2, { cap: 24, price: 60 });
assert.equal(mc.kind, 'combo');
assert.equal(P.missionEvent(mc, 'combo', 5), false);
assert.equal(P.missionEvent(mc, 'combo', 3), false);
assert.equal(mc.have, 5);
assert.equal(P.missionEvent(mc, 'combo', mc.goal), true);
console.log('pro tests: ok');
