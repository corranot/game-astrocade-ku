// Pure competitive leaderboard helpers.

/** entries: [{id, name, score}] -> sorted copy, best first, with rank. */
export function rankEntries(entries) {
  return [...entries]
    .sort((a, b) => b.score - a.score || (a.id === 'you' ? -1 : 1))
    .map((e, i) => ({ ...e, rank: i + 1 }));
}

/** Coins the entry `id` needs to overtake the next rank (0 when first). */
export function gapToNext(entries, id) {
  const ranked = rankEntries(entries);
  const i = ranked.findIndex((e) => e.id === id);
  if (i <= 0) return { rank: 1, gap: 0, target: null };
  const ahead = ranked[i - 1];
  return { rank: i + 1, gap: Math.floor(ahead.score - ranked[i].score) + 1, target: ahead.name };
}

/** Compact number formatting: 1234 -> 1.2K */
export function fmt(n) {
  n = Math.floor(n);
  if (n < 1000) return String(n);
  if (n < 1e6) return (n / 1e3).toFixed(n < 1e4 ? 1 : 0).replace(/\.0$/, '') + 'K';
  if (n < 1e9) return (n / 1e6).toFixed(1).replace(/\.0$/, '') + 'M';
  return (n / 1e9).toFixed(1).replace(/\.0$/, '') + 'B';
}
