/** Pure save/progression helpers. Legacy saves contain 20-level rounds, version 2 saves 25, version 3 saves 30, version 4 saves 35, version 5 saves 40, version 6 saves 45, version 7 saves 50; the current game has 55. */
export function migrateLegacyLevel(level) {
  if (!Number.isInteger(level) || level < 0) return 0;
  // Level 20 is the old first-run chapter-4 finish, so it now leads straight into Snowy Day.
  if (level <= 20) return level;
  const oldRound = Math.floor(level / 20), offset = level % 20;
  return oldRound * 25 + offset;
}
/** Saves of version 2 count rounds of 25 levels; the game now has 30. A player who had reached Snowy Day's end
 *  (or a later round) goes straight into the new chapter, Under the Sea; everyone else keeps their level. */
export function migrateV2Level(level) {
  if (!Number.isInteger(level) || level < 0) return 0;
  return Math.min(level, 25);
}
/** Saves of version 3 count rounds of 30 levels; the game now has 35. A player past Under the Sea's end goes straight
 *  into the new chapter, Starry Night; everyone else keeps their level. */
export function migrateV3Level(level) {
  if (!Number.isInteger(level) || level < 0) return 0;
  return Math.min(level, 30);
}
/** Saves of version 4 count rounds of 35 levels; the game now has 40. A player past Starry Night's end goes straight
 *  into the new chapter, Sunny Farm; everyone else keeps their level. */
export function migrateV4Level(level) {
  if (!Number.isInteger(level) || level < 0) return 0;
  return Math.min(level, 35);
}
/** Saves of version 5 count rounds of 40 levels; the game now has 45. A player past Sunny Farm's end goes straight
 *  into the new chapter, Rescue Friends; everyone else keeps their level. */
export function migrateV5Level(level) {
  if (!Number.isInteger(level) || level < 0) return 0;
  return Math.min(level, 40);
}
/** Saves of version 6 count rounds of 45 levels; the game now has 50. A player past Rescue Friends' end goes straight
 *  into the new chapter, Fix It Up; everyone else keeps their level. */
export function migrateV6Level(level) {
  if (!Number.isInteger(level) || level < 0) return 0;
  return Math.min(level, 45);
}
/** Saves of version 7 count rounds of 50 levels; the game now has 55. A player past Fix It Up's end goes straight
 *  into the new chapter, Dino Land; everyone else keeps their level. */
export function migrateV7Level(level) {
  if (!Number.isInteger(level) || level < 0) return 0;
  return Math.min(level, 50);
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
