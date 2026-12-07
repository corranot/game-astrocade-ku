import assert from 'node:assert/strict';
import { inVisionCone, coneRange, stepGuardState, eventPhase, spillVelocity, ALERT_TIME, EVENT_INTERVAL, FRENZY_DUR } from '../src/logic/stealth.js';

// cone faces +z when yaw = 0
assert.equal(inVisionCone(0, 0, 0, 0, 5, 8), true);
assert.equal(inVisionCone(0, 0, 0, 0, -5, 8), false);      // behind
assert.equal(inVisionCone(0, 0, 0, 5, 1, 8), false);       // far to the side
assert.equal(inVisionCone(0, 0, 0, 0, 9, 8), false);       // out of range
assert.equal(inVisionCone(0, 0, 0, 0, -1, 8), true);       // bumped into (hearing radius)
assert.equal(inVisionCone(0, 0, Math.PI / 2, 5, 0, 8), true); // facing +x
assert.ok(coneRange(1) > coneRange(0));

// state machine: spot -> wind-up -> chase -> lose
let s = stepGuardState('patrol', 0, true, true, 0.1);
assert.equal(s.state, 'alert'); assert.equal(s.event, 'spotted');
s = stepGuardState(s.state, s.timer, true, true, ALERT_TIME + 0.01);
assert.equal(s.state, 'chase'); assert.equal(s.event, 'chase');
s = stepGuardState(s.state, s.timer, false, true, 0.5);
assert.equal(s.state, 'chase');
s = stepGuardState(s.state, s.timer, false, false, 2);
assert.equal(s.state, 'patrol'); assert.equal(s.event, 'lost');
assert.equal(stepGuardState('alert', 0.3, false, false, 0.1).state, 'patrol');

// blizzard event timing
assert.equal(eventPhase(10).active, false);
assert.equal(Math.round(eventPhase(10).nextIn), 80);
assert.equal(eventPhase(EVENT_INTERVAL + 1).active, true);
assert.equal(Math.round(eventPhase(EVENT_INTERVAL + 1).remaining), FRENZY_DUR - 1);
assert.equal(eventPhase(EVENT_INTERVAL + FRENZY_DUR + 1).active, false);
assert.equal(eventPhase(EVENT_INTERVAL * 2 + 2).index, 2);

// spilled eggs fly toward the thief
const v = spillVelocity(0, 0, 0, 10, 0, 1, 0.5);
assert.ok(v.vz > 0 && Math.abs(v.vx) < 0.5);

console.log('stealth tests passed');
