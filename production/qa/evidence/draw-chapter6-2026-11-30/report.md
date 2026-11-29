# Draw It Alive: chapter 6, Under the Sea (30 Nov 2026)

Goal: more content for the 2-5 min and 10+ min session buckets (the 25 pictures ran out at about 6 min) and a reason
for returning players to come back. Mechanics, HUD, tutorial, tasks and gift strip are unchanged.

## What changed
- Levels 26-30: sea grass (wavy line up), a bubble for a crab (closed shape), a path for a sea turtle and her babies
  (long S-curve), a lantern fish (stalk, then lamp: the dark sea lights up), a whale (smile, then spout: a fountain and
  every friend cheers). Two of five have two parts. Rising bubbles and light rays in every scene, bounded by quality.
- Sixth sticker set "Deep sea" (ids 30-35; earlier ids unchanged), so the album goes to 36.
- Wall line "Under the Sea is open!", a bubbly win chime for the chapter, seaweed and coral beside the scene on wide screens,
  the deep-sea shade carried past the scene edges on tall screens.
- Words in all 7 languages (L26-L30, L29b, L30b, seaOpen, seaSet).
- Saves version 3: a version 2 save at level 25 or later resumes at level 26; stars, pictures, stickers are kept.

## Checks
- `node --test tests/*.mjs` 8/8; `node playtest.js` 167/167; `node sea-shots.js <dir> 360 780 en,id` all pass (each new
  level solved by its own path with 3 stars, no page errors, v2 save migrates to level 26).
- `tools/ci-checks.sh` pass; bundle test: started, no errors, empty fail, movesBeforeTouch, tapChangedScreen, 60 fps, 173 KB.
- Bug hunt on the diff: no confirmed bugs. Known edge: never roll back to the 29 Nov build after this ships (it would
  read a version 3 save as legacy).
- Not proven: frame rate on a real phone.

## Shots
360x780 at 2x, English and Indonesian: `-a-start`, `-b-part2`, `-c-alive-0.7s`, `-d-alive-2.2s` per level,
`-crop2x-hud` crops of the top row and command, the chips crop, the Snowy Day wall opening the sea, the sea wall, the
sticker book; 768x1024 and 360x640 starts of L26, L29, L30.

## Draft
- Saved 29 Nov 16:12 UTC as draft `01M8M199V79P4ZY1J651T3M9XF` (sync `a1bb49e5ff4d373f9059e10273ed08d8`); pulled back, every
  file byte-identical to the upload set; bundle test on the pulled draft: started, no errors, empty fail, 60 fps.
  Live stays `01M8KH8M3JYKYX4J63M2N50RFK` until published.
- First frame, 360x780, 3 Mbps, 150 ms, 4x CPU, 3 runs: live code 884-911 ms, this build 972-1004 ms (+~90 ms for
  19 KB more level code). Under the 2 s budget.
