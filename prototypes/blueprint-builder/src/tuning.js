// Blueprint Builder — pure tuning logic (no window/document/lib access).
// Creator tuning (game_config.json "tuning"), pet collection perks, egg luck and the haptic map.

export const TUNING_DEFAULTS = Object.freeze({
  coinMul: 1, // coin rewards multiplier
  parMul: 1, // star-time (par) multiplier: >1 = more time for the 2nd star
  magnetMul: 1, // snap magnet radius multiplier
  eggLuck: 1, // rare-pet luck multiplier
  shake: 1, // camera shake strength
  haptics: true, // phone vibration on/off
});

const RANGES = {
  coinMul: [0.25, 5],
  parMul: [0.5, 3],
  magnetMul: [0.5, 2],
  eggLuck: [0.5, 4],
  shake: [0, 2],
};

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

/** Sanitize the creator's tuning block into safe numbers. */
export function readTuning(cfg) {
  const src = (cfg && typeof cfg === 'object' && cfg.tuning) || {};
  const out = { ...TUNING_DEFAULTS };
  for (const k of Object.keys(RANGES)) {
    const n = Number(src[k]);
    if (src[k] !== undefined && src[k] !== null && src[k] !== '' && Number.isFinite(n))
      out[k] = clamp(n, RANGES[k][0], RANGES[k][1]);
  }
  if (typeof src.haptics === 'boolean') out.haptics = src.haptics;
  return out;
}

// every collected pet adds a permanent coin bonus by rarity ("buddy perks")
export const PET_PERK = Object.freeze({ common: 0.02, rare: 0.04, epic: 0.08, legendary: 0.15 });
export const PET_PERK_CAP = 1; // at most +100%

/** Coin bonus fraction (0..1) from the owned pet ids. */
export function petBonus(ownedIds, pets) {
  let b = 0;
  const seen = new Set();
  for (const id of ownedIds || []) {
    if (seen.has(id)) continue;
    seen.add(id);
    const p = (pets || []).find((x) => x.id === id);
    if (p) b += PET_PERK[p.r] || 0;
  }
  return Math.min(PET_PERK_CAP, Math.round(b * 1000) / 1000);
}

/** Egg rarity from a uniform roll r∈[0,1) and a luck multiplier (1 = 5/15/30/50%). */
export function rollRarity(r, luck = 1) {
  const L = clamp(Number(luck) || 1, 0.5, 4);
  const leg = Math.min(0.25, 0.05 * L);
  const epic = Math.min(0.5, leg + 0.15 * L);
  const rare = Math.min(0.85, epic + 0.3 * L);
  return r < leg ? 'legendary' : r < epic ? 'epic' : r < rare ? 'rare' : 'common';
}

/** Haptic effect for a game sound cue (null = no vibration). a/b are the cue's args. */
export function hapticFor(name, a, b) {
  switch (name) {
    case 'pick':
      return { intensity: 0.4, sharpness: 0.9 };
    case 'hover':
    case 'ui':
      return 'tick';
    case 'snap': {
      const c = Math.max(0, Number(a) || 0);
      if (b) return [{ intensity: 1, sharpness: 0.85 }, { delay: 50, intensity: 0.6, sharpness: 1 }];
      return { intensity: Math.min(1, 0.55 + 0.07 * c), sharpness: 0.7 };
    }
    case 'lock':
      return 'warning';
    case 'miss':
      return { intensity: 0.75, sharpness: 0.25 };
    case 'complete':
    case 'hatch':
    case 'buy':
      return 'success';
    case 'star':
      return { intensity: Math.min(1, 0.5 + 0.2 * (Number(a) || 0)), sharpness: 0.9 };
    case 'crack':
      return { intensity: Math.min(1, 0.5 + 0.2 * (Number(a) || 0)), sharpness: 0.45 };
    case 'pop':
      return 'tap';
    default:
      return null;
  }
}
