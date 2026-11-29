// PROTOTYPE - NOT FOR PRODUCTION
// The restoration garden's things to fix: fallen leaves (rake), shaggy hedges (trim), fence gaps with loose planks (fix),
// dry ground (water) and seed mounds (plant), each with its fixed look; the opening ribbon at the gate; and the tool
// Buzzy carries in each stage. Rules (where the spots are, what is done) live in logic.js and the save; this module
// only shows them. Every model is painted kit geometry with the shared materials; THREE is read at call time.
import { paint, xf, merge, rbox, blob, cyl, lathe, mesh } from './kit.js';
import { fenceGeo, picketGeo, bushGeo, flowerGeo, FLOWERS } from './world.js';
import { rng, GATE_HALF_M } from './logic.js';

const ease = (t) => t * t * (3 - 2 * t), back = (t) => { const c = 1.9; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };

function shaggyGeo(R) {
  const out = [];
  for (let i = 0; i < 11; i++) { const r = 0.28 + R() * 0.16; out.push(paint(xf(blob(r, 1, 0.9, 1, 1), [(R() - 0.5) * 0.7, 0.3 + R() * 0.75, (R() - 0.5) * 1.5]), i % 4 === 3 ? '#7a6a32' : '#3f6a2c', i % 4 === 3 ? '#a8954a' : '#8aa84a')); }
  for (let i = 0; i < 16; i++) { const a = R() * 6.283, y = 0.4 + R() * 0.8; out.push(paint(xf(cyl(0.025, 0.004, 0.42 + R() * 0.25, 3), [Math.cos(a) * 0.32, y, Math.sin(a) * 0.62], [Math.sin(a) * 1.1, 0, -Math.cos(a) * 1.1]), '#6b5a2e', '#9aa04a')); }
  return merge(out);
}
function neatGeo(leaf) {
  const out = [paint(xf(blob(0.6, 0.78, 1.0, 1.45, 2), [0, 0.6, 0]), leaf[0], leaf[1])];
  for (let i = 0; i < 7; i++) { const a = -0.9 + i * 0.3, z = Math.sin(a * 2.4) * 0.6; out.push(paint(xf(blob(0.06, 1, 0.6, 1, 0), [0.4 + Math.cos(i) * 0.03, 0.75 + Math.cos(a * 3) * 0.25, z]), i % 2 ? '#f3a0b8' : '#fff4dc')); }
  return merge(out);
}
function moundGeo(col) {
  const out = [paint(xf(blob(0.36, 1, 0.34, 1, 1), [0, 0.02, 0]), '#5e4130', '#8a6446')];
  for (let i = 0; i < 5; i++) { const a = i * 1.26; out.push(paint(xf(blob(0.035, 1, 0.7, 1, 0), [Math.cos(a) * 0.15, 0.13, Math.sin(a) * 0.15]), '#f1e6cf')); }
  out.push(paint(xf(cyl(0.018, 0.016, 0.52, 4), [0.22, 0, 0.1]), '#8a6240', '#b98a5e'), paint(xf(rbox(0.24, 0.17, 0.025, 0.02, 1), [0.22, 0.4, 0.12]), '#fff4dc'));
  for (let i = 0; i < 5; i++) { const a = i * 1.2566; out.push(paint(xf(blob(0.03, 1, 1, 0.3, 0), [0.22 + Math.cos(a) * 0.04, 0.485 + Math.sin(a) * 0.04, 0.14]), col)); }
  return merge(out);
}
function bloomGeo(R, col, leaf) {
  const out = [paint(xf(blob(0.42, 1, 0.3, 1, 1), [0, 0, 0]), '#5e4130', '#7a5838'), xf(bushGeo(R, leaf), [0, 0.02, 0], [0, R() * 6, 0], 1.25)];
  for (let i = 0; i < 9; i++) { const a = i * 0.7 + R() * 0.3, r = 0.12 + (i % 3) * 0.13; out.push(xf(flowerGeo(i % 4 === 3 ? '#fff4dc' : col, 0.52 + R() * 0.22), [Math.cos(a) * r, 0, Math.sin(a) * r], [0, R() * 6, 0], 1.25)); }
  return merge(out);
}
function planksGeo(D, R) {
  const out = [];
  for (let i = 0; i < 4; i++) out.push(xf(picketGeo(D), [0.3 + R() * 0.35, 0.05, (i - 1.5) * 0.38 + (R() - 0.5) * 0.15], [Math.PI / 2 - 0.08 + R() * 0.16, R() * 0.9 - 0.45, 0]));
  out.push(xf(picketGeo(D), [0.02, 0, 0.35], [0, 0, -0.75]), paint(xf(blob(0.1, 1, 0.5, 1, 0), [0.45, 0.03, -0.55]), '#9d968a'));
  return merge(out);
}
function ribbonGeo(len, flip) {
  const out = [paint(xf(rbox(len, 0.13, 0.03, 0.012, 1), [flip * len / 2, 0.72, 0]), '#d8432f', '#f26a50')];
  // the bow sits at the inner end of one half: the middle of the gate
  if (flip > 0) { for (const s of [-1, 1]) out.push(paint(xf(blob(0.14, 1, 0.7, 0.35, 1), [len + s * 0.13, 0.82, 0.02], [0, 0, s * 0.5]), '#e2533c', '#f6836a'), paint(xf(rbox(0.07, 0.34, 0.02, 0.01, 1), [len + s * 0.08, 0.44, 0.02], [0, 0, s * 0.35]), '#d8432f', '#f26a50')); out.push(paint(xf(blob(0.065, 1, 1, 0.7, 1), [len, 0.78, 0.04]), '#c93a28')); }
  return merge(out);
}
// a covering layer (fallen leaves, dry ground) drawn as one flat sheet over the lawn: the layer's grid is its alpha,
// a cell pattern in the shader makes the leaves and the cracked soil
const LAYER_VS = 'varying vec2 vXZ; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vXZ = w.xz; gl_Position = projectionMatrix * viewMatrix * w; }';
const LAYER_FS = `uniform sampler2D uM; uniform vec4 uRect; uniform float uLeaf; uniform float uFade; uniform vec3 uC0; uniform vec3 uC1; uniform vec3 uC2; uniform vec3 uC3; varying vec2 vXZ;
float h(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
vec4 dots(vec2 p, float s) { vec2 q = p * s, i = floor(q), f = fract(q) - 0.5; vec2 o = vec2(h(i + 1.7), h(i + 4.3)) - 0.5; float a = h(i) * 6.283; vec2 d = f - o * 0.5; d = mat2(cos(a), -sin(a), sin(a), cos(a)) * d; float l = length(d * vec2(1.0, 1.9)); return vec4(h(i + 9.1), h(i + 3.3), smoothstep(0.36, 0.24, l), 0.0); }
void main() {
  vec2 uv = (vXZ - uRect.xy) / uRect.zw; float m = texture2D(uM, uv).r, n = h(floor(vXZ * 3.0));
  float edge = smoothstep(0.28 + n * 0.2, 0.62, m); if (edge < 0.01) discard;
  vec3 col; float a;
  if (uLeaf > 0.5) { vec4 d1 = dots(vXZ, 4.2), d2 = dots(vXZ + 7.3, 6.1); float pick = d1.z > 0.1 ? d1.x : d2.x; col = pick < 0.25 ? uC0 : pick < 0.5 ? uC1 : pick < 0.75 ? uC2 : uC3; col *= 0.82 + 0.3 * (d1.z > 0.1 ? d1.y : d2.y); float base = 0.5 + 0.2 * n; a = clamp(base + max(d1.z, d2.z), 0.0, 1.0); if (max(d1.z, d2.z) < 0.1) col = mix(uC3, uC0, 0.5) * 0.7; }
  else { float k = h(floor(vXZ * 1.7)) * 0.5 + n * 0.5; col = mix(uC0, uC1, k); float cr = abs(sin(vXZ.x * 4.1 + sin(vXZ.y * 3.3) * 1.9)) * abs(sin(vXZ.y * 3.7 + sin(vXZ.x * 2.9) * 1.6)); col = mix(uC2, col, smoothstep(0.0, 0.07, cr)); a = 0.95; }
  gl_FragColor = vec4(col, a * edge * uFade);
}`;
function layerMesh(world, ly, ox, oz, leaf) {
  const THREE = window.THREE, px = new Uint8Array(ly.cols * ly.rows), tex = new THREE.DataTexture(px, ly.cols, ly.rows, THREE.RedFormat, THREE.UnsignedByteType);
  tex.magFilter = tex.minFilter = THREE.LinearFilter; tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping;
  const cols = leaf ? ['#d9822b', '#e9b13b', '#c4552d', '#a8682a'] : ['#9b7448', '#c49a64', '#6a4c2d', '#b38a56'], w = ly.cols * ly.cell, d = ly.rows * ly.cell;
  const mat = new THREE.ShaderMaterial({ vertexShader: LAYER_VS, fragmentShader: LAYER_FS, transparent: true, depthWrite: false,
    uniforms: { uM: { value: tex }, uRect: { value: new THREE.Vector4(ox, oz, w, d) }, uLeaf: { value: leaf ? 1 : 0 }, uFade: { value: 1 }, uC0: { value: new THREE.Color(cols[0]) }, uC1: { value: new THREE.Color(cols[1]) }, uC2: { value: new THREE.Color(cols[2]) }, uC3: { value: new THREE.Color(cols[3]) } } });
  const geo = new THREE.PlaneGeometry(w, d); geo.rotateX(-Math.PI / 2); const m = new THREE.Mesh(geo, mat); m.position.set(ox + w / 2, leaf ? 0.1 : 0.085, oz + d / 2); m.renderOrder = 2;
  const sync = () => { for (let k = 0; k < px.length; k++) px[k] = ly.m[k] ? 255 : 0; tex.needsUpdate = true; }; sync();
  return { mesh: m, sync, mat, fade: -1, dispose() { geo.dispose(); mat.dispose(); tex.dispose(); } };
}
// the tools, about 0.7 m long, built to ride on Buzzy's right fender
const TOOLS = {
  rake: () => [paint(xf(cyl(0.028, 0.026, 1.0, 6), [0, 0, 0]), '#b98a5e', '#d9ae7e'), paint(xf(rbox(0.46, 0.06, 0.07, 0.02, 1), [0, 1.0, 0]), '#e9795b', '#f29a7a'), ...[...Array(7)].map((_, i) => paint(xf(cyl(0.012, 0.008, 0.14, 4), [-0.2 + i * 0.066, 0.86, 0.02]), '#c9d3d8'))],
  trim: () => [...[-1, 1].map((s) => paint(xf(blob(0.06, 0.5, 4.2, 1, 1), [s * 0.035, 0.62, 0], [0, 0, s * 0.18]), '#dfe6ea', '#ffffff')), ...[-1, 1].map((s) => paint(xf(rbox(0.07, 0.34, 0.07, 0.03, 1), [s * 0.1, 0.0, 0], [0, 0, -s * 0.25]), '#e9795b', '#f29a7a')), paint(xf(blob(0.04, 1, 1, 1, 0), [0, 0.36, 0.03]), '#f6b93b')],
  fix: () => [paint(xf(cyl(0.03, 0.028, 0.72, 6), [0, 0, 0]), '#b98a5e', '#d9ae7e'), paint(xf(rbox(0.3, 0.13, 0.13, 0.03, 2), [0, 0.68, 0]), '#8f9aa2', '#c9d3d8'), paint(xf(rbox(0.06, 0.15, 0.15, 0.02, 1), [0.04, 0.67, 0]), '#e9795b')],
  water: () => [paint(xf(lathe([[0, 0], [0.17, 0], [0.19, 0.08], [0.17, 0.3], [0.12, 0.34], [0, 0.34]], 14), [0, 0, 0]), '#2bb3a3', '#5fd0c2'), paint(xf(cyl(0.03, 0.018, 0.34, 6), [0.13, 0.1, 0], [0, 0, -0.95]), '#2bb3a3'), paint(xf(blob(0.05, 1, 0.5, 1, 0), [0.4, 0.29, 0], [0, 0, -0.95]), '#f6b93b'), paint(xf(new (window.THREE.TorusGeometry)(0.12, 0.022, 6, 14, Math.PI), [-0.02, 0.33, 0]), '#249a8c')],
  plant: () => [paint(xf(blob(0.2, 1, 1.25, 0.8, 1), [0, 0.22, 0]), '#e2cfa4', '#f1e6cf'), paint(xf(cyl(0.12, 0.08, 0.07, 10), [0, 0.44, 0]), '#b98a5e'), paint(xf(rbox(0.2, 0.13, 0.02, 0.02, 1), [0, 0.16, 0.16]), '#e9795b'), paint(xf(blob(0.06, 1, 0.3, 0.55, 0), [0.05, 0.56, 0], [0, 0, -0.6]), '#5fae4c'), paint(xf(blob(0.06, 1, 0.3, 0.55, 0), [-0.05, 0.56, 0], [0, 0, 0.6]), '#86c85a'), paint(xf(cyl(0.01, 0.01, 0.12, 4), [0, 0.47, 0]), '#5fae4c')],
};

