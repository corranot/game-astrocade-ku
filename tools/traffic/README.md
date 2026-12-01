# Traffic dashboard ("Astrocade Topper Kita")

Our own daily / weekly / monthly play leaderboard for Astrocade, built from public data only.

| Part | Where | When |
|---|---|---|
| Snapshot (guest reads of the 24 home rows + every tracked creator's public profile, 1 request per 0.5 s) | `tools/traffic/snapshot.js`, run by `.github/workflows/traffic.yml` | every 6 h at :02 UTC (~25 min) |
| Board files (`board/{games,creators,mine,info}.json`) | `tools/traffic/build.js`, same workflow | after each snapshot |
| Data | branch `traffic-data` (never main) | pushed by the workflow |
| Dashboard (private, Claude "Data" artifact; page source `tools/traffic/dashboard-page.html`, stored as `files/index.html` in its store) | https://claude.ai/artifact/EbaxYnwvVoCCaByPWcpVMU | board files re-uploaded every 6 h at 00:30, 06:30, 12:30, 18:30 UTC (07:30, 13:30, 19:30, 01:30 WIB, Larisha 30 Nov) by a scheduled task in the dashboard's own project thread at :01 UTC; it dispatches the snapshot workflow itself when GitHub's cron has not started one for that slot (on 30 Nov the cron fired at neither 02:17 nor 06:02 UTC), waits for it (~20-25 min), then refreshes the datasets |

## Numbers

- `plays` is the public play count the profile API shows (same number as `list_my_games`), not the owner analytics count.
- Days are UTC calendar days, as Astrocade counts them (00:00 UTC = 07:00 WIB); the page shows times in WIB. "Kemarin" (`yday`) = the last full UTC day, from the first snapshot of that day (normally 00:02 UTC) to the first of the next, scaled to 24 h; the daily chart uses the same days. "24 jam" (`day`) is a rolling 24 h from the newest snapshot.
- Window gain = plays now minus plays in the newest snapshot at least that long before (2 h slack). While history is shorter, the oldest snapshot is the base and `info.json` says how many hours it covers. With one snapshot only, the dashboard ranks by plays per day since release.
- Tracked: every game seen in a home row, every public game of the owner, and every profile game with >= 2,000 plays from creators with >= 20,000 total plays (or seen in a row). A small game of a small creator outside the rows is missed.
- "Game-ku" (`mine`) = every public game on the owner's profile, wish-made ones included (Get Off My Grass!, both 50 Ways games, seen 30 Nov). Private games are not in the public profile; their status comes from `list_my_games`.
- Snapshots older than 35 days are pruned to one per week.
- Multiplayer row: each snapshot also reads the jam rows `game_jam_local_multiplayer` and `local_multiplayer` ("Multiple Players") and stores their creator mix; `info.json` carries `mpGames`, `mpShare` (standardcombo %), `mpCreators`, `mpTop`. Jelly Bump Party waits until `mpShare` <= 70 (CLAUDE.md). The feed API serves `local_multiplayer` empty to guests, so the snapshot then reads the server-rendered page https://www.astrocade.com/category/local_multiplayer (cards carry `alt="<title> by <creator>"`; `source: 'page'`). On 30 Nov 02:30 UTC it held 20 games, all by standardcombo (100%); `game_jam_local_multiplayer` has no page content.

## Refreshing the dashboard by hand

1. `git fetch origin traffic-data && mkdir -p /tmp/board && for f in games creators mine info; do git show origin/traffic-data:board/$f.json > /tmp/board/$f.json; done`
2. Read `datasets/{games,creators,mine,info}` with `ArtifactData get` on the dashboard url (note each `version` and old `source.url`).
3. Upload each file with `Artifact publish` (`url` = dashboard, `asset: true`, one call per file).
4. `ArtifactData batch` update each dataset: `source: {kind: "file", url: <new /_blob/id>, name, format: "json"}`, `updated: {at: <info.updated>, by: "Snapshot data publik Astrocade (tamu)"}`, pinned with `if_version`.
5. Delete the old blobs (`Artifact delete`, `path` = old id).
6. `visibility` (web vs app rows, `board/visibility.json`) is written once a day by the same workflow. Refresh that dataset the same way, only when the newest row's `at` is newer than the dataset's `updated.at`, and use that `at` as `updated.at`. The page itself is the `files/index.html` document (`text` = `tools/traffic/dashboard-page.html`); after a page change, update it with `if_version`.
