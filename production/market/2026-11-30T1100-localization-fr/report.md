# Five-language check of every live game, and French for wave 1 (30 Nov 2026)

Ask: every public game in en, id, es, ar, fr (Astrocade's five curated languages, deep dig PR 402), English
title and description. Coordinator decision: wave 1 = the 16 games with the most daily plays (plus Draw It Alive,
Rub It Away and Soap Carving, whose drafts other threads own); the ~30 tail games wait until wave 1 shows up in
French rows, since the French payoff is INFERRED, not measured.

## Method

1. `tools/live-capture.js` on all 60 of our public games (the 3 games not made in this project left alone):
   served srcdoc + the host's RUN_WITH_CONFIG (game strings often live in `gameConfig`).
2. Static scan (`data/langscan2.py`, output `data/static-scan.txt`): language-keyed tables, language lists,
   Arabic glyph count.
3. Dynamic check (`tools/lang-probe.js`, output `data/lang-probe.jsonl`): the captured game run with device locale
   en-US / fr-FR / es-ES / id-ID / ar-SA; a locale whose drawn texts equal English's is untranslated. SEEN.

## Findings (SEEN)

- Almost every game ships en, id, es, ar, hi, vi, bn ("7 languages" rule from Nov). **French is the gap**: a
  French device gets English in 50+ games.
- Already French: Reel & Hatch, Escape the Hippo Warden, Juice Face Slice, Giant Snowball Smash, Titan Gates (the
  25-language set), FLOW STATE (no Arabic), Paint Peekaboo (partial).
- English-only or nearly (tail, deferred): Mega Hammer Royale, Pet Smile Clinic, Pixel Blast, Frosty Heist, DIY
  Squishy Studio, Aurora Heist, Winter Toy-Box, Asteroid Wars (es/id/pt only). Pin & Bloom had en/es/id/pt only.
- All titles English; descriptions English since the 30 Nov fix of the 3 Indonesian ones.

## Wave 1 result

| Game | Draft | Notes |
|---|---|---|
| Paws & Chaos | published ~11:05 UTC | tutorial paw label padding fixed for all languages; id label reworded |
| Ice Cream Roll Art | published 10:56 UTC | test expects 8 languages |
| NEKO ZOOMIES | published 10:56 | repo stale vs live: draft built from live copy |
| Block Smash Crew | published 10:56 | |
| Pin & Bloom | published 10:56 | + Arabic (RTL text only); button labels now shrink to fit (es/id overflowed live) |
| Grab and Park | published 10:56 | GRAB/BOOST stay English (compiled core knows 7 languages) |
| Cozy Room Designer | published 10:56 | weekly theme chip was half English in every language ("mignon Week"): fixed |
| Splash Master #1 | published 10:56 | font lacks œ: "oeuf" spelling |
| Dum Biryani | published 10:56 | subset font lacked œ ’: fuller Baloo 2 swapped in |
| 3D Date Stylist | published ~11:00 | font fix; title width cap; subtitle keeps the theme on one line |
| Splash Master #2 | published 10:56 | chips shrink to fit 8 |
| Tiptoe & Hatch | published 10:56 | saved 7-language orders kept, fr appended |
| Blueprint Builder | published 10:56 | |
| Martabak Master | published 10:56 | language lists dropped English when the language came from the device (live bug): fixed |
| Tame a Dragon | published ~11:02 | font lacked Œ/œ: glyphs added; button label shrinks to keep 8 px |
| Toybox Town | published 10:56 | |
| Draw It Alive / Rub It Away / Soap Carving | in their owners' drafts | Rub needed glyphs for ç î ï È Ç œ ’ |

Crops of the longest French strings at 360x780 (2x): `crops-fr-360x780-2x.jpg`.

## Lessons

- Adding a language is mostly fonts and lists, not strings: 5 of 19 games had subset fonts missing œ or ’, and 4
  had language-count logic (`=== 7`, "all except the first") that broke or was already wrong.
- A screenshot of the first frame can be a tutorial dim, not a fade: shoot after the tutorial settles.

## Next

- `tools/row-language-check.js` in 6 languages after the publishes are served.
- Wave 2 (tail) once French rows show wave-1 games.

## Row baseline before the French publishes (deep dig crawl, 30 Nov 10:00 UTC, all 24 rows, 6 device languages)

Of the 19 games with new French, only these sat in any home row (position):
Block Smash Crew action es 52 / ar 63, arcade en 57 / id 59 / fr 57; Ice Cream Roll Art cooking en 48 / id 48 / es 50 /
ar 55 / fr 49; Tiptoe & Hatch incremental en 72 / id 77 / ar 74 / fr 77 / pt 80; Martabak cooking pt 79, zen en 95;
3D Date Stylist rhythm es 23; Draw It Alive puzzle en 91 / es 88. All 16 wave-1 publishes were served by 11:27 UTC
(`unpublished_edits` false). Recheck: 1 Dec 11:30 UTC, same crawl, French rows first.
