import assert from 'node:assert/strict';
import { activeSessionDelta, dailyNext, shouldShowGiftButton } from '../js/gift_rules.js';

assert.equal(shouldShowGiftButton('title', false), false, 'keep title screen clean');
assert.equal(shouldShowGiftButton('tour', false), false, 'wait until active play begins');
assert.equal(shouldShowGiftButton('play', false), true, 'show the time-reward path immediately during play');
assert.equal(shouldShowGiftButton('play', true), true, 'keep the reward visible after the hatch tutorial step');
assert.equal(activeSessionDelta(1000, 2000, true), 1, 'play-time gifts count foreground wall time');
assert.equal(activeSessionDelta(1000, 2000, false), 0, 'hidden or non-play time is not counted');
assert.equal(activeSessionDelta(1000, 5000, true), 1, 'long frame gaps are clamped rather than granted in bulk');
assert.equal(activeSessionDelta(2000, 1000, true), 0, 'clock regressions cannot subtract time');

assert.equal(dailyNext(4), 5, 'a return after missed days continues the 7-day strip');
assert.equal(dailyNext(0), 1, 'first claim is day 1');
assert.equal(dailyNext(undefined), 1, 'old saves without a count start at day 1');
console.log('play-time gift preview visibility ok');
