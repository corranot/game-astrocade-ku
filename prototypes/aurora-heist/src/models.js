// Low-poly toy mesh builders (matte plastic + rim light). Uses global THREE at call time.
import { TIERS } from './logic/economy.js';

const T = () => window.THREE;
const matCache = new Map();
// Low-quality profile swaps clearcoat physical plastic for cheaper standard shading.
let physicalMats = true;
export function setMaterialQuality(physical) { if (physical !== physicalMats) { physicalMats = physical; matCache.clear(); } }
let shadowTexture = null, shadowGeo = null;
export function makeContactShadow(radius = 1, opacity = 0.42) {
  const THREE = T();
  if (!shadowTexture) {
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const g = c.getContext('2d');
    const gr = g.createRadialGradient(64, 64, 4, 64, 64, 62);
    gr.addColorStop(0, 'rgba(8,18,38,0.9)'); gr.addColorStop(0.35, 'rgba(12,27,50,0.58)'); gr.addColorStop(0.72, 'rgba(23,39,62,0.2)'); gr.addColorStop(1, 'rgba(33,53,78,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 128, 128); shadowTexture = new THREE.CanvasTexture(c);
    shadowGeo = new THREE.PlaneGeometry(2, 2);
  }
  const m = new THREE.Mesh(shadowGeo, new THREE.MeshBasicMaterial({ map: shadowTexture, transparent: true, opacity, depthWrite: false, toneMapped: false }));
  m.rotation.x = -Math.PI / 2; m.position.y = 0.018; m.scale.set(radius, radius, 1); m.renderOrder = 1;
  return m;
}

/** Matte plastic material with a crisp fresnel rim highlight. */
export function toyMat(color, opts = {}) {
  const keyOpts = { ...opts }; delete keyOpts.map;
  const key = color + '|' + JSON.stringify(keyOpts) + (opts.map ? `|map:${opts.map.uuid}` : '');
  if (matCache.has(key)) return matCache.get(key);
  const THREE = T();
  const Mat = physicalMats ? THREE.MeshPhysicalMaterial : THREE.MeshStandardMaterial;
  const extra = physicalMats ? { clearcoat: opts.coat ?? 0.34, clearcoatRoughness: opts.coatRough ?? 0.18, ior: 1.34 } : {};
  const m = new Mat({
    ...extra,
    color, roughness: opts.rough ?? 0.29, metalness: opts.metal ?? 0.025, vertexColors: !!opts.vertexColors,
    emissive: opts.emissive ?? 0x000000, emissiveIntensity: opts.ei ?? 1,
    flatShading: !!opts.flat, transparent: !!opts.opacity, opacity: opts.opacity ?? 1,
    map: opts.map || null,
  });
  if (opts.rim !== false) {
    const rimStr = (opts.rim ?? 0.54).toFixed(2);
    m.onBeforeCompile = (sh) => {
      sh.fragmentShader = sh.fragmentShader.replace('#include <dithering_fragment>',
        `float rimF = pow(1.0 - abs(dot(normalize(normal), normalize(vViewPosition))), 3.0);
         gl_FragColor.rgb += vec3(0.85,0.95,1.0) * rimF * ${rimStr};
         #include <dithering_fragment>`);
    };
  }
  matCache.set(key, m);
  return m;
}

const geoCache = new Map();
function geo(key, make) {
  if (!geoCache.has(key)) geoCache.set(key, make());
  return geoCache.get(key);
}
function box(w, h, d, color, opts) {
  const THREE = T();
  const m = new THREE.Mesh(geo(`b${w},${h},${d}`, () => new THREE.BoxGeometry(w, h, d)), toyMat(color, opts));
  // Repeated small toy parts use blob contact shadows instead of shadow-map passes.
  m.castShadow = false; m.receiveShadow = false;
  return m;
}
function sphere(r, color, opts, ws = 14, hs = 10) {
  const THREE = T();
  const m = new THREE.Mesh(geo(`s${r},${ws},${hs}`, () => new THREE.SphereGeometry(r, ws, hs)), toyMat(color, opts));
  // Repeated small toy parts use blob contact shadows instead of shadow-map passes.
  m.castShadow = false; m.receiveShadow = false;
  return m;
}
function cone(r, h, color, seg = 8, opts) {
  const THREE = T();
  const m = new THREE.Mesh(geo(`c${r},${h},${seg}`, () => new THREE.ConeGeometry(r, h, seg)), toyMat(color, opts));
  // Repeated small toy parts use blob contact shadows instead of shadow-map passes.
  m.castShadow = false; m.receiveShadow = false;
  return m;
}
function cyl(rt, rb, h, color, seg = 12, opts) {
  const THREE = T();
  const m = new THREE.Mesh(geo(`y${rt},${rb},${h},${seg}`, () => new THREE.CylinderGeometry(rt, rb, h, seg)), toyMat(color, opts));
  // Repeated small toy parts use blob contact shadows instead of shadow-map passes.
  m.castShadow = false; m.receiveShadow = false;
  return m;
}
export const prim = { box, sphere, cone, cyl };

/** Merge static flat-color parts of a toy character into one vertex-colored draw call. */
function mergeStaticChildren(THREE, parent, animated = []) {
  const excluded = new Set(animated);
  const meshes = parent.children.filter((m) => m.isMesh && !excluded.has(m) && !m.material?.map);
  if (meshes.length < 2) return null;
  const positions = [], normals = [], colors = [];
  const p = new THREE.Vector3(), n = new THREE.Vector3(), normalMatrix = new THREE.Matrix3();
  for (const m of meshes) {
    m.updateMatrix(); normalMatrix.getNormalMatrix(m.matrix);
    const pos = m.geometry.attributes.position, nor = m.geometry.attributes.normal, index = m.geometry.index;
    const color = m.material.color || fxColorWhite, vertexCount = index ? index.count : pos.count;
    for (let i = 0; i < vertexCount; i++) {
      const vi = index ? index.getX(i) : i;
      p.fromBufferAttribute(pos, vi).applyMatrix4(m.matrix); positions.push(p.x, p.y, p.z);
      if (nor) { n.fromBufferAttribute(nor, vi).applyMatrix3(normalMatrix).normalize(); normals.push(n.x, n.y, n.z); }
      colors.push(color.r, color.g, color.b);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  const material = toyMat(0xffffff, { vertexColors: true, rough: 0.3, rim: 0.5 });
  const merged = new THREE.Mesh(geometry, material); merged.castShadow = false; merged.receiveShadow = false;
  for (const m of meshes) parent.remove(m);
  parent.add(merged);
  return merged;
}
const fxColorWhite = { r: 1, g: 1, b: 1 };
function makeTwoLimbBatch(THREE, geometry, material, left, right, parent) {
  const batch = new THREE.InstancedMesh(geometry, material, 2); batch.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  batch.frustumCulled = false; batch.castShadow = false; batch.receiveShadow = false;
  const dummy = new THREE.Object3D();
  [[left, 0], [right, 1]].forEach(([tr, i]) => {
    dummy.position.set(tr.x, tr.y, tr.z); dummy.rotation.set(tr.rx || 0, tr.ry || 0, tr.rz || 0); dummy.scale.setScalar(1); dummy.updateMatrix(); batch.setMatrixAt(i, dummy.matrix);
  });
  batch.instanceMatrix.needsUpdate = true; parent.add(batch);
  return { batch, dummy };
}
export function updateTwoLimbBatch(batch, dummy, lx, ly, lz, lrx, lry, lrz, rx, ry, rz, rrx, rry, rrz) {
  dummy.position.set(lx, ly, lz); dummy.rotation.set(lrx, lry, lrz); dummy.scale.setScalar(1); dummy.updateMatrix(); batch.setMatrixAt(0, dummy.matrix);
  dummy.position.set(rx, ry, rz); dummy.rotation.set(rrx, rry, rrz); dummy.updateMatrix(); batch.setMatrixAt(1, dummy.matrix);
  batch.instanceMatrix.needsUpdate = true;
}

function canvasTex(w, h, draw) {
  const THREE = T();
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  return t;
}

let stripeTex = null, rainbowTex = null;
function getStripeTex() {
  if (!stripeTex) stripeTex = canvasTex(64, 64, (g, w, h) => {
    g.fillStyle = '#fff'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#ff2a4a';
    for (let i = -2; i < 6; i++) { g.save(); g.translate(i * 16, 0); g.beginPath(); g.moveTo(0, 0); g.lineTo(8, 0); g.lineTo(8 + 32, h); g.lineTo(32, h); g.fill(); g.restore(); }
  });
  return stripeTex;
}
function getRainbowTex() {
  if (!rainbowTex) rainbowTex = canvasTex(128, 32, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, w, 0);
    ['#ff4d6d', '#ffb347', '#fff36b', '#6bff9e', '#5ad1ff', '#9b6bff', '#ff4d6d'].forEach((c, i, a) => gr.addColorStop(i / (a.length - 1), c));
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
  });
  return rainbowTex;
}

/** Egg mesh for a rarity tier. Returns group with userData.body and fx. */
export function makeEgg(tier) {
  const THREE = T();
  const g = new THREE.Group();
  const eggGeo = geo('egg' + (tier === 3 ? 'f' : ''), () => {
    const gg = new THREE.SphereGeometry(0.5, tier === 3 ? 8 : 16, tier === 3 ? 6 : 12);
    const p = gg.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const y = p.getY(i);
      const s = y > 0 ? 1 - y * 0.35 : 1; // pointy top
      p.setX(i, p.getX(i) * s); p.setZ(i, p.getZ(i) * s); p.setY(i, y * 1.3);
    }
    gg.computeVertexNormals();
    return gg;
  });
  let mat;
  const c = TIERS[tier].color;
  if (tier === 0) mat = toyMat(c, { rough: 0.24 });
  else if (tier === 1) mat = toyMat(c, { rough: 0.22, emissive: 0x1a6080, ei: 0.5 });
  else if (tier === 2) mat = toyMat(0xffffff, { rough: 0.22, map: getStripeTex(), metal: 0.03 });
  else if (tier === 3) mat = toyMat(c, { rough: 0.12, flat: true, emissive: 0x5a20c0, ei: 0.6, rim: 0.9 });
  else if (tier === 4) mat = toyMat(c, { rough: 0.18, metal: 0.18, emissive: 0xb07000, ei: 0.6 });
  else mat = toyMat(0xffffff, { rough: 0.18, map: getRainbowTex(), metal: 0.05, emissive: 0x553355, ei: 0.8, rim: 1.0 });
  const body = new THREE.Mesh(eggGeo, mat);
  body.castShadow = false;
  body.position.y = 0.65;
  g.add(body);
  g.userData.body = body;
  g.userData.tier = tier;
  return g;
}

