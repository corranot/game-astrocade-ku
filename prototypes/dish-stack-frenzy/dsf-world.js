// Dish Stack Frenzy 3D kitchen, built in code (no model files): tiled backsplash, counter, 3-4 glass wall cabinets,
// the island with its open dishwasher (lower rack + pull-out upper tray), the stack tray, props, 4 kitchen themes,
// and the porcelain dishes (LatheGeometry, one InstancedMesh per dish type) with 12 painted glaze sets.
// THREE is read from window.THREE inside functions only: importing this module before three.js arrives is safe.

import { DISHES, KITCHENS, SETS } from './dsf-config.js';
import { LOWER, SLOTS } from './dsf-logic.js';

const T = () => window.THREE;
const V2 = (a) => a.map(([x, y]) => new (T().Vector2)(x, y));

/** Rack and stage geometry in world units (1 unit = 0.25 m). */
/** Texture filtering shared by every canvas texture; the game lowers it on its floor quality tier. */
export const TEX = { aniso: 4 };
export const LAYOUT = {
  counterY: 1.65, wallZ: -2.6, cabFront: -1.75, cabBottom: 2.4, cabTop: 3.95,
  islandTop: 1.64, islandFront: 2.0, islandBack: 0.3,
  stack: { x: 0, y: 1.85, z: 1.25 },
  rack: { y: 0.46, z0: 2.55, dz: 0.78, dx: 1.18 },
  // the tray rises by `lift` as it slides out: open, it clears the tallest lower dish; closed, its tallest dish stays
  // under the countertop and inside the island front
  upper: { y: 1.0, lift: 0.12, zClosed: 1.48, zOpen: 3.02, dx: 1.1 },
  door: { y: 0.3, z0: 2.0, z1: 4.75 }
};

/** Cabinet x centres and width for n cabinets. */
export function cabinetXs(n) { return n === 3 ? { xs: [-2.2, 0, 2.2], w: 1.95 } : { xs: [-2.7, -0.9, 0.9, 2.7], w: 1.66 }; }

/** World position of rack slot i (upper slots follow the tray's open amount 0..1). */
export function slotPos(i, trayK, out) {
  const L = LAYOUT;
  if (i < LOWER) { out.x = ((i % 4) - 1.5) * L.rack.dx; out.y = L.rack.y; out.z = L.rack.z0 + Math.floor(i / 4) * L.rack.dz; }
  else { out.x = ((i - LOWER) - 1.5) * L.upper.dx; out.y = L.upper.y + 0.06 + L.upper.lift * trayK; out.z = L.upper.zClosed + (L.upper.zOpen - L.upper.zClosed) * trayK; }
  return out;
}

// ---------- geometry helpers ----------
/** Merges [geometry, matrix, colour] parts into one non-indexed geometry with vertex colours. */
function merge(parts) {
  const THREE = T();
  let n = 0;
  const flat = parts.map(([g, m, c]) => { const ng = g.index ? g.toNonIndexed() : g; n += ng.attributes.position.count; return [ng, m, new THREE.Color(c), g]; });
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = new Float32Array(n * 2), col = new Float32Array(n * 3);
  const v = new THREE.Vector3(), nm = new THREE.Matrix3();
  let o = 0;
  for (const [g, m, c, src] of flat) {
    nm.getNormalMatrix(m);
    const P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv;
    for (let i = 0; i < P.count; i++, o++) {
      v.fromBufferAttribute(P, i).applyMatrix4(m); pos.set([v.x, v.y, v.z], o * 3);
      v.fromBufferAttribute(N, i).applyMatrix3(nm).normalize(); nor.set([v.x, v.y, v.z], o * 3);
      if (U) uv.set([U.getX(i), U.getY(i)], o * 2);
      col.set([c.r, c.g, c.b], o * 3);
    }
    if (g !== src) g.dispose();
    src.dispose();
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  out.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  out.setAttribute('color', new THREE.BufferAttribute(col, 3));
  out.computeBoundingSphere();
  return out;
}
const M = (x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) => {
  const THREE = T();
  return new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz));
};
/** Rounded-ish box: a box with a bevel feel from 1 segment; x0..x1 etc. are world bounds. */
const box = (x0, x1, y0, y1, z0, z1, col) => [new (T().BoxGeometry)(x1 - x0, y1 - y0, z1 - z0), M((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), col];

function canvasTex(w, h, paint, repeat) {
  const THREE = T(), c = document.createElement('canvas');
  c.width = w; c.height = h;
  paint(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = TEX.aniso;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat[0], repeat[1]); }
  return t;
}
function shade(hex, k) {
  const c = new (T().Color)(hex);
  if (k > 0) c.lerp(new (T().Color)('#ffffff'), k); else c.multiplyScalar(1 + k);
  return '#' + c.getHexString();
}
/** Seeded noise for texture painting (repeatable look). */
/** Mixes two hex colours (k of b). */
function mix(a, b, k) { const p = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)); const x = p(a), y = p(b); return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * k).toString(16).padStart(2, '0')).join(''); }
function noise(seed) { let s = seed; return () => ((s = (s * 16807) % 2147483647) / 2147483647); }

// ---------- dish profiles (x = radius, y = height); first half outer, second half inner ----------
export const PROF = {
  plate: [[0, 0.012], [0.17, 0.012], [0.19, 0], [0.22, 0.012], [0.32, 0.03], [0.4, 0.06], [0.43, 0.075], [0.425, 0.09], [0.4, 0.085], [0.31, 0.05], [0.22, 0.036], [0, 0.036]],
  bowl: [[0, 0], [0.12, 0], [0.13, 0.02], [0.2, 0.05], [0.29, 0.13], [0.35, 0.24], [0.37, 0.29], [0.35, 0.29], [0.33, 0.24], [0.27, 0.14], [0.18, 0.07], [0, 0.05]],
  mug: [[0, 0], [0.18, 0], [0.2, 0.02], [0.205, 0.2], [0.212, 0.38], [0.22, 0.42], [0.2, 0.42], [0.19, 0.38], [0.185, 0.2], [0.18, 0.06], [0, 0.05]],
  crystal: [[0, 0], [0.17, 0], [0.17, 0.015], [0.03, 0.035], [0.025, 0.22], [0.08, 0.26], [0.16, 0.36], [0.18, 0.5], [0.185, 0.55], [0.17, 0.55], [0.165, 0.5], [0.145, 0.37], [0.07, 0.29], [0, 0.28]],
  espresso: [[0, 0], [0.22, 0], [0.25, 0.022], [0.24, 0.034], [0.12, 0.03], [0.1, 0.036], [0.12, 0.06], [0.14, 0.17], [0.15, 0.2], [0.135, 0.2], [0.125, 0.17], [0.105, 0.08], [0, 0.07]]
};
const BAND = {
  plate: [[0.4, 0.06], [0.43, 0.075], [0.425, 0.09], [0.4, 0.085], [0.34, 0.058]],
  bowl: [[0.29, 0.13], [0.35, 0.24], [0.37, 0.29], [0.35, 0.29]],
  mug: [[0.203, 0.1], [0.206, 0.2], [0.209, 0.3]],
  crystal: [[0.18, 0.5], [0.185, 0.55], [0.17, 0.55], [0.165, 0.52]],
  espresso: [[0.12, 0.06], [0.14, 0.17], [0.15, 0.2]]
};
/** Height a dish adds when stacked, and how it sits in the rack (tilt toward the camera). */
// every step clears the dish's own nesting depth (min dy where two copies' cross-sections stop overlapping: plate .034,
// bowl .064, mug .398, crystal .542, espresso .2), so a stacked dish never pokes through the one below it
export const STACK_DY = { plate: 0.1, bowl: 0.13, mug: 0.43, platter: 0.1, crystal: 0.56, espresso: 0.21, gold: 0.1 };
const RACK_TILT = { plate: 0.55, bowl: 0.32, mug: 0.12, platter: 0.5, crystal: 0.1, espresso: 0.18, gold: 0.55 };

