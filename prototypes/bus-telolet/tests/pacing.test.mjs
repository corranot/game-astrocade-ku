// Tests for the runtime's pure pacing/router/pitch helpers.
import assert from 'node:assert/strict';
import logic from '../game-logic.js';
const { pacing, createEncounterRouter, createPitchRamp } = logic;

assert.deepEqual(pacing(0), { weakShare: 0.6, aggro: 0, protect: 1 });
assert.deepEqual(pacing(20), { weakShare: 0.45, aggro: 0, protect: 0.6 });
assert.deepEqual(pacing(45), { weakShare: 0.3, aggro: 0.5, protect: 0.3 });
assert.deepEqual(pacing(90), { weakShare: 0.2, aggro: 1, protect: 0 });
assert.equal(pacing(32.5).aggro, 0.25);
assert.equal(pacing(67.5).aggro, 0.75);

const router = createEncounterRouter({ alone: 2, radius: 10, near: [20, 30], cooldown: [6, 6] }, () => 0.5);
assert.equal(router.tick(1, 11), 0);
assert.equal(router.tick(0.99, 11), 0);
assert.equal(router.tick(0.02, 11), 25);
assert.equal(router.tick(1, 11), 0); // cooldown
assert.equal(router.tick(1, 5), 0); // nearby rival resets lonely timer
assert.equal(router.tick(1, 11), 0);
assert.equal(router.tick(1, 11), 0);
assert.equal(router.tick(1, 11), 0);
assert.equal(router.tick(1, 11), 25);

const pitch = createPitchRamp(0.5, 0.05, 0.3);
assert.equal(pitch.next(1), 1);
assert.equal(pitch.next(1.1), 1.05);
assert.equal(pitch.next(1.2), 1.1);
assert.equal(pitch.next(2), 1); // previous pickups have expired
const capped = createPitchRamp(1, 0.1, 0.2);
let value = 1;
for (let i = 0; i < 8; i++) value = capped.next(3 + i * 0.01);
assert.equal(value, 1.2);
console.log('pacing tests passed');
