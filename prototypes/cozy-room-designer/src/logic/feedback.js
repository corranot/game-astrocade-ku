// Pure "game feel" tables: which haptic effect and sound pitch fit each moment.
// The shell passes the result to lib.haptics.play / sfx. No DOM / lib access.

// Furniture that should feel soft (a cushy thump) vs. hard (a crisp click).
const SOFT_IDS = /bean_bag|cushion|rug|bed|sofa|armchair|plush|balloon|cloud/;
const SOFT_CATS = new Set(['beds', 'seating', 'textiles']);

/** 'soft' | 'hard' | 'wall' material feel for a catalog entry. */
export function materialOf(def) {
  if (!def) return 'hard';
  if (def.mount === 'wall') return 'wall';
  if (SOFT_CATS.has(def.cat) || SOFT_IDS.test(def.id || '')) return 'soft';
  return 'hard';
}

/** Sound pitch multiplier for placing an item (combo raises it, soft lowers it). */
export function placePitch(def, combo) {
  const base = 1 + Math.min(Math.max(combo, 1) - 1, 8) * 0.06;
  const mat = materialOf(def);
  return base * (mat === 'soft' ? 0.82 : mat === 'wall' ? 1.12 : 1);
}

/** Haptic effect for a game moment. Returns a preset name, effect or pattern. */
export function hapticFor(event, arg = {}) {
  switch (event) {
    case 'pickup':
      return { intensity: 0.35, sharpness: 0.9 };
    case 'place': {
      const mat = materialOf(arg.def);
      const combo = Math.max(1, arg.combo || 1);
      const boost = Math.min(combo - 1, 6) * 0.06;
      if (mat === 'soft') return { intensity: Math.min(1, 0.55 + boost), sharpness: 0.15 };
      if (mat === 'wall') return { intensity: Math.min(1, 0.45 + boost), sharpness: 0.95 };
      return { intensity: Math.min(1, 0.6 + boost), sharpness: 0.6 };
    }
    case 'combo':
      // one extra quick tap per combo step (max 4)
      return Array.from({ length: Math.min(4, Math.max(2, (arg.combo || 2) - 1)) }, (_, i) => ({
        intensity: 0.4 + i * 0.12,
        sharpness: 0.85,
        delay: i ? 45 : 0,
      }));
    case 'rotate':
    case 'variant':
      return 'tick';
    case 'delete':
      return { intensity: 0.5, sharpness: 0.3 };
    case 'clear':
      return 'thud';
    case 'invalid':
      return { intensity: 0.5, sharpness: 0.35, duration: 0 };
    case 'buy':
      return [
        { intensity: 0.5, sharpness: 1 },
        { intensity: 0.8, sharpness: 1, delay: 60 },
      ];
    case 'poor':
      return 'warning';
    case 'visitor':
      return arg.golden
        ? [
            { intensity: 0.6, sharpness: 0.8 },
            { intensity: 0.8, sharpness: 0.8, delay: 80 },
            { intensity: 1, sharpness: 0.6, delay: 80 },
            { intensity: 1, sharpness: 0.2, duration: 160, delay: 60 },
          ]
        : 'success';
    case 'star':
      return { intensity: 0.3 + 0.2 * (arg.i || 0), sharpness: 1 };
    case 'levelup':
    case 'milestone':
      return [
        { intensity: 0.6, sharpness: 0.8 },
        { intensity: 1, sharpness: 0.8, delay: 90 },
        { intensity: 1, sharpness: 0.2, duration: 120, delay: 90 },
      ];
    case 'sticker':
    case 'daily':
      return 'success';
    case 'photo':
      return { intensity: 0.7, sharpness: 1 };
    case 'ui':
      return 'tick';
    default:
      return null;
  }
}

/** Throttle so rapid UI taps don't buzz constantly. */
export function makeThrottle(minMs) {
  const last = {};
  return (key, now) => {
    if (last[key] !== undefined && now - last[key] < minMs) return false;
    last[key] = now;
    return true;
  };
}

/** Placement animation length in ms. */
export const POP_MS = 420;

/**
 * Drop-and-squash animation for a freshly placed item, `el` ms after placing.
 * Returns null when finished, else { sx, sy, dy, a }: x/y scale around the
 * item's base, vertical offset in px (negative = above) and opacity.
 * `drop` is how far (px) the item falls in from; 0 = pulse in place (wall decor).
 */
export function popAnim(el, drop = 36) {
  if (!(el >= 0) || el >= POP_MS) return null;
  const t = el / POP_MS;
  const FALL = drop ? 0.35 : 0;
  if (t < FALL) {
    const f = t / FALL;
    return { sx: 0.92, sy: 1.1, dy: -drop * (1 - f * f), a: Math.min(1, f / 0.4) };
  }
  const u = (t - FALL) / (1 - FALL);
  const sq = Math.sin(u * Math.PI * 2.2) * Math.exp(-4 * u) * 0.18;
  return { sx: 1 + sq, sy: 1 - sq, dy: 0, a: 1 };
}
