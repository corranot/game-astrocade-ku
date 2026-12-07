// Voxel guests in 5 instanced batches (block torso, head with a pixel face, hair, arms x2, legs x2): pelvis-rooted rig
// with hip/shoulder swings clamped to natural ranges. State machine: enter (jump-wave under the arch, pays the ticket)
// -> stroll / queue + ride the coaster (seated in the cars, arms up on the drops) / queue + ride a Ferris cabin /
// snack at a stall / watch fireworks (look up and clap) -> exit. Routing walks around landmark boxes (Liang-Barsky).
// Round 2: emote bubbles (one billboard instanced draw on a 4x2 icon atlas), held snacks (cotton candy, popcorn,
// balloon), hats on about 40% of guests and a crown on the VIP, carousel riders, an excited jog to the coaster, lively
// queues, smooth steering around the hero, glances and waves at the hero, high-fives and a party dance.

import { Builder, M, roundBox, kitMaterial } from './staticMerge.js';
import { firstBlock, detour } from './economy.js';
import { LANDMARKS, DECK } from './parks.js';
import { FERRIS } from './ferrisWheel.js';
import { CAROUSEL } from './carousel.js';
import { WASH_DEFS } from './world.js';

/** Feet height of a walking guest: on top of the deck (0.068) or a washable stone slab (0.09), never sunk into it. */
export const GROUND_Y = 0.085;
export function groundY(x, z) {
  for (const w of WASH_DEFS) if (!w.round && x >= w.x0 && x <= w.x0 + w.sx && z >= w.z0 && z <= w.z0 + w.sz) return 0.095;
  return GROUND_Y;
}

const MAXG = 20;
const SHIRTS = [0xff5a5f, 0x18c2b4, 0xffb400, 0x8b5cf6, 0x34d399, 0xff7ac6, 0x3a8ee6, 0xffffff];
const PANTS = [0x2a3a6a, 0x3a2a2a, 0x5a4a3a, 0x24506a, 0xe8dcc8, 0x403060];
const SKIN = [0xffd9b8, 0xf1c09a, 0xd39a6e, 0xa8714a, 0x7a4e32, 0xffe2cc];
const HAIR = [0x2a1a10, 0x6a3a1a, 0xd8a040, 0x1a1a1a, 0xb04a2a, 0xff5a5f];
const SNACKS = [{ id: 'popcorn', x: 6.7, z: -0.4 }, { id: 'candy', x: -8.9, z: 11 }, { id: 'balloon', x: -8.9, z: 7.6 }];
const STROLL = [[-3, 8], [3, 9], [-2, 4], [2.5, 3.6], [-8, 2], [-13, 0.8], [8, 3], [9.5, 8], [-9, 13], [7.5, 13], [0, 6.5], [-4, -10.5], [6.5, -9], [8.5, -4]];
const GATE_IN = [0, 17.5], GATE = [0, 12.2], COASTER_Q = [10.6, 5.4], FERRIS_Q = [FERRIS.x, FERRIS.z + 3.0], CAROUSEL_Q = [CAROUSEL.x + 1.2, CAROUSEL.z + CAROUSEL.stage + 0.9];
/** Emote atlas cells, 4 x 2 (col, row). */
/** Placed decorations guests use, and the bench seat height in the world (plaza 0.09 + slats 0.45). */
const DECOR_USE = { bench: 1, golden_fountain: 1, flower_arch: 1, cotton_cart: 1 };
const BENCH_SEAT_Y = 0.54;
export const EMOTES = { heart: [0, 0], star: [1, 0], coaster: [2, 0], popcorn: [3, 0], sparkle: [0, 1], party: [1, 1], wave: [2, 1], wow: [3, 1] };
const EMO_T = 1.9, MAXE = 32;
/** Carousel horses guests can ride (the two that start broken are welded first, so every horse works in tycoon). */
export const CAROUSEL_SEATS = [1, 2, 3, 4, 5, 6, 0, 7];
const HATS = ['cap', 'cone'], HAT_COL = [0xff5a5f, 0x3a8ee6, 0xffb400, 0x34d399, 0x8b5cf6, 0xff7ac6];

/** Bubble pop scale for an emote of age a seconds: overshoot in, hold, shrink out. */
export function emoteScale(a) {
  if (a < 0 || a > EMO_T) return 0;
  if (a < 0.28) { const k = a / 0.28, c = 1.70158; return 1 + (c + 1) * Math.pow(k - 1, 3) + c * Math.pow(k - 1, 2); }
  if (a > EMO_T - 0.25) return Math.max(0, (EMO_T - a) / 0.25);
  return 1;
}

/** Keeps a ground guest out of the landmark boxes and on the deck (returns true when it moved). */
export function clampGround(g, boxes = LANDMARKS, deck = DECK, pad = 0.3) {
  let moved = false;
  for (const b of boxes) {
    if (g.x > b.x0 - pad && g.x < b.x1 + pad && g.z > b.z0 - pad && g.z < b.z1 + pad) {
      const dl = g.x - (b.x0 - pad), dr = b.x1 + pad - g.x, dn = g.z - (b.z0 - pad), ds = b.z1 + pad - g.z, m = Math.min(dl, dr, dn, ds);
      if (m === dl) g.x = b.x0 - pad; else if (m === dr) g.x = b.x1 + pad; else if (m === dn) g.z = b.z0 - pad; else g.z = b.z1 + pad;
      moved = true;
    }
  }
  const x = Math.max(deck.x0 + 0.4, Math.min(deck.x1 - 0.4, g.x)), z = Math.max(deck.z0 + 0.4, Math.min(deck.z1 + 2.5, g.z));
  if (x !== g.x || z !== g.z) { g.x = x; g.z = z; moved = true; }
  return moved;
}

