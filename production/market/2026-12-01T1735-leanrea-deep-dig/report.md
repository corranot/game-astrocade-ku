# Astrocade Backend Deep Dig (Leanrea) & Live Account Analytics, 1 Dec 2026 (17:15–17:37 UTC / 2 Dec 00:15–00:37 WIB)

Asked by Larisha (1 Dec 17:14–17:28 UTC / 2 Dec 00:14–00:28 WIB):
1. "analisis data analytics akun astrocade aku"
2. "pake leanrea di github aku : cek detail backend astrocade lengkap, gali sangat dalam semua info apapun, analisis detail mendalam semua pola algoritma terkini untuk strategi yang harus diterapkan ke game2 kita kedepannya"
3. "semua apapun wajib simpan ke repo"

Read-only acquisition following `.claude/skills/leanrea/SKILL.md`: 162 production Next.js JS chunks (`dpl=PROD-46363770332-1`), live `Statsig /v1/initialize` (77 dynamic configs, 65 gates, 2 layers), live `/api/exp-vardata/sdk/v2/vardata` (**160 active flags & JSON payloads**), live `/v4/feed` probes (`D0` vs `D1` vs `D7`, Web vs Android), live Astrocade MCP `list_my_games` (all 68 games) + `get_game_dev_guide`, cross-joined with `data/account-snapshots/2026-11-30.jsonl`, `origin/traffic-data`, and `../2026-12-01T0820-deep-dig/data/analytics-7d.txt`.

Every claim is marked **SEEN** (directly measured/observed in live artifacts), **INFERRED** (strategic reading), or **UNKNOWN** (not exposed client-side).

---

## Sources Saved in `data/`

| File | Contents |
|---|---|
| `data/my-games.json` | Live MCP `list_my_games` (68 games: 65 public, 3 private) at `2026-12-01T17:15:05Z` (also saved to `data/account-snapshots/2026-12-01.jsonl`) |
| `data/exp-vardata.json` | All 160 active `/api/exp-vardata/sdk/v2/vardata` flags and JSON payloads (`beam-web`, `recsys_cold_games_v2`, `perf-improvements`, `force-update-config`, social/leaderboard/share/push flags) |
| `data/live-probe.json` | Live Statsig diff vs `08:18Z`, `top_creators` check (`CFG 2471504554`), Android D0 vs D7 arm split (20 guests), Android D7 theme rows (24 reads), `beta` row D0 vs D7, and live account summary |

---

## 1. Live Account Analytics (68 Games, `2026-12-01T17:15Z` / `2 Dec 00:15 WIB`)

- **Totals (SEEN):** 68 games (`65` public/approved, `3` private/not_ready), **1,774,385** lifetime plays (`7` games ≥100K, `6` games 50K–100K, `9` games 10K–50K, `11` games 1K–10K, `20` games 200–1K, `12` games <200).
- **24-hour trajectory (SEEN):**
  - Owner analytics full days: 25 Nov `14,622` → 26 Nov `50,365` → 27 Nov `76,015` → 28 Nov `67,963` (-10.6%) → 29 Nov `53,210` (-21.7%) → 30 Nov `43,138` (-18.9%).
  - **Live 24h rolling (`30 Nov 17:02Z → 1 Dec 17:15Z`, normalized to 24h):** **`38,703` plays (-10.3% vs 30 Nov)**.
  - **Same-hour-of-day comparison (`12:00–17:15 UTC` / `19:00–00:15 WIB`):** 30 Nov `2,557 plays/hr` → 1 Dec **`2,285 plays/hr` (-11%)**. The drop is decelerating because **Draw It Alive stabilized**.
- **Concentration risk (SEEN):** Draw It Alive is **61.0%** of all 24h plays (up from 55% on 30 Nov); Top 3 = **82.9%**; Top 5 = **88.5%**.

