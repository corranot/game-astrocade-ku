// Static geometry merger: parts are added with a transform and a vertex colour under a material key; finish() merges
// every key into one BufferGeometry (position, normal, uv, color) so a whole landmark costs one draw per material.

/** Merges BufferGeometries that share position/normal/uv/color layout into one indexed geometry. */
export function mergeGeos(list) {
  const T = THREE; let nv = 0, ni = 0;
  for (const g of list) { nv += g.attributes.position.count; ni += g.index ? g.index.count : g.attributes.position.count; }
  const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), uv = new Float32Array(nv * 2), col = new Float32Array(nv * 3);
  const hasRM = list.length && list.every((g) => g.attributes.rm), rm = hasRM ? new Float32Array(nv * 3) : null;
  const idx = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni);
  let vo = 0, io = 0;
  for (const g of list) {
    const p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv, c = g.attributes.color, cnt = p.count;
    pos.set(p.array.subarray ? p.array.subarray(0, cnt * 3) : p.array, vo * 3);
    if (n) nor.set(n.array.subarray(0, cnt * 3), vo * 3);
    if (u) uv.set(u.array.subarray(0, cnt * 2), vo * 2);
    if (rm) rm.set(g.attributes.rm.array.subarray(0, cnt * 3), vo * 3);
    if (c) col.set(c.array.subarray(0, cnt * 3), vo * 3); else col.fill(1, vo * 3, (vo + cnt) * 3);
    if (g.index) { const a = g.index.array; for (let i = 0; i < a.length; i++) idx[io + i] = a[i] + vo; io += a.length; } else { for (let i = 0; i < cnt; i++) idx[io + i] = vo + i; io += cnt; }
    vo += cnt;
  }
  const out = new T.BufferGeometry();
  out.setAttribute('position', new T.BufferAttribute(pos, 3)); out.setAttribute('normal', new T.BufferAttribute(nor, 3));
  out.setAttribute('uv', new T.BufferAttribute(uv, 2)); out.setAttribute('color', new T.BufferAttribute(col, 3));
  if (rm) out.setAttribute('rm', new T.BufferAttribute(rm, 3));
  out.setIndex(new T.BufferAttribute(idx, 1)); out.computeBoundingSphere(); out.computeBoundingBox();
  return out;
}

/** Bakes a transform and a flat vertex colour into a new geometry (position, normal, uv, color; index shared). Copies
 *  only those four attributes instead of clone() + applyMatrix4(), which copied and transformed everything twice. */
export function bake(geo, m, color) {
  const T = THREE; if (!geo.attributes.normal) geo.computeVertexNormals();
  const p = geo.attributes.position, nA = geo.attributes.normal, uA = geo.attributes.uv, n = p.count;
  // direct array reads (getX() costs a call + normalization check per component); interleaved data falls back to a copy
  const flat = (A) => (A.isInterleavedBufferAttribute ? Float32Array.from({ length: A.count * 3 }, (_, k) => A.getComponent(k / 3 | 0, k % 3)) : A.array), pa = flat(p), na = flat(nA);
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * 3);
  const e = m ? m.elements : null, nm = m ? new T.Matrix3().getNormalMatrix(m).elements : null, C = new T.Color(color === undefined ? 0xffffff : color);
  for (let i = 0; i < n; i++) {
    const o = i * 3, x = pa[o], y = pa[o + 1], z = pa[o + 2], a = na[o], b = na[o + 1], c = na[o + 2];
    if (e) {
      const w = 1 / (e[3] * x + e[7] * y + e[11] * z + e[15]);
      pos[o] = (e[0] * x + e[4] * y + e[8] * z + e[12]) * w; pos[o + 1] = (e[1] * x + e[5] * y + e[9] * z + e[13]) * w; pos[o + 2] = (e[2] * x + e[6] * y + e[10] * z + e[14]) * w;
      let u = nm[0] * a + nm[3] * b + nm[6] * c, v = nm[1] * a + nm[4] * b + nm[7] * c, t = nm[2] * a + nm[5] * b + nm[8] * c; const l = Math.hypot(u, v, t) || 1;
      nor[o] = u / l; nor[o + 1] = v / l; nor[o + 2] = t / l;
    } else { pos[o] = x; pos[o + 1] = y; pos[o + 2] = z; nor[o] = a; nor[o + 1] = b; nor[o + 2] = c; }
    col[o] = C.r; col[o + 1] = C.g; col[o + 2] = C.b;
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('normal', new T.BufferAttribute(nor, 3));
  g.setAttribute('uv', uA ? new T.BufferAttribute(Float32Array.from(uA.array.subarray(0, n * 2)), 2) : new T.BufferAttribute(new Float32Array(n * 2), 2));
  g.setAttribute('color', new T.BufferAttribute(col, 3));
  if (geo.index) g.setIndex(geo.index.clone());
  return g;
}

