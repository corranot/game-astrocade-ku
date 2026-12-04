# animatedThumbnailUrl field check (4 Dec 2026, 12:50 UTC, 20 min timebox)

Question (coordinator): `v3/games` has `animatedThumbnailUrl` (null on Reel). Is it filled on any Astrocade game,
how is it filled, and does the app play it?

## Facts

- `[SEEN: v3/games?view=profile, guest, 12:50 UTC]` 0 of 3,492 games from 49 creators with games in the `trending`
  and `top_picks` rows have a non-null `animatedThumbnailUrl`. 0 of Larisha's 42 games do either.
- `[SEEN: POST v4/feed?filter=gallery, web, guest, rows trending/top_picks/recommended_for_you/arcade/toys/simulation]`
  343 served games: the feed payload has no `animatedThumbnailUrl` key (and no other anim/video/gif/preview key).
  Cards are built from `thumbnailUrl` only.
- `[SEEN: 57 web JS chunks from astrocade.com home, game, profile and category pages]` no chunk references
  `animatedThumbnail` in any spelling. The web card's only animation rule is still the URL rule in
  `12m5940c_ay_-.js`: `.gif`, or `.webp` outside `/assets/images/` (report `../2026-12-04T1050-animated-webp-cover-check/`).
- How the field gets filled: `[UNKNOWN]`. No MCP tool takes it (`generate_thumbnail`/`set_thumbnail` have no
  animation option), no live game uses it, no client reads it.
- App (Android/iOS): `[UNKNOWN]`. The app bundle was not read; the app feed is the same `v4/feed` payload without
  the key.

## Recommendation

#1: stop chasing `animatedThumbnailUrl`; it is an unused field today (filled nowhere, read nowhere on web). Keep the
still WebP covers and measure CTR. Re-check it in the daily backend watch: when any live game shows a non-null value,
dig again. Runner-up: animated GIF cover by wish on astrocade.com (web card only, costs wishes).
