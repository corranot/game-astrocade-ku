// Pure progression rules for recurring customers. No browser, canvas, platform, or audio dependencies.
export function sanitizeRegularBook(raw, ids, maxChapters = 3) {
  const out = {};
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out;
  for (const id of ids) {
    const entry = raw[id];
    if (!entry || typeof entry !== 'object') continue;
    const chapter = Number(entry.c);
    const last = Number(entry.l);
    out[id] = {
      c: Number.isFinite(chapter) ? Math.max(0, Math.min(maxChapters, Math.floor(chapter))) : 0,
      l: Number.isFinite(last) ? Math.max(0, Math.floor(last)) : 0,
    };
  }
  return out;
}

export function chooseRegularId(book, ids, maxChapters = 3) {
  if (!Array.isArray(ids) || ids.length === 0) return null;
  const state = book && typeof book === 'object' ? book : {};
  const get = (id) => {
    const e = state[id];
    return e && typeof e === 'object' ? e : { c: 0, l: 0 };
  };
  const open = ids.filter((id) => (Number(get(id).c) || 0) < maxChapters);
  const pool = open.length ? open : ids;
  // Stable tie-break by the creator-supplied order makes the choice predictable.
  return pool.reduce((best, id) => {
    if (best === null) return id;
    const left = Number(get(id).l) || 0;
    const right = Number(get(best).l) || 0;
    return left < right ? id : best;
  }, null);
}

export function advanceRegularStory(book, id, score, rewards = [0, 60, 120, 300], threshold = 70) {
  const next = book && typeof book === 'object' && !Array.isArray(book) ? { ...book } : {};
  const current = next[id] && typeof next[id] === 'object' ? next[id] : { c: 0, l: 0 };
  const chapter = Math.max(0, Math.min(rewards.length - 1, Math.floor(Number(current.c) || 0)));
  const last = Math.max(0, Math.floor(Number(current.l) || 0));
  const numericScore = Number(score);
  const passed = Number.isFinite(numericScore) && numericScore >= threshold;
  if (!passed || chapter >= rewards.length - 1) {
    next[id] = { c: Math.min(chapter, rewards.length - 1), l: last };
    return { book: next, advanced: false, chapter: Math.min(chapter, rewards.length - 1), reward: 0 };
  }
  const newChapter = chapter + 1;
  next[id] = { c: newChapter, l: last };
  return {
    book: next,
    advanced: true,
    chapter: newChapter,
    reward: Number(rewards[newChapter]) || 0,
  };
}
