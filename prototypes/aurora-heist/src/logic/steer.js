// Pure 2D (x,z) steering & collision helpers.

export function dist2(ax, az, bx, bz) { const dx = ax - bx, dz = az - bz; return dx * dx + dz * dz; }
export function dist(ax, az, bx, bz) { return Math.sqrt(dist2(ax, az, bx, bz)); }

/** Push point (x,z) with radius r out of circle colliders and keep within island. */
export function resolveCollisions(p, r, colliders, islandR) {
  for (const c of colliders) {
    const dx = p.x - c.x, dz = p.z - c.z;
    const min = r + c.r;
    const d2 = dx * dx + dz * dz;
    if (d2 < min * min && d2 > 1e-8) {
      const d = Math.sqrt(d2);
      p.x = c.x + (dx / d) * min;
      p.z = c.z + (dz / d) * min;
    }
  }
  const d = Math.hypot(p.x, p.z);
  const lim = islandR - r;
  if (d > lim) { p.x *= lim / d; p.z *= lim / d; }
  return p;
}

/** Unit direction from a to b (0,0 when coincident). */
export function dirTo(ax, az, bx, bz, out = {}) {
  const dx = bx - ax, dz = bz - az;
  const d = Math.hypot(dx, dz);
  if (d < 1e-6) { out.x = 0; out.z = 0; out.d = 0; }
  else { out.x = dx / d; out.z = dz / d; out.d = d; }
  return out;
}

/** Shortest signed angle difference. */
export function angleDiff(a, b) {
  let d = (b - a) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  return d;
}

/** Critically damped-ish spring step used for the wobbly egg stack. */
export function springStep(pos, vel, target, k, damp, dt) {
  const a = (target - pos) * k - vel * damp;
  vel += a * dt;
  pos += vel * dt;
  return [pos, vel];
}

/** Semi-implicit spring integrated in stable substeps for dropped/slow frames. */
export function springStepStable(pos, vel, target, k, damp, dt, maxStep = 1 / 60) {
  let remain = Math.max(0, dt);
  if (remain === 0) return [pos, vel];
  while (remain > 1e-8) {
    const h = Math.min(maxStep, remain);
    const a = (target - pos) * k - vel * damp;
    vel += a * h;
    pos += vel * h;
    remain -= h;
  }
  return [pos, vel];
}
