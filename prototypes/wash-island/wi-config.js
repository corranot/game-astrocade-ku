// PROTOTYPE - NOT FOR PRODUCTION
// Central tuning values, 3 biomes, 8 zones, 24 island pets, 8 daily rare visitors, upgrades, and quality presets.

export const LANGS = ['en', 'ar', 'es', 'vi', 'hi', 'bn', 'id'];

export const DEFAULT_CFG = {
  world: {
    radius: 42,
    walkBound: 37.5,
    waterY: -0.55,
    seed: 20261202
  },
  player: {
    baseSpeed: 6.8,
    speedPerLv: 0.78,
    sprayRange: 5.8,
    rangePerLv: 0.52,
    baseWidth: 1.5,
    widthPerLv: 0.45,
    basePower: 1.45,
    powerPerLv: 0.62,
    baseMagnet: 4.5,
    magnetPerLv: 1.55,
    buildRate: 0.78,
    stuckTakeoverSec: 0.4
  },
  surge: {
    chargePerPatch: 11,
    maxCharge: 100,
    duration: 3.4,
    widthMul: 2.25,
    powerMul: 2.7
  },
  rewards: {
    patchCoins: 6,
    petCoins: 65,
    zoneCoins: 160,
    dailyBaseCoins: 90,
    dailyStreakStep: 35,
    goldenMul: 5,
    patchShine: 10,
    petShine: 100,
    zoneShine: 250,
    goldenShine: 35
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
    exposure: 1.0,
    maxDprHigh: 1.5,
    maxDprMed: 1.2,
    maxDprLow: 1.0,
    shadowRefreshFrames: 3,
    fpsDropThreshold: 44,
    fpsRecoverThreshold: 54
  }
};

export const UPGRADES = [
  { id: 'nozzle', maxLv: 5, baseCost: 40, costMul: 1.85, icon: 'nozzle' },
  { id: 'power',  maxLv: 5, baseCost: 50, costMul: 1.90, icon: 'power' },
  { id: 'boots',  maxLv: 5, baseCost: 45, costMul: 1.80, icon: 'boots' },
  { id: 'magnet', maxLv: 5, baseCost: 55, costMul: 1.85, icon: 'magnet' },
  { id: 'helper', maxLv: 4, baseCost: 90, costMul: 2.15, icon: 'bot' }
];

export const BIOMES = [
  { id: 'sunny_cove',    color: '#6fd16a', groundPos: [5, -0.09, -1],     groundRad: 21 },
  { id: 'coral_park',    color: '#67d4b4', groundPos: [6, -0.10, -21],    groundRad: 20 },
  { id: 'lantern_ridge', color: '#8ad468', groundPos: [-20, -0.10, -3],   groundRad: 19 }
];