/**
 * Builds the restoration things of slot `s` ({ g, ox, oz }) in district look `D`. `spots[i]` are stage i's spots
 * (garden metres, from logic.restSpots). Returns { show(st, got), hit(i, j), look(before, st, got), snip(), ribbon, tool(kind),
 * update(dt, t), dispose() }.
 */
export function createRestore(world, cfg, s, D, spots, layers = []) {
  const THREE = window.THREE, M = world.M, R = rng(s.g.seed * 5 + 3), group = new THREE.Group(), geos = [], items = [];
  const add = (geo, mat, x, z, ry = 0) => { geos.push(geo); const m = mesh(geo, mat); m.position.set(x, 0, z); m.rotation.y = ry; group.add(m); return m; };
  const k = (i) => cfg.restore.stages[i].k, wx = (p) => s.ox + p.x, wz = (p) => s.oz + p.z, x0 = s.ox, x1 = s.ox + s.g.w, gh = cfg.restore.gapHalfM;
  // one shared shape per kind (the plank pile and the fence panel are the same in every gap); each spot gets its own mesh so it can move alone
  const shared = { trim: shaggyGeo(R), trimDone: neatGeo(D.leaf), fix: planksGeo(D, R), fixDone: fenceGeo(D, 0, -gh, 0, gh) };
  for (let i = 1; i <= 5; i++) spots[i].forEach((p, j) => {
    const it = { i, j, p, kind: k(i), t: -1, pre: null, post: null };
    if (it.kind === 'trim' && !p.side) { it.pre = add(shared.trim, M.leaf, wx(p), wz(p), R() * 6); it.post = add(shared.trimDone, M.leaf, wx(p), wz(p), R() * 6); } // a loose shrub out on the lawn
    else if (it.kind === 'trim') { const ox = p.side < 0 ? x0 : x1; it.pre = add(shared.trim, M.leaf, ox - p.side * 0.12 + p.side * 0.25, wz(p)); it.post = add(shared.trimDone, M.leaf, ox + p.side * 0.68, wz(p), p.side < 0 ? 0 : Math.PI); }
    if (it.kind === 'fix') { const ox = p.side < 0 ? x0 : x1; it.pre = add(shared.fix, M.matte, ox, wz(p), p.side < 0 ? 0 : Math.PI); it.post = add(shared.fixDone, M.matte, ox, wz(p)); }
    if (it.kind === 'plant') { const col = FLOWERS[j % 4 === 3 ? 5 : j % 4]; it.pre = add(moundGeo(col), M.matte, wx(p), wz(p), 0.6 + R() * 0.6); it.post = add(bloomGeo(R, col, D.leaf), M.leaf, wx(p), wz(p), R() * 6); }
    items.push(it);
  });
  // covering layers: leaves to rake and dry ground to water, each one sheet over the lawn
  const sheets = []; layers.forEach((ly, i) => { if (!ly) return; const L = layerMesh(world, ly, s.ox, s.oz, k(i) === 'rake'); L.i = i; L.ly = ly; group.add(L.mesh); sheets[i] = L; });
  // the opening ribbon across the gate, in two halves that fall apart when Buzzy drives through
  const gx = s.ox + s.g.w / 2, gz = s.oz + 0.18, halves = [-1, 1].map((f) => { const geo = ribbonGeo(GATE_HALF_M - 0.08, f); geos.push(geo); const m = mesh(geo, M.enamel, false); m.position.set(gx - f * (GATE_HALF_M - 0.08), 0, gz); group.add(m); return m; });
  const rib = { x: gx, z: gz, t: -1, on: true };
  world.scene.add(group);
  const vis = (m, v, sc = 1) => { if (!m) return; m.visible = v; m.scale.setScalar(sc); };
  let state = { st: 0, got: [] };
  /** Sets every thing to its look for stage `st` with spots `got` of that stage done (no animation). */
  function show(st, got) {
    state = { st, got: got.slice() };
    for (const it of items) { const done = st > it.i || (st === it.i && got.includes(it.j)); it.t = -1; vis(it.pre, !done); vis(it.post, done); }
    for (const L of sheets) if (L) { L.fade = -1; L.mat.uniforms.uFade.value = 1; L.mesh.visible = st <= L.i; L.sync(); }
    rib.on = st < 7; rib.t = -1; halves.forEach((m, f) => { m.visible = rib.on; m.rotation.set(0, 0, 0); m.position.y = 0; void f; });
  }
  return {
    group, items, ribbon: rib, show,
    /** The spot j of stage i is done: its fixed look grows in (the effects and sounds are the game's). */
    hit(i, j) { const it = items.find((q) => q.i === i && q.j === j); if (!it) return; it.t = 0; if (it.post) vis(it.post, true, 0.01); if (!state.got.includes(j)) state.got.push(j); },
    /** The whole garden in its first, untouched look (true), or back to stage `st` with spots `got` (false), for the before picture. */
    look(before, st, got) {
      if (before) { for (const L of sheets) if (L) { L.keep = L.ly.m.slice(); L.ly.m.set(L.ly.m0); } show(0, []); }
      else { for (const L of sheets) if (L && L.keep) { L.ly.m.set(L.keep); L.keep = null; } show(st, got); }
    },
    /** The layer of stage i changed: it is uploaded with the next draw. */
    layerDirty(i) { if (sheets[i]) sheets[i].dirty = true; },
    /** The rest of stage i's layer fades away (the stage is done). */
    layerFade(i) { if (sheets[i]) sheets[i].fade = 0; },
    /** The ribbon snaps: both halves fall to the sides. */
    snip() { rib.t = 0; },
    /** A new tool to put on Buzzy. */
    tool(kind) { const f = TOOLS[kind]; return f ? mesh(merge(f()), M.enamel) : null; },
    update(dt, t) {
      for (const it of items) {
        if (it.t < 0) continue; it.t += dt; const u = Math.min(1, it.t / 0.7);
        if (it.pre) { const v = Math.max(0, 1 - ease(Math.min(1, it.t / 0.4))); it.pre.scale.set(1 + (1 - v) * 0.25, Math.max(0.01, v), 1 + (1 - v) * 0.25); if (v <= 0) it.pre.visible = false; }
        if (it.post) { const g = it.kind === 'fix' ? [1, Math.max(0.01, back(u)), 1] : [Math.max(0.01, back(u)), Math.max(0.01, back(u)), Math.max(0.01, back(u))]; it.post.scale.set(...g); }
        if (it.t > 1) it.t = -1;
      }
      for (const L of sheets) { if (!L) continue; if (L.dirty) { L.dirty = false; L.sync(); } if (L.fade >= 0) { L.fade += dt; L.mat.uniforms.uFade.value = Math.max(0, 1 - L.fade / 0.8); if (L.fade > 0.8) { L.fade = -1; L.mesh.visible = false; } } }
      if (rib.t >= 0 && rib.on) { rib.t += dt; const u = Math.min(1, rib.t / 0.9); halves.forEach((m, f) => { const sd = f ? 1 : -1; m.rotation.z = -sd * ease(u) * 1.3; m.position.y = -ease(u) * 0.3; m.position.x = gx - sd * (GATE_HALF_M - 0.08) - sd * u * 0.25; }); if (u >= 1) { rib.on = false; halves.forEach((m) => { m.visible = false; }); } }
      else if (rib.on) halves.forEach((m, f) => { m.rotation.z = Math.sin(t * 2.2 + f) * 0.02; });
      for (const it of items) if (it.kind === 'plant' && it.post && it.post.visible && it.t < 0) it.post.rotation.z = Math.sin(t * 1.6 + it.j) * 0.025; // flower bushes nod in the breeze
    },
    dispose() { world.scene.remove(group); for (const g of new Set(geos)) g.dispose(); for (const L of sheets) if (L) L.dispose(); },
  };
}
