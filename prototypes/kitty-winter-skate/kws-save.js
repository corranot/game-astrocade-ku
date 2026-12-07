// Direct Astrocade host persistence, weekly leaderboard, and share integration.
// Never writes before a successful initial read (prevents wiping returning players on failed reads).

import { mergeLateSave } from './kws-quests.js';

/** The haptic presets lib.haptics.play accepts; any other name plays nothing. */
export const HAPTIC_PRESETS = new Set(['tick', 'tap', 'thud', 'success', 'warning', 'error']);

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
    this.lastSubmittedTrick = -1;
    this.lastSubmitAt = -Infinity;
    this.rank = null;
    this.destroyed = false;
    this.lastHaptic = -Infinity;
    this.resetDone = false;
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
    if (this.destroyed || this.resetDone) return;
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
    if (this.destroyed || !this.readDone || this.resetDone) return;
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

  /** Submits current ISO-week Trick score (gated on readDone + 3s throttle unless force=true; reads userRank/isOwn). */
  submitScore(weeklyTrick, onRank, force = false) {
    const score = Math.max(0, Math.floor(Number(weeklyTrick) || 0));
    if (!this.readDone || score <= 0 || score === this.lastSubmittedTrick) return;
    const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
    if (!force && (now - this.lastSubmitAt) < 3000) return;
    this.lastSubmittedTrick = score;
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
  /** Shares a card: { image (canvas), title, description, text }; a failing image still shares the text. */
  shareMoment(payload) {
    try {
      if (typeof lib !== 'undefined' && lib.share) {
        Promise.resolve(lib.share(payload)).catch(() => { if (payload.image) { const p = { ...payload }; delete p.image; Promise.resolve(lib.share(p)).catch(() => {}); } });
        return true;
      }
    } catch (e) { /* host share unavailable */ }
    return false;
  }

  /** Optional guarded haptics (silent where unsupported, never required). Only Astrocade presets pass; at most one
   * effect per 50 ms (the host motor takes 20 a second), so a burst of events never queues a buzz. */
  haptic(kind) {
    if (!HAPTIC_PRESETS.has(kind) && !(kind && typeof kind === 'object')) return false;
    const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
    if (now - this.lastHaptic < 50) return false;
    this.lastHaptic = now;
    if (typeof lib !== 'undefined') {
      lib.haptics.play(kind);
      return true;
    }
    return false;
  }

  /** Starts or steers a continuous rumble for held physical actions (grinding, boost). */
  hapticStart(level) {
    if (typeof lib !== 'undefined') {
      lib.haptics.start(level);
      return true;
    }
    return false;
  }

  /** Stops any running continuous rumble (grind end, boost end, bail, pause, destroy). */
  hapticStop() {
    if (typeof lib !== 'undefined') {
      lib.haptics.stop();
      return true;
    }
    return false;
  }

  /** Reset progress: wipes the host save even when the first read never succeeded, writes the fresh state, and
   * stops further writes from this instance so the restart's teardown cannot flush the old state on top. */
  reset(fresh) {
    if (this.saveTimer) { clearTimeout(this.saveTimer); this.saveTimer = null; }
    this.dirty = false; this.readDone = true; this.resetDone = true;
    const snap = JSON.parse(JSON.stringify(fresh));
    this.writeChain = this.writeChain.then(async () => {
      try { if (typeof lib !== 'undefined' && lib.deleteUserGameState) await lib.deleteUserGameState(); } catch (e) { /* nothing stored yet */ }
      try { if (typeof lib !== 'undefined' && lib.saveUserGameState) await lib.saveUserGameState(snap); } catch (e) { /* offline or guest save unavailable */ }
    });
    return this.writeChain;
  }

  dispose() {
    this.destroyed = true;
    this.hapticStop();
    if (this.saveTimer) {
      clearTimeout(this.saveTimer);
      this.saveTimer = null;
    }
  }
}
