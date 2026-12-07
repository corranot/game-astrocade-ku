/*
 * Aurora Heist — a 3D casual heist / collection / base-tycoon arcade game.
 * Steal rarity-tiered eggs around a floating winter toy-box island, stack them
 * on your back in a wobbly tower, dodge penguin & snowman guards, bank them at
 * your igloo for a coin fountain, upgrade on base pads, hatch pets, freeze
 * rivals with snowballs and Rebirth your igloo into an Ice Castle.
 */
import { createEngine } from './src/engine.js';
import { startPlay } from './src/play.js';
import { startEdit } from './src/edit.js';

const DEFAULTS = {
  settings: { playerSpeed: 9, guardSpeed: 7, eggValueScale: 1, rivalCount: 3, snowfall: true, music: true, reduceMotion: false },
};

let current = null;
let bootHideTimer = 0;

function showBootLoader() {
  const el = document.getElementById('boot-loader');
  if (!el) return;
  clearTimeout(bootHideTimer);
  el.style.display = 'flex';
  // Restart the exit transition cleanly if the host reloads / switches mode.
  el.classList.remove('boot-out');
}

function hideBootLoader() {
  const el = document.getElementById('boot-loader');
  if (!el) return;
  el.classList.add('boot-out');
  clearTimeout(bootHideTimer);
  bootHideTimer = setTimeout(() => { el.style.display = 'none'; }, 650);
}

async function waitForThree() {
  if (window.THREE) return true;
  const start = performance.now();
  while (!window.THREE && performance.now() - start < 15000) {
    await new Promise((resolve) => setTimeout(resolve, 40));
  }
  return !!window.THREE;
}

function ensureConfig() {
  const cfg = window.gameConfig || (window.gameConfig = {});
  cfg.settings = Object.assign({}, DEFAULTS.settings, cfg.settings || {});
  if (!cfg.world) cfg.world = { nests: [], guards: [], icePatches: [], snowZones: [] };
  for (const k of ['nests', 'guards', 'icePatches', 'snowZones']) if (!Array.isArray(cfg.world[k])) cfg.world[k] = [];
  return cfg;
}

async function run(mode) {
  showBootLoader();
  const lib = window.lib;
  if (current) { try { current.inst?.destroy(); current.engine.destroy(); current.root.remove(); } catch (e) { /* ignore */ } current = null; }
  if (!await waitForThree()) { lib?.log?.('THREE failed to load'); return; }
  const THREE = window.THREE;
  const cfg = ensureConfig();

  lib.showGameParameters?.({
    name: 'Aurora Heist: Egg Snatcher',
    params: {
      'Run Speed': { key: 'settings.playerSpeed', type: 'slider', min: 5, max: 14, step: 0.5 },
      'Guard Speed': { key: 'settings.guardSpeed', type: 'slider', min: 3, max: 12, step: 0.5 },
      'Egg Value': { key: 'settings.eggValueScale', type: 'slider', min: 0.5, max: 5, step: 0.25 },
      'Rivals': { key: 'settings.rivalCount', type: 'slider', min: 0, max: 3, step: 1 },
      'Music': { key: 'settings.music', type: 'checkbox' },
      'Snowfall': { key: 'settings.snowfall', type: 'checkbox' },
      'Reduce Camera Shake': { key: 'settings.reduceMotion', type: 'checkbox' },
    },
  });

  const root = document.createElement('div');
  root.className = 'ah-root';
  root.style.cssText = 'position:absolute;left:0;top:0;width:720px;height:1280px;overflow:hidden;transform-origin:0 0';
  document.body.appendChild(root);
  const engine = createEngine(THREE, root);
  const token = {};
  current = { root, engine, inst: null, token };

  if (mode === 'edit') {
    current.inst = startEdit(THREE, root, engine, cfg);
    requestAnimationFrame(() => requestAnimationFrame(hideBootLoader));
    return;
  }
  let saved = null;
  try { const r = await lib.getUserGameState?.(); saved = r?.state || null; } catch (e) { saved = null; }
  if (current?.token !== token) return;
  current.inst = startPlay(THREE, root, engine, cfg, saved, lib);
  window.__ah = current.inst.debug;
  // Let the scene draw once beneath the loader, then reveal the title screen.
  requestAnimationFrame(() => requestAnimationFrame(hideBootLoader));
}

window.run = run;