/** Shared vertical rarity beams for legendary / mythic eggs. */
const beamGeoCache = new Map(), beamMatCache = new Map();
export function makeBeam(color, h = 30, r = 0.6) {
  const THREE = T(), key = `${color}:${h}:${r}`;
  let geometry = beamGeoCache.get(key); if (!geometry) { geometry = new THREE.CylinderGeometry(r, r * 1.4, h, 12, 1, true); beamGeoCache.set(key, geometry); }
  let material = beamMatCache.get(color); if (!material) { material = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.2, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }); beamMatCache.set(color, material); }
  const m = new THREE.Mesh(geometry, material); m.position.y = h / 2; m.castShadow = false; m.receiveShadow = false; return m;
}

/** Nest: twiggy ring on a pedestal. */
export function makeNest(tier) {
  const THREE = T();
  const g = new THREE.Group();
  const ring = new THREE.Mesh(geo('nest', () => new THREE.TorusGeometry(0.75, 0.28, 6, 12)), toyMat(0xb5743a, { flat: true, rim: 0.2 }));
  ring.rotation.x = Math.PI / 2; ring.position.y = 0.3; ring.castShadow = false; ring.receiveShadow = false;
  g.add(ring);
  const glowCol = [0xffffff, 0x6fd8ff, 0xff3b5c, 0x9b4dff, 0xffc21a, 0xff66ff][tier];
  const glow = new THREE.Mesh(geo('nestglow', () => new THREE.CircleGeometry(1.5, 24)),
    new THREE.MeshBasicMaterial({ color: glowCol, transparent: true, opacity: 0.35, depthWrite: false }));
  glow.rotation.x = -Math.PI / 2; glow.position.y = 0.04;
  g.add(glow);
  g.userData.glow = glow;
  return g;
}

