import assert from 'node:assert/strict';
import { canAcceptChainEvent, canScoreAction } from '../chain-logic.js';

function chain(overrides = {}) {
  return {
    start: 10,
    events: 2,
    reacted: new Set(['box-1']),
    ...overrides,
  };
}
const limits = { now: 12, maxEvents: 16, maxHops: 8, lifetime: 5 };

assert.equal(
  canAcceptChainEvent(chain(), { entityId: 'box-2', hop: 2, ...limits }),
  true,
  'valid unique event accepted',
);
assert.equal(
  canAcceptChainEvent(chain(), { entityId: 'box-1', hop: 2, ...limits }),
  false,
  'same entity cannot react twice in one chain',
);
assert.equal(
  canAcceptChainEvent(chain({ events: 16 }), { entityId: 'box-2', hop: 2, ...limits }),
  false,
  'event cap enforced',
);
assert.equal(
  canAcceptChainEvent(chain(), { entityId: 'box-2', hop: 9, ...limits }),
  false,
  'hop cap enforced',
);
assert.equal(
  canAcceptChainEvent(chain({ start: 0 }), { entityId: 'box-2', hop: 2, ...limits }),
  false,
  'chain lifetime enforced beyond limit',
);
assert.equal(
  canAcceptChainEvent(chain({ start: 7 }), { entityId: 'box-2', hop: 2, ...limits }),
  true,
  'event at exact lifetime boundary is accepted, matching game rule',
);

assert.equal(canScoreAction(undefined, 20), true, 'first action scores');
assert.equal(canScoreAction(10, 19.999), false, 'cooldown blocks early repeat');
assert.equal(canScoreAction(10, 20), true, 'repeat scores at exact cooldown boundary');
assert.equal(canScoreAction(10, 10), false, 'same-time duplicate does not score');

console.log('chain logic tests passed');
