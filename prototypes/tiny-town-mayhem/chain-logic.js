/*
 * Pure rules for Tiny Town Mayhem's authored chain-reaction model.
 * No browser, rendering, or platform API access so the edge cases stay unit-testable.
 */

/** Whether this entity/event may join the active authored chain. */
export function canAcceptChainEvent(chain, { entityId, hop, now, maxEvents, maxHops, lifetime }) {
  return !!(
    chain &&
    !chain.reacted.has(entityId) &&
    chain.events < maxEvents &&
    hop <= maxHops &&
    now - chain.start <= lifetime
  );
}

/** The same entity/action may score again only after its cooldown. */
export function canScoreAction(previousAt, now, cooldown = 10) {
  return previousAt == null || now - previousAt >= cooldown;
}
