/*
 * Heart Room Designer — entry module.
 * A cozy isometric room-decorating sandbox: drag furniture onto the floor,
 * hang decor on walls, earn hearts from visiting guests, unlock furniture sets,
 * take photos and climb the leaderboard.
 * Code layout: src/i18n.js (languages), src/app.js (game shell: render, input, UI),
 * src/logic/* (pure, unit-tested rules).
 */
import './src/i18n.js';
import { run } from './src/app.js';

// The game may first open as a preview (edit) and then be started for play.
// A second call never starts a second copy: it switches the running room to play.
let started = null;
window.run = async function (mode) {
  if (!started) {
    started = run(mode);
    return started;
  }
  try {
    await started;
  } catch (e) {}
  if (mode !== 'edit' && typeof window.__heartToPlay === 'function') return window.__heartToPlay();
};