/**
 * World-space box of a dish of `type` resting in rack slot i (the lathe profile swept round, the platter's oval scale,
 * the rack tilt), so the layout can be checked against the rack walls and floor without three.js.
 */
export function dishBox(type, i, trayK) {
  const key = type === 'platter' || type === 'gold' ? 'plate' : type, sx = type === 'platter' ? 1.18 : 1, sz = type === 'platter' ? 0.92 : 1;
  const t = RACK_TILT[type] || 0, c = Math.cos(t), sn = Math.sin(t), p = slotPos(i, trayK, { x: 0, y: 0, z: 0 });
  const b = { x0: 1e9, x1: -1e9, y0: 1e9, y1: -1e9, z0: 1e9, z1: -1e9 };
  const handle = type === 'mug' ? 0.33 : type === 'espresso' ? 0.21 : 0; // the handle's outer reach on +x
  for (const [r, y] of PROF[key]) for (let k = 0; k < 48; k++) {
    const a = (k / 48) * Math.PI * 2, x = r * Math.cos(a) * sx, z0 = r * Math.sin(a) * sz;
    const wy = y * c - z0 * sn, wz = y * sn + z0 * c;
    b.x0 = Math.min(b.x0, p.x + x); b.x1 = Math.max(b.x1, p.x + Math.max(x, handle)); b.y0 = Math.min(b.y0, p.y + wy); b.y1 = Math.max(b.y1, p.y + wy); b.z0 = Math.min(b.z0, p.z + wz); b.z1 = Math.max(b.z1, p.z + wz);
  }
  return b;
}
const FIT = new Map();
/**
 * Where a dish of `type` rests in slot i: the slot centre, lifted so its lowest point clears the rack floor and pulled in
 * so it stays inside the front and back walls (a tilted plate's front edge dips, a wide bowl's rim reaches the front
 * wall). Offsets are cached per type and slot; the upper tray moves as one with its dishes.
 */
export function restPos(type, i, trayK, out) {
  slotPos(i, trayK, out);
  const key = type + ':' + i;
  let f = FIT.get(key);
  if (!f) {
    const b = dishBox(type, i, trayK), r = rackBox(i, trayK), gap = 0.012;
    f = { dy: Math.max(0, r.y0 + gap - b.y0), dz: Math.max(0, r.z0 + gap - b.z0) - Math.max(0, b.z1 - (r.z1 - gap)) };
    FIT.set(key, f);
  }
  out.y += f.dy; out.z += f.dz;
  return out;
}
const RACK_FRONT = 0.52; // front rail distance from the front row's centre
/** Inner box of the lower rack (wires to walls) and of the upper tray at open amount trayK. */
export function rackBox(i, trayK) {
  const L = LAYOUT;
  // inner faces: the wall rails are 0.05 (lower) and 0.04 (upper) thick around the lines the rack is built on
  if (i < LOWER) { const rk = L.rack; return { x0: -2.425, x1: 2.425, y0: L.door.y + 0.06, z0: rk.z0 - 0.395, z1: rk.z0 + 2 * rk.dz + RACK_FRONT - 0.025 }; }
  const u = L.upper, z = u.zClosed + (u.zOpen - u.zClosed) * trayK; return { x0: -2.28, x1: 2.28, y0: u.y - 0.02 + u.lift * trayK, z0: z - 0.48, z1: z + 0.48 };
}

/** Chaikin corner cutting on a lathe profile (axis end points kept): rounds rims, lips and feet like thrown porcelain.
 * The result lies inside the original outline, so stacking depths and rack fits measured on PROF stay safe. */
export function smoothProfile(P, iters = 1) {
  let a = P;
  for (let n = 0; n < iters; n++) {
    const o = [a[0]];
    for (let i = 0; i < a.length - 1; i++) {
      const [x0, y0] = a[i], [x1, y1] = a[i + 1];
      o.push([x0 * 0.75 + x1 * 0.25, y0 * 0.75 + y1 * 0.25], [x0 * 0.25 + x1 * 0.75, y0 * 0.25 + y1 * 0.75]);
    }
    o.push(a[a.length - 1]); a = o;
  }
  return a;
}
/** The rim band: the slice of the smoothed body nearest the BAND outline, lifted along the profile normal so it hugs the
 * glaze exactly (no gap, no shared surface). */
export function bandProfile(body, band, lift = 0.0035) {
  // project each band end onto the nearest body segment (segments, not points: a thin wall's inner side is near too)
  const proj = ([x, y]) => {
    let best = { d: 1e9, j: 0, t: 0 };
    for (let j = 0; j < body.length - 1; j++) {
      const [ax, ay] = body[j], [bx, by] = body[j + 1], dx = bx - ax, dy = by - ay, L = dx * dx + dy * dy || 1e-9;
      const t = Math.min(1, Math.max(0, ((x - ax) * dx + (y - ay) * dy) / L)), d = (ax + dx * t - x) ** 2 + (ay + dy * t - y) ** 2;
      if (d < best.d) best = { d, j, t };
    }
    return best;
  };
  let A = proj(band[0]), B = proj(band[band.length - 1]);
  if (A.j + A.t > B.j + B.t) [A, B] = [B, A];
  const at = (j, t) => { const p = body[j], q = body[Math.min(body.length - 1, j + 1)]; return [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]; };
  const pts = [at(A.j, A.t)];
  for (let j = A.j + 1; j <= B.j; j++) pts.push(body[j]);
  pts.push(at(B.j, B.t));
  // lift along the body normal (outward side of the profile direction)
  return pts.map((p, i) => {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], tx = b[0] - a[0], ty = b[1] - a[1], l = Math.hypot(tx, ty) || 1;
    return [p[0] + (ty / l) * lift, p[1] - (tx / l) * lift];
  });
}
const DISH_SEG = 36; // lathe segments: round silhouettes at phone size, one Chaikin pass keeps dishes light
function dishGeometry(type) {
  const THREE = T();
  const key = type === 'platter' || type === 'gold' ? 'plate' : type;
  const prof = smoothProfile(PROF[key]);
  const g = new THREE.LatheGeometry(V2(prof), DISH_SEG);
  const b = new THREE.LatheGeometry(V2(bandProfile(prof, BAND[key])), DISH_SEG);
  if (type === 'platter') { g.scale(1.18, 1, 0.92); b.scale(1.18, 1, 0.92); }
  let h = null;
  if (type === 'mug' || type === 'espresso') {
    const big = type === 'mug';
    // a C-shaped loop that meets the wall at both ends, thick enough to read as a real handle
    h = new THREE.TorusGeometry(big ? 0.1 : 0.048, big ? 0.03 : 0.016, 10, 20, Math.PI);
    h.rotateZ(-Math.PI / 2);
    h.translate(big ? 0.2 : 0.138, big ? 0.22 : 0.125, 0);
  }
  return { g, b, h };
}

