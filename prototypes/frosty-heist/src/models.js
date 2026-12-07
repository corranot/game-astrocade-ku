// Low-poly blocky toy models built from three.js primitives.
const THREE = window.THREE;

const matCache = new Map();
export function mat(color, opts = {}) {
  const key = color + JSON.stringify(opts);
  if (!matCache.has(key)) {
    matCache.set(key, new THREE.MeshStandardMaterial({ color, roughness: 0.55, metalness: 0.0, flatShading: true, ...opts }));
  }
  return matCache.get(key);
}

const boxGeometryCache = new Map();
function boxGeometry(w, h, d) {
  const key = `${w}|${h}|${d}`;
  if (!boxGeometryCache.has(key)) boxGeometryCache.set(key, new THREE.BoxGeometry(w, h, d));
  return boxGeometryCache.get(key);
}
export function box(w, h, d, color, opts) {
  const m = new THREE.Mesh(boxGeometry(w, h, d), mat(color, opts));
  m.castShadow = true; m.receiveShadow = true;
  return m;
}

function shadowed(m) { m.castShadow = true; m.receiveShadow = true; return m; }
function disableDynamicShadows(root) {
  root.traverse((o) => { if (o.isMesh) { o.castShadow = false; o.receiveShadow = false; } });
}

// Merge rigid toy guards by material. Their only motion is the parent model's bob/turn,
// so combining their primitive parts preserves the look and drops many draw calls per guard.
function mergeRigidGroup(group) {
  const buckets = new Map();
  for (const child of [...group.children]) {
    if (!child.isMesh || !child.geometry || Array.isArray(child.material)) continue;
    child.updateMatrix();
    const geo = child.geometry.clone(); geo.applyMatrix4(child.matrix);
    const bucket = buckets.get(child.material) || [];
    bucket.push(geo); buckets.set(child.material, bucket);
    group.remove(child);
  }
  for (const [material, geos] of buckets) {
    let totalVerts = 0, totalIndices = 0;
    for (const geo of geos) { totalVerts += geo.attributes.position.count; totalIndices += geo.index ? geo.index.count : geo.attributes.position.count; }
    const positions = new Float32Array(totalVerts * 3), normals = new Float32Array(totalVerts * 3), uvs = new Float32Array(totalVerts * 2);
    const Indices = totalVerts > 65535 ? Uint32Array : Uint16Array;
    const indices = new Indices(totalIndices);
    let vo = 0, io = 0;
    for (const geo of geos) {
      const p = geo.attributes.position.array, n = geo.attributes.normal.array, uv = geo.attributes.uv.array;
      positions.set(p, vo * 3); normals.set(n, vo * 3); uvs.set(uv, vo * 2);
      if (geo.index) { const ix = geo.index.array; for (let i = 0; i < ix.length; i++) indices[io++] = ix[i] + vo; }
      else { for (let i = 0; i < geo.attributes.position.count; i++) indices[io++] = i + vo; }
      vo += geo.attributes.position.count;
    }
    const merged = new THREE.BufferGeometry();
    merged.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    merged.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
    merged.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
    merged.setIndex(new THREE.BufferAttribute(indices, 1));
    const mesh = new THREE.Mesh(merged, material); mesh.castShadow = false; mesh.receiveShadow = false;
    group.add(mesh);
  }
}

let contactTex = null;
const contactGeo = new THREE.PlaneGeometry(1, 1);
const contactMaterials = new Map();
function ensureContactTexture() {
  if (!contactTex) {
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const g = c.getContext('2d');
    const grad = g.createRadialGradient(64, 64, 2, 64, 64, 64);
    grad.addColorStop(0, 'rgba(16,28,45,0.68)');
    grad.addColorStop(0.25, 'rgba(20,38,58,0.5)');
    grad.addColorStop(0.62, 'rgba(22,45,70,0.2)');
    grad.addColorStop(1, 'rgba(22,45,70,0)');
    g.fillStyle = grad; g.fillRect(0, 0, 128, 128);
    contactTex = new THREE.CanvasTexture(c);
  }
  return contactTex;
}
export function getContactShadowAssets(opacity = 0.58) {
  const map = ensureContactTexture();
  if (!contactMaterials.has(opacity)) contactMaterials.set(opacity, new THREE.MeshBasicMaterial({ map, color: 0x263d54, transparent: true, opacity, depthWrite: false, toneMapped: false }));
  return { geometry: contactGeo, material: contactMaterials.get(opacity) };
}
function makeContactShadow(width = 2.7, depth = 1.9, opacity = 0.62) {
  const assets = getContactShadowAssets(opacity);
  const m = new THREE.Mesh(assets.geometry, assets.material);
  m.rotation.x = -Math.PI / 2;
  m.position.y = 0.055;
  m.scale.set(width, depth, 1);
  m.renderOrder = 1;
  return m;
}

