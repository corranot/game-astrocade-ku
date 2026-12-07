/**
 * Pin & Bloom: a pull-the-pin physics puzzle (genre: puzzle).
 * Loop: tap a gold pin ring, the pin slides out, water falls to the pot and the sprout blooms.
 * Lava burns the sprout; water and lava cancel each other as steam. Wrong order = try again.
 * Tutorial: a hand points at the first ring on level 1. Effects: steam puffs, bloom, 3 stars.
 * Sound: all made in code (WebAudio). Progress is saved; cleared levels go to the leaderboard.
 */
import { start } from './src/app.js';

function run(mode) { start(mode); }
window.run = run;
