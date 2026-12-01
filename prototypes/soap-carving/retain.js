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
const utc = (ymd) => new Date(Date.UTC(Math.floor(ymd / 10000), Math.floor(ymd / 100) % 100 - 1, ymd % 100));
/** Day of the week of ymd, 0 Monday to 6 Sunday. */
export const dayOfWeek = (ymd) => (utc(ymd).getUTCDay() + 6) % 7;
/** Monday of the week holding day ymd (YYYYMMDD), as YYYYMMDD: the weekly board and the week album start again then. */
export function weekOf(ymd) {
  const d = utc(ymd); d.setUTCDate(d.getUTCDate() - dayOfWeek(ymd));
  return d.getUTCFullYear() * 10000 + (d.getUTCMonth() + 1) * 100 + d.getUTCDate();
}
/** Starts a new week (no stars, empty album) when ymd is past the saved one. */
export function weekRoll(save, ymd) { const w = weekOf(ymd); if (save.wk.id !== w) save.wk = { id: w, days: 0, stars: 0 }; return save.wk; }
/** Today's soap for day ymd: one shape and one marble, the same for every player that day. shapes and marbles are id lists. */
export function todaySoap(shapes, marbles, ymd) {
  let h = ymd >>> 0; h = Math.imul(h ^ (h >>> 16), 0x45d9f3b); h = Math.imul(h ^ (h >>> 16), 0x45d9f3b); h ^= h >>> 16; h >>>= 0;
  return { shape: shapes[h % shapes.length], marble: marbles[Math.floor(h / shapes.length) % marbles.length] };
}
/** A finished soap on day ymd: counts stars to this week and one soap to the set. Returns null, or the set just done:
 *  { first } is true when it is today's first set (today's soap joins the week album), with the coins it pays. */
export function setAdd(R, save, ymd, stars) {
  const wk = weekRoll(save, ymd); wk.stars += stars;
  if (++save.set.n < R.setLen) return null;
  save.set.n = 0; const bit = 1 << dayOfWeek(ymd), first = !(wk.days & bit); wk.days |= bit;
  return { first, coins: first ? R.setCoins : R.setMoreCoins };
}
/** The gift-and-task part of a stored save with every value checked; anything odd falls back to a fresh start. */
export function cleanRetain(R, raw) {
  const num = (v, lo, hi) => (typeof v === 'number' && Number.isFinite(v) ? Math.max(lo, Math.min(hi, v)) : lo), kinds = R.tasks.map((t) => t.k);
  const r = raw && typeof raw === 'object' ? raw : {}, dg = r.dg && typeof r.dg === 'object' ? r.dg : {}, wk = r.wk && typeof r.wk === 'object' ? r.wk : {};
  return {
    box: num(r.box, 0, R.boxEveryS), boxes: Math.floor(num(r.boxes, 0, 9999999)), taskN: Math.floor(num(r.taskN, 0, 9999999)),
    tasks: (Array.isArray(r.tasks) ? r.tasks : []).filter((t) => t && kinds.includes(t.k)).slice(0, 2).map((t) => { const of = Math.floor(num(t.of, 1, 99999)); return { k: t.k, n: Math.floor(num(t.n, 0, of)), of, coins: Math.floor(num(t.coins, 0, 9999)) }; }),
    dg: { day: Math.floor(num(dg.day, 0, 7)), ymd: Math.floor(num(dg.ymd, 0, 99991231)) },
    set: { n: Math.floor(num(r.set && r.set.n, 0, R.setLen - 1)) },
    wk: { id: Math.floor(num(wk.id, 0, 99991231)), days: Math.floor(num(wk.days, 0, 127)), stars: Math.floor(num(wk.stars, 0, 99999)) },
  };
}
