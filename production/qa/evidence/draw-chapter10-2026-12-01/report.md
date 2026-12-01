# Draw It Alive: chapter 10 Fix It Up (1 Dec 2026)

Astrocade draft `01M8RC6FCP0BKFFEXQ0RPSE1Z2` (not published; waits for the coordinator's review). Built on the live
build pulled 1 Dec 08:15 UTC (identical to the repo).

## Why this chapter

Draw It Alive is the account's fastest grower (+8.4K plays in ~13 h, 145K total). The 30 Nov dig lists restoration and
glow-up among the trending genres; the clone "Complete the Drawing" sells size (145 puzzles) and a one-line goal per
puzzle. So the next five pictures are a restoration chapter: a faded old town that gets its colour back, one fix at a
time. Every picture keeps the game's one-line goal ("Draw a patch!").

## What changed

- Levels 46-50: a patch for a torn teddy (closed shape), water for a dry fountain (a curve; a mirrored twin jet joins it),
  a window for an old house (closed box; curtains open, the light comes on, the kitten looks out, flowers bloom), a lamp
  post then its lamp at dusk (light cone, fireflies, the friends dance), a clock then its pendulum on the clock tower (the
  hands spin to twelve, the pendulum swings from the drawn line, three bell rings, every friend cheers).
- `restoreVeil`: before the win each picture sits under a dusty film with drifting dust; on the win colour washes back in
  a ring from the drawn part, with a white edge and ten sparkle stars riding it, plus a rising shimmer sound. A finished
  first part keeps its colour. Wall cards replay the wash.
- Saves `progressVersion: 7`; a version 6 player past Rescue Friends resumes at level 46. Round two mirrors levels 51-100.
- Words for L46-L50b and `fixOpen` in all eight languages.

## Checks

| Check | Result |
|---|---|
| Unit tests (`node --test tests/*.mjs`) | 16 pass |
| `CH=9 node sea-shots.js` at 360x780 en, fr, ar, id; 360x640 en; 768x1024 en | PASS: every level solved by its own path with 3 stars, no page errors, v2-v6 saves resume right |
| Full `playtest.js` | PASS |
| Feed bundle test (en, fr) | started 0.6 s, no errors, tap reached host, 60 fps after 5 s, bundle 243 KB |
| 4x CPU frame time, pre-win, L44 vs L46-L50 | p95 16.7-16.8 ms everywhere (load 0.3-0.7) |
| Real draft | pulled back after save: file sizes equal the upload set |

A `saturation` blend gave a truer grey but pushed the 4x-CPU p95 to 33.4 ms on all five levels; replaced by a plain
alpha film (same before/after read).

## Review fixes made in this round

Closed parts were drawn with the filled `S.part`, so the window and clock face came out solid brown and hid the kitten;
they are now outlines. The fountain chicks sat on top of each other and the left jet; moved in front of the basin. The
cloud sat beside the "Pictures n / 50" pill; moved to the left under the HUD band. The teddy's patch sat on its chin;
lowered to the tummy. The finale friends overlapped; spread out.

## Shots

`sheet-en-360x780.jpg` (every level: start, part 2, 0.7 s, 2.2 s), `sheet-langs-360x780.jpg`, `crops-sheet.jpg` and the
`*-crop2x.jpg` files (top HUD with the goal line, bottom task chips; en, fr, ar, id), the walls, a tablet finale.
Full set: project files `draw-it-alive/ch10/`.
