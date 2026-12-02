<!-- PROTOTYPE - NOT FOR PRODUCTION -->
# Wash Island (M1 playable slice)

3D island restoration and pet-rescue sanctuary for Astrocade. Plan: [`plan.md`](plan.md).

## M1 Scope
- Sunny Cove 3D island (Three.js r187, zero external `.glb` downloads): Dolphin Fountain (Zone 1) and Bubble Splash
  Slide (Zone 2), Upgrade Kiosk, swaying coastal palms, animated ocean shore foam.
- Reusable 31-bone anatomical chibi hero (`wi-chibi.js`) with hydro-blaster backpack & nozzle + active 3D pets
  (Sunny Pup and Splash Otter) with blinking eyes, wagging tails, and detachable mud coats.
- 1-finger drag floating thumbstick + tap-to-walk + keyboard (`WASD`/arrows/`Space`), hardened against lost lifts and
  `STUCK=1` held browser fingers.
- Layered pooled `InstancedMesh` VFX, non-blocking cinematic camera beats, procedural Web Audio tropical music & SFX,
  spotlight FTUE, hero-to-goal chevron trail, 7 languages (`en`, `ar` RTL, `es`, `vi`, `hi`, `bn`, `id`), versioned
  save (`lib.saveUserGameState`), Weekly Shine Leaderboard (Monday UTC reset), and Before & After `lib.share`.

## Run & Test
- Logic tests: `node --test prototypes/wash-island/tests/logic.test.mjs`
- Bundle test: `node tools/astrocade-bundle-test.js prototypes/wash-island`
- CI checks: `bash tools/ci-checks.sh prototypes/wash-island/`
