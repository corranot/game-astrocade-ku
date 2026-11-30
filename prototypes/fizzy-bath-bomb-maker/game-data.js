/* Static game content and rendering palettes. Pure data; safe to import in tests. */
export const COLORS = [[255, 92, 168], [255, 200, 0], [64, 190, 255], [160, 110, 255], [70, 215, 120]];
export const TOPS = [{ e: '✨', id: 'top_sparkle' }, { e: '⭐', id: 'top_star' }, { e: '💗', id: 'top_heart' }, { e: '🌸', id: 'top_flower' }, { e: '🍬', id: 'top_candy' }];
export const MOLDS = 5; // ball, heart, star, donut, flower
export const CUSTOMERS = [['🐱', 'cat'], ['🐶', 'dog'], ['🐰', 'bunny'], ['🐻', 'bear'], ['🐼', 'panda'], ['🦊', 'fox'], ['🐸', 'frog'], ['🐵', 'monkey']].map(([e, n]) => ({ e, id: 'cust_' + n }));
// Bathtubs sold in the shop for coins (prices in cfg.skinPrices). The first one is free.
export const SKINS = [['#ffffff', '#cfe6ff'], ['#ffd0e6', '#ff8fc4'], ['#c9f7e2', '#5fd6a0'], ['#e3d6ff', '#a98bff'], ['#ffe9a3', '#ffb800'], ['#ffd0e6', '#7a3cff']];
export const RARITY = ['#27a8ff', '#a352ff', '#ff7a00', '#f08a00'];
// Spa decor sold in the shop's decor tab (prices in cfg.decorPrices). Each one sits at a fixed spot outside
// the play area and pays cfg.decorCoins on every bomb.
export const DECOR = [{ e: '🪴', x: 62, y: 375 }, { e: '🕯️', x: 658, y: 375 }, { e: '🧴', x: 660, y: 500 }, { e: '🌈', x: 660, y: 610 }];
export const hexRgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
export const TOYS = [
  ['🦆', 'Ducky', 0], ['🐸', 'Froggy', 0], ['🐟', 'Fishy', 0], ['🐢', 'Turtle', 0], ['🐙', 'Octo', 0], ['🦀', 'Crabby', 0],
  ['🐳', 'Whale', 0], ['🐥', 'Chick', 0], ['🦄', 'Unicorn', 1], ['🐬', 'Dolphin', 1], ['🦈', 'Sharky', 1], ['🧸', 'Teddy', 1],
  ['🦋', 'Butterfly', 1], ['🐉', 'Dragon', 2], ['👑', 'Crown', 2], ['💎', 'Diamond', 3],
].map(([e, n, r]) => ({ e, n, r, id: 'toy_' + n.toLowerCase() }));
export const IMAGE_IDS = [...TOYS.map(t => t.id), ...TOPS.map(t => t.id), ...CUSTOMERS.map(c => c.id), 'bg_bathroom', 'jar_powder', 'counter_props_left', 'counter_props_right', 'bowl_body', 'ui_pill_skin', 'ui_tray', 'tub_body'];
/** Art the first frame needs; everything else loads after the first frame is on screen. */
export const FIRST_IMAGE_IDS = ['bg_bathroom', 'jar_powder'];
export const SOUND_IDS = ['sfx_pour', 'sfx_drop', 'sfx_stir', 'sfx_press', 'sfx_pop', 'sfx_splash', 'sfx_fizz', 'sfx_win', 'sfx_squeak', 'music'];