| Rank | Game | Lifetime | 30 Nov | Live 24h | Same-hr `12–17Z` | p50/p75 (7d) | >5 min | CTR 27→30 | Cover · App Vis |
|---:|---|---:|---:|---:|---:|---:|---:|---:|---|
| 1 | Draw It Alive | 158,021 | 23,920 | **23,628** | 1,394→1,479/h (**+6%**) | 87/185 s | 12.8% | 60→60% | gif · 0% |
| 2 | Soap Carving | 75,815 | 8,479 | **5,533** | 502→242/h (**-52%**) | 70/140 s | 7.2% | 63→67% | gif · 0% |
| 3 | Rub It Away | 111,831 | 3,508 | **2,943** | 193→155/h (**-20%**) | 84/171 s | 10.0% | 53→46% | webp · 0% |
| 4 | Reel & Hatch | 43,625 | 901 | **1,142** | 89→77/h (-13%) | **111/262 s** | **20.5%** | 59→53% | gif · 0% |
| 5 | Paws & Chaos | 7,651 | 1,485 | **989** | 77→47/h (-39%) | 60/113 s | 4.7% | 63→60% | gif · 0% |
| 6 | Grab and Park | 28,529 | 654 | **819** | 41→50/h (**+22%**) | 64/132 s | 8.6% | 61→70% | webp · 0% |
| 7 | Ice Cream Roll Art | 6,507 | 872 | **607** | 49→22/h (**-55%**) | **107/220 s** | **15.0%** | 63→53% | gif · 0% |
| 8 | NEKO ZOOMIES | 3,307 | 574 | **458** | 34→31/h (-9%) | 67/133 s | 6.1% | 64→63% | gif · 0% |
| 9 | Toybox Town | 27,405 | 87 | **275** | 4→26/h (**+550%**) | 83/188 s | 14.7% | 65→63% | webp · 0% |
| 10 | Blueprint Builder | 123,134 | 166 | **254** | 8→22/h (**+175%**) | 81/173 s | 10.9% | 58→63% | webp · 0% |
| 11 | Pin & Bloom | 5,208 | 311 | **242** | 24→10/h (-58%) | 73/141 s | 6.7% | 56→60% | gif · 0% |
| 12 | Candy Mine Vacuum | 2,414 | 27 | **188** | 2→29/h (**+1350%**) | 68/100 s | 2.0% | 75→52% | webp · 0% |
| — | Block Smash Crew | 1,183 | 297 | **30** | 39→1/h (**-97%**) | **101/204 s** | **12.5%** | 40→35% | webp · 0% |

- **Cover read (GIF vs WebP, SEEN):** 9 GIF games dropped `-11%` 24h (`36,914 → 32,764`, same-hr `-12%`); 55 catalog WebP games (excluding Rub It Away) **rebounded +10% 24h** (`2,716 → 2,999`, same-hr **+20%**) led by 29–30 Nov refreshed titles (Toybox Town, Candy Mine Vacuum, Grab and Park, Blueprint Builder, Tiptoe & Hatch). However, **Rub It Away** (switched to WebP) fell in CTR `53% → 46%` (`-20%` same-hr). Do not replace GIF covers on top earners until 1–2 Dec CTR is read from owner analytics.
- **New public launches today (0.4d, SEEN):** `Mega Dozer` (`128` plays, `8/hr`, web `incremental:en` 60%), `Mutant Lab` (`77` plays, `6/hr`, web `merge:en` 30%).
- **Last week's 7 launches (SEEN):** only `Get Off My Grass!` (`261` plays, `+33%` same-hr, `p50 61s`, `>5m 8.9%`) and `Voxel Wonderland` (`179` plays, `+200%` same-hr, `p50 72s`, 21 short of 200 gate) show life.
- **3 private drafts (`not_ready`, SEEN):** `Ice Chip Rescue` (`0`), `Fix It Doodle: Pet Rescue` (`0`, Draw It Alive sequel), `Jelly Bump Party` (`1`, waiting on Party row still 20/20 `standardcombo`).
- **Update window correction (SEEN):** `Reel & Hatch` first-published `2026-11-08T10:54Z` (`ours-public.json` `fp: 1794135285`) → 30-day update boost window stays open until **~8 Dec 2026** (~6.7 days left), needing 6,375 plays to cross 50K for Players' Choice.

---

## 2. New Backend Discoveries Beyond the 08:20 UTC Dig (`SEEN`)

### 2.1 Second Experiment Engine (`/api/exp-vardata/sdk/v2/vardata`, 160 flags)
- **`beam-web` (`exp-11`, payload SEEN):**
  - Feed: `served_model: "modelEntity-2-seq20260916_02"`, **`i2i_ratio: 0.5`** (half of swipe feed retrieval is Item-to-Item co-play neighbors!), `num_games_to_rank: 2000`, `num_games_to_rerank: 100`, `history_enabled: true`, `hide_play_count: true`.
  - Gallery: `served_model: "modelEntity-1-seq20260916_02"`, `num_games_to_rank: 5000`, `num_games_to_rerank: 100`, `head_rows: "recommended_trending"`.
- **`recsys_cold_games_v2` (`cold-insert-playtest`, payload SEEN):**
  - Feed: `warm_pool: "graduated"`, `exclude_unmeasured: true`, `cold_insert_source: "cold_list"`, `cold_insert: {fraction: 0.05, min_separation: 0, protected_head: 3}`.
  - Gallery: `warm_pool: "graduated"`, `exclude_unmeasured: true`, `theme_cold_seeding: "cold_list"`.
  - **Live Android probe (20 guests, SEEN):** `D0` (`user-day-n: 0`): **0/10** in `recsys_cold_games_v2` (`6/10` in `rebeam` holdout). `D7` (`user-day-n: 7`): **4/10 (40%)** in `recsys_cold_games_v2` (`control` / `cold-insert-playtest` / `cold-beam`) and **4/10 (40%)** in `recsys_reranker_recipes_v2` (`semantic-code-skipped` / `skipped-neighbors`).
