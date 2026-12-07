// PROTOTYPE - NOT FOR PRODUCTION
// Pure first-person motion: stick deadzone, yaw/pitch clamp, walking with circle/box collision push-out.

export const PITCH_MIN = -1.1, PITCH_MAX = 0.75;

/** Stick offset (pixels) to a move vector in -1..1 with a radial deadzone and smooth rescale. */
export function stickVector(dx, dy, radius, dz = 0.14) {
  const len = Math.hypot(dx, dy) / Math.max(1, radius);
  if (len < dz) return { x: 0, y: 0 };
  const m = Math.min(1, (len - dz) / (1 - dz)), a = Math.atan2(dy, dx);
  return { x: Math.cos(a) * m, y: Math.sin(a) * m };
}

export function clampPitch(p) { return p < PITCH_MIN ? PITCH_MIN : p > PITCH_MAX ? PITCH_MAX : p; }

/** Wraps an angle into -PI..PI. */
export function wrapAngle(a) { return Math.atan2(Math.sin(a), Math.cos(a)); }

/**
 * Moves a walker. `move` is stick space (x right, y down = backwards). Yaw 0 looks along -z.
 * colliders: [{kind:'circle', x, z, r} | {kind:'box', x0, z0, x1, z1}]; bounds: {x0, z0, x1, z1}.
 * Returns the new {x, z} and whether a collider pushed (for a soft bump sound).
 */
export function stepWalker(pos, yaw, move, dt, speed, colliders, bounds, radius = 0.35) {
  const fwd = -move.y, side = move.x;
  const sx = Math.sin(yaw), cz = Math.cos(yaw);
  // forward = (-sin yaw, -cos yaw), right = (cos yaw, -sin yaw)
  let x = pos.x + (-sx * fwd + cz * side) * speed * dt;
  let z = pos.z + (-cz * fwd - sx * side) * speed * dt;
  let bumped = false;
  for (let iter = 0; iter < 2; iter++) {
    for (const c of colliders) {
      if (c.kind === 'circle') {
        const dx = x - c.x, dz = z - c.z, d = Math.hypot(dx, dz), min = c.r + radius;
        if (d < min) {
          if (d > 1e-6) { const k = (min - d) / d; x += dx * k; z += dz * k; } else x += min;
          bumped = true;
        }
      } else {
        const nx = Math.max(c.x0, Math.min(x, c.x1)), nz = Math.max(c.z0, Math.min(z, c.z1));
        const dx = x - nx, dz = z - nz, d = Math.hypot(dx, dz);
        if (d < radius) {
          if (d > 1e-6) { x = nx + (dx / d) * radius; z = nz + (dz / d) * radius; } else {
            // centre inside the box: leave by the nearest side
            const opts = [[x - c.x0, -1, 0], [c.x1 - x, 1, 0], [z - c.z0, 0, -1], [c.z1 - z, 0, 1]].sort((a, b) => a[0] - b[0]);
            const [dd, ox, oz] = opts[0]; x += ox * (dd + radius); z += oz * (dd + radius);
          }
          bumped = true;
        }
      }
    }
  }
  if (bounds) {
    x = Math.max(bounds.x0 + radius, Math.min(bounds.x1 - radius, x));
    z = Math.max(bounds.z0 + radius, Math.min(bounds.z1 - radius, z));
  }
  return { x, z, bumped };
}

/** Is a world point inside the view cone (half-angle in rad) within range, from eye (x, z) facing yaw. */
export function inCone(ex, ez, yaw, px, pz, range, half) {
  const dx = px - ex, dz = pz - ez, d = Math.hypot(dx, dz);
  if (d > range || d < 1e-6) return d < 1e-6;
  const fx = -Math.sin(yaw), fz = -Math.cos(yaw);
  return (dx * fx + dz * fz) / d >= Math.cos(half);
}
