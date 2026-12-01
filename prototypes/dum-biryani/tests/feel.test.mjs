import assert from 'node:assert/strict';
const calls = [];
globalThis.window = { lib: { haptics: {
  play: (effect) => calls.push(['play', effect]),
  start: (effect) => calls.push(['start', effect]),
  stop: () => calls.push(['stop']),
} } };
const { setEditMode, setHapticsEnabled, haptic, feelHold } = await import('../src/feel.js');
setEditMode(false);
setHapticsEnabled(true);
haptic('tap');
assert.equal(calls.filter((x) => x[0] === 'play').length, 1);
setHapticsEnabled(false);
haptic('thud');
assert.equal(calls.filter((x) => x[0] === 'play').length, 1, 'player preference disables effects');
setHapticsEnabled(true);
setEditMode(true);
haptic('success');
assert.equal(calls.filter((x) => x[0] === 'play').length, 1, 'Edit mode has no haptics');
setEditMode(false);
feelHold(true);
assert.equal(calls.filter((x) => x[0] === 'start').length, 1);
setEditMode(true);
assert.equal(calls.filter((x) => x[0] === 'stop').length, 1, 'leaving Play stops held rumble');
console.log('feel tests passed');
