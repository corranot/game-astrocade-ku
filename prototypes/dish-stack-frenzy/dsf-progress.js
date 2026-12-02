// PROTOTYPE - NOT FOR PRODUCTION
// Dish Stack Frenzy progression: save schema, 4 kitchens, 5 upgrades, 12 dish sets, the Daily Rinse Vault (YYYYMMDD,
// rollback-safe, 7-day streak, 5-minute 2x Golden Rinse), 3 daily bounties and the Monday 00:00 UTC weekly score.
// Pure functions over a plain state object (no THREE, no DOM): unit-tested in Node.

import { BOUNTIES, BOUNTY_WEEKLY, DEFAULT_CFG, KITCHENS, LANGS, MAGNET_CHANCE, MAX_LEVEL, SETS, UPGRADES } from './dsf-config.js';

const HOUR = 3600 * 1000;
const UP_IDS = UPGRADES.map((u) => u.id);
const SET_IDS = SETS.map((s) => s.id);

/** A fresh save (schema v1). */
export function createState() {
  return {
    v: 1, lang: '', muted: false, ftueDone: false, coins: 0, shiftsCleared: 0, bestStack: 0, bestCombo: 0,
    weeklyKey: '', weeklyScore: 0, kitchensUnlocked: [1], activeKitchen: 1,
    upgrades: { steady: 1, trips: 1, fever: 1, polish: 1, magnet: 1 },
    ownedSets: ['classic'], equippedSet: 'classic',
    vault: { unlockedAt: 0, lastClaimDate: '', lastClaimAt: 0, streak: 0, frenzyLeft: 0 },
    daily: { date: '', ids: [], done: [], progress: {} }
  };
}

const num = (v, lo, hi, d = lo) => { const n = Math.floor(Number(v)); return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : d; };
const BIG = 1e9;

/** Repairs any loaded value into a valid state: unknown keys dropped, numbers clamped, ids filtered. */
export function sanitize(raw) {
  const s = createState();
  if (!raw || typeof raw !== 'object') return s;
  s.lang = LANGS.includes(raw.lang) ? raw.lang : '';
  s.muted = raw.muted === true;
  s.ftueDone = raw.ftueDone === true;
  s.coins = num(raw.coins, 0, BIG);
  s.shiftsCleared = num(raw.shiftsCleared, 0, BIG);
  s.bestStack = num(raw.bestStack, 0, 99);
  s.bestCombo = num(raw.bestCombo, 0, BIG);
  s.weeklyKey = typeof raw.weeklyKey === 'string' && /^\d{4}-W\d{2}$/.test(raw.weeklyKey) ? raw.weeklyKey : '';
  s.weeklyScore = num(raw.weeklyScore, 0, BIG);
  const ks = Array.isArray(raw.kitchensUnlocked) ? raw.kitchensUnlocked.map(Number).filter((k) => KITCHENS.some((x) => x.id === k)) : [];
  s.kitchensUnlocked = [...new Set([1, ...ks])].sort((a, b) => a - b);
  s.activeKitchen = s.kitchensUnlocked.includes(Number(raw.activeKitchen)) ? Number(raw.activeKitchen) : 1;
  const up = raw.upgrades && typeof raw.upgrades === 'object' ? raw.upgrades : {};
  for (const id of UP_IDS) s.upgrades[id] = num(up[id], 1, MAX_LEVEL, 1);
  const own = Array.isArray(raw.ownedSets) ? raw.ownedSets.filter((x) => SET_IDS.includes(x)) : [];
  s.ownedSets = [...new Set(['classic', ...own])];
  s.equippedSet = s.ownedSets.includes(raw.equippedSet) ? raw.equippedSet : 'classic';
  const v = raw.vault && typeof raw.vault === 'object' ? raw.vault : {};
  s.vault.unlockedAt = num(v.unlockedAt, 0, 1e14);
  s.vault.lastClaimDate = typeof v.lastClaimDate === 'string' && /^\d{8}$/.test(v.lastClaimDate) ? v.lastClaimDate : '';
  s.vault.lastClaimAt = num(v.lastClaimAt, 0, 1e14);
  s.vault.streak = num(v.streak, 0, 9999);
  s.vault.frenzyLeft = num(v.frenzyLeft, 0, DEFAULT_CFG.vault.frenzySec);
  const d = raw.daily && typeof raw.daily === 'object' ? raw.daily : {};
  if (typeof d.date === 'string' && /^\d{8}$/.test(d.date)) {
    s.daily.date = d.date;
    s.daily.ids = Array.isArray(d.ids) ? d.ids.filter((x) => BOUNTIES.some((b) => b.id === x)).slice(0, 3) : [];
    s.daily.done = Array.isArray(d.done) ? d.done.filter((x) => s.daily.ids.includes(x)) : [];
    const p = d.progress && typeof d.progress === 'object' ? d.progress : {};
    for (const b of BOUNTIES) if (p[b.stat] !== undefined) s.daily.progress[b.stat] = num(p[b.stat], 0, BIG);
  }
  return s;
}

