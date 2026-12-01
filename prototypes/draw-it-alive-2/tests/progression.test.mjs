import test from 'node:test';
import assert from 'node:assert/strict';
import { STICKERS } from '../art.js';
import { SAVE_ID, isOwnSave, stickerChoices } from '../progress.js';

test('only a save written by this game is read; a part 1 save or junk starts fresh', () => {
  assert.equal(isOwnSave({ game: SAVE_ID, progressVersion: 1, level: 4 }), true);
  assert.equal(isOwnSave({ progressVersion: 7, level: 49 }), false); // a part 1 save
  assert.equal(isOwnSave({ game: 'other', progressVersion: 1 }), false);
  assert.equal(isOwnSave({ game: SAVE_ID }), false);
  assert.equal(isOwnSave(null), false);
  assert.equal(isOwnSave('x'), false);
});

test('sticker choices come from the earliest unfinished set', () => {
  assert.deepEqual(stickerChoices([], STICKERS.length).length, 6);
  assert.deepEqual(stickerChoices([0, 1, 2, 3, 4, 5], STICKERS.length)[0], 6);
});
