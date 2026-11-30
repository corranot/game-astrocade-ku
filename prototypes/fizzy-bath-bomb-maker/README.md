# Fizzy Bath Bomb Maker: DIY ASMR

A cozy portrait canvas game: pour powder, add color, stir, press, decorate, then drop the bath bomb in the bath and reveal a surprise toy. There is no fail state in the main collection loop.

## Upgrade meta-prompt

> Make every craft step a small skill that is easy to understand and satisfying to improve, without adding a fail state. Make the toy reveal build anticipation. Give coins a lasting purpose, customers reactions and players reasons to return. Add an optional short time challenge, and an Editor that lets creators preview every stage and adjust the composition. Keep interface elements in fixed lanes, support touch, never let the game run in Edit mode, split the pure rules and static game content away from rendering, and keep those modules covered by small tests.

## Delivered features

- **Skill crafting (from bomb 2):** stopping the pour on the gold line; using distinct colors; smooth stirring; timing presses as the ring closes; spreading toppings around the bomb. Steps award 1–3 stars and the whole bomb gets an average grade. The grade improves rare-toy luck, pays a customer tip and changes the customer's reaction. The guided first bomb remains forgiving.
- **Reveal anticipation:** the toy is pre-rolled when the bomb splashes; the fizz glow hints at rarity and builds more vibration for rarer toys.
- **ASMR:** slight one-shot pitch variation plus haptic rumble on pour and stir.
- **Long-term coins:** four persistent spa decorations are sold in their own tab; each pays coins on every completed bomb.
- **Daily and VIP rewards:** the first bomb of a new day pays a streak bonus (up to seven days); every Nth customer is a VIP with doubled order and tip rewards.
- **Optional Rush Hour:** opened from the fifth book tab (⏱️). Race the clock, earn sprint points for completed bombs, and see a local best score. It pauses while viewing a prize or book; sprint points do not enter the global collection leaderboard (the regular bomb rewards still do).
- **Functional Edit mode:** a static visual editor (no gameplay input or physics) previews each of the six crafting steps. Drag the scene to reposition it within safe bounds; use − / + to scale and Reset to restore defaults. Every adjustment writes serializable values to `window.gameConfig.editorLayout`, so the creator can save them. Changes are clamped to prevent overlap with HUD, customer and control lanes.
- **Share and first-bomb guide:** the toy reveal has a one-tap Share button (title and text only); the guided first bomb spotlights each real object and has a Skip button that is saved.
- **Leaderboard:** score is unbounded lifetime coins earned + 25 per collected toy.

## Code layout

- `index.html`: mobile canvas entry point; imports `game.js` as a module.
- `game.js`: rendering, pointer input, audio, state flow, Astrocade integration and Editor shell.
- `logic.js`: pure game rules (craft stars, grades, daily streak, tips, VIPs, decor income, spa score).
- `game-data.js`: static colors, item catalogs, asset IDs and rendering palettes.
- `tests/logic.test.mjs`: focused rules tests.
- `tests/game-data.test.mjs`: static content and config sanity tests.
- `game_config.json`: creator-editable values and localized strings (7 languages), plus `editorLayout` and leaderboard declaration.
- `asset_map.json`: art and audio assets; missing art/sounds have fallbacks.

## Verification

Run `node tests/logic.test.mjs && node tests/game-data.test.mjs`. Both tests use only built-in Node APIs. The composed mobile build was also smoke-tested in Play and Edit; touch drag/scale persists Editor layout, a full bomb completed with a non-default scene transform, and Rush Hour was started, timed out, replayed/returned from with no browser or harness errors.
