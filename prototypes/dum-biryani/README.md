# Dum Biryani: Cooking Simulator

Portrait-first 3D biryani cooking game: fry birista, cook masala, layer rice, seal the handi, manage dum heat, open the lid and taste. Eight regional dishes (Sindhi and Malabar added in December 2026), five cooking stages, star ratings, combos, wishes, upgrades, daily special/streak, a leaderboard and eight UI languages.

## Project layout
- `index.html` — fixed 405×720 stage, UI markup and visual styles; loads only `game.js`.
- `game.js` — `window.run(mode)` entry; starts the dynamic three.js import only after the host chooses Play/Edit; creator Settings panel; safe config initialization only in Edit mode.
- `src/kitchen.js` — original full game scene, controls, HUD, scoring, progression, audio, save and leaderboard; injected with three.js and delegates haptics/feel to `src/feel.js`.
- `src/recipes.js` — data-only recipe parameters plus validation; new dishes are appended only, because saves store the unlocked count. The recipes share the same five-step core loop; timing, palette and Kolkata potatoes differ. Don't describe them as six unique mechanics until human testing supports it.
- `src/tuning.js` — pure game-setting validation, coin scaling, Rush bonus and haptic mapping.
- `src/feel.js` — runtime shell over `window.lib`: haptics (with a player toggle), hold rumble, Rush display, and screen flashes.
- `src/signature-garnish.js` — eight pooled, instanced garnish looks shown at the reveal; one shared mesh/material pool, no added gameplay rules.
- `src/share-card.js` — on-demand 720×1080 share image from the current WebGL view, with a procedural fallback, dish name and star rating; used with built-in `lib.share` only after tasting.
- `src/performance.js` — pure particle-first quality tiers used by the existing adaptive renderer.
- `src/layout-logic.js` — pure layout coordinate bounds and serialized config write helpers.
- `src/layout-editor.js` — Edit-mode HUD group selector, drag/arrows, stage-bound clamping and immediate `gameConfig.editor.layout` updates.
- `game_config.json` — creator tuning, HUD layout seed and leaderboard declaration.
- `DESIGN_META_PROMPT.md` — explicit project brief, constraints and acceptance criteria.
- `IMPLEMENTATION_LOG.md` — phased execution, validation evidence and remaining risks.
- `PLAYTEST_CHECKLIST.md` — moderated first-session/balance plan. Human testing remains outstanding.
- `tests/*.test.mjs` — run pure-logic tests with `for f in tests/*.test.mjs; do node "$f"; done`. Covers tuning, haptics, Rush, recipes, garnish identity, layout and particle quality.

## Creator tuning (`gameConfig.tuning`)
- `coinMultiplier` 0.25–5; `timingForgiveness` 0.5–2; `dailyStreakBonus` 0–200.
- `chefRush`; `rushFastSeconds` 20–120; `rushSlowSeconds` 60–300 (normalized to at least 20s after the fast target); `rushMaxCoins` 0–200.
- `unlockAllDishes` is a creator/testing switch.

Chef Rush requires at least two stars and a non-failed plate. Three stars can earn full bonus; two stars earn half. The default 60s/150s/80-coin values are **not human-playtest validated**. Player preferences (including haptics, sound and camera comfort) are saved separately as user game state. Existing game timing, scoring, Rush rules, leaderboard and save fields are preserved; visual garnish is added only for the lid-open reveal.

## Edit mode
Gameplay and physical feedback are disabled. The HUD layout panel allows selection/dragging (or accessible arrow-button nudging) of named UI groups. Offsets are clamped inside the 405×720 stage and written immediately to `window.gameConfig.editor.layout`; Play mode reads but never creates or edits this layout config. The Astrocade Settings panel retains the gameplay tuning controls.

## Thumbnail
Preserve the creator-supplied GIF exactly as requested; no cover edits were made in this pass.
