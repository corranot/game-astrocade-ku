# Soap Carving: why "time to first interaction" reads 9 s (29 Nov 2026)

Game `01M7XNBZ4G6HXCWJ8QW902Q4ES`, live version `01M8DZA36NYC8Y693FBMZHDRPP` (27 Nov). Nothing on Astrocade was
changed: no draft saved, nothing published.

## Result

The 9 s is **not load time and not a blocked screen**. The game can be touched about 1.3 s after it starts. The
host only records a drag when the finger **lifts**, and Soap Carving's first action is one long carving stroke.

## Measurements (all on the live build)

Method: the served page and the host's start message captured as a guest (`tools/live-capture.js`), replayed with
`tools/live-load.js` on a phone profile (4x CPU). Pulled files compared with the repo: identical apart from the
dev-only lines.

| Case | First picture | Soap, hint and helper hand on screen |
|---|---|---|
| 390x844, 9 Mbps / 60 ms | 1.07 s | by 1.3 s |
| 360x780, 3 Mbps / 100 ms | 1.27 s | by 1.5 s (table preview), full table by 2.3 s |
| 360x780, feed handover (edit, then play 1.5 s later) | 0.99 s | by 1.2 s, play input from about 1.9 s |

No start screen, no tap-to-play overlay (`hideClickToPlayOverlay: true` in the host message), no tutorial gate:
input is bound in `run('play')` and the first order starts at the knife. Total download 2.8 MB, 0.1 MB before the
first picture.

## Root cause (seen in code, then observed)

- The host injects a gesture tracker into every game. For a drag it posts `GAME_GESTURE_EVENT` in its `touchend`
  handler with `timestamp: touchEndTime`. A tap is posted only for a touch under 200 ms that moved under 10 px.
- The host page keeps the first such event's `timestamp` as `firstGestureMs` and sends it with the play's
  activity event.
- Observed with `first-gesture.js` on the live page (touch down 2.0 s after start, carving until lift):

| Stroke | Touch down | Host hears the first gesture |
|---|---|---|
| short, 0.7 s | 2.0 s | 2.8 s |
| long, 10 s | 2.0 s | 12.2 s |

The game reacts from the first touch in both runs (`live-carving-mid-stroke.jpg`).

- Inferred: the dashboard's "time to first interaction" is built from `firstGestureMs`. A first soap carved in one
  stroke lifts when the carve completes, which fits the 7.4 s median (7 days) and 9.1 s (29 Nov), and why the
  27 Nov update did not move it: the first action was a carving drag before and after.
- Unknown: whether this figure feeds ranking, and whether it caused the 28-29 Nov traffic fall.

## Options (none applied)

1. A real quick first action on the first soap only (for example a tap to pick up the knife). Gives the host a
   tap at about 2 s for new players. Adds one tap before carving and changes the first seconds of play. Returning
   players still start with a drag.
2. Leave the first touch alone and spend the effort on the over-5-minute share (7.6%), the weakest measured
   bucket.
3. Posting gesture events from the game itself: not recommended. It writes into the platform's own telemetry.

## Files

- `first-gesture.js`: the stroke replay.
- `live-3mbps-first-frame-1.5s.jpg`, `live-3mbps-interactive-2.3s.jpg`: 360x780 at 3 Mbps.
- `live-carving-mid-stroke.jpg`: the game carving while the host has not heard a gesture yet.
