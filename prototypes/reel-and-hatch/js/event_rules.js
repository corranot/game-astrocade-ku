/* Pure, testable rules for the seven-day Festival of Lights. The release timestamp is
   shared by every player; saved state records it only as an additive compatibility field. */
export const FESTIVAL_START_MS = 1795630616307;
export const FESTIVAL_DURATION_MS = 7 * 24 * 60 * 60 * 1000;
export const FESTIVAL_SEA = 11;
export const FESTIVAL_EGG_ID = 47;
export const FESTIVAL_CREATURE_IDS = Object.freeze([67, 68, 69]);
export const FESTIVAL_DROP_CHANCE = 0.12;

export function festivalActive(start = FESTIVAL_START_MS, now = Date.now()) {
  return Number.isFinite(start) && start > 0 && Number.isFinite(now) && now >= start && now < start + FESTIVAL_DURATION_MS;
}

export function festivalDaysLeft(start = FESTIVAL_START_MS, now = Date.now()) {
  if (!festivalActive(start, now)) return 0;
  return Math.ceil((start + FESTIVAL_DURATION_MS - now) / 86_400_000);
}

export function canRollFestivalEgg(sea, start = FESTIVAL_START_MS, now = Date.now()) {
  return sea === FESTIVAL_SEA && festivalActive(start, now);
}

export function eventCreaturePick(creatures, roll) {
  const eligible = creatures.filter(c => c && c.event).sort((a, b) => a.rank - b.rank);
  if (!eligible.length) return null;
  const x = Math.max(0, Math.min(0.999999999, Number.isFinite(roll) ? roll : 0)) * 100;
  const limits = eligible.length === 3 ? [55, 90, 100] : eligible.map((_, i) => 100 * (i + 1) / eligible.length);
  for (let i = 0; i < eligible.length; i++) if (x < limits[i]) return eligible[i];
  return eligible[eligible.length - 1];
}
