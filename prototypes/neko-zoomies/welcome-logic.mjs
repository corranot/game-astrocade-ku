/** Pure first-play pounce guidance. It leaves the normal score and Purr-Meter threshold untouched. */
export function advanceWelcomePounce(state, meterMax, comboWindow = 10) {
  const combo = state.comboRemaining > 0 ? state.combo + 1 : 1;
  const purrBonus = Math.ceil(meterMax / 3);
  return {
    hits: state.hits + 1,
    combo,
    comboRemaining: comboWindow,
    purr: Math.min(meterMax, state.purr + purrBonus),
  };
}

/** Migrate without losing saved fields: legacy players get a safe (already-claimed) tutorial default. */
export function mergePlayerSave(defaults, stored, pendingStars = 0) {
  const hasSave = !!(stored && typeof stored === 'object' && Object.keys(stored).length > 0);
  const state = { ...defaults };
  if (hasSave) {
    for (const key of Object.keys(stored)) if (!(key in defaults)) state[key] = stored[key];
    for (const key of Object.keys(defaults)) if (typeof stored[key] === typeof defaults[key]) state[key] = stored[key];
    if (typeof stored.introZoomiesClaimed !== 'boolean') state.introZoomiesClaimed = true;
  } else state.introZoomiesClaimed = false;
  state.stars = Math.max(0, Math.floor(Number(state.stars) || 0)) + Math.max(0, Math.floor(Number(pendingStars) || 0));
  return { state, hasSave };
}
