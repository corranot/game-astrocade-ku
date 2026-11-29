// Pure saved-settings normalization. Keep old saves backward-compatible and clamp untrusted values.
export function normalizeSettings(raw = {}) {
  const number = (value, min, max, fallback) =>
    typeof value === 'number' && Number.isFinite(value)
      ? Math.min(max, Math.max(min, value))
      : fallback;
  return {
    sfx: number(raw.sfx, 0, 1, 1),
    sens: number(raw.sens, 0.3, 2.5, 1),
    showFps: raw.showFps === true,
    vib: number(raw.vib, 0, 1, 1),
    shake: number(raw.shake, 0, 1, 1),
  };
}
