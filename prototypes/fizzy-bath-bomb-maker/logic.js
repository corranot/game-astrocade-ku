/*
 * Pure game rules for Fizzy Bath Bomb Maker: craft-skill stars, grade, tips, daily streak,
 * spa decor income, VIP orders and the leaderboard score. No window, document or lib here,
 * so everything can be unit tested in node (tests/logic.test.mjs).
 */

/** Pour: stop the flow on the gold fill line. 3 stars within 5% of the line, 2 within 12%. */
export function pourStars(prog) {
  const off = Math.abs(prog - 1);
  return off <= 0.05 ? 3 : off <= 0.12 ? 2 : 1;
}
/** True while the pour level sits inside the band that finishes the step when the flow stops. */
export const inPourZone = (prog, low = 0.88) => prog >= low;

/** Color: more different colors make a prettier striped bomb (bomb keeps its last three). */
export function colorStars(cols) {
  return Math.max(1, Math.min(3, new Set(cols).size));
}

/** Stir speed band (px per second) that counts as a smooth, steady stir. */
export const STIR_BAND = [300, 1900];
export const isSmoothStir = speed => speed >= STIR_BAND[0] && speed <= STIR_BAND[1];
/** Stir: share of the stirring done at a smooth speed. */
export function stirStars(smoothDist, totalDist) {
  const f = totalDist > 0 ? smoothDist / totalDist : 0;
  return f >= 0.7 ? 3 : f >= 0.4 ? 2 : 1;
}

/** Press ring: shrinks from the outside onto the mold once every `period` seconds; phase 0..1. */
export const pressPhase = (t, period) => ((t % period) + period) % period / period;
/** A press is perfect when the ring is on the mold: the last `window` share of its travel. */
export const isPerfectPress = (t, period, window = 0.28) => pressPhase(t, period) >= 1 - window;
export function pressStars(perfect, taps) {
  const f = taps > 0 ? perfect / taps : 0;
  return f >= 0.6 ? 3 : f >= 0.3 ? 2 : 1;
}

/** Toppings: spread around the bomb. Counts the 6 angular sectors that hold at least one topping. */
export function topStars(tops) {
  const sectors = new Set();
  for (const t of tops) {
    if (Math.hypot(t.dx, t.dy) < 0.2) { sectors.add('c'); continue; }
    sectors.add(Math.floor(((Math.atan2(t.dy, t.dx) + Math.PI) / (Math.PI * 2)) * 6) % 6);
  }
  return sectors.size >= 5 ? 3 : sectors.size >= 3 ? 2 : 1;
}

/** Whole-bomb grade 1..3 from the per-step stars. An empty list grades 3 (the guided first bomb). */
export function craftGrade(stars) {
  if (!stars.length) return 3;
  const avg = stars.reduce((a, b) => a + b, 0) / stars.length;
  return avg >= 2.6 ? 3 : avg >= 1.8 ? 2 : 1;
}
/** Tip a customer pays for the grade; VIPs double it. */
export const tipCoins = (grade, tips, vip = false) => (tips[grade - 1] || 0) * (vip ? 2 : 1);
/** Luck bonus a well-crafted bomb adds to the rare-toy roll (0..1 scale, added to topping luck). */
export const gradeLuck = grade => (grade - 1) * 0.15;

/** Every `every`-th order is a VIP (counting from the first order, which is bomb 2). */
export const isVip = (made, every) => every > 0 && made >= 1 && made % every === 0;

/** The day before ISO date `day` (YYYY-MM-DD). */
export function prevDay(day) {
  const d = new Date(day + 'T12:00:00Z');
  d.setUTCDate(d.getUTCDate() - 1);
  return d.toISOString().slice(0, 10);
}
/**
 * Daily streak. Returns the new daily record and the coins the first bomb of `today` pays:
 * streak days (capped at `cap`) times `per`. A later bomb on the same day pays nothing.
 */
export function dailyCheck(daily, today, per, cap = 7) {
  const d = daily || { last: null, streak: 0 };
  if (d.last === today) return { daily: d, bonus: 0, first: false };
  const streak = d.last && d.last === prevDay(today) ? d.streak + 1 : 1;
  return { daily: { last: today, streak }, bonus: Math.min(streak, cap) * per, first: true };
}

/** Coins the bought spa decor pays on every bomb. */
export const decorIncome = (owned, per) => (owned ? owned.length : 0) * per;

/** Spa score posted to the leaderboard: lifetime coins earned plus 25 per collected toy. Never capped. */
export const spaScore = (earned, toys) => Math.max(0, Math.round(earned || 0)) + 25 * (toys || 0);
/** Rush clock: delta-time step with a hard zero floor. */
export const rushRemaining = (time, dt) => Math.max(0, time - Math.max(0, dt));
/** Points for one completed sprint bomb. */
export const rushBombPoints = (grade, orderMet, newToys) => 100 + 25 * Math.max(1, Math.min(3, grade)) + (orderMet ? 25 : 0) + 50 * Math.max(0, newToys || 0);

/** Scene layout clamped to the free central lane: no scaling/drag can cover the HUD or controls. */
export function clampSceneLayout(layout = {}) {
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const rawScale = Number(layout.scale), scale = clamp(Number.isFinite(rawScale) && rawScale !== 0 ? rawScale : 1, 0.85, 1.04);
  const xb = Math.max(0, 360 - 300 * scale), minY = 228 * scale - 240, maxY = 255 - 245 * scale;
  const rawX = Number(layout.x), rawY = Number(layout.y);
  return {
    x: clamp(Number.isFinite(rawX) ? rawX : 0, -xb, xb),
    y: clamp(Number.isFinite(rawY) ? rawY : 0, minY, maxY),
    scale,
  };
}
