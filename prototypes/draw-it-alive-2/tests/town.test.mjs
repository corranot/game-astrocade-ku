// PROTOTYPE - NOT FOR PRODUCTION
// My Town rules: street layout, the picture of the day by date, night hours.
import test from 'node:test';
import assert from 'node:assert/strict';
import { layout, dailyPick, isNight, PLOT, GATE, BLOCK, SLOTS, RARE_STEP } from '../town.js';

const drawnFirst = (n) => Array.from({ length: 10 }, (_, i) => i < n);

test('each fixed picture adds its friend around its chapter building, on the lawn or the street', () => {
  const { items } = layout(drawnFirst(3), 1, [false], []);
  assert.deepEqual(items.map((it) => it.type + (it.kind || it.c)), ['bld0', 'respatch', 'reszip', 'ressplash']);
  assert.equal(items[0].built, false); // an unfinished chapter shows its building as a goal
  assert.equal(items[0].x, GATE + PLOT / 2);
  assert.deepEqual(items.slice(1).map((it) => [it.x - GATE, it.row]), SLOTS.slice(0, 3));
  // friends stand on the lots beside their building, clear of its walls (half width 120) by a body's width
  for (const it of items.slice(1)) assert.ok(it.x - items[0].x >= 120 + 60, `friend at ${it.x} clears the building at ${items[0].x}`);
});

test('a finished chapter builds its building and the next chapter starts after it', () => {
  const { items } = layout(drawnFirst(6), 2, [true, false], []);
  assert.equal(items.filter((it) => it.type === 'bld').length, 2);
  assert.equal(items[0].built, true);
  assert.equal(items[6].type, 'bld'); assert.equal(items[6].c, 1); assert.equal(items[6].x, GATE + BLOCK + PLOT / 2);
  assert.equal(items[7].kind, 'mouse');
});

test('rare friends live at the far end, the street grows with every friend', () => {
  const a = layout(drawnFirst(10), 2, [true, true], []), b = layout(drawnFirst(10), 2, [true, true], [0, 4]);
  assert.equal(b.items.at(-1).kind, 'moonOwl'); assert.equal(b.items.at(-2).kind, 'goldPuppy');
  assert.equal(b.width - a.width, 2 * RARE_STEP);
  assert.deepEqual(b.items.slice(-2).map((it) => it.row), [1, 2]); // rares alternate between the street and the lawn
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
  const all = new Set(); for (let d = 1; d <= 14; d++) all.add(dailyPick(20261200 + d, 14));
  assert.equal(all.size, 14); // a fortnight brings every rare friend once
  assert.equal(dailyPick(20261231, 7) === dailyPick(20270101, 7), false); // across a year end too
  assert.equal(dailyPick(20261201, 0), -1);
});

test('night is from 19:00 to 05:59 on the player\'s clock', () => {
  assert.equal(isNight(19), true); assert.equal(isNight(2), true); assert.equal(isNight(6), false); assert.equal(isNight(18), false);
});
