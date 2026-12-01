/**
 * Data-only recipe progression for the eight dishes. Each recipe keeps its
 * original onion target, timing window, potato count and procedural colors. The game
 * currently shares one five-step cooking loop; do not claim the recipes are separate
 * mechanics until a design pass and human playtest support that change.
 */
/** Number of dishes; saves keep `unlocked` as a count, so new dishes are only ever appended. */
export const RECIPE_COUNT = 8;

export const RECIPES = Object.freeze([
  { id: 'hyd', key: 'd_hyd', onion: 0.62, win: 1, potatoes: 0, rice: 16767370, meat: 16777215 },
  { id: 'dha', key: 'd_dha', onion: 0.56, win: 0.92, potatoes: 0, rice: 16774370, meat: 16769232 },
  { id: 'kol', key: 'd_kol', onion: 0.6, win: 0.84, potatoes: 8, rice: 16763210, meat: 16777215 },
  { id: 'luc', key: 'd_luc', onion: 0.5, win: 0.76, potatoes: 0, rice: 16777215, meat: 16773352 },
  { id: 'man', key: 'd_man', onion: 0.58, win: 0.7, potatoes: 0, rice: 14722120, meat: 16767160 },
  { id: 'nas', key: 'd_nas', onion: 0.64, win: 0.64, potatoes: 0, rice: 15894858, meat: 16777215 },
  // Sindhi: tangy, potato-rich, deep saffron-orange rice. Malabar: pale short-grain kaima rice, golden onions.
  { id: 'sin', key: 'd_sin', onion: 0.6, win: 0.58, potatoes: 6, rice: 16757580, meat: 16771280 },
  { id: 'mal', key: 'd_mal', onion: 0.66, win: 0.54, potatoes: 0, rice: 16775400, meat: 16772816 },
].map((recipe) => Object.freeze(recipe)));

/** Structural validation suitable for unit tests and future content additions. */
export function validateRecipes(recipes = RECIPES) {
  if (!Array.isArray(recipes) || recipes.length !== RECIPE_COUNT) return false;
  const ids = new Set();
  for (let i = 0; i < recipes.length; i++) {
    const r = recipes[i];
    if (!r || !/^[a-z]{3}$/.test(r.id) || ids.has(r.id)) return false;
    ids.add(r.id);
    if (typeof r.key !== 'string' || !r.key || !Number.isFinite(r.onion) || r.onion <= 0 || r.onion >= 1) return false;
    if (!Number.isFinite(r.win) || r.win <= 0 || r.win > 1) return false;
    if (!Number.isInteger(r.potatoes) || r.potatoes < 0 || r.potatoes > 12) return false;
    if (!Number.isInteger(r.rice) || r.rice < 0 || r.rice > 0xffffff) return false;
    if (!Number.isInteger(r.meat) || r.meat < 0 || r.meat > 0xffffff) return false;
    if (i > 0 && r.win >= recipes[i - 1].win) return false;
  }
  return ids.size === RECIPE_COUNT;
}
