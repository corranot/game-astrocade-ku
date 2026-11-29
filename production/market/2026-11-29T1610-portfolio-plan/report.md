# Portfolio plan for all games, 29 Nov 2026 (16:10 UTC, 23:10 WIB)

Read-only analysis; no code, no publish. Owner ask (29 Nov 16:07 UTC): "the best recommended solution for all my games".

## Inputs

| Data | Source | Date | Kind |
|---|---|---|---|
| Plays per game 27-29 Nov, CTR, lifetime | `../2026-11-29T1530-traffic/all-games.md` (PR #356) | 29 Nov 16:04 UTC | measured |
| Buckets, median play, TTFI (top 10) | `../2026-11-29T1530-traffic/report.md` (PR #354) | 29 Nov 15:36 UTC | measured |
| Game list, review status, draft flags | Astrocade MCP `list_my_games` | 29 Nov 16:09 UTC | measured |
| Game age | Creation time decoded from each game id (ULID); first publish may be later | 29 Nov | inferred |
| Platform traffic (new-game concept) | `../2026-11-28T0710-new-sim-dig/gain-2026-11-28.txt`: play gain between two crawls, scaled to 24 h, 1,762 games | 27 Nov 14:30 to 28 Nov 06:52 UTC | proxy for daily plays (daily plays not exposed) |
| Ranking rules | `docs/astrocade-distribution-playbook.md` §1.2, §4.2, §11.2; PDF checklist `../2026-11-28T2135-distribution-pdf/checklist.md`; Leevai study; Waterpark study (PR #352) | 25-29 Nov | SEEN config + inferred |

## The three rules that decide the plan

1. **Updates pay only on young games.** The update boost (alpha 0.12, half-life 3 days) applies only to games up
   to 30 days old (SEEN config, playbook §4.2). The PDF says every update triggers a fresh evaluation; that is
   not verified (checklist conflict 10). So effort goes to games under 30 days first.
2. **Players' Choice needs 50K plays plus long sessions.** Score = 15 x retention + 10 x share of sessions over
   300 s + p50 and p75 terms (SEEN). Draw It Alive, Soap Carving, Rub It Away are past 50K; their blocker is the
   5-minute share. Reel & Hatch is about 8K short.
3. **CTR counts a little (0.2), depth counts a lot (1).** A game with low CTR but deep sessions is a cover
   problem (hers); a game with normal CTR but no plays is an exposure problem (updates, if young).

## Groups and the best action

Impact and effort are relative (H/M/L), inferred from current plays, age and the rules above; no game's exact
uplift can be predicted from the exposed data.

| Rank | Group / game | Age | Plays/day now | Best action | Impact | Effort |
|---|---|---|---|---|---|---|
| 1 | **Mow Mow Meadow** | 1 d | 54 (first hours) | Publish the saved Duck's Pond draft (`01M8KS3AQCEZNHZCEBZ4FQ4PZ0`, six-stage restoration arc, PR #353) after full QA, inside the 24-48 h test window. A fix during the test window is what revived Paws & Chaos (178 to 815/day) | H (decides if the game lives) | L (built; QA only) |
| 2 | **Draw It Alive** | 10 d | ~33K | Chapter 6 already in flight (publish 30 Nov). Add the stage pill with counts (Waterpark pattern) to that same publish if not in it. Next round: the living sandbox (stay past 10 min) for Players' Choice | H (53% of account; Trending #6) | M (in flight) |
| 3 | **Reel & Hatch** | 25 d | ~1.7K | Port the retention kit (HUD tasks, playtime gift box, 7-day gift, labels, stage pill) and publish once **before ~3 Dec**, when its update boost ends. It reaches the 50K Players' Choice floor in about 5 days at this pace, so its 5-minute share must be ready by then | H | M (kit exists in Draw/Soap/Rub) |
| 4 | **Ice Cream Roll Art**, **Paws & Chaos** | 8 d, 5 d | ~1.0K, ~1.3K | Same retention kit, one publish each. Ice Cream has the deepest sessions of the mid tier (median 106 s) and a proven genre (Ice Cream Rolls Cooking 16.4K/day on the platform); Paws has CTR .61 and fast first touch (1.75 s) | M-H | M |
| 5 | **Soap Carving** | 8 d | ~10K (proj.) | Kit live since 29 Nov and lifting (afternoon rate x2.06 vs x1.53 account). Next update about 2 Dec (3-day boost cadence): the big-scene meta (each soap restores part of a soap shop) to lift the 5-minute share | H | M-H |
| 6 | **Rub It Away** | 15 d | ~8.5K | CTR slide (.58 to .49) is the cover; her new thumbnail is pending review. After it clears, measure CTR 24 h. Next update: the big-scene meta (each picture cleans part of a dusty room). Keep no auto-next | H | M-H |
| 7 | **Block Smash Crew** | 8 d | 272, rising (80, 166, 272) | Thumbnail suggestion for her only: CTR .33-.45 but median play 120 s, the deepest on the account. The cover is the bottleneck, not the game | M | L (her call) |
| 8 | **NEKO ZOOMIES**, **Pin & Bloom** | 5 d, 12 d | 481, 456 (Pin falling from 870) | Retention kit after ranks 3-4, as a batch; Pin first (falling inside its window) | M | M |
| 9 | **Faded old hits** (Splash Master #1/#2, Blueprint Builder, RUN! Pet Thief 3D, Hero Bridge Royale, Paint Peekaboo, Tiptoe & Hatch, Bus Telolet, 3D Date Stylist, Dum Biryani, Martabak Master, Cozy Room Designer, Grab and Park, Bicep Clash, Ambulance Rush, Toybox Town, Megalodon.io) | 36-121 d | 10-800 each | Leave alone, except **one test**: a small meaningful update to Splash Master #1 (219K lifetime, CTR .65 7 d). If plays rise over 72 h against its 3-day baseline, the PDF's re-evaluation holds for old games and we roll it to the others; if not, the config's 30-day rule holds and none get more work | L now, M if the test works | L |
| 10 | **New launches that did not take** (Snowy Snapshot, Wonder Sprout, Meteor Gems, Voxel Wonderland, Mega Hammer Royale, +1 Mega Hammer, Snip It) | 4-6 d | 3-35 | Stop content work. CTR .18-.35 means the card does not get tapped; more levels behind it do not help. **Pause the Snowy Chapter 2 update (planned ~1 Dec)** unless her new cover lifts CTR first. Cover advice to her only if she wants it | L | none |
| 11 | **Old games that never took off** (Pixel Blast, Asteroid Wars, Titan Gates, Frosty Heist, Winter Toy-Box, Aurora Heist, Mega Aura, Pet Smile Clinic, Punch Tower and others under ~1K lifetime) | 10-60 d | 0-15 | Leave alone; delete nothing (account audit 25 Nov) | none | none |
| 12 | **New game** | - | - | One new 2D one-finger game in the **draw-a-line puzzle** family (see below). Plan first, her approval before code | H (new 24-48 h test; her 2D toys hold ~91% of traffic) | H |
| - | Not ours: 50 Ways to Kill an Immortal Mosquito, 50 Ways to Squash, Get Off My Grass!, Jelly Bump Party (private) | - | - | Leave alone | - | - |

## New game: what platform traffic says

Proxy daily plays, 27-28 Nov (SEEN counts, `gain-2026-11-28.txt`), games that fit a 2D one-finger build:

| Game (not ours) | Proxy plays/day | Age | Verb |
|---|---|---|---|
| Canvas Flow | 39.9K | 13 d | Fill a big outline with a marker |
| Who Made That? | 21.6K | 1.5 d | Connect a source to its product |
| Save the Stickman from Bees | 16.9K | 1.2 d | Draw one line to shield a character |
| Kids Go Home | 14.2K | 1.8 d | Draw paths to matching homes, no crossing |
| Face Paint Studio | 14.2K | 2.2 d | Pamper and decorate, star result |

Three of five are drawing puzzles, two of them under 2 days old and already at 14-17K/day. Draw It Alive,
her biggest game, is also a draw puzzle. Recommendation: a new draw-a-line puzzle with a different verb
from Draw It Alive (guide or protect, not complete a picture), so it does not compete for the same slots (dedup:
same creator within 3 slots is dropped; different title words and description). Genre and mechanics only,
never a recreation. Built to the PDF Players' Choice list from day 1: stage 1 in 12-18 s, next stage under
1.5 s, staged arc to 5+ minutes, retention kit in the first release. Data is 1.5 days old; refresh the crawl
when the plan is written.

## This week (top 5, by impact per effort)

1. **Mow Mow Meadow**: full QA and one publish of the Duck's Pond draft, 30 Nov morning WIB (inside the test window).
2. **Draw It Alive**: chapter 6 publish 30 Nov afternoon, with the stage pill.
3. **Reel & Hatch**: retention kit, one publish by 2 Dec (boost ends ~3 Dec, 50K floor in ~5 days).
4. **Ice Cream Roll Art + Paws & Chaos**: retention kit, one publish each, 1-2 Dec.
5. **New draw-a-line game**: full plan to her for approval (no code before yes).

Also this week, cheap: Splash Master #1 re-evaluation test (one small update, read 72 h later); cover
suggestions to her for Block Smash Crew; pause Snowy Chapter 2. Next week: Soap and Rub big-scene meta,
Draw It Alive living sandbox, NEKO and Pin kits.

## What not to do

- No content updates on games with CTR under .35 (rank 10): the card is the block.
- No bulk updates to old games before the Splash Master test answers whether old games get re-evaluated.
- No second publish of any game inside a round, and nothing on a game whose publish is pending review (Rub It Away now).
