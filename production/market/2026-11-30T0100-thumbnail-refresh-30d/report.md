# New covers for every game older than 30 days (30 Nov 2026)

The owner asked on 30 Nov 00:58 UTC (07:58 WIB) for Astrocade to make a more attractive thumbnail for every one of
her games older than 30 days. That request, plus her "publish all" answer on the decision card (01:06 UTC), is her
explicit exception to the "thumbnails are hers" rule for these games, this round.

## Scope

Age from the creation time in each game id (ULID); 26 public games were created on or before 24 Oct (36+ days).

- **Skipped, 14**: already got a new cover on 29-30 Nov (`../2026-11-30T2130-thumbnail-refresh/`), still inside
  their 2-3 day CTR watch window: DIY Squishy Studio, Mega Aura, Candy Mine Vacuum, Tiny Town Mayhem, Prop Heist,
  Megalodon.io, Miawdoku, Hero Bridge Royale, Spooky Squad, Sprint Past the Tsunami, Bus Telolet, Ambulance Rush,
  RUN! Pet Thief 3D, Bicep Clash.
- **Changed, 12**: the older hits that the first round left alone. All 12 had `unpublished_edits: false`, no pending
  wishes, and a last publish on 27 Nov or earlier (over 24 h), so each publish shipped the live build with only the
  cover changed (saves and leaderboard kept).

Games not made in this project ("Get Off My Grass!", the "50 Ways" games) and games under 30 days were not touched.

## Method

Same brief as the first round (`/mnt/project-files/thumbs-2026-11-30/BRIEF.md`), with three candidates per game
instead of four (two to four briefs out of: A core action, B payoff moment, C hero close-up, D cleaner redesign of
the current cover). Each candidate was checked at full size and at the 120x180 card size
(`/mnt/project-files/thumbnail-refresh-30d/<game>/candidates-sheet.jpg`). Rejected: covers with stray words on signs
(Splash Master #1 A, Martabak A), a different hero from the game's (Tiptoe A), an off-style realistic portrait with UI
bubbles (Date Stylist C), and busy covers that do not read at card size (Toybox A and B).

Old vs new: `picks.jpg` (rows alternate old, new). The old covers were all her own animated GIFs (`old-sheet.jpg`,
first frames); the GIF files are kept at `/mnt/project-files/thumbnail-refresh-30d/<game>/old.gif` and `old.tsv`
lists their URLs. The MCP can only set still images: putting a GIF back means uploading it on astrocade.com.

## Result and CTR baseline

CTR 7d is the old cover's 7-day CTR from the 29 Nov 16:04 UTC read (`../2026-11-29T1530-traffic/all-games.md`).

| Game | Plays 28 Nov | CTR 7d (old) | Pick | Why | Published (UTC) |
|---|---|---|---|---|---|
| Splash Master #1 | 773 | 0.65 | D | hero mid-dive over a clean pool | 01:10 |
| Splash Master #2 | 205 | 0.62 | C | big joyful face mid-splash, unlike #1 | 01:06 |
| Blueprint Builder | 171 | 0.56 | A | a piece snapping onto the blueprint (the real verb) | 01:10 |
| Paint Peekaboo | 115 | 0.51 | C | big cheeky face peeking from a paint wall | 01:10 |
| Tiptoe & Hatch | 146 | 0.53 | C | same hero close, glowing egg, rex behind | 01:10 |
| 3D Date Stylist | 155 | 0.57 | D | same couple on a bright terrace, not a dark night | 01:12 |
| Dum Biryani | 274 | 0.43 | B | lid lifting off steaming biryani, warm and bright | 01:12 |
| Martabak Master | 114 | 0.45 | B | cheese and chocolate pull close-up | 01:12 |
| Cozy Room Designer | 468 | 0.69 | B | the game's bunny-hood girl; title now matches the game | 01:12 |
| Grab and Park | 600 | 0.64 | C | same hero, bigger face, key and car | 01:15 |
| Toybox Town | 112 | 0.56 | D | one big block tower and toy car on bright yellow | 01:15 |
| Tame a Dragon | 102 | 0.53 | A | hero riding one dragon in a bright sky | 01:15 |

Request ids and new cover files: `results.tsv`; every candidate: `requests.tsv`.

## Risks

- These old covers already had normal CTR (.43-.69) and were animated. A still cover may lose some of the motion
  appeal. Watch: if a game's CTR falls clearly below its 7-day value over 2-3 days, put its old GIF back.
- Plays on these games are limited by impressions, not CTR (`../2026-11-29T1610-portfolio-plan/`). The publish may
  also count as the "update re-evaluation" test planned for Splash Master #1; read plays against the 3-day baseline.

## Watch

Read CTR and plays for these 12 on 2 Dec around 01:00 UTC (08:00 WIB) against the CTR 7d column. Change nothing else
on these games until then, so the cover is the only variable.
