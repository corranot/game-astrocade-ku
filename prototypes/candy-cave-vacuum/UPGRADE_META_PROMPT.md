# Candy Mine Vacuum — staged expert-upgrade meta-prompt

> **Execution state:** this is the implementation brief; phases are being carried out and validated in order. Keep this document current as work proceeds.

## Role
Act as a small senior studio team (game director, economy designer, UX/accessibility designer, technical artist, gameplay engineer, and QA lead). Improve Candy Mine Vacuum through measured, reversible work—not feature count. Make the game feel unmistakably satisfying, easy to understand on a phone, fair over a full run, visually composed, and maintainable.

## Game/audience context
A portrait, mobile-first 3D casual arcade game: players steer Kubo's candy vacuum, collect sweets, unload them at the factory, spend coins on upgrades, and unlock ten candy-themed lands. Existing systems include a visual first-time guide, ten themed environments, combo bonuses, Golden Hour, short missions, upgrades, power-ups, candy rain, treasure, stickers/garage, daily gifts, saved state, and a global leaderboard. The game is already feature-rich; prioritize polish and coherence over adding systems.

## Hard constraints
- **Never alter, regenerate, crop, replace, or remove the creator's existing thumbnail.**
- Preserve the 720×1280 portrait game canvas, touch-first controls, all supported languages, save compatibility, leaderboard configuration, and all existing progress unless a migration is proven safe.
- Do not add network services, third-party tracking, permissions, or personal-data collection. Use only platform APIs already available.
- Avoid promising “zero bugs”; instead run relevant automated tests and real browser checks and report their scope honestly.
- Keep gameplay disabled in Edit mode; `window.run` must remain the host entry point and configuration must remain editable through the platform.
- No wholesale art restyle. Keep existing candy/Kubo identity and add restraint to the HUD so each element has room to breathe.

## Staged plan (complete and validate each stage before the next)

### Stage 0 — Baseline and acceptance criteria
1. Record the current metadata and thumbnail URL; verify the current title/boot/gameplay and check browser harness errors.
2. Make a short regression checklist: boot/title → first movement → first candy → full/near-full tank → funnel unload → first upgrade → land gate; pause/resume; settings; saved-state/leaderboard bridge; Edit/Play startup.
3. Capture baseline mobile screenshots. Treat overlap, clipped text, unreachable targets, broken input, and console errors as release blockers.

### Stage 1 — Structure and testable core
1. Make `game.js` the actual workspace entry, explicitly assign `window.run`, and have `index.html` load it rather than keeping the entire game loop inline. The production shell may wrap this entry as a classic script, so load the runtime dynamically after the shared Three helpers are ready.
2. Extract the pure reward/economy rules to `src/pro-logic.js`, with no DOM/platform globals; add unit tests for multiplier stacking, comfort-setting migration, mission math, rank thresholds, and edge cases.
3. Move the existing interdependent Three/render/game shell to `src/game-runtime.js`; preserve its worker/render/UI behavior and host run queue rather than attempting a risky full-engine rewrite.

### Stage 2 — First-minute UX and visual composition
1. Preserve and exercise the existing visual FTUE path (move → collect → unload → first upgrade); make the next intended action obvious without paragraphs of instructions.
2. Keep projected world-price tags out of the fixed HUD safe area; check all transient UI states (combo, mission complete, Golden Hour, toast, level-up) for collisions and clipping in portrait.
3. Add independent, saved comfort controls for reduced camera/UI motion and haptics; route haptics only through `lib.haptics` and respect the selected preference.
4. Use each land's existing distinctive set dressing, color, candy, and unlock celebration as its signature; do not bolt on ten new subsystems just to claim ten mechanics.

### Stage 3 — Economy and progression safety
1. Audit the maximum simultaneous reward stack (rare candy × combo × Golden Hour × ending), and cap event bonuses at a clearly tested ceiling so exceptional moments stay exciting without skipping progression.
2. Add deterministic tests for the ceiling, the base case, each individual bonus, and stacked bonus combinations. Keep editor-configured `valueMul` as a separate, intentional tuning control.
3. Check that mission rewards, first upgrades, and gate prices still feel useful and that rewards are not double-counted.

