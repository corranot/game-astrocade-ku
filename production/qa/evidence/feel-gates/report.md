# Feel gates: per-game results

Run 2026-12-03T16:03 UTC. Tools: `tools/feel-gates.js` (real CDP touch, 360x780, no game code touched). Standard: `.claude/rules/aaa-studio-standard.md`. Real-device FPS: NOT ASSESSED.

| Game | Joystick 1:1 | Perf (4x CPU) | Tap outside closes | FTUE + guidance |
|---|---|---|---|---|
| aurora-heist | FAIL (13/15/24 off, worst 47.1 deg) | FAIL (p50 11.3 / p95 19.5 ms, DPR 1) | NOT ASSESSED (0/0 panels ok) | FAIL (shown) |
| block-smash-crew | NOT ASSESSED (0/0/24 off, worst 0 deg) | PASS (p50 7.5 / p95 13.2 ms, DPR 0.6) | PASS (2/2 panels ok) | FAIL (skipWorks, guidanceAfter, neverRepeats) |
| dish-stack-frenzy | N/A (no joystick) | PASS (p50 6.8 / p95 11.3 ms, DPR 1.5) | PASS (8/8 panels ok) | PASS |
| frosty-heist | FAIL (23/23/24 off, worst 44.4 deg) | FAIL (p50 13.8 / p95 31.2 ms, DPR 1.5) | FAIL (0/1 panels ok) | FAIL (guidanceAfter) |
| holopop-card-shop | N/A (no joystick) | PASS (p50 3 / p95 5.1 ms, DPR 1) | NOT ASSESSED (0/0 panels ok) | PASS |
| jelly-bump-party | N/A (no joystick) | PASS (p50 4 / p95 6.9 ms, DPR 1.5) | FAIL (0/2 panels ok) | FAIL (shown) |
| kitty-winter-skate | FAIL (8/8/24 off, worst 157.1 deg) | PASS (p50 7.9 / p95 13.9 ms, DPR 1) | PASS (4/4 panels ok) | PASS |
| neko-zoomies | FAIL (13/17/24 off, worst 106 deg) | PASS (p50 6.2 / p95 15.9 ms, DPR 1.5) | NOT ASSESSED (0/0 panels ok) | FAIL (shown) |
| paws-and-chaos | FAIL (11/12/24 off, worst 51.8 deg) | PASS (p50 6.9 / p95 12.3 ms, DPR 1.5) | NOT ASSESSED (0/0 panels ok) | FAIL (skipWorks, guidanceAfter, neverRepeats) |
| reel-and-hatch | NOT ASSESSED (3/3/24 off, worst 134.1 deg) | FAIL (p50 21.1 / p95 40.3 ms, DPR 1) | NOT ASSESSED (0/0 panels ok) | FAIL (shown) |
| sunset-carnival | NOT ASSESSED (0/0/24 off, worst 0 deg) | PASS (p50 8 / p95 13.7 ms, DPR 1.2) | FAIL (0/2 panels ok) | PASS |
| winter-toy-box | FAIL (6/7/24 off, worst 92.1 deg) | FAIL (p50 18.4 / p95 34.3 ms, DPR 1.5) | PASS (6/6 panels ok) | FAIL (shown) |

## Metadata (`tools/metadata-check.js`, live profile API)

| Game | Verdict | Findings |
|---|---|---|
| HoloPop Card Shop Studio | PASS | NOT ASSESSED: a private draft description is not exposed (list_versions gives save notes only) |
| Sunset Carnival: Theme Park Revival | PASS | NOT ASSESSED: a private draft description is not exposed (list_versions gives save notes only) |
| Dish Stack Frenzy: Cozy Kitchen | PASS | NOT ASSESSED: a private draft description is not exposed (list_versions gives save notes only) |
| Kitty Winter Skate: 3D Snow Park | PASS | NOT ASSESSED: a private draft description is not exposed (list_versions gives save notes only) |
| Fix It Doodle: Pet Rescue | WARN | [SEEN theme-taxonomy toys def.; effect INFERRED] mixed signal: described as a no-fail toy but has a leaderboard (a leaderboard rules out Toys) |
| NEKO ZOOMIES: The Great Toyroom Caper | PASS |  |
| Paws & Chaos: Sunbeam Kingdom | WARN | [SEEN theme-taxonomy toys def.; effect INFERRED] mixed signal: described as a no-fail toy but has a leaderboard (a leaderboard rules out Toys) |
| Block Smash Crew: Smash & Destroy Buildings | PASS |  |
| Jelly Bump Party: 1-4 Player Sumo | PASS | NOT ASSESSED: a private draft description is not exposed (list_versions gives save notes only) |
| Ice Cream Roll Art: DIY ASMR Maker | PASS |  |
| Soap Carving: Satisfying ASMR | PASS |  |
| Draw It Alive: Draw the Missing Part | PASS |  |
| Pin & Bloom: Water Puzzle | PASS |  |
| Rub It Away | PASS |  |
| Winter Toy-Box: Snowball Arena | PASS |  |
| Aurora Heist: Egg Snatcher | PASS |  |
| Frosty Heist | PASS |  |
| Reel & Hatch | PASS |  |

## Reading notes (reviewed by hand, 3 Dec 2026)

- Dish Stack Frenzy, HoloPop and Sunset Carnival were re-run at 16:10 UTC on main after PR 590 (Dish AAA UI pass) and
  the Sunset/HoloPop rounds merged. Dish now passes tap-outside 8/8 (its first FAIL was the code before PR 590). Sunset
  Menu still stays open on an outside tap.
- FTUE "FAIL (shown)" means no DOM spotlight tutorial was found for a new player. Reel & Hatch shows a coach bubble
  ("RUN!", "TO THE PIER") but no spotlight dim and no Skip; Neko, Aurora, Winter Toy-Box and Jelly show none in the DOM.
  A tutorial drawn only on the canvas is checked by the touch audit.
- Sunset Carnival joystick: one run read 3 back-diagonals off at the spawn spot with all 8 after-turn angles within
  1 deg, the next read NOT ASSESSED (blocked). Spawn sits near walls; needs a plan `afterStart` to open ground.
- Kitty Winter Skate joystick: steer-and-carve (the chase camera turns the skater), so the stick is not screen 1:1.
- Block Smash Crew and Reel & Hatch joystick NOT ASSESSED: blocked at too many angles from the start spot.
- The panel gate sees DOM panels only; "NOT ASSESSED (0/0)" games draw panels on the canvas or have none.
- Perf FAILs are main-thread time at 4x CPU on software GL (a proxy). Winter Toy-Box, Aurora Heist and Frosty Heist
  have no adaptive-quality tier switch. Real-device FPS: NOT ASSESSED.
