// PROTOTYPE - NOT FOR PRODUCTION
// Progress rules: save shape, 16 quests and challenges, 18-item gear shop, zone unlocks, Overnight Frost Vault with a
// 7-day streak (date keys, clock-rollback safe), daily bounties and the Monday 00:00 UTC weekly score. Pure, no THREE.

import { BAGS, BOUNTIES, ITEMS, LETTERS, QUESTS, SLOT_OF } from './kws-config.js';

export const SAVE_VERSION = 1;
const num = (v, d = 0, max = 1e9) => (Number.isFinite(Number(v)) ? Math.max(0, Math.min(max, Math.floor(Number(v)))) : d);
const pad = (n) => String(n).padStart(2, '0');

/** Local calendar date as YYYYMMDD. */
export const dateKey = (ms) => { const d = new Date(ms); return `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}`; };

/** UTC ISO week as YYYY-Www (weeks start Monday 00:00 UTC). */
export function weekKey(ms) {
  const d = new Date(ms), t = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
  const day = (new Date(t).getUTCDay() + 6) % 7, thu = t - day * 864e5 + 3 * 864e5, y = new Date(thu).getUTCFullYear();
  const week = 1 + Math.round((thu - Date.UTC(y, 0, 4) + ((new Date(Date.UTC(y, 0, 4)).getUTCDay() + 6) % 7) * 864e5 - 3 * 864e5) / (7 * 864e5));
  return `${y}-W${pad(week)}`;
}

export function createState(now = Date.now()) {
  return {
    v: SAVE_VERSION, lang: '', muted: false, ftueDone: false, ftueStep: 0, coins: 0, bestCombo: 0,
    weeklyKey: weekKey(now), weeklyScore: 0, weeklyBest: 0, zonesUnlocked: [1], questsDone: [], letters: [], bags: [],
    owned: { hats: ['cat'], jackets: ['lilac'], decks: ['frost'] }, equipped: { hat: 'cat', jacket: 'lilac', deck: 'frost' },
    vault: { armed: false, armedDate: '', armedAt: 0, lastClaimDate: '', streak: 0, frenzyUntil: 0 },
    daily: { date: '', ids: [], progress: {}, done: [] }, banks: 0, stats: { kickflip: 0, airTricks: 0, grindM: 0 }
  };
}

const ids = (list, allowed, max) => (Array.isArray(list) ? [...new Set(list.filter((x) => allowed.includes(x)))].slice(0, max) : []);

/** Cleans a saved object (unknown or corrupt values fall back to defaults; numbers clamped). */
export function sanitize(raw, now = Date.now()) {
  const s = createState(now);
  if (!raw || typeof raw !== 'object') return s;
  s.lang = typeof raw.lang === 'string' && raw.lang.length < 6 ? raw.lang : '';
  s.muted = raw.muted === true; s.ftueDone = raw.ftueDone === true; s.ftueStep = num(raw.ftueStep, 0, 3);
  s.coins = num(raw.coins, 0, 1e7); s.bestCombo = num(raw.bestCombo); s.banks = num(raw.banks);
  s.weeklyKey = typeof raw.weeklyKey === 'string' ? raw.weeklyKey : s.weeklyKey;
  s.weeklyScore = num(raw.weeklyScore); s.weeklyBest = num(raw.weeklyBest);
  s.zonesUnlocked = [...new Set([1, ...(Array.isArray(raw.zonesUnlocked) ? raw.zonesUnlocked.filter((z) => z === 2 || z === 3) : [])])].sort();
  s.questsDone = ids(raw.questsDone, QUESTS.map((q) => q.id), 16);
  s.letters = ids(raw.letters, LETTERS.map((l) => l.l), 4);
  s.bags = Array.isArray(raw.bags) ? [...new Set(raw.bags.filter((b) => Number.isInteger(b) && b >= 0 && b < BAGS.length))] : [];
  for (const cat of Object.keys(ITEMS)) {
    const all = ITEMS[cat].map((i) => i.id);
    s.owned[cat] = [...new Set([ITEMS[cat][0].id, ...ids(raw.owned && raw.owned[cat], all, 6)])];
    const eq = raw.equipped && raw.equipped[SLOT_OF[cat]];
    if (s.owned[cat].includes(eq)) s.equipped[SLOT_OF[cat]] = eq;
  }
  const v = raw.vault || {};
  s.vault = { armed: v.armed === true, armedDate: /^\d{8}$/.test(v.armedDate) ? v.armedDate : '', armedAt: num(v.armedAt, 0, 1e14), lastClaimDate: /^\d{8}$/.test(v.lastClaimDate) ? v.lastClaimDate : '', streak: num(v.streak, 0, 999), frenzyUntil: num(v.frenzyUntil, 0, 1e14) };
  const d = raw.daily || {};
  if (/^\d{8}$/.test(d.date)) {
    s.daily.date = d.date; s.daily.ids = ids(d.ids, BOUNTIES.map((b) => b.id), 3); s.daily.done = ids(d.done, s.daily.ids, 3);
    for (const id of s.daily.ids) s.daily.progress[id] = num(d.progress && d.progress[id], 0, 1e7);
  }
  for (const k of Object.keys(s.stats)) s.stats[k] = num(raw.stats && raw.stats[k]);
  rollWeek(s, now);
  return s;
}

