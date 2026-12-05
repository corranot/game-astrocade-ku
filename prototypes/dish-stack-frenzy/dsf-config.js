// PROTOTYPE - NOT FOR PRODUCTION
// Dish Stack Frenzy: every tuning value, the 4 kitchens, dish types, 5 upgrades, 12 dish sets and daily bounties.
// Pure data, no THREE: the logic, progress and tests import it in Node too.

export const LANGS = ['en', 'ar', 'es', 'fr', 'vi', 'hi', 'bn', 'id'];

/** Tuning defaults. The host config (window.gameConfig) is merged over a copy, never written. */
export const DEFAULT_CFG = {
  stack: {
    baseSafeHeight: 4,
    feverSafeHeight: 10,
    spillAngleDeg: 26,
    spillAngleMaxDeg: 32,
    warnAmberDeg: 14,
    warnCoralDeg: 20,
    stiffness: 30,
    damping: 3.2,
    topHeavyGain: 16,
    impulseScale: 22,
    impulseBase: 1.8,
    impulsePerDish: 0.55,
    maxStack: 10
  },
  shift: {
    baseTrips: 5,
    bonusTripThreshold: 5,
    clearBonusCoins: 60,
    coinsPerTripLeft: 20,
    goldenFromShift: 2,
    goldenMult: 2.5,
    masterRushEvery: 3,
    transitionSec: 0.65,
    wrapAutoSec: 9,
    starTrips: [2, 3], // trips left at a clear for 2 and 3 stars (1 star for any clear); a 5+ stack earns a trip back
    rushWaveTrips: 4
  },
  score: {
    dishBase: 60,
    coinDiv: 18,
    minCoins: 4,
    multCap: 14
  },
  fever: {
    durationSec: 8,
    chargePerDish: 0.07,
    megaBonus: 0.12,
    autoFireSec: 1.2,
    goldChefFill: 0.3
  },
  vault: {
    base: 250,
    step: 75,
    streakCap: 7,
    frenzySec: 300,
    hoursAlt: 16
  },
  input: {
    guideSpotMs: 15000, // idle this long in play: the guide hand gets a soft spotlight and one sentence
    swipeDy: 36,
    tapSlop: 10, // px: a press that moves further is a swipe and picks nothing
    tapHoldMs: 220, // a still press with no lift (lost lift) taps after this
    flickV: 0.5, // px/ms: a quick flick up of half swipeDy also shelves
    hitRadius: 27 // px at 360 wide: a dish's own visual radius; the nearest dish to the touch wins, never another one
  },
  camera: {
    fov: 46,
    fovMax: 52,
    pos: [0, 6.2, 6.9],
    look: [0, 1.45, -0.4],
    pitchMax: 24,
    edgePx: 8
  },
  quality: {
    exposure: 0.85,
    // pixel ratio per tier, picked once at boot and never raised mid-play (no sudden blur): smooth 60 fps beats DPR 2
    dprUltra: 1, // the weakest GPUs (PowerVR, Mali-4xx/G3x, Adreno 3xx-50x, software GL)
    dprLow: 1.25, // other budget GPUs, <= 4 cores or <= 3 GB
    dprMed: 1.5, // other phones and tablets
    dprHigh: 2, // desktops
    medShadowEvery: 2, // phones refresh the 512 shadow map every 2nd frame
    emergencyFps: 28, // after emergencyAfterSec of play, two windows in a row under this step down once, one way
    emergencyAfterSec: 4,
    emergencyDpr: 1.15,
    lowFps: 45,
    lowFpsSec: 1.5,
    highFps: 57,
    highFpsSec: 8,
    aniso: 4 // texture anisotropy above the low tier (the low tier uses 1)
  }
};

/** Deep copy of base with every finite number / bool / string of over (same shape) laid on top. */
export function mergeCfg(base, over) {
  const out = Array.isArray(base) ? base.slice() : {};
  for (const k of Object.keys(base)) {
    const b = base[k], o = over && typeof over === 'object' ? over[k] : undefined;
    if (b && typeof b === 'object' && !Array.isArray(b)) out[k] = mergeCfg(b, o);
    else if (Array.isArray(b)) out[k] = Array.isArray(o) && o.length === b.length && o.every((x) => Number.isFinite(x)) ? o.slice() : b.slice();
    else if (typeof b === 'number') out[k] = Number.isFinite(Number(o)) && o !== null && o !== '' && typeof o !== 'boolean' ? Number(o) : b;
    else out[k] = o !== undefined && typeof o === typeof b ? o : b;
  }
  return out;
}

