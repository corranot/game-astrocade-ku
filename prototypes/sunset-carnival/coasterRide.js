// PROTOTYPE - NOT FOR PRODUCTION
// Pure roller coaster: the closed track (centripetal Catmull-Rom through hand-placed points plus a 360 deg helix),
// resampled by arc length, a speed profile from energy (chain lift, gravity, rolling loss, magnetic brake), banking
// from curvature, and a ride stepper that both the 3-car train and the first-person ride use. No THREE here.

export const G = 11.5;
export const LIFT_SPEED = 3.2;
export const MAX_BANK = 0.52;
export const CAR_GAP = 2.3;
export const CARS = 3;

/** Hand-placed control points (x, y, z); the helix block is generated around its centre. */
export function controlPoints() {
  const pts = [
    [13, 1.5, 9], [13, 1.5, 3], [13, 3.0, -2], [13, 8.6, -7.6], [12.6, 14, -12.8], [10, 14.2, -16.4],
    [5.6, 9.2, -18.6], [1.2, 2.2, -19.6], [-3, 4.6, -21.6],
  ];
  // 360 deg descending helix: entry E heading (-x, -z), centre C = E + r * (0.707, -0.707)
  const r = 5.5, E = [-7, 6.0, -25.2], C = [E[0] + r * 0.7071, E[2] - r * 0.7071];
  const a0 = (3 * Math.PI) / 4, n = 10;
  for (let i = 0; i <= n; i++) {
    const a = a0 + (i / n) * Math.PI * 2, y = 6.0 - (i / n) * 4.0;
    pts.push([C[0] + r * Math.cos(a), y, C[1] + r * Math.sin(a)]);
  }
  pts.push(
    [-10.4, 2.1, -29.2], [-10.6, 2.6, -34.4], [-6.6, 2.0, -38.4], [-2, 4.6, -38.8], [3, 1.9, -38.8], [8, 4.6, -38.6],
    [13, 1.9, -38.2], [18, 2.2, -35.2], [20.2, 2.4, -28], [20.4, 3.4, -18], [20.4, 2.2, -8], [20.2, 2.8, 2],
    [19.2, 1.8, 9.6], [17, 1.6, 13.2], [14.2, 1.5, 12.6],
  );
  return pts;
}

/** Centripetal Catmull-Rom point between p1 and p2 at t (closed-loop neighbours p0, p3). */
function crPoint(p0, p1, p2, p3, t) {
  const tj = (a, b) => Math.pow(Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), 0.5) || 1e-4;
  const t0 = 0, t1 = t0 + tj(p0, p1), t2 = t1 + tj(p1, p2), t3 = t2 + tj(p2, p3);
  const u = t1 + (t2 - t1) * t;
  const out = [0, 0, 0];
  for (let k = 0; k < 3; k++) {
    const A1 = ((t1 - u) / (t1 - t0)) * p0[k] + ((u - t0) / (t1 - t0)) * p1[k];
    const A2 = ((t2 - u) / (t2 - t1)) * p1[k] + ((u - t1) / (t2 - t1)) * p2[k];
    const A3 = ((t3 - u) / (t3 - t2)) * p2[k] + ((u - t2) / (t3 - t2)) * p3[k];
    const B1 = ((t2 - u) / (t2 - t0)) * A1 + ((u - t0) / (t2 - t0)) * A2;
    const B2 = ((t3 - u) / (t3 - t1)) * A2 + ((u - t1) / (t3 - t1)) * A3;
    out[k] = ((t2 - u) / (t2 - t1)) * B1 + ((u - t1) / (t2 - t1)) * B2;
  }
  return out;
}

/**
 * Builds the track: N samples evenly spaced by arc length with position, unit tangent, bank angle and design speed.
 * Sample 0 is the station (front of the train boards there).
 */