/** A save read late (after play started) is merged: best of both, never losing what this session earned. */
export function mergeLateSave(live, raw, now = Date.now()) {
  const saved = sanitize(raw, now), m = sanitize(live, now);
  m.coins = saved.coins + m.coins; // live play starts at 0 and cannot spend before the read m.bestCombo = Math.max(m.bestCombo, saved.bestCombo); m.banks = Math.max(m.banks, saved.banks);
  if (saved.weeklyKey === m.weeklyKey) m.weeklyScore = Math.max(m.weeklyScore, saved.weeklyScore);
  m.weeklyBest = Math.max(m.weeklyBest, saved.weeklyBest);
  m.lang = live.lang || saved.lang; m.muted = saved.muted || live.muted; m.ftueDone = m.ftueDone || saved.ftueDone;
  for (const k of ['zonesUnlocked', 'questsDone', 'letters', 'bags']) m[k] = [...new Set([...m[k], ...saved[k]])];
  m.zonesUnlocked.sort();
  for (const cat of Object.keys(ITEMS)) m.owned[cat] = [...new Set([...m.owned[cat], ...saved.owned[cat]])];
  for (const slot of Object.values(SLOT_OF)) if (m.equipped[slot] === createState().equipped[slot]) m.equipped[slot] = saved.equipped[slot];
  if (saved.vault.streak > m.vault.streak || saved.vault.lastClaimDate > m.vault.lastClaimDate) m.vault = saved.vault;
  if (!m.vault.armed && saved.vault.armed) m.vault = saved.vault;
  if (saved.daily.date > m.daily.date) m.daily = saved.daily;
  for (const k of Object.keys(m.stats)) m.stats[k] = Math.max(m.stats[k], saved.stats[k]);
  return m;
}

/** Starts a new weekly score when the UTC week changed. */
export function rollWeek(s, now) {
  const wk = weekKey(now);
  if (s.weeklyKey !== wk) { s.weeklyKey = wk; s.weeklyScore = 0; return true; }
  return false;
}

const findItem = (cat, id) => ITEMS[cat].find((i) => i.id === id);

/** Multipliers from equipped gear (+% per perk, 'all' adds to every stat). */
export function playerMods(s, frenzy = false) {
  const m = { trick: 1, air: 1, grind: 1, speed: 1, boost: 1, balance: 1, coins: 1, ollie: 1, boostPerTrick: 0.35, frenzy };
  for (const cat of Object.keys(ITEMS)) {
    const it = findItem(cat, s.equipped[SLOT_OF[cat]]); const p = it && it.perk;
    if (!p) continue;
    if (p.k === 'all') for (const k of ['trick', 'air', 'grind', 'speed', 'boost', 'balance', 'coins', 'ollie']) m[k] += p.v;
    else m[p.k] += p.v;
  }
  m.ollie *= 1 + (m.air - 1) * 0.5; // air perks lift the pop by half their value
  m.speed = Math.min(m.speed, 1.3);
  return m;
}

