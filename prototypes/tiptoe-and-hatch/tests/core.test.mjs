// Core pure logic: number formatting, upgrade costs, mutation odds, data integrity, translations.
import assert from 'node:assert';
import { fmt, clamp, angW } from '../src/util.js';
import { MUT, SP, SPN, UPG, upCost, pickMutation, RB } from '../src/data.js';
import { LANGS, I } from '../src/i18n.js';

// fmt
assert.strictEqual(fmt(999), '999');
assert.strictEqual(fmt(1500), '1.50K');
assert.strictEqual(fmt(25300), '25.3K');
assert.strictEqual(fmt(2.5e6), '2.50M');
assert.strictEqual(clamp(5, 0, 3), 3);
assert.ok(Math.abs(angW(3 * Math.PI) - Math.PI) < 1e-9);

// upgrades: costs rise and stop at max
for (let i = 0; i < UPG.length; i++) {
  for (let l = 1; l < UPG[i].max; l++) assert.ok(upCost(i, l) > upCost(i, l - 1), `upgrade ${i} level ${l} costs more`);
  assert.strictEqual(upCost(i, UPG[i].max), Infinity);
}

// mutations: q above the total chance = none; luck scales the odds
const total = MUT.slice(1).reduce((a, m) => a + m[2], 0);
assert.strictEqual(pickMutation(total + 0.001), 0);
assert.strictEqual(pickMutation(0), MUT.length - 1, 'lowest roll = rarest (Galaxy)');
assert.ok(pickMutation(total + 0.001, 2) > 0, 'Mutation Luck 2x turns a miss into a mutation');
let hits = 0;
for (let i = 0; i < 1000; i++) if (pickMutation(i / 1000, 5) > 0) hits++;
assert.ok(Math.abs(hits / 1000 - total * 5) < 0.01, 'luck 5 = 5x the chance');

// data integrity: 30 species, every rarity has a value, every language names every dino
assert.strictEqual(SP.length, 30);
for (const s of SP) assert.ok(RB[s[1]] > 0);
for (const k in SPN) assert.strictEqual(SPN[k].length, 30, `${k} has 30 dino names`);

// every language exists and has the settings strings
for (const l of LANGS) for (const k of ['set', 'sound', 'vib', 'play', 'evCoin', 'evCoinD', 'evLuck', 'evLuckD', 'share', 'parade', 'paradeTap', 'paradeGot', 'shareUnavailable', 'shareTagline']) assert.ok(I[l] && I[l][k], `${l}.${k}`);
console.log('core tests passed');
