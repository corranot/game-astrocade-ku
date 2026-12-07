// Pure FTUE guidance helpers: which way the ground trail points, intro camera easing.

/** True when no active (unfrozen) guard stands within `radius` of (x,z). */
export function isUnguarded(x, z, guards, radius = 7) {
  const r2 = radius * radius;
  for (const g of guards) {
    if (g.frozen > 0) continue;
    const dx = g.x - x, dz = g.z - z;
    if (dx * dx + dz * dz < r2) return false;
  }
  return true;
}

/**
 * Pick where the guide trail points.
 * - Normally, carrying anything -> home nest.
 * - During a fresh player's first trip, `preferWhileCarrying` can guide them to
 *   the second safe starter egg before returning; otherwise an empty player gets
 *   a preferred starter, then the nearest unguarded egg, then any egg.
 * eggs: [{x,z}] candidate eggs (already filtered to grabbable ones).
 */
export function pickGuideTarget({ px, pz, carried, home, homeBase = null, eggs, guards, preferred = null, preferWhileCarrying = false, guardRadius = 7 }, out = {}) {
  // First-play tutorial may guide the player to one more nearby starter egg before returning.
  if (preferWhileCarrying && preferred && (!preferred.state || preferred.state === 'nest')) { out.kind = 'egg'; out.x = preferred.x; out.z = preferred.z; out.egg = preferred; return out; }
  if (carried > 0) { out.kind = 'home'; out.x = home.x; out.z = home.z; out.egg = null; return out; }
  if (preferred) { out.kind = 'egg'; out.x = preferred.x; out.z = preferred.z; out.egg = preferred; return out; }
  let best = null, bd = Infinity, any = null, ad = Infinity;
  for (const e of eggs) {
    if (e.state && (e.state === 'carried' || e.state === 'incubating' || e.state === 'pooled' || (e.state === 'home' && e.homeBase === homeBase))) continue;
    if (e.state && e.state !== 'nest' && e.state !== 'loose' && e.state !== 'home') continue;
    const d = (e.x - px) ** 2 + (e.z - pz) ** 2;
    if (d < ad) { ad = d; any = e; }
    if (d < bd && isUnguarded(e.x, e.z, guards, guardRadius)) { bd = d; best = e; }
  }
  const e = best || any;
  if (!e) return null;
  out.kind = 'egg'; out.x = e.x; out.z = e.z; out.egg = e;
  return out;
}

export function smoothstep(t) { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); }

export const INTRO_DUR = 2;

/**
 * Intro camera pan: start pose -> fountain shot -> home-base follow pose.
 * Poses are {px,py,pz,lx,ly,lz}. Returns the blended pose at time t (seconds).
 */
export function introPose(t, start, fountain, end, dur = INTRO_DUR) {
  const split = 0.4 * dur;
  const lerp = (a, b, k) => {
    const o = {};
    for (const key of ['px', 'py', 'pz', 'lx', 'ly', 'lz']) o[key] = a[key] + (b[key] - a[key]) * k;
    return o;
  };
  if (t <= split) return lerp(start, fountain, smoothstep(t / split));
  return lerp(fountain, end, smoothstep((t - split) / (dur - split)));
}