export const itemCost = (s, cat, id) => { const it = findItem(cat, id); if (!it) return Infinity; return cat === 'hats' && id === 'crown' && s.questsDone.includes('q3_bags') ? Math.round(it.cost * 0.5) : it.cost; };

/** Buys (if affordable) and equips; returns 'bought' | 'equipped' | 'poor' | 'bad'. */
export function buyOrEquip(s, cat, id) {
  const it = findItem(cat, id); if (!it) return 'bad';
  if (!s.owned[cat].includes(id)) {
    const c = itemCost(s, cat, id);
    if (s.coins < c) return 'poor';
    s.coins -= c; s.owned[cat].push(id); s.equipped[SLOT_OF[cat]] = id; return 'bought';
  }
  s.equipped[SLOT_OF[cat]] = id; return 'equipped';
}

/** Marks a quest done once; returns its reward or null. */
export function completeQuest(s, id) {
  if (s.questsDone.includes(id)) return null;
  const q = QUESTS.find((x) => x.id === id); if (!q) return null;
  s.questsDone.push(id); s.coins += q.coins; addWeekly(s, q.weekly);
  return { id, coins: q.coins, weekly: q.weekly };
}

export function addWeekly(s, pts) { s.weeklyScore += Math.max(0, Math.round(pts)); s.weeklyBest = Math.max(s.weeklyBest, s.weeklyScore); }

/** Zone pad: opens when affordable (spends coins) or free once enough quests are done. */
export function zoneOffer(s, cfg, zone) {
  const cost = zone === 2 ? cfg.economy.zone2Cost : cfg.economy.zone3Cost, need = zone === 2 ? cfg.economy.zone2Quests : cfg.economy.zone3Quests;
  if (s.zonesUnlocked.includes(zone)) return { open: true };
  if (zone === 3 && !s.zonesUnlocked.includes(2)) return { open: false, cost, can: false, needZone2: true };
  const free = s.questsDone.length >= need;
  return { open: false, cost: free ? 0 : cost, can: free || s.coins >= cost };
}

export function unlockZone(s, cfg, zone) {
  const o = zoneOffer(s, cfg, zone);
  if (o.open || !o.can) return null;
  s.coins -= o.cost; s.zonesUnlocked.push(zone); s.zonesUnlocked.sort(); addWeekly(s, cfg.scoring.zoneWeekly);
  const q = completeQuest(s, zone === 2 ? 'q7_zone2' : 'q8_zone3');
  return { zone, spent: o.cost, quest: q };
}

/** Banks a combo: coins, weekly points, bests, quest checks. Returns { coins, quests: [rewards] }. */
export function onBank(s, cfg, total, info, mods, where) {
  const coins = Math.max(cfg.scoring.minCoinsPerBank, Math.floor(total / cfg.scoring.coinsPerPoints * mods.coins));
  s.coins += coins; addWeekly(s, total); s.bestCombo = Math.max(s.bestCombo, total); s.banks++;
  bump(s, 'points', total);
  const quests = [];
  const push = (r) => r && quests.push(r);
  if (info.tricks + (info.ids.includes('grind') ? 1 : 0) + (info.ids.includes('manual') ? 1 : 0) >= 3 || info.ids.length >= 3) push(completeQuest(s, 'q2_combo3'));
  if (where === 1 && total >= 2500) push(completeQuest(s, 'q4_plaza_score'));
  if (info.maxManual >= 3 && info.tricks >= 2) push(completeQuest(s, 'c7_manual'));
  if (total >= 10000) push(completeQuest(s, 'c8_mega10k'));
  if (info.rails.includes('r7') && info.rails.includes('r8')) push(completeQuest(s, 'c6_transfer'));
  if (s.banks >= 3 && !s.vault.armed && !s.vault.lastClaimDate) armVault(s, Date.now());
  return { coins, quests };
}

