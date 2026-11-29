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

## Review round 1 (29 Nov 16:27 UTC)
- L29 dark sea: progress dots were navy on navy. Levels can now set `dark: true`; dots then fill translucent white and
  the current-dot ring is white (`360x780-en-L29-*-crop2x-hud.jpg`, `pips.jpg`).
- L30 win chip read "Pictures 0/5 +4": not a counting bug. The "Pictures 3/3" task paid out and the next task in the
  chain replaced it after `chipSeconds`. A finished task now stays gold with its tick for the whole celebration; the
  next task appears with the next picture (`chips.jpg`, `360x780-*-L30-d-alive-2.2s.jpg`).
- Frame rate: no real phone here. Proxy (swiftshader, 4x CPU, 360x780 at 2x): payoff of L26-L30 median 16.7 ms,
  p90 33-50 ms, the same as old levels L1 and L21 on the same proxy, so no regression; real-phone FPS unmeasured.
- Re-checks: playtest 167/167, retain-shots pass, sea-shots pass.
- New draft `01M8M24HWFSFZF0N5K82W8GBC6` (sync `de0b163b17d4ec96daf66e8ed82f6f69`); pulled back byte-identical; bundle
  test on the pulled draft: started, no errors, empty fail. Live stays `01M8KH8M3JYKYX4J63M2N50RFK`.

## Publish
- Published once 29 Nov 16:30 UTC as `01M8M296KBSQJXWXTCBPV2M507` (from draft `01M8M24HWFSFZF0N5K82W8GBC6`, player
  saves kept). Tool said submitted/approved; `list_versions` right after shows `is_published: false` with
  `01M8KH8M3JYKYX4J63M2N50RFK` still live = pending Astrocade review. Do not re-publish.
- Never roll back below chapter 6 (see the game README).
