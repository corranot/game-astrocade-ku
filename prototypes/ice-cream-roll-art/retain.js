// PROTOTYPE - NOT FOR PRODUCTION
/**
 * Small goals and gifts that keep a sitting going: a gift box that fills while playing, two little tasks that
 * always have a next one, and a seven-day daily gift with no streak to lose. Pure rules: R is game_config.json's
 * "retain", rt is the save's retain part (see cleanRetain). The calendar mark of the daily gift stays in the save's
 * existing lastDaily. Nothing here draws or plays a sound.
 */

/** Seconds of play the next gift box needs: the first one comes sooner. */
export const boxNeed = (R, rt) => (rt.boxes ? R.boxEveryS : R.boxFirstS);
/** Fill of the gift box, 0 to 1 (1 while a full box waits to be opened). */
export const boxFill = (R, rt) => (rt.ready ? 1 : Math.min(1, rt.box / boxNeed(R, rt)));
/** Adds dt seconds of play. True when the box just filled; it then waits (ready) and starts again from empty. */
export function boxAdd(R, rt, dt) {
  if (rt.ready || !(dt > 0)) return false;
  rt.box += dt; if (rt.box < boxNeed(R, rt)) return false;
  rt.box = 0; rt.boxes++; rt.ready = true; return true;
}
/** Little task number seq (0, 1, 2...): { k, n, of, coins }. Kinds take turns, skip is the kind already on show, targets grow over three rounds. */
export function newTask(R, seq, skip) {
  const list = R.tasks; let i = seq % list.length; if (list[i].k === skip) i = (i + 1) % list.length;
  const tier = Math.min(2, Math.floor(seq / list.length));
  return { k: list[i].k, n: 0, of: list[i].of[tier], coins: R.taskCoins[tier] };
}
/** Keeps two little tasks on show; a missing one is filled with the next in turn. Returns the task list. */
export function keepTasks(R, rt) {
  while (rt.tasks.length < 2) rt.tasks.push(newTask(R, rt.taskN + rt.tasks.length, rt.tasks[0] && rt.tasks[0].k));
  return rt.tasks;
}
/** Counts amount toward every task of kind k. Returns the tasks that just reached their target. */
export function taskAdd(rt, k, amount) {
  const done = []; if (!(amount > 0)) return done;
  for (const t of rt.tasks) if (t.k === k && t.n < t.of) { t.n = Math.min(t.of, t.n + amount); if (t.n >= t.of) done.push(t); }
  return done;
}
/** Swaps a finished task for the next one in turn. Returns the new task, or null for a task not on show. */
export function taskNext(R, rt, t) {
  const i = rt.tasks.indexOf(t); if (i < 0) return null; rt.taskN++; const other = rt.tasks[1 - i];
  rt.tasks[i] = newTask(R, rt.taskN + 1, other && other.k); return rt.tasks[i];
}
/** Today's daily gift: { day (1 to 7), coins }. Days played count; a missed day loses nothing. */
export function dailyGift(R, rt) { const day = (rt.day % 7) + 1; return { day, coins: R.dailyCoins[day - 1] }; }
/** Takes today's daily gift (the caller checks it is due and marks the calendar day). Returns it. */
export function takeDaily(R, rt) { const g = dailyGift(R, rt); rt.day = g.day; return g; }
/** What the next daily gift pays, for the come-back line. */
export const dailyNext = (R, rt) => R.dailyCoins[rt.day % 7];
/** The retain part of a stored save with every value checked; anything odd falls back to a fresh start. */
export function cleanRetain(R, raw) {
  const num = (v, lo, hi) => (typeof v === 'number' && Number.isFinite(v) ? Math.max(lo, Math.min(hi, v)) : lo), kinds = R.tasks.map((t) => t.k);
  const r = raw && typeof raw === 'object' ? raw : {};
  return {
    box: num(r.box, 0, R.boxEveryS), boxes: Math.floor(num(r.boxes, 0, 9999999)), ready: r.ready === true, taskN: Math.floor(num(r.taskN, 0, 9999999)),
    tasks: (Array.isArray(r.tasks) ? r.tasks : []).filter((t) => t && kinds.includes(t.k)).slice(0, 2).map((t) => { const of = Math.floor(num(t.of, 1, 99999)); return { k: t.k, n: Math.floor(num(t.n, 0, of)), of, coins: Math.floor(num(t.coins, 0, 9999)) }; }),
    day: Math.floor(num(r.day, 0, 7)),
  };
}
/** A stored retain part merged with what was played before it arrived: the stored one leads, this session's play counts on top. */
export function mergeRetain(R, stored, mine) {
  const s = cleanRetain(R, stored), m = cleanRetain(R, mine);
  const out = { ...s, box: Math.max(s.box, m.box), boxes: s.boxes + m.boxes, ready: s.ready || m.ready, day: Math.max(s.day, m.day) };
  if (!s.tasks.length) { out.tasks = m.tasks; out.taskN = m.taskN; } else for (const t of m.tasks) taskAdd(out, t.k, t.n);
  keepTasks(R, out); return out;
}
