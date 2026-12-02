// PROTOTYPE - NOT FOR PRODUCTION
// Central tuning values, zone definitions, upgrade curves, and quality presets for Wash Island.

export const LANGS = ['en', 'ar', 'es', 'vi', 'hi', 'bn', 'id'];

export const DEFAULT_CFG = {
  world: {
    radius: 26,
    walkBound: 22.5,
    waterY: -0.55,
    seed: 20261202
  },
  player: {
    baseSpeed: 6.4,
    speedPerLv: 0.72,
    sprayRange: 5.6,
    rangePerLv: 0.48,
    baseWidth: 1.45,
    widthPerLv: 0.42,
    basePower: 1.35,
    powerPerLv: 0.55,
    baseMagnet: 4.2,
    magnetPerLv: 1.4,
    buildRate: 0.72,
    stuckTakeoverSec: 0.4
  },
  surge: {
    chargePerPatch: 12,
    maxCharge: 100,
    duration: 3.2,
    widthMul: 2.2,
    powerMul: 2.6
  },
  rewards: {
    patchCoins: 6,
    petCoins: 65,
    zoneCoins: 180,
    dailyBaseCoins: 80,
    dailyStreakStep: 25,
    patchShine: 10,
    petShine: 100,
    zoneShine: 250
  },
  camera: {
    offsetY: 9.0,
    offsetZ: 10.2,
    lookAheadZ: -2.2,
    fovPortrait: 46,
    fovLandscape: 40,
    followDamp: 6.5,
    beatCooldown: 2.2
  },
  quality: {
    exposure: 1.02,
    maxDprHigh: 1.5,
    maxDprMed: 1.2,
    maxDprLow: 1.0,
    shadowRefreshFrames: 3,
    fpsDropThreshold: 44,
    fpsRecoverThreshold: 54
  }
};

export const UPGRADES = [
  { id: 'nozzle', maxLv: 5, baseCost: 40, costMul: 1.75, icon: 'nozzle' },
  { id: 'power',  maxLv: 5, baseCost: 50, costMul: 1.80, icon: 'power' },
  { id: 'boots',  maxLv: 5, baseCost: 45, costMul: 1.72, icon: 'boots' },
  { id: 'magnet', maxLv: 5, baseCost: 55, costMul: 1.75, icon: 'magnet' },
  { id: 'helper', maxLv: 4, baseCost: 90, costMul: 1.95, icon: 'bot' }
];

// M1 delivers Zone 1 (Sunny Cove Plaza) and Zone 2 (Bubble Splash Slide) seamlessly connected on Sunny Cove Island.
export const ZONES = [
  {
    id: 'fountain',
    biome: 'sunny_cove',
    center: [0, 0, -4.6],
    padPos: [-4.4, 0, 0.2],
    petPos: [2.05, 0, -0.75],
    petId: 'golden_pup',
    petKind: 'pup',
    petColor: '#f3b758',
    petAccent: '#fff1d0',
    petCollar: '#ff5d7a',
    patchCount: 18,
    buildCost: 0,
    rewardCoins: 160,
    shinePoints: 250,
    accentColor: '#29b6f6'
  },
  {
    id: 'slide',
    biome: 'sunny_cove',
    center: [10.6, 0, -5.8],
    padPos: [6.8, 0, -0.4],
    petPos: [13.2, 0, -1.8],
    petId: 'river_otter',
    petKind: 'otter',
    petColor: '#8d5b3e',
    petAccent: '#f2d9be',
    petCollar: '#26c6da',
    patchCount: 22,
    buildCost: 110,
    rewardCoins: 240,
    shinePoints: 350,
    accentColor: '#ff7043'
  }
];

export const KIOSK_POS = [-7.8, 0, 2.2];

/** Deep-merges an override object into defaults without mutating either input (host config may be frozen). */
export function mergeCfg(defaults, override) {
  if (!override || typeof override !== 'object') return JSON.parse(JSON.stringify(defaults));
  const out = {};
  for (const k of Object.keys(defaults)) {
    const d = defaults[k];
    const o = override[k];
    if (o === undefined || o === null) {
      out[k] = typeof d === 'object' ? JSON.parse(JSON.stringify(d)) : d;
    } else if (Array.isArray(d)) {
      out[k] = JSON.parse(JSON.stringify(Array.isArray(o) && o.length ? o : d));
    } else if (typeof d === 'object') {
      out[k] = mergeCfg(d, o);
    } else {
      out[k] = typeof o === typeof d ? o : d;
    }
  }
  return out;
}