function plastic(color, opts = {}) {
  return new THREE.MeshPhysicalMaterial({
    color, roughness: 0.2, metalness: 0.025, clearcoat: 0.82, clearcoatRoughness: 0.16,
    flatShading: true, ...opts,
  });
}
function plasticBox(w, h, d, color, opts = {}) {
  const m = new THREE.Mesh(boxGeometry(w, h, d), plastic(color, opts));
  m.castShadow = true; m.receiveShadow = true;
  return m;
}

function miniCargoEgg() {
  const root = new THREE.Group();
  const shell = new THREE.Mesh(new THREE.SphereGeometry(0.42, 10, 8), plastic(0xffffff, { emissive: 0x18485a, emissiveIntensity: 0.08 }));
  shell.scale.y = 1.25; shell.position.y = 0.46; shell.castShadow = true; root.add(shell);
  const band = new THREE.Mesh(new THREE.TorusGeometry(0.41, 0.055, 5, 12), plastic(0xffffff, { roughness: 0.16, emissive: 0x14515d, emissiveIntensity: 0.1 }));
  band.rotation.x = Math.PI / 2; band.position.y = 0.46; root.add(band);
  return { root, shell, band };
}

export const TEAM_COLORS = [0x2f8cff, 0xff3b4e, 0xff9a1f, 0x33cc66];
export const TEAM_NAMES = ['You', 'Candy Kip', 'Mitten Max', 'Pine Pip'];

