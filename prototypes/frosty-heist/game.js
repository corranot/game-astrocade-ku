/**
 * Frosty Heist — a 3D casual heist arcade game on a floating winter island.
 * Sneak into rival snow forts, steal glowing eggs from their nests, and carry them back to your
 * own (blue) nest for points and coins. Patrolling snowmen and penguins watch with vision cones;
 * snowballs freeze them. Spend coins on the golden shop pad for speed, ice shields, snowballs and
 * incubators. The rarest golden-aurora egg sits atop the frozen fountain in the middle.
 *
 * Modules: src/logic.js (pure rules) · src/world.js (scene) · src/models.js (toy models)
 *          src/play.js (gameplay runtime) · src/ui.js (HUD/menus) · src/audio.js · src/edit.js
 */

import { defaultDecor, introBlend } from './src/logic.js';
import { createRenderer, buildWorld } from './src/world.js';
import { createUI } from './src/ui.js';
import { createAudio } from './src/audio.js';
import { createGame } from './src/play.js';
import { createEditor } from './src/edit.js';
const THREE = window.THREE;

let teardown = null;
let runSequence = 0;

function loadingProgress(progress, label) {
  const fill = document.getElementById('boot-fill');
  const percent = document.getElementById('boot-percent');
  const status = document.getElementById('boot-label');
  const n = Math.max(0, Math.min(100, Math.round(progress * 100)));
  if (fill) fill.style.width = n + '%';
  if (percent) percent.textContent = n + '%';
  if (status && label) status.textContent = label;
}

function paint() { return new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))); }
function delay(ms) { return new Promise((resolve) => setTimeout(resolve, ms)); }

function fit(container) {
  const s = Math.min(window.innerWidth / 720, window.innerHeight / 1280);
  container.style.transform = `translate(-50%,-50%) scale(${s})`;
}

