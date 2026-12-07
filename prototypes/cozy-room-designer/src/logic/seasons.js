// Return hooks and weekly themes. Pure: everything is computed from timestamps.

/** Local calendar day number (days since epoch in the player's time zone). */
export function dayNum(nowMs, tzOffsetMin = 0) {
  return Math.floor((nowMs - tzOffsetMin * 60000) / 86400000);
}

/** Weekly design themes: pieces of the theme style earn bonus hearts from guests. */
export const THEMES = [
  { id: 'cute', ic: '🎀', name: 'Cute Week', styles: ['cute', 'sweet'] },
  { id: 'elegant', ic: '👑', name: 'Elegant Week', styles: ['elegant'] },
  { id: 'dreamy', ic: '☁️', name: 'Dreamy Week', styles: ['dreamy'] },
  { id: 'natural', ic: '🌿', name: 'Garden Week', styles: ['natural'] },
  { id: 'playful', ic: '🎈', name: 'Playful Week', styles: ['playful', 'casual'] },
  { id: 'modern', ic: '✨', name: 'Modern Week', styles: ['modern', 'minimal', 'cozy'] },
];

/** Theme for a given local day number (changes every Monday). */
export function weeklyTheme(day) {
  // day 0 (1970-01-01) was a Thursday; +3 makes weeks start on Monday
  const w = Math.floor((day + 3) / 7);
  return THEMES[((w % THEMES.length) + THEMES.length) % THEMES.length];
}

/** Bonus hearts for how many theme-style pieces are in the room. */
export function themeBonus(theme, styles) {
  const n = styles.filter((s) => theme.styles.indexOf(s) !== -1).length;
  return Math.min(10, n * 2);
}

/** Tomorrow's parcel: schedule after the first happy guest of a day if none is pending. */
export function shouldScheduleParcel(parcelDay, today) {
  return !(parcelDay > 0);
}
/** Parcel is ready once its day has come. */
export function parcelReady(parcelDay, today) {
  return parcelDay > 0 && today >= parcelDay;
}
