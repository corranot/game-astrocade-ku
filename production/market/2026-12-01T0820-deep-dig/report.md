# Astrocade backend deep dig, 1 Dec 2026 (08:15-09:20 UTC)

Asked by Larisha (1 Dec 08:16 UTC, 15:16 WIB): "cek detail backend astrocade lengkap, gali sangat dalam semua info
apapun, analisis detail mendalam semua pola algoritma terkini untuk strategi yang harus diterapkan ke game2 kita
kedepannya". Builds on the 30 Nov dig (`../2026-11-30T1000-deep-dig/report.md`, playbook §14) and does not redo it.
Read only: guest requests at about one per 0.3-0.5 s, owner analytics read in her signed-in Chrome, no game touched.
Every claim is marked **SEEN** (measured in this round) or **INFERRED** (our reading).

## Sources

| Data | How | File (`data/`) |
|---|---|---|
| Statsig dynamic configs (77) + 2 layer configs, home page as Android guest | Playwright capture (`cap.js`), diffed with 29 and 30 Nov | `statsig-key-configs-2026-12-01.json` |
| All 24 home rows, 6 device languages, seed 99 (same as 30 Nov) | `lang.js` | `rows-6-languages.json.gz` |
| 10 theme rows x en/id/es x 5 random seeds | `seeds.js` | `rows-seeds.json` |
| **App platforms**: 8 rows x 60 fresh guests (android/ios x en/id x 15), up to 3 pages each | `app.js` | `app-rows.json.gz` |
| Web vs android vs ios, 5 rows, same seed | inline | `platform-compare.json` |
| Players' Choice, 25 random seeds each en/US and id/ID | `pc.js` | `pc.json` |
| Discover More + Recommended For You, 12 seeds x 4 languages | `tr.js` | `tr.json` |
| Swipe feed: web US 25 guests, web ID 25, android 15, ios 10, 3 pages each | `feed.js`, `feed2.js` | `feed-*.json` |
| Our 66 games, public record (plays, shares, cover type, publish times) | `ours.js` (`v3/games?gameId=`) | `ours-public.json` |
| Owner analytics, all games: daily plays 25 Nov-1 Dec, CTR 27-30 Nov, p50/p75 and >5 min share (7 d) | `/v3/analytics` in her Chrome, page headers replayed | `analytics-7d.txt` |
| Top-100 young risers' remix bases | `remix.js` | `remix-top.json` |
| "Party" (multiplayer) row | server-rendered page + feed API on every platform | `mp.txt`, `mp-ids.txt` |

## 1. What is new since 30 Nov

