/* Pure, offline-safe daily challenge state. Never touches browser APIs or saved game fields. */
export const DAILY_COIN_REWARD = 25;
export const DAILY_CHAIN_TARGETS = [4, 5, 6];

export function dailyTargetForDay(day) {
  const stamp = Date.parse(String(day || '') + 'T00:00:00Z');
  const index = Number.isFinite(stamp) ? ((Math.floor(stamp / 86400000) % 3) + 3) % 3 : 0;
  return DAILY_CHAIN_TARGETS[index];
}

/** Additive migration: keeps the one current-day challenge and leaves all other save fields alone. */
export function normalizeDailyState(raw, today) {
  if (!raw || typeof raw !== 'object' || raw.day !== today) {
    return { day: today, progress: 0, claimed: false };
  }
  return {
    day: today,
    progress: Math.min(6, Math.max(0, Math.floor(Number(raw.progress) || 0))),
    claimed: raw.claimed === true,
  };
}

/** Store the best single-chain count; returns paid=true only on its first completion. */
export function recordDailyChain(raw, today, chainLinks, target) {
  const state = normalizeDailyState(raw, today);
  if (state.claimed) return { state, paid: false };
  state.progress = Math.max(state.progress, Math.min(target, Math.max(0, Math.floor(chainLinks || 0))));
  if (state.progress >= target) {
    state.claimed = true;
    return { state, paid: true };
  }
  return { state, paid: false };
}
