// Builds the floating winter toy-box island: sky, lights, fountain, decor, bases.
import { makeContactShadow, getCandyCaneParts, makeCloud, makeIgloo, makeCastle, toyMat, prim } from './models.js';

export const ISLAND_R = 52;
export const BASE_R = 38;

export const BASE_DEFS = [
  { id: 'you',   name: 'You',    angle: Math.PI / 2,  jacket: 0xff2a4a, hat: 0xffffff, accent: 0xff2a4a },
  { id: 'nova',  name: 'Nova',   angle: Math.PI,      jacket: 0x9b4dff, hat: 0xffc21a, accent: 0x9b4dff },
  { id: 'blizz', name: 'Blizz',  angle: -Math.PI / 2, jacket: 0x22c9e8, hat: 0x1d2540, accent: 0x22c9e8 },
  { id: 'ember', name: 'Ember',  angle: 0,            jacket: 0xff8a1a, hat: 0x2b9a5a, accent: 0xff8a1a },
];

/** Local base frame -> world. lz>0 is away from the island centre, lx to the side. */
export function baseFrame(def) {
  const bx = Math.cos(def.angle) * BASE_R, bz = Math.sin(def.angle) * BASE_R;
  const back = { x: Math.cos(def.angle), z: Math.sin(def.angle) };
  const side = { x: -back.z, z: back.x };
  return {
    x: bx, z: bz, back, side,
    at(lx, lz) { return { x: bx + side.x * lx + back.x * lz, z: bz + side.z * lx + back.z * lz }; },
    yaw: Math.atan2(-back.x, -back.z), // rotation so +z local faces the centre
  };
}

export const HOME_SLOT_LOCAL = [[-4.2, -0.5], [-4.2, 2.5], [-6.2, 1], [-6.2, 4], [4.2, -0.5], [4.2, 2.5], [6.2, 1], [6.2, 4]];
export const PAD_LOCAL = {
  speed: [-10, -1.5], capacity: [-10, 3.5], turret: [10, -1.5], incubator: [10, 3.5], rebirth: [-7.5, 9.5],
};
export const TURRET_LOCAL = [[-6.5, -5], [6.5, -5], [0, 12.5]];

function seeded(seed) {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}

function skyTexture(THREE) {
  const c = document.createElement('canvas'); c.width = 4; c.height = 256;
  const g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 0, 256);
  gr.addColorStop(0, '#2f8cff'); gr.addColorStop(0.55, '#7fd0ff'); gr.addColorStop(1, '#d9f4ff');
  g.fillStyle = gr; g.fillRect(0, 0, 4, 256);
  return new THREE.CanvasTexture(c);
}

