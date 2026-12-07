// Pure game-feel logic for Sprint Past the Tsunami (no window/document/lib access).
// Combo multiplier, near-miss detection, tsunami surge phases, power-ups and daily missions.

// ---------- combo ----------
export const COMBO_WINDOW = 3.2; // seconds between pickups before the chain breaks
export const comboMult = (n) => Math.min(5, 1 + Math.floor(n / 4)); // x1..x5, a tier every 4 pickups
export function comboAdd(c, t) {
  const n = c.n > 0 && t - c.t <= COMBO_WINDOW ? c.n + 1 : 1;
  return { n, t, best: Math.max(c.best || 0, n), up: comboMult(n) > comboMult(n - 1) };
}
export const comboAlive = (c, t) => c.n > 0 && t - c.t <= COMBO_WINDOW;
export const comboLeft = (c, t) => (comboAlive(c, t) ? 1 - (t - c.t) / COMBO_WINDOW : 0);

// ---------- near miss ----------
// obstacle passed on the ground without a hit, close enough to feel it (hit radius is 1.75)
export const isNearMiss = (dx, hit, air) => !hit && air <= 0 && Math.abs(dx) >= 1.75 && Math.abs(dx) < 2.6;
// tsunami close call: the gap dipped under 5 m and the runner escaped back past 14 m
export function closeCall(cc, gap) {
  if (gap < 5) return { armed: true, fire: false };
  if (cc.armed && gap > 14) return { armed: false, fire: true };
  return { armed: cc.armed, fire: false };
}

// ---------- tsunami surge ----------
export const SURGE_EVERY = 24, SURGE_WARN = 2.2, SURGE_LEN = 4, SURGE_START = 14;
// phase: 'calm' | 'warn' | 'surge' | 'ebb'; mult scales the tsunami speed.
// Every 3rd surge is a MEGA TSUNAMI (boss): harder push, deeper ebb, still speed-neutral per cycle.
export const isBoss = (k) => k % 3 === 2;
export function surge(t, bossOn = true) {
  if (t < SURGE_START) return { phase: 'calm', mult: 1, k: -1, boss: false };
  const u = (t - SURGE_START) % SURGE_EVERY,
    k = Math.floor((t - SURGE_START) / SURGE_EVERY),
    boss = bossOn && isBoss(k),
    a = boss ? 0.5 : 0.3;
  if (u < SURGE_WARN) return { phase: 'warn', mult: 1, k, boss };
  if (u < SURGE_WARN + SURGE_LEN) return { phase: 'surge', mult: 1 + a, k, boss };
  if (u < SURGE_WARN + SURGE_LEN * 2) return { phase: 'ebb', mult: 1 - a, k, boss }; // pays the surge back
  return { phase: 'calm', mult: 1, k, boss };
}

// ---------- adaptive music ----------
// 0..1 intensity from wave danger and surge phase; drives BGM tempo and brightness
export function musicHeat(danger, phase, boss) {
  const p = phase === 'surge' ? (boss ? 1 : 0.7) : phase === 'warn' ? 0.45 : 0;
  return Math.max(0, Math.min(1, Math.max(danger, p)));
}
export const musicBpm = (heat) => Math.round(128 + heat * 34);

// ---------- moving obstacles ----------
export const movingChance = (d) => (d < 250 ? 0 : Math.min(0.45, 0.15 + (d - 250) / 3000));
export const movingX = (bx, amp, ph, t) => Math.max(-4.4, Math.min(4.4, bx + Math.sin(t * 2.2 + ph) * amp));

// First-run authored route: early, spaced-apart rewards teach movement without random unfair hits.
// The runner starts center: grab the left-lane collectible, jump center, dodge right, then try a power-up.
export const INTRO_ROUTE = Object.freeze({
  orb: Object.freeze({ d: 12, x: 0 }),
  pickup: Object.freeze({ d: 18, x: -3.2 }),
  jump: Object.freeze({ d: 44, x: 0 }),
  obstacle: Object.freeze({ d: 66, x: 3.2 }),
  power: Object.freeze({ d: 92, x: 0 }),
});

