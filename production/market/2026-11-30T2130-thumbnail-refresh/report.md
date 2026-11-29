# New covers for every low-traffic game (29-30 Nov 2026)

The owner asked on 29 Nov 21:27 UTC (04:27 WIB 30 Nov) for Astrocade to make a more attractive thumbnail for
every one of her games that gets no traffic. That request is her explicit exception to the "thumbnails are hers"
rule, for these games, this round.

## Scope

38 public games with under ~50 plays on 29 Nov (`../2026-11-29T1530-traffic/all-games.md`). Skipped: the top
earners, Rub It Away and Block Smash Crew (new covers the same day), Mow Mow Meadow (in its test window, her own
cover), "50 Ways to Kill an Immortal Mosquito", "Get Off My Grass!" and the private games (not made here). Every
game had `unpublished_edits: false` and its last publish over 24 h old (Snowy Snapshot and Wonder Sprout waited
until 22:38 / 22:23 UTC + 24 h), so each publish shipped the live build with only the cover changed.

## Method (`BRIEF.md`)

Per game: four `generate_thumbnail` candidates (A core action, B payoff moment, C hero close-up, D cleaner redesign
of the current cover), a sheet with each at full size and at the 120x180 card size, then a pick by: matches what the
game really shows (no bait), one subject reads at card size, bright with no dark areas, legible title with no stray
text, and fresher than the old cover. Then `set_thumbnail`, one `publish_game` (saves and leaderboard kept), and a
check of the public game page's `og:image`.

Old vs new, all 38: `picks-1.jpg`, `picks-2.jpg`, `picks-3.jpg` (top row old, bottom row new). Every candidate,
request id and the old cover file: `/mnt/project-files/thumbs-2026-11-30/<game>/`. Machine-readable:
`results.tsv`.

## Result

