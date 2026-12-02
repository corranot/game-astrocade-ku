# SEEN compliance audit of all public games (2 Dec 2026, 14:05 UTC)

Scope: the 65 public games on Larisha's guest profile (`GET /v3/games?view=profile&username=Larisha`), which match
`list_my_games` (63 public there at 13:55 UTC plus two counted public on the profile). Code checked from each game's
live `playContextCdnUrl` (published version). Per-game rows: `data.json`.

## Hard gates (`[SEEN]`)

| Check | Source | Result |
|---|---|---|
| `capabilities.needs` only `"optional"` or `{}` | `163l_g10al3p5.js` mod 819997/532269 | 65/65 pass (60 `{"haptics":"optional"}`, 5 `{}`) |
| Still cover live (no GIF) | `set_thumbnail` draft-only, `2026-12-02T1145-gif-thumbnails` | 65/65 still WebP, 0 `animatedThumbnailUrl` |
| No `craft`/`mine` in a 3D title | `CFG 1130303889` minecraft rubric; `hidden_theme_rows` (`CFG 3478718458`) | 2 fail: Mega Dozer: Crush & Mine Tycoon (158 plays, Three.js), Candy Mine Vacuum: Candy Collector (2,492, Three.js). Whether either is actually tagged `minecraft` is `[UNKNOWN]` (themes not exposed). |

## Design choices (`[DESIGN CHOICE]`, not backend gates)

| Check | Result |
|---|---|
| `lib.saveUserGameState` | 65/65 |
| Leaderboard (`hasLeaderboard`) | 62/65. Missing: Snowy Snapshot, Meteor Gems (incremental, no leaderboard by plan), Pet Smile Clinic. Correct for a Toys/zen/incremental target: a leaderboard removes a game from Toys `[SEEN: CFG 1130303889]`. |
| Weekly leaderboard | Platform side: `weekly-leaderboard-2: tabs-default-weekly` `[SEEN: exp-vardata]` shows weekly tabs for any game with a leaderboard; no game code needed. |
| `lib.share` | 63/65. Missing: Mega Hammer Royale: Sky Forge (181), Voxel Wonderland: Sky Island Builder (218). Mutant Lab passes `image` to `lib.share` (studio rule says no image). |

## Actions

1. Rename the two `mine` titles (coordinator call: a title saved through `save_draft` goes live at once). Proposed:
   "Mega Dozer: Crush & Dig Tycoon", "Candy Cave Vacuum: Candy Collector".
2. `lib.share` for Mega Hammer Royale and Voxel Wonderland: bundle into each game's next planned update, not a
   publish of its own (low plays, design choice only).
3. New-game hold: Mutant Lab at 131 plays (`list_my_games` 13:55 UTC); next new game (Wash Island, private) waits
   until it passes 150 (`max_plays_for_new:150`) and ideally 200 (`plays_threshold:200`) `[SEEN]`.
