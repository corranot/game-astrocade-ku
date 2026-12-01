import assert from 'node:assert/strict';
import { shouldPlayIntro } from '../intro.mjs';

const blank = { introPlayed: false, tutorialDone: false, rounds: 0, smashed: 0, coins: 0, best: null,
  owned: [], wardrobe: [], stickers: [], equipped: 'spin', hat: 'none', skin: 'pink' };
assert.equal(shouldPlayIntro(blank), true, 'a fresh profile gets the first-play intro');
for (const legacy of [
  { rounds: 1 }, { smashed: 1 }, { best: 12 }, { tutorialDone: true },
  { owned: ['flop'] }, { wardrobe: ['party'] }, { stickers: ['toy0'] }, { equipped: 'flop' },
]) assert.equal(shouldPlayIntro({ ...blank, ...legacy }), false, 'legacy progress skips the intro');
assert.equal(shouldPlayIntro({ ...blank, introPlayed: true }), false, 'a played intro is one-time');
assert.equal(shouldPlayIntro({ ...blank, coins: 50 }), true, 'an unplayed daily gift alone does not hide the intro');
const existing = { ...blank, rounds: 8, coins: 240, owned: ['flop'], stickers: ['toy0'] };
const before = JSON.stringify(existing);
shouldPlayIntro(existing);
assert.equal(JSON.stringify(existing), before, 'the gate never mutates saved progress');
console.log('intro tests passed');
