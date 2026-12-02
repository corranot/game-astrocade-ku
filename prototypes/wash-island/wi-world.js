// PROTOTYPE - NOT FOR PRODUCTION
// Authored procedural 3D Sunny Cove Island, multi-part Dolphin Fountain, Bubble Splash Slide, pets, hero blaster,
// InstancedMesh mud clusters, helper bot, and hero-to-goal chevron trail. THREE is read only inside functions.

import { KIOSK_POS, ZONES } from './wi-config.js';
import { animateChibi, attach, buildChibi } from './wi-chibi.js';

const TRAIL_STEPS = 8;

/** Builds a sunlit organic meadow canvas texture with soft tufts and tiny wildflowers (no rigid grid). */
function makeMeadowTex() {
  const cv = document.createElement('canvas');
  cv.width = 256;
  cv.height = 256;
  const g = cv.getContext('2d');
  g.fillStyle = '#6fd16a';
  g.fillRect(0, 0, 256, 256);
  let seed = 1337;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  for (let i = 0; i < 95; i++) {
    g.fillStyle = i % 2 === 0 ? 'rgba(132,228,112,0.45)' : 'rgba(72,176,84,0.35)';
    g.beginPath();
    g.ellipse(rnd() * 256, rnd() * 256, 8 + rnd() * 18, 5 + rnd() * 12, rnd() * Math.PI, 0, Math.PI * 2);
    g.fill();
  }
  const petals = ['#fff394', '#ff9ec4', '#ffffff', '#8ce8ff'];
  for (let i = 0; i < 28; i++) {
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

/** Builds a sculpted multi-part 3D cute pet (pup or otter) with blinking eyes, wagging tail, and detachable mud coat. */
function buildPet(zoneDef) {
  const root = new THREE.Group();
  root.position.set(zoneDef.petPos[0], 0, zoneDef.petPos[2]);

  const bodyMat = new THREE.MeshStandardMaterial({ color: zoneDef.petColor, roughness: 0.58 });
  const accentMat = new THREE.MeshStandardMaterial({ color: zoneDef.petAccent, roughness: 0.55 });
  const collarMat = new THREE.MeshStandardMaterial({ color: zoneDef.petCollar, roughness: 0.4 });
  const eyeMat = new THREE.MeshStandardMaterial({ color: 0x26160c, roughness: 0.15 });
  const shineMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const mudMat = new THREE.MeshStandardMaterial({ color: 0x55361d, roughness: 0.92 });

  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  // Rounded torso + warm belly patch.
  const torso = new THREE.Mesh(new THREE.SphereGeometry(0.46, 14, 12), bodyMat);
  torso.scale.set(0.95, 0.85, 1.25);
  torso.position.set(0, 0.52, 0);
  torso.castShadow = true;
  bodyGroup.add(torso);

  const belly = new THREE.Mesh(new THREE.SphereGeometry(0.36, 12, 10), accentMat);
  belly.scale.set(0.85, 0.72, 1.05);
  belly.position.set(0, 0.46, 0.14);
  bodyGroup.add(belly);

  // Four cute rounded paws.
  const pawGeo = new THREE.SphereGeometry(0.14, 10, 8);
  const paws = [[-0.24, 0.14, 0.30], [0.24, 0.14, 0.30], [-0.25, 0.14, -0.28], [0.25, 0.14, -0.28]];
  for (const [px, py, pz] of paws) {
    const paw = new THREE.Mesh(pawGeo, accentMat);
    paw.scale.set(1, 0.75, 1.2);
    paw.position.set(px, py, pz);
    bodyGroup.add(paw);
  }

  // Collar with shiny gold tag.
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.31, 0.06, 8, 16), collarMat);
  collar.rotation.x = Math.PI / 2;
  collar.position.set(0, 0.74, 0.25);
  bodyGroup.add(collar);

  // Head pivot so the pet actively looks toward the hero and nods.
  const head = new THREE.Group();
  head.position.set(0, 0.94, 0.36);
  bodyGroup.add(head);

  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.39, 14, 12), bodyMat);
  skull.scale.set(1.04, 0.96, 1.02);
  skull.castShadow = true;
  head.add(skull);

  const snout = new THREE.Mesh(new THREE.SphereGeometry(0.19, 10, 8), accentMat);
  snout.scale.set(1.1, 0.8, 1.0);
  snout.position.set(0, -0.07, 0.31);
  head.add(snout);

  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.068, 8, 6), eyeMat);
  nose.position.set(0, -0.01, 0.47);
  head.add(nose);

  // Expressive eyes + white specular highlight dots.
  const eyes = [];
  for (const s of [-1, 1]) {
    const eg = new THREE.Group();
    eg.position.set(s * 0.16, 0.08, 0.32);
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.065, 10, 8), eyeMat);
    const glint = new THREE.Mesh(new THREE.SphereGeometry(0.022, 6, 6), shineMat);
    glint.position.set(0.02, 0.025, 0.052);
    eg.add(pupil, glint);
    head.add(eg);
    eyes.push(eg);
  }

  // Species ears: floppy puppy ears vs cute round otter ears.
  const ears = [];
  for (const s of [-1, 1]) {
    const ear = new THREE.Mesh(
      zoneDef.petKind === 'pup' ? new THREE.CapsuleGeometry(0.11, 0.24, 6, 8) : new THREE.SphereGeometry(0.13, 10, 8),
      bodyMat
    );
    if (zoneDef.petKind === 'pup') {
      ear.position.set(s * 0.36, 0.06, 0.04);
      ear.rotation.z = s * 0.36;
    } else {
      ear.position.set(s * 0.30, 0.27, -0.04);
    }
    head.add(ear);
    ears.push(ear);
  }

  // Wagging tail.
  const tailPivot = new THREE.Group();
  tailPivot.position.set(0, 0.56, -0.52);
  const tail = new THREE.Mesh(
    zoneDef.petKind === 'pup' ? new THREE.CapsuleGeometry(0.08, 0.28, 6, 8) : new THREE.ConeGeometry(0.14, 0.62, 10),
    bodyMat
  );
  tail.rotation.x = zoneDef.petKind === 'pup' ? -0.65 : -1.15;
  tail.position.set(0, 0.12, -0.18);
  tailPivot.add(tail);
  bodyGroup.add(tailPivot);

  // Muddy blobs clinging to the pet before rescue (shrink cleanly as player sprays!).
  const mudGroup = new THREE.Group();
  const mudSpots = [
    [0, 0.64, 0.12, 0.44],
    [0.24, 0.56, -0.08, 0.32],
    [-0.25, 0.52, -0.05, 0.30],
    [0.04, 1.08, 0.22, 0.30],
    [-0.18, 0.96, 0.36, 0.24],
    [0, 0.55, -0.35, 0.28]
  ];
  for (const [mx, my, mz, mr] of mudSpots) {
    const blob = new THREE.Mesh(new THREE.DodecahedronGeometry(mr, 1), mudMat);
    blob.position.set(mx, my, mz);
    blob.scale.set(1.1, 0.78, 1.0);
    mudGroup.add(blob);
  }
  bodyGroup.add(mudGroup);

  return {
    id: zoneDef.petId,
    zoneId: zoneDef.id,
    root,
    bodyGroup,
    head,
    eyes,
    ears,
    tailPivot,
    mudGroup,
    homeX: zoneDef.petPos[0],
    homeZ: zoneDef.petPos[2],
    x: zoneDef.petPos[0],
    z: zoneDef.petPos[2],
    clean: 0,
    rescued: false,
    celebrateTimer: 0,
    blinkTimer: 1.5 + Math.random() * 2
  };
}

