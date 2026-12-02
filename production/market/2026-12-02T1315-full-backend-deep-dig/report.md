# Astrocade Full Backend Deep Dig (Leanrea) & Multi-Surface Strategy — 2 Dec 2026 (`13:06–13:23 UTC` / `20:06–20:23 WIB`)

**Method (Read-Only Leanrea Forensics):**
- Live Next.js production bundle **`dpl=PROD-46722105511-1`** (**144 JS chunks**, 3.4 MB — newer deployment than 1 Dec's `PROD-46363770332-1`).
- Complete inventory of **76 `Statsig` `dynamic_configs`**, **65 `Statsig` `feature_gates`**, and **161 `/api/exp-vardata`** flags (`2026-12-02T13:06:25Z`, `traffic-data:backend-snapshot.json`).
- **30-guest live `/v4/feed` + Gallery probe** across **Web (`D0`/`D7`), Android App (`D0`/`D7`), and iOS App (`D0`/`D7`)** (5 fresh guests per cohort), plus live probes of `winter_2026`, `cat_mania`, and `local_multiplayer` (`data/live-surfaces-web-android-ios.json`).
- **Live source-code (`full.json.gz`) & metadata forensics** of the **Top 15 fastest-growing non-owner games (24 h velocity)** + **Top 10 Android/iOS App `top_picks` champions** + **Larisha's Top 6 games** (`data/top15-winners-source-audit.json`, `data/app-champions-source-audit.json`), joined with `traffic-data` boards (`549` games, `328` creators, `2026-12-02T10:27Z` visibility).

**Evidence Contract (`.claude/rules/astrocade-backend-evidence.md`):** Every claim carries `[SEEN]` (+ exact source), `[STUDIO RULE]`, `[DESIGN CHOICE]`, `[INFERRED]`, or `[UNKNOWN]`. Zero assumptions promoted as backend gates.

---

## 0. #1 Strategic Recommendation (Backed by `SEEN` Evidence)

**Build & upgrade games specifically to unlock the Mobile App (`android` + `ios`) + `top_picks` (Players' Choice) engine — not just Web feed — starting with two immediate moves:**
1. **`[INFERRED from SEEN]` Immediate high-leverage sprint (next 6 days, before ~8 Dec):** Push `Reel & Hatch` (`44,728` plays, `+1,400/d`, `1.65%` like rate, `2.46%` share rate, `p50 111 s`, `>5m 20.5%`) across the **`50,000` plays** `top_picks` gate (`[SEEN: CFG 3478718458]`) before its 30-day `update_recency_boost` window closes (~8 Dec), AND build our next Original 3D Three.js title targeting the **low-competition cross-platform seasonal rows live RIGHT NOW on Web + Android + iOS (`winter_2026` "Winter ❄️" — games entering at `191–577` plays! — and `cat_mania` "Cat Mania")** `[SEEN: live /v4/feed 2026-12-02]`.
2. **`[SEEN]` Structural pivot for EVERY future game:** Web and App (Android/iOS) are **two separate ecosystems** (`0/15` trending overlap Web vs Android, `1/15` Web vs iOS; `10/15` `top_picks` overlap Android vs iOS). Today Larisha ranks **#89/328 creators (`39,122/day`)** with **0% App visibility on 64/65 games** (`Dum Biryani` `0.3%` in `cooking:en` only). Every Android/iOS `top_picks` champion (`10/10`) is an **Original** (0% Remix), **9/10 Three.js 3D**, **8/10 `saveUserGameState` + `leaderboard`**, median **`1.93%` like rate**, open-ended multi-minute progression (`>300 s` `deep_spr` + `D1–D7` return).

---

## 1. Complete Backend Architecture & Newly Uncovered `SEEN` Gates (2 Dec 2026)

### 1.1 Ranking, Cold-Start & Multi-Surface Engines (`[SEEN]`)

| Subsystem | Verbatim `SEEN` Config / Behavior | Source |
|---|---|---|
| Dead-game cutoff | `{"plays_threshold":200,"min_p50_secs":40}` | `Statsig CFG 288433364`, `CFG 1130303889` |
| Gallery cold insert | `cold_game_insert_enabled:true`, **`cold_game_insert_fraction:0.075`** (up from `0.05`), `cold_game_insert_protected_head:3`, `cold_game_lower_play_threshold:75`, `cold_game_min_p50:40`, `min_plays:150`, `min_games_for_language_filter:50`, `shuffle_percentage:0.1`, `gumbel_temperature:0.05` | `Statsig CFG 338691910` |
| Gallery vs Home CTR weight | Gallery: `score_p50_weight:1`, `score_spr_weight:1`, `score_feed_ctr_weight:0.2`. **Home rows: `score_gallery_ctr_weight:0`**, `score_p50_weight:1`, `score_spr_weight:1`, `min_games_for_language_filter:5000` | `Statsig CFG 338691910`, `CFG 3478718458` |
| Home row order & floors | `row_order:["top_picks","featured","trending","because_you_played","beta","halloween_2026"]`; live dynamic seasonal rows **`winter_2026`** ("Winter ❄️") & **`cat_mania`** ("Cat Mania") served `5/5` on Web + Android + iOS; `local_multiplayer` ("Party") Web-only (`21/21` `@standardcombo`); `theme {min_p50:40, min_p75:75}`, `theme_row_cold_game_insert_fraction:0.25`, `protected_head:1`, `theme_rows_gumbel_temperature:0.05`, `theme_retriever_max_candidates:8000`; `featured_min_p50:50` | `Statsig CFG 3478718458`, live `/v4/feed` |
| Players' Choice (`top_picks`) | `min_plays:50000`, `retention_weight:15`, `deep_spr_weight:10` (`deep_spr_threshold_sec:300`), `p50_weight:0.033`, `p75_weight:0.01`, `pool_size:60`, `min_pool_size:20`, `selection_temperature:0.25`, `knn_dedup_enabled:true`, `neighbor_model:"dedup-description"` | `Statsig CFG 3478718458` |
| Home diversity & SPR tiers | `min_p50:50`, `num_score_candidates:20`, `num_score_pool:200`, `spr_groups:[{threshold_sec:120,num_candidates:20},{threshold_sec:300,num_candidates:20}]`, `max_top_creator_candidates:20` (`top_creator_min_p50:60`), `diversity_total_candidates:30` | `Statsig CFG 3478718458`, `CFG 2308516397` |
| Launch & update boosts | `play_boost {rise_start_plays:0, peak_plays:5000, fall_end_plays:10000, max_multiplier:1.2, max_age_days:30}`; `update_recency_boost {enabled:true, alpha:0.12, half_life_days:3, max_age_days:30}` | `Statsig CFG 3478718458`, `CFG 2308516397` |
| Community Playtests (`beta`) | `beta_min_day_n:1`, `max_plays_for_beta:75` (Lambda config `CFG 2934266991`: `max_plays:150`, `max_games_in_gallery:20`, `lambda_cache_ttl_secs:120`), `beta_same_creator_penalty:0.25`, `beta_remix_penalty:0.9`, `beta_quality_ranking_enabled:true`, `beta_rows_gumbel_temperature:1` | `Statsig CFG 3478718458`, `CFG 2934266991` |
| Swipe feed & dedup | `beam-web`: feed `served_model:"modelEntity-2-seq20260916_02"`, `i2i_ratio:0.5`, `num_games_to_rank:2000`, `num_games_to_rerank:100`, `hide_play_count:true`; `CFG 1881526868`: `gbdt-ranker` remote `150 ms`, `creator_reduce_min_gap:3`, `remix_family_dedup_enabled:true`, `replay_reduce_enabled:true` (`min_gap:3`, `top_clear:3`), `rank_gumbel_temperature:0.3` | `/api/exp-vardata`, `Statsig CFG 1881526868` |
| D0 curated priors & drops | Cohort `"D0, non-iOS, first D0 play"`: `sig_threshold=90s`, `EB shrinkage k=200`, `p_sig:0.26595`, `p_2nd:0.52557`, `p_ret:0.177`; dedup drops for `ip`, `creator`, `bigram`, `concept_tag`, `language_locked`, `junk` | `Statsig CFG 709560355` |
| Search ranking | `min_game_plays:500`, `game_plays_weight:0.8`, `game_quality_weight:0.7`, `name_match_weight:0.5` | `Statsig CFG 1005514169` |
| Shorts scoring formula | `feed: 0.25 + 2.75 x percentile(feed-card taps x finishing x Share)` + length-adjusted log-odds survival reach (`openers`: `<=45 s`, `600+` feed starts); `row: row-card taps/impression x finishing x Share / pool median`, `demote_played:0.2` | `Statsig CFG 3762169615` |
| Curated languages & FUE | `CFG 1653160424` curated `by_language` = **5 languages** (`ar`, `en`, `es`, `fr`, `id`, 30 games each); `CFG 2788923615` + `CFG 2428685993` FUE tag picker = 12 tags × 10 games (`max_fue_games:30`, `gumbel_temperature:0` `CFG 4142972848`) | `Statsig CFG 1653160424`, `2428685993`, `2788923615`, `4142972848` |

### 1.2 Newly Excavated Server Controls, Quotas, Wallet, Moderation & Runtime Traps (`[SEEN]` 2 Dec 2026)

| Mechanism | Verbatim `SEEN` Rule / Value | Source |
|---|---|---|
| **Web `capabilities.needs` hard blocker** | `r={haptics:!0,motion:!0,camera:!0,mic:!0}`, blocked levels `["recommended","required"]`. Function `s(e)` returns `undefined` for `playContextCdnUrl` on Web if **ANY** of those 4 is `"recommended"` OR `"required"`! Only `"optional"` or `{}` plays on Web. | Production JS `163l_g10al3p5.js` mod `819997` & `532269` (`dpl=PROD-46722105511-1`) |
| **Server publish / republish quotas & shadowban tier** | `free` tier: `user:publishes:day = 2`, `user:republishes:day = 5`, `user:cover_photo_uploads:day = 20`, `user:profile_picture_uploads:day = 20`, `user:push:newgame:day = 10` (`CFG 97816540` global ceiling `max_daily_publishes: 10`). Tier `"shadowbanned"` zeroes medium/expensive AI edit & premium audio budgets. | `Statsig CFG 1244603571`, `CFG 97816540` |
| **Creator AI Wallet payout** | `dimension_key: "user:ai_wallet:balance"`, `min_significant_plays: 200`, `rate_micro_usd_per_1000_plays: 1000000` (**\$1.00 per 1,000 significant plays**), `wallet_cap_micro_usd: 200000000` (**\$200 cap**). | `Statsig CFG 2694162980` |
| **On-demand velocity/quality review trigger** | `enabled:true`, `review_on_demand_enabled:true`, `shadow_mode:true`, `trigger_min_plays:1000`, `trigger_24h_ratio:0.05`, `trigger_48h_ratio:0.05`; review verdict enforcement active since `2026-09-09` (`CFG 3509267210`). | `Statsig CFG 1533132705`, `CFG 3509267210` |
| **Dual cover/image moderation** | OpenAI `omni-moderation-latest` (`sexual`, `self-harm*`, `violence`, `violence/graphic`, 5 s timeout) **+** AWS Rekognition (`Explicit`, `Self-Harm`, `Death and Emaciation`, `Hate Symbols`, `Implied Nudity`, `Obstructed Intimate Parts`, `min_confidence: 80`). | `Statsig CFG 3530317660` |
| **`minecraft` title-keyword trap** | LLM taxonomy (`CFG 1130303889`): *"Strong signals: 'Minecraft', 'craft' or 'mine' in the title; a first-person or third-person 3D voxel..."* — and `minecraft` is inside BOTH `hidden_theme_rows: ["minecraft","chess"]` AND `premium_row_dedup_themes: ["chess","merge","creative","minecraft"]` (`CFG 3478718458`)! | `Statsig CFG 1130303889`, `CFG 3478718458` |
| **Heartbeat expiry, active play & ad passback** | Server `max_heartbeat_age_in_secs: 15` (`CFG 4241207897`), `debounce_time_ms: 30000` (`CFG 4018258202`). `ActiveGameSessionTracker` (`19nyn3kf0j8yr.js`) fires `SESSION_LENGTH_40_SECONDS` (40 s), `5m` (300 s), `10m` (600 s), `15m` (900 s), resets on gap `>300 s`, and calls `onActivePlay` **only when `sawHeartbeat && hadInput === true`**. `PassbackSignalTracker` (`0y644js3sinla.js` mod `94481`) clamps each step's `playMs` to `<= 10000 ms` and fires Google Ads / Meta passbacks: `Session40s` **\$0.10**, `Session5m` **\$0.50**, `Session10m` / `SECOND_SESSION_WITH_PLAY` (`>=60 s`, non-paid session #2) / `OWNED_RETURN_D1_7` / `OWNED_RETURN_D8_30` **\$1.00**, `OWNED_RETURN_*_5_MINUTES` **\$5.00**, `*_15_MINUTES` **\$15.00**, `*_30_MINUTES` **\$30.00**, plus `APP_INSTALL_POSSIBLE` (`>=30 s` on paid click). | `Statsig CFG 4241207897`, `4018258202`; JS `19nyn3kf0j8yr.js`, `0y644js3sinla.js`, `09ktybnlp05-3.js`, `2fwjyxecs69yt.js` |
| **Multi-region event relay & FPS** | 100% relay in `ap-southeast-1` (Singapore) & `us-west-2` (`CFG 3870499678`). `FEED_GAME_FPS` sends `fps`, `fpsMin`, `fpsStd`, `fpsP50`, `fpsP90`, `fpsP99` to Kinesis (`0y644js3sinla.js`). `perf-improvements` exempts 12 specific games from PowerVR CPU canvas raster. | `Statsig CFG 3870499678`, `exp-vardata`, JS `0y644js3sinla.js` |
| **Paid UA ads** | Google Ads actively sends paid traffic to `41 Ragdoll Executions` (`ad-google-and-41-ragdoll-executions`, `CFG 842697958`); 7 Meta ad-set slots defined (`meta-conversions-enabled: on`, `appsflyer: on`). | `Statsig CFG 842697958`, `/api/exp-vardata` |

---

## 2. Live 30-Guest Web vs Android App vs iOS App Recommender Read (`[SEEN]`, 2 Dec 2026)

| Surface / Cohort (5 fresh guests each) | Active Recsys Arms & Algorithms (`SEEN`) | Cards Served (`uniq`) | Cold `<200` Plays | Remix Share | Median Plays | Median Age | Larisha Hits |
|---|---|---:|---:|---:|---:|---:|---:|
| **Web Feed `D0`** | `beam-web/stream` (5/5) · `feed-v0-d0-f1` | 99 (78) | **8/99 (8.1%)** | 47/99 (47%) | 138,256 | **15.0 d** | 0 |
| **Web Feed `D7`** | `beam-web/stream` (4), `recsys_cold_games_v2/cold-insert-playtest` (1) | 97 (88) | 2/97 (2.1%) | 50/97 (52%) | 93,705 | **14.6 d** | 0 |
| **Android App Feed `D0`** | `recsys-long-time-holdout-backtest/rebeam` (4), `none` (1) | 41 (23) | 1/41 (2.4%) | 19/41 (46%) | 118,731 | **35.1 d** | 0 |
| **Android App Feed `D7`** | `recsys_cold_games_v2/*` (3), **`new-beam-app-v1/new_beam`** (`feed-beam`), `recsys_reranker_recipes_v2/G1F1-ranking-control` | 45 (25) | **0/45 (0%)** | 28/45 (62%) | 76,794 | **32.6 d** | 0 |
| **iOS App Feed `D0`** | `rebeam` (2), **`recsys_reranker_recipes_v2/G1F1-ranking-semantic-code`** (1), **`beam-ranker-v2/G1F1-ranking-v2-short`** (1) | 40 (25) | **0/40 (0%)** | 18/40 (45%) | 118,731 | **21.6 d** | 0 |
| **iOS App Feed `D7`** | `beam-ranker-v2/G1F1-ranking-v2-w2` (1), **`G1F1-ranking-semantic-code`** (1), `new-beam-app-v1/new_beam` (1), `cold-insert` (1) | 37 (23) | **0/37 (0%)** | 24/37 (65%) | 98,745 | **21.6 d** | 0 |

**Cross-Platform Gallery Pool Sizes & Overlap (5 guests per platform, `dayN=7`, `[SEEN]`):**
- **Pool sizes:** Web (`top_picks` 52, `trending` 124, `featured` 123, `beta` 94) vs **Android (`33 / 29 / 33 / 18`)** vs **iOS (`30 / 34 / 36 / 15`)** — App rows draw from a **3–5× narrower elite pool**!
- **Top-15 Overlap:**
  - `trending`: **Web ∩ Android = `0/15` (0%)**, **Web ∩ iOS = `1/15` (7%)**, Android ∩ iOS = `4/15`.
  - `featured`: **Web ∩ Android = `1/15`**, **Web ∩ iOS = `2/15`**, Android ∩ iOS = `5/15`.
  - `top_picks`: Web ∩ Android = `6/15`, Web ∩ iOS = `5/15`, **Android ∩ iOS = `10/15` (67%)**.
  - `feed D7` Top-12: **Web ∩ Android = `1/12`**, **Web ∩ iOS = `1/12`**, Android ∩ iOS = `6/12`.
- **Live Seasonal/Theme Windows (`2026-12-02`, `[SEEN]`):**
  - `winter_2026` ("Winter ❄️"): Live **5/5 on Web, Android, and iOS** (`50` Web / `8` per page Android) with entries at **`191–577` plays**!
  - `cat_mania` ("Cat Mania"): Live **5/5 on Web, Android, and iOS** (`50` Web / `8` per page Android) with entries at **`2,138–5,672` plays**!
  - `local_multiplayer` ("Party"): Web-only (`21/21 = 100%` `@standardcombo`), `0` games on Android.

---

## 3. Forensic Source-Code Audit: Top-15 Fastest Winners vs Top-10 App Champions vs Larisha (`[SEEN]`)

### 3.1 Top-15 Fastest Non-Owner Games (24 h Velocity, 2 Dec 2026)

| # | Game (@Creator, Type, Age) | +24 h | Total | Like% | Share% | Cover | Engine & Code | `save` | `lbCfg/Code` | `lib.share` | `gcm2` |
|---:|---|---:|---:|---:|---:|---|---|:-:|:-:|:-:|:-:|
| 1 | VERITY CITY (`@h4lw4`, Orig, 5d) | +133,755 | 510,063 | 1.53% | 0.29% | IMG | Three.js `5240 KB` (331 glb) | Y | Y / N | N | Y |
| 2 | Kitten Princess Rescue (`@wooodyeltib`, Orig, 6d) | +107,179 | 306,034 | **2.32%** | 0.43% | WEBP | Canvas2D `107 KB` (164 assets) | Y | N / N | N | Y |
| 3 | Astrocade's Mod (`@Abdulloh`, Orig, 3d) | +95,700 | 129,093 | 1.09% | 0.19% | WEBP | Three.js `353 KB` (`121` remixes!) | N | N / N | N | Y |
| 4 | SHERU BHAI MAFIA AURA ∞ (`@aamish2110`, Remix, 4d) | +85,085 | 156,008 | 1.35% | 0.47% | IMG | Three.js `834 KB` | Y | Y / Y | N | Y |
| 5 | Abandoned Waterpark: Restoration Sim (`@amanda.lee`, Orig, 5d) | +59,252 | 236,846 | 1.42% | **1.77%** | WEBP | Three.js `249 KB` | Y | Y / Y | Y | Y |
| 6 | Creeper Chaos Craft (`@XYR`, Remix, 3d) | +59,206 | 96,386 | 1.57% | 0.36% | WEBP | Three.js `229 KB` | Y | N / N | N | Y |
| 7 | Cheat Sheet: 3D Exam Stealth (`@lilynette`, Orig, 28d) | +55,636 | 564,176 | 1.45% | 0.36% | IMG | Three.js `97 KB` | Y | Y / Y | N | Y |
| 8 | Don't Touch the Lava: Sleepover (`@KingJack`, Orig, 3d) | +54,877 | 88,998 | 1.34% | 0.26% | WEBP | Three.js `1357 KB` (0 glb, i18n) | Y | N / Y | N | Y |
| 9 | Web Swing: Skyline Hero (`@Anyagirl`, Remix, 3d) | +44,740 | 83,538 | 1.44% | 0.38% | WEBP | Three.js `474 KB` | Y | N / N | N | Y |
| 10 | Canvas Flow (`@fkt86`, Orig, 18d) | +43,237 | 325,508 | 1.05% | 0.23% | WEBP | Canvas2D `234 KB` | Y | N / N | N | Y |
| 11 | Complete the Drawing (`@TheOGmaker`, Remix, 4d) | +42,122 | 186,618 | 0.99% | **1.83%** | WEBP | Canvas2D `378 KB` | Y | Y / Y | N | Y |
| 12 | 41 Ragdoll Executions (`@psgame_studio`, Remix, 46d, **Paid Ads**) | +39,145 | 2,004,105 | 1.45% | 0.49% | IMG | Three.js `971 KB` | N | N / N | N | N |
| 13 | Color Buddies (`@CreatorAli`, Remix, 2d) | +39,048 | 63,337 | 0.97% | 0.18% | IMG | Canvas2D `712 KB` (i18n) | Y | Y / N | N | Y |
| 14 | Sheru Bhai Muscle Building (`@aamish2110`, Remix, 8d) | +37,748 | 241,458 | 1.12% | 1.08% | IMG | Three.js `152 KB` | Y | Y / Y | N | Y |
| 15 | Pringle Master (`@Silly_Games`, Remix, 5d) | +34,959 | 52,388 | 1.25% | 0.14% | IMG | Canvas2D `105 KB` | Y | N / N | N | Y |

### 3.2 Aggregate DNA Comparison: Top-15 Daily vs Top-10 App `top_picks` vs Larisha Top-6 (`[SEEN]`)

| Metric | Top-15 24h Winners | Top-10 Android/iOS `top_picks` | Larisha Top-6 (`Draw It Alive`, `Soap`, `Rub`, `Reel & Hatch`, `Ice Cream`, `Dum Biryani`) |
|---|---:|---:|---:|
| **Original vs Remix** | 8 Orig / 7 Remix | **10/10 Original (100%)** | 6/6 Original |
| **3D Three.js share** | 10/15 (67%) | **9/10 Three.js (90%)**, 1 PixiJS | 5/6 Three.js, 1 Canvas2D |
| **Still Cover (WebP/IMG) vs GIF** | **15/15 Still (0% GIF!)** | 9/10 Still, 1 GIF (`Forge Beyond`) | 6/6 WebP Still (fixed today) |
| **`saveUserGameState`** | **13/15 (87%)** (`13/14` organic) | **8/10 (80%)** | 6/6 (100%) |
| **Leaderboard (`lbCfg`+code)** | 7/15 cfg (6/15 code) | **8/10 (80%)** | 6/6 (100%) |
| **Median `likeCount / plays`** | **1.35%** (`0.97–2.32%`) | **1.93%** (`1.22–2.86%`) | `1.25%` (`0.98–1.71%`; `Reel & Hatch` `1.65%`) |
| **Median Age** | **4 days** (`2–46 d`, launch boost!) | **28.5 days** (`13–53 d`, proven retention!) | 14.5 days |
| **Live App Visibility (`2 Dec`)** | Mixed Web+App | **High Android + iOS `top_picks`** | **0% App on 64/65** (`Dum Biryani` `0.3%` only) |

**Key Structural Diagnosis (`[INFERRED from SEEN]`):**
Larisha's technical stack (`Three.js`, `saveUserGameState`, `leaderboard`, `lib.share`, WebP covers, 7 languages, `gcm2`) is ALREADY equal to or stronger than Top-15 winners! The gap keeping Larisha at **#89 (`39K/day`, 0% App)** instead of **Top 15 (`100K–230K/day`, Web + App)** is **NOT missing SDK calls** — it is **3 concrete product/algorithm levers**:
1. **Like-rate & Session Depth ceiling (`1.25%` vs `1.93%` App `top_picks`):** App `top_picks` champions (`Forge Beyond`, `Throw Food for Animals`, `Slap and steal a car`, `Steal an Egg`, `Frost Harbor`) are **open-ended sandbox / tycoon / steal-collect / progression worlds** where players stay **`>5–15 min`** (`deep_spr > 300 s`, `OWNED_RETURN_D1_7_5_MINUTES` \$5–\$30) and hit **`1.8–2.8%` likes**, whereas short ASMR task loops (`Soap Carving`, `Ice Cream Roll Art`) peak early. Larisha's closest match to App `top_picks` DNA is **`Reel & Hatch`** (`p50 111 s`, `>5m 20.5%`, `like% 1.65%`, `44,728` plays — just `5,272` shy of `50,000`!).
2. **Missing the 2 low-competition live Web+App seasonal rows (`winter_2026` & `cat_mania`):** Both rows are live 5/5 on Web, Android, and iOS right now with `<600` play entries in `winter_2026` and `<5K` play entries in `cat_mania`.
3. **Title/taxonomy traps & cold-start dilution:** Never use `'craft'` or `'mine'` in 3D/voxel titles (`CFG 1130303889` routes them into hidden `minecraft` row — watch `Mega Dozer: Crush & Mine Tycoon` & `Candy Mine Vacuum`), never launch >1 game inside the same `beta` window (`beta_same_creator_penalty: 0.25`), and never set `capabilities.needs` to `"recommended"` or `"required"` on `haptics/motion/camera/mic` (`163l_g10al3p5.js` kills Web `playContextCdnUrl`).

---

## 4. Concrete Action Plan for Future Games (Separated by Evidence Tag)

1. **`[SEEN]` Mandatory Platform Checklist (Every Build & Update):**
   - `capabilities.needs`: ONLY `{"haptics":"optional"}` or `{}` — NEVER `"recommended"` or `"required"` (`163l_g10al3p5.js`).
   - Clear `dead_game_config` (`plays_threshold: 200, min_p50_secs: 40`), theme row (`min_p50: 40, min_p75: 75`), `Featured` (`min_p50: 50`), and `diversity` (`spr_groups: [120s, 300s]`) (`CFG 288433364`, `CFG 3478718458`).
   - Keep player input cadence frequent so `GAME_INTERACTION_HEARTBEAT` (`5 s`, server `max_heartbeat_age_in_secs: 15`) stays `hadInput === true`, feeding `onActivePlay` (`19nyn3kf0j8yr.js`), `GAME_PLAY_30S`, and `PassbackSignalTracker` (`0y644js3sinla.js`, up to \$30 `OWNED_RETURN_D1_7_30_MINUTES` / `D8_30`).
   - Ship `lib.saveUserGameState` + `persistent_storage_config.leaderboard` (`weekly-leaderboard-2: tabs-default-weekly`) + `lib.share` (`share-to-compete-dynamic-thumbnail`) + clean `polish_level: high/exceptional` code for `G1F1-ranking-semantic-code` (`CFG 2545188187`, live Android/iOS probe).
   - Avoid `'craft'` / `'mine'` in 3D/voxel titles (`minecraft` hidden row, `CFG 1130303889`), avoid `chess`/`merge`/`creative` premium dedup collision when aiming for `top_picks`/`featured` (`CFG 3478718458`), write unique description (`dedup-description`) and distinct title bigrams (`CFG 709560355`).
   - Set still WebP/PNG cover BEFORE `publish_game` (`set_thumbnail` updates draft only; passes OpenAI `omni-moderation-latest` + Rekognition `>=80`, `CFG 3530317660`).
   - Respect server quota `user:publishes:day = 2`, `user:republishes:day = 5` (`CFG 1244603571`) and avoid launching two new games simultaneously while one is `<75` plays (`beta_same_creator_penalty: 0.25`, `CFG 3478718458`).
   - Maintain `FEED_GAME_FPS` Optimal `40+` with low `fpsStd`/high `fpsMin`, `0` `console.error` (`GAME_ERROR`), and fast load (`GAME_PLAY_LOAD_TIME` / TTFI `<5 s`).
2. **`[DESIGN CHOICE]` Core Loop Blueprint to Win BOTH Web & Mobile App (`top_picks` + `OWNED_RETURN`):**
   - **Target 3D Three.js Original open-ended progression loop** (steal/collect/restore/tycoon/stealth-escape/survival — matching `VERITY CITY`, `Abandoned Waterpark`, `Forge Beyond`, `Steal an Egg`, `Frost Harbor`, `Cheat Sheet`) instead of 1-shot mini-tasks.
   - **0–2 s instant live action**, tactile interaction every **<= 3–4 s** (never idle >5 s), layered goals spanning **40 s -> 120 s -> 300 s -> 15 min**, plus an **unfinished persistent hook** (overnight hatch/upgrade vault + weekly leaderboard rank chase) that fires `D1–D7` return sessions `>= 5 min`.
   - **Immediate Portfolio Execution (`[INFERRED from SEEN]`):**
     1. **Priority 1 (This Week, <= 6 days left):** Land `Reel & Hatch` past **50,000 plays** before ~8 Dec (`update_recency_boost` window) to test Players' Choice (`top_picks`) entry on Web + App.
     2. **Priority 2 (Next New Original Game):** Target **`winter_2026` ("Winter ❄️")** (open 5/5 on Web + Android + iOS with `191–577` play entries!) with a 3D Three.js Restoration / Collect-Tycoon loop (`Wash Island` / `Snowy Restoration` / `Winter Village Tycoon` — zero `'craft'`/`'mine'` words!), OR a **Cat-titled 3D progression game** targeting **`cat_mania`** (`5/5` on Web + Android + iOS).
     3. **Priority 3 (Keep Holding `Jelly Bump Party`):** `local_multiplayer` ("Party") is still `21/21` `@standardcombo` on Web and `0` on Android.

---

## 5. `UNKNOWN` (Not Exposed Client-Side)
- Internal feature weights of remote `gbdt-ranker`, `modelEntity-1/2`, `beam-ranker-v2`, and `new-beam-app-v1`.
- Exact server-side eligibility query populating `winter_2026` and `cat_mania` (dynamic server rows, not hardcoded in Statsig).
- Exact reason Android/iOS `feed` and `gallery` currently give `0%` visibility to 64/65 of Larisha's games (whether driven by `G1F1-ranking-semantic-code`, historical App D1 retention, or cohort seed history).
- Larisha's live 2 Dec signed-in owner analytics (`p50`, `CTR`, `FPS Optimal %`, actual `D1 retention`) — requires signed-in owner analytics screenshot or Astrocade MCP session.
