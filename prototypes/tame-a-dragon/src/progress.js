// Pure quest progression. Rendering, toast and persistence remain in the UI shell.
const safeInt = (v) => Math.max(0, Math.floor(Number.isFinite(Number(v)) ? Number(v) : 0));

/**
 * Apply an increment to matching, unclaimed quest rows. Returns a new daily state plus
 * the number of rows that completed now; callers decide how to present/persist it.
 */
export function advanceQuests(daily, kind, amount) {
  if (!daily || !Array.isArray(daily.q)) return { daily, completed: 0 };
  const inc = safeInt(amount);
  if (!inc) return { daily, completed: 0 };
  let completed = 0;
  const q = daily.q.map((row) => {
    if (!row || row.k !== kind || row.c || safeInt(row.p) >= safeInt(row.n)) return row;
    const p = Math.min(safeInt(row.n), safeInt(row.p) + inc);
    if (p >= safeInt(row.n) && safeInt(row.p) < safeInt(row.n)) completed++;
    return { ...row, p };
  });
  return { daily: { ...daily, q }, completed };
}
