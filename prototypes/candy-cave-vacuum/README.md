# Candy Mine Vacuum: Candy Collector

A colorful, portrait 3D casual arcade game: steer Kubo's vacuum, collect sweets, unload them at the factory, and upgrade through ten themed candy lands. Existing systems include a visual first-time guide, world-specific decoration and unlock celebrations, combo streaks, Golden Hour, mini missions, upgrades, power-ups, candy rain, treasure, stickers/garage, daily gifts, saved progress, and a global leaderboard.

## Code map
- `index.html`: 405×720 portrait stage (scaled by the host), art/UI markup, CSS, icon and Three.js geometry helpers, plus the import map. The creator's hosted thumbnail is not stored or modified here.
- `game.js`: Astrocade entry/queue; waits for shared Three helpers, loads the runtime modules, and keeps early `run(mode)` calls safe.
- `src/game-runtime.js`: Three.js scene, game systems, input, UI, save bridge and frame loop. Kept together for now because the worker/render/runtime have tight dependencies; the stage-1 extraction deliberately avoids a risky full-engine rewrite.
- `src/pro-logic.js`: DOM-free combo, Golden Hour, event multiplier, daily-sweet, rank, mission and preference rules.
- `tests/pro.test.mjs`, `tests/entry.test.mjs`, `tests/save-migration.test.mjs`: pure-rule, workspace-entry, and legacy-save migration tests.
- `UPGRADE_META_PROMPT.md`: explicit staged upgrade brief and acceptance criteria.

## Recent polish
- Price labels stay below the fixed top HUD and out of the thumb-control band, and yield the combo's right-side lane while a chain is active. Golden Hour uses one persistent countdown chip, not a duplicate toast.
- New players with no saved profile auto-enter play as soon as the world is ready; existing profiles keep the title/start flow. The additive `firstLaunchSeen` field only prevents replaying that first-run start.
- A compact Sweet of the Day chip identifies today's candy by color and tracks up to ten doubled pickups. `sweetDay`, `sweetType`, and `sweetCount` are additive UTC-day save fields; old saves get safe defaults. The bonus participates inside the existing ×20 event cap.
- New-land celebrations include a one-tap **Share** button. It builds a 720×1080 card from the current local 3D scene, adds the localized land name and `n/10`, and sends the canvas to `lib.share`; no image service or runtime network request is added.
- Vacuuming adds a directional vortex, pooled spinning/stretching candy flights, visible instanced tank candy, combo trails, sugar snowfall, swaying instanced lollipop trees, and bouncing instanced gummy bears. Existing hose, particle pool, blob shadow, palettes and candy highlight shader are reused.
- Audio layers a reusable low hum whose volume/pitch follow suction, plus unload cascade notes and an unlock jingle; it respects the existing SFX volume and Calm/Haptics preferences.
- The watchdog trims pooled particle rendering/spawns and blob-shadow opacity before lowering render resolution when frame time stays high. Candies and land decorations are instanced; the game does not create a new scene object per sucked candy.
- Pause settings include saved, independent **Calm** (reduced UI/camera motion) and **Haptics** toggles. Haptics use `lib.haptics`; old saves get safe defaults.
- Candy base values, upgrade prices, the leaderboard, existing save keys, and the ×20 event cap are unchanged. Ten environments retain their distinctive art, candy identity and unlock celebrations.

## Validation
Run `node tests/pro.test.mjs && node tests/entry.test.mjs && node tests/save-migration.test.mjs`, then compose Play/Edit and smoke-test mobile touch, share-card generation, startup, pause/settings, languages and the visible HUD at 720×1280. The first-run world auto-starts once playable, but the cold 3D bootstrap exceeds one second in the headless harness; a strict cold-navigation startup target is not claimed. Software rendering also cannot establish stable physical-device FPS, and the real platform share sheet was not exercised. This is a practical QA gate, not a guarantee of bug-free behavior.
