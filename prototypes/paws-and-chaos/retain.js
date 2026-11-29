// PROTOTYPE - NOT FOR PRODUCTION
/**
 * Small goals and gifts that keep a play going: a gift box that fills while the kitten plays, two little tasks that
 * always have a next one, and a seven-day gift. Pure rules: R is game_config.json's "retain", r is the save's
 * "retain" part. Nothing here draws or plays a sound; the game pays the fish.
 */

/** Seconds of play the next gift box needs: the first one comes sooner. */
export const boxNeed = (R, r) => (r.boxes ? R.boxEveryS : R.boxFirstS);
/** Adds dt seconds of play to the gift box. True when it just filled; it then starts again from empty. */
export function boxAdd(R, r, dt) {
  if (!(dt > 0)) return false;
  r.box += dt; if (r.box < boxNeed(R, r)) return false;
  r.box = 0; r.boxes++; return true;
}
/** Little task number seq (0, 1, 2...): { k, n, of, fish }. Kinds take turns, skip is the kind already on show, targets grow over three rounds. */
export function newTask(R, seq, skip) {
  const list = R.tasks; let i = seq % list.length; if (list[i].k === skip) i = (i + 1) % list.length;
  const tier = Math.min(2, Math.floor(seq / list.length));
  return { k: list[i].k, n: 0, of: list[i].of[tier], fish: R.taskFish[tier] };
}
/** Keeps two little tasks on show; a missing one is filled with the next in turn. Returns the task list. */
export function keepTasks(R, r) {
  while (r.tasks.length < 2) r.tasks.push(newTask(R, r.taskN + r.tasks.length, r.tasks[0] && r.tasks[0].k));
  return r.tasks;
}
/** Counts amount toward every task of kind k. Returns the tasks that just reached their target. */
export function taskAdd(r, k, amount) {
  const done = []; for (const t of r.tasks) if (t.k === k && t.n < t.of) { t.n = Math.min(t.of, t.n + amount); if (t.n >= t.of) done.push(t); }
  return done;
}
/** Swaps a finished task for the next one in turn. Returns the new task. */
export function taskNext(R, r, t) {
  const i = r.tasks.indexOf(t); if (i < 0) return null; r.taskN++; const other = r.tasks[1 - i];
  r.tasks[i] = newTask(R, r.taskN + 1, other && other.k); return r.tasks[i];
}
/** The daily gift open on day ymd: { day (1 to 7), fish }, or null when today's was taken. Days played count; a missed day loses nothing. */
export function dailyGift(R, r, ymd) {
  if (r.dg.ymd >= ymd) return null; const day = (r.dg.day % 7) + 1;
  return { day, fish: R.dailyFish[day - 1] };
}
/** Takes today's daily gift and marks the day. Returns the gift or null. */
export function takeDaily(R, r, ymd) {
  const g = dailyGift(R, r, ymd); if (!g) return null; r.dg = { day: g.day, ymd }; return g;
}
/** What tomorrow's daily gift pays, for the come-back line. */
export const dailyNext = (R, r) => R.dailyFish[r.dg.day % 7];
/** Local calendar day as a number like 20261129. */
export const ymdOf = (d) => d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate();
/** The retain part of a stored save with every value checked; anything odd falls back to a fresh start. */
export function cleanRetain(R, raw) {
  const num = (v, lo, hi) => (typeof v === 'number' && Number.isFinite(v) ? Math.max(lo, Math.min(hi, v)) : lo), kinds = R.tasks.map((t) => t.k);
  const r = raw && typeof raw === 'object' ? raw : {}, dg = r.dg && typeof r.dg === 'object' ? r.dg : {};
  return {
    box: num(r.box, 0, R.boxEveryS), boxes: Math.floor(num(r.boxes, 0, 9999999)), taskN: Math.floor(num(r.taskN, 0, 9999999)),
    tasks: (Array.isArray(r.tasks) ? r.tasks : []).filter((t) => t && kinds.includes(t.k)).slice(0, 2).map((t) => { const of = Math.floor(num(t.of, 1, 99999)); return { k: t.k, n: Math.floor(num(t.n, 0, of)), of, fish: Math.floor(num(t.fish, 0, 999)) }; }),
    dg: { day: Math.floor(num(dg.day, 0, 7)), ymd: Math.floor(num(dg.ymd, 0, 99991231)) },
  };
}
