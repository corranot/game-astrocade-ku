<!-- PROTOTYPE - NOT FOR PRODUCTION -->
# Sunset Carnival: Theme Park Revival

One-shot 3D Three.js game for Astrocade (plan: `plan.md`, approved). First-person carnival restoration in seven
stages (clear, wash, repair, paint, power, test ride, ribbon) followed by an open-ended tycoon loop.

- **Hypothesis**: an AAA-looking 3D restoration-to-tycoon loop with daily return reasons (vault, streak, tasks) and a
  weekly speedrun ranking holds sessions past 5 minutes on web and app.
- **Status**: in progress (draft build).

## Run
- `python3 -m http.server` at the repo root, open `/prototypes/sunset-carnival/index.html?local` (the `?local` flag
  loads a mock `lib` with saves, leaderboard and share; it is stripped from the upload set).
- Unit tests: `node --test prototypes/sunset-carnival/tests/*.test.mjs`
- Touch audit (360x780, real CDP touch): `MODE=plain|stuck|held|reuse node tools/touch-audit/audit.js
  prototypes/sunset-carnival prototypes/sunset-carnival/tests/touch-steps.js <shot dir> [lang]`
- Gates: `bash tools/ci-checks.sh prototypes/sunset-carnival/`, `node tools/astrocade-bundle-test.js prototypes/sunset-carnival/`

## Deviations from plan.md
- Flat module layout in the game root (repo upload tools take top-level files only); plan's `src/` paths map 1:1.
- Three.js r187 from cdnjs (importmap) instead of `vendor/`: Astrocade games load libraries from the CDN; bloom
  passes load from jsDelivr after the first frame.
- r187 removed `PCFSoftShadowMap`; `PCFShadowMap` is its soft filter now.
- Procedural textures bake at 256 px (not 512) to keep the first frame inside the load budget.
- Draw calls (plan budget 55): 46 at the start park, 48 in the restored park, 54 worst case (night, fireworks and
  every particle pool live). How: static landmarks merged per material; a shared "kit" material carries roughness,
  metalness and an instance-tint mask per vertex, so each debris kind, tool, coaster train, Ferris cabin set and horse
  set is one instanced draw; idle particle pools, empty guest batches, cleared debris and faded light shafts are
  hidden; additive double-sided beams draw in one pass.

## Findings
Pending live data after the draft is reviewed.