/** Blocky toy kid (player / rivals). */
export function makeKid(jacket, hat, skin = 0xffd2a8) {
  const THREE = T();
  const root = new THREE.Group();
  const shadow = makeContactShadow(0.95, 0.64); root.add(shadow);
  const rig = new THREE.Group(); root.add(rig);
  const body = box(1.0, 1.0, 0.7, jacket); body.position.y = 1.15; rig.add(body);
  const belt = box(1.04, 0.14, 0.74, 0x2b2b44); belt.position.y = 0.75; rig.add(belt);
  const head = box(0.85, 0.8, 0.8, skin); head.position.y = 2.05; rig.add(head);
  const eyeL = box(0.12, 0.18, 0.05, 0x1a1a2e); eyeL.position.set(-0.18, 2.1, 0.41); rig.add(eyeL);
  const eyeR = eyeL.clone(); eyeR.position.x = 0.18; rig.add(eyeR);
  const cheekL = box(0.14, 0.08, 0.04, 0xff8a9a); cheekL.position.set(-0.3, 1.93, 0.41); rig.add(cheekL);
  const cheekR = cheekL.clone(); cheekR.position.x = 0.3; rig.add(cheekR);
  const hatB = box(0.95, 0.3, 0.9, hat); hatB.position.y = 2.5; rig.add(hatB);
  const hatT = cone(0.35, 0.55, hat, 6); hatT.position.y = 2.9; rig.add(hatT);
  const pom = sphere(0.18, 0xffffff, {}, 8, 6); pom.position.y = 3.2; rig.add(pom);
  const armProto = box(0.3, 0.8, 0.3, jacket); armProto.geometry = armProto.geometry.clone(); armProto.geometry.translate(0, -0.35, 0);
  const arms = makeTwoLimbBatch(THREE, armProto.geometry, armProto.material, { x: -0.65, y: 1.55, z: 0 }, { x: 0.65, y: 1.55, z: 0 }, rig);
  const legGeo = new THREE.BoxGeometry(0.38, 0.6, 0.42); legGeo.translate(0, -0.3, 0);
  const legMat = toyMat(0x2b2b44), legs = makeTwoLimbBatch(THREE, legGeo, legMat, { x: -0.24, y: 0.65, z: 0 }, { x: 0.24, y: 0.65, z: 0 }, rig);
  const pack = box(0.8, 0.7, 0.3, 0x8a5a2b); pack.position.set(0, 1.2, -0.48); rig.add(pack);
  mergeStaticChildren(THREE, rig, [arms.batch, legs.batch]);
  root.userData = { rig, armBatch: arms.batch, armDummy: arms.dummy, armAnchors: [[-0.65, 1.55, 0], [0.65, 1.55, 0]], legBatch: legs.batch, legDummy: legs.dummy, legAnchors: [[-0.24, 0.65, 0], [0.24, 0.65, 0]], head, throwT: 0, shadow, stackY: 1.7, stackZ: -0.75 };
  return root;
}