/**
 * A save that arrives after play started: the saved progress plus what this session earned on a fresh state.
 * Counters add, bests take the max, unlocks join.
 */
export function mergeLateSave(live, savedRaw) {
  const sv = sanitize(savedRaw), l = sanitize(live);
  sv.coins = Math.min(BIG, sv.coins + l.coins);
  sv.shiftsCleared += l.shiftsCleared;
  sv.bestStack = Math.max(sv.bestStack, l.bestStack);
  sv.bestCombo = Math.max(sv.bestCombo, l.bestCombo);
  if (l.weeklyKey && l.weeklyKey === sv.weeklyKey) sv.weeklyScore += l.weeklyScore;
  else if (l.weeklyKey && l.weeklyKey > sv.weeklyKey) { sv.weeklyKey = l.weeklyKey; sv.weeklyScore = l.weeklyScore; }
  sv.ftueDone = sv.ftueDone || l.ftueDone;
  if (l.lang) sv.lang = l.lang;
  sv.muted = sv.muted || l.muted;
  for (const id of UP_IDS) sv.upgrades[id] = Math.max(sv.upgrades[id], l.upgrades[id]);
  sv.ownedSets = [...new Set([...sv.ownedSets, ...l.ownedSets])];
  if (l.equippedSet !== 'classic') sv.equippedSet = l.equippedSet;
  sv.kitchensUnlocked = [...new Set([...sv.kitchensUnlocked, ...l.kitchensUnlocked])].sort((a, b) => a - b);
  if (l.activeKitchen !== 1) sv.activeKitchen = l.activeKitchen;
  if (!sv.vault.unlockedAt && l.vault.unlockedAt) sv.vault = l.vault;
  if (l.daily.date && l.daily.date === sv.daily.date) {
    for (const k of Object.keys(l.daily.progress)) sv.daily.progress[k] = (sv.daily.progress[k] || 0) + l.daily.progress[k];
    sv.daily.done = [...new Set([...sv.daily.done, ...l.daily.done])];
  } else if (l.daily.date && l.daily.date > sv.daily.date) sv.daily = l.daily;
  return sv;
}

/** Local calendar day as YYYYMMDD. */
export function dateKey(ms) {
  const d = new Date(ms);
  return String(d.getFullYear()) + String(d.getMonth() + 1).padStart(2, '0') + String(d.getDate()).padStart(2, '0');
}
/** The calendar day before key (YYYYMMDD). */
export function prevKey(key) {
  const d = new Date(Number(key.slice(0, 4)), Number(key.slice(4, 6)) - 1, Number(key.slice(6, 8)) - 1, 12);
  return dateKey(d.getTime());
}
/** ISO week of ms in UTC ("2026-W49"); weeks start Monday 00:00 UTC. */
export function weekKey(ms) {
  const d = new Date(ms);
  const day = (d.getUTCDay() + 6) % 7; // Monday 0
  const thu = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() - day + 3));
  const y = thu.getUTCFullYear(), jan4 = new Date(Date.UTC(y, 0, 4));
  const w = 1 + Math.round(((thu - jan4) / 86400000 - 3 + ((jan4.getUTCDay() + 6) % 7)) / 7);
  return `${y}-W${String(w).padStart(2, '0')}`;
}
/** Starts a new weekly score when the ISO week changed. Returns true when it reset. */
export function rollWeek(s, now) {
  const k = weekKey(now);
  if (s.weeklyKey === k) return false;
  if (s.weeklyKey && k < s.weeklyKey) return false; // the clock went back: keep the newer week
  s.weeklyKey = k; s.weeklyScore = 0; return true;
}

