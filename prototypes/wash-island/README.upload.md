# Wash Island

Genre: 3D island restoration and pet-rescue simulation game. Blast thick mud off a forgotten 3D coastal park, rescue
shivering pets, and rebuild sunny attractions into a bright island sanctuary.

## How to play
- Phone and tablet: drag anywhere to move your caretaker and auto-spray mud in front of you, or tap where you want to
  walk. Walk onto golden pads to rebuild attractions, tap Upgrades to power up your hydro-blaster, and tap Surge when
  charged for a rainbow foam burst.
- Desktop: WASD or arrow keys to move, Space for Foam Surge, click buttons to upgrade or view rescued pets.

Rescued pets play happily around the attractions you restore. Progress, upgrades, daily streak rewards, and your weekly
Shine leaderboard score are saved automatically. Supports 7 languages (English, Arabic, Spanish, Vietnamese, Hindi,
Bengali, Indonesian) with a manual language toggle.

## Code
- `index.html` — page layout, HUD styling, and Three.js r187 import.
- `game.js` — main game loop, input controls, HUD, tutorial spotlight, and adaptive quality.
- `wi-*.js` — config, localization strings, core progression logic, 3D island world, character rig, pooled VFX,
  procedural Web Audio, and save/leaderboard bridge.
- `game_config.json` — gameplay tuning parameters.