/** Paints a dish-set glaze texture: u wraps around the dish, v runs outer wall (0..0.5) then inner face (0.5..1). */
export function paintSet(set) {
  return canvasTex(256, 128, (g, w, h) => {
    const r = noise(set.cost + 7);
    const grad = g.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, shade(set.body, -0.12)); grad.addColorStop(0.45, set.body); grad.addColorStop(0.55, set.inner); grad.addColorStop(1, shade(set.inner, 0.05));
    g.fillStyle = grad; g.fillRect(0, 0, w, h);
    const rim = (y0, y1, col) => { g.fillStyle = col; g.fillRect(0, y0 * h, w, (y1 - y0) * h); };
    switch (set.pat) {
      case 'stripe': rim(0.56, 0.6, shade(set.band, 0)); rim(0.63, 0.645, shade(set.band, 0.25)); break;
      case 'brush': for (let i = 0; i < 26; i++) { g.strokeStyle = set.band; g.globalAlpha = 0.5 + r() * 0.5; g.lineWidth = 3 + r() * 4; g.beginPath(); const y = (0.55 + r() * 0.06) * h; g.moveTo(r() * w, y); g.lineTo(r() * w, y + (r() - 0.5) * 4); g.stroke(); } g.globalAlpha = 1; rim(0.4, 0.46, set.band); break;
      case 'speckle': for (let i = 0; i < 900; i++) { g.fillStyle = r() < 0.7 ? set.band : shade(set.band, 0.3); g.globalAlpha = 0.55 + r() * 0.45; g.fillRect(r() * w, r() * h, 1 + r() * 2.2, 1 + r() * 2.2); } g.globalAlpha = 1; break;
      case 'spiral': for (let k = 0; k < 6; k++) rim(0.66 + k * 0.055, 0.68 + k * 0.055, set.band); rim(0.5, 0.56, set.band); break;
      case 'terrazzo': { const cs = ['#E25B4B', '#2FA38F', '#D9A23C', '#3D6FB6']; for (let i = 0; i < 140; i++) { g.fillStyle = cs[i % 4]; g.beginPath(); const x = r() * w, y = r() * h, s = 2 + r() * 4; g.moveTo(x, y); g.lineTo(x + s, y + r() * s); g.lineTo(x + r() * s, y + s); g.fill(); } break; }
      case 'petal': for (let i = 0; i < 18; i++) { g.fillStyle = shade(set.band, 0.15); g.beginPath(); g.ellipse((i / 18) * w + 7, 0.6 * h, 6, 3.4, 0.5, 0, Math.PI * 2); g.fill(); g.fillStyle = '#F6E3E8'; g.beginPath(); g.arc((i / 18) * w + 7, 0.6 * h, 1.4, 0, Math.PI * 2); g.fill(); } break;
      case 'checker': for (let x = 0; x < w; x += 8) for (let y = 0; y < 2; y++) { if (((x / 8) + y) % 2) { g.fillStyle = set.band; g.fillRect(x, (0.55 + y * 0.04) * h, 8, 0.04 * h); } } rim(0.38, 0.42, set.band); break;
      case 'celadon': for (let i = 0; i < 40; i++) { g.strokeStyle = shade(set.body, 0.25); g.globalAlpha = 0.35; g.beginPath(); g.moveTo(r() * w, r() * h); g.lineTo(r() * w, r() * h); g.stroke(); } g.globalAlpha = 1; rim(0.5, 0.53, set.band); break;
      case 'brushed': for (let i = 0; i < 160; i++) { g.strokeStyle = shade(set.body, 0.12 * r()); g.globalAlpha = 0.5; g.beginPath(); const y = r() * 0.5 * h; g.moveTo(0, y); g.lineTo(w, y); g.stroke(); } g.globalAlpha = 1; rim(0.48, 0.54, set.band); break;
      case 'stars': for (let i = 0; i < 70; i++) { g.fillStyle = set.band; g.globalAlpha = 0.6 + r() * 0.4; const s = 1 + r() * 1.8; g.fillRect(r() * w, (0.5 + r() * 0.5) * h, s, s); } g.globalAlpha = 1; rim(0.5, 0.54, set.band); break;
      case 'prism': { const pg = g.createLinearGradient(0, 0, w, 0); ['#9FD4E6', '#D9C2EC', '#F2D7B8', '#BEE6CF', '#9FD4E6'].forEach((c, i) => pg.addColorStop(i / 4, c)); g.globalAlpha = 0.45; g.fillStyle = pg; g.fillRect(0, 0, w, h); g.globalAlpha = 1; for (let x = 0; x < w; x += 16) { g.strokeStyle = 'rgba(255,255,255,.35)'; g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 8, h); g.stroke(); } break; }
      case 'gold': rim(0.5, 0.57, set.band); rim(0.6, 0.615, shade(set.band, -0.15)); rim(0.42, 0.46, set.band); break;
      default: break;
    }
  });
}

// ---------- dishes ----------
const TYPES = Object.keys(DISHES);
const CAP = 44;

/**
 * All dishes on screen: one InstancedMesh per type for the glazed body, one for the coloured rim band, and the mug and
 * espresso handles. Views are plain objects { type, golden, x, y, z, rx, ry, rz, s, vis }.
 */