/** Chunky toy character facing +z. Returns { root, body, legs, arms, setCarry } */
export function makeCharacter(color) {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  const torso = plasticBox(1.2, 1.1, 0.9, color, { emissive: 0x092332, emissiveIntensity: 0.06 });
  torso.position.y = 1.25;
  body.add(torso);
  const belly = plasticBox(0.8, 0.6, 0.05, 0xffffff);
  belly.position.set(0, 1.15, 0.47);
  body.add(belly);
  const head = plasticBox(1.1, 1.0, 1.0, 0xffd9b3);
  head.position.y = 2.3;
  body.add(head);
  const eyeL = plasticBox(0.16, 0.24, 0.05, 0x1b1b2f); eyeL.position.set(-0.24, 2.38, 0.51);
  const eyeR = eyeL.clone(); eyeR.position.x = 0.24;
  body.add(eyeL, eyeR);
  const cheekL = plasticBox(0.18, 0.1, 0.04, 0xff8fa3); cheekL.position.set(-0.36, 2.16, 0.51);
  const cheekR = cheekL.clone(); cheekR.position.x = 0.36;
  body.add(cheekL, cheekR);
  const hat = plasticBox(1.2, 0.35, 1.1, color); hat.position.y = 2.9; body.add(hat);
  const pom = plasticBox(0.34, 0.34, 0.34, 0xffffff); pom.position.y = 3.25; body.add(pom);
  const scarf = plasticBox(1.3, 0.25, 1.0, 0xffffff); scarf.position.y = 1.85; body.add(scarf);
  const scarfTail = plasticBox(0.3, 0.6, 0.12, 0xffffff); scarfTail.position.set(0.35, 1.55, 0.5); body.add(scarfTail);
  const legs = [];
  for (const sx of [-0.3, 0.3]) {
    const pivot = new THREE.Group(); pivot.position.set(sx, 0.75, 0);
    const leg = plasticBox(0.42, 0.7, 0.5, 0x253050); leg.position.y = -0.35; pivot.add(leg);
    const boot = plasticBox(0.46, 0.2, 0.62, 0x5a3520); boot.position.set(0, -0.65, 0.05); pivot.add(boot);
    body.add(pivot); legs.push(pivot);
  }
  const arms = [];
  for (const sx of [-0.75, 0.75]) {
    const pivot = new THREE.Group(); pivot.position.set(sx, 1.65, 0);
    const arm = plasticBox(0.32, 0.8, 0.36, color); arm.position.y = -0.35; pivot.add(arm);
    const mitt = plasticBox(0.38, 0.3, 0.4, 0xffffff); mitt.position.y = -0.85; pivot.add(mitt);
    body.add(pivot); arms.push(pivot);
  }
  // Visible back rack. The real carried egg sits at the top, with two small matching eggs
  // tucked underneath so the cargo reads as a playful stack; the rack springs when turning.
  const eggRack = new THREE.Group();
  eggRack.position.set(0, 1.52, -0.77);
  eggRack.visible = false;
  root.add(eggRack);
  const frame = plasticBox(1.25, 1.52, 0.22, 0x8c5d35, { emissive: 0x29130a, emissiveIntensity: 0.08 });
  frame.position.set(0, 0.54, -0.12); eggRack.add(frame);
  const railTop = plasticBox(1.4, 0.18, 0.32, 0xffb444); railTop.position.set(0, 1.24, -0.04); eggRack.add(railTop);
  const railBottom = plasticBox(1.4, 0.18, 0.32, 0xffb444); railBottom.position.set(0, -0.1, -0.04); eggRack.add(railBottom);
  const cargoDecor = [];
  for (const [x, y] of [[-0.36, 0.02], [0.36, 0.32]]) {
    const ce = miniCargoEgg(); ce.root.position.set(x, y, 0.02); ce.root.scale.setScalar(0.78); eggRack.add(ce.root); cargoDecor.push(ce);
  }
  const carrySlot = new THREE.Group();
  carrySlot.position.set(0, 0.54, 0.12);
  eggRack.add(carrySlot);
  const contact = makeContactShadow(2.65, 1.85, 0.68);
  root.add(contact); root.userData.contactShadow = contact;
  // ice shield bubble
  const shield = new THREE.Mesh(
    new THREE.IcosahedronGeometry(1.9, 1),
    new THREE.MeshStandardMaterial({ color: 0x9ff3ff, transparent: true, opacity: 0.35, flatShading: true, emissive: 0x4fd8ff, emissiveIntensity: 0.4 })
  );
  shield.position.y = 1.6; shield.visible = false;
  root.add(shield);
  // stun stars
  const stars = new THREE.Group();
  for (let i = 0; i < 3; i++) {
    const s = new THREE.Mesh(new THREE.OctahedronGeometry(0.22), mat(0xffe14d, { emissive: 0xffc400, emissiveIntensity: 0.6 }));
    const a = (i / 3) * Math.PI * 2;
    s.position.set(Math.cos(a) * 0.8, 0, Math.sin(a) * 0.8);
    stars.add(s);
  }
  stars.position.y = 3.5; stars.visible = false;
  root.add(stars);
  disableDynamicShadows(root);
  return { root, body, legs, arms, carrySlot, eggRack, cargoDecor, shield, stars, contact, squash: { x: 0, v: 0 } };
}

export function animateCharacter(c, t, moving, speedFactor = 1) {
  const sw = moving ? Math.sin(t * 13 * speedFactor) * 0.7 : 0;
  c.legs[0].rotation.x = sw; c.legs[1].rotation.x = -sw;
  c.arms[0].rotation.x = -sw * 0.8; c.arms[1].rotation.x = sw * 0.8;
  c.body.position.y = moving ? Math.abs(Math.sin(t * 13 * speedFactor)) * 0.18 : Math.sin(t * 3) * 0.04;
  if (c.carrying) { c.arms[0].rotation.x = Math.PI; c.arms[1].rotation.x = Math.PI; }
  c.stars.rotation.y = t * 5;
}

