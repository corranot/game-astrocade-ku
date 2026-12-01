# Do remixes or duplicates lower plays on Astrocade? (1 Dec 2026)

Asked by Larisha (1 Dec 09:44 UTC, 16:44 WIB): "setau aku fitur remix / duplicate di astrocade itu berdampak pada
penurunan plays / boost algo, apa itu benar? di backend ada info tentang masalah ini gak? coba pake leanrea cek
backend terdalam". Context: Draw It Alive 2 was just made with `remix_game` from Draw It Alive
(`01M8RFB452KEYRZKG8FV9AAENM`, not published). Read only. **SEEN** = measured now, **INFERRED** = our reading.

## Answer

**Partly true.** There is **no penalty for being a remix** in the ranking score, and remixes do well on the
platform. But a remix **or a plain duplicate** competes with its own parent for the same slots: the backend
deduplicates remix families, near-identical descriptions and titles, and spaces games from one creator. A copy that
is too close to the parent can take the parent's traffic instead of adding to it. Larisha's own Splash Master #1/#2
shows exactly that, and Splash Master #2 was a fresh game, not a remix.

## 1. What the backend config says (SEEN, Statsig dynamic configs captured 1 Dec 08:18 UTC)

| Config | Setting | What it does |
|---|---|---|
| Gallery ranker `338691910` and feed ranker `1881526868` | `remix_family_dedup_enabled: true` | One remix family (a base and its remixes) is deduplicated inside a served list. A dedup, not a score cut. |
| Same | `creator_reduce_min_gap: 3`, `replay_reduce_min_gap: 3` | Two games of one creator are kept at least 3 slots apart; games the player already played are pushed down. |
| Home rows `3478718458` | `beta_remix_penalty: 0.9`, `beta_same_creator_penalty: 0.25` | Only in the "Community Playtests" (beta) row, games under 75 plays: a remix scores x0.9, a second game of the same creator x0.25. |
| Same, Players' Choice | `knn_dedup_enabled: true`, `neighbor_model: "dedup-description"` | Games with near-identical descriptions are deduplicated in Players' Choice. |
| Same | `premium_row_dedup_themes: chess, merge, creative, minecraft` | Extra theme dedup in premium rows for those themes. |
| Curated D0 list `709560354` | `dedup_drops`: ip 41, creator 33, bigram 14, concept_tag 3, family 0 | The curated new-player list drops games for the same IP, same creator, same title bigram or same concept tag. |
| Score weights (all rankers) | p50 x1, significant-play rate x1, feed CTR x0.2; play boost to 5K plays; update boost 30 days | No field reads `isRemix`. A remix gets its own new-game boosts like any game. |

Public game record (`v3/games`): a remix carries `isRemix`, `baseGameId`, `remixRootGameId`; its plays, likes,
shares and sessions are its own. Nothing shows signals passed from the base to the remix or back (SEEN).

## 2. What the data says

**Remixes are not held back** (SEEN, web rows 6 languages, 1 Dec):
- 1,850 of 4,283 games in the home rows are remixes (43%).
- Games 0.5-14 days old in rows: remixes median **1,026 plays/day** (n 756), fresh games median **179** (n 794);
  share at 5K+/day 11.6% vs 14.5%. INFERRED: most remixes start from a proven concept, so the median is higher;
  the very top is still won by fresh concepts slightly more often.
- 29 of the 47 remixes among the top 100 young games are a creator's sequel of their own game (deep-dig §1).

**Base and remix are not strictly kept apart** (SEEN, 250 families with 5K+ plays, 699 served lists: web rows,
app rows on android/ios, web feeds): when the base is in a list, its remix is also there in 5.7% of lists, against
1.8% for random pairs. The family dedup does not empty whole rows; they share theme rows and still show together
sometimes, on web and app.

