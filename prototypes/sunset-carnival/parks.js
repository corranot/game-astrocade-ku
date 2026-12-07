// Pure park definitions (Park 1 live, Park 2 Frostbite Carnival reserved), landmark footprints, and the versioned save
// (v1, with a `p2` slot kept intact for World 2) plus sanitising and the late-read merge.

import { STAGES } from './progression.js';
import { newEconomy, DECOR_BY_ID, MAX_DECOR, MAX_LEVEL, MILESTONES } from './economy.js';
import { newRetention } from './retention.js';
import { LANGS } from './i18n.js';

export const SAVE_V = 1;
export const PARKS = [
  { id: 1, key: 'park1', locked: false },
  { id: 2, key: 'park2', locked: true, update: 'Big Update V1' },
];
export const DECK = { x0: -17, z0: -14, x1: 17, z1: 15.5 };

/** Landmark footprints on the deck (x0, z0, x1, z1) and heights; players, guests and decor stay out of them. */
export const LANDMARKS = [
  { id: 'carousel', x0: -3.6, z0: -7.1, x1: 5.6, z1: 2.1, h: 7.4 },
  { id: 'ferris', x0: -17.7, z0: -8.2, x1: -8.3, z1: -3.8, h: 19.0 }, // 1.5 m west of the carousel: the cabin camera clears its canopy
  { id: 'power', x0: -7.6, z0: 4.4, x1: -5.4, z1: 6.0, h: 4.2 },
  { id: 'station', x0: 12.2, z0: 1.4, x1: 17.0, z1: 10.6, h: 4.6 },
  { id: 'archL', x0: -5.4, z0: 12.9, x1: -3.8, z1: 14.1, h: 8.2 },
  { id: 'archR', x0: 3.8, z0: 12.9, x1: 5.4, z1: 14.1, h: 8.2 },
  { id: 'candy', x0: -12.4, z0: 9.8, x1: -9.6, z1: 12.2, h: 3.6 },
  { id: 'popcorn', x0: 7.4, z0: -1.6, x1: 10.2, z1: 0.8, h: 3.6 },
  { id: 'balloon', x0: -12.4, z0: 6.4, x1: -9.6, z1: 8.8, h: 3.6 },
  { id: 'trackLift', x0: 12.2, z0: -14, x1: 14.2, z1: 1.4, h: 15 },
  { id: 'trackTurn', x0: 12.2, z0: 10.6, x1: 17.0, z1: 15.5, h: 3 },
];

/** Debris spots on the front plaza [x, z, yaw, type]. Types: 0 crate, 1 pole, 2 bucket, 3 cable. */
export const DEBRIS = [
  [-2.4, 10.2, 0.4, 0], [2.9, 9.3, 1.9, 1], [-3.7, 6.9, 2.6, 2], [1.1, 7.3, 0.9, 3], [3.9, 4.7, 2.2, 0],
  [-1.3, 4.1, 0.3, 2], [4.3, 11.6, 1.2, 3], [-4.2, 11.8, 2.9, 1], [0.3, 3.2, 1.5, 0], [-0.25, 6.4, 0.8, 2],
];
/** Arc-length spots of the 4 cracked coaster joints: on the lift south of the station and the last turn north of it,
 *  the only track stretches the walkable deck reaches (tests/reach.test.mjs walks to each one). */
export const JOINT_S = [10, 15, 189, 193];

export function boxesOverlap(a, b) { return a.x0 < b.x1 && b.x0 < a.x1 && a.z0 < b.z1 && b.z0 < a.z1; }

/** True when a decor disk of radius r at (x, z) fits on the deck and clears every landmark and other decor. */
export function canPlace(x, z, r, decorList, decorR) {
  if (x - r < DECK.x0 || x + r > DECK.x1 || z - r < DECK.z0 || z + r > DECK.z1 - 2.5) return false;
  for (const L of LANDMARKS) if (x + r > L.x0 && x - r < L.x1 && z + r > L.z0 && z - r < L.z1) return false;
  for (const d of decorList) { const rr = decorR(d.t) + r; if (Math.hypot(d.x - x, d.z - z) < rr) return false; }
  return true;
}

export function defaultSave() {
  return {
    v: SAVE_V, park: 1, stage: 'clear', opened: false, night: false, lang: '', mute: false, ftue: 0, ftuePaid: 0, seen: 0,
    eco: newEconomy(), paint: ['#ff5a5f', '#ffb400', '#18c2b4', '#ff7ac6'], decor: [],
    speedrun: { weekKey: '', bestSec: 0 }, retention: newRetention(),
    stats: { rides: 0, ferris: 0, fireworks: 0, photos: 0, vips: 0, fives: 0, parties: 0 },
    milestones: [], // star ratings already rewarded (MILESTONES in economy.js)
    tips: [], // contextual first-time feature coach IDs already shown
    p2: null,
  };
}

const num = (v, d, lo, hi) => { const n = Number(v); return Number.isFinite(n) ? Math.max(lo, Math.min(hi, n)) : d; };
const COLOR = /^#[0-9a-f]{6}$/i;

