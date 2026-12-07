// Haptic map: only valid presets, sane values, per-frame sounds never vibrate.
import assert from 'node:assert';
import { HAPTIC_MAP, HAP_FORCE } from '../src/haptics.js';
const PRESETS = ['tick', 'tap', 'thud', 'success', 'warning', 'error'];
const one = (x) => (x.intensity ?? 0.6) >= 0 && (x.intensity ?? 0.6) <= 1 && (x.duration ?? 0) <= 1000 && (x.delay ?? 0) <= 1000;
const ok = (e) => (typeof e === 'string' ? PRESETS.includes(e) : Array.isArray(e) ? e.every(one) : one(e));
for (const [k, f] of Object.entries(HAPTIC_MAP))
  for (const v of [undefined, 0, 0.1, 0.5, 1, 3, 6, 9]) {
    const e = f(v);
    if (e !== null) assert.ok(ok(e), `${k}(${v}) -> ${JSON.stringify(e)}`);
  }
assert.strictEqual(HAPTIC_MAP.stomp(0.1), null, 'faint distant stomps stay silent');
assert.ok(!('step' in HAPTIC_MAP) && !('creak' in HAPTIC_MAP), 'per-frame sounds never buzz');
const len = (lv) => HAPTIC_MAP.hatch(lv).at(-1).duration;
assert.ok(len(6) > len(0), 'rarer hatches vibrate longer');
for (const k in HAP_FORCE) assert.ok(k in HAPTIC_MAP, `forced ${k} is mapped`);
console.log('haptics tests passed');
