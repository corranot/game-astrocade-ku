# New-Game Brainstorm — 24h Platform Traffic & Web/App Check (2026-12-02 06:15 WIB / 2026-12-01 23:15Z)

Requested by Larisha: brainstorm a brand-new game from scratch based on the highest-traffic non-owner games on
Astrocade in the last 24 hours, grounded strictly in `SEEN` backend data (`docs/astrocade-distribution-playbook.md`
§0.1).

## Data Sources (`SEEN`)

1. **Exact 24h platform diff:** `origin/traffic-data:snapshots/2026-11-30T12.json.gz` vs `2026-12-01T12.json.gz` (24.0 h,
   all tracked public games excluding `Larisha`).
2. **Live 11.2 h velocity check (`2026-12-01T12:00Z` to `23:13Z`, normalized to 24 h):** live `/v3/games?view=profile`
   for the top 16 non-owner games.
3. **Live Web + Android surface check (`2026-12-01T23:13Z`):** `/v4/feed?filter=gallery` for `top_picks`, `trending`,
   and `featured` across 5 fresh guests each (`en`, `user-day-n: 7`) on both `x-app-platform: web` and `android`.

## 1. Top Non-Owner Games by 24h Traffic (Measured)

| Game | Creator | Live 24h pace | Prev 24h (30 Nov–1 Dec 12Z) | Total plays | Type | Live rows (5 guests each) |
|---|---|---:|---:|---:|---|---|
| VERITY CITY | h4lw4 | +132,685 | +136,154 | 450,262 | Original | `web:top_picks` 5/5 |
| Kitten Princess Rescue | wooodyeltib | +111,802 | +98,562 | 260,601 | Original | feed-driven |
| Abandoned Waterpark: Restoration Simulator | amanda.lee | +60,659 | +59,890 | 212,683 | Original | feed-driven |
| Cheat Sheet: 3D Exam Stealth | lilynette | +60,646 | +63,201 | 541,595 | Original | feed-driven |
| Complete the Drawing | TheOGmaker | +45,066 | +51,384 | 172,055 | Remix | `web:trending` 2/5 |
| Canvas Flow | fkt86 | +44,148 | +54,670 | 306,933 | Original | `web:trending` 2/5 |
| Glow Up Story 2 | Scarlet_99 | +34,096 | +36,332 | 102,806 | Original | `web:top_picks` 1/5 |
| School Rush | CityCentral | +32,486 | +29,297 | 157,493 | Original | `web:trending` 2/5 |
| Nakal Ninja: Exam Hall Escape | yellow_warrior | +30,060 | +26,424 | 63,294 | Remix | feed-driven |
| Sneaky Students Exam Snapshot | Leevai | +27,921 | +27,358 | 258,826 | Original | `android:trending` 1/5 |
| Runway Rivalry | drivingver | +27,384 | +25,329 | 301,697 | Original | feed-driven |
| Smash Everything! | Si1ver | +27,044 | +23,597 | 1,227,905 | Original | `web:trending` 4/5 |
| Floor is Lava! | Leevai | +26,359 | +23,190 | 203,964 | Original | `web:top_picks` 2/5, `android:top_picks` 1/5 |
| Tailbite: Snake Arena | lsk | +24,438 | +23,390 | 169,107 | Original | `web:trending` 1/5 |
| STEAL AN EGG WITH A CLAW FOR PETS | Jdevs | +23,713 | +28,399 | 105,283 | Remix | feed-driven |
| My Little Classroom | MochikoPlays | +19,535 | +24,734 | 138,101 | Original | feed-driven |

## 2. Live Android App `top_picks` & `trending` Leaders (Non-Owner, 5 Guests Each)

- **Dual-platform Players' Choice (`web:top_picks` + `android:top_picks`):** `Titan Transformer` (5/5 web, 5/5 android),
  `Throw Food for Animals` (5/5 web, 5/5 android), `Mecha Clash` (3/5 web, 4/5 android), `Forge Beyond` (5/5 web, 3/5
  android), `Steal an Egg` (3/5 web, 3/5 android), `Papercut.io` (3/5 web, 3/5 android), `Fly & Steal a Dragon Egg`
  (1/5 web, 4/5 android), `Slap and steal a car` (5/5 web, 2/5 android, 1/5 `android:trending`).
- **Android Trending leaders:** `Web Swing: Skyline Hero` (5/5), `Mountain Drop Test` (3/5), `How To Fish???` (3/5),
  `Minecraft Sanbox TNT` (3/5 — brand IP, skip).

## 3. Clusters Filtered Out (Ponytail Pushback)

