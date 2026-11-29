// Pure helpers for safe farm-plot transactions.
export function creatureSaleValue(incomePerSecond, seconds = 600) {
  return Math.floor(Math.max(0, incomePerSecond) * seconds);
}

export function removeFarmCreature(farm, creature) {
  if (!Array.isArray(farm) || !creature || creature.kind !== "cr") return null;
  const index = farm.indexOf(creature);
  if (index < 0) return null;
  return farm.slice(0, index).concat(farm.slice(index + 1));
}
