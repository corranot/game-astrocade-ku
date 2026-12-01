import assert from 'node:assert/strict';
import { FESTIVAL_BANDS, FESTIVAL_CREATURE_IDS, FESTIVAL_DURATION_MS, FESTIVAL_DROP_CHANCE, FESTIVAL_DROP_CHANCE_OTHER, FESTIVAL_EGG_ID, FESTIVAL_FROM_TUT, FESTIVAL_PITY, FESTIVAL_SEA, FESTIVAL_START_MS, canRollFestivalEgg, eventCreaturePick, festivalActive, festivalDaysLeft, festivalDropChance, festivalPityDue, festivalWeek } from '../js/event_rules.js';

const start = FESTIVAL_START_MS, DAY = 24 * 60 * 60 * 1000;
assert.ok(start > 0);
assert.equal(FESTIVAL_DURATION_MS, 7 * DAY);
// Weekly festival: active from the start and never ends; the countdown restarts each week.
assert.equal(festivalActive(start, start - 1), false);
assert.equal(festivalActive(start, start), true);
assert.equal(festivalActive(start, start + FESTIVAL_DURATION_MS), true);
assert.equal(festivalActive(start, start + 52 * FESTIVAL_DURATION_MS), true);
assert.equal(festivalDaysLeft(start, start), 7);
assert.equal(festivalDaysLeft(start, start + DAY), 6);
assert.equal(festivalDaysLeft(start, start + FESTIVAL_DURATION_MS - 1), 1);
assert.equal(festivalDaysLeft(start, start + FESTIVAL_DURATION_MS), 7);
assert.equal(festivalDaysLeft(start, start + FESTIVAL_DURATION_MS + 3 * DAY), 4);
assert.equal(festivalWeek(start, start), 1);
assert.equal(festivalWeek(start, start + FESTIVAL_DURATION_MS), 2);
assert.equal(festivalWeek(start, start - 1), 0);
// Every sea after the tutorial; never before the tutorial is done.
for (let sea = 1; sea <= FESTIVAL_SEA; sea++) assert.equal(canRollFestivalEgg(sea, start, start + 1), true, 'sea ' + sea);
assert.equal(canRollFestivalEgg(0, start, start + 1), false);
assert.equal(canRollFestivalEgg(1, start, start + 1, FESTIVAL_FROM_TUT - 1), false);
assert.equal(canRollFestivalEgg(1, start, start - 1), false);
assert.equal(festivalDropChance(FESTIVAL_SEA), FESTIVAL_DROP_CHANCE);
assert.equal(festivalDropChance(1), FESTIVAL_DROP_CHANCE_OTHER);
assert.equal(FESTIVAL_EGG_ID, 47);
assert.equal(FESTIVAL_DROP_CHANCE, 0.12);
// Pity: only for a player who owns no festival creature yet.
assert.equal(festivalPityDue(FESTIVAL_PITY - 1, false), false);
assert.equal(festivalPityDue(FESTIVAL_PITY, false), true);
assert.equal(festivalPityDue(99, true), false);

const eventCreatures = [
  { id: 69, rank: 5, event: true }, { id: 67, rank: 2, event: true }, { id: 68, rank: 3, event: true },
  { id: 70, rank: 0, event: true }, { id: 71, rank: 1, event: true }, { id: 1, rank: 0, event: false },
];
assert.deepEqual(FESTIVAL_CREATURE_IDS, [67, 68, 69, 70, 71]);
// Crystal Reef (and eggs with no recorded sea) keep the original 55/35/10 split.
assert.equal(eventCreaturePick(eventCreatures, 0).id, 67);
assert.equal(eventCreaturePick(eventCreatures, 0.7).id, 68);
assert.equal(eventCreaturePick(eventCreatures, 0.99).id, 69);
assert.equal(eventCreaturePick(eventCreatures, 0.5, 0).id, 67);
// Early seas hatch early-sea creatures only.
assert.equal(eventCreaturePick(eventCreatures, 0, 1).id, 70);
assert.equal(eventCreaturePick(eventCreatures, 0.9, 2).id, 71);
assert.equal(eventCreaturePick(eventCreatures, 0, 3).id, 71);
assert.equal(eventCreaturePick(eventCreatures, 0.99, 5).id, 67);
assert.equal(eventCreaturePick(eventCreatures, 0.99, 8).id, 68);
for (const [, w] of FESTIVAL_BANDS) assert.equal(w.reduce((s, [, x]) => s + x, 0), 100);
for (let sea = 1; sea <= 8; sea++) for (let r = 0; r < 1; r += 0.01) assert.notEqual(eventCreaturePick(eventCreatures, r, sea).rank, 5, 'no mythic before sea 9');
assert.equal(eventCreaturePick([], 0.5), null);
console.log('weekly festival, every-sea drops, pity and per-sea creature selection ok');
