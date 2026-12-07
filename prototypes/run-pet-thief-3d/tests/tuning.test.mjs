import assert from 'node:assert/strict';
import {
  readTuning, dangerLevel, createHeartbeat, golemCapFrac, hapticForSfx, hapticForFeel,
} from '../src/tuning.js';

// defaults + clamping + garbage tolerance
const d = readTuning(undefined);
assert.deepEqual(d, { golemSpeed: 1, heroSpeed: 1, coinBoost: 1, startCoins: 0, dangerFx: true, haptics: true });
const c = readTuning({ tuning: { golemSpeed: 9, heroSpeed: 'x', coinBoost: 0, dangerFx: false } });
assert.equal(c.golemSpeed, 1.4);
assert.equal(c.heroSpeed, 1);
assert.equal(c.coinBoost, 1);
assert.equal(c.dangerFx, false);
assert.equal(c.haptics, true);

// the Golem can never match the hero's speed, whatever the knob
for (const g of [0.6, 1, 1.4]) assert.ok(golemCapFrac(readTuning({ tuning: { golemSpeed: g } }).golemSpeed) < 1);
assert.equal(golemCapFrac(1), 0.92);

// danger: 0 far / not chasing, 1 within reach, monotonic in between
assert.equal(dangerLevel(Infinity), 0);
assert.equal(dangerLevel(10), 0);
assert.equal(dangerLevel(1), 1);
let prev = 1;
for (let x = 1.6; x <= 7; x += 0.25) {
  const v = dangerLevel(x);
  assert.ok(v <= prev + 1e-9 && v >= 0 && v <= 1);
  prev = v;
}

// heartbeat: silent when safe, faster when closer
const countBeats = (lvl) => {
  const hb = createHeartbeat();
  let n = 0;
  for (let i = 0; i < 600; i++) if (hb.tick(1 / 60, lvl)) n++;
  return n;
};
assert.equal(countBeats(0.1), 0);
assert.ok(countBeats(1) > countBeats(0.5));
assert.ok(countBeats(1) <= 10 / 0.42 + 1);

// haptic maps
assert.equal(hapticForSfx('deposit'), 'success');
assert.equal(hapticForSfx('click'), null);
assert.ok(hapticForFeel('finisher').intensity > hapticForFeel('light').intensity);
assert.deepEqual(hapticForFeel('???'), hapticForFeel('light'));

console.log('tuning tests ok');
