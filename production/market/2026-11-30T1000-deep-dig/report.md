# Astrocade backend deep dig, 30 Nov 2026 (09:45-10:30 UTC)

Asked by Larisha: "cek detail backend astrocade lengkap, gali sangat dalam semua info apapun, analisis detail
mendalam semua pola algoritma terkini untuk strategi yang harus diterapkan ke game2 kita kedepannya".
Read only, guest requests at about one per 0.5 s, no game touched. Builds on playbook §11-§13,
`../2026-11-29T1745-growth-levers/report.md`, `../2026-11-30T0240-boost/report.md` and
`../2026-11-30T0450-reel-language/`. Each claim is marked **SEEN** (measured now) or **INFERRED**.

## Sources

| Data | How | File (`data/`) |
|---|---|---|
| Statsig configs (77) and gates, home page as Android guest | Playwright capture of `/v1/initialize`, diffed against 29 Nov | `statsig-key-configs-2026-11-30.json` |
| All 24 home rows, read to the end, for device languages en, id, es, ar, fr, pt (same seed) | `lang.js` | `rows-6-languages-ids.json`, `games-seen.json.gz` |
| Row metadata (experiment, slate, pools, badges) for 16 row ids | `meta.js` | `row-meta.json` |
| Players' Choice, 25 random seeds each for en/US and id/ID | `pc.js` | `players-choice-50-draws.json` |
| Discover More and Recommended For You, 12 random seeds x 4 languages | `tr.js` | `trending-rfy-96-draws.json` |
| Swipe feed, 25 guests x 60 cards, US/en and ID/id; plus entry via Draw It Alive and Rub It Away | `feed.js` (29 Nov tool) | `feed-*.json(.gz)` |
| Our play counts | MCP `list_my_games` at 09:55 vs traffic snapshot 01:48 | below |
| Contest page | rendered | - |

## 1. What changed since the earlier digs

| # | Finding | Kind |
|---|---|---|
| 1 | **Every device language gets its own home page.** Same seed, same guest headers, only `client-device-language` changed: Discover More and Recommended For You share only 1-4 of 30 games between en and id/es/ar/fr/pt; theme rows share 13-50%. Guest id and country do not matter (three fresh en guests: 100% identical). | SEEN |
| 2 | **Non-English devices see a much bigger catalogue.** Union of all 24 rows: en 1,771 games; id 1,860, es 1,871, ar 1,867, fr 1,842, pt 1,875, of which **936-1,130 never appear on an English device**. Most of them are English-described games (Barbie Doll Cake, Rug Clean ASMR, Pro Real Soccer...). So this is not only a language tag filter: the ranking itself is computed per language. | SEEN; "per-language ranking" INFERRED |
| 3 | Mechanism in config: gallery `min_games_for_language_filter 50`, `fallback_language en` (gallery-v0-hybrid); home config the same keys with 5,000. A curated list exists per language for exactly **en, ar, fr, es, id**: Astrocade's five priority markets. | SEEN config; meaning INFERRED |
| 4 | **Reel & Hatch is still Indonesian-only** 4.5 h after the English description went live (05:39): in id Farm #17/52 only, in no row for en, es, ar, fr or pt. Its pace fell to about 215 plays/day (was 1,850). | SEEN |
| 5 | **Draw It Alive left the top rows**: 0 appearances in 48 Discover More and 48 Recommended For You draws (4 languages), Puzzle #91/96 (en) and #88/99 (es) only, absent from id/ar/fr/pt rows. Yet it still runs about **24.8K plays/day** (8.4K in 8.1 h), so its traffic now comes from the swipe feed and neighbour slots, not rows. | SEEN |
| 6 | The draw-a-missing-part genre is now the biggest on the platform: **Draw One Part** (CashFlowGames, 22 d) 108.8K/day, **Complete the Drawing** (now shown as TheOGmaker, a remix, 1.6 d, 90K plays) 56K/day, Draw It Alive 25K/day. The clone is in Discover More for en/id/es. | SEEN |
| 7 | Every row call now returns `expName beam-web`, `expGroup stream` and `experiment_data.hide_play_count: true`: guests see no play counts on cards in this cell. Social proof by number is gone; cover and title carry the click. | SEEN |
| 8 | Ranking configs are **byte-identical to 29 Nov** (all 72 old keys). 5 new keys only: email templates, a reserved-usernames list, a cost-based edit rate limit with a `shadowbanned` tier (0 budget), and an event relay in `us-west-2` **and `ap-southeast-1`** (Singapore: Asia traffic is now big enough for its own region). | SEEN |
| 9 | Platform size (contest page): 10M+ players a month, 220M+ plays a month (about 7.3M a day). Our ~45K a day is about 0.6%. | SEEN |
| 10 | The guest traffic snapshot workflow ran once (01:48 UTC) and **its 6-hourly schedule never fired** (no 06:02 run). Dispatched by hand at 09:58; see §6. | SEEN |

