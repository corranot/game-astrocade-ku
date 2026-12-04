# Animated WebP covers: can Astrocade show them? (4 Dec 2026, 10:45-10:55 UTC)

Ask (owner, 4 Dec 10:42 UTC): give every game on the account an animated WebP cover that is relevant, eye-catching and
not misleading. Step 1 of the brief: prove `[SEEN]` that Astrocade accepts an animated WebP cover and plays it on web
and app before making 42 of them.

## Verdict: BLOCKED for animated WebP

1. `[SEEN: live web chunk 12m5940c_ay_-.js, fetched 4 Dec 10:46 UTC]` The card decides "animated" with:
   `url.endsWith(".gif")` OR (`url.endsWith(".webp")` AND NOT `url.includes("/assets/images/")`).
   A WebP under `/assets/images/` is always drawn as a still (first frame).
2. `[SEEN: v3/games?view=profile&username=Larisha, 4 Dec 10:46 UTC]` All 37 public covers are
   `d2oir5eh8rty2e.cloudfront.net/assets/images/thumbnail_<uuid>.webp`, the path every `generate_thumbnail` result
   gets. So any cover set through the MCP lands in `/assets/images/` and can never animate on the web.
3. `[SEEN: generate_thumbnail 01M90AGFJCBHS72WG6KX1HX6T2, Draw It Alive, 10:45 UTC]` A 512x768, 12-frame animated
   WebP uploaded with `begin_upload` (purpose asset) and passed in `reference_upload_ids` with "use exactly, keep every
   frame": `failure / invalid_request` ("not an image"). Same result as the 26 Nov GIF test. Nothing was set.
4. `set_thumbnail` takes only a `generate_thumbnail` request id; there is no MCP route to an uploaded file.
5. The only other route is a wish on astrocade.com with the file attached. Her earlier GIF wishes ended at
   `/assets/images/<hash>.gif` (Rub It Away, 29 Nov). A `.gif` there animates (rule 1, first clause); a `.webp` there
   would not. `[INFERRED]` from rules 1-2: an animated WebP set by wish is also shown still.
6. App (Android/iOS): `[UNKNOWN]` — the app card code was not read; no evidence that it plays any animated cover.

## What does work

- Animated GIF: animates on the web card only (after the card rests ~500 ms, playbook §2.4); only via a wish on
  astrocade.com; app `[UNKNOWN]`. 2 Dec data: 15/15 fastest non-owner games used still covers, 0/15 GIF
  (`2026-12-02T1145-gif-thumbnails`). She replaced her GIF covers with stills on 2 Dec.
- Still WebP from `generate_thumbnail` + `set_thumbnail` + publish: fully under our control, shows on web and app.

## Recommendation

#1: new super-eye-catching still WebP covers (real hero + real mechanic mid-action, exact title), pilot Draw It
Alive, Rub It Away, Soap Carving, then roll out. Runner-up: animated GIF by wish (web only, costs wishes, a wish can
touch game code).