export function buildWorld(THREE, cfg, quality = {}) {
  const lowQ = quality.shadows === false;
  const scene = new THREE.Scene();
  scene.background = skyTexture(THREE);
  scene.fog = new THREE.Fog(0xbfe8ff, 70, 170);
  const colliders = [];
  const animated = [];
  const weather = { snow: 1, aurora: 1 }; // driven by the Blizzard Aurora Event

  // Lights
  scene.add(new THREE.HemisphereLight(0xcbe6ff, 0x607ba5, 0.64));
  const sun = new THREE.DirectionalLight(0xfff1dc, 0.88);
  sun.position.set(18, 40, 22);
  sun.castShadow = !lowQ;
  sun.shadow.mapSize.set(1024, 1024);
  const sc = sun.shadow.camera; sc.left = -24; sc.right = 24; sc.top = 24; sc.bottom = -24; sc.near = 1; sc.far = 110;
  sun.shadow.bias = -0.0015;
  scene.add(sun); scene.add(sun.target);

  // Island
  const top = new THREE.Mesh(new THREE.CylinderGeometry(ISLAND_R, ISLAND_R - 3, 3, 48), toyMat(0xf2f8ff, { rough: 0.85, rim: 0.1 }));
  top.position.y = -1.5; top.receiveShadow = true; scene.add(top);
  const dirt = new THREE.Mesh(new THREE.CylinderGeometry(ISLAND_R - 3, ISLAND_R - 8, 4, 24), toyMat(0x7b5ab8, { flat: true, rim: 0.2 }));
  dirt.position.y = -5; scene.add(dirt);
  const rock = new THREE.Mesh(new THREE.ConeGeometry(ISLAND_R - 8, 30, 12), toyMat(0x5a6fc8, { flat: true, rim: 0.3 }));
  rock.rotation.x = Math.PI; rock.position.y = -22; scene.add(rock);
  // Ground decal plane for ground-level things
  const groundY = 0.01;

  // Creek ring + wooden bridges
  const creek = new THREE.Mesh(new THREE.RingGeometry(21.5, 23.5, 64), new THREE.MeshStandardMaterial({ color: 0x4fc4ff, roughness: 0.1, emissive: 0x1a5f9a, emissiveIntensity: 0.3 }));
  creek.rotation.x = -Math.PI / 2; creek.position.y = groundY + 0.01; creek.receiveShadow = true; scene.add(creek);
  const bridgeBoards = [[], []], bridgeRails = [], bridgePosts = [];
  const bridgeMatA = prim.box(3.4, 0.25, 0.55, 0xb5743a, { flat: true, rim: 0.15 });
  const bridgeMatB = prim.box(3.4, 0.25, 0.55, 0xc98a4a, { flat: true, rim: 0.15 });
  const bridgeRailProto = prim.box(0.15, 0.15, 3.6, 0x8a5a2b);
  const bridgePostProto = prim.box(0.2, 1.0, 0.2, 0x8a5a2b);
  const bridges = [Math.PI / 2, Math.PI, -Math.PI / 2, 0];
  for (const a of bridges) {
    const cx = Math.cos(a) * 22.5, cz = Math.sin(a) * 22.5, yaw = Math.atan2(Math.cos(a), Math.sin(a));
    const cp = Math.cos(yaw), sp = Math.sin(yaw);
    const put = (list, lx, ly, lz) => list.push({ x: cx + cp * lx + sp * lz, y: ly, z: cz - sp * lx + cp * lz, yaw });
    for (let i = 0; i < 6; i++) put(bridgeBoards[i % 2], 0, 0.25 + Math.sin(i / 5 * Math.PI) * 0.4, -1.6 + i * 0.64);
    for (const sx of [-1.6, 1.6]) {
      put(bridgeRails, sx, 1.1, 0);
      for (const zz of [-1.6, 1.6, 0]) put(bridgePosts, sx, 0.7, zz);
    }
  }
  function addStaticBatch(proto, entries) {
    if (!entries.length) return;
    const m = new THREE.InstancedMesh(proto.geometry, proto.material, entries.length);
    m.instanceMatrix.setUsage(THREE.StaticDrawUsage); m.castShadow = false; m.receiveShadow = false;
    const d = new THREE.Object3D();
    entries.forEach((p, i) => { d.position.set(p.x, p.y, p.z); d.rotation.set(0, p.yaw, 0); d.scale.setScalar(1); d.updateMatrix(); m.setMatrixAt(i, d.matrix); });
    m.instanceMatrix.needsUpdate = true; m.frustumCulled = false; scene.add(m);
  }
  addStaticBatch(bridgeMatA, bridgeBoards[0]); addStaticBatch(bridgeMatB, bridgeBoards[1]);
  addStaticBatch(bridgeRailProto, bridgeRails); addStaticBatch(bridgePostProto, bridgePosts);

  // Ice patches (speed slide): shared instances; lightweight handles keep edit-mode dragging intact.
  const iceMat = new THREE.MeshStandardMaterial({ color: 0x9feaff, roughness: 0.05, metalness: 0.1, emissive: 0x2a9ad0, emissiveIntensity: 0.35, transparent: true, opacity: 0.85 });
  const icePatchMeshes = [], iceHighlightParams = [], patchCount = cfg.world.icePatches.length;
  const icePatchBatch = patchCount ? new THREE.InstancedMesh(new THREE.CircleGeometry(1, 7), iceMat, patchCount) : null;
  const iceHighlightBatch = patchCount ? new THREE.InstancedMesh(new THREE.CircleGeometry(1, 6), new THREE.MeshBasicMaterial({ color: 0xffffff, vertexColors: true, transparent: true, opacity: 0.5 }), patchCount) : null;
  const iceDummy = new THREE.Object3D();
  for (const batch of [icePatchBatch, iceHighlightBatch]) if (batch) { batch.instanceMatrix.setUsage(THREE.DynamicDrawUsage); batch.frustumCulled = false; batch.castShadow = false; batch.receiveShadow = false; }
  cfg.world.icePatches.forEach((p, i) => {
    iceHighlightParams.push(p);
    iceDummy.position.set(p.x, groundY + 0.03, p.z); iceDummy.rotation.set(-Math.PI / 2, 0, 0); iceDummy.scale.set(p.r, p.r, 1); iceDummy.updateMatrix(); icePatchBatch.setMatrixAt(i, iceDummy.matrix);
    const patchHandle = { position: { set(x, y, z) { iceDummy.position.set(x, y, z); iceDummy.rotation.set(-Math.PI / 2, 0, 0); iceDummy.scale.set(p.r, p.r, 1); iceDummy.updateMatrix(); icePatchBatch.setMatrixAt(i, iceDummy.matrix); icePatchBatch.instanceMatrix.needsUpdate = true; } } };
    iceDummy.position.set(p.x - p.r * 0.3, groundY + 0.05, p.z - p.r * 0.2); iceDummy.scale.set(p.r * 0.35, p.r * 0.35, 1); iceDummy.updateMatrix(); iceHighlightBatch.setMatrixAt(i, iceDummy.matrix);
    const highlightHandle = { position: { set(x, y, z) { iceDummy.position.set(x, y, z); iceDummy.rotation.set(-Math.PI / 2, 0, 0); iceDummy.scale.set(p.r * 0.35, p.r * 0.35, 1); iceDummy.updateMatrix(); iceHighlightBatch.setMatrixAt(i, iceDummy.matrix); iceHighlightBatch.instanceMatrix.needsUpdate = true; } } };
    icePatchMeshes.push(patchHandle, highlightHandle);
  });
  if (icePatchBatch) {
    icePatchBatch.instanceMatrix.needsUpdate = true; iceHighlightBatch.instanceMatrix.needsUpdate = true; scene.add(icePatchBatch, iceHighlightBatch);
    const sparkleDummy = new THREE.Object3D(), sparkleTint = new THREE.Color(); let sparkleT = 0;
    animated.push((t, dt) => {
      sparkleT += dt; if (sparkleT < 0.12) return; sparkleT = 0;
      for (let i = 0; i < iceHighlightParams.length; i++) {
        const p = iceHighlightParams[i], twinkle = 0.5 + 0.5 * Math.sin(t * 3.1 + i * 2.7);
        sparkleDummy.position.set(p.x - p.r * 0.3, groundY + 0.05, p.z - p.r * 0.2); sparkleDummy.rotation.set(-Math.PI / 2, 0, 0); sparkleDummy.scale.set(p.r * 0.35 * (0.82 + twinkle * 0.28), p.r * 0.35 * (0.82 + twinkle * 0.28), 1); sparkleDummy.updateMatrix();
        iceHighlightBatch.setMatrixAt(i, sparkleDummy.matrix); iceHighlightBatch.setColorAt(i, sparkleTint.setRGB(0.72 + twinkle * 0.28, 0.83 + twinkle * 0.17, 1));
      }
      iceHighlightBatch.instanceMatrix.needsUpdate = true; if (iceHighlightBatch.instanceColor) iceHighlightBatch.instanceColor.needsUpdate = true;
    });
  }
  // Deep snow mounds and four instanced low-poly snow-lump layers.
  const snowMat = toyMat(0xffffff, { rough: 1, rim: 0.05 });
  const snowLumps = [[], [], [], []];
  for (const s of cfg.world.snowZones) {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(s.r, s.r + 0.6, 0.35, 16), snowMat);
    m.position.set(s.x, 0.15, s.z); m.receiveShadow = true; m.castShadow = false; scene.add(m);
    for (let i = 0; i < 4; i++) { const a = i * 1.7; snowLumps[i].push({ x: s.x + Math.cos(a) * s.r * 0.8, y: 0.1, z: s.z + Math.sin(a) * s.r * 0.8 }); }
  }
  for (let i = 0; i < 4; i++) {
    const proto = prim.sphere(0.6 + i * 0.15, 0xffffff, { rough: 1, rim: 0.05 }, 8, 6);
    const list = snowLumps[i], mesh = new THREE.InstancedMesh(proto.geometry, proto.material, list.length);
    mesh.instanceMatrix.setUsage(THREE.StaticDrawUsage); mesh.castShadow = false; mesh.receiveShadow = false;
    const d = new THREE.Object3D(); list.forEach((p, j) => { d.position.set(p.x, p.y, p.z); d.scale.set(1, 0.5, 1); d.updateMatrix(); mesh.setMatrixAt(j, d.matrix); });
    mesh.instanceMatrix.needsUpdate = true; mesh.frustumCulled = false; if (list.length) scene.add(mesh);
  }

  // Crystal Aurora Fountain
  const fountain = new THREE.Group();
  const basin = new THREE.Mesh(new THREE.CylinderGeometry(5.8, 6.2, 0.7, 20, 1, true), toyMat(0xb9a6ff, { flat: true }));
  basin.position.y = 0.35; basin.castShadow = true; fountain.add(basin);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(5.9, 0.3, 6, 24), toyMat(0xd9ccff, { flat: true }));
  rim.rotation.x = Math.PI / 2; rim.position.y = 0.7; fountain.add(rim);
  const water = new THREE.Mesh(new THREE.CircleGeometry(5.8, 24), new THREE.MeshStandardMaterial({ color: 0x6fe6ff, emissive: 0x30b8e8, emissiveIntensity: 0.5, roughness: 0.1 }));
  water.rotation.x = -Math.PI / 2; water.position.y = 0.4; fountain.add(water);
  const p1 = prim.cyl(1.5, 1.9, 2.2, 0xb9a6ff, 8, { flat: true }); p1.position.y = 1.1; fountain.add(p1);
  const bowl = prim.cyl(3.0, 1.2, 0.8, 0xd9ccff, 10, { flat: true }); bowl.position.y = 2.6; fountain.add(bowl);
  const p2 = prim.cyl(0.8, 1.0, 2.4, 0xb9a6ff, 8, { flat: true }); p2.position.y = 4.1; fountain.add(p2);
  const crystalMat = new THREE.MeshStandardMaterial({ color: 0xbff6ff, emissive: 0x44ddff, emissiveIntensity: 0.8, roughness: 0.1, flatShading: true, transparent: true, opacity: 0.92 });
  const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(1.8, 0), crystalMat);
  crystal.scale.y = 1.7; crystal.position.y = 8.2; crystal.castShadow = true; fountain.add(crystal);
  const shards = [];
  for (let i = 0; i < 5; i++) {
    const s = new THREE.Mesh(new THREE.OctahedronGeometry(0.45, 0), crystalMat);
    s.scale.y = 1.8; fountain.add(s); shards.push(s);
  }
  // Point lights force extra per-pixel lighting on every lit material; skipped on low quality.
  const glow = quality.pointLights === false ? { intensity: 0, isStub: true } : new THREE.PointLight(0x7fe8ff, 1.2, 26, 1.6);
  if (!glow.isStub) { glow.position.y = 8; fountain.add(glow); }
  // Aurora ribbons
  const ribbonTex = (() => {
    const c = document.createElement('canvas'); c.width = 128; c.height = 16;
    const g = c.getContext('2d'); const gr = g.createLinearGradient(0, 0, 128, 0);
    gr.addColorStop(0, 'rgba(0,255,200,0)'); gr.addColorStop(0.3, 'rgba(80,255,190,0.9)'); gr.addColorStop(0.6, 'rgba(140,120,255,0.9)'); gr.addColorStop(1, 'rgba(255,90,220,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 128, 16); return new THREE.CanvasTexture(c);
  })();
  const ribbons = [];
  for (let i = 0; i < 3; i++) {
    const geoR = new THREE.PlaneGeometry(26, 3.5, 24, 1);
    const m = new THREE.Mesh(geoR, new THREE.MeshBasicMaterial({ map: ribbonTex, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
    m.position.y = 13 + i * 2.2; m.rotation.y = i * 1.05;
    m.userData.base = geoR.attributes.position.array.slice();
    fountain.add(m); ribbons.push(m);
  }
  scene.add(fountain);
  colliders.push({ x: 0, z: 0, r: 2.0 });
  animated.push((t) => {
    crystal.rotation.y = t * 0.6; crystal.position.y = 8.2 + Math.sin(t * 1.4) * 0.35;
    shards.forEach((s, i) => { const a = t * 0.8 + i * 1.2566; s.position.set(Math.cos(a) * 3, 7.5 + Math.sin(t * 2 + i) * 0.6, Math.sin(a) * 3); s.rotation.y = t * 2; });
    crystalMat.emissiveIntensity = 0.7 + Math.sin(t * 2.2) * 0.25;
    glow.intensity = 1.2 * weather.aurora;
    ribbons.forEach((r, i) => {
      r.material.opacity = Math.min(1, 0.55 * weather.aurora);
      const pa = r.geometry.attributes.position, base = r.userData.base;
      for (let k = 0; k < pa.count; k++) {
        const x = base[k * 3];
        pa.setZ(k, Math.sin(x * 0.3 + t * (0.8 + i * 0.2)) * 2.5);
        pa.setY(k, base[k * 3 + 1] + Math.sin(x * 0.18 + t * 0.6 + i) * 1.2);
      }
      pa.needsUpdate = true;
      r.rotation.y = i * 1.05 + t * 0.05;
    });
  });

  // Shared instanced base plates, banks, and fills: one draw per decorative layer.
  const basePlateBatch = new THREE.InstancedMesh(new THREE.CircleGeometry(12.5, 32), new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, transparent: true, opacity: 0.12, depthWrite: false }), BASE_DEFS.length);
  const baseRingBatch = new THREE.InstancedMesh(new THREE.RingGeometry(2.3, 2.9, 32), new THREE.MeshBasicMaterial({ color: 0xffcf4a, transparent: true, opacity: 0.9, depthWrite: false }), BASE_DEFS.length);
  const baseFillBatch = new THREE.InstancedMesh(new THREE.CircleGeometry(2.3, 32), new THREE.MeshBasicMaterial({ color: 0xffdc75, transparent: true, opacity: 0.24, depthWrite: false }), BASE_DEFS.length);
  const baseVisualDummy = new THREE.Object3D(), baseVisualColor = new THREE.Color();
  for (const batch of [basePlateBatch, baseRingBatch, baseFillBatch]) { batch.instanceMatrix.setUsage(THREE.DynamicDrawUsage); batch.frustumCulled = false; batch.castShadow = false; batch.receiveShadow = false; }
  const baseVisuals = [];
  // Bases (igloo or castle, bank ring, home nests)
  const candyCaneRecords = [];
  const slotPedProto = prim.cyl(0.7, 0.85, 0.4, 0xe0ecff, 8, { flat: true });
  const bases = BASE_DEFS.map((def) => {
    const f = baseFrame(def);
    const group = new THREE.Group();
    group.position.set(f.x, 0, f.z); group.rotation.y = f.yaw;
    scene.add(group);
    // Ground plate and pulsing bank art are written into shared instance batches.
    const vi = baseVisuals.length;
    baseVisuals.push({ x: f.x, z: f.z, accent: def.accent });
    baseVisualDummy.position.set(f.x, 0.02, f.z); baseVisualDummy.rotation.set(-Math.PI / 2, 0, 0); baseVisualDummy.scale.setScalar(1); baseVisualDummy.updateMatrix(); basePlateBatch.setMatrixAt(vi, baseVisualDummy.matrix);
    basePlateBatch.setColorAt(vi, baseVisualColor.setHex(def.accent));
    baseVisualDummy.position.y = 0.05; baseVisualDummy.updateMatrix(); baseRingBatch.setMatrixAt(vi, baseVisualDummy.matrix);
    baseVisualDummy.position.y = 0.04; baseVisualDummy.updateMatrix(); baseFillBatch.setMatrixAt(vi, baseVisualDummy.matrix);
    const slots = HOME_SLOT_LOCAL.map(([lx, lz]) => { const w = f.at(lx, lz); return { x: w.x, z: w.z, egg: null }; });
    const slotMesh = new THREE.InstancedMesh(slotPedProto.geometry, slotPedProto.material, slots.length);
    slotMesh.instanceMatrix.setUsage(THREE.StaticDrawUsage); slotMesh.castShadow = false; slotMesh.receiveShadow = false;
    const slotDummy = new THREE.Object3D(); slots.forEach((slot, i) => { slotDummy.position.set(slot.x, 0.2, slot.z); slotDummy.rotation.set(0, 0, 0); slotDummy.scale.setScalar(1); slotDummy.updateMatrix(); slotMesh.setMatrixAt(i, slotDummy.matrix); });
    slotMesh.instanceMatrix.needsUpdate = true; slotMesh.frustumCulled = false; scene.add(slotMesh);
    // Candy canes at entrance
    for (const sx of [-3.6, 3.6]) {
      const w = f.at(sx, -9); candyCaneRecords.push({ x: w.x, z: w.z, scale: 0.8, yaw: f.yaw + (sx < 0 ? Math.PI : 0) });
      colliders.push({ x: w.x, z: w.z, r: 0.45 });
    }
    const iglooPos = f.at(0, 8.5);
    colliders.push({ x: iglooPos.x, z: iglooPos.z, r: 3.5 });
    const home = new THREE.Group(); home.position.set(iglooPos.x, 0, iglooPos.z); home.rotation.y = f.yaw; scene.add(home);
    if (def.id === 'you') {
      const hearth = new THREE.Mesh(new THREE.CircleGeometry(2.45, 32), new THREE.MeshBasicMaterial({ color: 0xffa34a, transparent: true, opacity: 0.22, depthWrite: false }));
      hearth.rotation.x = -Math.PI / 2; hearth.position.set(0, 0.055, 0); home.add(hearth);
      if (quality.pointLights !== false) { const warm = new THREE.PointLight(0xff9a3d, 1.35, 15, 1.45); warm.position.set(0, 2.4, 0); home.add(warm); }
      const lanternMat = new THREE.MeshStandardMaterial({ color: 0xffb34f, emissive: 0xff7500, emissiveIntensity: 1.0, roughness: 0.25 });
      for (const x of [-2.5, 2.5]) {
        const lantern = new THREE.Mesh(new THREE.OctahedronGeometry(0.32), lanternMat);
        lantern.position.set(x, 2.5, 1.4); home.add(lantern);
      }
    }
    const b = { def, frame: f, group, slots, home, homeMesh: null, level: -1 };
    setBaseLevel(THREE, b, 0);
    return b;
  });
  for (const batch of [basePlateBatch, baseRingBatch, baseFillBatch]) { batch.instanceMatrix.needsUpdate = true; if (batch.instanceColor) batch.instanceColor.needsUpdate = true; scene.add(batch); }
  animated.push((t) => {
    for (let i = 0; i < baseVisuals.length; i++) {
      const v = baseVisuals[i], pulse = 1 + Math.sin(t * 3) * 0.04;
      baseVisualDummy.position.set(v.x, 0.05, v.z); baseVisualDummy.rotation.set(-Math.PI / 2, 0, 0); baseVisualDummy.scale.setScalar(pulse); baseVisualDummy.updateMatrix(); baseRingBatch.setMatrixAt(i, baseVisualDummy.matrix);
      baseVisualDummy.position.y = 0.04; baseVisualDummy.scale.setScalar(1); baseVisualDummy.updateMatrix(); baseFillBatch.setMatrixAt(i, baseVisualDummy.matrix);
      baseFillBatch.material.opacity = 0.2 + Math.sin(t * 3) * 0.04;
    }
    baseRingBatch.instanceMatrix.needsUpdate = true; baseFillBatch.instanceMatrix.needsUpdate = true;

  });

  // Trees & candy canes scatter (seeded). All identical low-poly trees are
  // batched by island quadrant; only soft blob shadows remain as decorations.
  const rnd = seeded(1337);
  const avoid = [...cfg.world.nests.map((n) => ({ x: n.x, z: n.z, r: 4 })), ...bases.map((b) => ({ x: b.frame.x, z: b.frame.z, r: 14 })),
    ...cfg.world.icePatches.map((p) => ({ x: p.x, z: p.z, r: p.r + 2 })), { x: 0, z: 0, r: 9 }];
  const treeRecords = [];
  let placed = 0, tries = 0;
  while (placed < 46 && tries < 900) {
    tries++;
    const a = rnd() * Math.PI * 2, r = 10 + Math.sqrt(rnd()) * 39;
    const x = Math.cos(a) * r, z = Math.sin(a) * r;
    if (Math.abs(r - 22.5) < 2.5) continue;
    if (avoid.some((o) => (o.x - x) ** 2 + (o.z - z) ** 2 < o.r * o.r)) continue;
    if (colliders.some((o) => (o.x - x) ** 2 + (o.z - z) ** 2 < 16)) continue;
    const ang = Math.atan2(z, x);
    if (bases.some((b) => Math.abs(((ang - b.def.angle + Math.PI * 3) % (Math.PI * 2)) - Math.PI) * r < 3.5)) continue;
    const scale = 0.7 + rnd() * 0.6;
    if (placed % 9 === 8) { candyCaneRecords.push({ x, z, scale, yaw: rnd() * 6 }); colliders.push({ x, z, r: 0.45 * scale }); }
    else { const yaw = rnd() * 6; treeRecords.push({ x, z, scale, yaw }); colliders.push({ x, z, r: 1.1 * scale }); }
    placed++;
  }
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * Math.PI * 2 + 0.06;
    if (bases.some((b) => Math.abs(Math.sin((a - b.def.angle) / 2)) < 0.17)) continue;
    treeRecords.push({ x: Math.cos(a) * 50.5, z: Math.sin(a) * 50.5, scale: 0.9 + rnd() * 0.5, yaw: 0 });
  }
  const treeLayers = [
    { proto: prim.cyl(0.3, 0.4, 1.2, 0x7a4a22, 6, { flat: true, rim: 0.1 }), y: 0.6 },
  ];
  const greenColors = [0x1f8a5a, 0x22a066, 0x28b673];
  for (let i = 0; i < 3; i++) {
    const r = 1.9 - i * 0.5, h = 1.8 - i * 0.2, y = 1.6 + i * 1.05;
    treeLayers.push({ proto: prim.cone(r, h, greenColors[i], 6, { flat: true, rim: 0.15 }), y });
    treeLayers.push({ proto: prim.cone(r * 0.62, h * 0.42, 0xffffff, 6, { flat: true, rim: 0.15 }), y: y + h * 0.32 });
  }
  const treeShadowProto = makeContactShadow(2.4, 0.46);
  const treeSectors = [[], [], [], []], treeGroups = [], treeWindBatches = [];
  for (const tr of treeRecords) {
    const a = (Math.atan2(tr.z, tr.x) + Math.PI * 2) % (Math.PI * 2);
    treeSectors[Math.min(3, Math.floor(a / (Math.PI / 2)))].push(tr);
  }
  for (const records of treeSectors) {
    if (!records.length) continue;
    const d = new THREE.Object3D(), groupMeshes = [];
    let cx = 0, cz = 0; for (const tr of records) { cx += tr.x; cz += tr.z; } cx /= records.length; cz /= records.length;
    let groupRadius = 0; for (const tr of records) groupRadius = Math.max(groupRadius, Math.hypot(tr.x - cx, tr.z - cz) + 9 * tr.scale);
    for (let layerIndex = 0; layerIndex < treeLayers.length; layerIndex++) {
      const layer = treeLayers[layerIndex];
      const mesh = new THREE.InstancedMesh(layer.proto.geometry, layer.proto.material, records.length);
      mesh.instanceMatrix.setUsage(layerIndex === 0 ? THREE.StaticDrawUsage : THREE.DynamicDrawUsage); mesh.castShadow = false; mesh.receiveShadow = false;
      records.forEach((tr, i) => {
        d.position.set(tr.x, layer.y * tr.scale, tr.z); d.rotation.set(0, tr.yaw, 0); d.scale.setScalar(tr.scale); d.updateMatrix(); mesh.setMatrixAt(i, d.matrix);
      });
      mesh.instanceMatrix.needsUpdate = true; mesh.frustumCulled = false; scene.add(mesh); groupMeshes.push(mesh);
      if (layerIndex > 0) treeWindBatches.push({ mesh, records, layer });
    }
    // contact blobs are instanced too: 1 shadow draw per quadrant, not per tree
    const shadows = new THREE.InstancedMesh(treeShadowProto.geometry, treeShadowProto.material, records.length);
    shadows.instanceMatrix.setUsage(THREE.StaticDrawUsage); shadows.castShadow = false; shadows.receiveShadow = false; shadows.renderOrder = 1;
    records.forEach((tr, i) => { d.position.set(tr.x, 0.025, tr.z); d.rotation.set(-Math.PI / 2, 0, 0); d.scale.set(2.4 * tr.scale, 2.4 * tr.scale, 1); d.updateMatrix(); shadows.setMatrixAt(i, d.matrix); });
    shadows.instanceMatrix.needsUpdate = true; shadows.frustumCulled = false; scene.add(shadows); groupMeshes.push(shadows);
    treeGroups.push({ meshes: groupMeshes, x: cx, z: cz, radius: groupRadius });
  }
  const treeWindDummy = new THREE.Object3D(); let treeWindClock = 0;
  animated.push((t, dt) => {
    treeWindClock += dt; if (treeWindClock < 0.1) return; treeWindClock = 0;
    for (const batch of treeWindBatches) {
      if (!batch.mesh.visible) continue;
      for (let i = 0; i < batch.records.length; i++) {
        const tr = batch.records[i], sway = Math.sin(t * 0.82 + tr.x * 0.035 + tr.z * 0.028) * 0.028;
        treeWindDummy.position.set(tr.x, 0, tr.z); treeWindDummy.rotation.set(sway * 0.65, tr.yaw, -sway); treeWindDummy.scale.setScalar(tr.scale);
        treeWindDummy.translateY(batch.layer.y * tr.scale); treeWindDummy.updateMatrix(); batch.mesh.setMatrixAt(i, treeWindDummy.matrix);
      }
      batch.mesh.instanceMatrix.needsUpdate = true;
    }
  });

  if (candyCaneRecords.length) {
    const parts = getCandyCaneParts(), poleMesh = new THREE.InstancedMesh(parts.pole, parts.material, candyCaneRecords.length), hookMesh = new THREE.InstancedMesh(parts.hook, parts.material, candyCaneRecords.length);
    poleMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); hookMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    poleMesh.castShadow = hookMesh.castShadow = poleMesh.receiveShadow = hookMesh.receiveShadow = false;
    const d = new THREE.Object3D(), caneRoot = new THREE.Matrix4(), poleLocal = new THREE.Matrix4().makeTranslation(0, 2.5, 0), hookLocal = new THREE.Matrix4().makeTranslation(0.8, 5, 0), canePole = new THREE.Matrix4(), caneHook = new THREE.Matrix4();
    candyCaneRecords.forEach((c, i) => {
      d.position.set(c.x, 0, c.z); d.rotation.set(0, c.yaw, 0); d.scale.setScalar(c.scale); d.updateMatrix(); caneRoot.copy(d.matrix);
      canePole.multiplyMatrices(caneRoot, poleLocal); poleMesh.setMatrixAt(i, canePole);
      caneHook.multiplyMatrices(caneRoot, hookLocal); hookMesh.setMatrixAt(i, caneHook);
    });
    poleMesh.instanceMatrix.needsUpdate = hookMesh.instanceMatrix.needsUpdate = true; poleMesh.frustumCulled = hookMesh.frustumCulled = false;
    scene.add(poleMesh, hookMesh);
    let caneWindClock = 0;
    animated.push((t, dt) => {
      caneWindClock += dt; if (caneWindClock < 0.08) return; caneWindClock = 0;
      candyCaneRecords.forEach((c, i) => {
        const sway = Math.sin(t * 1.1 + i * 1.7) * 0.045;
        d.position.set(c.x, 0, c.z); d.rotation.set(sway, c.yaw, -sway * 0.7); d.scale.setScalar(c.scale); d.updateMatrix(); caneRoot.copy(d.matrix);
        canePole.multiplyMatrices(caneRoot, poleLocal); poleMesh.setMatrixAt(i, canePole);
        caneHook.multiplyMatrices(caneRoot, hookLocal); hookMesh.setMatrixAt(i, caneHook);
      });
      poleMesh.instanceMatrix.needsUpdate = true; hookMesh.instanceMatrix.needsUpdate = true;
    });
    const shadowProto = makeContactShadow(0.65, 0.35), shadows = new THREE.InstancedMesh(shadowProto.geometry, shadowProto.material, candyCaneRecords.length);
    shadows.instanceMatrix.setUsage(THREE.StaticDrawUsage); shadows.frustumCulled = false; shadows.castShadow = shadows.receiveShadow = false; shadows.renderOrder = 1;
    candyCaneRecords.forEach((c, i) => { d.position.set(c.x, 0.022, c.z); d.rotation.set(-Math.PI / 2, 0, 0); d.scale.set(0.65 * c.scale, 0.65 * c.scale, 1); d.updateMatrix(); shadows.setMatrixAt(i, d.matrix); });
    shadows.instanceMatrix.needsUpdate = true; scene.add(shadows);
  }

  // Clouds share one low-poly instanced batch; update transforms, not 80 scene nodes.
  const CLOUD_GROUPS = [];
  const cloudGeometry = new THREE.IcosahedronGeometry(2, 0);
  const cloudMaterial = toyMat(0xffffff, { flat: true, rim: 0.2, emissive: 0x9fb8d8, ei: 0.35 });
  let cloudInstances = 0;
  function addCloudGroup(x, y, z, speed, scale = 1) {
    const count = 3 + Math.floor(Math.random() * 3), blobs = [];
    for (let i = 0; i < count; i++) blobs.push({ x: i * 2.4 - count * 1.2, y: Math.random() * 1.2, z: Math.random() * 1.5, scale: 0.8 + Math.random() * 0.9 });
    CLOUD_GROUPS.push({ x, y, z, speed, scale, blobs }); cloudInstances += count;
  }
  for (let i = 0; i < 12; i++) { const a = rnd() * Math.PI * 2, r = 40 + rnd() * 50; addCloudGroup(Math.cos(a) * r, 18 + rnd() * 14, Math.sin(a) * r - 20, 0.6 + rnd() * 0.8); }
  for (let i = 0; i < 8; i++) addCloudGroup((rnd() - 0.5) * 160, -18 - rnd() * 10, (rnd() - 0.5) * 160, 0.3, 2);
  const cloudMesh = new THREE.InstancedMesh(cloudGeometry, cloudMaterial, cloudInstances);
  cloudMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); cloudMesh.frustumCulled = false; cloudMesh.castShadow = false; cloudMesh.receiveShadow = false; scene.add(cloudMesh);
  const cloudDummy = new THREE.Object3D();
  function updateCloudInstances() {
    let j = 0;
    for (const c of CLOUD_GROUPS) for (const b of c.blobs) {
      cloudDummy.position.set(c.x + b.x * c.scale, c.y + b.y * c.scale, c.z + b.z * c.scale);
      cloudDummy.rotation.set(0, 0, 0); cloudDummy.scale.setScalar(b.scale * c.scale); cloudDummy.updateMatrix(); cloudMesh.setMatrixAt(j++, cloudDummy.matrix);
    }
    cloudMesh.instanceMatrix.needsUpdate = true;
  }
  updateCloudInstances();
  animated.push((t, dt) => {
    let changed = false;
    for (const c of CLOUD_GROUPS) { c.x += c.speed * dt; if (c.x > 90) { c.x = -90; changed = true; } else changed = true; }
    if (changed) updateCloudInstances();
  });
  // Gentle falling snowflakes are created lazily and can be paused without per-frame work.
  let snow = null, snowEnabled = false;
  function createSnow() {
    if (snow) return;
    const N = quality.snow || 1400, pos = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) { pos[i * 3] = (rnd() - 0.5) * 120; pos[i * 3 + 1] = rnd() * 40; pos[i * 3 + 2] = (rnd() - 0.5) * 120; }
    const sg = new THREE.BufferGeometry(); const snowAttr = new THREE.BufferAttribute(pos, 3); snowAttr.setUsage(THREE.DynamicDrawUsage); sg.setAttribute('position', snowAttr);
    const flakeTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 32; const g = c.getContext('2d'); const gr = g.createRadialGradient(16, 16, 0, 16, 16, 16); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 32, 32); return new THREE.CanvasTexture(c); })();
    snow = new THREE.Points(sg, new THREE.PointsMaterial({ size: 0.55, map: flakeTex, transparent: true, depthWrite: false, opacity: 0.95 }));
    scene.add(snow);
    animated.push((t, dt) => {
      if (!snowEnabled) return;
      const a = sg.attributes.position.array;
      for (let i = 0; i < N; i++) {
        a[i * 3 + 1] -= dt * (1.6 + (i % 7) * 0.2) * weather.snow;
        a[i * 3] += (Math.sin(t + i) * 0.4 + (weather.snow - 1) * 3) * dt;
        if (a[i * 3] > 60) a[i * 3] -= 120;
        if (a[i * 3 + 1] < 0) a[i * 3 + 1] += 40;
      }
      sg.attributes.position.needsUpdate = true;
    });
  }
  function setSnowfall(enabled) {
    snowEnabled = !!enabled;
    if (snowEnabled) createSnow();
    if (snow) snow.visible = snowEnabled;
  }
  setSnowfall(cfg.settings?.snowfall !== false);

  return { scene, sun, colliders, bases, animated, fountain, icePatchMeshes, weather, treeGroups, setSnowfall };
}

/** Swap a base's home between igloo (level 0) and an ever-grander ice castle. */
export function setBaseLevel(THREE, b, level) {
  if (b.level === level) return;
  b.level = level;
  if (b.homeMesh) { b.home.remove(b.homeMesh); }
  b.homeMesh = level <= 0 ? makeIgloo(b.def.accent) : makeCastle(b.def.accent, Math.min(level, 5));
  if (level > 0) b.homeMesh.position.z = 0.5;
  b.home.add(b.homeMesh);
}