/** Builds Zone 1: detailed multi-part Dolphin Fountain (dirty stone -> gleaming fountain with animated water arcs). */
function buildFountain(zoneDef) {
  const g = new THREE.Group();
  g.position.set(zoneDef.center[0], 0, zoneDef.center[2]);

  const stoneClean = new THREE.MeshStandardMaterial({ color: 0xf7efe1, roughness: 0.42 });
  const rimMat = new THREE.MeshStandardMaterial({ color: 0x4dd0e1, roughness: 0.32 });
  const poolMat = new THREE.MeshStandardMaterial({ color: 0x26d4f7, emissive: 0x0a6c8a, emissiveIntensity: 0.35, roughness: 0.16, metalness: 0.12, transparent: true, opacity: 0.94 });
  const dolphinMat = new THREE.MeshStandardMaterial({ color: 0x2aa8df, roughness: 0.28, metalness: 0.1 });
  const coralMat = new THREE.MeshStandardMaterial({ color: 0xff7b72, roughness: 0.48 });

  // Outer octagonal fountain basin.
  const base = new THREE.Mesh(new THREE.CylinderGeometry(3.45, 3.75, 0.65, 16), stoneClean);
  base.position.y = 0.325;
  base.receiveShadow = true;
  base.castShadow = true;
  g.add(base);

  const rim = new THREE.Mesh(new THREE.TorusGeometry(3.42, 0.24, 10, 24), rimMat);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.68;
  g.add(rim);

  const water = new THREE.Mesh(new THREE.CylinderGeometry(3.18, 3.18, 0.16, 20), poolMat);
  water.position.y = 0.62;
  g.add(water);

  // Restored showcase centerpiece (pops up smoothly on Build!).
  const restoredGroup = new THREE.Group();
  restoredGroup.position.y = 0.6;
  g.add(restoredGroup);

  const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 1.15, 1.4, 12), stoneClean);
  pedestal.position.y = 0.7;
  pedestal.castShadow = true;
  restoredGroup.add(pedestal);

  const upperBowl = new THREE.Mesh(new THREE.CylinderGeometry(1.55, 0.9, 0.38, 14), rimMat);
  upperBowl.position.y = 1.45;
  restoredGroup.add(upperBowl);

  // Sculpted arching dolphin jumping above the upper bowl.
  const dolphin = new THREE.Group();
  dolphin.position.set(0, 2.35, 0);
  const dArc = new THREE.Mesh(new THREE.TorusGeometry(0.88, 0.28, 12, 18, Math.PI * 1.15), dolphinMat);
  dArc.rotation.z = Math.PI * 0.08;
  dArc.castShadow = true;
  dolphin.add(dArc);
  const beak = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.52, 10), dolphinMat);
  beak.position.set(0.92, -0.18, 0);
  beak.rotation.z = -Math.PI * 0.42;
  dolphin.add(beak);
  const fin = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.45, 8), dolphinMat);
  fin.position.set(0, 1.05, 0);
  fin.rotation.z = 0.35;
  dolphin.add(fin);
  const fluke = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.68, 0.46), dolphinMat);
  fluke.position.set(-0.92, -0.25, 0);
  fluke.rotation.z = 0.4;
  dolphin.add(fluke);
  restoredGroup.add(dolphin);

  // Four corner lanterns / coral posts.
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.24, 1.1, 8), coralMat);
    post.position.set(Math.cos(a) * 3.4, 0.55, Math.sin(a) * 3.4);
    const orb = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 8), new THREE.MeshStandardMaterial({ color: 0xffe066, emissive: 0xffb300, emissiveIntensity: 0.45 }));
    orb.position.set(Math.cos(a) * 3.4, 1.25, Math.sin(a) * 3.4);
    restoredGroup.add(post, orb);
  }

  // Live animated arching water jets visible once restored.
  const jets = new THREE.Group();
  const jetMat = new THREE.MeshBasicMaterial({ color: 0x9ef7ff, transparent: true, opacity: 0.72 });
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const arc = new THREE.Mesh(new THREE.TorusGeometry(1.15, 0.065, 6, 14, Math.PI), jetMat);
    arc.position.set(Math.cos(a) * 1.15, 1.55, Math.sin(a) * 1.15);
    arc.rotation.y = -a;
    jets.add(arc);
  }
  restoredGroup.add(jets);

  // Start gently lowered at uniform scale (never squashed) until rebuilt.
  restoredGroup.scale.setScalar(0.78);
  jets.visible = false;

  return { group: g, restoredGroup, animPart: dolphin, jets, water };
}