/** Stat modifiers from upgrades, the equipped set's perk and the Golden Rinse frenzy. */
export function playerMods(s, cfg = DEFAULT_CFG) {
  const u = s.upgrades, set = SETS.find((x) => x.id === s.equippedSet) || SETS[0];
  const [pk, pv] = set.perk, p = pv / 100;
  const has = (k) => pk === k || pk === 'all';
  const tripsAdd = (u.trips >= 2 ? 1 : 0) + (u.trips >= 3 ? 1 : 0) + (u.trips >= 5 ? 1 : 0);
  const frenzy = s.vault.frenzyLeft > 0 ? 2 : 1;
  return {
    safeHeight: cfg.stack.baseSafeHeight + (u.steady - 1),
    impulseMul: Math.max(0.3, (1 - 0.14 * (u.steady - 1)) * (has('steady') ? 1 - p : 1)),
    spillAngle: cfg.stack.spillAngleDeg + (cfg.stack.spillAngleMaxDeg - cfg.stack.spillAngleDeg) * (u.steady - 1) / (MAX_LEVEL - 1),
    spillDrop: u.steady >= MAX_LEVEL ? 1 : 2,
    startTrips: cfg.shift.baseTrips + tripsAdd,
    bonusThreshold: u.trips >= 4 ? cfg.shift.bonusTripThreshold - 1 : cfg.shift.bonusTripThreshold,
    feverChargeMul: (1 + 0.15 * (u.fever - 1)) * (has('fever') ? 1 + p : 1),
    feverDur: cfg.fever.durationSec + 0.9 * (u.fever - 1),
    coinMul: (1 + 0.18 * (u.polish - 1)) * (has('coins') ? 1 + p : 1) * frenzy,
    scoreMul: (has('score') ? 1 + p : 1) * frenzy,
    magnet: MAGNET_CHANCE[u.magnet - 1] || 0,
    frenzy: frenzy > 1
  };
}

/** Coins for the next level of an upgrade, or null at max. */
export function upgradeCost(s, id) {
  const up = UPGRADES.find((x) => x.id === id), lv = s.upgrades[id];
  return up && lv < MAX_LEVEL ? up.cost[lv - 1] : null;
}
/** Buys the next level when affordable. Returns the new level or 0. */
export function buyUpgrade(s, id) {
  const c = upgradeCost(s, id);
  if (c === null || s.coins < c) return 0;
  s.coins -= c; s.upgrades[id] += 1; return s.upgrades[id];
}
/** Buys (when not owned and affordable) or equips a dish set. Returns 'bought', 'equipped' or ''. */
export function buyOrEquipSet(s, id) {
  const set = SETS.find((x) => x.id === id);
  if (!set) return '';
  if (s.ownedSets.includes(id)) { s.equippedSet = id; return 'equipped'; }
  if (s.coins < set.cost) return '';
  s.coins -= set.cost; s.ownedSets.push(id); s.equippedSet = id; return 'bought';
}
/** The next kitchen to unlock (in order), or null when all are open. */
export function nextKitchen(s) { return KITCHENS.find((k) => !s.kitchensUnlocked.includes(k.id)) || null; }
/** Unlocks kitchen id (only the next one, when affordable) and makes it active. */
export function unlockKitchen(s, id) {
  const k = nextKitchen(s);
  if (!k || k.id !== id || s.coins < k.cost) return false;
  s.coins -= k.cost; s.kitchensUnlocked.push(id); s.activeKitchen = id; return true;
}
/** Switches to an unlocked kitchen. */
export function setKitchen(s, id) {
  if (!s.kitchensUnlocked.includes(id)) return false;
  s.activeKitchen = id; return true;
}

