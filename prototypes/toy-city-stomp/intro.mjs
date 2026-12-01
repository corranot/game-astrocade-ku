// Pure save-aware gate for the one-time first-play onboarding. Missing fields in legacy saves
// are intentionally treated as defaults; existing progression is never reset to make room for it.
export function shouldPlayIntro(save) {
  if (!save || save.introPlayed || save.tutorialDone) return false;
  const hasArrayProgress = ['owned', 'wardrobe', 'stickers'].some((key) => Array.isArray(save[key]) && save[key].length > 0);
  const hasProgress = Number(save.rounds) > 0 || Number(save.smashed) > 0 ||
    save.best !== null && save.best !== undefined || hasArrayProgress ||
    save.equipped && save.equipped !== 'spin' || save.hat && save.hat !== 'none' || save.skin && save.skin !== 'pink';
  return !hasProgress;
}
