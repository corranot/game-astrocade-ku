// PROTOTYPE - NOT FOR PRODUCTION
/**
 * Muddy Pet Rescue. A cozy one-finger pet rescue: a sad, muddy stray waits in the rain; the player frees it,
 * rubs off the mud, rinses, fluffs, picks a look, and the pet jumps into its new family's hug. Then the camera
 * pans to the next stray. The flow lives in modules/play.js; tuning values live in modules/config.js and may be
 * overridden by game_config.json (key `tuning`).
 */
let registered = false;
function registerParameters() {
  if (registered) return;
  const api = window.lib && window.lib.showGameParameters;
  if (typeof api !== 'function') return;
  try {
    api({
      name: 'Muddy Pet Rescue',
      params: {
        'Music by default': { key: 'settings.music', type: 'checkbox' },
        'Sound effects by default': { key: 'settings.sounds', type: 'checkbox' },
        'Haptics by default': { key: 'settings.haptics', type: 'checkbox' },
        'Reduced motion by default': { key: 'settings.reduceMotion', type: 'checkbox' },
      },
    });
    registered = true;
  } catch (e) { /* settings panel not offered here */ }
}

let started = false;
/** Platform entry: mode is 'play' or 'edit'. */
function run(mode) {
  registerParameters();
  if (started) return;
  started = true;
  import('./modules/play.js').then((m) => m.start(mode || 'play')).catch((e) => { try { window.lib.log('start failed: ' + String(e && e.stack || e)); } catch (x) { /* no log */ } });
}
window.run = run;
