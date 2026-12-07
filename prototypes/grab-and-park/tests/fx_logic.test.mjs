import assert from 'node:assert';
import { FX, makeGate, stepShake, engineLevel, needsRumbleUpdate } from '../fx_logic.js';

for (let i = 0; i <= 13; i++) assert.ok(FX[i] && FX[i].haptic, 'every event has a haptic ' + i);
for (const k in FX) { const h = FX[k].haptic; if (Array.isArray(h)) assert.ok(h.length <= 8); }

const g = makeGate();
assert.equal(g(0, 0), true);
assert.equal(g(0, 50), false, 'coins throttled');
assert.equal(g(0, 100), true);
assert.equal(g(99, 0), false, 'unknown id');

let s = { amp: 10 };
for (let i = 0; i < 60; i++) s = stepShake(s.amp, 1 / 60, i / 60);
assert.equal(s.amp, 0, 'shake decays to rest');

assert.equal(engineLevel(0, false), null);
assert.equal(engineLevel(0.5, true), null, 'no rumble when paused');
const e = engineLevel(1, false); assert.ok(e.intensity <= 0.4 && e.intensity > 0.3);

assert.equal(needsRumbleUpdate(null, null, 0), false);
assert.equal(needsRumbleUpdate(null, e, 0), true);
assert.equal(needsRumbleUpdate(e, e, 100), false);
assert.equal(needsRumbleUpdate(e, e, 3000), true, 'refresh before 5 s timeout');
console.log('fx_logic ok');
