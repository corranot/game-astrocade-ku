# ui-lint: hold the game's frame while a check measures and shoots

- **What broke:** on the CI runner, `page.screenshot` timed out (30 s) on 2D canvas games (Draw It Alive, Soap Carving).
  Different languages failed on each run. Locally the same runs passed in about 80 s with 0 FAIL.
- **Root cause:** a canvas game that redraws every frame on a slow runner can starve the compositor, so the screenshot never gets a frame.
  As a side effect, the measured frame and the screenshot could also differ.
- **Fix:** `tools/ui-lint.js` check() holds `requestAnimationFrame` (callbacks are queued) from after its two-frame settle until the shots are done.
  It then releases the queue. No threshold changed.
- **Re-run:** Sunset Carnival 0 FAIL, Kitty Winter Skate 0 FAIL, Reel & Hatch 12 FAIL (the same 12 before the change, a pre-existing vi logo overlap). The self-test passes.