export function makeSnowman() {
  const root = new THREE.Group();
  const model = new THREE.Group(); root.add(model);
  root.userData.contactShadow = makeContactShadow(2.8, 2.2, 0.66); root.add(root.userData.contactShadow);
  const snow = 0xf7fbff;
  const s1 = shadowed(new THREE.Mesh(new THREE.IcosahedronGeometry(1.25, 1), mat(snow))); s1.position.y = 1.1;
  const s2 = shadowed(new THREE.Mesh(new THREE.IcosahedronGeometry(0.95, 1), mat(snow))); s2.position.y = 2.75;
  const s3 = shadowed(new THREE.Mesh(new THREE.IcosahedronGeometry(0.72, 1), mat(snow))); s3.position.y = 4.0;
  model.add(s1, s2, s3);
  const nose = shadowed(new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.7, 5), mat(0xff7a1a)));
  nose.rotation.x = Math.PI / 2; nose.position.set(0, 4.0, 0.95); model.add(nose);
  for (const sx of [-0.25, 0.25]) { const e = box(0.14, 0.14, 0.1, 0x111122); e.position.set(sx, 4.2, 0.65); model.add(e); }
  const brim = box(1.4, 0.1, 1.4, 0x1d1d2b); brim.position.y = 4.6; model.add(brim);
  const top = box(0.9, 0.8, 0.9, 0x1d1d2b); top.position.y = 5.05; model.add(top);
  const band = box(0.95, 0.18, 0.95, 0xe8243c); band.position.y = 4.78; model.add(band);
  const scarf = box(1.5, 0.28, 1.5, 0xe8243c); scarf.position.y = 3.45; model.add(scarf);
  for (const sx of [-1, 1]) {
    const arm = box(1.4, 0.12, 0.12, 0x6b4423); arm.position.set(sx * 1.4, 3.0, 0); arm.rotation.z = sx * 0.5; model.add(arm);
  }
  for (const y of [2.5, 2.9]) { const b = box(0.15, 0.15, 0.1, 0x111122); b.position.set(0, y, 0.93); model.add(b); }
  disableDynamicShadows(root);
  mergeRigidGroup(model);
  return { root, model, kind: 'snowman' };
}

export function makePenguin() {
  const root = new THREE.Group();
  const model = new THREE.Group(); root.add(model);
  root.userData.contactShadow = makeContactShadow(2.35, 1.8, 0.68); root.add(root.userData.contactShadow);
  const body = box(1.3, 1.8, 1.1, 0x1f2638); body.position.y = 1.1; model.add(body);
  const belly = box(0.95, 1.3, 0.1, 0xffffff); belly.position.set(0, 1.0, 0.56); model.add(belly);
  const head = box(1.1, 0.9, 1.0, 0x1f2638); head.position.y = 2.4; model.add(head);
  const face = box(0.8, 0.55, 0.08, 0xffffff); face.position.set(0, 2.35, 0.51); model.add(face);
  const beak = box(0.35, 0.18, 0.4, 0xffa21f); beak.position.set(0, 2.25, 0.7); model.add(beak);
  for (const sx of [-0.2, 0.2]) { const e = box(0.12, 0.16, 0.06, 0x111122); e.position.set(sx, 2.48, 0.56); model.add(e); }
  for (const sx of [-0.35, 0.35]) { const f = box(0.42, 0.14, 0.6, 0xffa21f); f.position.set(sx, 0.08, 0.2); model.add(f); }
  for (const sx of [-0.75, 0.75]) { const w = box(0.18, 1.1, 0.6, 0x1f2638); w.position.set(sx, 1.3, 0); w.rotation.z = sx * 0.25; model.add(w); }
  const hat = box(1.15, 0.25, 1.05, 0x2fd0ff); hat.position.y = 2.95; model.add(hat);
  const pom = box(0.3, 0.3, 0.3, 0xffffff); pom.position.y = 3.2; model.add(pom);
  disableDynamicShadows(root);
  mergeRigidGroup(model);
  return { root, model, kind: 'penguin' };
}

/** Flat sector on the ground, facing +z. */
export function makeVisionCone(range, halfAngle) {
  const geo = new THREE.CircleGeometry(range, 24, -Math.PI / 2 - halfAngle, halfAngle * 2);
  const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: 0xff2a3d, transparent: true, opacity: 0.28, depthWrite: false }));
  m.rotation.x = -Math.PI / 2;
  m.position.y = 0.17;
  m.renderOrder = 3;
  return m;
}

const eggGeo = new THREE.SphereGeometry(0.55, 10, 8);
eggGeo.scale(1, 1.3, 1);
const eggBandGeo = new THREE.TorusGeometry(0.52, 0.07, 4, 12);
let glowTex = null;
export function glowTexture() {
  if (glowTex) return glowTex;
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d');
  const grd = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grd.addColorStop(0, 'rgba(255,255,255,1)'); grd.addColorStop(0.35, 'rgba(255,255,255,0.5)'); grd.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grd; g.fillRect(0, 0, 64, 64);
  glowTex = new THREE.CanvasTexture(c);
  return glowTex;
}

