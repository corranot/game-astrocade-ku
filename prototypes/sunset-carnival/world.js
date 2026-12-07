// The park shell: shared materials, light rig with derelict -> sunset -> night ambience, r=180 sky dome with clouds
// and sun shafts, grass and distant hills, the wooden deck, the four washable stone surfaces (DirtSurface), the Grand
// Ticket Arch (lathe pillars, truss header, lit sign, silk ribbon), the Master Power Tower (gauge, lever, insulator
// arcs), iron fence and lamps. Landmarks never touch THREE at import time.

import { Builder, M, sweep, roundBox, lathe, kitMaterial, KIT_MATS } from './staticMerge.js';
import { DirtGrid } from './dirtGrid.js';
import { DirtSurface } from './dirtSurface.js';
import { textCanvas } from './proceduralPBR.js';
import { LANDMARKS, DECK } from './parks.js';

export const PAL = {
  // signature look: a faded sepia postcard (derelict) that warms into a golden-hour tin-toy park: cobalt-teal sky over a
  // hot apricot horizon, coral haze, plum shade and a low raking western sun; night goes indigo-violet, never grey
  derelict: { top: '#4e73a0', hor: '#e8b38a', bot: '#7a5254', sun: '#ffd4a0', sunI: 1.65, hs: '#c8dce8', hg: '#705854', hI: 0.95, fog: '#d8b29a', fn: 38, ff: 122, exp: 0.92, tint: '#d2c6ba', grass: '#708d5a' },
  revived: { top: '#2a5f9e', hor: '#ff9f5e', bot: '#8c4a52', sun: '#ffc27e', sunI: 2.2, hs: '#9ed0e0', hg: '#8c4b5c', hI: 1.0, fog: '#f6b48e', fn: 42, ff: 145, exp: 1.0, tint: '#ffffff', grass: '#79b862' },
  night: { top: '#0b0a2e', hor: '#3d2468', bot: '#120a22', sun: '#9fb0ff', sunI: 0.75, hs: '#5a5cb0', hg: '#1f1236', hI: 0.8, fog: '#1c1440', fn: 38, ff: 140, exp: 1.12, tint: '#cfc4ea', grass: '#3a5a3c' },
};
export const SUN_DIR = [-0.82, 0.17, -0.55];

/** Shared material kit. Vertex colours carry part colours so whole landmarks merge into one draw per material. */
export function createMaterials(tex) {
  const T = THREE, env = tex.env;
  const m = {
    matte: new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, metalness: 0 }),
    metal: new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.3, metalness: 0.75, envMap: env, envMapIntensity: 0.9 }),
    gloss: new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.34, metalness: 0.05, envMap: env, envMapIntensity: 0.7 }),
    wood: new T.MeshStandardMaterial({ map: tex.wood, roughness: 0.82, vertexColors: true, emissive: 0xffa860, emissiveMap: tex.wood, emissiveIntensity: 0 }),
    stripe: new T.MeshStandardMaterial({ map: tex.stripe, roughness: 0.86, side: T.DoubleSide, vertexColors: true }),
    stone: new T.MeshStandardMaterial({ map: tex.cobble, roughness: 0.86, vertexColors: true }),
    glow: new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false }),
    glass: new T.MeshStandardMaterial({ color: 0xbfe6ff, roughness: 0.06, metalness: 0.1, transparent: true, opacity: 0.38, envMap: env, envMapIntensity: 1.2, depthWrite: false }),
    grass: new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, map: tex.grime }),
  };
  m.tinted = [m.matte, m.metal, m.gloss, m.wood, m.stripe, m.stone];
  return m;
}

function skyMaterial() {
  const T = THREE;
  return new T.ShaderMaterial({
    side: T.BackSide, depthWrite: false, fog: false,
    uniforms: { uTop: { value: new T.Color() }, uHor: { value: new T.Color() }, uBot: { value: new T.Color() }, uSun: { value: new T.Vector3(...SUN_DIR).normalize() }, uSunCol: { value: new T.Color('#ffd9a0') }, uNight: { value: 0 }, uTime: { value: 0 }, uCloud: { value: new T.Color('#ffe2c4') }, uRevive: { value: 0 } },
    vertexShader: 'varying vec3 vDir; void main(){ vDir = normalize(position); vec4 p = modelViewMatrix * vec4(position,1.0); gl_Position = projectionMatrix * p; gl_Position.z = gl_Position.w * 0.99999; }',
    fragmentShader: `uniform vec3 uTop,uHor,uBot,uSun,uSunCol,uCloud; uniform float uNight,uTime,uRevive; varying vec3 vDir;
float h21(vec2 p){ p = fract(p*vec2(123.34,456.21)); p += dot(p,p+45.32); return fract(p.x*p.y); }
float vn(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y); }
void main(){
  vec3 d = normalize(vDir); float h = d.y;
  vec3 c = mix(uHor, uTop, smoothstep(0.0, 0.6, h));
  c = mix(c, uBot, smoothstep(0.02, -0.2, h));
  float sd = max(dot(d, uSun), 0.0);
  float sd2 = sd * sd, sd4 = sd2 * sd2;
  c += uSunCol * (smoothstep(0.9965, 0.9994, sd) * 2.6 + sd4 * sd4 * sd4 * 0.45 + sd4 * 0.12) * (1.0 - uNight);
  if (h > 0.01) {
    vec2 q = d.xz / (h + 0.18) * 1.6 + vec2(uTime * 0.004, 0.0);
    float n = vn(q) * 0.65 + vn(q * 2.4) * 0.35;
    float cl = smoothstep(0.52, 0.8, n) * smoothstep(0.01, 0.09, h) * (1.0 - smoothstep(0.45, 0.9, h));
    vec3 cc = mix(uCloud, uSunCol * 1.1, sd2 * sd * 0.8);
    c = mix(c, cc * mix(1.0, 0.25, uNight), cl * mix(0.75, 0.45, uNight));
  }
  gl_FragColor = vec4(c, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`,
  });
}

