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

## What the games at the top of the row have in common (2 Dec 2026 02:00 UTC read, all INFERRED)

Read-only comparison of the games the Cooking row ranks highest against the rest of the pool, from the
same 30 reads (`data/2026-12-02T0200/rows.json` plus the feed fields plays, created, likes, shares).
These are correlations in a small sample, not platform gates: the recommender's inputs are not exposed
(UNKNOWN), so none of this is a rule to design around.

| Group | Median plays | Median age (days) | Likes per 1k plays | Shares per 1k plays |
|---|---|---|---|---|
| App, top 10 positions | 46,074 | 36 | 18.4 | 3.6 |
| App, whole pool (153 games) | n/a | n/a | 17.7 | 4.2 |
| Web, top 10 positions | 22,402 | 9 | 17.2 | 3.1 |
| Web, whole pool (301 games) | n/a | n/a | 15.0 | 4.8 |
| Dum Biryani | 52,637 | 55 | 13.1 | 26.1 |
| Ice Cream Roll Art | 6,589 | 9 | 11.2 | 41.9 |
| Martabak Master | not in any read | | | |

- The app pool is narrower and steadier than web: 30 of 153 app games appear in at least half the app
  reads; web has 84 of 301. The app's top 10 are older and larger (median 36 days, 46K plays) than the
  web's (9 days, 22K plays). INFERRED: the app favours proven games and the web gives new games a turn.
- Our three games share far more than the pool (26 and 42 shares per 1k plays against about 4) but like
  less (11 to 13 likes per 1k against 15 to 18). INFERRED: likes per play is the one ratio where we trail
  the games above us; it is the runner-up lever after the 3 Dec re-read, not a change to make now.
- Top creators on app reads: QuietLoop 6 games, txz570 5, CrazyHaribo 5. Row placement is spread over
  many creators; no single creator holds the app row.

