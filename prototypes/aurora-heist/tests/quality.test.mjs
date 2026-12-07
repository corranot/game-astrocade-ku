import assert from 'node:assert/strict';
import { pickQuality, stepRenderScale, QUALITY } from '../src/logic/quality.js';

assert.equal(pickQuality({ mobileUA: true }), 'low');
assert.equal(pickQuality({ coarsePointer: true }), 'low');
assert.equal(pickQuality({ cores: 2, memory: 8 }), 'low');
assert.equal(pickQuality({ cores: 8, memory: 8 }), 'high');
assert.ok(QUALITY.low.maxDpr <= 1 && !QUALITY.low.shadows && !QUALITY.low.physical);

assert.equal(stepRenderScale(1, 33, 0.6), 0.9);
assert.equal(stepRenderScale(0.62, 40, 0.6), 0.6);
assert.equal(QUALITY.low.minScale, 0.7);
assert.equal(stepRenderScale(0.8, 10, 0.6), 0.85);
assert.equal(stepRenderScale(1, 10, 0.6), 1);
assert.equal(stepRenderScale(0.8, 18, 0.6), 0.8);

console.log('quality tests passed');
