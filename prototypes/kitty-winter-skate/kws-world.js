// Procedural 3D winter skate park: sky, snow ground with the sunk bowl and channel, three zones of ramps, rails and
// landmarks merged into a few vertex-coloured meshes (built from the same layout the physics reads), instanced
// pines, coins, bags and gates, the snow globe, ice crane, waterfall, aurora ring, soccer ball and 4 ghost skaters.
// THREE is read from window only inside functions.

import { BAGS, COCOA, GATES, LETTERS, RAILS, RING, SOCCER, SURFACES, TURBO_PADS, UNLOCK_PADS, VAULT_POS, coinSpots } from './kws-config.js';
import { blocked, makeWorld, pushOut, railPoint, rampProfile, sampleGround } from './kws-physics.js';
import { addStylizedSurface } from './render-preset.js';

const PAL = {
  snow: '#fffaf7', snow2: '#fcecf2', teal: '#147c9c', teal2: '#1fa3c4', coral: '#ff6b57', coral2: '#ff8f6b', gold: '#ffca28', navy: '#3a2a6e',
  ice: '#9ff2e4', roof: '#e0525a', wall: '#f6e7d2', chalet: '#9a5b34', wood: '#7a4526', window: '#ffd36b', pine: '#1f7a5c', pine2: '#2f9a72',
  trunk: '#6b3f22', vault: '#7a5cf0', white: '#f4fbff', red: '#e8323c', metal: '#9fb3c8', green: '#2fc48a', pink: '#ff7eb3', violet: '#8a5cf0', hp: '#9c8cff'
};
const RAIL_COLS = { candy: ['#e8323c', '#fff7f2'], gold: ['#ffca28', '#ff8f3a'], ice: ['#5fd8ff', '#e6fbff'], rainbow: ['#ff5f8f', '#ffca28', '#2fe0a0', '#4fb8ff', '#a77bff'] };

/** Accumulates triangles with normals and vertex colours, then makes one BufferGeometry. */
class Mesher {
  constructor() { this.p = []; this.n = []; this.c = []; }
  tri(a, b, c, col) {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
    for (const v of [a, b, c]) { this.p.push(v[0], v[1], v[2]); this.n.push(nx, ny, nz); this.c.push(col.r, col.g, col.b); }
  }
  quad(a, b, c, d, col) { this.tri(a, b, c, col); this.tri(a, c, d, col); }
  /** Adds a THREE geometry with a matrix and a colour (or a function (x,y,z,nx,ny,nz) -> Color), then frees it. */
  geo(g, m, col) { this.put(g, m, col); g.dispose(); }
  /**
   * Adds a geometry (indexed or not) moved by `m`, reading its arrays directly: no non-indexed copy and no transformed
   * copy per call (the world build runs before the first picture, so it is boot time on slow phones). `g` is untouched,
   * so one shape can be reused many times.
   */
  put(g, m, col) {
    const T = window.THREE, pa = g.attributes.position.array, na = g.attributes.normal.array, ia = g.index ? g.index.array : null;
    const nm = this._nm || (this._nm = new T.Matrix3());
    if (m) nm.getNormalMatrix(m);
    // the matrix maths inlined (Vector3.applyMatrix4 / applyMatrix3 + normalize): this runs for every vertex of the park
    const e = m ? m.elements : null, q = nm.elements, P = this.p, Nn = this.n, Cc = this.c;
    const fn = typeof col === 'function', cnt = ia ? ia.length : pa.length / 3;
    for (let k = 0; k < cnt; k++) {
      const i = (ia ? ia[k] : k) * 3;
      let x = pa[i], y = pa[i + 1], z = pa[i + 2], nx = na[i], ny = na[i + 1], nz = na[i + 2];
      if (e) {
        const w = 1 / (e[3] * x + e[7] * y + e[11] * z + e[15]);
        const X = (e[0] * x + e[4] * y + e[8] * z + e[12]) * w, Y = (e[1] * x + e[5] * y + e[9] * z + e[13]) * w, Z = (e[2] * x + e[6] * y + e[10] * z + e[14]) * w;
        x = X; y = Y; z = Z;
        const a = q[0] * nx + q[3] * ny + q[6] * nz, b = q[1] * nx + q[4] * ny + q[7] * nz, c = q[2] * nx + q[5] * ny + q[8] * nz, l = Math.sqrt(a * a + b * b + c * c) || 1;
        nx = a / l; ny = b / l; nz = c / l;
      }
      P.push(x, y, z); Nn.push(nx, ny, nz);
      const c = fn ? col(x, y, z, nx, ny, nz) : col; Cc.push(c.r, c.g, c.b);
    }
  }
  build() {
    const T = window.THREE, g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(this.n, 3)); g.setAttribute('color', new T.Float32BufferAttribute(this.c, 3));
    g.computeBoundingSphere();
    return g;
  }
}

const C = (h) => new window.THREE.Color(h);
const SEA_COLOR = '#46c7c2'; // unlit (MeshBasicMaterial): the far sea needs no lighting
const M = (x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) => {
  const T = window.THREE; return new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz)), new T.Vector3(sx, sy, sz));
};
const hash = (x, z) => { const s = Math.sin(x * 12.9898 + z * 78.233) * 43758.5453; return s - Math.floor(s); };

// ---- surface meshes from the physics layout
function rampMesh(ms, s) {
  const steps = s.prof === 'lin' ? 2 : 18, dx = (s.x1 - s.x0), dz = (s.z1 - s.z0), L = Math.hypot(dx, dz), ux = dx / L, uz = dz / L, px = -uz, pz = ux, hw = s.w / 2;
  const top = C(PAL[s.col] || PAL.teal), side = s.col === 'hp' ? C('#5d86d8') : top.clone().multiplyScalar(0.72), cope = C(PAL.navy), pr = [0, 0];
  const at = (t, lat, y) => [s.x0 + ux * L * t + px * lat, y, s.z0 + uz * L * t + pz * lat];
  const hs = []; for (let i = 0; i <= steps; i++) { rampProfile(s, i / steps, pr); hs.push(pr[0]); }
  const ice = s.col === 'hp', hiMax = Math.max(hs[0], hs[steps]) || 1, edge = C('#eef7ff'), lip = ice ? 0.14 : 0;
  for (let i = 0; i < steps; i++) {
    const t0 = i / steps, t1 = (i + 1) / steps, h0 = hs[i], h1 = hs[i + 1];
    // ice halfpipes: a glassy gradient that brightens up the wall, with frosted edge bands on both sides
    // deep violet at the foot (with contact shade) climbing to frosted white at the lip, so the curve reads from the chase cam
    const hk = Math.max(h0, h1) / hiMax, ao = Math.min(1, Math.min(h0, h1) / 0.6);
    const stripe = ice ? C('#5b45c8').lerp(C('#a294ff'), Math.min(1, hk * 1.8)).lerp(C('#f2f8ff'), Math.max(0, hk - 0.4) / 0.6).multiplyScalar(0.72 + 0.28 * ao) : (i % 6 < 3) ? top : top.clone().lerp(C('#ffffff'), 0.12);
    ms.quad(at(t0, -hw + lip, h0), at(t0, hw - lip, h0), at(t1, hw - lip, h1), at(t1, -hw + lip, h1), stripe);
    if (ice) { ms.quad(at(t0, hw - lip, h0), at(t0, hw, h0 + 0.02), at(t1, hw, h1 + 0.02), at(t1, hw - lip, h1), edge); ms.quad(at(t0, -hw, h0 + 0.02), at(t0, -hw + lip, h0), at(t1, -hw + lip, h1), at(t1, -hw, h1 + 0.02), edge); }
    ms.quad(at(t0, hw, 0), at(t1, hw, 0), at(t1, hw, h1), at(t0, hw, h0), side);
    ms.quad(at(t1, -hw, 0), at(t0, -hw, 0), at(t0, -hw, h0), at(t1, -hw, h1), side);
  }
  if (ice) {
    // ambient occlusion on the snow where the wall meets the floor: two soft lilac bands in front of the low end
    const lo = hs[0] <= hs[steps] ? 0 : 1, dir = lo ? 1 : -1;
    [[0, 0.35, '#d9c4ec'], [0.35, 0.8, '#eddcf0']].forEach(([a, b, c]) => {
      const t0 = lo + dir * a / L, t1 = lo + dir * b / L;
      if (lo) ms.quad(at(t0, -hw, 0.012), at(t0, hw, 0.012), at(t1, hw, 0.012), at(t1, -hw, 0.012), C(c));
      else ms.quad(at(t1, -hw, 0.012), at(t1, hw, 0.012), at(t0, hw, 0.012), at(t0, -hw, 0.012), C(c));
    });
  }
  const dark = side.clone().multiplyScalar(0.82);
  // back wall in plank bands so tall ramps don't read as one flat slab
  const back = (t, h, flip) => {
    if (h < 0.05) return;
    const n = Math.max(1, Math.round(h / 0.7));
    for (let k = 0; k < n; k++) {
      const y0 = h * k / n, y1 = h * (k + 1) / n, a = at(t, -hw, y0), b = at(t, hw, y0), c = at(t, hw, y1), d = at(t, -hw, y1), col = k % 2 ? dark : side;
      if (flip) ms.quad(b, a, d, c, col); else ms.quad(a, b, c, d, col);
    }
  };
  back(1, hs[steps], true); back(0, hs[0], false);
  // coping pipe along the high edge
  const T = window.THREE, hi = hs[steps] >= hs[0] ? 1 : 0, hh = Math.max(hs[0], hs[steps]);
  if (s.noCope) { /* a spine: its twin ramp carries the one coping on the shared ridge */ } else if (hh > 0.8 && ice) {
    // rounded steel coping with a bright top highlight
    const e = at(hi, 0, hh), ry = Math.atan2(ux, uz);
    ms.put(shape(T.CylinderGeometry, 0.22, 0.22, s.w + 0.1, 18), M(e[0], e[1] + 0.06, e[2], 0, ry, Math.PI / 2), (x, y, z, nx, ny) => (ny > 0.55 ? C('#ffffff') : ny > -0.2 ? C('#ffe3cc') : C('#7d6bb8')));
    // warm rim light along the coping: the last band of riding surface under the lip glows (glow material, reads at distance)
    const ia = hi ? steps - 1 : 1, ta = ia / steps, tb = hi ? 1 : 0, ha = hs[ia], io = hi ? -1 : 1;
    const off = (p) => [p[0] + ux * io * 0.025, p[1] + 0.012, p[2] + uz * io * 0.025];
    const q = [off(at(ta, -hw + lip, ha)), off(at(ta, hw - lip, ha)), off(at(tb, hw - lip, hh)), off(at(tb, -hw + lip, hh))];
    (ms.rim || (ms.rim = [])).push(hi ? q : [q[1], q[0], q[3], q[2]]);
  } else if (hh > 0.8) { const e = at(hi, 0, hh); ms.put(shape(T.CylinderGeometry, 0.09, 0.09, s.w, 8), M(e[0], e[1], e[2], 0, Math.atan2(ux, uz), Math.PI / 2), cope); }
}

function boxMesh(ms, x0, x1, z0, z1, y0, y1, col, topCol) {
  const c = C(col), t = topCol ? C(topCol) : c;
  ms.quad([x0, y1, z0], [x0, y1, z1], [x1, y1, z1], [x1, y1, z0], t);
  ms.quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], c);
  ms.quad([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], c);
  ms.quad([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], c.clone().multiplyScalar(0.9));
  ms.quad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], c.clone().multiplyScalar(0.9));
}

const postsAt = new Set(); // rail ends that meet (crane rail and spiral rail) share one post, not two in the same place
function railMesh(ms, r) {
  const T = window.THREE, cols = RAIL_COLS[r.col].map(C);
  for (let k = 0; k < r.pts.length - 1; k++) {
    const a = r.pts[k], b = r.pts[k + 1], len = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), n = Math.max(1, Math.round(len / 0.5));
    // one stripe shape per rail piece; neighbours overlap 1 cm, so every other stripe is 2 mm fatter: no shared surface (z-fight)
    const tube = new T.CylinderGeometry(0.11, 0.11, len / n + 0.01, 10, 1, true), tube2 = new T.CylinderGeometry(0.112, 0.112, len / n + 0.01, 10, 1, true);
    for (let i = 0; i < n; i++) {
      const t0 = i / n, t1 = (i + 1) / n, p0 = a.map((v, j) => v + (b[j] - v) * t0), p1 = a.map((v, j) => v + (b[j] - v) * t1);
      const mid = p0.map((v, j) => (v + p1[j]) / 2), dir = new T.Vector3(p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]).normalize();
      const q = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), dir), m = new T.Matrix4().compose(new T.Vector3(mid[0], mid[1] - 0.06, mid[2]), q, new T.Vector3(1, 1, 1));
      ms.put(i % 2 ? tube2 : tube, m, cols[(i + k * 7) % cols.length]);
    }
    tube.dispose(); tube2.dispose();
    // posts
    const posts = Math.max(2, Math.round(len / 4));
    for (let i = 0; i <= posts; i++) {
      const t = i / posts, p = a.map((v, j) => v + (b[j] - v) * t);
      if (k > 0 && i === 0) continue;
      const pk = Math.round(p[0] * 10) + ',' + Math.round(p[2] * 10); if (postsAt.has(pk)) continue; postsAt.add(pk);
      ms.put(shape(T.CylinderGeometry, 0.07, 0.09, p[1], 8), M(p[0], p[1] / 2 - 0.1, p[2]), C(PAL.navy));
      ms.put(shape(T.CylinderGeometry, 0.22, 0.26, 0.08, 10), M(p[0], 0.04, p[2]), C(PAL.navy));
    }
  }
}

function pineGeo(ms, x, y, z, s) {
  const T = window.THREE;
  ms.put(shape(T.CylinderGeometry, 0.18 * s, 0.26 * s, 1.2 * s, 7), M(x, y + 0.6 * s, z), C(PAL.trunk));
  for (let i = 0; i < 3; i++) {
    const r = (1.5 - i * 0.38) * s, h = (1.7 - i * 0.25) * s, cy = y + (1.3 + i * 1.0) * s;
    ms.put(shape(T.ConeGeometry, r, h, 9), M(x, cy + h / 2, z), (px, py, pz, nx, ny) => (ny > 0.55 && py > cy + h * 0.25 ? C(PAL.white) : C(i % 2 ? PAL.pine2 : PAL.pine)));
  }
}