| # | Finding | Kind |
|---|---|---|
| 1 | **The Android and iOS apps run a different recommender from the website.** Every earlier row read (ours and the dashboard's) was `x-app-platform: web`, which is one cell: `beam-web / stream`, `realtime_gameplay_trigger: false`. App guests are split over at least five experiments: `recsys-long-time-holdout-backtest / rebeam` (about half), `new-beam-app-v1`, `beam-ranker-v2` (arms `gallery`, `short`, `w2`, `control`), `recsys_reranker_recipes_v2` (arms `semantic-code`, `semantic-code-skipped`, `skipped-neighbors`, `control`), all with `realtime_gameplay_trigger: true`. Same seed, same row: web and app share 0 of 30 Trending games and 6-14 of a theme row. | SEEN |
| 2 | **On the app our games are almost invisible.** 480 app row reads (60 guests): ours appeared 6 times, all Dum Biryani in Cooking (#41-48). Ice Cream Roll Art (web Cooking #53-61), Reel & Hatch (web Farm #13-17) and Tiptoe & Hatch (web Incremental #64-80) never appeared. App swipe feed: 0 of 594 cards (web: 3 of 1,460). App rows are shorter (Discover More, For You, Players' Choice 10-13 per page; theme rows 40-80) and older (median 44.5 days, 26K plays). | SEEN; "the app favours older proven games" INFERRED |
| 3 | **Our account is falling fast**: 76.0K plays (27 Nov), 68.0K, 53.2K, **43.1K (30 Nov)**, -43% in 3 days. Draw It Alive 33.0K to 23.9K, Soap Carving 24.6K (27 Nov) to 8.5K, **Rub It Away 10.0K to 3.5K** (-48% on 30 Nov alone), Reel & Hatch 1.85K to 0.90K. The 30 Nov updates (Draw chapter 9, Rub and Soap before/after + French) did not stop it. | SEEN; cause INFERRED (§3) |
| 4 | **Reel & Hatch is back in the English rows.** Over 5 random seeds it is in en Farm 4/5 (#15-17), es 4/5, id 5/5, plus ar, fr, pt. The 30 Nov "id only" reading is over. Its plays still halved (§3), so the English label was not the whole story. | SEEN |
| 5 | **A single-seed row read is not a measurement.** With the same seed as 30 Nov, only 34% of the en theme-row catalogue stayed (48-54% for other languages). With one seed Ice Cream looked gone from en Cooking; with 5 seeds it is there 3/5. `tools/row-language-check.js` uses one seed, so its "absent" means little; read 5 seeds before calling a game out of a row. | SEEN |
| 6 | **Self-remix sequels are the biggest pattern among risers.** 47 of the top 100 games under 7 days are remixes, and **29 of those 47 remix the same creator's own earlier game**: Dress up Showdown (358K) spawned Gothic Style 21.5K/day and Empress & Goddess 16.4K/day; Oreo Master (357K) spawned Nutella Master 10.7K/day; Pikachu Cozy Cabin (226K) spawned Christmas Cabin 8.7K/day; Burger and Sandwich Runner (192K) spawned Cake Runner 7.5K/day; Zoo Zen spawned Wild Ages Zoo 6.3K/day. Our own precedent: Splash Master #2 has 154K plays. | SEEN; mechanism INFERRED (§2) |
| 7 | **Players' Choice**: the same ~10-game core in 25/25 draws per language. "+1 Ride and Slide" is in 22-23 of 25 draws at 58K plays and 4.1 days old: it entered right after crossing 50K. Abandoned Waterpark fell from 10 of 40 draws (29 Nov) to 1 of 25. None of ours in 50 draws. | SEEN |
| 8 | **The multiplayer row is now labelled "Party"** (page title "Party Games"). Still 20 of 20 games by standardcombo, all "<Thing> Party" 1-4 players on one screen, published 20-25 Nov, **44K-123K plays each in about 10 days**. The feed API returns the row empty on web, android and ios, and the list is in no Statsig config or client JS: it is built server-side. | SEEN; "a hand-picked list" INFERRED |
| 9 | **Covers (static vs GIF): no lift visible after one day.** The 53 games now on a static webp cover lost 22% from 29 to 30 Nov (Rub excluded); the 9 still on GIF lost 14%. CTR moves both ways (Cozy Room 0.78 to 0.48, Splash Master #2 0.36 to 0.50). The 9 GIF games are exactly our top earners (Draw, Soap, Paws, Ice Cream, NEKO, Pin, Reel). | SEEN; too early to judge, read again 2 Dec |
| 10 | **Ranking config unchanged.** All 77 Statsig dynamic configs are byte-identical to 30 Nov (and the 72 old ones to 29 Nov): gate 200 plays / p50 40 s, gallery p50 x1 + significant-play rate x1 + feed CTR x0.2, Players' Choice 50K floor, search 500-play floor, Beta row 150 plays (still served empty). | SEEN |

## 2. The model, updated

1. **Two worlds: web and app.** Web home rows are one deterministic-per-seed cell. App rows are an experiment zoo
   that re-ranks in real time after each game played (`realtime_gameplay_trigger`), with arms that rank by
   "semantic code" (INFERRED: an embedding of the game's code/content) and by "neighbors" (co-play). Larisha tests
   in the Android app, so the app is the view that matters for her and probably for most players (app share of
   traffic is not exposed; INFERRED from "Get App" prompts and the app-only experiments).
2. **The app shows fewer, older, proven games.** Theme rows cut at about 40-80, Discover More / For You / Players'
   Choice 10-13 per page, median age 44.5 days. A game in the web top 100 can be absent on the app. INFERRED: our
   traffic is now mostly the swipe feed and post-game neighbour slots, not rows, on both web and app.
3. **Feed waves decay.** Feed cards 1-20 have a median of 114-126K plays; cards 41-60 a median of 32K and 43% under
   7 days old (SEEN, unchanged). A young game gets an exploration wave, then has to hold its scores against proven
   games. Our hits rose on 26-28 Nov and are decaying 15-50% a day (SEEN); INFERRED: they are losing the comparison
   with 100K+ proven games on p50 and significant-play rate, not being punished.
4. **Sequels restart the clock.** A new game id gets the full cold start again: play boost up to 5K plays, update
   boost for 30 days, a fresh exploration wave (SEEN in config). INFERRED: a self-remix of a proven game also lands
   next to its parent in the co-play and "semantic code" neighbourhoods, so it inherits an audience that already
   liked the concept. All 29 sequel risers used the remix link (`isRemix`, `baseGameId` = own game); none of the
   top sequels is a plain new game, so the remix route is the proven one. Curated rows dedupe remix families
   (`remix_family_dedup`), so parent and sequel do not crowd one curated row (SEEN config).
5. **Players' Choice is a fast lane once past 50K.** "+1 Ride and Slide" and VERITY CITY entered within hours of
   50K; Waterpark rode it to ~60K/day and is already rotating out (SEEN). Score = 15 x retention + 10 x share of
   sessions over 5 min + 0.033 x p50 + 0.01 x p75 (config, unchanged).

## 3. Our games now (owner analytics, read 08:50 UTC)

| Game | Plays 28 / 29 / 30 Nov | p50 / p75 (7 d) | > 5 min | Shares per 1K | Note |
|---|---|---|---|---|---|
| Draw It Alive | 32,973 / 28,407 / 23,920 | 87 / 185 s | 12.8% | 9.7 | 55% of account; clone "Complete the Drawing" 55K/day, 18 shares per 1K |
| Soap Carving | 14,466 / 8,689 / 8,479 | 70 / 140 s | 7.2% | 36.9 | flat since 29 Nov |
| Rub It Away | 9,996 / 6,770 / 3,508 | 84 / 171 s | 10.0% | 47.8 | CTR 0.53 to 0.46, steepest fall |
| Paws & Chaos | 1,623 / 1,725 / 1,485 | 60 / 113 s | 4.7% | - | holding |
| Reel & Hatch | 1,847 / 1,853 / 901 | **111 / 262 s** | **20.5%** | 24.7 | best session profile we have; 43,061 plays, 6.9K short of 50K |
| Ice Cream Roll Art | 1,222 / 1,165 / 872 | 107 / 220 s | 15.0% | - | |
| Grab and Park | 601 / 515 / 654 | 64 / 132 s | 8.6% | 35.6 | steady |
| NEKO ZOOMIES | 654 / 634 / 574 | 67 / 133 s | 6.1% | - | |
| Pin & Bloom | 870 / 549 / 311 | 73 / 141 s | 6.7% | - | |
| Block Smash Crew | 166 / 317 / 297 | 101 / 204 s | 12.5% | - | out of every row in 5 seeds |
| 7 launches of the last week (Mow Mow, Snowy, Wonder Sprout, Meteor Gems, 2 x 50 Ways, Get Off My Grass!) | 0-203 a day | 31-61 s | 0-9% | - | none past cold start |

Two new private games are pending first review: Mega Dozer and Mutant Lab (SEEN, `list_my_games`).

## 4. Strategy, ranked by expected plays (whole team)

1. **Sequels of our proven hits, as self-remixes** (Creative, Retention, Data). Biggest lever on the platform this
   week (29 of the top 47 young remixes; 6-22K/day each). Candidates by proof and fit: **Draw It Alive 2** (a new
   picture pack, e.g. winter/holiday), **Soap Carving 2**, **Rub It Away 2**, **Splash Master #3**, **Paint Peekaboo
   2**. Same core and controls, new theme and content, made with `remix_game` from our own game so the family link
   exists. Each is a new game: Larisha's approved plan first (CLAUDE.md). Space them (creator dedup and our 24 h
   tempo); one family member at a time per week. Holiday titles alone do not win yet (median 173 vs 237 plays/day
   for non-holiday young games), the proven base does.
2. **Defend Draw It Alive's share of the draw genre** (55% of our plays). The clone has 3x the pictures (145 vs 45)
   and twice our share rate (18 vs 9.7 per 1K). Keep a chapter every 3-4 days inside the update window (about 18
   days left), make the reveal share-worthy (share button on the result, before/after card), and say the picture
   count in the description. A Draw sequel (item 1) doubles our presence in the same neighbour cluster.
3. **Get Reel & Hatch to 50K and into Players' Choice** (Retention, Data). It has our best session profile (p50
   111 s, 20.5% over 5 minutes, both above any of our hits) and needs 6.9K plays. At ~0.9K/day that is about a
   week; its update window closes ~3 Dec. One real update before then (a return reason, a daily reward, and the
   farm loop past minute 5) both lifts its scores and uses the last of the boost. INFERRED payoff: Players' Choice
   members run 20-60K/day.
4. **Fight the decay of Rub It Away and Soap Carving with the score inputs, not covers** (Retention, UX). Both are
   past 50K but their scores are below the Players' Choice core. The lever is the share of sessions past 5 minutes
   (Rub 10%, Soap 7%) and next-day return: chain jobs under one bar, a saved collection, a daily new item. Leave
   their GIF covers alone until the 2 Dec cover read says statics help.
5. **New games: local multiplayer "Party" and the week's genres** (Creative, Data). The Party row's 20 games made
   44-123K each in ~10 days, so 1-4 player one-screen games earn. Larisha's standing rule keeps Jelly Bump Party
   private until the row has other creators; the row is server-built and looked hand-picked (20/20 one creator),
   so waiting may never meet the condition. That is her call: the coordinator should show her these numbers.
   Other new concepts from this week's risers: restoration/cleaning sims, glow-up and dress-up story series, kid
   role-play, rescue and care, draw/connect 2D puzzles, blocky crafting. Every new game still needs her approved plan.

Also: keep the five-language localisation (unchanged rationale, §14); measure rows on the **app** (android, 5+
guests) and with **5 seeds** from now on; the snapshot workflow missed 00:02 and 06:02 UTC today (ran 08:16).

## 5. Open questions for the next dig

- What share of plays comes from the app vs web (not exposed to creators; watch for a platform split in analytics).
- Whether the "semantic code" reranker reads code, description or both (would change how we write descriptions).
- The 2 Dec cover CTR read (static vs GIF) before any further cover change.
- Whether the first sequel we ship gets the parent's neighbour traffic (measure entry-feed neighbours on day 1).