export function makePenguin(scale = 1) {
  const THREE = T();
  const root = new THREE.Group();
  const shadow = makeContactShadow(0.95 * scale, 0.64); root.add(shadow);
  const rig = new THREE.Group(); root.add(rig);
  const body = box(1.2, 1.6, 1.0, 0x1d2540); body.position.y = 0.95; rig.add(body);
  const belly = box(0.9, 1.2, 0.1, 0xffffff); belly.position.set(0, 0.85, 0.52); rig.add(belly);
  const eyeL = box(0.24, 0.24, 0.05, 0xffffff); eyeL.position.set(-0.24, 1.45, 0.52); rig.add(eyeL);
  const eyeR = eyeL.clone(); eyeR.position.x = 0.24; rig.add(eyeR);
  const pL = box(0.1, 0.12, 0.06, 0x111111); pL.position.set(-0.22, 1.43, 0.56); rig.add(pL);
  const pR = pL.clone(); pR.position.x = 0.22; rig.add(pR);
  const beak = box(0.3, 0.16, 0.35, 0xff9a1a); beak.position.set(0, 1.25, 0.62); rig.add(beak);
  const armProto = box(0.16, 0.9, 0.5, 0x1d2540); armProto.geometry = armProto.geometry.clone(); armProto.geometry.translate(0, -0.4, 0);
  const arms = makeTwoLimbBatch(THREE, armProto.geometry, armProto.material, { x: -0.68, y: 1.4, z: 0 }, { x: 0.68, y: 1.4, z: 0 }, rig);
  const feetProto = box(0.4, 0.12, 0.5, 0xff9a1a);
  const feet = makeTwoLimbBatch(THREE, feetProto.geometry, feetProto.material, { x: -0.28, y: 0.06, z: 0.2 }, { x: 0.28, y: 0.06, z: 0.2 }, rig);
  const cap = box(1.0, 0.25, 0.9, 0x2266ff); cap.position.y = 1.85; rig.add(cap);
  const visor = box(0.9, 0.08, 0.4, 0x2266ff); visor.position.set(0, 1.76, 0.6); rig.add(visor);
  root.scale.setScalar(scale);
  mergeStaticChildren(THREE, rig, [arms.batch, feet.batch]);
  root.userData = { rig, armBatch: arms.batch, armDummy: arms.dummy, armAnchors: [[-0.68, 1.4, 0], [0.68, 1.4, 0]], legBatch: feet.batch, legDummy: feet.dummy, legAnchors: [[-0.28, 0.06, 0.2], [0.28, 0.06, 0.2]], head: cap, shadow };
  return root;
}

