# GIF covers replaced with still covers (2 Dec 2026)

The owner asked on 2 Dec 11:36 UTC (18:36 WIB) for Astrocade to replace every thumbnail on her account that is still
an animated GIF. Her explicit request is the exception to the "thumbnails are hers" rule for these games, this round.

## Scope

All 70 games from `list_my_games` were checked. Public covers come from the public profile API
(`v3/games?view=profile&username=Larisha`, `thumbnailUrl`); private covers from the server-rendered game page.
Ten games used a `.gif` cover: nine public games and one private game (Jelly Bump Party). Wash Island (private) has no
cover yet (placeholder); it is not a GIF and was left alone.

## Method

Two `generate_thumbnail` candidates per game (one for Paws' and Ice Cream's extra brief only where needed):

- A "still": turn the current animated cover into one strong still: same characters, style, scene and title, hero
  bigger and centred, brighter, simpler background, title in the top quarter.
- B "action": bright cover of the core gameplay verb mid-action using the game's own assets.

Each candidate was checked at full size and at 120x180 card size (`/mnt/project-files/thumbnails-2026-12-02/<game>/
candidates-sheet.jpg`). Picks favour the closest match to the owner's own cover (proven art, lowest risk) unless the
other candidate shows the real gameplay more clearly. Rejected: Draw It Alive A (no drawing shown, only a glowing
bridge), Paws A (busy foreground), Reel & Hatch B (different hero from the owner's cover), Jelly Bump A (static pose).

Old vs new: `picks.jpg` (top row old first frame, bottom row new). Request ids: `requests.tsv`; picks: `results.tsv`;
old GIF urls: `old.tsv` (GIF files kept at `/mnt/project-files/thumbnails-2026-12-02/<game>/old.gif`; putting one back
means uploading it on astrocade.com, the MCP only sets stills).

## Result

| Game | Vis | Pick | How it goes live |
|---|---|---|---|
| Get Off My Grass! | public | A | thumbnail-only publish 11:43 UTC |
| Draw It Alive | public | B | thumbnail-only publish 11:44 UTC |
| Pin & Bloom | public | A | thumbnail-only publish 11:44 UTC |
| Reel & Hatch | public | A | thumbnail-only publish 11:44 UTC |
| 50 Ways to Kill an Immortal Mosquito | public | A | coordinator's publish of the reviewed draft, 11:43 UTC |
| Soap Carving | public | A | coordinator's publish of the reviewed draft, 11:41 UTC |
| NEKO ZOOMIES | public | A | coordinator's publish of the reviewed draft, 11:43 UTC |
| Ice Cream Roll Art | public | A | cover set 11:42:12, after the coordinator's 11:41:41 publish; coordinator thumbnail-only publish 11:45 UTC |
| Paws & Chaos | public | B | draft only; goes live with its next reviewed publish |
| Jelly Bump Party | private | B | draft only (private, no publishing on 2 Dec) |

## Lessons

- `set_thumbnail` says the cover "shows at once ... including a published game's listing", but the public
  `thumbnailUrl` stayed the old GIF 10+ minutes after the set (seen again on Get Off My Grass). The listing follows the
  published version: a new cover needs a publish (confirms the 29 Nov Rub It Away lesson).
- A game whose draft also holds another thread's unpublished code cannot get a thumbnail-only publish; its cover waits
  for that draft's reviewed publish. Set the cover before that publish, or it misses it (Ice Cream).