/**
 * Dish types. weight: stack height a dish adds (espresso cups nest, so 2 count as 1). instab: wobble impulse factor.
 * pts: score factor. col: rim colour (each pair differs by dE >= 22, checked in tests).
 */
export const DISHES = {
  plate: { weight: 1, instab: 1, pts: 1, col: '#E25B4B' },
  bowl: { weight: 1, instab: 1, pts: 1, col: '#2FA38F' },
  mug: { weight: 1, instab: 1.05, pts: 1, col: '#347ED6' },
  platter: { weight: 1, instab: 1.1, pts: 1.2, col: '#DF9C28' },
  crystal: { weight: 1, instab: 1.25, pts: 1.8, col: '#43A8C8' },
  espresso: { weight: 0.5, instab: 0.8, pts: 1, col: '#B84C7D' },
  gold: { weight: 1, instab: 1, pts: 1, col: '#E5A924' }
};

/** The 4 kitchens: unlock cost, dish types (= cabinets, left to right), twists and palette. */
export const KITCHENS = [
  { id: 1, cost: 0, mult: 1, types: ['plate', 'bowl', 'mug'], upper: false, gold: false, rush: false,
    pal: { wall: '#E4D9C6', grout: '#D9CDBB', wood: '#C8945C', counter: '#DCCBB3', cab: '#E8DDCB', trim: '#C8945C', accent: '#E86352', floor: '#A97A50' } },
  { id: 2, cost: 320, mult: 1.15, types: ['plate', 'bowl', 'mug', 'platter'], upper: true, gold: false, rush: false,
    pal: { wall: '#EEE6D2', grout: '#D5C8AE', wood: '#B87D4B', counter: '#C9915E', cab: '#6C9A7F', trim: '#E6B33D', accent: '#D66847', floor: '#9C6B45' } },
  { id: 3, cost: 850, mult: 1.3, types: ['plate', 'bowl', 'espresso', 'crystal'], upper: true, gold: false, rush: false,
    pal: { wall: '#E4E6E2', grout: '#C3C8C4', wood: '#3E6670', counter: '#ECE8E0', cab: '#3E6670', trim: '#D4A143', accent: '#E07288', floor: '#5A5650' } },
  { id: 4, cost: 1700, mult: 1.5, types: ['plate', 'bowl', 'mug', 'crystal'], upper: true, gold: true, rush: true,
    pal: { wall: '#DCD3C6', grout: '#C4B9A8', wood: '#5E4332', counter: '#E8E0D4', cab: '#2F8A6B', trim: '#E2A92C', accent: '#E2A92C', floor: '#4A3528' } }
];

/** 5 permanent upgrades, Lv.1 to Lv.5. cost[i] buys level i + 2. */
export const UPGRADES = [
  { id: 'steady', cost: [80, 190, 420, 850] },
  { id: 'trips', cost: [100, 240, 500, 980] },
  { id: 'fever', cost: [90, 220, 460, 900] },
  { id: 'polish', cost: [110, 260, 540, 1050] },
  { id: 'magnet', cost: [140, 320, 640, 1200] }
];
export const MAX_LEVEL = 5;
export const MAGNET_CHANCE = [0, 0.2, 0.35, 0.5, 0.65];

/**
 * 12 dish sets. body/inner/band: glaze colours painted on the procedural texture; pat: pattern painter;
 * perk: passive bonus kind and size.
 */