export function makeSnowman() {
  const THREE = T();
  const root = new THREE.Group();
  const shadow = makeContactShadow(1.25, 0.64); root.add(shadow);
  const rig = new THREE.Group(); root.add(rig);
  const b1 = sphere(0.95, 0xffffff, { rough: 0.8 }); b1.position.y = 0.9; rig.add(b1);
  const b2 = sphere(0.7, 0xffffff, { rough: 0.8 }); b2.position.y = 2.1; rig.add(b2);
  const b3 = sphere(0.5, 0xffffff, { rough: 0.8 }); b3.position.y = 3.0; rig.add(b3);
  const scarf = cyl(0.62, 0.62, 0.22, 0xff2a4a, 10); scarf.position.y = 2.6; rig.add(scarf);
  const tail = box(0.25, 0.6, 0.12, 0xff2a4a); tail.position.set(0.35, 2.3, 0.5); rig.add(tail);
  const nose = cone(0.1, 0.5, 0xff8a1a, 6); nose.rotation.x = Math.PI / 2; nose.position.set(0, 3.0, 0.65); rig.add(nose);
  const eL = box(0.1, 0.1, 0.06, 0x111111); eL.position.set(-0.17, 3.15, 0.45); rig.add(eL);
  const eR = eL.clone(); eR.position.x = 0.17; rig.add(eR);
  const hat = cyl(0.36, 0.36, 0.55, 0x222233, 10); hat.position.y = 3.6; rig.add(hat);
  const brim = cyl(0.55, 0.55, 0.08, 0x222233, 12); brim.position.y = 3.35; rig.add(brim);
  const armGeo = new THREE.BoxGeometry(0.1, 1.0, 0.1); armGeo.translate(0, -0.45, 0);
  const armL = new THREE.Mesh(armGeo, toyMat(0x7a4a22)); armL.position.set(-0.7, 2.3, 0); armL.rotation.z = -1.0; rig.add(armL);
  const armR = armL.clone(); armR.position.x = 0.7; armR.rotation.z = 1.0; rig.add(armR);
  mergeStaticChildren(THREE, rig);
  root.userData = { rig, head: b3, snowman: true, shadow };
  return root;
}

