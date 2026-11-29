import assert from 'node:assert/strict';
import { advanceReel } from '../js/reel_rules.js';

const reelAtCadence = (start, interval, drainPerSecond, tapGain = 0.22) => {
  let progress = start;
  const frames = Math.round(interval / (1 / 60));
  for (let frame = 0; frame < frames * 30; frame++) {
    const taps = frame % frames === 0 ? 1 : 0;
    const next = advanceReel(progress, tapGain, taps, drainPerSecond, 1 / 60);
    progress = next.progress;
    if (next.caught) return { caught: true, frame, progress };
  }
  return { caught: false, progress };
};

assert.equal(advanceReel(0.9, 0.18, 1, 0.12, 1 / 60).caught, true, 'a strong tug can finish the reel immediately');
assert.equal(advanceReel(0.4, 0.18, 0, 0.12, 0.5).progress, 0.37, 'line drains steadily while the player pauses');
assert.ok(reelAtCadence(0.65, 0.5, 0.14).caught, 'first catch remains forgiving at two taps per second');
assert.ok(reelAtCadence(0.35, 0.5, 0.19).caught, 'later high-rarity catch stays achievable at two taps per second');
assert.ok(reelAtCadence(0.35, 1, 0.19).caught, 'even slow tapping eventually advances the highest-rarity reel');
assert.equal(advanceReel(1, 0.1, 0, 0.2, 0.016).caught, true, 'a full meter remains caught');

console.log('reel progress: first and later catches remain achievable at human touch cadences');
