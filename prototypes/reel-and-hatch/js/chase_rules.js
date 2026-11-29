// Chase eligibility depends on an open-water catch and the current chase lifecycle.
// Cast distance is deliberately not part of this rule: the egg is reeled back to the player.
export function shouldStartChase(inOpenWater, chaseOn, phase) {
  return !!inOpenWater && (!chaseOn || phase === 'sink');
}
