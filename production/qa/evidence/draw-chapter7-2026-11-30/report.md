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
- Load: `tools/load-time.js` fails for this game before and after the change (tool error, not measured);
  `levels.js` grew 17 KB raw.
- Visual review fixes: shooting star moved into the gap between the trees; the owl's loop and the tree crown kept
  below the picture count; flame and moon glow fade before the scene edge on tablets.

## Draft

Draft `01M8M7R9J3A8DDEAYRJPF909TF` on game `01M7S3R108GQ3T2VKX5P9412MT`. Not published: at least 24 hours between
publishes (chapter 6 went out 29 Nov 16:30 UTC), so not before 30 Nov ~17:40 UTC, after the coordinator's review.
Never roll back below chapter 7 once it is published (v4 saves).
