# Sunset Carnival: Theme Park Revival

Genre: 3D first-person restoration and theme park tycoon. A grand seaside carnival sits silent under a golden sunset.
Vacuum the junk off the midway, power-wash the stone plaza, weld the broken rides, spray fresh paint on the coaster,
Ferris wheel, carousel and entrance arch, pull the giant power switch and watch the whole park light up in a wave.
Test-ride the coaster in first person, cut the opening ribbon, then run your park as guests pour in.

## How to play
- Phone and tablet: drag on one side to walk and on the other to look. Tap or hold the big action button: GRAB, SPRAY,
  WELD, PAINT, POWER, BOARD, CUT, PLACE, CHEER. Every button has a short label.
- Desktop: WASD or arrow keys to walk, drag the mouse to look, Space, E or Enter for the action button.

After the grand opening, guests buy tickets, ride the coaster and the Ferris wheel and buy snacks. Spend your cash on
three upgrades and ten decorations (placed from a raised camera), switch between sunset and a firework night, take
Polaroid photos to share, open the Daily Vault for a 7-day streak and a 2x Golden Rush, finish 3 daily tasks, and race
the weekly Speedrun ranking on a fresh park while your own park stays safe. Progress saves automatically. Supports 8
languages (English, Indonesian, Arabic, Spanish, French, Vietnamese, Hindi, Bengali).

## Code
- `index.html` — page layout, HUD styling and the Three.js r187 import.
- `boot.js` — imported first by `game.js`: a touch on a button whose lift never arrives still presses it, once.
- `game.js` — main loop, stages, rides, tycoon, menus, tutorial spotlight, camera and save.
- `world.js`, `coasterTrack.js`, `ferrisWheel.js`, `carousel.js`, `stalls.js`, `props.js` — the park and its rides.
- `ambientAnim.js`, `nightFireworks.js`, `visitors.js`, `decorations.js` — living details, lights, fireworks, guests, decor.
- `toolRig.js`, `audio.js`, `postFX.js`, `photoReveal.js`, `hud.js`, `input.js` — tools and effects, sound, glow,
  photos, HUD and touch controls.
- `proceduralPBR.js`, `staticMerge.js`, `dirtGrid.js`, `dirtSurface.js` — textures, mesh merging and the clean/paint masks.
- `progression.js`, `economy.js`, `retention.js`, `speedrun.js`, `parks.js`, `coasterRide.js`, `playerMotion.js`,
  `performance.js`, `i18n.js` — rules, economy, daily rewards, ranking, saves, ride physics, movement, quality, strings.
- `game_config.json` — tuning parameters (walk speed, washer power and radius, repair hold, bloom), live in the
  settings panel.
- `asset_map.json` — `bgm_sunset_carnival`, the golden-hour carnival music loop. `audio.js` fetches it after the first
  frame and plays it as one gapless loop at its recorded tempo and pitch: soft while the park is derelict, fuller once
  the power is on, dipping briefly under fanfares. Without the file the game simply has no music.
