// Pure stealth + timed-event logic (no DOM / THREE).

export const CONE_HALF = 0.6;      // radians (~34°) half-angle of a guard's vision cone
export const HEAR_RADIUS = 1.8;    // guards always notice someone bumping into them
export const ALERT_TIME = 0.6;     // "!" wind-up before a chase starts
export const LOSE_TIME = 1.4;      // seconds out of range before a guard gives up

/** Vision range grows with how flashy the carried stack is (alert 0..1). */
export function coneRange(alert) { return 7 + 5 * alert; }

/** Is point (px,pz) inside a cone at (gx,gz) facing yaw (atan2(dx,dz) convention)? */
export function inVisionCone(gx, gz, yaw, px, pz, range, half = CONE_HALF) {
  const dx = px - gx, dz = pz - gz;
  const d2 = dx * dx + dz * dz;
  if (d2 < HEAR_RADIUS * HEAR_RADIUS) return true;
  if (d2 > range * range) return false;
  const fx = Math.sin(yaw), fz = Math.cos(yaw);
  const d = Math.sqrt(d2);
  return (dx * fx + dz * fz) / d >= Math.cos(half);
}

/**
 * Guard state machine: patrol -> alert (wind-up) -> chase -> patrol.
 * sees: target is in the cone right now. inRange: target still within chase range.
 * Returns { state, timer, event } where event is 'spotted' | 'chase' | 'lost' | null.
 */
export function stepGuardState(state, timer, sees, inRange, dt) {
  if (state === 'patrol') {
    if (sees) return { state: 'alert', timer: ALERT_TIME, event: 'spotted' };
    return { state, timer: 0, event: null };
  }
  if (state === 'alert') {
    if (!inRange) return { state: 'patrol', timer: 0, event: 'lost' };
    timer -= dt;
    if (timer <= 0) return { state: 'chase', timer: LOSE_TIME, event: 'chase' };
    return { state, timer, event: null };
  }
  // chase
  if (inRange) return { state, timer: LOSE_TIME, event: null };
  timer -= dt;
  if (timer <= 0) return { state: 'patrol', timer: 0, event: 'lost' };
  return { state, timer, event: null };
}

// ---------- Blizzard Aurora Event ----------
export const EVENT_INTERVAL = 90;
export const FRENZY_DUR = 15;
export const FRENZY_PLAYER = 1.4;
export const FRENZY_RIVAL = 1.3;
export const FRENZY_GUARD = 1.15;

/** Phase of the repeating event at play time t (seconds since the match began). */
export function eventPhase(t) {
  if (t < EVENT_INTERVAL) return { active: false, remaining: 0, nextIn: EVENT_INTERVAL - t, index: 0 };
  const index = Math.floor(t / EVENT_INTERVAL);
  const into = t - index * EVENT_INTERVAL;
  if (into < FRENZY_DUR) return { active: true, remaining: FRENZY_DUR - into, nextIn: EVENT_INTERVAL - into, index };
  return { active: false, remaining: 0, nextIn: EVENT_INTERVAL - into, index };
}

/** Where knocked-loose eggs fly: biased toward the thief so a counter-steal is catchable. */
export function spillVelocity(fromX, fromZ, toX, toZ, i, n, rnd) {
  const base = Math.atan2(toX - fromX, toZ - fromZ);
  const spread = n > 1 ? (i / (n - 1) - 0.5) * 1.6 : 0;
  const a = base + spread + (rnd - 0.5) * 0.4;
  const s = 2.5 + rnd * 2;
  return { vx: Math.sin(a) * s, vz: Math.cos(a) * s };
}
