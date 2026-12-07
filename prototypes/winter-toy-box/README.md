# Winter Toy-Box: Snowball Arena

A mobile-first 3D snowball-rolling arcade game on a floating four-zone winter diorama. Follow the animated arrows to gather snow, grow a boulder, then bank at Home for gold. Ten colorful AI rivals start on even coin footing, then collect snow, bank coins, brawl, and drop collectible spoils when bowled off the island.

## Progression and play
- Brief first-session tips point players toward the first snow pickup and then Home when their snowball reaches 5m. After each bank, the status chip names the cheapest next upgrade and its exact gold price. Move with the bottom-left floating joystick on touch or WASD/arrow keys on keyboard. Swipe elsewhere on the game view to orbit the camera; taps recenter it behind the player. Space = Boost Dash, F = Frost Blast.
- Rivals pick smart, less-contested routes, dodge a fast oversized player, race for avalanche prizes, and bank tactically based on their cargo, home distance, and the coin race. Use Frost Blast to freeze rivals in ice for 2.5 seconds; use a larger snowball to sumo-launch smaller rivals.
- Bank snow at Home, then stand on its three icon pads to buy Magnet Radius, Growth & Speed, and Rebirth Prestige upgrades automatically. Your highest base-gold haul from one bank is saved and submitted to the global leaderboard; multipliers do not inflate this skill score.
- The refreshed HUD groups snowball growth and gold, keeps the nearby coin-race rivals visible, and opens a two-tab skins/pets collection. Six snowball finishes and three hatchable companion pets persist with upgrades and coins via Astrocade user state. Owned pets add coin earnings; Mythic Aurora leaves star particles.
- An Avalanche Frenzy begins every 90 seconds for 30 seconds: golden snowballs rain on Aurora Summit and lure every rival into the scrum.
- Edit mode: drag the Home Base, Aurora Tree, Ice Lake, Canyon Bridge, and Summit. Their coordinates save to `gameConfig.layout`.

## Performance notes
- The arena caps renderer pixel ratio at 1.5 and renders at up to 60 FPS with capped frame deltas.
- A CSS-drawn aurora snow-globe splash, ambient snowflakes, an orbiting aurora tree, shimmering lake ice, staged HUD entrances, ability glows, collection-card reveals, and animated counter feedback keep the world and interface lively; UI motion respects reduced-motion preferences.
- Snow pickups, the environment's trees, canes, bridge fencing, cliff facets, floating clouds, coins, and avalanche rewards use `InstancedMesh` batches.
- Snow trails, shatter debris, frost blasts, coin visuals, and rival freeze shells are preallocated; effect particles are distance/frustum culled and HUD counters/race ranks are throttled.

## Structure
- `game.js` — Three.js scene, UI, player/rival AI, progression, abilities, editor, pooled effects, instanced environment, and Astrocade integration.
- `src/winter-logic.mjs` — pure terrain, movement, growth, banking, combat, upgrade-cost, best-bank, and race-ranking rules.
- `tests/winter-logic.test.mjs` — Node unit tests for core rules.
- `docs/UPGRADE_META_PROMPT.md` — the explicit upgrade brief and acceptance checklist.
- `game_config.json` — creator settings, saved layout defaults, and the descending global best-bank leaderboard declaration.
- `asset_map.json` — no external art assets; scenery, characters, pets, and effects are procedural.

Three.js loads from its public CDN at runtime. Run core tests with `node --test tests/winter-logic.test.mjs`.
