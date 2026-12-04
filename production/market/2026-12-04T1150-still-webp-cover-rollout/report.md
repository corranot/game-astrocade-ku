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