export function makePet(kind) {
  const THREE = T();
  const root = new THREE.Group();
  const shadow = makeContactShadow(0.55, 0.54); root.add(shadow);
  const rig = new THREE.Group(); root.add(rig);
  if (kind === 'penguin') {
    const b = box(0.6, 0.75, 0.5, 0x1d2540); b.position.y = 0.4; rig.add(b);
    const be = box(0.44, 0.5, 0.05, 0xffffff); be.position.set(0, 0.35, 0.26); rig.add(be);
    const k = box(0.16, 0.1, 0.18, 0xff9a1a); k.position.set(0, 0.6, 0.32); rig.add(k);
    const e = box(0.08, 0.1, 0.03, 0xffffff); e.position.set(-0.12, 0.7, 0.26); rig.add(e);
    const e2 = e.clone(); e2.position.x = 0.12; rig.add(e2);
  } else if (kind === 'fox') {
    const b = box(0.55, 0.45, 0.85, 0xf4f8ff); b.position.y = 0.4; rig.add(b);
    const h = box(0.5, 0.45, 0.45, 0xf4f8ff); h.position.set(0, 0.75, 0.45); rig.add(h);
    const sn = box(0.2, 0.16, 0.2, 0xf4f8ff); sn.position.set(0, 0.68, 0.75); rig.add(sn);
    const n = box(0.08, 0.08, 0.05, 0x222222); n.position.set(0, 0.72, 0.86); rig.add(n);
    const earL = cone(0.11, 0.25, 0xffffff, 4); earL.position.set(-0.15, 1.08, 0.45); rig.add(earL);
    const earR = earL.clone(); earR.position.x = 0.15; rig.add(earR);
    const tail = box(0.25, 0.25, 0.6, 0xbfe8ff); tail.position.set(0, 0.6, -0.6); tail.rotation.x = 0.6; rig.add(tail);
    const e = box(0.07, 0.09, 0.03, 0x222244); e.position.set(-0.12, 0.82, 0.68); rig.add(e);
    const e2 = e.clone(); e2.position.x = 0.12; rig.add(e2);
  } else {
    const aurora = kind === 'aurora';
    const fur = aurora ? 0xe6d6ff : 0xffffff;
    const b = box(0.8, 0.85, 0.65, fur, aurora ? { emissive: 0x6633aa, ei: 0.4 } : {}); b.position.y = 0.5; rig.add(b);
    const f = box(0.5, 0.4, 0.05, aurora ? 0xff66ff : 0x6fb8ff); f.position.set(0, 0.62, 0.34); rig.add(f);
    const e = box(0.09, 0.1, 0.03, 0x111122); e.position.set(-0.12, 0.68, 0.37); rig.add(e);
    const e2 = e.clone(); e2.position.x = 0.12; rig.add(e2);
    const hL = cone(0.09, 0.25, 0xfff0c0, 5); hL.position.set(-0.3, 1.05, 0); hL.rotation.z = 0.3; rig.add(hL);
    const hR = hL.clone(); hR.position.x = 0.3; hR.rotation.z = -0.3; rig.add(hR);
  }
  mergeStaticChildren(THREE, rig);
  root.userData = { rig, shadow };
  return root;
}

/** Translucent ice cube used for frozen characters. */
export function makeIceCube(size = 2.2, h = 3.4) {
  const THREE = T();
  const m = new THREE.Mesh(new THREE.BoxGeometry(size, h, size),
    new THREE.MeshStandardMaterial({ color: 0xaeefff, transparent: true, opacity: 0.5, roughness: 0.05, emissive: 0x3aa8d8, emissiveIntensity: 0.35, depthWrite: false }));
  m.position.y = h / 2;
  return m;
}

export function makeCoin() {
  const THREE = T();
  const m = new THREE.Mesh(geo('coin', () => { const g = new THREE.CylinderGeometry(0.35, 0.35, 0.1, 14); g.rotateX(Math.PI / 2); return g; }),
    toyMat(0xffc21a, { metal: 0.5, rough: 0.3, emissive: 0x805000, ei: 0.5 }));
  return m;
}

/** Cozy igloo base. */
export function makeIgloo(accent) {
  const THREE = T();
  const g = new THREE.Group();
  const dome = new THREE.Mesh(new THREE.SphereGeometry(3.4, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), toyMat(0xf4fbff, { flat: true, rim: 0.3 }));
  dome.castShadow = true; dome.receiveShadow = true; g.add(dome);
  const tun = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.3, 2.2, 10, 1, false, 0, Math.PI), toyMat(0xe6f4ff, { flat: true }));
  tun.rotation.z = Math.PI / 2; tun.rotation.y = Math.PI / 2; tun.position.set(0, 0, 3.2); tun.castShadow = true; g.add(tun);
  const door = new THREE.Mesh(new THREE.CircleGeometry(0.95, 10, 0, Math.PI), toyMat(0x24304d, { rim: false }));
  door.position.set(0, 0.02, 4.31); g.add(door);
  const flag = box(0.08, 2.2, 0.08, 0x8a5a2b); flag.position.set(1.8, 3.6, 0); g.add(flag);
  const cloth = box(0.9, 0.55, 0.06, accent); cloth.position.set(2.25, 4.4, 0); g.add(cloth);
  g.userData.cloth = cloth;
  mergeStaticChildren(THREE, g);
  return g;
}