/** One vertical gradient texture for sun shafts. */
function shaftTexture() {
  const c = document.createElement('canvas'); c.width = 32; c.height = 128; const g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 0, 128); gr.addColorStop(0, 'rgba(255,220,160,0)'); gr.addColorStop(0.4, 'rgba(255,214,150,0.55)'); gr.addColorStop(1, 'rgba(255,200,130,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 32, 128);
  const gx = g.createLinearGradient(0, 0, 32, 0); gx.addColorStop(0, 'rgba(0,0,0,1)'); gx.addColorStop(0.5, 'rgba(0,0,0,0)'); gx.addColorStop(1, 'rgba(0,0,0,1)');
  g.globalCompositeOperation = 'destination-out'; g.fillStyle = gx; g.fillRect(0, 0, 32, 128);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

/** The washable surfaces: plaza, carousel stage top, boarding plaza and Ferris promenade (6 cells per metre). */
export const WASH_DEFS = [
  { id: 'plaza', x0: -5, z0: 2.5, sx: 10, sz: 12.5, y: 0.09 }, // y above the deck slab top (0.068), or the deck hides the reveal
  { id: 'stage', x0: 1 - 4.6, z0: -2.5 - 4.6, sx: 9.2, sz: 9.2, y: 0.42, round: true },
  { id: 'board', x0: 8.6, z0: 2, sx: 3.6, sz: 7, y: 0.09 },
  { id: 'prom', x0: -16, z0: -3.4, sx: 9.5, sz: 3.6, y: 0.09 },
];

export class World {
  constructor(scene, mats, tex, cfg) {
    const T = THREE; this.scene = scene; this.mats = mats; this.tex = tex; this.cfg = cfg;
    this.group = new T.Group(); scene.add(this.group);
    this.time = 0; this.revive = 0; this.night = 0;
    this._lights(); this._sky(); this._ground(); this._deck(); this._wash(); this._arch(); this._tower(); this._fence();
    this.colliders = LANDMARKS.map((L) => {
      if (L.id === 'carousel') return { kind: 'circle', x: 1, z: -2.5, r: 4.55, id: L.id }; // round stage: no 2 m invisible corners
      if (L.id === 'archL') return { kind: 'circle', x: -4.6, z: 13.5, r: 0.78, id: L.id };
      if (L.id === 'archR') return { kind: 'circle', x: 4.6, z: 13.5, r: 0.78, id: L.id };
      if (L.id === 'power') return { kind: 'box', x0: -7.35, z0: 4.65, x1: -5.65, z1: 5.75, id: L.id };
      return { kind: 'box', x0: L.x0, z0: L.z0, x1: L.x1, z1: L.z1, id: L.id };
    });
    for (const l of this.lampPos) this.colliders.push({ kind: 'circle', x: l[0], z: l[1], r: 0.12 }); // slim poles: never snag shoulders on the plaza path
    this.bounds = { x0: DECK.x0 + 0.2, z0: DECK.z0 + 0.2, x1: DECK.x1 - 0.2, z1: DECK.z1 - 0.2 };
    this.setAmbience(0, 0);
  }

  _lights() {
    const T = THREE;
    this.sun = new T.DirectionalLight(0xffffff, 2); this.sun.position.set(-28, 12, -19); this.sun.target.position.set(0, 0, -2); // along SUN_DIR, so shadows agree with the sky sun and shafts // low western sun: long raking shadows across the deck
    const sc = this.sun.shadow.camera; sc.left = -24; sc.right = 24; sc.top = 24; sc.bottom = -24; sc.near = 4; sc.far = 80;
    this.sun.shadow.bias = -0.0006; this.sun.shadow.normalBias = 0.03; this.sun.shadow.radius = 1;
    this.hemi = new T.HemisphereLight(0xffffff, 0x444444, 1);
    this.scene.add(this.sun, this.sun.target, this.hemi);
    this.scene.fog = new T.Fog(0x9da6a4, 26, 95);
  }

  _sky() {
    const T = THREE;
    this.skyMat = skyMaterial();
    this.sky = new T.Mesh(new T.SphereGeometry(180, 20, 12), this.skyMat); this.sky.frustumCulled = false; this.sky.renderOrder = 1; // draws after opaque so Early-Z skips occluded sky pixels
    this.scene.add(this.sky);
    // three soft angled sun shafts behind the Ferris wheel, one merged mesh
    const st = shaftTexture(), b = new Builder(), sd = new T.Vector3(...SUN_DIR).normalize();
    const base = new T.Vector3(-13, 6, -6).addScaledVector(sd, 26);
    const yaw = Math.atan2(sd.x, sd.z);
    for (let i = 0; i < 3; i++) b.add('s', new T.PlaneGeometry(4 + i * 2.5, 46), M(base.x + (i - 1) * 5, 14, base.z + (i - 1) * 3, 0, yaw, 0.42 - i * 0.2));
    this.shaftMat = new T.MeshBasicMaterial({ map: st, transparent: true, depthWrite: false, blending: T.AdditiveBlending, opacity: 0.0, side: T.DoubleSide, fog: false, vertexColors: true, toneMapped: false, forceSinglePass: true });
    this.shafts = b.finish({ s: this.shaftMat }, { cast: false, receive: false });
    this.scene.add(this.shafts);
  }

  _ground() {
    const T = THREE, mats = this.mats, b = new Builder();
    // grass disc with colour variation, then the hills ring (fog makes them atmospheric)
    const g = new T.CircleGeometry(150, 48); g.rotateX(-Math.PI / 2);
    const pos = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < pos.count; i++) uv.setXY(i, pos.getX(i) / 9, pos.getZ(i) / 9);
    b.add('grass', g, null, 0xffffff);
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * Math.PI * 2 + 0.2, r = 118 + (i % 3) * 12, h = 14 + ((i * 7) % 5) * 5;
      const hill = new T.SphereGeometry(1, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2);
      b.add('hill', hill, M(Math.cos(a) * r, -1, Math.sin(a) * r, 0, a, 0, [26 + (i % 4) * 6, h, 18]), i % 2 ? 0x6f8f68 : 0x7d9a6a);
    }
    this._surroundings(b);
    this.groundMat = mats.grass;
    this.hillMat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 1 });
    this.waterMat = new T.MeshStandardMaterial({ color: 0x4aa3c8, roughness: 0.12, metalness: 0.2, emissive: 0x0c3a52, emissiveIntensity: 0.35 });
    const grp = b.finish({ grass: mats.grass, hill: this.hillMat, water: this.waterMat }, { cast: false });
    grp.children.find((x) => x.name === 'grass').receiveShadow = true;
    this.group.add(grp);
  }

  /**
   * The land around the pier, merged into the hills draw call (+1 for the lake): tree clusters on a seeded ring that
   * keeps clear of the deck and the coaster, a pastel hill town to the north-west, and a lake with a sandy shore to
   * the south-west. Fog layers all of it into the sunset.
   */
  _surroundings(b) {
    const T = THREE; let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
    const clear = (x, z, pad) => (x > -19 - pad && x < 19 + pad && z > -16 - pad && z < 17.5 + pad) || (x > -14 - pad && x < 24 + pad && z > -42 - pad && z < 16 + pad);
    const LAKE = { x: -58, z: 46, r: 30 };
    const inLake = (x, z, pad) => Math.hypot(x - LAKE.x, z - LAKE.z) < LAKE.r + pad;
    // lake + shore
    const shore = new T.CircleGeometry(LAKE.r + 4, 40); shore.rotateX(-Math.PI / 2); b.add('hill', shore, M(LAKE.x, 0.08, LAKE.z), 0xe9d3a4);
    const lake = new T.CircleGeometry(LAKE.r, 40); lake.rotateX(-Math.PI / 2); b.add('water', lake, M(LAKE.x, 0.16, LAKE.z), 0xffffff);
    // trees: rounded broadleaf crowns (3 jittered lumps) and tiered pines
    const gc = new Map(), cached = (k, mk) => gc.get(k) || gc.set(k, mk()).get(k); // ~100 trees share a handful of source shapes (the builder copies them)
    const lump = (r, det) => cached('l' + r + ':' + det, () => { const g = new T.IcosahedronGeometry(r, det); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const k = 1 + 0.12 * Math.sin(p.getX(i) * 7.1 + p.getY(i) * 5.3 + p.getZ(i) * 3.7); p.setXYZ(i, p.getX(i) * k, p.getY(i) * k * 0.9, p.getZ(i) * k); } g.computeVertexNormals(); return g; });
    const LD = 0; // distant fog-layered background trees: low-poly facets look crisp and save ~28k tris
    const greens = [0x4f8a3c, 0x5d9a44, 0x3f7a3a, 0x6aa04a, 0x7fae4e, 0x8a9a3a];
    const tree = (x, z, sc, pine) => {
      const c = greens[(rnd() * greens.length) | 0], ry = rnd() * 6.28;
      b.add('hill', cached('trunk', () => new T.CylinderGeometry(0.18, 0.32, 2.0, 6)), M(x, 1.0 * sc, z, 0, ry, 0, [sc, sc, sc]), 0x6b4a32);
      if (pine) {
        const pCols = [0x356f34, c, 0x60a349];
        for (let k = 0; k < 3; k++) b.add('hill', cached('cone' + k, () => new T.ConeGeometry(1.5 - k * 0.38, 1.9, 6)), M(x, (2.0 + k * 1.05) * sc, z, 0, ry + k, 0, [sc, sc, sc]), pCols[k]);
      }
      else { b.add('hill', lump(1.35, LD), M(x, 2.75 * sc, z, 0, ry, 0, [sc, sc, sc]), c); b.add('hill', lump(0.95, LD), M(x + 0.8 * sc, 2.35 * sc, z + 0.3 * sc, 0, ry, 0, [sc, sc, sc]), c); b.add('hill', lump(0.9, LD), M(x - 0.72 * sc, 2.4 * sc, z + 0.45 * sc, 0, ry + 1.2, 0, [sc, sc, sc]), c); b.add('hill', lump(0.9, LD), M(x - 0.45 * sc, 3.4 * sc, z - 0.35 * sc, 0, ry, 0, [sc, sc, sc]), c); }
    };
    for (let k = 0; k < 14; k++) {
      const a = rnd() * Math.PI * 2, r = 26 + rnd() * 62, cx = Math.cos(a) * r, cz = Math.sin(a) * r, n = 3 + ((rnd() * 5) | 0), pine = rnd() < 0.35;
      for (let i = 0; i < n; i++) {
        const x = cx + (rnd() - 0.5) * 11, z = cz + (rnd() - 0.5) * 11;
        if (clear(x, z, 3) || inLake(x, z, 3) || Math.hypot(x - 8, z - 32) < 16) continue; // and off the aerial camera's foreground
        tree(x, z, 1.1 + rnd() * 1.1 + r / 70, pine);
      }
    }
    // shoreline palms around the lake
    for (let i = 0; i < 14; i++) { const a = (i / 14) * Math.PI * 2 + rnd() * 0.3, x = LAKE.x + Math.cos(a) * (LAKE.r + 2.5), z = LAKE.z + Math.sin(a) * (LAKE.r + 2.5); if (!clear(x, z, 2)) tree(x, z, 1.2 + rnd() * 0.5, rnd() < 0.5); }
    // hill town to the north-west: pastel houses with roofs and chimneys, terraced up the slope
    const walls = [0xf4d7b6, 0xf2c3c3, 0xd9e6f2, 0xf6e7a8, 0xe3d4f0, 0xffffff], roofs = [0xb5523b, 0x9c4a3a, 0x5a6c8c, 0xc06a3a];
    for (let i = 0; i < 26; i++) {
      const a = -2.15 + (i / 26) * 0.95 + (rnd() - 0.5) * 0.05, r = 78 + (i % 3) * 9 + rnd() * 4, x = Math.cos(a) * r, z = Math.sin(a) * r, y = (i % 3) * 3.2 + rnd();
      const w = 4 + rnd() * 3, h = 4 + rnd() * 4, d = 4 + rnd() * 2, ry = -a + Math.PI / 2;
      b.add('hill', new T.BoxGeometry(w, h, d), M(x, y + h / 2, z, 0, ry, 0), walls[(rnd() * walls.length) | 0]);
      b.add('hill', new T.BoxGeometry(w + 0.6, y + 0.55, d + 0.6), M(x, (y - 0.5) / 2, z, 0, ry, 0), 0xcdbfa8); // stone terrace plinth down into the grass: no house ever floats
      const roof = new T.CylinderGeometry(0.01, 1, 1, 4, 1); b.add('hill', roof, M(x, y + h + 1.2, z, 0, ry + Math.PI / 4, 0, [w * 0.78, 2.4, d * 0.78]), roofs[(rnd() * roofs.length) | 0]);
      if (rnd() < 0.5) b.add('hill', new T.BoxGeometry(0.6, 1.6, 0.6), M(x + Math.cos(ry) * w * 0.25, y + h + 1.4, z - Math.sin(ry) * w * 0.25, 0, ry, 0), 0x8a5a48); // offset turned with the house
    }
    // a white lighthouse on the far point of the lake
    b.add('hill', lathe([[1.6, 0], [1.2, 10], [1.3, 10.2], [0.9, 10.3], [0.9, 12], [0.3, 12.8], [0, 12.9]], 12), M(LAKE.x - 28, 0, LAKE.z + 16), 0xfaf4ea);
  }

  _deck() {
    const T = THREE, mats = this.mats, b = new Builder();
    const W = DECK.x1 - DECK.x0, D = DECK.z1 - DECK.z0, cx = (DECK.x0 + DECK.x1) / 2, cz = (DECK.z0 + DECK.z1) / 2;
    // boardwalk slab with a thick bevelled edge
    const slab = roundBox(W, 0.3, D, 0.08, 1);
    const sp = slab.attributes.position, su = new Float32Array(sp.count * 2);
    for (let i = 0; i < sp.count; i++) { su[i * 2] = sp.getZ(i) / 1.3; su[i * 2 + 1] = sp.getX(i) / 1.3; } // planks run toward the arch: perspective lines, finer boards
    slab.setAttribute('uv', new T.BufferAttribute(su, 2));
    b.add('wood', slab, M(cx, -0.13, cz), 0xffffff);
    // cream stone curbs around each washable surface (restore to crisp cream on the finish)
    for (const w of WASH_DEFS) {
      if (w.round) continue;
      const add = (x, z, sx, sz) => b.add('trim', roundBox(sx, 0.16, sz, 0.04, 1), M(x, 0.02, z), 0xf1e4c8);
      add(w.x0 + w.sx / 2, w.z0 - 0.12, w.sx + 0.48, 0.24); add(w.x0 + w.sx / 2, w.z0 + w.sz + 0.12, w.sx + 0.48, 0.24);
      add(w.x0 - 0.12, w.z0 + w.sz / 2, 0.24, w.sz); add(w.x0 + w.sx + 0.12, w.z0 + w.sz / 2, 0.24, w.sz);
    }
    this.trimMat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, map: this.tex.cobble });
    const grp = b.finish({ wood: mats.wood, trim: this.trimMat }, { cast: false, merge: true });
    this.group.add(grp);
  }

  _wash() {
    const T = THREE, tex = this.tex, cpm = 6; this.surfaces = [];
    for (const w of WASH_DEFS) {
      const inside = w.round ? (u, v) => Math.hypot(u - 0.5, v - 0.5) < 0.5 : null;
      const grid = new DirtGrid({ w: Math.round(w.sx * cpm), h: Math.round(w.sz * cpm), x0: w.x0, z0: w.z0, sx: w.sx, sz: w.sz, inside });
      const tile = w.round ? 2.3 : 1.8; // metres per cobble tile
      const ds = new DirtSurface(grid, { mode: 'wash', map: w.round ? tex.starTile : tex.cobble, bump: w.round ? null : tex.cobbleBump, grime: tex.grime, grimeRepeat: w.sx / 3.5, rough: 0.62, env: tex.env, envI: 0.75, uvScaleX: w.round ? 1 : w.sx / tile, uvScaleY: w.round ? 1 : w.sz / tile });
      let geo;
      if (w.round) { geo = new T.CircleGeometry(w.sx / 2 - 0.02, 48); geo.rotateX(-Math.PI / 2); const p = geo.attributes.position, uv = geo.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) + w.sx / 2) / w.sx, (p.getZ(i) + w.sz / 2) / w.sz); }
      else { geo = new T.PlaneGeometry(w.sx, w.sz, 1, 1); geo.rotateX(-Math.PI / 2); const p = geo.attributes.position, uv = geo.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) + w.sx / 2) / tile, (p.getZ(i) + w.sz / 2) / tile); }
      const mesh = new T.Mesh(geo); mesh.position.set(w.x0 + w.sx / 2, w.y, w.z0 + w.sz / 2); mesh.receiveShadow = true; mesh.name = 'wash-' + w.id;
      ds.attach(mesh); this.group.add(mesh);
      this.surfaces.push({ def: w, grid, ds, mesh });
    }
  }

  _arch() {
    const T = THREE, mats = this.mats, b = new Builder(), z = 13.5, X = 4.6;
    const pillar = lathe([[0.82, 0], [0.82, 0.45], [0.66, 0.55], [0.6, 0.7], [0.5, 0.78], [0.46, 1.2], [0.42, 4.6], [0.5, 4.8], [0.62, 5.0], [0.58, 5.25], [0.4, 5.4], [0.42, 6.2], [0.55, 6.35], [0.3, 6.5]], 14);
    for (const s of [-1, 1]) {
      b.add('paintable', pillar, M(s * X, 0, z), 0xffffff);
      b.add('metal', lathe([[0.86, 0], [0.9, 0.12], [0.86, 0.2]], 18), M(s * X, 0.02, z), 0xc9a24a);
      for (let k = 0; k < 3; k++) b.add('metal', new T.TorusGeometry(0.47, 0.05, 6, 20), M(s * X, 1.6 + k * 1.35, z, Math.PI / 2, 0, 0), 0xd8b25a);
      b.add('glow', new T.SphereGeometry(0.34, 16, 10), M(s * X, 6.85, z), 0xfff2c8);
      b.add('metal', lathe([[0.36, 0], [0.18, 0.12], [0.05, 0.16]], 12), M(s * X, 6.48, z), 0xd8b25a);
    }
    // curved truss header: two arcs with zig-zag lattice and scalloped trim
    const arc = (y0, rise, zz) => { const p = []; for (let i = 0; i <= 24; i++) { const u = i / 24, x = -X + u * 2 * X; p.push([x, y0 + Math.sin(u * Math.PI) * rise, zz]); } return p; };
    for (const dz of [-0.3, 0.3]) {
      const lo = arc(5.6, 0.9, z + dz), hi = arc(6.3, 1.2, z + dz);
      b.add('metal', sweep(lo, 0.07, 6), null, 0xd0a64e); b.add('metal', sweep(hi, 0.07, 6), null, 0xd0a64e);
      for (let i = 0; i < 24; i++) { const a = (i % 2 ? lo : hi)[i], c = (i % 2 ? hi : lo)[i + 1]; b.add('metal', sweep([a, c], 0.035, 4), null, 0xb88a3a); }
    }
    for (let i = 1; i < 24; i++) { const u = i / 24, x = -X + u * 2 * X, y = 5.6 + Math.sin(u * Math.PI) * 0.9; b.add('metal', new T.CylinderGeometry(0.06, 0.06, 0.6, 6), M(x, y, z, Math.PI / 2, 0, 0), 0xb88a3a); }
    for (let i = 0; i < 18; i++) { const u = (i + 0.5) / 18, x = -X + u * 2 * X, y = 5.55 + Math.sin(u * Math.PI) * 0.9; b.add('gold', new T.CircleGeometry(0.22, 10, 0, Math.PI), M(x, y, z + 0.34, Math.PI, 0, 0), 0xffc84a); }
    // sign board (rounded) with the lit marquee canvas on its face
    b.add('gloss', roundBox(6.4, 1.7, 0.36, 0.12), M(0, 7.6, z), 0x7a1f3a);
    b.add('metal', roundBox(6.7, 0.18, 0.44, 0.06), M(0, 6.72, z), 0xd8b25a);
    b.add('metal', roundBox(6.7, 0.18, 0.44, 0.06), M(0, 8.48, z), 0xd8b25a);
    const { tex: signTex } = textCanvas(1024, 256, (g, w, h) => {
      const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#5c1430'); gr.addColorStop(1, '#2a0a1c'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
      let fs = 118; g.font = `900 ${fs}px "Baloo 2", system-ui, sans-serif`;
      const fit = w - 2 * 64; fs = Math.floor(fs * Math.min(1, fit / g.measureText('SUNSET CARNIVAL').width)); // the whole name fits between the bulb rows' ends
      g.font = `900 ${fs}px "Baloo 2", system-ui, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.lineWidth = 14; g.strokeStyle = '#3a0818'; g.strokeText('SUNSET CARNIVAL', w / 2, h / 2 + 8);
      const tg = g.createLinearGradient(0, 40, 0, 200); tg.addColorStop(0, '#fff1a8'); tg.addColorStop(0.5, '#ffc23a'); tg.addColorStop(1, '#ff7a3a');
      g.fillStyle = tg; g.fillText('SUNSET CARNIVAL', w / 2, h / 2 + 8);
      g.fillStyle = '#ffe9a0'; for (let i = 0; i < 26; i++) { g.beginPath(); g.arc(24 + i * 37.9, 16, 6, 0, 7); g.fill(); g.beginPath(); g.arc(24 + i * 37.9, h - 16, 6, 0, 7); g.fill(); }
    });
    this.signMat = new T.MeshBasicMaterial({ map: signTex, toneMapped: false, color: 0x777777 });
    const sign = new T.Mesh(new T.PlaneGeometry(6.0, 1.5), this.signMat); sign.position.set(0, 7.6, z + 0.19); this.group.add(sign);
    const sign2 = sign.clone(); sign2.rotation.y = Math.PI; sign2.position.z = z - 0.19; this.group.add(sign2);
    this.goldMat = new T.MeshStandardMaterial({ vertexColors: true, metalness: 0.85, roughness: 0.25, envMap: this.tex.env, side: T.DoubleSide });
    this.paintMat = mats.metal; // replaced by the paint DirtSurface in createPaintTargets
    this.archGroup = b;
    // bulbs along the lower arc (lit by the bulb system)
    this.archBulbs = [];
    for (let i = 0; i < 28; i++) { const u = (i + 0.5) / 28, x = -X + u * 2 * X; this.archBulbs.push([x, 5.42 + Math.sin(u * Math.PI) * 0.9, z + 0.36]); }
    // silk ribbon with a golden bow between the pillars (cut in the Grand Opening)
    this.ribbon = new T.Group(); this.ribbon.position.set(0, 1.35, z);
    const ribMat = new T.MeshStandardMaterial({ color: 0xd81b3c, roughness: 0.4, metalness: 0.1, side: T.DoubleSide, envMap: this.tex.env, envMapIntensity: 0.4 });
    this.ribbonHalves = [];
    for (const s of [-1, 1]) {
      const g = new T.PlaneGeometry(X - 0.45, 0.32, 16, 1); g.translate(s * (X - 0.45) / 2, 0, 0);
      const half = new T.Mesh(g, ribMat); half.castShadow = true; this.ribbon.add(half); this.ribbonHalves.push(half);
      half.userData.base = g.attributes.position.array.slice();
    }
    const bow = new Builder();
    bow.add('b', new T.TorusGeometry(0.22, 0.07, 8, 16), M(-0.2, 0.05, 0.05, 0, 0, 0.5, [1, 0.6, 1]), 0xffc23a);
    bow.add('b', new T.TorusGeometry(0.22, 0.07, 8, 16), M(0.2, 0.05, 0.05, 0, 0, -0.5, [1, 0.6, 1]), 0xffc23a);
    bow.add('b', new T.SphereGeometry(0.12, 10, 8), M(0, 0, 0.08), 0xffd86a);
    this.bow = bow.finish({ b: this.goldMat }); this.ribbon.add(this.bow);
    this.group.add(this.ribbon);
    this.ribbonCut = 0; // 0 = intact, > 0 = seconds since cut
  }

  /** Finishes the arch once the paint material exists (pillars are paintable). */
  finishArch(paintMat) {
    const g = this.archGroup.finish({ paintable: paintMat, metal: this.mats.metal, glow: this.mats.glow, gloss: this.mats.gloss, gold: this.goldMat }, { merge: true });
    this.archPillars = g.children.find((x) => x.name === 'paintable');
    this.group.add(g);
  }

  _tower() {
    const T = THREE, mats = this.mats, b = new Builder(), x = -6.5, z = 5.2;
    b.add('metal', lathe([[0.95, 0], [0.95, 0.2], [0.75, 0.3], [0.6, 0.45], [0.55, 1.0], [0.62, 1.1]], 16), M(x, 0, z), 0x3a3238);
    b.add('gloss', roundBox(1.5, 1.6, 0.9, 0.12), M(x, 1.85, z), 0x8a1c2a);
    b.add('metal', roundBox(1.62, 0.16, 1.0, 0.05), M(x, 2.7, z), 0xc9a24a);
    b.add('metal', roundBox(1.62, 0.16, 1.0, 0.05), M(x, 1.05, z), 0xc9a24a);
    for (const sx of [-0.62, 0.62]) for (const sy of [1.25, 2.45]) b.add('metal', new T.SphereGeometry(0.05, 8, 6), M(x + sx, sy, z + 0.46), 0xd8b25a);
    // insulator coils on top
    for (const sx of [-0.45, 0.45]) {
      b.add('metal', new T.CylinderGeometry(0.05, 0.05, 1.1, 8), M(x + sx, 3.3, z), 0x6a5a50);
      for (let k = 0; k < 5; k++) b.add('gloss', lathe([[0.05, 0], [0.2, 0.04], [0.2, 0.08], [0.05, 0.12]], 12), M(x + sx, 2.9 + k * 0.2, z), 0xe8f0f4);
      b.add('glow', new T.SphereGeometry(0.11, 10, 8), M(x + sx, 3.9, z), 0x9fd8ff);
    }
    const grp = b.finish({ metal: mats.metal, gloss: mats.gloss, glow: mats.glow }, { merge: true });
    this.group.add(grp);
    // gauge face (canvas) + needle
    const { tex: gt } = textCanvas(128, 128, (g) => {
      g.fillStyle = '#f6ecd4'; g.beginPath(); g.arc(64, 64, 60, 0, 7); g.fill(); g.lineWidth = 6; g.strokeStyle = '#8a6a2a'; g.stroke();
      for (let i = 0; i <= 10; i++) { const a = Math.PI * (0.8 + i * 0.14); g.strokeStyle = i > 7 ? '#d81b3c' : '#3a2a1a'; g.lineWidth = 4; g.beginPath(); g.moveTo(64 + Math.cos(a) * 44, 64 + Math.sin(a) * 44); g.lineTo(64 + Math.cos(a) * 54, 64 + Math.sin(a) * 54); g.stroke(); }
      g.fillStyle = '#3a2a1a'; g.font = '900 22px system-ui'; g.textAlign = 'center'; g.fillText('VOLT', 64, 96);
    });
    const face = new T.Mesh(new T.CircleGeometry(0.42, 28), new T.MeshStandardMaterial({ map: gt, roughness: 0.4 })); face.position.set(x, 2.08, z + 0.47); this.group.add(face);
    this.needle = new T.Mesh(new T.BoxGeometry(0.04, 0.34, 0.02), new T.MeshBasicMaterial({ color: 0xd81b3c })); this.needle.geometry.translate(0, 0.15, 0);
    this.needle.position.set(x, 2.08, z + 0.5); this.needle.rotation.z = 2.2; this.group.add(this.needle);
    // the giant double-throw lever on a pivot
    this.lever = new T.Group(); this.lever.position.set(x + 0.62, 1.55, z + 0.5);
    const lb = new Builder();
    lb.add('metal', new T.CylinderGeometry(0.05, 0.05, 0.95, 10), M(0, 0.48, 0.18), 0xc9c9c9);
    lb.add('gloss', new T.SphereGeometry(0.15, 14, 10), M(0, 0.98, 0.18), 0xe0283c);
    lb.add('metal', new T.CylinderGeometry(0.12, 0.12, 0.2, 14), M(0, 0, 0.1, Math.PI / 2, 0, 0), 0x6a5a50);
    lb.kit(['metal', 'gloss']); this.lever.add(lb.finish({ kit: kitMaterial(mats.gloss) }, { dynamic: true }));
    this.lever.rotation.x = -0.75; this.group.add(this.lever);
    this.towerPos = new T.Vector3(x, 1.8, z + 0.5);
    // electric arc between the coils
    const ag = new T.BufferGeometry(); ag.setAttribute('position', new T.BufferAttribute(new Float32Array(12 * 3), 3));
    this.arc = new T.Line(ag, new T.LineBasicMaterial({ color: 0xbfe8ff, transparent: true, opacity: 0, toneMapped: false })); this.arc.frustumCulled = false; this.group.add(this.arc);
    this.arcEnds = [[x - 0.45, 3.9, z], [x + 0.45, 3.9, z]];
    this.powerT = -1; // seconds since the lever was pulled (-1 = never)
  }

  _fence() {
    const T = THREE, mats = this.mats, b = new Builder(); this.lampPos = [];
    const posts = [];
    const edge = (x0, z0, x1, z1, skip) => { const n = Math.round(Math.hypot(x1 - x0, z1 - z0) / 2); for (let i = 0; i <= n; i++) { const x = x0 + (x1 - x0) * i / n, z = z0 + (z1 - z0) * i / n; if (!skip || !skip(x, z)) posts.push([x, z]); } };
    const gate = (x, z) => Math.abs(x) < 4.2 && z > 15;
    edge(DECK.x0, DECK.z1, DECK.x1, DECK.z1, gate); edge(DECK.x0, DECK.z0, DECK.x1, DECK.z0); edge(DECK.x0, DECK.z0, DECK.x0, DECK.z1); edge(DECK.x1, DECK.z0, DECK.x1, DECK.z1);
    const post = lathe([[0.07, 0], [0.07, 0.9], [0.1, 0.95], [0.04, 1.05], [0.08, 1.15], [0.0, 1.25]], 8);
    for (const [x, z] of posts) b.add('metal', post, M(x, 0, z), 0x2e2a30);
    const rails = (x0, z0, x1, z1) => { for (const y of [0.45, 0.85]) b.add('metal', sweep([[x0, y, z0], [x1, y, z1]], 0.025, 4), null, 0x2e2a30); };
    rails(DECK.x0, DECK.z1, -4.2, DECK.z1); rails(4.2, DECK.z1, DECK.x1, DECK.z1); rails(DECK.x0, DECK.z0, DECK.x1, DECK.z0); rails(DECK.x0, DECK.z0, DECK.x0, DECK.z1); rails(DECK.x1, DECK.z0, DECK.x1, DECK.z1);
    // wrought-iron lamps around the plaza
    const lamp = lathe([[0.16, 0], [0.12, 0.15], [0.06, 0.3], [0.05, 4.0], [0.09, 4.1], [0.05, 4.2]], 10);
    const lantBase = lathe([[0.0, 0], [0.22, 0.04], [0.25, 0.1], [0.0, 0.11]], 6), lantPost = new T.CylinderGeometry(0.018, 0.018, 0.36, 4);
    const lantRoof = lathe([[0.0, 0], [0.27, 0.0], [0.27, 0.05], [0.15, 0.17], [0.04, 0.28], [0.0, 0.3]], 6);
    for (const [x, z] of [[-6, 4], [6, 4], [-6, 10], [6, 10], [-6, 15], [6, 15], [-4, -9.5], [7, -6], [-15, 1.5], [10.5, 11.5]]) {
      b.add('metal', lamp, M(x, 0, z), 0x2e2a30);
      // lantern on the pole capital (4.2): a base dish, 6 slim posts and a roof, with the bulb seated between them
      b.add('metal', lantBase, M(x, 4.16, z), 0x2e2a30);
      for (let k = 0; k < 6; k++) { const pa = (k / 6) * Math.PI * 2; b.add('metal', lantPost, M(x + Math.cos(pa) * 0.21, 4.44, z + Math.sin(pa) * 0.21), 0x2e2a30); }
      b.add('metal', lantRoof, M(x, 4.6, z), 0x2e2a30);
      b.add('lamp', new T.SphereGeometry(0.17, 10, 8), M(x, 4.44, z), 0xfff0c0);
      this.lampPos.push([x, z]);
    }
    this.lampMat = new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false, color: 0x555555 });
    this.group.add(b.finish({ metal: mats.metal, lamp: this.lampMat }, { cast: false, merge: true }));
    // halo sprites over the lamps (lit with power)
    const hp = new Float32Array(this.lampPos.length * 3); this.lampPos.forEach(([x, z], i) => hp.set([x, 4.44, z], i * 3));
    const hg = new T.BufferGeometry(); hg.setAttribute('position', new T.BufferAttribute(hp, 3));
    this.lampHalo = new T.Points(hg, new T.PointsMaterial({ map: this.tex.glow, color: 0xffd27a, size: 2.2, sizeAttenuation: true, transparent: true, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false }));
    this.lampHalo.visible = false; this.group.add(this.lampHalo);
  }

  /** Ambience blend: revive 0..1 (derelict -> sunset), night 0..1. */
  setAmbience(revive, night) {
    // called every frame: nothing to do (and nothing to allocate) while the blend holds still
    if (Math.abs(revive - (this._amR ?? -1)) < 1e-4 && Math.abs(night - (this._amN ?? -1)) < 1e-4) return;
    this._amR = revive; this._amN = night;
    const T = THREE; this.revive = revive; this.night = night;
    const A = PAL.derelict, B = PAL.revived, N = PAL.night;
    const c = (k) => new T.Color(A[k]).lerp(new T.Color(B[k]), revive).lerp(new T.Color(N[k]), night);
    const n = (k) => (A[k] + (B[k] - A[k]) * revive) * (1 - night) + N[k] * night;
    const u = this.skyMat.uniforms; u.uTop.value.copy(c('top')); u.uHor.value.copy(c('hor')); u.uBot.value.copy(c('bot')); u.uNight.value = night; u.uRevive.value = revive;
    const sc = this._sc || (this._sc = [new T.Color('#ffcf8a'), new T.Color('#ffe2c4'), new T.Color('#ffffff'), new T.Color('#3a4060')]);
    u.uSunCol.value.set('#d8c2ae').lerp(sc[0], revive);
    u.uCloud.value.set('#b5a39c').lerp(sc[1], revive);
    this.sun.color.copy(c('sun')); this.sun.intensity = n('sunI');
    this.hemi.color.copy(c('hs')); this.hemi.groundColor.copy(c('hg')); this.hemi.intensity = n('hI');
    this.scene.fog.color.copy(c('fog')); this.scene.fog.near = n('fn'); this.scene.fog.far = n('ff');
    this.exposure = n('exp');
    const tint = c('tint'); for (const m of this.mats.tinted) m.color.copy(tint); for (const m of KIT_MATS) m.color.copy(tint);
    this.trimMat && this.trimMat.color.copy(tint);
    this.mats.grass.color.copy(c('grass'));
    this.mats.wood.emissiveIntensity = night * (0.22 + 0.18 * revive); // string-light glow keeps the night deck readable
    this.hillMat.color.set('#8a7a70').lerp(sc[2], revive).lerp(sc[3], night);
    this.shaftMat.opacity = revive * (1 - night) * 0.55; this.shafts.visible = !this.liteFx && this.shaftMat.opacity > 0.005; // lite effects keep the light shafts off for good
    for (const s of this.surfaces || []) s.ds.uniforms.uDirtTint.value.copy(tint);
  }

  /** Lights the arch sign, lamps and halos (power) with a 0..1 level. */
  setPower(level) {
    this.signMat.color.setScalar(0.45 + 0.75 * level);
    this.lampMat.color.setScalar(0.33 + 0.9 * level);
    this.lampHalo.visible = level > 0.5;
  }

  /** Pulls the lever (starts the 3.0 s cascade timer used by the app). */
  pullLever() { this.powerT = 0; }

  cutRibbon() { this.ribbonCut = 0.0001; }
  restoreRibbon() { this.ribbonCut = 0; this.ribbon.visible = true; for (const h of this.ribbonHalves) { h.position.set(0, 0, 0); h.rotation.set(0, 0, 0); h.material.opacity = 1; } this.bow.visible = true; this.bow.position.set(0, 0, 0); }

  update(dt, t) {
    this.time = t; this.skyMat.uniforms.uTime.value = t;
    // ribbon: gentle flutter while intact, halves fly apart after the cut
    if (this.ribbon.visible) for (const [i, h] of this.ribbonHalves.entries()) { // no vertex upload once the ribbon is gone
      const p = h.geometry.attributes.position, base = h.userData.base;
      for (let k = 0; k < p.count; k++) { const x = base[k * 3]; p.array[k * 3 + 2] = base[k * 3 + 2] + Math.sin(t * 3 + x * 2.2 + i) * 0.05 * (0.3 + Math.abs(x) / 4); }
      p.needsUpdate = true;
    }
    if (this.ribbonCut > 0) {
      this.ribbonCut += dt; const k = this.ribbonCut;
      this.ribbonHalves[0].position.set(-k * 1.6, -k * k * 1.4, k * 0.6); this.ribbonHalves[0].rotation.set(k * 2, 0, k * 1.5);
      this.ribbonHalves[1].position.set(k * 1.6, -k * k * 1.4, k * 0.6); this.ribbonHalves[1].rotation.set(-k * 2, 0, -k * 1.5);
      this.bow.position.y = -k * k * 2;
      if (k > 1.4) this.ribbon.visible = false;
    }
    // lever + gauge + arcs
    if (this.powerT >= 0) {
      this.powerT += dt; const k = Math.min(1, this.powerT / 0.18);
      this.lever.rotation.x = -0.75 + k * 1.5 + (k >= 1 ? Math.sin(this.powerT * 30) * Math.exp(-this.powerT * 8) * 0.12 : 0);
      this.needle.rotation.z = 2.2 - Math.min(1, this.powerT / 1.6) * 4.0;
    }
    const arcOn = this.powerT >= 0 ? Math.max(0.15, 1 - this.powerT * 0.3) : 0;
    this.arc.material.opacity = arcOn * (0.5 + 0.5 * Math.sin(t * 40)); this.arc.visible = arcOn > 0;
    if (arcOn > 0 && this.powerT >= 0) { // no per-frame arc rebuild or upload before the lever is thrown
      const a = this.arc.geometry.attributes.position.array, [p0, p1] = this.arcEnds;
      for (let i = 0; i < 12; i++) { const u = i / 11, j = i === 0 || i === 11 ? 0 : 0.12; a[i * 3] = p0[0] + (p1[0] - p0[0]) * u; a[i * 3 + 1] = p0[1] + Math.sin(u * Math.PI) * 0.25 + (Math.random() - 0.5) * j; a[i * 3 + 2] = p0[2] + (Math.random() - 0.5) * j; }
      this.arc.geometry.attributes.position.needsUpdate = true;
    }
    for (const s of this.surfaces) s.ds.update(dt);
  }

  /** Ground height under (x, z) for walkers (deck top or the carousel stage edge). */
  groundY() { return 0.02; }
}
