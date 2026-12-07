// Runtime save migration/sanitization is pure and shared with game.js.
import assert from 'node:assert/strict';
import logic from '../game-logic.js';
const { defaultSave, sanitizeSave } = logic;
const LANGS = ['en', 'id', 'hi', 'vi', 'es', 'bn', 'ar'];
const STICKER_IDS = logic.STICKERS.map(([id]) => id);

const fresh = defaultSave();
assert.equal(fresh.v, 1);
assert.equal(fresh.coins, 0);
assert.deepEqual(fresh.up, { tank: 0, brake: 0, cap: 0, tip: 0 });
assert.deepEqual(sanitizeSave(null, LANGS, STICKER_IDS), fresh);

// Legacy values, bounds, and pt->bn migration; sanitize must not mutate source state.
const old = {
  coins: 12.8, best: -4, shifts: '3', liv: 7, ownLiv: [2, 2, -1, 12],
  horn: 4, ownHorn: [3, 3, 99], up: { tank: 7, brake: -2, cap: '2.4', tip: NaN },
  lang: 'pt', langOrder: ['en', 'id', 'hi', 'vi', 'es', 'pt', 'ar'],
  tut: { swipe: true, brake: 0, tel: 'yes' }, snd: 0, mus: 1, vib: 0,
  mis: { day: 'x', list: [{ k: 'm_dist', n: 3.4, p: 1.6, c: true, r: 23.2 }, {}, {}, {}, {}] },
  stats: { km: 4.8, riders: -1 }, pend: 23.7, stk: ['s_shift', 'bad', 's_shift'],
  rw: 3.3, ds: '2025-3-1', dsN: 4.6, used: ['l2', 'h5', 'wat', 'l99'],
};
const before = structuredClone(old);
const clean = sanitizeSave(old, LANGS, STICKER_IDS);
assert.deepEqual(old, before);
assert.equal(clean.coins, 13);
assert.equal(clean.best, 0);
assert.equal(clean.shifts, 3);
assert.equal(clean.liv, 0); // active look not owned => reset
assert.deepEqual(clean.ownLiv, [0, 2, 8]);
assert.equal(clean.horn, 1);
assert.deepEqual(clean.ownHorn, [0, 1, 3, 5]);
assert.deepEqual(clean.up, { tank: 5, brake: 0, cap: 2, tip: 0 });
assert.equal(clean.lang, 'bn');
assert.deepEqual(clean.langOrder, ['en', 'id', 'hi', 'vi', 'es', 'bn', 'ar']);
assert.deepEqual(clean.tut, { swipe: 1, brake: 0, tel: 1 });
assert.deepEqual(clean.mis.list, [
  { k: 'm_dist', n: 3, p: 2, c: 1, r: 23 },
  { k: 'm_pass', n: 1, p: 0, c: 0, r: 5000 },
  { k: 'm_pass', n: 1, p: 0, c: 0, r: 5000 },
]);
assert.deepEqual(clean.stats, { km: 5, riders: 0, perfect: 0 });
assert.equal(clean.pend, 24);
assert.deepEqual(clean.stk, ['s_shift']);
assert.equal(clean.rw, 3);
assert.deepEqual(clean.used, ['l2', 'h5']);
assert.equal(clean.dsN, 5);
assert.equal(clean.ds, '2025-3-1');
console.log('save tests passed');