/** Builds Zone 2: bright multi-tier Bubble Splash Slide + splash pool. */
function buildSlide(zoneDef) {
  const g = new THREE.Group();
  g.position.set(zoneDef.center[0], 0, zoneDef.center[2]);

  const deckMat = new THREE.MeshStandardMaterial({ color: 0xffe4b5, roughness: 0.55 });
  const coralMat = new THREE.MeshStandardMaterial({ color: 0xff6e4a, roughness: 0.36 });
  const yellowMat = new THREE.MeshStandardMaterial({ color: 0xffcf40, roughness: 0.34 });
  const poolMat = new THREE.MeshStandardMaterial({ color: 0x26d4f7, emissive: 0x0a6c8a, emissiveIntensity: 0.35, roughness: 0.16, transparent: true, opacity: 0.94 });

  const pool = new THREE.Mesh(new THREE.CylinderGeometry(3.3, 3.6, 0.58, 16), deckMat);
  pool.position.y = 0.29;
  pool.receiveShadow = true;
  g.add(pool);

  const water = new THREE.Mesh(new THREE.CylinderGeometry(3.02, 3.02, 0.14, 18), poolMat);
  water.position.y = 0.56;
  g.add(water);

  const restoredGroup = new THREE.Group();
  g.add(restoredGroup);

  // Slide tower pillars + sunny awning platform.
  for (const [px, pz] of [[-1.6, -1.8], [0.2, -1.8], [-1.6, -0.2], [0.2, -0.2]]) {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.2, 3.6, 8), deckMat);
    col.position.set(px, 1.8, pz);
    col.castShadow = true;
    restoredGroup.add(col);
  }
  const topDeck = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.24, 2.2), yellowMat);
  topDeck.position.set(-0.7, 3.55, -1.0);
  topDeck.castShadow = true;
  restoredGroup.add(topDeck);

  const roof = new THREE.Mesh(new THREE.ConeGeometry(1.85, 1.1, 6), coralMat);
  roof.position.set(-0.7, 4.95, -1.0);
  roof.castShadow = true;
  restoredGroup.add(roof);

  // Sweeping twin-color water slide chute down into the splash pool.
  const chute = new THREE.Mesh(new THREE.TorusGeometry(2.15, 0.42, 10, 20, Math.PI * 0.82), coralMat);
  chute.position.set(0.55, 2.05, -0.2);
  chute.rotation.x = Math.PI * 0.34;
  chute.rotation.y = Math.PI * 0.18;
  chute.castShadow = true;
  restoredGroup.add(chute);

  // Spinning star banner on roof.
  const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 0), yellowMat);
  star.position.set(-0.7, 5.75, -1.0);
  restoredGroup.add(star);

  const jets = new THREE.Group();
  const splashRing = new THREE.Mesh(
    new THREE.TorusGeometry(1.1, 0.08, 6, 16),
    new THREE.MeshBasicMaterial({ color: 0xbef9ff, transparent: true, opacity: 0.72 })
  );
  splashRing.rotation.x = Math.PI / 2;
  splashRing.position.set(1.2, 0.65, 1.0);
  jets.add(splashRing);
  restoredGroup.add(jets);

  restoredGroup.scale.setScalar(0.72);
  jets.visible = false;

  return { group: g, restoredGroup, animPart: star, jets, water };
}

