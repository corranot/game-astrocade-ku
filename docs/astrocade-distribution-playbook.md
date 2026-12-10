# Astrocade distribution playbook

The goal of every Astrocade game is as many plays as possible, with no ceiling. This playbook says how
Astrocade decides who sees a game, and what we do about it at each step: concept, build, listing,
publish, update and growth. Read it before every concept, build, update and publish
(CLAUDE.md, Owner Preferences). Refresh it after each new backend dig.

Written 2026-11-25 by a simulated full studio team (game design, live-ops, data science, UA/growth,
ASO, art, engineering, QA), from these sources:

- `production/market/2026-11-20T0749/strategi.md`: the pipeline and the client signals.
- `production/market/2026-11-22-platform/bedah.md`: the full runtime, web app and Statsig dig.
- `production/market/2026-11-24T1035/bedah-backend.md`: the config diff, creator pay and feed fields.
- `production/market/2026-11-25T1244/`: animated covers, the top-24 covers, flags and traffic.
- `production/market/2026-11-26T1700-deep-dig/`: the deep dig of 26 Nov. Every home row read in full
  (1,800 games), the Players' Choice pool sampled 10 times, today's ranking configs and the $100K contest
  rules. Its findings are in §11, and they update §1.1, §3.1 and §10.
- `production/market/2026-11-28T2135-distribution-pdf/`: the owner's PDF of 28 Nov and its checklist per
  session bucket. Read `checklist.md` there with this playbook; it lists where the PDF and our digs differ.
- `production/market/2026-11-25T1630-distribution/`: a fresh guest capture for this playbook. It holds
  63 feed games with full fields and the theme taxonomy config.

**SEEN** means it is in Astrocade's code, config or responses (the file is named). **INFERRED** means it
is our reasoning from SEEN facts. **UNKNOWN** means we cannot check it from outside. Config names are
hashed, so the values are SEEN but our reading of what each one does is sometimes INFERRED.

---

## 0. The one-paragraph model

A new game gets a small test audience from cold-start slots: about 150 to 450 impressions in its first
day (SEEN, 20 Nov). If the median session at about 200 plays is under 40 seconds, the game is marked
dead and stops being served (SEEN `dead_game_config`). If it passes, it enters the quality pool and the
"players of X also play Y" neighbour pool, and it gets a play boost that peaks at 5,000 plays. From
there, session length, the share of long sessions, coming back and sharing decide how far it goes.
Thumbnail CTR matters, but it weighs a fifth as much as session length in the gallery score. **Plays
are won by the first 40 seconds of gameplay, not by the listing.** The listing only decides how many
people get to those 40 seconds.

---

## 0.1 Verified mandatory backend gates (`SEEN` only — no assumptions)

- **Last verified:** `2026-12-10` (auto-synced live snapshot: `docs/backend-seen-live.md`; latest manual captures: `2026-12-02T1315-full-backend-deep-dig`, `2026-12-01T1735-leanrea-deep-dig`, `2026-12-02T0615-new-game-brainstorm`, `2026-12-02T1145-gif-thumbnails`).
- Owner standing rule (2 Dec 2026): mandatory Astrocade platform requirements MUST use only directly verified backend configs, production runtime JS, or live API responses (`SEEN`). Where `docs/backend-seen-live.md` has a newer live verbatim value than a row below, `docs/backend-seen-live.md` wins. Never promote `INFERRED` assumptions, sample correlations, or internal heuristics into mandatory platform gates.

| Gate / Mechanism | Verbatim `SEEN` value / rule | Source |
|---|---|---|
| Cold-start / dead-game gate | `{"plays_threshold":200,"min_p50_secs":40}` | Statsig `CFG 288433364` (`docs/backend-seen-live.md`) |
| Gallery cold insert | `cold_game_lower_play_threshold:75`, `cold_game_min_p50:40`, `cold_game_insert_fraction:0.075` (up from `0.05` on 2 Dec), `cold_game_insert_protected_head:3`, `theme_row_cold_game_insert_fraction:0.25`, `theme_row_cold_game_insert_protected_head:1` | Statsig `CFG 338691910`, `CFG 3478718458` (`docs/backend-seen-live.md`) |
| Row play & duration floors | `max_plays_for_beta:75` (Lambda `CFG 2934266991` `max_plays:150`), `max_plays_for_new:150`, gallery `min_plays:150`, theme `min_p50:40` & `min_p75:75`, `featured_min_p50:50` (gone on 4 Dec 2026: CFG 3478718458 no longer has it, and `featured` left `row_order`), search `min_game_plays:500`, `min_games_for_language_filter:50` (gallery) / `5000` (home) | Statsig `CFG 338691910`, `CFG 3478718458`, `CFG 1005514169`, `CFG 2934266991` (`docs/backend-seen-live.md`) |
| Gallery score & priors | Gallery `score_p50_weight:1`, `score_spr_weight:1`, `score_feed_ctr_weight:0.2` (home `score_gallery_ctr_weight:0`); curated `sig_threshold:90s`, priors `p_sig:0.266`, `p_2nd:0.526`, `p_ret:0.177`; home diversity `spr_groups:[120s,300s]` | Statsig `CFG 338691910`, `CFG 3478718458`, `CFG 709560355` (`docs/backend-seen-live.md`) |
| Players' Choice (`top_picks`) | `min_plays:50000`, `retention_weight:15`, `deep_spr_weight:10` (`deep_spr_threshold_sec:300`), `p50_weight:0.033`, `p75_weight:0.01`, `knn_dedup:"dedup-description"` | Statsig `CFG 3478718458` (`docs/backend-seen-live.md`) |
| Launch & update boosts | `play_boost {peak_plays:5000, fall_end_plays:10000, max_multiplier:1.2, max_age_days:30}`; `update_recency_boost {alpha:0.12, half_life_days:3, max_age_days:30}` | Statsig `CFG 3478718458` (`docs/backend-seen-live.md`) |
| Creator, remix & theme penalties / dedups | `beta_min_day_n:1`, `beta_same_creator_penalty:0.25`, `beta_remix_penalty:0.9`, `creator_reduce_min_gap:3`, `remix_family_dedup`, `replay_reduce` (feed CFG 1881526868 not in the guest payload since 4 Dec 2026), drops for `ip`/`bigram`/`concept_tag`/`language_locked`, `hidden_theme_rows:["minecraft","chess"]`, `premium_row_dedup_themes:["chess","merge","creative","minecraft"]`; `minecraft` rubric flags `'Minecraft'`/`'craft'`/`'mine'` in 3D/voxel titles; `toys` forbids score, levels, fail state, shop, or leaderboard | Statsig `CFG 3478718458`, `CFG 1881526868`, `CFG 1130303889` (`docs/backend-seen-live.md`) |
| Server quotas, AI wallet & moderation | Free tier quotas (`CFG 1244603571`): `user:publishes:day:2`, `user:republishes:day:5`, `user:cover_photo_uploads:day:20`, `user:push:newgame:day:10` (plus `shadowbanned` tier); Creator AI Wallet (`CFG 2694162980`): `$1.00/1K` significant plays (`min_significant_plays:200`, cap `$200`); on-demand review trigger (`CFG 1533132705`): `trigger_min_plays:1000`, `trigger_24h_ratio:0.05`, `shadow_mode:true`; cover/profile moderation (`CFG 3530317660`): OpenAI `omni-moderation-latest` + AWS Rekognition (`min_confidence:80`) | Statsig `CFG 1244603571`, `CFG 2694162980`, `CFG 1533132705`, `CFG 3530317660` (`docs/backend-seen-live.md`) |
| Play count & active-time telemetry | `POST /games/{id}/plays` on Play tap or `instantPlayTrigger` (0-interaction sessions dropped); `GAME_INTERACTION_HEARTBEAT` every `5000 ms` (server `max_heartbeat_age_in_secs:15` `CFG 4241207897`, `debounce_time_ms:30000` `CFG 4018258202`; `ActiveGameSessionTracker` counts `onActivePlay` only when `sawHeartbeat && hadInput === true`); `GAME_PLAY_30S` at `active_ms >= 30000` with `gestures > 0`; `RECENTLY_PLAYED_MIN_PLAY_MS = 30000` | Production JS (`19nyn3kf0j8yr.js`, `0y644js3sinla.js`, `3z89zciikr11m.js`) + Statsig `CFG 4241207897`, `4018258202` |
| FPS, error & Web `capabilities` hard block | `FEED_GAME_FPS` logs `fps`, `fpsMin`, `fpsStd`, `fpsP50`, `fpsP90`, `fpsP99` (Analytics Optimal `40+`, Moderate `20-40`, Poor `0-20`); `console.error` emits `GAME_ERROR`; `163l_g10al3p5.js` mod `819997`/`532269` (`dpl=PROD-46722105511-1`) blocks `playContextCdnUrl` on Web if ANY of `haptics`/`motion`/`camera`/`mic` in `capabilities.needs` is `"recommended"` OR `"required"` (only `"optional"` or `{}` plays on Web) | Production JS (`163l_g10al3p5.js`, `0y644js3sinla.js`, `37svu44lwn72f.js`) |
| Retention windows & conversion ladder | Heartbeat triggers `D1 (24-48h)`, `D3 (72-96h)`, `D7 (168-192h)`, `D30 (720-744h)`; `PassbackSignalTracker` (`0y644js3sinla.js` mod `94481`, step `playMs <= 10000 ms`) fires ad passbacks: `Session40s`/`game_play_30s` `$0.10`, `Session5m` `$0.50`, `Session10m`/`SECOND_SESSION_WITH_PLAY` (`>=60s`, non-paid)/`OWNED_RETURN_D1_7`/`D8_30` `$1.00`, `OWNED_RETURN_*_5_MINUTES` `$5.00`, `15m` `$15.00`, `30m` `$30.00` | Production JS (`2fwjyxecs69yt.js`, `0y644js3sinla.js`, `09ktybnlp05-3.js`) |
| Retrieval, surfaces & taxonomy | Web feed `beam-web/stream` (`i2i_ratio:0.5`, `hide_play_count:true`), `weekly-leaderboard-2: tabs-default-weekly`, `leaderboard-share-experiment: share-to-compete-dynamic-thumbnail`, `share-on-replay: copylink`; active per-guest A/B tests `recsys_cold_games_v2` and `push_new_player_v2` (`continue` / `beat_score` / `creator`); curated `by_language` = `ar/en/es/fr/id` (`CFG 1653160424`); Android/iOS run separate recommenders (`new-beam-app-v1/new_beam`, `beam-ranker-v2`, `recsys_reranker_recipes_v2/G1F1-ranking-semantic-code`; `0/15` trending overlap with Web); seasonal rows `winter_2026` & `cat_mania` live `5/5` on Web+Android+iOS; LLM taxonomy (`CFG 2545188187`) scores 14 fields including `polish_level` (`high` cites juicy feedback, optimized loading, leaderboard support) | `exp-vardata`, live `/v4/feed`, Statsig (`docs/backend-seen-live.md`, `2026-12-02T1315-full-backend-deep-dig/report.md`) |
| Cover publishing (`set_thumbnail`) | `set_thumbnail` updates the draft only; public `thumbnailUrl` follows the published version and only reaches players when set BEFORE a `publish_game`; `15/15` Top-15 fastest non-owner games on 2 Dec use still WebP/IMG covers (`0/15` GIF) | Live `v3/games` (`2026-12-02T1145-gif-thumbnails/report.md`, `2026-12-02T1315-full-backend-deep-dig/report.md`) |
| Live Winner Stack Check (2 Dec) | `13/15` Top-15 daily winners & `8/10` App `top_picks` champions call `lib.saveUserGameState`; `8/10` App `top_picks` configure `leaderboard`, `10/10` are Original, `9/10` Three.js 3D, median `like% 1.93%` | Live `v3/games` + `full.json.gz` (`2026-12-02T1315-full-backend-deep-dig/report.md`) |
| Analytics published benchmarks (`37svu44lwn72f.js`) | Displayed by Astrocade UI: TTFI `< 5 s` (58%), FPS `40+` (80%), Feed CTR `> 40%`, modal session bucket `2–5 min` (25%) | Production JS (`bedah.md` §4) |

