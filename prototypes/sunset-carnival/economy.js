// PROTOTYPE - NOT FOR PRODUCTION
// Pure tycoon economy: decor catalogue, 3x3 upgrades, park rating, guest fees and capacity, purchase rules, and a
// Liang-Barsky segment-vs-box test that visitors use to route around landmarks.

export const START_CASH = 100; // round 2: restoration now pays as you go (debris, wash, welds, paint, FTUE steps: about $1,000 by opening day)
export const MAX_DECOR = 45;
export const DECOR = [
  { id: 'umbrella', price: 45, r: 0.9 }, { id: 'bench', price: 35, r: 0.8 }, { id: 'cypress', price: 60, r: 0.7 },
  { id: 'palm', price: 90, r: 0.9 }, { id: 'flower_arch', price: 75, r: 1.1 }, { id: 'lantern_lamp', price: 40, r: 0.4 },
  { id: 'balloon_cluster', price: 30, r: 0.5 }, { id: 'cotton_cart', price: 110, r: 1.0 }, { id: 'golden_fountain', price: 140, r: 1.3 },
  { id: 'firework_mortar', price: 120, r: 0.7 },
];
export const DECOR_BY_ID = Object.fromEntries(DECOR.map((d) => [d.id, d]));
export const UPGRADES = {
  coaster: [200, 450, 800],
  stalls: [150, 350, 700],
  vip: [100, 300, 600],
};
export const UPGRADE_IDS = ['coaster', 'stalls', 'vip'];

export function newEconomy() { return { cash: START_CASH, earned: 0, up: { coaster: 0, stalls: 0, vip: 0 } }; }

/** Next price of an upgrade, or null when maxed. */
export const MAX_LEVEL = 25;
/** Next price of an upgrade, or null when maxed. Past level 3 each level costs 1.55x the last (an open-ended sink). */
export function upgradeCost(eco, id) {
  const lv = eco.up[id] | 0; if (lv >= MAX_LEVEL) return null;
  return lv < 3 ? UPGRADES[id][lv] : Math.round((UPGRADES[id][2] * Math.pow(1.55, lv - 2)) / 10) * 10;
}
/** Cost of the first three levels of every upgrade. */
export const TOTAL_UPGRADE_COST = Object.values(UPGRADES).flat().reduce((a, b) => a + b, 0);

/** Buys the next level; returns {ok, reason}. */
export function buyUpgrade(eco, id) {
  const c = upgradeCost(eco, id);
  if (c === null) return { ok: false, reason: 'max' };
  if (eco.cash < c) return { ok: false, reason: 'cash', need: c };
  eco.cash -= c; eco.up[id]++;
  return { ok: true, level: eco.up[id], cost: c };
}

/** Pays for one decor item; placement is checked by the caller. */
export function buyDecor(eco, decorList, id) {
  const d = DECOR_BY_ID[id]; if (!d) return { ok: false, reason: 'unknown' };
  if (decorList.length >= MAX_DECOR) return { ok: false, reason: 'full' };
  if (eco.cash < d.price) return { ok: false, reason: 'cash', need: d.price };
  eco.cash -= d.price; return { ok: true, cost: d.price };
}

/** 2..5 stars from decor count, variety and upgrades. */
export function rating(decorList, eco) {
  const unique = new Set(decorList.map((d) => d.t)).size;
  const lv = UPGRADE_IDS.reduce((a, k) => a + (eco.up[k] | 0), 0);
  const r = 2 + decorList.length * 0.12 + unique * 0.22 + lv * 0.14; // a restored, open park starts at 2 stars
  return Math.round(Math.max(2, Math.min(5, r)) * 10) / 10;
}

/** Entry fee 12 -> 27 with VIP level. */
export function ticketFee(eco) { const v = eco.up.vip | 0; return v <= 3 ? [12, 17, 22, 27][v] : 27 + 4 * (v - 3); }
/** Active guest cap 6 -> 20. */
export function guestCap(eco, ratingStars = 1) { return Math.min(20, [6, 10, 15, 20][Math.min(3, eco.up.vip | 0)] + Math.floor((ratingStars - 2) * 0.5)); }
/** Extra tip per coaster rider. */
export function rideTip(eco) { const c = eco.up.coaster | 0; return 4 + 8 * c + (c >= 5 ? 10 : 0); } // Neon Rails (Lv5+) thrill bonus
/** Coaster speed multiplier. */
export function coasterSpeed(eco) { return 1 + 0.06 * Math.min(5, eco.up.coaster | 0); }
/** Ride evolution tier: 0 base, 1 Neon Rainbow Rails (coaster Lv5+), 2 Golden Express (Lv8+). */
export function coasterEvo(eco) { const c = eco.up.coaster | 0; return c >= 8 ? 2 : c >= 5 ? 1 : 0; }
/** VIP Golden Starburst (VIP Lv5+): VIPs come more often and a high-five tips $100 more. */
export function vipStar(eco) { return (eco.up.vip | 0) >= 5; }
export function vipHiFive(eco) { return 75 + (vipStar(eco) ? 100 : 0); }
/** Snack spend per stall visit. */
export function snackSpend(eco) { return (eco.up.stalls | 0) ? 3 + 4 * eco.up.stalls : 0; }

