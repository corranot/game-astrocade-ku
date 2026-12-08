/**
 * Floor is Lava: Pajama Party Jump! — tuning values, room layouts and round stages.
 * Every gameplay number lives here; game_config.json keys of the same name override CFG.
 */
export const CFG = {
  moveSpeed: 6, jumpSpeed: 10, gravityUp: 22, gravityDown: 34,
  coyote: 0.12, buffer: 0.12, stepUp: 0.45,
  camDist: 8, camHeight: 4.4, camYawSpeed: 0.008,
  lavaHit: 0.2, lavaBounce: 8.5,
  countdown: 14, firstCountdown: 20, warn: 7, rise: 4, hold: 4,
  bots: 10, sfxVolume: 1.0,
};

/** Palette: sunny day bedroom, candy furniture, hot orange lava. */
export const PAL = {
  sky: 0x9fd8ff, wall: 0xbfe6ff, rug: 0xff8fc8, wood: 0xd99a5b, cream: 0xfff2d6, gold: 0xffc83d,
  coral: 0xff5a36, blue: 0x4a7cff, mint: 0x6fd48a, pink: 0xff7eb3, purple: 0x9b6cff, teal: 0x2ec4c4,
  dark: 0x2b2350, white: 0xffffff,
};

/** Seeded RNG (mulberry32). */
export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Bedroom layout: walkable boxes {x,z,w,d,top,kind,color}. The player is toy-sized, furniture is huge.
 * Each step of the climb is at most 1.7 up and 2.6 across from the one before (checked in tests).
 */
const BEDROOM = [
  { x: -4, z: 2, w: 2.6, d: 2.2, top: 1.2, kind: 'toybox', color: PAL.blue },
  { x: -7, z: 0, w: 1.8, d: 2, top: 0.9, kind: 'books', color: PAL.coral },
  { x: 4, z: 3, w: 2.4, d: 2.4, top: 1.1, kind: 'pouf', color: PAL.pink },
  { x: 1, z: 7, w: 2.2, d: 2.2, top: 1.0, kind: 'books', color: PAL.mint },
  { x: 8.5, z: -3.5, w: 5, d: 7, top: 2.4, kind: 'bed', color: PAL.purple },
  { x: -7, z: -4, w: 2.2, d: 2.2, top: 2.3, kind: 'chair', color: PAL.teal },
  { x: -7, z: -8.5, w: 6, d: 3, top: 3.9, kind: 'desk', color: PAL.wood },
  { x: 12, z: -8.6, w: 2.2, d: 2.2, top: 3.8, kind: 'nightstand', color: PAL.wood },
  { x: -5, z: -9, w: 1.6, d: 1.6, top: 5.3, kind: 'books', color: PAL.blue, on: 3.9 },
  { x: 12, z: -8.6, w: 1.4, d: 1.4, top: 5.4, kind: 'lamp', color: PAL.gold },
  { x: -1.6, z: -9.8, w: 4, d: 1.8, top: 6.7, kind: 'shelf', color: PAL.white },
  { x: 9, z: -12.6, w: 4.4, d: 3, top: 7.0, kind: 'wardrobe', color: PAL.pink },
];

/** Rooms in the vote: name key, layout, wall and rug colours. Toy Room is the bedroom mirrored and recoloured. */
export const ROOMS = [
  { key: 'rBed', wall: 0xbfe6ff, rug: 0xff8fc8, boxes: BEDROOM },
  { key: 'rToy', wall: 0xffe6a8, rug: 0x8fe0b8, boxes: BEDROOM.map((b, i) => ({ ...b, x: -b.x, color: [PAL.mint, PAL.gold, PAL.blue, PAL.pink, PAL.teal, PAL.coral][i % 6] })) },
];

/**
 * Round stages: lava heights. Round 1 stops at stage 3 so a first round is easy to win;
 * later rounds go to the top. Warn time shrinks a little each round, never below 4 s.
 */
export const STAGES = [0.5, 1.9, 3.4, 4.8, 6.1];
export function roundPlan(round) {
  const stages = round === 0 ? STAGES.slice(0, 3) : STAGES.slice();
  const warn = Math.max(4, CFG.warn - Math.min(3, round * 0.5));
  return { stages, warn, countdown: round === 0 ? CFG.firstCountdown : CFG.countdown };
}

/** Horizontal gap between two boxes (0 when they overlap). */
export function gap(a, b) {
  const gx = Math.max(0, Math.abs(a.x - b.x) - (a.w + b.w) / 2);
  const gz = Math.max(0, Math.abs(a.z - b.z) - (a.d + b.d) / 2);
  return Math.hypot(gx, gz);
}

/** Can a jumper hop from box a to box b? (floor = {top:0} reaches anything up to 1.7). */
export function reach(a, b) {
  if (a.floor) return b.top <= 1.7;
  if (b.floor) return true;
  return b.top - a.top <= 1.7 && gap(a, b) <= 2.6;
}

/**
 * Shortest hop chain (box indices) from node `from` (-1 = floor) to any box with top > minTop.
 * Prefers the target `want` when given. Returns [] when already safe, null when unreachable.
 */
export function route(boxes, from, minTop, want = -1) {
  const node = (i) => (i < 0 ? { floor: true, top: 0 } : boxes[i]);
  const ok = (i) => i >= 0 && boxes[i].top > minTop && (want < 0 || i === want);
  if (ok(from)) return [];
  const prev = new Map([[from, null]]), q = [from];
  while (q.length) {
    const c = q.shift();
    for (let i = 0; i < boxes.length; i++) {
      if (prev.has(i) || !reach(node(c), boxes[i])) continue;
      prev.set(i, c);
      if (ok(i)) { const p = []; for (let k = i; k !== from; k = prev.get(k)) p.unshift(k); return p; }
      q.push(i);
    }
  }
  return want >= 0 ? route(boxes, from, minTop) : null;
}

/** Bot names: silly, kid-friendly, made up. */
export const NAMES = ['Sunny Sock', 'Bubble Bean', 'Comet Kid', 'Mochi Pop', 'Pixel Puff', 'Jelly Jam', 'Waffle Wiz', 'Noodle Hop', 'Pickle Pal', 'Taco Toes', 'Cloud Cub', 'Zippy Zoe'];
