import assert from 'node:assert/strict';
import * as E from '../src/economy.js';
import { readTexts, readTuning } from '../src/tuning.js';
import { fitFont } from '../src/studio.js';

// formulas match the original inline values
assert.equal(E.upgradePrice(100, 0), 100);
assert.equal(E.upgradePrice(100, 2), 260);
assert.equal(E.heroSpeedBase(0), 6.2);
assert.ok(E.heroSpeedBase(50) < 9.4 && E.heroSpeedBase(50) > 9.3);
assert.equal(E.rebirthMult(3), 8);
assert.equal(E.rebirthPrice(1), 90000);
assert.equal(E.slotPrice(6), 300);
assert.equal(E.xpNeed(1), 100);
assert.equal(E.petIncome([{ val: 100 }, { val: 200 }], 2), 18);

// rarity: r spans every tier in order; luck shifts the odds up
const W = [60, 26, 10, 3.4, 0.6];
assert.equal(E.pickRarity(W, 0, 0), 0);
assert.equal(E.pickRarity(W, 0, 0.999999), 4);
const avg = (luck) => {
  let s = 0;
  for (let i = 0; i < 1000; i++) s += E.pickRarity(W, luck, (i + 0.5) / 1000);
  return s / 1000;
};
assert.ok(avg(1) > avg(0));

// creator texts + starter coins
assert.deepEqual(readTexts({}), { title: 'RUN!', subtitle: 'PET THIEF 3D' });
assert.equal(readTexts({ texts: { title: '   ' } }).title, 'RUN!');
assert.equal(readTexts({ texts: { title: 'X'.repeat(40) } }).title.length, 14);
assert.equal(readTuning({ tuning: { startCoins: 99999 } }).startCoins, 5000);
assert.equal(fitFont(4, 92), 92);
assert.ok(fitFont(14, 92) * 14 * 0.62 <= 371);

console.log('economy tests ok');
