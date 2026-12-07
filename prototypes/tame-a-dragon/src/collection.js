// Pure Dragon-dex bitmask helpers. Each species has one bit per evolution stage.
export const SPECIES_COUNT = 30;
export const STAGE_COUNT = 5;
const toInt = (v, d = 0) => Number.isFinite(Number(v)) ? Math.floor(Number(v)) : d;

/** Return a new 30-slot dex with the selected species/stage marked as discovered. */
export function markStage(dex, species, stage) {
  const next = Array.isArray(dex) && dex.length === SPECIES_COUNT ? dex.map((v) => Math.max(0, toInt(v)) & 31) : Array(SPECIES_COUNT).fill(0);
  const sp = toInt(species, -1), st = toInt(stage, -1);
  if (sp >= 0 && sp < SPECIES_COUNT && st >= 0 && st < STAGE_COUNT) next[sp] |= 1 << st;
  return next;
}

export function hasStage(dex, species, stage) {
  const sp = toInt(species, -1), st = toInt(stage, -1);
  return !!(Array.isArray(dex) && sp >= 0 && sp < SPECIES_COUNT && st >= 0 && st < STAGE_COUNT && ((toInt(dex[sp]) & (1 << st)) !== 0));
}

export function countSpecies(dex) {
  return Array.isArray(dex) ? dex.slice(0, SPECIES_COUNT).reduce((n, v) => n + (toInt(v) ? 1 : 0), 0) : 0;
}

export function countStages(dex) {
  return Array.isArray(dex) ? dex.slice(0, SPECIES_COUNT).reduce((n, value) => {
    let v = toInt(value) & 31;
    while (v) { n += v & 1; v >>>= 1; }
    return n;
  }, 0) : 0;
}
