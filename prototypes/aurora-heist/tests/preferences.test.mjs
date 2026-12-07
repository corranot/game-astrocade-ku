import assert from 'node:assert/strict';
import { resolvePreferences } from '../src/logic/preferences.js';

assert.deepEqual(resolvePreferences({}), { music: true, snowfall: true, reduceMotion: false });
assert.deepEqual(resolvePreferences({ music: false, snowfall: false, reduceMotion: true }), { music: false, snowfall: false, reduceMotion: true });
assert.deepEqual(resolvePreferences({ music: true, snowfall: true, reduceMotion: false }, { music: false, snowfall: false, reduceMotion: true }), { music: false, snowfall: false, reduceMotion: true });
assert.deepEqual(resolvePreferences({ music: false }, { music: 'off', snowfall: null, reduceMotion: 1 }), { music: false, snowfall: true, reduceMotion: false });
console.log('preference tests passed');