- **Active product & social flags (`SEEN`):**
  - `weekly-leaderboard-2: tabs-default-weekly` (leaderboards now default to Weekly — fresh competition every week!).
  - `leaderboard-share-experiment: share-to-compete-dynamic-thumbnail`, `share-on-replay: copylink`, `share-preview-card: branded`, `feed-share-count: treatment`.
  - `show-thumbnail-in-feed-experiment: treatment`, `play-without-reload-mobile: on`, `play-without-reload-web: on`.
  - `push_new_player_v2: continue`, `push_heads_up: heads_up`, `top-picks-realtime-v2: treatment`, `theme-affinity-ordering: treatment`, `community-playtest: treatment`, `star-creator: on`.
  - `perf-improvements`: `powervrCanvasCpuRasterExemptGameIds` (12-game workaround list for PowerVR Android GPU canvas raster issues).

### 2.2 `beta` ("Community Playtests") Is Live — Only Gated by `user-day-n >= 1` (`SEEN`)
- Previous digs queried `user-day-n: 0` and reported `beta` as empty. `CFG 3478718458` sets **`beta_min_day_n: 1`** (and `game_jam_min_day_n: 2`).
- Live test at `user-day-n: 7`: `beta` returns **22–25 games on web** and **3–4 games on Android** (56 unique games across 6 draws, all under ~150–177 plays).
- **Critical penalty in `CFG 3478718458`:** `beta_same_creator_penalty: 0.25` and `beta_remix_penalty: 0.9` — releasing multiple new games on the same day cuts the second game's `beta` score by **75%**.

### 2.3 Exact Runtime Telemetry & Heartbeat Mechanics (`0t6dhg1_dyy1h.js`, `19nyn3kf0j8yr.js`, `1eq6hrpj0sw-x.js`, `2fwjyxecs69yt.js`)
- **5-second heartbeat (`setInterval(..., 5000)`):** emits `GAME_INTERACTION_HEARTBEAT` (`hadInput: "true" | "false"`).
- **`ActiveGameSessionTracker.recordEvent(ts, hadInput)` (`19nyn3kf0j8yr.js`):** **only accumulates `onActivePlay` when `hadInput === true`** (and gap ≤ 5 min). Passive animations/cutscenes > 5 s without touch drop active time!
- **`GAME_PLAY_30S`:** fires at `active_ms >= 30000` only if gesture count `> 0`.
- **`ACTIVE_GAME_EVENT` (Kinesis):** logs `firstGestureMs`, `active_ms`, `gestures`, `gestures_v2`, `gestureEvents`.
- **`FEED_GAME_FPS` (Kinesis, `0t6dhg1_dyy1h.js@14481`):** logs `fps`, **`fpsStd`**, **`fpsMin`**, **`fpsP50`**, **`fpsP90`**, **`fpsP99`** — frame-time jitter and low-percentile drops are tracked directly, not only average FPS.
- **`GAME_PREVIEW_LOAD_TIME` & `GAME_PLAY_LOAD_TIME` (`1eq6hrpj0sw-x.js`):** logs `contextFetchMs`, `runMs`, `totalMs`, `contextCacheHit`, `codeMinified`, `promoted`, `stageAtTap`.
- **Retention conversion windows (`2fwjyxecs69yt.js`):** `D1` = `24–48 h`, `D3` = `72–96 h`, `D7` = `168–192 h`, `D30` = `720–744 h`, triggered specifically by `GAME_INTERACTION_HEARTBEAT`.

### 2.4 Astrocade's Ad Conversion Value Ladder (`0omp5f-yu1d5f.js`, `SEEN`)
| Event | Google Ads / Meta Value (USD) | Multiple vs 40s |
|---|---:|---:|
| `game_play_30s` / `Session40s` | \$0.10 | 1× |
| `Session5m` (5 min) | \$0.50 | 5× |
| `Session10m` / `SECOND_SESSION_WITH_PLAY` (≥60s) / `OWNED_RETURN_D1_7` | \$1.00 | 10× |
| `Session15m` | \$1.50 | 15× |
| **`OWNED_RETURN_D1_7_5_MINUTES`** | **\$5.00** | **50×** |
| **`OWNED_RETURN_D1_7_15_MINUTES`** | **\$15.00** | **150×** |
| **`OWNED_RETURN_D1_7_30_MINUTES`** | **\$30.00** | **300×** |