/** Per-surface [roughness, metalness] of the shared kit, written per vertex (with an instance-tint mask) so many surfaces share one draw. */
export const KIT_RM = { matte: [0.8, 0], rubber: [0.8, 0], seat: [0.8, 0], metal: [0.3, 0.75], frame: [0.3, 0.75], gloss: [0.34, 0.05], body: [0.34, 0.05], wood: [0.82, 0], gold: [0.3, 0.75], mirror: [0.3, 0.75], skin: [0.62, 0], cloth: [0.86, 0], hair: [0.7, 0], eye: [0.18, 0], shoe: [0.55, 0] };

/**
 * One lit material for every kit surface: roughness and metalness come from the per-vertex `rm` attribute, so a
 * prop made of gloss, metal and matte parts is a single draw. base supplies the env map; extra overrides params.
 */
/** Every kit material made so far (the world's day/derelict/night tint is copied into each). */
export const KIT_MATS = [];
/** Empties the module-level kit list so a later run() never keeps dead materials of an earlier one. */
export function clearKitMats() { KIT_MATS.length = 0; if (_cutU) _cutU.uCutCfg.value.set(0, 0, 0, 0.28); }
let _cutU = null;
/** Shared shader uniforms for flexible camera-POV auto-transparency (dithered screen-door cutaway). */
export function cutUniforms() {
  if (!_cutU) _cutU = { uCutCam: { value: new THREE.Vector3() }, uCutFocus: { value: new THREE.Vector3() }, uCutCfg: { value: new THREE.Vector4(0, 0, 0, 0.28) } };
  return _cutU;
}
/**
 * Patches any opaque/basic/lambert/standard material with flexible screen-door dithered cutaway so objects between the
 * camera and focus (or jamming into the lens) turn cleanly transparent without draw-call or z-sorting cost.
 */
