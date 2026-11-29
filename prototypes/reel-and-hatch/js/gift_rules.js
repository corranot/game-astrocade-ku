// Play-time rewards are part of the onboarding promise, so preview them as soon as play begins.
export function shouldShowGiftButton(phase, tutorialAtHatch) {
  return phase === 'play' || Boolean(tutorialAtHatch);
}

export function activeSessionDelta(previousMs, nowMs, active, maxSeconds = 1) {
  if (!active || !Number.isFinite(previousMs) || !Number.isFinite(nowMs) || nowMs < previousMs) return 0;
  return Math.min(maxSeconds, (nowMs - previousMs) / 1000);
}

// Daily gift counts days played, never a chain: a missed day does not reset the 7-day strip.
export function dailyNext(daysClaimed) {
  const n = Number.isFinite(daysClaimed) ? Math.max(0, Math.floor(daysClaimed)) : 0;
  return n + 1;
}
