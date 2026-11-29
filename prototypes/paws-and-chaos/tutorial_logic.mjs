/** Pure save compatibility rules for the one-time first-play tutorial. */
export function shouldStartFirstPlayTutorial(savedState) {
  // A missing save is a brand-new player. Legacy saves predate this tutorial and
  // must retain their familiar start; only an explicit false resumes the tutorial.
  if (!savedState || typeof savedState !== 'object') return true;
  return savedState.onboardingDone === false;
}

export function normalizeTutorialFlag(savedState) {
  // Never overwrite an existing true/false. Older saves get the safe completed
  // default so they are not unexpectedly dropped into onboarding.
  if (!savedState || typeof savedState !== 'object') return false;
  return savedState.onboardingDone === undefined ? true : savedState.onboardingDone === true;
}
