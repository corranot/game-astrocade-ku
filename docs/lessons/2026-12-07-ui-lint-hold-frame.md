# ui-lint: hold the game's frame while a check measures and shoots

- **What broke:** on the CI runner, `page.screenshot` timed out (30 s) on 2D canvas games (Draw It Alive, Soap Carving).
  Different languages failed on each run. Locally the same runs passed in about 80 s with 0 FAIL.
- **Root cause:** a canvas game that redraws every frame on a slow runner can starve the compositor, so the screenshot never gets a frame.
  As a side effect, the measured frame and the screenshot could also differ.
- **Fix:** `tools/ui-lint.js` check() holds `requestAnimationFrame` (callbacks are queued) from after its two-frame settle until the shots are done.
  It then releases the queue. No threshold changed.
- **Re-run:** Sunset Carnival 0 FAIL, Kitty Winter Skate 0 FAIL, Reel & Hatch 12 FAIL (the same 12 before the change, a pre-existing vi logo overlap). The self-test passes.

## Follow-up: cold boot
- Even with the frame held, the first language's pages (en) still timed out on CI. Every later language passed. Cause: a cold browser (font cache, raster and GPU process start-up).
- Fix: `lint()` first warms the browser with one throwaway page that draws text in every script the languages use, and takes one screenshot of it. No finding comes from that page.
- Re-run: Sunset 0 FAIL, Kitty 0 FAIL, Reel & Hatch the same vi/logo overlap class as before (the animated letters vary between runs). Self-test passes.