/** Cleans any stored object into a valid v1 save (older saves without new fields keep their data). */
export function sanitizeSave(raw) {
  const s = defaultSave();
  if (!raw || typeof raw !== 'object') return s;
  s.stage = STAGES.includes(raw.stage) ? raw.stage : 'clear';
  s.opened = !!raw.opened || s.stage === 'done';
  s.night = !!raw.night; s.mute = !!raw.mute;
  s.lang = LANGS.includes(raw.lang) ? raw.lang : '';
  s.ftue = num(raw.ftue, 0, 0, 99) | 0; s.ftuePaid = Math.max(s.ftue, num(raw.ftuePaid, s.ftue, 0, 99) | 0); s.seen = num(raw.seen, 0, 0, 9e15);
  if (raw.eco && typeof raw.eco === 'object') {
    s.eco.cash = Math.round(num(raw.eco.cash, s.eco.cash, 0, 1e9));
    s.eco.earned = Math.round(num(raw.eco.earned, 0, 0, 1e10));
    for (const k of ['coaster', 'stalls', 'vip']) s.eco.up[k] = num(raw.eco.up && raw.eco.up[k], 0, 0, MAX_LEVEL) | 0;
  }
  if (Array.isArray(raw.paint)) { const p = raw.paint.filter((c) => COLOR.test(c)).slice(0, 4); if (p.length === 4) s.paint = p; }
  if (Array.isArray(raw.decor)) {
    s.decor = raw.decor.filter((d) => d && DECOR_BY_ID[d.t]).slice(0, MAX_DECOR).map((d) => ({
      t: d.t, x: num(d.x, 0, DECK.x0, DECK.x1), z: num(d.z, 0, DECK.z0, DECK.z1), r: num(d.r, 0, -7, 7), c: COLOR.test(d.c) ? d.c : null,
    }));
  }
  if (raw.speedrun && typeof raw.speedrun === 'object') {
    s.speedrun.weekKey = typeof raw.speedrun.weekKey === 'string' ? raw.speedrun.weekKey.slice(0, 10) : '';
    s.speedrun.bestSec = Math.round(num(raw.speedrun.bestSec, 0, 0, 999.9) * 10) / 10;
  }
  const r = raw.retention;
  if (r && typeof r === 'object') {
    s.retention.lastVaultAt = num(r.lastVaultAt, 0, 0, 9e15);
    s.retention.lastVaultDate = typeof r.lastVaultDate === 'string' ? r.lastVaultDate.slice(0, 10) : '';
    s.retention.streak = num(r.streak, 0, 0, 7) | 0;
    s.retention.rushUntil = num(r.rushUntil, 0, 0, 9e15);
    s.retention.gold = !!r.gold;
    s.retention.tasksDate = typeof r.tasksDate === 'string' ? r.tasksDate.slice(0, 8) : '';
    if (Array.isArray(r.tasks) && r.tasks.length === 3) s.retention.tasks = r.tasks.map((t) => ({ id: String(t.id), key: String(t.key), n: num(t.n, 1, 1, 1e6), cash: num(t.cash, 0, 0, 1e4), prog: num(t.prog, 0, 0, 1e6) }));
    if (Array.isArray(r.tasksDone)) s.retention.tasksDone = r.tasksDone.filter((i) => i === 0 || i === 1 || i === 2);
  }
  if (raw.stats && typeof raw.stats === 'object') for (const k of Object.keys(s.stats)) s.stats[k] = num(raw.stats[k], 0, 0, 1e7) | 0;
  if (Array.isArray(raw.milestones)) s.milestones = [...new Set(raw.milestones.map(Number).filter((m) => MILESTONES.includes(m)))].sort((x, y) => x - y);
  if (Array.isArray(raw.tips)) s.tips = [...new Set(raw.tips.filter((k) => typeof k === 'string' && /^[a-z0-9_]{1,24}$/i.test(k)))].slice(0, 32);
  // World 2 slot: kept verbatim (an object from a future build), never invented here
  s.p2 = raw.p2 && typeof raw.p2 === 'object' ? raw.p2 : null;
  return s;
}

/**
 * A save read after play already began (slow host read): keep whichever restoration got further, the larger
 * cash/earned, the union of decor (stored first), the best speedrun of the same week, and the newer vault.
 */
export function mergeLateSave(live, stored) {
  const a = sanitizeSave(live), b = sanitizeSave(stored);
  const out = STAGES.indexOf(b.stage) >= STAGES.indexOf(a.stage) ? b : a;
  const other = out === b ? a : b;
  out.eco.cash = Math.max(a.eco.cash, b.eco.cash); out.eco.earned = Math.max(a.eco.earned, b.eco.earned);
  for (const k of ['coaster', 'stalls', 'vip']) out.eco.up[k] = Math.max(a.eco.up[k], b.eco.up[k]);
  if (other.decor.length > out.decor.length) out.decor = other.decor;
  if (a.speedrun.weekKey === b.speedrun.weekKey) out.speedrun.bestSec = [a.speedrun.bestSec, b.speedrun.bestSec].filter((x) => x > 0).sort((x, y) => x - y)[0] || 0;
  if (other.retention.lastVaultAt > out.retention.lastVaultAt) out.retention = other.retention;
  for (const k of Object.keys(out.stats)) out.stats[k] = Math.max(a.stats[k], b.stats[k]);
  out.milestones = [...new Set([...a.milestones, ...b.milestones])].sort((x, y) => x - y); // a reward claimed in either copy is never paid twice
  out.ftue = Math.max(a.ftue || 0, b.ftue || 0); // late save read never rewinds tutorial progress or undoes Skip (99)
  out.tips = [...new Set([...(a.tips || []), ...(b.tips || [])])].slice(0, 32);
  out.ftuePaid = Math.max(a.ftuePaid || 0, b.ftuePaid || 0, out.ftue || 0);
  out.p2 = b.p2 || a.p2; out.seen = Math.max(a.seen, b.seen);
  return out;
}