/** Grand ice castle (after rebirth). Size grows with level. */
export function makeCastle(accent, level) {
  const THREE = T();
  const g = new THREE.Group();
  const ice = toyMat(0xbfefff, { rough: 0.15, emissive: 0x2a80b0, ei: 0.25, rim: 0.8 });
  const ice2 = toyMat(0x8fdcff, { rough: 0.15, emissive: 0x2a70a0, ei: 0.3, flat: true });
  const keep = new THREE.Mesh(new THREE.BoxGeometry(5, 4 + level * 0.6, 4), ice);
  keep.position.y = keep.geometry.parameters.height / 2; keep.castShadow = true; keep.receiveShadow = true; g.add(keep);
  const towers = [[-3, -2], [3, -2], [-3, 2], [3, 2]];
  towers.forEach(([x, z], i) => {
    const h = 5.5 + level * 0.8 + (i < 2 ? 1 : 0);
    const t = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.0, h, 8), ice2);
    t.position.set(x, h / 2, z); t.castShadow = true; g.add(t);
    const roof = new THREE.Mesh(new THREE.ConeGeometry(1.25, 2, 8), toyMat(accent, { rim: 0.4 }));
    roof.position.set(x, h + 1, z); roof.castShadow = true; g.add(roof);
  });
  const gate = box(1.8, 2.4, 0.3, 0x24304d); gate.position.set(0, 1.2, 2.05); g.add(gate);
  const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.9), toyMat(0xffffff, { emissive: 0x66ccff, ei: 0.9, flat: true }));
  crystal.position.y = keep.geometry.parameters.height + 1.4; g.add(crystal);
  g.userData.crystal = crystal;
  return g;
}

export function makeTree(s = 1) {
  const THREE = T();
  const g = new THREE.Group();
  const sh = makeContactShadow(2.4, 0.46); sh.position.y = 0.025; g.add(sh);
  const trunk = cyl(0.3, 0.4, 1.2, 0x7a4a22, 6, { flat: true, rim: 0.1 }); trunk.position.y = 0.6; g.add(trunk);
  const greens = [0x1f8a5a, 0x22a066, 0x28b673];
  for (let i = 0; i < 3; i++) {
    const r = 1.9 - i * 0.5, h = 1.8 - i * 0.2;
    const c = cone(r, h, greens[i], 6, { flat: true, rim: 0.15 }); c.position.y = 1.6 + i * 1.05; g.add(c);
    const sn = cone(r * 0.62, h * 0.42, 0xffffff, 6, { flat: true, rim: 0.15 }); sn.position.y = 1.6 + i * 1.05 + h * 0.32; g.add(sn);
  }
  g.scale.setScalar(s);
  return g;
}

let canePartsCache = null;
export function getCandyCaneParts() {
  if (!canePartsCache) {
    const THREE = T();
    const tex = getStripeTex().clone(); tex.needsUpdate = true;
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(1, 4);
    canePartsCache = { pole: new THREE.CylinderGeometry(0.3, 0.3, 5, 10), hook: new THREE.TorusGeometry(0.8, 0.3, 8, 12, Math.PI), material: toyMat(0xffffff, { map: tex, rough: 0.18, metal: 0.02, rim: 0.75 }) };
  }
  return canePartsCache;
}
export function makeCandyCane(s = 1) {
  const THREE = T(), g = new THREE.Group(), parts = getCandyCaneParts();
  const pole = new THREE.Mesh(parts.pole, parts.material); pole.position.y = 2.5; pole.castShadow = false; g.add(pole);
  const hook = new THREE.Mesh(parts.hook, parts.material); hook.position.set(0.8, 5, 0); hook.castShadow = false; g.add(hook);
  g.scale.setScalar(s); return g;
}

export function makeCloud() {
  const THREE = T();
  const g = new THREE.Group();
  const m = toyMat(0xffffff, { flat: true, rim: 0.2, emissive: 0x9fb8d8, ei: 0.35 });
  const n = 3 + Math.floor(Math.random() * 3);
  for (let i = 0; i < n; i++) {
    const s = new THREE.Mesh(geo('cloud', () => new THREE.IcosahedronGeometry(2, 0)), m);
    s.position.set(i * 2.4 - n * 1.2, Math.random() * 1.2, Math.random() * 1.5);
    s.scale.setScalar(0.8 + Math.random() * 0.9);
    g.add(s);
  }
  return g;
}
