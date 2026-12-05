# Dish Stack Frenzy: hidden stack chips, BGM asset, low-GPU tiers and SDK hygiene (5 Dec 2026)

**What broke (pre-release audit of draft 01M91BDX9YBBTNSR62XPY55ARG):**
- P0: `#chip-n` (stack value) and `#chip-w` (wobble) never showed. Their `setHidden` calls sat at the end of a `//`
  comment on the Drop line (`game.js`), so they stayed `hidden` all game. Every screenshot review passed because a
  missing element is not a visual defect.
- P1: music was a procedural scheduler and `fanfare()` restored the music bus to 0.34, not 1.0 (100% volume rule broken
  after the first Fever or vault claim).
- P1: `lowGpu()` made a second WebGL context at boot, missed Mali-G57/G68/G7x, Adreno 51x-620, IMG, SwiftShader and
  llvmpipe, and the low tier still drew at DPR 2 (1.12 Mpx, potato budget is 631,800 px). No emergency step-down.
  Transparent DoubleSide glass (`matCrystal`, `doorGlass`) drew twice per frame.
- P1: `askChef()` had no French; `showGameParameters` ran only in edit; the 0.3 s panel guard was armed for every sheet,
  so a fast player's tap on a sheet they opened was eaten; `lib.haptics.start/stop` unguarded and never stopped on
  hide, reset or destroy; font stylesheets blocked the first picture.
- P2: share failed silently when the host refused the card image; haptic names were not filtered; the kit's
  `triggerOptionalHaptic` called `lib.haptics(kind)` (wrong signature); README said 7 languages; `destroy()` left
  `panel-open`.

**Fix:** chips toggled on their own line (`!bar || !has`). BGM `bgm_cozy_kitchen` (Astrocade `generate_music`, 34.3 s
loop, asked 42 s) through `lib.getAsset` after `__load.done()`, gapless `AudioBufferSourceNode` -> `bgmGain` 0.65 ->
music 1.0; fanfare ducks `bgmGain` to 0.28 for 1.3 s then back to 0.65; Fever eases the track to 1.08x; blur/pagehide
silence, focus resumes; `dispose()` stops the track. Tier from `gpuName(r.getContext())` + `pickTier()` once at boot
(low 1.0/1.25, med 1.5, high 2; phones no MSAA; med shadows every 2nd frame) and one emergency step-down (4 s of play,
two windows < 28 FPS: DPR 1.15, no shadows, lite VFX). `forceSinglePass` on both glasses. `openModal(kind, auto)`:
guard only for `pumpShare`/`pumpSheets` (and the shift card). Haptic presets filtered (tick|tap|thud|success|warning|error,
50 ms), spill thud, success on unlock/upgrade/vault, warning on mismatch. Fonts `media="print" onload`, refit on
`loadingdone`. Kit `triggerOptionalHaptic` now maps to a preset and calls `lib.haptics.play`.

**Found by showing the chips (ui-lint FLOW `production/qa/evidence/dish-stack-frenzy/chips-bgm-lowgpu-2026-12-05/flow-chips.js`,
8 languages x 360x640/780, 19 FAIL -> 0):** the tutorial card covered the chips (chips now hide while the tutorial
shows); in Spanish "Bandeja alta" ran under Drop (the tray button's text now shrinks to its gap); in four-cabinet
kitchens the highlighted label grew 1.12x into its neighbour in Arabic (no growth with four cabinets, per-label shrink,
end labels slide inward); white text on the amber Platters fill was 2.36:1 (labels pick dark ink when white is under
3:1). None of these flows had a stack plus an upper-tray kitchen before.

**Guards:** `tests/audit-guards.test.mjs` (node, 10 tests: 7 FAIL on the old code) and `tests/audit-steps.js` (browser,
22 checks: 11 FAIL on the old code). The browser test forces 8 cores / 8 GB: on a <= 4 core cloud host the old code
never called `lowGpu()`, so the second context hid from the test.

**Repeat:** a guard for "an element that should appear does appear" (state-driven `hidden` checks), not only
screenshots; a commented-out call reads as working code in review. Run a node test that strips comments and asserts
the live call exists. **Avoid:** arming a tap guard for panels the player opened; restoring a bus to a literal other
than its default.
