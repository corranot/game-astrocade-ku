// PROTOTYPE - NOT FOR PRODUCTION
// HoloPop Card Shop: short camera beats for key moments (rare pull, tier up, level up, sale, chest, VIP, duel win).
// A beat eases the camera onto a point, adds letterbox bars and a vignette, a hit-stop or slow motion, then eases
// back. Beats run one at a time through a priority queue with a cooldown so the core loop never feels interrupted,
// and never block input.

export class Cinematics {
  constructor(stage, hud, cfg) {
    this.stage = stage;
    this.hud = hud;
    this.cfg = cfg;
    this.q = [];
    this.cur = null;
    this.cool = 0;
    this.scale = 1; // time scale for the game world
  }

  /**
   * Queues a beat. b: { x, y (world), zoom, dur (0.6..2 s), prio (higher first), stop (hit-stop s), slow (0..1),
   * bars (0..1), onPeak() }. Low priority beats are dropped while on cooldown.
   */
  beat(b) {
    const beat = { zoom: 1.25, dur: 1.1, prio: 1, stop: 0, slow: 1, bars: 1, ...b, t: 0, peaked: false };
    beat.dur = Math.max(0.6, Math.min(2, beat.dur));
    if (this.cool > 0 && beat.prio < 2 && !this.cur) return;
    if (this.cur && beat.prio <= this.cur.prio) {
      if (this.q.length < 2) this.q.push(beat);
      return;
    }
    if (this.cur) this.q.unshift(this.cur);
    this.q.sort((a, c) => c.prio - a.prio);
    this.start(beat);
  }

  start(b) {
    this.cur = b;
    this.stage.frame(b.x, b.y, b.zoom);
  }

  /** Advances with real time; returns the world time scale for this frame. */
  update(rawDt) {
    this.cool = Math.max(0, this.cool - rawDt);
    const st = this.stage.camFocus;
    if (!this.cur) {
      st.k += (0 - st.k) * Math.min(1, rawDt * 6);
      this.hud.cine(st.k);
      if (this.q.length && this.cool <= 0) this.start(this.q.shift());
      return 1;
    }
    const b = this.cur;
    b.t += rawDt;
    const p = b.t / b.dur;
    const ein = Math.min(1, b.t / 0.28);
    const eout = Math.min(1, Math.max(0, (b.dur - b.t) / 0.32));
    const k = Math.min(ein, eout);
    st.k = k * k * (3 - 2 * k);
    this.hud.cine(st.k * b.bars);
    if (!b.peaked && p > 0.3) {
      b.peaked = true;
      if (b.onPeak) b.onPeak();
    }
    let scale = 1;
    if (b.t < b.stop) scale = 0.02;
    else if (b.slow < 1) scale = b.slow + (1 - b.slow) * (1 - k);
    if (b.t >= b.dur) {
      this.cur = null;
      this.cool = this.cfg.cooldown;
    }
    return scale;
  }

  get busy() {
    return !!this.cur;
  }
}
