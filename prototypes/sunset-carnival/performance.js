// PROTOTYPE - NOT FOR PRODUCTION
// Pure device tier detection and hysteretic adaptive resolution (DPR steps, bloom dropped before resolution).

export const TIERS = {
  high: { dprCap: 1.25, dprMin: 0.85, shadows: true, shadowSize: 1024, bloom: true },
  mid: { dprCap: 1.0, dprMin: 0.75, shadows: true, shadowSize: 512, bloom: false },
  low: { dprCap: 0.9, dprMin: 0.65, shadows: false, shadowSize: 0, bloom: false },
};

/** Picks a tier from navigator-like hints. `forced` ('high'|'mid'|'low') wins. */
export function detectTier(nav = {}, forced) {
  if (forced && TIERS[forced]) return forced;
  const mem = nav.deviceMemory, cores = nav.hardwareConcurrency, mobile = !!nav.mobile;
  if ((mem !== undefined && mem <= 4) || (cores !== undefined && cores <= 4)) return 'low';
  if (!mobile && (mem === undefined || mem > 4) && (cores === undefined || cores > 4)) return 'high';
  if (mem > 4 && cores > 6) return 'high';
  return 'mid';
}

/**
 * Hysteresis: frames > 250 ms are ignored (background tab); after 2.2 s below 46 FPS first bloom goes, then DPR
 * steps down 0.1 (to the floor); after 12 s at >= 57 FPS DPR steps up 0.05 (to the cap). Bloom never comes back.
 */
export class AdaptiveResolution {
  constructor(tier, deviceDpr = 1) {
    const T = TIERS[tier] || TIERS.mid; this.tier = tier;
    this.cap = Math.min(T.dprCap, deviceDpr || 1); this.floor = Math.min(this.cap, T.dprMin);
    this.dpr = this.cap; this.bloom = T.bloom; this.slow = 0; this.fast = 0; this.changes = 0;
  }
  /** Feed one frame time in seconds. Returns 'bloom-off' | 'down' | 'up' | null. */
  sample(dt) {
    if (!(dt > 0) || dt > 0.25) return null;
    const fps = 1 / dt;
    if (fps < 46) { this.slow += dt; this.fast = 0; } else if (fps >= 57) { this.fast += dt; this.slow = 0; } else { this.slow = Math.max(0, this.slow - dt); this.fast = 0; }
    if (this.slow >= 2.2) {
      this.slow = 0;
      if (this.bloom) { this.bloom = false; this.changes++; return 'bloom-off'; }
      if (this.dpr > this.floor + 1e-6) { this.dpr = Math.max(this.floor, Math.round((this.dpr - 0.1) * 100) / 100); this.changes++; return 'down'; }
    }
    if (this.fast >= 12) {
      this.fast = 0;
      if (this.dpr < this.cap - 1e-6) { this.dpr = Math.min(this.cap, Math.round((this.dpr + 0.05) * 100) / 100); this.changes++; return 'up'; }
    }
    return null;
  }
}
