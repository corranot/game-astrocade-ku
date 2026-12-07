// Pure 7-stage restoration state machine: clear -> wash -> repair -> paint -> power -> testride -> open -> done.
// Wash and paint finish themselves at AUTO_FINISH (42%). Every advance returns an event the app turns into a beat.

export const STAGES = ['clear', 'wash', 'repair', 'paint', 'power', 'testride', 'open', 'done'];
export const DEBRIS_TOTAL = 5;
export const REPAIR_TOTAL = 4;
export const AUTO_FINISH = 0.42;
export const AUTO_FINISH_WASH = 0.42;
export const AUTO_FINISH_PAINT = 0.42;
export const TOOL_OF = { clear: 'vac', wash: 'wash', repair: 'weld', paint: 'paint', power: 'none', testride: 'none', open: 'shears', done: 'none' };
export const ACTION_OF = { clear: 'a_grab', wash: 'a_spray', repair: 'a_weld', paint: 'a_paint', power: 'a_power', testride: 'a_board', open: 'a_cut', done: 'a_board' };
export const TOAST_OF = { clear: 't_midway', wash: 't_plaza', repair: 't_rides', paint: 't_paint', power: 't_power', testride: 't_certified', open: 't_open' };

export class Progression {
  constructor(stage = 'clear') {
    this.stage = STAGES.includes(stage) ? stage : 'clear';
    this.cleared = 0; this.repaired = 0; this.wash = 0; this.paint = 0;
    if (STAGES.indexOf(this.stage) > 0) { this.cleared = DEBRIS_TOTAL; }
    if (STAGES.indexOf(this.stage) > 1) this.wash = 1;
    if (STAGES.indexOf(this.stage) > 2) this.repaired = REPAIR_TOTAL;
    if (STAGES.indexOf(this.stage) > 3) this.paint = 1;
  }
  get index() { return STAGES.indexOf(this.stage); }
  /** True when stage s has been passed (or is current with `orNow`). */
  reached(s, orNow = true) { const i = STAGES.indexOf(s); return orNow ? this.index >= i : this.index > i; }
  _advance(extra) { const from = this.stage; this.stage = STAGES[Math.min(STAGES.length - 1, this.index + 1)]; return { advanced: true, from, to: this.stage, ...extra }; }
  onGrab() {
    if (this.stage !== 'clear') return { advanced: false };
    this.cleared = Math.min(DEBRIS_TOTAL, this.cleared + 1);
    return this.cleared >= DEBRIS_TOTAL ? this._advance({}) : { advanced: false, count: this.cleared };
  }
  setWash(f) {
    if (this.stage !== 'wash') return { advanced: false };
    this.wash = Math.max(this.wash, Math.min(1, f));
    return this.wash >= AUTO_FINISH_WASH ? (this.wash = 1, this._advance({ autoFinish: true })) : { advanced: false };
  }
  onRepair() {
    if (this.stage !== 'repair') return { advanced: false };
    this.repaired = Math.min(REPAIR_TOTAL, this.repaired + 1);
    return this.repaired >= REPAIR_TOTAL ? this._advance({}) : { advanced: false, count: this.repaired };
  }
  setPaint(f) {
    if (this.stage !== 'paint') return { advanced: false };
    this.paint = Math.max(this.paint, Math.min(1, f));
    return this.paint >= AUTO_FINISH_PAINT ? (this.paint = 1, this._advance({ autoFinish: true })) : { advanced: false };
  }
  onPower() { return this.stage === 'power' ? this._advance({}) : { advanced: false }; }
  onRideDone() { return this.stage === 'testride' ? this._advance({}) : { advanced: false }; }
  onRibbon() { return this.stage === 'open' ? this._advance({}) : { advanced: false }; }

  /** Goal pill text key and params for the current stage. */
  goal() {
    switch (this.stage) {
      case 'clear': return { key: 'g_clear', p: { n: this.cleared, t: DEBRIS_TOTAL } };
      case 'wash': return { key: 'g_wash', p: { p: Math.floor(100 * Math.min(1, this.wash / AUTO_FINISH_WASH)) } };
      case 'repair': return { key: 'g_repair', p: { n: this.repaired, t: REPAIR_TOTAL } };
      case 'paint': return { key: 'g_paint', p: { p: Math.floor(100 * Math.min(1, this.paint / AUTO_FINISH_PAINT)) } };
      case 'power': return { key: 'g_power', p: null };
      case 'testride': return { key: 'g_testride', p: null };
      case 'open': return { key: 'g_open', p: null };
      default: return { key: 'g_tycoon', p: null };
    }
  }
  hintKey() { return this.stage === 'done' ? 'h_tycoon' : 'h_' + this.stage; }
  tool() { return TOOL_OF[this.stage]; }
  actionKey() { return ACTION_OF[this.stage]; }
  /** 0..1 overall restoration (for the revive light blend and the save). */
  overall() {
    const i = this.index; if (i >= 4) return 1;
    const part = [this.cleared / DEBRIS_TOTAL, this.wash, this.repaired / REPAIR_TOTAL, this.paint][i] || 0;
    return (i + Math.min(1, part)) / 4;
  }
}