export function makeEgg(type, color, scale) {
  const root = new THREE.Group();
  const m = new THREE.Mesh(eggGeo, plastic(color, { emissive: color, emissiveIntensity: 0.32, roughness: 0.16, metalness: 0.015, clearcoat: 0.95, clearcoatRoughness: 0.08 }));
  m.castShadow = false; m.receiveShadow = false;
  m.position.y = 0.7;
  root.add(m);
  // stripes
  const band = new THREE.Mesh(eggBandGeo, plastic(0xffffff, { emissive: 0x93f5ff, emissiveIntensity: 0.13, roughness: 0.14 }));
  band.rotation.x = Math.PI / 2; band.position.y = 0.7; root.add(band);
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), color, transparent: true, opacity: 0.8, depthWrite: false, blending: THREE.AdditiveBlending }));
  halo.scale.set(1.9, 1.9, 1); halo.position.y = 0.75; root.add(halo);
  root.userData.halo = halo;
  const contact = makeContactShadow(1.8 * scale, 1.45 * scale, 0.62);
  contact.position.y = type === 'golden' || type === 'mythic' ? -0.08 : -0.19;
  root.add(contact); root.userData.contactShadow = contact;
  if (type === 'mythic') {
    const cols = [0xff3b4e, 0xffd23a, 0x7dffcf, 0x2f8cff, 0xd38bff];
    const rings = [];
    cols.forEach((c, i) => {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.9 + i * 0.13, 0.05, 4, 18), new THREE.MeshBasicMaterial({ color: c }));
      ring.position.y = 0.75; ring.rotation.x = i * 0.6; root.add(ring); rings.push(ring);
    });
    root.userData.ring = rings[0]; root.userData.ring2 = rings[1]; root.userData.rings = rings;
    halo.scale.set(4.2, 4.2, 1);
  }
  if (type === 'golden') {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.08, 4, 16), new THREE.MeshBasicMaterial({ color: 0x7dffcf }));
    ring.position.y = 0.75; root.add(ring); root.userData.ring = ring;
    const ring2 = new THREE.Mesh(new THREE.TorusGeometry(1.15, 0.06, 4, 16), new THREE.MeshBasicMaterial({ color: 0xd38bff }));
    ring2.position.y = 0.75; root.add(ring2); root.userData.ring2 = ring2;
    halo.scale.set(3.2, 3.2, 1);
  }
  root.scale.setScalar(scale);
  return root;
}

export function makeTree(scale = 1) {
  const g = new THREE.Group();
  g.add(makeContactShadow(4.2, 3.8, 0.58));
  const trunk = box(0.6, 1.2, 0.6, 0x7a4a26); trunk.position.y = 0.6; g.add(trunk);
  const greens = [0x1f9e5a, 0x23b066, 0x2bc274];
  for (let i = 0; i < 3; i++) {
    const r = 2.0 - i * 0.5, h = 1.8 - i * 0.2, y = 1.6 + i * 1.25;
    const c = shadowed(new THREE.Mesh(new THREE.ConeGeometry(r, h, 6), mat(greens[i])));
    c.position.y = y; g.add(c);
    const s = shadowed(new THREE.Mesh(new THREE.ConeGeometry(r * 0.62, h * 0.45, 6), mat(0xffffff)));
    s.position.y = y + h * 0.3; g.add(s);
  }
  g.scale.setScalar(scale);
  return g;
}

export function makeCandyCane(scale = 1) {
  const g = new THREE.Group();
  g.add(makeContactShadow(2.8, 2.4, 0.58));
  for (let i = 0; i < 8; i++) {
    const seg = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 0.6, 8), plastic(i % 2 ? 0xffffff : 0xe8243c, { roughness: 0.16, metalness: 0.02, clearcoat: 0.95, emissive: 0x133e4a, emissiveIntensity: 0.045 })));
    seg.position.y = 0.3 + i * 0.6; g.add(seg);
  }
  const hook = shadowed(new THREE.Mesh(new THREE.TorusGeometry(0.8, 0.35, 8, 10, Math.PI), plastic(0xe8243c, { roughness: 0.16, clearcoat: 0.95, emissive: 0x133e4a, emissiveIntensity: 0.045 })));
  hook.position.set(0.8, 4.8, 0); g.add(hook);
  const tip = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 0.6, 8), plastic(0xffffff, { roughness: 0.16, clearcoat: 0.95, emissive: 0x133e4a, emissiveIntensity: 0.045 })));
  tip.position.set(1.6, 4.5, 0); g.add(tip);
  g.scale.setScalar(scale);
  return g;
}

