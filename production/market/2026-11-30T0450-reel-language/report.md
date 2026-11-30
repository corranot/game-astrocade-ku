# Reel & Hatch traffic collapse: row language filter (30 Nov 2026, 04:50-05:20 UTC)

## Cause (measured)
Reel & Hatch (01M6H8H0CNN2WGAA3VE9GEAFF9) fell to x0.07 of the previous day's pace on 30 Nov and seemed to be in no
home row. A crawl of the Farm row as fresh guests with different device headers (`tools/row-language-check.js`)
shows it is still in Farm, but only for Indonesian-language devices:

| client-device-language / user-country | seed 1 | seed 777 |
|---|---|---|
| id / ID (04:50) | #12 of 49 | #10 of 61 |
| en / ID (04:50) | absent (65) | absent (51) |
| en / US (04:50) | absent (65) | absent (51) |
| id / ID (05:16) | #15 of 55 | #19 of 58 |
| en / * (05:16) | absent | absent |

So home rows are filtered by the game's language against the device language. Reel's description was the only
Indonesian text on its card ("Game mancing arcade santai: ...", unchanged since at least 27 Nov, when it was in
Farm for English guests). INFERRED: the 29 Nov 17:10 UTC publish re-ran the language classification and tagged the
game Indonesian, which cut it off from the English audience.

Ruled out:
- Broken build: today's sessions p50 174 s, 58% over 2 min (owner analytics, `../2026-11-30T0440-traffic/`).
- Text edits: title, description and thumbnail identical to the 27 and 28 Nov crawls.
- Plays cutoff: the Farm row holds games down to 129 lifetime plays.
- Game design document or other metadata: context files of row games and dropped games show no pattern.

## Same pattern in other games
Of the owner's 63 public games, three had Indonesian descriptions: Reel & Hatch, Megalodon.io (01M4G7RFBHSTXHGB5NWW9EDBMG)
and Asteroid Wars (01M6Z0N143E9KCC04EW25N81NZ). No title was non-English.

## Fix
- English descriptions (same meaning) saved through `save_draft` for all three, 04:55-05:00 UTC.
- `save_draft` text did NOT reach the public game record of a published game: after the 05:04 UTC stats batch the
  public description was still Indonesian. The public card follows the published version, so a publish is needed.
- Owner approved an urgent publish of all three (decision card, 05:17 UTC). Asteroid Wars published 05:17 UTC
  (approved, live). Reel & Hatch and Megalodon.io: see the update below.

## Rule
Every game's title and description are in English. After any publish of a row-fed game, check its rows with
`node tools/row-language-check.js <row> <gameId>` for both en and id devices.

## Update after the publishes (30 Nov, 05:39-10:01 UTC)
- The three publishes were served from 05:39 UTC (about 18 minutes after the 05:17-05:22 publish calls; `list_versions`
  showed `is_published: false` meanwhile). English descriptions are live on all three.
- Reel & Hatch was still Indonesian-only in the Farm row at 05:58, 07:00 and 10:01 UTC (id devices #9-19, en devices
  absent). Megalodon.io was in neither survival nor arcade rows for any device at 07:00.
- Plays: 41,887 (05:58), 41,899 (07:00), 41,928 (10:01), about 10 an hour, against about 77 an hour on 29 Nov.
- Reading: the language tag did not follow the new description within 4.5 hours, so it is either recomputed on a
  slower cycle or taken from something other than the description (for example the in-game text the 29 Nov update
  added in 47 languages, or the owner's account locale). Unverified; next read is the owner analytics for 1 Dec.

## Correction (30 Nov, 10:10 UTC): rows are per-language pools, not a language tag on the game
A wider crawl disproves the "Reel was tagged Indonesian" reading. The Farm row crawled with three seeds for
id/ID and en/US devices: 98 and 97 games, of which 27 are only in the id pool and 26 only in the en pool. Almost
all the id-only games have English descriptions (Harvest Tycoon 3D, Frost Harbor, Drill to Steal an Egg, ...). In
Simulation, 115 of 225 id-pool games are missing from the en pool. So each device language gets its own row pool,
and a game's place in a pool does not follow its description language. Reel & Hatch is in the id Farm pool and
fell out of the en Farm pool after its 29 Nov 17:10 publish. Why it left the en pool is NOT known: per-language
engagement ranking or a per-version reset are possible, neither is shown in the payload. English descriptions
stay (harmless and clearer), but they were not the cause, and the CLAUDE.md rule from lesson 68 is reworded.
