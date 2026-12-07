// Haptic feel of every game sound.
// Pure module (no window/document/lib access) - imported by src/main.js and unit-tested in tests/.
import { clamp } from './util.js';

// Pairs each SFX name with a lib.haptics effect (preset name, effect or pattern); null = no vibration.
const HAPTIC_MAP = {
  click: () => 'tick',
  no: () => 'error',
  pop: () => ({ intensity: 0.55, sharpness: 0.8, duration: 30 }),
  dash: () => ({ intensity: 0.8, sharpness: 0.6, duration: 60 }),
  roar: () => [{ intensity: 0.9, sharpness: 0.3, duration: 220 }],
  thud: (v) => ({ intensity: clamp(0.3 + (Number(v) || 0.5) * 0.5, 0.2, 1), sharpness: 0.4, duration: 40 }),
  stomp: (v) => ((Number(v) || 0.5) < 0.35 ? null : { intensity: clamp(Number(v) || 0.5, 0.3, 1), sharpness: 0.2, duration: 70 }),
  snap: () => ({ intensity: 0.8, sharpness: 1, duration: 35 }),
  clutch: () => [{ intensity: 1, sharpness: 0.9, duration: 40 }, { delay: 60, intensity: 0.7, sharpness: 0.9, duration: 40 }],
  spot: () => 'warning',
  deposit: () => 'success',
  crack: () => ({ intensity: 0.5, sharpness: 0.9, duration: 25 }),
  hatch: (lv) => {
    const k = clamp((Number(lv) || 0) / 6, 0, 1); // rarer / mutated hatches crack harder and longer
    return [{ intensity: 0.5 + k * 0.3, duration: 50 }, { delay: 70, intensity: 0.8 + k * 0.2, sharpness: 0.7, duration: 90 + k * 160 }];
  },
  coin: () => ({ intensity: 0.25, sharpness: 1, duration: 15 }),
  buy: () => 'success',
  caught: () => [{ intensity: 1, sharpness: 0.3, duration: 160 }, { delay: 90, intensity: 0.6, duration: 120 }],
  fanfare: () => [{ intensity: 0.7, duration: 60 }, { delay: 80, intensity: 0.85, duration: 60 }, { delay: 80, intensity: 1, duration: 120 }],
  chime: () => 'tick',
  alarm: () => 'warning',
  boing: () => 'tap',
  screech: () => ({ intensity: 0.7, sharpness: 0.9, duration: 120 }),
};
const HAP_FORCE = { caught: 1, hatch: 1, fanfare: 1, clutch: 1, deposit: 1, roar: 1 };
export { HAPTIC_MAP, HAP_FORCE };
