/*
 * Tiny Town Mayhem — "juice" logic (pure, no DOM / window / lib).
 *
 * 1. Haptics: maps the game's synth sound names to phone vibration effects,
 *    scaled by volume and distance, throttled so the phone never buzzes nonstop.
 * 2. Time warp: a short slow-motion "hit-stop" for big moments (mega chains,
 *    goal completions, getting caught), eased back to normal speed.
 * 3. Engine rumble: a continuous rumble level from the driven car's speed.
 * 4. Chain milestones: which chain sizes deserve an extra celebration.
 */

/** Per-sound haptic effect. null = that sound never vibrates (steps, whooshes, giggles). */
export const SFX_HAPTIC = {
  thunk: { intensity: 1.0, sharpness: 0.2 }, // boxes toppling, heavy bumps
  boing: { intensity: 0.6, sharpness: 0.35 }, // trampolines, springs, bounces
  splash: { intensity: 0.45, sharpness: 0.15, duration: 70 }, // hydrant spray, jelly
  pop: { intensity: 0.4, sharpness: 0.9 }, // balloons, pickups
  squeak: { intensity: 0.3, sharpness: 0.8 }, // brakes, doors, toys
  jingle: 'success', // rewards, goals, medals
  chime: { intensity: 0.35, sharpness: 1.0 }, // small rewards
  whoosh: null,
  step: null,
  giggle: null,
};

/** Sounds farther than this (world units) from the camera never vibrate. */
export const HAPTIC_RANGE = 14;
/** Minimum seconds between two haptic effects of any kind. */
export const HAPTIC_GAP = 0.07;

export function createHapticGate() {
  return { last: -1e9 };
}

/**
 * Effect to play for a sound, or null.
 * @param {string} name sound name
 * @param {number} vol 0..1 sound volume (undefined = 0.8)
 * @param {number|null} dist distance to the camera, null for UI / player-local sounds
 * @param {number} now seconds
 * @param {{last:number}} gate throttle state (mutated when an effect is returned)
 */
export function hapticFor(name, vol, dist, now, gate) {
  const base = SFX_HAPTIC[name];
  if (!base) return null;
  if (dist != null && dist > HAPTIC_RANGE) return null;
  if (now - gate.last < HAPTIC_GAP) return null;
  gate.last = now;
  if (typeof base === 'string') return base;
  const v = vol == null ? 0.8 : vol;
  const fall = dist == null ? 1 : Math.max(0.25, 1 - dist / HAPTIC_RANGE);
  const out = {
    intensity: round2(Math.min(1, Math.max(0.1, base.intensity * (0.5 + v * 0.6) * fall))),
    sharpness: base.sharpness,
  };
  if (base.duration) out.duration = base.duration;
  return out;
}

/** Landing thump from the fall speed (m/s, positive = downward). */
export function landingHaptic(fallSpeed, fromBounce) {
  if (fromBounce) return { intensity: 0.7, sharpness: 0.3 };
  if (fallSpeed < 2.5) return null; // tiny hops stay silent
  return { intensity: round2(Math.min(1, 0.3 + fallSpeed * 0.08)), sharpness: 0.25 };
}

/** Continuous engine rumble for a driven car; null = stop the rumble. */
export function engineLevel(speed, maxSpeed) {
  const s = Math.abs(speed);
  if (s < 0.3) return null;
  const k = Math.min(1, s / Math.max(0.1, maxSpeed));
  return { intensity: round2(0.12 + k * 0.33), sharpness: round2(0.15 + k * 0.25) };
}

/* ---------------- time warp (slow motion) ---------------- */

export function createWarp() {
  return { t: 0, dur: 0, low: 1 };
}

/**
 * Starts (or deepens) a slow-motion beat.
 * @param {object} w warp state
 * @param {number} low time scale at the deepest point (0.2 = 5x slower)
 * @param {number} dur real seconds the beat lasts
 */
export function warpTrigger(w, low, dur) {
  if (w.t > 0 && w.low <= low && w.t >= dur) return w; // a stronger beat is already running
  w.low = Math.min(w.t > 0 ? w.low : 1, low);
  w.dur = Math.max(w.t, dur);
  w.t = w.dur;
  return w;
}

/** Advances the warp by real seconds and returns the time scale for this frame (0..1]. */
export function warpStep(w, realDt) {
  if (w.t <= 0) return 1;
  w.t = Math.max(0, w.t - realDt);
  if (w.t === 0) {
    w.low = 1;
    return 1;
  }
  // hold the low for the first 40 %, then ease back to 1
  const p = 1 - w.t / w.dur;
  if (p < 0.4) return w.low;
  const e = (p - 0.4) / 0.6;
  return w.low + (1 - w.low) * e * e;
}

/* ---------------- chain milestones ---------------- */

/** Scored-event counts that trigger a mid-chain celebration beat. */
export const CHAIN_MILESTONES = [3, 6, 9, 12];

/** Merge nearby score labels without losing reward totals or letting labels overlap. */
export function coalesceScorePop(existingText, incomingText, existingBig = false, incomingBig = false) {
  const amount = (text) => {
    const m = /^\+([\d,]+)$/.exec(String(text));
    return m ? Number(m[1].replace(/,/g, '')) : null;
  };
  const a = amount(existingText),
    b = amount(incomingText);
  if (a != null && b != null)
    return { text: '+' + Math.floor(a + b).toLocaleString('en-US'), big: !!existingBig || !!incomingBig };
  if (!incomingBig) return null;
  return { text: String(incomingText), big: true };
}

/** Milestone tier reached exactly at this count (0 = none, 1..4). */
export function chainMilestone(scored) {
  const i = CHAIN_MILESTONES.indexOf(scored);
  return i < 0 ? 0 : i + 1;
}

/** Slow-mo + haptic recipe for a milestone tier. */
export function milestoneBeat(tier) {
  if (tier <= 0) return null;
  return {
    low: [0, 0.75, 0.55, 0.35, 0.25][tier],
    dur: [0, 0.18, 0.3, 0.45, 0.6][tier],
    shake: [0, 0.08, 0.15, 0.25, 0.35][tier],
    haptic:
      tier >= 3
        ? [
            { intensity: 1, sharpness: 0.3 },
            { delay: 60, intensity: 0.8, sharpness: 0.8 },
            { delay: 60, intensity: 1, sharpness: 1 },
          ]
        : tier === 2
          ? [{ intensity: 0.8, sharpness: 0.5 }, { delay: 70, intensity: 0.9, sharpness: 0.9 }]
          : { intensity: 0.6, sharpness: 0.8 },
  };
}

function round2(x) {
  return Math.round(x * 100) / 100;
}
