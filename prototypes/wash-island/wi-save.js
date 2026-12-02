// PROTOTYPE - NOT FOR PRODUCTION
// Direct Astrocade host persistence, weekly leaderboard, and share integration (never writes before initial read).

import { mergeLateSave } from './wi-logic.js';

export class SaveBridge {
  constructor() {
    this.readDone = false;
    this.dirty = false;
    this.saveTimer = null;
    this.writeChain = Promise.resolve();
    this.lastSubmittedShine = -1;
    this.rank = null;
    this.destroyed = false;
  }

  /** Reads host state with one automatic retry, merging cleanly into live session progress. */
  async loadInto(getLiveState, onMerged) {
    let raw = null;
    let ok = false;
    for (let attempt = 0; attempt < 2 && !ok; attempt++) {
      try {
        if (typeof lib !== 'undefined' && lib.getUserGameState) {
          const res = await lib.getUserGameState();
          raw = res && (res.state !== undefined ? res.state : res);
        }
        ok = true;
      } catch (e) {
        if (attempt === 0) await new Promise((r) => setTimeout(r, 600));
      }
    }
    if (this.destroyed) return;
    this.readDone = true;
    if (raw && typeof raw === 'object') {
      const merged = mergeLateSave(getLiveState(), raw);
      onMerged(merged);
    }
    if (this.dirty) {
      this.dirty = false;
      this.flush(getLiveState());
    }
  }

  scheduleSave(state) {
    if (this.destroyed) return;
    if (!this.readDone) {
      this.dirty = true;
      return;
    }
    if (this.saveTimer) clearTimeout(this.saveTimer);
    this.saveTimer = setTimeout(() => {
      this.saveTimer = null;
      this.flush(state);
    }, 350);
  }

  flush(state) {
    if (this.destroyed || !this.readDone) return;
    const snap = JSON.parse(JSON.stringify(state));
    this.writeChain = this.writeChain.then(async () => {
      if (this.destroyed) return;
      try {
        if (typeof lib !== 'undefined' && lib.saveUserGameState) {
          await lib.saveUserGameState(snap);
        }
      } catch (e) { /* offline or guest save unavailable */ }
    });
  }

  /** Submits the current ISO-week Shine score to the weekly leaderboard (silently catches guest rejections). */
  submitScore(weeklyShine, onRank) {
    const score = Math.max(0, Math.floor(Number(weeklyShine) || 0));
    if (score <= 0 || score === this.lastSubmittedShine) return;
    this.lastSubmittedShine = score;
    try {
      if (typeof lib !== 'undefined' && lib.addPlayerScoreToLeaderboard) {
        Promise.resolve(lib.addPlayerScoreToLeaderboard(score)).then((res) => {
          if (this.destroyed || !res) return;
          const r = res.rank || res.playerRank || res.position || null;
          if (r) {
            this.rank = r;
            if (onRank) onRank(r);
          }
        }).catch(() => {});
      }
    } catch (e) { /* guest session */ }
  }

  /** Reads top weekly leaderboard entries from the host (gracefully returns [] for guests or offline). */
  async getLeaderboard(limit = 5) {
    try {
      if (typeof lib !== 'undefined' && lib.getTopNEntriesFromLeaderboard) {
        const res = await lib.getTopNEntriesFromLeaderboard(limit);
        const list = Array.isArray(res) ? res : (res && Array.isArray(res.entries) ? res.entries : []);
        return list.slice(0, limit);
      }
    } catch (e) { /* leaderboard unavailable */ }
    return [];
  }

  /** Opens host share sheet using the game's live thumbnail (intentionally passes no image parameter). */
  shareMoment(title, text) {
    try {
      if (typeof lib !== 'undefined' && lib.share) {
        Promise.resolve(lib.share({ title, text })).catch(() => {});
        return true;
      }
    } catch (e) { /* host share unavailable */ }
    return false;
  }

  /** Optional guarded haptics (unsupported on web, never required). */
  haptic(kind) {
    try {
      if (typeof lib !== 'undefined' && lib.haptics && lib.haptics.play) {
        lib.haptics.play(kind);
      }
    } catch (e) { /* web haptics unsupported */ }
  }

  dispose() {
    this.destroyed = true;
    if (this.saveTimer) {
      clearTimeout(this.saveTimer);
      this.saveTimer = null;
    }
  }
}
