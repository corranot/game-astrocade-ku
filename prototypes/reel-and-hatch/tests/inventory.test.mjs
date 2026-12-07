import assert from 'node:assert/strict';
import { SlotReservations, farmCapacity, retainHandCapacity, mergeHandCapacity } from '../js/inventory_rules.js';

const slots = new SlotReservations();
const hand = Array.from({ length: 8 }, (_, id) => ({ id }));
const fish = slots.reserve(hand.length, 9);
assert.ok(fish, 'the last free slot can be reserved for an in-flight catch');
assert.equal(slots.occupied(hand.length), 9);
assert.equal(slots.reserve(hand.length, 9), null, 'another reward cannot claim the reserved slot');
assert.equal(slots.add(hand, { id: 'gift' }, 9), false, 'an immediate reward cannot overfill a reserved slot');
assert.equal(slots.commit(fish, hand, { id: 'fish' }, 9), true);
assert.equal(hand.length, 9);
assert.equal(slots.occupied(hand.length), 9);
assert.equal(slots.commit(fish, hand, { id: 'duplicate' }, 9), false, 'a reservation is single-use');

const hatch = slots.reserve(hand.length - 1, 9);
assert.ok(hatch, 'a slot is available after an item is removed');
assert.equal(slots.release(hatch), true);
assert.equal(slots.available(hand.length - 1, 9), 1);

const deferred = slots.reserve(0, 1);
assert.ok(deferred);
const temporarilyFull = [{}];
assert.equal(slots.commit(deferred, temporarilyFull, { id: 'pending' }, 1), false,
  'a failed commit must keep its reservation so the reward can be retried');
assert.equal(slots.occupied(temporarilyFull.length), 2);
temporarilyFull.pop();
assert.equal(slots.commit(deferred, temporarilyFull, { id: 'pending' }, 1), true);
assert.equal(temporarilyFull[0].id, 'pending');

slots.reset();
const mailboxHand = [{ id: 'kept' }];
const pending = [{ id: 'later-1' }, { id: 'later-2' }];
assert.equal(slots.drain(mailboxHand, pending, 2), 1);
assert.deepEqual(mailboxHand.map(x => x.id), ['kept', 'later-1']);
assert.deepEqual(pending.map(x => x.id), ['later-2']);

const restored = retainHandCapacity(Array.from({ length: 11 }, (_, id) => ({ id })), [{ id: 'older-pending' }], 9);
assert.equal(restored.hand.length, 9);
assert.deepEqual(restored.pending.map(x => x.id), [9, 10, 'older-pending'],
  'legacy overfull saves must keep excess items claimable');
const merged = mergeHandCapacity(restored.hand, restored.pending,
  [{ id: 'session-reward' }], [], 9);
assert.equal(merged.hand.length, 9);
assert.deepEqual(merged.pending.map(x => x.id), ['session-reward', 9, 10, 'older-pending']);

const usage = farmCapacity(2, 5, 2, 7);
assert.deepEqual(usage, {
  eggs: 2, creatures: 5, eggLimit: 2, creatureLimit: 7,
  eggsFull: true, creaturesFull: false,
});
const bothFull = farmCapacity(2, 7, 2, 7);
assert.equal(bothFull.eggsFull, true);
assert.equal(bothFull.creaturesFull, true);
assert.equal(farmCapacity(3, 7, 2, 7).creaturesFull, true);
const unlimited = retainHandCapacity(Array.from({ length: 15 }, (_, id) => ({ id })), [{ id: 'queued' }], Infinity);
assert.equal(unlimited.hand.length, 16);
assert.equal(unlimited.pending.length, 0);
const unlimitedFarm = farmCapacity(50, 71, Infinity, Infinity);
assert.equal(unlimitedFarm.eggsFull, false);
assert.equal(unlimitedFarm.creaturesFull, false);
console.log('inventory capacity and reservation rules ok');
