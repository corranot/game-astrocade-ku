# Hero Bridge Royale — studio upgrade meta-prompt and execution record

## Explicit meta-prompt

> Act as a senior game-studio team across design, UX, accessibility, rendering, audio, product and QA. First audit the live game and its save schema. Preserve the title, thumbnail, controls, brick/bridge loop, 3-stage qualification, rivals, crown, Hero Plaza, progression, missions, Reduce screen shake setting, 7 languages and leaderboard exactly. Add only optional, low-risk layers: a daily themed course with a once-per-day qualification bonus and a one-tap crown share card using the platform share API. Keep existing save fields and reward formulas intact; only append safe-default keys. Keep share/daily UI outside races, use no new network calls except the player's explicit built-in share action, pool/instance visual effects, degrade particles/shadows before render quality, and verify Play/Edit in a 720×1280 mobile context. Never claim exhaustive device performance without profiling real phones.

## Execution stages

### Stage 1 — Preserve and add safe save state: implemented
- Existing save keys and leaderboard declaration remain unchanged.
- Added `dailySkyOptIn: 0` and `dailySkyClaimDay: -1` defaults; old saves merge into the new defaults.
- Daily payout is a separate +55-coin bonus on the first qualifying daily course of the day. Existing reward formula and leaderboard score submission are unchanged.

### Stage 2 — Daily Sky Course: implemented
- A title/Plaza-only, thumb-sized opt-in chip shows the current day’s deterministic layout, sky theme and bonus/claimed state in all 7 languages.
- Daily themes rotate among Sunset Rooftops, Candy Clouds and Storm Isles; a stable daily seed selects the brick layout. Sky palettes use local canvas/materials only.
- Course remains optional; the chip is hidden during races. Claim date prevents replay/clock rollback from paying the bonus again.

### Stage 3 — Victory sharing: implemented
- First-place qualifiers and crown winners see a Share button on the result screen; other result screens do not.
- One tap draws a 720×1080 local poster with the player's saved cape/trim/hair/evolution palette, a crown, podium, stage and placing, then calls the documented `lib.share({ image: canvas, ... })` API.
- Share is a result-screen action, never pauses a race or gates Retry/Next Stage. Share uses the platform API only after an explicit tap.

### Stage 4 — Superhero spectacle: implemented
- Kept existing visible back-stack bounce, capes, evolution aura and finish-camera orbit.
- Added pooled dust/placement color flash, next-plank outline, bridge-completion light wave, fall poof, boost trail, instanced sky birds, crown beam and pooled confetti/firework bursts.
- Corrected the final crown fanfare condition so a crowned player who finishes outside the top three still gets the win cue; added a synthesized cheer through existing SFX settings.

### Stage 5 — Performance guardrails: implemented, not benchmarked on physical phones
- Existing instanced bricks/planks/crowd and particle pool are retained; birds are instanced and win/bridge effects reuse pooled particles/materials.
- Adaptive quality now reduces particle density and blob-shadow opacity before dropping resolution/refresh rate.
- Stable 60 FPS on mid-range hardware still requires real-device profiling; this workspace cannot certify that target.

### Stage 6 — Validation record and known limits
- Production page composes successfully; mobile 720×1280 Play boot/race smoke test reported 0 harness/browser errors.
- Tested the daily chip opt-in, theme label, first-race start and the platform share API's canvas argument. Full in-game share-sheet completion, daily payout after an actual qualification, share-card image on native devices, and all locale combinations of the share sheet were not available to drive end-to-end in the local harness.
- Existing progress is not rewritten; visual balance and performance still need physical-device/player testing. No external game-time requests were added, the leaderboard was not modified, and the cover thumbnail was not changed.
