/**
 * Dum Biryani: Cooking Simulator — entry point.
 *
 * A first-person 3D (three.js) kitchen: fry birista, cook the masala, layer the rice,
 * seal the handi and dum it, then lift the lid and taste. Eight regional biryanis,
 * stars, combos, customer wishes, kitchen upgrades, daily streaks and a global leaderboard.
 *
 * src/kitchen.js — createKitchen(THREE): the full game (scene, UI, steps, audio, save, leaderboard)
 * src/feel.js    — haptics / creator tuning / edit-mode hooks used by the kitchen
 * src/tuning.js  — pure logic for the above (unit-tested in tests/)
 */
import { createKitchen } from './src/kitchen.js';
import { setEditMode } from './src/feel.js';
import { TUNING_DEFAULTS } from './src/tuning.js';
import { enableLayoutEditor } from './src/layout-editor.js';

function showSettings() {
  const lib = window.lib;
  if (!lib || !lib.showGameParameters) return;
  try {
    lib.showGameParameters({
      name: 'Dum Biryani Settings',
      params: {
        'Coin reward multiplier': {
          key: 'tuning.coinMultiplier',
          type: 'slider',
          min: 0.25,
          max: 5,
          step: 0.25,
        },
        'Timing forgiveness (perfect window size)': {
          key: 'tuning.timingForgiveness',
          type: 'slider',
          min: 0.5,
          max: 2,
          step: 0.1,
        },
        'Daily streak bonus (coins per day)': {
          key: 'tuning.dailyStreakBonus',
          type: 'slider',
          min: 0,
          max: 200,
          step: 10,
        },
        'Chef Rush speed bonus': { key: 'tuning.chefRush', type: 'checkbox' },
        'Rush full-bonus target (seconds)': { key: 'tuning.rushFastSeconds', type: 'slider', min: 20, max: 120, step: 5 },
        'Rush bonus fades out (seconds)': { key: 'tuning.rushSlowSeconds', type: 'slider', min: 60, max: 300, step: 10 },
        'Rush maximum coins': { key: 'tuning.rushMaxCoins', type: 'slider', min: 0, max: 200, step: 5 },
        'Unlock all dishes': { key: 'tuning.unlockAllDishes', type: 'checkbox' },
      },
    });
  } catch {}
}

function ensureEditConfig() {
  const cfg = (window.gameConfig = window.gameConfig || {});
  cfg.tuning = { ...TUNING_DEFAULTS, ...(cfg.tuning || {}) };
  cfg.editor = cfg.editor && typeof cfg.editor === 'object' ? cfg.editor : { layout: {} };
  cfg.editor.layout = cfg.editor.layout && typeof cfg.editor.layout === 'object' ? cfg.editor.layout : {};
}

const THREE_URL = 'https://cdnjs.cloudflare.com/ajax/libs/three.js/0.186.1/three.module.min.js';

// Start the kitchen only after the host calls run(mode), so Edit mode can disable
// gameplay/haptics before any warm-up simulation occurs.
let booting = null;
async function run(mode) {
  const editing = mode === 'edit';
  if (editing) ensureEditConfig();
  setEditMode(editing);
  document.body.classList.toggle('edit-mode', editing);
  if (editing) showSettings();
  if (!booting) {
    booting = import(/* @vite-ignore */ THREE_URL)
      .then((THREE) => createKitchen(THREE)())
      .catch((error) => { booting = null; throw error; });
  }
  await booting;
  enableLayoutEditor(editing);
}

window.run = run;
