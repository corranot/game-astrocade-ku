// Blueprint Builder — "My Town": every finished house stays in the neighbourhood behind the plot.
// Pure layout + ambience timing (no window/document/lib/THREE access).

export const TOWN_MAX = 30;
const PALETTE = [
  ['#f7e3c3', '#e2574c'],
  ['#cfe8ff', '#3d6fd8'],
  ['#ffe9a8', '#8a5a3b'],
  ['#e6f5d8', '#2f8f6a'],
  ['#ffd6e0', '#c2427a'],
  ['#e9e1ff', '#6b4fd1'],
  ['#fff4e0', '#f29c38'],
];

function hash(i) {
  let h = (i * 2654435761) >>> 0;
  h ^= h >>> 15;
  h = Math.imul(h, 2246822519) >>> 0;
  h ^= h >>> 13;
  return (h >>> 0) / 4294967296;
}

/**
 * Deterministic town lot for house #i: two arcs behind the build plot (negative z), clear of
 * the camera-side yard (z > 0). `clear` = the plot's half-extent the lots must stay outside.
 */
export function townLot(i, clear = 6) {
  const ring = i < 12 ? 0 : i < 22 ? 1 : 2;
  const k = ring === 0 ? i : ring === 1 ? i - 12 : i - 22;
  const n = ring === 0 ? 12 : ring === 1 ? 10 : 8;
  const r = Math.max(clear + 6, 13) + ring * 5.5;
  // spread over a 200° arc centred behind the plot, alternate left/right from the middle
  const order = k % 2 === 0 ? k / 2 : -(k + 1) / 2;
  const span = (200 * Math.PI) / 180;
  const a = Math.PI + (order / n) * span + (hash(i + 7) - 0.5) * 0.08;
  const x = Math.sin(a) * r;
  const z = Math.cos(a) * r;
  const [wall, roof] = PALETTE[Math.floor(hash(i) * PALETTE.length)];
  return {
    x,
    z,
    rot: Math.atan2(-x, -z) + (hash(i + 3) - 0.5) * 0.4, // roughly facing the plot
    w: 1.3 + hash(i + 11) * 0.6,
    h: 1.0 + hash(i + 13) * 0.7,
    wall,
    roof,
  };
}

export function townLots(count, clear) {
  const n = Math.max(0, Math.min(TOWN_MAX, Math.floor(Number(count) || 0)));
  return Array.from({ length: n }, (_, i) => townLot(i, clear));
}

/** Seconds until the next ambience cue (birds by day, crickets at night). r ∈ [0,1). */
export function ambienceGap(r, night) {
  return night ? 1.2 + r * 2.2 : 2.5 + r * 5;
}
