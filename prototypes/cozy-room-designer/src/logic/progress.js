// Pure progression math: XP curve, rewards, Dream Star cost, star ratings,
// combo bonuses and calendar day keys. No DOM / lib access.

/** XP needed to finish designer level `lvl`. */
export const xpNeed = (lvl) => Math.round(40 * Math.pow(1.3, lvl - 1));

/** Hearts awarded on reaching level `lvl`. */
export const levelReward = (lvl) => 5 + lvl * 2;

/** Apply XP gain; returns the new { lvl, xp, ups }. */
export function applyXP(lvl, xp, gain) {
  xp += gain;
  let ups = 0;
  while (xp >= xpNeed(lvl) && ups < 20) {
    xp -= xpNeed(lvl);
    lvl++;
    ups++;
  }
  return { lvl, xp, ups };
}

/** Hearts needed for the next Dream Star upgrade. */
export const starCost = (star) => Math.round((40 * Math.pow(1.6, star)) / 10) * 10;

/** 1..3 visitor stars from a 0..100 room vibe score. */
export const starsFromVibe = (vs) => 1 + (vs >= 45 ? 1 : 0) + (vs >= 70 ? 1 : 0);

/** Combo bonus hearts, respecting the daily cap. */
export function comboBonus(combo, fever, usedToday, cap = 60) {
  if (combo < 2) return 0;
  const raw = Math.min(combo - 1, 4) * (fever ? 2 : 1);
  return Math.max(0, Math.min(raw, cap - usedToday));
}

/** Local calendar key, `off` days in the past. */
export function dayKey(nowMs, off = 0) {
  const d = new Date(nowMs - off * 86400000);
  return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate();
}

/** Daily streak update: returns { streak, bonus } (bonus 0 if already counted today). */
export function nextStreak(lastDay, streak, nowMs) {
  const today = dayKey(nowMs);
  if (lastDay === today) return { streak, bonus: 0, today };
  const s = lastDay === dayKey(nowMs, 1) ? streak + 1 : 1;
  return { streak: s, bonus: 3 * Math.min(s, 7), today };
}
