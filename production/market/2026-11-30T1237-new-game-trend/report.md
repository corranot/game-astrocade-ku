# New-game trend check, 30 Nov 2026 12:37 UTC

Asked by Larisha ("rekomendasi terbaiknya?") through the coordinator: pick the best new game from the
latest platform-wide traffic. Read only, guest requests, no game touched.

## Source and proxy

- Base: traffic board `origin/traffic-data:board/games.json`, snapshot 09:49 UTC (8 h window from 01:48).
- Live: `live.js` re-read the public profile of the creators of the 45 fastest young games (age 10 days or
  less) at 12:37 UTC and compared plays with the 09:49 snapshot (2.79 h). Raw rows: `live-risers-1237utc.jsonl`.
- Daily plays are not exposed; the proxy is **plays per hour over the last 2.8 h** (`gainH`), set next to the
  plays per hour of the earlier 8 h window (`old8h`). gainH above old8h = accelerating.

## Fastest risers now (games 1-10 days old)

| Plays/h now | Plays/h earlier | Shares | Age | Game | Pattern |
|---|---|---|---|---|---|
| 8,400 | 4,557 | 752 | 3 d | VERITY CITY | 3D destructible open-world sandbox |
| **6,070** | 2,422 | 451 | 4 d | **Kitten Princess Rescue** | rescue a dirty animal, clean, care, dress up (**2.5x faster than this morning**) |
| **4,086** | 2,335 | **2,665** | 3 d | **Abandoned Waterpark: Restoration Simulator** | pressure-wash restoration (shares 21/1K, highest of the top) |
| 3,541 | 2,776 | 867 | 6 d | SHERU BHAI | Indian meme character |
| 3,234 | 2,775 | 1,735 | 6 d | Sheru Bhai Muscle Building | same meme, gym idle |
| 3,193 | 2,445 | 1,872 | 2 d | Complete the Drawing | 2D draw the missing part |
| 2,437 | 1,341 | 212 | 2 d | Glow Up Story 2 | makeover story |
| 2,073 | 1,144 | 606 | 4 d | My Little Classroom | kid teacher role-play |
| 1,826 | 1,047 | 461 | 3 d | STEAL AN EGG WITH A CLAW FOR PETS | claw + pets |
| 1,514 | 1,051 | 1,235 | 10 d | Draw It Alive (ours) | 2D draw the missing part |
| 1,203 | 631 | 1,341 | 3 d | Sand Spill | 2D finger-dig toy |

Older winners of the same family, for depth: Rescue & Renovate (28 d, 747K plays, 26.5K/day), Dirty to
Perfect: Rug Clean (132 d, 1.1M, 8.4K/day). From the 10:00 dig: Who Made That? (2D connect-the-pair, 4 d,
18.8K/day, shares 28/1K).

## What the data says

1. The fastest accelerating pattern right now is **rescue + clean + care + glow-up of an animal**. Kitten
   Princess Rescue went from 2.4K to 6.1K plays an hour in one day, the steepest climb in the list.
2. **Restoration/cleaning** has the strongest share rate (Waterpark 21/1K, Sand Spill 29/1K, Rub It Away 24.5/1K
   on 24 Nov). It is also Larisha's own proven verb (Rub It Away 107K, Soap Carving 67K).
3. Glow-up (Glow Up Story 2, Glow Up Salon, Runway Show) is rising in parallel. Rescue and glow-up combine in
   Kitten Princess Rescue.
4. Not picked: VERITY CITY (large 3D sandbox; our 3D action and arcade games keep failing the cold start),
   Sheru Bhai (a meme character, brand and IP risk), Complete the Drawing (our Draw It Alive is already in
   that cluster).

## Our own warning sign

Pet Smile Clinic (a 2D cozy pet dental clinic, 15 Nov) died at 212-276 plays: 66% significant plays, median
0:51, many tool trays per patient (`production/astra-wishes/pet-smile-clinic.md`, `docs/game-history.md` §11).
The plan answers it: one verb per step, no tool picking, the first satisfying reveal inside 5 s, the first
pet done by 25 s and the next one already on screen.

## Pick

**Muddy Pet Rescue**: 2D one-finger rescue-clean-glow-up of muddy strays (rub, rinse, fluff, dress, adopt).
Backup: a 2D connect-the-pair puzzle in the Draw It Alive neighbour cluster. Full plan:
`prototypes/muddy-pet-rescue/plan.md`.