/** Opens the Daily Rinse Vault (after shift 2): first claim is tomorrow. */
export function unlockVault(s, now) {
  if (s.vault.unlockedAt) return false;
  s.vault.unlockedAt = now; s.vault.lastClaimDate = dateKey(now); s.vault.lastClaimAt = now; return true;
}
/** 'locked' | 'ready' | 'wait'. Ready on a later calendar day or 16 h after the last claim; a clock set back waits. */
export function vaultStatus(s, now, cfg = DEFAULT_CFG) {
  const v = s.vault;
  if (!v.unlockedAt) return 'locked';
  const dk = dateKey(now);
  if (dk < v.lastClaimDate || now < v.lastClaimAt) return 'wait';
  if (dk > v.lastClaimDate || now - v.lastClaimAt >= cfg.vault.hoursAlt * HOUR) return 'ready';
  return 'wait';
}
/** Reward for a given streak day (Day 1 = 250 ... Day 7+ = 700). */
export function vaultReward(streak, cfg = DEFAULT_CFG) {
  return cfg.vault.base + (Math.min(Math.max(1, streak), cfg.vault.streakCap) - 1) * cfg.vault.step;
}
/** Claims the vault: streak, coins and the 5-minute 2x Golden Rinse. Returns coins paid or 0. */
export function claimVault(s, now, cfg = DEFAULT_CFG) {
  if (vaultStatus(s, now, cfg) !== 'ready') return 0;
  const dk = dateKey(now), v = s.vault;
  v.streak = v.lastClaimDate === dk ? v.streak : v.lastClaimDate === prevKey(dk) ? v.streak + 1 : 1;
  if (v.streak < 1) v.streak = 1;
  const pay = vaultReward(v.streak, cfg);
  s.coins += pay; v.lastClaimDate = dk; v.lastClaimAt = now; v.frenzyLeft = cfg.vault.frenzySec;
  return pay;
}
/** Spends Golden Rinse play time. */
export function tickFrenzy(s, dt) { if (s.vault.frenzyLeft > 0) s.vault.frenzyLeft = Math.max(0, s.vault.frenzyLeft - dt); }

/** Deterministic pick of 3 bounty ids for a date key. */
export function bountiesFor(key) {
  let h = 2166136261;
  for (const ch of key) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0; }
  const pool = BOUNTIES.map((b) => b.id), out = [];
  while (out.length < 3) { h = (Math.imul(h, 1103515245) + 12345) >>> 0; out.push(pool.splice(h % pool.length, 1)[0]); }
  return out;
}
/** Sets today's 3 bounties on a new day (never for a date before the saved one). */
export function ensureDaily(s, now) {
  const dk = dateKey(now);
  if (s.daily.date === dk || (s.daily.date && dk < s.daily.date)) return false;
  s.daily = { date: dk, ids: bountiesFor(dk), done: [], progress: {} };
  return true;
}
/** Adds n to a daily stat; pays every bounty it completes. Returns the completed bounty objects. */
export function bumpDaily(s, stat, n) {
  if (!s.daily.date) return [];
  s.daily.progress[stat] = (s.daily.progress[stat] || 0) + n;
  const got = [];
  for (const id of s.daily.ids) {
    const b = BOUNTIES.find((x) => x.id === id);
    if (!b || b.stat !== stat || s.daily.done.includes(id) || s.daily.progress[stat] < b.target) continue;
    s.daily.done.push(id); s.coins += b.coins; s.weeklyScore += BOUNTY_WEEKLY; got.push(b);
  }
  return got;
}
