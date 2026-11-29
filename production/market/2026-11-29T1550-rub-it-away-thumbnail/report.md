# Rub It Away: new thumbnail for the CTR fall (29 Nov 2026)

Game `01M7C5BWPZGS45D5RKJ1JWNDV7`. The owner asked on 29 Nov 15:46 UTC to have Astrocade make a Rub It
Away thumbnail that fixes the CTR fall (.58 a week ago, .49 on 29 Nov; `../2026-11-29T1530-traffic/report.md`).
This request is her explicit exception to the "thumbnails are hers" rule, for this game only.

## Before

- Public `thumbnailUrl` (29 Nov 15:48 UTC):
  `https://d2oir5eh8rty2e.cloudfront.net/assets/images/17f99203be384860b64bf7f7fc8aa80b.gif`
  (4-frame GIF, 508x764, 450 ms). Copy: `/mnt/project-files/rub-it-away/thumb/current-before.gif`;
  first frame here: `before-frame0.jpg`.
- Diagnosis against the playbook (§2.2, §2.4):
  1. The first frame is dark and stormy with a scared boy. The playbook found none of the 24 fastest
     covers dark, and a GIF only moves on the web card after a 500 ms rest; app and feed cards show
     frame one alone.
  2. Cover-to-gameplay mismatch: the game is flat sticker pictures where you rub an object away to find a
     hidden thing (level 3: rub the bushes, find the puppy). The cover shows a painted boy wiping a storm,
     which the first seconds of play never show.
  3. The same cover for weeks to returning feed viewers (fatigue is inferred, not measured).

## Candidates (`generate_thumbnail`, 15:49 UTC, references from the game's own asset_map)

| Id | Request | Picture |
|---|---|---|
| A | `01M8KZY84Z269M1V1BP5QEH523` | Finger mid-rub across a berry bush, half wiped away, happy puppy peeking out. Game sticker style. |
| B | `01M8KZYA9RSCBNP4PVNQ8DJ4H1` | Grey scribble layer swiped open to a kitten, sun and sunflower. Half the card is grey. |
| C | `01M8KZYD3CGPTBAM4RM5557DT0` | Snow pile rubbed open: seal with the carrot, sad snowman beside it. |
| D | `01M8KZYDY1NHMBWTRYQ4R90FXV` | Old cover's boy and logo kept, kneeling by a bush that is rubbed open to a puppy. |

Sheet (before, A, B, C, D): `candidates-sheet.jpg`. Full images: `*.webp`.

## Pick: A

- Shows exactly what the first seconds of play show (playbook §2.4): the game's own bush and puppy art,
  same sticker outlines, the verb "rub" mid-action, the reveal half done.
- One focal point (the puppy face), bright and saturated, title in the top third, no other text: reads at
  120x180 card size, where D gets busy and C's seal is small.
- B was runner-up for the before/after contrast, but half the card is grey, close to the "dark cover" risk.
- D keeps brand continuity but keeps the boy, who is not in the game.

## Set

- `set_thumbnail` 15:51 UTC: status `set`, `thumbnail_url`
  `https://d2oir5eh8rty2e.cloudfront.net/assets/images/thumbnail_6418a34a-e1e1-412f-b149-996d9b8ff50c.webp`,
  draft version `01M8M030H8GQWBCC6A63VRQPW8` ("Thumbnail"), sync_token `1d8ca537e73a6a1e0747e294d58ddeb2`.
  No code change, no publish. Live version stays `01M8K8SAJY242VDVKGKFBHQM96`.

## Live check: the public listing does not change until a publish

The tool text says the new thumbnail "shows wherever the game appears, a published game's listing
included". Measured otherwise: the public `v3/games` record and the game page image still served the old
GIF at 15:52, 15:55 and four checks to 16:00 UTC (9 min after the set). The draft carries the new
thumbnail; the listing follows the published version. So the new cover reaches players only with a
publish of draft `01M8M030H8GQWBCC6A63VRQPW8`, whose game code is the live build unchanged (only the
thumbnail differs). A publish queues Astrocade's manual review (the 09:04 publish cleared in under an hour).

## Restore

`set_thumbnail` only takes a `generate_thumbnail` request id, so the old GIF cannot be put back by MCP.
To restore it, the owner uploads `current-before.gif` on astrocade.com, or any of B/C/D can be set by
its request id (valid 7 days).

## Watch

CTR per day for 2 to 3 days against .49 (29 Nov) and .58 (7-day-old level). Change one thing at a time:
no title change in the same window.
