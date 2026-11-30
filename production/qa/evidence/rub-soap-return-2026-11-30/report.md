# Rub It Away + Soap Carving: return reason and minute-5 goal (30 Nov 2026)

Ask (coordinator, from PR 402 strategy 5): one retention round per game that adds a reason to return tomorrow and a
goal still felt at minute 5, for Players' Choice (score = 15 x retention + 10 x share of sessions over 300 s + ...).

## Finding: both asks already exist live

Checked in the live code (live = current draft, both published 29 Nov 20:26 UTC, `list_versions`):

| Need | Rub It Away | Soap Carving |
|---|---|---|
| Return tomorrow | Today's picture (menu cell + result card) with tomorrow's picture behind a "?"; seven-day gift strip on the first solve of a day (`ui.js` drawResult, `rules.js` dayGift) | Seven-day daily gift strip on the result screen; once a session a "Tomorrow +N coins" line (`retain.js` dailyNext, `game.js` ~1356) |
| Goal at minute 5 | Play-time gift box (60 s, then every 90 s), world poster 6 frames, next world's new rub tool, 72-picture map, sticker count | Play-time gift box (45 s, then 75 s), two auto-paying tasks, shape collection chip "Shape 1/12", Next with countdown ring |

The retention kits went live 29 Nov (Soap 07:51, Rub 10:04, round 2 for both 20:26 UTC). Retention is not shown on
the owner dashboard (`2026-11-26T2050-rub-it-away-analytics`), and less than a day of data exists. A third retention
layer on top would be built blind and adds clutter to result screens already holding four rows.

## The one justified change (Rub)

30 Nov 00:00-04:45 UTC (`2026-11-30T0440-traffic`): Rub p50 fell from 87 s to 65 s, 2 min+ 29%. World 1 ends at
about 40-50 s on the WORLD COMPLETE card with a full poster and Share: a clean stopping point right where p50 now
sits (inferred, small sample of 515 plays). The card gave no hint that anything new follows.

Change: on a finished world's card the poster caption names the next world: `GARDEN 6/6 • NEXT: KITCHEN`, all eight
languages, right-to-left in order (`modules/ui.js`, one line). No new system, no new row, no first-minute change.

- Draft: `01M8NYM2JVCN5SPZGNHKFVXNXY` (saved via edit_game_file + save_edits on the live file; repo line identical).
- Checks: `tests/core.test.mjs` pass; quick harness (`rub-it-away-words-gift-2026-11-29/harness.js`, QUICK=1)
  20/20 at 360x780 in en, ar, es, vi.
- Shots: `world-end-next-en-360x780.jpg`, `caption-crop2x-4-langs.jpg` here; full set in
  `/mnt/project-files/rub-it-away/return-2026-11-30/`.

## Soap: no change

Soap holds best of the big games (x0.85 on 30 Nov, CTR .69) and already shows its collection (Shape n/12), tasks,
gift box and tomorrow's coins. Re-read Soap after 48 h of the 29 Nov kit before adding anything.

## Next read

~1 Dec 20:30 UTC: Rub and Soap duration buckets (share over 5 min, p50) for 30 Nov vs 28 Nov, and the Players'
Choice draws. Publish of the Rub draft: not before 30 Nov 20:27 UTC, after coordinator review.

## Round 2: French (30 Nov, asked by the localization thread)

Both games showed English on French devices; Astrocade ranks per device language and fr is a priority language.

- Rub It Away: `fr` table (every English key, tu-form) in `modules/strings.js`; the font gains the glyphs it lacked
  (ç î ï È Ç œ ’) as one 2 KB subset face from Baloo 2 ExtraBold. Two labels shortened to fit their cells
  (STICKERS, DU JOUR). Quick harness 20/20 at 360x780 and 360x640 in fr; on the pulled draft too.
  Draft `01M8NZ2V3MNCEB6GQYT3YBPDAS` (includes the world-end caption); pulled draft = repo.
- Soap Carving: `fr` strings in `game_config.json`, `fr` in the language button cycle. Three words shortened to fit
  (Étoiles, Gemmes, Paillette). Full playtest 239/239 (the unknown-locale fallback test now uses de-DE).
  Draft `01M8NZX9FQQ5KP1NA3EEJKAVJZ`; pulled draft = upload set; bundle test in fr: no errors, 60 fps.
- Coordinator review (30 Nov): caption approved; id real-flow shot `rub-id-real-flow-world-end.jpg`.
- Shots: `rub-fr-sheet.jpg`, `soap-fr-sheet.jpg`; full set and 2x crops in `/mnt/project-files/rub-it-away/return-2026-11-30/fr/`
  and `/mnt/project-files/soap-carving/fr-2026-11-30/`.