/** Builds a wooden island Upgrade Kiosk with striped awning and spinning emblem. */
function buildKiosk() {
  const g = new THREE.Group();
  g.position.set(KIOSK_POS[0], 0, KIOSK_POS[2]);
  g.rotation.y = 0.52;

  const wood = new THREE.MeshStandardMaterial({ color: 0xc98b4e, roughness: 0.65 });
  const roofA = new THREE.MeshStandardMaterial({ color: 0xff6b6b, roughness: 0.45 });
  const roofB = new THREE.MeshStandardMaterial({ color: 0xfff8e7, roughness: 0.45 });
  const gold = new THREE.MeshStandardMaterial({ color: 0xffd54f, emissive: 0xd48b00, emissiveIntensity: 0.25, roughness: 0.25, metalness: 0.5 });

  const counter = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.15, 1.4), wood);
  counter.position.y = 0.575;
  counter.castShadow = true;
  counter.receiveShadow = true;
  g.add(counter);

  for (const sx of [-1.1, 1.1]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 2.5, 8), wood);
    post.position.set(sx, 1.25, -0.5);
    g.add(post);
  }
  for (let i = 0; i < 5; i++) {
    const slat = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.14, 1.8), i % 2 === 0 ? roofA : roofB);
    slat.position.set(-1.12 + i * 0.56, 2.52, 0.05);
    slat.rotation.x = 0.22;
    slat.castShadow = true;
    g.add(slat);
  }

  const sign = new THREE.Mesh(new THREE.OctahedronGeometry(0.45, 0), gold);
  sign.position.set(0, 3.25, 0.1);
  g.add(sign);

  return { group: g, sign };
}

