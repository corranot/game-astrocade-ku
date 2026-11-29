import assert from 'node:assert/strict';
import { normalizeTutorialFlag, shouldStartFirstPlayTutorial } from '../tutorial_logic.mjs';

assert.equal(shouldStartFirstPlayTutorial(null), true, 'no save gets first-play guidance');
assert.equal(shouldStartFirstPlayTutorial({ fish: 8, skin: 'ginger' }), false, 'legacy save keeps normal start');
assert.equal(normalizeTutorialFlag({ fish: 8, skin: 'ginger' }), true, 'legacy progress gets only a safe tutorial default');
assert.equal(shouldStartFirstPlayTutorial({ fish: 2, onboardingDone: false }), true, 'unfinished tutorial resumes');
assert.equal(normalizeTutorialFlag({ fish: 2, onboardingDone: false }), false, 'unfinished tutorial flag remains false');
assert.equal(shouldStartFirstPlayTutorial({ fish: 30, onboardingDone: true }), false, 'completed tutorial stays completed');
assert.equal(normalizeTutorialFlag({ fish: 30, onboardingDone: true }), true, 'completed flag remains true');
console.log('tutorial save compatibility: ok');
