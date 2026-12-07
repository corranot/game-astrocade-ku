// Blueprint Builder — module entry.
// Snap 3D house pieces onto the glowing blueprint (bottom parts first), chain combos and perfect drops,
// hatch buddy pets from eggs, upgrade in the Workshop, and grow your own town house by house.
// src/bbx.js publishes the pure logic (tuning, town) as window.BBX; src/main.js is the game shell and defines run().
import './src/bbx.js';
import './src/main.js';

const run = window.run;
window.run = run;
