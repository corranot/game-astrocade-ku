/**
 * Floor is Lava: Pajama Party Jump! — tuning values and level data.
 * Every gameplay number lives here; game_config.json keys of the same name override CFG.
 */
export const CFG = {
  moveSpeed: 5.2, jumpSpeed: 9.2, gravityUp: 22, gravityDown: 34,
  coyote: 0.12, buffer: 0.12, lavaStartY: -0.6,
  camDist: 6.4, camHeight: 5.6, landMagnet: 0.25,
  sfxVolume: 1.0, particles: 18,
};

/** Palette (plan §5). */
export const PAL = {
  blue: 0x4a6cf7, cream: 0xffe8c2, coral: 0xff5a36, gold: 0xffc83d, violet: 0x2b2350,
  pink: 0xff9ec7, mint: 0x8fd16a, wood: 0xc98b55,
};

/** Furniture kinds: collision top is the cushion top; deco parts never collide. */
export const KINDS = ['cushion', 'sofa', 'bed', 'stool', 'books', 'toybox'];

/** Seeded RNG (mulberry32), so every level is the same for every player. */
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

/** Room table: name, wall colour, rug colour, lava rise speed base. */
export const ROOMS = [
  { name: 'Living Room', wall: 0x3a2f6b, rug: 0x5b3d8a },
  { name: 'Bedroom', wall: 0x2f3f6b, rug: 0x3d5b8a },
  { name: 'Kitchen', wall: 0x3f5a4a, rug: 0x4a7a5b },
  { name: 'Playroom', wall: 0x6b2f55, rug: 0x8a3d6b },
  { name: 'Treehouse', wall: 0x2f4a3a, rug: 0x5a4030 },
];
export const LEVELS_PER_ROOM = 6;
export const LEVEL_COUNT = ROOMS.length * LEVELS_PER_ROOM;

/**
 * Build level n (0-based): a winding path of furniture from start to trophy.
 * Level 1 has no rising lava (cannot fail); count, gaps, heights and lava speed ramp up.
 * Returns { room, lavaRise, plats: [{x,z,w,d,top,kind,color,star}] }.
 */
export function makeLevel(n) {
  const r = rng(1000 + n * 7919);
  const room = Math.floor(n / LEVELS_PER_ROOM) % ROOMS.length;
  const k = n % LEVELS_PER_ROOM;
  const count = 15 + Math.min(10, Math.floor(n * 0.5));
  const gap = 2.6 + Math.min(1.2, n * 0.05);
  const colors = [PAL.blue, PAL.cream, PAL.pink, PAL.mint, PAL.wood];
  const plats = [{ x: 0, z: 0, w: 3.2, d: 3.2, top: 0.6, kind: 'rug', color: PAL.cream, star: false }];
  let x = 0, z = 0, top = 0.6, dir = 0;
  for (let i = 1; i < count; i++) {
    dir += (r() - 0.5) * 1.4;
    dir = Math.max(-1.1, Math.min(1.1, dir));
    x += Math.sin(dir) * gap; z -= Math.cos(dir) * gap;
    top = Math.max(0.6, Math.min(0.6 + n * 0.25 + 2, top + (r() - 0.35) * (0.4 + n * 0.03)));
    const size = Math.max(1.5, 2.6 - n * 0.04 - r() * 0.4);
    const kind = KINDS[Math.floor(r() * KINDS.length)];
    plats.push({ x, z, w: size, d: size, top, kind, color: colors[Math.floor(r() * colors.length)], star: i % 2 === 1 });
  }
  z -= gap;
  plats.push({ x, z, w: 3.2, d: 3.2, top: top + 0.2, kind: 'goal', color: PAL.gold, star: false });
  return { room, index: k, lavaRise: n === 0 ? 0 : 0.12 + n * 0.012, plats };
}
