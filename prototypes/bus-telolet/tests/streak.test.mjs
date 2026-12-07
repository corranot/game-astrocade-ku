// Unit tests import the exact pure rules used by game.js.
import assert from 'node:assert/strict';
import logic from '../game-logic.js';
const { streakNext, STOP_GLYPH } = logic;

assert.deepEqual(streakNext('', 0, '2025-3-10'), { streak: 1, reward: 1000 }); // first ever day
assert.deepEqual(streakNext('2025-3-10', 1, '2025-3-10'), { streak: 1, reward: 0 }); // same day: no double pay
assert.deepEqual(streakNext('2025-3-10', 1, '2025-3-11'), { streak: 2, reward: 2000 });
assert.deepEqual(streakNext('2025-2-28', 4, '2025-3-1'), { streak: 5, reward: 5000 }); // month rollover
assert.deepEqual(streakNext('2024-12-31', 2, '2025-1-1'), { streak: 3, reward: 3000 }); // year rollover
assert.deepEqual(streakNext('2025-3-8', 6, '2025-3-11'), { streak: 1, reward: 1000 }); // missed days reset
assert.equal(streakNext('2025-3-10', 30, '2025-3-11').reward, 7000); // capped
assert.equal(new Set(STOP_GLYPH).size, 4);
console.log('streak tests passed');
