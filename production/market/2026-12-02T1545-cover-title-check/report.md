# Cover title matches game title (2 Dec 2026)

The owner asked on 2 Dec 15:38 UTC (22:38 WIB): "judul di thumbnail juga harus sama" (the title on the cover must match
the game's title). Now a standing rule in `CLAUDE.md`.

## Scope and method

All 68 covers of the games `list_my_games` returns were checked (public covers from
`v3/games?view=profile&username=Larisha` `thumbnailUrl`, private ones from the game page). Wash Island has the
placeholder cover. Each cover's title text was read at full size and compared word for word with the current title.
A cover that shows only the part before the colon counts as matching. Spacing and symbols count too: "CandyCave"
with no space and "Splash Master 2" without "#" were sent back by review.

## Result

| Game | Id | Cover said | Action |
|---|---|---|---|
| Mega Dozer: Crush & Dig Tycoon | 01M8N8WM2WVX03GCG1KWVW2WA5 | "Crush & Mine Tycoon" | New still cover (same art, title text only), published 2 Dec ~15:44 UTC |
| Candy Cave Vacuum: Candy Collector | 01M5HDVA3PBW60BKV28WYS4KWT | "Candy Mine Vacuum: Candy Collector" | First fix read "CandyCave" (no space), rejected in review; regenerated as "Candy Cave / Vacuum: / Candy Collector" (request 01M8VPVXCD7QFQEN96AKSEFV1R), set 15:47 UTC |
| Splash Master #2 | 01KZYC4AF96QEJVYP7GYNRN5QJ | "Splash Master 2" (no "#") | First try read "Maste#2" (dropped "r"), rejected; regenerated as "Splash / Master #2" (request 01M8VPXJD5NBCY7C251P8PY53X), set 15:47 UTC |

Main title only (matching): Voxel Wonderland, Block Smash Crew, Draw It Alive, Turbo Splash, Bicep Clash, Jelly Bump
Party and others. Mutant Lab's cover carries an extra "MYTHIC 1 IN 500!" badge, which is not a title. All other covers
match.

New covers are checked full size (1024x1536) and at 120x180 card size. Per lesson 161 the listing cover changes only
with a publish, so each set is followed by a thumbnail-only publish (only when the draft holds no other unpublished
edits).

Labels: this is a `[STUDIO RULE]` (owner policy), not an Astrocade backend gate. A cover set before `publish_game` is
`[SEEN: set_thumbnail updates the draft only, 2026-12-02T1145-gif-thumbnails]`.

Files: `/mnt/project-files/thumbnails-2026-12-02/title-fix/`.
