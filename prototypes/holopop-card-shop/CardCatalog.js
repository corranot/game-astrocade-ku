// PROTOTYPE - NOT FOR PRODUCTION
// HoloPop Card Shop: card catalog. 5 series of 6 original characters (30 cards), each with a power (1-12), an
// element, an effect badge and a rarity. Pure data plus small lookups; no DOM, no three.js.

/** Elements, each with its lane colour in the mini-clash and its badge glyph. */
export const ELEMENTS = {
  fire: { color: '#ff6b3d', glyph: '🔥' },
  water: { color: '#3db8ff', glyph: '💧' },
  bolt: { color: '#ffd23d', glyph: '⚡' },
  star: { color: '#c792ff', glyph: '⭐' },
};

/** Effect badges: what a card does when it is placed in a mini-clash lane. */
export const EFFECTS = {
  double: { glyph: '×2' }, // doubles this card's base power when the lane bonus matches its element
  buddy: { glyph: '+2' }, // +2 power to the cards in the neighbouring lanes
  shield: { glyph: '🛡' }, // wins its lane on a tie
};

export const RARITIES = ['common', 'rare', 'epic', 'mythic'];
export const RARITY_COLOR = { common: '#b9c3d6', rare: '#5fc8ff', epic: '#c27bff', mythic: '#ffcf3d' };

/** Series unlock at shop levels 1, 2, 4, 6, 8. `tint` colours that series' foil pack. */
export const SERIES = [
  { id: 0, key: 'paws', unlock: 1, tint: [1.0, 0.55, 0.78], price: 20 },
  { id: 1, key: 'dinos', unlock: 2, tint: [0.45, 0.85, 1.0], price: 40 },
  { id: 2, key: 'dragons', unlock: 4, tint: [0.75, 0.6, 1.0], price: 70 },
  { id: 3, key: 'mechas', unlock: 6, tint: [0.55, 1.0, 0.7], price: 110 },
  { id: 4, key: 'cosmic', unlock: 8, tint: [1.0, 0.82, 0.4], price: 160 },
];

// [asset key, display name, element, effect, rarity, power]
const RAW = [
  ['c_pudding_slime', 'Pudding Slime', 'water', 'shield', 'common', 2],
  ['c_toast_pup', 'Toast Pup', 'fire', 'buddy', 'common', 3],
  ['c_berry_cat', 'Berry Cat', 'star', 'double', 'rare', 4],
  ['c_bubble_frog', 'Bubble Frog', 'water', 'double', 'rare', 5],
  ['c_acorn_fox', 'Acorn Fox', 'bolt', 'buddy', 'epic', 7],
  ['c_honey_bear', 'Honey Bear', 'star', 'shield', 'mythic', 9],
  ['c_ruby_trex', 'Ruby T-Rex', 'fire', 'double', 'common', 3],
  ['c_frost_stego', 'Frost Stego', 'water', 'shield', 'common', 4],
  ['c_amber_trike', 'Amber Trike', 'fire', 'buddy', 'rare', 5],
  ['c_volt_raptor', 'Volt Raptor', 'bolt', 'double', 'rare', 6],
  ['c_magma_bronto', 'Magma Bronto', 'fire', 'shield', 'epic', 8],
  ['c_prism_ptero', 'Prism Ptero', 'star', 'buddy', 'mythic', 10],
  ['c_cloud_drake', 'Cloud Drake', 'water', 'buddy', 'common', 4],
  ['c_donut_wyvern', 'Donut Wyvern', 'star', 'shield', 'common', 4],
  ['c_thunder_puff', 'Thunder Puff', 'bolt', 'double', 'rare', 6],
  ['c_rainbow_seraph', 'Rainbow Seraph', 'star', 'buddy', 'rare', 7],
  ['c_mint_hydra', 'Mint Hydra', 'water', 'double', 'epic', 9],
  ['c_sun_phoenix', 'Sun Phoenix', 'fire', 'shield', 'mythic', 11],
  ['c_gumball_bot', 'Gumball Bot', 'bolt', 'shield', 'common', 5],
  ['c_rocket_duck', 'Rocket Duck', 'fire', 'double', 'common', 5],
  ['c_turbo_beetle', 'Turbo Beetle', 'bolt', 'buddy', 'rare', 7],
  ['c_disco_gear', 'Disco Gear', 'star', 'double', 'rare', 7],
  ['c_magnet_crab', 'Magnet Crab', 'water', 'shield', 'epic', 9],
  ['c_laser_knight', 'Laser Knight', 'bolt', 'double', 'mythic', 11],
  ['c_comet_kitsune', 'Comet Kitsune', 'star', 'buddy', 'common', 6],
  ['c_nebula_whale', 'Nebula Whale', 'water', 'shield', 'common', 6],
  ['c_starlight_owl', 'Starlight Owl', 'star', 'double', 'rare', 8],
  ['c_eclipse_lion', 'Eclipse Lion', 'fire', 'buddy', 'rare', 9],
  ['c_nova_jelly', 'Nova Jelly', 'bolt', 'double', 'epic', 10],
  ['c_crown_astral', 'Crown Astral', 'star', 'shield', 'mythic', 12],
];

/** All 30 cards: { id, art, name, element, effect, rarity, power, series }. */
export const CARDS = RAW.map(([art, name, element, effect, rarity, power], id) => ({
  id, art, name, element, effect, rarity, power, series: Math.floor(id / 6),
}));

export const MAX_TIER = 6;

export function cardsInSeries(sid) {
  return CARDS.filter((c) => c.series === sid);
}
