# Soap Carving retention draft, round 2: words on every picture, tidy result and shelf (29 Nov 2026)

Follows `../report.md`. Fixes the eight findings of the visual review in one batch. Private draft
`01M8K1V8PHGJKF5A4N5HTR1TGX` on game `01M7XNBZ4G6HXCWJ8QW902Q4ES`, not published; live stays
`01M8DZA36NYC8Y693FBMZHDRPP`. The draft pulled back by MCP equals the upload set byte for byte.

## What changed

1. **Step row.** Every step picture has its word under it (Carve, Smooth, Stamp, Sparkle, Bath; Chop, Color, Stir,
   Scent, Pour, Cool, Pop out) in seven languages. The pictures are a little smaller so pictures and words fit between
   the top row and the instruction; the instruction and the soap did not move.
2. **Customer card.** Right column: the word Wants, the shape, then the extras asked for. Bottom row, one centred
   group: Pay, coin, amount.
3. **My Soaps.** Rows are placed for a short phone and spread upward on a tall one, so the screen is filled at any
   height; the wall ends on a ledge with the craft table below. Charms and Colors are named, the language button says
   Language over the current language and is centred when it stands alone.
4. **Opened gift.** A label names the kind (Stamp, Glitter, Gem, Soap color, or "+40 Coins") and a labelled Next button
   appears; a tap anywhere still continues. Shots 06 and 07 come from the real flow (45 s of real strokes fill the box).
5. **Daily bar.** Words and coin sit together at the far end, 24 px in, mirroring the gift picture at the near end.
6. **Result screen.** Stars, verdict and daily bar each have their own row above a smaller bowl (520 instead of 640);
   on a tall phone the rows spread into the room above.
7. **Coin fly-in.** Coins are drawn under the top row and slip behind the coin counter instead of stacking on it.
8. Also found while checking every screen: the tray's rows had no word. They now say Glitter, Gem and Stamp.

Not done, on purpose: the gift shows the kind, not a name per item. The 13 unlockable items have no names anywhere
in the game; naming them means 91 new translated strings for a label read once. Say so if names are wanted.

## Checks

- `playtest.js`: 222 of 223 passed on the last full run; the one failure was the Vietnamese tray word (82 of 76 px),
  shortened afterwards and not re-run in full. New checks: every new word translated and measured in seven languages
  (step words, card words, tray words, shelf and gift words), rows on the result screen never touch, step row sits
  between the top row and the prompt, shelf rows follow each other, Next and language buttons end above y 1088.
- `retain.test.mjs`, `soak.js` (14 soaps), `tools/astrocade-bundle-test.js` (started, no errors, 60 FPS, 197 KB) and
  `tools/ci-checks.sh` pass.
- First picture, median of 3, same method as round 1: 9 Mbps 1.05 s (live 1.07), 3 Mbps at 360x780 1.33 s (live 1.27),
  after the feed handover 1.04 s (live 0.99). Within run-to-run spread; no errors.

## Complaint checklist per screen

P = pass, n/a = does not apply to that screen.

| Screen (shots) | Word on each picture | Grid, margins | Text inside controls | Corners at 360x640 | Character reacts | Notes |
|---|---|---|---|---|---|---|
| Carving, first soap (01, 03, 13) | P | P | P | P | P | FTUE spotlight and Skip kept |
| Sparkle with tray (04) | P | P | P | P | P | row words new |
| Stamp tray (17) | P | P | P | P | P | right to left |
| Seven-step recipe (16) | P | P | P | P | P | |
| Result (05, 10, 14) | P | P | P | P | P | three rows above the bowl |
| Gift ready (06) | P | P | P | P | n/a | the three dots count taps, under "Tap the gift!" |
| Gift open (07) | P | P | P | P | n/a | kind and Next |
| Soap 2 with tasks (08, 11) | P | P | P | P | P | |
| My Soaps (09, 12, 15) | P | P | P | P | n/a | fills the height |

Whole game: FTUE pass (unchanged, skippable, saved). Music: code unchanged this round (`playtest.js` section 23 covers the recorded sounds);
loudness on a phone speaker was not measured here.
Still open: the make-from-scratch props (cubes, bottles, flowers) are named only by the step's instruction line;
phone FPS not measured.

## Shots

Full size (720 px wide) in `/mnt/project-files/soap-carving/retention/r2/`; this folder holds the same files shrunk
for the repo. 01, 02: the saved draft in the host page. 03 to 09: real play flow at 360x780. 10 to 12: Arabic.
13 to 15: Indonesian at 360x640. 16, 17: test fixtures. 18, 19: 2x crops of every changed control.
