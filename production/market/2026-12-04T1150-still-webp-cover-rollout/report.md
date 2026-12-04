# Still WebP cover rollout (4 Dec 2026)

Owner ask: new eye-catching, true-to-game covers for every game on her account. Animated WebP was proven impossible
(`../2026-12-04T1050-animated-webp-cover-check/`); she chose still WebP covers. Covers made with Astrocade
`generate_thumbnail`, reviewed by the coordinator on sheets (full size + card size, old vs new), then `set_thumbnail`.

## Result (live check 11:50 UTC, `v3/games?view=profile&username=Larisha`, `live-check-1150utc.tsv`)

- **Live, new cover `[SEEN]` (20):** Draw It Alive, Rub It Away, Soap Carving, Splash Master #1, Splash Master #2,
  Blueprint Builder, RUN! Pet Thief 3D, Hero Bridge Royale, Tiptoe & Hatch, 3D Date Stylist, Bus Telolet, Bicep Clash,
  Megalodon.io, Tiny Town Mayhem, Pin & Bloom, Block Smash Crew, DIY Squishy Studio, Fix It Doodle, Winter Toy-Box,
  Aurora Heist.
- **Set on the draft only, not published (7):** NEKO ZOOMIES and Prop Heist (owning threads have unpublished edits;
  the cover ships with their next publish); private HoloPop, Sunset Carnival, Dish Stack Frenzy, Kitty Winter Skate,
  Jelly Bump Party.
- **Handed off:** Reel & Hatch cover (request `01M90C99Y6FMWX2B6NY0ZCVE4F`) to the Reel thread, which owns its draft.
- **Kept old cover (14, candidate not better or rejected):** Ambulance Rush, Candy Cave Vacuum, Cozy Room Designer,
  Dum Biryani, Frosty Heist, Grab and Park, Ice Cream Roll Art, Martabak Master, Paws & Chaos, Paint Peekaboo,
  Spooky Squad 3v3, Sprint Past the Tsunami, Tame a Dragon, Toybox Town.

## Facts seen

- `set_thumbnail` on a published game changes the draft only; the live listing changes after `publish_game`
  (NEKO and Prop Heist stayed on the old cover live after set) `[SEEN 2026-12-04]`.
- After `publish_game` the new cover went live in about 10-30 min (pilot about 19 min); `list_versions` shows the
  snapshot `is_published:false` until then. No re-publish needed `[SEEN 2026-12-04]`.
- The designer drops a subtitle when asked for a short "huge title"; prompts must spell the main title plus a smaller
  banner so the full title reads exactly as in `list_my_games` (lesson `docs/lessons/2026-12-04-cover-title-subtitle.md`).

## Owed

- CTR read (old vs new cover) on the next traffic snapshots, web and app.

## Round 2 (12:00-12:45 UTC): the 14 games kept on old covers

Larisha asked for new covers on ALL games, so each of the 14 kept-old games got 2 new candidates (3 where a title
or concept fix was needed), reviewed on sheets by the coordinator.

- **Live, new cover `[SEEN]` at 12:40 UTC (10):** Ice Cream Roll Art, Frosty Heist, Toybox Town, Candy Cave Vacuum,
  Tame a Dragon, Spooky Squad 3v3, Sprint Past the Tsunami, Dum Biryani, Martabak Master, Cozy Room Designer
  (`live-check-1240utc.tsv`: 30 games CHANGED in total). Each was published only after checking that the pulled draft
  was the live version, so no un-QA'd edits shipped.
- **Ambulance Rush:** candidate C (a big dog driving and leaning out of a speeding ambulance, so the mechanic shows)
  beat B at card size. It was set and published at 12:13 UTC, and the snapshot was still `is_published:false` at
  12:40. Live result: see the 12:55 re-check below.
- **Set on the draft only (3):** Paws & Chaos, Grab and Park, Paint Peekaboo (owning threads hold unpublished edits;
  the cover ships with their next publish).
- **Rejected on review:** candidates that dropped the title's colon (Candy B, Grab A, Biryani A, Peekaboo B,
  Martabak) and one that invented a chef (Martabak). They were regenerated with the colon spelled in the prompt
  (lesson `docs/lessons/2026-12-04-cover-title-punctuation.md`).

## Final live check (12:55 UTC, `live-check-1255utc.tsv`)

- **New cover live `[SEEN]`: 34 of 37 public games.** Ambulance Rush is live with candidate C. NEKO ZOOMIES, Paws &
  Chaos and Reel & Hatch went live with their new covers when their owning threads published.
- **Old cover still live, new cover set on the draft (3):** Grab and Park, Paint Peekaboo, Prop Heist. Each ships
  with its owning thread's next publish.
- **Private (5), set on the draft:** HoloPop, Sunset Carnival, Dish Stack Frenzy, Kitty Winter Skate, Jelly Bump Party.
- `animatedThumbnailUrl` follow-up: `../2026-12-04T1250-animated-thumbnail-field/report.md` (field unused).
