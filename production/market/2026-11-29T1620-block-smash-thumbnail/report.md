# Block Smash Crew: new thumbnail for low CTR (29 Nov 2026)

Game `01M7YWVX1JHRJH2KJ0P7HRXCY9`, 8 days old. Portfolio plan item 7 (`../2026-11-29T1610-portfolio-plan/report.md`):
CTR .33 while the median play of 120 s is the deepest on the account, so the card is the bottleneck, not the game.
The owner said she follows the experts' recommendation (29 Nov 16:14 UTC) and then allowed everything for this
task, including generate, set and one publish (16:19 UTC). Same method as Rub It Away (`../2026-11-29T1550-rub-it-away-thumbnail/`).

## Before

- Public cover (game page `og:image`, 16:16 UTC):
  `https://d2oir5eh8rty2e.cloudfront.net/assets/images/2cb9699de8df4e2d91204d7f442b5bf7.gif`
  (9-frame GIF, 337x508, 400 ms). Copy: `/mnt/project-files/block-smash/thumb/current-before.gif`; first frame: `before-frame0.jpg`.
- Diagnosis:
  1. Frame one (the only frame app and feed cards show) is the calm moment before the hit: an intact tower. The
     smash happens only in later frames.
  2. A big first-person hammer fills the lower third; the robots and the star are small.
  3. Painted look; the game is glossy toy voxel blocks (reference shots of the live attract show,
     `ref-building.jpg`, `ref-robots.jpg` in the shared folder).

## Candidates (`generate_thumbnail`, 16:18-16:20 UTC, two live attract-show shots as reference uploads)

| Id | Request | Picture |
|---|---|---|
| A | `01M8M1RD93FBHGEMC3FCE9Q3WJ` | Tower breaking, cubes flying at the viewer, one flying robot, hammer lower right. Busy, no single focal point. |
| B | `01M8M1REWWPSYND8WSGJ594851` | Boom barrel blast tips a striped tower, three robots flying, star. Clear story, but it added a small subtitle and the logo is smaller. |
| C | `01M8M1NW9DTN2E41J8THKQCYH7` | Wrecking ball mid-hit through the castle tower, cubes bursting, three cheering robots (party, chef-red, pirate) in front. |
| D | `01M8M1R2HMFQ4C3YMT98H2X94Z` | Current cover redrawn at the peak of the hit: star bursting from the tower, smaller hammer. Red mass, hard to read small. |

Sheet (before, A, B, C, D): `candidates-sheet.jpg`; at real card size 120x180: `candidates-card-size.jpg`.

## Pick: C

- Reads best at 120x180: one strong silhouette (the wrecking ball) mid-impact, so frame one is the smash itself.
- The "crew" is visible: three big, happy robot faces, which the old cover kept small.
- The wrecking ball is a real tool in the game; voxel block look matches the attract show.
- Logo kept at full size, no extra text, bright sky, saturated colours.
- Different enough from the old cover to look new to returning feed viewers. B was runner-up (clear blast story,
  game-accurate tower) but its smaller logo and unreadable subtitle lose at card size.

## Set and publish

- `set_thumbnail` 16:22 UTC: status `set`, `thumbnail_url`
  `https://d2oir5eh8rty2e.cloudfront.net/assets/images/thumbnail_ce54b185-f727-48de-817b-5d614ebbde09.webp`,
  draft version `01M8M1V3VSPB9TA2F0XX2MQ5A7` ("Thumbnail"). No code change.
- `publish_game` 16:22 UTC (saves and leaderboard kept): tool said submitted/approved. `list_versions` right after:
  publish version `01M8M1V9Y0TZE8H4A41MWJXV7V` `is_published: false`, live still `01M8EYEW1TCCQXMBXA9DXTGFQQ`
  = pending Astrocade review. Do not re-publish; re-check `list_versions` and the public cover later.

## Restore

`set_thumbnail` only takes a `generate_thumbnail` request id, so the old GIF cannot be put back by MCP. The owner can
upload `current-before.gif` on astrocade.com, or A/B/D can be set by request id (valid 7 days).

## Watch

CTR per day for 2 to 3 days against .33. Median play time should hold near 120 s (a cover that over-promises would
show as a drop). No title change in the same window.
