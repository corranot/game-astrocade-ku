// Pure reel-progress rule. A tap adds progress; the line drains only once per frame.
export function advanceReel(progress, tapGain, taps, drainPerSecond, dt) {
  const safeDt = Math.min(0.25, Math.max(0, Number.isFinite(dt) ? dt : 0));
  const count = Math.max(0, Math.min(20, Number.isFinite(taps) ? Math.floor(taps) : 0));
  const afterTap = Math.min(1, Math.max(0, progress + Math.max(0, tapGain) * count));
  if (afterTap >= 1) return { progress: 1, caught: true };
  return { progress: Math.max(0, afterTap - Math.max(0, drainPerSecond) * safeDt), caught: false };
}
