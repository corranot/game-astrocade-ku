// Pure polish logic: what each game event feels like (haptic + screen juice), with throttling.
// No window/document/lib access — unit tested in tests/fx_logic.test.mjs.
//
// Event ids are the game's sound ids (sac_sfx): 0 coin, 1 reward arpeggio, 2 heavy park thud, 3 grab hit,
// 4 big heist sting, 5 charge rise, 6 whoosh, 7 alarm, 8 purchase, 9 rebirth fanfare, 10 coin rain,
// 11 UI tick, 12 error, 13 denied.

export const FX = {
  0: { haptic: 'tick', gap: 90 },
  1: { haptic: 'success', gap: 300, flash: 'gold', flashAmt: 0.18 },
  2: { haptic: 'thud', gap: 120, shake: 6 },
  3: { haptic: 'tap', gap: 80, shake: 3 },
  4: { haptic: [{ intensity: 1, sharpness: 0.3 }, { delay: 70, intensity: 0.8, sharpness: 0.8 }], gap: 500, shake: 12, flash: 'gold', flashAmt: 0.25 },
  5: { haptic: { intensity: 0.45, sharpness: 0.3, duration: 260 }, gap: 400 },
  6: { haptic: 'tap', gap: 120 },
  7: { haptic: 'warning', gap: 600, shake: 7, flash: 'red', flashAmt: 0.3 },
  8: { haptic: 'success', gap: 300, flash: 'gold', flashAmt: 0.15 },
  9: {
    haptic: [{ intensity: 0.6, sharpness: 0.8 }, { delay: 80, intensity: 0.8, sharpness: 0.8 }, { delay: 80, intensity: 1, sharpness: 0.6 }, { delay: 120, intensity: 1, sharpness: 0.2, duration: 300 }],
    gap: 800, shake: 18, flash: 'gold', flashAmt: 0.5, confetti: 60,
  },
  10: { haptic: 'success', gap: 500, flash: 'gold', flashAmt: 0.3, confetti: 36 },
  11: { haptic: 'tick', gap: 60 },
  12: { haptic: 'error', gap: 500, shake: 5 },
  13: { haptic: { intensity: 0.5, sharpness: 0.2 }, gap: 250 },
};

/** Creates a throttle that answers whether event `id` may fire at time `now` (ms). */
export function makeGate() {
  const last = {};
  return function allow(id, now) {
    const fx = FX[id];
    if (!fx) return false;
    if (last[id] !== undefined && now - last[id] < fx.gap) return false;
    last[id] = now;
    return true;
  };
}

/** Screen shake: decaying amplitude. Returns {x, y, amp} for this frame. */
export function stepShake(amp, dt, t) {
  const next = amp * Math.exp(-dt * 9);
  const a = next < 0.3 ? 0 : next;
  return { amp: a, x: Math.sin(t * 61) * a, y: Math.cos(t * 47) * a * 0.8 };
}

/** Engine rumble level from the game's music state: speed 0..1, paused flag. null = rumble off. */
export function engineLevel(speed, paused) {
  if (paused || !(speed > 0.05)) return null;
  const s = Math.min(1, speed);
  return { intensity: Math.round((0.12 + s * 0.28) * 100) / 100, sharpness: 0.2 };
}

/** Whether the rumble must be (re)sent: changed noticeably, or refresh before the 5 s platform timeout. */
export function needsRumbleUpdate(prev, next, sinceMs) {
  if (!prev && !next) return false;
  if (!prev || !next) return true;
  return Math.abs(prev.intensity - next.intensity) >= 0.06 || sinceMs > 2500;
}
