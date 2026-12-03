// Card catalog: 5 series × 6 original characters. Pure data, no DOM.

export const ELEMENTS = {
  fire: { icon: '🔥', color: '#ff6a3d' },
  water: { icon: '💧', color: '#3db8ff' },
  bolt: { icon: '⚡', color: '#ffd23d' },
  star: { icon: '⭐', color: '#c77dff' },
};

// effect badges: 'boost' = +2 to neighbor lanes in a clash, 'shield' = wins ties, 'spark' = +1 power
export const EFFECTS = {
  boost: { icon: '➕', color: '#5ee07a' },
  shield: { icon: '🛡', color: '#6ab7ff' },
  spark: { icon: '✨', color: '#ffd166' },
};

export const RARITIES = ['common', 'rare', 'epic', 'mythic'];
export const RARITY_STYLE = {
  common: { frame: '#e6ebf5', frame2: '#9aa6bf', glow: null },
  rare: { frame: '#9fe0ff', frame2: '#3a8fd9', glow: '#7fd3ff' },
  epic: { frame: '#d9b3ff', frame2: '#7a3fd6', glow: '#c792ff' },
  mythic: { frame: '#ffe9a0', frame2: '#e0a020', glow: '#ffe27a' },
};

export const TIER_NAMES = ['', 'Matte', 'Frame Break', '3D Depth', 'Alive FX', 'Rainbow Foil', 'Mythic Gold'];
export const MAX_TIER = 6;

export const SERIES = [
  { id: 0, name: 'Pocket Paws', unlock: 1, cost: 40, color: '#ff8fb8', color2: '#ffd36e' },
  { id: 1, name: 'Crystal Dinos', unlock: 2, cost: 80, color: '#ff5e7a', color2: '#7ee0ff' },
  { id: 2, name: 'Sky Dragons', unlock: 4, cost: 140, color: '#7ec8ff', color2: '#ffb3f0' },
  { id: 3, name: 'Toybox Mechas', unlock: 6, cost: 220, color: '#5ce0c6', color2: '#ffcf4a' },
  { id: 4, name: 'Cosmic Legends', unlock: 8, cost: 340, color: '#8b5cff', color2: '#ffd86e' },
  { id: 5, name: 'Candy Kingdom', unlock: 10, cost: 480, color: '#ff7ac8', color2: '#9ff3e6' },
];

// [key, name, element, effect]
const RAW = [
  ['pudding_slime', 'Pudding Slime', 'water', 'spark'],
  ['toast_pup', 'Toast Pup', 'fire', 'spark'],
  ['berry_cat', 'Berry Cat', 'star', 'boost'],
  ['bubble_frog', 'Bubble Frog', 'water', 'shield'],
  ['acorn_fox', 'Acorn Fox', 'fire', 'boost'],
  ['honey_bear', 'Honey Bear', 'star', 'shield'],

  ['ruby_trex', 'Ruby T-Rex', 'fire', 'spark'],
  ['frost_stego', 'Frost Stego', 'water', 'shield'],
  ['amber_trike', 'Amber Trike', 'fire', 'shield'],
  ['volt_raptor', 'Volt Raptor', 'bolt', 'spark'],
  ['magma_bronto', 'Magma Bronto', 'fire', 'boost'],
  ['prism_ptero', 'Prism Ptero', 'star', 'boost'],

  ['cloud_drake', 'Cloud Drake', 'water', 'spark'],
  ['donut_wyvern', 'Donut Wyvern', 'star', 'boost'],
  ['thunder_puff', 'Thunder Puff', 'bolt', 'spark'],
  ['rainbow_seraph', 'Rainbow Seraph', 'star', 'shield'],
  ['mint_hydra', 'Mint Hydra', 'water', 'boost'],
  ['sun_phoenix', 'Sun Phoenix', 'fire', 'shield'],

  ['gumball_bot', 'Gumball Bot', 'bolt', 'spark'],
  ['rocket_duck', 'Rocket Duck', 'fire', 'spark'],
  ['turbo_beetle', 'Turbo Beetle', 'bolt', 'shield'],
  ['disco_gear', 'Disco Gear', 'star', 'boost'],
  ['magnet_crab', 'Magnet Crab', 'bolt', 'shield'],
  ['laser_knight', 'Laser Knight', 'bolt', 'boost'],

  ['comet_kitsune', 'Comet Kitsune', 'fire', 'spark'],
  ['nebula_whale', 'Nebula Whale', 'water', 'shield'],
  ['starlight_owl', 'Starlight Owl', 'star', 'spark'],
  ['eclipse_lion', 'Eclipse Lion', 'bolt', 'boost'],
  ['nova_jelly', 'Nova Jelly', 'water', 'boost'],
  ['crown_astral', 'Crown Astral', 'star', 'shield'],

  ['gummy_knight', 'Gummy Knight', 'fire', 'shield'],
  ['lolli_unicorn', 'Lolli Unicorn', 'star', 'spark'],
  ['choco_bunny', 'Choco Bunny', 'water', 'boost'],
  ['marshmallow_yeti', 'Marshmallow Yeti', 'water', 'shield'],
  ['candy_cane_dragon', 'Candy Cane Dragon', 'bolt', 'spark'],
  ['sugar_queen', 'Sugar Queen', 'star', 'boost'],
];

// Within a series: slots 0-2 common, 3-4 rare, 5 epic. The very last card is mythic.
const SLOT_RARITY = ['common', 'common', 'common', 'rare', 'rare', 'epic'];

export const CARDS = RAW.map(([key, name, element, effect], i) => {
  const series = Math.floor(i / 6);
  const slot = i % 6;
  const rarity = i === 29 || i === 35 ? 'mythic' : SLOT_RARITY[slot];
  const power = Math.min(12, 1 + series * 2 + Math.floor(slot * 0.7) + (rarity === 'epic' ? 1 : 0) + (rarity === 'mythic' ? 2 : 0));
  return { id: i, key, name, element, effect, series, slot, rarity, power };
});

export function cardsInSeries(seriesId) {
  return CARDS.filter((c) => c.series === seriesId);
}

export const RARITY_VALUE = { common: 1, rare: 2, epic: 3, mythic: 5 };

// Counter decorations: each one raises showcase tips. x/y = bottom-centre on the 720×1280 counter.
export const DECOR = [
  { id: 'lamp', cost: 120, x: 662, y: 714, size: 110 },
  { id: 'crystal', cost: 220, x: 50, y: 1000, size: 100 },
  { id: 'cocoa', cost: 320, x: 668, y: 1000, size: 96 },
  { id: 'register', cost: 480, x: 395, y: 712, size: 130 },
  { id: 'cloud', cost: 700, x: 538, y: 714, size: 125 },
];
