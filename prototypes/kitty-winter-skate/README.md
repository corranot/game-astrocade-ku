# Snow Skate Park 3D: Flip & Grind

Genre: 3D open-world skateboarding. Ride your skateboard through a snowy 3D skate park in a cat-ear helmet: drop in from a frosty
rooftop, pop kickflips over candy-cane rails, chain grinds and manuals into huge combos, and unlock the Ice Crane and the
Sky Mega-Ramp.

## How to play
- Phone and tablet: drag in the lower-left corner to skate (the camera rides behind you), swipe anywhere else to look
  around, tap JUMP to ollie and tap it again in the air for a trick. Tap GRIND
  near a rail to grind, or on flat snow for a manual; hold it in the air for a Cat Grab. BOOST fills from tricks.
- Desktop: WASD or arrow keys to skate, drag the mouse to look around, Space to jump and trick, E or Shift to grind, F to boost.

Combos bank automatically when you roll away clean. Spell M-E-O-W, find 5 snow bags, beat the gate time trial, deliver
hot cocoa, and clear 16 quests and challenges. Buy 18 hats, jackets and decks with perks, open the Frost Vault every day
for a streak reward and a 2x Frenzy, and climb the weekly trick ranking. Progress saves automatically. Supports 8
languages (English, Arabic, Spanish, French, Vietnamese, Hindi, Bengali, Indonesian).

## Code
- `index.html` — page layout, HUD styling and the Three.js r187 import.
- `game.js` — main loop, touch and keyboard controls, camera, HUD, tutorial spotlight, menus and save.
- `kws-boot.js` — mobile lost-lift tap shim imported before game input binds.
- `kws-*.js` — config, physics and tricks, quests and economy, strings, 3D park, skater, effects, sound and save bridge.
- `chibi.js` — the skater's character rig.
- `game_config.json` — tuning parameters.