/** Draws the 8 emote icons (no emoji glyphs: painted shapes on a white bubble with a dark rim) into a 256x128 canvas. */
function emoteAtlas() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 128; const x = c.getContext('2d');
  const cell = (col, row, fn) => {
    x.save(); x.translate(col * 64 + 32, row * 64 + 32);
    x.beginPath(); x.arc(0, -2, 25, 0, Math.PI * 2); x.moveTo(-7, 20); x.lineTo(0, 30); x.lineTo(7, 20); x.closePath();
    x.fillStyle = '#fffaf0'; x.fill(); x.lineWidth = 3; x.strokeStyle = '#2a1a3a'; x.stroke();
    x.lineJoin = 'round'; x.lineCap = 'round'; fn(); x.restore();
  };
  const star = (r1, r2, n, col) => { x.beginPath(); for (let i = 0; i < n * 2; i++) { const a = (i / (n * 2)) * Math.PI * 2 - Math.PI / 2, r = i % 2 ? r2 : r1; x.lineTo(Math.cos(a) * r, Math.sin(a) * r - 2); } x.closePath(); x.fillStyle = col; x.fill(); x.lineWidth = 2; x.strokeStyle = '#2a1a3a'; x.stroke(); };
  cell(0, 0, () => { x.beginPath(); x.moveTo(0, 12); x.bezierCurveTo(-22, -2, -12, -22, 0, -10); x.bezierCurveTo(12, -22, 22, -2, 0, 12); x.fillStyle = '#ff4d6d'; x.fill(); x.lineWidth = 2; x.strokeStyle = '#2a1a3a'; x.stroke(); });
  cell(1, 0, () => star(17, 7.5, 5, '#ffc83a'));
  cell(2, 0, () => { x.lineWidth = 4; x.strokeStyle = '#e8463c'; x.beginPath(); x.moveTo(-18, 10); x.quadraticCurveTo(-10, -26, -2, 4); x.arc(5, -2, 7, Math.PI, Math.PI * 3); x.quadraticCurveTo(14, 12, 18, -6); x.stroke(); x.fillStyle = '#3a8ee6'; x.fillRect(-20, 9, 8, 5); });
  cell(3, 0, () => { x.fillStyle = '#fff4c2'; for (const [px, py] of [[-8, -12], [0, -16], [8, -12], [-4, -8], [5, -7]]) { x.beginPath(); x.arc(px, py, 6, 0, Math.PI * 2); x.fill(); x.lineWidth = 1.5; x.strokeStyle = '#2a1a3a'; x.stroke(); } x.beginPath(); x.moveTo(-12, -6); x.lineTo(12, -6); x.lineTo(8, 16); x.lineTo(-8, 16); x.closePath(); x.fillStyle = '#ff5a5f'; x.fill(); x.stroke(); x.fillStyle = '#fff'; x.fillRect(-3, -5, 6, 20); });
  cell(0, 1, () => { star(20, 5, 4, '#7ae0ff'); x.save(); x.translate(12, -12); x.scale(0.4, 0.4); star(16, 4, 4, '#ffe680'); x.restore(); });
  cell(1, 1, () => { x.beginPath(); x.moveTo(-12, 14); x.lineTo(2, -18); x.lineTo(14, 10); x.closePath(); x.fillStyle = '#8b5cf6'; x.fill(); x.lineWidth = 2; x.strokeStyle = '#2a1a3a'; x.stroke(); for (const [px, py, cc] of [[-16, -10, '#ffc83a'], [16, -14, '#34d399'], [-4, -2, '#ff7ac6'], [6, 4, '#ffc83a']]) { x.fillStyle = cc; x.fillRect(px - 2.5, py - 2.5, 5, 5); } });
  cell(2, 1, () => { x.fillStyle = '#ffd9b8'; x.strokeStyle = '#2a1a3a'; x.lineWidth = 2; x.beginPath(); x.ellipse(0, 4, 10, 12, 0, 0, Math.PI * 2); x.fill(); x.stroke(); for (let i = 0; i < 4; i++) { x.beginPath(); x.ellipse(-7 + i * 4.7, -10, 2.6, 7, -0.15 + i * 0.1, 0, Math.PI * 2); x.fill(); x.stroke(); } x.beginPath(); x.ellipse(-12, 2, 3, 6, -0.9, 0, Math.PI * 2); x.fill(); x.stroke(); x.lineWidth = 2.5; x.strokeStyle = '#3a8ee6'; for (const s of [-1, 1]) { x.beginPath(); x.arc(0, -2, 20, s > 0 ? -0.6 : Math.PI - 0.1, s > 0 ? 0.1 : Math.PI + 0.6); x.stroke(); } });
  cell(3, 1, () => { x.fillStyle = '#ffc83a'; x.strokeStyle = '#2a1a3a'; x.lineWidth = 2; x.beginPath(); x.arc(0, -2, 17, 0, Math.PI * 2); x.fill(); x.stroke(); x.fillStyle = '#2a1a3a'; x.beginPath(); x.arc(-6, -7, 2.6, 0, Math.PI * 2); x.arc(6, -7, 2.6, 0, Math.PI * 2); x.fill(); x.beginPath(); x.ellipse(0, 4, 4.5, 6, 0, 0, Math.PI * 2); x.fill(); });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 2; return t;
}


/**
 * Shoulder angles for one arm (side sd = -1 left, +1 right). The guest faces -z and the arm hangs down -y, so a
 * positive x rotation lifts the arm forward. Raised arms (cheer, coaster drop) go up and a little in front of the
 * head (about 2.95 rad, 11 deg forward of vertical; 2.85 while clapping) in a wide V (about 33 deg out to the side) so
 * the hands frame the head and never cover the face; never past vertical toward the back. Shoulder range: forward
 * flexion up to 3.0 rad, backward extension at most 0.9 rad; spread (z) 0..0.6 outward.
 * @returns {[number, number]} [rx, rz]
 */
/** Head pitch while cheering: a little up (positive x tips the face up), toward the raised hands, never down under them. */
export const CHEER_HEAD_PITCH = 0.18;

export function armPose(sd, up, clap, clapSw, seated, sw) {
  const rest = seated && !up ? 0.6 : sd * sw;
  const rx = Math.max(-0.9, Math.min(3.0, rest * (1 - up) + up * (clap ? 2.85 : 2.95)));
  const rz = sd * (0.08 + (clap ? 0.42 - clapSw * 0.5 : up * 0.5)); // the cheer waves the V open and shut a little, never across the face
  return [rx, rz];
}

