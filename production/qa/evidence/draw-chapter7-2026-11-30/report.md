# Draw It Alive: chapter 7 Starry Night and the share nod (29 Nov 2026)

Why: a clone, "Complete the Drawing" (145 puzzles, about 63K plays a day, 17.9 shares per 1,000 plays against our
9.2), is growing in the same niche (`production/market/2026-11-29T1745-growth-levers/report.md` §1). Read-only look at
its public build: it has no share button of its own, so its shares come from the host's share button; it sells size
("145 cute puzzles") and gives every puzzle a one-line goal.

## What changed

- Description (applied at once, 29 Nov 17:46 UTC): "Draw the missing part and watch the picture come alive! Give a
  snowman a scarf, a crab a bubble, a whale a smile. 30 pictures in 6 chapters, 36 stickers and a daily gift."
  Update the count to 35 when chapter 7 is published.
- Chapter 7 Starry Night, levels 31-35 (`levels.js`): tent for a sleepy bunny, campfire flame (bear toasts a
  marshmallow), moon that wakes an owl, hammock then shooting star for a bear, constellation dog then its tail. All
  `dark: true` (light progress dots). No new sticker set: the book fits six sets.
- Saves `progressVersion: 4` (`progress.js` `migrateV3Level`): a version 3 player past level 30 resumes at 31.
- Share: the button nods (ring and heart) each time a picture comes alive from level 3 on, until the player shares
  once this session (was once a session, perfect pictures only); share text counts the player's living pictures
  (`shareCount`, 7 languages). Bug fixed: the share tap's sound and haptic sat inside a comment and never ran.
- Night chime on a win, stars beside the scene on wide screens.

## Checks

- Unit tests 10/10 (`tests/*.mjs`), playtest PASS (two old checks hardcoded 30 levels; now use `LEVELS.length`),
  `CH=6 node sea-shots.js` PASS at 360x780 (en, id), 360x640 (ar) and 768x1024 (en): every level solved by its own
  path with 3 stars, no page errors, v2 and v3 saves resume right.
- Bundle test on the real pulled draft: no errors, no fails. Draft files match the upload set byte for byte.
- Load (round 2): `tools/load-time.js` is for Three.js games only, so measured with `tools/live-capture.js` +
  `PROFILE=3mbps VP=360x780 tools/live-load.js`, 4 runs each. First draw: live 626-676 ms, chapter 7 632-688 ms;
  frame 724-785 vs 733-813 ms. Page +16 KB gzip (71 vs 55 KB). Under 2 s; no lazy-load needed.
- Audio (round 2): peak per win, existing L1/L6/L21/L26/L29 -15.9 to -17.8 dBFS, new L31-L35 -14.9 to -17.9 dBFS,
  RMS -32.7 to -35.2 dB. No clipping; new chimes sit level with the old ones.
- FPS proxy (round 2, swiftshader, 4x CPU, 150 frames after the win): L1 and L31-L34 median 16.7 ms. L35 was
  33.3 ms; fixed by cached glow sprites and `ownGlow` (the star level skips the generic blur and highlight).
  L35 now median 16.7 ms, p90 50 ms like the others.
- Round 2 visual: the moon level's tree crown is three blobs, not one thin disc.
- Visual review fixes: shooting star moved into the gap between the trees; the owl's loop and the tree crown kept
  below the picture count; flame and moon glow fade before the scene edge on tablets.

## Draft

Draft `01M8M92MN5RSEF3A0G17XM4VC2` (round 2; round 1 was `01M8M7R9J3A8DDEAYRJPF909TF`) on game `01M7S3R108GQ3T2VKX5P9412MT`. Not published: at least 24 hours between
publishes (chapter 6 went out 29 Nov 16:30 UTC), so not before 30 Nov ~17:40 UTC, after the coordinator's review.
Never roll back below chapter 7 once it is published (v4 saves).
