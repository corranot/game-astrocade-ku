// PROTOTYPE - NOT FOR PRODUCTION
/**
 * 2D skeletal rig with mesh skinning. A character is one painted picture; its bones sit at
 * anatomical joints (normalized 0..1 picture coordinates). A grid mesh over the picture is skinned to the
 * bones by influence regions and drawn as textured triangles, so joints bend smoothly with no seams.
 * Each joint has a range of motion (degrees) and pose() clamps every angle to it (hinges bend one way).
 *
 * Bone definition: { id, parent, x, y, lim: [minDeg, maxDeg], inf: [[x, y, r], ...] } (all normalized;
 * r is a fraction of the picture width).
 */
import { clamp } from './util.js';

/** Build a rig for a picture w x h px from bone defs. cols x rows mesh cells. */
export function buildRig(defs, w, h, cols = 10, rows = 13) {
  const bones = defs.map((d, i) => ({ ...d, i, px: d.x * w, py: d.y * h }));
  const index = Object.fromEntries(bones.map((b) => [b.id, b.i]));
  for (const b of bones) b.pi = b.parent ? index[b.parent] : -1;
  // order bones so parents come first
  const order = []; const seen = new Set();
  const visit = (b) => { if (seen.has(b.i)) return; if (b.pi >= 0) visit(bones[b.pi]); seen.add(b.i); order.push(b.i); };
  bones.forEach(visit);
  const nv = (cols + 1) * (rows + 1);
  const vx = new Float32Array(nv), vy = new Float32Array(nv);
  const wIdx = [], wVal = [];
  for (let r = 0; r <= rows; r++) for (let c = 0; c <= cols; c++) {
    const k = r * (cols + 1) + c, x = (c / cols) * w, y = (r / rows) * h;
    vx[k] = x; vy[k] = y;
    const ws = bones.map((b) => {
      let best = 0;
      for (const [ix, iy, ir] of b.inf || []) {
        const d = Math.hypot(x - ix * w, y - iy * h) / (ir * w);
        const v = d <= 0.55 ? 1 : d >= 1 ? 0 : 1 - (d - 0.55) / 0.45;
        if (v > best) best = v * v * (3 - 2 * v);
      }
      return best;
    });
    ws[0] = Math.max(ws[0], 0.12); // the root holds everything a little, so far vertices never fly loose
    // a child region wins over its parents where both claim the vertex (deepest bone first)
    const sum = ws.reduce((a, b) => a + b, 0) || 1;
    const idx = [], val = [];
    ws.forEach((v, i) => { if (v / sum > 0.02) { idx.push(i); val.push(v / sum); } });
    const s2 = val.reduce((a, b) => a + b, 0);
    wIdx.push(idx); wVal.push(val.map((v) => v / s2));
  }
  const tris = [];
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const a = r * (cols + 1) + c, b = a + 1, d = a + cols + 1, e = d + 1;
    tris.push([a, b, e], [a, e, d]);
  }
  return { w, h, bones, index, order, vx, vy, wIdx, wVal, tris, ox: new Float32Array(nv), oy: new Float32Array(nv) };
}

/** Clamp an angle (degrees) to a bone's range of motion. */
export const limit = (bone, deg) => (bone.lim ? clamp(deg, bone.lim[0], bone.lim[1]) : deg);

/**
 * Pose the rig. angles: { boneId: degrees }, offsets: { boneId: [dx, dy] } (picture px, for squash-free shifts),
 * scales: { boneId: [sx, sy] } around the bone pivot. Writes the deformed vertices to rig.ox/oy.
 */
