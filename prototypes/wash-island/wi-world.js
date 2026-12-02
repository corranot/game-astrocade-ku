// PROTOTYPE - NOT FOR PRODUCTION
// Authored procedural 3D Wash Island: 3 biomes, 8 iconic multi-part attractions, 24 active pets + Daily Rare Visitor,
// merged vertex-colored meshes (mobile GPU budget <= 65 draw calls), InstancedMesh mud/pads/trail/foliage.
// THREE is touched only inside functions (zero top-level THREE access).

import { BIOMES, DAILY_VISITORS, GOLDEN_SPOT, GOLDEN_STORM_PATCHES, KIOSK_POS, ZONES } from './wi-config.js';
import { animateChibi, attach, buildChibi } from './wi-chibi.js';

const TRAIL_STEPS = 8;

/** Merges an array of { geo, color, pos, rot, scale } parts into ONE vertex-colored BufferGeometry (1 draw call). */
function mergeColoredGeometries(parts) {
  const mat = new THREE.Matrix4();
  const quat = new THREE.Quaternion();
  const euler = new THREE.Euler();
  const posV = new THREE.Vector3();
  const sclV = new THREE.Vector3();
  const col = new THREE.Color();

  const baked = [];
  let totalVerts = 0;

  for (const p of parts) {
    const src = p.geo;
    const g = src.index ? src.toNonIndexed() : src.clone();
    src.dispose();
    const px = p.pos ? p.pos[0] : 0;
    const py = p.pos ? p.pos[1] : 0;
    const pz = p.pos ? p.pos[2] : 0;
    const rx = p.rot ? p.rot[0] : 0;
    const ry = p.rot ? p.rot[1] : 0;
    const rz = p.rot ? p.rot[2] : 0;
    const sx = p.scale ? (Array.isArray(p.scale) ? p.scale[0] : p.scale) : 1;
    const sy = p.scale ? (Array.isArray(p.scale) ? p.scale[1] : p.scale) : 1;
    const sz = p.scale ? (Array.isArray(p.scale) ? p.scale[2] : p.scale) : 1;
    posV.set(px, py, pz);
    euler.set(rx, ry, rz);
    quat.setFromEuler(euler);
    sclV.set(sx, sy, sz);
    mat.compose(posV, quat, sclV);
    g.applyMatrix4(mat);
    if (!g.attributes.normal) g.computeVertexNormals();
    const count = g.attributes.position.count;
    totalVerts += count;
    baked.push({ g, count, color: p.color });
  }

  const positions = new Float32Array(totalVerts * 3);
  const normals = new Float32Array(totalVerts * 3);
  const colors = new Float32Array(totalVerts * 3);
  let offset = 0;

  for (const b of baked) {
    const pa = b.g.attributes.position.array;
    const na = b.g.attributes.normal.array;
    positions.set(pa, offset * 3);
    normals.set(na, offset * 3);
    col.set(b.color);
    for (let i = 0; i < b.count; i++) {
      const idx = (offset + i) * 3;
      colors[idx] = col.r;
      colors[idx + 1] = col.g;
      colors[idx + 2] = col.b;
    }
    offset += b.count;
    b.g.dispose();
  }

  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  out.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  out.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  return out;
}

