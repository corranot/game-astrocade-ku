# App cooking row: what the top games share, and the update plan for our three cooking games (1 Dec 2026, 12:00 UTC)

Ask: win the Astrocade app (android/ios) Cooking row with Dum Biryani, Martabak Master and Ice Cream Roll Art (rule
of 1 Dec: plays on the web AND the app). SEEN = measured here; INFERRED = our reading.

## Method

`data/cooking-row.js`: the Cooking row for android, ios and web x en, id x 5 fresh guests with random seeds, 2 pages
each (30 reads). Raw cards in `data/rows.json`. First-publish dates from the public game pages.

## Findings (SEEN)

- **App row is old and proven.** 162 distinct games over 20 app reads; median 48 days old, median 14K plays; 40%
  remixes. Most-shown: Snow Camp Tycoon (263K), Bistro Dash, Reef Burger (136K), Sweet Swirl Studio, Puff-Puff
  Master, MASTER CAKE (922K), Astro Wedding Cake Studio (241K, #1).
- **Title words** across the 162: master 30, cake 15, cooking 14, simulator 14, pizza 13, tycoon 11, food 10,
  chef 9. Two patterns hold the #1 slots: "<Dish>: Cooking Simulator" (Nihari, Butter Chicken & Naan, Beef Korma &
  Paratha, Shawarma: all desi/Middle-Eastern dish sims, Dum Biryani's neighbours) and "<Dish> Master" (Seafood
  Jollof Rice Master, Udon Master, Hotpot Master, Puff-Puff Master).
- **Our titles already fit.** "Dum Biryani: Cooking Simulator" and "Martabak Master: Street Food Chef" match the two
  patterns. "Ice Cream Roll Art: DIY ASMR Maker" is the only one without a cooking word; its description has none
  either (Dum's and Martabak's say "Cook ...").
- **Our standing in this read.** App: Dum Biryani once in 20 reads (ios id #30). Web: Ice Cream 9 of 10 reads
  (#52-63), Dum en #74 once, Martabak id #90 once.
- **Not exposed:** session length of other games and their update cadence (`lastPublishedTimestamp` is not on
  guest cards). So "content cadence" can't be read from the row.
- **Age vs update boost** (playbook §1, config): the update boost applies only to games up to 30 days old.
  Ice Cream 8.3 days (first publish 23 Nov) gets it; Dum Biryani 54 days and Martabak 70 days do not.
  Last publish of all three: 30 Nov 11:12 UTC (French), so the 24 h gap has passed.

## Plan (INFERRED)

1. **Ice Cream Roll Art, the main update** (young, ~0.8K plays/day, deepest sessions of the mid tier, gets the update
   boost): a Recipe Book of named signature recipes served as special orders, with a stamp per recipe learned and a
   reward for the full book; a 5-minute goal and a return reason. Description gains a plain "cooking game" identity
   for the app's semantic match. Title stays (no rename: titles carry the click, and the owner set them).
2. **Dum Biryani**: two new regional biryanis (8 in all) on the same loop, with their own garnish, and collection
   progress. No update boost, so the aim is longer sessions and a reason to come back.
3. **Martabak Master**: a new sweet-martabak recipe pack with a Recipe Book goal and reward. Same aim.

Each goes through coordinator review first, then one publish per game. Measure with the daily visibility run:
app appearances per 100 reads in Cooking, before and after, per game.

## Interim read, 2 Dec 2026 02:00 UTC (after the 1-2 Dec tap-lock and polish publishes)

Same tool and sample as the baseline: android, ios and web × en, id × 5 fresh guests, 2 pages. Data:
`data/2026-12-02T0200/rows.json` (game ids in row order per read).

| Surface | Reads | Dum | Ice Cream | Martabak |
|---|---|---|---|---|
| App, baseline (1 Dec) | 20 | 1 | 0 | 0 |
| App, now | 20 | 2 (#33 android en, #31 ios id) | 0 | 0 |
| Web, baseline (1 Dec) | 10 | 1 | 6 | 1 |
| Web, now | 10 | 1 (#88) | 9 (#59 to #71) | 0 |

The samples are too small to call a change; Dum published again at 01:56 UTC, so this read is before its
newest build. The planned re-read on 3 Dec 06:00 UTC stays the measurement.