// Daily Wave palette, stable for the UTC day, visually distinct without changing gameplay.
export const DAILY_WAVE_THEMES = [
  { id: 'azure', sky: '#8cc4ea', deep: '#021a33', mid: '#07466e', lip: '#2aa39a', foam: '#eef6f5', silt: '#5b6b5a' },
  { id: 'teal', sky: '#92d9d2', deep: '#03252c', mid: '#087887', lip: '#67d7c7', foam: '#ecfffb', silt: '#4b6860' },
  { id: 'moon', sky: '#718abf', deep: '#10172e', mid: '#354d80', lip: '#86a8ed', foam: '#f0f5ff', silt: '#41465f' },
  { id: 'sunset', sky: '#efaa88', deep: '#30162b', mid: '#813b58', lip: '#ff9368', foam: '#fff0d7', silt: '#66403b' },
  { id: 'emerald', sky: '#91c9a4', deep: '#03261e', mid: '#126452', lip: '#8bd9a1', foam: '#eeffea', silt: '#3a6043' },
];
export function dailyWaveTheme(day) {
  const t = Date.parse(day + 'T00:00:00Z');
  return Number.isFinite(t)
    ? ((Math.floor(t / 86400000) % DAILY_WAVE_THEMES.length) + DAILY_WAVE_THEMES.length) % DAILY_WAVE_THEMES.length
    : hashStr('wave:' + day) % DAILY_WAVE_THEMES.length;
}
export const DAILY_WAVE_REWARD = 250;
// A daily win is paid at most once for the UTC date, preserving the previous day's progress.
export function dailyWaveClaim(savedDay, alreadyDone, today, unlocked = true) {
  const same = savedDay === today,
    done = same && !!alreadyDone;
  return { day: today, done: done || !!unlocked, paid: !done && !!unlocked };
}

// ---------- power-ups ----------
export const POWERS = {
  shield: { ic: '🛡️', col: '#4fd1ff', dur: 12 }, // blocks the next obstacle hit
  magnet: { ic: '🧲', col: '#ff5ad1', dur: 7 }, // pulls Brainrots & orbs from far away
  surf: { ic: '🏄', col: '#20e3b2', dur: 3.5 }, // ride the wave: pushes the tsunami back + boost
};
export const POWER_KEYS = Object.keys(POWERS);
export function pickPower(r, gap) {
  // the surfboard shows up more when the wave is close
  if (gap < 18 && r < 0.5) return 'surf';
  return POWER_KEYS[Math.floor(r * POWER_KEYS.length) % POWER_KEYS.length];
}
export const nextPowerGap = (r) => 150 + r * 110;

