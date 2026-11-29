# Thumbnail refresh brief (30 Nov 2026)

Owner (Larisha) asked: every game of hers with no traffic gets a new, more attractive Astrocade-made thumbnail.
This is her explicit permission to generate, set and publish thumbnails for these games (exception to the usual
"thumbnails are hers" rule). Astrocade only ever sees the game: no mention of workflow/tools anywhere uploaded.

## Per game, in order

1. `list_versions` (game_id). Note the newest version with `is_published: true` and its `created_at`.
   If that publish is < 24 h old, still do steps 2-5 but do NOT publish (report "set, publish earliest <time UTC>").
   Also check `list_my_games` showed `unpublished_edits: false` (all games in this brief do). If a game now has
   unpublished edits, do NOT publish (it would ship someone else's draft); set nothing, report it.
2. Current cover: `curl -s -m 30 https://www.astrocade.com/games/x/<game_id> | grep -o 'assets/images/[^"\\ ?&]*' | head -1`
   gives the path; full url `https://d2oir5eh8rty2e.cloudfront.net/<path>`.
3. Four `generate_thumbnail` calls (parallel), one per concept below. Prefix each instruction with one sentence
   naming the game's real core action (infer from title, current cover and the designer's own read of the
   assets). If `capacity_exceeded`, wait `retry_after_seconds` and retry that one call. Never resubmit a running one.
   - A "action": `Bright, saturated 2:3 mobile game cover. Show the core gameplay verb mid-action, exactly as the first seconds of play look, using the game's own characters and art style from its assets. One clear hero subject in the centre, big and readable at 120x180 card size. Game title in huge thick outlined letters in the top quarter. High contrast, no dark background, no extra text or badges, nothing that is not in the game. Use a clearly different composition from the current cover.`
   - B "reward": `Bright 2:3 mobile game cover focused on the most satisfying payoff moment of the game (a smash, a reveal, a win or a finished result) with juicy particles and a happy reaction from the game's own character. One focal point, close and large, readable at 120x180. Game title in huge thick outlined letters in the top quarter. Vivid colours, high contrast, no dark background, no extra text or badges, only things that are really in the game.`
   - C "hero": `Bright 2:3 mobile game cover: a big close-up of the game's main character with a strong expressive face, reacting with joy or surprise to the core action, which is visible beside them. Saturated colours, soft light, clean simple background. Readable at 120x180. Game title in huge thick outlined letters in the top quarter. No dark tones, no extra text or badges, nothing that is not in the game.`
   - D "clean": `Redesign the current cover into a brighter, bolder, simpler version: same game and subject, hero bigger and centred and mid-action, fewer elements, raised saturation and contrast, a simple background so one subject reads instantly at 120x180. Game title in huge thick outlined letters in the top quarter. No dark areas, no extra text or badges, nothing that is not in the game.`
4. Poll `check_asset_generation_status` (about 60-90 s). Build the sheet:
   `python3 /mnt/project-files/thumbs-2026-11-30/sheet.py /mnt/project-files/thumbs-2026-11-30/<slug>/ old=<current url> A=<url> B=<url> C=<url> D=<url>`
   then Read `<slug>/candidates-sheet.jpg` (top row full size, bottom row at 120x180 card size).
5. Pick by, in order: (a) matches what the game really shows (no bait, no characters or objects absent from the
   game; ranker punishes covers that over-promise); (b) one subject reads instantly at the 120x180 card; (c) bright,
   saturated, no dark areas; (d) title legible at card size, no stray text/badges/misspelling; (e) clearly fresher
   than the old cover (a near-copy of the old cover is a weak test). If all 4 fail (a)-(d), generate up to 2 more
   with a sharper instruction; else keep the old cover and report why.
6. `pull_game` (its output is huge and gets saved to a file: read only `.session.sync_token` with jq), then
   `set_thumbnail` (game_id, sync_token, picked request_id).
7. Unless step 1 blocked it: `publish_game` (keep_player_saves true, keep_leaderboard true). Then `list_versions`:
   the new top version should be `is_published: true` (approved games go live in minutes). Re-check the public
   cover with the step-2 curl (may lag a few minutes; one recheck is enough). Never publish a game twice.
8. Append one line to `/mnt/project-files/thumbs-2026-11-30/results.tsv`:
   `slug<TAB>game_id<TAB>old_cover_url<TAB>picked(A-D)<TAB>picked_request_id<TAB>new_thumb_url<TAB>published_version_id<TAB>status<TAB>one-line reason`

## Rules
- Shared folder is a network mount: write only inside your own `<slug>/` dirs plus the one-line appends to results.tsv.
- No title/description/code changes. Thumbnail only.
- Report back: the results lines, plus any problem (errors, refusals, review status not approved).
