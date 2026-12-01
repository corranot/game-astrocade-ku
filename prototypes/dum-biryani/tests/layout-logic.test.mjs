import assert from 'node:assert/strict';
import { STAGE_WIDTH, STAGE_HEIGHT, clamp, readOffset, clampOffset, roundOffset, writeLayoutOffset } from '../src/layout-logic.js';

assert.equal(clamp(4, 0, 10), 4);
assert.equal(clamp(-10, 0, 10), 0);
assert.equal(clamp(12, 0, 10), 10);
assert.equal(clamp('bad', -5, 5), 0);
assert.deepEqual(readOffset(null), { x: 0, y: 0 });
assert.deepEqual(readOffset({ x: 999, y: -999 }), { x: STAGE_WIDTH, y: -STAGE_HEIGHT });
assert.deepEqual(readOffset({ x: 'bad', y: 15 }), { x: 0, y: 15 });
assert.deepEqual(clampOffset(50, -50, { minX: 0, maxX: 40, minY: -30, maxY: 0 }), { x: 40, y: -30 });
assert.deepEqual(clampOffset(NaN, 2, { minX: -1, maxX: 1, minY: 0, maxY: 3 }), { x: 0, y: 2 });
assert.equal(roundOffset(1.236), 1.24);
const cfg = { tuning: { coinMultiplier: 1 } };
writeLayoutOffset(cfg, 'brand', { x: 12.345, y: -8.888 });
assert.deepEqual(JSON.parse(JSON.stringify(cfg)).editor.layout.brand, { x: 12.35, y: -8.89 });
writeLayoutOffset(cfg, 'brand', { x: 999, y: 900 });
assert.deepEqual(cfg.editor.layout.brand, { x: STAGE_WIDTH, y: STAGE_HEIGHT });
console.log('layout logic tests passed');
