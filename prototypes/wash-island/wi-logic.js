// PROTOTYPE - NOT FOR PRODUCTION
// Pure game-state, progression, weekly leaderboard reset, daily anti-rollback, and save merge logic (zero Three.js).

import { DEFAULT_CFG, LANGS, UPGRADES, ZONES } from './wi-config.js';

export const SAVE_VERSION = 1;

/** Returns YYYYMMDD integer in local calendar time (used with strict '>' so clock rollback never pays twice). */
export function localDateKey(date = new Date()) {
  const y = date.getFullYear();
  const m = date.getMonth() + 1;
  const d = date.getDate();
  return y * 10000 + m * 100 + d;
}

/** Returns ISO UTC week key (YYYYWww) resetting every Monday 00:00 UTC for the weekly leaderboard. */
export function isoWeekKey(date = new Date()) {
  const tmp = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  const day = tmp.getUTCDay() || 7;
  tmp.setUTCDate(tmp.getUTCDate() + 4 - day);
  const yearStart = new Date(Date.UTC(tmp.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil((((tmp - yearStart) / 86400000) + 1) / 7);
  return `${tmp.getUTCFullYear()}W${String(weekNo).padStart(2, '0')}`;
}

export function createInitialState(now = new Date(), lang = 'en') {
  const zones = {};
  for (const z of ZONES) {
    zones[z.id] = { cleaned: 0, total: z.patchCount, petCleaned: 0, petRescued: false, built: false };
  }
  const upgrades = {};
  for (const u of UPGRADES) upgrades[u.id] = u.id === 'helper' ? 0 : 1;
  return {
    v: SAVE_VERSION,
    lang: LANGS.includes(lang) ? lang : 'en',
    muted: false,
    coins: 0,
    totalCleaned: 0,
    surgeCharge: 0,
    ftueStep: 0,
    ftueDone: false,
    weekKey: isoWeekKey(now),
    weeklyShine: 0,
    lastDailyKey: 0,
    dailyStreak: 0,
    zones,
    upgrades
  };
}

export function upgradeCost(upId, currentLv) {
  const def = UPGRADES.find((u) => u.id === upId);
  if (!def || currentLv >= def.maxLv) return Infinity;
  const exp = upId === 'helper' ? currentLv : Math.max(0, currentLv - 1);
  return Math.round((def.baseCost * Math.pow(def.costMul, exp)) / 5) * 5;
}

export function playerStats(state, cfg = DEFAULT_CFG, surgeActive = false) {
  const u = state.upgrades;
  const p = cfg.player;
  const s = cfg.surge;
  const nozzleLv = Math.max(1, u.nozzle || 1);
  const powerLv = Math.max(1, u.power || 1);
  const bootsLv = Math.max(1, u.boots || 1);
  const magnetLv = Math.max(1, u.magnet || 1);
  const helperLv = Math.max(0, u.helper || 0);
  return {
    speed: p.baseSpeed + (bootsLv - 1) * p.speedPerLv,
    range: p.sprayRange + (nozzleLv - 1) * p.rangePerLv,
    width: (p.baseWidth + (nozzleLv - 1) * p.widthPerLv) * (surgeActive ? s.widthMul : 1),
    power: (p.basePower + (powerLv - 1) * p.powerPerLv) * (surgeActive ? s.powerMul : 1),
    magnet: p.baseMagnet + (magnetLv - 1) * p.magnetPerLv,
    helperCount: helperLv
  };
}

/** Ensures weeklyShine resets on a new ISO UTC Monday without losing lifetime progress. */
export function rollWeekIfNeeded(state, now = new Date()) {
  const wk = isoWeekKey(now);
  if (state.weekKey !== wk) {
    state.weekKey = wk;
    state.weeklyShine = 0;
  }
  return state;
}

/** Awards weekly shine points after checking ISO week boundary. */
export function addShine(state, pts, now = new Date()) {
  rollWeekIfNeeded(state, now);
  state.weeklyShine = Math.min(9999999, Math.max(0, Math.round(state.weeklyShine + pts)));
  return state.weeklyShine;
}

/** Checks if a daily gift can be claimed today (strictly greater YYYYMMDD prevents clock-rollback exploits). */
export function canClaimDaily(state, now = new Date()) {
  const today = localDateKey(now);
  return today > (state.lastDailyKey || 0);
}

/** Claims the daily gift once per advancing local date; returns { claimed, coins, streak }. */
export function claimDaily(state, cfg = DEFAULT_CFG, now = new Date()) {
  const today = localDateKey(now);
  if (today <= (state.lastDailyKey || 0)) return { claimed: false, coins: 0, streak: state.dailyStreak || 0 };
  const yesterday = new Date(now.getTime() - 86400000);
  const prevKey = localDateKey(yesterday);
  const nextStreak = state.lastDailyKey === prevKey ? Math.min(7, (state.dailyStreak || 0) + 1) : 1;
  const coins = cfg.rewards.dailyBaseCoins + (nextStreak - 1) * cfg.rewards.dailyStreakStep;
  state.lastDailyKey = today;
  state.dailyStreak = nextStreak;
  state.coins = Math.min(9999999, (state.coins || 0) + coins);
  addShine(state, 50, now);
  return { claimed: true, coins, streak: nextStreak };
}

/** Purchases one upgrade level if affordable; returns true on purchase. */
export function buyUpgrade(state, upId, now = new Date()) {
  const def = UPGRADES.find((u) => u.id === upId);
  if (!def) return false;
  const cur = state.upgrades[upId] ?? (upId === 'helper' ? 0 : 1);
  if (cur >= def.maxLv) return false;
  const cost = upgradeCost(upId, cur);
  if ((state.coins || 0) < cost) return false;
  state.coins -= cost;
  state.upgrades[upId] = cur + 1;
  addShine(state, 40, now);
  if (!state.ftueDone && state.ftueStep === 2) {
    state.ftueStep = 3;
    state.ftueDone = true;
  }
  return true;
}

export function totalCleanRatio(state) {
  let cleaned = 0, total = 0;
  for (const z of ZONES) {
    const zs = state.zones[z.id];
    cleaned += (zs ? zs.cleaned : 0) + (zs && zs.petRescued ? 4 : 0);
    total += z.patchCount + 4;
  }
  return total ? Math.min(1, cleaned / total) : 0;
}

export function rescuedPetCount(state) {
  return ZONES.reduce((n, z) => n + (state.zones[z.id]?.petRescued ? 1 : 0), 0);
}

export function builtZoneCount(state) {
  return ZONES.reduce((n, z) => n + (state.zones[z.id]?.built ? 1 : 0), 0);
}

/** Single source of truth for the active goal pill, hero-to-goal ground trail, and spotlight FTUE. */
export function currentGoal(state) {
  const z1 = state.zones.fountain;
  const z2 = state.zones.slide;
  if (!z1.petRescued) return { kind: 'pet', zoneId: 'fountain', key: 'goalWashPet', ftueStep: 0 };
  if (z1.cleaned < z1.total) return { kind: 'mud', zoneId: 'fountain', key: 'goalWashZone1', ftueStep: 0 };
  if (!z1.built) return { kind: 'build', zoneId: 'fountain', key: 'goalBuildZone1', ftueStep: 1 };
  if ((state.upgrades.nozzle || 1) < 2 && (state.coins || 0) >= upgradeCost('nozzle', 1)) {
    return { kind: 'upgrade', zoneId: 'fountain', key: 'goalUpgrade', ftueStep: 2 };
  }
  if (!z2.petRescued) return { kind: 'pet', zoneId: 'slide', key: 'goalWashOtter', ftueStep: 3 };
  if (z2.cleaned < z2.total) return { kind: 'mud', zoneId: 'slide', key: 'goalWashZone2', ftueStep: 3 };
  if (!z2.built) return { kind: 'build', zoneId: 'slide', key: 'goalBuildZone2', ftueStep: 3 };
  return { kind: 'free', zoneId: 'slide', key: 'goalShine', ftueStep: 3 };
}

/** Sanitizes and clamps any untrusted/corrupted saved JSON into a safe state object. */
export function sanitizeSave(raw, now = new Date(), fallbackLang = 'en') {
  const base = createInitialState(now, fallbackLang);
  if (!raw || typeof raw !== 'object') return base;
  const num = (v, lo, hi, d) => {
    const n = Number(v);
    return Number.isFinite(n) ? Math.max(lo, Math.min(hi, Math.round(n))) : d;
  };
  base.lang = LANGS.includes(raw.lang) ? raw.lang : base.lang;
  base.muted = Boolean(raw.muted);
  base.coins = num(raw.coins, 0, 9999999, 0);
  base.totalCleaned = num(raw.totalCleaned, 0, 9999999, 0);
  base.surgeCharge = num(raw.surgeCharge, 0, 100, 0);
  base.ftueStep = num(raw.ftueStep, 0, 3, 0);
  base.ftueDone = Boolean(raw.ftueDone) || base.ftueStep >= 3;
  base.lastDailyKey = num(raw.lastDailyKey, 0, 29991231, 0);
  base.dailyStreak = num(raw.dailyStreak, 0, 7, 0);
  const wk = typeof raw.weekKey === 'string' && /^\d{4}W\d{2}$/.test(raw.weekKey) ? raw.weekKey : base.weekKey;
  base.weekKey = wk;
  base.weeklyShine = num(raw.weeklyShine, 0, 9999999, 0);
  rollWeekIfNeeded(base, now);

  if (raw.upgrades && typeof raw.upgrades === 'object') {
    for (const u of UPGRADES) {
      const minLv = u.id === 'helper' ? 0 : 1;
      base.upgrades[u.id] = num(raw.upgrades[u.id], minLv, u.maxLv, minLv);
    }
  }
  if (raw.zones && typeof raw.zones === 'object') {
    for (const z of ZONES) {
      const rz = raw.zones[z.id];
      if (!rz || typeof rz !== 'object') continue;
      const built = Boolean(rz.built);
      base.zones[z.id] = {
        cleaned: built ? z.patchCount : num(rz.cleaned, 0, z.patchCount, 0),
        total: z.patchCount,
        petCleaned: (built || rz.petRescued) ? 1 : Math.max(0, Math.min(1, Number(rz.petCleaned) || 0)),
        petRescued: Boolean(rz.petRescued) || built,
        built
      };
    }
  }
  return base;
}

/** Merges a late-arriving host save into live session state without ever wiping progress made before read completed. */
export function mergeLateSave(live, savedRaw, now = new Date()) {
  const saved = sanitizeSave(savedRaw, now, live.lang);
  rollWeekIfNeeded(live, now);
  rollWeekIfNeeded(saved, now);
  const out = createInitialState(now, saved.lang || live.lang);
  out.muted = live.muted || saved.muted;
  out.coins = Math.max(live.coins || 0, saved.coins || 0);
  out.totalCleaned = Math.max(live.totalCleaned || 0, saved.totalCleaned || 0);
  out.surgeCharge = Math.max(live.surgeCharge || 0, saved.surgeCharge || 0);
  out.ftueStep = Math.max(live.ftueStep || 0, saved.ftueStep || 0);
  out.ftueDone = Boolean(live.ftueDone || saved.ftueDone || out.ftueStep >= 3);
  out.lastDailyKey = Math.max(live.lastDailyKey || 0, saved.lastDailyKey || 0);
  out.dailyStreak = Math.max(live.dailyStreak || 0, saved.dailyStreak || 0);
  out.weekKey = isoWeekKey(now);
  out.weeklyShine = Math.max(live.weeklyShine || 0, saved.weeklyShine || 0);
  for (const u of UPGRADES) {
    out.upgrades[u.id] = Math.max(live.upgrades[u.id] || 0, saved.upgrades[u.id] || 0);
  }
  for (const z of ZONES) {
    const a = live.zones[z.id];
    const b = saved.zones[z.id];
    const built = Boolean(a.built || b.built);
    out.zones[z.id] = {
      cleaned: built ? z.patchCount : Math.max(a.cleaned, b.cleaned),
      total: z.patchCount,
      petCleaned: built ? 1 : Math.max(a.petCleaned, b.petCleaned),
      petRescued: Boolean(a.petRescued || b.petRescued || built),
      built
    };
  }
  return out;
}