## 2. How distribution works now (the model, updated)

1. **Gate (unchanged).** 200 plays with median session under 40 s = dead (`288433364`). Cold insert into rows needs
   75 plays and p50 >= 40 s (7.5% of gallery slots, 25% of theme-row slots after the first card).
2. **Score (unchanged).** Gallery: p50 x1 + significant-play rate (90 s) x1 + feed CTR x0.2, GBDT ranker
   `production_fixed`, retrieval 2,500 then rank 300, Gumbel 0.3. Theme row entry: p50 >= 40 s and p75 >= 75 s.
   Players' Choice: 50K plays, then 15 x retention + 10 x share of sessions > 300 s + 0.033 x p50 + 0.01 x p75.
3. **Per-language leaderboards (new).** The same scores are ranked separately per device language, with a
   different eligible set. A game can be top-30 in Spanish and absent in English. Five languages get their own
   curated lists. INFERRED: the scores are measured on each language's own players, so a game ranks where its
   players are happy, and localisation decides how many leaderboards a game can climb.
4. **Boosts (unchanged).** Play boost peaks x1.2 at 5K plays, ends at 10K or 30 days. Update boost alpha 0.12,
   half-life 3 days, games up to 30 days old.
5. **Swipe feed (`feed-v0-d0-f1`, unchanged).** Cards 1-20: median 103K plays, 13 days old, 25% older than 30 d.
   Cards 41-60: median 31K plays, 45% under 7 days. US and ID guests share 305 of ~570 games. Our games: 4 cards of
   2,948 (Rub It Away only; Draw It Alive 0). Entry via a game gives its co-play neighbours first: entering on
   Draw It Alive serves Draw to Bathroom, Find The Brainrot, Perfect Pair, Happy Cup, School Rush (2D brain/draw
   puzzles); entering on Rub It Away serves the same cluster plus dig/sand toys.
6. **Players' Choice (unchanged config).** 104-106 distinct games in 25 draws per language; the same core of about
   10 games in almost every draw for en and id. Fastest entrant ever: **VERITY CITY** (open-world destructible city
   sandbox) at 2.8 days, 228K plays, in 23-24 of 25 draws. None of ours.
7. **Discover More / Recommended For You** are a rotating pool of about 200-230 games per language, 30 shown per
   visit (median age 18-30 days). A single "#6 in Trending" read is a moment, not a rank (lesson 67 confirmed).

## 3. What the winners do (games under 7 days old, ranked by plays per day, from 981 young games in rows)

| Plays/day | Age | Game | Pattern |
|---|---|---|---|
| 80.6K | 2.8 d | VERITY CITY | Open-world destructible city, vehicles, weapons (3D sandbox) |
| 55.7K | 1.6 d | Complete the Drawing | Draw the missing part (2D), 145 puzzles, shares 18.6/1K |
| 37.0K | 3.1 d | Abandoned Waterpark: Restoration Simulator | Pressure-wash restoration (3D), shares 21.7/1K |
| 28.8K | 3.0 d | 41 Ragdoll Executions (copy) | Ragdoll violence |
| 25.6K | 1.7 d | Glow Up Story 2 | Story dress-up makeover, likes 27/1K |
| 23.6K | 4.2 d | My Little Classroom | Role-play teacher, kid audience |
| 22.6K | 4.0 d | Kitten Princess Rescue | Rescue + clean + dress animal |
| 21.0K | 4.4 d | +1 Lazer Break The Wall | "+1" growth power fantasy |
| 19.4K | 4.0 d | Indonesia Flight Simulator: Jakarta to ... | Local-place simulator |
| 18.8K | 3.6 d | Who Made That? | Connect-the-pair 2D puzzle, shares 28/1K |
| 17.2K | 3.3 d | Save the Stickman from Bees | Draw-one-line 2D puzzle |
| 13.3K | 3.2 d | Sand Spill | Finger-dig toy, shares 29/1K |

Common traits (SEEN): concept readable from the title alone; first action is a single gesture; a big visible
transformation (clean, restore, glow up, destroy); one long content list (145 puzzles, 20 levels); 2D one-finger
puzzles and toys sit next to 3D sandboxes in the top. Remixes and copies of a hit get full traffic (Complete the
Drawing, a second 41 Ragdoll Executions). Our seven games released in the last week (Mow Mow Meadow, Snowy Snapshot,
Wonder Sprout, Meteor Gems, Get Off My Grass!, two 50 Ways) sit at 76-185 plays: none got past the cold start.

## 4. Our games now

