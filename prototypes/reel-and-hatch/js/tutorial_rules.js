// Pure scheduling rule for unlock cards: never cover an active action or a fresh cutscene.
export function hotbarSlotForKind(items, selectedIndex, kind) {
  const index = (items || []).findIndex(item => item?.kind === kind);
  return index < 0 || selectedIndex === index + 1 ? 0 : index + 1;
}

export function shouldUnlockTraining({ firstRodBought, gateReached, missionsUnlocked, completedMissions }) {
  return Boolean(firstRodBought || gateReached || (missionsUnlocked && completedMissions >= 3));
}

// The first hatch and the first pet placing run without unlock cards in between: cards wait until the pet is placed.
export function firstHatchBusy(tut, steps) {
  return tut === steps.HATCH || tut === steps.PLACE;
}

// The free Aura Roll is the reward for finishing the tutorial, not a stop on the way to the rod shop.
export function rollDueStep(steps) {
  return steps.DONE;
}

export function canShowUnlockCard({ queued, cutActive, thumbBusy, criticalAction, panelOpen, now, lastCutAt, gap }) {
  if (!(queued > 0) || cutActive || thumbBusy || criticalAction || panelOpen) return false;
  const last = Number.isFinite(lastCutAt) ? lastCutAt : -1e9;
  return now - last >= gap;
}