Everything outside this table (for example day-count launch spacing, target stage duration, title length,
or 80% significant-play targets) is `INFERRED` or an owner studio rule — never cite it as an Astrocade backend gate.

---

## 1. How ranking, recommendation and the feed work (data science)

### 1.1 The surfaces

| Surface | How games get there | Source |
|---|---|---|
| Swipe feed, guests (`feed-v0-d0-f1`, `dayN 0`) | Per 20 cards: neighbours of the game the user came in on (`d0_ranked_neighbors`), a seeded random quality pool (`stochastic_v0_quality`), and cold-start games (`cold_game_candidates`, about 3 of 20 slots) | SEEN 20 Nov and today: `algorithm feed-v0-d0-f1`, `featureSource databricks` |
| Swipe feed, logged in (`beam-web` stream) | Rank 2,000 then rerank 100; half item-to-item (`i2i_ratio 0.5`); history kept on the server | SEEN flags; the model itself is UNKNOWN |
| Gallery (home rows) | GBDT ranker (`gbdt-ranker`, 150 ms) over a score of p50 ×1 + significant-play rate ×1 + feed CTR ×0.2, minimum 150 plays, Gumbel shuffle per session | SEEN Statsig |
| Cold-start insert in the gallery | 5% of slots (25% in theme rows), not in the top 3, for games with at least 75 plays and p50 ≥ 40 s | SEEN |
| Theme rows (Action, Puzzle, Toys, Zen and more) | The game's theme comes from an LLM taxonomy run; the row needs p50 ≥ 40 s and p75 ≥ 75 s | SEEN `theme-taxonomy.json`, rows config |
| "New" and "Community Playtests" rows | At most 150 plays and at most 75 plays | SEEN |
| Players' Choice (top picks) | At least 50,000 plays; score = retention ×15 + share of sessions over 300 s ×10 + p50 ×0.033 + p75 ×0.01; a pool of up to 60, re-drawn often; each visitor gets 21 to 23 of it; near-duplicate descriptions are removed (`neighbor_model dedup-description`). Full detail in §11.2 | SEEN 26 Nov |
| "Start Here" (`fue_picks`) and the first-visit tag picker | New visitors can pick interest tags (Simulation, Sports, Creative, Arcade, Zen, Cooking...), stored in a cookie and sent as `fueTags`; up to 30 starter games | SEEN 26 Nov (experiment) |
| Shorts row (`shorts_jam_2026`) | A curated jam row in weighted mode: 144 game ids, each with a weight from 0.08 to 3.82 (`v3-score-2026-11-20a`); placed 5th ("gentle") or 3rd ("stepped up") for viewers with a short-form taste | SEEN 26 Nov |
| Search | Games under 500 plays never appear; name match 0.5, quality 0.7, plays 0.8 | SEEN |
| Jam rows ("Multiple Players", `shorts_jam_2026`) | Curated or contest entries | SEEN rows |
| Paid ads | Meta ad sets point at a few community games, which then get cold traffic | SEEN `adsets` |
| Home hero videos | 8 hard-coded game ids | SEEN, staff-picked only |

### 1.2 The gates and boosts, with numbers

| Rule | Value | What it means for us |
|---|---|---|
| Dead game | 200 plays with a median session under 40 s | The one gate that matters. 15 of our 17 games from 2 to 20 Nov stopped at 146 to 465 plays here |
| Gallery cold insert | p50 ≥ 40 s from 75 plays | The same 40 s, checked earlier |
| Play boost | Rises from 0, ×1.2 at 5,000 plays, ends at 10,000 plays or 30 days | The first 30 days and first 10K plays are the launch window. Do not waste them on a weak build |
| Update boost | α 0.12, half-life 3 days, only games up to 30 days old | An update brings a boost that halves every 3 days. It is for young games only |
| Theme row | p50 ≥ 40 s and p75 ≥ 75 s | The top quarter of players must play at least 75 s |
| Featured ("Recommended For You") | p50 ≥ 50 s | A higher bar than the gate |
| Gallery long session | 90 s counts as significant; priors p_sig 0.266, p_2nd 0.526, p_ret 0.177; shrinkage k=200 | Platform average: 27% of first plays pass 90 s, 53% play again, 18% come back. Beat these |
| Significant play (creator analytics, pay) | Over 30 s | Pay and the `game_play_30s` event use 30 s |
| Zero-interaction session | Not counted as a play | A play needs at least one gesture |
| Quota (free tier) | 2 new publishes and 5 republishes per day | Release plan limit |

### 1.3 What the gallery score actually measures (INFERRED from SEEN config)

The gallery configs score games on the cohort **"D0, non-iOS, first D0 play"**: brand-new users whose
first-ever game on Astrocade was this one. The three measured outcomes are a play over 90 s, a second
play and coming back (`p_sig`, `p_2nd`, `p_ret`). So the ranker rewards games that turn a stranger into
an Astrocade user. A game that is fun for 90 seconds and then makes the player want "one more" (of this
game or the next card) is exactly what it promotes. Two consequences:

