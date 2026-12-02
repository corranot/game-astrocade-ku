import assert from 'node:assert/strict';
import { AWAY, awayPay, awaySecs } from '../js/away_rules.js';

const H = 3600, T0 = 1_800_000_000_000;
assert.equal(awayPay(1, 2 * H), 3600, 'first 2 h pay half the farm rate');
assert.equal(awayPay(1, 8 * H), 9000, '8 h pays the same as before the cap was raised');
assert.equal(awayPay(1, 24 * H), 14760, 'a full day pays 0.1 of the rate after 8 h');
assert.ok(awayPay(1, 24 * H) / awayPay(1, 8 * H) < 1.7, 'a full day pays less than 1.7x an 8 h night');
assert.equal(awayPay(1, 99 * H), awayPay(1, 24 * H), 'pay stops growing at the 24 h cap');
assert.equal(awayPay(1, -5), 0, 'negative away pays nothing');
assert.equal(awaySecs(T0, T0 + 30 * 1000), 0, 'under a minute does not count');
assert.equal(awaySecs(T0, T0 + 30 * H * 1000), AWAY.MAX, 'away time caps at 24 h');
assert.equal(awaySecs(T0, T0 - H * 1000), 0, 'a clock set back pays nothing');
assert.equal(awaySecs(0, T0), 0, 'a new player is never away');
console.log('away_rules ok');