/** Builds a sunlit organic meadow canvas texture with soft tufts and wildflowers (no rigid grid). */
function makeMeadowTex(baseHex = '#6fd16a', tuftA = 'rgba(132,228,112,0.45)', tuftB = 'rgba(72,176,84,0.35)') {
  const cv = document.createElement('canvas');
  cv.width = 256;
  cv.height = 256;
  const g = cv.getContext('2d');
  g.fillStyle = baseHex;
  g.fillRect(0, 0, 256, 256);
  let seed = 1337;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  for (let i = 0; i < 90; i++) {
    g.fillStyle = i % 2 === 0 ? tuftA : tuftB;
    g.beginPath();
    g.ellipse(rnd() * 256, rnd() * 256, 8 + rnd() * 18, 5 + rnd() * 12, rnd() * Math.PI, 0, Math.PI * 2);
    g.fill();
  }
  const petals = ['#fff394', '#ff9ec4', '#ffffff', '#8ce8ff'];
  for (let i = 0; i < 24; i++) {
    g.fillStyle = petals[i % petals.length];
    g.beginPath();
    g.arc(rnd() * 256, rnd() * 256, 2.2 + rnd() * 1.8, 0, Math.PI * 2);
    g.fill();
  }
  const tex = new THREE.CanvasTexture(cv);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Builds a warm coastal limestone plaza texture with soft rounded paving stones. */
function makePlazaTex() {
  const cv = document.createElement('canvas');
  cv.width = 256;
  cv.height = 256;
  const g = cv.getContext('2d');
  g.fillStyle = '#e2cca4';
  g.fillRect(0, 0, 256, 256);
  const cols = 4, rows = 4, w = 256 / cols, h = 256 / rows;
  const tones = ['#f7ebd4', '#f2e2c4', '#faefda', '#eddab7'];
  for (let r = 0; r < rows; r++) {
    const ox = (r % 2) * (w * 0.5);
    for (let c = -1; c <= cols; c++) {
      g.fillStyle = tones[(r * 3 + c + 4) % tones.length];
      g.beginPath();
      g.roundRect(c * w + ox + 4, r * h + 4, w - 8, h - 8, 10);
      g.fill();
    }
  }
  const tex = new THREE.CanvasTexture(cv);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Builds a cute species-sculpted multi-part 3D pet merged into just 4-5 draw calls (body, head, eyes, tail, mud). */
function buildPet(petDef, zoneId, shared) {
  const root = new THREE.Group();
  root.position.set(petDef.pos[0], 0, petDef.pos[2]);

  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const kind = petDef.kind || 'pup';
  const cBody = petDef.color || '#f3b758';
  const cAcc = petDef.accent || '#fff1d0';
  const cCol = petDef.collar || '#ff5d7a';

  // 1. Merged body + belly + paws + collar + species extras (shell / wings).
  const bodyParts = [
    { geo: new THREE.SphereGeometry(0.45, 10, 8), color: cBody, pos: [0, 0.50, 0], scale: [0.94, 0.84, 1.22] },
    { geo: new THREE.SphereGeometry(0.35, 9, 8), color: cAcc, pos: [0, 0.44, 0.14], scale: [0.84, 0.70, 1.02] },
    { geo: new THREE.SphereGeometry(0.13, 8, 6), color: cAcc, pos: [-0.23, 0.13, 0.28], scale: [1, 0.75, 1.18] },
    { geo: new THREE.SphereGeometry(0.13, 8, 6), color: cAcc, pos: [0.23, 0.13, 0.28], scale: [1, 0.75, 1.18] },
    { geo: new THREE.SphereGeometry(0.13, 8, 6), color: cAcc, pos: [-0.24, 0.13, -0.26], scale: [1, 0.75, 1.18] },
    { geo: new THREE.SphereGeometry(0.13, 8, 6), color: cAcc, pos: [0.24, 0.13, -0.26], scale: [1, 0.75, 1.18] },
    { geo: new THREE.TorusGeometry(0.30, 0.055, 6, 12), color: cCol, pos: [0, 0.72, 0.24], rot: [Math.PI / 2, 0, 0] }
  ];
  if (kind === 'turtle') {
    bodyParts.push({ geo: new THREE.CylinderGeometry(0.42, 0.52, 0.34, 6), color: '#277d52', pos: [0, 0.74, -0.05] });
  } else if (kind === 'dragon') {
    bodyParts.push(
      { geo: new THREE.BoxGeometry(0.55, 0.08, 0.34), color: cAcc, pos: [-0.46, 0.72, -0.06], rot: [0.15, 0.2, 0.42] },
      { geo: new THREE.BoxGeometry(0.55, 0.08, 0.34), color: cAcc, pos: [0.46, 0.72, -0.06], rot: [0.15, -0.2, -0.42] }
    );
  } else if (kind === 'duck' || kind === 'owl' || kind === 'penguin') {
    bodyParts.push(
      { geo: new THREE.SphereGeometry(0.18, 8, 6), color: cBody, pos: [-0.42, 0.54, 0.02], scale: [0.45, 0.9, 1.25] },
      { geo: new THREE.SphereGeometry(0.18, 8, 6), color: cBody, pos: [0.42, 0.54, 0.02], scale: [0.45, 0.9, 1.25] }
    );
  }
  const bodyMesh = new THREE.Mesh(mergeColoredGeometries(bodyParts), shared.petMat);
  bodyMesh.castShadow = true;
  bodyGroup.add(bodyMesh);

  // 2. Merged head + snout/beak + species ears/horns/crown.
  const head = new THREE.Group();
  head.position.set(0, 0.92, 0.34);
  bodyGroup.add(head);

  const headParts = [
    { geo: new THREE.SphereGeometry(0.38, 10, 8), color: cBody, scale: [1.04, 0.96, 1.0] }
  ];
  if (kind === 'duck' || kind === 'owl' || kind === 'penguin') {
    headParts.push({ geo: new THREE.ConeGeometry(0.13, 0.28, 7), color: '#ff9632', pos: [0, -0.05, 0.42], rot: [Math.PI / 2, 0, 0] });
  } else {
    headParts.push(
      { geo: new THREE.SphereGeometry(0.18, 8, 6), color: cAcc, pos: [0, -0.07, 0.30], scale: [1.1, 0.8, 1.0] },
      { geo: new THREE.SphereGeometry(0.065, 6, 6), color: '#26160c', pos: [0, -0.01, 0.45] }
    );
  }
  for (const s of [-1, 1]) {
    if (kind === 'pup') {
      headParts.push({ geo: new THREE.CapsuleGeometry(0.10, 0.22, 4, 6), color: cBody, pos: [s * 0.35, 0.05, 0.04], rot: [0, 0, s * 0.36] });
    } else if (kind === 'bun') {
      headParts.push({ geo: new THREE.CapsuleGeometry(0.08, 0.34, 4, 6), color: cBody, pos: [s * 0.16, 0.48, -0.02], rot: [0, 0, s * -0.14] });
    } else if (kind === 'cat' || kind === 'fox' || kind === 'corgi' || kind === 'panda') {
      headParts.push({ geo: new THREE.ConeGeometry(0.14, 0.30, 6), color: kind === 'panda' ? '#4a2518' : cBody, pos: [s * 0.24, 0.36, 0.02], rot: [0, 0, s * -0.26] });
    } else if (kind === 'dragon') {
      headParts.push({ geo: new THREE.ConeGeometry(0.08, 0.26, 6), color: cAcc, pos: [s * 0.18, 0.36, -0.04], rot: [-0.25, 0, s * -0.28] });
    } else if (kind === 'otter' || kind === 'bear') {
      headParts.push({ geo: new THREE.SphereGeometry(0.12, 8, 6), color: cBody, pos: [s * 0.29, 0.27, -0.04] });
    }
  }
  if (kind === 'penguin') {
    headParts.push({ geo: new THREE.CylinderGeometry(0.16, 0.12, 0.18, 6), color: '#ffd54f', pos: [0, 0.40, 0] });
  }
  const headMesh = new THREE.Mesh(mergeColoredGeometries(headParts), shared.petMat);
  head.add(headMesh);

  // 3. Merged expressive eyes + white highlight glints (single mesh scaled on Y to blink!).
  const eyeParts = [];
  for (const s of [-1, 1]) {
    eyeParts.push(
      { geo: new THREE.SphereGeometry(0.062, 7, 6), color: '#22130b', pos: [s * 0.16, 0, 0] },
      { geo: new THREE.SphereGeometry(0.022, 5, 5), color: '#ffffff', pos: [s * 0.16 + 0.02, 0.024, 0.05] }
    );
  }
  const eyesMesh = new THREE.Mesh(mergeColoredGeometries(eyeParts), shared.basicVertMat);
  eyesMesh.position.set(0, 0.08, 0.31);
  head.add(eyesMesh);

  // 4. Wagging tail (1 mesh).
  const tailPivot = new THREE.Group();
  tailPivot.position.set(0, 0.54, -0.50);
  const tailGeo = (kind === 'bun' || kind === 'bear')
    ? new THREE.SphereGeometry(0.14, 7, 6)
    : (kind === 'otter' || kind === 'fox' || kind === 'panda')
      ? new THREE.ConeGeometry(0.14, 0.56, 7)
      : new THREE.CapsuleGeometry(0.075, 0.26, 4, 6);
  const tailMesh = new THREE.Mesh(
    mergeColoredGeometries([{
      geo: tailGeo,
      color: (kind === 'bun' || kind === 'fox') ? cAcc : cBody,
      pos: [0, 0.10, -0.14],
      rot: [kind === 'otter' ? -1.15 : -0.65, 0, 0]
    }]),
    shared.petMat
  );
  tailPivot.add(tailMesh);
  bodyGroup.add(tailPivot);

  // 5. Merged lumpy mud coat (1 draw call, hidden immediately once rescued!).
  const mudSpots = [
    [0, 0.62, 0.12, 0.42], [0.23, 0.54, -0.08, 0.30], [-0.24, 0.50, -0.05, 0.28],
    [0.04, 1.04, 0.20, 0.28], [-0.16, 0.94, 0.34, 0.22], [0, 0.54, -0.32, 0.26]
  ];
  const mudGeo = mergeColoredGeometries(mudSpots.map(([mx, my, mz, mr], i) => ({
    geo: new THREE.DodecahedronGeometry(mr, 0),
    color: i % 2 === 0 ? '#5d3b20' : '#4e331c',
    pos: [mx, my, mz],
    scale: [1.1, 0.78, 1.0]
  })));
  const mudGroup = new THREE.Mesh(mudGeo, shared.mudVertMat);
  bodyGroup.add(mudGroup);

  return {
    id: petDef.id,
    zoneId,
    hero: Boolean(petDef.hero),
    root,
    bodyGroup,
    head,
    eyesMesh,
    tailPivot,
    mudGroup,
    homeX: petDef.pos[0],
    homeZ: petDef.pos[2],
    x: petDef.pos[0],
    z: petDef.pos[2],
    phase: Math.random() * Math.PI * 2,
    clean: 0,
    rescued: false,
    celebrateTimer: 0,
    blinkTimer: 1.5 + Math.random() * 2
  };
}

/** Builds any of the 8 iconic island attractions using merged vertex-colored geometry (2-4 draw calls each!). */
function buildAttraction(zoneDef, shared) {
  const g = new THREE.Group();
  g.position.set(zoneDef.center[0], 0, zoneDef.center[2]);

  const baseParts = [];
  const restParts = [];
  const animParts = [];
  let animPivot = [0, 2.2, 0];
  let animAxis = 'y';
  let animSpeed = 1.0;
  let waterMesh = null;
  let jetsMesh = null;

  if (zoneDef.id === 'fountain') {
    baseParts.push(
      { geo: new THREE.CylinderGeometry(3.45, 3.75, 0.65, 16), color: '#f7efe1', pos: [0, 0.325, 0] },
      { geo: new THREE.TorusGeometry(3.42, 0.24, 8, 22), color: '#4dd0e1', pos: [0, 0.68, 0], rot: [Math.PI / 2, 0, 0] }
    );
    waterMesh = new THREE.Mesh(new THREE.CylinderGeometry(3.18, 3.18, 0.16, 18), shared.waterMat);
    waterMesh.position.y = 0.62;
    g.add(waterMesh);

    restParts.push(
      { geo: new THREE.CylinderGeometry(0.85, 1.15, 1.4, 10), color: '#f7efe1', pos: [0, 1.3, 0] },
      { geo: new THREE.CylinderGeometry(1.55, 0.9, 0.38, 12), color: '#4dd0e1', pos: [0, 2.05, 0] }
    );
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
      restParts.push(
        { geo: new THREE.CylinderGeometry(0.18, 0.22, 1.1, 7), color: '#ff7b72', pos: [Math.cos(a) * 3.4, 1.15, Math.sin(a) * 3.4] },
        { geo: new THREE.SphereGeometry(0.24, 8, 6), color: '#ffe066', pos: [Math.cos(a) * 3.4, 1.85, Math.sin(a) * 3.4] }
      );
    }
    animPivot = [0, 2.95, 0];
    animSpeed = 0.8;
    animParts.push(
      { geo: new THREE.TorusGeometry(0.88, 0.27, 8, 14, Math.PI * 1.15), color: '#2aa8df', rot: [0, 0, Math.PI * 0.08] },
      { geo: new THREE.ConeGeometry(0.18, 0.48, 8), color: '#2aa8df', pos: [0.84, 0.14, 0], rot: [0, 0, -Math.PI * 0.62] },
      { geo: new THREE.ConeGeometry(0.14, 0.44, 7), color: '#2aa8df', pos: [0, 1.02, 0], rot: [0, 0, 0.35] },
      { geo: new THREE.BoxGeometry(0.12, 0.66, 0.44), color: '#2aa8df', pos: [-0.92, -0.25, 0], rot: [0, 0, 0.4] }
    );
    const jetParts = [];
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      jetParts.push({ geo: new THREE.TorusGeometry(1.15, 0.065, 5, 12, Math.PI), color: '#9ef7ff', pos: [Math.cos(a) * 1.15, 2.15, Math.sin(a) * 1.15], rot: [0, -a, 0] });
    }
    jetsMesh = new THREE.Mesh(mergeColoredGeometries(jetParts), shared.jetMat);
  } else if (zoneDef.id === 'slide') {
    baseParts.push({ geo: new THREE.CylinderGeometry(3.3, 3.6, 0.58, 16), color: '#ffe4b5', pos: [0, 0.29, 0] });
    waterMesh = new THREE.Mesh(new THREE.CylinderGeometry(3.02, 3.02, 0.14, 16), shared.waterMat);
    waterMesh.position.y = 0.56;
    g.add(waterMesh);
    for (const [px, pz] of [[-1.6, -1.8], [0.2, -1.8], [-1.6, -0.2], [0.2, -0.2]]) {
      restParts.push({ geo: new THREE.CylinderGeometry(0.18, 0.2, 3.6, 7), color: '#ffe4b5', pos: [px, 1.8, pz] });
    }
    restParts.push(
      { geo: new THREE.BoxGeometry(2.3, 0.24, 2.2), color: '#ffcf40', pos: [-0.7, 3.55, -1.0] },
      { geo: new THREE.ConeGeometry(1.85, 1.1, 6), color: '#ff6e4a', pos: [-0.7, 4.95, -1.0] },
      { geo: new THREE.TorusGeometry(2.15, 0.42, 8, 16, Math.PI * 0.82), color: '#ff6e4a', pos: [0.55, 2.05, -0.2], rot: [Math.PI * 0.34, Math.PI * 0.18, 0] }
    );
    animPivot = [-0.7, 5.75, -1.0];
    animSpeed = 1.6;
    animParts.push({ geo: new THREE.OctahedronGeometry(0.45, 0), color: '#ffcf40' });
    jetsMesh = new THREE.Mesh(mergeColoredGeometries([
      { geo: new THREE.TorusGeometry(1.1, 0.08, 6, 14), color: '#bef9ff', rot: [Math.PI / 2, 0, 0] }
    ]), shared.jetMat);
    jetsMesh.position.set(1.2, 0.66, 1.0);
  } else if (zoneDef.id === 'cafe') {
    baseParts.push(
      { geo: new THREE.CylinderGeometry(3.6, 3.85, 0.46, 12), color: '#d89b60', pos: [0, 0.23, 0] },
      { geo: new THREE.BoxGeometry(3.6, 1.15, 1.6), color: '#fff2dc', pos: [0, 1.02, -0.8] }
    );
    for (const sx of [-1.6, 1.6]) {
      restParts.push({ geo: new THREE.CylinderGeometry(0.12, 0.12, 2.8, 7), color: '#b5743c', pos: [sx, 1.8, -1.4] });
    }
    for (let i = 0; i < 6; i++) {
      restParts.push({ geo: new THREE.BoxGeometry(0.65, 0.16, 2.3), color: i % 2 === 0 ? '#ff6b6b' : '#fff8e7', pos: [-1.62 + i * 0.65, 3.25, -0.6], rot: [0.22, 0, 0] });
    }
    // Two sunny cafe umbrellas + tables on the pier deck.
    for (const [ux, uz, ucol] of [[-2.1, 1.5, '#29b6f6'], [2.1, 1.5, '#ffca28']]) {
      restParts.push(
        { geo: new THREE.CylinderGeometry(0.08, 0.08, 2.2, 6), color: '#fff8e7', pos: [ux, 1.5, uz] },
        { geo: new THREE.CylinderGeometry(0.65, 0.65, 0.12, 10), color: '#fff2dc', pos: [ux, 1.05, uz] },
        { geo: new THREE.ConeGeometry(1.25, 0.55, 8), color: ucol, pos: [ux, 2.7, uz] }
      );
    }
    animPivot = [0, 4.15, -0.6];
    animSpeed = 1.4;
    animParts.push(
      { geo: new THREE.ConeGeometry(0.45, 0.95, 8), color: '#f3b758', pos: [0, -0.25, 0], rot: [Math.PI, 0, 0] },
      { geo: new THREE.SphereGeometry(0.48, 9, 8), color: '#ff8ab5', pos: [0, 0.35, 0] },
      { geo: new THREE.SphereGeometry(0.16, 7, 6), color: '#ff4252', pos: [0, 0.82, 0] }
    );
  } else if (zoneDef.id === 'ferris') {
    baseParts.push(
      { geo: new THREE.CylinderGeometry(3.6, 3.9, 0.5, 14), color: '#f5e2cb', pos: [0, 0.25, 0] }
    );
    for (const sz of [-0.95, 0.95]) {
      for (const sx of [-1, 1]) {
        restParts.push({ geo: new THREE.CylinderGeometry(0.16, 0.22, 5.2, 7), color: '#ff7b72', pos: [sx * 1.15, 2.65, sz], rot: [0, 0, sx * 0.34] });
      }
    }
    restParts.push({ geo: new THREE.CylinderGeometry(0.32, 0.32, 2.4, 8), color: '#ffd54f', pos: [0, 4.85, 0], rot: [Math.PI / 2, 0, 0] });
    animPivot = [0, 4.85, 0];
    animAxis = 'z';
    animSpeed = 0.55;
    animParts.push({ geo: new THREE.TorusGeometry(2.85, 0.14, 7, 20), color: '#fff7e6' });
    const cabCols = ['#ff6b6b', '#ffd54f', '#4dd0e1', '#7dffb3', '#ff80ab', '#ab47bc', '#ff9f43', '#29b6f6'];
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      animParts.push(
        { geo: new THREE.CylinderGeometry(0.06, 0.06, 2.85, 5), color: '#fff7e6', pos: [Math.cos(a) * 1.4, Math.sin(a) * 1.4, 0], rot: [0, 0, a - Math.PI / 2] },
        { geo: new THREE.BoxGeometry(0.68, 0.64, 0.72), color: cabCols[i], pos: [Math.cos(a) * 2.95, Math.sin(a) * 2.95, 0] }
      );
    }
  } else if (zoneDef.id === 'aquarium') {
    baseParts.push(
      { geo: new THREE.CylinderGeometry(3.4, 3.7, 0.85, 16), color: '#e8f4f8', pos: [0, 0.425, 0] },
      { geo: new THREE.TorusGeometry(3.38, 0.2, 8, 20), color: '#00bcd4', pos: [0, 0.85, 0], rot: [Math.PI / 2, 0, 0] }
    );
    restParts.push(
      { geo: new THREE.CylinderGeometry(0.45, 0.75, 1.7, 8), color: '#ff7b72', pos: [-0.9, 1.65, -0.4] },
      { geo: new THREE.CylinderGeometry(0.35, 0.6, 1.4, 8), color: '#ffca28', pos: [0.95, 1.5, 0.35] },
      { geo: new THREE.SphereGeometry(0.55, 8, 6), color: '#ab47bc', pos: [0, 1.2, 0.8], scale: [1.3, 0.7, 1.1] }
    );
    waterMesh = new THREE.Mesh(new THREE.SphereGeometry(3.05, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.52), shared.glassMat);
    waterMesh.position.y = 0.85;
    g.add(waterMesh);
    animPivot = [0, 2.15, 0];
    animSpeed = 1.15;
    const fishCols = ['#ff7043', '#ffeb3b', '#ff80ab', '#7dffb3', '#29b6f6'];
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      const r = 1.65 + (i % 2) * 0.35;
      animParts.push({
        geo: new THREE.ConeGeometry(0.22, 0.62, 6),
        color: fishCols[i],
        pos: [Math.cos(a) * r, (i % 3 - 1) * 0.32, Math.sin(a) * r],
        rot: [Math.PI / 2, 0, -a]
      });
    }
  } else if (zoneDef.id === 'carousel') {
    baseParts.push(
      { geo: new THREE.CylinderGeometry(3.5, 3.8, 0.55, 16), color: '#fff3e0', pos: [0, 0.275, 0] },
      { geo: new THREE.TorusGeometry(3.5, 0.16, 7, 20), color: '#ffd54f', pos: [0, 0.56, 0], rot: [Math.PI / 2, 0, 0] }
    );
    restParts.push(
      { geo: new THREE.CylinderGeometry(0.45, 0.55, 3.6, 10), color: '#ffd54f', pos: [0, 2.3, 0] },
      { geo: new THREE.ConeGeometry(3.75, 1.6, 12), color: '#ab47bc', pos: [0, 4.7, 0] },
      { geo: new THREE.TorusGeometry(3.55, 0.22, 7, 16), color: '#ff80ab', pos: [0, 3.92, 0], rot: [Math.PI / 2, 0, 0] },
      { geo: new THREE.SphereGeometry(0.42, 8, 6), color: '#ffd54f', pos: [0, 5.65, 0] }
    );
    animPivot = [0, 1.55, 0];
    animSpeed = 1.05;
    const ponyCols = ['#ffffff', '#ffd54f', '#80deea', '#ffab91', '#f48fb1', '#b9f6ca'];
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const r = 2.35;
      animParts.push(
        { geo: new THREE.CylinderGeometry(0.06, 0.06, 3.1, 5), color: '#ffd54f', pos: [Math.cos(a) * r, 0.85, Math.sin(a) * r] },
        { geo: new THREE.BoxGeometry(0.42, 0.52, 0.88), color: ponyCols[i], pos: [Math.cos(a) * r, (i % 2) * 0.28, Math.sin(a) * r], rot: [0, -a, 0] }
      );
    }
  } else if (zoneDef.id === 'spa') {
    baseParts.push({ geo: new THREE.CylinderGeometry(3.5, 3.9, 0.62, 12), color: '#7c8b99', pos: [0, 0.31, 0] });
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      baseParts.push({ geo: new THREE.DodecahedronGeometry(0.62, 0), color: i % 2 === 0 ? '#697886' : '#8596a6', pos: [Math.cos(a) * 3.35, 0.65, Math.sin(a) * 3.35], scale: [1.1, 0.72, 1.0] });
    }
    waterMesh = new THREE.Mesh(new THREE.CylinderGeometry(3.08, 3.08, 0.16, 16), shared.waterMat);
    waterMesh.position.y = 0.58;
    g.add(waterMesh);
    for (let i = 0; i < 5; i++) {
      const a = Math.PI * 0.85 + (i / 4) * Math.PI * 0.7;
      restParts.push({ geo: new THREE.CylinderGeometry(0.16, 0.18, 2.5, 7), color: '#6ec45e', pos: [Math.cos(a) * 3.55, 1.3, Math.sin(a) * 3.55] });
    }
    restParts.push(
      { geo: new THREE.BoxGeometry(2.6, 0.28, 1.3), color: '#d98a4b', pos: [0, 2.75, -2.6] },
      { geo: new THREE.SphereGeometry(0.32, 8, 6), color: '#ffca28', pos: [-1.1, 0.68, 0.8] },
      { geo: new THREE.SphereGeometry(0.28, 8, 6), color: '#ffca28', pos: [1.2, 0.68, -0.5] }
    );
    animPivot = [0, 2.25, -2.6];
    animSpeed = 0.9;
    jetsMesh = new THREE.Mesh(mergeColoredGeometries([
      { geo: new THREE.TorusGeometry(1.1, 0.12, 6, 14), color: '#ffffff', pos: [0, 1.4, 0], rot: [Math.PI / 2, 0, 0] },
      { geo: new THREE.TorusGeometry(1.6, 0.10, 6, 14), color: '#e6fcff', pos: [0, 2.2, 0], rot: [Math.PI / 2, 0, 0] }
    ]), shared.jetMat);
    animParts.push({ geo: new THREE.SphereGeometry(0.34, 8, 6), color: '#ffe066', pos: [0, 0, 0] });
  } else {
    // Starlight Lighthouse (Zone 8 iconic finale!).
    baseParts.push({ geo: new THREE.CylinderGeometry(3.4, 4.0, 0.78, 12), color: '#90a4ae', pos: [0, 0.39, 0] });
    const bands = [
      [1.75, 2.05, 1.2, '#ffffff', 1.35],
      [1.48, 1.75, 1.2, '#ff5252', 2.55],
      [1.24, 1.48, 1.2, '#ffffff', 3.75],
      [1.02, 1.24, 1.2, '#ff5252', 4.95]
    ];
    for (const [rt, rb, h, col, py] of bands) {
      restParts.push({ geo: new THREE.CylinderGeometry(rt, rb, h, 12), color: col, pos: [0, py, 0] });
    }
    restParts.push(
      { geo: new THREE.CylinderGeometry(1.38, 1.38, 0.24, 12), color: '#263238', pos: [0, 5.65, 0] },
      { geo: new THREE.CylinderGeometry(0.82, 0.82, 0.95, 10), color: '#fff59d', pos: [0, 6.2, 0] },
      { geo: new THREE.ConeGeometry(1.18, 0.95, 10), color: '#ff5252', pos: [0, 7.12, 0] }
    );
    animPivot = [0, 6.2, 0];
    animSpeed = 1.25;
    animParts.push({ geo: new THREE.OctahedronGeometry(0.42, 0), color: '#ffe66d', pos: [0, 1.55, 0] });
    jetsMesh = new THREE.Mesh(mergeColoredGeometries([
      { geo: new THREE.ConeGeometry(1.35, 6.5, 10), color: '#fff59d', pos: [3.2, 6.2, 0], rot: [0, 0, Math.PI / 2] },
      { geo: new THREE.ConeGeometry(1.35, 6.5, 10), color: '#fff59d', pos: [-3.2, 6.2, 0], rot: [0, 0, -Math.PI / 2] }
    ]), shared.jetMat);
  }

  const baseMesh = new THREE.Mesh(mergeColoredGeometries(baseParts), shared.worldMat);
  baseMesh.receiveShadow = true;
  baseMesh.castShadow = true;
  g.add(baseMesh);

  const restoredGroup = new THREE.Group();
  const restMesh = new THREE.Mesh(mergeColoredGeometries(restParts), shared.worldMat);
  restMesh.castShadow = true;
  restMesh.receiveShadow = true;
  restoredGroup.add(restMesh);

  const animPart = new THREE.Group();
  animPart.position.set(animPivot[0], animPivot[1], animPivot[2]);
  if (animParts.length) {
    const aMesh = new THREE.Mesh(mergeColoredGeometries(animParts), shared.worldMat);
    aMesh.castShadow = true;
    animPart.add(aMesh);
  }
  restoredGroup.add(animPart);

  if (jetsMesh) {
    jetsMesh.visible = false;
    restoredGroup.add(jetsMesh);
  }

  restoredGroup.scale.setScalar(0.78);
  g.add(restoredGroup);

  return { group: g, restoredGroup, animPart, animAxis, animSpeed, jets: jetsMesh, water: waterMesh };
}