export function buildTrack(N = 720) {
  const P = controlPoints(), M = P.length, dense = [];
  for (let i = 0; i < M; i++) {
    const p0 = P[(i - 1 + M) % M], p1 = P[i], p2 = P[(i + 1) % M], p3 = P[(i + 2) % M];
    const segs = 28;
    for (let s = 0; s < segs; s++) dense.push(crPoint(p0, p1, p2, p3, s / segs));
  }
  const cum = [0];
  for (let i = 1; i <= dense.length; i++) {
    const a = dense[i - 1], b = dense[i % dense.length];
    cum.push(cum[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]));
  }
  const L = cum[cum.length - 1];
  const pos = new Float32Array(N * 3), tan = new Float32Array(N * 3), bank = new Float32Array(N), speed = new Float32Array(N);
  let j = 0;
  for (let i = 0; i < N; i++) {
    const s = (i / N) * L;
    while (cum[j + 1] < s) j++;
    const a = dense[j], b = dense[(j + 1) % dense.length], f = (s - cum[j]) / Math.max(1e-6, cum[j + 1] - cum[j]);
    for (let k = 0; k < 3; k++) pos[i * 3 + k] = a[k] + (b[k] - a[k]) * f;
  }
  const ds = L / N;
  for (let i = 0; i < N; i++) {
    const a = (i - 1 + N) % N, b = (i + 1) % N;
    let tx = pos[b * 3] - pos[a * 3], ty = pos[b * 3 + 1] - pos[a * 3 + 1], tz = pos[b * 3 + 2] - pos[a * 3 + 2];
    const l = Math.hypot(tx, ty, tz) || 1; tan[i * 3] = tx / l; tan[i * 3 + 1] = ty / l; tan[i * 3 + 2] = tz / l;
  }
  const track = { N, L, ds, pos, tan, bank, speed };
  // key arc positions
  let crest = 0; for (let i = 0; i < N / 2; i++) if (pos[i * 3 + 1] > pos[crest * 3 + 1]) crest = i;
  let liftStart = 0; for (let i = 0; i < crest; i++) if (pos[i * 3 + 1] > 1.9) { liftStart = i; break; }
  track.liftStart = liftStart * ds; track.crest = crest * ds; track.brakeStart = L - 10; track.stationEnd = 6;
  track.yCrest = pos[crest * 3 + 1];
  // rolling loss chosen so the train reaches the brake run at 9 m/s
  const yb = sampleY(track, track.brakeStart);
  track.mu = (LIFT_SPEED * LIFT_SPEED + 2 * G * (track.yCrest - yb) - 81) / (track.brakeStart - track.crest);
  for (let i = 0; i < N; i++) speed[i] = designSpeed(track, i * ds);
  // banking from horizontal curvature at design speed, smoothed
  const raw = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    const a = (i - 3 + N) % N, b = (i + 3) % N;
    const h1 = Math.atan2(tan[a * 3], tan[a * 3 + 2]), h2 = Math.atan2(tan[b * 3], tan[b * 3 + 2]);
    let dh = h2 - h1; dh = Math.atan2(Math.sin(dh), Math.cos(dh));
    const kappa = dh / (6 * ds), v = speed[i];
    raw[i] = Math.max(-MAX_BANK, Math.min(MAX_BANK, Math.atan((v * v * kappa) / G) * 0.75));
  }
  for (let i = 0; i < N; i++) { let s = 0; for (let k = -6; k <= 6; k++) s += raw[(i + k + N) % N]; bank[i] = Math.max(-MAX_BANK, Math.min(MAX_BANK, s / 13)); }
  return track;
}

const wrapS = (t, s) => ((s % t.L) + t.L) % t.L;
function lerpArr(t, arr, s, stride, k) {
  const f = wrapS(t, s) / t.ds, i = Math.floor(f) % t.N, j = (i + 1) % t.N, u = f - Math.floor(f);
  return arr[i * stride + k] + (arr[j * stride + k] - arr[i * stride + k]) * u;
}
export function sampleY(t, s) { return lerpArr(t, t.pos, s, 3, 1); }
/** Position, tangent and bank at arc length s (wraps). Writes into `out` to avoid allocation. */
export function sampleAt(t, s, out = {}) {
  out.x = lerpArr(t, t.pos, s, 3, 0); out.y = lerpArr(t, t.pos, s, 3, 1); out.z = lerpArr(t, t.pos, s, 3, 2);
  let tx = lerpArr(t, t.tan, s, 3, 0), ty = lerpArr(t, t.tan, s, 3, 1), tz = lerpArr(t, t.tan, s, 3, 2);
  const l = Math.hypot(tx, ty, tz) || 1; out.tx = tx / l; out.ty = ty / l; out.tz = tz / l;
  out.bank = lerpArr(t, t.bank, s, 1, 0);
  return out;
}

/** Speed the train should have at arc length s (before braking). */
export function designSpeed(t, s) {
  s = wrapS(t, s);
  if (s < t.liftStart) return 4.0; // station roll-out
  if (s <= t.crest) return LIFT_SPEED;
  const y = sampleY(t, s);
  const v2 = LIFT_SPEED * LIFT_SPEED + 2 * G * (t.yCrest - y) - t.mu * (s - t.crest);
  const v = Math.sqrt(Math.max(16, v2));
  if (s > t.brakeStart) { const k = (t.L - s) / (t.L - t.brakeStart); return Math.max(1.0, v * k); }
  return Math.min(14.5, v);
}

/**
 * Ride stepper for one dispatch. phase: 'board' (dwell) -> 'ride' -> 'done'. The train's front sits at s.
 * Returns events: {chain} while on the lift, {drop} once when the crest is passed, {done} at the station.
 */