1. The first 90 s are judged on players who know nothing: no tutorial text, no platform habits, often
   on Android web, often from an ad.
2. A natural "again" moment (replay, next level, a new item) inside the first 2 minutes feeds `p_2nd`.

### 1.4 Signals the client sends (training data)

SEEN in the web app's event stream (Kinesis via `edge.astrocade.com`, Amplitude). Whether each one
feeds the ranker is INFERRED, but the ranker can only learn from these:

- Impression with its source and position, and the game before it.
- Gesture counts and types (tap, drag, swipe, hold), time to first gesture, active milliseconds.
- Milestones at 30, 60, 300 and 600 s. `game_play_30s` is also sent to Meta and Google Ads as a conversion.
- FPS p50, p90 and p99 (measured from 5 s after `run`). Load times: context fetch, run, total.
- Swipe away, skip, like, bookmark, comment, follow, share, replay, "not interested" (flag exists).
- `GAME_ERROR` from `console.error`, window errors and rejections. External hosts the game calls.
- Statsig session recording runs for guests at rate 1, so staff can watch real sessions.

There are **no creator tags** on a game. Themes come from the LLM taxonomy (§3). Item-to-item
similarity most likely comes from co-play ("who played A also played B"), not from metadata (INFERRED).

### 1.5 Dedup: what gets a game dropped from curated rows

SEEN drop reasons and counts in one May run: `ip` 41 (brand IP), `creator` 33 (same creator within 3
slots), `bigram` 14 (look-alike titles), `concept_tag` 3, `language_locked` 2, `junk` 1, plus
`remix_family_dedup`. Theme rows hide `minecraft` and `chess`. In the beta row, remixes get ×0.9 and a
second game from the same creator ×0.25. **A brand name or a title that echoes another game costs reach
in the very rows that convert best.**

---

## 2. Winning the first seconds (art direction, UX, UA creative)

Thumbnails are Larisha's job. This section is guidance only. We never generate, propose or set one.

### 2.1 What the player sees, in order

1. **The card.** On the mobile web game page and in the feed, the cover sits as a card with a Play
   button. Behind it the game already runs, dimmed and muted (SEEN). The feed preview runs the real game.
2. **The first tap.** A tap inside the running preview counts as a play (`game_promoted`, SEEN). Tapping
   Play only unmutes (250 ms fade); the game is not restarted.
3. **The first 5 seconds.** Top games reach the first interaction in under 5 s (SEEN benchmark: 58% of
   sessions under 5 s). Platform target CTR is 40% of impressions.

### 2.2 Cover guidance (from the 24 fastest covers, 25 Nov)

- Title in huge, thick, outlined letters in the top 25 to 30%, often on 2 lines, with a short ribbon.
- One hero object or character in the centre, mid-action. Show the verb (smash, stretch, pour).
- Bright, saturated, high contrast. None of the top 24 had a dark cover.
- Promise variety with a small grid of items when the game has many ("20+ weapons").
- An "UPDATE" or "NEW" badge on a cover after a big update (the top game uses one).
- An animated cover is possible on the web card: a URL ending `.gif` animates; a `.webp` animates
  only outside `/assets/images/`. It moves only after the player rests on the card for 500 ms, so the
  first frame must work alone. 1 of 63 feed covers today is a GIF ("Dress To Impress"); a moving cover
  stands out. Upload route and limits: `production/market/2026-11-25T1244/bedah-backend.md` §1.
- New in today's sample: 47% of the fastest quarter use a cover uploaded by the creator, against 15% of
  the rest (SEEN in `feed-stats.json`, 63 games, small sample). A hand-made cover correlates with speed.
  It is not proven to cause it.

### 2.3 Title

- **Short.** The fastest quarter of today's feed has a median title of 14 characters, the rest 19.
  Examples: "Color Quest", "Robo-Crash", "Gym Giants", "Zoo Zen", "+1 Fish".
- **Verb or promise first, in plain English.** The feed filters by device language but most games are
  English; a 2 to 3 word English title reads in every market.
- **No brand words** (IP dedup, review risk) and **no echo** of a big game's title (bigram dedup).
  Signal the family with a pattern ("+1", "Steal a", "Smash") rather than a name.
- Title and description saved with `save_draft` show on the public game at once, without a publish
  (SEEN, MCP tool text). So titles can be tested without using publish quota. Change one thing at a
  time and give it at least a day of traffic.

### 2.4 The cover-to-gameplay promise

The live preview is the real "moving thumbnail". Its first 1 to 2 seconds must match the cover: the
same hero, the same action, readable with no sound. A cover that promises more than the game shows
raises CTR but lowers p50. The ranker weighs p50 five times more than CTR, so a misleading cover loses
twice.

---

## 3. Tags, category and description (ASO)

### 3.1 How a game gets its category

Creators set no tags. A taxonomy job (`game_taxonomy`, up to 40 parallel LLM calls) puts each game in
themes from a fixed list (SEEN `theme-taxonomy.json`): action, adventure, arcade, cooking, farm, horror,
meme, platformer, puzzle, rhythm, simulation, sports, survival, tactics, zen, incremental, creative,
chess, educational, merge, chat, toys, minecraft. The input the LLM reads is UNKNOWN. Our past evidence
says the platform AI reads the game code (lesson 10), so the inputs are most likely the title, the
description and the code (INFERRED).

**Design to land in the row you want.** The definitions are strict. Two examples:

- **toys**: "no winning or losing, no fail state, no levels, no currency or upgrade shops, no
  leaderboards ... if the game presents a score to beat, a leaderboard, levels to clear, or any way to
  fail or win, it is NOT toys." Smash/destroy and coloring sandboxes fit here. Adding a leaderboard
  moves the game out of Toys.
- **zen**: "without competition, combat or time pressure". **creative**: self-expression (draw, paint,
  decorate). **incremental**: "number goes up".

Pick the target theme in the plan (CLAUDE.md "Plan Before Building"), then make the title, description
and mechanics all say it. A game that sits between themes gets a weaker or wrong row.

