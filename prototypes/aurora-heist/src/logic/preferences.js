// Player-side runtime preferences, resolved without mutating the creator's game config.
export function resolvePreferences(settings = {}, saved = {}) {
  const prefs = saved && typeof saved === 'object' ? saved : {};
  return {
    music: typeof prefs.music === 'boolean' ? prefs.music : settings.music !== false,
    snowfall: typeof prefs.snowfall === 'boolean' ? prefs.snowfall : settings.snowfall !== false,
    reduceMotion: typeof prefs.reduceMotion === 'boolean' ? prefs.reduceMotion : settings.reduceMotion === true,
  };
}
