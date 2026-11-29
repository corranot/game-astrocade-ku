// Pure mission progress reducer. Runtime events may come from several gameplay modules.
export function mergeMissionProgress(saved = {}, local = {}) {
  const savedN = Number.isFinite(saved.n) ? saved.n : 0;
  const localN = Number.isFinite(local.n) ? local.n : 0;
  if (localN > savedN) return { ...local };
  if (localN < savedN) return { ...saved };
  // Same mission index: prefer the current local objective if both sessions selected different tasks.
  if (local.k && local.k !== saved.k) return { ...local };
  if (local.k && !saved.k) return { ...local };
  if (!local.k && saved.k) return { ...saved };
  if (!local.k && !saved.k) return { ...local };
  return (local.have || 0) > (saved.have || 0) ? { ...local } : { ...saved };
}

export function nextEventRewardCycle(missionCount, claimedCycle) {
  const count = Number.isFinite(missionCount) ? Math.max(0, Math.floor(missionCount)) : 0;
  const claimed = Number.isFinite(claimedCycle) ? Math.max(0, Math.floor(claimedCycle)) : 0;
  const cycle = Math.floor(count / 3);
  return cycle > claimed ? cycle : null;
}

export function advanceMissionProgress(kind, have, need, event, amount = 1) {
  const current = Number.isFinite(have) ? Math.max(0, have) : 0;
  const target = Number.isFinite(need) ? Math.max(0, need) : 0;
  if (kind !== event) return { matched: false, advanced: false, have: current, completed: false };
  const delta = Number.isFinite(amount) ? Math.max(0, Math.floor(amount)) : 1;
  const next = Math.min(target, current + delta);
  return { matched: true, advanced: next > current, have: next, completed: target > 0 && next >= target };
}