**Does the base lose plays?** (SEEN data, INFERRED reading, small sample)
- 15 bases whose remix is 0-14 days old, pace 30 Nov 01:48 to 1 Dec 08:16 UTC (traffic snapshots) vs matched games
  (plays 0.5-2x, age 0.7-1.4x): median **0.35x** the controls. But the 5 bases still in the rows run at **0.97x**,
  and the ones out of rows had already faded (pace 0.17x their own lifetime average). INFERRED: creators make a
  sequel when the base fades, so the low numbers are mostly cause, not effect.
- The family together (base + remix) runs at a median **5.3x** the matched control (93% above 1x). Biased upwards:
  these are remixes that reached the rows. Example pairs: Magic Tile 12.8K/day + Magic Tiles 2 19.2K/day; Steal a
  Brainrot 5.5K/day (0.97x control) + Steal a Lucky Block 12.9K/day; Meat Masters 10.4K/day (1.84x) + Meat converter
  pizza 26.4K/day (another creator's remix).
- Natural before/after test (remix published inside the snapshot window): only 3 pairs, too few to conclude.

**Larisha's own case: Splash Master #1 and #2** (SEEN, owner analytics, daily plays, `data/splash-master-aug.txt`):
Splash Master #2 was published 18 Aug 23:24 UTC as a **fresh game** (`isRemix: false`).

| Day (UTC) | 16 Aug | 17 Aug | 18 Aug | **19 Aug** | 20 Aug | 21 Aug | 25 Aug | 31 Aug |
|---|---|---|---|---|---|---|---|---|
| Splash Master #1 | 17,151 | 20,164 | 14,313 | **4,781** | 4,635 | 6,169 | 2,212 | 74 |
| Splash Master #2 | 0 | 0 | 0 | **10,787** | 294 | 185 | 65 | 508 |
| RUN! Pet Thief 3D (control) | 1,528 | 1,743 | 2,755 | 3,786 | 2,006 | 1,140 | 1,195 | 79 |
| Bicep Clash (control) | 415 | 550 | 571 | 990 | 608 | 1,018 | 294 | 162 |

On the day #2 appeared, #1 fell 67% while the two together (15.6K) matched #1's day before: #2 took #1's slots,
it did not add new ones. #2 then fell to under 300 a day; #1 never came back. RUN! and Bicep Clash rose that day (Blueprint Builder fell), so it
was not a platform-wide dip. INFERRED: a same-creator near-copy (same title words, same concept) is caught by the
creator gap, title-bigram and description dedups and splits one audience.

## 3. Recommendation for Draw It Alive 2 (whole team)

1. **Keep it a remix; a fresh `create_game` is not safer.** Splash Master #2 was fresh and still cannibalized.
   The successful sequels on the platform are almost all remixes. INFERRED: with the family link the two games
   swap places rather than crowd each other out. Remixing is not what hurts; being too similar is.
2. **Make it clearly a different game**, so the dedups see a new game and players see a new reason to tap: a new
   theme and picture set (no repeats of Draw It Alive's pictures), a title that does not reuse "Draw It Alive" or
   "Draw the Missing Part" as its main words, a new description and a different cover (cover is Larisha's). The
   winning sequels change the theme and keep the mechanic (Dress up Showdown: Gothic Style, Nutella Master, Magic
   Tiles 2).
3. **Time it against Draw It Alive's curve.** Draw It Alive is 55% of the account (23.9K on 30 Nov). Publishing a
   close sequel at its peak risks a Splash-Master-style swap. Publish when Draw It Alive's daily plays have
   settled (no longer falling day over day), not during a chapter update's boost, and never on the same day as a
   Draw It Alive publish.
4. **Measure the first 48 hours on web and app**: Draw It Alive's daily plays against its own trend, Draw It Alive
   2's plays, and whether they show in the same rows (5 seeds web, 5 guests android and ios). If Draw It Alive
   drops by more than Draw It Alive 2 adds, stop promoting the sequel and push Draw It Alive's chapters instead.