### Stage 4 — QA and release gate
1. Run all pure unit tests; run the production compose/browser harness in mobile portrait and at least one desktop viewport.
2. Exercise touch and keyboard where applicable; inspect the title, first-minute gameplay, a tag near the HUD, a combo-tier popup, and Golden Hour. Check pause/resume, settings, Edit-mode configuration UI, and harness errors.
3. Re-check metadata length/accuracy and confirm the thumbnail URL is exactly the recorded original URL.
4. Update README with actual architecture, systems, tests, known limitations, and which stages are complete. Report any unverified platform/real-device behavior instead of claiming perfection.

## Implementation log — completed in stages
- **Stage 0:** captured the baseline and original thumbnail URL (`https://d2oir5eh8rty2e.cloudfront.net/assets/images/9a97378639dc40da900a2a65b0b1be7c.gif`); checked the initial mobile title/gameplay and confirmed the existing FTUE and ten distinct land presentations.
- **Stage 1:** `index.html` now loads the `game.js` entry; that entry safely queues host calls and dynamically loads `src/game-runtime.js` plus the DOM-free `src/pro-logic.js`. Added tests for core rules, migration-safe comfort preferences, entry structure and reward-stack edge cases.
- **Stage 2:** fixed world-price tags colliding with the top HUD and thumb-control band; labels yield the right-middle lane while combo is active. Removed the duplicate Golden Hour toast so its persistent countdown chip is the single callout. Added persistent, separately controllable Calm and Haptics options; old saves retain safe defaults.
- **Stage 3:** capped simultaneous event bonuses at ×20 (without changing the independent creator economy multiplier); tests cover normal, individual and stacked event cases.
- **Stage 4 (smoke-test portion complete):** production compose checked in 720×1280 Play and Edit modes. Mobile touch exercised play, pause and both new options; desktop mouse/keyboard startup exercised. Screens inspected at title, gameplay, pause/settings and Golden Hour; harness reports no errors. The full progression checklist is not yet complete.
- **Limits / still open:** the first-time path was source-reviewed, but the complete move → collect → unload → upgrade → gate sequence was not driven end-to-end in browser; a long-session economy/late-game progression study and persistence-across-reload check remain; no physical low-end-device or player-cohort study was possible, and the harness is not production retention analytics. No new land-exclusive gameplay encounters were added because the ten existing land art/unlock identities were preserved. The runtime remains one module because its render/worker systems are tightly coupled; deeper splitting should be separately tested. No promise of absolute bug-free behavior is made. The original thumbnail is unchanged.

## Acceptance bar
A change is complete only when tests pass, the composed game boots without harness errors, the inspected layouts are legible and unoverlapped at 720×1280, existing save/leaderboard contracts remain, and the original thumbnail is untouched.

## Feature-completion brief — vacuum delight, land share and daily sweet
**Hard keep-list:** preserve thumbnail, displayed game identity, controls, all ten lands and celebrations, existing progression systems, languages, Calm/Haptics, leaderboard, base candy values, upgrade prices and ×20 event cap. Preserve every old save key; only additive defaulted fields are allowed. Do not add runtime network dependencies, ads or paywalls.

**Implemented:** new profiles auto-enter play once after world boot (existing profiles retain the title flow); additive first-launch and UTC daily-sweet state; a once-daily rotating ordinary candy type receives x2 for up to ten pickups inside—not above—the existing event cap; a small localized color/count chip; a localized one-tap land celebration share button that renders a 720×1080 card from the local 3D canvas and calls `lib.share`; an instanced directional suction vortex, pooled spinning/stretching candy flights, tank candy instances, streak rainbow/golden trail, snowfall, animated instanced lollipop trees/gummy mascots and a small flowing Choco River; suction-following audio hum, unload cascade notes and land jingle; particle/shadow-first quality adaptation.

**Validation still bounded:** node rule/entry/save-migration tests; composed mobile Play/Edit smoke; touch settings, daily chip, share card dimensions/content, and English/Indonesian/Arabic locale smoke were checked. New profiles skip the exhaustive hidden-asset warm-up and auto-start at the first playable frame; the cold 3D bootstrap still takes longer than one second in the headless harness, so a strict under-one-second wall-clock cold-load target is not claimed. Headless software rendering produced long-frame spikes, so stable 60 FPS on physical mid-range devices is not verified. The complete land-gate progression and real cross-device sharing target are not exercised end-to-end in the local shell; `lib.share` was intercepted to verify the 720×1080 canvas and localized text. Existing-save sanitizer tests preserve coins, upgrades, gates, stickers, garage and settings. No thumbnail, leaderboard, base economy values, prices, or save schema version was changed.