export class DishField {
  constructor(scene, setId, quality = 'high') {
    const THREE = T();
    this.scene = scene; this.views = []; this.meshes = [];
    this.tex = paintSet(SETS.find((s) => s.id === setId) || SETS[0]);
    this.matBody = new THREE.MeshStandardMaterial({ map: this.tex, roughness: 0.32, metalness: 0.05, side: THREE.DoubleSide });
    // the rim band hugs the body: a depth bias draws it on top instead of flickering with the glaze (z-fighting)
    this.matBand = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.3, metalness: 0.05, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -4 });
    // Physical clearcoat on desktop only; mobile uses MeshStandardMaterial to keep fragment cost low
    this.matCrystal = quality === 'high'
      ? new THREE.MeshPhysicalMaterial({ color: '#cfeaf2', roughness: 0.08, metalness: 0, transparent: true, opacity: 0.62, clearcoat: 1, clearcoatRoughness: 0.1, side: THREE.DoubleSide, forceSinglePass: true, depthWrite: false })
      : new THREE.MeshStandardMaterial({ color: '#cfeaf2', roughness: 0.08, metalness: 0.05, transparent: true, opacity: 0.62, side: THREE.DoubleSide, forceSinglePass: true, depthWrite: false });
    this.matGold = new THREE.MeshStandardMaterial({ color: '#D9A73A', roughness: 0.3, metalness: 0.75, side: THREE.DoubleSide });
    this.origMats = [this.matBody, this.matBand, this.matCrystal, this.matGold];
    this.by = {};
    for (const type of TYPES) {
      const { g, b, h } = dishGeometry(type);
      const bodyMat = type === 'crystal' ? this.matCrystal : type === 'gold' ? this.matGold : this.matBody;
      const body = new THREE.InstancedMesh(g, bodyMat, CAP), band = new THREE.InstancedMesh(b, this.matBand, CAP);
      body.castShadow = type !== 'crystal'; band.castShadow = false;
      const bandCol = new THREE.Color(type === 'gold' ? '#B8801A' : DISHES[type].col);
      for (let i = 0; i < CAP; i++) { band.setColorAt(i, bandCol); body.setColorAt(i, new THREE.Color(1, 1, 1)); }
      const parts = [body, band];
      let handle = null;
      if (h) { handle = new THREE.InstancedMesh(h, bodyMat, CAP); handle.castShadow = true; parts.push(handle); }
      for (const m of parts) { m.userData.dishType = type; m.count = 0; m.frustumCulled = false; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); scene.add(m); this.meshes.push(m); }
      this.by[type] = { body, band, handle, list: [], lastN: -1 };
    }
    this.dummy = new THREE.Object3D();
    this.white = new THREE.Color(1, 1, 1); this.goldTint = new THREE.Color('#FFC13B'); // saturated gold: reads as a 2.5x treasure at phone size
  }

  /** A new dish view (kept until release()). */
  add(type, golden) {
    const v = { type, golden: !!golden, x: 0, y: -5, z: 0, rx: 0, ry: 0, rz: 0, s: 1, sy: 1, vis: true };
    this.views.push(v); return v;
  }
  release(v) { const i = this.views.indexOf(v); if (i >= 0) this.views.splice(i, 1); }
  clear() { this.views.length = 0; }
  rackTilt(type) { return RACK_TILT[type] || 0; }

  /** Swaps the glaze texture to another dish set. */
  setSet(id) {
    const old = this.tex;
    this.tex = paintSet(SETS.find((s) => s.id === id) || SETS[0]);
    this.matBody.map = this.tex; this.matBody.needsUpdate = true;
    old.dispose();
  }

  /** Writes every visible view into its instanced meshes. */
  sync() {
    for (const t of TYPES) this.by[t].list.length = 0;
    for (const v of this.views) if (v.vis && v.s > 0.001) { const b = this.by[v.type]; if (b.list.length < CAP) b.list.push(v); }
    const d = this.dummy;
    for (const t of TYPES) {
      const b = this.by[t], n = b.list.length;
      for (let i = 0; i < n; i++) {
        const v = b.list[i];
        d.position.set(v.x, v.y, v.z); d.rotation.set(v.rx, v.ry, v.rz); d.scale.set(v.s, v.s * v.sy, v.s); d.updateMatrix();
        b.body.setMatrixAt(i, d.matrix); b.band.setMatrixAt(i, d.matrix); if (b.handle) b.handle.setMatrixAt(i, d.matrix);
        b.body.setColorAt(i, v.golden ? this.goldTint : this.white);
      }
      if (n > 0 || b.lastN > 0) {
        for (const m of [b.body, b.band, b.handle]) if (m) { m.count = n; m.instanceMatrix.needsUpdate = true; }
        if (b.body.instanceColor) b.body.instanceColor.needsUpdate = true;
      }
      b.lastN = n;
    }
  }

  /**
   * The front-most dish whose visible surface (body, rim band or handle) is under the ray, among views keep(v) accepts:
   * the tap area is the dish's whole drawn shape, and a dish in front always wins over one behind it.
   */
  pick(ray, keep) {
    const hits = this.hits || (this.hits = []);
    hits.length = 0;
    for (const t of TYPES) {
      const b = this.by[t];
      // body + handle cover the full pick silhouette; skipping rim band saves ~30% triangle raycast checks per tap
      for (const m of [b.body, b.handle]) if (m && m.count) { m.boundingSphere = null; m.boundingBox = null; ray.intersectObject(m, false, hits); }
    }
    hits.sort((a, c) => a.distance - c.distance);
    for (const h of hits) { const v = this.by[h.object.userData.dishType].list[h.instanceId]; if (v && keep(v)) return v; }
    return null;
  }

  dispose() {
    for (const m of this.meshes) { this.scene.remove(m); m.geometry.dispose(); m.dispose(); }
    const mats = new Set([...this.origMats, this.matBody, this.matBand, this.matCrystal, this.matGold]);
    for (const mat of mats) if (mat && mat.dispose) mat.dispose();
    this.tex.dispose();
  }
}

// ---------- the kitchen ----------
/**
 * One kitchen theme: static merged meshes (solid, steel, wall, floor), the glass cabinet doors (2 instanced meshes),
 * the cabinet glow panels, the upper tray, window light and props. Rebuilt on a kitchen switch.
 */
