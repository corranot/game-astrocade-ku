// Pure scheduling rule for unlock cards: never cover an active action or a fresh cutscene.
export function hotbarSlotForKind(items, selectedIndex, kind) {
  const index = (items || []).findIndex(item => item?.kind === kind);
  return index < 0 || selectedIndex === index + 1 ? 0 : index + 1;
}

export function shouldUnlockTraining({ firstRodBought, gateReached, missionsUnlocked, completedMissions }) {
  return Boolean(firstRodBought || gateReached || (missionsUnlocked && completedMissions >= 3));
}

export function canShowUnlockCard({ queued, cutActive, thumbBusy, criticalAction, panelOpen, now, lastCutAt, gap }) {
  if (!(queued > 0) || cutActive || thumbBusy || criticalAction || panelOpen) return false;
  const last = Number.isFinite(lastCutAt) ? lastCutAt : -1e9;
  return now - last >= gap;
}
