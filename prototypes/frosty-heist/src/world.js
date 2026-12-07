// Builds the floating winter island scene: sky, island, river, bridges, bases, fountain, decor, snow.
const THREE = window.THREE;
import { ARENA, basePos, shopPos, decorRadius } from './logic.js';
import { mat, box, makeDecor, addDecorInstances, TEAM_COLORS, glowTexture } from './models.js';

export function createRenderer(container) {
  const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance', stencil: false, preserveDrawingBuffer: false });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.setSize(720, 1280, false);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.domElement.id = 'scene';
  container.appendChild(renderer.domElement);
  return renderer;
}

function skyTexture() {
  const c = document.createElement('canvas'); c.width = 4; c.height = 256;
  const g = c.getContext('2d');
  const grd = g.createLinearGradient(0, 0, 0, 256);
  grd.addColorStop(0, '#2a8cff'); grd.addColorStop(0.55, '#6cc4ff'); grd.addColorStop(1, '#d9f4ff');
  g.fillStyle = grd; g.fillRect(0, 0, 4, 256);
  const t = new THREE.CanvasTexture(c);
  return t;
}

function addInstances(scene, geometry, material, items, transform) {
  if (!items.length) return null;
  const mesh = new THREE.InstancedMesh(geometry, material, items.length);
  const dummy = new THREE.Object3D();
  mesh.castShadow = false; mesh.receiveShadow = false;
  for (let i = 0; i < items.length; i++) {
    const d = items[i];
    transform(dummy, d, i);
    dummy.updateMatrix(); mesh.setMatrixAt(i, dummy.matrix);
  }
  mesh.instanceMatrix.needsUpdate = true; mesh.frustumCulled = false; scene.add(mesh);
  return mesh;
}

