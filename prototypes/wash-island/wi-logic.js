// PROTOTYPE - NOT FOR PRODUCTION
// Pure game-state, 8-zone & 24-pet progression, Daily Rare Visitors, Golden Storm waves, weekly reset, and save merge.

import { DAILY_VISITORS, DEFAULT_CFG, GOLDEN_STORM_PATCHES, LANGS, UPGRADES, ZONES } from './wi-config.js';

export const SAVE_VERSION = 2;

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

/** Deterministic rotating Daily Rare Visitor for a given local calendar date. */
export function dailyVisitorForDate(date = new Date()) {
  const key = localDateKey(date);
  return DAILY_VISITORS[key % DAILY_VISITORS.length];
}

/** Flat list of all 24 island pets with their parent zoneId attached. */
export function allIslandPets() {
  const out = [];
  for (const z of ZONES) {
    for (const p of z.pets) out.push({ ...p, zoneId: z.id, biome: z.biome });
  }
  return out;
}

export function createInitialState(now = new Date(), lang = 'en') {
  const zones = {};
  const pets = {};
  for (const z of ZONES) {
    zones[z.id] = { cleaned: 0, total: z.patchCount, built: false };
    for (const p of z.pets) {
      pets[p.id] = { clean: 0, rescued: false };
    }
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
    dailyVisitors: [],
    goldenDailyKey: 0,
    stormWave: 0,
    stormCleaned: 0,
    zones,
    pets,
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

/** Compact number formatter for narrow HUD pills (999 -> "999", 1450 -> "1.5K"). */
export function formatCompact(n) {
  const v = Math.max(0, Math.floor(Number(n) || 0));
  if (v < 1000) return String(v);
  if (v < 10000) return `${(v / 1000).toFixed(1).replace(/\.0$/, '')}K`;
  if (v < 1000000) return `${Math.floor(v / 1000)}K`;
  return `${(v / 1000000).toFixed(1).replace(/\.0$/, '')}M`;
}

/** Calendar-safe yesterday YYYYMMDD key (immune to 23-hour DST spring-forward transitions). */
function yesterdayDateKey(now = new Date()) {
  return localDateKey(new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1));
}

/** Checks if a daily gift can be claimed today (strictly greater YYYYMMDD prevents clock-rollback exploits). */
export function canClaimDaily(state, now = new Date()) {
  const today = localDateKey(now);
  return today > (state.lastDailyKey || 0);
}

/** Computes exact next streak, coin reward, and rotating Rare Visitor so modal preview matches claimDaily 100%. */
export function previewDaily(state, cfg = DEFAULT_CFG, now = new Date()) {
  const today = localDateKey(now);
  const canClaim = today > (state.lastDailyKey || 0);
  const prevKey = yesterdayDateKey(now);
  const streak = state.lastDailyKey === prevKey ? Math.min(7, (state.dailyStreak || 0) + 1) : 1;
  const coins = cfg.rewards.dailyBaseCoins + (streak - 1) * cfg.rewards.dailyStreakStep;
  const visitor = dailyVisitorForDate(now);
  return { canClaim, streak, coins, visitor };
}

/** Claims the daily gift once per advancing local date, unlocking today's Daily Rare Visitor too. */
export function claimDaily(state, cfg = DEFAULT_CFG, now = new Date()) {
  const info = previewDaily(state, cfg, now);
  if (!info.canClaim) {
    return { claimed: false, coins: 0, streak: state.dailyStreak || 0, visitor: null };
  }
  state.lastDailyKey = localDateKey(now);
  state.dailyStreak = info.streak;
  state.coins = Math.min(9999999, (state.coins || 0) + info.coins);
  if (!Array.isArray(state.dailyVisitors)) state.dailyVisitors = [];
  if (!state.dailyVisitors.includes(info.visitor.id)) state.dailyVisitors.push(info.visitor.id);
  addShine(state, 60, now);
  return { claimed: true, coins: info.coins, streak: info.streak, visitor: info.visitor };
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

export function rescuedPetCount(state) {
  let n = 0;
  for (const z of ZONES) {
    for (const p of z.pets) {
      if (state.pets && state.pets[p.id] && state.pets[p.id].rescued) n++;
    }
  }
  return n;
}

export function zoneRescuedCount(state, zoneId) {
  const z = ZONES.find((item) => item.id === zoneId);
  if (!z) return 0;
  let n = 0;
  for (const p of z.pets) {
    if (state.pets && state.pets[p.id] && state.pets[p.id].rescued) n++;
  }
  return n;
}

export function builtZoneCount(state) {
  return ZONES.reduce((n, z) => n + (state.zones[z.id]?.built ? 1 : 0), 0);
}

export function totalCleanRatio(state) {
  let cleaned = 0, total = 0;
  for (const z of ZONES) {
    const zs = state.zones[z.id];
    cleaned += zs ? zs.cleaned : 0;
    total += z.patchCount;
    for (const p of z.pets) {
      if (state.pets && state.pets[p.id] && state.pets[p.id].rescued) cleaned += 2;
      total += 2;
    }
  }
  return total ? Math.min(1, cleaned / total) : 0;
}

/** Starts or advances a repeatable Golden Storm wave once all 8 zones are rebuilt (never stops dead). */
export function startNextStormWave(state) {
  state.stormWave = (state.stormWave || 0) + 1;
  state.stormCleaned = 0;
  return state.stormWave;
}

/** Single source of truth for the active goal pill, hero-to-goal ground trail, and spotlight FTUE across all 8 zones. */
export function currentGoal(state) {
  // Zone 1 FTUE arc: hero pet -> mud -> build -> first Nozzle upgrade (exits cleanly once FTUE is done/skipped).
  const z1 = state.zones.fountain;
  const pup = state.pets.golden_pup;
  if (!pup || !pup.rescued) {
    return { kind: 'pet', zoneId: 'fountain', petId: 'golden_pup', key: 'goalWashPet', ftueStep: 0 };
  }
  if (z1.cleaned < z1.total) {
    return { kind: 'mud', zoneId: 'fountain', key: 'goalWashZone', vars: { z: 'fountain' }, ftueStep: 0 };
  }
  if (!z1.built) {
    return { kind: 'build', zoneId: 'fountain', key: 'goalBuildZone', vars: { z: 'fountain' }, ftueStep: 1 };
  }
  if (!state.ftueDone && (state.upgrades.nozzle || 1) < 2 && (state.coins || 0) >= upgradeCost('nozzle', 1)) {
    return { kind: 'upgrade', zoneId: 'fountain', key: 'goalUpgrade', ftueStep: 2 };
  }

  // Remaining zones 2..8 in scenic island order: hero pet -> zone mud -> build pad.
  for (let i = 1; i < ZONES.length; i++) {
    const zDef = ZONES[i];
    const zs = state.zones[zDef.id];
    const heroPet = zDef.pets.find((p) => p.hero) || zDef.pets[0];
    if (heroPet && (!state.pets[heroPet.id] || !state.pets[heroPet.id].rescued)) {
      return { kind: 'pet', zoneId: zDef.id, petId: heroPet.id, key: 'goalRescuePet', vars: { p: heroPet.id }, ftueStep: 3 };
    }
    if (zs.cleaned < zs.total) {
      return { kind: 'mud', zoneId: zDef.id, key: 'goalWashZone', vars: { z: zDef.id }, ftueStep: 3 };
    }
    if (!zs.built) {
      return { kind: 'build', zoneId: zDef.id, key: 'goalBuildZone', vars: { z: zDef.id }, ftueStep: 3 };
    }
  }

  // Any remaining unrescued side stray pet anywhere on the island.
  for (const zDef of ZONES) {
    for (const p of zDef.pets) {
      if (!state.pets[p.id] || !state.pets[p.id].rescued) {
        return { kind: 'pet', zoneId: zDef.id, petId: p.id, key: 'goalRescuePet', vars: { p: p.id }, ftueStep: 3 };
      }
    }
  }

  // All 8 zones built & 24 pets happy -> repeatable Golden Storm bonus wave!
  return {
    kind: 'storm',
    zoneId: 'fountain',
    key: 'goalGoldenStorm',
    stormRemaining: Math.max(0, GOLDEN_STORM_PATCHES - (state.stormCleaned || 0)),
    ftueStep: 3
  };
}

/** Sanitizes and migrates v1 or v2 saved JSON into a safe clamped state object. */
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
  base.goldenDailyKey = num(raw.goldenDailyKey, 0, 29991231, 0);
  base.stormWave = num(raw.stormWave, 0, 9999, 0);
  base.stormCleaned = num(raw.stormCleaned, 0, GOLDEN_STORM_PATCHES, 0);

  if (Array.isArray(raw.dailyVisitors)) {
    const validIds = new Set(DAILY_VISITORS.map((v) => v.id));
    base.dailyVisitors = [...new Set(raw.dailyVisitors.filter((id) => validIds.has(id)))];
  }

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
        built
      };
      // Migrate v1 per-zone hero pet fields (`petRescued` / `petCleaned`) into `base.pets`.
      const heroPet = z.pets.find((p) => p.hero);
      if (heroPet && (rz.petRescued || rz.petCleaned || built)) {
        const rescued = Boolean(rz.petRescued || built);
        base.pets[heroPet.id] = {
          clean: rescued ? 1 : Math.max(0, Math.min(1, Number(rz.petCleaned) || 0)),
          rescued
        };
      }
    }
  }
  if (raw.pets && typeof raw.pets === 'object') {
    for (const z of ZONES) {
      for (const p of z.pets) {
        const rp = raw.pets[p.id];
        if (!rp || typeof rp !== 'object') continue;
        const rescued = Boolean(rp.rescued);
        base.pets[p.id] = {
          clean: rescued ? 1 : Math.max(0, Math.min(1, Number(rp.clean) || 0)),
          rescued
        };
      }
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
  out.muted = Boolean(live.muted || saved.muted);
  out.coins = Math.max(live.coins || 0, saved.coins || 0);
  out.totalCleaned = Math.max(live.totalCleaned || 0, saved.totalCleaned || 0);
  out.surgeCharge = Math.max(live.surgeCharge || 0, saved.surgeCharge || 0);
  out.ftueStep = Math.max(live.ftueStep || 0, saved.ftueStep || 0);
  out.ftueDone = Boolean(live.ftueDone || saved.ftueDone || out.ftueStep >= 3);
  out.lastDailyKey = Math.max(live.lastDailyKey || 0, saved.lastDailyKey || 0);
  out.dailyStreak = Math.max(live.dailyStreak || 0, saved.dailyStreak || 0);
  out.goldenDailyKey = Math.max(live.goldenDailyKey || 0, saved.goldenDailyKey || 0);
  out.stormWave = Math.max(live.stormWave || 0, saved.stormWave || 0);
  out.stormCleaned = out.stormWave === live.stormWave && out.stormWave === saved.stormWave
    ? Math.max(live.stormCleaned || 0, saved.stormCleaned || 0)
    : (out.stormWave === live.stormWave ? (live.stormCleaned || 0) : (saved.stormCleaned || 0));
  out.dailyVisitors = [...new Set([...(live.dailyVisitors || []), ...(saved.dailyVisitors || [])])];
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
      built
    };
    for (const p of z.pets) {
      const pa = live.pets[p.id] || { clean: 0, rescued: false };
      const pb = saved.pets[p.id] || { clean: 0, rescued: false };
      const rescued = Boolean(pa.rescued || pb.rescued);
      out.pets[p.id] = {
        clean: rescued ? 1 : Math.max(pa.clean || 0, pb.clean || 0),
        rescued
      };
    }
  }
  return out;
}
