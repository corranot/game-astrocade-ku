// PROTOTYPE - NOT FOR PRODUCTION
/**
 * Small goals and gifts that keep a sitting going: a gift box that fills while playing, two little tasks that
 * always have a next one, and a seven-day gift. Pure rules: R is game_config.json's "retain", save is the
 * player's save. Nothing here draws or plays a sound.
 */

/** Seconds of play the next gift box needs: the first one comes sooner. */
export const boxNeed = (R, save) => (save.boxes ? R.boxEveryS : R.boxFirstS);
/** Adds dt seconds of play to the gift box. True when it just filled; it then starts again from empty. */
export function boxAdd(R, save, dt) {
  save.box += dt; if (save.box < boxNeed(R, save)) return false;
  save.box = 0; save.boxes++; return true;
}
/** Little task number seq (0, 1, 2...): { k, n, of, coins }. Kinds take turns, skip is the kind already on show, targets grow over three rounds. */
export function newTask(R, seq, skip) {
  const list = R.tasks; let i = seq % list.length; if (list[i].k === skip) i = (i + 1) % list.length;
  const tier = Math.min(2, Math.floor(seq / list.length));
  return { k: list[i].k, n: 0, of: list[i].of[tier], coins: R.taskCoins[tier] };
}
/** Keeps two little tasks on show; a missing one is filled with the next in turn. Returns the save's task list. */
export function keepTasks(R, save) {
  while (save.tasks.length < 2) save.tasks.push(newTask(R, save.taskN + save.tasks.length, save.tasks[0] && save.tasks[0].k));
  return save.tasks;
}
/** Counts amount toward every task of kind k. Returns the tasks that just reached their target. */
export function taskAdd(save, k, amount) {
  const done = []; for (const t of save.tasks) if (t.k === k && t.n < t.of) { t.n = Math.min(t.of, t.n + amount); if (t.n >= t.of) done.push(t); }
  return done;
}
/** Swaps a finished task for the next one in turn. Returns the new task. */
export function taskNext(R, save, t) {
  const i = save.tasks.indexOf(t); if (i < 0) return null; save.taskN++; const other = save.tasks[1 - i];
  save.tasks[i] = newTask(R, save.taskN + 1, other && other.k); return save.tasks[i];
}
/** The daily gift open on day ymd: { day (1 to 7), coins }, or null when today's was taken. Days played count; a missed day loses nothing. */
export function dailyGift(R, save, ymd) {
  if (save.dg.ymd >= ymd) return null; const day = (save.dg.day % 7) + 1;
  return { day, coins: R.dailyCoins[day - 1] };
}
/** Takes today's daily gift and marks the day. The game pays the coins. Returns the gift or null. */
export function takeDaily(R, save, ymd) {
  const g = dailyGift(R, save, ymd); if (!g) return null; save.dg = { day: g.day, ymd }; return g;
}
/** What tomorrow's daily gift pays, for the come-back line. */
export const dailyNext = (R, save) => R.dailyCoins[save.dg.day % 7];
/** The gift-and-task part of a stored save with every value checked; anything odd falls back to a fresh start. */
export function cleanRetain(R, raw) {
  const num = (v, lo, hi) => (typeof v === 'number' && Number.isFinite(v) ? Math.max(lo, Math.min(hi, v)) : lo), kinds = R.tasks.map((t) => t.k);
  const r = raw && typeof raw === 'object' ? raw : {}, dg = r.dg && typeof r.dg === 'object' ? r.dg : {};
  return {
    box: num(r.box, 0, R.boxEveryS), boxes: Math.floor(num(r.boxes, 0, 9999999)), taskN: Math.floor(num(r.taskN, 0, 9999999)),
    tasks: (Array.isArray(r.tasks) ? r.tasks : []).filter((t) => t && kinds.includes(t.k)).slice(0, 2).map((t) => { const of = Math.floor(num(t.of, 1, 99999)); return { k: t.k, n: Math.floor(num(t.n, 0, of)), of, coins: Math.floor(num(t.coins, 0, 9999)) }; }),
    dg: { day: Math.floor(num(dg.day, 0, 7)), ymd: Math.floor(num(dg.ymd, 0, 99991231)) },
  };
}
