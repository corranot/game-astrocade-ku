/**
 * HoloPop Card Shop — a cozy first-person card shop sim.
 *
 * Loop: rip foil packs (swipe the tear line) → flip 4 cards → put favourites on 3 showcase
 * stands (tips) → sell spare duplicates to quirky customers with 3 haggle icons (✔ / ⬆ / ⇄)
 * → rub cards on the Polish Bench with starflakes to evolve them through 6 visual tiers
 * (Matte → Frame Break → 3D Depth → Alive FX → Rainbow Foil → Mythic Gold) → level up the
 * shop to unlock 5 card series. Extras: 35-second Mini-Clash duels, an overnight Prism Box,
 * a cumulative 7-day VIP festival, album chests and a Collector Power leaderboard.
 */
import { start } from './src/app.js';

function run(mode) {
  start(mode === 'edit' ? 'edit' : 'play');
}

// The platform boots the game by calling window.run(mode); publishing bundles
// game.js into an IIFE, so run must be assigned to window explicitly.
window.run = run;
