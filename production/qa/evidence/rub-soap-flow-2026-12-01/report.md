# Rub It Away + Soap Carving: no card is an end (1 Dec 2026)

Asked by the coordinator (1 Dec 09:14 UTC) after the backend dig: find the root cause of each game's drop and make one
retention update per game. Drafts saved, not published; they wait for the coordinator's review.

## Root cause

Owner analytics (`/v3/analytics`, Larisha's signed-in Chrome, page headers replayed, read 1 Dec 09:30-09:50 UTC).
Day buckets are `numDays=n` minus `numDays=n-1` (sessions, not plays). 1 Dec is partial (00:00-09:40 UTC).

| Day | Rub sessions | Rub 10-30 s | Rub <30 s | Rub >5 min | Soap sessions | Soap 30-60 s | Soap >5 min |
|---|---|---|---|---|---|---|---|
| 24 Nov | 10,268 | 12.7% | 23% | 11% | 145 | - | - |
| 26 Nov | 11,928 | 11.8% | 24% | 12% | 16,032 | 16% | 8% |
| 27 Nov | 13,039 | 13.2% | 26% | 9% | 25,918 | 22% | 7% |
| 28 Nov | 10,445 | 12.7% | 24% | 10% | 15,355 | 23% | 7% |
| 29 Nov | 7,105 | 12.5% | 24% | 9% | 9,182 | 23% | 7% |
| 30 Nov | 3,712 | 14.1% | 28% | 8% | 8,964 | 24% | 6% |
| 1 Dec (partial) | 1,140 | **22.3%** | **36%** | 8% | 1,854 | 23% | 6% |

Same partial day for the account's other games: Draw It Alive 10-30 s 14.7% (30 Nov 14.5%), Reel & Hatch 8.9% (8.1%),
Soap 17.4% (17.0%). Only Rub jumped.

1. **Plays fall because impressions fall, not because fewer people click** (SEEN). Plays / CTR: Rub ~25K impressions
   (27 Nov) to ~7.6K (30 Nov) at CTR 0.49 to 0.46; Soap ~37K to ~12.7K at CTR 0.67 both days. The exploration wave
   ended and the games now compete with proven games on p50 and the significant-play rate (playbook, gallery score).
2. **Both games' sessions got shorter as the wave grew** (SEEN): Rub >5 min 11-12% to 8%, Soap 8% to 6%, Soap's
   30-60 s bucket 16% to 22-24%. Traffic mix and the 26/27 Nov updates are confounded; neither can be split out.
3. **Rub has a fresh leak since the 30 Nov 17:03 UTC publish** (SEEN: the 10-30 s share 12-14% for a week, 22% today,
   no other game moved). That publish added the before/after handle (level 3 on) and a SHARE button on every
   three-star card, which made the early result cards one more door out. INFERRED: the per-picture SHARE and the
   tap-to-continue cards between 10-20 s pictures are the exit points. The live build equals the repo
   (pulled 1 Dec, files compared), loads with no errors, FPS 40+ for 85% of sessions: not a crash.
4. **Soap: the 30 Nov handle froze the flow** (SEEN in code): touching the before/after handle set `noAuto`, so the
   next soap never came by itself again; the most engaged players were left on a still bath.

## Changes

**Rub It Away** (draft `01M8RF1BQQYJVN1NVRKWD0J1ZW`): the solved picture flows into the next one. NEXT carries a white
bar that runs down; after 4 s untouched (6 s on a finished world) the next picture opens by itself. Any touch restarts
the wait, SHARE keeps the world card until NEXT, the level 1 tour still waits for the real tap, the last level still
leads to the end screen. SHARE is back to finished worlds only (the per-picture share is removed). Tuning:
`TUNE.autoNext`, `TUNE.autoNextWorld` in `modules/rules.js`.

**Soap Carving** (draft `01M8RF1DTEBQW8DB4E4XFKVCSZ`): holding the handle pauses the move to the next soap, letting go
starts the ring again; after Share the bath waits for Next. Pushback (ponytail ultra): no new Soap hook this round.
Its 29-30 Nov hooks (gift box, tasks, daily strip, before/after) have not had their 48 h read yet (lesson 70), and
nothing Soap-specific broke apart from the frozen bath. Next Soap lever after the 2 Dec read: chain soaps under one
visible goal (Waterpark pattern).

## Checks

- `rub-flow.js` (360x780, en and ar, on the pulled draft): 14/14. L1 tour waits; L2-L5 open by themselves 4.0-4.1 s
  after the card; a held finger keeps the card, release restarts it; L2 three-star card has no SHARE; world card
  keeps SHARE, waits after SHARE, NEXT opens world 2; no page errors. Bot plays L2-L6 in 52 s without one NEXT tap.
- `soap-flow.js` (360x780): 8/8. Hold the handle 5 s: same soap; release: ring runs, next soap 4.6 s later; Share
  state keeps the bath 12 s; no page errors.
- Unit tests: `rub-it-away/tests/core.test.mjs` (new: auto NEXT waits for the handle's sweep), `soap.test.mjs`,
  `retain.test.mjs` pass. Feed bundle test both games: no errors, 60 fps after 5 s (headless).
- Drafts pulled back and compared with the repo / upload set: identical.
- Load: no asset or import changes; first-load path unchanged.

## Shots (full size in `/mnt/project-files/rub-soap/flow-2026-12-01/`)

`rub-en-L3-countdown.jpg` (bar on NEXT, handle at rest), `rub-*-crop2x-next-bar.jpg` and `rub-crops-next-bar-sheet.jpg`
(bar clear of the peek picture, en and ar), `rub-*-L6-world-card.jpg` (world card, NEXT + SHARE),
`soap-en-4-real-play-bath-bars.jpg` (real bot-played first soap: bars filled, 3 stars, ring on Next), `soap-en-2-holding.jpg`, `soap-en-3-released-ring.jpg` (ring back on Next after release; score bars empty because
the test finishes the soap through its own skip steps).

## Read after publish

Rub: 10-30 s share back to 12-14% and the >5 min share, day 1 and day 2. Soap: >5 min share. Both on web and app
(analytics has no platform split; rows on android + web over 5 seeds per lesson 102).

## Published (coordinator approved, 1 Dec 09:34 UTC; Rub as an urgent fix)

Rub publish version `01M8RFAQE79KMSMQWGV7AV1SFY` (09:35:16 UTC), Soap `01M8RFB60JXFX8B3WNKX3ZH2HY` (09:35:31 UTC);
`publish_game` said approved/live for both. Saves and leaderboard kept.
