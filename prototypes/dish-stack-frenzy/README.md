# Wobbly Dish Tower 3D: Kitchen

Genre: cozy 3D stacking puzzle. Unload a sunlit dishwasher: tap matching plates, bowls and mugs into one wobbly stack,
then swipe it up (or tap a glowing cabinet, or SHELF IT!) to put it away before your trips run out. Taller stacks score
much more, but stack too high and it spills.

## How to play
- Phone and tablet: tap a dish in the rack to add it to the stack. Swipe up, tap a glowing cabinet or tap SHELF IT! to
  put the stack away. Tap Upper Tray to reach the top rack, and Drop to empty a stack you don't want.
- Desktop: tap or click dishes, Space or Enter to shelve, Tab for the upper tray, R to drop, F for Sparkle Fever.

Fill the Sparkle meter for Fever (stacks never spill), find golden dishes, clear every rack for a bonus, and unlock
4 kitchens. Spend coins on 5 upgrades and 12 dish sets, open the Daily Rinse Vault every day for a streak reward and a
2x Golden Rinse, finish daily bounties and climb the weekly ranking. Progress saves automatically. Supports 8 languages
(English, Arabic, Spanish, French, Vietnamese, Hindi, Bengali, Indonesian).

## Code
- `index.html` — page layout, HUD styling and the Three.js r187 import.
- `game.js` — main loop, touch and keyboard controls, camera, HUD, tutorial spotlight, menus and save.
- `dsf-boot.js` — mobile lost-lift tap shim imported before game input binds.
- `dsf-*.js` — config, stacking rules, progress and economy, strings, 3D kitchen, effects, sound and save bridge.
- `game_config.json` — tuning parameters.
