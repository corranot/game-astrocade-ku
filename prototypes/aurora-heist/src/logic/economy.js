// Pure economy / progression math for Aurora Heist. No DOM, no THREE, no lib.

export const TIERS = [
  { key: 'common',    name: 'Common',    color: 0xf4f8ff, value: 10,   weight: 1.0 },
  { key: 'uncommon',  name: 'Uncommon',  color: 0x6fd8ff, value: 25,   weight: 1.2 },
  { key: 'rare',      name: 'Rare',      color: 0xff3b5c, value: 60,   weight: 1.5 },
  { key: 'epic',      name: 'Epic',      color: 0x9b4dff, value: 150,  weight: 1.9 },
  { key: 'legendary', name: 'Legendary', color: 0xffc21a, value: 400,  weight: 2.4 },
  { key: 'mythic',    name: 'Mythic',    color: 0xff66ff, value: 1500, weight: 3.0 },
];

export const UPGRADES = {
  speed:    { base: 30,  growth: 1.65, max: 8 },
  capacity: { base: 45,  growth: 2.1,  max: 3 }, // capacity 2 -> 5
  turret:   { base: 120, growth: 2.2,  max: 3 },
};

export const BASE_CAPACITY = 2;
export const MAX_CAPACITY = 5;
export const MAX_PETS = 4;
export const HOME_SLOTS = 8;

/** Cost of buying the next level of an upgrade (Infinity when maxed). */
export function upgradeCost(kind, level) {
  const u = UPGRADES[kind];
  if (!u || level >= u.max) return Infinity;
  return Math.round(u.base * Math.pow(u.growth, level));
}

export function capacityFor(level) {
  return Math.min(MAX_CAPACITY, BASE_CAPACITY + level);
}

export function stackWeight(tiers) {
  let w = 0;
  for (const t of tiers) w += TIERS[t].weight;
  return w;
}

/** Movement speed given speed upgrade level and carried egg tiers. */
export function moveSpeed(baseSpeed, speedLevel, carriedTiers) {
  const boosted = baseSpeed * (1 + 0.1 * speedLevel);
  const slow = Math.max(0.6, 1 - 0.045 * stackWeight(carriedTiers));
  return boosted * slow;
}

/** Ice slide multiplier (slide boost scales with speed upgrade too). */
export function iceBoost(speedLevel) {
  return 1.45 + 0.05 * speedLevel;
}

/** Alert level 0..1 — how much the stack attracts guards. */
export function alertLevel(carriedTiers) {
  if (!carriedTiers.length) return 0;
  const top = Math.max(...carriedTiers);
  return Math.min(1, 0.25 + stackWeight(carriedTiers) * 0.08 + top * 0.08);
}

export const PETS = [
  null, null,
  { kind: 'penguin', name: 'Baby Penguin', bonus: 0.15 },
  { kind: 'fox',     name: 'Arctic Fox',   bonus: 0.3 },
  { kind: 'yeti',    name: 'Mini Yeti',    bonus: 0.6 },
  { kind: 'aurora',  name: 'Aurora Yeti',  bonus: 1.2 },
];

export function canIncubate(tier) { return tier >= 2; }
export function hatchTime(tier) { return 4 + tier * 2; }

export function petBonusSum(petTiers) {
  let s = 0;
  for (const t of petTiers) if (PETS[t]) s += PETS[t].bonus;
  return s;
}

/** Add a pet; if over capacity, drop the weakest. Returns new array. */
export function addPet(petTiers, tier) {
  const next = [...petTiers, tier].sort((a, b) => b - a);
  return next.slice(0, MAX_PETS);
}

export function coinMultiplier(rebirths, petTiers) {
  return (1 + 0.5 * rebirths) * (1 + petBonusSum(petTiers));
}

/** Banking bonus for delivering several eggs at once. */
export function comboBonus(n) {
  return n <= 1 ? 1 : 1 + 0.25 * (n - 1);
}

export function bankValue(tiers, mult, valueScale = 1) {
  let s = 0;
  for (const t of tiers) s += TIERS[t].value;
  return Math.round(s * comboBonus(tiers.length) * mult * valueScale);
}

/** Passive coins/sec from eggs displayed in the home nests. */
export function passiveRate(homeTiers, mult) {
  let s = 0;
  for (const t of homeTiers) s += TIERS[t].value * 0.02;
  return s * mult;
}

/** Keep the best HOME_SLOTS eggs on display. */
export function addHomeEgg(homeTiers, tier) {
  return [...homeTiers, tier].sort((a, b) => b - a).slice(0, HOME_SLOTS);
}

export function rebirthCost(rebirths) {
  return Math.round(2500 * Math.pow(3, rebirths));
}

/** Roll the tier a nest spawns: nest tier, with a small chance of +1. */
export function rollTier(nestTier, rnd) {
  if (nestTier < 4 && rnd < 0.12) return nestTier + 1;
  return nestTier;
}

/** How far up the "Do Re Mi" scale a consecutive bank is (0..7). */
export function streakNote(streak) {
  return Math.min(7, Math.max(0, streak));
}

/** How many coins flow into a pad per second. */
export function padFlowRate(cost) {
  return Math.max(60, cost * 1.4);
}