export function buildWorld(scene, decorList, { editable = false } = {}) {
  scene.background = skyTexture();
  scene.fog = new THREE.Fog(0xbfe8ff, 90, 190);

  const hemi = new THREE.HemisphereLight(0xbceaff, 0x6d8eac, 0.7);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xfff3dd, 0.92);
  sun.position.set(30, 60, 25);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  const sc = sun.shadow.camera;
  sc.left = -40; sc.right = 40; sc.top = 40; sc.bottom = -40; sc.near = 10; sc.far = 130;
  sun.shadow.bias = -0.0005;
  scene.add(sun);
  // Cool cyan rim/fill light makes glossy toy edges read against the snow.
  const rimLight = new THREE.DirectionalLight(0x79eaff, 0.78);
  rimLight.position.set(-38, 27, -50);
  rimLight.target.position.set(0, 0, 0);
  scene.add(rimLight, rimLight.target);

  const obstacles = [];
  const R = ARENA.islandRadius;

  // island top + floating rock underside
  const top = new THREE.Mesh(new THREE.CylinderGeometry(R, R - 1, 2, 48), mat(0xf4f9ff, { roughness: 0.9 }));
  top.position.y = -1; top.receiveShadow = true; scene.add(top);
  const under = new THREE.Mesh(new THREE.ConeGeometry(R - 1, 34, 14, 2), mat(0x7fb6e6, { roughness: 0.8 }));
  under.rotation.x = Math.PI; under.position.y = -19; scene.add(under);
  const dirt = new THREE.Mesh(new THREE.CylinderGeometry(R - 0.8, R - 2.5, 3, 24), mat(0x9b6b43));
  dirt.position.y = -3; scene.add(dirt);
  // Icicles: three instanced geometry variants instead of 40 individual draw calls.
  const icMat = mat(0xbff4ff, { emissive: 0x58d6ff, emissiveIntensity: 0.15 });
  for (let v = 0; v < 3; v++) {
    const items = [];
    for (let i = v; i < 40; i += 3) {
      const a = (i / 40) * Math.PI * 2;
      items.push({ x: Math.sin(a) * (R - 1.2), z: Math.cos(a) * (R - 1.2) });
    }
    addInstances(scene, new THREE.ConeGeometry(0.7, 3 + v * 1.5, 4), icMat, items, (o, d) => {
      o.position.set(d.x, -3.5, d.z); o.rotation.set(Math.PI, 0, 0);
    });
  }

  // river ring
  const river = new THREE.Mesh(new THREE.RingGeometry(ARENA.riverInner, ARENA.riverOuter, 64), new THREE.MeshStandardMaterial({ color: 0x3fc6ff, roughness: 0.15, metalness: 0.1, emissive: 0x0a5fa8, emissiveIntensity: 0.25 }));
  river.rotation.x = -Math.PI / 2; river.position.y = 0.02; river.receiveShadow = true; scene.add(river);
  for (let v = 0; v < 3; v++) {
    const items = [];
    for (let i = v; i < 26; i += 3) {
      const a = (i / 26) * Math.PI * 2 + 0.11;
      const r = ARENA.riverInner + 1 + ((i * 7) % 5) * 0.7;
      items.push({ x: Math.sin(a) * r, z: Math.cos(a) * r, angle: a });
    }
    const radius = 0.6 + v * 0.3;
    addInstances(scene, new THREE.CylinderGeometry(radius, radius + 0.1, 0.2, 6), mat(0xeafcff), items, (o, d) => {
      o.position.set(d.x, 0.08, d.z); o.rotation.y = d.angle;
    });
  }
  // Bridges: batch the many repeated planks, rails, posts, and caps into InstancedMeshes.
  const plankA = [], plankB = [], rails = [], posts = [], postCaps = [];
  const bridgeLen = ARENA.riverOuter - ARENA.riverInner + 4;
  const bridgeMid = (ARENA.riverInner + ARENA.riverOuter) / 2;
  function bridgePoint(a, z, x = 0) {
    const cx = Math.sin(a) * bridgeMid, cz = Math.cos(a) * bridgeMid;
    return { x: cx + x * Math.cos(a) + z * Math.sin(a), z: cz - x * Math.sin(a) + z * Math.cos(a) };
  }
  for (const a of ARENA.bridgeAngles) {
    for (let i = 0; i < 9; i++) {
      const z = -bridgeLen / 2 + (i + 0.5) * (bridgeLen / 9), p = bridgePoint(a, z);
      (i % 2 ? plankA : plankB).push({ ...p, y: 0.2, yaw: a });
    }
    for (const sx of [-1, 1]) {
      const offset = sx * (ARENA.bridgeHalfWidth + 0.1), rp = bridgePoint(a, 0, offset);
      rails.push({ ...rp, y: 1.1, yaw: a });
      for (let i = 0; i < 4; i++) {
        const z = -bridgeLen / 2 + i * (bridgeLen / 3), pp = bridgePoint(a, z, offset);
        posts.push({ ...pp, y: 0.6, yaw: a }); postCaps.push({ ...pp, y: 1.3, yaw: a });
      }
    }
  }
  const setBox = (width, height, depth) => new THREE.BoxGeometry(width, height, depth);
  const place = (o, d) => { o.position.set(d.x, d.y, d.z); o.rotation.y = d.yaw; };
  addInstances(scene, setBox(ARENA.bridgeHalfWidth * 2 + 0.4, 0.3, bridgeLen / 9 - 0.12), mat(0xb5763f), plankA, place);
  addInstances(scene, setBox(ARENA.bridgeHalfWidth * 2 + 0.4, 0.3, bridgeLen / 9 - 0.12), mat(0xc98a4e), plankB, place);
  addInstances(scene, setBox(0.25, 0.25, bridgeLen), mat(0x8a5428), rails, place);
  addInstances(scene, setBox(0.35, 1.2, 0.35), mat(0x8a5428), posts, place);
  addInstances(scene, setBox(0.45, 0.2, 0.45), mat(0xffffff), postCaps, place);

  // central frozen fountain
  const fountain = new THREE.Group();
  const ice = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.15, flatShading: true, transparent: true, opacity: 0.92, emissive: 0x3ab8ff, emissiveIntensity: 0.15, ...o });
  const plaza = new THREE.Mesh(new THREE.CylinderGeometry(15, 15, 0.2, 32), mat(0xdff3ff));
  plaza.position.y = 0.05; plaza.receiveShadow = true; fountain.add(plaza);
  const tiles = new THREE.Mesh(new THREE.RingGeometry(9, 10, 32), mat(0x9fdcff));
  tiles.rotation.x = -Math.PI / 2; tiles.position.y = 0.17; fountain.add(tiles);
  const basin = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 4.6, 1.2, 12), ice(0x8fe3ff)); basin.position.y = 0.6; basin.castShadow = true; fountain.add(basin);
  const pool = new THREE.Mesh(new THREE.CylinderGeometry(3.7, 3.7, 0.2, 12), ice(0xc8f6ff, { emissiveIntensity: 0.4 })); pool.position.y = 1.2; fountain.add(pool);
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 1.1, 2.2, 8), ice(0xa6ecff)); stem.position.y = 2.3; stem.castShadow = true; fountain.add(stem);
  const bowl = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 1.0, 0.8, 10), ice(0x8fe3ff)); bowl.position.y = 3.6; bowl.castShadow = true; fountain.add(bowl);
  const dripItems = Array.from({ length: 10 }, (_, i) => { const a = (i / 10) * Math.PI * 2; return { x: Math.sin(a) * 2, y: 2.8, z: Math.cos(a) * 2 }; });
  const drips = new THREE.InstancedMesh(new THREE.ConeGeometry(0.22, 1.6, 4), ice(0xd9fbff), dripItems.length);
  const dripDummy = new THREE.Object3D();
  for (let i = 0; i < dripItems.length; i++) { const d = dripItems[i]; dripDummy.position.set(d.x, d.y, d.z); dripDummy.rotation.x = Math.PI; dripDummy.updateMatrix(); drips.setMatrixAt(i, dripDummy.matrix); }
  drips.castShadow = false; drips.receiveShadow = false; drips.instanceMatrix.needsUpdate = true; fountain.add(drips);
  scene.add(fountain);
  obstacles.push({ x: 0, z: 0, r: 4.6 });
  const fountainEggPos = new THREE.Vector3(0, 4.0, 0);

  // bases; repeated fort wall blocks are batched after their per-base positions are computed.
  const bases = [];
  const wallLow = [], wallHigh = [], wallCaps = [];
  function toBaseWorld(b, a, lx, lz) { return { x: b.x + lx * Math.cos(a) + lz * Math.sin(a), z: b.z - lx * Math.sin(a) + lz * Math.cos(a) }; }
  for (let t = 0; t < 4; t++) {
    const b = basePos(t);
    const a = ARENA.baseAngles[t];
    const color = TEAM_COLORS[t];
    const g = new THREE.Group();
    g.position.set(b.x, 0, b.z); g.rotation.y = a; // local +z points outward
    // floor disc
    const floor = new THREE.Mesh(new THREE.CylinderGeometry(10, 10, 0.12, 28), mat(0xeef8ff));
    floor.position.y = 0.04; floor.receiveShadow = true; g.add(floor);
    const rim = new THREE.Mesh(new THREE.RingGeometry(9.4, 10, 28), mat(color));
    rim.rotation.x = -Math.PI / 2; rim.position.y = 0.12; g.add(rim);
    // nest
    const nest = new THREE.Mesh(new THREE.TorusGeometry(2.1, 0.55, 5, 12), mat(t === 0 ? 0xe79b3c : 0xc98a4e, { emissive: t === 0 ? 0x9b4a08 : 0x000000, emissiveIntensity: t === 0 ? 0.22 : 0 }));
    nest.rotation.x = Math.PI / 2; nest.position.y = 0.4; nest.castShadow = true; g.add(nest);
    const nestIn = new THREE.Mesh(new THREE.CylinderGeometry(2.0, 2.0, 0.2, 12), mat(t === 0 ? 0xa85c27 : 0x8a5428, { emissive: t === 0 ? 0x5a2505 : 0x000000, emissiveIntensity: t === 0 ? 0.2 : 0 }));
    nestIn.position.y = 0.2; g.add(nestIn);
    const glowColor = t === 0 ? 0xffa52e : color;
    const glowRing = new THREE.Mesh(new THREE.RingGeometry(2.8, 3.3, 28), new THREE.MeshBasicMaterial({ color: glowColor, transparent: true, opacity: t === 0 ? 0.92 : 0.7 }));
    glowRing.rotation.x = -Math.PI / 2; glowRing.position.y = 0.16; g.add(glowRing);
    if (t === 0) {
      const cozy = new THREE.PointLight(0xffa439, 5.5, 18, 2);
      cozy.position.set(0, 3, 0); g.add(cozy);
      const hearth = new THREE.Mesh(new THREE.CircleGeometry(2.75, 40), new THREE.MeshBasicMaterial({ color: 0xffb544, transparent: true, opacity: 0.22, depthWrite: false }));
      hearth.rotation.x = -Math.PI / 2; hearth.position.y = 0.19; hearth.renderOrder = 1; g.add(hearth);
    }
    // igloo behind nest (outward)
    const igloo = new THREE.Mesh(new THREE.SphereGeometry(3.2, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), mat(0xf4fbff));
    igloo.position.set(0, 0, 5.4); igloo.castShadow = true; igloo.receiveShadow = true; g.add(igloo);
    const door = box(2, 2.2, 2.2, 0xdcefff); door.position.set(0, 1.1, 2.4); g.add(door);
    const doorHole = box(1.3, 1.6, 0.1, 0x22406b); doorHole.position.set(0, 0.9, 1.28); g.add(doorHole);
    // fort walls: an arc around the back with an opening toward the center
    const wallSegs = [];
    for (let i = 0; i < 13; i++) {
      const wa = -Math.PI * 0.66 + (i / 12) * Math.PI * 1.32; // round the back, open toward center
      wallSegs.push({ wx: Math.sin(wa) * 9.2, wz: Math.cos(wa) * 9.2, wa, i });
    }
    for (const { wx, wz, wa, i } of wallSegs) {
      const worldPos = toBaseWorld(b, a, wx, wz);
      const rec = { ...worldPos, y: 0.7, yaw: a + wa };
      (i % 2 ? wallHigh : wallLow).push(rec);
      wallCaps.push({ ...worldPos, y: 1.65, yaw: a + wa });
    }
    // flag
    const pole = box(0.2, 7, 0.2, 0x8a5428); pole.position.set(4.5, 3.5, 4); g.add(pole);
    const flag = box(2.2, 1.3, 0.1, color); flag.position.set(5.7, 6.2, 4); g.add(flag);
    scene.add(g);

    // world-space obstacles
    const ig = toBaseWorld(b, a, 0, 5.2); obstacles.push({ ...ig, r: 3.4 });
    for (const { wx, wz } of wallSegs) { const w = toBaseWorld(b, a, wx, wz); obstacles.push({ ...w, r: 0.9 }); }
    const pl = toBaseWorld(b, a, 4.5, 4); obstacles.push({ ...pl, r: 0.3 });
    bases.push({ team: t, x: b.x, z: b.z, group: g, color });
  }

  function addWallBatch(records, height, color) {
    const geometry = new THREE.BoxGeometry(2.4, height, 1.2);
    addInstances(scene, geometry, mat(color), records, (o, d) => { o.position.set(d.x, d.y, d.z); o.rotation.y = d.yaw; });
  }
  addWallBatch(wallLow, 1.4, 0xf8fcff);
  addWallBatch(wallHigh, 1.7, 0xf8fcff);
  addInstances(scene, new THREE.BoxGeometry(0.8, 0.5, 1.2), mat(0xe3f2ff), wallCaps, (o, d) => { o.position.set(d.x, d.y, d.z); o.rotation.y = d.yaw; });

  // shop pad in the player's base
  const sp = shopPos();
  const shop = new THREE.Group();
  shop.position.set(sp.x, 0, sp.z);
  const padBase = new THREE.Mesh(new THREE.CylinderGeometry(ARENA.shopRadius, ARENA.shopRadius + 0.2, 0.3, 20), mat(0xffc21a, { emissive: 0xff9a00, emissiveIntensity: 0.4 }));
  padBase.position.y = 0.15; padBase.receiveShadow = true; shop.add(padBase);
  const padTop = new THREE.Mesh(new THREE.CylinderGeometry(ARENA.shopRadius - 0.4, ARENA.shopRadius - 0.4, 0.34, 20), new THREE.MeshBasicMaterial({ color: 0xfff4a8 }));
  padTop.position.y = 0.17; shop.add(padTop);
  const coin = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 0.8, 0.2, 14), mat(0xffd23a, { emissive: 0xffb000, emissiveIntensity: 0.5, metalness: 0.3 }));
  coin.rotation.x = Math.PI / 2; coin.position.y = 2.2; shop.add(coin);
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(ARENA.shopRadius - 0.3, ARENA.shopRadius - 0.3, 3, 20, 1, true), new THREE.MeshBasicMaterial({ color: 0xfff1a0, transparent: true, opacity: 0.25, side: THREE.DoubleSide, depthWrite: false }));
  beam.position.y = 1.6; shop.add(beam);
  scene.add(shop);

  // Decor stays individually selectable in Editor; play mode batches repeated low-poly parts.
  const decorGroup = new THREE.Group(); scene.add(decorGroup);
  const decorObjs = [];
  const giantCanes = [];
  for (const a of [Math.PI / 4 + 0.35, (3 * Math.PI) / 4 + 0.35, (5 * Math.PI) / 4 + 0.35, (7 * Math.PI) / 4 + 0.35]) {
    const x = Math.sin(a) * 16, z = Math.cos(a) * 16;
    giantCanes.push({ x, z, yaw: a }); obstacles.push({ x, z, r: 0.7 });
  }
  if (editable) {
    for (const d of decorList) {
      const m = makeDecor(d.type);
      m.position.set(d.x, 0, d.z); m.rotation.y = (d.x * 13.1 + d.z * 7.7) % (Math.PI * 2);
      decorGroup.add(m);
      const ob = { x: d.x, z: d.z, r: decorRadius(d.type) };
      obstacles.push(ob); decorObjs.push({ data: d, mesh: m, ob });
    }
    for (const c of giantCanes) {
      const m = makeDecor('cane'); m.scale.setScalar(1.5); m.position.set(c.x, 0, c.z); m.rotation.y = c.yaw; scene.add(m);
    }
  } else {
    for (const d of decorList) obstacles.push({ x: d.x, z: d.z, r: decorRadius(d.type) });
    addDecorInstances(scene, decorList, giantCanes);
  }

  // Clouds: two InstancedMeshes (small/large puff) instead of roughly 50 individual meshes.
  const cloudMat = new THREE.MeshStandardMaterial({ color: 0xffffff, flatShading: true, roughness: 1, emissive: 0xdfefff, emissiveIntensity: 0.25 });
  const cloudStates = [], puffItems = [[], []];
  for (let i = 0; i < 14; i++) {
    const n = 3 + (i % 3), a = (i / 14) * Math.PI * 2, r = 80 + (i % 4) * 12;
    const state = { speed: 0.01 + (i % 3) * 0.006, a, r, y: -10 + (i % 5) * 8, puffs: [] };
    for (let k = 0; k < n; k++) {
      const variant = k % 2, local = { x: k * 3.2 - n * 1.6, y: (k % 2) * 1.2, z: (k % 3) * 0.8 };
      const list = puffItems[variant]; state.puffs.push({ variant, index: list.length, local }); list.push({ state, local });
    }
    cloudStates.push(state);
  }
  const cloudGeometries = [new THREE.IcosahedronGeometry(3, 0), new THREE.IcosahedronGeometry(4.5, 0)];
  const cloudMeshes = puffItems.map((items, variant) => {
    const m = new THREE.InstancedMesh(cloudGeometries[variant], cloudMat, items.length);
    m.castShadow = false; m.receiveShadow = false; scene.add(m); return m;
  });
  const cloudDummy = new THREE.Object3D();
  function updateCloudMatrices() {
    for (const c of cloudStates) {
      const cx = Math.sin(c.a) * c.r, cz = Math.cos(c.a) * c.r;
      for (const p of c.puffs) {
        const m = cloudMeshes[p.variant], d = p.local;
        cloudDummy.position.set(cx + d.x, c.y + d.y, cz + d.z); cloudDummy.rotation.set(0, 0, 0); cloudDummy.scale.setScalar(1);
        cloudDummy.updateMatrix(); m.setMatrixAt(p.index, cloudDummy.matrix);
      }
    }
    for (const m of cloudMeshes) m.instanceMatrix.needsUpdate = true;
  }
  updateCloudMatrices();

  // falling snow
  const SNOW = 700;
  const snowGeo = new THREE.BufferGeometry();
  const pos = new Float32Array(SNOW * 3);
  for (let i = 0; i < SNOW; i++) { pos[i * 3] = (Math.random() - 0.5) * 80; pos[i * 3 + 1] = Math.random() * 40; pos[i * 3 + 2] = (Math.random() - 0.5) * 80; }
  snowGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const focusWrap = 40;
  const snow = new THREE.Points(snowGeo, new THREE.PointsMaterial({ size: 0.45, map: glowTexture(), transparent: true, depthWrite: false, color: 0xffffff }));
  scene.add(snow);

  // Blizzard Aurora: heavier, faster snow + an aurora-tinted haze; eased toward the target level
  let blizzard = 0, blizzardTarget = 0, cloudMatrixTimer = 0;
  const fogCalm = new THREE.Color(0xbfe8ff), fogAurora = new THREE.Color(0xd9b8ff);
  const snowMat = snow.material;
  function setBlizzard(v) { blizzardTarget = v; }

  function update(dt, t, focus) {
    blizzard += (blizzardTarget - blizzard) * Math.min(1, dt * 2);
    snowMat.size = 0.45 + blizzard * 0.35;
    snowMat.color.setHSL(blizzard > 0.01 ? (t * 0.2) % 1 : 0, blizzard * 0.6, 1 - blizzard * 0.15);
    if (scene.fog) {
      scene.fog.color.copy(fogCalm).lerp(fogAurora, blizzard * (0.6 + Math.sin(t * 1.5) * 0.4));
      scene.fog.near = 90 - blizzard * 40;
    }
    for (const c of cloudStates) c.a += c.speed * dt;
    cloudMatrixTimer += dt;
    if (cloudMatrixTimer >= 0.1) { cloudMatrixTimer %= 0.1; updateCloudMatrices(); }
    const p = snowGeo.attributes.position.array;
    for (let i = 0; i < SNOW; i++) {
      p[i * 3 + 1] -= dt * (2 + (i % 5) * 0.5) * (1 + blizzard * 2.5);
      p[i * 3] += (Math.sin(t + i) * 0.5 + blizzard * 9) * dt;
      if (p[i * 3] > focusWrap) p[i * 3] -= 80;
      if (p[i * 3 + 1] < 0) p[i * 3 + 1] += 40;
    }
    snowGeo.attributes.position.needsUpdate = true;
    snow.position.set(focus.x, 0, focus.z);
    coin.rotation.z = t * 2;
    beam.material.opacity = 0.18 + Math.sin(t * 3) * 0.08;
    sun.position.set(focus.x + 30, 60, focus.z + 25);
    sun.target.position.set(focus.x, 0, focus.z);
    rimLight.position.set(focus.x - 38, 27, focus.z - 50);
    rimLight.target.position.set(focus.x, 0, focus.z);
    rimLight.target.updateMatrixWorld();
    sun.target.updateMatrixWorld();
  }

  return { obstacles, bases, fountainEggPos, decorObjs, decorGroup, update, sun, setBlizzard };
}