// 8 seamless zones across 3 biomes with 24 active rescued pets (8 hero pets + 16 side strays).
export const ZONES = [
  {
    id: 'fountain',
    biome: 'sunny_cove',
    deferred: false,
    center: [0, 0, -4.6],
    padPos: [-4.4, 0, 0.2],
    patchCount: 18,
    patchCoins: 6,
    petCoins: 65,
    buildCost: 0,
    rewardCoins: 160,
    shinePoints: 250,
    accentColor: '#29b6f6',
    pets: [
      { id: 'golden_pup', kind: 'pup', pos: [2.05, 0, -0.75], color: '#f3b758', accent: '#fff1d0', collar: '#ff5d7a', hero: true },
      { id: 'sunny_kit',  kind: 'cat', pos: [-3.2, 0, -8.2],  color: '#ffad60', accent: '#fff4df', collar: '#4dd0e1', hero: false }
    ]
  },
  {
    id: 'slide',
    biome: 'sunny_cove',
    deferred: false,
    center: [13.0, 0, -5.0],
    padPos: [8.6, 0, -0.2],
    patchCount: 20,
    patchCoins: 10,
    petCoins: 80,
    buildCost: 110,
    rewardCoins: 240,
    shinePoints: 350,
    accentColor: '#ff7043',
    pets: [
      { id: 'river_otter', kind: 'otter', pos: [14.8, 0, -0.5], color: '#8d5b3e', accent: '#f2d9be', collar: '#26c6da', hero: true },
      { id: 'bubble_duck', kind: 'duck',  pos: [16.8, 0, -7.8], color: '#ffe052', accent: '#ff9642', collar: '#29b6f6', hero: false },
      { id: 'cove_pup',    kind: 'pup',   pos: [9.4, 0, -9.2],  color: '#d99b66', accent: '#fff2dc', collar: '#ff7043', hero: false }
    ]
  },
  {
    id: 'cafe',
    biome: 'sunny_cove',
    deferred: false,
    center: [23.5, 0, 4.5],
    padPos: [18.6, 0, 5.2],
    patchCount: 22,
    patchCoins: 14,
    petCoins: 110,
    buildCost: 320,
    rewardCoins: 420,
    shinePoints: 450,
    accentColor: '#ff8a65',
    pets: [
      { id: 'calico_cat', kind: 'cat', pos: [20.2, 0, 8.2], color: '#f6d29e', accent: '#ffffff', collar: '#ff6b6b', hero: true },
      { id: 'latte_pup',  kind: 'pup', pos: [27.0, 0, 1.5], color: '#c48f65', accent: '#fff3e2', collar: '#66bb6a', hero: false },
      { id: 'waffle_bun', kind: 'bun', pos: [26.5, 0, 8.4], color: '#ffd8e4', accent: '#ffffff', collar: '#ffca28', hero: false }
    ]
  },
  {
    id: 'ferris',
    biome: 'coral_park',
    deferred: true,
    center: [22.0, 0, -16.5],
    padPos: [17.2, 0, -13.0],
    patchCount: 24,
    patchCoins: 22,
    petCoins: 160,
    buildCost: 650,
    rewardCoins: 780,
    shinePoints: 600,
    accentColor: '#ec407a',
    pets: [
      { id: 'red_panda', kind: 'panda', pos: [19.0, 0, -20.5], color: '#d9532f', accent: '#fff4e4', collar: '#ffd54f', hero: true },
      { id: 'coral_fox', kind: 'fox',   pos: [26.2, 0, -14.5], color: '#ff8a50', accent: '#fff6e8', collar: '#26c6da', hero: false },
      { id: 'reef_pup',  kind: 'pup',   pos: [25.5, 0, -20.2], color: '#f5cb78', accent: '#fff7e6', collar: '#ec407a', hero: false }
    ]
  },
  {
    id: 'aquarium',
    biome: 'coral_park',
    deferred: true,
    center: [6.0, 0, -23.0],
    padPos: [6.0, 0, -17.5],
    patchCount: 24,
    patchCoins: 34,
    petCoins: 240,
    buildCost: 1200,
    rewardCoins: 1350,
    shinePoints: 800,
    accentColor: '#00bcd4',
    pets: [
      { id: 'sea_turtle',  kind: 'turtle', pos: [10.5, 0, -21.5], color: '#43b574', accent: '#c9f2a7', collar: '#ffd54f', hero: true },
      { id: 'pearl_otter', kind: 'otter',  pos: [1.5, 0, -22.0],  color: '#9c7864', accent: '#f7eadc', collar: '#29b6f6', hero: false },
      { id: 'shell_cat',   kind: 'cat',    pos: [6.2, 0, -27.8],  color: '#b8d8e8', accent: '#ffffff', collar: '#ff80ab', hero: false }
    ]
  },
  {
    id: 'carousel',
    biome: 'coral_park',
    deferred: true,
    center: [-11.0, 0, -22.5],
    padPos: [-6.8, 0, -18.2],
    patchCount: 26,
    patchCoins: 52,
    petCoins: 350,
    buildCost: 2100,
    rewardCoins: 2200,
    shinePoints: 1000,
    accentColor: '#ab47bc',
    pets: [
      { id: 'happy_corgi', kind: 'corgi', pos: [-7.5, 0, -25.8],  color: '#f29f4b', accent: '#ffffff', collar: '#ab47bc', hero: true },
      { id: 'mint_bun',    kind: 'bun',   pos: [-15.2, 0, -20.0], color: '#a8edd4', accent: '#ffffff', collar: '#ff7043', hero: false },
      { id: 'berry_cat',   kind: 'cat',   pos: [-14.5, 0, -26.2], color: '#e5a4d8', accent: '#fff4fb', collar: '#ffd54f', hero: false }
    ]
  },
  {
    id: 'spa',
    biome: 'lantern_ridge',
    deferred: true,
    center: [-22.5, 0, -11.5],
    padPos: [-17.4, 0, -9.2],
    patchCount: 26,
    patchCoins: 82,
    petCoins: 520,
    buildCost: 3600,
    rewardCoins: 3900,
    shinePoints: 1300,
    accentColor: '#ff7043',
    pets: [
      { id: 'shiba_fox',  kind: 'fox',  pos: [-19.2, 0, -15.5], color: '#eb8d44', accent: '#fff4e0', collar: '#ef5350', hero: true },
      { id: 'yuzu_duck',  kind: 'duck', pos: [-26.5, 0, -9.5],  color: '#ffd94a', accent: '#ff8f3a', collar: '#66bb6a', hero: false },
      { id: 'steam_bear', kind: 'bear', pos: [-25.5, 0, -15.2], color: '#a87654', accent: '#f5dfc8', collar: '#4dd0e1', hero: false }
    ]
  },
  {
    id: 'lighthouse',
    biome: 'lantern_ridge',
    deferred: true,
    center: [-21.0, 0, 6.5],
    padPos: [-16.0, 0, 5.2],
    patchCount: 28,
    patchCoins: 125,
    petCoins: 750,
    buildCost: 5800,
    rewardCoins: 6500,
    shinePoints: 1800,
    accentColor: '#ffd54f',
    pets: [
      { id: 'baby_dragon', kind: 'dragon', pos: [-17.5, 0, 10.2], color: '#56c7a8', accent: '#ffe680', collar: '#ff5252', hero: true },
      { id: 'star_owl',    kind: 'owl',    pos: [-24.8, 0, 3.2],  color: '#8f72b8', accent: '#fff3d6', collar: '#ffd54f', hero: false },
      { id: 'moon_kit',    kind: 'cat',    pos: [-25.0, 0, 9.8],  color: '#88b4e6', accent: '#ffffff', collar: '#ffd54f', hero: false },
      { id: 'glow_pup',    kind: 'pup',    pos: [-20.8, 0, 11.8], color: '#ffe078', accent: '#ffffff', collar: '#29b6f6', hero: false }
    ]
  }
];

