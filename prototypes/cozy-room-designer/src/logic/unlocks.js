// Staged feature unlocks: a new player sees only the core loop (drag pieces in,
// day/night, hearts). Tools appear as the designer levels up, each with a
// little "new!" moment. Pure data + helpers, no DOM.

export const FEATURES = [
  { id: 'btn-photo', lvl: 2, ic: '📷', name: 'Photo mode' },
  { id: 'btn-inspire', lvl: 2, ic: '🎲', name: 'Inspiration' },
  { id: 'tab_shop', lvl: 2, ic: '🛍', name: 'Shop' },
  { id: 'tab_look', lvl: 2, ic: '🎨', name: 'Room Look' },
  { id: 'btn-zoom-in', lvl: 2 },
  { id: 'btn-zoom-out', lvl: 2 },
  { id: 'btn-tidy', lvl: 3, ic: '✨', name: 'Tidy up' },
  { id: 'btn-vibe', lvl: 3, ic: '✨', name: 'Room vibe' },
  { id: 'tab_fav', lvl: 3 },
  { id: 'tab_recent', lvl: 3 },
  { id: 'btn-slots', lvl: 4, ic: '💾', name: 'My designs' },
  { id: 'btn-clear', lvl: 4 },
  { id: 'btn-house', lvl: 4, ic: '🏠', name: 'More rooms' },
];

const BY_ID = Object.fromEntries(FEATURES.map((f) => [f.id, f]));

/** Is a feature available at this designer level? Unknown ids are always on. */
export function isFeatureOn(id, lvl) {
  const f = BY_ID[id];
  return !f || lvl >= f.lvl;
}

/** Named features that become available when going from prevLvl to lvl. */
export function newlyUnlocked(prevLvl, lvl) {
  return FEATURES.filter((f) => f.name && f.lvl > prevLvl && f.lvl <= lvl);
}

/** Level of the next named unlock above lvl, or null. */
export function nextUnlock(lvl) {
  const n = FEATURES.filter((f) => f.name && f.lvl > lvl).sort((a, b) => a.lvl - b.lvl)[0];
  return n ? { lvl: n.lvl, items: FEATURES.filter((f) => f.name && f.lvl === n.lvl) } : null;
}

/** Friendship level with a visitor from their number of happy visits. */
const FRIEND_STEPS = [1, 3, 6, 10, 15];
export function friendLevel(visits) {
  let l = 0;
  for (const s of FRIEND_STEPS) if (visits >= s) l++;
  return l;
}