Recommendation (#1): keep the 3 Dec 06:00 UTC re-read as the measurement and change no cooking game for
plays before it. Runner-up, after the re-read: a natural like moment on the result card (the satisfying
finish), never a prompt that blocks play.

## Read, 2 Dec 2026 12:05 UTC, and the next lever

Same tool and sample (android, ios, web × en, id × 5 fresh guests). Data: `data/2026-12-02T1200/rows.json`.

| Surface | Reads | Dum | Ice Cream | Martabak |
|---|---|---|---|---|
| App | 20 | 1 (#35 android id) | 0 | 0 |
| Web | 10 | 3 (#84, #85, #98) | 6 (#61 to #76) | 1 (#83 web id) |

`[SEEN: live /v4/feed reads above]` No change from the 02:00 read: the app row still holds our games only in its
tail. `[SEEN: owner analytics page astrocade.com/create/analytics, read 2 Dec ~12:10 UTC; benchmarks in playbook
§0.1, production JS 37svu44lwn72f.js]` Each game is scored against the platform's own benchmarks (TTFI under
5 s; FPS 40+ Optimal, 20-40 Moderate, under 20 Poor):

| Game | TTFI | FPS | Median session |
|---|---|---|---|
| Dum Biryani | 5.7 s (misses) | Moderate (misses) | not the weak point |
| Ice Cream Roll Art | passes | Optimal | 1:44 |
| Martabak Master | passes | Optimal | 1:17 |

**#1 recommendation `[DESIGN CHOICE]`:** fix Dum's load and frame rate first, since they are the only two
benchmarks any of the three games misses, and the platform logs both `[SEEN: FEED_GAME_FPS with fpsMin and
fpsStd, playbook §0.1]`. Whether the ranker weighs them is `[UNKNOWN]`. Runner-up `[INFERRED]`: longer
sessions for Martabak and Ice Cream (the modal session bucket is 2-5 min `[SEEN: playbook §0.1]`).

Dum round (2 Dec) `[DESIGN CHOICE]`, measured locally (SwiftShader, so relative only): three.js core now loads minified through an import map (122 kB less on the wire,
loader reaches 6% and 50% about 0.9 s sooner on a 4x-throttled phone profile); slow frames now cut
resolution before particles; a phone starts at 648p and climbs to 720p on the title only when it holds its
frame rate; shadows waiting to switch off mid-cook redraw every 4th frame instead of every 2nd. The rest of
the load is GPU shader and texture work, which software GL here cannot time; the next analytics read is the
measurement.

## 16:30 UTC 2 Dec: play-duration distributions (Ice Cream, Martabak)

`[SEEN: owner analytics page astrocade.com/create/analytics, past 7 days, "Show Benchmark" on, read 2 Dec ~16:30
UTC; shots in analytics-2026-12-02T1630/]` Bar heights read off the chart (±1 point); the benchmark is the page's own
dotted curve.

| Bucket | Benchmark | Ice Cream | Martabak (before the 16:27 publish) |
|---|---|---|---|
| <10 s | ~5% | ~4% | ~9% |
| 10-30 s | ~13% | ~15% | ~14% |
| 30-60 s | ~17% | ~15% | ~13% |
| 1-2 min | ~22% | ~22% | ~30% |
| 2-5 min | ~25% | ~28% | ~26% |
| 5-10 min | ~15% | ~12% | ~5% |
| 10 min+ | ~4% | ~4% | ~3% |

Ice Cream: median 1:43, P75 3:32, 6.3K plays (5.1K significant), TTFI 4.0 s, 0-interaction 9%. Martabak: median
1:18, P75 2:33, 574 plays (443 significant), TTFI 3.1 s, 0-interaction 3%.

- **Ice Cream follows the benchmark curve** within 3 points in every bucket. A touch bot playing its loop
  (first cup 23 s, full cups ~50 s, 6 s rating card that moves on by itself, gift box that opens by itself) found
  no point where play waits for the player. `[DESIGN CHOICE]` no change this round.
- **Martabak is heavy at 1-2 min (+8) and light at 5-10 min (-10).** A perfect bot needs ~123 s for night 1's three
  customers, after which the night summary waits for a tap ("Next night" or the shop). `[INFERRED]` the night-1
  summary is where most sessions end. The 16:27 publish (result card moves on by itself) does not touch that
  screen. Next round `[DESIGN CHOICE]`: the night summary leads straight into night 2 unless the player opens the
  shop. Measure with the next 7-day read.

## 03:00 UTC 3 Dec: cooking row re-read after the 2 Dec updates

`data/2026-12-03T0300/` (same script: `/v4/feed` category `cooking`, 5 fresh guests per platform and language,
2 pages each; `rows.json` is cut to position, id and plays). `[SEEN: live /v4/feed]`

| Surface | Reads | Dum Biryani | Ice Cream Roll Art | Martabak Master |
|---|---|---|---|---|
| App (android + ios, en + id) | 20 | 0/20 (baseline 1/20) | 0/20 (baseline 0) | 0/20 (baseline 0) |
| Web (en + id) | 10 | 0/10 | 2/10 (#69, #81, en) | 4/10 (#73, #77 en; #84, #84 id) |

App rows hold 33-42 games across arms `recsys-long-time-holdout-backtest/rebeam`, `recsys_reranker_recipes_v2`
and `beam-ranker-v2`; none of the three games is in them. The baseline's single Dum hit (android id #35) is gone.
On the web, Martabak appears in 4 of 10 reads (#73-84), where the 12:00 UTC 2 Dec read had it once (#83).
`[INFERRED]` one app hit in 20 at baseline is within guest-to-guest noise, so the app result reads as "not in
the app row before or after", not as a drop. The 2 Dec updates were about session length; their effect shows in
the 7-day duration buckets, which are the next read.

## 06:00 UTC 3 Dec: second re-read (scheduled)

`data/2026-12-03T0600/`, same script and sample. `[SEEN: live /v4/feed]`

- App (20 reads): Dum 0, Ice Cream 0, Martabak 0. With the 03:00 read: **0 in 40 app reads, 0 per 100 for all
  three**, against the 1 Dec baseline of Dum 5 per 100 (1 in 20) and 0 for the other two.
- Web (10 reads): Martabak 3/10 (#67 en; #76, #83 id), Ice Cream 2/10 (#73, #87 en), Dum 0/10.

Reading: none of the three is in the app Cooking row; Martabak holds on the web at 3-4 in 10 reads. `[INFERRED]`
the 2 Dec session-length updates have not moved app placement yet; the next measure is the 7-day duration buckets
on the owner analytics page.
