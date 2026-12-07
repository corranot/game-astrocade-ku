// Pure gameplay logic for Tame a Dragon: Sky Riders.
// No window/document/lib access here — everything is unit-testable in node (see tests/).

/** Defaults for the creator-tunable settings (mirrored in game_config.json). */
export const DEFAULTS = Object.freeze({
  difficulty: 'normal', // 'easy' | 'normal' | 'hard'
  flightSpeed: 1, // cruise-speed multiplier
  gemBoost: 1, // gem reward multiplier for every tame
  vibration: true, // phone haptics
  adaptive: true, // tame struggle gets gradually tougher as the player masters it
});

const DIFF = {
  easy: { rate: 1.3, redWin: 1.25, redCd: 1.3, penalty: 0.6 },
  normal: { rate: 1, redWin: 1, redCd: 1, penalty: 1 },
  hard: { rate: 0.8, redWin: 0.8, redCd: 0.8, penalty: 1.4 },
};

const num = (v, lo, hi, d) => {
  const n = Number(v);
  return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : d;
};

/** Reads gameConfig.settings defensively; bad/missing values fall back to defaults. */
export function readSettings(cfg) {
  const s = (cfg && cfg.settings) || {};
  return {
    difficulty: DIFF[s.difficulty] ? s.difficulty : DEFAULTS.difficulty,
    flightSpeed: num(s.flightSpeed, 0.6, 1.6, DEFAULTS.flightSpeed),
    gemBoost: num(s.gemBoost, 1, 5, DEFAULTS.gemBoost),
    vibration: s.vibration === undefined ? DEFAULTS.vibration : !!s.vibration,
    adaptive: s.adaptive === undefined ? DEFAULTS.adaptive : !!s.adaptive,
  };
}

/**
 * Tame tuning for one struggle.
 * mastery: lifetime tames. Adaptive curve ramps from 0 → 1 over the first ~60 tames,
 * so newcomers get a wide red window and veterans get a tighter, faster struggle.
 * Returns multipliers for bond rate, red flash window (seconds) and red cooldown.
 */
export function tameTuning(settings, mastery) {
  const d = DIFF[settings.difficulty] || DIFF.normal;
  const m = settings.adaptive ? Math.min(1, Math.max(0, mastery || 0) / 60) : 0.5;
  return {
    rateMul: d.rate * (1.12 - 0.17 * m), // 1.12 → 0.95
    redWin: 0.85 * d.redWin * (1.15 - 0.25 * m), // ~0.98 s → ~0.77 s on normal
    redCdMul: d.redCd * (1.15 - 0.25 * m),
    penalty: d.penalty,
  };
}

/** sfx name → haptic effect (preset name, effect or pattern). Unlisted sounds don't vibrate. */
export const HAPTIC_FOR_SFX = Object.freeze({
  gem: { intensity: 0.35, sharpness: 0.9 },
  fruit: { intensity: 0.35, sharpness: 0.7 },
  ring: { intensity: 0.5, sharpness: 0.9 },
  red: 'warning',
  perfect: [
    { intensity: 0.7, sharpness: 1 },
    { delay: 50, intensity: 0.9, sharpness: 1 },
  ],
  tameOk: 'success',
  fail: 'error',
  evolve: [
    { intensity: 0.4, sharpness: 0.3, duration: 400 },
    { delay: 80, intensity: 1, sharpness: 0.8 },
  ],
  thunder: 'thud',
  boom: 'thud',
  hit: 'thud',
  land: { intensity: 0.7, sharpness: 0.2 },
  buy: 'tap',
  no: 'error',
  level: 'success',
  egg: 'tap',
  crack: { intensity: 0.8, sharpness: 0.9 },
  boost: { intensity: 0.6, sharpness: 0.4 },
  click: 'tick',
});

/** Minimum ms between two haptics of the same kind (keeps rapid gem trails from buzzing nonstop). */
export const HAPTIC_GAP_MS = { gem: 70, fruit: 70, ring: 90, click: 50 };

/** Decides whether sfx `name` should vibrate now; returns the effect or null. Mutates `last` (name→ms). */
export function hapticFor(name, nowMs, last, enabled) {
  if (!enabled) return null;
  const fx = HAPTIC_FOR_SFX[name];
  if (!fx) return null;
  const gap = HAPTIC_GAP_MS[name] || 40;
  if (last[name] !== undefined && nowMs - last[name] < gap) return null;
  last[name] = nowMs;
  return fx;
}

