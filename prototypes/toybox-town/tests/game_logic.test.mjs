import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// The original game is a single legacy inline module. Extract the exact pure helper
// declarations from that module so tests exercise the runtime implementation itself.
const source = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const start = source.indexOf('      function wrapAngle(value) {');
const end = source.indexOf('      function addObj(o, x, y, z, yaw) {', start);
assert.ok(start >= 0 && end > start, 'runtime helper block is present');
const helpers = new Function(`${source.slice(start, end)}\nreturn { wrapAngle, normalizePropLayout, towerBonusTarget, setStarBit, countStarBits, gardenUnlocked };`)();

test('layout override rejects incomplete and non-finite coordinates', () => {
  assert.equal(helpers.normalizePropLayout(null), null);
  assert.equal(helpers.normalizePropLayout({ x: 1, y: 1, z: 2 }), null);
  assert.equal(helpers.normalizePropLayout({ x: 1, y: Infinity, z: 2, yaw: 0 }), null);
});

test('layout positions clamp to room limits and keep props above the floor', () => {
  assert.deepEqual(helpers.normalizePropLayout({ x: 99, y: -8, z: -99, yaw: 0 }, 0.42), {
    x: 72, y: 0.42, z: -12, yaw: 0,
  });
});

test('layout rotations normalize to a stable full-turn range', () => {
  const p = helpers.normalizePropLayout({ x: 0, y: 1, z: 0, yaw: 5 * Math.PI });
  assert.ok(p.yaw >= -Math.PI && p.yaw <= Math.PI);
  assert.ok(Math.abs(helpers.wrapAngle(2 * Math.PI)) < 1e-10);
});

test('mega-tower bonus triggers at a stable rounded threshold', () => {
  assert.equal(helpers.towerBonusTarget(28), 20);
  assert.equal(helpers.towerBonusTarget(10, 0.5), 5);
  assert.equal(helpers.towerBonusTarget(0), 0);
});

test('adding Garden stars preserves 24-bit saves and safely supports star 32', () => {
  const oldMask=0x00ffffff;
  const withGarden=helpers.setStarBit(oldMask,24);
  assert.equal(withGarden,0x01ffffff);
  const final=helpers.setStarBit(withGarden,31);
  assert.equal(final,0x81ffffff);
  assert.equal(helpers.countStarBits(oldMask,24),24);
  assert.equal(helpers.countStarBits(final,32),26);
  assert.equal(helpers.gardenUnlocked(11),false);
  assert.equal(helpers.gardenUnlocked(12),true);
});
