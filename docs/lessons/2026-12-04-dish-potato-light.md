# Dish Stack Frenzy: very light on a potato phone (4 Dec 2026)

Owner ask (Larisha, 4 Dec 2026): "aku mau keseluruhan game ini sangat ringan di hp kentang".

- **What cost the frame:** GPU fill, not JS. A trace at 10x CPU showed script ~15% of the main thread and the rest
  `Commit` (waiting on the GPU); DPR 1 halved the frame gap against DPR 1.5. The game drew the scene into a half-float
  offscreen target at full DPR (2) and then blitted it to the screen: a whole extra full-screen pass plus a 720x1560
  half-float buffer, for a blit that by then did nothing (the FXAA floor tier was already gone).
- **Fix:** render straight to the canvas (context MSAA chosen once at boot, off at DPR >= 1.75); the 3D scene is
  capped at DPR 1.5 on phones (`quality.maxDprTouch`), the DOM HUD stays native-sharp; the low tier (cores <= 4,
  memory <= 3 GB, or an entry-level GPU by renderer string) also drops the shadow map entirely (about a third of the
  software-GL frame, invisible at phone size), the vignette and mote overlays. The tier is chosen once at boot.
- **Rule:** before cutting resolution, check for a pass that no longer earns its cost (offscreen target + blit).
  Measure with a trace (`Commit` vs `FunctionCall`) before touching JS.
- **Guard:** `tools/perf-gate.js` already FAILs a drawing buffer above DPR 1.5 at 360x780; it caught this (1,123,200 px).
- **Stale plan:** `tools/gates/plans/dish-stack-frenzy.json` sandboxTiers called `__game.wantLambert`, which no longer
  existed; tiers in a plan must match the game's current hooks (findings sandbox now forces pbr, lambert, low).