// ---------- daily missions ----------
// kind: stat counted, per: 'run' (best in one run) or 'day' (summed across runs today)
export const MISSION_POOL = [
  { k: 'dist', per: 'run', n: [300, 600, 1000] },
  { k: 'grab', per: 'day', n: [10, 20, 35] },
  { k: 'rare', per: 'day', n: [2, 4, 7] }, // Epic or better
  { k: 'jump', per: 'day', n: [5, 10, 18] },
  { k: 'combo', per: 'run', n: [8, 14, 22] },
  { k: 'near', per: 'day', n: [4, 8, 14] },
  { k: 'power', per: 'day', n: [2, 4, 7] },
  { k: 'rush', per: 'day', n: [10, 25, 45] },
];
export function hashStr(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}
function rng(seed) {
  let a = seed || 1;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
// 3 distinct missions for a day, one of each difficulty tier
export function genMissions(day) {
  const R = rng(hashStr('spt' + day)),
    pool = MISSION_POOL.slice(),
    out = [];
  for (let tier = 0; tier < 3; tier++) {
    const m = pool.splice(Math.floor(R() * pool.length), 1)[0];
    out.push({ k: m.k, per: m.per, goal: m.n[tier], tier, p: 0, done: 0, claimed: 0 });
  }
  return out;
}
// run: stats of the run so far { dist, grab, rare, jump, combo, near, power, rush }
// base: daily totals before this run (for 'day' missions). Returns ids that just completed.
export function progressMissions(ms, run, base) {
  const fresh = [];
  ms.forEach((m, i) => {
    if (m.done) return;
    const v = m.per === 'run' ? Math.max(m.p, run[m.k] || 0) : (base[i] || 0) + (run[m.k] || 0);
    m.p = Math.min(m.goal, Math.floor(v));
    if (m.p >= m.goal) {
      m.done = 1;
      fresh.push(i);
    }
  });
  return fresh;
}
export const missionReward = (tier, mult) => Math.floor([250, 600, 1500][tier] * mult);

// ---------- run trails (cosmetic skins bought with coins) ----------
export const SKINS = [
  { id: 'dust', ic: '💨', cost: 0, cols: ['#e8dcc0'] },
  { id: 'fire', ic: '🔥', cost: 2500, cols: ['#ff7b2e', '#ffd24a', '#ff3b30'] },
  { id: 'ice', ic: '❄️', cost: 6000, cols: ['#bfefff', '#7ff3ff', '#ffffff'] },
  { id: 'gold', ic: '✨', cost: 20000, cols: ['#ffd24a', '#fff1a6', '#ffb800'] },
  { id: 'galaxy', ic: '🌌', cost: 60000, cols: ['#6a4cff', '#ff2bd6', '#2bf5ff'] },
  { id: 'rainbow', ic: '🌈', cost: 150000, cols: ['#ff3b5c', '#ffb800', '#ffe14a', '#3fbf5a', '#3fa9f5', '#b04cff'] },
];
export const skinById = (id) => SKINS.find((k) => k.id === id) || SKINS[0];
export const trailColor = (skin, step) => skin.cols[step % skin.cols.length];

// ---------- achievements (permanent, auto-claimed) ----------
// v(st) reads the lifetime stats object { best, found, combo, near, close, pw, boss, reb, runs }
export const ACH = [
  { id: 'd500', ic: '🏃', k: 'best', goal: 500, rw: 300 },
  { id: 'd1k', ic: '🏃', k: 'best', goal: 1000, rw: 1000 },
  { id: 'd2k', ic: '🚀', k: 'best', goal: 2000, rw: 4000 },
  { id: 'd5k', ic: '🌠', k: 'best', goal: 5000, rw: 20000 },
  { id: 'c10', ic: '🔥', k: 'combo', goal: 10, rw: 500 },
  { id: 'c25', ic: '🔥', k: 'combo', goal: 25, rw: 3000 },
  { id: 'n50', ic: '😱', k: 'near', goal: 50, rw: 1500 },
  { id: 'cc10', ic: '💦', k: 'close', goal: 10, rw: 2000 },
  { id: 'p25', ic: '⚡', k: 'pw', goal: 25, rw: 2500 },
  { id: 'boss1', ic: '🌊', k: 'boss', goal: 1, rw: 3000 },
  { id: 'boss10', ic: '👑', k: 'boss', goal: 10, rw: 25000 },
  { id: 'f9', ic: '🧠', k: 'found', goal: 9, rw: 2000 },
  { id: 'f18', ic: '🏆', k: 'found', goal: 18, rw: 50000 },
  { id: 'reb1', ic: '🔁', k: 'reb', goal: 1, rw: 5000 },
  { id: 'r50', ic: '🎽', k: 'runs', goal: 50, rw: 5000 },
];
// returns the ids that are newly reached (not yet in `have`)
export function checkAch(st, have) {
  return ACH.filter((a) => !have.includes(a.id) && (st[a.k] || 0) >= a.goal).map((a) => a.id);
}

// ---------- progressive unlocks (first sessions stay readable) ----------
// runs = finished runs before this one, best = best distance so far
export function unlocks(runs, best) {
  return {
    surge: runs >= 1, // run 2+: tsunami surges
    moving: runs >= 2, // run 3+: sliding barriers
    missions: runs >= 2, // run 3+: daily missions button + mission toasts
    ach: runs >= 1, // achievement toasts after the first run
    boss: runs >= 2 && best >= 500, // MEGA TSUNAMI once the player can reach 500 m
  };
}

// ---------- banner queue: at most `max` waiting, higher priority wins, no duplicates ----------
export function queueBanner(q, item, max = 2) {
  if (q.some((b) => b.a === item.a && b.b === item.b)) return q;
  const out = q.concat([item]).sort((x, y) => y.p - x.p); // stable: equal priority keeps order
  return out.slice(0, max);
}

// ---------- economy guards ----------
// combo adds 25% of a Brainrot's grab value per tier above x1 (x5 => +100%)
export const comboCoinBonus = (grab, mult) => Math.floor(grab * (mult - 1) * 0.25);
// one-off rewards (missions / achievements) are capped to a share of the next Rebirth cost,
// so they speed progress up without skipping upgrade tiers
export const capReward = (rw, rebCost, share = 0.2) => Math.max(1, Math.floor(Math.min(rw, rebCost * share)));

// ---------- result screen: the nearest goal for "one more run" ----------
// returns { k: 'best', left } when close to the record, { k: 'mis', i, left } for the closest
// unfinished mission, or null
export function nearGoal(d, best, ms) {
  if (best > 0 && d < best && d >= best * 0.6) return { k: 'best', left: Math.ceil(best - d) };
  let pick = null;
  (ms || []).forEach((m, i) => {
    if (m.done) return;
    const f = m.p / m.goal;
    if (f >= 0.3 && (!pick || f > pick.f)) pick = { k: 'mis', i, left: m.goal - m.p, f };
  });
  if (pick) delete pick.f;
  return pick;
}