/** Builds the wooden Upgrade Kiosk in just 2 draw calls (1 merged static stall + 1 spinning gold crystal). */
function buildKiosk(shared) {
  const g = new THREE.Group();
  g.position.set(KIOSK_POS[0], 0, KIOSK_POS[2]);
  g.rotation.y = 0.52;

  const parts = [
    { geo: new THREE.BoxGeometry(2.6, 1.15, 1.4), color: '#c98b4e', pos: [0, 0.575, 0] },
    { geo: new THREE.CylinderGeometry(0.1, 0.1, 2.5, 7), color: '#c98b4e', pos: [-1.1, 1.25, -0.5] },
    { geo: new THREE.CylinderGeometry(0.1, 0.1, 2.5, 7), color: '#c98b4e', pos: [1.1, 1.25, -0.5] }
  ];
  for (let i = 0; i < 5; i++) {
    parts.push({
      geo: new THREE.BoxGeometry(0.56, 0.14, 1.8),
      color: i % 2 === 0 ? '#ff6b6b' : '#fff8e7',
      pos: [-1.12 + i * 0.56, 2.52, 0.05],
      rot: [0.22, 0, 0]
    });
  }
  const stall = new THREE.Mesh(mergeColoredGeometries(parts), shared.worldMat);
  stall.castShadow = true;
  stall.receiveShadow = true;
  g.add(stall);

  const sign = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.45, 0),
    new THREE.MeshStandardMaterial({ color: 0xffd54f, emissive: 0xd48b00, emissiveIntensity: 0.25, roughness: 0.25, metalness: 0.45 })
  );
  sign.position.set(0, 3.25, 0.1);
  g.add(sign);

  return { group: g, sign };
}