export const SETS = [
  { id: 'classic', cost: 0, body: '#EDE6DA', inner: '#F1EBE1', band: '#E8C9A8', pat: 'stripe', perk: ['none', 0] },
  { id: 'cobalt', cost: 120, body: '#EEEBE6', inner: '#ECE9E4', band: '#2C3F9A', pat: 'brush', perk: ['score', 5] },
  { id: 'mint', cost: 180, body: '#A9CDB9', inner: '#BBD8C7', band: '#3B2A20', pat: 'speckle', perk: ['coins', 5] },
  { id: 'terracotta', cost: 260, body: '#C8673E', inner: '#E9D9C2', band: '#EBDCC5', pat: 'spiral', perk: ['fever', 6] },
  { id: 'terrazzo', cost: 360, body: '#EAE3D6', inner: '#EAE3D6', band: '#E25B4B', pat: 'terrazzo', perk: ['score', 8] },
  { id: 'sakura', cost: 480, body: '#E7AFBC', inner: '#F0CCD3', band: '#B8506A', pat: 'petal', perk: ['coins', 8] },
  { id: 'checker', cost: 620, body: '#ECE5D8', inner: '#ECE5D8', band: '#22335E', pat: 'checker', perk: ['score', 10] },
  { id: 'jade', cost: 780, body: '#5FA88A', inner: '#8CC6AB', band: '#C99A3C', pat: 'celadon', perk: ['steady', 10] },
  { id: 'copper', cost: 960, body: '#3A3A3E', inner: '#C27A45', band: '#D9915A', pat: 'brushed', perk: ['coins', 12] },
  { id: 'midnight', cost: 1180, body: '#26306A', inner: '#323D80', band: '#E0B640', pat: 'stars', perk: ['fever', 12] },
  { id: 'prism', cost: 1450, body: '#CFE3EC', inner: '#E4D8EE', band: '#9FD4E6', pat: 'prism', perk: ['score', 15] },
  { id: 'royal', cost: 1850, body: '#EEEAE2', inner: '#EEEAE2', band: '#D9A21F', pat: 'gold', perk: ['all', 18] }
];

/** Daily bounty templates: stat counted, target, coin reward. */
export const BOUNTIES = [
  { id: 'mega', stat: 'mega', target: 3, coins: 160 },
  { id: 'loads', stat: 'loads', target: 4, coins: 140 },
  { id: 'fever', stat: 'fever', target: 2, coins: 120 },
  { id: 'points', stat: 'points', target: 8000, coins: 220 },
  { id: 'dishes', stat: 'dishes', target: 60, coins: 150 }
];
export const BOUNTY_WEEKLY = 1500;

/** Stack multiplier table. */
export function mult(n, cap = 14) {
  if (n <= 0) return 0;
  const t = [0, 1, 1.5, 2, 3, 4.5, 6];
  return n <= 6 ? t[n] : Math.min(cap, 6 + (n - 6) * 2);
}

/** GPU name from the renderer's own WebGL context ('' when the browser hides it); no second context is made. */
export function gpuName(gl) {
  try { const e = gl.getExtension('WEBGL_debug_renderer_info'); return String(gl.getParameter(e ? e.UNMASKED_RENDERER_WEBGL : gl.RENDERER) || ''); } catch (err) { return ''; }
}

/** Budget mobile and software GPUs: low = cap the pixel ratio and drop shadows; ultra = the weakest, DPR 1. */
export function lowGpu(name) {
  const n = String(name || '');
  return {
    low: /Mali-(4\d\d|T[678]\d\d|G3\d|G5[127]|G68|G7[12])\b|Adreno \(TM\) (3\d\d|4\d\d|5\d\d|61[02689]|620)\b|PowerVR|\bIMG\b|SwiftShader|llvmpipe|Mesa/i.test(n),
    ultra: /PowerVR|\bIMG\b|Mali-(4\d\d|G3\d)\b|Adreno \(TM\) (3\d\d|4\d\d|50\d)\b|SwiftShader|llvmpipe/i.test(n)
  };
}

/**
 * The quality tier, chosen once at boot: low (budget GPU, <= 4 cores or <= 3 GB), med (other touch devices) or high
 * (desktop), with its pixel-ratio cap. forced (a test hook) picks the tier but keeps the GPU's ultra cap.
 */
export function pickTier({ gpu = '', coarse = false, cores = 4, mem = 4, forced = '' } = {}, q = DEFAULT_CFG.quality) {
  const lg = lowGpu(gpu);
  const quality = forced || (lg.low || cores <= 4 || mem <= 3 ? 'low' : coarse ? 'med' : 'high');
  const dprCap = quality === 'low' ? (lg.ultra ? q.dprUltra : q.dprLow) : quality === 'med' ? q.dprMed : q.dprHigh;
  return { quality, dprCap, ultra: lg.ultra };
}
