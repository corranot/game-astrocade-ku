// PROTOTYPE - NOT FOR PRODUCTION
// Pure device tier detection (GPU name first, then memory and cores) and adaptive quality. The pixel ratio is picked
// once at boot per tier (low 1.0, mid 1.5, high 2.0) and changes mid-play at most once, one way (an emergency step
// after 4 s under 28 FPS), so the picture never goes blurry by surprise. Slow frames shed bloom, then refresh shadows
// less often, then thin the ambient effects; shadows are never switched off mid-play (that recompiles every shader).

export const TIERS = {
  high: { dprCap: 2.0, dprMin: 1.25, shadows: true, shadowSize: 1024, bloom: true },
  mid: { dprCap: 1.5, dprMin: 1.0, shadows: true, shadowSize: 512, bloom: false },
  low: { dprCap: 1.25, dprMin: 1.0, shadows: false, shadowSize: 0, bloom: false },
};

/** The GPU's name from the renderer's own WebGL context (no second context), or '' when the browser hides it. */
export function gpuName(gl) {
  try {
    const ext = gl && gl.getExtension('WEBGL_debug_renderer_info');
    return String((ext && gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)) || (gl && gl.getParameter(gl.RENDERER)) || '');
  } catch (e) { return ''; }
}
/** Budget and software GPUs that cannot carry shadows, PBR and DPR 1.5 at 40+ FPS. */
export const LOW_GPU = /Mali-(4\d\d|T[678]\d\d|G3\d|G5[127]|G68|G7[12])\b|Adreno \(TM\) (3\d\d|4\d\d|5\d\d|61[02689]|620)\b|PowerVR|\bIMG\b|SwiftShader|llvmpipe|Mesa/i;
export function lowGpu(name) { return !!name && LOW_GPU.test(name); }

/** Picks a tier from navigator-like hints plus the GPU name (`nav.gpu`). `forced` ('high'|'mid'|'low') wins. */
export function detectTier(nav = {}, forced) {
  if (forced && TIERS[forced]) return forced;
  if (lowGpu(nav.gpu)) return 'low'; // an 8-core budget phone still has a budget GPU
  const mem = nav.deviceMemory, cores = nav.hardwareConcurrency, mobile = !!nav.mobile;
  if ((mem !== undefined && mem <= 3) || (cores !== undefined && cores <= 4)) return 'low';
  if (!mobile && (mem === undefined || mem > 4) && (cores === undefined || cores > 4)) return 'high';
  return 'mid'; // a phone never starts at DPR 2 + bloom: its GPU fills 3x the pixels of a laptop
}

/**
 * Frames > 250 ms are ignored (background tab). After 2.2 s below 46 FPS (0.7 s in the first `bootSec`), one step:
 * bloom off, then shadows every 4th frame, then every 6th ('shadow-slower'), then 'lite-fx' (fewer motes, no sun
 * shafts). After 4 s of play, 1 s under 28 FPS takes the one emergency DPR step ('down', to the tier floor); DPR
 * never climbs back mid-play.
 */
export class AdaptiveResolution {
  constructor(tier, deviceDpr = 1) {
    const T = TIERS[tier] || TIERS.mid; this.tier = tier;
    this.cap = Math.min(T.dprCap, Math.max(1, deviceDpr || 1)); this.floor = Math.min(this.cap, T.dprMin);
    this.dpr = tier === 'low' ? this.floor : this.cap; this.bloom = T.bloom; this.shadows = T.shadows; this.shadowEvery = 2; this.liteFx = false;
    // low tier boots at DPR 1.0: smooth beats sharp-but-laggy
    this.slow = 0; this.crawl = 0; this.stepped = false; this.changes = 0; this.t = 0; this.bootSec = 6;
  }
  /** Give one frame time in seconds. Returns 'bloom-off' | 'shadow-lazy' | 'shadow-slower' | 'lite-fx' | 'down' | null. */
  sample(dt) {
    if (!(dt > 0) || dt > 0.25) return null;
    const fps = 1 / dt; this.t += dt; const boot = this.t < this.bootSec;
    if (fps < 46) this.slow += dt; else if (fps >= 57) this.slow = 0; else this.slow = Math.max(0, this.slow - dt);
    this.crawl = fps < 28 ? this.crawl + dt : 0;
    if (!this.stepped && this.t > 4 && this.crawl >= 1 && this.dpr > this.floor + 1e-6) { this.stepped = true; this.crawl = 0; this.dpr = this.floor; this.changes++; return 'down'; }
    if (this.slow >= (boot ? 0.7 : 2.2)) {
      this.slow = 0;
      if (this.bloom) { this.bloom = false; this.changes++; return 'bloom-off'; }
      if (this.shadows && this.shadowEvery < 4) { this.shadowEvery = 4; this.changes++; return 'shadow-lazy'; }
      if (this.shadows && this.shadowEvery < 6) { this.shadowEvery = 6; this.changes++; return 'shadow-slower'; }
      if (!this.liteFx) { this.liteFx = true; this.changes++; return 'lite-fx'; }
    }
    return null;
  }
}
