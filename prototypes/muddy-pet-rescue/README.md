<!-- PROTOTYPE - NOT FOR PRODUCTION -->
# Muddy Pet Rescue (build notes)

A cozy one-finger pet rescue for Astrocade: free a muddy stray, rub off the mud, rinse, fluff, pick a look,
and watch it jump into its new family's hug. Plan: `plan.md`. Storyboard and full GDD: `gdd.md`.

## Status
- M1 (core feel) built: pets 1-2 (Biscuit in a box, Mochi behind a car), steps free, mud, rinse, fluff,
  look, adopt; before/after card with share; place progress bar; spotlight tutorial; settings and album
  panels; 8 languages (Arabic right to left); versioned save.
- Next: M2 (all 10 steps, places 1-2, golden pets, gift), M3 (40 pets, Happy Town), M4 polish and QA.

## Files
- `index.html`, `game.js`: entry; `game.js` registers the creator settings and starts `modules/play.js`.
- `modules/`: `play.js` (flow, camera, HUD, tutorial, render), `pet.js` (pet picture, mud and film layers,
  reactions), `rig.js` (2D skinned mesh rig), `pets.js` (roster, rigs, families, looks), `family.js`,
  `steps.js` (step machine), `rub.js` (coverage grid), `fx.js` (pooled particles), `audio.js`, `save.js`,
  `strings.js`, `draw.js` (UI kit), `assets.js`, `config.js` (every tuning value), `util.js`.
- `art/`: local copies of the CDN assets for tests only. Never uploaded; the game loads assets only through
  `lib.getAsset`.
- `tests/core.test.mjs`: unit tests (`node --test prototypes/muddy-pet-rescue/tests/*.test.mjs`).

## Run locally
Serve the folder, stub `window.lib` (getAsset mapping ids to `art/<id>.<ext>`), then call `window.run('play')`.
`tools/astrocade-bundle-test.js prototypes/muddy-pet-rescue` runs it as the feed does.
