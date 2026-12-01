import assert from 'node:assert/strict';
import {
  advanceRegularStory,
  chooseRegularId,
  sanitizeRegularBook,
} from '../core/regulars.mjs';

const ids = ['budi', 'sari', 'oma'];

// Save data is clamped, unknown guests are ignored, and invalid fields safely default.
assert.deepEqual(
  sanitizeRegularBook(
    { budi: { c: 99, l: -8 }, sari: { c: 'not-a-number', l: 4.8 }, stranger: { c: 3, l: 1 } },
    ids,
  ),
  { budi: { c: 3, l: 0 }, sari: { c: 0, l: 4 } },
);
assert.deepEqual(sanitizeRegularBook(null, ids), {});

// Always give the next visit to the least recently seen unfinished regular.
assert.equal(chooseRegularId({ budi: { c: 2, l: 4 }, sari: { c: 1, l: 2 }, oma: { c: 3, l: 1 } }, ids), 'sari');
// Once all stories are complete, rotate fairly by last-visit order.
assert.equal(chooseRegularId({ budi: { c: 3, l: 4 }, sari: { c: 3, l: 2 }, oma: { c: 3, l: 1 } }, ids), 'oma');
assert.equal(chooseRegularId({}, []), null);

// Below threshold does not advance, pay, or mutate the old book.
const initial = { sari: { c: 1, l: 7 } };
const missed = advanceRegularStory(initial, 'sari', 69);
assert.equal(missed.advanced, false);
assert.equal(missed.reward, 0);
assert.deepEqual(missed.book.sari, { c: 1, l: 7 });
const invalidScore = advanceRegularStory(initial, 'sari', Number.NaN);
assert.equal(invalidScore.advanced, false);
assert.equal(invalidScore.reward, 0);
assert.deepEqual(initial.sari, { c: 1, l: 7 });

// Passing the threshold advances one chapter and pays exactly that chapter's reward.
const earned = advanceRegularStory(initial, 'sari', 70);
assert.deepEqual(earned, {
  book: { sari: { c: 2, l: 7 } },
  advanced: true,
  chapter: 2,
  reward: 120,
});
assert.deepEqual(initial.sari, { c: 1, l: 7 });

// The final chapter is capped and never pays twice.
const finished = advanceRegularStory({ oma: { c: 3, l: 9 } }, 'oma', 100);
assert.equal(finished.advanced, false);
assert.equal(finished.chapter, 3);
assert.equal(finished.reward, 0);
assert.deepEqual(finished.book.oma, { c: 3, l: 9 });

console.log('regulars rules: all tests passed');
