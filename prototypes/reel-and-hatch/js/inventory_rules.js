// Pure inventory-capacity rules shared by item grants and reserved, asynchronous rewards.
export class SlotReservations {
  constructor() {
    this.tokens = new Set();
    this.sequence = 0;
  }

  occupied(handCount) {
    return Math.max(0, handCount) + this.tokens.size;
  }

  available(handCount, limit) {
    return Number.isFinite(limit) ? Math.max(0, limit - this.occupied(handCount)) : Infinity;
  }

  canAdd(handCount, limit) {
    return this.available(handCount, limit) > 0;
  }

  reserve(handCount, limit) {
    if (!this.canAdd(handCount, limit)) return null;
    const token = Object.freeze({ id: ++this.sequence });
    this.tokens.add(token);
    return token;
  }

  release(token) {
    return this.tokens.delete(token);
  }

  commit(token, hand, item, limit) {
    if (!this.tokens.has(token) || (Number.isFinite(limit) && hand.length >= limit)) return false;
    this.tokens.delete(token);
    hand.push(item);
    return true;
  }

  add(hand, item, limit) {
    if (!this.canAdd(hand.length, limit)) return false;
    hand.push(item);
    return true;
  }

  drain(hand, pending, limit) {
    let added = 0;
    while (pending.length && this.canAdd(hand.length, limit)) {
      hand.push(pending.shift());
      added++;
    }
    return added;
  }

  reset() {
    this.tokens.clear();
  }
}

// Farm capacity is intentionally split: creature plots and incubator slots are independent.
export function retainHandCapacity(hand, pending = [], limit = Infinity) {
  const items = Array.isArray(hand) ? hand : [];
  const queued = Array.isArray(pending) ? pending : [];
  if (!Number.isFinite(limit)) {
    return {
      hand: items.concat(queued),
      pending: [],
    };
  }
  return {
    hand: items.slice(0, limit),
    pending: items.slice(limit).concat(queued),
  };
}

export function mergeHandCapacity(savedHand, savedPending, localHand, localPending, limit = Infinity) {
  const hand = (Array.isArray(savedHand) ? savedHand : []).concat(Array.isArray(localHand) ? localHand : []);
  const pending = (Array.isArray(savedPending) ? savedPending : []).concat(Array.isArray(localPending) ? localPending : []);
  return retainHandCapacity(hand, pending, limit);
}

export function farmCapacity(eggCount, creatureCount, eggLimit, creatureLimit) {
  return {
    eggs: Math.max(0, eggCount),
    creatures: Math.max(0, creatureCount),
    eggLimit,
    creatureLimit,
    eggsFull: Number.isFinite(eggLimit) && eggCount >= eggLimit,
    creaturesFull: Number.isFinite(creatureLimit) && creatureCount >= creatureLimit,
  };
}

// Runtime singleton: reservations only live for the current in-flight action; the item itself
// is committed to the saved hand immediately when an asynchronous reward is awarded.
export const handSlots = new SlotReservations();
export const hasHandSpace = (handCount, limit) => handSlots.canAdd(handCount, limit);
export const reserveHandSlot = (handCount, limit) => handSlots.reserve(handCount, limit);
export const releaseHandSlot = token => handSlots.release(token);
export const commitHandSlot = (token, hand, item, limit) => handSlots.commit(token, hand, item, limit);
export const addHandItem = (hand, item, limit) => handSlots.add(hand, item, limit);
export const drainHandItems = (hand, pending, limit) => handSlots.drain(hand, pending, limit);