export function onLetter(s, l) {
  if (s.letters.includes(l)) return null;
  s.letters.push(l);
  return s.letters.length >= LETTERS.length ? completeQuest(s, 'q1_meow') || { id: 'letter' } : { id: 'letter' };
}
export function onBag(s, i) {
  if (s.bags.includes(i)) return null;
  s.bags.push(i);
  return s.bags.length >= BAGS.length ? completeQuest(s, 'q3_bags') || { id: 'bag' } : { id: 'bag' };
}

// ---- Overnight Frost Vault + 7-day streak (date keys compared as strings; a clock moved back never pays)
export function armVault(s, now) { s.vault.armed = true; s.vault.armedDate = dateKey(now); s.vault.armedAt = now; }

/** 'off' (not armed yet) | 'wait' | 'ready'. Ready on a later calendar day or after 16 h, never after a rollback. */
export function vaultStatus(s, cfg, now) {
  const v = s.vault;
  if (!v.armed) return 'off';
  const today = dateKey(now);
  if (today < v.armedDate || now < v.armedAt || v.lastClaimDate === today) return 'wait';
  if (today > v.armedDate || now - v.armedAt >= cfg.economy.vaultHours * 36e5) return 'ready';
  return 'wait';
}

const prevDay = (key) => { const d = new Date(+key.slice(0, 4), +key.slice(4, 6) - 1, +key.slice(6, 8) - 1); return dateKey(d.getTime()); };

/** Opens a ready vault: streak coins, 5-minute 2x frenzy, re-arms for tomorrow. Returns the reward or null. */
export function claimVault(s, cfg, now) {
  if (vaultStatus(s, cfg, now) !== 'ready') return null;
  const today = dateKey(now), v = s.vault;
  v.streak = v.lastClaimDate && v.lastClaimDate === prevDay(today) ? v.streak + 1 : 1;
  const day = Math.min(v.streak, 7), coins = cfg.economy.vaultBase + (day - 1) * cfg.economy.vaultStep;
  s.coins += coins; v.lastClaimDate = today; v.frenzyUntil = now + cfg.economy.frenzyMinutes * 6e4;
  v.armedDate = today; v.armedAt = now;
  ensureDaily(s, now, true);
  return { coins, streak: v.streak, day };
}

export const frenzyOn = (s, now) => s.vault.frenzyUntil > now && s.vault.frenzyUntil - now <= 6e5;

// ---- daily bounties: 3 picked from the date
export function ensureDaily(s, now, force = false) {
  const today = dateKey(now);
  if (s.daily.date && today < s.daily.date) return false; // a clock moved back never re-rolls bounties
  if (s.daily.date === today && !force) return false;
  if (s.daily.date === today && force && s.daily.ids.length) return false;
  let seed = +today; const pool = BOUNTIES.map((b) => b.id), pick = [];
  while (pick.length < 3) { seed = (seed * 16807) % 2147483647; const id = pool[seed % pool.length]; if (!pick.includes(id)) pick.push(id); }
  s.daily = { date: today, ids: pick, progress: Object.fromEntries(pick.map((id) => [id, 0])), done: [] };
  return true;
}

/** Adds to a bounty stat; returns finished bounty ids (each pays bountyCoins once). */
export function bump(s, stat, n, cfg) {
  const out = [];
  for (const id of s.daily.ids) {
    const b = BOUNTIES.find((x) => x.id === id);
    if (!b || b.stat !== stat || s.daily.done.includes(id)) continue;
    s.daily.progress[id] = (s.daily.progress[id] || 0) + n;
    if (s.daily.progress[id] >= b.goal) { s.daily.done.push(id); s.coins += cfg ? cfg.economy.bountyCoins : 60; out.push(id); }
  }
  return out;
}
