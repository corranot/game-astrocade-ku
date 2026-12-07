import assert from 'node:assert/strict';
import { emoteOnState, bubbleScale, EMOTE_DUR } from '../src/golemMood.js';
import { headStartPrice, HEAD_START_MAX, HEAD_START_DELAY } from '../src/economy.js';

assert.equal(emoteOnState('chase', 'stop'), 'rage');
assert.equal(emoteOnState('chase', 'stun'), 'dizzy');
assert.equal(emoteOnState('chase', 'decoy'), 'huh');
assert.equal(emoteOnState('stun', 'stun'), null);
assert.equal(emoteOnState('wake', 'chase'), null);
for (const k in EMOTE_DUR) {
  const d = EMOTE_DUR[k];
  assert.equal(bubbleScale(-0.1, d), 0);
  assert.equal(bubbleScale(d, d), 0);
  assert.equal(bubbleScale(d / 2, d), 1);
  assert.ok(bubbleScale(0.18, d) > 0.99);
}
assert.equal(headStartPrice(1), 120);
assert.ok(headStartPrice(10) > headStartPrice(5));
assert.equal(headStartPrice(10) % 10, 0);
assert.ok(HEAD_START_MAX >= 1 && HEAD_START_DELAY > 0);
console.log('mood tests ok');