async function run(mode) {
  const token = ++runSequence;
  const bootStart = performance.now();
  const boot = document.getElementById('boot-screen');
  if (boot) { boot.style.display = 'grid'; boot.classList.remove('exit'); }
  loadingProgress(0.04, mode === 'edit' ? 'Preparing the ice workshop…' : 'Preparing the snowy island…');
  await paint();
  if (token !== runSequence) return;
  if (teardown) teardown();
  const config = window.gameConfig || {};
  const lib = window.lib;
  loadingProgress(0.16, 'Laying out forts & bridges…');
  await paint();
  if (token !== runSequence) return;
  lib.showGameParameters?.({
    name: 'Frosty Heist',
    params: {
      'Round Length (s)': { key: 'roundSeconds', type: 'slider', min: 60, max: 360, step: 30 },
      'Bot Skill': { key: 'botSkill', type: 'dropdown', options: [{ label: 'Easy', value: 'easy' }, { label: 'Normal', value: 'normal' }, { label: 'Hard', value: 'hard' }] },
      'Guard Speed': { key: 'guardSpeed', type: 'slider', min: 0.6, max: 1.5, step: 0.05 },
      'Eggs Per Nest': { key: 'eggsPerNest', type: 'slider', min: 1, max: 8, step: 1 },
      'Starting Coins': { key: 'startingCoins', type: 'slider', min: 0, max: 300, step: 10 },
      'Starting Snowballs': { key: 'startingSnowballs', type: 'slider', min: 0, max: 10, step: 1 },
      'Reduce Camera Shake': { key: 'reduceCameraShake', type: 'checkbox' },
      'Haptics': { key: 'hapticsEnabled', type: 'checkbox' },
    },
  });

  const container = document.createElement('div');
  container.id = 'game';
  container.style.cssText = 'position:fixed;left:50%;top:50%;width:720px;height:1280px;overflow:hidden;touch-action:none;transform-origin:50% 50%;';
  document.body.appendChild(container);
  fit(container);
  const onResize = () => fit(container);
  window.addEventListener('resize', onResize);

  const renderer = createRenderer(container);
  renderer.domElement.style.cssText = 'position:absolute;inset:0;width:720px;height:1280px;display:block';
  loadingProgress(0.34, 'Polishing the ice stage…');
  await paint();
  if (token !== runSequence) return;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(48, 720 / 1280, 0.5, 400);
  const decor = Array.isArray(config.decor) && config.decor.length ? config.decor.map((d) => ({ ...d })) : defaultDecor();
  const world = buildWorld(scene, decor, { editable: mode === 'edit' });
  loadingProgress(0.67, 'Waking the aurora & snowfall…');
  await paint();
  if (token !== runSequence) return;

  let game = null, editor = null;
  if (mode === 'edit') {
    scene.fog = null;
    editor = createEditor({ camera, world, container, config });
  } else {
    const ui = createUI(container);
    const audio = createAudio(lib);
    game = createGame({ scene, camera, world, ui, audio, lib, config, container });
  }

  loadingProgress(0.88, mode === 'edit' ? 'Placing the props…' : 'Summoning guards & eggs…');
  await paint();
  if (token !== runSequence) return;

  const camPos = new THREE.Vector3(0, 60, 70);
  const look = new THREE.Vector3();
  const fPos = new THREE.Vector3(), fLook = new THREE.Vector3(), followPos = new THREE.Vector3();
  const focus = { x: 0, z: 0 };
  const FIXED_STEP = 1 / 60;
  let accumulator = 0;
  let last = performance.now(), t = 0, raf = 0;
  function frame(now) {
    raf = requestAnimationFrame(frame);
    const dt = Math.max(0, Math.min(0.11, (now - last) / 1000));
    last = now; t += dt;
    focus.x = 0; focus.z = 0;
    if (game) {
      // 60 Hz fixed simulation, at most two catch-up ticks per rendered frame (avoids a spiral of death).
      accumulator = Math.min(FIXED_STEP * 2, accumulator + dt);
      while (accumulator >= FIXED_STEP) { game.step(FIXED_STEP); accumulator -= FIXED_STEP; }
      const f = game.focus();
      const it = game.intro;
      if (f && it != null) {
        // opening pan: Crystal Aurora Fountain close-up, then glide down into the home base
        const k = introBlend(it, 2, 0.3);
        const sw = 0.35 - it * 0.18;
        fPos.set(Math.sin(sw) * 22, 17, Math.cos(sw) * 22);
        fLook.set(0, 3.5, 0);
        followPos.set(f.x, 30, f.z + 23);
        camPos.copy(fPos).lerp(followPos, k);
        camPos.y += Math.sin(k * Math.PI) * 10;
        fPos.set(f.x, 0, f.z - 3);
        look.copy(fLook).lerp(fPos, k);
        focus.x = look.x; focus.z = look.z;
      } else if (f) {
        focus.x = f.x; focus.z = f.z;
        followPos.set(f.x, 30, f.z + 23);
        camPos.lerp(followPos, Math.min(1, dt * 5));
        fLook.set(f.x, 0, f.z - 3);
        look.lerp(fLook, Math.min(1, dt * 6));
      } else {
        const a = t * 0.08;
        camPos.set(Math.sin(a) * 105, 78, Math.cos(a) * 105);
        look.set(0, -4, 0);
      }
      camera.position.copy(camPos);
      if (game) {
        const shake = game.cameraShake;
        camera.position.x += shake.x; camera.position.y += shake.y; camera.position.z += shake.z;
      }
      camera.lookAt(look);
    }
    world.update(dt, t, focus);
    renderer.render(scene, camera);
  }
  raf = requestAnimationFrame(frame);
  await paint();
  if (token !== runSequence) return;
  loadingProgress(0.94, 'Polishing the aurora egg…');
  await delay(Math.max(0, 1250 - (performance.now() - bootStart)));
  if (token !== runSequence) return;
  loadingProgress(1, 'Ready! Time to steal some eggs…');
  await paint();
  if (token !== runSequence) return;
  if (boot) {
    boot.classList.add('exit');
    await delay(500);
    if (token === runSequence) boot.style.display = 'none';
  }

  teardown = () => {
    cancelAnimationFrame(raf);
    window.removeEventListener('resize', onResize);
    renderer.dispose();
    container.remove();
  };
}

window.run = run;