// ---- landmark builders (all into one zone mesher)
function houseMesh(ms) {
  const T = window.THREE;
  boxMesh(ms, -7, 7, -34, -26.03, 0, 4.0, '#2aa7c8'); // front tucked 3 cm behind the drop-in ramp's back wall
  boxMesh(ms, -7.2, 7.2, -34.2, -25.8, 4.0, 4.2, PAL.white);
  for (let i = -2; i <= 2; i++) { boxMesh(ms, i * 2.6 - 0.7, i * 2.6 + 0.7, -25.95, -25.85, 1.4, 2.8, PAL.window); boxMesh(ms, i * 2.6 - 0.8, i * 2.6 + 0.8, -25.9, -25.75, 1.3, 1.4, PAL.white); }
  boxMesh(ms, -1, 1, -25.9, -25.7, 0, 1.2, PAL.coral);
  ms.put(shape(T.CylinderGeometry, 0.5, 0.5, 2.2, 10), M(5.5, 5.3, -32.5), C(PAL.roof)); // chimney
  ms.put(shape(T.CylinderGeometry, 0.6, 0.6, 0.25, 10), M(5.5, 6.5, -32.5), C(PAL.white));
  // the rooftop start deck (the first screen a player sees): a lilac border, a painted launch lane with chevrons,
  // a vent and soft snow drifts in the corners, so it never reads as one empty slab
  const y = 4.212, lil = C('#c9b3ea'), cor = C(PAL.coral), lane = C('#ffd0c2');
  ms.quad([-7.2, y, -34.2], [-7.2, y, -25.8], [-6.6, y, -25.8], [-6.6, y, -34.2], lil); ms.quad([6.6, y, -34.2], [6.6, y, -25.8], [7.2, y, -25.8], [7.2, y, -34.2], lil);
  ms.quad([-6.6, y, -34.2], [-6.6, y, -33.6], [6.6, y, -33.6], [6.6, y, -34.2], lil);
  ms.quad([-2.2, y, -33.2], [-2.2, y, -25.8], [2.2, y, -25.8], [2.2, y, -33.2], lane);
  for (const x of [-2.2, 2.0]) ms.quad([x, y + 0.002, -33.2], [x, y + 0.002, -25.8], [x + 0.2, y + 0.002, -25.8], [x + 0.2, y + 0.002, -33.2], cor);
  for (const z of [-31.6, -29.6, -27.6]) { // chevrons pointing down the launch ramp (CCW upward)
    ms.quad([-1.3, y + 0.003, z], [-1.3, y + 0.003, z + 0.45], [0, y + 0.003, z + 1.45], [0, y + 0.003, z + 1.0], cor);
    ms.quad([0, y + 0.003, z + 1.0], [0, y + 0.003, z + 1.45], [1.3, y + 0.003, z + 0.45], [1.3, y + 0.003, z], cor);
  }
  boxMesh(ms, -6.1, -4.9, -33.3, -32.1, 4.2, 4.75, '#8f86b8', '#d9d4ee');
  for (const [x, z, r] of [[-6.1, -26.7, 1.1], [6.0, -27.0, 0.9], [-5.8, -30.2, 0.7]]) ms.put(shape(T.SphereGeometry, r, 14, 8), M(x, 4.2, z, 0, 0, 0, 1, 0.32, 1), C(PAL.white));
}

function chaletMesh(ms) {
  const T = window.THREE;
  boxMesh(ms, -30, -22, -10, -2, 0, 5, PAL.chalet);
  for (let y = 0.6; y < 5; y += 0.8) boxMesh(ms, -22.05, -21.95, -10, -2, y, y + 0.08, PAL.wood);
  const roof = new T.CylinderGeometry(0.01, 6.2, 3.2, 4, 1); roof.rotateY(Math.PI / 4);
  ms.geo(roof, M(-26, 6.6, -6, 0, 0, 0, 1.0, 1, 1.0), (x, y, z, nx, ny) => (ny > 0.3 ? C(PAL.white) : C(PAL.roof)));
  boxMesh(ms, -22.1, -21.9, -8.6, -6.6, 1.6, 3.2, PAL.window); boxMesh(ms, -22.1, -21.9, -5.4, -3.4, 1.6, 3.2, PAL.window);
  boxMesh(ms, -22.15, -21.85, -7.2, -4.8, 0, 2.3, PAL.coral);
  // awning over the rail side (top and underside for FrontSide culling)
  ms.quad([-22, 3.4, -11], [-22, 3.4, -1], [-19.6, 2.6, -1], [-19.6, 2.6, -11], C(PAL.coral));
  ms.quad([-22, 3.37, -11], [-19.6, 2.57, -11], [-19.6, 2.57, -1], [-22, 3.37, -1], C('#b8443a'));
  for (let i = 0; i < 6; i++) ms.quad([-22, 3.41, -11 + i * 1.67], [-22, 3.41, -11 + i * 1.67 + 0.83], [-19.6, 2.61, -11 + i * 1.67 + 0.83], [-19.6, 2.61, -11 + i * 1.67], C(PAL.white));
  // gear stand booth
  boxMesh(ms, -32, -29, -16, -13, 0, 2, PAL.coral, PAL.white);
  boxMesh(ms, -32.2, -28.8, -16.2, -12.8, 3.1, 3.3, PAL.gold);
  for (const [x, z] of [[-32, -16], [-29, -16], [-32, -13], [-29, -13]]) ms.put(shape(T.CylinderGeometry, 0.08, 0.08, 1.2, 6), M(x, 2.6, z), C(PAL.navy));
  // cocoa counter
  boxMesh(ms, -21.2, -18.8, -17, -15, 0, 1.0, PAL.wood, PAL.white);
}

function globeBase(ms) {
  const T = window.THREE;
  ms.put(shape(T.CylinderGeometry, 4, 4.2, 2, 32), M(0, 1, 14), (x, y, z, nx, ny) => (ny > 0.5 ? C(PAL.gold) : (Math.sin(Math.atan2(z - 14, x) * 12) > 0 ? C(PAL.teal) : C(PAL.teal2))));
  ms.put(shape(T.TorusGeometry, 4.05, 0.16, 8, 40), M(0, 2, 14, Math.PI / 2), C(PAL.gold));
  // little skating kitty statue on a snowy island inside the globe
  ms.put(shape(T.SphereGeometry, 1.6, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), M(0, 2, 14, 0, 0, 0, 1, 0.45, 1), C(PAL.white));
  ms.put(shape(T.ConeGeometry, 0.7, 2.2, 9), M(-0.8, 3.4, 14.4), C(PAL.pine)); ms.put(shape(T.ConeGeometry, 0.5, 1.6, 9), M(0.9, 3.1, 13.6), C(PAL.pine2));
  ms.put(shape(T.SphereGeometry, 0.42, 14, 10), M(0.3, 3.1, 14.8), C('#ffd9bf'));
  ms.put(shape(T.ConeGeometry, 0.14, 0.3, 6), M(0.12, 3.5, 14.8, 0, 0, 0.3), C(PAL.coral)); ms.put(shape(T.ConeGeometry, 0.14, 0.3, 6), M(0.48, 3.5, 14.8, 0, 0, -0.3), C(PAL.coral));
}

function craneMesh(ms) {
  const T = window.THREE;
  for (let y = 0; y < 14; y += 1.4) {
    ms.put(shape(T.BoxGeometry, 2.4, 0.18, 2.4), M(61, y + 0.7, 9), C(PAL.gold));
    for (const [dx, dz] of [[-1.1, -1.1], [1.1, -1.1], [-1.1, 1.1], [1.1, 1.1]]) ms.put(shape(T.BoxGeometry, 0.22, 1.4, 0.22), M(61 + dx, y + 0.7, 9 + dz), C(PAL.coral));
  }
  ms.put(shape(T.BoxGeometry, 3, 2, 3), M(61, 15, 9), C(PAL.navy));
  ms.put(shape(T.BoxGeometry, 2.2, 1.4, 0.1), M(61, 15.2, 10.55), C(PAL.window));
  ms.put(shape(T.BoxGeometry, 22, 0.5, 0.6), M(52, 16.4, 9, 0, 0, 0), C(PAL.gold));
  ms.put(shape(T.CylinderGeometry, 0.03, 0.03, 5.5, 4), M(46, 13.6, 9), C(PAL.navy));
  ms.put(shape(T.BoxGeometry, 1.2, 1.2, 1.2), M(46, 10.6, 9), C(PAL.coral)); // hanging gift crate
}

function megaSupports(ms) {
  const T = window.THREE;
  for (let z = 44; z <= 56; z += 4) { const h = 9.5 * (58 - z) / 16; ms.put(shape(T.BoxGeometry, 0.3, h, 0.3), M(-3.6, h / 2, z), C(PAL.navy)); ms.put(shape(T.BoxGeometry, 0.3, h, 0.3), M(3.6, h / 2, z), C(PAL.navy)); }
  ms.put(shape(T.BoxGeometry, 7.6, 0.6, 0.36), M(0, 9.3, 41.8), C(PAL.gold)); // back face 2 cm short of the ramp wall (no shared plane)
  // flags on top
  for (const x of [-3.4, 3.4]) { ms.put(shape(T.CylinderGeometry, 0.05, 0.05, 2.4, 6), M(x, 10.7, 42.2), C(PAL.white)); ms.put(shape(T.BoxGeometry, 0.02, 0.6, 0.9), M(x, 11.6, 42.65), C(x < 0 ? PAL.pink : PAL.gold)); }
}

function soccerMesh(ms) {
  const T = window.THREE, g = SOCCER.goal, p = SOCCER.pitch;
  const line = C(PAL.teal2);
  ms.quad([p.x0, 0.03, p.z0], [p.x0, 0.03, p.z1], [p.x0 + 0.25, 0.03, p.z1], [p.x0 + 0.25, 0.03, p.z0], line);
  ms.quad([p.x1 - 0.25, 0.03, p.z0], [p.x1 - 0.25, 0.03, p.z1], [p.x1, 0.03, p.z1], [p.x1, 0.03, p.z0], line);
  ms.quad([p.x0, 0.03, p.z0], [p.x0, 0.03, p.z0 + 0.25], [p.x1, 0.03, p.z0 + 0.25], [p.x1, 0.03, p.z0], line);
  ms.quad([p.x0, 0.03, (p.z0 + p.z1) / 2 - 0.12], [p.x0, 0.03, (p.z0 + p.z1) / 2 + 0.12], [p.x1, 0.03, (p.z0 + p.z1) / 2 + 0.12], [p.x1, 0.03, (p.z0 + p.z1) / 2 - 0.12], line);
  for (const x of [g.x0, g.x1]) ms.put(shape(T.CylinderGeometry, 0.15, 0.15, 2.6, 8), M(x, 1.3, g.z0), C(PAL.white));
  ms.put(shape(T.CylinderGeometry, 0.15, 0.15, g.x1 - g.x0, 8), M((g.x0 + g.x1) / 2, 2.6, g.z0, 0, 0, Math.PI / 2), C(PAL.coral));
}

/** One shared geometry per shape and size: the park reuses the same few shapes hundreds of times (Mesher.put leaves it untouched). */
const SHAPES = new WeakMap();
function shape(Ctor, ...args) {
  let byArgs = SHAPES.get(Ctor); if (!byArgs) SHAPES.set(Ctor, (byArgs = new Map()));
  const k = args.join(','); let g = byArgs.get(k); if (!g) byArgs.set(k, (g = new Ctor(...args))); return g;
}

/** Decor spots per zone (lamp, snowman, gift stack, bench by index % 4); the ground bake shades the snow under them. */
const DECOR = { 1: [[-6, -12], [12, 2], [-12, -18], [26, -12], [-40, -30], [-44, 18], [-10, 32 - 8], [30 - 6, 22], [-50, -50], [40 - 60, -44], [16, -40], [-26, 20], [-36, -8]], 2: [[34, -6], [56, -6], [36, 24], [48, 4], [62, -30], [40, -40], [56, 30]], 3: [[-4, 34], [8, 40], [-26, 32], [12, 62], [-34, 52], [26, 40], [-40, 60]] };
/** Pine spots [x, z, scale]: a ring outside the park and clusters inside it. */
function pineSpots() {
  const spots = [];
  for (let i = 0; i < 90; i++) { const a = i / 90 * Math.PI * 2, r = 70 + hash(i, 9) * 9; spots.push([Math.cos(a) * r, Math.sin(a) * r, 1.1 + hash(i, 8) * 0.8]); }
  const clusters = [[-44, -40], [-48, 36], [-20, -44], [36, -46], [60, 40], [-56, -6], [20, 38 - 10], [-40, 50], [12, -50], [64, -50]];
  clusters.forEach(([cx, cz], k) => { for (let j = 0; j < 5; j++) spots.push([cx + (hash(k, j) - 0.5) * 8, cz + (hash(j, k) - 0.5) * 8, 0.8 + hash(k + j, 3) * 0.7]); });
  return spots;
}
/** Pines drawn (and solid) on a tier: low keeps every in-park cluster tree and every 9th tree of the outer ring (60). */
function pineSpotsFor(quality) { const s = pineSpots(); return quality === 'low' ? s.filter((p, i) => i >= 90 || i % 9 === 0) : s; }

/** The whole park. */
let GROUND = null;
/** sRGB hex to the linear rgb that `new THREE.Color(hex)` gives (same formula), so the bake needs no three.js. */
const linHex = (h) => { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => { const c = v / 255; return c < 0.04045 ? c * 0.0773993808 : Math.pow(c * 0.9478672986 + 0.0521327014, 2.4); }); };

/**
 * Bakes the ground grid (the same 151x151 vertices and rules as buildGround) in plain JS: heights, vertex colours and
 * smooth normals (computeVertexNormals' area-weighted sum). A boot runs it while three.js is still downloading.
 */
