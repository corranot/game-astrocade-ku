/** Pure save helpers. Draw It Alive 2 is its own game with its own saves, starting at progressVersion 1. */
/** Marks every save this game writes. */
export const SAVE_ID = 'dia2';
/** True only for a save this game wrote; anything else (nothing stored, a damaged value, another game's save)
 *  is ignored so the player starts fresh instead of inheriting foreign progress. */
export function isOwnSave(st) {
  return !!st && typeof st === 'object' && st.game === SAVE_ID && Number.isInteger(st.progressVersion) && st.progressVersion >= 1;
}
/** The next uncollected stickers in the earliest unfinished six-sticker set. */
export function stickerChoices(collected, count, setSize = 6) {
  for (let start = 0; start < count; start += setSize) {
    const left = [];
    for (let id = start; id < Math.min(count, start + setSize); id++) if (!collected.includes(id)) left.push(id);
    if (left.length) return left;
  }
  return [];
}

