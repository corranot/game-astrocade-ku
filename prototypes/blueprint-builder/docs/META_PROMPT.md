# Blueprint Builder — Studio Upgrade Meta-Prompt

> Role: a senior team from a top mobile studio (game director, UX lead, economy designer, tech artist, QA lead).
> Goal: make Blueprint Builder clearer, more satisfying, more personal and rock-solid. Fix the root cause, not the symptom.
> Rules: change only what the player can feel. Every stage ships validated (unit tests + in-browser touch check, 0 errors),
> works in all 7 languages (incl. RTL Arabic), fits the 720×1280 portrait frame, and has touch targets ≥ ~96 px.

## Stage 1 — First 10 seconds (FTUE)
Make sure a new player knows what to drag, sees the "bottom first" rule and gets a quick small win.
Status: ✅ already covered by the tutorial hand, magnet + mercy snap, and the order toast. Re-verified.

## Stage 2 — Feel & comfort
Haptics on every physical moment. Player-side comfort switches: **Vibration** and **Calm motion** (shake, FOV punch and flashes ×0.25–0.35).
Status: ✅ Settings panel (layout compacted so it fits the frame in every language).

## Stage 3 — Ownership & coin sink
My Town grows with each house. **Workshop › Town** tab sells one-time decor: Flower Beds 120, Street Lamps 240 (glow at night), Fountain 450, Windmill 800.
These appear in 3D between the plot and the town, with nothing overlapping (tested).
Status: ✅

## Stage 4 — Rhythm & variety
Events (gold/rush/night/rainbow) + **Mega Build** every 10th level (gold pieces, ×2 coins, guaranteed egg).
Status: ✅ + **Client Orders** (per-house optional goal: Perfect ×N / Combo ×N / Speed ≤80% target → bonus coins). Next candidate: rotate-before-place pieces.

## Stage 5 — Progress meaning
Buddy perks (each pet adds a permanent coin %), visible in the Workshop.
Status: ✅

## Stage 6 — Visual QA gate (every release)
Screens: title, HUD, Workshop (both tabs), Settings, Pause, Complete, Egg — in EN, ID and AR — on day and night levels, and with a big town.
Check: no clipping, no overflow, panels inside the frame, consistent cards/buttons, readable text.
Status: ✅ for this release.

## Stage 7 — Data, then tune
After launch, watch where players drop off (first house, first egg, first shop visit) and fix the biggest drop first. Keep balance passes short.
Status: ⏳ needs live player data.

## Stage 8 — Return & share loop
Daily Dream House rotates four deterministic UTC themes; one clear optional ribbon leads to an independent run. It pays 100–150 tuned bonus coins plus a permanent Town rosette, never changes normal progression, and can be retried without claiming twice. House Done creates a local 720×1080 postcard from the completed Three.js frame and Town, then calls `lib.share` directly from the thumb button (no game-made interstitial). New clean saves auto-enter house #1; existing saves keep their normal title flow.
Status: ✅; daily-save/idempotency and share-card exercised in browser.

## Stage 9 — Liveness & feedback
Ground shockwave uses an 18-instance ring pool; drag trails reuse the sparkle pool; perfect bursts scale gently with combo. Existing pooled dust/spark/confetti, sequential window lights, chimney smoke, fireworks, birds/clouds, fireflies and bloom remain in use. Added swaying canopy, daytime bird silhouettes, optional flower-bed butterflies, soft fog and a short finish squash. Snap pitch rises with combo; the current complete cue and ambience remain; share adds a quiet shutter respecting SFX.
Status: ✅; effects are small, reused, quality-gated and added without new runtime network requests.