export class RideSim {
  constructor(track, opts = {}) {
    this.t = track; this.dwell = opts.dwell ?? 1.2; this.speedMul = opts.speedMul ?? 1;
    this.reset();
  }
  reset() { this.s = 2; this.v = 0; this.phase = 'board'; this.time = 0; this.dropped = false; this.lap = 0; }
  start() { if (this.phase === 'done' || this.phase === 'idle') this.reset(); }
  step(dt) {
    const ev = {};
    this.time += dt;
    if (this.phase === 'board') { if (this.time >= this.dwell) { this.phase = 'ride'; ev.launch = true; } return ev; }
    if (this.phase !== 'ride') return ev;
    const target = designSpeed(this.t, this.s) * (this.s > this.t.crest && this.s < this.t.brakeStart ? this.speedMul : 1);
    // approach the design speed quickly (keeps the motion continuous at phase joins)
    this.v += (target - this.v) * Math.min(1, dt * 6);
    this.s += this.v * dt;
    if (this.s > this.t.liftStart && this.s < this.t.crest) ev.chain = true;
    if (!this.dropped && this.s > this.t.crest + 1) { this.dropped = true; ev.drop = true; }
    if (this.s >= this.t.L + 2) { this.s = 2; this.v = 0; this.phase = 'done'; ev.done = true; }
    return ev;
  }
}

/** Seconds a full ride takes (board dwell + lap) at the given speed multiplier. */
export function rideDuration(track, speedMul = 1) {
  const r = new RideSim(track, { speedMul }); let t = 0;
  while (r.phase !== 'done' && t < 120) { r.step(1 / 60); t += 1 / 60; }
  return t;
}

/** Right-hand horizontal side vector of the track at sample i (x, z). */
function flatSide(t, i) { const tx = t.tan[i * 3], tz = t.tan[i * 3 + 2], l = Math.hypot(tx, tz) || 1; return [-tz / l, tx / l]; }

/**
 * Support pylon spots every ~4.6 m: an A-frame (two splayed legs) where the track is high, a single post where it is
 * low. A spot is dropped when a leg would pass within 1.0 m of another part of the track (the helix levels).
 * Returns [{i, kind:'a'|'post', top:[[x,y,z],...], foot:[[x,0,z],...]}].
 */
export function pylonSpots(t, every = 4.6) {
  const step = Math.max(1, Math.round(every / t.ds)), out = [];
  for (let i = 0; i < t.N; i += step) {
    const x = t.pos[i * 3], y = t.pos[i * 3 + 1], z = t.pos[i * 3 + 2], [sx, sz] = flatSide(t, i);
    const s = i * t.ds;
    if (s < 7 || s > t.L - 4) continue; // the station deck carries the track there
    const kind = y > 2.3 ? 'a' : 'post';
    const yt = y - 0.42;
    const top = kind === 'a' ? [[x - sx * 0.3, yt, z - sz * 0.3], [x + sx * 0.3, yt, z + sz * 0.3]] : [[x, yt, z]];
    const spread = Math.min(1.8, 0.5 + y * 0.09);
    const foot = kind === 'a' ? [[x - sx * spread, 0, z - sz * spread], [x + sx * spread, 0, z + sz * spread]] : [[x, 0, z]];
    let clear = true;
    for (let L = 0; L < top.length && clear; L++) {
      const a = top[L], b = foot[L];
      for (let j = 0; j < t.N && clear; j++) {
        const sep = Math.min(Math.abs(j - i), t.N - Math.abs(j - i)) * t.ds; if (sep < 6) continue;
        const p = [t.pos[j * 3], t.pos[j * 3 + 1], t.pos[j * 3 + 2]];
        if (p[1] > a[1] + 0.5) continue; // only parts below the top of the leg can be pierced
        const ab = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], ap = [p[0] - a[0], p[1] - a[1], p[2] - a[2]];
        const k = Math.max(0, Math.min(1, (ab[0] * ap[0] + ab[1] * ap[1] + ab[2] * ap[2]) / (ab[0] ** 2 + ab[1] ** 2 + ab[2] ** 2)));
        const d = Math.hypot(ap[0] - ab[0] * k, ap[1] - ab[1] * k, ap[2] - ab[2] * k);
        if (d < 1.0) clear = false;
      }
    }
    if (clear) out.push({ i, kind, top, foot });
  }
  return out;
}

/** Banked frame at arc length s: position, forward (tangent), right (side) and up, after the bank roll. */
export function frameAt(t, s, o = {}) {
  const f = sampleAt(t, s, o);
  let sx = -f.tz, sz = f.tx; const l = Math.hypot(sx, sz) || 1; sx /= l; sz /= l; // right = forward x Y
  // up = right x forward
  const ux = 0 * f.tz - sz * f.ty, uy = sz * f.tx - sx * f.tz, uz = sx * f.ty - 0 * f.tx;
  const c = Math.cos(f.bank), si = Math.sin(f.bank);
  o.rx = sx * c + ux * si; o.ry = uy * si; o.rz = sz * c + uz * si;
  o.ux = ux * c - sx * si; o.uy = uy * c; o.uz = uz * c - sz * si;
  return o;
}
