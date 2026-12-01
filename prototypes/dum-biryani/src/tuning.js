/**
 * Pure tuning + feel logic for Dum Biryani (no window/document/lib access).
 *
 * - resolveTuning(cfg): reads creator settings from gameConfig.tuning with safe clamps.
 * - hapticForSound(name): maps the kitchen's sound effects to phone vibration.
 * - hapticForVerdict(key): maps a step verdict (Perfect!/Good/Burnt!...) to vibration.
 */

export const TUNING_DEFAULTS = Object.freeze({
  coinMultiplier: 1, // scales coins earned per plate
  timingForgiveness: 1, // scales every "perfect" timing window
  dailyStreakBonus: 40, // coins per streak day on the daily login reward
  unlockAllDishes: false, // creator/testing: every biryani open from the start
  chefRush: true, // speed bonus for fast, well-cooked plates
  rushFastSeconds: 60, // full speed-bonus time window (needs real-player calibration)
  rushSlowSeconds: 150, // time where the speed bonus fades to zero
  rushMaxCoins: 80,
});

const LIMITS = {
  coinMultiplier: [0.25, 5],
  timingForgiveness: [0.5, 2],
  dailyStreakBonus: [0, 200],
  rushFastSeconds: [20, 120],
  rushSlowSeconds: [60, 300],
  rushMaxCoins: [0, 200],
};

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

export function resolveTuning(cfg) {
  const src = (cfg && typeof cfg === 'object' && cfg.tuning) || {};
  const out = { ...TUNING_DEFAULTS };
  for (const k of Object.keys(LIMITS)) {
    const n = Number(src[k]);
    if (src[k] !== undefined && src[k] !== null && src[k] !== '' && Number.isFinite(n)) {
      out[k] = clamp(n, LIMITS[k][0], LIMITS[k][1]);
    }
  }
  out.unlockAllDishes = src.unlockAllDishes === true;
  out.chefRush = src.chefRush !== false;
  // Keep a useful fade interval even when creator changes one end independently.
  out.rushSlowSeconds = Math.max(out.rushSlowSeconds, out.rushFastSeconds + 20);
  return out;
}

/** Coins for a plate after the creator multiplier (never negative, integer). */
export function scaleCoins(coins, tuning) {
  return Math.max(0, Math.round(coins * tuning.coinMultiplier));
}

const SOUND_HAPTICS = {
  tick: 'tick',
  coin: 'tick',
  clink: 'tap',
  crunch: 'tap',
  chime: 'tap',
  dha: { intensity: 0.7, sharpness: 0.6 },
  na: { intensity: 0.5, sharpness: 0.8 },
  thud: 'thud',
  thump: 'thud',
  boom: { intensity: 1, sharpness: 0.15, duration: 160 },
  pfff: { intensity: 0.7, sharpness: 0.25, duration: 220 },
  arp: 'success',
};

/** Haptic for a sound name, or null when the sound is ambient (oil pops, swooshes...). */
export function hapticForSound(name) {
  return SOUND_HAPTICS[name] || null;
}

export function hapticForVerdict(key) {
  if (key === 'v_perfect') return 'success';
  if (key === 'v_great') return { intensity: 0.8, sharpness: 0.8 };
  if (key === 'v_good') return 'tap';
  if (key === 'v_burnt') return 'error';
  if (typeof key === 'string' && /^(v_pale|v_dark|v_early|v_late|f_)/.test(key)) return 'warning';
  return null;
}

/** Minimum ms between two haptics of the same kind (avoid buzzing on coin counters). */
export function hapticGapMs(effect) {
  if (effect === 'tick') return 60;
  if (effect === 'success' || effect === 'warning' || effect === 'error') return 500;
  return 40;
}

/**
 * Chef Rush: coins for cooking fast AND well. Needs 2+ stars.
 * Full RUSH_MAX at <= RUSH_FAST seconds of active play, fading to 0 at RUSH_SLOW.
 * 3 stars earn the full amount, 2 stars half.
 */
export const RUSH_MAX = 80;
export const RUSH_FAST = 60;
export const RUSH_SLOW = 150;

export function rushBonus(seconds, stars, tuning = TUNING_DEFAULTS) {
  if (!tuning.chefRush || stars < 2 || !Number.isFinite(seconds) || seconds <= 0) return 0;
  const fast = Number.isFinite(tuning.rushFastSeconds) ? tuning.rushFastSeconds : RUSH_FAST;
  const slow = Math.max(fast + 20, Number.isFinite(tuning.rushSlowSeconds) ? tuning.rushSlowSeconds : RUSH_SLOW);
  const maxCoins = Math.max(0, Number.isFinite(tuning.rushMaxCoins) ? tuning.rushMaxCoins : RUSH_MAX);
  const k = clamp((slow - seconds) / (slow - fast), 0, 1);
  return Math.round(maxCoins * k * (stars >= 3 ? 1 : 0.5));
}

/** Reveal flash strength from the kitchen's mood index (1 best, 0 good, 2 meh, 3 bad). */
export function revealStrength(mood) {
  return mood === 1 ? 1 : mood === 0 ? 0.7 : mood === 2 ? 0.4 : 0.2;
}
