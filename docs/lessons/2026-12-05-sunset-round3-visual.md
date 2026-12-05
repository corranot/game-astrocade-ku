# Sunset Carnival round 3: 16 visual fixes (2026-12-05)

Draft 01M93EKNE96QJZDS24MBTNEM15 (private). Unit 70/70, ui-lint 0 FAIL 0 WARN, lint-game 0.

## What broke
- After adopting live `game.js` from `pull_game`, the local boot showed "E4 no run": the upload set strips
  `// dev:start ... // dev:end` blocks, so the `?local` lib stub and `window.__game` hook were gone.
- Ferris seat view: eye 0.43 m behind the front wall showed the roof bar and the tub over ~45% of the screen.

## What worked
- Restoring the dev blocks from `origin/main` after adopting live files.
- Seat eye moved toward the open front window (local z 0.42): clear view with only a rim hint.
- Shared floor helpers (`markerY`, `groundY`) instead of per-object magic heights; `userData.noUnify` to keep
  transparent ghost materials out of the low-tier vertex-colour merge; `#include <colorspace_fragment>` in every
  custom ShaderMaterial; point sprites scaled with the drawing buffer (`uScale`, `uDpr`).

## Rule
- After adopting files from `pull_game`, diff `dev:start` block counts against `origin/main` and restore them before
  any local gate. Guard: `tests/round3.test.mjs` source checks; red-team line below.
- A seated/in-vehicle camera keeps its eye within ~0.25 m of the window it faces.