/** Ground grid cells per side: 100 (1.56 m cells, 20k triangles) keeps the bowls round at a third of the vertex cost of 150. */
const GROUND_N = 100;
export function prebakeGround() {
  if (GROUND) return GROUND;
  const N = GROUND_N, S = 156, G1 = N + 1, cnt = G1 * G1, W = makeWorld(), out = {};
  const y = new Float32Array(cnt), col = new Float32Array(cnt * 3), nor = new Float32Array(cnt * 3), X = new Float32Array(cnt), Z = new Float32Array(cnt);
  const snowA = linHex(PAL.snow), snowB = linHex(PAL.snow2), plaza = linHex('#ffe9de'), ice = linHex('#8fe8da'), water = linHex('#4fd0c8'), edge = linHex('#eaf6ff');
  const deep = linHex('#62d6cb'), shallow = linHex('#c8f6ee');
  W.locked = {};
  const dips = W.surfs.filter((q) => q.type === 'dish' || q.type === 'trough'); // only dips go below 0, so only they need sampling
  for (let i = 0; i < cnt; i++) {
    const x = X[i] = Math.fround((i % G1) * S / N - S / 2), z = Z[i] = Math.fround(Math.floor(i / G1) * S / N - S / 2), ax = Math.abs(x), az = Math.abs(z);
    let h;
    if (ax <= 66 && az <= 66) { h = 0; for (let k = 0; k < dips.length; k++) { const q = dips[k]; if (x >= q.bx0 && x <= q.bx1 && z >= q.bz0 && z <= q.bz1) { sampleGround(W, x, z, -50, out, 0); h = Math.min(0, out.y); break; } } }
    else h = -0.4 - Math.min(1, (Math.max(ax, az) - 66) / 4) * 1.4 + hash(x, z) * 0.2;
    y[i] = h - 0.001;
    let r, g, b; const f = 0.5 + 0.5 * Math.sin(x * 0.21 + Math.sin(z * 0.17) * 2);
    r = snowA[0] + (snowB[0] - snowA[0]) * f; g = snowA[1] + (snowB[1] - snowA[1]) * f; b = snowA[2] + (snowB[2] - snowA[2]) * f;
    let c = null; // an override colour (no closure per vertex: this loop runs 22,801 times on the boot path)
    if (x * x + (z - 2) * (z - 2) < 22.6 * 22.6 && z > -16.8) c = plaza; // the stones and curb are drawn per pixel in snowSurface (crisp at any distance)
    if (x > 7 && x < 21 && z > -20 && z < -8) c = ice;
    if (h < -0.05) { if (h < -3.6) c = deep; else { c = null; const k = Math.min(1, -h / 4.5); r = ice[0] + (shallow[0] - ice[0]) * k; g = ice[1] + (shallow[1] - ice[1]) * k; b = ice[2] + (shallow[2] - ice[2]) * k; } }
    if (x > 44 && x < 51 && z > -24 && z < -16) c = water;
    if (ax > 66 || az > 66) c = edge;
    if (c) { r = c[0]; g = c[1]; b = c[2]; }
    if (r > 0.8 && g > 0.8 && b > 0.8) { // open snow: wind-carved drifts (soft lilac troughs a few metres apart), baked so every tier has them
      const w = 0.5 + 0.5 * Math.sin(x * 0.62 + z * 0.38 + Math.sin(z * 0.19 + x * 0.07) * 2.4), k = 1 - 0.2 * w * w * (0.6 + 0.4 * hash(Math.floor(x / 3), Math.floor(z / 3)));
      r *= k * 0.97; g *= k * 0.95; b *= Math.min(1, k * 1.02);
    }
    col[i * 3] = r; col[i * 3 + 1] = g; col[i * 3 + 2] = b;
  }
  // contact shade: a soft cool pool of shadow on the snow under each prop and pine, so nothing floats when sun shadows are off
  const shade = linHex('#a493d6'), pool = (px, pz, R, a) => {
    const i0 = Math.max(0, Math.floor((px - R + S / 2) * N / S)), i1 = Math.min(N, Math.ceil((px + R + S / 2) * N / S));
    const j0 = Math.max(0, Math.floor((pz - R + S / 2) * N / S)), j1 = Math.min(N, Math.ceil((pz + R + S / 2) * N / S));
    for (let j = j0; j <= j1; j++) for (let ii = i0; ii <= i1; ii++) {
      const i = ii + G1 * j, d = Math.sqrt((X[i] - px) * (X[i] - px) + (Z[i] - pz) * (Z[i] - pz)) / R; if (d >= 1) continue;
      const t = a * (1 - d * d) * (1 - d * d);
      for (let c = 0; c < 3; c++) col[i * 3 + c] *= 1 - t + t * shade[c];
    }
  };
  for (const zone of [1, 2, 3]) DECOR[zone].forEach(([px, pz], n) => pool(px, pz, [1.2, 1.9, 1.8, 2.2][n % 4], [0.45, 0.6, 0.55, 0.45][n % 4]));
  for (const [px, pz, sc] of pineSpots()) pool(px, pz, 2.4 * sc, 0.5);
  const face = (a, bb, c) => { // (pC - pB) x (pA - pB), added to all three corners
    const ux = X[c] - X[bb], uy = y[c] - y[bb], uz = Z[c] - Z[bb], vx = X[a] - X[bb], vy = y[a] - y[bb], vz = Z[a] - Z[bb];
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    nor[a * 3] += nx; nor[a * 3 + 1] += ny; nor[a * 3 + 2] += nz; nor[bb * 3] += nx; nor[bb * 3 + 1] += ny; nor[bb * 3 + 2] += nz; nor[c * 3] += nx; nor[c * 3 + 1] += ny; nor[c * 3 + 2] += nz;
  };
  for (let iz = 0; iz < N; iz++) for (let ix = 0; ix < N; ix++) {
    const a = ix + G1 * iz, bb = ix + G1 * (iz + 1), c = ix + 1 + G1 * (iz + 1), d = ix + 1 + G1 * iz;
    face(a, bb, d); face(bb, c, d);
  }
  for (let i = 0; i < cnt; i++) { const l = Math.sqrt(nor[i * 3] * nor[i * 3] + nor[i * 3 + 1] * nor[i * 3 + 1] + nor[i * 3 + 2] * nor[i * 3 + 2]) || 1; nor[i * 3] /= l; nor[i * 3 + 1] /= l; nor[i * 3 + 2] /= l; }
  const pos = new Float32Array(cnt * 3), idx = new Uint16Array(N * N * 6);
  for (let i = 0; i < cnt; i++) { pos[i * 3] = X[i]; pos[i * 3 + 1] = y[i]; pos[i * 3 + 2] = Z[i]; }
  for (let iz = 0, k = 0; iz < N; iz++) for (let ix = 0; ix < N; ix++, k += 6) {
    const a = ix + G1 * iz, bb = ix + G1 * (iz + 1), c = ix + 1 + G1 * (iz + 1), d = ix + 1 + G1 * iz;
    idx[k] = a; idx[k + 1] = bb; idx[k + 2] = d; idx[k + 3] = bb; idx[k + 4] = c; idx[k + 5] = d; // PlaneGeometry's winding
  }
  return (GROUND = { y, col, nor, pos, idx });
}

/** Baked ground height at (x, z), nearest grid vertex (0 off the grid); cheap enough for per-frame effects. */
export function groundYAt(x, z) {
  const B = prebakeGround(), N = GROUND_N, S = 156, ix = Math.round((x + S / 2) * N / S), iz = Math.round((z + S / 2) * N / S);
  return ix < 0 || iz < 0 || ix > N || iz > N ? 0 : B.y[ix + (N + 1) * iz];
}

