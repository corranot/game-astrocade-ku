// Pure tuning + feel logic for RUN! Pet Thief 3D. No window/document/lib access: unit-tested in tests/.

// Creator-editable knobs (game_config.json -> window.gameConfig.tuning), with safe ranges.
export const TUNING_SPEC = {
  golemSpeed: { def: 1, min: 0.6, max: 1.4 },
  heroSpeed: { def: 1, min: 0.8, max: 1.3 },
  coinBoost: { def: 1, min: 1, max: 5 },
  startCoins: { def: 0, min: 0, max: 5000 },
  dangerFx: { def: true },
  haptics: { def: true },
};

const num = (v, s) => {
  const n = Number(v);
  if (!Number.isFinite(n)) return s.def;
  return Math.min(s.max, Math.max(s.min, n));
};

/** Reads gameConfig.tuning into a complete, clamped tuning object. */
export function readTuning(cfg) {
  const t = (cfg && typeof cfg === 'object' && cfg.tuning) || {};
  const out = {};
  for (const k in TUNING_SPEC) {
    const s = TUNING_SPEC[k];
    out[k] = typeof s.def === 'boolean' ? (t[k] === undefined ? s.def : !!t[k]) : num(t[k], s);
  }
  return out;
}

export const TEXT_SPEC = {
  title: { def: 'RUN!', max: 14 },
  subtitle: { def: 'PET THIEF 3D', max: 24 },
};

/** Reads gameConfig.texts (title-screen logo lines): trimmed, length-capped, default when blank. */
export function readTexts(cfg) {
  const t = (cfg && typeof cfg === 'object' && cfg.texts) || {};
  const out = {};
  for (const k in TEXT_SPEC) {
    const v = typeof t[k] === 'string' ? t[k].trim().slice(0, TEXT_SPEC[k].max) : '';
    out[k] = v || TEXT_SPEC[k].def;
  }
  return out;
}

/** Golem step cap as a fraction of the hero's run speed: scales with the knob but never reaches the hero (always escapable). */
export const golemCapFrac = (golemSpeed) => Math.min(0.97, 0.92 * golemSpeed);

/** 0..1 danger from the Golem's distance while it chases: 0 at >= far, 1 at <= near, smooth in between. */
export function dangerLevel(dist, near = 1.6, far = 7) {
  if (!(dist < far)) return 0;
  if (dist <= near) return 1;
  const x = (far - dist) / (far - near);
  return x * x * (3 - 2 * x);
}

/** Heartbeat clock: beats faster the closer the Golem is; silent below a threshold. tick() returns true on a beat. */
export function createHeartbeat(threshold = 0.35, slow = 0.95, fast = 0.42) {
  let t = 0;
  return {
    tick(dt, level) {
      if (level < threshold) {
        t = 0;
        return false;
      }
      t -= dt;
      if (t <= 0) {
        const k = (level - threshold) / (1 - threshold);
        t = slow + (fast - slow) * k;
        return true;
      }
      return false;
    },
  };
}

// Sound cue -> vibration (only the player's own physical moments). Presets/effects follow lib.haptics.
const SFX_HAPTIC = {
  grab: 'tap',
  coin: 'tick',
  deposit: 'success',
  level: 'success',
  buy: 'tap',
  caught: 'error',
  fall: 'thud',
  land: { intensity: 0.45, sharpness: 0.3 },
  crumble: { intensity: 0.7, sharpness: 0.25 },
  roar: 'warning',
  tramp: { intensity: 0.7, sharpness: 0.6 },
};
export const hapticForSfx = (name) => SFX_HAPTIC[name] || null;

// Hit-feel class -> one effect, scaled by weight.
const FEEL_HAPTIC = {
  light: { intensity: 0.4, sharpness: 0.7 },
  heavy: { intensity: 0.65, sharpness: 0.5 },
  charged: { intensity: 0.85, sharpness: 0.35 },
  finisher: { intensity: 1, sharpness: 0.2 },
};
export const hapticForFeel = (kind) => FEEL_HAPTIC[kind] || FEEL_HAPTIC.light;
