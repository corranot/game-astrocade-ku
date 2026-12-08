/** Tuning values (feel bible draft, M1 greybox). Overridden by window.gameConfig keys. */
export const CFG = {
  moveSpeed: 6, jumpSpeed: 9.5, gravityUp: 22, gravityDown: 34,
  coyote: 0.12, buffer: 0.12, lavaRise: 0.22, lavaStartY: -0.6,
  camDist: 7.5, camHeight: 4.2,
};
/** Levels: platforms [x, z, w, d, h, color], start index, trophy platform index. L1 cannot fail. */
export const LEVELS = [
  { name: 'Living Room', safeStart: 1, lavaRise: 0.0, plats: [
    [0, 0, 3, 3, 0.6, 0x4a6cf7], [0, -4, 2.6, 2, 0.9, 0xffe8c2], [1.5, -8, 2.4, 2.4, 0.7, 0xff9ec7],
    [-0.5, -12, 3, 2, 1.0, 0x4a6cf7], [0, -16, 3, 3, 0.8, 0xffc83d] ] },
  { name: 'Living Room', safeStart: 1, lavaRise: 0.16, plats: [
    [0, 0, 3, 3, 0.6, 0x4a6cf7], [2, -3.8, 2, 2, 0.9, 0xffe8c2], [-1, -7.5, 2, 2, 1.2, 0xff9ec7],
    [1.5, -11, 1.8, 1.8, 1.5, 0x8fd16a], [-1, -14.5, 2, 2, 1.8, 0x4a6cf7], [0, -18.5, 3, 3, 2.0, 0xffc83d] ] },
  { name: 'Living Room', safeStart: 1, lavaRise: 0.2, plats: [
    [0, 0, 3, 3, 0.6, 0x4a6cf7], [-2, -3.6, 1.8, 1.8, 1.0, 0xffe8c2], [1, -6.8, 1.6, 1.6, 1.4, 0xff9ec7],
    [3.5, -9.8, 1.6, 1.6, 1.8, 0x8fd16a], [1, -13, 1.6, 1.6, 2.2, 0x4a6cf7], [-2, -16, 1.8, 1.8, 2.6, 0xff9ec7],
    [0, -20, 3, 3, 3.0, 0xffc83d] ] },
];
