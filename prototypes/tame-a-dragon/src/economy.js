// Pure economy formulas for Tame a Dragon: Sky Riders.
// Keep these free of window/document/lib so tests can validate tuning safely.
const safeInt = (v, min = 0) => Math.max(min, Math.floor(Number.isFinite(Number(v)) ? Number(v) : min));
const safeNum = (v, fallback = 0) => Number.isFinite(Number(v)) ? Number(v) : fallback;
const round5 = (v) => Math.round(v / 5) * 5;

/** Island progression multiplier; island is zero-based. */
export const islandMultiplier = (island) => 1 + Math.max(0, safeInt(island)) * 0.9;

/** Upgrade price at the current level (base × 1.35^level, rounded to nearest 5). */
export function upgradePrice(base, level) {
  return round5(Math.max(0, safeNum(base)) * Math.pow(1.35, safeInt(level)));
}

/** Fruit and gem cost to evolve a stage on a given island. */
export function evolutionCost(stage, island) {
  const st = safeInt(stage), isl = safeInt(island), mult = islandMultiplier(isl);
  return {
    fr: Math.round(15 * Math.pow(3, st) * (1 + 0.5 * isl)),
    gm: Math.round(60 * Math.pow(4, st) * mult),
  };
}

/** Price to ascend at the current ascend count. */
export function ascendCost(ascends) {
  return Math.round(12000 * Math.pow(8, safeInt(ascends)));
}

/** XP needed for the next level (levels are one-based). */
export function xpRequired(level) {
  return Math.round(100 * Math.pow(1.3, Math.max(0, safeInt(level, 1) - 1)));
}