/** Adds guest income (2x during a Golden Rush). Returns the amount added. */
export function earn(eco, amount, rush) {
  const a = Math.round(amount * (rush ? 2 : 1));
  eco.cash += a; eco.earned += a; return a;
}

/**
 * Earnings while the park ran without the player: a share of the live guest rate (a guest every ~3.2 s paying the
 * ticket), for at most capHours. secs is the time away; under minSecs pays nothing.
 */
export function offlineEarnings(eco, secs, cfg = { share: 0.25, capHours: 8, minSecs: 120, guestEvery: 3.2 }) {
  if (!(secs >= cfg.minSecs)) return 0;
  const s = Math.min(secs, cfg.capHours * 3600);
  return Math.round((s / cfg.guestEvery) * (ticketFee(eco) + snackSpend(eco) * 0.5) * cfg.share);
}

/**
 * Liang-Barsky clip of segment (x0,z0)-(x1,z1) against an axis-aligned box. Returns [t0, t1] of the inside part,
 * or null when the segment misses the box.
 */
export function liangBarsky(x0, z0, x1, z1, box) {
  let t0 = 0, t1 = 1; const dx = x1 - x0, dz = z1 - z0;
  const p = [-dx, dx, -dz, dz], q = [x0 - box.x0, box.x1 - x0, z0 - box.z0, box.z1 - z0];
  for (let i = 0; i < 4; i++) {
    if (p[i] === 0) { if (q[i] < 0) return null; continue; }
    const r = q[i] / p[i];
    if (p[i] < 0) { if (r > t1) return null; if (r > t0) t0 = r; } else { if (r < t0) return null; if (r < t1) t1 = r; }
  }
  return [t0, t1];
}

/** First box a straight walk from a to b would cross (with the boxes inflated by pad), or null. */
export function firstBlock(ax, az, bx, bz, boxes, pad = 0.4) {
  let best = null, bt = 2;
  for (const b of boxes) {
    const hit = liangBarsky(ax, az, bx, bz, { x0: b.x0 - pad, z0: b.z0 - pad, x1: b.x1 + pad, z1: b.z1 + pad });
    if (hit && hit[0] < bt && hit[1] > 0) { bt = hit[0]; best = b; }
  }
  return best;
}

/** A detour corner around box b for a walk from a to target (picks the corner on the shorter side). */
export function detour(ax, az, tx, tz, b, pad = 0.9) {
  const cs = [[b.x0 - pad, b.z0 - pad], [b.x1 + pad, b.z0 - pad], [b.x0 - pad, b.z1 + pad], [b.x1 + pad, b.z1 + pad]];
  let best = cs[0], bd = Infinity;
  for (const c of cs) { const d = Math.hypot(c[0] - ax, c[1] - az) + Math.hypot(tx - c[0], tz - c[1]); if (d < bd) { bd = d; best = c; } }
  return { x: best[0], z: best[1] };
}

/** Park star milestones and their one-time cash (2.5 stars first, then 150/200/300/400/500). */
export const MILESTONES = [2.5, 3.0, 3.5, 4.0, 4.5, 5.0];
export const MILESTONE_CASH = [100, 150, 200, 300, 400, 500];
/** Milestones reached at `stars` and not yet in `got`, lowest first: [{ m, cash }]. */
export function newMilestones(stars, got) {
  const out = [];
  MILESTONES.forEach((m, i) => { if (stars >= m - 1e-6 && !got.includes(m)) out.push({ m, cash: MILESTONE_CASH[i] }); });
  return out;
}
/** Guest pay multiplier: a VIP pays 3x, a Carnival Party doubles everything (stacks with a Golden Rush in earn()). */
export function payMult(vip, party) { return (vip ? 3 : 1) * (party ? 2 : 1); }
/** Party meter gain per event kind (meter 0..1; at 1 a 15 s Carnival Party starts). */
export const PARTY_GAIN = { pay: 0.012, ride: 0.03, cheer: 0.05, firework: 0.04, decor: 0.08, vip: 0.12 };
export const PARTY_SECS = 15;
/** Debris pickup cash: $10 + $2 per combo step. */
export function debrisCash(combo) { return 10 + 2 * Math.max(0, combo | 0); }
