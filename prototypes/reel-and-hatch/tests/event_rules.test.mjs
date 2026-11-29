import assert from 'node:assert/strict';
import { FESTIVAL_DURATION_MS, FESTIVAL_DROP_CHANCE, FESTIVAL_EGG_ID, FESTIVAL_SEA, FESTIVAL_START_MS, canRollFestivalEgg, eventCreaturePick, festivalActive, festivalDaysLeft } from '../js/event_rules.js';

const start = FESTIVAL_START_MS;
assert.ok(start > 0);
assert.equal(FESTIVAL_DURATION_MS, 7 * 24 * 60 * 60 * 1000);
assert.equal(festivalActive(start, start), true);
assert.equal(festivalDaysLeft(start, start), 7);
assert.equal(festivalDaysLeft(start, start + 24 * 60 * 60 * 1000), 6);
assert.equal(festivalActive(start, start + FESTIVAL_DURATION_MS - 1), true);
assert.equal(festivalActive(start, start + FESTIVAL_DURATION_MS), false);
assert.equal(festivalDaysLeft(start, start + FESTIVAL_DURATION_MS), 0);
assert.equal(canRollFestivalEgg(FESTIVAL_SEA, start, start + 1), true);
assert.equal(canRollFestivalEgg(FESTIVAL_SEA - 1, start, start + 1), false);
assert.equal(canRollFestivalEgg(FESTIVAL_SEA, start, start + FESTIVAL_DURATION_MS), false);
assert.equal(FESTIVAL_EGG_ID, 47);
assert.equal(FESTIVAL_DROP_CHANCE, 0.12);

const eventCreatures = [
  { id: 69, rank: 5, event: true },
  { id: 67, rank: 2, event: true },
  { id: 68, rank: 3, event: true },
  { id: 1, rank: 0, event: false },
];
assert.equal(eventCreaturePick(eventCreatures, 0).id, 67);
assert.equal(eventCreaturePick(eventCreatures, 0.7).id, 68);
assert.equal(eventCreaturePick(eventCreatures, 0.99).id, 69);
assert.equal(eventCreaturePick([], 0.5), null);
console.log('festival window and permanent creature selection ok');