export class Kitchen {
  constructor(scene, kitchenId, quality) {
    const THREE = T();
    this.scene = scene; this.k = KITCHENS.find((x) => x.id === kitchenId) || KITCHENS[0];
    this.group = new THREE.Group(); scene.add(this.group);
    this.disp = [];
    const pal = this.k.pal, L = LAYOUT, n = this.k.types.length, { xs, w } = cabinetXs(n);
    this.cab = { xs, w, n };
    const grain = this.keep(canvasTex(128, 128, (g, W, H) => {
      const r = noise(11); g.fillStyle = '#ffffff'; g.fillRect(0, 0, W, H);
      for (let i = 0; i < 90; i++) { g.strokeStyle = `rgba(60,40,20,${0.03 + r() * 0.06})`; g.lineWidth = 1 + r() * 2; g.beginPath(); const y = r() * H; g.moveTo(0, y); g.bezierCurveTo(W * 0.3, y + (r() - 0.5) * 8, W * 0.6, y + (r() - 0.5) * 8, W, y + (r() - 0.5) * 6); g.stroke(); }
    }, [1, 1]));
    this.matSolid = this.keep(new THREE.MeshStandardMaterial({ vertexColors: true, map: grain, roughness: 0.62, metalness: 0.02 }));
    this.matSteel = this.keep(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.36, metalness: 0.55 }));

    // back wall with subway tiles
    const tile = this.keep(canvasTex(256, 256, (g, W, H) => {
      const r = noise(3); g.fillStyle = pal.grout; g.fillRect(0, 0, W, H);
      for (let row = 0; row < 8; row++) for (let c = -1; c < 5; c++) {
        const x = c * 64 + (row % 2) * 32 + 2, y = row * 32 + 2;
        g.fillStyle = shade(pal.wall, (r() - 0.5) * 0.06); g.fillRect(x, y, 60, 28);
        g.fillStyle = 'rgba(255,255,255,0.18)'; g.fillRect(x + 3, y + 3, 54, 5);
      }
    }, [5, 3]));
    const wall = new THREE.Mesh(this.keep(new THREE.PlaneGeometry(14, 7)), this.keep(new THREE.MeshStandardMaterial({ map: tile, roughness: 0.45 })));
    wall.position.set(0, 3.5, L.wallZ); wall.receiveShadow = true; this.group.add(wall);

    // floor planks
    const floorT = this.keep(canvasTex(256, 256, (g, W, H) => {
      const r = noise(5);
      for (let i = 0; i < 8; i++) { g.fillStyle = shade(pal.floor, (r() - 0.5) * 0.16); g.fillRect(0, i * 32, W, 32); g.fillStyle = 'rgba(0,0,0,0.18)'; g.fillRect(0, i * 32, W, 2); }
      for (let i = 0; i < 60; i++) { g.strokeStyle = 'rgba(40,25,15,0.12)'; g.beginPath(); const y = r() * H; g.moveTo(0, y); g.lineTo(W, y + (r() - 0.5) * 4); g.stroke(); }
    }, [3, 3]));
    const floor = new THREE.Mesh(this.keep(new THREE.PlaneGeometry(16, 12)), this.keep(new THREE.MeshStandardMaterial({ map: floorT, roughness: 0.7 })));
    floor.rotation.x = -Math.PI / 2; floor.position.set(0, 0, 2.5); floor.receiveShadow = true; this.group.add(floor);

    // solid parts: counter run, base cabinets, wall cabinets, island, tray, props
    const S = [], cabCol = pal.cab, trimDark = shade(pal.trim, -0.25);
    S.push(box(-7, 7, 0, 1.52, L.wallZ, -1.25, shade(cabCol, -0.05)));
    S.push(box(-7, 7, 1.52, L.counterY, L.wallZ, -1.15, pal.counter));
    for (let x = -6; x <= 6; x += 1.5) S.push(box(x - 0.66, x + 0.66, 0.18, 1.4, -1.25, -1.2, shade(cabCol, 0.06)), box(x - 0.18, x + 0.18, 1.2, 1.24, -1.2, -1.15, trimDark));
    S.push(box(-7, 7, 0, 0.16, L.wallZ, -1.18, shade(cabCol, -0.3)));
    S.push(box(-7, 7, 4.05, 4.25, L.wallZ, -1.65, shade(cabCol, -0.08)));
    for (let i = 0; i < n; i++) {
      const x = xs[i], col = DISHES[this.k.types[i]].col, hw = w / 2;
      S.push(box(x - hw, x + hw, L.cabBottom - 0.06, L.cabBottom + 0.02, L.wallZ, L.cabFront, cabCol));
      S.push(box(x - hw, x + hw, L.cabTop - 0.02, L.cabTop + 0.06, L.wallZ, L.cabFront, cabCol));
      S.push(box(x - hw, x - hw + 0.08, L.cabBottom, L.cabTop, L.wallZ, L.cabFront, cabCol));
      S.push(box(x + hw - 0.08, x + hw, L.cabBottom, L.cabTop, L.wallZ, L.cabFront, cabCol));
      // tinted interior (back + side walls) in a deep shade of the cabinet's dish colour, so each cabinet reads as a
      // lit volume with depth behind the glass instead of an empty outline
      const inner = mix(col, cabCol, 0.45);
      S.push(box(x - hw + 0.1, x + hw - 0.1, L.cabBottom, L.cabTop, L.wallZ, L.wallZ + 0.04, shade(inner, -0.18))); // ends tucked into the side walls
      S.push(box(x - hw + 0.08, x - hw + 0.11, L.cabBottom, L.cabTop, L.wallZ, L.cabFront - 0.05, shade(inner, -0.3)), box(x + hw - 0.11, x + hw - 0.08, L.cabBottom, L.cabTop, L.wallZ, L.cabFront - 0.05, shade(inner, -0.3)));
      S.push(box(x - hw + 0.11, x + hw - 0.11, 3.12, 3.16, L.wallZ, L.cabFront - 0.05, shade(inner, -0.05)));
      S.push(box(x - hw + 0.11, x + hw - 0.11, L.cabBottom + 0.02, L.cabBottom + 0.035, L.wallZ, L.cabFront - 0.05, shade(inner, -0.12)));
      S.push(box(x - hw + 0.11, x + hw - 0.11, L.cabTop - 0.035, L.cabTop - 0.02, L.wallZ, L.cabFront - 0.05, shade(inner, -0.35)));
      // crown moulding and a base trim, slightly wider than the box, in the room's trim colour
      S.push(box(x - hw - 0.05, x + hw + 0.05, L.cabTop + 0.06, L.cabTop + 0.15, L.wallZ, L.cabFront + 0.06, trimDark));
      S.push(box(x - hw - 0.02, x + hw + 0.02, L.cabTop + 0.15, L.cabTop + 0.19, L.wallZ, L.cabFront + 0.02, shade(cabCol, 0.1)));

      S.push(box(x - hw, x + hw, L.cabBottom - 0.16, L.cabBottom - 0.06, L.cabFront - 0.02, L.cabFront + 0.02, col));
    }
    // island with the dishwasher opening
    const iL = -2.95, iR = 2.95, oL = -2.55, oR = 2.55, oB = 0.25, oT = 1.38;
    S.push(box(iL, iR, L.islandTop - 0.14, L.islandTop, L.islandBack - 0.06, L.islandFront + 0.08, pal.counter));
    S.push(box(iL, oL, 0, L.islandTop - 0.14, L.islandBack, L.islandFront, cabCol), box(oR, iR, 0, L.islandTop - 0.14, L.islandBack, L.islandFront, cabCol));
    // the panels above and below the opening tuck 1 cm into the side columns and 3 mm behind their faces: no two faces
    // share a plane, so nothing flickers where they meet (z-fighting)
    const eL = oL - 0.01, eR = oR + 0.01, eB = L.islandBack + 0.003, eF = L.islandFront - 0.003;
    S.push(box(eL, eR, oT, L.islandTop - 0.14, eB, eF, cabCol), box(eL, eR, 0, oB, eB, eF, shade(cabCol, -0.25)));
    // stack tray: walnut pedestal + linen pad
    const tr = L.stack;
    S.push([new THREE.CylinderGeometry(0.62, 0.7, 0.12, 28), M(tr.x, L.islandTop + 0.06, tr.z), '#7A5234']);
    S.push([new THREE.CylinderGeometry(0.85, 0.85, 0.07, 32), M(tr.x, L.islandTop + 0.155, tr.z), '#8A5C3A']);
    S.push([new THREE.CylinderGeometry(0.74, 0.74, 0.02, 32), M(tr.x, L.islandTop + 0.2, tr.z), '#E9DFCC']);
    // props: herb pot and soap bottle on the island, basil and board on the counter
    const prop = (x, z, y0) => {
      S.push([new THREE.CylinderGeometry(0.22, 0.17, 0.3, 16), M(x, y0 + 0.15, z), pal.accent]); // top 2.5 cm under the rim's top
      S.push([new THREE.CylinderGeometry(0.23, 0.23, 0.05, 16), M(x, y0 + 0.3, z), shade(pal.accent, -0.2)]);
      const r = noise(Math.round(x * 100 + 999));
      for (let i = 0; i < 9; i++) { const a = i * 0.7, rr = 0.06 + r() * 0.12; S.push([new THREE.IcosahedronGeometry(0.09 + r() * 0.05, 0), M(x + Math.cos(a) * rr, y0 + 0.42 + r() * 0.2, z + Math.sin(a) * rr, r(), r(), r(), 1, 0.7, 1), shade('#4E9A4A', (r() - 0.5) * 0.3)]); }
    };
    prop(-2.45, 0.75, L.islandTop); prop(-3.9, -1.9, L.counterY);
    S.push([new THREE.CylinderGeometry(0.11, 0.13, 0.42, 12), M(2.45, L.islandTop + 0.21, 0.7), '#6FC1B3'], [new THREE.CylinderGeometry(0.035, 0.035, 0.12, 8), M(2.45, L.islandTop + 0.48, 0.7), '#F2EEE6']);
    S.push(box(2.0, 2.3, L.islandTop, L.islandTop + 0.1, 0.95, 1.3, '#F0C94A'), box(2.0, 2.3, L.islandTop + 0.1, L.islandTop + 0.13, 0.95, 1.3, '#3E8E5A'));
    S.push(box(3.3, 4.4, L.counterY, L.counterY + 0.06, -2.3, -1.6, shade(pal.wood, 0.1)));
    // open wall shelf above the cabinets: a tall phone sees this wall, so it carries jars, a teapot, a plate stack,
    // trailing herbs and a clock instead of bare tiles
    const shY = 5.05, sz0 = L.wallZ, sz1 = L.wallZ + 0.42, wood = shade(pal.wood, 0.05);
    S.push(box(-3.4, 3.4, shY - 0.07, shY, sz0, sz1, wood), box(-3.4, 3.4, shY - 0.1, shY - 0.07, sz1 - 0.04, sz1, shade(pal.wood, -0.15)));
    for (const bx of [-2.9, 0, 2.9]) S.push(box(bx - 0.05, bx + 0.05, shY - 0.42, shY - 0.07, sz0, sz0 + 0.3, shade(pal.wood, -0.2)));
    const sm = (sz0 + sz1) / 2;
    const jar = (x, h, r, col, lid) => {
      S.push([new THREE.CylinderGeometry(r, r, h, 14), M(x, shY + h / 2, sm), col]);
      S.push([new THREE.CylinderGeometry(r * 1.04, r * 1.04, 0.06, 14), M(x, shY + h + 0.03, sm), lid]);
      S.push([new THREE.SphereGeometry(r * 0.35, 10, 6), M(x, shY + h + 0.08, sm, 0, 0, 0, 1, 0.6, 1), lid]);
    };
    jar(-2.55, 0.42, 0.15, '#E8D8B8', '#B0703F'); jar(-2.15, 0.32, 0.13, '#D9B98A', '#B0703F'); jar(-1.8, 0.5, 0.12, '#CFE3DA', '#6B8F82');
    for (let i = 0; i < 5; i++) S.push([new THREE.CylinderGeometry(0.3, 0.24, 0.035, 22), M(-0.9, shY + 0.02 + i * 0.045, sm), i % 2 ? '#F4EFE6' : shade(pal.accent, 0.25)]);
    S.push([new THREE.SphereGeometry(0.24, 18, 12), M(0.35, shY + 0.22, sm, 0, 0, 0, 1, 0.85, 1), pal.accent]);
    S.push([new THREE.CylinderGeometry(0.03, 0.05, 0.26, 8), M(0.62, shY + 0.24, sm, 0, 0, -0.9), pal.accent]);
    S.push([new THREE.TorusGeometry(0.11, 0.025, 6, 12, Math.PI), M(0.12, shY + 0.26, sm, 0, 0, Math.PI / 2), shade(pal.accent, -0.2)]);
    S.push([new THREE.SphereGeometry(0.06, 8, 6), M(0.35, shY + 0.43, sm), shade(pal.accent, -0.2)]);
    // herb pot whose leaves trail over the shelf edge
    S.push([new THREE.CylinderGeometry(0.2, 0.15, 0.3, 14), M(1.45, shY + 0.15, sm), '#C9784E']);
    const rh = noise(4242);
    for (let i = 0; i < 16; i++) { const a = i * 0.55, rr = 0.05 + rh() * 0.16, dn = i > 9 ? (i - 9) * 0.09 : 0; S.push([new THREE.IcosahedronGeometry(0.08 + rh() * 0.04, 0), M(1.45 + Math.cos(a) * rr, shY + 0.36 + rh() * 0.14 - dn, sm + Math.sin(a) * rr + (dn ? 0.2 : 0), rh(), rh(), rh(), 1, 0.7, 1), shade('#4E9A4A', (rh() - 0.5) * 0.3)]); }
    jar(2.2, 0.36, 0.16, '#F0E2C8', '#7A9A6A'); jar(2.62, 0.26, 0.12, '#E6C9A6', '#7A9A6A');
    // wall clock above the shelf
    S.push([new THREE.CylinderGeometry(0.42, 0.42, 0.08, 28), M(0, 6.0, L.wallZ + 0.05, Math.PI / 2), shade(pal.wood, -0.1)]);
    S.push([new THREE.CylinderGeometry(0.35, 0.35, 0.02, 28), M(0, 6.0, L.wallZ + 0.1, Math.PI / 2), '#FBF5EA']);
    S.push(box(-0.015, 0.015, 6.0, 6.22, L.wallZ + 0.11, L.wallZ + 0.12, '#3B2A1E'), [new THREE.BoxGeometry(0.03, 0.16, 0.01), M(0.07, 5.95, L.wallZ + 0.115, 0, 0, 2.2), '#3B2A1E']);
    // window frame on the left wall
    S.push(box(-4.95, -3.25, 2.2, 2.28, L.wallZ + 0.02, L.wallZ + 0.12, '#F3EDE3'), box(-4.95, -3.25, 4.12, 4.2, L.wallZ + 0.02, L.wallZ + 0.12, '#F3EDE3'));
    S.push(box(-4.95, -4.87, 2.2, 4.2, L.wallZ + 0.02, L.wallZ + 0.12, '#F3EDE3'), box(-3.33, -3.25, 2.2, 4.2, L.wallZ + 0.02, L.wallZ + 0.12, '#F3EDE3'), box(-4.13, -4.07, 2.2, 4.2, L.wallZ + 0.02, L.wallZ + 0.1, '#F3EDE3'));
    const solid = new THREE.Mesh(this.keep(merge(S)), this.matSolid); solid.receiveShadow = true; solid.castShadow = true; this.group.add(solid);

    // steel: dishwasher tub, open door, lower rack wires, upper tray rails
    const St = [], steel = '#B9C0C6', dark = '#5D666E';
    St.push(box(oL, oR, oB, oT - 0.01, L.islandBack + 0.02, L.islandBack + 0.08, dark), box(oL, oL + 0.06, oB, oT, L.islandBack, L.islandFront, '#7C858C'), box(oR - 0.06, oR, oB, oT, L.islandBack, L.islandFront, '#7C858C'));
    // floor and ceiling strips run between the side walls, never over them (shared front faces flicker)
    St.push(box(oL + 0.06, oR - 0.06, oB, oB + 0.04, L.islandBack, L.islandFront, '#6C757C'), box(oL + 0.06, oR - 0.06, oT - 0.04, oT, L.islandBack, L.islandFront, '#6C757C'));
    const D = L.door;
    // the door's front lip runs a little below the floor (never on its plane: a shared plane flickers on phone GPUs) and
    // the handle sits on the lip's face, clear of the floor
    St.push(box(-2.6, 2.6, D.y - 0.12, D.y, D.z0, D.z1, steel), box(-2.6, 2.6, D.y - 0.32, D.y - 0.12, D.z1 - 0.12, D.z1, '#A3ABB2'));
    St.push(box(-1.0, 1.0, D.y - 0.25, D.y - 0.19, D.z1 - 0.06, D.z1 + 0.03, '#D8DDE2'));
    // the front rail sits a little further out and lower than the back one, so the front row of dishes shows whole
    // above it instead of reading as cut by the tray edge (owner, 4 Dec)
    const rk = L.rack, rx0 = -2.45, rx1 = 2.45, rz0 = rk.z0 - 0.42, rz1 = rk.z0 + 2 * rk.dz + RACK_FRONT;
    St.push(box(rx0, rx1, D.y + 0.04, D.y + 0.32, rz0 - 0.025, rz0 + 0.025, '#D4D9DE'), box(rx0, rx1, D.y + 0.04, D.y + 0.18, rz1 - 0.025, rz1 + 0.025, '#D4D9DE'));
    for (const x of [rx0, rx1]) St.push(box(x - 0.025, x + 0.025, D.y + 0.04, D.y + 0.32, rz0, rz1, '#D4D9DE'));
    for (let i = 0; i <= 8; i++) { const x = rx0 + (rx1 - rx0) * i / 8; St.push(box(x - 0.012, x + 0.012, D.y + 0.03, D.y + 0.06, rz0, rz1, '#C9CED3')); }
    for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) {
      const x = (c - 1.5) * rk.dx, z = rk.z0 + r * rk.dz;
      for (const s of [-1, 1]) St.push([new THREE.CylinderGeometry(0.014, 0.014, 0.26, 5), M(x + s * 0.34, D.y + 0.16, z - 0.3, 0.25, 0, 0), '#E1E5E9']);
    }
    for (const x of [oL + 0.12, oR - 0.12]) St.push(box(x - 0.04, x + 0.04, 0.88, 0.94, L.islandBack, L.islandFront, '#9AA2A9'));
    const steelM = new THREE.Mesh(this.keep(merge(St)), this.matSteel); steelM.receiveShadow = true; this.group.add(steelM);

    // tub glow (warm steam light inside the open dishwasher)
    const glowT = this.keep(canvasTex(64, 64, (g, W, H) => { const gr = g.createRadialGradient(W / 2, H / 2, 2, W / 2, H / 2, W / 2); gr.addColorStop(0, 'rgba(255,236,200,0.9)'); gr.addColorStop(1, 'rgba(255,236,200,0)'); g.fillStyle = gr; g.fillRect(0, 0, W, H); }));
    this.glowTex = glowT;
    const tubGlow = new THREE.Mesh(this.keep(new THREE.PlaneGeometry(4.6, 1.2)), this.keep(new THREE.MeshBasicMaterial({ map: glowT, transparent: true, opacity: 0.35, depthWrite: false })));
    tubGlow.position.set(0, 0.85, L.islandBack + 0.12); this.group.add(tubGlow);

    // upper pull-out tray (kitchens 2-4)
    this.tray = null;
    if (this.k.upper) {
      const U = [], u = L.upper;
      U.push(box(-2.3, 2.3, u.y - 0.05, u.y - 0.02, -0.5, 0.5, '#D4D9DE'));
      U.push(box(-2.3, 2.3, u.y - 0.05, u.y + 0.16, -0.52, -0.48, '#DDE1E5'), box(-2.3, 2.3, u.y - 0.05, u.y + 0.06, 0.48, 0.52, '#DDE1E5')); // low front rail: the front dishes show whole
      for (const x of [-2.3, 2.3]) U.push(box(x - 0.02, x + 0.02, u.y - 0.05, u.y + 0.16, -0.5, 0.5, '#DDE1E5'));
      for (let i = 0; i <= 10; i++) { const x = -2.3 + 4.6 * i / 10; U.push(box(x - 0.01, x + 0.01, u.y - 0.06, u.y - 0.03, -0.49, 0.49, '#C9CED3')); }
      U.push(box(-0.5, 0.5, u.y + 0.02, u.y + 0.1, 0.52, 0.6, '#F2B544'));
      const tray = new THREE.Mesh(this.keep(merge(U)), this.matSteel); tray.castShadow = true;
      tray.position.z = u.zClosed; this.group.add(tray); this.tray = tray;
    }

    // glass doors: frame + pane as two instanced meshes, one per cabinet
    const dw = w - 0.12, dh = L.cabTop - L.cabBottom - 0.04;
    const fr = 0.13; // a sturdier door frame with a centre muntin and a bevel strip, so it reads as joinery
    const F = [box(0, dw, 0, fr, -0.03, 0.03, '#ffffff'), box(0, dw, dh - fr, dh, -0.03, 0.03, '#ffffff'), box(0, fr, 0, dh, -0.03, 0.03, '#ffffff'), box(dw - fr, dw, 0, dh, -0.03, 0.03, '#ffffff'),
      box(dw / 2 - 0.025, dw / 2 + 0.025, fr, dh - fr, -0.02, 0.02, '#ffffff'),
      box(fr, dw - fr, fr, fr + 0.025, 0.02, 0.04, '#e9e9e9'), box(fr, dw - fr, dh - fr - 0.025, dh - fr, 0.02, 0.04, '#e9e9e9'),
      box(dw - 0.3, dw - 0.21, dh / 2 - 0.2, dh / 2 + 0.2, 0.03, 0.08, '#F2D27A')];
    this.doorFrame = new THREE.InstancedMesh(this.keep(merge(F)), this.keep(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.45, metalness: 0.1 })), n);
    const pane = new THREE.PlaneGeometry(dw - 0.26, dh - 0.26); pane.translate(dw / 2, dh / 2, 0);
    const glassMat = quality === 'high'
      ? new THREE.MeshPhysicalMaterial({ color: '#dff1f5', roughness: 0.05, metalness: 0, transparent: true, opacity: 0.22, clearcoat: 1, side: THREE.DoubleSide, forceSinglePass: true, depthWrite: false })
      : new THREE.MeshStandardMaterial({ color: '#dff1f5', roughness: 0.08, metalness: 0.05, transparent: true, opacity: 0.22, side: THREE.DoubleSide, forceSinglePass: true, depthWrite: false });
    this.doorGlass = new THREE.InstancedMesh(this.keep(pane), this.keep(glassMat), n); // one pass for the thin pane
    this.doorFrame.castShadow = true;
    this.doors = [];
    for (let i = 0; i < n; i++) {
      const right = n === 3 ? i === 2 : i >= 2, hx = right ? xs[i] + w / 2 - 0.06 : xs[i] - w / 2 + 0.06;
      this.doors.push({ x: hx, right, open: 0.06, target: 0.06, sway: Math.random() * 6 });
      this.doorFrame.setColorAt(i, new THREE.Color(DISHES[this.k.types[i]].col).lerp(new THREE.Color(pal.cab), 0.25));
    }
    this.group.add(this.doorFrame, this.doorGlass);

    // cabinet glow panels behind the glass (brighten when the matching stack is held)
    this.glow = new THREE.InstancedMesh(this.keep(new THREE.PlaneGeometry(w - 0.3, dh - 0.3)), this.keep(new THREE.MeshBasicMaterial({ map: glowT, transparent: true, depthWrite: false, opacity: 0.9 })), n);
    this.glowK = new Float32Array(n);
    this.group.add(this.glow);

    // window light: sky pane + a soft sun shaft
    const sky = this.keep(canvasTex(64, 128, (g, W, H) => { const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#9FCDEB'); gr.addColorStop(0.7, '#D6ECF5'); gr.addColorStop(1, '#BFD9A8'); g.fillStyle = gr; g.fillRect(0, 0, W, H); }));
    const win = new THREE.Mesh(this.keep(new THREE.PlaneGeometry(1.6, 1.84)), this.keep(new THREE.MeshBasicMaterial({ map: sky })));
    win.position.set(-4.1, 3.2, L.wallZ + 0.03); this.group.add(win);
    const shaftT = this.keep(canvasTex(64, 256, (g, W, H) => { const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, 'rgba(255,240,210,0.55)'); gr.addColorStop(1, 'rgba(255,240,210,0)'); g.fillStyle = gr; g.fillRect(0, 0, W, H); const gx = g.createLinearGradient(0, 0, W, 0); gx.addColorStop(0, 'rgba(0,0,0,1)'); gx.addColorStop(0.5, 'rgba(0,0,0,0)'); gx.addColorStop(1, 'rgba(0,0,0,1)'); g.globalCompositeOperation = 'destination-out'; g.fillStyle = gx; g.fillRect(0, 0, W, H); }));
    this.shaft = new THREE.Mesh(this.keep(new THREE.PlaneGeometry(1.7, 6.5)), this.keep(new THREE.MeshBasicMaterial({ map: shaftT, transparent: true, opacity: 0.32, depthWrite: false, blending: THREE.AdditiveBlending })));
    this.shaft.position.set(-2.9, 2.3, -0.3); this.shaft.rotation.set(-0.5, 0.35, 0.62); this.group.add(this.shaft);
    this.shaft.visible = quality !== 'low'; // a weak GPU pays for every blended pixel: the light shaft is the one blend it can skip unseen

    this.dummy = new THREE.Object3D(); this.col = new THREE.Color(); this.t = 0;
    this.trayK = 0; this.trayTarget = 0;
    // Static glow panel transforms uploaded once (never move); static kitchen meshes freeze matrices
    for (let i = 0; i < n; i++) {
      this.dummy.position.set(xs[i], L.cabBottom + 0.02 + dh / 2, L.wallZ + 0.07);
      this.dummy.rotation.set(0, 0, 0);
      this.dummy.scale.set(1, 1, 1);
      this.dummy.updateMatrix();
      this.glow.setMatrixAt(i, this.dummy.matrix);
    }
    this.glow.instanceMatrix.needsUpdate = true;
    for (const o of [wall, floor, solid, steelM, win, tubGlow, this.shaft]) {
      o.updateMatrix();
      o.matrixAutoUpdate = false;
    }
    this.update(0);
  }

  keep(x) { this.disp.push(x); return x; }

  /** Opens cabinet i toward `target` (0..1 of a 72 degree swing). */
  setDoor(i, target) { if (this.doors[i]) this.doors[i].target = target; }
  setGlow(i, k) { if (i >= 0 && i < this.glowK.length) this.glowK[i] = k; }

  /** World points of cabinet i's front (for hit tests and labels). */
  cabinetRect(i) {
    const L = LAYOUT, x = this.cab.xs[i], hw = this.cab.w / 2;
    return { x0: x - hw, x1: x + hw, y0: L.cabBottom - 0.16, y1: L.cabTop, z: L.cabFront, cx: x };
  }

  update(dt) {
    const L = LAYOUT, d = this.dummy, dh = L.cabTop - L.cabBottom - 0.04;
    this.t += dt;
    let glowDirty = dt === 0;
    this.doors.forEach((o, i) => {
      o.open += (o.target - o.open) * Math.min(1, dt * 9);
      const sway = 0.025 * Math.sin(this.t * 1.3 + o.sway) * (o.target < 0.2 ? 1 : 0.3);
      const ang = (o.open + sway) * 1.2566; // 72 degrees
      d.position.set(o.x, L.cabBottom + 0.02, L.cabFront + 0.04);
      d.rotation.set(0, o.right ? Math.PI + ang : -ang, 0); d.scale.set(1, 1, 1); d.updateMatrix();
      this.doorFrame.setMatrixAt(i, d.matrix); this.doorGlass.setMatrixAt(i, d.matrix);
      const gk = this.glowK[i];
      if (gk > 0 || dt === 0 || (this._lastGlowK && this._lastGlowK[i] !== gk)) {
        const g = 0.22 + 0.78 * gk * (0.8 + 0.2 * Math.sin(this.t * 6));
        this.col.setRGB(g, g * 0.92, g * 0.75); this.glow.setColorAt(i, this.col);
        glowDirty = true;
      }
    });
    if (!this._lastGlowK) this._lastGlowK = new Float32Array(this.glowK.length);
    this._lastGlowK.set(this.glowK);
    this.doorFrame.instanceMatrix.needsUpdate = true; this.doorGlass.instanceMatrix.needsUpdate = true;
    if (glowDirty && this.glow.instanceColor) this.glow.instanceColor.needsUpdate = true;
    if (this.tray) {
      this.trayK += (this.trayTarget - this.trayK) * Math.min(1, dt * 12);
      this.tray.position.z = L.upper.zClosed + (L.upper.zOpen - L.upper.zClosed) * this.trayK;
      this.tray.position.y = L.upper.lift * this.trayK;
    }
    if (this.shaft.visible) this.shaft.material.opacity = 0.26 + 0.05 * Math.sin(this.t * 0.7);
  }

  dispose() {
    this.scene.remove(this.group);
    for (const x of this.disp) x.dispose();
    this.doorFrame.dispose(); this.doorGlass.dispose(); this.glow.dispose();
  }
}

export { SLOTS };
