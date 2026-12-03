# Fix It Doodle: Pet Rescue — red team + full touch audit (3 Dec 2026)

Game `01M8RFB452KEYRZKG8FV9AAENM`, public. Audited the live current draft `01M8WWG3XMJXVS9QM32MXZ0D32`; the live files
match the repo upload set (only trailing newlines differ). Fixes saved as a new **unpublished** draft
**`01M8XTYC3ACV5BEJQG2F7NP73S`** (pulled back: every file identical to the audited set; config equal as JSON).
Owner rule for this round: **no publish without Larisha's explicit OK** `[STUDIO RULE]`.

## #1 recommendation

Publish draft `01M8XTYC3` once she says yes: it closes the six defects below, has no gameplay change and passes every
gate. Runner-up: keep the live build. It has no blocker, but players see a gap open in the top row in the middle of a
picture, plus a stray line and a bare slab in two pictures.

## Audit verdict per mode (real CDP touch, the sandboxed bundle the host serves)

| Mode | Live 01M8WWG3 | New draft 01M8XTYC3 |
|---|---|---|
| 360x780 plain | PASS 33/33 | PASS 33/33 |
| 360x780 stuck (pointerdown never lifts) | PASS 33/33 | PASS 33/33 |
| 360x780 held (browser holds a finger) | PASS 33/33 | PASS 33/33 |
| 360x780 reuse (no lift ever, same pointer id) | PASS 33/33 | PASS 33/33 |
| feed 720x1280 scaled | PASS 33/33 | PASS 33/33 |
| 360x640 plain | PASS 33/33 | PASS 33/33 |
| Tap on the dimmed My Town button mid-picture | n/a | PASS (no town, no stroke, part kept) |

Steps covered in each mode: first frame, FTUE draw spotlight, pictures 1-6, tap-to-skip, Sound, Share, Stickers book,
language, back, My Town and back, chapter wall (Next open at once), big card, Next, town after the wall, chapter 2.
Other checks on the new draft: all 60 pictures won by drawn lines (`ch-shots.js`, 0 fails), 14 pictures of the day and
the town (`m5-shots.js`), Town Hero finale into round 2 (`hero-shots.js`), 217 layout checks over 8 languages x 4
shapes (`retain-shots.js`), unit tests 9/9, bundle test 0 fails (start 0.6 s, 60 fps after 5 s, no console errors),
`ci-checks` ok, SEEN gates ok (no `capabilities` key, so needs = `{}` `[SEEN: 163l_g10al3p5.js]`).
Sheets: `audit-<mode>-sheet.jpg`, `all60-alive-0..4.jpg`, `hero-finale-sheet.jpg`.

## Defects found and fixed (draft 01M8XTYC3)

| # | Pri | Defect (evidence) | Fix |
|---|---|---|---|
| 1 | P1 | The My Town button vanished from the top row once a part was drawn, leaving a hole between Stickers and the dots (`before-L5-town-button-hole.jpg`) | The button stays in its place, dimmed; a tap there only wiggles it (`after-L5-town-button-dimmed.jpg`) |
| 2 | P1 | Picture 30 (garden arch): a bare cream slab under the arch ran down behind the task chips to the screen bottom, like placeholder art (`before-L30-arch-slab.jpg`) | Stepping stones, drawn in `live()` (`after-L30-arch-stones.jpg`) |
| 3 | P1 | Picture 40 (igloo): the drawn snowflake zigzag stayed in the sky as a stray white line after the flake fell (`before-L40-igloo-zigzag.jpg`) | The zigzag fades out as the flake drops (`after-L40-igloo.jpg`) |
| 4 | P2 | Picture 31 (gate): the waiting sheep were cut by the right screen edge (`before-L31-sheep-cut.jpg`) | The flock starts 40-60 px further in (`after-L31-sheep.jpg`) |
| 5 | P2 | Picture 35 (trough): pig and sheep half off screen (`before-L35-animals-cut.jpg`) | All three wait in front of the barn, on screen (`after-L35-animals.jpg`) |
| 6 | P3 | `lib.share` sent text without a title | Adds the game's title |

Root cause of #2: on tall screens the ground below the picture repeats, column by column, the most common colour of
the picture's bottom 300 rows (`columnStrip`). A tall object painted in `back()` wins that vote and turns into a strip
down to the screen edge. Objects near the ground belong in `live()`.

## Remaining critique (not changed this round; ranked)

1. P2 art direction: the action sits in a band at 55-70% of the screen; the top 40% is plain sky during drawing and
   the bottom 25% is empty lawn or floor. The friends are small (~70 px on a 360 px screen). A 1.2x scene zoom on tall
   phones would read better, but every guide and tolerance would move, so it needs its own round.
2. P2 "your line becomes the part": several results read weakly at phone size: the frisbee (pic 2) and key (6) as
   blobs, the train track (10) as a brown line with no sleepers, the wave (21) as a rope floating over the sea, the
   gate (31) as a brown smudge, the raincoat (19) as yellow on a yellow chick.
3. P3 overlaps: the tunnel line covers Patch's face in picture 5; three waiting penguins overlap in 40; in My Town a
   lamppost crosses a freshly arrived rare friend (`note-town-lamp-duck.jpg`, may be its fade-in) and the Brightbrook
   sign is cut at the scroll edge while a building rises (`note-town-sign-edge.jpg`).
4. P3 HUD: three badges at once (gift on Stickers, star on My Town, heart on Share); the FTUE coach hand sits over the
   button's word (the word is redrawn on top, so it stays readable); the book's Back arrow is not mirrored in Arabic.
5. P3 "My Town N friends" counts rescued friends only, while background townsfolk also walk the street, so a new
   player sees more animals than the count.
6. Retention `[DESIGN CHOICE]`: D1-D7 is covered (seven-day gift, picture of the day, tasks); D8-D30 rests on 14 daily
   pictures that repeat and mirrored replays of the 60. A weekly themed set would give a reason to return past day 14.
   The weekly leaderboard (total stars) and saves are in place `[DESIGN CHOICE]`, backed by `[SEEN]` app top-picks
   champions with save + leaderboard (playbook §0.1).

## Tools changed

- `touch-check.js`: `VH=640` runs the short phone, and the mode line names the real height.
- `hero-shots.js`: taps Next on the last wall (the wall stopped auto-advancing); it timed out before.
