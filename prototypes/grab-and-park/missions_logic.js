// Pure logic for Daily Missions, streaks and achievements (no window/document/lib).
// Verified signals: lifetime coins (save field 2), coin pickups (game event 0), and foreground play seconds.

export const MISSION_POOL = [
  { id: 'earn200', kind: 'earn', goal: 200 },
  { id: 'earn500', kind: 'earn', goal: 500 },
  { id: 'earn1500', kind: 'earn', goal: 1500 },
  { id: 'earn3000', kind: 'earn', goal: 3000 },
  { id: 'pick20', kind: 'pick', goal: 20 },
  { id: 'pick50', kind: 'pick', goal: 50 },
  { id: 'pick100', kind: 'pick', goal: 100 },
  { id: 'play3', kind: 'play', goal: 180 },
  { id: 'play6', kind: 'play', goal: 360 },
  { id: 'play10', kind: 'play', goal: 600 }
];

export const PARK_MILESTONES = [10, 25, 50, 100];
export const COIN_MILESTONES = [100, 250, 500, 1000, 2500, 5000, 10000, 50000, 100000];

export const ACHIEVEMENTS = [
  { id: 'first', icon: '🎯', test: (s) => s.done >= 1 },
  { id: 'ten', icon: '🏅', test: (s) => s.done >= 10 },
  { id: 'fifty', icon: '👑', test: (s) => s.done >= 50 },
  { id: 'streak3', icon: '🔥', test: (s) => s.best >= 3 },
  { id: 'streak7', icon: '💎', test: (s) => s.best >= 7 },
  { id: 'coins1k', icon: '💰', test: (s) => s.coins >= 1000 },
  { id: 'coins10k', icon: '🏦', test: (s) => s.coins >= 10000 },
  { id: 'coins100k', icon: '🚀', test: (s) => s.coins >= 100000 },
  { id: 'allday', icon: '⭐', test: (s) => s.perfect >= 1 },
];

function rng(seed) {
  let x = (seed * 2654435761) >>> 0;
  return () => { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; };
}

/** Three missions of different kinds for a day, deterministic. */
export function pickMissions(day) {
  const r = rng(day + 7);
  const pool = MISSION_POOL.slice();
  const out = [], kinds = {};
  while (out.length < 3 && pool.length) {
    const m = pool.splice(Math.floor(r() * pool.length), 1)[0];
    if (kinds[m.kind]) continue;
    kinds[m.kind] = 1;
    out.push(m.id);
  }
  return out;
}

export function missionById(id) { return MISSION_POOL.find((m) => m.id === id); }

export function freshState(day) {
  return { v: 1, day, list: pickMissions(day), prog: [0, 0, 0], claimed: [0, 0, 0], streak: 0, best: 0, lastDone: -1, done: 0, perfect: 0, coins: 0, ach: [], coachSeen: false, parkedTotal: 0, coinMilestone: 0, chestCelebrated: false };
}

/** Moves the state to `day`: new missions, streak kept only if yesterday had a completed mission. */
export function rollDay(st, day) {
  if (st.day === day) return st;
  const n = freshState(day);
  n.streak = st.lastDone >= day - 1 ? st.streak : 0;
  for (const k of ['best', 'lastDone', 'done', 'perfect', 'coins', 'parkedTotal', 'coinMilestone']) n[k] = st[k];
  n.ach = st.ach.slice();
  n.coachSeen = st.coachSeen === true;
  return n;
}

/** Applies progress of one kind. Returns ids of missions completed by this step. */
export function addProgress(st, kind, amount) {
  const finished = [];
  if (!(amount > 0)) return finished;
  st.list.forEach((id, i) => {
    const m = missionById(id);
    if (!m || m.kind !== kind || st.claimed[i]) return;
    st.prog[i] = Math.min(m.goal, st.prog[i] + amount);
    if (st.prog[i] >= m.goal) {
      st.claimed[i] = 1;
      st.done++;
      if (st.lastDone !== st.day) { st.streak = st.lastDone === st.day - 1 ? st.streak + 1 : 1; st.lastDone = st.day; }
      st.best = Math.max(st.best, st.streak);
      if (st.claimed.every(Boolean)) st.perfect++;
      finished.push(id);
    }
  });
  return finished;
}

/** Seeds persistent lifetime-coin achievements once, then counts only new lifetime growth. */
export function syncLifetimeCoins(st, current, previous) {
  if (!Number.isFinite(current) || current < 0) return { last: previous, earned: 0, initialized: false };
  const value = Math.floor(current);
  if (!Number.isFinite(previous) || previous < 0) {
    st.coins = Math.max(st.coins, value);
    return { last: value, earned: 0, initialized: true };
  }
  const last = Math.max(Math.floor(previous), value); // lifetime score is grow-only
  const earned = last - Math.floor(previous);
  if (earned) st.coins += earned;
  return { last, earned, initialized: false };
}

