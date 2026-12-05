// PROTOTYPE - NOT FOR PRODUCTION
// Post-processing: AgX tone mapping (golden-hour coral and firework hues keep their colour, no orange shift; Neutral
// or ACES where AgX is missing); a threshold-selective UnrealBloomPass (only the brightest pixels:
// bulbs, neon, fireworks) on tiers that allow it, switched on when the deferred bloom modules arrive (they are not
// needed for the first picture) and dropped first by the adaptive resolution when frames run slow.

export class PostFX {
  constructor(renderer, scene, camera, opts) {
    this.renderer = renderer; this.scene = scene; this.camera = camera; this.opts = opts; this.composer = null; this.want = !!opts.bloom; this.w = 1; this.h = 1;
    renderer.toneMapping = THREE.AgXToneMapping ?? THREE.NeutralToneMapping ?? THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1;
    this._onFx = () => this._build();
    if (window.THREE_FX) this._build(); else window.addEventListener('fx-ready', this._onFx, { once: true });
  }
  _build() {
    if (!this.want || this.composer || !window.THREE_FX || this.disposed) return;
    try {
      const F = window.THREE_FX, T = THREE, r = this.renderer;
      // a multisampled half-float target keeps bloom edges anti-aliased (WebGL2; bloom runs only on the high tier)
      this.rt = new T.WebGLRenderTarget(Math.max(1, this.w * r.getPixelRatio()), Math.max(1, this.h * r.getPixelRatio()), { type: T.HalfFloatType, samples: r.capabilities.isWebGL2 ? 4 : 0 });
      const c = new F.EffectComposer(r, this.rt);
      c.addPass(new F.RenderPass(this.scene, this.camera));
      this.bloom = new F.UnrealBloomPass(new T.Vector2(this.w / 2, this.h / 2), this.opts.strength ?? 0.42, this.opts.radius ?? 0.55, this.opts.threshold ?? 0.86);
      c.addPass(this.bloom); c.addPass(new F.OutputPass());
      c.setPixelRatio(r.getPixelRatio()); c.setSize(this.w, this.h);
      this.composer = c; this._halfBloom();
    } catch (e) { this.composer = null; this.want = false; if (this.rt) { this.rt.dispose(); this.rt = null; } }
  }
  /** Turns bloom off for good (adaptive quality) or on (when the tier allows it). */
  setBloom(on) {
    this.want = on;
    if (!on && this.composer) { this.composer.dispose && this.composer.dispose(); this.composer = null; if (this.rt) { this.rt.dispose(); this.rt = null; } }
    if (on) { if (!window.THREE_FX && window.loadFx) window.loadFx(); this._build(); }
  }
  get active() { return !!this.composer; }
  resize(w, h) { this.w = w; this.h = h; if (this.composer) { this.composer.setPixelRatio(this.renderer.getPixelRatio()); this.composer.setSize(w, h); this._halfBloom(); } }
  /** Bloom blurs a half-resolution copy (a soft glow needs no full-size mips): a quarter of its fill cost. */
  _halfBloom() { if (!this.bloom) return; const pr = this.renderer.getPixelRatio(), w = Math.round(this.w * pr), h = Math.round(this.h * pr); this.bloom.setSize(Math.max(1, w >> 1), Math.max(1, h >> 1)); }
  /** Bloom strength follows the night (neon pops more after dark). */
  setNight(n) { if (this.bloom) { this.bloom.strength = (this.opts.strength ?? 0.42) * (1 + n * 0.9); this.bloom.threshold = (this.opts.threshold ?? 0.86) - n * 0.12; } }
  render() { if (this.composer) this.composer.render(); else this.renderer.render(this.scene, this.camera); }
  dispose() { this.disposed = true; window.removeEventListener('fx-ready', this._onFx); if (this.composer && this.composer.dispose) this.composer.dispose(); this.composer = null; if (this.rt) { this.rt.dispose(); this.rt = null; } }
}