/** Rumble level while the player holds TAME: builds with the bond, harsher during RED. */
export function tameRumble(bond, red) {
  const b = Math.min(1, Math.max(0, bond || 0));
  return red ? { intensity: 0.85, sharpness: 0.8 } : { intensity: 0.15 + 0.35 * b, sharpness: 0.3 };
}

/**
 * Progressive HUD disclosure tier from FTUE progress (S.ftue = tames so far, capped at 9).
 * 0: first flight — only fly/boost/TAME. 1: after the first tame — stable + daily appear.
 * 2: after the second tame — shop, ranks, gift and the mini leaderboard join.
 */
export function hudTier(ftue) {
  const f = Number(ftue) || 0;
  return f < 1 ? 0 : f < 2 ? 1 : 2;
}

/**
 * Dragon personalities. Species id sp: island = floor(sp / 5), role = sp % 5.
 * Each island has a temperament that shapes the tame struggle; each species adds a
 * deterministic voice pitch. Rare roles (guardian, elder) always get a signature surge.
 *  - pattern 'single' = one RED flash per pulse, 'double' = a quick second flash follows
 *  - redWinMul / redCdMul scale the RED window and the calm gap between flashes
 *  - surge: the dragon bursts away when it flashes RED (still catchable)
 */
export const TEMPERAMENTS = Object.freeze([
  { k: 'gentle', pattern: 'single', redWinMul: 1.1, redCdMul: 1.1, surge: false },
  { k: 'hothead', pattern: 'single', redWinMul: 0.9, redCdMul: 0.8, surge: true },
  { k: 'cool', pattern: 'single', redWinMul: 1.3, redCdMul: 1.3, surge: false },
  { k: 'jittery', pattern: 'double', redWinMul: 1, redCdMul: 1.15, surge: false },
  { k: 'proud', pattern: 'single', redWinMul: 1, redCdMul: 1, surge: true },
  { k: 'trickster', pattern: 'double', redWinMul: 0.95, redCdMul: 1.1, surge: true },
]);

export function personality(sp) {
  const s = Math.max(0, Math.floor(Number(sp) || 0));
  const isl = Math.min(TEMPERAMENTS.length - 1, Math.floor(s / 5));
  const role = s % 5;
  const t = TEMPERAMENTS[isl];
  // deterministic per-species voice: 0.85..1.2 (hash of sp), bigger roles a bit deeper
  const h = ((s * 2654435761) >>> 0) / 4294967296;
  const pitch = +(0.85 + h * 0.35 - role * 0.03).toFixed(3);
  return { ...t, pitch, surge: t.surge || role >= 3, role, isl };
}

/** Speed multiplier while a surge is active (k = remaining/total, 1 → 0), capped so the player can follow. */
export function surgeSpeed(baseSpeed, playerCruise, k) {
  const boosted = baseSpeed * (1 + 0.4 * Math.max(0, Math.min(1, k)));
  return Math.min(boosted, playerCruise * 0.95);
}

/**
 * Session rhythm.
 *  - Chained session goals: tame 3, then 4, then 5 (and 5 after that) dragons this flight.
 *    The first goal lands around minute 3 for a new player.
 *  - One headline moment per session once 5 minutes of play have passed (an Elder hunt if
 *    one is available, otherwise a Golden Dragon).
 *  - After the 2nd goal, a "come back tomorrow" hook points at the daily streak.
 */
export const BIG_MOMENT_SEC = 300;

export function sessionGoalTarget(done) {
  const n = Math.max(0, Math.floor(Number(done) || 0));
  return [3, 4, 5][Math.min(n, 2)];
}

/** Gem reward for completing goal #done (0-based), scaled by the island multiplier, rounded to 5. */
export function sessionGoalReward(done, islandMult = 1) {
  const n = Math.max(0, Math.floor(Number(done) || 0));
  return Math.max(5, Math.round((60 * (1 + 0.5 * Math.min(n, 4)) * islandMult) / 5) * 5);
}

export function bigMomentDue(sessionSec, alreadyDone, eventActive) {
  return !alreadyDone && !eventActive && sessionSec >= BIG_MOMENT_SEC;
}

export function bigMomentKey(elderAvailable) {
  return elderAvailable ? 'elder' : 'golden';
}

/** Next streak day shown in the "come back tomorrow" hook (1..7, wraps after 7). */
export function nextStreakDay(streak) {
  const s = Math.max(0, Math.floor(Number(streak) || 0));
  return s >= 7 ? 1 : s + 1;
}

/** Festival bonus is claimable once on the same local day the rare dragon spawned. */
export function festivalRewardEligible(isFestivalDragon, dragonDay, today, claimDay) {
  return !!isFestivalDragon && Number(dragonDay) === Number(today) && Number(claimDay) !== Number(today);
}
