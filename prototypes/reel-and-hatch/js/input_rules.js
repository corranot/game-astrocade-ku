// Pure input policies for touch and keyboard fishing actions.
export const CAST_CHARGE_DELAY_MS = 200;

export function shouldStartCastCharge(state, canCastNow, heldMs, delayMs = CAST_CHARGE_DELAY_MS) {
  return state === 'idle' && Boolean(canCastNow) && heldMs >= delayMs;
}

export function matchesCastPointer(pressedId, eventId) {
  return pressedId !== null && pressedId !== undefined && pressedId === eventId;
}

export function shouldTapCastOnRelease(pendingCharge, charging, state) {
  return Boolean(pendingCharge && !charging && state === 'idle');
}

export function chargeMeterForHold(heldMs, meterSeconds = 1.15, delayMs = CAST_CHARGE_DELAY_MS) {
  if (!Number.isFinite(heldMs) || !Number.isFinite(meterSeconds) || meterSeconds <= 0) return 0;
  const turns = Math.max(0, (heldMs - delayMs) / 1000 / meterSeconds);
  const phase = ((turns % 2) + 2) % 2;
  return phase <= 1 ? phase : 2 - phase;
}

export function chargeReleasePower(heldMs, meterSeconds = 1.15, minPower = 0.22, delayMs = CAST_CHARGE_DELAY_MS) {
  return Math.max(minPower, chargeMeterForHold(heldMs, meterSeconds, delayMs));
}

// Touch click fallback is for browsers that omit Pointer Events. A handled
// pointer press already generated the action and must never be counted twice.
export function shouldFallbackReelClick(touch, detail, state, pointerHandled = false) {
  return Boolean(touch && detail > 0 && state === 'reel' && !pointerHandled);
}
