# First round that ends cleanly, with a share moment: Rub It Away and Soap Carving (29-30 Nov 2026)

Why: the growth-levers dig (`/mnt/project-files/growth-levers-2026-11-29/report.md`, PR 366, §4 and §6) found the
feed and the curated short-game list reward complete rounds of 30-45 s scored on tap x finishing x share. Neither game
sits in a theme row. Goal: each game's first round finishes cleanly in 30-45 s with a satisfying ending and a one-tap
share, without changing how either game plays.

## Measured before the change

Human-paced bots on the repo build (`rub-first-world-time.js`, `soap-first-soap-time.js` in this folder).

| Game | Round | Profile | Time to the share button |
|---|---|---|---|
| Rub It Away | world 1 (levels 1-6) | 1.5 s look, 1.5 s read | 37 s |
| Rub It Away | world 1 | 3 s look, 2 s read | 49 s |
| Soap Carving | first soap | fast clean strokes (26 px rows) | 41 s |
| Soap Carving | first soap | typical (16 px rows, 60 ms/point, 0.6 s between strokes) | 69 s |

The typical Soap profile matches the field median session of 73 s (one soap, 29 Nov analytics). Both games already
end their round on a result with a one-tap Share (`lib.share` with title and text, no image, so the card shows the
live thumbnail). So: Soap's first soap was too long; Rub's first world was already in range.

## Changes

### Soap Carving (first soap only, `S.order.n === 0`; all numbers in `game_config.json` `firstSoap`)
- Carving: after 16 s of active carving with at least 30% of the outside gone (or at 62%), the existing finishing
  trim sweeps the rest away. The sweep now shows a band of light with glints, and a "Great job!" cheer plays.
  The shape is scored after the sweep, so a guided first soap still earns its stars.
- Smoothing finishes at roughness 0.2 (was 0.08); sparkle finishes 2.5 s after the last touch (was 5 s).
- The star reveal holds 9 s (was 4.5 s) with Share and Next before the next order starts by itself.
- Later soaps are unchanged. The finishing band and glints also show on later soaps' (short) trims.

### Rub It Away
- The world poster on the result card now shows each picture as the player left it, happy and fixed (a 112 px copy
  of the solved scene taken by `drawImage` once the scene settles, kept for the session). A finished world shows six
  different happy pictures beside Share, instead of six copies of the same background.
- No pacing change: world 1 already ends at 37-50 s on WORLD COMPLETE with the poster and Share.

## After

| Game | Profile | Time to the share button | Stars |
|---|---|---|---|
| Soap Carving | typical | 38 s | 3 |
| Soap Carving | fast | 34 s | 3 |
| Rub It Away | 3 s look, 2 s read | 50 s (unchanged) | 3 per level |

## Checks
- Soap `playtest.js` 227/227 (order-1 smooth check now reads the first-soap threshold); `retain`, `soap` and
  `winter-marble` unit tests pass.
- Rub harness (`../rub-it-away-words-gift-2026-11-29/harness.js`, 360x780) 57/57, including layout inside every
  control, card rows, share without image and the feed handover shot; `core.test.mjs` passes.
- `tools/astrocade-bundle-test.js` on both: 0 errors, 0 console errors, 60 FPS after 5 s, feed handover clean.
- Drafts pulled back from Astrocade match the repo files byte for byte (Soap: the upload set; Rub: every file,
  `asset_map.json` equal as JSON).
- Share tapped in both rounds: Soap `{title, text}`, Rub `{title, description, text}`, no image.

## Drafts (saved, not published)
- Rub It Away `01M7C5BWPZGS45D5RKJ1JWNDV7`: draft `01M8M7KZCT9DQCXR8A3FDF5YJD`. Last publish 29 Nov 15:58 UTC.
- Soap Carving `01M7XNBZ4G6HXCWJ8QW902Q4ES`: draft `01M8M7SDAZ6SC0Z9TG8A0NV3RA`. Last publish 29 Nov 07:51 UTC.
- Owner rule of 29 Nov: at least 24 h between publishes of the same game, so Soap no earlier than 30 Nov 07:52 UTC
  and Rub no earlier than 30 Nov 15:59 UTC, after the coordinator's review.

## Shots (360x780, phone portrait)
Full size in `/mnt/project-files/<game>/rounds/`, shrunk copies in `rub/` and `soap/` here.
Rub: `r1-L1-start`, `r2-L1-result`, `r3-world-complete-share`, `r3b-crop2x-poster`, `r3c-crop2x-next-share`.
Soap: `s1-first-frame`, `s1b-carving`, `s2a-magic-trim-sweep`, `s2b-after-trim-smooth`, `s3-sparkled`,
`s4-finish-share`, `s4b-crop2x-share-next`, `s4c-crop2x-stars-verdict`.

## Open, not changed here
- Rub: after a picture is solved, the prompt bubble goes back to the level's instruction ("Help the snail finish!")
  under the result card. It has passed earlier reviews; changing it touches the goal-line rule, so it is left for a
  coordinator call.
- Soap: the shelf photo that flies to the Soaps button at reveal 3.9 s briefly crosses the verdict pill (about
  0.6 s). Existing behaviour.
- The first-soap round time is modelled, not measured in the field; read the 30-60 s bucket and shares per 1,000
  plays 48 h after publish.