export function makeRock(scale = 1) {
  const g = new THREE.Group();
  g.add(makeContactShadow(3.2, 2.8, 0.55));
  const r = shadowed(new THREE.Mesh(new THREE.DodecahedronGeometry(1.3, 0), mat(0x8fa3b8)));
  r.position.y = 0.7; r.scale.y = 0.7; g.add(r);
  const cap = shadowed(new THREE.Mesh(new THREE.DodecahedronGeometry(1.0, 0), mat(0xffffff)));
  cap.position.y = 1.25; cap.scale.set(1.05, 0.35, 1.05); g.add(cap);
  g.scale.setScalar(scale);
  return g;
}

export function makeDecor(type) {
  if (type === 'tree') return makeTree(0.9 + Math.random() * 0.35);
  if (type === 'cane') return makeCandyCane(0.9);
  return makeRock(0.9 + Math.random() * 0.3);
}

/** Static play-mode decor: one InstancedMesh per shared part/material instead of hundreds of meshes. */
export function addDecorInstances(scene, decor, giantCanes = []) {
  const tmp = new THREE.Object3D();
  const treeItems = decor.filter((d) => d.type === 'tree').map((d) => ({ ...d, scale: 0.9 + Math.random() * 0.35, yaw: (d.x * 13.1 + d.z * 7.7) % (Math.PI * 2) }));
  const caneItems = [
    ...decor.filter((d) => d.type === 'cane').map((d) => ({ ...d, scale: 0.9, yaw: (d.x * 13.1 + d.z * 7.7) % (Math.PI * 2) })),
    ...giantCanes.map((d) => ({ ...d, scale: 1.5, yaw: d.yaw })),
  ];
  const rockItems = decor.filter((d) => d.type === 'rock').map((d) => ({ ...d, scale: 0.9 + Math.random() * 0.3, yaw: (d.x * 13.1 + d.z * 7.7) % (Math.PI * 2) }));

  function batch(items, geometry, material, localPos, partScale = [1, 1, 1], localRot = [0, 0, 0], shadow = null) {
    if (!items.length) return;
    const mesh = new THREE.InstancedMesh(geometry, material, items.length);
    mesh.castShadow = false; mesh.receiveShadow = false;
    for (let i = 0; i < items.length; i++) {
      const d = items[i], yaw = d.yaw || 0, s = d.scale || 1;
      const lx = localPos[0], lz = localPos[2];
      tmp.position.set(d.x + lx * Math.cos(yaw) + lz * Math.sin(yaw), localPos[1] * s, d.z - lx * Math.sin(yaw) + lz * Math.cos(yaw));
      tmp.rotation.set(localRot[0], yaw + localRot[1], localRot[2]);
      tmp.scale.set(s * partScale[0], s * partScale[1], s * partScale[2]);
      tmp.updateMatrix(); mesh.setMatrixAt(i, tmp.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true; mesh.frustumCulled = false; scene.add(mesh);
    return mesh;
  }
  function batchParts(items, geometry, material, parts) {
    if (!items.length) return;
    const mesh = new THREE.InstancedMesh(geometry, material, items.length * parts.length);
    mesh.castShadow = false; mesh.receiveShadow = false;
    for (let i = 0; i < items.length; i++) {
      const d = items[i], yaw = d.yaw || 0, s = d.scale || 1;
      for (let j = 0; j < parts.length; j++) {
        const q = parts[j], lx = q.pos[0], lz = q.pos[2];
        tmp.position.set(d.x + lx * Math.cos(yaw) + lz * Math.sin(yaw), q.pos[1] * s, d.z - lx * Math.sin(yaw) + lz * Math.cos(yaw));
        tmp.rotation.set(q.rot?.[0] || 0, yaw + (q.rot?.[1] || 0), q.rot?.[2] || 0);
        tmp.scale.set(s * (q.scale?.[0] || 1), s * (q.scale?.[1] || 1), s * (q.scale?.[2] || 1));
        tmp.updateMatrix(); mesh.setMatrixAt(i * parts.length + j, tmp.matrix);
      }
    }
    mesh.instanceMatrix.needsUpdate = true; mesh.frustumCulled = false; scene.add(mesh);
  }
  const boxGeo = new THREE.BoxGeometry(1, 1, 1);
  const coneMats = [mat(0x1f9e5a), mat(0x23b066), mat(0x2bc274)];
  const snowMat = mat(0xffffff);
  if (treeItems.length) {
    batch(treeItems, boxGeo, mat(0x7a4a26), [0, 0.6, 0], [0.6, 1.2, 0.6]);
    for (let i = 0; i < 3; i++) {
      const r = 2 - i * 0.5, h = 1.8 - i * 0.2, y = 1.6 + i * 1.25;
      batch(treeItems, new THREE.ConeGeometry(r, h, 6), coneMats[i], [0, y, 0]);
      batch(treeItems, new THREE.ConeGeometry(r * 0.62, h * 0.45, 6), snowMat, [0, y + h * 0.3, 0]);
    }
  }
  if (caneItems.length) {
    const red = plastic(0xe8243c, { roughness: 0.16, metalness: 0.02, clearcoat: 0.95, emissive: 0x133e4a, emissiveIntensity: 0.045 });
    const white = plastic(0xffffff, { roughness: 0.16, metalness: 0.02, clearcoat: 0.95, emissive: 0x133e4a, emissiveIntensity: 0.045 });
    const segment = new THREE.CylinderGeometry(0.35, 0.35, 0.6, 8);
    batchParts(caneItems, segment, red, [0.3, 1.5, 2.7, 3.9].map((y) => ({ pos: [0, y, 0] })));
    batchParts(caneItems, segment, white, [0.9, 2.1, 3.3, 4.5].map((y) => ({ pos: [0, y, 0] })));
    const hook = new THREE.TorusGeometry(0.8, 0.35, 8, 10, Math.PI);
    batch(caneItems, hook, red, [0.8, 4.8, 0]);
    batch(caneItems, segment, white, [1.6, 4.5, 0]);
  }
  if (rockItems.length) {
    batch(rockItems, new THREE.DodecahedronGeometry(1.3, 0), mat(0x8fa3b8), [0, 0.7, 0], [1, 0.7, 1]);
    batch(rockItems, new THREE.DodecahedronGeometry(1.0, 0), mat(0xffffff), [0, 1.25, 0], [1.05, 0.35, 1.05]);
  }

  // Keep the same soft contact decals, batched into one shadow draw per decor class.
  const shadow = getContactShadowAssets(0.58);
  for (const [items, size] of [[treeItems, [4.2, 3.8]], [caneItems, [2.8, 2.4]], [rockItems, [3.2, 2.8]]]) {
    if (!items.length) continue;
    const mesh = new THREE.InstancedMesh(shadow.geometry, shadow.material, items.length);
    mesh.renderOrder = 1; mesh.castShadow = false; mesh.receiveShadow = false;
    for (let i = 0; i < items.length; i++) {
      const d = items[i]; tmp.position.set(d.x, 0.055, d.z); tmp.rotation.set(-Math.PI / 2, 0, 0);
      tmp.scale.set(size[0] * d.scale, size[1] * d.scale, 1); tmp.updateMatrix(); mesh.setMatrixAt(i, tmp.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true; mesh.frustumCulled = false; scene.add(mesh);
  }
  return { treeItems, caneItems, rockItems };
}

let alertTex = null;
/** Red "!" alert badge sprite shown above a guard that has spotted an intruder. */
export function makeAlertIcon() {
  if (!alertTex) {
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const g = c.getContext('2d');
    g.beginPath(); g.arc(64, 64, 56, 0, Math.PI * 2);
    const grd = g.createRadialGradient(48, 40, 6, 64, 64, 60);
    grd.addColorStop(0, '#ff9aa8'); grd.addColorStop(0.55, '#ff3b4e'); grd.addColorStop(1, '#c0102a');
    g.fillStyle = grd; g.fill();
    g.lineWidth = 9; g.strokeStyle = '#13284d'; g.stroke();
    g.fillStyle = '#ffffff'; g.strokeStyle = '#13284d'; g.lineWidth = 6;
    g.beginPath(); g.moveTo(52, 22); g.lineTo(76, 22); g.lineTo(71, 78); g.lineTo(57, 78); g.closePath(); g.fill(); g.stroke();
    g.beginPath(); g.arc(64, 98, 10, 0, Math.PI * 2); g.fill(); g.stroke();
    alertTex = new THREE.CanvasTexture(c);
  }
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: alertTex, transparent: true, depthTest: false }));
  s.renderOrder = 12;
  s.scale.set(1.8, 1.8, 1);
  return s;
}