**Since 26 Nov the taxonomy job fills 14 fields, not only themes** (SEEN config `2545188187`): themes,
genre, art_style, setting, tone, difficulty, main_activity, progression, loop_length, learning_curve,
primary_control, secondary_control, perspective and **polish_level**. polish_level is `low`, `standard`,
`high` or `exceptional`; the definition gives `high` only for "clear extra touches: tutorials, particle
effects, satisfying audio feedback, smooth animations". How the ranker uses these fields is UNKNOWN; the
dedup reason `concept_tag` and the theme rows show some of it is used (INFERRED). Our Game Quality
Standard plus an FTUE is exactly what earns `high`. `learning_curve: instant` ("self-evident in seconds,
no instruction needed") matches the day-0 stranger cohort the gallery is scored on.

### 3.2 Description

- One or two sentences, about 120 to 150 characters (today's feed median: 128 for the fastest quarter,
  154 for the rest).
- Lead with a chain of short verbs that is the core loop: "Knead, roll, fry & fill! ..." and
  "Pour glue, add activator, stir, pick your colour ...". It tells the player and the taxonomy LLM
  what the game is.
- Make it unique. Players' Choice drops near-duplicate descriptions (`dedup-description`). Never reuse
  a sibling game's description.
- No brand names, no workflow words, nothing about how the game was made (§7.1).

### 3.3 Language

The share UI ships 12 languages (en ar fr es vi id hi pt th fa ru tr). The feed filters by device
language once there are enough games, with English as the fallback (SEEN). Our rule stays: in-game
text in 7 languages from day one, with 2 to 4 word commands per action. Listing title stays English.

---

## 4. Publish timing and update cadence (live-ops)

### 4.1 Launch

- **Launch only a build that passes the 40-second gate in our own timeline test.** The first 200 plays
  are a single test that cannot be repeated. A dead game stops getting served.
- The 30-day window (play boost, update boost) starts at first publish. Have 2 or 3 updates ready
  before launch, so the boosts are used while they exist.
- At most 2 new games per day (quota). Do not release two games of the same family on the same day:
  the same creator within 3 slots is dropped, and they compete for the same neighbours.
- Time of day: UNKNOWN from config. Review takes hours to days and cold-start runs for about a day, so
  timing the minute of publish has little effect. Publish after checks, not on a clock (INFERRED).

### 4.2 Updates

- The update boost halves every 3 days and applies only to games up to 30 days old. **A meaningful
  update every 3 days during a game's first month** keeps it near the top of the boost.
- "Meaningful" means the player can notice it: new levels, new items, a new mode. An update also has
  to pass review before it is live; proof that it is live is `servedVersionId` (lesson 11).
- After 30 days, updates bring no boost. Then spend the effort on a sequel or a new game in the same
  family, and update the old game only for retention (daily reasons to come back).
- Note: `lastUpdatedAt` in today's feed is almost "now" for every game, so it is not a content-update
  date. Do not read update cadence of other games from it.

### 4.3 Series over one-offs

A sequel of our own winner got 71% of the original's traffic (Splash Master #2). Release the sequel
while the first game still grows, from the same kit, with a different mechanic so it is not a
duplicate.

---

## 5. Remix and virality loops (growth, community)

### 5.1 Sharing

- `lib.share({image, title, description, text})` opens the host share sheet with our own image (SEEN,
  undocumented). The image can be a canvas; text is cut to 60/120/140 characters. At most 10 per minute,
  only in play mode. Without `image` (or when the host cannot upload it) the share card shows the game's
  current `thumbnailUrl` at size "large" (SEEN in the `ShareDrawer` chunk, 2026-11-26). House rule: pass no
  image, so the card always follows the owner's latest thumbnail. Indonesia's share order is WhatsApp, Instagram, Telegram, Messenger, Twitter.
- Put a share button at the peak moment: a finished creation, a new best, a rare unlock. Share rates
  of top games: 24 to 39 per 1,000 plays. The feed median today is about 5 per 1,000.
- Leaderboard modal: "Challenge your friends to beat your score!" with the score drawn into the
  thumbnail (`share-to-compete-dynamic-thumbnail`, SEEN live for all users). It needs a game that
  submits a meaningful best score. Remember the trade-off with the Toys theme (§3.1).
- After 30 s of play, tapping Replay shows a share prompt once per game. A natural end-and-replay
  point after 30 s triggers it.
- Share links carry who shared and from where (`sharedByCreator`, `sharedByPlayer`). A creator share
  is tracked separately. Referral codes exist.

### 5.2 Remix

- Of 63 games in today's feed, the fastest quarter has 33% remixes, the rest 67%. Remixing a winner
  gets a game started but does not make it a top game (SEEN numbers, INFERRED meaning).
- Remix families are deduped in curated rows, and remixes get ×0.9 in the beta row.
- Allowing remixes of our games (`disableRemix: false`) spreads our mechanic. Each remix is another
  creator's game, in our remix family, linked back by `baseGameId`. Whether the base game gains traffic
  from its remixes is UNKNOWN. Default: allow remixes on games past 10K plays (they gained their own
  boost), keep them off during the launch window (INFERRED).

### 5.3 Social surface

Likes (feed median about 15 per 1,000 plays), comments (about 0.4 per 1,000) and follows are logged.
Their weight in ranking is UNKNOWN. `hide_play_count: true` hides play counts from guests, so social
proof comes from likes, shares and comments, not from a big number. Reply to comments on our games
about the game only (§7.1).

---

## 6. Cohorts the algorithm favours (UA, data science)

| Cohort | Evidence | What to do |
|---|---|---|
| Brand-new users on day 0, non-iOS, first play | The gallery is scored on this cohort (SEEN) | Zero-text start, instant toy, under 5 s to first gesture, Android web performance |
| Ad-acquired users | Meta ad sets land on community games; "Shorts" are made for them (SEEN) | Same as above; the preview must sell with no sound |
| Kids and families | Coloring (Color Quest 54K/day), tracing, slime, Zoo Zen in today's top quarter | Bright, safe, no fail state, big touch targets |
| Smash and destroy fans | Smash Everything, Robo-Crash, Crash Bot Lab, Kaiju City (SEEN traffic) | Physics toys with debris and big numbers |
| DIY, ASMR, beauty | Astro Slime Studio 52K/day, Lip Art, Nail Art | Multi-gesture recipe, reveal, gallery of results |
| Indonesian, Indian, SEA phone users | Share order per country, 12 UI languages, `user-country` header | 7-language text, WhatsApp-first share, light builds |
| Mobile web | Haptics, motion, camera and mic are off on web (SEEN) | Visual and audio feedback first; never mark a capability `required` |

---

## 7. Risks that can get a game penalized (QA, trust and safety)

### 7.1 What goes to Astrocade (standing rule)

Everything uploaded to Astrocade talks only about the game: files, comments in code, title,
description, wishes, chat with the Astrocade agent, comments and replies. Never mention our workflow,
repo, rules, agents, tools or process. The platform AI reads the code to classify games (lesson 10),
and staff can watch sessions. Build the upload set with `tools/astrocade-upload-set.sh` (it fails on
workflow words). Never upload README dev notes, test scripts or research.

### 7.2 Penalty table

| Risk | What happens | Evidence | Avoid it by |
|---|---|---|---|
| Median under 40 s at 200 plays | Marked dead, served no more | SEEN | Timeline test before publish; rewards at 10, 20, 30, 40 s |
| Zero-interaction sessions | Not counted | SEEN | Touch listeners must not call `stopPropagation` before `document` |
| Brand IP (Minecraft, Pokémon, Barbie...) | Dropped from curated rows; Minecraft rows hidden; review risk | SEEN | Use genres and mechanics, never names |
| Look-alike titles or descriptions | `bigram` and `dedup-description` drops | SEEN | Unique title and description per game |
| Two similar games close together | `creator` dedup, ×0.25 for the second in beta | SEEN | Space releases, vary families |
| On-demand review | Config with 5% trigger ratios at 24 h and 48 h for games over 1,000 plays, in shadow mode now | SEEN values, meaning INFERRED (likely reports or negative signals over plays) | Nothing that invites reports: no gore, no bait covers, no broken builds |
| Verdict enforcement | Review verdicts enforced since 2026-09-09; `retire` route in the review pipeline | SEEN | Pass review the first time; test on a phone |
| Account tiers | `free`, `internal`, `shadowbanned` (shadowbanned gets no edit budget) | SEEN | Stay within rules and quotas |
| Demonetized | `isDemonetized` status on Earn | SEEN | Same |
| `console.error` on normal paths | Reported as `GAME_ERROR` | SEEN | Use `console.warn` for expected states |
| Low FPS | FPS is measured and shown to creators (Optimal 40+) | SEEN | 60 FPS target, adaptive quality |
| `capabilities.needs: required` | Web players get a "download the app" wall | SEEN | Always optional |
| External network requests | Reported to the host (`GAME_EXTERNAL_REQUESTS`) | SEEN | Vendor everything; no requests while running |
| Writing to the host config object | Crash on the real host, not in the emulator | Lesson 52 | Copy config with `mergeCfg` |
| Bait cover | CTR up, p50 down | INFERRED from the score weights | Cover shows what the first 2 s show |

---

## 8. What you don't know you don't know (the whole team)

Non-obvious levers, each with its evidence level.

1. **The ranker grades you on strangers.** The gallery score uses day-0 users whose first Astrocade game
   was yours (SEEN cohort). Your fans and repeat players do not move that score. Design for someone who
   has never seen the platform.
2. **A "second play" is a scored outcome.** `p_2nd` (prior 53%) is in the score (SEEN). A Replay or
   Next button that appears at the high point, before boredom, feeds it.
3. **A tap in the muted preview is a counted play.** The first frame must invite a tap and react to it
   with something visible (SEEN).
4. **Your theme is decided by an LLM reading your game.** Wording in the title and description, and
   mechanics like a leaderboard or a fail state, move you between rows such as Toys and Arcade (SEEN
   definitions). Choose the row on purpose.
5. **A leaderboard is a trade-off.** It unlocks the challenge-share loop, but it disqualifies Toys
   (SEEN). Toys and creative games can still use `lib.share` with an image of the result.
6. **Updates only pay in the first 30 days.** After that the update boost is zero (SEEN `max_age_days 30`).
   Plan content drops before launch.
7. **The boost peaks at 5,000 plays.** Between 0 and 5,000 the multiplier rises to ×1.2, then fades to
   ×1.0 at 10,000 (SEEN). Retention fixes are worth most before 5,000.
8. **Search is closed below 500 plays** (SEEN). A searchable title only pays after that, so the early
   title is for the card, not for search.
9. **The listing text is live without a publish.** Title and description changes through `save_draft`
   show at once (SEEN tool text). That is free A/B testing, one change per day.
10. **Covers can move, but only from the user upload host.** A `.gif` cover animates on the web card
    once the player rests on it (SEEN). Almost nobody does it (1 of 63 today).
11. **Play counts are hidden from guests** (`hide_play_count`, SEEN). Social proof on the card is the
    cover and title only. Likes and shares are what other players see.
12. **The `game_play_30s` event is an ad conversion.** Games that convert ad clicks into 30-second plays
    help Astrocade's paid acquisition (SEEN event sent to Meta and Google). Ad sets point at such games,
    which then get paid traffic (SEEN `adsets`). We cannot apply for that, but it is the same metric.
13. **Your own release cadence can hurt you.** Same-creator games within 3 slots are deduped, and in the
    beta row the second game gets ×0.25 (SEEN). Two near-identical launches split one audience.
14. **Staff watch sessions.** Statsig session recording is on for guests (SEEN). A curator can see a
    broken first minute.
15. **Creator pay counts significant plays (over 30 s)**, $0.10 per 1,000 × 4 early bonus, after 100K
    lifetime significant plays (SEEN, 24 Nov). The 30 s design target is also the money target.
16. **Haptics do nothing on web** (SEEN). If the "feel" relies on vibration, most players never feel it.
17. **The feed language filter switches on with enough games per language** (SEEN `min_games_for_language_filter 50`).
    An Indonesian or Hindi player may see a small local pool where a localized game stands out (INFERRED).
18. **Contests and jams have their own rows.** "Game Competitions every other week" give "a week in the
    spotlight" (SEEN text). Entering is a distribution channel, not only a prize.
19. **Time to first interaction is a creator-facing metric.** Top games are under 5 s (SEEN). A
    loading screen or a start menu spends it.
20. **Unknowns that would change the plan if learned:** the GBDT features and labels, how cold-start
    games are picked, the inputs to the taxonomy LLM, the weight of likes and comments, whether
    remixes send traffic to their base game, the review-on-demand trigger metric. Each needs logged-in
    data or a controlled test of our own.

---

## 9. How to measure (data science)

- Per game, from creator analytics on astrocade.com (Larisha's account): significant-play share,
  median session, FPS band, TTFI, CTR, daily plays. Compare with `[SEEN]` §0.1 gates/benchmarks:
  `p50 ≥ 40 s` (`dead_game_config`), `p_sig` prior `26.6%` at `90 s` (older `80%` significant target is
  `[INFERRED]`, NOT a backend gate), FPS `40+`, TTFI `< 5 s`, Feed CTR `> 40%`.
- Platform traffic: `node tools/market-check.js` (astrotopper 7-day gain as the daily-plays proxy,
  plus guest feed rows and flags). Name the source and date in every concept.
- `[DESIGN CHOICE]` Before launch, our own studio timeline test to clear `[SEEN]` `min_p50_secs: 40` and
  `GAME_INTERACTION_HEARTBEAT: 5000 ms`: avoid blocking result cards/menus/loss early; deliver steady
  rewards across the opening 40 s; first gesture possible in under 1 s.

---

## 10. Pre-publish checklist

Run it before every publish or republish. Items below separate `[SEEN]` backend gates (§0.1) from `[DESIGN CHOICE]` and `[STUDIO RULE]`.

1. `[DESIGN CHOICE]` Does the opening 40 s hold players past `[SEEN]` `min_p50_secs: 40` with continuous `< 5 s` `hadInput` heartbeats (no early blocking menu or end screen)?
2. `[SEEN]` Can the player act within `< 5 s` (TTFI benchmark) with no sound, and does the first tap in the muted feed preview do something visible?
3. `[SEEN]` Do all touch handlers let events reach `document` (no early `stopPropagation` before `document`)?
4. `[SEEN]` Does it hold `40+` FPS (`FEED_GAME_FPS` Optimal band; `[STUDIO RULE]` target 60 with retained evidence screenshot)?
5. `[DESIGN CHOICE]` Is there a natural replay/next moment (`[SEEN]` `p_2nd` prior `52.6%`) and a peak `lib.share` moment (`[SEEN]` `share-to-compete-dynamic-thumbnail`)?
6. `[SEEN]` Is the target theme row chosen, and do mechanics/title/description match `theme-taxonomy.json` (remember `toys` forbids leaderboard/score/levels/shop)?
7. `[SEEN]` Is the title free of brand IP (`ip` drop) and distinct from sibling/competitor bigrams (`bigram` drop)? (`[INFERRED]` short 2–3 word style is a readability heuristic, not a backend char limit.)
8. `[SEEN]` Is the description unique (`knn_dedup: "dedup-description"`) and free of brand IP? (`[STUDIO RULE]` zero internal workflow words; `[INFERRED]` 120–150 char length heuristic.)
9. `[STUDIO RULE]` Did the upload set come from `tools/astrocade-upload-set.sh` with zero failures, and do all wishes and comments talk only about the game?
10. `[SEEN]` Are all device capabilities optional (`capabilities.needs: required` blocks web), zero external requests made (`GAME_EXTERNAL_REQUESTS`), and `console.error` used only for real errors (`GAME_ERROR`)?
11. `[SEEN]` Are `0` other Larisha games currently sitting in `beta` (`max_plays_for_beta: 75`, `beta_same_creator_penalty: 0.25`) and is `remix_family_dedup` respected? (`[STUDIO RULE]` daily release cap is owner policy, not a backend gate.)
12. `[SEEN]` If updating a cover (`set_thumbnail`), was the cover set BEFORE `publish_game` so the published version carries it (`list_versions` check)?
13. `[DESIGN CHOICE]` Are 2 or 3 updates planned within the `[SEEN]` 30-day `update_recency_boost` window (`half_life_days: 3`)?
14. `[STUDIO RULE]` Has Larisha's thumbnail been set by her (we never make or set it without explicit request), and do the preview's first 2 s match it?
15. `[STUDIO RULE]` After publish: report "sent, waiting for review", and confirm live only by `[SEEN]` `servedVersionId`.
16. `[SEEN]` Does the game give a reason to come back tomorrow (`retention_weight: 15`) and a path to a 5-minute session (`deep_spr_threshold_sec: 300`, `deep_spr_weight: 10`) for Players' Choice (§0.1, §11.2)?
17. `[SEEN]` Does the polish match LLM taxonomy `polish_level: high` (`CFG 2545188187`: juicy feedback, fast loading, leaderboard support) and avoid `hidden_theme_rows` (`["minecraft","chess"]`)?

---

## 11. Deep dig, 26 Nov: rows, Players' Choice, the contest

Source: `production/market/2026-11-26T1700-deep-dig/` (guest, read-only, about one request per second).
Every home row was read to its end with `tools/row-crawl.js`: 24 rows, 1,800 unique games.

### 11.1 The home page, row by row (SEEN)

| Order | Row | Size | How it is filled |
|---|---|---|---|
| 1 | Recommended For You (`recommended_for_you`, large cards) | 30 | `stochastic_v0_quality` pool; median 4.3K plays/day |
| 2 | Discover More (`trending`) | 30 | Same pool type; median 5.2K plays/day |
| 3 | Players' Choice (`top_picks`) | 21 to 23 per visitor | `top_picks_score`, §11.2; median 15K plays/day |
| 4+ | Theme rows, repeating while the visitor scrolls | up to about 100 each | GBDT ranker, Gumbel 0.05, 25% cold-game insert after the first card |

- The guest home sends `user-country`, `user-day-n`, device language and connection type with every feed
  call. Changing the country from US to ID changed nothing for guests: 100% the same games in rows 1 to 3.
  Personalisation comes from history and the first-visit tags, not from country (INFERRED).
- Row ids that answer empty today: `featured`, `beta`, `new`, `local_multiplayer`, `because_you_played`,
  `chess`, `minecraft`. They need a logged-in history or are switched off.
- The row title "Players' Choice" is itself an experiment (`players-choice-label-web`: "Most Played" or
  "Popular").

### 11.2 Players' Choice, exactly (SEEN config, our sampling)

Config (`3478718458`, today): `min_plays 50000`, `pool_size 60`, `min_pool_size 20`,
`selection_temperature 0.25`, `deep_spr_threshold_sec 300`, and

`score = 15 × retention + 10 × (share of sessions over 300 s) + 0.033 × p50 seconds + 0.01 × p75 seconds`

then near-duplicate descriptions are removed and `manually_added` / `manually_removed` lists apply
(both empty today, so no hand-picking now).

What that means in numbers (INFERRED arithmetic): +30 s of median session (+1.0) is worth the same as
+6.7 points of retention or +10 points of 5-minute sessions. A game with p50 90 s, p75 200 s, 25%
returning and 20% past 5 minutes scores 3.0 + 2.0 + 3.75 + 2.0 = 10.75. All four terms matter about
equally, so a fast, shallow game cannot buy its way in with p50 alone.

What we observed (10 samples from fresh guests, 16:59 to 17:11 UTC):

- 34 different games in total. 23 appeared in 9 or 10 samples. The first sample had 11 games that never
  came back, and the next 9 had 13 new ones: **the pool was re-drawn between 17:00 and 17:09**. Past
  snapshots (18, 20, 24, 25 Nov) show the same churn. A game moves in and out of the pool many times a
  day; it does not "win a slot" once (SEEN churn, cadence UNKNOWN beyond "at least within 10 minutes").
- **Plays per day do not decide it.** "Slap and steal a car" (49K/day) and "Natural Disaster Survival"
  (27K/day) dropped out in the re-draw while "Mega Fun Obby" (5K/day) and "Tame a Dragon" (6.6K/day)
  came in. Age does not decide it either: "Era.io" is 175 days old.
- Pool members against the 1,779 other games in rows (medians): likes 18.5 vs 15.3 per 1,000 plays;
  shares 7.3 vs 4.8 per 1,000; remixes 14% vs 45%; creator-uploaded cover 43% vs 9%; leaderboard 67% vs
  55%; owner's lifetime plays 3.2M vs 0.6M; age 18 days.
- Genres in the pool: steal / heist / "+1" growth (Steal an Egg, Steal a Lucky Block, Mecha Arm +1,
  +1 rail for millions), tycoon and factory sims (Frost Harbor, Frozen Fish Grill, Meat Masters),
  physics destruction (Demolition Derpy, Smash Everything!), transformation and hero power fantasies
  (Titan Transformer, Ben 10, Astro Boy), animal care (Zoo Zen, Throw Food for Animals, Tame a Dragon).
  Almost all have an upgrade or collection loop that pays off after 5 minutes and a reason to come back.
- The diversity config gives top creators their own route: `top_creator_min_p50 60`,
  `max_top_creator_candidates 20` (SEEN; meaning INFERRED: a proven creator with p50 ≥ 60 s gets
  candidates considered more readily).

### 11.3 Theme rows: where we can lead (SEEN sizes, INFERRED strategy)

Rows hold about 100 games when the theme is crowded. Smaller rows mean each game gets a bigger share of
the row's impressions:

| Row | Games | Median plays/day in row | Note |
|---|---|---|---|
| Rhythm | 17 | 1,838 | Least crowded, highest median. The tag id is `tempo` |
| Educational | 46 | 786 | |
| Chat | 55 | 749 | LLM characters |
| Meme | 56 | 388 | |
| Farm | 59 | 332 | Includes "farming reskinned as other themes" |
| Toys | 63 | 320 | No score, levels, fail state or shop (§3.1) |
| Merge | 70 | 270 | |
| Simulation, Incremental, Creative, Puzzle, Action, Arcade... | 93 to 99 | 77 to 1,078 | Crowded |

**Each game shows in exactly one theme row** (SEEN: of 1,800 games, 1,719 sit in one theme row and 81
only in rows 1 to 3; none in two). The taxonomy may give a game several themes, but the gallery files it
under one. A game that fits a small row cleanly (title, description and mechanics all say it) competes
with 17 to 60 others instead of 100.

### 11.4 Our games in rows today (26 Nov, guest view)

| Game | Plays | Plays/day | Rows | Next step |
|---|---|---|---|---|
| Rub It Away | 73,924 | 6.5K | Recommended For You #11 | Past the 50K floor but not in the pool: add a daily return reason and a 5-minute goal now, while the update boost lasts |
| Tiptoe & Hatch | 86,567 | 1.5K | Adventure | Past the floor; past 30 days, so no update boost: retention only |
| Reel & Hatch | 37,173 | 2.0K | Farm #14 | About 6 days to 50K at this pace |
| Martabak Master | 44,783 | 0.7K | Zen | Close to 50K; retention work decides it |
| Draw It Alive | 19,487 | 3.1K | Puzzle | Weak likes (7.7/1K) and shares (1.2/1K) against the pool's 18.5 and 7.3 |
| Soap Carving | 13,037 | 3.0K | Creative | Strong shares (32/1K); low likes |
| Ice Cream Roll Art | 1,031 | 0.3K | Cooking | Too early |

### 11.5 The $100K Creator Contest (SEEN pages, 26 Nov)

- Pages: `astrocade.com/contests/100k-creator-contest-2026`, its `/rules` (updated 25 Nov) and the blog
  post `astrocade.com/blog/100k-creator-competition` (updated 21 Nov).
- Format: about 25 creators, chosen by Astrocade. Applications 5 to 20 Nov; selected creators announced
  25 Nov; contest 30 Nov to 20 Dec; plays and views keep counting until 27 Dec. Prizes $50K, $20K, $15K,
  $7.5K, $7.5K.
- Score: one point per validated play of a new, original game made during the contest, plus one point
  per qualified view of the creator's contest videos on TikTok, Instagram, YouTube or X. At least 3
  videos a week. Plays from Astrocade's own featuring and recommendation count. Remixes do not.
- Selection (rules §7.1 and the blog): sole discretion; may use automated screening, ranking, the
  pitch, the public social media presence, a live video interview and a background check. Factors:
  creativity, audience, content style, communication, reliability, availability and the mix of
  contestants. Astrocade may also invite people directly. "Your pitch matters most."
- **The list of the 25 is not public in any source we can read.** It is on no Astrocade page, API or
  config, and no press article names them. The announcement was most likely made on X or Discord, which
  this environment cannot read. Contestants must keep their selection confidential until Astrocade
  announces it (rules §7.7). From 30 Nov, contest games must be "identified as a Contest playable", so
  they should become visible in the feed and can be listed then.
- What it tells us about the platform (INFERRED): Astrocade wants "playable content" that travels on
  short-form video: jokes, trends, hot takes, quizzes, things to send a friend. It pays for off-platform
  reach that brings new players, which is the same day-0 cohort the gallery is scored on. A share-led
  game with a clip-worthy moment fits both the contest's goal and the ranker.

### 11.6 Strategy, ranked (whole team)

1. **Pass the 40 s gate and win day-0 strangers** (§1.2, §1.3). PROVEN by config. Without it nothing else
   is reached.
2. **Design for the Players' Choice formula from the plan stage**: a reason to return tomorrow (daily
   reward, growing collection, saved progress) and a loop that still pays at minute 5 (upgrades, a tycoon
   layer, a new area). PROVEN formula; pool behaviour SEEN.
3. **Reach 50K plays inside the first 30 days**, while the play boost (peak at 5K) and the update boost
   (half-life 3 days) still apply. Ship an update every 3 days in that window. PROVEN boosts; the link
   to Players' Choice is INFERRED.
4. **Target a small theme row on purpose** (Rhythm, Educational, Chat, Meme, Farm, Toys) and make the
   title, description and mechanics match its definition. SEEN row sizes; benefit INFERRED.
5. **Make sharing part of the peak moment**. Pool members are shared 1.5 times as often per play. Shares
   bring new players, the cohort that is scored. Correlation SEEN; cause INFERRED.
6. **Compound as a creator**: a series in one family, a high polish level, a hand-made cover (Larisha's
   job). Pool owners have a median 3.2M lifetime plays and the config has a top-creator route. SEEN
   correlation and config; effect INFERRED.

## 12. Update, 27 Nov: Players' Choice is a per-visitor lottery

Source: `production/market/2026-11-27T1420-next-game-dig/report.md` (guest, read-only).

- The Players' Choice config is unchanged from §11.2 (SEEN, byte-identical).
- **The draw depends on a per-visit seed.** The server gives every home load a random 64-bit seed. Same seed:
  identical draw for at least 11 minutes. Random seeds: 128 distinct games in 140 draws, 18 to 26 per draw.
  17 games appear in at least half of all draws; 74 appear in under 10% (SEEN). The scored pool itself
  updates within hours (SEEN). So the target is a high score, which buys a high share of visitors' rows,
  not mere entry (INFERRED).
- **Fastest entrants** (SEEN): Zoo Zen first seen at 4.1 days (now 97% of draws), Titan Transformer 6.3 d,
  Train To Gain 6.8 d, Throw Food for Animals 7.1 d. They averaged 9K to 22K plays a day from day 0, so they
  passed 50K on day 3 to 6. After the gate, traffic does not decide the share (Parking City, 8.7K/day, is in
  100% of draws).
- **Conversion by genre** (eligible games ever drawn, SEEN): io/arena 43%, steal 43%, creature collection 36%,
  smash 31%, hero/transform 28%, tycoon 28%; cooking 19%, school/dating 15%, puzzle/sort 6%. Dress-up, salon,
  ASMR and pull-the-pin games with 200K to 500K plays are never drawn. No top-24 game looks 2D.
- **Design rule:** for a Players' Choice target, pick a 3D genre with a long goal (album, checklist, map, upgrades)
  and a reason to return, aim at a thin niche (prank sandbox: 4 games; calm photo collection: 1), and plan for
  10K+ day-0 plays a day.

## 13. Update, 29 Nov: growth-levers dig

Source: `production/market/2026-11-29T1745-growth-levers/report.md` (guest, read only).

- **Updates to approved games are live within minutes** (SEEN: MCP dev guide and public `v3/games`). Review applies to
  a first publish or a rejected game. Each game carries `updatesReviewed: false` (purpose UNKNOWN).
- **Theme rows hold the top ~100 of a theme.** A thin row ranks the same quality far higher (Reel & Hatch #5 in Farm
  58; Draw It Alive #92 in Puzzle 95; Rub It Away and Soap Carving in no row) (SEEN 29 Nov).
- **Swipe feed:** cards 1-20 are proven games (median 80K-196K plays); young games enter from card 31; 13% of cards are
  over 30 days old, so old games keep slots on quality alone (SEEN 4,729 cards, US and ID identical).
- **Shorts ("Feels")** is a curated tab: 251 games (186 house, 65 creator), scored on taps x finishing x share with a
  45 s opener cap; Meta ad sets now point at Feels games (SEEN client code and Statsig). No submission path found.
- **Fast swipers** (3 cards under 3 s each) see thumbnails, not live previews (SEEN client code).
- **Fast risers** (25 under 7 days): follower count irrelevant (median 74), 12 remixes, 19 leaderboards, no animated
  covers, median build 70 KB, 17 never updated, 3 colon titles (SEEN).
- Small: `max_daily_publishes 10`; AI wallet $1 credit per 1,000 plays (cap $200); up to 2 pinned profile games.

## 14. Update, 30 Nov: one home page per device language

Source: `production/market/2026-11-30T1000-deep-dig/report.md` (guest, read only, 6 device languages).

- **Each device language gets its own rows and ranking** (SEEN): with the same seed, en vs id/es/ar/fr/pt share only
  1-4 of 30 games in Discover More and Recommended For You and 13-50% of each theme row; guest id and country change
  nothing. Non-English devices see 936-1,130 games (mostly English-described) that never reach an English device.
  Config: `min_games_for_language_filter`, `fallback_language en`; curated lists exist for en, ar, fr, es, id only.
  INFERRED: scores are measured per language cohort, so localisation (en, ar, fr, es, id first) multiplies the
  leaderboards a game can climb. Check rows in all six languages (`tools/row-language-check.js`).
- **Ranking configs unchanged since 29 Nov** (SEEN, all 72 keys identical). New: edit-cost rate limits with a
  `shadowbanned` tier, an Asia event relay (`ap-southeast-1`), and `hide_play_count: true` on guest rows (play
  counts hidden on cards: the cover and title carry the click).
- **Rows are no longer where our traffic comes from**: Draw It Alive (~25K/day) is in no Discover More or
  Recommended For You draw in 4 languages and only Puzzle #88-91; it lives on the swipe feed and co-play neighbours
  (entering on it serves 2D draw/brain puzzles). The draw-a-missing-part genre now runs ~190K plays/day across three
  games.
- **Week's fastest risers** (SEEN, 981 young games): open-world destructible sandbox (VERITY CITY, 80K/day, in
  Players' Choice at 2.8 days), draw/connect 2D puzzles, restoration sims, glow-up stories, kid role-play, rescue and
  care, "+1" growth, local-place simulators. Our last seven launches stopped under 200 plays.

## 15. Update, 1 Dec: the app runs its own recommender; sequels lead the risers

Source: `production/market/2026-12-01T0820-deep-dig/report.md` (guest web + android + ios, owner analytics, read only).

- **Web and app are different worlds** (SEEN): web rows are one cell (`beam-web / stream`, no real-time
  re-ranking). Android and iOS guests are split over at least five recsys experiments (`rebeam` holdout,
  `new-beam-app-v1`, `beam-ranker-v2`, `recsys_reranker_recipes_v2` with `semantic-code` and `skipped-neighbors`
  arms), all with `realtime_gameplay_trigger: true`. Same seed: web and app share 0 of 30 Trending games.
- **App rows are short and old** (SEEN): 10-13 games per page in Discover More, For You and Players' Choice; theme
  rows 40-80; median 44.5 days and 26K plays. Our games: 6 appearances in 480 app row reads (Dum Biryani only), 0 of
  594 app feed cards. Larisha tests in the Android app: measure rows there (`x-app-platform: android`, 5+ guests).
- **One seed is not a row measurement** (SEEN): the same seed kept only 34-54% of a theme row's catalogue from 30
  Nov to 1 Dec. Read 5 random seeds before calling a game in or out of a row.
- **Self-remix sequels are the week's biggest pattern** (SEEN): 47 of the top 100 young games are remixes, 29 of them
  a remix of the creator's own hit (Dress up Showdown 358K spawned two sequels at 16-22K/day). INFERRED: a sequel
  restarts the cold start and boosts and lands in the parent's neighbour cluster. Our candidates: Draw It Alive,
  Soap Carving, Rub It Away, Splash Master, Paint Peekaboo (each a new game: plan approval first).
- **Our account fell 43% in 3 days** (76.0K on 27 Nov to 43.1K on 30 Nov, SEEN); feed waves decay unless p50 and
  the >5 min share hold up against 100K+ proven games. Reel & Hatch has our best sessions (p50 111 s, 20.5% > 5 min)
  and is 6.9K plays from the Players' Choice floor.
- **"Party" row** (was "Multiple Players"): 20/20 standardcombo games, 44-123K plays each in ~10 days, built
  server-side, empty from the feed API on every platform.
- Ranking configs byte-identical to 30 Nov (77 keys). Static-vs-GIF cover effect not measurable after one day.

## 16. App distribution (Android/iOS): what drives it and how we test it

Larisha's rule (1 Dec): every game aims for unlimited plays on the web AND the app, measured on both.
Source: `production/market/2026-12-01T0820-deep-dig/report.md` §1-2. SEEN = measured 1 Dec; INFERRED = our reading.

### What we know

- **Separate recommender** (SEEN). The feed API answers per `x-app-platform`. Web is one cell (`beam-web / stream`,
  `realtime_gameplay_trigger: false`). App guests are split per guest over at least five experiments:
  `recsys-long-time-holdout-backtest / rebeam` (about half), `new-beam-app-v1 / new_beam`, `beam-ranker-v2`
  (`gallery`, `short`, `w2`, `control`) and `recsys_reranker_recipes_v2` (`semantic-code`, `semantic-code-skipped`,
  `skipped-neighbors`, `control`). All app cells have `realtime_gameplay_trigger: true` and `hide_play_count: true`.
- **Short, proven rows** (SEEN). Discover More, For You and Players' Choice serve 10-13 games per page on the app
  (30 on web); theme rows 40-80 (about 100 on web); median game 44.5 days old with 26K plays. Same seed, web and app
  share 0 of 30 Trending games and 6-14 games of a theme row.
- **Our standing on 1 Dec** (SEEN): 6 of 480 app row reads (Dum Biryani, Cooking #41-48); 0 of 594 app swipe-feed
  cards. Games in the web top 100 (Ice Cream #53-61, Reel #13-17, Tiptoe #64-80) were absent on the app.
- **Ranking inputs** (config SEEN, app weighting INFERRED): the same scores as the web (p50 x1, significant-play
  rate x1, feed CTR x0.2, Players' Choice retention and >5 min share), re-ranked in real time after each game a
  player finishes, using co-play "neighbors" and a "semantic code" similarity (INFERRED: an embedding of the game's
  code or content). So on the app a game is pulled in mainly as the next game after a similar one the player liked.

### What that means for our games (INFERRED, test each)

1. **Sit next to a proven game.** The app re-ranks from what was just played: a sequel (self-remix) of our own hit,
   or a game in a crowded proven genre (draw/connect puzzles, cleaning/restoration, dress-up), has neighbours that
   can pull it in. A one-off concept has none.
2. **Win the comparison with 26K-play, 44-day-old games**: p50 well above 40 s, a high share of sessions past 90 s
   and past 5 minutes, and a reason to come back. Short app rows leave no room for mid-table games.
3. **Clear identity in code and text**: one genre, plainly named in title and description, so a semantic match
   lands it beside the right games (untested).

### How we test (every publish and every dig)

- Rows: `x-app-platform` android and ios, at least 5 fresh guests each (arms are assigned per guest), en and id,
  up to 3 pages; plus the web with at least 5 random seeds. Record the arm (`expName/expGroup`) with each read.
  Script: `production/market/2026-12-01T0820-deep-dig/data/app.js` (and `seeds.js` for the web).
- Feed: `filter=feed` with the app platform, 10+ guests x 3 pages (`feed2.js`, `PLAT=android|ios`).
- Report app and web side by side: appearances per 100 reads, best position, and which arm showed the game.
- Not exposed: the app vs web split of our plays. Owner analytics has no platform filter; watch for one.

### Daily measurement and first result (1 Dec, 11:30 UTC)

`tools/traffic/visibility.js` runs once a day in the traffic workflow (web, android, ios x en, id, fr x 5 guests,
all rows + feed) and writes `board/visibility.json`. First run: 4 of 65 games in web rows, 1 in app rows (Dum
Biryani, app cooking #26-29), 0 in app feeds. App theme rows: median 37 days and 30.8K plays; 15 of 18 young app
entries under 5K plays are remixes (SEEN). Report: `production/market/2026-12-01T1130-app-visibility/report.md`.

## 17. Remixes and duplicates (1 Dec)

Source: `production/market/2026-12-01T0950-remix-effect/report.md`.
- No score penalty for a remix (SEEN config); remixes are 43% of row games and median 1,026 plays/day among young
  row games vs 179 for fresh ones (SEEN). The only remix penalty is x0.9 in the beta row (<75 plays).
- A remix or a duplicate competes with its parent: remix-family dedup in feed and gallery, a 3-slot gap between one
  creator's games, title-bigram, concept-tag and description dedups (SEEN config). Splash Master #2 (a fresh game,
  not a remix) took 67% of Splash Master #1's plays the day it launched and then faded (SEEN analytics).
- Rule of thumb (INFERRED): a sequel must be a different game to players and to the dedups (new theme, new content,
  new title words, new description) and should launch when the parent has settled, not at its peak.

## 18. Update, 1 Dec (17:35 UTC): `exp-vardata`, `i2i_ratio: 0.5`, `recsys_cold_games_v2`, runtime telemetry & LLM `polish_level`

Source: `production/market/2026-12-01T1735-leanrea-deep-dig/report.md` (Leanrea: 162 production JS chunks, 160 `exp-vardata` flags, live Statsig diff, D0 vs D7 `/v4/feed`, live MCP `list_my_games`).

- **Second experiment engine (`/api/exp-vardata/sdk/v2/vardata`, 160 flags, SEEN):**
  - `beam-web` (`exp-11`): feed uses `modelEntity-2-seq20260916_02` with **`i2i_ratio: 0.5`** (50% of swipe feed retrieval is Item-to-Item neighbors), `num_games_to_rank: 2000`, `rerank: 100`; gallery uses `modelEntity-1-seq20260916_02`, `num_games_to_rank: 5000`, `rerank: 100`.
  - **`recsys_cold_games_v2`** (`cold-insert-playtest`): separates `warm_pool: "graduated"` (`exclude_unmeasured: true`) from `cold_insert_source: "cold_list"` (`fraction: 0.05`, `protected_head: 3`). Live Android probe: 0/10 on `D0` vs **4/10 (40%) on `D7`**.
  - Active levers: `weekly-leaderboard-2: tabs-default-weekly`, `leaderboard-share-experiment: share-to-compete-dynamic-thumbnail`, `share-on-replay: copylink`, `show-thumbnail-in-feed-experiment: treatment`, `play-without-reload-mobile/web: on`, `push_new_player_v2: continue`, `top-picks-realtime-v2: treatment`, `theme-affinity-ordering: treatment`, `perf-improvements` (`powervrCanvasCpuRasterExemptGameIds`).
- **`beta` ("Community Playtests") is NOT empty — gated by `beta_min_day_n: 1` (SEEN):** at `user-day-n: 7`, serves 22–25 games on web and 3–4 on Android (56 unique games in 6 reads, <150 plays). `beta_same_creator_penalty: 0.25` penalizes concurrent games from the same creator in `beta` by 75% (`max_plays_for_beta: 75`; `[INFERRED]` wait until 0 other Larisha games sit in `beta` before launching another).
- **Exact runtime telemetry (`0t6dhg1_dyy1h.js`, `19nyn3kf0j8yr.js`, `1eq6hrpj0sw-x.js`, `2fwjyxecs69yt.js`, SEEN):**
  - 5-second `GAME_INTERACTION_HEARTBEAT` (`hadInput: "true"|"false"`): `ActiveGameSessionTracker` only counts `onActivePlay` when `hadInput === true` → **no passive waits > 5 s**; require touch every ≤3–4 s.
  - `FEED_GAME_FPS` logs `fps`, **`fpsStd`**, **`fpsMin`**, `fpsP50`, `fpsP90`, `fpsP99` (jitter/spikes hurt directly).
  - `D1` (`24–48 h`), `D3` (`72–96 h`), `D7` (`168–192 h`), `D30` (`720–744 h`) retention fires on `GAME_INTERACTION_HEARTBEAT`.
- **Unit economics conversion ladder (`0omp5f-yu1d5f.js`, SEEN):** `30s/40s` = `$0.10` → `5m` = `$0.50` → `10m` / `2nd session ≥60s` / `D1–7 return` = `$1.00` → **`D1–7 return 5m` = `$5.00` (50x)** → **`15m` = `$15.00` (150x)** → **`30m` = `$30.00` (300x)**. Explains Players' Choice `15*retention + 10*deep_spr(>300s)` and home diversity `spr_groups: [120s, 300s]`.
- **LLM 14-dimension taxonomy & `polish_level` (`CFG 2545188187`, SEEN):** `high` explicitly cites juicy feedback, optimized loading, and **leaderboard support**; `exceptional` cites layered polish systems and clearly thought-out code. `hidden_theme_rows: ["minecraft","chess"]`; `premium_row_dedup_themes: ["chess","merge","creative","minecraft"]`.
- **Account standing (1 Dec 17:15–17:35 UTC, SEEN):** neither Larisha (`Google_110121609879044057577`) nor `standardcombo` is in `top_creators` (`CFG 2471504554`, 133 IDs). Android `dayN=7` theme rows: 0/24 hits. Live 24h plays: `38,703` (-10.3% vs 30 Nov; same-hour `12–17Z` -11%); Draw It Alive stabilized (`+6%` same-hr, 61% of account); `Reel & Hatch` `43,625` plays (`+27%` 24h, `fp` 8 Nov → update boost open until ~8 Dec).

## 19. Update, 2 Dec 2026: Still-cover publish gate, live top-5 non-owner stack & app vs web Cooking read

Sources: `production/market/2026-12-02T0615-new-game-brainstorm/report.md`, `production/market/2026-12-01T1200-app-cooking-row/report.md`, `production/market/2026-12-02T1145-gif-thumbnails/report.md`.

- **Cover publish gate (`SEEN`, `2026-12-02T1145-gif-thumbnails/report.md`):** `set_thumbnail` updates the draft only; public `thumbnailUrl` stayed on the old GIF 10+ minutes after `set_thumbnail` until `publish_game` ran. Always set a new cover BEFORE publishing and confirm in `list_versions` that the Thumbnail version sits under the version being published.
- **Top-5 non-owner live stack check (`SEEN`, `2026-12-02T0615-new-game-brainstorm/report.md`):** live `v3/games` + `contextCdnUrl` inspection across the top 5 non-owner 24 h leaders showed **5/5** call `lib.saveUserGameState` and **4/5** configure `persistent_storage_config.leaderboard` (the one without a leaderboard appeared 0/5 in both web and Android `top_picks`). `Abandoned Waterpark: Restoration Simulator` proved a procedural Three.js 3D game (`0 .glb`, `249 KB`) using all 4 levers (`save`, `leaderboard`, `share`, `haptics`) hits `+60.7K` plays/24 h at 4.7 days old.
- **App vs Web Cooking row (`SEEN`, `2026-12-01T1200-app-cooking-row/report.md`):** app Cooking pool is narrower and older than web (`30/153` games appear in >=50% of reads; top-10 median age 36 days / 46K plays vs web 9 days / 22K plays). Other games' session lengths and `lastPublishedTimestamp` are not exposed on guest cards (`UNKNOWN`).
- **Repo-wide CI enforcement (`STUDIO RULE`, 2 Dec):** `tools/check-seen-gates.mjs` runs inside `tools/ci-checks.sh` on every PR to enforce §0.1 integrity, `.claude/rules/astrocade-backend-evidence.md`, Claude Code hooks, PR template, and zero unmarked backend assumptions.

