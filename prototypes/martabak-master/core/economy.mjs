// Pure level, shop-price, tip and nightly-customer progression rules.
const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
const numberOr = (value, fallback) => {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
};

export function chefLevelForTotal(total) {
  return Math.floor(Math.sqrt(Math.max(0, Number(total) || 0) / 150)) + 1;
}

export function levelStart(level) {
  return 150 * (Number(level) - 1) * (Number(level) - 1);
}

export function levelProgress(total, level) {
  const start = levelStart(level);
  const next = levelStart(Number(level) + 1);
  return clamp((Number(total) - start) / Math.max(1, next - start), 0, 1);
}

export function upgradePrice(upgrades) {
  return Math.round(150 * Math.pow(1.3, Number(upgrades) || 0));
}

export function starUpgradePrice(stars) {
  return Math.round(2000 * Math.pow(2.5, Number(stars) || 0));
}

export function customersPerNight(firstNightCount, nightNumber, rushEvent = false) {
  const base = Number(firstNightCount);
  const n = Number(nightNumber);
  const regular = clamp(Math.round(Number.isFinite(base) ? base : 3) + Math.floor((n - 1) / 2), 1, 6);
  return regular + (rushEvent ? 1 : 0);
}

// Exact reward math for a delivered order. Inputs are explicit so this stays deterministic and testable.
export function calculateOrderTip({
  total,
  tipMultiplier = 1,
  orderMultiplier = 1,
  styleMultiplier = 1,
  eventMultiplier = 1,
  dishMultiplier = 1,
  gold = false,
  vip = false,
  celebrity = false,
  upgrades = 0,
  stars = 0,
  cheesePenalty = false,
  previousStreak = 0,
  pops = 0,
  dailyTopBonus = false,
} = {}) {
  const score = Math.max(0, numberOr(total, 0));
  const previous = Math.max(0, Math.floor(numberOr(previousStreak, 0)));
  const streak = score >= 85 ? previous + 1 : 0;
  const streakBonus = Math.min(0.5, 0.1 * Math.max(0, streak - 1));
  let multiplier =
    numberOr(tipMultiplier, 1) *
    numberOr(orderMultiplier, 1) *
    numberOr(styleMultiplier, 1) *
    numberOr(eventMultiplier, 1) *
    numberOr(dishMultiplier, 1) *
    (gold ? 2 : 1) *
    (vip ? (score >= 80 ? 3 : 1.5) : 1) *
    (celebrity ? (score >= 85 ? 2.5 : 1.2) : 1) *
    (1 + 0.06 * Math.max(0, numberOr(upgrades, 0))) *
    (1 + 0.25 * Math.max(0, numberOr(stars, 0)));
  if (cheesePenalty) multiplier /= 1.2;
  multiplier *= 1 + streakBonus;
  multiplier *= 1 + Math.min(0.2, 0.025 * Math.max(0, numberOr(pops, 0)));
  if (dailyTopBonus) multiplier *= 1.3;
  const tip = Math.max(1, Math.round((10 + score * 0.22) * multiplier));
  return { tip, streak, streakBonus, multiplier };
}
