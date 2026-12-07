// Unit tests import the exact pure rules used by game.js.
import assert from 'node:assert/strict';
import logic from '../game-logic.js';
const { STICKERS, stickersEarned, bossFor } = logic;

const base = { shifts: 0, combo: 0, near: 0, chain: 0, rw: 0, rain: false, night: false, perfect: 0, km: 0, earn: 0, route: false, have: [] };
assert.deepEqual(stickersEarned(base), []);
assert.deepEqual(stickersEarned({ ...base, combo: 5 }), ['s_tel5']);
assert.deepEqual(stickersEarned({ ...base, combo: 12 }), ['s_tel5', 's_tel10']);
assert.deepEqual(stickersEarned({ ...base, combo: 12, have: ['s_tel5'] }), ['s_tel10']);
assert.deepEqual(stickersEarned({ ...base, rw: 5, near: 1 }), ['s_near', 's_rival', 's_boss']);
assert.equal(stickersEarned({ ...base, km: 9999 }).length, 0);
assert.equal(new Set(STICKERS.map((x) => x[0])).size, STICKERS.length);
// every sticker is reachable
const all = { shifts: 1, combo: 10, near: 1, chain: 5, rw: 5, rain: true, night: true, perfect: 10, km: 10000, earn: 50000, route: true, event: true, have: [] };
assert.equal(stickersEarned(all).length, STICKERS.length);
// boss ladder climbs then caps
assert.equal(bossFor(0).pay, 5000);
assert.ok(bossFor(2).speed > bossFor(0).speed);
assert.deepEqual(bossFor(99), bossFor(4));
console.log('sticker tests passed');