| Game | Plays | Pace today (01:48-09:55 UTC) | Rows now (6 languages) | Boost window left (INFERRED from creation date) |
|---|---|---|---|---|
| Draw It Alive | 123,939 | ~24.8K/day | Puzzle en #91, es #88 | ~19 d |
| Soap Carving | 66,561 | ~8.1K/day | none | ~21 d |
| Rub It Away | 107,474 | ~3.8K/day | none | ~14 d |
| Paws & Chaos | 6,089 | ~1.4K/day | none | ~24 d |
| Ice Cream Roll Art | 5,535 | ~0.9K/day | Cooking #48-55 in all 5 languages tested | ~21 d |
| NEKO ZOOMIES | 2,602 | ~0.6K/day | none | ~24 d |
| Grab and Park | 27,421 | ~0.4K/day | none | over |
| Pin & Bloom | 4,818 | ~0.26K/day | none | ~17 d |
| Block Smash Crew | 839 | ~0.22K/day | Arcade #57-59 (en/id/fr), Action #52-63 (es/ar) | ~21 d |
| Reel & Hatch | 41,928 | ~0.2K/day (was 1.85K) | id Farm #17 only | ~3 d |
| Tiptoe & Hatch | 87,044 | ~0.07K/day | Incremental #72-80 in 5 languages | over |
| Martabak Master, 3D Date Stylist | 45K, 71K | <0.1K/day | Zen en #95, Cooking pt #79; Rhythm es #23 | over |

Players' Choice: none in 50 draws. Rub It Away (107K), Splash Master #1 (220K), Blueprint Builder (123K), RUN! Pet
Thief (113K), Paint Peekaboo (101K), Hero Bridge Royale (98K) and others are past the 50K floor; their scores, not
plays, keep them out (§11.2 formula: retention and 5-minute sessions).

## 5. Strategy, ranked (whole team)

1. **Make every game rank in five leaderboards, not one** (data science, localisation). English title and
   description stay the rule; in-game text auto-localised in at least en, ar, fr, es, id (Astrocade's own priority
   set), with Arabic right-to-left checked. Check row presence with all six device languages (the tool now does).
   INFERRED payoff: each language is a separate chance to place in its rows.
2. **Reel & Hatch: recover the English leaderboards before its boost window closes (~3 Dec).** The description fix
   is live but the language label has not refreshed. Recheck at about 05:40 UTC on 1 Dec (24 h after the publish).
   If it is still id-only, the next publish of Reel (any real fix) re-triggers classification; do not publish only
   to re-trigger it (one publish per round). Hypothesis (INFERRED, untested): the label may also read the game's
   wish history, which is Indonesian for Reel; if so, future wishes on any game should be written in English.
3. **Draw It Alive: defend with depth and a series.** It earns from the feed and the co-play neighbour cluster
   (2D draw/brain puzzles), not rows. Two of three draw games out-earn it 2-4x with more pictures (145) and higher
   shares. Keep chapters coming inside the boost window (19 days left, a 3-day half-life, so one update every
   3-4 days), make the picture count visible in the description, and push sharing at the reveal. A second draw-family
   game of ours would sit in the same neighbour cluster (INFERRED from entry-feed neighbours).
4. **New games: pick from what explodes in days, not from our own catalogue.** Our last 7 launches all stopped
   under 200 plays. The week's winners: restoration/cleaning sims, glow-up/dress-up stories, kid role-play
   (classroom, school day), rescue-and-care animals, draw/connect 2D puzzles, "+1" growth, local-place simulators,
   sandbox destruction. Every brand-new concept still needs Larisha's approved plan.
5. **Players' Choice targets: Rub It Away and Soap Carving first.** Both are past (or near) 50K and inside the
   boost window. The formula pays for retention (x15) and sessions past 5 minutes (x10), so the next update for each
   adds a reason to come back tomorrow and a goal that still pays at minute 5 (album, collection, chapters).
6. **Covers and titles matter more now** (play counts hidden on cards for guests, fast swipers see thumbnails).
   Covers stay Larisha's job; we only report CTR.
7. **Keep the guest traffic snapshot running** so every claim about "who is rising" has a 6-hour series behind it.

## 6. Tooling and housekeeping done in this round

- `tools/row-language-check.js` now crawls en, id, es, ar, fr and pt (was en and id), since every language has its
  own rows.
- The `Traffic snapshot` workflow (`.github/workflows/traffic.yml`, cron `2 */6 * * *`) had produced one manual run
  only; GitHub never fired the 06:02 schedule. A manual run was dispatched at 09:58 UTC. If the 12:02 schedule also
  does not fire, the cause is GitHub's schedule registration and the workflow needs a push touching it or a
  dispatch from the dashboard refresh task.
