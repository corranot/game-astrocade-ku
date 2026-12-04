// PROTOTYPE - NOT FOR PRODUCTION
// Host save (lib.saveUserGameState), weekly leaderboard and share for Dish Stack Frenzy.
// Never writes before a successful initial read (prevents wiping returning players on failed reads).

import { mergeLateSave } from './dsf-progress.js';

function extractRank(res, entries) {
  if (res && typeof res === 'object') {
    const direct = res.userRank ?? res.rank ?? res.playerRank ?? res.position
      ?? (res.data && (res.data.userRank ?? res.data.rank ?? res.data.playerRank));
    if (Number.isFinite(Number(direct)) && Number(direct) > 0) return Math.floor(Number(direct));
  }
  if (Array.isArray(entries)) {
    const idx = entries.findIndex((e) => e && e.isOwn);
    if (idx >= 0) {
      const er = entries[idx].rank || (idx + 1);
      if (Number.isFinite(Number(er)) && Number(er) > 0) return Math.floor(Number(er));
    }
  }
  return null;
}

export class SaveBridge {
  constructor() {
    this.readDone = false;
    this.dirty = false;
    this.saveTimer = null;
    this.writeChain = Promise.resolve();
    this.lastSubmitted = -1;
    this.lastSubmitAt = -Infinity;
    this.rank = null;
    this.destroyed = false;
  }

  /** Reads host state with one automatic retry; only enables writes once a read succeeds cleanly. */
  async loadInto(getLiveState, onMerged) {
    let raw = null;
    let ok = false;
    for (let attempt = 0; attempt < 2 && !ok; attempt++) {
      try {
        if (typeof lib !== 'undefined' && lib.getUserGameState) {
          const res = await lib.getUserGameState();
          raw = res && (res.state !== undefined ? res.state : (res.data && res.data.state !== undefined ? res.data.state : res));
          if (typeof raw === 'string') { try { raw = JSON.parse(raw); } catch (e) { raw = null; } }
        }
        ok = true;
      } catch (e) {
        if (attempt === 0) await new Promise((r) => setTimeout(r, 600));
      }
    }
    if (this.destroyed || !ok) return;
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
      // no destroyed check here: the final flush from destroy() must still land
      try {
        if (typeof lib !== 'undefined' && lib.saveUserGameState) {
          await lib.saveUserGameState(snap);
        }
      } catch (e) { /* offline or guest save unavailable */ }
    });
  }

  /** Wipes the host save after any pending write and stores the fresh state; the game keeps running. */
  reset(fresh) {
    if (this.saveTimer) clearTimeout(this.saveTimer);
    this.saveTimer = null; this.dirty = false; this.readDone = true; this.lastSubmitted = -1;
    const snap = JSON.parse(JSON.stringify(fresh));
    this.writeChain = this.writeChain.then(async () => {
      if (typeof lib === 'undefined') return;
      try { if (lib.deleteUserGameState) await lib.deleteUserGameState(); } catch (e) { /* the fresh write below still replaces it */ }
      try { if (lib.saveUserGameState) await lib.saveUserGameState(snap); } catch (e) { /* offline: best effort */ }
    });
    return this.writeChain;
  }

  /** Submits the current ISO-week combo score (gated on readDone + 3s throttle unless force=true; reads userRank/isOwn). */
  submitScore(weeklyScore, onRank, force = false) {
    const score = Math.max(0, Math.floor(Number(weeklyScore) || 0));
    if (!this.readDone || score <= 0 || score === this.lastSubmitted) return;
    const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
    if (!force && (now - this.lastSubmitAt) < 3000) return;
    this.lastSubmitted = score;
    this.lastSubmitAt = now;
    try {
      if (typeof lib !== 'undefined' && lib.addPlayerScoreToLeaderboard) {
        Promise.resolve(lib.addPlayerScoreToLeaderboard(score)).then((res) => {
          if (this.destroyed || !res) return;
          const entries = Array.isArray(res) ? res : (res.entries || (res.data && res.data.entries) || null);
          const r = extractRank(res, entries);
          if (r) {
            this.rank = r;
            if (onRank) onRank(r);
          }
        }).catch(() => {});
      }
    } catch (e) { /* guest session */ }
  }

  /** Reads top weekly leaderboard entries from the host and refreshes own rank if present. */
  async getLeaderboard(limit = 5, onRank = null) {
    try {
      if (typeof lib !== 'undefined' && lib.getTopNEntriesFromLeaderboard) {
        const res = await lib.getTopNEntriesFromLeaderboard(limit);
        const list = Array.isArray(res) ? res
          : (res && Array.isArray(res.entries) ? res.entries
            : (res && res.data && Array.isArray(res.data.entries) ? res.data.entries : []));
        const r = extractRank(res, list);
        if (r && !this.destroyed) {
          this.rank = r;
          if (onRank) onRank(r);
        }
        return list.slice(0, limit);
      }
    } catch (e) { /* leaderboard unavailable */ }
    return [];
  }

  /** Opens host share sheet using the game's live thumbnail (intentionally passes no image parameter). */
  /** Opens the host share sheet with an optional card image, title, description and message. */
  shareMoment(opts) {
    try {
      if (typeof lib !== 'undefined' && lib.share) {
        const o = {}; for (const k of ['image', 'title', 'description', 'text']) if (opts[k]) o[k] = opts[k];
        Promise.resolve(lib.share(o)).catch(() => {});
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
