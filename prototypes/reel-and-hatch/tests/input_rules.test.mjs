import assert from 'node:assert/strict';
import { CAST_CHARGE_DELAY_MS, CAST_LOST_MS, STICK_LOST_MS, stickLost, screenStickToGround, castHoldLost, chargeMeterForHold, chargeReleasePower, matchesCastPointer, shouldFallbackReelClick, shouldStartCastCharge, shouldTapCastOnRelease } from '../js/input_rules.js';

assert.equal(shouldFallbackReelClick(true, 1, 'reel'), true, 'click fallback covers touch browsers without pointer events');
assert.equal(shouldFallbackReelClick(true, 1, 'reel', true), false, 'a handled pointer press cannot be counted twice');
assert.equal(shouldFallbackReelClick(true, 0, 'reel'), false, 'keyboard/programmatic clicks are ignored');
assert.equal(shouldFallbackReelClick(false, 1, 'reel'), false, 'desktop mouse keeps one input');
assert.equal(shouldFallbackReelClick(true, 1, 'bite'), false, 'hook timing is not double-counted');

assert.equal(shouldStartCastCharge('idle', true, CAST_CHARGE_DELAY_MS), true, 'a sustained valid press starts charging');
assert.equal(shouldStartCastCharge('idle', true, CAST_CHARGE_DELAY_MS - 1), false, 'a quick touch remains a tap');
assert.equal(shouldStartCastCharge('bite', true, 1000), false, 'charging cannot swallow the bite action');
assert.equal(shouldStartCastCharge('idle', false, 1000), false, 'blocked casts cannot charge');
assert.equal(shouldTapCastOnRelease(true, false, 'idle'), true, 'a quick press releases as a tap');
assert.equal(shouldTapCastOnRelease(true, true, 'charge'), false, 'charged release is handled by the charge state');
assert.equal(shouldTapCastOnRelease(false, false, 'idle'), false, 'non-charge press cannot replay as a tap');
assert.equal(matchesCastPointer(4, 4), true, 'only the originating pointer releases the charged cast');
assert.equal(matchesCastPointer(4, 5), false, 'an unrelated finger cannot release a charged cast');
assert.equal(chargeMeterForHold(CAST_CHARGE_DELAY_MS), 0, 'meter starts when the hold threshold is reached');
assert.ok(Math.abs(chargeMeterForHold(CAST_CHARGE_DELAY_MS + 575) - 0.5) < 0.002, 'meter phase follows real held duration');
assert.ok(Math.abs(chargeMeterForHold(CAST_CHARGE_DELAY_MS + 1150) - 1) < 0.002, 'full meter peak is reachable');
assert.equal(chargeMeterForHold(-1), 0, 'invalid duration stays safe');
assert.equal(chargeReleasePower(CAST_CHARGE_DELAY_MS + 40, 1.15, 0.22), 0.22, 'near-threshold release cannot fade out');
assert.ok(Math.abs(chargeReleasePower(CAST_CHARGE_DELAY_MS + 575, 1.15, 0.22) - 0.5) < 0.002, 'release uses the exact held-time power');

console.log('cast hold, tap fallback, and reel de-dup rules ok');

assert.equal(castHoldLost(CAST_LOST_MS - 1), false, 'a deliberate hold keeps charging');
assert.equal(castHoldLost(CAST_LOST_MS), true, 'a hold whose lift never came releases itself');
assert.equal(castHoldLost(NaN), false, 'no press time, no release');
assert.equal(chargeReleasePower(CAST_LOST_MS, 1.15, 0.22), 1, 'auto release casts at full power');
assert.ok(chargeMeterForHold(CAST_LOST_MS, 1.15) > 0.94, 'auto release is never a perfect (sweet spot .84-.94) cast');
assert.equal(stickLost(1000, 1000 + STICK_LOST_MS - 1), false, 'a moving stick keeps steering');
assert.equal(stickLost(1000, 1000 + STICK_LOST_MS), true, 'a stick with no moves lets go');
assert.equal(stickLost(undefined, 5000), false, 'no move time, no release');

// a pitched camera squashes ground-forward on screen to 0.5: a 45 deg thumb needs more forward on the ground
const sg = screenStickToGround(Math.SQRT1_2, Math.SQRT1_2, 1, 0, 0, 0.5);
assert.ok(Math.abs(Math.atan2(sg[0] * 1 + sg[1] * 0, sg[0] * 0 + sg[1] * 0.5) - Math.PI / 4) < 1e-9, 'screen direction matches the thumb');
assert.ok(Math.abs(Math.hypot(sg[0], sg[1]) - 1) < 1e-9, 'thumb strength is kept');
assert.deepEqual(screenStickToGround(1, 0, 1, 0, 0, 0.5).map((v) => +v.toFixed(9)), [1, 0], 'straight right stays right');
assert.deepEqual(screenStickToGround(0, -0.6, 1, 0, 0, 0.5).map((v) => +v.toFixed(9)), [0, -0.6], 'straight back stays back at the same strength');
assert.deepEqual(screenStickToGround(0, 0, 1, 0, 0, 0.5), [0, 0], 'no thumb, no move');
assert.deepEqual(screenStickToGround(0.3, 0.4, 1, 0, 2, 0), [0.3, 0.4], 'a degenerate view falls back to the plain mix');
