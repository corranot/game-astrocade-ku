// Pure render-quality decisions: device profile + adaptive resolution. No DOM access.

/** 'low' for phones/tablets or weak hardware, 'high' for desktop-class devices. */
export function pickQuality({ coarsePointer = false, touchPoints = 0, mobileUA = false, cores = 8, memory = 8 } = {}) {
  if (mobileUA || coarsePointer || touchPoints > 1) return 'low';
  if (cores <= 4 || memory <= 4) return 'low';
  return 'high';
}

export const QUALITY = {
  high: { maxDpr: 1.5, minScale: 0.75, antialias: true, shadows: true, pointLights: true, physical: true, snow: 1400 },
  low: { maxDpr: 1, minScale: 0.7, antialias: false, shadows: false, pointLights: false, physical: false, snow: 450 },
};

/**
 * Adaptive resolution: given the current render scale and a smoothed frame time (ms),
 * drop resolution quickly when slow and recover slowly when there is headroom.
 */
export function stepRenderScale(scale, avgMs, minScale, maxScale = 1) {
  if (avgMs > 24) return Math.max(minScale, +(scale - 0.1).toFixed(2));
  if (avgMs < 14) return Math.min(maxScale, +(scale + 0.05).toFixed(2));
  return scale;
}