export function pose(rig, angles = {}, offsets = {}, scales = {}) {
  const { bones, order } = rig;
  const M = new Array(bones.length);
  for (const i of order) {
    const b = bones[i];
    const a = (limit(b, angles[b.id] || 0) * Math.PI) / 180;
    const cs = Math.cos(a), sn = Math.sin(a);
    const [sx, sy] = scales[b.id] || [1, 1];
    const [dx, dy] = offsets[b.id] || [0, 0];
    // local: translate(pivot + offset) * rotate * scale * translate(-pivot)
    const la = cs * sx, lb = sn * sx, lc = -sn * sy, ld = cs * sy;
    const le = b.px + dx - (la * b.px + lc * b.py), lf = b.py + dy - (lb * b.px + ld * b.py);
    if (b.pi < 0) M[i] = [la, lb, lc, ld, le, lf];
    else {
      const p = M[b.pi];
      M[i] = [p[0] * la + p[2] * lb, p[1] * la + p[3] * lb, p[0] * lc + p[2] * ld, p[1] * lc + p[3] * ld,
        p[0] * le + p[2] * lf + p[4], p[1] * le + p[3] * lf + p[5]];
    }
  }
  const { vx, vy, wIdx, wVal, ox, oy } = rig;
  for (let k = 0; k < vx.length; k++) {
    let x = 0, y = 0; const id = wIdx[k], wv = wVal[k];
    for (let j = 0; j < id.length; j++) {
      const m = M[id[j]], w = wv[j];
      x += w * (m[0] * vx[k] + m[2] * vy[k] + m[4]);
      y += w * (m[1] * vx[k] + m[3] * vy[k] + m[5]);
    }
    ox[k] = x; oy[k] = y;
  }
  rig.mats = M;
  return rig;
}

/** Where a picture point (px) lands after posing, using the nearest bone's matrix (for attachments). */
export function attach(rig, boneId, x, y) {
  const m = rig.mats && rig.mats[rig.index[boneId]];
  if (!m) return [x, y, 0];
  return [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5], Math.atan2(m[1], m[0])];
}

/**
 * Draw the posed mesh textured with img (any canvas or image the size of the rig picture, or scaled by
 * img.width / rig.w). The current ctx transform maps picture px to the screen.
 */
export function drawRig(ctx, img, rig) {
  const { vx, vy, ox, oy, tris } = rig;
  const base = ctx.getTransform();
  for (const [a, b, c] of tris) {
    const x0 = ox[a], y0 = oy[a], x1 = ox[b], y1 = oy[b], x2 = ox[c], y2 = oy[c];
    const u0 = vx[a], v0 = vy[a], u1 = vx[b], v1 = vy[b], u2 = vx[c], v2 = vy[c];
    // expand the clip triangle a little from its centre to hide hairline seams
    const cx = (x0 + x1 + x2) / 3, cy = (y0 + y1 + y2) / 3, e = 1.012;
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(cx + (x0 - cx) * e, cy + (y0 - cy) * e);
    ctx.lineTo(cx + (x1 - cx) * e, cy + (y1 - cy) * e);
    ctx.lineTo(cx + (x2 - cx) * e, cy + (y2 - cy) * e);
    ctx.closePath();
    ctx.clip();
    // affine from texture (u, v) to (x, y)
    const den = u0 * v1 + v0 * u2 + u1 * v2 - v1 * u2 - v0 * u1 - u0 * v2;
    if (Math.abs(den) < 1e-6) { ctx.restore(); continue; }
    const m11 = (x0 * v1 + v0 * x2 + x1 * v2 - v1 * x2 - v0 * x1 - x0 * v2) / den;
    const m21 = (u0 * x1 + x0 * u2 + u1 * x2 - x1 * u2 - x0 * u1 - u0 * x2) / den;
    const dx = (u0 * v1 * x2 + v0 * x1 * u2 + x0 * u1 * v2 - x0 * v1 * u2 - v0 * u1 * x2 - u0 * x1 * v2) / den;
    const m12 = (y0 * v1 + v0 * y2 + y1 * v2 - v1 * y2 - v0 * y1 - y0 * v2) / den;
    const m22 = (u0 * y1 + y0 * u2 + u1 * y2 - y1 * u2 - y0 * u1 - u0 * y2) / den;
    const dy = (u0 * v1 * y2 + v0 * y1 * u2 + y0 * u1 * v2 - y0 * v1 * u2 - v0 * u1 * y2 - u0 * y1 * v2) / den;
    ctx.transform(m11, m12, m21, m22, dx, dy);
    ctx.drawImage(img, 0, 0, img.width || img.naturalWidth, img.height || img.naturalHeight, 0, 0, rig.w, rig.h);
    ctx.setTransform(base);
    ctx.restore();
  }
}