export class IslandWorld {
  constructor(scene, cfg) {
    this.scene = scene;
    this.cfg = cfg;
    this.dummy = new THREE.Object3D();
    this.tmpCol = new THREE.Color();
    this.time = 0;
    this.deferredBuilt = false;

    // Shared materials across attractions, pets, water, and mud (minimizes WebGL shader switches & draw calls).
    this.shared = {
      worldMat: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.46, metalness: 0.04 }),
      petMat: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.56 }),
      mudVertMat: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.90 }),
      basicVertMat: new THREE.MeshBasicMaterial({ vertexColors: true }),
      waterMat: new THREE.MeshStandardMaterial({ color: 0x26d4f7, emissive: 0x0a6c8a, emissiveIntensity: 0.35, roughness: 0.16, metalness: 0.12, transparent: true, opacity: 0.94 }),
      glassMat: new THREE.MeshStandardMaterial({ color: 0x62e8ff, emissive: 0x0a6c8a, emissiveIntensity: 0.22, roughness: 0.12, transparent: true, opacity: 0.42 }),
      jetMat: new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.72 })
    };

    // Sky & atmospheric horizon depth (bright sunlit tropical sky without harsh white glare).
    scene.background = new THREE.Color(0x79d8ff);
    scene.fog = new THREE.Fog(0x9ae4ff, 44, 115);

    const hemi = new THREE.HemisphereLight(0xe5f8ff, 0xf7d294, 1.18);
    scene.add(hemi);
    this.sun = new THREE.DirectionalLight(0xfff5dc, 2.2);
    this.sun.position.set(14, 24, 16);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(512, 512);
    this.sun.shadow.camera.near = 2;
    this.sun.shadow.camera.far = 70;
    const d = 22;
    this.sun.shadow.camera.left = -d;
    this.sun.shadow.camera.right = d;
    this.sun.shadow.camera.top = d;
    this.sun.shadow.camera.bottom = -d;
    this.sun.shadow.bias = -0.0008;
    scene.add(this.sun);
    scene.add(this.sun.target);

    this.buildTerrain();
    this.kiosk = buildKiosk(this.shared);
    scene.add(this.kiosk.group);

    this.zones = {};
    this.pets = [];
    this.petsById = {};
    this.mudPatches = [];
    this.goldenPatches = [];
    this.visitorPet = null;
    this.padStates = {};

    // Allocate mud patch metadata for ALL 8 zones + Golden Storm/Daily golden slots upfront (1 InstancedMesh total!).
    for (const zDef of ZONES) {
      this.padStates[zDef.id] = { progress: 0, visible: true, ready: false };
      this.createMudRing(zDef);
    }
    this.createGoldenMudSlots();

    // Build Biome 1 immediately before frame 1; defer Biomes 2-3 until after frame 1 renders for fast boot.
    for (const zDef of ZONES) {
      if (!zDef.deferred) this.instantiateZone(zDef);
    }

    this.buildMudInstancedMesh();
    this.buildPadsInstancedMesh();
    this.buildHero();
    this.buildHelperBot();
    this.buildTrail();
  }

  instantiateZone(zDef) {
    if (this.zones[zDef.id]) return;
    const builtObj = buildAttraction(zDef, this.shared);
    this.scene.add(builtObj.group);
    const zonePets = [];
    for (const pDef of zDef.pets) {
      const pet = buildPet(pDef, zDef.id, this.shared);
      this.scene.add(pet.root);
      this.pets.push(pet);
      this.petsById[pet.id] = pet;
      zonePets.push(pet);
    }
    this.zones[zDef.id] = { def: zDef, ...builtObj, pets: zonePets, buildAnim: 0, built: false };
  }

  /** Deferred construction of Biomes 2 & 3 attractions + pets right after frame 1 renders (zero boot penalty). */
  buildDeferredZones(state) {
    if (this.deferredBuilt) return;
    this.deferredBuilt = true;
    for (const zDef of ZONES) {
      if (zDef.deferred) this.instantiateZone(zDef);
    }
    if (state) this.syncState(state);
  }

  /** Spawns or refreshes today's welcomed Daily Rare Visitor beside Sunny Plaza. */
  ensureDailyVisitor(visitorDef) {
    if (!visitorDef) return;
    if (this.visitorPet && this.visitorPet.id === visitorDef.id) return;
    if (this.visitorPet) {
      this.visitorPet.root.traverse((o) => { if (o.geometry) o.geometry.dispose(); });
      this.scene.remove(this.visitorPet.root);
      this.visitorPet = null;
    }
    const pet = buildPet({ ...visitorDef, pos: [GOLDEN_SPOT[0], 0, GOLDEN_SPOT[2]], hero: false }, 'daily', this.shared);
    pet.rescued = true;
    pet.clean = 1;
    pet.mudGroup.visible = false;
    pet.celebrateTimer = 3.0;
    this.scene.add(pet.root);
    this.visitorPet = pet;
  }

  buildTerrain() {
    // Expansive tropical turquoise ocean plane.
    const oceanGeo = new THREE.PlaneGeometry(240, 240);
    oceanGeo.rotateX(-Math.PI / 2);
    const oceanMat = new THREE.MeshStandardMaterial({ color: 0x22c4e3, roughness: 0.22, metalness: 0.12 });
    this.ocean = new THREE.Mesh(oceanGeo, oceanMat);
    this.ocean.position.y = this.cfg.world.waterY;
    this.scene.add(this.ocean);

    // Pulsing turquoise shore foam ring around the 42u island.
    const foamGeo = new THREE.RingGeometry(40.5, 43.8, 44);
    foamGeo.rotateX(-Math.PI / 2);
    this.shoreFoam = new THREE.Mesh(
      foamGeo,
      new THREE.MeshBasicMaterial({ color: 0xd6fcff, transparent: true, opacity: 0.72 })
    );
    this.shoreFoam.position.y = this.cfg.world.waterY + 0.06;
    this.scene.add(this.shoreFoam);

    // Warm sandy coastal island base.
    const sandMat = new THREE.MeshStandardMaterial({ color: 0xf7db9e, roughness: 0.82 });
    const sand = new THREE.Mesh(new THREE.CylinderGeometry(40.4, 43.2, 1.3, 36), sandMat);
    sand.position.y = -0.65;
    sand.receiveShadow = true;
    this.scene.add(sand);

    // Organic wildflower meadow kept cleanly inside sandy shoreline (radius 35.2 + offset 3.5 <= 38.7 < 40.4).
    const grassTex = makeMeadowTex();
    grassTex.repeat.set(10, 10);
    const lawn = new THREE.Mesh(
      new THREE.CylinderGeometry(35.0, 35.8, 0.22, 32),
      new THREE.MeshStandardMaterial({ map: grassTex, roughness: 0.80 })
    );
    lawn.position.set(0, -0.10, -3.5);
    lawn.receiveShadow = true;
    this.scene.add(lawn);

    // Distinct Coral Park (pastel reef green-teal) and Lantern Ridge (warm sunlit terrace) biome zones.
    for (const b of BIOMES) {
      if (b.id === 'sunny_cove') continue;
      const bDisk = new THREE.Mesh(
        new THREE.CylinderGeometry(b.groundRad * 0.72, b.groundRad * 0.78, 0.12, 24),
        new THREE.MeshStandardMaterial({ color: b.color, roughness: 0.82 })
      );
      bDisk.position.set(b.groundPos[0], -0.045, b.groundPos[2]);
      bDisk.receiveShadow = true;
      this.scene.add(bDisk);
    }

    // Scenic cobblestone circular plaza + Sunny Cove promenade merged as 2 flat meshes.
    const plazaTex = makePlazaTex();
    plazaTex.repeat.set(6, 2.2);
    const plazaMat = new THREE.MeshStandardMaterial({ map: plazaTex, roughness: 0.58 });
    const walkway = new THREE.Mesh(new THREE.BoxGeometry(26, 0.1, 8.6), plazaMat);
    walkway.position.set(3.5, 0.015, -0.6);
    walkway.receiveShadow = true;
    this.scene.add(walkway);

    // Scenic ring boardwalk raised cleanly above lawn (y=0.01) and biome discs (y=0.015), below plaza (y=0.065).
    const ringGeo = new THREE.RingGeometry(15.5, 22.8, 36);
    ringGeo.rotateX(-Math.PI / 2);
    const ringPath = new THREE.Mesh(ringGeo, new THREE.MeshStandardMaterial({ color: 0xebd7b2, roughness: 0.68 }));
    ringPath.position.set(0, 0.032, -7.2);
    ringPath.receiveShadow = true;
    this.scene.add(ringPath);

    // Instanced coastal palms across all 3 biomes (3 draw calls total!).
    const palmSpots = [
      [-12.5, -10.5, 1.15, 0.4], [-6.2, -13.5, 1.0, 1.7], [4.5, -13.8, 1.1, 2.8],
      [18.2, -9.5, 1.15, 4.1], [29.5, -2.5, 1.1, 5.2], [-14.2, 2.8, 1.0, 0.9],
      [30.5, 11.2, 1.15, 1.2], [31.0, -18.5, 1.2, 3.3], [14.5, -31.0, 1.1, 0.7],
      [-2.5, -32.2, 1.15, 2.1], [-22.5, -27.5, 1.1, 4.6], [-32.0, -16.0, 1.2, 1.9],
      [-32.5, 2.0, 1.05, 5.5], [-28.0, 16.5, 1.15, 0.3], [9.0, 13.5, 1.05, 3.8],
      [-9.5, 13.8, 1.1, 2.4]
    ];
    const trunkMesh = new THREE.InstancedMesh(
      new THREE.CylinderGeometry(0.18, 0.28, 4.4, 7),
      new THREE.MeshStandardMaterial({ color: 0xb2733d, roughness: 0.78 }),
      palmSpots.length
    );
    trunkMesh.castShadow = true;
    const frondMesh = new THREE.InstancedMesh(
      new THREE.BoxGeometry(0.48, 0.09, 2.35),
      new THREE.MeshStandardMaterial({ color: 0x45c460, roughness: 0.48 }),
      palmSpots.length * 6
    );
    const cocoMesh = new THREE.InstancedMesh(
      new THREE.SphereGeometry(0.2, 7, 6),
      new THREE.MeshStandardMaterial({ color: 0x734420, roughness: 0.65 }),
      palmSpots.length * 3
    );
    let fi = 0, ci = 0;
    for (let i = 0; i < palmSpots.length; i++) {
      const [px, pz, sc, rt] = palmSpots[i];
      this.dummy.position.set(px, 2.1 * sc, pz);
      this.dummy.rotation.set(0.08, rt, -0.14);
      this.dummy.scale.setScalar(sc);
      this.dummy.updateMatrix();
      trunkMesh.setMatrixAt(i, this.dummy.matrix);
      const topX = px + Math.cos(rt) * 0.35 * sc;
      const topY = 4.25 * sc;
      const topZ = pz - Math.sin(rt) * 0.35 * sc;
      for (let f = 0; f < 6; f++) {
        const a = rt + (f / 6) * Math.PI * 2;
        this.dummy.position.set(topX + Math.cos(a) * 1.05 * sc, topY + 0.1 * sc, topZ + Math.sin(a) * 1.05 * sc);
        this.dummy.rotation.set(0.32, -a + Math.PI / 2, 0);
        this.dummy.scale.setScalar(sc);
        this.dummy.updateMatrix();
        frondMesh.setMatrixAt(fi++, this.dummy.matrix);
      }
      for (let c = 0; c < 3; c++) {
        const a = rt + (c / 3) * Math.PI * 2;
        this.dummy.position.set(topX + Math.cos(a) * 0.25 * sc, topY - 0.18 * sc, topZ + Math.sin(a) * 0.25 * sc);
        this.dummy.rotation.set(0, 0, 0);
        this.dummy.scale.setScalar(sc);
        this.dummy.updateMatrix();
        cocoMesh.setMatrixAt(ci++, this.dummy.matrix);
      }
    }
    this.scene.add(trunkMesh, frondMesh, cocoMesh);

    // Instanced colorful island flower bushes & coastal stones (2 draw calls total across 3 biomes!).
    const bushSpots = [
      [-6.8, 5.2, 0.85, 0x4cc95b], [-4.2, 6.4, 0.72, 0xff82a9], [4.6, 6.2, 0.88, 0x4cc95b],
      [8.2, 5.6, 0.72, 0xffd54f], [-13.4, -4.4, 1.05, 0x3db550], [6.4, -10.4, 0.95, 0x4cc95b],
      [15.8, 4.2, 0.92, 0xff82a9], [-12.2, 7.6, 0.85, 0x4cc95b], [1.2, 7.8, 0.78, 0xffd54f],
      [27.5, -7.5, 0.95, 0xff82a9], [14.5, -24.5, 0.9, 0x26c6da], [-2.5, -26.8, 0.92, 0xffd54f],
      [-20.5, -21.2, 0.95, 0xff82a9], [-28.5, -3.5, 0.92, 0x4cc95b], [-13.5, 11.5, 0.88, 0xffd54f],
      [14.2, 10.5, 0.86, 0xff82a9]
    ];
    const bushMesh = new THREE.InstancedMesh(
      new THREE.DodecahedronGeometry(0.68, 1),
      new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.68 }),
      bushSpots.length
    );
    bushSpots.forEach(([bx, bz, bs, col], i) => {
      this.dummy.position.set(bx, bs * 0.44, bz);
      this.dummy.rotation.set(0, i * 1.1, 0);
      this.dummy.scale.set(bs * 1.25, bs * 0.82, bs * 1.15);
      this.dummy.updateMatrix();
      bushMesh.setMatrixAt(i, this.dummy.matrix);
      bushMesh.setColorAt(i, this.tmpCol.setHex(col));
    });
    if (bushMesh.instanceColor) bushMesh.instanceColor.needsUpdate = true;
    this.scene.add(bushMesh);

    const rockSpots = [
      [-11, -6.5, 1.1], [17.5, -2.5, 1.15], [6.2, -12.5, 0.9], [-9.2, 8.5, 1.0],
      [28.5, -10.5, 1.3], [14.0, -29.5, 1.2], [-18.5, -25.5, 1.25], [-30.0, -2.0, 1.2]
    ];
    const rockMesh = new THREE.InstancedMesh(
      new THREE.DodecahedronGeometry(1, 0),
      new THREE.MeshStandardMaterial({ color: 0xa2b3c2, roughness: 0.82 }),
      rockSpots.length
    );
    rockSpots.forEach(([rx, rz, rs], i) => {
      this.dummy.position.set(rx, rs * 0.28, rz);
      this.dummy.rotation.set(0, i * 0.9, 0);
      this.dummy.scale.set(rs * 1.2, rs * 0.72, rs);
      this.dummy.updateMatrix();
      rockMesh.setMatrixAt(i, this.dummy.matrix);
    });
    this.scene.add(rockMesh);
  }

  createMudRing(zDef) {
    const [cx, , cz] = zDef.center;
    const mudPalette = [0x744b28, 0x623e20, 0x585c2a, 0x6d4524];
    for (let i = 0; i < zDef.patchCount; i++) {
      const split = Math.ceil(zDef.patchCount * 0.52);
      const ring = i < split ? 0 : 1;
      const countInRing = ring === 0 ? split : zDef.patchCount - split;
      const localIdx = ring === 0 ? i : i - split;
      const a = (localIdx / countInRing) * Math.PI * 2 + (ring * 0.35);
      const rad = ring === 0 ? 3.55 : 4.65;
      this.mudPatches.push({
        idx: this.mudPatches.length,
        zoneId: zDef.id,
        isGolden: false,
        x: cx + Math.cos(a) * rad,
        y: ring === 0 ? 0.42 : 0.14,
        z: cz + Math.sin(a) * rad,
        hp: 1.0,
        cleaned: false,
        rot: a * 1.7,
        baseScale: ring === 0 ? 0.92 : 0.84,
        hex: mudPalette[i % mudPalette.length]
      });
    }
  }

  /** Pre-allocates 18 golden 5x-coin mud slots (used for Daily Golden Mud and repeatable Golden Storm waves). */
  createGoldenMudSlots() {
    for (let i = 0; i < GOLDEN_STORM_PATCHES; i++) {
      const a = (i / GOLDEN_STORM_PATCHES) * Math.PI * 2;
      const r = i < 3 ? (1.2 + i * 0.45) : (5.8 + (i % 3) * 2.1);
      const cx = i < 3 ? GOLDEN_SPOT[0] : 0;
      const cz = i < 3 ? GOLDEN_SPOT[2] : -4.6;
      const patch = {
        idx: this.mudPatches.length,
        zoneId: 'golden',
        isGolden: true,
        x: cx + Math.cos(a) * r,
        y: 0.20,
        z: cz + Math.sin(a) * r,
        hp: 0,
        cleaned: true,
        rot: a * 1.3,
        baseScale: 0.96,
        hex: 0xffd54f
      };
      this.mudPatches.push(patch);
      this.goldenPatches.push(patch);
    }
  }

  /** Activates `count` gleaming 5x-coin golden mud patches (3 for daily bonus or 18 for Golden Storm wave). */
  spawnGoldenMud(count = 3, center = GOLDEN_SPOT) {
    let activated = 0;
    for (let i = 0; i < this.goldenPatches.length && activated < count; i++) {
      const p = this.goldenPatches[i];
      const a = (i / Math.max(1, count)) * Math.PI * 2 + 0.3;
      const r = count <= 4 ? (1.35 + (i % 2) * 0.65) : (5.4 + (i % 3) * 2.2);
      p.x = center[0] + Math.cos(a) * r;
      p.z = center[2] + Math.sin(a) * r;
      p.hp = 1.0;
      p.cleaned = false;
      activated++;
    }
    this.syncMudInstances();
    return activated;
  }

  buildMudInstancedMesh() {
    // Organic lumpy vertex-displaced mud & golden-mud clusters (1 draw call for the whole island!).
    const geo = new THREE.IcosahedronGeometry(0.64, 1);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const vx = pos.getX(i), vy = pos.getY(i), vz = pos.getZ(i);
      const lump = 0.82 + 0.28 * Math.sin(vx * 5.2 + vz * 4.1) * Math.cos(vy * 4.5 + vx * 3.0);
      pos.setXYZ(i, vx * 1.18 * lump, vy * 0.48 * lump, vz * 1.12 * lump);
    }
    geo.computeVertexNormals();
    const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.78, metalness: 0.14 });
    this.mudMesh = new THREE.InstancedMesh(geo, mat, this.mudPatches.length);
    this.mudMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.mudMesh.receiveShadow = true;
    for (const p of this.mudPatches) {
      this.mudMesh.setColorAt(p.idx, this.tmpCol.setHex(p.hex));
    }
    if (this.mudMesh.instanceColor) this.mudMesh.instanceColor.needsUpdate = true;
    this.scene.add(this.mudMesh);
    this.syncMudInstances();
  }

  syncMudInstances() {
    for (const p of this.mudPatches) {
      if (p.cleaned || p.hp <= 0.02) {
        this.dummy.position.set(p.x, -40, p.z);
        this.dummy.scale.setScalar(0.001);
      } else {
        const s = p.baseScale * (0.35 + 0.65 * p.hp);
        this.dummy.position.set(p.x, p.y, p.z);
        this.dummy.rotation.set(0, p.rot, 0);
        this.dummy.scale.set(s, s * (0.6 + 0.4 * p.hp), s);
      }
      this.dummy.updateMatrix();
      this.mudMesh.setMatrixAt(p.idx, this.dummy.matrix);
    }
    this.mudMesh.instanceMatrix.needsUpdate = true;
  }

  /** All 8 golden Build Pads share just 3 InstancedMeshes (saves 21 draw calls!). */
  buildPadsInstancedMesh() {
    const n = ZONES.length;
    this.padBaseMesh = new THREE.InstancedMesh(
      new THREE.CylinderGeometry(1.45, 1.55, 0.12, 6),
      new THREE.MeshStandardMaterial({ color: 0xffd54f, emissive: 0xd98a00, emissiveIntensity: 0.35, roughness: 0.3 }),
      n
    );
    const ringGeo = new THREE.RingGeometry(1.52, 1.88, 20);
    ringGeo.rotateX(-Math.PI / 2);
    this.padRingMesh = new THREE.InstancedMesh(
      ringGeo,
      new THREE.MeshBasicMaterial({ color: 0xfff59d, transparent: true, opacity: 0.85, side: THREE.DoubleSide }),
      n
    );
    this.padFillMesh = new THREE.InstancedMesh(
      new THREE.CylinderGeometry(1.32, 1.32, 0.16, 16),
      new THREE.MeshStandardMaterial({ color: 0x4dd0e1, emissive: 0x00acc1, emissiveIntensity: 0.45, roughness: 0.25 }),
      n
    );
    this.scene.add(this.padBaseMesh, this.padRingMesh, this.padFillMesh);
  }

  buildHero() {
    this.hero = buildChibi({
      skin: '#ffd6ba',
      blush: '#ff8a8a',
      eyes: { color: '#3b2416', size: 1.08 },
      mouth: 'smile',
      hair: { style: 'short', color: '#4d2c1d' },
      top: { color: '#29b6f6', sleeve: 0.42 },
      bottom: { color: '#2a4d8f', length: 0.55 },
      shoes: '#ffca28',
      mitts: '#fff4d6',
      hat: { style: 'beanie', color: '#ffca28', cuff: '#ff7043', pom: '#fff59d' },
      build: 'chibi'
    });
    this.hero.group.position.set(0, 0, 2.8);
    this.hero.group.rotation.y = Math.PI;
    this.scene.add(this.hero.group);

    // Merged 3D Hydro-Blaster backpack (1 draw call on spine3).
    const packMesh = new THREE.Mesh(mergeColoredGeometries([
      { geo: new THREE.CapsuleGeometry(0.16, 0.28, 5, 9), color: '#4dd0e1', pos: [0, 0.04, -0.24] },
      { geo: new THREE.CylinderGeometry(0.11, 0.13, 0.09, 8), color: '#ffca28', pos: [0, 0.27, -0.24] }
    ]), this.shared.worldMat);
    attach(this.hero, 'spine3', packMesh);

    // Merged 3D hydro-nozzle attached to handR (1 draw call, scales visually with Nozzle upgrade!).
    const nozzleGroup = new THREE.Group();
    const nozzleMesh = new THREE.Mesh(mergeColoredGeometries([
      { geo: new THREE.CylinderGeometry(0.065, 0.085, 0.48, 8), color: '#ff7043', pos: [0, -0.02, 0.24], rot: [Math.PI / 2, 0, 0] },
      { geo: new THREE.CylinderGeometry(0.095, 0.065, 0.14, 8), color: '#ffd54f', pos: [0, -0.02, 0.50], rot: [Math.PI / 2, 0, 0] }
    ]), this.shared.worldMat);
    const tipAnchor = new THREE.Object3D();
    tipAnchor.position.set(0, -0.02, 0.56);
    nozzleGroup.add(nozzleMesh, tipAnchor);
    attach(this.hero, 'handR', nozzleGroup);
    this.nozzleGroup = nozzleGroup;
    this.nozzleTip = tipAnchor;

    this.heroX = 0;
    this.heroZ = 2.8;
    this.heroYaw = Math.PI;
    this.heroSpeed01 = 0;
    this.heroWave = 0;
  }

  buildHelperBot() {
    const g = new THREE.Group();
    const body = new THREE.Mesh(mergeColoredGeometries([
      { geo: new THREE.SphereGeometry(0.36, 10, 8), color: '#4dd0e1' },
      { geo: new THREE.TorusGeometry(0.37, 0.06, 6, 14), color: '#ffd54f', rot: [Math.PI / 2, 0, 0] },
      { geo: new THREE.SphereGeometry(0.22, 8, 6), color: '#1b3358', pos: [0, 0.04, 0.22] }
    ]), this.shared.worldMat);
    const rotor = new THREE.Mesh(
      new THREE.BoxGeometry(0.85, 0.06, 0.14),
      new THREE.MeshStandardMaterial({ color: 0xff7043, roughness: 0.35 })
    );
    rotor.position.y = 0.45;
    g.add(body, rotor);
    g.visible = false;
    this.scene.add(g);
    this.bot = { group: g, rotor, angle: 0, x: 0, z: 0 };
  }

  buildTrail() {
    // Glowing animated ground chevrons pointing FROM hero TO current goal (1 InstancedMesh = 1 draw call!).
    const shape = new THREE.Shape();
    shape.moveTo(0, 0.32);
    shape.lineTo(0.26, -0.18);
    shape.lineTo(0, -0.04);
    shape.lineTo(-0.26, -0.18);
    shape.closePath();
    const geo = new THREE.ShapeGeometry(shape);
    // +PI/2 maps shape +Y tip to +Z, matching rotation.y = Math.atan2(dx, dz) so chevrons point FROM hero TO goal.
    geo.rotateX(Math.PI / 2);
    const mat = new THREE.MeshBasicMaterial({ color: 0xffe566, transparent: true, opacity: 0.88, side: THREE.DoubleSide });
    this.trailMesh = new THREE.InstancedMesh(geo, mat, TRAIL_STEPS);
    this.trailMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.scene.add(this.trailMesh);
  }

  /** Lightweight visual sync for upgrade purchases only (never touches live mud patches or build animations). */
  syncUpgrades(state) {
    const nozzleLv = state.upgrades.nozzle || 1;
    this.nozzleGroup.scale.setScalar(1 + (nozzleLv - 1) * 0.14);
    this.bot.group.visible = (state.upgrades.helper || 0) > 0;
  }

  syncState(state) {
    for (const zDef of ZONES) {
      const zs = state.zones[zDef.id];
      const zw = this.zones[zDef.id];
      const zonePatches = this.mudPatches.filter((p) => p.zoneId === zDef.id);
      for (let i = 0; i < zonePatches.length; i++) {
        zonePatches[i].cleaned = zs.built || i < zs.cleaned;
        zonePatches[i].hp = zonePatches[i].cleaned ? 0 : 1;
      }
      this.padStates[zDef.id].visible = !zs.built;
      if (zw) {
        for (const pet of zw.pets) {
          const ps = state.pets[pet.id] || { clean: 0, rescued: false };
          pet.rescued = Boolean(ps.rescued);
          pet.clean = pet.rescued ? 1 : (ps.clean || 0);
          pet.mudGroup.visible = !pet.rescued;
          pet.mudGroup.scale.setScalar(Math.max(0.01, 1 - pet.clean));
        }
        zw.built = Boolean(zs.built);
        zw.buildAnim = zw.built ? 1 : 0;
        zw.restoredGroup.scale.setScalar(zw.built ? 1 : 0.78);
        if (zw.jets) zw.jets.visible = zw.built;
      }
    }
    this.syncUpgrades(state);
    if (Array.isArray(state.dailyVisitors) && state.dailyVisitors.length) {
      const lastId = state.dailyVisitors[state.dailyVisitors.length - 1];
      const vDef = DAILY_VISITORS.find((v) => v.id === lastId);
      if (vDef) this.ensureDailyVisitor(vDef);
    }
    this.syncMudInstances();
  }

  updateTrail(goalPos) {
    const dx = goalPos ? goalPos[0] - this.heroX : 0;
    const dz = goalPos ? goalPos[2] - this.heroZ : 0;
    const dist = goalPos ? Math.hypot(dx, dz) : 0;
    const show = Boolean(goalPos && dist >= 2.2);
    const yaw = show ? Math.atan2(dx, dz) : 0;
    const flow = (this.time * 1.45) % 1;
    for (let i = 0; i < TRAIL_STEPS; i++) {
      const frac = (i + flow) / TRAIL_STEPS;
      const d = 1.15 + frac * Math.min(dist - 1.6, 11.0);
      if (!show || d >= dist - 0.8) {
        this.dummy.position.set(0, -40, 0);
        this.dummy.scale.setScalar(0.001);
      } else {
        this.dummy.position.set(this.heroX + (dx / dist) * d, 0.11, this.heroZ + (dz / dist) * d);
        this.dummy.rotation.set(0, yaw, 0);
        this.dummy.scale.setScalar(0.72 + Math.sin(frac * Math.PI) * 0.45);
      }
      this.dummy.updateMatrix();
      this.trailMesh.setMatrixAt(i, this.dummy.matrix);
    }
    this.trailMesh.instanceMatrix.needsUpdate = true;
  }

  nozzleWorldPos() {
    const v = new THREE.Vector3(0, 0, 0.08);
    this.nozzleTip.getWorldPosition(v);
    return v;
  }

  step(dt, state, spraying) {
    this.time += dt;
    this.hero.group.position.set(this.heroX, 0, this.heroZ);
    this.hero.group.rotation.y = this.heroYaw;
    animateChibi(this.hero, this.time, dt, {
      walk: this.heroSpeed01,
      wave: this.heroWave,
      look: spraying ? 0.18 * Math.sin(this.time * 6) : 0
    });
    if (this.heroWave > 0) this.heroWave = Math.max(0, this.heroWave - dt * 1.1);

    // Keep shadow frustum centered around the hero as the player explores all 3 biomes.
    this.sun.position.set(this.heroX + 14, 24, this.heroZ + 16);
    this.sun.target.position.set(this.heroX, 0, this.heroZ);

    this.shoreFoam.scale.setScalar(1 + Math.sin(this.time * 1.8) * 0.015);
    this.kiosk.sign.rotation.y = this.time * 1.8;
    this.kiosk.sign.position.y = 3.25 + Math.sin(this.time * 2.6) * 0.14;

    // Animate zones, distance-cull far zones, and update instanced Build Pads.
    for (let zi = 0; zi < ZONES.length; zi++) {
      const zDef = ZONES[zi];
      const zw = this.zones[zDef.id];
      const ps = this.padStates[zDef.id];
      const distToHero = Math.hypot(zDef.center[0] - this.heroX, zDef.center[2] - this.heroZ);

      if (zw) {
        zw.group.visible = distToHero < 44;
        if (zw.built && zw.buildAnim < 1) {
          zw.buildAnim = Math.min(1, zw.buildAnim + dt * 2.2);
          const s = 0.78 + 0.22 * zw.buildAnim + Math.sin(zw.buildAnim * Math.PI) * 0.14;
          zw.restoredGroup.scale.setScalar(s);
          if (zw.buildAnim >= 1) zw.restoredGroup.scale.setScalar(1);
        }
        if (zw.built && zw.group.visible) {
          if (zw.animAxis === 'z') zw.animPart.rotation.z += dt * zw.animSpeed;
          else zw.animPart.rotation.y += dt * zw.animSpeed;
          if (zw.jets) {
            if (zDef.id === 'slide') {
              zw.jets.scale.setScalar(0.92 + Math.sin(this.time * 6) * 0.12);
            } else {
              zw.jets.rotation.y = this.time * (zDef.id === 'lighthouse' ? 1.3 : 0.8);
              if (zDef.id === 'fountain') zw.jets.scale.y = 0.92 + Math.sin(this.time * 8) * 0.12;
            }
          }
        }
      }

      if (ps.visible) {
        const ready = state.zones[zDef.id].cleaned >= state.zones[zDef.id].total;
        ps.ready = ready;
        this.dummy.position.set(zDef.padPos[0], 0.06, zDef.padPos[2]);
        this.dummy.rotation.set(0, 0, 0);
        this.dummy.scale.setScalar(1);
        this.dummy.updateMatrix();
        this.padBaseMesh.setMatrixAt(zi, this.dummy.matrix);

        const rScale = ready ? (1 + Math.sin(this.time * 5) * 0.1) : 0.78;
        this.dummy.position.set(zDef.padPos[0], 0.13, zDef.padPos[2]);
        this.dummy.scale.setScalar(rScale);
        this.dummy.updateMatrix();
        this.padRingMesh.setMatrixAt(zi, this.dummy.matrix);

        const fScale = Math.max(0.01, ps.progress);
        this.dummy.position.set(zDef.padPos[0], 0.08, zDef.padPos[2]);
        this.dummy.scale.set(fScale, 1, fScale);
        this.dummy.updateMatrix();
        this.padFillMesh.setMatrixAt(zi, this.dummy.matrix);
      } else {
        this.dummy.position.set(0, -40, 0);
        this.dummy.scale.setScalar(0.001);
        this.dummy.updateMatrix();
        this.padBaseMesh.setMatrixAt(zi, this.dummy.matrix);
        this.padRingMesh.setMatrixAt(zi, this.dummy.matrix);
        this.padFillMesh.setMatrixAt(zi, this.dummy.matrix);
      }
    }
    this.padBaseMesh.instanceMatrix.needsUpdate = true;
    this.padRingMesh.instanceMatrix.needsUpdate = true;
    this.padFillMesh.instanceMatrix.needsUpdate = true;

    // Animate all visible nearby pets + Daily Rare Visitor with solid base & hero separation (zero clipping!).
    const allAnimatedPets = this.visitorPet ? [...this.pets, this.visitorPet] : this.pets;
    for (const pet of allAnimatedPets) {
      const dist = Math.hypot(pet.x - this.heroX, pet.z - this.heroZ);
      pet.root.visible = dist < 30;
      if (!pet.root.visible) continue;

      pet.blinkTimer -= dt;
      if (pet.blinkTimer <= 0) pet.blinkTimer = 2.4 + Math.random() * 2.2;
      pet.eyesMesh.scale.y = pet.blinkTimer < 0.12 ? 0.15 : 1;

      if (!pet.rescued) {
        pet.bodyGroup.position.x = Math.sin(this.time * 28 + pet.phase) * 0.03;
        pet.bodyGroup.position.y = Math.abs(Math.sin(this.time * 3.5 + pet.phase)) * 0.05;
        pet.head.rotation.y = Math.sin(this.time * 2.2 + pet.phase) * 0.25;
        pet.tailPivot.rotation.y = Math.sin(this.time * 4 + pet.phase) * 0.1;
      } else {
        pet.bodyGroup.position.x = 0;
        const hopSpeed = pet.celebrateTimer > 0 ? 12 : 4.2;
        const hopH = pet.celebrateTimer > 0 ? 0.42 : 0.16;
        if (pet.celebrateTimer > 0) pet.celebrateTimer = Math.max(0, pet.celebrateTimer - dt);
        pet.bodyGroup.position.y = Math.abs(Math.sin(this.time * hopSpeed + pet.phase)) * hopH;
        pet.tailPivot.rotation.y = Math.sin(this.time * 14 + pet.phase) * 0.52;
        const orbit = this.time * 0.55 + pet.phase;
        let tx = pet.homeX + Math.cos(orbit) * 0.52;
        let tz = pet.homeZ + Math.sin(orbit) * 0.48;
        // Keep rescued pets cleanly outside their attraction base and away from clipping into the hero.
        const zOwner = ZONES.find((z) => z.id === pet.zoneId);
        if (zOwner) {
          const adx = tx - zOwner.center[0];
          const adz = tz - zOwner.center[2];
          const ad = Math.hypot(adx, adz) || 0.01;
          if (ad < 4.55) {
            tx = zOwner.center[0] + (adx / ad) * 4.55;
            tz = zOwner.center[2] + (adz / ad) * 4.55;
          }
        }
        const hdx = tx - this.heroX;
        const hdz = tz - this.heroZ;
        const hd = Math.hypot(hdx, hdz) || 0.01;
        if (hd < 1.15) {
          tx = this.heroX + (hdx / hd) * 1.15;
          tz = this.heroZ + (hdz / hd) * 1.15;
        }
        pet.x += (tx - pet.x) * Math.min(1, dt * 3.5);
        pet.z += (tz - pet.z) * Math.min(1, dt * 3.5);
        pet.root.position.set(pet.x, 0, pet.z);
        pet.root.rotation.y = Math.atan2(this.heroX - pet.x, this.heroZ - pet.z);
      }
    }

    // Animate Helper Bot orbiting smoothly beside the hero once unlocked.
    if (this.bot.group.visible) {
      this.bot.angle += dt * 1.8;
      this.bot.rotor.rotation.y += dt * 16;
      const tx = this.heroX + Math.cos(this.bot.angle) * 2.2;
      const tz = this.heroZ + Math.sin(this.bot.angle) * 2.2;
      this.bot.x += (tx - this.bot.x) * Math.min(1, dt * 6);
      this.bot.z += (tz - this.bot.z) * Math.min(1, dt * 6);
      this.bot.group.position.set(this.bot.x, 1.55 + Math.sin(this.time * 4.5) * 0.16, this.bot.z);
    }
  }
}