/** Builds a glowing golden hexagonal Build Pad beside each attraction. */
function buildPadMesh(pos) {
  const g = new THREE.Group();
  g.position.set(pos[0], 0.05, pos[2]);

  const base = new THREE.Mesh(
    new THREE.CylinderGeometry(1.45, 1.55, 0.12, 6),
    new THREE.MeshStandardMaterial({ color: 0xffd54f, emissive: 0xd98a00, emissiveIntensity: 0.35, roughness: 0.3 })
  );
  g.add(base);

  const ring = new THREE.Mesh(
    new THREE.RingGeometry(1.52, 1.88, 24),
    new THREE.MeshBasicMaterial({ color: 0xfff59d, transparent: true, opacity: 0.85, side: THREE.DoubleSide })
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.09;
  g.add(ring);

  const fillRing = new THREE.Mesh(
    new THREE.CylinderGeometry(1.32, 1.32, 0.16, 20),
    new THREE.MeshStandardMaterial({ color: 0x4dd0e1, emissive: 0x00acc1, emissiveIntensity: 0.45, roughness: 0.25 })
  );
  fillRing.scale.set(0.01, 1, 0.01);
  fillRing.position.y = 0.06;
  g.add(fillRing);

  return { group: g, ring, fillRing, progress: 0 };
}

export class IslandWorld {
  constructor(scene, cfg) {
    this.scene = scene;
    this.cfg = cfg;
    this.dummy = new THREE.Object3D();
    this.tmpCol = new THREE.Color();
    this.time = 0;

    // Sky & atmospheric horizon depth (bright sunlit tropical sky without harsh white glare).
    scene.background = new THREE.Color(0x79d8ff);
    scene.fog = new THREE.Fog(0x9ae4ff, 34, 82);

    // Warm sunlit directional key + bright coastal sky/sand hemisphere fill.
    const hemi = new THREE.HemisphereLight(0xe5f8ff, 0xf7d294, 1.18);
    scene.add(hemi);
    this.sun = new THREE.DirectionalLight(0xfff5dc, 2.25);
    this.sun.position.set(14, 24, 16);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(512, 512);
    this.sun.shadow.camera.near = 2;
    this.sun.shadow.camera.far = 65;
    const d = 22;
    this.sun.shadow.camera.left = -d;
    this.sun.shadow.camera.right = d;
    this.sun.shadow.camera.top = d;
    this.sun.shadow.camera.bottom = -d;
    this.sun.shadow.bias = -0.0008;
    scene.add(this.sun);

    this.buildTerrain();
    this.kiosk = buildKiosk();
    scene.add(this.kiosk.group);

    // Build Zone 1 & Zone 2 attractions, pets, build pads, and InstancedMesh mud clusters.
    this.zones = {};
    this.pets = [];
    this.mudPatches = [];

    for (const zDef of ZONES) {
      const builtObj = zDef.id === 'fountain' ? buildFountain(zDef) : buildSlide(zDef);
      scene.add(builtObj.group);
      const pad = buildPadMesh(zDef.padPos);
      scene.add(pad.group);
      const pet = buildPet(zDef);
      scene.add(pet.root);
      this.pets.push(pet);
      this.zones[zDef.id] = { def: zDef, ...builtObj, pad, pet, buildAnim: 0, built: false };
      this.createMudRing(zDef);
    }

    this.buildMudInstancedMesh();
    this.buildHero();
    this.buildHelperBot();
    this.buildTrail();
  }

  buildTerrain() {
    // Expansive tropical turquoise ocean plane.
    const oceanGeo = new THREE.PlaneGeometry(180, 180);
    oceanGeo.rotateX(-Math.PI / 2);
    const oceanMat = new THREE.MeshStandardMaterial({ color: 0x22c4e3, roughness: 0.22, metalness: 0.12 });
    this.ocean = new THREE.Mesh(oceanGeo, oceanMat);
    this.ocean.position.y = this.cfg.world.waterY;
    this.scene.add(this.ocean);

    // Pulsing turquoise shore foam ring around the island.
    const foamGeo = new THREE.RingGeometry(24.2, 26.8, 40);
    foamGeo.rotateX(-Math.PI / 2);
    this.shoreFoam = new THREE.Mesh(
      foamGeo,
      new THREE.MeshBasicMaterial({ color: 0xd6fcff, transparent: true, opacity: 0.72 })
    );
    this.shoreFoam.position.y = this.cfg.world.waterY + 0.06;
    this.scene.add(this.shoreFoam);

    // Layered warm sandy island base + organic sunny wildflower meadow.
    const sandMat = new THREE.MeshStandardMaterial({ color: 0xf7db9e, roughness: 0.82 });
    const sand = new THREE.Mesh(new THREE.CylinderGeometry(24.2, 26.5, 1.3, 32), sandMat);
    sand.position.y = -0.65;
    sand.receiveShadow = true;
    this.scene.add(sand);

    const grassTex = makeMeadowTex();
    grassTex.repeat.set(6, 6);
    const grassMat = new THREE.MeshStandardMaterial({ map: grassTex, roughness: 0.80 });
    const lawn = new THREE.Mesh(new THREE.CylinderGeometry(19.6, 20.4, 0.22, 28), grassMat);
    lawn.position.set(3.2, -0.09, -2.5);
    lawn.receiveShadow = true;
    this.scene.add(lawn);

    // Sunlit cobblestone plaza connecting Fountain, Slide, and Kiosk.
    const plazaTex = makePlazaTex();
    plazaTex.repeat.set(5, 2.2);
    const plazaMat = new THREE.MeshStandardMaterial({ map: plazaTex, roughness: 0.58 });
    const walkway = new THREE.Mesh(new THREE.BoxGeometry(24, 0.1, 8.6), plazaMat);
    walkway.position.set(2.8, 0.01, -0.6);
    walkway.receiveShadow = true;
    this.scene.add(walkway);

    // Instanced coastal palms (3 draw calls total instead of 84!) framing the island.
    this.palms = [];
    const palmSpots = [
      [-12.5, -10.5, 1.15, 0.4], [-6.2, -13.5, 1.0, 1.7], [4.5, -14.2, 1.1, 2.8],
      [16.8, -12.0, 1.2, 4.1], [19.5, -2.5, 1.05, 5.2], [-14.2, 2.8, 1.0, 0.9]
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
      new THREE.SphereGeometry(0.2, 8, 6),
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

    // Instanced lush island flower bushes & warm shoreline stones (1 draw call each, enriches foreground!).
    const bushSpots = [
      [-6.8, 5.2, 0.85, 0x4cc95b], [-4.2, 6.4, 0.72, 0xff82a9], [4.6, 5.8, 0.88, 0x4cc95b],
      [7.4, 5.1, 0.70, 0xffd54f], [-10.8, -5.8, 1.05, 0x3db550], [6.4, -10.4, 0.95, 0x4cc95b],
      [15.8, 4.2, 0.92, 0xff82a9], [-9.4, 7.6, 0.85, 0x4cc95b], [1.2, 7.8, 0.78, 0xffd54f],
      [-1.8, 7.4, 0.68, 0x4cc95b]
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

    const rockSpots = [[-11, -6.5, 1.1], [16.5, 4.5, 1.25], [6.2, -11.5, 0.9], [-9.2, 8.5, 1.0]];
    const rockMesh = new THREE.InstancedMesh(
      new THREE.DodecahedronGeometry(1, 1),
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
      const ring = i < Math.ceil(zDef.patchCount * 0.55) ? 0 : 1;
      const countInRing = ring === 0 ? Math.ceil(zDef.patchCount * 0.55) : zDef.patchCount - Math.ceil(zDef.patchCount * 0.55);
      const localIdx = ring === 0 ? i : i - Math.ceil(zDef.patchCount * 0.55);
      const a = (localIdx / countInRing) * Math.PI * 2 + (ring * 0.35);
      const rad = ring === 0 ? 3.55 : 4.65;
      const px = cx + Math.cos(a) * rad;
      const pz = cz + Math.sin(a) * rad;
      const py = ring === 0 ? 0.42 : 0.14;
      this.mudPatches.push({
        idx: this.mudPatches.length,
        zoneId: zDef.id,
        x: px,
        y: py,
        z: pz,
        hp: 1.0,
        cleaned: false,
        rot: a * 1.7,
        baseScale: ring === 0 ? 0.92 : 0.84,
        hex: mudPalette[i % mudPalette.length]
      });
    }
  }

  buildMudInstancedMesh() {
    // Organic lumpy vertex-displaced mud & coastal moss splat (never flat discs!).
    const geo = new THREE.IcosahedronGeometry(0.64, 2);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const vx = pos.getX(i), vy = pos.getY(i), vz = pos.getZ(i);
      const lump = 0.82 + 0.28 * Math.sin(vx * 5.2 + vz * 4.1) * Math.cos(vy * 4.5 + vx * 3.0);
      pos.setXYZ(i, vx * 1.18 * lump, vy * 0.48 * lump, vz * 1.12 * lump);
    }
    geo.computeVertexNormals();
    const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.88, metalness: 0.04 });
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

  buildHero() {
    // Reuse the repository's 31-bone anatomical chibi skeleton with sunny caretaker outfit.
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

    // Multi-part 3D Hydro-Blaster backpack on chest bone.
    const pack = new THREE.Group();
    const tank = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.16, 0.28, 6, 10),
      new THREE.MeshStandardMaterial({ color: 0x4dd0e1, roughness: 0.22, metalness: 0.15, transparent: true, opacity: 0.9 })
    );
    tank.position.set(0, 0.04, -0.24);
    const cap = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.13, 0.09, 10),
      new THREE.MeshStandardMaterial({ color: 0xffca28, roughness: 0.3, metalness: 0.45 })
    );
    cap.position.set(0, 0.27, -0.24);
    pack.add(tank, cap);
    attach(this.hero, 'spine3', pack);

    // Ergonomic 3D water blaster nozzle attached to handR (scales visually with Nozzle upgrade!).
    const nozzleGroup = new THREE.Group();
    const body = new THREE.Mesh(
      new THREE.CylinderGeometry(0.065, 0.085, 0.48, 10),
      new THREE.MeshStandardMaterial({ color: 0xff7043, roughness: 0.32 })
    );
    body.rotation.x = Math.PI / 2;
    body.position.set(0, -0.02, 0.24);
    const tip = new THREE.Mesh(
      new THREE.CylinderGeometry(0.095, 0.065, 0.14, 10),
      new THREE.MeshStandardMaterial({ color: 0xffd54f, roughness: 0.25, metalness: 0.5 })
    );
    tip.rotation.x = Math.PI / 2;
    tip.position.set(0, -0.02, 0.50);
    nozzleGroup.add(body, tip);
    attach(this.hero, 'handR', nozzleGroup);
    this.nozzleGroup = nozzleGroup;
    this.nozzleTip = tip;

    this.heroX = 0;
    this.heroZ = 2.8;
    this.heroYaw = Math.PI;
    this.heroSpeed01 = 0;
    this.heroWave = 0;
  }

  buildHelperBot() {
    const g = new THREE.Group();
    const orb = new THREE.Mesh(
      new THREE.SphereGeometry(0.36, 14, 12),
      new THREE.MeshStandardMaterial({ color: 0x4dd0e1, roughness: 0.25, metalness: 0.25 })
    );
    const band = new THREE.Mesh(
      new THREE.TorusGeometry(0.37, 0.06, 8, 16),
      new THREE.MeshStandardMaterial({ color: 0xffd54f, roughness: 0.3, metalness: 0.4 })
    );
    band.rotation.x = Math.PI / 2;
    const visor = new THREE.Mesh(
      new THREE.SphereGeometry(0.22, 10, 8),
      new THREE.MeshStandardMaterial({ color: 0x1b3358, roughness: 0.15 })
    );
    visor.position.set(0, 0.04, 0.22);
    const rotor = new THREE.Mesh(
      new THREE.BoxGeometry(0.85, 0.06, 0.14),
      new THREE.MeshStandardMaterial({ color: 0xff7043, roughness: 0.35 })
    );
    rotor.position.y = 0.45;
    g.add(orb, band, visor, rotor);
    g.visible = false;
    this.scene.add(g);
    this.bot = { group: g, rotor, angle: 0, x: 0, z: 0 };
  }

  buildTrail() {
    // Glowing animated ground chevrons pointing FROM hero TO current goal (never pointing down from above goal).
    const shape = new THREE.Shape();
    shape.moveTo(0, 0.32);
    shape.lineTo(0.26, -0.18);
    shape.lineTo(0, -0.04);
    shape.lineTo(-0.26, -0.18);
    shape.closePath();
    const geo = new THREE.ShapeGeometry(shape);
    geo.rotateX(-Math.PI / 2);
    const mat = new THREE.MeshBasicMaterial({ color: 0xffe566, transparent: true, opacity: 0.86, side: THREE.DoubleSide });
    this.trail = [];
    for (let i = 0; i < TRAIL_STEPS; i++) {
      const m = new THREE.Mesh(geo, mat);
      m.position.y = 0.11;
      m.visible = false;
      this.scene.add(m);
      this.trail.push(m);
    }
  }

  syncState(state) {
    // Sync mud cleanup, pet rescue, and zone build states from loaded save.
    for (const zDef of ZONES) {
      const zs = state.zones[zDef.id];
      const zw = this.zones[zDef.id];
      const zonePatches = this.mudPatches.filter((p) => p.zoneId === zDef.id);
      for (let i = 0; i < zonePatches.length; i++) {
        zonePatches[i].cleaned = zs.built || i < zs.cleaned;
        zonePatches[i].hp = zonePatches[i].cleaned ? 0 : 1;
      }
      zw.pet.rescued = Boolean(zs.petRescued || zs.built);
      zw.pet.clean = zw.pet.rescued ? 1 : (zs.petCleaned || 0);
      zw.pet.mudGroup.visible = !zw.pet.rescued;
      zw.pet.mudGroup.scale.setScalar(Math.max(0.01, 1 - zw.pet.clean));
      zw.built = Boolean(zs.built);
      zw.buildAnim = zw.built ? 1 : 0;
      zw.restoredGroup.scale.setScalar(zw.built ? 1 : 0.78);
      zw.jets.visible = zw.built;
      zw.pad.group.visible = !zw.built;
    }
    const nozzleLv = state.upgrades.nozzle || 1;
    this.nozzleGroup.scale.setScalar(1 + (nozzleLv - 1) * 0.14);
    this.bot.group.visible = (state.upgrades.helper || 0) > 0;
    this.syncMudInstances();
  }

  updateTrail(goalPos) {
    if (!goalPos) {
      for (const m of this.trail) m.visible = false;
      return;
    }
    const dx = goalPos[0] - this.heroX;
    const dz = goalPos[2] - this.heroZ;
    const dist = Math.hypot(dx, dz);
    if (dist < 2.2) {
      for (const m of this.trail) m.visible = false;
      return;
    }
    const yaw = Math.atan2(dx, dz);
    const flow = (this.time * 1.45) % 1;
    for (let i = 0; i < TRAIL_STEPS; i++) {
      const frac = (i + flow) / TRAIL_STEPS;
      const d = 1.15 + frac * Math.min(dist - 1.6, 10.5);
      const m = this.trail[i];
      if (d >= dist - 0.8) { m.visible = false; continue; }
      m.visible = true;
      m.position.set(this.heroX + (dx / dist) * d, 0.11, this.heroZ + (dz / dist) * d);
      m.rotation.y = yaw;
      const s = 0.72 + Math.sin(frac * Math.PI) * 0.45;
      m.scale.setScalar(s);
    }
  }

  nozzleWorldPos() {
    const v = new THREE.Vector3(0, 0, 0.12);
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

    // Gently animate ocean shore foam and spinning kiosk sign.
    this.shoreFoam.scale.setScalar(1 + Math.sin(this.time * 1.8) * 0.018);
    this.kiosk.sign.rotation.y = this.time * 1.8;
    this.kiosk.sign.position.y = 3.25 + Math.sin(this.time * 2.6) * 0.14;

    // Animate zones (restored pop-in spring + live water jets + spinning ride topper).
    for (const zDef of ZONES) {
      const zw = this.zones[zDef.id];
      if (zw.built && zw.buildAnim < 1) {
        zw.buildAnim = Math.min(1, zw.buildAnim + dt * 2.2);
        const s = 0.78 + 0.22 * zw.buildAnim + Math.sin(zw.buildAnim * Math.PI) * 0.14;
        zw.restoredGroup.scale.setScalar(s);
        if (zw.buildAnim >= 1) zw.restoredGroup.scale.setScalar(1);
      }
      if (zw.built) {
        zw.animPart.rotation.y += dt * (zDef.id === 'fountain' ? 0.75 : 1.6);
        zw.jets.rotation.y = this.time * 0.8;
        zw.jets.scale.y = 0.92 + Math.sin(this.time * 8) * 0.12;
      }
      if (zw.pad.group.visible) {
        const ready = state.zones[zDef.id].cleaned >= state.zones[zDef.id].total;
        zw.pad.ring.scale.setScalar(ready ? 1 + Math.sin(this.time * 5) * 0.1 : 0.92);
        zw.pad.ring.material.opacity = ready ? 0.9 : 0.35;
        zw.pad.fillRing.scale.set(Math.max(0.01, zw.pad.progress), 1, Math.max(0.01, zw.pad.progress));
      }
    }

    // Animate pets: shivering/waving when muddy, actively hopping/wagging/looking at hero when rescued.
    for (const pet of this.pets) {
      pet.blinkTimer -= dt;
      if (pet.blinkTimer <= 0) pet.blinkTimer = 2.4 + Math.random() * 2.2;
      const blinkScale = pet.blinkTimer < 0.12 ? 0.15 : 1;
      for (const e of pet.eyes) e.scale.y = blinkScale;

      if (!pet.rescued) {
        // Shivering and subtly waving head to call for help.
        pet.bodyGroup.position.x = Math.sin(this.time * 28) * 0.03;
        pet.bodyGroup.position.y = Math.abs(Math.sin(this.time * 3.5)) * 0.05;
        pet.head.rotation.y = Math.sin(this.time * 2.2) * 0.25;
        pet.tailPivot.rotation.y = Math.sin(this.time * 4) * 0.1;
      } else {
        // Joyful active island resident: hops around its restored zone and turns to greet the hero.
        pet.bodyGroup.position.x = 0;
        const hopSpeed = pet.celebrateTimer > 0 ? 12 : 4.2;
        const hopH = pet.celebrateTimer > 0 ? 0.42 : 0.16;
        if (pet.celebrateTimer > 0) pet.celebrateTimer = Math.max(0, pet.celebrateTimer - dt);
        pet.bodyGroup.position.y = Math.abs(Math.sin(this.time * hopSpeed)) * hopH;
        pet.tailPivot.rotation.y = Math.sin(this.time * 14) * 0.52;
        const orbit = this.time * 0.55 + (pet.zoneId === 'fountain' ? 0 : 2.1);
        const tx = pet.homeX + Math.cos(orbit) * 1.1;
        const tz = pet.homeZ + Math.sin(orbit) * 0.9;
        pet.x += (tx - pet.x) * Math.min(1, dt * 3);
        pet.z += (tz - pet.z) * Math.min(1, dt * 3);
        pet.root.position.set(pet.x, 0, pet.z);
        const lookYaw = Math.atan2(this.heroX - pet.x, this.heroZ - pet.z);
        pet.root.rotation.y = lookYaw;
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