| Game | Plays 29 Nov* | CTR 7d (old cover) | Pick | New cover | Status |
|---|---|---|---|---|---|
| snowy-snapshot | 30 | 0.18 | D | `thumbnail_766c8cf8-e0d7-41da-86a0-1f5144299ec8.webp` | published 22:45 UTC, landing |
| wonder-sprout | 34 | 0.27 | D | `thumbnail_45967a33-e66d-4b78-9a8a-3f689e4c0779.webp` | published 22:45 UTC, landing |
| spooky-squad | 6 | 0.56 | D | `thumbnail_8640a0e7-3413-4fa7-9b58-7232ee50c920.webp` | live (public page checked) |
| sprint-past-tsunami | 9 | 0.40 | C | `thumbnail_92d353b6-b564-4970-ac55-8e8427ae93d5.webp` | live (public page checked) |
| candy-mine-vacuum | 9 | 0.49 | C | `thumbnail_3dfbd24b-b61e-4f42-8896-65987d7f2968.webp` | live (public page checked) |
| tiny-town-mayhem | 5 | 0.48 | C | `thumbnail_0b65fe24-3b57-412d-bc64-88fbaf9eaa41.webp` | live (public page checked) |
| prop-heist | 8 | 0.54 | D | `thumbnail_dc175e37-b66c-4c3a-b99a-a742dae4e52d.webp` | live (public page checked) |
| megalodon-io | 19 | 0.38 | A | `thumbnail_c4383539-d084-45af-8e14-4a6a5562fddc.webp` | live (public page checked) |
| miawdoku | 5 | 1.00 | C | `thumbnail_c32b9cd8-62fa-4df4-9a32-53e1468d407d.webp` | live (public page checked) |
| hero-bridge-royale | 33 | 0.32 | D | `thumbnail_b20124d6-29a3-439b-bf39-78ba93e9d3d9.webp` | live (public page checked) |
| meteor-gems | 23 | 0.35 | C | `thumbnail_9fc177aa-0699-4f72-bbe9-e63a2f08ab05.webp` | live (public page checked) |
| mega-hammer-royale | 35 | 0.21 | C | `thumbnail_34e8d8d1-c5c0-4366-b2fb-0d5df6d5898b.webp` | live (public page checked) |
| plus-one-mega-hammer | 3 | 0.32 | D | `thumbnail_4157246f-72cd-475c-92d6-425520e70391.webp` | live (public page checked) |
| voxel-wonderland | 24 | 0.22 | C | `thumbnail_3611c759-48e7-497d-94a1-89dadce95696.webp` | live (public page checked) |
| snip-it | 31 | 0.57 | C | `thumbnail_0f2b1175-91d9-4498-9f66-35e37752adbd.webp` | live (public page checked) |
| toy-city-stomp | 0 | 0.45 | B | `thumbnail_e11a78da-f86e-4d23-8335-6abf51f061e8.webp` | live (public page checked) |
| pinata-maker | 4 | 0.25 | D | `thumbnail_b3af0daa-625b-4140-9019-d5308f6b3ddd.webp` | live (public page checked) |
| fizzy-bath-bomb | 39 | 0.62 | B | `thumbnail_48da1305-bd54-412a-9a10-2ff7091ed1e4.webp` | live (public page checked) |
| pet-smile-clinic | 3 | 0.83 | D | `thumbnail_e4f8856c-85a9-48ef-91d7-4bb491ba41e2.webp` | live (public page checked) |
| winter-toy-box | 1 | 0.00 | C | `thumbnail_2bf3b8bf-37ec-41e1-a2fa-863cef1c6185.webp` | live (public page checked) |
| aurora-heist | 2 | 1.00 | C | `thumbnail_fe0d8605-e68a-4ce3-bacf-2d13e5196de8.webp` | live (public page checked) |
| frosty-heist | 1 | 0.00 | D | `thumbnail_f9f6908a-835d-4484-9f6d-60e9e33aa7ba.webp` | live (public page checked) |
| punch-tower | 7 | 0.71 | A | `thumbnail_48aa8d87-71ed-41a8-9898-55fe2bd647b2.webp` | live (public page checked) |
| pixel-blast | 1 | 0.00 | D | `thumbnail_6f81d95d-a7a6-4c0e-9e07-7c017256cfbe.webp` | live (public page checked) |
| asteroid-wars | 1 | 0.29 | D | `thumbnail_3f7f0c1d-7278-46ea-b53a-9524948fd40d.webp` | live (public page checked) |
| flow-state | 4 | 0.71 | C | `thumbnail_127fb450-aa40-42a1-b5b9-d71fab498eb0.webp` | live (public page checked) |
| turbo-splash | 6 | 0.39 | C | `thumbnail_51ed47d2-1c9a-4528-8167-0da7b733ba6d.webp` | live (public page checked) |
| kebab-street-tycoon | 5 | 0.30 | B | `thumbnail_4d16287e-6251-4769-8b57-a67c514c8e15.webp` | live (public page checked) |
| escape-hippo-warden | 14 | 0.28 | C | `thumbnail_e5182540-8932-4922-9d4c-e4b7da3e8f32.webp` | live (public page checked) |
| titan-gates | 1 | 0.31 | A | `thumbnail_9d8445da-14e7-4a79-8cf9-a45683c3df98.webp` | live (public page checked) |
| giant-snowball-smash | 4 | 0.60 | A | `thumbnail_dbb83c42-8f1f-433a-83ce-df8f2669883d.webp` | live (public page checked) |
| juice-face-slice | 9 | 0.29 | D | `thumbnail_dedeaa1f-ff78-4ebf-b769-41c8533c3852.webp` | live (public page checked) |
| diy-squishy-studio | 17 | 0.38 | D | `thumbnail_653340c1-5945-4159-88b4-d1d4862cac4e.webp` | live (public page checked) |
| mega-aura | 2 | 0.00 | D | `thumbnail_ffe106a1-8fdd-471f-a49a-b9f04a167199.webp` | live (public page checked) |
| bus-telolet | 23 | 0.65 | D | `thumbnail_803e0502-9bf7-4488-b75b-be2f1668edc0.webp` | live (public page checked) |
| ambulance-rush | 11 | 0.57 | C | `thumbnail_60f1539c-43ac-447d-800f-c0b19e6a861d.webp` | live (public page checked) |
| run-pet-thief-3d | 36 | 0.55 | C | `thumbnail_472e59cc-da9a-43c1-bf37-6ed74b0acdba.webp` | live (public page checked) |
| bicep-clash | 47 | 0.54 | B | `thumbnail_603a526b-a61f-4d16-939a-d1c6827d5cf9.webp` | live (public page checked) |

\* Plays on 29 Nov to 16:04 UTC and the 7-day CTR, from the 29 Nov evening read. CTR on games with a handful of
impressions swings widely and means little.

## What we learned

1. **An approved-game publish can take 10 to 30 minutes to show.** `publish_game` answers "approved, live" at once,
   but from about 21:36 UTC `list_versions` kept `is_published: false` and the public page kept the old cover for
   10-30 minutes; all 27 publishes of 21:34-21:44 had landed by 22:10. Wait and re-check before calling a publish
   stuck, and never re-publish on that alone.
2. **8 generations at once per account.** Five parallel workers hit `capacity_exceeded` often; two games at a time
   per worker is the sweet spot.
3. **The designer anchors on the current cover.** "Redesign the current cover" gives a near-copy; the useful
   candidates came from the action, payoff and hero-close-up briefs. Many candidates invented things that are not in
   the game (a chest, a yeti, a kid, a hammer) or put stray words on signs; those were rejected.
4. **Most old covers were her own animated GIFs.** The MCP can only make still images, so the new covers are still.
   The old GIF files are kept per game (`old.gif`) and can be put back by uploading on astrocade.com.
5. **A cover alone may not move these games.** Snowy Snapshot and Wonder Sprout already had bright covers with CTR
   .18-.27; their gap is more likely the cover-to-gameplay match (Snowy's live preview is grey and dim) than cover
   polish. Old faded games mostly lack impressions, not CTR (`../2026-11-25T1648-account-audit/`).

## Watch

CTR and plays per game for 2-3 days against the 7-day CTR column above. Change nothing else on these games in that
window, so the cover is the only variable.
