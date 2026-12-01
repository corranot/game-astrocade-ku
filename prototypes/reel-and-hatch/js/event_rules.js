/* Pure, testable rules for the Festival of Lights. It began on the shared release timestamp and now
   runs as a weekly festival that never ends: every seven days a fresh week starts. Lantern Eggs drop in
   every sea once the tutorial is done, and the creature a Lantern Egg hatches into follows the sea it
   was caught in, so an early sea never receives a late-sea income. Saved state records the start only
   as an additive compatibility field. */
export const FESTIVAL_START_MS = 1795630616307;
export const FESTIVAL_DURATION_MS = 7 * 24 * 60 * 60 * 1000;
export const FESTIVAL_SEA = 11;
export const FESTIVAL_EGG_ID = 47;
export const FESTIVAL_CREATURE_IDS = Object.freeze([67, 68, 69, 70, 71]);
/* Drop chance per egg roll: Crystal Reef keeps its original rate, the other seas a little less. */
export const FESTIVAL_DROP_CHANCE = 0.12;
export const FESTIVAL_DROP_CHANCE_OTHER = 0.08;
/* Lantern Eggs start once the tutorial is complete (TUT.DONE in 70_play.js), so the guided first catches stay as they are. */
export const FESTIVAL_FROM_TUT = 7;
/* A player who has never hatched a festival creature gets a Lantern Egg by this many eggs after the tutorial. */
export const FESTIVAL_PITY = 5;
/* Hatch odds by sea: [last sea of the band, [[creature rank, weight], ...]]. Ranks: 0 common, 1 uncommon,
   2 rare, 3 epic, 5 mythic. The last band is the original Crystal Reef split (55/35/10). */
export const FESTIVAL_BANDS = Object.freeze([
  [2, [[0, 75], [1, 25]]],
  [5, [[1, 70], [2, 30]]],
  [8, [[2, 65], [3, 35]]],
  [11, [[2, 55], [3, 35], [5, 10]]],
]);

export function festivalActive(start = FESTIVAL_START_MS, now = Date.now()) {
  return Number.isFinite(start) && start > 0 && Number.isFinite(now) && now >= start;
}

/** Whole days left in the current festival week (7 on its first day, 1 on its last). */
export function festivalDaysLeft(start = FESTIVAL_START_MS, now = Date.now()) {
  if (!festivalActive(start, now)) return 0;
  const into = (now - start) % FESTIVAL_DURATION_MS;
  return Math.ceil((FESTIVAL_DURATION_MS - into) / 86_400_000);
}

/** Festival week number, counting from 1. */
export function festivalWeek(start = FESTIVAL_START_MS, now = Date.now()) {
  return festivalActive(start, now) ? Math.floor((now - start) / FESTIVAL_DURATION_MS) + 1 : 0;
}

export function canRollFestivalEgg(sea, start = FESTIVAL_START_MS, now = Date.now(), tut = FESTIVAL_FROM_TUT) {
  return Number.isFinite(sea) && sea >= 1 && sea <= FESTIVAL_SEA && tut >= FESTIVAL_FROM_TUT && festivalActive(start, now);
}

export function festivalDropChance(sea) {
  return sea === FESTIVAL_SEA ? FESTIVAL_DROP_CHANCE : FESTIVAL_DROP_CHANCE_OTHER;
}

/** True when the Lantern Egg is given without a roll: the player owns no festival creature yet and has missed enough rolls. */
export function festivalPityDue(misses, ownsFestivalCreature) {
  return !ownsFestivalCreature && misses >= FESTIVAL_PITY;
}

function bandOf(sea) {
  const n = Number.isFinite(sea) && sea >= 1 ? sea : FESTIVAL_SEA;
  return (FESTIVAL_BANDS.find(b => n <= b[0]) || FESTIVAL_BANDS[FESTIVAL_BANDS.length - 1])[1];
}

/** The festival creature a Lantern Egg hatches into; an egg without a recorded sea uses the Crystal Reef odds. */
export function eventCreaturePick(creatures, roll, sea = FESTIVAL_SEA) {
  const eligible = creatures.filter(c => c && c.event);
  if (!eligible.length) return null;
  const band = bandOf(sea).filter(([rank]) => eligible.some(c => c.rank === rank));
  if (!band.length) return eligible.sort((a, b) => a.rank - b.rank)[0];
  const total = band.reduce((s, [, w]) => s + w, 0);
  let x = Math.max(0, Math.min(0.999999999, Number.isFinite(roll) ? roll : 0)) * total;
  let rank = band[band.length - 1][0];
  for (const [r, w] of band) { if (x < w) { rank = r; break; } x -= w; }
  return eligible.find(c => c.rank === rank);
}
