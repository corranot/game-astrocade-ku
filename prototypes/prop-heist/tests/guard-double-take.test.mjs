import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const source = readFileSync(new URL('../index.html', import.meta.url), 'utf8');

// The legacy game stores these small rules inside a bundled inline module. Extract the
// actual function from that source so the tests exercise shipped logic, not a duplicate.
function extractFunction(name) {
  const start = source.indexOf(`function ${name}(`);
  assert.notEqual(start, -1, `missing ${name} in index.html`);
  const open = source.indexOf('{', start);
  let depth = 0;
  for (let i = open; i < source.length; i++) {
    if (source[i] === '{') depth++;
    if (source[i] === '}' && --depth === 0) return source.slice(start, i + 1);
  }
  throw new Error(`unterminated ${name}`);
}

function loadRule(name, overrides = {}) {
  const events = [];
  const notices = [];
  const turns = [];
  const randomValues = [...(overrides.randomValues ?? [0.1, 0.5])];
  const context = {
    E: { role: 'robber', first: false },
    _: { kind: 'pro', x: 1, z: 2 },
    ct: [0, 0, 0],
    phxDTt: 0,
    phxDTlook: 0,
    phxDTwarn: 0,
    pc: 4,
    hc: 5,
    T: { emit: (event) => events.push(event) },
    ur: (...args) => notices.push(args),
    ff: (...args) => turns.push(args),
    Math: Object.assign(Object.create(Math), {
      random: () => randomValues.length ? randomValues.shift() : 0.5,
    }),
    ...overrides,
  };
  vm.createContext(context);
  vm.runInContext(`${extractFunction(name)}; globalThis.__rule = ${name};`, context);
  return { context, call: context.__rule, events, notices, turns };
}

// Lock down the fairness gate: first/tutorial round and rookie never get the surprise.
{
  const { context, call } = loadRule('phxArm');
  call();
  assert.ok(context.phxDTt > 1 && context.phxDTt < 1.6, 'eligible guard arms a delayed turn');
  assert.ok(context.ct[0] >= context.phxDTt + 0.85, 'pause includes time for warning + turn');
}
{
  const { context, call } = loadRule('phxArm', { _: { kind: 'rookie', x: 0, z: 0 } });
  call();
  assert.equal(context.phxDTt, 0, 'rookie stays predictable');
}
{
  const { context, call } = loadRule('phxArm', { E: { role: 'robber', first: true } });
  call();
  assert.equal(context.phxDTt, 0, 'tutorial round stays predictable');
}

// A second look must show and emit a warning before rotation starts, then turn toward
// the last suspicious spot and preserve the pause long enough to read the cue.
{
  const { context, call, events, notices, turns } = loadRule('phxDouble');
  context.phxDTt = 1;
  assert.equal(call(0.2), true);
  assert.equal(events.length, 0, 'no alert before the warning threshold');
  call(0.2);
  assert.equal(context.phxDTwarn, 1);
  assert.deepEqual(events, ['guard:q']);
  assert.equal(notices[0][3], '!?');
  assert.equal(context.phxDTlook, 0, 'guard has not turned during the warning window');
  call(0.3);
  call(0.31);
  call(0.05);
  assert.equal(context.phxDTlook, 1.1, 'turn begins only after the warning window');
  assert.ok(context.ct[0] >= 1.3, 'turn has a protected pause');
  call(0.1);
  assert.equal(turns.length, 1, 'turns toward the suspicious location after warning');
}

console.log('guard double-take tests passed');
