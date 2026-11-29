# Draw It Alive chapter 8, Sunny Farm (29 Nov 2026)

## What changed

- Levels 36-40 on a morning farm (`levels.js`): a mud puddle the pig jumps into and rolls in, a carrot the bunny
  eats in three bites, windmill sails that spin up the wind, a nest then an egg that wobbles, cracks and hatches a
  chick, a rope then a seat for the pig's swing while the farm cheers. Daytime (`dark` unset); two butterflies drift
  over the meadow (one on slower phones). New characters: the pig. No new sticker set (the book holds six).
- Saves `progressVersion: 5` (`progress.js` `migrateV4Level`): a version 4 player past level 35 resumes at 36.
- Wall banner "Sunny Farm is open!" and level prompts in 7 languages; a fiddle-run win tune for the chapter.

## Checks

- Unit tests 12/12; `playtest.js` PASS; `CH=7 node sea-shots.js` PASS at 360x780 (en, id), 768x1024 (en) and
  360x640 (ar): every level solved by its own path with 3 stars, no page errors, v2/v3/v4 saves resume right.
- Load at 3 Mbps, 360x780 (`tools/live-load.js`, 3 runs): live first draw 667-708 ms, chapter 8 bundle 654-662 ms
  (minified bundle in the captured live page). Feed handover (HANDOVER=1): first draw 651 ms, no errors.
- Audio, peak per win: L1 -16.0, L36-L40 -17.0 to -15.0 dBFS; RMS -33.5 to -34.8 dB; no clipping.
- FPS proxy (swiftshader, 4x CPU, 150 frames after the win): L1 and L36-L40 median 16.7 ms; p90 50 ms (L37 66 ms),
  in line with chapter 7.
- Bundle test on the pulled draft: no errors, no fails. Draft files match the upload set byte for byte.
- Visual review fixes: butterflies drawn as two wing pairs and a body (two dots read as eyes); windmill tower warmer
  and with a window, so it stands out from the sky.

## Draft

Draft `01M8MN014W8VGR3GHS33JSRJKK` on game `01M7S3R108GQ3T2VKX5P9412MT`, not published. Chapter 7 went live 29 Nov
20:27 UTC; chapter 8 publishes after the coordinator's review (24 h default, or at once if rated 10/10). On publish,
the description becomes 40 pictures in 8 chapters. Never roll back below chapter 8 once it is published (v5 saves).