export function hookCutaway(m) {
  if (!m || m.userData._cutHooked) return m;
  if (!(m.isMeshStandardMaterial || m.isMeshLambertMaterial || m.isMeshBasicMaterial)) return m;
  const prev = m.onBeforeCompile, prevKey = m.customProgramCacheKey;
  m.onBeforeCompile = (sh, r) => {
    if (prev) prev.call(m, sh, r);
    Object.assign(sh.uniforms, cutUniforms());
    if (!sh.vertexShader.includes('vCutPos')) {
      sh.vertexShader = sh.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vCutPos;')
        .replace('#include <project_vertex>', '#include <project_vertex>\n{ vec4 scCutWp = vec4( transformed, 1.0 );\n#ifdef USE_INSTANCING\nscCutWp = instanceMatrix * scCutWp;\n#endif\nvCutPos = ( modelMatrix * scCutWp ).xyz; }');
    }
    if (!sh.fragmentShader.includes('uCutCfg')) {
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vCutPos;\nuniform vec3 uCutCam;\nuniform vec3 uCutFocus;\nuniform vec4 uCutCfg;')
        .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
if ( uCutCfg.x > 0.001 && vCutPos.y > uCutCfg.w ) {
  vec3 scAp = vCutPos - uCutCam;
  float scDCam = length( scAp );
  float scFade = 0.0;
  if ( uCutCfg.z > 0.0 && scDCam < uCutCfg.z ) {
    scFade = max( scFade, 1.0 - smoothstep( uCutCfg.z * 0.35, uCutCfg.z, scDCam ) );
  }
  if ( uCutCfg.y > 0.0 ) {
    vec3 scAb = uCutFocus - uCutCam;
    float scLen = length( scAb );
    if ( scLen > 0.5 ) {
      vec3 scDir = scAb / scLen;
      float scT = dot( scAp, scDir );
      if ( scT > 0.0 && scT < scLen - 0.8 ) {
        float scPerp = length( scAp - scDir * scT );
        float scRad = uCutCfg.y * mix( 1.25, 0.72, scT / scLen );
        float scRF = 1.0 - smoothstep( scRad * 0.45, scRad, scPerp );
        float scTF = smoothstep( scLen - 0.8, scLen - 2.0, scT );
        scFade = max( scFade, scRF * scTF );
      }
    }
  }
  scFade *= uCutCfg.x;
  if ( scFade > 0.02 ) {
    vec2 scP = mod( floor( gl_FragCoord.xy ), 4.0 );
    float scX0 = mod( scP.x, 2.0 ), scY0 = mod( scP.y, 2.0 );
    float scX1 = floor( scP.x * 0.5 ), scY1 = floor( scP.y * 0.5 );
    float scB = abs( scX0 - scY0 ) * 8.0 + scY0 * 4.0 + abs( scX1 - scY1 ) * 2.0 + scY1;
    float scMax = scDCam < 1.35 ? 1.02 : 0.86;
    if ( scFade * scMax > ( scB + 0.5 ) / 16.0 ) discard;
  }
}`);
    }
  };
  const baseKey = prevKey ? prevKey.bind(m) : () => '';
  m.customProgramCacheKey = () => baseKey() + '+cut';
  m.userData._cutHooked = true;
  m.needsUpdate = true;
  return m;
}
export function kitMaterial(base, extra = {}) {
  const m = base.clone(); KIT_MATS.push(m); m.roughness = 1; m.metalness = 1; m.vertexColors = true; Object.assign(m, extra);
  m.onBeforeCompile = (sh) => {
    // instance colour tints only the surfaces whose mask (rm.z) is 1, so a car's paint varies but its seats and brass do not
    const cv = THREE.ShaderChunk.color_vertex.replace(/\*=\s*instanceColor\.(rgb|xyz)\s*;/, '*= mix(vec3(1.0), instanceColor.rgb, rm.z);');
    sh.vertexShader = 'attribute vec3 rm;\nvarying vec2 vRM;\n' + sh.vertexShader.replace('#include <color_vertex>', cv).replace('#include <begin_vertex>', '#include <begin_vertex>\nvRM = rm.xy;');
    sh.fragmentShader = 'varying vec2 vRM;\n' + sh.fragmentShader.replace('#include <roughnessmap_fragment>', 'float roughnessFactor = roughness * vRM.x;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = metalness * vRM.y;');
  };
  m.customProgramCacheKey = () => 'kit'; return m;
}

/** Matrix from position, Euler rotation (x, y, z) and scale (number or [x, y, z]). */
export function M(px = 0, py = 0, pz = 0, rx = 0, ry = 0, rz = 0, s = 1) {
  const T = THREE, m = new T.Matrix4(), q = new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz));
  const sc = Array.isArray(s) ? new T.Vector3(s[0], s[1], s[2]) : new T.Vector3(s, s, s);
  return m.compose(new T.Vector3(px, py, pz), q, sc);
}

export class Builder {
  constructor() { this.parts = new Map(); }
  /** Adds geo (transformed by m, tinted color) under material key. Returns this for chaining. */
  add(key, geo, m, color) { if (!this.parts.has(key)) this.parts.set(key, []); this.parts.get(key).push(bake(geo, m, color)); return this; }
  /** Merges each key into one mesh using mats[key]; returns a Group (meshes named by key). */
  finish(mats, opts = {}) {
    const grp = new THREE.Group();
    for (const [key, list] of this.parts) {
      const mesh = new THREE.Mesh(mergeGeos(list), mats[key]); mesh.name = key;
      mesh.castShadow = opts.cast !== false && !(opts.noCast || []).includes(key); mesh.receiveShadow = opts.receive !== false;
      mesh.matrixAutoUpdate = !!opts.dynamic; mesh.updateMatrix(); if (opts.merge) mesh.userData.merge = true;
      grp.add(mesh);
      for (const g of list) g.dispose();
    }
    this.parts.clear();
    return grp;
  }
  /** Folds the given lit keys into one 'kit' key (per-vertex roughness/metalness) for kitMaterial; tint keys take the instance colour. */
  kit(keys, tint = []) {
    const out = this.parts.get('kit') || [];
    for (const key of keys) {
      const list = this.parts.get(key); if (!list) continue; const rmv = KIT_RM[key] || [0.6, 0], tm = tint.includes(key) ? 1 : 0;
      for (const g of list) { const n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { a[i * 3] = rmv[0]; a[i * 3 + 1] = rmv[1]; a[i * 3 + 2] = tm; } g.setAttribute('rm', new THREE.BufferAttribute(a, 3)); out.push(g); }
      this.parts.delete(key);
    }
    if (out.length) this.parts.set('kit', out); return this;
  }
  /** Merged geometry of one key (for instancing). */
  geometry(key) { const list = this.parts.get(key) || []; const g = mergeGeos(list); for (const x of list) x.dispose(); this.parts.delete(key); return g; }
}

/** A swept tube along points (array of [x, y, z]) with an optional per-point radius; closed loops supported. */
export function sweep(points, radius, radial = 6, closed = false) {
  const T = THREE, n = points.length, rings = closed ? n + 1 : n;
  const pos = [], nor = [], uv = [], idx = [];
  const P = (i) => points[(i + n) % n];
  let prevN = null; let len = 0;
  for (let i = 0; i < rings; i++) {
    const p = P(i), a = closed ? P(i - 1) : P(Math.max(0, i - 1)), b = closed ? P(i + 1) : P(Math.min(n - 1, i + 1));
    const t = new T.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize();
    if (i > 0) len += Math.hypot(p[0] - P(i - 1)[0], p[1] - P(i - 1)[1], p[2] - P(i - 1)[2]);
    let nrm;
    if (!prevN) { nrm = Math.abs(t.y) < 0.9 ? new T.Vector3(0, 1, 0) : new T.Vector3(1, 0, 0); nrm.sub(t.clone().multiplyScalar(nrm.dot(t))).normalize(); } else { nrm = prevN.clone().sub(t.clone().multiplyScalar(prevN.dot(t))).normalize(); }
    prevN = nrm; const bin = new T.Vector3().crossVectors(t, nrm);
    const r = typeof radius === 'function' ? radius(i % n) : radius;
    for (let k = 0; k <= radial; k++) {
      const ang = (k / radial) * Math.PI * 2, c = Math.cos(ang), s = Math.sin(ang);
      const nx = nrm.x * c + bin.x * s, ny = nrm.y * c + bin.y * s, nz = nrm.z * c + bin.z * s;
      pos.push(p[0] + nx * r, p[1] + ny * r, p[2] + nz * r); nor.push(nx, ny, nz); uv.push(len, k / radial);
    }
  }
  for (let i = 0; i < rings - 1; i++) for (let k = 0; k < radial; k++) {
    const a = i * (radial + 1) + k, b = a + radial + 1;
    idx.push(a, b, a + 1, b, b + 1, a + 1);
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
  g.userData.length = len;
  return g;
}

/** Geometry detail switch: low-tier phones build rounded edges and bulbs with fewer segments (same silhouette). */
export const GEO = { lite: false };

/**
 * Low tier: a PBR material shades with the cheaper Lambert model in place (same colours, maps, bump, glow, vertex
 * tint and shader hooks; hooks on PBR-only chunks simply do not apply). Switched before its first compile, so later
 * colour or glow changes still land. Kit and other metal-masked materials get a soft reflection, not a mirror.
 */
export function toLite(m) {
  if (!GEO.lite || !m || !m.isMeshStandardMaterial || m.isMeshPhysicalMaterial) return m;
  m.isMeshStandardMaterial = false; m.isMeshLambertMaterial = true; m.type = 'MeshLambertMaterial';
  if (m.defines) { delete m.defines.STANDARD; delete m.defines.PHYSICAL; }
  m.combine = THREE.MixOperation; m.refractionRatio = 0.98;
  m.reflectivity = !m.envMap ? 0 : (m.vertexColors && m.metalness === 1 && m.roughness === 1 ? 0.14 : Math.min(0.6, (m.metalness || 0) * 0.6 + 0.08));
  m.needsUpdate = true; return m;
}

/** Rounded box via an extruded rounded rectangle (bevelled edges, never a bare cube). */
const RB = new Map(); // one extruded template per bevel setting; every size is re-placed from it (see roundBox)
export function roundBox(w, h, d, r = 0.06, seg = 1) {
  seg = 1; // crisp single-bevel rounded box: cuts scene triangles by 3x with the same clean silhouette
  // Each vertex coordinate of the extruded box is +-half size + k * r with k fixed by the template (the outline,
  // bevel and earcut triangulation of a convex outline do not change with size), so a 10x20x30 r=1 template is
  // extruded once and each box only re-places its vertices: extruding + triangulating every box cost ~5% of boot.
  // UVs follow from the placed vertices by three's own rule (below).
  if (!(r > 0) || w <= 2 * r || h <= 2 * r || d <= 2 * r) return roundBoxRaw(w, h, d, r, seg);
  const key = seg + (GEO.lite ? 'L' : ''); let t = RB.get(key);
  if (!t) RB.set(key, t = { g: roundBoxRaw(10, 20, 30, 1, seg), half: [5, 10, 15] });
  const P = t.g.attributes.position.array, n = P.length / 3, pos = new Float32Array(n * 3), uv = new Float32Array(n * 2), half = [w / 2, h / 2, d / 2];
  for (let i = 0; i < n * 3; i++) { const c = i % 3, v = P[i], s = v < 0 ? -1 : 1; pos[i] = s * (half[c] - (t.half[c] - s * v) * r); }
  // three's own UV rule: caps take (x, y); each wall quad (6 vertices: a b d, b c d) takes x or y by its a-b edge, and
  // 1 - z before the centring translate
  const caps = t.g.groups[0].count, zo = (d - 2 * r) / 2;
  for (let i = 0; i < caps; i++) { uv[i * 2] = pos[i * 3]; uv[i * 2 + 1] = pos[i * 3 + 1]; }
  for (let q = caps; q + 5 < n; q += 6) {
    const a = q * 3, b = (q + 1) * 3, useX = Math.abs(pos[a + 1] - pos[b + 1]) < Math.abs(pos[a] - pos[b]);
    for (let i = q; i < q + 6; i++) { uv[i * 2] = useX ? pos[i * 3] : pos[i * 3 + 1]; uv[i * 2 + 1] = 1 - (pos[i * 3 + 2] + zo); }
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(pos, 3)); out.setAttribute('normal', t.g.attributes.normal.clone()); out.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  for (const gr of t.g.groups) out.addGroup(gr.start, gr.count, gr.materialIndex);
  return out;
}
function roundBoxRaw(w, h, d, r, seg) {
  const T = THREE, s = new T.Shape(), x = -w / 2 + r, y = -h / 2 + r, W = w - 2 * r, H = h - 2 * r;
  s.moveTo(x, y - r); s.lineTo(x + W, y - r); s.quadraticCurveTo(x + W + r, y - r, x + W + r, y); s.lineTo(x + W + r, y + H);
  s.quadraticCurveTo(x + W + r, y + H + r, x + W, y + H + r); s.lineTo(x, y + H + r); s.quadraticCurveTo(x - r, y + H + r, x - r, y + H);
  s.lineTo(x - r, y); s.quadraticCurveTo(x - r, y - r, x, y - r);
  const g = new T.ExtrudeGeometry(s, { depth: Math.max(0.001, d - 2 * r), bevelEnabled: true, bevelThickness: r, bevelSize: r * 0.6, bevelSegments: 1, curveSegments: 1 });
  g.translate(0, 0, -(d - 2 * r) / 2);
  return g;
}

/** Lathe from a [radius, y] profile (mouldings, finials, pillars, buckets). */
export function lathe(profile, seg = 16) { return new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), seg); }

/** Curved, V-creased, tapered 3D palm frond blade from (0,0,0) along +X; closed diamond cross-section so both sides shade cleanly. */
export function palmFrond(len = 1.9, width = 0.36, arch = 0.55, droop = 1.0, segs = 6) {
  const T = THREE, pos = [], uv = [], idx = [];
  for (let i = 0; i <= segs; i++) {
    const u = i / segs, x = u * len;
    const y = Math.sin(u * Math.PI * 0.68) * arch - u * u * droop;
    const hw = i === 0 ? 0.035 : i === segs ? 0.004 : Math.max(0.015, width * Math.sin(Math.pow(u, 0.72) * Math.PI));
    const th = (0.032 - u * 0.024), drop = hw * 0.3;
    // 0: top spine, 1: right edge, 2: bottom spine, 3: left edge (outward winding along +X)
    pos.push(
      x, y + th, 0,
      x, y - drop, hw,
      x, y - th * 0.85, 0,
      x, y - drop, -hw,
    );
    uv.push(u, 0.5, u, 1, u, 0.5, u, 0);
  }
  for (let i = 0; i < segs; i++) {
    const r0 = i * 4, r1 = (i + 1) * 4;
    for (let k = 0; k < 4; k++) {
      const k1 = (k + 1) & 3;
      idx.push(r0 + k, r0 + k1, r1 + k, r0 + k1, r1 + k1, r1 + k);
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals();
  return g;
}

/**
 * Draw-call pass: every mesh a Builder finished with { merge: true } (static landmarks that never move or hide) is baked
 * into world space and merged with the others that share its material and shadow flags, so the whole park costs one
 * draw per material. Call once after every landmark is built. Returns how many meshes were folded away.
 */
export function consolidateStatic(scene, opts = {}) {
  const T = THREE, buckets = new Map(); scene.updateMatrixWorld(true);
  scene.traverse((o) => {
    if (!o.isMesh || o.isInstancedMesh || !o.userData.merge || !o.visible) return;
    // one batch per material per ~22 m cell: a batch out of view is culled whole instead of drawing the far side of the park
    // opts.whole (low tier, no shadows): one batch per material for the whole park, fewest draws
    const e = o.matrixWorld.elements, cell = opts.whole ? '' : Math.floor(e[12] / 22) + ':' + Math.floor(e[14] / 22);
    const k = o.material.uuid + (opts.whole ? '' : (o.castShadow ? 'c' : '') + (o.receiveShadow ? 'r' : '')) + '@' + cell;
    (buckets.get(k) || buckets.set(k, []).get(k)).push(o);
  });
  let folded = 0;
  for (const list of buckets.values()) {
    if (list.length < 2) continue;
    const geos = list.map((m) => m.geometry.clone().applyMatrix4(m.matrixWorld));
    const mesh = new T.Mesh(mergeGeos(geos), list[0].material); mesh.name = 'merged-' + list[0].name;
    mesh.castShadow = list[0].castShadow; mesh.receiveShadow = list[0].receiveShadow; mesh.matrixAutoUpdate = false; mesh.updateMatrix();
    for (const g of geos) g.dispose();
    for (const m of list) { m.parent.remove(m); m.geometry.dispose(); }
    scene.add(mesh); folded += list.length - 1;
  }
  return folded;
}

/**
 * Low tier: folds each constant Lambert material's colour into its geometry's vertex colours and points the mesh at
 * one shared white material per shading variant (env map, emissive, side...). Three.js re-uploads every uniform when
 * the material changes between draws, so ~50 near-identical materials cost far more per frame than their draws.
 * `live`: materials the game changes at runtime (paint, power, ambience tint); they are left alone.
 * `tinted`: materials whose colour is the park-wide ambience tint (KIT_MATS, world tinted kit): they share by shading
 * variant without baking their colour, and the shared one joins KIT_MATS so the ambience keeps tinting it.
 * Returns the number of meshes moved onto a shared material.
 */
export function shareMaterials(scene, live, tinted = new Set()) {
  const T = THREE, shared = new Map(), geos = new Map(), base = new T.Material(), WHITE = new T.Color(1, 1, 1); let n = 0;
  const own = (m, k) => Object.hasOwn(m, k);
  scene.traverse((o) => {
    const m = o.material, g = o.geometry;
    if (!o.isMesh || !m || Array.isArray(m) || (live.has(m) && !tinted.has(m)) || m.type !== 'MeshLambertMaterial' || m.transparent || m.alphaTest) return;
    if (m.map || m.emissiveMap || m.alphaMap || m.lightMap || m.aoMap || m.bumpMap || m.normalMap) return;
    // the kit hook only masks the instance colour; a merged (non-instanced) kit mesh shares the plain tinted program
    const kit = own(m, 'customProgramCacheKey') && m.customProgramCacheKey() === 'kit' && !!o.isInstancedMesh;
    if (!kit && own(m, 'customProgramCacheKey') && m.customProgramCacheKey() === 'kit' && (!tinted.has(m) || !g.attributes.color)) return;
    const kitFlat = !kit && own(m, 'customProgramCacheKey') && m.customProgramCacheKey() === 'kit';
    if (kit ? !tinted.has(m) || !g.attributes.color || !g.attributes.rm : !kitFlat && (own(m, 'onBeforeCompile') || m.customProgramCacheKey !== base.customProgramCacheKey)) return;
    if (!g || !g.attributes.position || g.morphAttributes.position) return;
    const tn = tinted.has(m), vc = !!m.vertexColors && !!g.attributes.color, C = tn ? WHITE : m.color, ck = C.getHex() + (vc ? 'v' : '');
    let per = geos.get(g); if (!per) geos.set(g, per = { orig: g.attributes.color ? g.attributes.color.array.slice() : null, by: new Map() });
    let ng = per.by.get(ck);
    if (!ng) {
      ng = per.by.size ? g.clone() : g; const cnt = g.attributes.position.count, col = new Float32Array(cnt * 3);
      for (let i = 0; i < cnt; i++) { const s = vc && per.orig ? per.orig : null, o3 = i * 3, si = s ? i * (s.length / cnt) : 0; col[o3] = (s ? s[si] : 1) * C.r; col[o3 + 1] = (s ? s[si + 1] : 1) * C.g; col[o3 + 2] = (s ? s[si + 2] : 1) * C.b; }
      ng.setAttribute('color', new T.BufferAttribute(col, 3)); per.by.set(ck, ng);
    }
    const key = [kit ? 'K' : tn ? 'T' : '', m.envMap ? m.envMap.uuid + '/' + m.reflectivity + '/' + m.combine : '', m.emissive.getHex(), m.emissiveIntensity, m.side, m.flatShading, m.fog, m.wireframe, m.depthWrite, m.depthTest, m.polygonOffset, m.toneMapped].join('|');
    let sm = shared.get(key);
    // a kit material is already vertex-coloured and tinted: the first one met becomes the shared one (a clone would lose
    // its shader hook); others get a copy (white, or the tint and a place in KIT_MATS), so meshes made later keep theirs
    if (!sm) {
      if (kit) sm = m; else { sm = toLite(m.clone()); sm.vertexColors = true; sm.needsUpdate = true; if (tn) KIT_MATS.push(sm); else sm.color.setRGB(1, 1, 1); }
      shared.set(key, sm);
    }
    o.geometry = ng; o.material = sm; n++;
  });
  return n;
}

/** Plain array of a 1..4-wide attribute (interleaved data copied out once). */
const flatArr = (A) => (A.isInterleavedBufferAttribute ? Float32Array.from({ length: A.count * A.itemSize }, (_, k) => A.getComponent(k / A.itemSize | 0, k % A.itemSize)) : A.array);

/**
 * Bakes [geometry, matrix, tint] parts straight into one merged geometry (position, normal, colour = own colour x
 * tint, plus uv / rm when every part has them): one pass and one copy, where baking each part and merging after
 * copied every vertex twice.
 */
export function mergeBaked(parts, withRM, withUV) {
  const T = THREE; let nv = 0, ni = 0;
  for (const [g] of parts) { nv += g.attributes.position.count; ni += g.index ? g.index.count : g.attributes.position.count; }
  const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), col = new Float32Array(nv * 3);
  const uv = withUV ? new Float32Array(nv * 2) : null, rm = withRM ? new Float32Array(nv * 3) : null, idx = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni);
  const n3 = new T.Matrix3(); let vo = 0, io = 0;
  for (const [g, m, t] of parts) {
    const A = g.attributes, n = A.position.count, pa = flatArr(A.position), na = A.normal ? flatArr(A.normal) : null, c = A.color, ca = c ? flatArr(c) : null, cs = c ? c.itemSize : 0;
    const e = m.elements, nm = n3.getNormalMatrix(m).elements, tr = t.r, tg = t.g, tb = t.b;
    for (let i = 0; i < n; i++) {
      const s = i * 3, o = (vo + i) * 3, x = pa[s], y = pa[s + 1], z = pa[s + 2];
      pos[o] = e[0] * x + e[4] * y + e[8] * z + e[12]; pos[o + 1] = e[1] * x + e[5] * y + e[9] * z + e[13]; pos[o + 2] = e[2] * x + e[6] * y + e[10] * z + e[14];
      if (na) { const a = na[s], b = na[s + 1], d = na[s + 2], u = nm[0] * a + nm[3] * b + nm[6] * d, v = nm[1] * a + nm[4] * b + nm[7] * d, w = nm[2] * a + nm[5] * b + nm[8] * d, l = Math.hypot(u, v, w) || 1; nor[o] = u / l; nor[o + 1] = v / l; nor[o + 2] = w / l; }
      if (ca) { const k = i * cs; col[o] = ca[k] * tr; col[o + 1] = ca[k + 1] * tg; col[o + 2] = ca[k + 2] * tb; } else { col[o] = tr; col[o + 1] = tg; col[o + 2] = tb; }
    }
    if (uv) uv.set(flatArr(A.uv).subarray(0, n * 2), vo * 2);
    if (rm) rm.set(flatArr(A.rm).subarray(0, n * 3), vo * 3);
    if (g.index) { const a = g.index.array, L = g.index.count; for (let i = 0; i < L; i++) idx[io + i] = a[i] + vo; io += L; } else { for (let i = 0; i < n; i++) idx[io + i] = vo + i; io += n; }
    vo += n;
  }
  const out = new T.BufferGeometry();
  out.setAttribute('position', new T.BufferAttribute(pos, 3)); out.setAttribute('normal', new T.BufferAttribute(nor, 3)); out.setAttribute('color', new T.BufferAttribute(col, 3));
  if (uv) out.setAttribute('uv', new T.BufferAttribute(uv, 2)); if (rm) out.setAttribute('rm', new T.BufferAttribute(rm, 3));
  out.setIndex(new T.BufferAttribute(idx, 1)); out.computeBoundingSphere(); out.computeBoundingBox();
  return out;
}

/**
 * Low tier: merges visible, opaque meshes (instanced ones expanded) that share a material and sit under the same
 * held container: the nearest ancestor the game keeps a handle on (`pinned`: it may move, spin or hide it), or the
 * scene. The merged mesh goes under that container in its local space, so spinning a rotor or hiding a stall extra
 * still moves or hides everything that was in it. Meshes the game holds themselves stay as they are, unless flagged
 * `userData.still` (built once, never touched again). Run after shareMaterials. Returns the number of draws removed.
 */
export function mergeUnpinned(scene, pinned) {
  const T = THREE, buckets = new Map(), base = new T.Object3D(); scene.updateMatrixWorld(true);
  const held = (x) => pinned.has(x) && !x.userData.still;
  scene.traverse((o) => {
    if (!o.isMesh || o.isSkinnedMesh || !o.visible || held(o) || Array.isArray(o.material) || o.material.transparent || o.userData.noMerge) return;
    let box = scene;
    for (let x = o.parent; x && x !== scene; x = x.parent) { if (!x.visible) return; if (held(x)) { box = x; break; } }
    const g = o.geometry, m = o.material;
    if (!g.attributes.position || g.morphAttributes.position || g.groups.length > 1 || o.onBeforeRender !== base.onBeforeRender) return;
    if (m.vertexColors && !g.attributes.color) return;
    if (o.isInstancedMesh && o.instanceColor && m.customProgramCacheKey && m.customProgramCacheKey() === 'kit') return; // masked instance tint
    const k = box.uuid + m.uuid; (buckets.get(k) || buckets.set(k, { box, mat: m, list: [] }).get(k)).list.push(o);
  });
  let saved = 0; const im = new T.Matrix4(), inv = new T.Matrix4(), white = new T.Color(1, 1, 1);
  for (const { box, mat, list } of buckets.values()) {
    if (list.length < 2 && !(list[0].isInstancedMesh && list[0].count > 1)) continue;
    const rm = list.every((o) => o.geometry.attributes.rm), uv = list.every((o) => o.geometry.attributes.uv);
    if (mat.customProgramCacheKey && mat.customProgramCacheKey() === 'kit' && !rm) continue;
    if (mat.map && !uv) continue;
    inv.copy(box.matrixWorld).invert(); const parts = [];
    for (const o of list) {
      const local = new T.Matrix4().multiplyMatrices(inv, o.matrixWorld);
      if (!o.isInstancedMesh) { parts.push([o.geometry, local, white]); continue; }
      for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, im); const w = new T.Matrix4().multiplyMatrices(local, im), c = new T.Color(1, 1, 1); if (o.instanceColor) o.getColorAt(i, c); parts.push([o.geometry, w, c]); }
    }
    const geo = mergeBaked(parts, rm, uv);
    if (!mat.vertexColors) { mat.vertexColors = true; mat.needsUpdate = true; } // the colours baked above carry each part's tint
    const mesh = new T.Mesh(geo, mat); mesh.name = 'lowmerge'; mesh.matrixAutoUpdate = false; mesh.updateMatrix();
    for (const o of list) o.parent.remove(o);
    box.add(mesh); saved += list.length - 1;
  }
  return saved;
}

/**
 * Low tier: fewer shader programs. Three.js builds one program per feature combination, and a phone (or a software
 * GPU) pays for each on the first picture. Every Lambert/Basic material becomes vertex-coloured and every instanced
 * mesh gets an instance colour, so "with / without vertex colours" and "with / without instance colour" stop being
 * separate programs. Missing attributes are filled white (no visual change), also for meshes made later, through the
 * material's onBeforeRender, so a geometry built at runtime never renders black.
 * Returns the number of materials changed.
 */
export function unifyVariants(scene) {
  const T = THREE, mats = new Set(), whites = new WeakMap();
  const white = (n) => { const a = new Float32Array(n * 3); a.fill(1); return a; };
  const fill = (g, o) => {
    if (g && g.attributes.position && !whites.has(g)) {
      whites.set(g, 1); const n = g.attributes.position.count;
      if (!g.attributes.color) g.setAttribute('color', new T.BufferAttribute(white(n), 3));
      // Basic ignores normals, but "has normals" is part of the program key: give normal-less ones a flat set
      if (!g.attributes.normal && o && o.material && o.material.isMeshBasicMaterial) g.setAttribute('normal', new T.BufferAttribute(new Float32Array(n * 3), 3));
    }
    if (o && o.isInstancedMesh && !o.instanceColor) { o.instanceColor = new T.InstancedBufferAttribute(white(o.instanceMatrix.count), 3); }
  };
  scene.traverse((o) => {
    if (!(o.isMesh) || !o.material || Array.isArray(o.material)) return;
    const m = o.material; if (!(m.isMeshLambertMaterial || m.isMeshBasicMaterial)) return;
    if (m.userData && m.userData.noUnify) return; // tinted overlays (decor ghost) keep their flat colour
    if (!m.vertexColors && o.geometry.attributes.color) return; // colours present but unused: leave that material alone
    mats.add(m);
  });
  // a material shared with a mesh whose geometry carries unused colours would start using them: skip those
  scene.traverse((o) => { if (o.isMesh && mats.has(o.material) && !o.material.vertexColors && o.geometry.attributes.color) mats.delete(o.material); });
  scene.traverse((o) => { if (o.isMesh && mats.has(o.material)) fill(o.geometry, o); });
  const stock = new T.Material().onBeforeRender;
  for (const m of mats) {
    const prev = m.onBeforeRender;
    m.onBeforeRender = function (r, s, c, g, o) { fill(g, o); if (prev !== stock) prev.apply(this, arguments); };
    if (!m.vertexColors) { m.vertexColors = true; m.needsUpdate = true; }
  }
  return mats.size;
}
