# Full-height layout pass, 2 Dec 2026 (360x780)

Dead-band check on the five tap-lock games at 360x780 (720x1560 iframe, live builds):

| Game | Bands before | Fix |
|---|---|---|
| Blueprint Builder | ~70 px top + bottom (fixed 405x720 stage) | draft 01M8T3KMKERTCY5Z6QSKF5D1XZ |
| Megalodon.io | ~64 px top, ~59 px bottom | draft 01M8T3MBKREBGRDDBB257493WW |
| Splash Master #1 | ~70 px top + bottom | draft 01M8T3N2DJCTTKW2GZ2X1PXP5E |
| Cozy Room Designer | none (fills) | - |
| Ambulance Rush | none (fills) | - |

Fix pattern (same in all three): the 405-wide stage grows to `clamp(405*h/w, 720, 900)` tall; the renderer
backbuffer height follows; `camera.updateProjectionMatrix` is wrapped so `camera.fov` stays the design value and the
real vertical fov grows with the stage (same width framing, more world above and below); world-to-screen projection
uses the stage height; full-screen layers use `height:100%`; top HUD stays at the top edge, bottom HUD at the bottom
edge, and mid-screen layers move down by `--dy` (half the extra height). Hard-coded hit rects shift by the same dy.

- `before-bands-sheet.jpg`: live builds before (Blueprint, Megalodon, Splash, Cozy).
- `{bp,mg,sp}-tall-sheet.jpg`: after, from the held-finger touch audit (MODE=held, real CDP touch, 0 errors; same
  steps reached as the live audits of 1 Dec).
- `*-edits.json`: the exact edit_game_file replacements applied to each live build (the games' code is not in this repo).
