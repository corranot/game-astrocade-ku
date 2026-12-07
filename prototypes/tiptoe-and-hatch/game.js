// Tiptoe & Hatch: Jungle Escape - code entry.
// The whole game lives in src/: main.js (3D shell: world, guardian AI, input, HUD, audio, save) built on the pure
// modules i18n.js (strings), data.js (species/economy tables), util.js (math/format) and haptics.js (vibration map).
import { run } from './src/main.js';

window.run = run;