export class Visitors {
  constructor(scene, mats) {
    const T = THREE; this.list = []; this.t = 0; this.boxes = LANDMARKS; this.decorList = []; this.onPay = null; this.onEmote = null; this.spawnT = 1; this.party = false; this._dt = 0.016;
    // each batch is one kit draw: the tinted keys take the guest's own shirt / skin / hair / pants colour, the rest
    // (eyes, brows, mouth, sneakers) keep their true colours
    const part = (fn, tint) => { const b = new Builder(); fn(b); b.kit(['skin', 'cloth', 'hair', 'eye', 'shoe'], tint); return b.geometry('kit'); };
    // voxel guests: crisp chunky blocks with a pixel face (12-tri BoxGeometry cuts guest triangles by 16x!)
    const box = (w, h, d) => new T.BoxGeometry(w, h, d), px = (w, h) => new T.BoxGeometry(w * 0.06, h * 0.06, 0.016);
    const torso = part((b) => { // t-shirt block with short-sleeve caps over the shoulders and a belt
      b.add('cloth', box(0.44, 0.5, 0.26), M(0, 0.93, 0), 0xffffff);
      for (const s of [-1, 1]) b.add('cloth', box(0.21, 0.17, 0.27), M(s * 0.315, 1.095, 0), 0xffffff);
      b.add('shoe', box(0.45, 0.08, 0.27), M(0, 0.66, 0), 0x3a2a24);
      b.add('shoe', new T.BoxGeometry(0.08, 0.06, 0.02), M(0, 0.66, -0.137), 0xe8c060); // buckle
    }, ['cloth']);
    const head = part((b) => { // pivot at the neck (y 1.18): an 8x8-pixel face on the front
      b.add('skin', box(0.48, 0.48, 0.48), M(0, 0.24, 0), 0xffffff);
      const at = (c, r, w, h) => M(-0.24 + (c + w / 2) * 0.06, 0.48 - (r + h / 2) * 0.06, -0.246);
      for (const [c, k] of [[1, 2], [5, 5]]) { // eyes 2x2: white outer column, dark pupil inner column, a catch light
        b.add('eye', px(2, 2), at(c, 3, 2, 2), 0xfbfbf6);
        b.add('eye', px(1, 2), at(k, 3, 1, 2).multiply(M(0, 0, -0.002)), 0x2a2050);
        b.add('eye', px(0.5, 0.5), at(k + 0.25, 3.25, 0.5, 0.5).multiply(M(0, 0, -0.004)), 0xffffff);
        b.add('eye', px(1, 1), at(c === 1 ? 1 : 6, 5, 1, 1), 0xff9a8a); // blush
      }
      b.add('eye', px(2, 1), at(3, 6, 2, 1), 0x9a3a32); // mouth
      b.add('eye', px(2, 0.5), at(1, 2.3, 2, 0.5), 0x3a2414); b.add('eye', px(2, 0.5), at(5, 2.3, 2, 0.5), 0x3a2414); // brows
    }, ['skin']);
    const hair = part((b) => { // top slab, fringe rows 0-1, sideburns and the back: the face stays open
      b.add('hair', box(0.52, 0.1, 0.52), M(0, 0.52, 0), 0xffffff);
      b.add('hair', new T.BoxGeometry(0.5, 0.12, 0.03), M(0, 0.42, -0.245), 0xffffff);
      for (const s of [-1, 1]) { b.add('hair', new T.BoxGeometry(0.03, 0.18, 0.5), M(s * 0.245, 0.39, 0.0), 0xffffff); b.add('hair', new T.BoxGeometry(0.06, 0.06, 0.03), M(s * 0.21, 0.33, -0.245), 0xffffff); }
      b.add('hair', new T.BoxGeometry(0.5, 0.36, 0.03), M(0, 0.3, 0.245), 0xffffff);
    }, ['hair']);
    const arm = part((b) => { // pivot at the shoulder, hangs down -y: bare forearm block, hand a shade darker
      b.add('skin', box(0.18, 0.46, 0.2), M(0, -0.25, 0), 0xffffff);
      b.add('skin', box(0.185, 0.1, 0.205), M(0, -0.52, 0), 0xe6d6cc);
    }, ['skin']);
    const leg = part((b) => { // pivot at the hip: pants block + chunky sneaker
      b.add('cloth', box(0.21, 0.52, 0.24), M(0, -0.26, 0), 0xffffff);
      b.add('shoe', box(0.22, 0.09, 0.3), M(0, -0.565, -0.03), 0xf4f1ea);
      b.add('shoe', new T.BoxGeometry(0.225, 0.025, 0.305), M(0, -0.61, -0.03), 0x3a2a2a);
    }, ['cloth']);
    // hats sit on the head pivot (top of the hair at y 0.57): a cap with a brim, a striped party cone, a gold crown
    const cap = part((b) => { b.add('cloth', box(0.54, 0.14, 0.54), M(0, 0.63, 0), 0xffffff); b.add('cloth', box(0.44, 0.04, 0.24), M(0, 0.58, -0.34), 0xffffff); b.add('eye', new T.BoxGeometry(0.08, 0.04, 0.08), M(0, 0.71, 0), 0xffffff); }, ['cloth']);
    const cone = part((b) => { b.add('cloth', new T.ConeGeometry(0.2, 0.5, 10), M(0, 0.82, 0, 0, 0, 0.12), 0xffffff); b.add('eye', new T.SphereGeometry(0.06, 8, 6), M(-0.03, 1.08, 0), 0xfff4c2); b.add('eye', new T.TorusGeometry(0.17, 0.02, 4, 12), M(0, 0.65, 0, Math.PI / 2, 0, 0), 0xffffff); }, ['cloth']);
    const crown = part((b) => {
      b.add('cloth', new T.CylinderGeometry(0.27, 0.25, 0.12, 12, 1, true), M(0, 0.64, 0), 0xffffff);
      for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; b.add('cloth', new T.ConeGeometry(0.06, 0.16, 4), M(Math.sin(a) * 0.25, 0.77, Math.cos(a) * 0.25), 0xffffff); }
      b.add('eye', new T.OctahedronGeometry(0.045), M(0, 0.66, -0.26), 0xff3a6a);
    }, ['cloth']);
    // held snacks: cotton candy on a stick and a striped popcorn cup at the right hand; a balloon on a string
    const candy = part((b) => { b.add('shoe', new T.CylinderGeometry(0.012, 0.012, 0.34, 5), M(0, 0.12, 0), 0xfff4e0); b.add('cloth', new T.IcosahedronGeometry(0.15, 1), M(0, 0.34, 0, 0, 0, 0, [1, 1.15, 1]), 0xffb0d8); }, ['cloth']);
    const pop = part((b) => { b.add('cloth', new T.CylinderGeometry(0.1, 0.075, 0.2, 8), M(0, 0.1, 0), 0xff5a5f); for (let i = 0; i < 4; i++) b.add('eye', new T.BoxGeometry(0.03, 0.2, 0.012), M(Math.sin(i * 1.57) * 0.09, 0.1, Math.cos(i * 1.57) * 0.09, 0, i * 1.57, 0), 0xffffff); for (let i = 0; i < 6; i++) b.add('eye', new T.IcosahedronGeometry(0.045, 0), M(Math.sin(i) * 0.05, 0.22 + (i % 2) * 0.03, Math.cos(i * 1.3) * 0.05), 0xfff4c2); }, []);
    const balloon = part((b) => { b.add('eye', new T.CylinderGeometry(0.006, 0.006, 1.0, 3), M(0, 0.5, 0), 0xf4f1ea); b.add('cloth', new T.SphereGeometry(0.22, 12, 10), M(0, 1.22, 0, 0, 0, 0, [1, 1.18, 1]), 0xffffff); b.add('cloth', new T.ConeGeometry(0.04, 0.06, 6), M(0, 0.98, 0, Math.PI, 0, 0), 0xffffff); }, ['cloth']);
    const kitM = this.kitMat = kitMaterial(mats.matte);
    const mk = (g, mat, n, shadow = true) => { const im = new T.InstancedMesh(g, mat, n); im.castShadow = shadow; im.frustumCulled = false; im.instanceMatrix.setUsage(T.DynamicDrawUsage); im.count = 0; im.visible = false; scene.add(im); return im; };
    this.mTorso = mk(torso, kitM, MAXG, true); this.mHead = mk(head, kitM, MAXG, false); this.mHair = mk(hair, kitM, MAXG, false);
    this.mArm = mk(arm, kitM, MAXG * 2, false); this.mLeg = mk(leg, kitM, MAXG * 2, false);
    this.hats = { cap: mk(cap, kitM, MAXG, false), cone: mk(cone, kitM, MAXG, false), crown: mk(crown, kitM, 8, false) };
    this.held = { candy: mk(candy, kitM, MAXG, false), popcorn: mk(pop, kitM, MAXG, false), balloon: mk(balloon, kitM, MAXG, false) };
    for (const im of [...Object.values(this.hats), ...Object.values(this.held)]) im.setColorAt(0, new T.Color(1, 1, 1)); // allocates the colour buffer before the first compile
    // emote bubbles: one billboard draw; aCell = (atlas column, atlas row, pop scale)
    this.emoteTex = emoteAtlas();
    const eg = new T.PlaneGeometry(0.62, 0.62); this.aCell = new T.InstancedBufferAttribute(new Float32Array(MAXE * 3), 3); this.aCell.setUsage(T.DynamicDrawUsage); eg.setAttribute('aCell', this.aCell);
    this.emoteMat = new T.ShaderMaterial({
      uniforms: { map: { value: this.emoteTex } }, transparent: true, depthWrite: false, toneMapped: false,
      vertexShader: 'attribute vec3 aCell; varying vec2 vUv; void main(){ vUv = vec2((uv.x + aCell.x) * 0.25, (uv.y + 1.0 - aCell.y) * 0.5); vec4 mv = modelViewMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0); mv.xy += position.xy * aCell.z; gl_Position = projectionMatrix * mv; }',
      fragmentShader: 'uniform sampler2D map; varying vec2 vUv; void main(){ vec4 c = texture2D(map, vUv); if (c.a < 0.04) discard; gl_FragColor = c;\n#include <colorspace_fragment>\n}',
    });
    this.emotes = new T.InstancedMesh(eg, this.emoteMat, MAXE); this.emotes.name = 'emotes'; this.emotes.frustumCulled = false; this.emotes.renderOrder = 5; this.emotes.count = 0; this.emotes.visible = false; this.emotes.instanceMatrix.setUsage(T.DynamicDrawUsage); scene.add(this.emotes);
    this._root = new T.Matrix4(); this._m = new T.Matrix4(); this._q = new T.Quaternion(); this._e = new T.Euler(); this._v = new T.Vector3(); this._s = new T.Vector3(1, 1, 1); this._c = new T.Color();
    this._t1 = new T.Matrix4(); this._t2 = new T.Matrix4(); this._t3 = new T.Matrix4(); this._L = new T.Matrix4(); this._H = new T.Matrix4(); this._A = new T.Matrix4(); this._hp = new T.Vector3();
    this.coasterSeats = new Array(12).fill(null); this.ferrisSeats = new Array(12).fill(0); this.carouselSeats = new Array(8).fill(null);
  }

  get count() { return this.list.length; }

  /** Adds an already-paid guest at (x, z) who turns to the hero (+z) and cheers for `cheer` s, then strolls off. */
  spawnAt(x, z, cheer = 0) {
    const g = this.spawn(false); if (!g) return null;
    g.x = x; g.z = z; g.yaw = Math.PI; g.path.length = 0; g.clap = cheer; g.jump = cheer ? 0.8 : 0; this._next(g); return g;
  }

  /** Frees one guest slot when at MAXG so a VIP Parade star always enters (prefers an exiting or strolling non-VIP). */
  _freeSlot() {
    if (this.list.length < MAXG) return true;
    let idx = this.list.findIndex((g) => !g.vip && g.state === 'exit');
    if (idx < 0) idx = this.list.findIndex((g) => !g.vip && !g.state.startsWith('ride') && g.state !== 'sitBench');
    if (idx < 0) return false;
    this._drop(this.list[idx]); this.list.splice(idx, 1); this._retint();
    return true;
  }
  /** Adds one guest at the entrance (returns it). A VIP wears a crown, pays 3x and loves a high-five. */
  spawn(atGate = true, vip = false, force = false) {
    if (this.list.length >= MAXG && !(force && this._freeSlot())) return null;
    const r = Math.random, g = {
      x: atGate ? GATE_IN[0] + (r() - 0.5) * 3.2 : STROLL[(r() * STROLL.length) | 0][0], z: atGate ? GATE_IN[1] : STROLL[(r() * STROLL.length) | 0][1], yaw: Math.PI, speed: 1.35 + r() * 0.4, phase: r() * 6,
      state: atGate ? 'enter' : 'stroll', path: [], wait: 0, todo: 6 + ((r() * 4) | 0), arms: 0, armsUp: 0, clap: 0, seat: -1, jump: 0, paid: !atGate, s: 0.92 + r() * 0.16,
      shirt: SHIRTS[(r() * SHIRTS.length) | 0], pants: PANTS[(r() * PANTS.length) | 0], skin: SKIN[(r() * SKIN.length) | 0], hair: HAIR[(r() * HAIR.length) | 0], look: 0,
      hat: vip ? 'crown' : r() < 0.4 ? HATS[(r() * HATS.length) | 0] : null, hatCol: HAT_COL[(r() * HAT_COL.length) | 0], hold: null, vip, emo: null, emoA: 0, wave: 0, waveCd: 2 + r() * 6, glance: 0, fived: 0,
      lastAct: '', rode: { coaster: false, ferris: false, carousel: false }, queueT: 0, stuckT: 0, sx: 0, sz: 0,
    };
    if (vip) { g.s = 1.08; g.todo = 8; g.shirt = 0x8b5cf6; }
    if (atGate) this._go(g, GATE[0] + (r() - 0.5) * 4.2, GATE[1] - r() * 1.4); else this._next(g);
    this.list.push(g); this._tint(this.list.length - 1); return g;
  }
  _tint(i) {
    const g = this.list[i], c = this._c;
    this.mTorso.setColorAt(i, c.set(g.shirt)); this.mHead.setColorAt(i, c.set(g.skin)); this.mHair.setColorAt(i, c.set(g.hair));
    this.mArm.setColorAt(i * 2, c.set(g.skin)); this.mArm.setColorAt(i * 2 + 1, c.set(g.skin));
    this.mLeg.setColorAt(i * 2, c.set(g.pants)); this.mLeg.setColorAt(i * 2 + 1, c.set(g.pants));
    for (const im of [this.mTorso, this.mHead, this.mHair, this.mArm, this.mLeg]) if (im.instanceColor) im.instanceColor.needsUpdate = true;
  }
  clear() { this.list.length = 0; this.coasterSeats.fill(null); this.ferrisSeats.fill(0); this.carouselSeats.fill(null); this._sync(); }

  /** Shows an emote bubble over a guest (name from EMOTES). */
  emote(g, name) { if (!g || !EMOTES[name]) return; g.emo = name; g.emoA = 0; if (this.onEmote) this.onEmote(name, g); }

  /** Nearest guest on the ground within r of (x, z) who is free for a high-five (null when none). */
  nearest(x, z, r = 2.2) {
    let best = null, bd = r * r;
    for (const g of this.list) { if (g.state.startsWith('ride') || g.state === 'board' || g.fived > 0) continue; const d = (g.x - x) ** 2 + (g.z - z) ** 2; if (d < bd) { bd = d; best = g; } }
    return best;
  }
  /** High-five / cheer with the hero: a jump, a clap and a party bubble. Returns the guest. */
  highFive(g, hx, hz) {
    if (!g) return null; g.jump = 0.8; g.clap = 1.2; g.fived = 8; g.wave = 0; g.yaw = Math.atan2(-(hx - g.x), -(hz - g.z)); this.emote(g, g.vip ? 'star' : 'party'); return g;
  }

  /** Plans a walk to (x, z), adding detour corners around landmarks. */
  _go(g, x, z) {
    const path = []; let ax = g.x, az = g.z;
    for (let k = 0; k < 4; k++) {
      const b = firstBlock(ax, az, x, z, this.boxes, 0.45); if (!b) break;
      const c = detour(ax, az, x, z, b, 0.9); path.push([c.x, c.z]); ax = c.x; az = c.z;
    }
    path.push([x, z]); g.path = path; g.stuckT = 0; g.sx = g.x; g.sz = g.z; g.queueT = 0;
  }
  /** The placed decorations changed (load, place, move, sell, undo): guests heading to or using a piece that moved
   * or is gone go back to idle at once, so nobody sits on a bench that is not there. */
  decorChanged(list) {
    this.decorList = list;
    for (const g of this.list) if (g.dec && (list.indexOf(g.dec) < 0 || g.dec.x !== g.decX || g.dec.z !== g.decZ)) {
      const wasSnack = g.state === 'toSnack' || g.state === 'snack';
      g.dec = null; g.path.length = 0; g.state = 'idle'; g.wait = 0.2; if (wasSnack) g.hold = g.hold || null;
    }
  }
  /** ~22% of choices: a placed bench (sit), golden fountain (wish coin), flower arch (pose) or candy cart (snack). */
  _decorVisit(g) {
    const pool = this.decorList.filter((d) => DECOR_USE[d.t] && (d.t !== 'bench' || this.list.filter((o) => o.dec === d).length < 2));
    if (!pool.length || Math.random() > 0.22) return false;
    const d = pool[(Math.random() * pool.length) | 0], fx = -Math.sin(d.r || 0), fz = -Math.cos(d.r || 0), rx = Math.cos(d.r || 0), rz = -Math.sin(d.r || 0);
    g.dec = d; g.decX = d.x; g.decZ = d.z;
    if (d.t === 'bench') { // walk to the front edge, then sit facing out along the bench's rotation
      const slot = this.list.some((o) => o !== g && o.dec === d && o.slot === -1) ? 1 : -1; g.slot = slot;
      g.state = 'toBench'; this._go(g, d.x + fx * 0.7 + rx * 0.35 * slot, d.z + fz * 0.7 + rz * 0.35 * slot);
    } else if (d.t === 'golden_fountain') {
      const a = Math.random() * Math.PI * 2; g.state = 'toFountain'; this._go(g, d.x + Math.sin(a) * 1.65, d.z + Math.cos(a) * 1.65);
    } else if (d.t === 'flower_arch') {
      const s = Math.random() < 0.5 ? 1 : -1; g.state = 'toArch'; this._go(g, d.x + fx * 1.0 * s, d.z + fz * 1.0 * s);
    } else { g.snack = 'candy'; g.state = 'toSnack'; this._go(g, d.x + fx * 1.25, d.z + fz * 1.25); }
    return true;
  }
  /** Counts guests currently heading to or queuing at a ride (keeps queues short and spreads guests across all rides). */
  _qCount(kind) {
    const to = kind === 'coaster' ? 'toCoaster' : kind === 'ferris' ? 'toFerris' : 'toCarousel';
    const q = kind === 'coaster' ? 'queueC' : kind === 'ferris' ? 'queueF' : 'queueK';
    let n = 0; for (const o of this.list) if (o.state === to || o.state === q) n++;
    return n;
  }
  /** Picks a stroll point far from other guests so nobody clumps in one corner. */
  _spreadStroll() {
    let best = STROLL[0], bestScore = -1;
    for (let k = 0; k < 6; k++) {
      const p = STROLL[(Math.random() * STROLL.length) | 0];
      let minD = 99;
      for (const o of this.list) { if (o.state.startsWith('ride')) continue; const d = Math.hypot(o.x - p[0], o.z - p[1]); if (d < minD) minD = d; }
      if (minD > bestScore) { bestScore = minD; best = p; }
    }
    return best;
  }
  /** Next activity: enforces ride rotation (Coaster -> Ferris -> Carousel), caps queues, and spreads guests across the park. */
  _next(g) {
    g.dec = null; g.queueT = 0;
    if (g.todo <= 0) { g.state = 'exit'; this._go(g, GATE_IN[0] + (Math.random() - 0.5) * 2.4, GATE_IN[1] + 1); return; }
    g.todo--;
    const last = g.lastAct || '';
    if (!g.rode) g.rode = { coaster: false, ferris: false, carousel: false };
    // reset ride checklist once the guest has ridden all 3 open rides so they keep rotating
    const openRides = [];
    if (this.coasterOn) openRides.push('coaster');
    if (this.ferrisOn) openRides.push('ferris');
    if (this.carouselOn) openRides.push('carousel');
    if (openRides.length && openRides.every((k) => g.rode[k])) for (const k of openRides) g.rode[k] = false;

    // 1) Prioritize an uncrowded ride the guest hasn't ridden yet (and never the same ride twice in a row)
    const caps = { coaster: 5, ferris: 4, carousel: 4 };
    const avail = openRides.filter((k) => k !== last && this._qCount(k) < caps[k]);
    const fresh = avail.filter((k) => !g.rode[k]);
    const ridePool = fresh.length ? fresh : avail;
    if (ridePool.length && Math.random() < (fresh.length ? 0.68 : 0.45)) {
      // pick the ride with the shortest current queue for balanced park-wide distribution
      ridePool.sort((a, b) => this._qCount(a) - this._qCount(b) + (Math.random() - 0.5) * 0.8);
      const pick = ridePool[0], idx = this._qCount(pick);
      g.lastAct = pick;
      if (pick === 'coaster') {
        g.state = 'toCoaster'; this.emote(g, 'coaster');
        this._go(g, COASTER_Q[0] - (idx % 2) * 0.9, COASTER_Q[1] - 1.6 + idx * 0.95);
      } else if (pick === 'ferris') {
        g.state = 'toFerris';
        this._go(g, FERRIS_Q[0] - 1.6 + idx * 1.1, FERRIS_Q[1] + 0.25 + (idx % 2) * 0.6);
      } else {
        g.state = 'toCarousel';
        const ang = -0.55 + idx * 0.42;
        this._go(g, CAROUSEL.x + Math.sin(ang) * (CAROUSEL.stage + 1.05), CAROUSEL.z + Math.cos(ang) * (CAROUSEL.stage + 1.05));
      }
      return;
    }

    // 2) Placed interactive decor (bench, fountain, flower arch, candy cart) — never twice in a row
    if (last !== 'decor' && this._decorVisit(g)) { g.lastAct = 'decor'; return; }

    // 3) Uncrowded snack stall (max 2 guests per booth, never twice in a row)
    if (last !== 'snack' && Math.random() < 0.55) {
      const openStalls = SNACKS.filter((s) => this.list.filter((o) => (o.state === 'toSnack' || o.state === 'snack') && o.snack === s.id).length < 2);
      if (openStalls.length) {
        const s = openStalls[(Math.random() * openStalls.length) | 0];
        const cnt = this.list.filter((o) => (o.state === 'toSnack' || o.state === 'snack') && o.snack === s.id).length;
        g.snack = s.id; g.lastAct = 'snack'; g.state = 'toSnack';
        this._go(g, s.x + (Math.random() - 0.5) * 0.4, s.z + (cnt ? 0.85 : -0.65));
        return;
      }
    }

    // 4) Fallback: stroll to the least-crowded point in the park
    const p = this._spreadStroll(); g.lastAct = 'stroll'; g.state = 'stroll';
    this._go(g, p[0] + (Math.random() - 0.5) * 1.2, p[1] + (Math.random() - 0.5) * 1.2);
  }

  /** Coaster dispatch: seats queued guests (seat 0 stays free when the player rides; any guest in seat 0 is moved). Returns riders seated. */
  boardCoaster(playerRides) {
    if (playerRides && this.coasterSeats[0]) {
      const g = this.coasterSeats[0]; this.coasterSeats[0] = null;
      const alt = this.coasterSeats.findIndex((s, i) => i > 0 && s === null);
      if (alt > 0) { this.coasterSeats[alt] = g; g.seat = alt; }
      else { g.state = 'idle'; g.seat = -1; g.x = 11.0; g.z = 6.2; g.wait = 0.5; }
    }
    let n = 0;
    for (const g of this.list) {
      if (g.state !== 'queueC') continue;
      const seat = this.coasterSeats.findIndex((s, i) => s === null && !(playerRides && i === 0)); if (seat < 0) break;
      this.coasterSeats[seat] = g; g.state = 'rideC'; g.seat = seat; n++;
    }
    return n;
  }
  /** Steps any NPC out of Ferris cabin `cabin` when the player boards it so nobody clips inside the player camera. */
  clearFerrisCabin(cabin) {
    for (const g of this.list) {
      if (g.state !== 'rideF' || g.cabin !== cabin) continue;
      g.state = 'idle'; g.wait = 0.5; g.x = FERRIS.x + (g.side ? 0.6 : -0.6); g.z = FERRIS.z + 3.2;
    }
    this.ferrisSeats[cabin] = 0;
  }
  /** Coaster back at the station: riders step off at the gate; returns how many. */
  unloadCoaster() {
    let n = 0;
    this.coasterSeats.forEach((g, i) => {
      if (!g) return;
      this.coasterSeats[i] = null; g.state = 'idle'; g.seat = -1;
      if (g.rode) g.rode.coaster = true; g.lastAct = 'coaster';
      g.x = 9.5 + (i % 3) * 0.85; g.z = 4.6 + Math.floor(i / 3) * 1.05; clampGround(g, this.boxes);
      g.wait = 0.15 + (i % 4) * 0.18; g.jump = 0.6; this.emote(g, Math.random() < 0.5 ? 'star' : 'wow'); n++;
      if (this.onPay) this.onPay('ride', g);
    });
    return n;
  }
  /** Coaster drop: every rider throws hands up; a few show a bubble. Returns riders. */
  coasterCheer() {
    let n = 0; for (const g of this.coasterSeats) if (g) { n++; g.clap = 0; if (Math.random() < 0.45) this.emote(g, Math.random() < 0.5 ? 'wow' : 'coaster'); }
    return n;
  }
  /** Firework burst: guests nearby stop to look up and clap. */
  cheerFireworks() { for (const g of this.list) if ((g.state === 'stroll' || g.state === 'idle' || g.state === 'snack' || g.state.startsWith('queue')) && Math.random() < 0.35) { g.clap = 1.2 + Math.random() * 0.6; if (Math.random() < 0.4) this.emote(g, Math.random() < 0.5 ? 'wow' : 'sparkle'); } }
  /** Ferris riders near the hero's cabin wave back (returns how many). */
  waveFerris(cabin) { let n = 0; for (const g of this.list) if (g.state === 'rideF' && Math.abs(g.cabin - cabin) <= 3) { g.wave = 1.6; this.emote(g, 'heart'); n++; } return n; }

  update(dt, t, coaster, ferris, carousel) {
    this.t = t; this._dt = dt; const r = Math.random, av = this.avoid;
    for (let i = this.list.length - 1; i >= 0; i--) {
      const g = this.list[i]; g.phase += dt;
      if (g.clap > 0) g.clap -= dt;
      if (g.jump > 0) g.jump = Math.max(0, g.jump - dt);
      if (g.wave > 0) g.wave -= dt;
      if (g.fived > 0) g.fived -= dt;
      if (g.emo) { g.emoA += dt; if (g.emoA > EMO_T) g.emo = null; }
      if (g.state === 'rideC' || g.state === 'rideF') continue;
      if (g.state === 'rideCarousel') { this._carouselRide(g, dt, carousel); continue; }
      // the hero walks by: a glance, sometimes a wave and a bubble (cooldown so it never spams)
      g.glance = 0; g.waveCd -= dt;
      if (av) {
        const hx = av.x - g.x, hz = av.z - g.z, hd = Math.hypot(hx, hz);
        if (hd < 3.5) {
          let rel = Math.atan2(-hx, -hz) - g.yaw; rel = Math.atan2(Math.sin(rel), Math.cos(rel)); g.glance = Math.max(-1.0, Math.min(1.0, rel));
          if (g.waveCd <= 0 && g.state !== 'enter') { g.waveCd = 12 + r() * 8; if (r() < 0.6) { g.wave = 1.4; this.emote(g, r() < 0.5 ? 'wave' : 'heart'); } }
        }
      }
      if (g.clap > 0 && g.state !== 'enter' && g.state !== 'exit' && !g.state.startsWith('queue')) continue;
      if (g.wait > 0) {
        g.wait -= dt;
        if (g.state === 'wishF' && g.dec && !g.tossed && g.wait < 1.0) { g.tossed = true; this.emote(g, r() < 0.5 ? 'sparkle' : 'star'); if (this.onPay) this.onPay('fountain', g); }
        if (g.wait <= 0) {
          if (g.state === 'snack') { if (this.onPay) this.onPay('snack', g); g.hold = g.snack; this.emote(g, g.snack === 'popcorn' ? 'popcorn' : 'heart'); }
          if (g.state === 'sitBench' && g.dec) { const d = g.dec; g.x = d.x - Math.sin(d.r || 0) * 0.7 + Math.cos(d.r || 0) * 0.35 * g.slot; g.z = d.z - Math.cos(d.r || 0) * 0.7 - Math.sin(d.r || 0) * 0.35 * g.slot; } // stand up in front of the bench
          if (g.state === 'idle' || g.state === 'snack' || g.state === 'sitBench' || g.state === 'wishF' || g.state === 'poseArch') this._next(g);
        }
        continue;
      }
      if (g.state === 'queueC' || g.state === 'queueF' || g.state === 'queueK') {
        // lively queue + patience timeout (never stuck forever in one queue)
        g.queueT = (g.queueT || 0) + dt;
        if (g.queueT > 11.5) { this._next(g); continue; }
        if (r() < dt * 0.12 && g.jump <= 0) g.jump = 0.5;
        if (r() < dt * 0.06 && g.clap <= 0) g.clap = 0.9;
      }
      if (g.state === 'queueC') { g.yaw = Math.atan2(-(13 - g.x), -(5.4 - g.z)); continue; }
      if (g.state === 'queueK') {
        const seat = carousel && carousel.speed > 0.1 ? CAROUSEL_SEATS.find((k) => !this.carouselSeats[k] && !(carousel.broken && carousel.broken.has(k))) : undefined;
        if (seat !== undefined) { this.carouselSeats[seat] = g; g.state = 'rideCarousel'; g.seat = seat; g.rideT = 0; g.queueT = 0; g.fromX = g.x; g.fromZ = g.z; continue; }
        g.yaw = Math.atan2(-(CAROUSEL.x - g.x), -(CAROUSEL.z - g.z)); continue;
      }
      if (g.state === 'queueF') {
        if (ferris && Math.abs(ferris.speed) > 0.05) {
          const step = (Math.PI * 2) / FERRIS.cabins, b = ((Math.round(-ferris.angle / step) % 12) + 12) % 12;
          const a = ferris.angle + b * step - Math.PI / 2;
          if (Math.abs(Math.atan2(Math.sin(a + Math.PI / 2), Math.cos(a + Math.PI / 2))) < 0.15 && this.ferrisSeats[b] < 2 && !(this.playerCabin === b)) {
            g.state = 'rideF'; g.cabin = b; g.side = this.ferrisSeats[b]++; g.rideT = 0; g.queueT = 0; continue;
          }
        }
        g.yaw = Math.atan2(-(FERRIS.x - g.x), -(FERRIS.z - g.z)); continue;
      }
      // walking
      if (!g.path.length) {
        if (g.state === 'enter') { g.jump = 0.8; g.wait = 0.9; g.state = 'idle'; this.emote(g, g.vip ? 'star' : r() < 0.5 ? 'party' : 'heart'); if (this.onPay) this.onPay('ticket', g); }
        else if (g.state === 'toCoaster') g.state = 'queueC';
        else if (g.state === 'toFerris') g.state = 'queueF';
        else if (g.state === 'toCarousel') g.state = 'queueK';
        else if (g.state === 'toSnack') { g.state = 'snack'; g.wait = 2.5 + r() * 1.5; g.yaw = g.dec ? Math.atan2(-(g.dec.x - g.x), -(g.dec.z - g.z)) : g.snack === 'popcorn' ? -Math.PI / 2 : Math.PI / 2; }
        else if (g.state === 'toBench' && g.dec) { // sit: hips on the slats (seat top 0.45 m over the 0.09 plaza), facing out
          const d = g.dec; g.state = 'sitBench'; g.wait = 4 + r() * 2; g.yaw = d.r || 0;
          g.x = d.x - Math.sin(d.r || 0) * 0.08 + Math.cos(d.r || 0) * 0.35 * g.slot; g.z = d.z - Math.cos(d.r || 0) * 0.08 - Math.sin(d.r || 0) * 0.35 * g.slot;
          this.emote(g, r() < 0.5 ? 'heart' : 'popcorn');
        }
        else if (g.state === 'toFountain' && g.dec) { g.state = 'wishF'; g.wait = 2.2; g.tossed = false; g.wave = 1.0; g.yaw = Math.atan2(-(g.dec.x - g.x), -(g.dec.z - g.z)); }
        else if (g.state === 'toArch' && g.dec) { g.state = 'poseArch'; g.wait = 2.5 + r(); g.yaw = Math.atan2(-(g.dec.x - g.x), -(g.dec.z - g.z)) + Math.PI; g.clap = 1.0; g.jump = 0.5; this.emote(g, r() < 0.5 ? 'wow' : 'heart'); }
        else if (g.state === 'exit') { this._drop(g); this.list.splice(i, 1); this._retint(); continue; }
        else { g.state = 'idle'; g.wait = 1.5 + r() * 3; }
        continue;
      }
      const [tx, tz] = g.path[0], dx = tx - g.x, dz = tz - g.z, d = Math.hypot(dx, dz);
      const arrive = g.path.length > 1 ? 0.55 : 0.38;
      if (d < arrive) { g.path.shift(); g.stuckT = 0; g.sx = g.x; g.sz = g.z; continue; }
      let ux = dx / d, uz = dz / d;
      // steer smoothly around the hero (tangential sidestep so nobody gets pushed back into an endless loop)
      if (av) {
        const ax = g.x - av.x, az = g.z - av.z, ad = Math.hypot(ax, az);
        if (ad < 1.9 && ad > 1e-3) {
          const k = ((1.9 - ad) / 1.9) * 1.1, side = (i % 2 ? 1 : -1);
          ux += (ax / ad) * k * 0.65 - (az / ad) * k * 0.65 * side;
          uz += (az / ad) * k * 0.65 + (ax / ad) * k * 0.65 * side;
          const n = Math.hypot(ux, uz) || 1; ux /= n; uz /= n;
        }
      }
      const fast = g.state === 'toCoaster' || g.state === 'toFerris' || g.state === 'toCarousel' ? 1.22 : 1; // excited jog to rides
      const st = Math.min(d, g.speed * fast * dt); g.x += ux * st; g.z += uz * st;
      if (fast > 1 && g.jump <= 0 && r() < dt * 0.7) g.jump = 0.45;
      const want = Math.atan2(-ux, -uz); let dy = want - g.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); g.yaw += dy * (1 - Math.exp(-dt * 8));
      g.walking = true;
      // stuck watchdog: if blocked by a landmark or crowd for 1.6 s, re-route to a fresh activity
      g.stuckT = (g.stuckT || 0) + dt;
      if (g.stuckT > 1.6) {
        if (Math.hypot(g.x - (g.sx ?? g.x), g.z - (g.sz ?? g.z)) < 0.3) {
          if (g.state === 'exit') { this._drop(g); this.list.splice(i, 1); this._retint(); continue; }
          g.path.length = 0; this._next(g); continue;
        }
        g.stuckT = 0; g.sx = g.x; g.sz = g.z;
      }
    }
    // guests keep comfortable personal space apart (no clumping or overlapping), never pushed into a landmark or off the deck
    const L = this.list, onGround = (g) => !g.state.startsWith('ride') && g.state !== 'sitBench', min = 0.92, min2 = min * min;
    for (let a = 0; a < L.length; a++) for (let b = a + 1; b < L.length; b++) {
      const A = L[a], B = L[b]; if (!onGround(A) || !onGround(B)) continue;
      const dx = B.x - A.x, dz = B.z - A.z, d2 = dx * dx + dz * dz;
      if (d2 < min2) { const d = Math.sqrt(d2), ux = d > 1e-4 ? dx / d : Math.cos(a + b), uz = d > 1e-4 ? dz / d : Math.sin(a + b), k = (min - d) * 0.5; A.x -= ux * k; A.z -= uz * k; B.x += ux * k; B.z += uz * k; clampGround(A, this.boxes); clampGround(B, this.boxes); }
    }
    // ferris riders: one revolution, then step off when their cabin is back at the bottom
    for (const g of this.list) if (g.state === 'rideF') {
      g.rideT += dt;
      const rev = ferris && Math.abs(ferris.speed) > 0.01 ? (Math.PI * 2) / Math.abs(ferris.speed) : 1e9;
      const a = ferris.angle + g.cabin * ((Math.PI * 2) / FERRIS.cabins) - Math.PI / 2;
      if (g.rideT > rev * 0.85 && Math.abs(Math.atan2(Math.sin(a + Math.PI / 2), Math.cos(a + Math.PI / 2))) < 0.16) {
        this.ferrisSeats[g.cabin] = Math.max(0, this.ferrisSeats[g.cabin] - 1); g.state = 'idle'; g.wait = 0.2 + Math.random() * 0.3;
        if (g.rode) g.rode.ferris = true; g.lastAct = 'ferris';
        g.x = FERRIS.x + (g.side ? 1.1 : -1.1); g.z = FERRIS.z + 3.4 + Math.random() * 0.8; clampGround(g, this.boxes);
        this.emote(g, 'heart'); if (this.onPay) this.onPay('ferris', g);
      }
    }
    this._pose(coaster, ferris, carousel);
  }
  _drop(g) { for (const k in this.carouselSeats) if (this.carouselSeats[k] === g) this.carouselSeats[k] = null; }
  /** Carousel rider: hop on (0.6 s lerp to the saddle), ride 12-16 s, hop off at the rim and tip. */
  _carouselRide(g, dt, carousel) {
    g.rideT += dt; g.rideLen = g.rideLen || 12 + Math.random() * 4;
    if (!carousel || g.rideT > g.rideLen) {
      this.carouselSeats[g.seat] = null; const a = carousel ? carousel.rot + (g.seat / 8) * Math.PI * 2 : 0;
      g.x = CAROUSEL.x + Math.sin(a) * (CAROUSEL.stage + 0.7); g.z = CAROUSEL.z + Math.cos(a) * (CAROUSEL.stage + 0.7); clampGround(g, this.boxes);
      g.state = 'idle'; g.seat = -1; g.rideLen = 0; g.wait = 0.2 + Math.random() * 0.3; g.jump = 0.6;
      if (g.rode) g.rode.carousel = true; g.lastAct = 'carousel';
      this.emote(g, Math.random() < 0.5 ? 'star' : 'heart'); if (this.onPay) this.onPay('carousel', g);
      return;
    }
    if (Math.random() < dt * 0.25 && g.wave <= 0) g.wave = 1.2; // one arm up while riding
  }
  _retint() { for (let i = 0; i < this.list.length; i++) this._tint(i); }

  /** Builds the instance matrices from each guest's state (pelvis root + clamped joint swings). */
  _pose(coaster, ferris, carousel) {
    const R = this._root, M4 = this._m, q = this._q, e = this._e, v = this._v, s = this._s, t = this.t, dt = this._dt, T1 = this._t1, T2 = this._t2, T3 = this._t3;
    const set = (im, idx, local) => { M4.multiplyMatrices(R, local); im.setMatrixAt(idx, M4); };
    const L = this._L;
    const limb = (px, py, pz, rx, rz, ry = 0) => { e.set(rx, ry, rz); q.setFromEuler(e); v.set(px, py, pz); return L.compose(v, q, s); };
    const nHat = { cap: 0, cone: 0, crown: 0 }, nHeld = { candy: 0, popcorn: 0, balloon: 0 }; let nE = 0;
    const lerp = 1 - Math.exp(-dt * 12);
    this.list.forEach((g, i) => {
      let seated = false, straddle = false, armsUp = 0, clap = g.clap > 0 ? 1 : 0, dance = 0;
      if (g.state === 'rideC' && coaster) {
        const k = Math.floor(g.seat / 4), j = g.seat % 4;
        coaster.seatMatrix(k, j, R); R.multiply(T1.makeTranslation(0, -0.24, 0.05)).multiply(T2.makeScale(0.6, 0.6, 0.6)); // the blocky guests sit two to a 0.95 m bench, shoulders above the car rim
        seated = true; armsUp = coaster.sim.v > 7.5 || coaster.sim.dropped && coaster.sim.v > 6 ? 1 : 0;
      } else if (g.state === 'rideF' && ferris) {
        // seated on the cabin bench in the cabin's own frame, so riders rock with its tilt and sway and never leave it
        ferris.cabinMatrix(g.cabin, R); R.multiply(T3.makeTranslation(g.side ? 0.34 : -0.34, -2.14, -0.08)).multiply(T1.makeRotationY(Math.PI + (g.side ? -0.4 : 0.4))).multiply(T2.makeScale(0.68, 0.68, 0.68)); // head and shoulders in the open band between the low tub and the roof
        seated = true; armsUp = Math.sin(t * 0.8 + i) > 0.85 || g.wave > 0 ? 1 : 0;
      } else if (g.state === 'rideCarousel' && carousel) {
        // astride the horse: hop on from the queue spot, then bob with the horse (saddle top 0.38 above its origin)
        carousel.horsePos(g.seat, this._hp); const a = carousel.rot + (g.seat / 8) * Math.PI * 2 - Math.PI / 2, k = Math.min(1, g.rideT / 0.6), sc = 0.72;
        const y = this._hp.y + 0.36 - 0.62 * sc, hop = Math.sin(k * Math.PI) * 0.6;
        const bx = Math.sin(a) * 0.18, bz = Math.cos(a) * 0.18; // 0.18 m behind the brass pole (horse local +Z), hands on the pole
        v.set(g.fromX + (this._hp.x + bx - g.fromX) * k, (y + hop) * k + GROUND_Y * (1 - k), g.fromZ + (this._hp.z + bz - g.fromZ) * k);
        q.setFromEuler(e.set(0, a, 0)); s.setScalar(sc * g.s); R.compose(v, q, s); s.setScalar(1);
        seated = straddle = k >= 1; g.x = v.x; g.z = v.z; g.yaw = a;
      } else {
        const moving = !!(g.path.length && g.wait <= 0 && !(g.clap > 0)) && !g.state.startsWith('queue') && g.state !== 'snack' && g.state !== 'idle';
        dance = this.party && !moving && !g.state.startsWith('queue') && g.state !== 'enter' ? 1 : 0;
        const bob = moving ? Math.abs(Math.sin(g.phase * (g.state === 'toCoaster' ? 9 : 7))) * 0.05 : g.state.startsWith('queue') ? Math.abs(Math.sin(t * 4 + g.phase)) * 0.03 : dance ? Math.abs(Math.sin(t * 6 + i)) * 0.1 : 0;
        const jl = g.jump > 0.5 ? 0.8 : 0.5, jy = g.jump > 0 ? Math.sin(Math.max(0, jl - g.jump) / jl * Math.PI) * 0.35 : 0;
        const onBench = g.state === 'sitBench' && g.wait > 0;
        q.setFromEuler(e.set(0, g.yaw + (dance && !onBench ? Math.sin(t * 3 + i) * 0.5 : 0), 0));
        v.set(g.x, onBench ? BENCH_SEAT_Y - 0.6 * g.s : groundY(g.x, g.z) + bob + jy, g.z); s.setScalar(g.s); R.compose(v, q, s); s.setScalar(1);
        if (onBench) seated = true;
        g.moving = moving;
      }
      const upT = clap || armsUp || (dance && Math.sin(t * 3 + i) > 0) ? 1 : 0;
      g.armsUp += (upT - g.armsUp) * lerp;
      set(this.mTorso, i, L.identity());
      const lookUp = g.state.startsWith('queue') && Math.sin(t * 0.6 + g.phase) > 0.6 ? 0.25 : 0;
      const hp = clap ? CHEER_HEAD_PITCH : lookUp || Math.sin(t * 0.7 + i) * 0.08, hy = g.glance || 0;
      this._H.copy(limb(0, 1.18, 0, hp, Math.sin(t * 0.43 + i * 1.7) * 0.06, hy)); set(this.mHead, i, this._H); set(this.mHair, i, this._H);
      if (g.hat) { const im = this.hats[g.hat], n = nHat[g.hat]++; if (n < im.instanceMatrix.count) { set(im, n, this._H); im.setColorAt(n, this._c.set(g.hat === 'crown' ? 0xffc83a : g.hatCol)); } }
      const sw = g.moving ? Math.sin(g.phase * 7) * 0.45 : 0;
      for (const sd of [-1, 1]) {
        const waving = g.wave > 0 && sd > 0, up = waving ? 1 : g.armsUp, clapSw = clap ? Math.sin(t * 16) * 0.25 : 0;
        let [rx, rz] = armPose(sd, up, clap && !waving, clapSw, seated, sw);
        if (waving) rz = sd * (0.35 + Math.sin(t * 12) * 0.25); // a hello wave: the raised hand swings side to side
        if (g.hold && sd > 0 && !waving && up < 0.5) { rx = Math.max(rx, 0.9); } // hold the snack out in front
        set(this.mArm, i * 2 + (sd > 0 ? 1 : 0), limb(sd * 0.315, 1.12, 0, rx, rz));
        if (sd > 0 && g.hold) {
          this._A.copy(M4); const im = this.held[g.hold], n = nHeld[g.hold]++;
          if (n < MAXG) {
            if (g.hold === 'balloon') { M4.copy(this._A).multiply(T3.makeTranslation(0, -0.56, 0)); v.setFromMatrixPosition(M4); T1.makeRotationZ(Math.sin(t * 1.3 + i) * 0.12); T1.setPosition(v); T1.multiply(T2.makeScale(g.s, g.s, g.s)); im.setMatrixAt(n, T1); }
            else { M4.copy(this._A).multiply(T3.makeTranslation(0, -0.58, -0.04)); M4.multiply(T1.makeRotationX(-rx * 0.85)); im.setMatrixAt(n, M4); }
            im.setColorAt(n, this._c.set(g.hold === 'balloon' ? g.hatCol : 0xffffff));
          }
        }
        const lx = straddle ? 0.45 : seated ? 1.3 : dance ? Math.sin(t * 6 + i + sd) * 0.3 : -sd * sw; // straight block legs: a little under 90 deg keeps the sneakers inside the car
        set(this.mLeg, i * 2 + (sd > 0 ? 1 : 0), limb(sd * 0.11, 0.62, 0, Math.max(-0.7, Math.min(1.6, lx)), straddle ? sd * 0.5 : 0));
      }
      // emote bubble above the head (head top ~1.75 m at scale 1), billboarded in the shader
      if (g.emo && nE < MAXE) {
        const sc = emoteScale(g.emoA); if (sc > 0.01) {
          v.set(0, 2.15 + Math.sin(g.emoA * 4) * 0.04, 0).applyMatrix4(R); T1.makeTranslation(v.x, v.y, v.z); this.emotes.setMatrixAt(nE, T1);
          const c = EMOTES[g.emo]; this.aCell.setXYZ(nE, c[0], c[1], sc); nE++;
        }
      }
    });
    for (const k in this.hats) { const im = this.hats[k], c = nHat[k]; im.count = c; im.visible = c > 0; if (c > 0) { im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; } }
    for (const k in this.held) { const im = this.held[k], c = Math.min(MAXG, nHeld[k]); im.count = c; im.visible = c > 0; if (c > 0) { im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; } }
    this.emotes.count = nE; this.emotes.visible = nE > 0; if (nE) { this.emotes.instanceMatrix.needsUpdate = true; this.aCell.needsUpdate = true; }
    this._sync();
  }
  _sync() {
    const n = this.list.length;
    this.mTorso.count = this.mHead.count = this.mHair.count = n; this.mArm.count = this.mLeg.count = n * 2;
    for (const im of [this.mTorso, this.mHead, this.mHair, this.mArm, this.mLeg]) { im.instanceMatrix.needsUpdate = true; im.visible = n > 0; }
    if (!n) { for (const im of [...Object.values(this.hats), ...Object.values(this.held), this.emotes]) { im.count = 0; im.visible = false; } }
  }
}
