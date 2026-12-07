import assert from 'node:assert/strict';
import { sanitizeStats, golemAssist, perfectBonus, collection, shakeAmp, qualifiesPerfectEscape } from '../src/progress.js';

const z = sanitizeStats(null);
assert.deepEqual(z, { sessions: 0, runs: 0, perfect: 0, steals: [0, 0, 0, 0, 0], catches: [0, 0, 0, 0, 0], falls: [0, 0, 0, 0, 0] });
const s = sanitizeStats({ sessions: '3', runs: -2, perfect: 1.9, steals: [1, 'x', 4], catches: 'bad' });
assert.equal(s.sessions, 3);
assert.equal(s.runs, 0);
assert.equal(s.perfect, 1);
assert.deepEqual(s.steals, [1, 0, 4, 0, 0]);
assert.deepEqual(s.catches, [0, 0, 0, 0, 0]);
// round-trips through JSON unchanged
assert.deepEqual(sanitizeStats(JSON.parse(JSON.stringify(s))), s);

assert.equal(golemAssist(0), 1);
assert.equal(golemAssist(1), 1);
assert.ok(golemAssist(2) < 1 && golemAssist(3) < golemAssist(2));
assert.equal(golemAssist(99), golemAssist(3));

assert.equal(perfectBonus(20), 10);
assert.equal(perfectBonus(400), 100);

assert.equal(collection([0, 0, 0, 0, 0, 0]), 0);
assert.equal(collection([31, 31, 31, 31, 31, 31]), 30);
assert.equal(collection([1, 3, 0, 16, 0, 0]), 4);

assert.equal(shakeAmp(0, false), 0);
assert.equal(shakeAmp(1, true), shakeAmp(1, false) / 4);
console.log('progress tests ok');

assert.equal(qualifiesPerfectEscape(false, false, 2), true);
assert.equal(qualifiesPerfectEscape(true, false, 2), false);
assert.equal(qualifiesPerfectEscape(false, true, 2), false);
assert.equal(qualifiesPerfectEscape(false, false, 1), false);
import { dailyGoldTemple } from '../src/progress.js';
assert.equal(dailyGoldTemple(0, 0), 0);
assert.equal(dailyGoldTemple(4, 0), 0);
assert.equal(dailyGoldTemple(10, 2), 1);
assert.equal(dailyGoldTemple(12, 2), 0);
assert.ok(dailyGoldTemple(99, 99) <= 4);
