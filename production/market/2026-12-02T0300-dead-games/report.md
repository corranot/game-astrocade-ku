# Dead-game triage — 2026-12-02 03:00 WIB (2026-12-01 20:01Z)

Sources: live MCP `list_my_games` (68 games, pulled 20:01Z), `data/account-snapshots/2026-11-30.jsonl` + `2026-12-01.jsonl`, and `production/market/2026-12-01T0820-deep-dig/data/analytics-7d.txt` (daily plays 25 Nov–1 Dec, 1 Dec partial ~08:50Z; p50/p75 over 7 days). Raw merge: [`data/dead-live.json`](data/dead-live.json).

## Definition (SEEN in platform config)

- `dead_game_config`: a game whose median session (p50) is **< 40 s over its first ~200 plays** is marked dead and stops being served.
- Related gates: gallery cold insert needs ≥ 75 plays and p50 ≥ 40 s; theme rows need p50 ≥ 40 s and p75 ≥ 75 s; search is closed below 500 plays; "New" row ≤ 150 plays; "Community Playtests" (`beta`) ≤ 75 plays.
- "Stalled in cold start" below is **INFERRED**: the config gate was passed but daily plays dropped to ~0 before the game reached search (500 plays).

Columns: live plays (earliest recorded) | p50/p75 s | daily plays 25 Nov → 1 Dec (partial).

## A. Dead by config (p50 < 40 s, ≥ 200 plays, daily ~0)

| Game | Plays | p50/p75 | Daily |
|---|---|---|---|
| FLOW STATE | 207 (202) | 29/56 | 1,4,15,13,6,4,0 |
| Winter Toy-Box: Snowball Arena | 235 (229) | 28/56 | 1,1,2,2,1,0,2 |
| Pet Smile Clinic: Cozy ASMR | 282 (276) | 26/59 | 2,6,13,5,6,6,0 |
| Kebab Street Tycoon | 308 (303) | 34/92 | — |
| Fizzy Bath Bomb Maker | 559 (548) | 39/74 | 13,23,59,66,49,17,4 (dying) |
| Miawdoku: Cat Logic Puzzle | 930 (919) | 34/59 | 1,5,15,6,8,11,1 |

## B. Failed test before 200 plays (p50 < 40 s, traffic gone)

| Game | Plays | p50/p75 | Daily |
|---|---|---|---|
| Snowy Snapshot | 81 (77) | 36/59 | 0,0,0,30,34,4,0 |
| Wonder Sprout | 84 (84) | 31/57 | 0,0,1,37,35,3,0 |
| +1 Mega Hammer: Smash and Grow | 95 (94) | 30/56 | 0,31,27,19,6,0,1 |

## C. Functionally dead — stalled in cold start (p50 ≥ 40 s, plays stopped < 500)

| Game | Plays | p50/p75 | Note |
|---|---|---|---|
| Meteor Gems | 157 | 47/89 | 0,2,49,68,23,1,0; unpublished draft exists |
| Mega Hammer Royale: Sky Forge | 178 | 60/118 | |
| Voxel Wonderland | 180 | 72/148 | unpublished draft exists |
| Asteroid Wars | 190 | 63/164 | 2,1,3,3,1,0,0 |
| Toy City Stomp | 192 | 50/95 | |
| Pinata Maker | 226 | 96/188 | |
| Pixel Blast | 230 | 48/139 | |
| Frosty Heist | 240 | 78/92 | |
| Titan Gates | 319 | 47/299 | 1,1,2,0,1,2,0 |
| Giant Snowball Smash | 321 | 58/74 | |
| Snip It | 333 | 43/74 | 66,66,52,96,32,5,0 |
| Turbo Splash | 339 | 64/99 | |
| Escape the Hippo Warden | 345 | 83/150 | |
| Juice Face Slice | 376 | 62/80 | |
| Mega Aura | 407 | 75/111 | |
| Punch Tower | 450 | 60/74 | |
| Aurora Heist | 490 | 55/102 | |

Decaying veterans (not "dead" by the gate, growth ~0–30/day): DIY Squishy Studio 1,195 · Prop Heist 1,819 · Sprint Past the Tsunami 5,227 · Spooky Squad 8,411 · Tiny Town Mayhem 10,026.

## D. Too early — do not call dead

| Game | Plays | p50/p75 | Note |
|---|---|---|---|
| Mega Dozer | 132 | — | released 1 Dec; same-day beta penalty (`beta_same_creator_penalty 0.25`) |
| Mutant Lab | 77 | — | released 1 Dec; same penalty |
| 50 Ways to Squash | 158 (88) | 49/75 | 98 on 30 Nov, 16 on 1 Dec |
| Mow Mow Meadow | 159 (107) | 57/128 | |
| Get Off My Grass! | 275 (135) | 61/124 | 169 → 8 |
| 50 Ways to Kill an Immortal Mosquito | 330 (197) | 61/97 | 74, 203, 35 |

Private / not_ready: Fix It Doodle (0), Jelly Bump Party (1), Ice Chip Rescue (3).

## Recommendation

- Groups A–C: leave as-is. Do not spend updates on them (updates after 30 days give no boost; failed cold-start is the norm — 15 of 17 games released 2–20 Nov stopped at 146–465 plays). Do not delete (irreversible, gains nothing).
- Only revival precedent on the account: Grab and Park after its ~8 Nov update. Treat as the exception, not the plan.
- Effort goes to winners (Reel & Hatch, Draw It Alive, Rub It Away, Soap Carving) and to clean solo launches with 24 h spacing.

## Not checked

- p50 comes from the 7-day window, not the literal first 200 plays; no D1 retention.
- Web vs app traffic not split for this triage.