export class SnowPark {
  constructor(scene, W, quality, haloOpacity = 0.55) {
    this.haloOpacity = haloOpacity;
    this.scene = scene; this.W = W; this.t = 0; this.zoneObjs = { 1: [], 2: [], 3: [] }; this.addedObjs = []; this.disposables = [];
    const n0 = scene.children.length;
    const T = window.THREE;
    this.mat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.82, metalness: 0.02, side: T.FrontSide }); // consistent CCW winding enables backface culling on mobile GPUs
    // the ground has its own material: one-sided, no sight-line dissolve (no discard, so mobile GPUs keep early-Z on the
    // biggest surface on screen) and the only one that draws the plaza stones
    this.groundMat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.82, metalness: 0.02, side: T.FrontSide });
    this.glow = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.4, emissive: new T.Color('#ffb52e'), emissiveIntensity: 0.55 });
    this.disposables.push(this.mat, this.groundMat, this.glow);
    // see-through: world pixels on the sight line from the lens to the kitty dissolve (screen-space dither), so a
    // lamp, tree, rock or wall never hides her; the camera itself never moves for it (no pumping, no dizziness)
    this.seeU = { uKwsCam: { value: new T.Vector3(0, -999, 0) }, uKwsHero: { value: new T.Vector3(0, -999, 0) } };
    this.snowSurface(this.mat, false); this.snowSurface(this.groundMat, true);
    this.buildSky(); this.buildGround(); this.buildZones(); this.buildPines(quality);
    this.buildPickups(); this.buildLandmarks(); this.addSolids(quality);
    // static world: matrices computed once (zone pop-ups update theirs while they grow)
    const live = new Set([this.crystal, this.ring, this.ball, this.cocoa, ...this.letters.map((L) => L.mesh)]);
    for (const o of this.scene.children.slice(n0)) if (!live.has(o)) { o.updateMatrix(); o.matrixAutoUpdate = false; }
  }

  /** Registers every prop the skater could run into as a physics solid (W.solids), sized to what is drawn. */
  addSolids(quality) {
    const S = this.W.solids, c = (x, z, r, y1, zone, y0 = 0) => S.c.push({ x, z, r, y0, y1, zone });
    for (const zone of [1, 2, 3]) DECOR[zone].forEach(([x, z], i) => {
      const k = i % 4, zn = zone > 1 ? zone : 0;
      if (k === 0) c(x, z, 0.2, 4.2, zn); // lamp post
      else if (k === 1) c(x, z, 0.8, 2.7, zn); // snowman
      else if (k === 2) c(x, z, 0.8, 1.7, zn); // gift stack
      else { const ax = Math.cos(0.5), az = -Math.sin(0.5), px = Math.sin(0.5) * 0.05, pz = Math.cos(0.5) * 0.05; for (const t of [-1.15, -0.6, -0.05, 0.5, 0.95]) c(x + ax * t + px, z + az * t + pz, 0.45, 1.2, zn); } // bench (2.4 m seat, rotated 0.5; the backrest sits 0.27 m toward its -x end)
    });
    const spots = pineSpotsFor(quality), n = spots.length;
    for (let i = 0; i < n; i++) { const [x, z, sc] = spots[i]; if (Math.abs(x) < 67 && Math.abs(z) < 67) c(x, z, 1.25 * sc, 4.6 * sc, x > 28.5 ? 2 : z > 28.5 ? 3 : 0); }
    c(5.5, -32.5, 0.5, 6.6, 0, 4.2); // chimney on the roof
    S.b.push({ x0: -6.1, x1: -4.9, z0: -33.3, z1: -32.1, y1: 4.75 }); // roof vent
    S.b.push({ x0: -21.2, x1: -18.8, z0: -17, z1: -15, y1: 1.0 }); // cocoa counter
    for (const [x, z] of [[-32, -16], [-29, -16], [-32, -13], [-29, -13]]) c(x, z, 0.1, 3.3, 0, 2); // gear stand awning posts
    for (let z = 44; z <= 56; z += 4) { const h = 9.5 * (58 - z) / 16; c(-3.6, z, 0.2, h, 3); c(3.6, z, 0.2, h, 3); } // mega ramp supports
    for (const x of [SOCCER.goal.x0, SOCCER.goal.x1]) c(x, SOCCER.goal.z0, 0.18, 2.75, 3); // goal posts
    for (const [t, r] of [[-6, 2.5], [-3, 3.3], [0, 3.6], [3, 3.3], [6, 2.5]]) c(47.5 + t * Math.cos(0.4), -30 - t * Math.sin(0.4), r, 9, 2); // waterfall rock (long axis turned 0.4)
    c(40, -27, 2.1, 2.6, 2); c(55, -27, 2.1, 2.6, 2); // side boulders
  }

  add(obj, zone) { this.scene.add(obj); this.addedObjs.push(obj); if (zone) this.zoneObjs[zone].push(obj); return obj; }
  keep(...xs) { this.disposables.push(...xs); return xs[0]; }

  /** Round soft dot for snowflakes (plain points draw as squares). */
  dotTex() {
    if (this.dot) return this.dot;
    const c = document.createElement('canvas'); c.width = c.height = 32;
    const g = c.getContext('2d'), gr = g.createRadialGradient(16, 16, 0, 16, 16, 16);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.55, 'rgba(255,255,255,.9)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 32, 32);
    return (this.dot = this.keep(new window.THREE.CanvasTexture(c)));
  }

  /** Additive glow sprite (one shared radial texture, one material per colour): cheap stand-in for bloom. */
  halo(color, size) {
    const T = window.THREE;
    if (!this.haloTex) {
      const c = document.createElement('canvas'); c.width = c.height = 64;
      const g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
      gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.35, 'rgba(255,255,255,.45)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
      this.haloTex = this.keep(new T.CanvasTexture(c)); this.haloMats = {};
    }
    const m = this.haloMats[color] || (this.haloMats[color] = this.keep(new T.SpriteMaterial({ map: this.haloTex, color, transparent: true, opacity: this.haloOpacity, blending: T.AdditiveBlending, depthWrite: false, fog: false })));
    const sp = new T.Sprite(m); sp.scale.set(size, size, 1); sp.renderOrder = 2; return sp;
  }

  buildSky() {
    const T = window.THREE;
    const g = this.keep(new T.SphereGeometry(400, 24, 12));
    const m = this.keep(new T.ShaderMaterial({
      side: T.BackSide, depthWrite: false, fog: false,
      uniforms: { top: { value: new T.Color('#5a49b8') }, mid: { value: new T.Color('#f4a6cf') }, hor: { value: new T.Color('#ffe2c4') }, sun: { value: new T.Vector3(0.45, 0.55, -0.7).normalize() } },
      vertexShader: 'varying vec3 vp; void main(){ vp = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); gl_Position.z = gl_Position.w; }',
      fragmentShader: 'uniform vec3 top, mid, hor, sun; varying vec3 vp; void main(){ float h = clamp(vp.y,0.0,1.0); vec3 c = mix(hor, mid, smoothstep(0.0,0.18,h)); c = mix(c, top, smoothstep(0.18,0.75,h)); c = mix(c, hor * 1.04, (1.0 - smoothstep(0.0, 0.07, h)) * 0.5); float s = max(dot(vp, sun),0.0); c += vec3(1.0,0.86,0.55) * (pow(s,180.0)*0.9 + pow(s,8.0)*0.12); gl_FragColor = vec4(c,1.0); }'
    }));
    const sky = new T.Mesh(g, m); sky.frustumCulled = false; sky.renderOrder = -1; this.add(sky);
    // distant mountains: three ridgeline rings, each a smooth silhouette that hazes toward the sky the farther it is
    // (atmospheric falloff), with snow caps on the near ranges and mist at every foot; unlit so no facet seams show
    const N = 192, hz = C('#ffd9cf'), pos = [], col = [];
    const layers = [
      { r: 236, h0: 22, h1: 26, col: '#c99ad6', cap: '#e8c8e8', mist: 0.7, seed: 31 },
      { r: 198, h0: 12, h1: 22, col: '#9479d0', cap: '#efd9ef', mist: 0.5, seed: 17 },
      { r: 162, h0: 4, h1: 16, col: '#6a54b8', cap: '#f6e6f4', mist: 0.3, seed: 5 }
    ];
    for (const Ly of layers) {
      const H = (a) => (Ly.h0 + Ly.h1 * (0.55 * Math.abs(Math.sin(a * 3 + Ly.seed)) + 0.3 * Math.abs(Math.sin(a * 7.3 + Ly.seed * 2.1)) + 0.15 * Math.abs(Math.sin(a * 17.1 + Ly.seed)))) * (0.85 + 0.15 * Math.sin(a * 2 + Ly.seed));
      const base = C(Ly.col).lerp(hz, Ly.mist * 0.35), mist = C(Ly.col).lerp(hz, Math.min(1, Ly.mist + 0.35)), cap = C(Ly.cap);
      // rows up each column: misty foot, rock, rock, snow at the ridge (colours blend between rows)
      const rows = [[-3, mist], [0.3, base], [0.8, C(Ly.col)], [1, cap]];
      for (let i = 0; i < N; i++) {
        const a0 = i / N * Math.PI * 2, a1 = (i + 1) / N * Math.PI * 2, hh = [H(a0), H(a1)], aa = [a0, a1];
        const v = (j, k) => { const f = rows[k][0], y = f < 0 ? f : hh[j] * f, c = rows[k][1]; pos.push(Math.cos(aa[j]) * Ly.r, y, Math.sin(aa[j]) * Ly.r); col.push(c.r, c.g, c.b); };
        for (let k = 0; k < rows.length - 1; k++) { v(0, k); v(1, k); v(1, k + 1); v(0, k); v(1, k + 1); v(0, k + 1); }
      }
    }
    const mg = new T.BufferGeometry(); mg.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); mg.setAttribute('color', new T.Float32BufferAttribute(col, 3)); mg.computeBoundingSphere();
    this.mountains = this.add(new T.Mesh(mg, this.keep(new T.MeshBasicMaterial({ vertexColors: true, fog: false })))); // faces wind toward the park: front side only
    this.keep(this.mountains.geometry); this.mountains.renderOrder = 0;
    const sea = new T.Mesh(this.keep(new T.RingGeometry(78, 260, 48, 1)), this.keep(new T.MeshBasicMaterial({ color: SEA_COLOR })));
    sea.rotation.x = -Math.PI / 2; sea.position.y = -1.2; this.add(sea);
  }

  /**
   * Snow that reads as snow: the kit's soft rim light, then fine grain, drift tint and view-dependent glints on bright,
   * upward-facing surfaces only (painted ramps, walls and props keep their colour). Glints fade out with distance.
   */
  snowSurface(mat, ground) {
    addStylizedSurface(window.THREE, mat, { rimColor: 0xffd2b8, rimStrength: 0.18, rimPower: 3.2 });
    const kit = mat.onBeforeCompile;
    mat.customProgramCacheKey = () => (ground ? 'kws-ground-1' : 'kws-snow-6') + (mat.defines && mat.defines.KWS_LITE ? '-lite' : '');
    if (ground) mat.defines = Object.assign({}, mat.defines, { KWS_GROUND: 1 });
    mat.onBeforeCompile = (sh, r) => {
      kit(sh, r); if (!ground) this.seeThrough(sh);
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vKwsWp;')
        .replace('#include <project_vertex>', '#include <project_vertex>\nvKwsWp = (modelMatrix * vec4(transformed, 1.0)).xyz;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vKwsWp;\nfloat kwsH(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }\nfloat kwsVN(vec2 p) { vec2 i = floor(p), u = fract(p); u = u * u * (3.0 - 2.0 * u); return mix(mix(kwsH(i), kwsH(i + vec2(1.0, 0.0)), u.x), mix(kwsH(i + vec2(0.0, 1.0)), kwsH(i + vec2(1.0, 1.0)), u.x), u.y); }')
        .replace('#include <dithering_fragment>', `
          #ifdef USE_COLOR
          vec3 kwsUpV = normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz);
          float kwsMask = smoothstep(0.74, 0.86, min(vColor.r, min(vColor.g, vColor.b))) * smoothstep(0.55, 0.9, dot(normalize(normal + vec3(1e-5)), kwsUpV));
          float kwsDist = length(vViewPosition), kwsNear = 1.0 - smoothstep(10.0, 34.0, kwsDist);
          #ifndef KWS_LITE
          // value noise (bilinear) at two scales: soft drifts and wind ripples that read at phone size
          vec2 kwsP = vKwsWp.xz * 0.55, kwsI = floor(kwsP), kwsU = fract(kwsP); kwsU = kwsU * kwsU * (3.0 - 2.0 * kwsU);
          float kwsN = mix(mix(kwsH(kwsI), kwsH(kwsI + vec2(1.0, 0.0)), kwsU.x), mix(kwsH(kwsI + vec2(0.0, 1.0)), kwsH(kwsI + vec2(1.0, 1.0)), kwsU.x), kwsU.y);
          float kwsRip = 0.5 + 0.5 * sin(dot(vKwsWp.xz, vec2(1.9, 1.1)) + kwsN * 5.0);
          float kwsGrain = kwsVN(vKwsWp.xz * 2.3 + 17.0); // smooth fine grain (a blocky hash read as pixels)
          float kwsDrift = 0.5 + 0.5 * sin(vKwsWp.x * 0.33 + sin(vKwsWp.z * 0.21) * 2.2);
          gl_FragColor.rgb *= 1.0 - kwsMask * (0.10 * kwsN + 0.05 * kwsRip * kwsNear + 0.045 * kwsGrain * kwsNear + 0.05 * kwsDrift);
          #else
          // floor tier: wind ripples only (two sines, no noise), so the snow by the lens still has a crafted surface
          float kwsRipL = 0.5 + 0.5 * sin(dot(vKwsWp.xz, vec2(1.9, 1.1)) + 2.2 * sin(vKwsWp.z * 0.37 + vKwsWp.x * 0.11));
          gl_FragColor.rgb *= 1.0 - kwsMask * kwsNear * 0.09 * kwsRipL * kwsRipL;
          #endif
          #if !defined(KWS_LITE) && defined(KWS_GROUND)
          // plaza of snow-dusted stones: running bond with rounded corners, lilac grout and a curb ring, antialiased with
          // the pixel's footprint and blended to its mean far away (no texture, so no blur or shimmer at any distance)
          vec2 kwsPq = vKwsWp.xz - vec2(0.0, 2.0);
          float kwsPd = length(kwsPq), kwsPw = max(length(fwidth(vKwsWp.xz)), 1e-4);
          float kwsUpN = dot(normalize(normal + vec3(1e-5)), kwsUpV);
          float kwsPl = (1.0 - smoothstep(21.95 - kwsPw, 21.95 + kwsPw, kwsPd)) * smoothstep(-16.0 - kwsPw, -16.0 + kwsPw, vKwsWp.z)
            * step(abs(vKwsWp.y), 0.06) * step(0.9, kwsUpN)
            * (1.0 - step(7.0, vKwsWp.x) * step(vKwsWp.x, 21.0) * step(-20.0, vKwsWp.z) * step(vKwsWp.z, -8.0));
          vec2 kwsSt = vKwsWp.xz / vec2(1.1, 0.75); kwsSt.x += mod(floor(kwsSt.y), 2.0) * 0.5;
          vec2 kwsSid = floor(kwsSt), kwsEm = min(fract(kwsSt), 1.0 - fract(kwsSt)) * vec2(1.1, 0.75);
          vec2 kwsQq = vec2(0.1) - kwsEm; float kwsIn = -(length(max(kwsQq, 0.0)) + min(max(kwsQq.x, kwsQq.y), 0.0) - 0.1);
          float kwsGr = 1.0 - smoothstep(0.028 - kwsPw, 0.028 + kwsPw, kwsIn);
          float kwsTv = kwsH(kwsSid);
          vec3 kwsStone = mix(vec3(1.0, 0.975, 0.965), vec3(0.965, 0.915, 0.985), kwsTv) * (1.0 + 0.05 * (1.0 - smoothstep(0.03, 0.12, kwsIn)));
          vec3 kwsPat = mix(kwsStone, vec3(0.80, 0.71, 0.91), kwsGr);
          float kwsCurb = smoothstep(20.95 - kwsPw, 20.95 + kwsPw, kwsPd) + (1.0 - smoothstep(-15.25 - kwsPw, -15.25 + kwsPw, vKwsWp.z));
          kwsPat = mix(kwsPat, vec3(0.84, 0.76, 0.96), clamp(kwsCurb, 0.0, 1.0));
          kwsPat = mix(kwsPat, vec3(0.95, 0.9, 0.96), smoothstep(0.06, 0.16, kwsPw));
          gl_FragColor.rgb *= mix(vec3(1.0), kwsPat, kwsPl);
          #endif
          // lilac in the shade: darker lit snow (cast shadows, the far side of drifts) leans to twilight lilac
          float kwsL = dot(gl_FragColor.rgb, vec3(0.299, 0.587, 0.114));
          gl_FragColor.rgb = mix(gl_FragColor.rgb, gl_FragColor.rgb * vec3(0.86, 0.76, 1.12), kwsMask * smoothstep(0.86, 0.5, kwsL));
          #ifndef KWS_LITE
          // ice sheen: blue-dominant surfaces (ice halfpipes, the rink) get a cool fresnel edge and soft vertical streaks
          float kwsIce = smoothstep(0.12, 0.3, max(vColor.b, vColor.g) - vColor.r);
          float kwsFr = pow(1.0 - clamp(abs(dot(normalize(normal + vec3(1e-5)), normalize(vViewPosition))), 0.0, 1.0), 3.0);
          float kwsStreak = smoothstep(0.6, 1.0, sin(vKwsWp.x * 1.7 + vKwsWp.z * 1.3 + vKwsWp.y * 0.6) * 0.5 + 0.5);
          gl_FragColor.rgb += vec3(0.75, 0.8, 1.0) * kwsIce * (kwsFr * 0.35 + kwsStreak * 0.07);
          // sparkle glints: sparse cells, a bright core with a small cross flare, twinkling with the view angle
          vec2 kwsCell = floor(vKwsWp.xz * 3.2);
          vec2 kwsF = fract(vKwsWp.xz * 3.2) - 0.5 - (vec2(kwsH(kwsCell + 3.1), kwsH(kwsCell + 7.7)) - 0.5) * 0.6;
          float kwsOn = step(0.93, fract(kwsH(kwsCell) * 37.0 + dot(normalize(vViewPosition), vec3(1.6, 1.1, 1.3))));
          float kwsCore = smoothstep(0.075, 0.0, length(kwsF)), kwsX = smoothstep(0.022, 0.0, min(abs(kwsF.x), abs(kwsF.y))) * smoothstep(0.2, 0.0, length(kwsF));
          gl_FragColor.rgb += vec3(1.0, 0.96, 0.9) * kwsOn * (kwsCore + 0.55 * kwsX) * kwsMask * (1.0 - smoothstep(5.0, 26.0, kwsDist));
          #endif
          #endif
          #include <dithering_fragment>`);
    };
  }

  /** Adds the sight-line dissolve to a world shader: fragments inside a thin cone from the lens to the kitty are
   * discarded in a stable screen-space dither (solid hole at the core, dithered edge). Same program count: shared
   * uniforms, no new defines. */
  seeThrough(sh) {
    Object.assign(sh.uniforms, this.seeU);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vKwsSee;')
      .replace('#include <project_vertex>', '#include <project_vertex>\n{ vec4 kwsW = vec4(transformed, 1.0);\n#ifdef USE_INSTANCING\nkwsW = instanceMatrix * kwsW;\n#endif\nvKwsSee = (modelMatrix * kwsW).xyz; }');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vKwsSee;\nuniform vec3 uKwsCam, uKwsHero;')
      .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
        if (vKwsSee.y >= uKwsHero.y - 0.72) { vec3 kd = uKwsHero - uKwsCam; float kL = max(length(kd), 0.1), kt = dot(vKwsSee - uKwsCam, kd) / (kL * kL);
          // a cone from the lens (0.45 m) that is wider than the kitty where it reaches her (1.25 m), only in front of
          // her (0.35 m short of her centre) and above her paws, so the snow she stands on stays whole
          float kr = length(vKwsSee - uKwsCam - kd * clamp(kt, 0.0, 1.0)), kR = mix(0.45, 1.25, clamp(kt, 0.0, 1.0));
          float kA = (1.0 - smoothstep(kR * 0.6, kR, kr)) * step(0.0, kt) * step(kt, 1.0 - 0.35 / kL);
          if (kA > fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))))) discard; }`);
  }

  buildGround() {
    const T = window.THREE, g = new T.BufferGeometry(), B = prebakeGround(); // usually already baked while three.js downloaded
    g.setIndex(new T.BufferAttribute(B.idx, 1)); g.setAttribute('position', new T.BufferAttribute(B.pos, 3));
    g.setAttribute('color', new T.BufferAttribute(B.col, 3)); g.setAttribute('normal', new T.BufferAttribute(B.nor, 3));
    const m = new T.Mesh(g, this.groundMat); m.receiveShadow = true; this.add(m); this.keep(g); this.ground = m;
  }

  buildZones() {
    const T = window.THREE;
    for (const zone of [1, 2, 3]) this.buildZone(zone);
    // frosted barrier on the edge of each locked zone
    const bg = new Mesher(), frost = C('#bfeaff');
    for (let z = -66; z < 28; z += 4) bg.quad([28.5, 0, z], [28.5, 0, z + 4], [28.5, 3 + (z % 8 ? 0.4 : 0), z + 4], [28.5, 3 + (z % 8 ? 0.4 : 0), z], frost);
    for (let x = -66; x < 28.5; x += 4) bg.quad([x, 0, 28.5], [x + 4, 0, 28.5], [x + 4, 3, 28.5], [x, 3, 28.5], frost);
    // forceSinglePass: a transparent DoubleSide material otherwise draws twice and rebuilds its program lookup every frame
    this.barrierMat = this.keep(new T.MeshStandardMaterial({ vertexColors: true, transparent: true, opacity: 0.55, side: T.DoubleSide, forceSinglePass: true, roughness: 0.2, emissive: new T.Color('#7fd8ff'), emissiveIntensity: 0.25, depthWrite: false }));
    this.barrier = this.add(new T.Mesh(bg.build(), this.barrierMat)); this.keep(this.barrier.geometry);
  }

  fence(ms) {
    const T = window.THREE;
    for (let i = -66; i <= 66; i += 3) for (const [x, z] of [[i, -66.5], [i, 66.5], [-66.5, i], [66.5, i]]) {
      ms.put(shape(T.CylinderGeometry, 0.14, 0.14, 1.4, 6), M(x, 0.7, z), C(i % 6 ? PAL.coral : PAL.gold));
    }
    for (const [x, z, ry] of [[0, -66.5, 0], [0, 66.5, 0], [-66.5, 0, Math.PI / 2], [66.5, 0, Math.PI / 2]]) ms.put(shape(T.BoxGeometry, 133, 0.18, 0.18), M(x, 1.25, z, 0, ry), C(PAL.white));
  }

  /** Benches, lamps, gift boxes and snowmen so no area looks empty. */
  buildZone(zone) {
    const T = window.THREE, ms = new Mesher(); postsAt.clear();
    for (const s of SURFACES) {
      if (s.zone !== zone) continue;
      if (s.type === 'ramp') rampMesh(ms, s);
      else if (s.type === 'box' && !['roof', 'chalet', 'gearStand'].includes(s.id)) boxMesh(ms, s.x0, s.x1, s.z0, s.z1, 0, s.h, PAL[s.col] || PAL.teal, PAL.white);
    }
    for (const r of RAILS) if (r.zone === zone) railMesh(ms, r);
    if (zone === 1) { houseMesh(ms); chaletMesh(ms); globeBase(ms); this.fence(ms); this.decor(ms, 1); }
    if (zone === 2) { craneMesh(ms); this.decor(ms, 2); this.waterfallRock(ms); }
    if (zone === 3) { megaSupports(ms); soccerMesh(ms); this.decor(ms, 3); } // the lodge box comes from SURFACES (a second copy here doubled every face)
    const mesh = new T.Mesh(ms.build(), this.mat); mesh.castShadow = true; mesh.receiveShadow = true; this.keep(mesh.geometry);
    this.add(mesh, zone); this['zone' + zone] = mesh;
    if (ms.rim) {
      const rm = new Mesher(), warm = C('#ffe0c2'); for (const q of ms.rim) rm.quad(q[0], q[1], q[2], q[3], warm);
      this.rimMat = this.rimMat || this.keep(new T.MeshBasicMaterial({ vertexColors: true }));
      this.add(new T.Mesh(this.keep(rm.build()), this.rimMat), zone);
    }
  }

  decor(ms, zone) {
    const T = window.THREE;
    const spots = DECOR[zone];
    spots.forEach(([x, z], i) => {
      const k = i % 4;
      if (k === 0) { // lamp post with warm globe
        ms.put(shape(T.CylinderGeometry, 0.1, 0.14, 3.6, 8), M(x, 1.8, z), C(PAL.navy));
        ms.put(shape(T.SphereGeometry, 0.34, 12, 8), M(x, 3.8, z), C(PAL.window));
      } else if (k === 1) { // snowman
        ms.put(shape(T.SphereGeometry, 0.8, 14, 10), M(x, 0.7, z), C(PAL.white)); ms.put(shape(T.SphereGeometry, 0.55, 14, 10), M(x, 1.75, z), C(PAL.white));
        ms.put(shape(T.ConeGeometry, 0.08, 0.4, 6), M(x, 1.8, z + 0.6, Math.PI / 2), C('#ff8f3a')); ms.put(shape(T.TorusGeometry, 0.42, 0.1, 6, 16), M(x, 1.35, z, Math.PI / 2), C(PAL.coral));
        ms.put(shape(T.CylinderGeometry, 0.32, 0.32, 0.5, 10), M(x, 2.45, z), C(PAL.navy));
      } else if (k === 2) { // gift stack
        ms.put(shape(T.BoxGeometry, 1.2, 1, 1.2), M(x, 0.5, z, 0, 0.3), C(PAL.violet)); ms.put(shape(T.BoxGeometry, 0.8, 0.7, 0.8), M(x + 0.1, 1.35, z, 0, 0.9), C(PAL.gold));
        ms.put(shape(T.BoxGeometry, 1.25, 0.16, 0.2), M(x, 1.02, z, 0, 0.3), C(PAL.white));
      } else { // bench
        ms.put(shape(T.BoxGeometry, 2.4, 0.16, 0.7), M(x, 0.55, z, 0, 0.5), C(PAL.wood)); ms.put(shape(T.BoxGeometry, 2.4, 0.6, 0.12), M(x - 0.15, 0.9, z + 0.28, 0, 0.5), C(PAL.wood));
        ms.put(shape(T.BoxGeometry, 2.4, 0.08, 0.6), M(x, 0.67, z, 0, 0.5), C(PAL.white));
      }
    });
  }

  waterfallRock(ms) {
    const T = window.THREE;
    ms.put(shape(T.DodecahedronGeometry, 5, 0), M(47.5, 2, -30, 0, 0.4, 0, 1.8, 1.4, 0.8), (x, y) => (y > 4.5 ? C(PAL.white) : C('#7d9bb8')));
    ms.put(shape(T.DodecahedronGeometry, 2.4, 0), M(40, 0.6, -27, 0.3, 0.2), C('#8eaac4'));
    ms.put(shape(T.DodecahedronGeometry, 2.4, 0), M(55, 0.6, -27, 0.1, 1.2), C('#8eaac4'));
  }

  buildPines(quality) {
    const T = window.THREE, ms = new Mesher(); pineGeo(ms, 0, 0, 0, 1);
    const g = ms.build(); this.keep(g);
    const spots = pineSpotsFor(quality), n = spots.length;
    this.windU = { value: 0 };
    const windPatch = '#include <begin_vertex>\n float ph = instanceMatrix[3].x * 0.3 + instanceMatrix[3].z * 0.2; transformed.x += sin(uTime * 1.3 + ph) * 0.03 * position.y * position.y / 5.0; transformed.z += cos(uTime * 1.1 + ph) * 0.02 * position.y * position.y / 5.0;';
    const mat = this.keep(this.mat.clone());
    mat.customProgramCacheKey = () => 'kws-pines-wind';
    mat.onBeforeCompile = (sh) => {
      sh.uniforms.uTime = this.windU; this.seeThrough(sh);
      sh.vertexShader = 'uniform float uTime;\n' + sh.vertexShader.replace('#include <begin_vertex>', windPatch);
    };
    const depthMat = this.keep(new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking }));
    depthMat.customProgramCacheKey = () => 'kws-pines-depth';
    depthMat.onBeforeCompile = (sh) => {
      sh.uniforms.uTime = this.windU;
      sh.vertexShader = 'uniform float uTime;\n' + sh.vertexShader.replace('#include <begin_vertex>', windPatch);
    };
    const im = new T.InstancedMesh(g, mat, n); im.castShadow = true; im.customDepthMaterial = depthMat;
    for (let i = 0; i < n; i++) { const [x, z, s] = spots[i]; im.setMatrixAt(i, M(x, 0, z, 0, hash(x, z) * 6, 0, s, s, s)); }
    im.instanceMatrix.needsUpdate = true; im.computeBoundingSphere(); this.add(im); this.pines = im;
  }

  buildPickups() {
    const T = window.THREE;
    // coins
    this.coins = coinSpots().map((c) => ({ ...c, taken: false, back: 0 }));
    const cg = this.keep(new T.CylinderGeometry(0.42, 0.42, 0.1, 18)); cg.rotateX(Math.PI / 2);
    const cm = this.keep(new T.MeshStandardMaterial({ color: '#ffcf33', emissive: '#ff9f1a', emissiveIntensity: 0.45, roughness: 0.3, metalness: 0.6 }));
    this.coinMesh = this.add(new T.InstancedMesh(cg, cm, this.coins.length)); this.coinMesh.frustumCulled = false;
    // bags
    const bm = new Mesher();
    bm.put(shape(T.SphereGeometry, 0.62, 16, 12), M(0, 0.55, 0, 0, 0, 0, 1, 0.95, 0.9), C(PAL.coral));
    bm.put(shape(T.CylinderGeometry, 0.16, 0.3, 0.3, 10), M(0, 1.15, 0), C(PAL.coral2));
    bm.put(shape(T.TorusGeometry, 0.24, 0.07, 6, 16), M(0, 1.02, 0, Math.PI / 2), C(PAL.gold));
    bm.put(shape(T.OctahedronGeometry, 0.28, 0), M(0, 0.6, 0.56, 0, 0, 0, 1, 1, 0.3), C(PAL.white));
    this.bagMesh = this.add(new T.InstancedMesh(this.keep(bm.build()), this.glow, BAGS.length)); this.bagMesh.frustumCulled = false;
    // gates (time trial)
    const gm = new Mesher();
    gm.put(shape(T.TorusGeometry, 2.4, 0.16, 8, 28, Math.PI), M(0, 0, 0), C('#3fe6ff'));
    gm.put(shape(T.CylinderGeometry, 0.2, 0.26, 0.3, 10), M(2.4, 0.15, 0), C(PAL.navy)); gm.put(shape(T.CylinderGeometry, 0.2, 0.26, 0.3, 10), M(-2.4, 0.15, 0), C(PAL.navy));
    this.gateMat = this.keep(new T.MeshStandardMaterial({ vertexColors: true, emissive: '#2fd8ff', emissiveIntensity: 0.6, roughness: 0.3 }));
    this.gateMesh = this.add(new T.InstancedMesh(this.keep(gm.build()), this.gateMat, GATES.length));
    // letters M E O W
    const lm = this.keep(new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.28, metalness: 0.5, emissive: '#ffae1a', emissiveIntensity: 0.5 }));
    this.letters = LETTERS.map((L) => {
      const ms = new Mesher(), gold = C('#ffd23f'), bar = (x, y, w, h, rz = 0, d = 0.3) => ms.put(shape(T.BoxGeometry, w, h, d), M(x, y, 0, 0, 0, rz), gold); // uprights 0.34 deep, joined bars 0.3: no two front faces share a plane
      if (L.l === 'M') { bar(-0.6, 0, 0.3, 1.6, 0, 0.34); bar(0.6, 0, 0.3, 1.6, 0, 0.34); bar(-0.28, 0.25, 0.28, 1.0, 0.5); bar(0.28, 0.25, 0.28, 1.0, -0.5); }
      if (L.l === 'E') { bar(-0.45, 0, 0.3, 1.64, 0, 0.34); bar(0, 0.65, 1.0, 0.3); bar(-0.05, 0, 0.8, 0.28); bar(0, -0.65, 1.0, 0.3); }
      if (L.l === 'O') ms.put(shape(T.TorusGeometry, 0.62, 0.17, 10, 28), M(0, 0, 0, 0, 0, 0, 0.85, 1.1, 1), gold);
      if (L.l === 'W') { bar(-0.62, 0.05, 0.28, 1.6, -0.22, 0.34); bar(0.62, 0.05, 0.28, 1.6, 0.22, 0.34); bar(-0.2, -0.1, 0.26, 1.2, 0.35); bar(0.2, -0.1, 0.26, 1.2, -0.35); }
      ms.put(shape(T.TorusGeometry, 1.05, 0.05, 6, 32), M(0, 0, 0), C('#fff3b0'));
      const mesh = new T.Mesh(this.keep(ms.build()), lm); mesh.position.set(L.x, L.y, L.z); this.add(mesh);
      mesh.add(this.halo('#ffd65a', 3.6)); // soft gold glow so letters pop against the snow and sky
      return { ...L, mesh, taken: false };
    });
  }

  buildLandmarks() {
    const T = window.THREE;
    // snow globe dome with swirling snow
    this.dome = this.add(new T.Mesh(this.keep(new T.SphereGeometry(3.95, 32, 18, 0, Math.PI * 2, 0, Math.PI / 2)), this.keep(new T.MeshStandardMaterial({ color: '#d8f6ff', transparent: true, opacity: 0.22, roughness: 0.05, metalness: 0.2, depthWrite: false }))));
    this.dome.position.set(0, 2, 14);
    const sn = 160, sp = new Float32Array(sn * 3); this.globeSnow = [];
    for (let i = 0; i < sn; i++) this.globeSnow.push([hash(i, 1) * Math.PI * 2, 0.5 + hash(i, 2) * 2.8, hash(i, 3) * 3.2, 0.4 + hash(i, 4)]);
    const sg = this.keep(new T.BufferGeometry()); sg.setAttribute('position', new T.BufferAttribute(sp, 3));
    this.globePts = this.add(new T.Points(sg, this.keep(new T.PointsMaterial({ color: '#ffffff', size: 0.2, map: this.dotTex(), alphaTest: 0.05, transparent: true, opacity: 0.95, depthWrite: false }))));
    // vault crystal on the kiosk
    const vm = new Mesher();
    vm.put(shape(T.CylinderGeometry, 1.2, 1.4, 2.2, 12), M(0, 1.1, 0), (x, y, z, nx, ny) => (ny > 0.5 ? C(PAL.white) : C(PAL.navy)));
    this.vaultBase = this.add(new T.Mesh(this.keep(vm.build()), this.mat)); this.vaultBase.position.set(VAULT_POS.x, 0, VAULT_POS.z); this.vaultBase.castShadow = true;
    this.crystalMat = this.keep(new T.MeshStandardMaterial({ color: '#b9a6ff', emissive: '#7a5cf0', emissiveIntensity: 0.5, roughness: 0.15, metalness: 0.3, flatShading: true }));
    this.crystal = this.add(new T.Mesh(this.keep(new T.OctahedronGeometry(0.9, 0)), this.crystalMat)); this.crystal.position.set(VAULT_POS.x, 3.4, VAULT_POS.z); this.crystal.scale.set(0.8, 1.3, 0.8);
    // unlock pads (instanced: one per zone)
    const pg = new Mesher();
    pg.put(shape(T.CylinderGeometry, 2.4, 2.6, 0.18, 32), M(0, 0.09, 0), (x, y, z, nx, ny) => (ny > 0.5 ? C('#ffd54f') : C('#c98a00')));
    pg.put(shape(T.TorusGeometry, 2.2, 0.12, 6, 32), M(0, 0.2, 0, Math.PI / 2), C('#fff3b0'));
    for (let i = 0; i < 3; i++) pg.put(shape(T.ConeGeometry, 0.4, 0.7, 4), M(0, 0.2, -0.9 + i * 0.8, Math.PI / 2, 0, 0, 1, 1, 0.3), C('#ff8f3a'));
    this.padMesh = this.add(new T.InstancedMesh(this.keep(pg.build()), this.glow, UNLOCK_PADS.length));
    UNLOCK_PADS.forEach((p, i) => this.padMesh.setMatrixAt(i, M(p.x, 0, p.z, 0, p.zone === 2 ? Math.PI / 2 : 0)));
    // turbo pads (zone 3)
    const tg = new Mesher();
    tg.put(shape(T.BoxGeometry, 3.4, 0.08, 3.4), M(0, 0.04, 0), C('#2fd8ff'));
    for (let i = 0; i < 3; i++) tg.put(shape(T.ConeGeometry, 0.7, 1, 3), M(0, 0.1, 1 - i * 0.9, -Math.PI / 2, 0, 0, 1, 1, 0.12), C(PAL.white));
    this.turboMat = this.keep(new T.MeshStandardMaterial({ vertexColors: true, emissive: '#2fd8ff', emissiveIntensity: 0.7 }));
    this.turbo = new T.InstancedMesh(this.keep(tg.build()), this.turboMat, TURBO_PADS.length);
    TURBO_PADS.forEach((p, i) => { const y = p.z < 58 ? 9.5 * (58 - p.z) / 16 + 0.02 : 0; this.turbo.setMatrixAt(i, M(p.x, y, p.z, p.z < 58 ? -Math.atan(9.5 / 16) : 0, Math.PI)); });
    this.add(this.turbo, 3);
    // aurora ring + sky ribbons
    const rm = new Mesher();
    rm.put(shape(T.TorusGeometry, RING.r, 0.35, 12, 48), M(0, 0, 0), (x, y) => C(['#ff5f8f', '#ffca28', '#2fe0a0', '#4fb8ff', '#a77bff'][Math.floor((Math.atan2(y, x) + Math.PI) / (Math.PI * 2) * 5) % 5]));
    this.ring = this.add(new T.Mesh(this.keep(rm.build()), this.keep(new T.MeshStandardMaterial({ vertexColors: true, emissive: '#ffffff', emissiveIntensity: 0.35, roughness: 0.3 }))), 3);
    this.ring.position.set(RING.x, RING.y, RING.z);
    const ag = this.keep(new T.PlaneGeometry(90, 14, 40, 1));
    this.auroraU = { uTime: { value: 0 } };
    this.aurora = this.add(new T.Mesh(ag, this.keep(new T.ShaderMaterial({
      transparent: true, depthWrite: false, side: T.DoubleSide, forceSinglePass: true, blending: T.AdditiveBlending, uniforms: this.auroraU, fog: false,
      vertexShader: 'uniform float uTime; varying vec2 vu; void main(){ vu = uv; vec3 p = position; p.z += sin(p.x*0.08 + uTime*0.4)*6.0; p.y += sin(p.x*0.05 + uTime*0.3)*2.0; gl_Position = projectionMatrix*modelViewMatrix*vec4(p,1.0); }',
      fragmentShader: 'uniform float uTime; varying vec2 vu; void main(){ float a = smoothstep(0.0,0.5,vu.y)*smoothstep(1.0,0.5,vu.y); vec3 c = mix(vec3(0.2,1.0,0.7), vec3(0.6,0.4,1.0), vu.x + 0.2*sin(uTime*0.5)); gl_FragColor = vec4(c, a*0.16); }'
    }))));
    this.aurora.position.set(0, 46, 90);
    // waterfall ribbon
    this.fallU = { uTime: { value: 0 } };
    const fg = this.keep(new T.PlaneGeometry(6, 7, 1, 8));
    this.fall = this.add(new T.Mesh(fg, this.keep(new T.ShaderMaterial({
      transparent: true, uniforms: this.fallU,
      vertexShader: 'varying vec2 vu; void main(){ vu = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
      fragmentShader: 'uniform float uTime; varying vec2 vu; void main(){ float s = sin(vu.x*40.0 + sin(vu.x*9.0)*3.0)*0.5+0.5; float f = fract(vu.y*3.0 + uTime*1.2 + s*0.3); vec3 c = mix(vec3(0.35,0.75,0.95), vec3(0.85,0.97,1.0), smoothstep(0.6,1.0,f)*0.8 + s*0.15); gl_FragColor = vec4(c, 0.92); }'
    }))), 2);
    this.fall.position.set(47.5, 3, -26.2);
    // soccer ball + net
    const ballG = new Mesher();
    ballG.put(shape(T.SphereGeometry, SOCCER.ball.r, 24, 16), M(), (x, y, z) => (Math.abs(y) < 0.18 || Math.abs(x) < 0.16 ? C(PAL.coral) : Math.abs(z) < 0.16 ? C(PAL.gold) : C('#eaf8ff')));
    this.ballMat = this.keep(new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, transparent: true, opacity: 1 }));
    this.ball = this.add(new T.Mesh(this.keep(ballG.build()), this.ballMat), 3); this.ball.castShadow = true;
    this.ballState = { x: SOCCER.ball.x, z: SOCCER.ball.z, vx: 0, vz: 0, spinX: 0, spinZ: 0 };
    const g = SOCCER.goal;
    this.net = this.add(new T.Mesh(this.keep(new T.BoxGeometry(g.x1 - g.x0, 2.6, g.z1 - g.z0)), this.keep(new T.MeshStandardMaterial({ color: '#ffffff', transparent: true, opacity: 0.28, wireframe: true }))), 3);
    this.net.position.set((g.x0 + g.x1) / 2, 1.3, (g.z0 + g.z1) / 2);
    // cocoa tray
    const cm = new Mesher();
    cm.put(shape(T.CylinderGeometry, 0.5, 0.5, 0.06, 16), M(0, 0, 0), C(PAL.gold));
    cm.put(shape(T.CylinderGeometry, 0.2, 0.17, 0.36, 12), M(0, 0.2, 0), C(PAL.white));
    cm.put(shape(T.CylinderGeometry, 0.17, 0.17, 0.02, 12), M(0, 0.37, 0), C('#7a4526'));
    cm.put(shape(T.SphereGeometry, 0.09, 8, 6), M(0.05, 0.42, 0), C(PAL.white));
    this.cocoa = this.add(new T.Mesh(this.keep(cm.build()), this.mat)); this.cocoa.position.set(COCOA.pick.x, 1.05, COCOA.pick.z);
    this.setLocked(2, true); this.setLocked(3, true);
  }

  /** Locked zones stay visible behind the frost wall as a teaser; unlocking pops them up with an elastic bounce. */
  setLocked(zone, locked, animate) {
    if (!locked && animate) for (const o of this.zoneObjs[zone]) { o.scale.y = 0.01; o.userData.pop = 0; o.updateMatrix(); }
    this.coins.forEach((c) => { if (c.zone === zone) c.hidden = locked; });
    this.refreshBarrier();
  }

  /** Rebuilds the barrier wall to cover only zones still locked. */
  refreshBarrier() {
    const T = window.THREE, bg = new Mesher(), frost = C('#bfeaff');
    if (this.W.locked[2]) for (let z = -66; z < 66; z += 4) bg.quad([28.5, 0, z], [28.5, 0, z + 4], [28.5, 3, z + 4], [28.5, 3, z], frost);
    if (this.W.locked[3]) for (let x = -66; x < 28.5; x += 4) bg.quad([x, 0, 28.5], [x + 4, 0, 28.5], [x + 4, 3, 28.5], [x, 3, 28.5], frost);
    const old = this.barrier.geometry; this.barrier.geometry = bg.p.length ? bg.build() : new T.BufferGeometry(); old.dispose();
    this.barrier.visible = bg.p.length > 0;
    this.disposables = this.disposables.filter((d) => d !== old); this.disposables.push(this.barrier.geometry);
  }

  /** Animations: spinning pickups, swirling globe snow, waterfall, aurora, pine sway, zone pop-ups, the ball. */
  update(dt, t, letterTaken, bagTaken, gateNext, padStates) {
    const T = window.THREE, m = this._m || (this._m = new T.Matrix4()), q = this._q || (this._q = new T.Quaternion()), e = this._e || (this._e = new T.Euler()), v = this._v || (this._v = new T.Vector3()), s = this._s || (this._s = new T.Vector3());
    this.t = t;
    for (let i = 0; i < this.coins.length; i++) {
      const c = this.coins[i];
      if (c.taken && t > c.back) c.taken = false;
      const show = !c.taken && !c.hidden;
      if (!show) { if (c.off) continue; c.off = true; } else c.off = false; // a hidden coin is zeroed once, not every frame
      e.set(0, t * 2.4 + i, 0); q.setFromEuler(e); v.set(c.x, c.y + Math.sin(t * 2 + i) * 0.12, c.z); s.setScalar(show ? this.nearFade(c.x, c.y, c.z) : 0);
      m.compose(v, q, s); this.coinMesh.setMatrixAt(i, m);
    }
    this.coinMesh.instanceMatrix.needsUpdate = true;
    BAGS.forEach((b, i) => { e.set(0, t * 1.2 + i, Math.sin(t * 2 + i) * 0.1); q.setFromEuler(e); v.set(b.x, b.y - 0.5 + Math.sin(t * 1.6 + i) * 0.15, b.z); const hid = bagTaken(i) || (this.W.locked[b.x > 28 ? 2 : b.z > 28 ? 3 : 1]); s.setScalar(hid ? 0 : 1.1 * this.nearFade(b.x, b.y, b.z, 1.4)); m.compose(v, q, s); this.bagMesh.setMatrixAt(i, m); });
    this.bagMesh.instanceMatrix.needsUpdate = true;
    if (gateNext >= 0 || this._lastGateNext !== gateNext) {
      this._lastGateNext = gateNext;
      GATES.forEach((g, i) => { const on = gateNext === i; e.set(0, g.yaw, 0); q.setFromEuler(e); v.set(g.x, 0, g.z); s.setScalar(gateNext < 0 ? (i === 0 ? 1 : 0.85) : on ? 1 + 0.06 * Math.sin(t * 8) : i < gateNext ? 0.0 : 0.85); m.compose(v, q, s); this.gateMesh.setMatrixAt(i, m); });
      this.gateMesh.instanceMatrix.needsUpdate = true;
    }
    for (const L of this.letters) { L.mesh.visible = !letterTaken(L.l); L.mesh.rotation.y = t * 1.6; L.mesh.position.y = L.y + Math.sin(t * 2 + L.x) * 0.18; L.mesh.scale.setScalar(this.nearFade(L.x, L.y, L.z, 2.2, 0.9)); }
    const padKey = padStates.join(',');
    if (padKey !== this._lastPadKey || padStates.includes('ready')) {
      this._lastPadKey = padKey;
      UNLOCK_PADS.forEach((p, i) => { const st = padStates[i]; e.set(0, p.zone === 2 ? Math.PI / 2 : 0, 0); q.setFromEuler(e); v.set(p.x, 0, p.z); s.set(st === 'open' ? 0 : 1, st === 'ready' ? 1 + 0.4 * (0.5 + 0.5 * Math.sin(t * 6)) : 1, st === 'open' ? 0 : 1); m.compose(v, q, s); this.padMesh.setMatrixAt(i, m); });
      this.padMesh.instanceMatrix.needsUpdate = true;
    }
    this.glow.emissiveIntensity = 0.45 + 0.2 * Math.sin(t * 4);
    // globe snow swirl
    // globe snow swirl: only near the globe (within 38 m of the lens), every 2nd frame
    const cp = this.camP, gd = cp ? Math.hypot(cp.x, cp.y - 2, cp.z - 14) : 0;
    if (!this.gInit || (gd < 38 && (this.gFrame = (this.gFrame || 0) + 1) % 2 === 0)) { this.gInit = true;
      const P = this.globePts.geometry.attributes.position;
      for (let i = 0; i < this.globeSnow.length; i++) { const g = this.globeSnow[i], a = g[0] + t * 0.6 * g[3], r = g[1], yy = 2.3 + ((g[2] + t * 0.25 * g[3]) % 3.2); P.setXYZ(i, Math.cos(a) * r, yy, 14 + Math.sin(a) * r); }
      P.needsUpdate = true;
    }
    this.crystal.rotation.y = t * 0.8; this.crystal.position.y = 3.4 + Math.sin(t * 1.5) * 0.2;
    this.ring.rotation.z = t * 0.5;
    this.fallU.uTime.value = t; this.auroraU.uTime.value = t; if (this.windU) this.windU.value = t;
    this.turboMat.emissiveIntensity = 0.5 + 0.4 * Math.sin(t * 7);
    for (let z = 2; z <= 3; z++) for (const o of this.zoneObjs[z]) if (o.userData.pop !== undefined) {
      o.userData.pop += dt; const k = Math.min(1, o.userData.pop / 0.9), el = 1 + Math.sin(k * Math.PI * 2.5) * (1 - k) * 0.35;
      o.scale.y = Math.max(0.01, k * el); if (k >= 1) { o.scale.y = 1; delete o.userData.pop; } o.updateMatrix();
    }
  }

  /** Weak phones: the snow keeps its colour and lilac shade but drops grain, ripples, ice sheen and glints. */
  setLiteSnow(on) {
    for (const m of [this.mat, this.groundMat]) {
      const has = !!(m.defines && m.defines.KWS_LITE); if (has === on) continue;
      m.defines = Object.assign({}, m.defines); if (on) m.defines.KWS_LITE = 1; else delete m.defines.KWS_LITE; m.needsUpdate = true;
    }
  }

  /** 0..1 scale for a small pickup by its distance to the lens: shrinks away inside 3.5 m so nothing clips the camera. */
  nearFade(x, y, z, size = 0.84, frac = 0.45) {
    const c = this.camP; if (!c) return 1;
    const ex = x - c.x, ey = y - c.y, ez = z - c.z, d = Math.sqrt(ex * ex + ey * ey + ez * ez), k = Math.min(1, Math.max(0, (d - 1.5) / 2));
    // never larger on screen than the kitty: cap a pickup's projected size at a fraction of the hero's height (1.7 m): coins and bags under half, letters just under
    const cap = this.heroD ? Math.min(1, (frac * 1.7 / this.heroD) / (size / Math.max(d, 0.1))) : 1;
    return Math.min(k * k * (3 - 2 * k), cap);
  }

  /** Camera occlusion: the giant snowball fades to a ghost while it sits near the lens or between the lens and the
   * skater (tx, ty, tz), so it never hides the kitty or the action buttons; pickups read camP in update(). */
  occlude(cp, tx, ty, tz, dt) {
    this.camP = cp; this.heroD = Math.hypot(tx - cp.x, ty - cp.y, tz - cp.z);
    const b = this.ball.position, R = SOCCER.ball.r, dx = tx - cp.x, dy = ty - cp.y, dz = tz - cp.z, L2 = dx * dx + dy * dy + dz * dz || 1;
    const t = Math.min(1, Math.max(0, ((b.x - cp.x) * dx + (b.y - cp.y) * dy + (b.z - cp.z) * dz) / L2));
    const seg = Math.hypot(cp.x + dx * t - b.x, cp.y + dy * t - b.y, cp.z + dz * t - b.z), near = Math.hypot(b.x - cp.x, b.y - cp.y, b.z - cp.z);
    const want = seg < R + 0.8 || near < R + 4.5 ? 0.2 : 1, m = this.ballMat;
    m.opacity += (want - m.opacity) * Math.min(1, dt * 10);
    m.depthWrite = m.opacity > 0.97;
    this.ball.castShadow = m.opacity > 0.5;
  }

  /** Pushes the giant snowball (skater bumps it); returns true when it rolls into the goal. */
  updateBall(dt, sx, sz, svx, svz, onGround) {
    const b = this.ballState, R = SOCCER.ball.r, p = SOCCER.pitch, g = SOCCER.goal;
    if (this.W.locked[3]) return false;
    const dx = b.x - sx, dz = b.z - sz, d = Math.hypot(dx, dz);
    if (d < R + 0.7 && onGround) { const k = Math.max(4, Math.hypot(svx, svz) * 1.25); b.vx = dx / d * k + svx * 0.3; b.vz = dz / d * k + svz * 0.3; }
    b.x += b.vx * dt; b.z += b.vz * dt; const fr = Math.pow(0.55, dt); b.vx *= fr; b.vz *= fr;
    if (b.x < p.x0 + R) { b.x = p.x0 + R; b.vx = Math.abs(b.vx) * 0.7; } if (b.x > p.x1 - R) { b.x = p.x1 - R; b.vx = -Math.abs(b.vx) * 0.7; }
    if (b.z < p.z0 + R) { b.z = p.z0 + R; b.vz = Math.abs(b.vz) * 0.7; }
    const inGoal = b.x > g.x0 && b.x < g.x1 && b.z > g.z0 - 0.2;
    if (!inGoal && b.z > p.z1 - R) { b.z = p.z1 - R; b.vz = -Math.abs(b.vz) * 0.7; }
    this.ball.position.set(b.x, R, b.z);
    this.ball.rotation.x += b.vz * dt / R; this.ball.rotation.z -= b.vx * dt / R;
    if (inGoal && b.z > g.z0 + 0.6) { b.x = SOCCER.ball.x; b.z = SOCCER.ball.z; b.vx = b.vz = 0; return true; }
    return false;
  }

  dispose() {
    for (const o of this.addedObjs) {
      this.scene.remove(o);
      if (o && o.isInstancedMesh && o.dispose) o.dispose();
    }
    this.addedObjs.length = 0;
    for (const d of this.disposables) if (d && d.dispose) d.dispose();
    this.disposables.length = 0;
  }
}

// ---- NPC skaters: 4 (low tier) or 6 riders that act like real players. Four instanced meshes (tinted jacket, body,
// tinted deck, tinted helmet or beanie) = 4 draw calls for all of them, no per-frame allocation.
// Each rider runs a small state machine: GO (cruise to a spot, a ramp or a rail, steering around props), RAMP (ride a real
// ramp, crouch, launch), AIR (ballistic, kickflip / 360 / backflip, squash on landing), HOP + RAIL (ollie onto a real
// rail and grind it sideways), STOP (rest 1-2 s). REACT: near the player they ollie and spin; they keep a soft distance
// from the player and each other and are pushed out of every solid (the player's own pushOut), so none passes through a prop.
const NPC_MAX = 6;
const NPC_COATS = ['#ff7eb3', '#ffca28', '#2fe0a0', '#4fb8ff', '#b28dff', '#ff8a5c'];
const NPC_DECKS = ['#2fd0c0', '#ff5d8f', '#ffd23f', '#7c6cff', '#f4f4ff', '#ff9f43'];
const NPC_HATS = [['#1f3b73', 0.86], ['#ffffff', 1.3], ['#e8323c', 0.86], ['#ffca28', 1.3], ['#2fe0a0', 0.86], ['#ff7eb3', 1.3]]; // helmet (flat) or beanie (tall)
// open spots to cruise between: [x, z, zone] (zone 2 and 3 spots are used once that zone is open)
const NPC_SPOTS = [[-10, -14, 1], [14, -26, 1], [22, 10, 1], [10, 24, 1], [-24, 24, 1], [-30, 4, 1], [-2, -2, 1], [-14, -22, 1],
  [38, -12, 2], [50, 6, 2], [36, 26, 2], [54, -8, 2], [8, 38, 3], [-16, 40, 3], [12, 48, 3], [-4, 34, 3]];
const NPC_GRAV = 16;
const NPC_START = [[-2, -2], [-10, -14], [14, -26], [22, 10], [-24, 24], [-30, 4]];

export class GhostSkaters {
  /** n: riders shown (4 on the low tier, 6 otherwise); setCount changes it later. */
  constructor(scene, W, n = NPC_MAX) {
    const T = window.THREE; this.W = W; this.scene = scene;
    const body = new Mesher(), coat = new Mesher(), deck = new Mesher(), hat = new Mesher(), skin = C('#ffd9bf'), white = C('#ffffff');
    coat.put(shape(T.CapsuleGeometry, 0.3, 0.35, 6, 12), M(0, 0.95, 0), white);
    coat.put(shape(T.CapsuleGeometry, 0.09, 0.32, 4, 8), M(0.36, 0.95, 0.04, 0, 0, 1.1), white); coat.put(shape(T.CapsuleGeometry, 0.09, 0.32, 4, 8), M(-0.36, 0.95, 0.04, 0, 0, -1.1), white);
    body.put(shape(T.SphereGeometry, 0.42, 16, 12), M(0, 1.55, 0, 0, 0, 0, 1, 0.95, 0.95), skin);
    body.put(shape(T.ConeGeometry, 0.13, 0.26, 6), M(0.24, 2.02, 0, 0, 0, -0.35), C(PAL.coral)); body.put(shape(T.ConeGeometry, 0.13, 0.26, 6), M(-0.24, 2.02, 0, 0, 0, 0.35), C(PAL.coral));
    body.put(shape(T.SphereGeometry, 0.06, 8, 6), M(0.14, 1.6, 0.38), C('#2a1a12')); body.put(shape(T.SphereGeometry, 0.06, 8, 6), M(-0.14, 1.6, 0.38), C('#2a1a12'));
    body.put(shape(T.CapsuleGeometry, 0.1, 0.4, 4, 8), M(0.14, 0.42, 0, 0.2), C(PAL.navy)); body.put(shape(T.CapsuleGeometry, 0.1, 0.4, 4, 8), M(-0.14, 0.42, 0, -0.2), C(PAL.navy));
    hat.put(shape(T.SphereGeometry, 0.44, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2.2), M(0, 1.6, -0.02), white);
    hat.put(shape(T.SphereGeometry, 0.13, 10, 8), M(0, 2.06, -0.02), C('#f2f2f2')); // pom / vent cap
    deck.put(shape(T.BoxGeometry, 0.42, 0.05, 1.3), M(0, 0.12, 0), white);
    deck.put(shape(T.BoxGeometry, 0.3, 0.04, 0.3), M(0, 0.07, 0.4), C(PAL.metal)); deck.put(shape(T.BoxGeometry, 0.3, 0.04, 0.3), M(0, 0.07, -0.4), C(PAL.metal));
    for (const [x, z] of [[0.16, 0.42], [-0.16, 0.42], [0.16, -0.42], [-0.16, -0.42]]) deck.put(shape(T.CylinderGeometry, 0.06, 0.06, 0.06, 8), M(x, 0.04, z, 0, 0, Math.PI / 2), C(PAL.gold));
    this.mat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.7 });
    const mk = (ms) => { const im = new T.InstancedMesh(ms.build(), this.mat, NPC_MAX); im.castShadow = false; im.frustumCulled = false; scene.add(im); return im; };
    this.coatMesh = mk(coat); this.bodyMesh = mk(body); this.deckMesh = mk(deck); this.hatMesh = mk(hat);
    this.meshes = [this.coatMesh, this.bodyMesh, this.deckMesh, this.hatMesh];
    this.hatLocal = [];
    for (let i = 0; i < NPC_MAX; i++) {
      this.coatMesh.setColorAt(i, C(NPC_COATS[i])); this.bodyMesh.setColorAt(i, white); this.deckMesh.setColorAt(i, C(NPC_DECKS[i])); this.hatMesh.setColorAt(i, C(NPC_HATS[i][0]));
      const sy = NPC_HATS[i][1]; this.hatLocal.push(new T.Matrix4().makeScale(1, sy, 1).setPosition(0, 1.6 * (1 - sy), 0)); // scaled about the head
    }
    // ramps a rider can launch from (rising kick / straight ramps) and rails it can grind, from the real park layout
    this.ramps = W.surfs.filter((s) => s.type === 'ramp' && (s.prof === 'kick' || s.prof === 'lin') && s.h1 > s.h0);
    this.st = [];
    for (let i = 0; i < NPC_MAX; i++) {
      const [x, z] = NPC_START[i];
      this.st.push({ i, ph: 'GO', mode: 'GROUND', x, y: 0, z, yaw: i * 1.1, speed: 4, vx: 0, vy: 0, vz: 0, tx: x, tz: z, plan: 'spot', arrive: 2.5, ref: null,
        cruise: 6, timer: 0, legT: 0, probeT: i * 0.05, avoid: 0, turn: 0, s: 0, L: 0, lat: 0, dx: 0, dz: 1, airT: 0, airDur: 1, trick: '', crouch: 0, landT: 0,
        react: 2 + i, ollieCool: 3 + i, rail: null, trickNext: '', hx: 0, hy: 0, hz: 0 });
    }
    this.g = { y: 0 }; this.rp = { x: 0, y: 0, z: 0, dx: 0, dz: 1, slope: 0 };
    this.m = new T.Matrix4(); this.m2 = new T.Matrix4(); this.dm = new T.Matrix4(); this.q = new T.Quaternion(); this.e = new T.Euler(0, 0, 0, 'YXZ'); this.v = new T.Vector3(); this.c = new T.Vector3(); this.s = new T.Vector3(1, 1, 1);
    this.onGrind = null; this.setCount(n);
    for (const st of this.st) this.next(st);
  }

  /** Riders shown: 4 on the low tier, 6 on med and high. */
  setCount(n) { this.n = Math.max(0, Math.min(NPC_MAX, n)); for (const im of this.meshes) im.count = this.n; }
  /** Sun shadows only on the high tier. */
  setShadows(on) { for (const im of this.meshes) im.castShadow = on; }

  /** True when a rider standing at (x, z) with feet at y would be inside a prop, a locked zone or a wall. */
  bad(x, z, y) {
    const W = this.W; if (blocked(W, x, z)) return true;
    const S = W.solids;
    if (S) {
      for (let k = 0; k < S.c.length; k++) { const o = S.c[k]; if (y >= o.y1 - 0.25 || (o.zone && W.locked[o.zone])) continue; const dx = x - o.x, dz = z - o.z, r = o.r + 0.75; if (dx * dx + dz * dz < r * r) return true; }
      for (let k = 0; k < S.b.length; k++) { const b = S.b[k]; if (y >= b.y1 - 0.25) continue; if (x > b.x0 - 0.75 && x < b.x1 + 0.75 && z > b.z0 - 0.75 && z < b.z1 + 0.75) return true; }
    }
    return sampleGround(W, x, z, y, this.g).wall;
  }

  /** Picks what a rider does next: a ramp, a rail, a spot, or a short rest. Zones still locked are left out. */
  next(st) {
    const W = this.W, r = Math.random(), open = (z) => !W.locked[z];
    st.cruise = 5 + Math.random() * 4; st.legT = 0; st.ph = 'GO'; st.mode = 'GROUND';
    const near = (list, pos) => { // a random pick among the three nearest open choices
      let a = -1, b = -1, c = -1, da = 1e9, db = 1e9, dc = 1e9;
      for (let k = 0; k < list.length; k++) { const p = pos(list[k]); if (!p) continue; const d = Math.hypot(p[0] - st.x, p[1] - st.z); if (d < 3) continue;
        if (d < da) { c = b; dc = db; b = a; db = da; a = k; da = d; } else if (d < db) { c = b; dc = db; b = k; db = d; } else if (d < dc) { c = k; dc = d; } }
      const pick = [a, b, c].filter((k) => k >= 0); return pick.length ? pick[Math.floor(Math.random() * pick.length)] : -1;
    };
    if (r < 0.36) {
      const k = near(this.ramps, (s) => (open(s.zone) ? [s.x0 - s.dx * 5, s.z0 - s.dz * 5] : null));
      if (k >= 0) { const s = this.ramps[k]; st.plan = 'ramp'; st.ref = s; st.tx = s.x0 - s.dx * 5; st.tz = s.z0 - s.dz * 5; st.arrive = 1.4; return; }
    }
    if (r < 0.7) {
      const k = near(W.rails, (rl) => { if (!open(rl.zone)) return null; const g = rl.segs[0]; return [g.a[0] - g.dx / g.lxz * 3.5, g.a[2] - g.dz / g.lxz * 3.5]; });
      if (k >= 0) { const rl = W.rails[k], g = rl.segs[0]; st.plan = 'rail'; st.ref = rl; st.tx = g.a[0] - g.dx / g.lxz * 3.5; st.tz = g.a[2] - g.dz / g.lxz * 3.5; st.arrive = 1.2; return; }
    }
    if (r < 0.9) {
      const k = near(NPC_SPOTS, (p) => (open(p[2]) ? p : null));
      if (k >= 0) { st.plan = 'spot'; st.tx = NPC_SPOTS[k][0] + (Math.random() - 0.5) * 3; st.tz = NPC_SPOTS[k][1] + (Math.random() - 0.5) * 3; st.arrive = 2.5; return; }
    }
    st.ph = 'STOP'; st.timer = 1 + Math.random(); st.plan = 'spot';
  }

  /** Throws a rider into the air with a trick ('' = plain hop). */
  launch(st, dx, dz, v, vy, trick) {
    st.ph = 'AIR'; st.mode = 'AIR'; st.vx = dx * v; st.vz = dz * v; st.vy = vy; st.airT = 0; st.trick = trick; st.crouch = 0;
    st.airDur = (vy + Math.sqrt(vy * vy + 2 * NPC_GRAV * Math.max(0, st.y - sampleGround(this.W, st.x + st.vx * 0.6, st.z + st.vz * 0.6, st.y, this.g).y))) / NPC_GRAV;
  }

  /** Steering offset (rad) that keeps the way 2.2 m ahead clear: straight if it is, else the smallest turn that is. */
  steer(st, want) {
    const offs = [0, 0.5, -0.5, 1.0, -1.0, 1.6, -1.6, 2.4, -2.4];
    for (let k = 0; k < offs.length; k++) { const a = want + offs[k]; if (!this.bad(st.x + Math.sin(a) * 2.2, st.z + Math.cos(a) * 2.2, st.y)) return offs[k]; }
    return Math.PI;
  }

  /** Moves every rider one frame. (px, py, pz): the player, kept at a soft distance. */
  update(dt, t, px = 1e9, py = 0, pz = 1e9) {
    const W = this.W, g = this.g, n = this.n;
    for (let i = 0; i < n; i++) {
      const st = this.st[i];
      st.react -= dt; st.ollieCool -= dt; st.landT = Math.max(0, st.landT - dt); st.legT += dt;
      if (blocked(W, st.x, st.z)) { const [x, z] = NPC_START[i]; st.x = x; st.z = z; st.y = 0; this.next(st); } // its zone was locked again (reset)
      const ox = st.x, oz = st.z;
      switch (st.ph) {
        case 'STOP': {
          st.speed = Math.max(0, st.speed - 8 * dt); st.timer -= dt; st.turn = 0;
          if (Math.hypot(px - st.x, pz - st.z) < 10) { const w = Math.atan2(px - st.x, pz - st.z), d = Math.atan2(Math.sin(w - st.yaw), Math.cos(w - st.yaw)); st.yaw += d * Math.min(1, dt * 3); } // watch the player
          if (st.timer <= 0) this.next(st);
          break;
        }
        case 'GO': {
          const dx = st.tx - st.x, dz = st.tz - st.z, d = Math.hypot(dx, dz);
          if (d < st.arrive) { this.arrive(st); break; }
          if (st.legT > 16) { this.next(st); break; } // could not get there: something else
          const want = Math.atan2(dx, dz);
          if ((st.probeT -= dt) <= 0) { st.probeT = 0.3; st.avoid = this.steer(st, want); }
          const aim = want + st.avoid, da = Math.atan2(Math.sin(aim - st.yaw), Math.cos(aim - st.yaw)), turn = Math.max(-2.6, Math.min(2.6, da * 4));
          st.yaw += turn * dt; st.turn += (turn - st.turn) * Math.min(1, dt * 6);
          const slow = d < 6 ? 0.6 + d / 15 : 1; st.speed += (st.cruise * slow - st.speed) * Math.min(1, dt * 1.6);
          st.x += Math.sin(st.yaw) * st.speed * dt; st.z += Math.cos(st.yaw) * st.speed * dt;
          const gq = sampleGround(W, st.x, st.z, st.y, g);
          if (gq.wall || blocked(W, st.x, st.z)) { st.x = ox; st.z = oz; st.avoid += 1.2; st.speed *= 0.5; } else st.y = gq.y; // a wall or a locked zone: turn away
          if (st.ollieCool <= 0 && Math.random() < dt * 0.15) { st.ollieCool = 5 + Math.random() * 4; st.crouch = 0.14; } // a flat ollie now and then
          if (st.crouch > 0 && (st.crouch -= dt) <= 0) this.launch(st, Math.sin(st.yaw), Math.cos(st.yaw), st.speed, 5.2, Math.random() < 0.5 ? 'kickflip' : '');
          if (st.react <= 0 && Math.hypot(px - st.x, pz - st.z) < 5 && st.ph === 'GO') { st.react = 7 + Math.random() * 5; st.crouch = 0.12; st.ollieCool = 4; st.trickNext = '360'; } // show off near the player
          break;
        }
        case 'RAMP': {
          const s = st.ref; st.speed += ((s.h1 > 6 ? 11.5 : 9.5) - st.speed) * Math.min(1, dt * 2); st.s += st.speed * dt; st.lat *= Math.max(0, 1 - dt * 3);
          const ry = Math.atan2(s.dx, s.dz), da = Math.atan2(Math.sin(ry - st.yaw), Math.cos(ry - st.yaw)); st.yaw += da * Math.min(1, dt * 8); st.turn = da * 2;
          st.x = s.x0 + s.dx * st.s + s.px * st.lat; st.z = s.z0 + s.dz * st.s + s.pz * st.lat;
          if (st.s >= 0 && st.s <= s.L) { rampProfile(s, st.s / s.L, this.pr || (this.pr = [0, 0])); st.y = this.pr[0]; } else st.y = sampleGround(W, st.x, st.z, st.y + 0.6, g).y;
          st.crouch = st.s > s.L - 1.4 ? 0.1 : 0;
          if (st.s >= s.L) { const r = Math.random(); this.launch(st, s.dx, s.dz, st.speed, 5.5 + s.h1 * 0.22, s.h1 >= 3 && r < 0.4 ? 'backflip' : r < 0.7 ? 'kickflip' : '360'); }
          break;
        }
        case 'HOP': {
          st.timer += dt; const f = Math.min(1, st.timer / 0.36), rp = railPoint(st.rail, 0.3, this.rp);
          st.x = st.hx + (rp.x - st.hx) * f; st.z = st.hz + (rp.z - st.hz) * f; st.y = st.hy + (rp.y + 0.04 - st.hy) * f + Math.sin(f * Math.PI) * 0.7;
          const ry = Math.atan2(rp.dx, rp.dz) + Math.PI / 2, da = Math.atan2(Math.sin(ry - st.yaw), Math.cos(ry - st.yaw)); st.yaw += da * Math.min(1, dt * 10);
          if (f >= 1) { st.ph = 'RAIL'; st.s = 0.3; st.speed = 7.5; }
          break;
        }
        case 'RAIL': {
          st.s += st.speed * dt; const rp = railPoint(st.rail, st.s, this.rp);
          st.x = rp.x; st.y = rp.y + 0.04; st.z = rp.z; st.yaw = Math.atan2(rp.dx, rp.dz) + Math.PI / 2; st.turn = 0;
          if (this.onGrind) this.onGrind(st.x, st.y, st.z, st.yaw - Math.PI / 2);
          if (st.s >= st.rail.len - 0.05) { st.yaw -= Math.PI / 2; this.launch(st, rp.dx, rp.dz, st.speed, 4.2, Math.random() < 0.5 ? 'kickflip' : ''); }
          break;
        }
        case 'AIR': {
          st.airT += dt; st.vy -= NPC_GRAV * dt; st.x += st.vx * dt; st.y += st.vy * dt; st.z += st.vz * dt;
          if (blocked(W, st.x, st.z)) { st.x = ox; st.z = oz; st.vx *= -0.3; st.vz *= -0.3; }
          const gy = sampleGround(W, st.x, st.z, st.y, g).y;
          if (st.vy < 0 && st.y <= gy) { st.y = gy; st.landT = 0.28; st.speed = Math.hypot(st.vx, st.vz) * 0.8; st.yaw = Math.atan2(st.vx, st.vz); st.trick = ''; this.next(st); }
          break;
        }
        default: break;
      }
      // soft distance from the player and the other riders, then out of every solid (the player's own rule)
      if (st.ph !== 'RAIL' && st.ph !== 'HOP') {
        if (Math.abs(py - st.y) < 2) this.sep(st, px, pz, 1.6, dt);
        for (let k = 0; k < n; k++) if (k !== i && Math.abs(this.st[k].y - st.y) < 2) this.sep(st, this.st[k].x, this.st[k].z, 1.3, dt);
        pushOut(W, st);
      }
      this.pose(st, t);
    }
    for (const im of this.meshes) im.instanceMatrix.needsUpdate = true;
  }

  /** Eases a rider out of a disc of radius r around (qx, qz). */
  sep(st, qx, qz, r, dt) { const dx = st.x - qx, dz = st.z - qz, d2 = dx * dx + dz * dz; if (d2 < r * r && d2 > 1e-6) { const d = Math.sqrt(d2), k = (r - d) * Math.min(1, dt * 8); st.x += dx / d * k; st.z += dz / d * k; } }

  /** Reached the leg's goal: start the ramp run, hop onto the rail, or pick the next thing. */
  arrive(st) {
    if (st.plan === 'ramp' && st.ref) { const s = st.ref, rx = st.x - s.x0, rz = st.z - s.z0; st.ph = 'RAMP'; st.s = rx * s.dx + rz * s.dz; st.lat = rx * s.px + rz * s.pz; return; }
    if (st.plan === 'rail' && st.ref) { st.ph = 'HOP'; st.mode = 'AIR'; st.rail = st.ref; st.timer = 0; st.hx = st.x; st.hy = st.y; st.hz = st.z; st.trick = ''; return; }
    this.next(st);
  }

  /** Writes one rider's four instance matrices: lean into carves, crouch before a pop, squash on landing, trick spins. */
  pose(st, t) {
    let p = st.ph === 'AIR' && st.trick ? Math.min(1, st.airT / Math.max(0.3, st.airDur * 0.85)) : 0; p = p * p * (3 - 2 * p);
    if (st.ph === 'AIR' && st.trickNext) { st.trick = st.trickNext; st.trickNext = ''; }
    const yaw = st.yaw + (st.trick === '360' ? p * Math.PI * 2 : 0), pitch = st.trick === 'backflip' ? -p * Math.PI * 2 : 0;
    const roll = st.ph === 'GO' ? Math.max(-0.4, Math.min(0.4, -st.turn * 0.12 * Math.min(1, st.speed / 6))) : 0;
    const push = st.ph === 'GO' && st.speed < st.cruise - 0.8 ? 0.04 * Math.max(0, Math.sin(t * 7 + st.i)) : 0;
    const sy = st.crouch > 0 ? 0.84 : st.landT > 0 ? 1 - 0.22 * (st.landT / 0.28) : 1 - push;
    this.e.set(pitch, yaw, roll); this.q.setFromEuler(this.e);
    this.c.set(0, 0.9, 0).applyQuaternion(this.q); // spin about the waist, not the feet
    this.v.set(st.x - this.c.x, st.y + 0.9 - this.c.y, st.z - this.c.z); this.s.set(1 + (1 - sy) * 0.5, sy, 1 + (1 - sy) * 0.5);
    this.m.compose(this.v, this.q, this.s);
    this.coatMesh.setMatrixAt(st.i, this.m); this.bodyMesh.setMatrixAt(st.i, this.m);
    this.hatMesh.setMatrixAt(st.i, this.m2.multiplyMatrices(this.m, this.hatLocal[st.i]));
    const fl = st.trick === 'kickflip' ? p * Math.PI * 2 : 0;
    this.dm.makeRotationZ(fl).setPosition(0.12 * Math.sin(fl), 0.12 * (1 - Math.cos(fl)), 0); // flip about the board's long axis
    this.deckMesh.setMatrixAt(st.i, this.m2.multiplyMatrices(this.m, this.dm));
  }

  dispose() { for (const im of this.meshes) { this.scene.remove(im); im.geometry.dispose(); im.dispose && im.dispose(); } this.mat.dispose(); }
}