/** Counts one confirmed park event and returns a collector milestone crossed, if any. */
export function recordPark(st) {
  const before = Math.max(0, Math.floor(st.parkedTotal || 0));
  st.parkedTotal = before + 1;
  return PARK_MILESTONES.find((goal) => before < goal && st.parkedTotal >= goal) || 0;
}

/** Seeds coin milestones silently on the first sample; subsequent crossings return the highest new threshold. */
export function observeCoinMilestone(st, coins, baseline = false) {
  if (!Number.isFinite(coins) || coins < 0) return 0;
  const total = Math.floor(coins);
  const current = Math.max(0, Math.floor(st.coinMilestone || 0));
  const reached = COIN_MILESTONES.filter((goal) => goal <= total);
  if (baseline) {
    st.coinMilestone = Math.max(current, reached.length ? reached[reached.length - 1] : 0);
    return 0;
  }
  const crossed = reached.filter((goal) => goal > current);
  if (!crossed.length) return 0;
  st.coinMilestone = crossed[crossed.length - 1];
  return st.coinMilestone;
}

/** Unlocks achievements now satisfied; returns newly unlocked ids. */
export function checkAchievements(st) {
  const fresh = [];
  for (const a of ACHIEVEMENTS) if (!st.ach.includes(a.id) && a.test(st)) { st.ach.push(a.id); fresh.push(a.id); }
  return fresh;
}

/** Parses and sanitizes stored state; malformed or incompatible data falls back safely to null. */
export function parseState(str) {
  try {
    const o = JSON.parse(str);
    if (!o || o.v !== 1 || !Number.isInteger(o.day) || !Array.isArray(o.list) || o.list.length !== 3 ||
        !Array.isArray(o.prog) || o.prog.length !== 3 || !Array.isArray(o.claimed) || o.claimed.length !== 3 ||
        !Array.isArray(o.ach)) return null;
    const missions = o.list.map(missionById);
    if (missions.some((m) => !m) || new Set(missions.map((m) => m.kind)).size !== 3) return null;
    const claimed = o.claimed.map((v) => v === true || v === 1 ? 1 : v === false || v === 0 ? 0 : -1);
    if (claimed.some((v) => v < 0)) return null;
    const prog = o.prog.map((v, i) => {
      if (!Number.isFinite(v) || v < 0) return -1;
      return claimed[i] ? missions[i].goal : Math.min(missions[i].goal, v);
    });
    if (prog.some((v) => v < 0)) return null;
    for (const k of ['streak', 'best', 'done', 'perfect', 'coins']) {
      if (!Number.isFinite(o[k]) || o[k] < 0) return null;
    }
    if (!Number.isInteger(o.lastDone) || o.lastDone < -1 || o.lastDone > o.day) return null;
    const validAch = new Set(ACHIEVEMENTS.map((a) => a.id));
    if (o.ach.some((id) => typeof id !== 'string' || !validAch.has(id))) return null;
    return {
      v: 1, day: o.day, list: o.list.slice(), prog,
      claimed, streak: Math.floor(o.streak), best: Math.floor(o.best), lastDone: o.lastDone,
      done: Math.floor(o.done), perfect: Math.floor(o.perfect), coins: Math.floor(o.coins),
      ach: Array.from(new Set(o.ach)), coachSeen: o.coachSeen === true,
      parkedTotal: Number.isSafeInteger(o.parkedTotal) && o.parkedTotal >= 0 ? o.parkedTotal : 0,
      coinMilestone: COIN_MILESTONES.includes(o.coinMilestone) ? o.coinMilestone : 0,
      chestCelebrated: o.chestCelebrated === true,
    };
  } catch (_) { return null; }
}

/** Merges a late-loaded saved state with this session's: same day keeps the higher progress. */
export function mergeStates(saved, sess) {
  if (!saved) return sess;
  if (saved.day !== sess.day) {
    const older = JSON.parse(JSON.stringify(saved));
    older.coachSeen = saved.coachSeen === true || sess.coachSeen === true;
    older.parkedTotal = Math.max(saved.parkedTotal || 0, sess.parkedTotal || 0);
    older.coinMilestone = Math.max(saved.coinMilestone || 0, sess.coinMilestone || 0);
    return older;
  }
  const m = JSON.parse(JSON.stringify(saved));
  for (let i = 0; i < 3; i++) {
    if (m.list[i] === sess.list[i]) { m.prog[i] = Math.max(m.prog[i], sess.prog[i]); m.claimed[i] = m.claimed[i] || sess.claimed[i]; }
  }
  for (const k of ['streak', 'best', 'lastDone', 'done', 'perfect', 'coins', 'parkedTotal', 'coinMilestone']) m[k] = Math.max(m[k] || 0, sess[k] || 0);
  m.ach = Array.from(new Set(m.ach.concat(sess.ach)));
  m.coachSeen = saved.coachSeen === true || sess.coachSeen === true;
  m.chestCelebrated = saved.chestCelebrated === true || sess.chestCelebrated === true;
  return m;
}
