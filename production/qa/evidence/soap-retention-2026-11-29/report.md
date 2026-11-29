# Soap Carving: longer sessions (retention kit), 29 Nov 2026

Goal: raise the share of sessions over 5 minutes (7.6% measured, `production/market/2026-11-29T0525-traffic/report.md`).
Result: private draft `01M8JZNQQVW9H4M2W94NGMZ8SC` on game `01M7XNBZ4G6HXCWJ8QW902Q4ES`, not published.
Live stays `01M8DZA36NYC8Y693FBMZHDRPP`. Follows `../soap-first-touch-2026-11-29/report.md` and
`production/market/2026-11-28T2040-leevai-study/`.

## Diagnosis: where a session ends

Measured (owner analytics, 7 days): under 30 s 24.8%, 30 s to 5 min 67.6%, over 5 min 7.6%; median 73 s, p75 143 s.
Measured in the live build (code and a played run): one soap takes about 45 to 70 s from first cut to the star reveal.

Inferred from those two (no per-step funnel is exposed):

- The median session ends at the first star reveal, the p75 at the second. Players leave between soaps, not mid-soap.
- At that point the live build gave little reason to go on: the gift box came only every 3 soaps (about 3 minutes
  in, past the p75), no goal stayed on screen during play, the daily reason was one line of text, and the shelf
  with its paid marbles sat behind an unlabelled icon.
- Draw It Alive and Rub It Away, with similar verbs, hold 10.7 to 13.4% over 5 minutes; Reel & Hatch, which chains
  rounds toward visible goals, 21.2%.

## What was added (one batch)

Carving, art, the first soap and existing saves are unchanged. Rules live in `retain.js` (pure, unit tested), numbers
in `game_config.json` under `retain`.

1. **Gift box that fills with play time.** First box after 45 s of active play, then every 75 s; it opens between
   soaps. Contents alternate a new decoration and 40 coins. The HUD pill shows the fill as three dots and the word
   Gift, and pops when ready. An idle player (10 s without input) does not fill it.
2. **Two little tasks under the board** (make soaps, earn stars, add gems, three-star soaps). A finished task pays
   15, 25 or 40 coins by itself, shows the payout for about a second and the next task slides in, so there is
   always a goal one or two soaps away. Hidden during the first soap's tutorial and on the bath screen.
3. **Seven-day daily gift.** The first soap of a day pays 30 to 200 coins on the result card (seven pips, "Day N");
   later soaps that day show "Tomorrow +N". Days played count; a missed day loses nothing.
4. **Chained result.** The Next button carries its word and a countdown ring (4.5 s, as before).
5. **Words on every button**: Sound, Soaps, Close, Gift, Skip, Done, Next, Shape, in all seven languages.

Old saves load as they are; the new fields start empty and merge with the cloud save (largest progress wins).

## Load timing, before and after

Same method both times (`tools/live-load.js`, 4x CPU throttle, median of 3). Before = the captured live page. After =
the same captured host page with the game script and config replaced by the saved draft's files (pulled back by MCP
and bundled the way the host does; the draft's own page is owner-only, so it could not be captured as a guest).

| First picture | Before (live) | After (draft) |
|---|---|---|
| 9 Mbps, 390x844 | 1.07 s | 1.02 s |
| 3 Mbps, 360x780 | 1.27 s | 1.28 s |
| Feed handover (edit, then play), 360x780 | 0.99 s | 1.05 s |

No errors in any run. Bundle 194 KB, start 0.7 s, 60 FPS after 5 s, tap reaches the host
(`tools/astrocade-bundle-test.js`).

## Checks

- Draft pulled back by MCP equals the upload set byte for byte (13 files); `list_versions` shows it as the current
  draft, `is_published: false`.
- `retain.test.mjs` passes; `playtest.js` passes (includes: task pays once, two tasks always on show, chips on the
  8 px grid, inner padding at least 8 px and column fit measured inside each chip, text fit for every label in
  seven languages); `soak.js` passes (14 soaps, 3 gift boxes).
- Owner complaints checklist: text on everything yes; HUD grid yes; text inside buttons yes (measured); FTUE kept;
  fast first load yes; goal clear at first sight yes (first soap shows no tasks); checked on the real draft yes.
  Not touched and still open: the shelf leaves blank space under its list on tall phones (shot 06).

## Visual scorecard (new screens, 1 to 10)

| Screen | Composition | Readability | Style match | Feedback and motion | Lowest |
|---|---|---|---|---|---|
| Play with task chips (05, 08, 10) | 8 | 9 | 9 | 8 | 8 |
| Result with daily pill and Next ring (04, 07, 09) | 8 | 8 | 9 | 9 | 8 |
| Gift ready and open (11, 12) | 8 | 9 | 8 | 9 | 8 |

## Shots (this folder; copy in `/mnt/project-files/soap-carving/retention/`)

- `01-draft-in-host-first-soap-360x780.jpg`, `02-draft-in-host-after-handover-360x780.jpg`: the saved draft in the host page.
- `03-flow-carving.jpg`, `04-flow-result-daily-next.jpg`, `05-flow-soap2-tasks.jpg`, `06-flow-shelf-close.jpg`: real
  play flow at 360x780 (a real drag carves soap 1).
- `07-ar-result.jpg`, `08-ar-tasks.jpg`: Arabic, right to left. `09-id-360x640-result.jpg`, `10-id-360x640-tasks.jpg`: Indonesian on a short phone.
- `11-fixture-gift-ready.jpg`, `12-fixture-gift-open.jpg`, `13-fixture-task-paid.jpg`: test fixtures (the box is
  filled by the test, not by 45 s of play).
- `14-crops-2x.jpg`: 2x crops of every new control.

## Not known

- Whether this moves the over-5-minute share: only live data after a publish can say. Watch the three buckets and
  median / p75 for the 48 hours after publish.
- The tuning (45 s, 75 s, coin amounts) is a first setting from the session numbers above, not a tested optimum.
- FPS on a real phone was not measured.
