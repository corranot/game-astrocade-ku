# Multi-threading check, Dish Stack Frenzy (4 Dec 2026)

Probe: `mt-probe.js` (a srcdoc iframe with the feed's `sandbox="allow-scripts allow-pointer-lock"` and the game page's
`allow-scripts allow-same-origin allow-pointer-lock allow-popups`), headless Chromium. Real phone WebView: NOT ASSESSED.

| Feature | Result |
|---|---|
| Blob-URL Worker | works (both sandboxes) |
| data: Worker | works |
| OffscreenCanvas + WebGL2 in a worker | works |
| crossOriginIsolated | false |
| SharedArrayBuffer | undefined, so no WASM threads / shared memory (astrocade.com sends no COOP/COEP headers, `curl -I`) |

Main-thread cost of the candidates (1x CPU, cloud host): save JSON 0.001 ms, logic tick 0.001 ms, llm call is a
network promise (already off the main thread), share card 65 ms, of which 59 ms is the WebGL frame read
(`present()` + drawImage; `createImageBitmap` blocks the same 51 ms). A worker cannot read the main thread's WebGL
canvas, so moving physics, save or share composition to a worker saves under 3 ms in total. The one real
multi-thread win is moving the whole three.js renderer to a worker (OffscreenCanvas), a large rewrite. `[INFERRED]`
