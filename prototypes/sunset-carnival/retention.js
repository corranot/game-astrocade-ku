// PROTOTYPE - NOT FOR PRODUCTION
// Pure retention kit: Daily Return Vault (16 h or next UTC day), 7-day streak, 2x Golden Rush, 3 daily tasks.

export const VAULT_COOLDOWN_MS = 16 * 3600 * 1000;
export const RUSH_MS = 5 * 60 * 1000;
export const STREAK_CASH = [250, 350, 500, 650, 850, 1100, 1500];

/** UTC calendar day key 'YYYY-MM-DD'. */
export function dayKey(ms) { return new Date(ms).toISOString().slice(0, 10); }
/** Seed key 'YYYYMMDD'. */
export function seedKey(ms) { return dayKey(ms).replace(/-/g, ''); }

export function newRetention() { return { lastVaultAt: 0, lastVaultDate: '', streak: 0, rushUntil: 0, gold: false, tasksDate: '', tasks: [], tasksDone: [] }; }

/** Vault status: ready, or ms until ready. Ready after 16 h OR on a later UTC day; a clock set backwards waits. */
export function vaultStatus(r, now) {
  if (!r.lastVaultAt) return { ready: true, wait: 0 };
  if (now < r.lastVaultAt) return { ready: false, wait: VAULT_COOLDOWN_MS }; // clock went back: no pay
  const byCool = r.lastVaultAt + VAULT_COOLDOWN_MS;
  const nextDay = Date.parse(dayKey(r.lastVaultAt) + 'T00:00:00Z') + 86400000;
  const at = Math.min(byCool, nextDay);
  return now >= at ? { ready: true, wait: 0 } : { ready: false, wait: at - now };
}

/** Streak the vault shows now: the saved streak while it is still alive (claimed today or yesterday, UTC), else 0. */
export function streakShown(r, now) { return r.lastVaultDate === dayKey(now - 86400000) || r.lastVaultDate === dayKey(now) ? r.streak : 0; }

/**
 * Opens the vault. Streak continues when the previous claim was yesterday or today-by-cooldown (UTC), resets to 1
 * after a missed day, and wraps after day 7. Returns the reward or null when not ready.
 */
export function claimVault(r, now) {
  if (!vaultStatus(r, now).ready) return null;
  const today = dayKey(now), y = dayKey(now - 86400000);
  const keep = r.lastVaultDate === y || r.lastVaultDate === today;
  r.streak = keep ? (r.streak % 7) + 1 : 1;
  r.lastVaultAt = now; r.lastVaultDate = today;
  r.rushUntil = now + RUSH_MS;
  const cash = STREAK_CASH[r.streak - 1];
  const gold = r.streak === 7 && !r.gold;
  if (r.streak === 7) r.gold = true;
  return { cash, streak: r.streak, gold, rushUntil: r.rushUntil };
}

export function rushOn(r, now) { return now < (r.rushUntil || 0); }

/** Small deterministic PRNG (mulberry32). */
export function rng(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

export const TASK_POOL = [
  { id: 'ride', key: 'task_ride', n: [2, 3], cash: 200 },
  { id: 'fireworks', key: 'task_fireworks', n: [3, 5], cash: 180 },
  { id: 'earn', key: 'task_earn', n: [300, 500], cash: 250 },
  { id: 'decor', key: 'task_decor', n: [2, 4], cash: 150 },
  { id: 'ferris', key: 'task_ferris', n: [1, 1], cash: 200 },
  { id: 'photo', key: 'task_photo', n: [1, 1], cash: 150 },
];

/** Three distinct tasks from the YYYYMMDD seed (same for every player that day). */
export function dailyTasks(seed) {
  const R = rng(Number(seed) || 0), pool = TASK_POOL.slice(), out = [];
  while (out.length < 3) {
    const k = Math.floor(R() * pool.length), t = pool.splice(k, 1)[0];
    const n = t.n[0] + Math.floor(R() * (t.n[1] - t.n[0] + 1));
    out.push({ id: t.id, key: t.key, n: t.id === 'earn' ? Math.round(n / 50) * 50 : n, cash: t.cash, prog: 0 });
  }
  return out;
}

/** Refreshes tasks when the UTC day changed; keeps progress within the same day. */
export function ensureTasks(r, now) {
  const key = seedKey(now);
  if (r.tasksDate === key && Array.isArray(r.tasks) && r.tasks.length === 3) return false;
  if (r.tasksDate && key < r.tasksDate) return false; // clock went back: keep the newer day's tasks
  r.tasksDate = key; r.tasks = dailyTasks(key); r.tasksDone = [];
  return true;
}

/** Adds progress to tasks of one id; returns the tasks finished by this call. */
export function bumpTask(r, id, amount = 1) {
  const done = [];
  (r.tasks || []).forEach((t, i) => {
    if (t.id !== id || r.tasksDone.includes(i)) return;
    t.prog = Math.min(t.n, (t.prog || 0) + amount);
    if (t.prog >= t.n) { r.tasksDone.push(i); done.push(t); }
  });
  return done;
}
