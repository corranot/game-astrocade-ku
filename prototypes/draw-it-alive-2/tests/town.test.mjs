// PROTOTYPE - NOT FOR PRODUCTION
// My Town rules: street layout, the picture of the day by date, night hours.
import test from 'node:test';
import assert from 'node:assert/strict';
import { layout, dailyPick, isNight, LOT, PLOT, GATE } from '../town.js';

const drawnFirst = (n) => Array.from({ length: 10 }, (_, i) => i < n);

test('each fixed picture adds its friend after its chapter plot, in order', () => {
  const { items } = layout(drawnFirst(3), 1, [false], []);
  assert.deepEqual(items.map((it) => it.type + (it.kind || it.c)), ['bld0', 'respatch', 'reszip', 'ressplash']);
  assert.equal(items[0].built, false); // an unfinished chapter shows its building as a goal
  assert.equal(items[1].x, GATE + PLOT + LOT / 2);
  assert.equal(items[2].x - items[1].x, LOT);
});

test('a finished chapter builds its building and the next chapter starts after it', () => {
  const { items } = layout(drawnFirst(6), 2, [true, false], []);
  assert.equal(items.filter((it) => it.type === 'bld').length, 2);
  assert.equal(items[0].built, true);
  assert.equal(items[6].type, 'bld'); assert.equal(items[6].c, 1);
  assert.equal(items[7].kind, 'mouse');
});

test('rare friends live at the far end, the street grows with every friend', () => {
  const a = layout(drawnFirst(10), 2, [true, true], []), b = layout(drawnFirst(10), 2, [true, true], [0, 4]);
  assert.equal(b.items.at(-1).kind, 'moonOwl'); assert.equal(b.items.at(-2).kind, 'goldPuppy');
  assert.equal(b.width - a.width, 2 * LOT);
});

test('unknown rares and pictures without a friend are skipped', () => {
  const { items } = layout(Array(20).fill(true), 2, [true, true], [99]);
  assert.equal(items.filter((it) => it.type === 'res').length, 10);
});

test('the picture of the day is the same all day, changes each day and covers the whole pool', () => {
  assert.equal(dailyPick(20261201, 7), dailyPick(20261201, 7));
  assert.notEqual(dailyPick(20261201, 7), dailyPick(20261202, 7));
  const seen = new Set(); for (let d = 1; d <= 7; d++) seen.add(dailyPick(20261200 + d, 7));
  assert.equal(seen.size, 7);
  assert.equal(dailyPick(20261231, 7) === dailyPick(20270101, 7), false); // across a year end too
  assert.equal(dailyPick(20261201, 0), -1);
});

test('night is from 19:00 to 05:59 on the player\'s clock', () => {
  assert.equal(isNight(19), true); assert.equal(isNight(2), true); assert.equal(isNight(6), false); assert.equal(isNight(18), false);
});