- **Brand IP / hidden themes (`Minecraft`, `Ben 10`, `Squid Game`):** `SEEN` dedup drops for `ip` and
  `hidden_theme_rows: ["minecraft", "chess"]`. Never clone.
- **Regional meme clones (`SHERU BHAI`, ~165K/24h across 4 games):** narrow local meme dependency and high
  `bigram`/`concept_tag` dedup risk.
- **Draw-missing-part (`Complete the Drawing`, +45K/24h):** Larisha already owns `Draw It Alive` (161K) and private
  sequel `Fix It Doodle: Pet Rescue`; building another from scratch duplicates her own portfolio.
- **Heavy open-world city destruction (`VERITY CITY`, +132K/24h):** high mobile WebGL/physics cost risks `fpsMin` /
  `fpsStd` penalties on Android PowerVR GPUs, and past smash sandboxes on the account (`Toy City Stomp`, `Block Smash
  Crew`) stalled on the feed.

## 4. Three Original Brainstorm Concepts (Mechanics Only, No Cloning)

All three are designed around `SEEN` backend gates (`docs/astrocade-distribution-playbook.md` §0.1): instant touch on
frame 1, continuous input under the 5 s `GAME_INTERACTION_HEARTBEAT`, p50 > 40 s / p75 > 75 s, > 5 min depth + D1–D7
return via `lib.saveUserGameState`, Weekly Leaderboard, `lib.share`, and stable 40+ FPS.

### Option A — Rescue, Wash & Rebuild ("Before & After" Cluster: ~172K/24h)
- **Traffic basis:** `Kitten Princess Rescue` (+111.8K/24h, accelerating) + `Abandoned Waterpark: Restoration
  Simulator` (+60.7K/24h).
- **Original concept:** Rescue muddy stray creatures on a ruined island, wash and heal them with tactile scrub/spray
  tools, rebuild each habitat into a bright sanctuary, unlock a Before & After photo card (`lib.share`), collect 30+
  creatures, and upgrade tools/zones for > 5 min sessions and daily return rewards.
- **Strength:** Continuous touch keeps `hadInput: true` naturally; huge visual payoff; zero overlap with owner hits.
- **Risk:** Neither reference hit appeared in today's 5-guest Android `top_picks` sample; must build strong > 5 min
  progression and D1 hooks to reach Players' Choice.

### Option B — Classroom Prank & Stealth ("School Cluster": ~171K/24h across 5 games)
- **Traffic basis:** `Cheat Sheet: 3D Exam Stealth` (+60.6K/24h), `School Rush` (+32.5K/24h), `Nakal Ninja` (+30.1K/24h),
  `Sneaky Students Exam Snapshot` (+27.9K/24h, `android:trending`), `My Little Classroom` (+19.5K/24h).
- **Original concept:** One-finger hold-and-release 3D classroom mischief (sneak snacks, fold paper planes, swap chalk,
  pass notes) while the teacher writes on the board; release to act innocent before the teacher turns around. Multiple
  warnings instead of instant game-over protect the 40 s p50 gate; escalating classrooms, gadget unlocks, weekly score
  board, and funny close-call share moments.
- **Strength:** Instant 1-second comprehension, dense neighbour cluster on both web and Android (`i2i_ratio: 0.5`,
  `semantic-code`), zero overlap with Larisha's existing games.
- **Risk:** Overly punishing fail states can tank p50 below 40 s; pacing must keep players active past 60 s from round 1.

### Option C — 3D Throw, Feed & Evolve (Dual-Platform Android + Web Players' Choice Cluster)
- **Traffic basis:** `Throw Food for Animals` (5/5 `web:top_picks` and 5/5 `android:top_picks`), alongside the 3D
  collect/upgrade Android `top_picks` wave (`Steal an Egg`, `Fly & Steal a Dragon Egg`, `Titan Transformer`).
- **Original concept:** Aim and toss giant treats to quirky island creatures; every bite grows and evolves them into
  rarer stages, unlocking bigger foods, new islands, a creature album, daily rare visitors (`lib.saveUserGameState`),
  and a weekly biggest-creature leaderboard.
- **Strength:** Directly matches the top dual-platform Players' Choice mechanic (web AND Android) with zero overlap
  with `Tiptoe & Hatch` or `Reel & Hatch`, and naturally drives > 5 min sessions + D1 returns.
- **Risk:** Needs strong 3D physics feel and visual variety within the 40+ FPS mobile budget so early seconds do not
  feel repetitive.

## Not Checked / Limitations

- Android/iOS live row probe covered `en` (`user-day-n: 7`, 5 guests per row); `id` and `ios` rows were not probed for
  these 16 competitor titles.
- Competitor retention, p50, and app-vs-web split are `UNKNOWN` (private to each creator's analytics).
