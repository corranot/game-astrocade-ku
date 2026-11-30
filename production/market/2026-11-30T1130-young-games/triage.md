# Young low-traffic games: which lever per game (30 Nov 2026, 11:30 UTC)

Asked by Larisha: "tujuan utama semua game aku adalah dapet plays tanpa batas". Scope: every game on the account
aged 0-30 days with under ~600 plays (from `list_my_games` at 11:20 UTC, wish-made games included).

Sources: owner analytics 7 d read at 02:45 UTC (`../2026-11-30T0240-boost/analytics-daily.txt`), play counts from
`list_my_games` 11:20 UTC, ages from the game id (ULID creation time). Gate from the playbook: a game that reaches
200 plays with median session under 40 s is treated as dead; ranking = p50 x1 + share of plays >= 90 s x1 + CTR x0.2.
38 covers changed 29-30 Nov (`../2026-11-30T2130-thumbnail-refresh/report.md`), so their new CTR is readable about
2 Dec; this round therefore works on the first minute, not on covers.

| Game | Age d | Plays | CTR 29 Nov | Median 7 d | Plays 0-10 s | 2 min+ | Lever | Action |
|---|---|---|---|---|---|---|---|---|
| Fizzy Bath Bomb Maker | 12.1 | 548 | .62 | 39 s | 20% | 12% | past 200 plays under 40 s: lift median | fix (1) |
| Get Off My Grass! (wish-made) | 1.1 | 135 | - | 26 s | - | - | near 200 plays at 26 s: first 15 s | fix (2) |
| +1 Mega Hammer | 5.3 | 94 | .33 | 31 s | 27% | 8% | first 15 s; "+1" genre trending | fix (3) |
| Wonder Sprout | 2.9 | 84 | .27 | 31 s | 27% | 6% | first 15 s | fix (4) |
| Snowy Snapshot | 2.8 | 77 | .26 | 38 s | 31% | 9% | first 15 s | fix (5) |
| Snip It | 5.9 | 326 | .70 | 43 s | 14% | 13% | good CTR, median at the gate: minute 1-2 hook | fix (6) |
| Meteor Gems | 4.7 | 157 | .27 | 47 s | 15% | 17% | CTR; cover new 30 Nov | watch |
| Mega Hammer Royale | 5.0 | 159 | .19 | 61 s | 27% | 22% | CTR; cover new 30 Nov | watch |
| Voxel Wonderland | 5.7 | 136 | .21 | 63 s | 28% | 22% | CTR; cover new 30 Nov | watch |
| Mow Mow Meadow | 2.0 | 107 | .33 | 66 s | 12% | 30% | CTR; cover is the owner's | to coordinator |
| 50 Ways Mosquito (wish-made) | 1.0 | 197 | .47 | 64 s | 6% | 21% | healthy, rising | leave |
| 50 Ways Squash (wish-made) | 1.0 | 88 | - | 65 s | - | - | healthy | leave |
| Toy City Stomp | 10.8 | 190 | 0 | 50 s | 11% | 19% | almost no exposure; cover new | watch |
| Pinata Maker | 11.9 | 224 | 0 | 96 s | 6% | 41% | almost no exposure; cover new | watch |
| Pet Smile Clinic | 16.6 | 276 | 1 | 24 s | 19% | 6% | tiny sample (6 plays/day) | watch |

Plan: one batch per game, in parallel: pull live first, measure the first 60 s at 360x780, remove the reasons for
early quits (start wall, slow load, unclear goal, late payoff), first payoff within ~5 s, a "next" tease at 20-40 s,
QA with 2x crops, save as draft. Publish once per game only after coordinator review.
