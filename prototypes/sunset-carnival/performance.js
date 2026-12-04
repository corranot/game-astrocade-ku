// PROTOTYPE - NOT FOR PRODUCTION
// Pure device tier detection and hysteretic adaptive resolution (DPR steps, bloom dropped before resolution).

export const TIERS = {
  high: { dprCap: 2.0, dprMin: 1.1, shadows: true, shadowSize: 1024, bloom: true },
  mid: { dprCap: 1.5, dprMin: 0.9, shadows: true, shadowSize: 512, bloom: false },
  low: { dprCap: 1.2, dprMin: 0.6, shadows: false, shadowSize: 0, bloom: false },
};

/** Picks a tier from navigator-like hints. `forced` ('high'|'mid'|'low') wins. */
export function detectTier(nav = {}, forced) {
  if (forced && TIERS[forced]) return forced;
  const mem = nav.deviceMemory, cores = nav.hardwareConcurrency, mobile = !!nav.mobile;
  if ((mem !== undefined && mem <= 4) || (cores !== undefined && cores <= 4)) return 'low';
  if (!mobile && (mem === undefined || mem > 4) && (cores === undefined || cores > 4)) return 'high';
  if (mem > 4 && cores > 6) return mobile ? 'mid' : 'high'; // a phone never starts at DPR 2 + bloom: its GPU fills 3x the pixels of a laptop
  return 'mid';
}

/**
 * Hysteresis: frames > 250 ms are ignored (background tab); after 2.2 s below 46 FPS first bloom goes, then DPR
 * steps down 0.1 (to the floor), then shadows refresh every 4th frame instead of every 2nd, then shadows go off;
 * after 12 s at >= 57 FPS DPR steps up 0.05 (to the cap). Bloom and shadows never come back.
 * The first `bootSec` of play react 3x faster with DPR steps of 0.2, so a slow phone sheds load in a few seconds
 * instead of half a minute. A low-tier phone starts at its DPR floor (its first frames are the costliest) and climbs
 * back toward the cap after every 4 s at >= 57 FPS.
 */
export class AdaptiveResolution {
  constructor(tier, deviceDpr = 1) {
    const T = TIERS[tier] || TIERS.mid; this.tier = tier;
    this.cap = Math.min(T.dprCap, deviceDpr || 1); this.floor = Math.min(this.cap, T.dprMin);
    this.dpr = tier === 'low' ? this.floor : this.cap; this.bloom = T.bloom; this.shadows = T.shadows; this.shadowEvery = 2; this.slow = 0; this.fast = 0; this.changes = 0; this.t = 0; this.bootSec = 6;
  }
  /** Give one frame time in seconds. Returns 'bloom-off' | 'down' | 'shadow-lazy' | 'shadow-off' | 'up' | null. */
  sample(dt) {
    if (!(dt > 0) || dt > 0.25) return null;
    const fps = 1 / dt; this.t += dt; const boot = this.t < this.bootSec;
    if (fps < 46) { this.slow += dt; this.fast = 0; } else if (fps >= 57) { this.fast += dt; this.slow = 0; } else { this.slow = Math.max(0, this.slow - dt); this.fast = 0; }
    if (this.slow >= (boot ? 0.7 : 2.2)) {
      this.slow = 0;
      if (this.bloom) { this.bloom = false; this.changes++; return 'bloom-off'; }
      if (this.dpr > this.floor + 1e-6) { this.dpr = Math.max(this.floor, Math.round((this.dpr - (boot ? 0.2 : 0.1)) * 100) / 100); this.changes++; return 'down'; }
      if (this.shadows && this.shadowEvery < 4) { this.shadowEvery = 4; this.changes++; return 'shadow-lazy'; }
      if (this.shadows) { this.shadows = false; this.changes++; return 'shadow-off'; }
    }
    if (this.fast >= (this.tier === 'low' ? 4 : 12)) {
      this.fast = 0;
      if (this.dpr < this.cap - 1e-6) { this.dpr = Math.min(this.cap, Math.round((this.dpr + 0.05) * 100) / 100); this.changes++; return 'up'; }
    }
    return null;
  }
}
