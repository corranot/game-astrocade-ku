// Pure game rules shared by the browser game and node:test; no DOM, window or platform APIs.
export const DEEP_DIVE_BIOMES = Object.freeze({
  reef: Object.freeze({ fog: 0x075a70, deep: 0x031e37, glow: 0x48d5b2, ray: 'rgba(104,235,255,.11)' }),
  kelp: Object.freeze({ fog: 0x315d49, deep: 0x102b30, glow: 0x94d47a, ray: 'rgba(158,239,188,.10)' }),
  trench: Object.freeze({ fog: 0x123a77, deep: 0x030c28, glow: 0x56b7ff, ray: 'rgba(115,183,255,.09)' }),
  wreck: Object.freeze({ fog: 0x67513b, deep: 0x1c2937, glow: 0xf3b875, ray: 'rgba(255,196,132,.09)' }),
});

export function deepDiveForDate(dateKey) {
  const match = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(String(dateKey || ''));
  if (!match) return 'reef';
  const day = Math.floor(Date.UTC(+match[1], +match[2] - 1, +match[3]) / 86400000);
  const order = Object.keys(DEEP_DIVE_BIOMES);
  return order[((day % order.length) + order.length) % order.length];
}

export const DEFAULT_TUNING = Object.freeze({
  playerSpeed: 1,
  rivalSpeed: 1,
  rivals: 12,
  eventEvery: 30,
  aggression: 1,
  coinMul: 1,
});

function boundedNumber(value, fallback, min, max, integer = false) {
  const number = typeof value === 'number' ? value : Number(value);
  if (value == null || value === '' || !Number.isFinite(number)) return fallback;
  const bounded = Math.max(min, Math.min(max, number));
  return integer ? Math.round(bounded) : bounded;
}

export function normalizeTuning(source = {}) {
  const values = source && typeof source === 'object' ? source : {};
  return {
    playerSpeed: boundedNumber(values.playerSpeed, DEFAULT_TUNING.playerSpeed, 0.5, 2),
    rivalSpeed: boundedNumber(values.rivalSpeed, DEFAULT_TUNING.rivalSpeed, 0.5, 2),
    rivals: boundedNumber(values.rivals, DEFAULT_TUNING.rivals, 0, 12, true),
    eventEvery: boundedNumber(values.eventEvery, DEFAULT_TUNING.eventEvery, 10, 120),
    aggression: boundedNumber(values.aggression, DEFAULT_TUNING.aggression, 0.3, 3),
    coinMul: boundedNumber(values.coinMul, DEFAULT_TUNING.coinMul, 0.5, 5),
  };
}

// Deterministic, bounded daily task selection. Kept compatible with the saved
// progress slots: slot order and mission type are derived from the local date.
export function dailyMissionSlots(dateKey, missionKeys) {
  const keys = Array.isArray(missionKeys) ? missionKeys.filter((key) => typeof key === 'string') : [];
  if (!keys.length) return [];
  let hash = 0;
  for (const char of String(dateKey || '')) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  const chosen = [];
  const target = Math.min(3, keys.length);
  for (let attempt = 0; chosen.length < target && attempt < 40; attempt++) {
    hash = (Math.imul(hash ^ (hash >>> 15), 2246822507) + 0x9e3779b9) >>> 0;
    const type = keys[hash % keys.length];
    if (!chosen.some((entry) => entry.t === type)) chosen.push({ t: type, lv: chosen.length });
  }
  return chosen;
}

export function calculateRoundCoins({ mass = 0, kills = 0, rank = Infinity, jaws = 0, dailyBonus = false } = {}) {
  const rankBonus = rank === 1 ? 60 : rank <= 3 ? 25 : 0;
  return Math.round((mass * 0.6 + kills * 12 + rankBonus + 10) * (1 + 0.1 * jaws) * (dailyBonus ? 2 : 1));
}

export function playerSpawnShield(roundsCompleted = 0) {
  return Number(roundsCompleted) === 0 ? 7 : 2.5;
}
