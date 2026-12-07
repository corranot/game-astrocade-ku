// Pure economy + progression formulas of RUN! Pet Thief 3D (extracted from the inline core; unit-tested).
// Balance notes (tools/econ_sim.py of the original build): 1st rebirth ~21 min, 2nd ~35, 3rd ~53.

/** shop upgrade price at a level: x1.6 per level, rounded to 10 */
export const upgradePrice = (base, lv) => Math.round((base * Math.pow(1.6, lv)) / 10) * 10;
/** hero run speed (m/s) from the speed upgrade level: 6.2 -> 9.4 asymptotically */
export const heroSpeedBase = (lv) => 6.2 + 3.2 * (1 - Math.pow(0.9, lv));
/** hero jump impulse from the jump upgrade level: 9.2 -> 11.4 asymptotically */
export const jumpBase = (lv) => 9.2 + 2.2 * (1 - Math.pow(0.9, lv));
/** passive income multiplier from the income upgrade */
export const incomeMult = (lv) => 1 + 0.25 * lv;
/** every rebirth doubles all coin gains forever */
export const rebirthMult = (reb) => Math.pow(2, reb);
/** price of the next display slot (6 are free) */
export const slotPrice = (slots) => Math.round((300 * Math.pow(1.42, slots - 6)) / 10) * 10;
/** price of the next rebirth */
export const rebirthPrice = (reb) => 15000 * Math.pow(6, reb);
/** XP needed to finish level l */
export const xpNeed = (l) => Math.round(100 * Math.pow(1.35, l - 1));
/** passive coins per second of the displayed pets (3% of value each) */
export const petIncome = (pets, mult) => pets.reduce((s, p) => s + p.val * 0.03, 0) * mult;

/** weighted rarity pick: luck tilts weight towards higher tiers (w_i * (1 + luck * i)); r in [0,1) */
export function pickRarity(weights, luck, r) {
  const w = weights.map((x, i) => x * (1 + luck * i));
  let t = w.reduce((a, b) => a + b, 0) * r;
  for (let i = 0; i < w.length; i++) if ((t -= w[i]) <= 0) return i;
  return 0;
}

/** Head Start consumable (coin sink that scales with progress): price by player level, rounded to 10 */
export const headStartPrice = (lvl) => Math.round((120 * Math.pow(1.25, Math.max(0, lvl - 1))) / 10) * 10;
export const HEAD_START_MAX = 5; // stack cap
export const HEAD_START_DELAY = 2.5; // seconds the Golem sleeps in after the grab
