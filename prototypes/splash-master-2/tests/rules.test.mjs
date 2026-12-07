// Unit tests for the pure rules block (PURE:BEGIN..PURE:END) inlined in index.html.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const m = html.match(/\/\* PURE:BEGIN[^\n]*\n([\s\S]*?)\/\* PURE:END \*\//);
assert.ok(m, 'PURE block present');
const RULES = new Function(m[1] + '\nreturn RULES;')();

// progressive HUD: brand-new player sees none, then one system per dive
assert.deepEqual(RULES.hudUnlocks(0), { mis: false, ach: false, rush: false });
assert.deepEqual(RULES.hudUnlocks(1), { mis: true, ach: false, rush: false });
assert.deepEqual(RULES.hudUnlocks(2), { mis: true, ach: true, rush: false });
assert.deepEqual(RULES.hudUnlocks(50), { mis: true, ach: true, rush: true });
assert.deepEqual(RULES.hudUnlocks(-3), RULES.hudUnlocks(0));

// quality ladder dials pixels/shadows/pooled particles down for phones under load, then restores them
assert.deepEqual(RULES.quality(0), { width: 480, height: 853, shadowEvery: 3, drops: 170, mist: 80, sparks: 60, confetti: 70 });
assert.deepEqual(RULES.quality(2), { width: 600, height: 1067, shadowEvery: 2, drops: 320, mist: 160, sparks: 125, confetti: 140 });
assert.deepEqual(RULES.quality(4), { width: 720, height: 1280, shadowEvery: 2, drops: 520, mist: 260, sparks: 200, confetti: 220 });
assert.deepEqual(RULES.quality(99), RULES.quality(4));
// fast start: very slow drops two tiers, slow one, smooth none; never below 0
assert.equal(RULES.fastTier(15, 4), 2);
assert.equal(RULES.fastTier(35, 4), 3);
assert.equal(RULES.fastTier(58, 4), 4);
assert.equal(RULES.fastTier(10, 1), 0);

// Ride of the Day is deterministic, eligible and only doubles the first three matching splashes
const candidates = ['tramp', 'tower0', 'cannon'];
const dayRide = RULES.pickRideOfDay(20488, candidates);
assert.ok(candidates.includes(dayRide));
assert.equal(RULES.pickRideOfDay(20488, candidates), dayRide);
assert.equal(RULES.rideBonusMatches(dayRide, dayRide, 0), true);
assert.equal(RULES.rideBonusMatches('cannon', dayRide, 0), 'cannon' === dayRide);
assert.equal(RULES.rideBonusMatches(dayRide, dayRide, 2), true);
assert.equal(RULES.rideBonusMatches(dayRide, dayRide, 3), false);

// rebirth multipliers grow linearly and never drop below 1
assert.equal(RULES.rebirthCoin(0), 1);
assert.equal(RULES.rebirthCoin(2), 2);
assert.equal(RULES.rebirthSplash(3).toFixed(2), '1.30');
assert.equal(RULES.rebirthCoin(-1), 1);

// day/night: full day at the start, full night mid-late cycle, wraps around
assert.equal(RULES.nightAt(0), 0);
assert.equal(RULES.nightAt(0.3), 0);
assert.equal(RULES.nightAt(0.75), 1);
assert.ok(RULES.nightAt(0.56) > 0 && RULES.nightAt(0.56) < 1);
assert.equal(RULES.nightAt(1.75), RULES.nightAt(0.75));
for (let p = 0; p < 1; p += 0.01) {
  const n = RULES.nightAt(p);
  assert.ok(n >= 0 && n <= 1);
}
console.log('rules tests passed');
