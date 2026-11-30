// PROTOTYPE - NOT FOR PRODUCTION
/**
 * Versioned save through lib.getUserGameState / lib.saveUserGameState only. migrate() turns
 * any older or broken state into the current version; a broken save starts a fresh game, never a crash.
 */
export const VERSION = 1;

export function fresh(day = 0) {
  const d = (typeof window !== 'undefined' && window.gameConfig && window.gameConfig.settings) || {};
  const on = (k) => d[k] !== false;
  return { v: VERSION, tutorialDone: false, learned: [], pet: 0, adopted: [], looksUnlocked: [], gift: { segments: 0, playS: 0 },
    letters: { pending: [], opened: [] }, today: { day: 0, petId: null, done: false },
    prefs: { music: on('music'), sounds: on('sounds'), haptics: on('haptics'), reduceMotion: d.reduceMotion === true, lang: null }, firstDay: day, lastDay: day };
}

/** Bring any saved object up to VERSION. Unknown or broken input gives a fresh save. */
export function migrate(s, day = 0) {
  if (!s || typeof s !== 'object' || Array.isArray(s)) return fresh(day);
  const f = fresh(day);
  const out = { ...f, ...s, v: VERSION, prefs: { ...f.prefs, ...(s.prefs || {}) }, gift: { ...f.gift, ...(s.gift || {}) },
    letters: { ...f.letters, ...(s.letters || {}) }, today: { ...f.today, ...(s.today || {}) } };
  if (!Array.isArray(out.adopted)) out.adopted = [];
  if (!Array.isArray(out.learned)) out.learned = [];
  if (!Array.isArray(out.looksUnlocked)) out.looksUnlocked = [];
  out.adopted = out.adopted.filter((a) => a && typeof a.id === 'string').slice(-200);
  out.pet = Number.isInteger(out.pet) && out.pet >= 0 ? out.pet : 0;
  return out;
}

let pending = null;
/** Load (never throws). */
export async function load(day) {
  try { const r = await window.lib.getUserGameState(); return migrate(r && r.state, day); } catch (e) { return fresh(day); }
}
/** Save, debounced 1 s so bursts of changes write once. */
export function save(state) {
  clearTimeout(pending);
  pending = setTimeout(() => { try { const p = window.lib.saveUserGameState(JSON.parse(JSON.stringify(state))); if (p && p.catch) p.catch(() => {}); } catch (e) { /* host without saves */ } }, 1000);
}

/** Write now (the page is being hidden): a pending debounced save must not be lost. */
export function flush(state) {
  clearTimeout(pending); pending = null;
  try { const p = window.lib.saveUserGameState(JSON.parse(JSON.stringify(state))); if (p && p.catch) p.catch(() => {}); } catch (e) { /* host without saves */ }
}
