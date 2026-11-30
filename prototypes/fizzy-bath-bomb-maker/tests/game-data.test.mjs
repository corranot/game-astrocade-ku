import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { COLORS, TOPS, MOLDS, CUSTOMERS, SKINS, RARITY, DECOR, TOYS, IMAGE_IDS, SOUND_IDS } from '../game-data.js';

assert.equal(COLORS.length, 5);
assert.equal(TOPS.length, 5);
assert.equal(MOLDS, 5);
assert.equal(CUSTOMERS.length, 8);
assert.equal(SKINS.length, 6);
assert.equal(RARITY.length, 4);
assert.equal(DECOR.length, 4);
assert.equal(TOYS.length, 16);
assert.equal(new Set(TOYS.map(t => t.id)).size, TOYS.length);
assert.equal(new Set(IMAGE_IDS).size, IMAGE_IDS.length);
assert.ok(SOUND_IDS.includes('music'));

const config = JSON.parse(await readFile(new URL('../game_config.json', import.meta.url), 'utf8'));
assert.equal(config.rushSeconds, 60);
assert.deepEqual(config.editorLayout, { x: 0, y: 0, scale: 1 });
assert.equal(config.tipCoins.length, 3);
assert.equal(config.decorPrices.length, DECOR.length);
for (const lang of ['en', 'id', 'es', 'vi']) {
  assert.ok(config.strings[lang].rushMode);
  assert.ok(config.strings[lang].startRush);
}
assert.ok(config.strings.en.editorTitle && config.strings.en.rushAgain);
console.log('ok  static game data and editable config');
