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

// A cast press whose lift never arrives (the Android app after a lost lift) releases itself after this long, through
// the normal release path, so the meter never swings forever. It lets go at the top of the first swing: a strong
// cast, but above the sweet spot, so holding never beats a timed release.
export const CAST_LOST_MS = CAST_CHARGE_DELAY_MS + 1150;

export function castHoldLost(heldMs, limitMs = CAST_LOST_MS) {
  return Number.isFinite(heldMs) && heldMs >= limitMs;
}

// Once lifts are known to be lost (a new press came with the id of a stick that never lifted, as in the Android app
// after a lost lift), a stick finger that sends no move for this long has lifted: the stick lets go so the hero
// stops, and the same finger's next move picks it up again. Before that, a still finger keeps steering.
export const STICK_LOST_MS = 600;

export function stickLost(lastMoveAt, now, limitMs = STICK_LOST_MS) {
  return Number.isFinite(lastMoveAt) && Number.isFinite(now) && now - lastMoveAt >= limitMs;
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

// Joystick 1:1 on screen: the camera looks down at the ground, so a ground move along the camera's right and forward
// axes shows on screen through a tilted basis (forward is foreshortened). Given the screen-space images of one unit
// of ground-right (rsx, rsy) and ground-forward (fsx, fsy) at the hero (x right, y up, square units), return the ground
// mix [right, forward] whose on-screen direction is exactly the thumb's (str right, fwd up), at the thumb's strength.
export function screenStickToGround(str, fwd, rsx, rsy, fsx, fsy) {
  const m = Math.hypot(str, fwd), det = rsx * fsy - fsx * rsy;
  if (!(m > 1e-6) || !Number.isFinite(det) || Math.abs(det) < 1e-9) return [str, fwd];
  const a = (str * fsy - fsx * fwd) / det, b = (rsx * fwd - str * rsy) / det, n = Math.hypot(a, b);
  return n > 1e-9 ? [a / n * m, b / n * m] : [str, fwd];
}