// 8 rotating Daily Rare Visitors (selected by local YYYYMMDD % 8 so every return day feels fresh).
export const DAILY_VISITORS = [
  { id: 'crown_penguin',   kind: 'penguin', color: '#395273', accent: '#ffffff', collar: '#ffd54f' },
  { id: 'sakura_bunny',    kind: 'bun',     color: '#ffb7d5', accent: '#fff5fa', collar: '#ff6b8b' },
  { id: 'star_axolotl',    kind: 'dragon',  color: '#ff9ec8', accent: '#ffe4f2', collar: '#29d3f2' },
  { id: 'honey_bear',      kind: 'bear',    color: '#e5a44c', accent: '#fff2cc', collar: '#ff7043' },
  { id: 'coral_seal',      kind: 'otter',   color: '#9ec5d6', accent: '#f2fbff', collar: '#ff8a65' },
  { id: 'mango_duck',      kind: 'duck',    color: '#ffab40', accent: '#ffe57f', collar: '#26c6da' },
  { id: 'pearl_fox',       kind: 'fox',     color: '#f2ece6', accent: '#ffffff', collar: '#ab47bc' },
  { id: 'emerald_turtle',  kind: 'turtle',  color: '#2ec4a6', accent: '#d6fff4', collar: '#ffd54f' }
];

export const KIOSK_POS = [-7.8, 0, 2.2];
export const GOLDEN_SPOT = [5.2, 0, 4.2];
export const GOLDEN_STORM_PATCHES = 18;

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
