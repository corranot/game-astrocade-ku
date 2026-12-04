# Potato Phone Is the FPS Reference (MANDATORY — ALWAYS LOADED)

Owner rule (Larisha, 4 Dec 2026, 07:19 WIB): "acuan fps pake hp kentang aja" (use a potato phone as the FPS
reference). Trigger: Sunset Carnival lagged and booted slowly on her real phone although the old perf gate (4x CPU,
mid-tier) passed. `[STUDIO RULE]`; the platform fact behind the floor is `[SEEN: FEED_GAME_FPS Optimal 40+, playbook §0.1]`.

## The potato profile (default of `tools/perf-gate.js`, run by `node tools/feel-gates.js perf|all`)

| Part | Emulation | Source / label |
|---|---|---|
| CPU | Chrome main thread 10x slower (`Emulation.setCPUThrottlingRate 10`) | Lighthouse throttling.md: desktop-class host to "Low-End Mobile" (Galaxy J2 class) = 10x (range 5-20) `[INFERRED]` |
| Screen | 360x780 CSS at DPR 2 (an HD+ 720x1560 panel), real touch | typical low-end Android panel `[INFERRED]` |
| Network | Lighthouse "Slow 4G" (once "Fast 3G"): 150 ms RTT, 1.6 Mbps down, 750 kbps up | Lighthouse throttling.md `[INFERRED]` |
| Load shape | game.js bundled inline (esbuild iife, as the feed does), three.js from a local copy of the CDN, gzip | `tools/astrocade-bundle-test.js` host capture `[SEEN 2026-11-22]` |
| GPU | not emulable (software GL): proxied by draw calls, triangles and drawing-buffer size | `[INFERRED]` |

## Budgets (FAIL on any)

- Cold load: title (first contentful paint or first 3D frame) <= 2000 ms; interactive (after the first 3D frame,
  1 s with no frame > 50 ms of main-thread work and no gap > 100 ms) <= 5000 ms.
- Play, 12 s with the stick moving: main-thread time per frame p50 <= 16.7 ms and p95 <= 25 ms at 10x; zero frame gaps
  > 100 ms after the first 3 s.
- GPU proxy: draw calls p95 <= 150, triangles p95 <= 200,000 per frame, drawing buffer <= 631,800 px (360x780 at
  DPR 1.5) by the end of the run; adaptive quality seen or in code; zero shader/WebGL errors.
- These are stricter than the old 4x budgets scaled to 10x (25 / 41.75 ms). Never loosen them; a game that differs
  documents it in its plan, it does not change the gate.

## Noise guard

A fixed reference (`tools/fixtures/perf-ref`, never edited) runs before and after each game (healthy p50 ~8 ms at 10x)
and cold-loads once (healthy ~2.4 s to interactive). A slow or hitching reference turns a FAIL into `NOT ASSESSED`
(re-run), never into PASS. Real-device FPS stays `NOT ASSESSED` until measured on hardware (memory
`real-gpu-fps-probe`). Owner of the perf gate: the potato-perf thread (coordinator names a new owner when it ends).