### 2.5 LLM Game Taxonomy & `polish_level` Rubric (`CFG 1130303889` & `CFG 2545188187`, `SEEN`)
- Automated LLM classifier (`max_games_per_run: 2000`, `20` concurrent calls) scores 14 dimensions (`themes`, `genre`, `art_style`, `setting`, `tone`, `difficulty`, `main_activity`, `progression`, `loop_length`, `learning_curve`, `primary_control`, `secondary_control`, `perspective`, **`polish_level`**).
- **`polish_level: high`** explicitly rewards *"juicy feedback for interactions, optimized loading times, **leaderboard support**, etc."*
- **`polish_level: exceptional`** explicitly rewards *"multiple layered polish systems working together. **The code is clearly very thought out** to make sure each aspect of gameplay shines."*
- `hidden_theme_rows: ["minecraft", "chess"]`; `premium_row_dedup_themes: ["chess", "merge", "creative", "minecraft"]`; home-row `diversity` buckets **`spr_groups: [120s, 300s]`** (`CFG 3478718458`).

### 2.6 `top_creators` Check & App Returning-User Visibility (`SEEN`)
- **`CFG 2471504554` (`top_creators`, 133 IDs):** neither Larisha (`Google_110121609879044057577`, 1.77M plays) nor `standardcombo` (`Google_100893438673828299187`) is in this list (which grants `max_top_creator_candidates: 20` at `top_creator_min_p50: 60`).
- **Live Android `dayN = 7` visibility:** `0/24` across 8 theme rows + `0/20` across D0/D7 feed+gallery checks.
- **Live Statsig diff (17:35Z vs 08:18Z):** 76/77 dynamic configs unchanged; only `CFG 4154952081` flipped `show_game_feed_20250815: false → true`.

---

## 3. Prioritized Strategy Blueprint for Our Games (`INFERRED` from `SEEN`)

1. **Design every game for the \$5–\$15 curve (`0–2 s → 2 min → 5 min → D1–D7 Return`):**
   - Touch/input every **≤3–4 seconds** (no passive waits > 5 s so `hadInput: true` stays continuous).
   - Chain rounds past the **120 s** and **300 s** `spr_groups` thresholds (album, recipe book, upgrades, boss loop).
   - Pair `lib.saveUserGameState` (unfinished goal for `push_new_player_v2: continue`) + daily streak (`D1/D3/D7`) + **Weekly Leaderboard** (`persistent_storage_config.leaderboard` for `weekly-leaderboard-2` & `leaderboard-share-experiment`).
2. **Exploit `i2i_ratio: 0.5` with disciplined self-remix sequels:**
   - Keep `Fix It Doodle: Pet Rescue` as a self-remix with distinct title bigrams, 100% new description (`dedup-description`), and new art/levels; publish when `Draw It Alive` is stable (now `+6%` same-hr) and never on the same day as a parent publish.
3. **Push `Reel & Hatch` past 50K before ~8 Dec (Players' Choice target #1):**
   - 6,375 plays short, `#1` session quality (`p50 111s`, `>5m 20.5%`), ~6.7 days left in 30-day update boost window; focus 1 update on D1–D7 return hooks + Weekly Leaderboard.
4. **Space new game launches ≥3–5 days apart:**
   - Avoids `beta_same_creator_penalty: 0.25` in `Community Playtests` (`dayN >= 1`) and cold-start slot cannibalization under `recsys_cold_games_v2`.
5. **Write code & metadata for `polish_level: high/exceptional` + `semantic-code`:**
   - Clean, deliberate architecture, juicy VFX/SFX, leaderboard + `lib.share` (`crossOrigin='anonymous'`), explicit English genre words in title/description, avoid `chess`/`minecraft` (and watch `merge`/`creative` dedup), optimize `fpsMin`/`fpsStd` for PowerVR Android.
6. **Upgrade `>5 min` depth on `Soap Carving` (7.2%) & hold GIF covers on top earners:**
   - Check 1–2 Dec CTR before changing any top-earner GIF cover (`Rub It Away` dropped `53% → 46%` after switching to WebP).

---

## 4. Still `UNKNOWN`
- Internal feature weights of remote `gbdt-ranker` and `modelEntity-1/2`.
- Global App vs Web traffic share.
- Exact JSON item schema for `history` in `POST /v4/feed` (stubbed `[]` on web; probed guesses returned HTTP 400).
- Whether `top_creators` (`CFG 2471504554`) is still updated.
- Live `CTR 1–2 Dec`, `significant %`, `FPS Optimal %`, and actual `D1 retention` on Larisha's account (only visible on signed-in owner analytics).
