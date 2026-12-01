# Upgrade execution log

## Phase 1 — audit
- Captured the existing title and in-cooking screens in the mobile harness. The warm procedural 3D kitchen and hierarchy are already strong; kept that art direction and the game title.
- Audited recipe data: six rows currently share the same five-stage loop. They vary onion targets, success windows, procedural color, and the Kolkata potato garnish. The perfect window tightens progressively (1.00 → 0.64). Extracted these values to `src/recipes.js` and added structural/progression tests without pretending the dishes have six separate mechanics.
- Existing first-run contextual prompts, audio/music controls, calm-camera, lite graphics, progression, save and leaderboard already existed. Avoided duplicating tutorial copy or adding retention pressure.

## Phase 2 — first-dish clarity
- Preserved the contextual cooking tips and stage/progress UI, then checked title → start → first cooking step in the mobile browser harness. The initial game instruction and Lift control remain visible and distinct.
- Added `PLAYTEST_CHECKLIST.md` with uncoached tasks and observations. No human players were available, so actual comprehension, drop-off and retry behavior are not claimed as tested.

## Phase 3 — recipe identity and mastery
- Separated recipe parameters into a data-only ES module and tested six unique IDs, valid colors/targets and the ordered tightening of timing windows.
- Did not invent cultural facts or extra per-recipe mechanics. Human testing and cultural review should guide the next content pass; current recipes use one shared cooking loop.

## Phase 4 — fair Rush and tactile options
- Labeled the timer in all seven game languages; the chip is hidden outside an active run.
- Added safe creator controls for Chef Rush on/off, full-bonus time, fade-out time and max coins. Enforced a minimum gap between target times. The speed bonus still requires a non-failed 2–3-star plate.
- Added a player-facing vibration toggle (localized) and ensure Edit mode / disabling vibration stops rumble. Existing sound, calm-camera and lite-graphics preferences remain.
- Default Rush values (60s / 150s / 80 coins) remain placeholders until measured with human players.

## Phase 5 — mobile and visual polish
- Increased small menu/settings touch areas, made the settings sheet scroll when content exceeds the viewport, and retained the existing 3D, high-contrast cream-and-brass visual system.
- Browser preview confirmed the cooking HUD, title hierarchy and Rush chip. Tested the outer game iframe scaling at a 390×844 host viewport. No physical handset, low-end device or long-play performance run was available.

## Phase 6 — creator Edit mode
- Added an Edit-only HUD layout tool with named groups, drag selection and large directional nudge/reset controls. Offsets are finite, rounded and clamped to stage bounds, and each edit immediately updates serializable `gameConfig.editor.layout`.
- Changed startup so `run(mode)` sets Edit/Play state before three.js and warm-up. Edit-mode taps do not start cooking or emit haptics. Play mode applies saved offsets read-only; an automated check confirmed the game config remains unchanged in Play mode.

## Phase 7 — validation
- All `tests/*.test.mjs` pass: haptic gating, tuning, Chef Rush, recipe progression and layout config/clamping.
- Production page composed and launched in Play and Edit mode. Harness reported `ready: true`, `done: true`, and no game errors/logs. Browser page/console error lists were empty in both modes.
- Mobile-touch test: Edit-mode tap did not start cooking; moving the selected recipe layout via touch-operated nudge wrote the expected config; switching Edit→Play removed the editor and kept the layout. Play-mode settings exposed vibration, the first onion step started, and the Creator config did not change.
- Thumbnail checked and unchanged: `https://d2oir5eh8rty2e.cloudfront.net/assets/images/c7a98e1de4064439b44e0e934316db05.gif`.
- Remaining: real-player usability, fairness/retention, cultural review, real-phone haptics, sustained low-end performance and full six-dish completion still require human/device testing. A no-errors harness check is not a proof of zero bugs.

## Shareable food reveal and visual flavor pass
- Kept all six recipe names, all five cooking stages/controls, game timing/scoring/Rush/rewards/leaderboard and existing save keys unchanged.
- Added `src/signature-garnish.js`: six distinct pooled/instanced visual signatures (saffron strands, mint, golden potatoes, cashew pieces, rose petals, egg rounds). They appear only at lid-open reveal and remain for the result/share shot; they have no gameplay effect.
- Added `src/share-card.js`: creates a 720×1080 card from a fresh live WebGL render, with fallback food illustration, localized dish name and stars. A thumb-sized localized Share button appears only on results and calls the platform's built-in `lib.share`; the result remains available after the share sheet closes.
- Added warm spice-cloud burst, onion hot-oil sparkles, a brighter reveal glow/steam burst, brief steam leaks while sealing, plus a procedural daylight window and slowly swaying dried-spice bunches. Existing sizzling/glug/dough/steam/mmm sound synthesis and music are retained, respecting sound preferences. No new network assets/requests.
- Adaptive quality now sheds pooled transient particles in three tiers before reducing render resolution; garnish uses one InstancedMesh, particles remain pooled. Added unit coverage for the quality policy.
- Verified: unit suite, production build, browser Play-mode boot/first-step touch, live share-card creation at 720×1080 and built-in `lib.share` acceptance of a canvas image; no page/console/harness errors. Share card contains a procedural fallback if the live canvas buffer is unavailable.
- Not verified: completing a full dish and tapping the result-screen Share button end-to-end, physical-device share sheet, sub-60-second first-lid time for a new player, all Arabic/Hindi/Bengali text on-device, real 60 FPS on mid-range hardware. These require human/device testing; no cooking timings or rules were altered to force the target.
