// Daily route is deterministic per day and safe in existing saves.
import assert from 'node:assert/strict';
import logic from '../game-logic.js';
const { DAILY_ROUTES, dailyRouteFor, dailyRoutePayout, defaultSave, sanitizeSave } = logic;

const a = dailyRouteFor('2026-6-15');
assert.deepEqual(a, dailyRouteFor('2026-6-15'));
assert.equal(a.day, '2026-6-15');
assert.equal(a.bonus, 8000);
assert.deepEqual(new Set(DAILY_ROUTES.map((r) => r.biome)), new Set(['rice', 'beach', 'city', 'mount', 'market']));
assert.notEqual(dailyRouteFor('2026-6-15').key, dailyRouteFor('2026-6-16').key);
assert.equal(dailyRouteFor('2026-6-15').bonus, 8000);
assert.equal(dailyRouteFor('2026-6-15', 4321).bonus, 4321);
assert.deepEqual(dailyRoutePayout('', a), { day: '2026-6-15', coins: 8000 });
assert.equal(dailyRoutePayout('2026-6-15', a), null); // only one completion reward per day
assert.deepEqual(dailyRoutePayout('2026-6-15', dailyRouteFor('2026-6-16')), { day: '2026-6-16', coins: 8000 });
assert.equal(dailyRoutePayout('', null), null);

const old = { coins: 43210, liv: 2, ownLiv: [0, 2], horn: 3, ownHorn: [0, 1, 3], stk: ['s_shift'], ds: '2026-6-14', dsN: 3, rw: 2, up: { tank: 1, brake: 2, cap: 3, tip: 4 } };
const cleaned = sanitizeSave(old, ['en', 'id', 'hi', 'vi', 'es', 'bn', 'ar'], logic.STICKERS.map(([id]) => id));
assert.equal(cleaned.coins, 43210);
assert.equal(cleaned.liv, 2);
assert.deepEqual(cleaned.ownLiv, [0, 2]);
assert.equal(cleaned.horn, 3);
assert.deepEqual(cleaned.stk, ['s_shift']);
assert.equal(cleaned.dsN, 3);
assert.equal(cleaned.rw, 2);
assert.deepEqual(cleaned.up, { tank: 1, brake: 2, cap: 3, tip: 4 });
assert.equal(cleaned.drPaid, '');
assert.equal(sanitizeSave({ drPaid: '2026-6-15' }, ['en','id','hi','vi','es','bn','ar'], []).drPaid, '2026-6-15');
assert.equal(sanitizeSave({ drPaid: 'bad' }, ['en','id','hi','vi','es','bn','ar'], []).drPaid, '');
assert.equal(defaultSave().drPaid, '');
assert.equal(defaultSave().drOn, 1);
assert.equal(sanitizeSave({ drOn: 0 }, ['en','id','hi','vi','es','bn','ar'], []).drOn, 0);
assert.equal(sanitizeSave({ drOn: 7 }, ['en','id','hi','vi','es','bn','ar'], []).drOn, 1);
console.log('daily_route tests passed');
