# Paws & Chaos: longer sessions (retention kit), 29 Nov 2026

Goal: give players a reason to stay past the first minute.

Result: private draft `01M8MJA5CXPANNG8VBQK3MV45Z` (round 2) on game `01M864715VW2G1XCCDYA262YEZ`, not published.
Round 1 was draft `01M8MF99VS9PMMQKN94KRKE1KQ`. Live stays `01M8EYETB4JPEGH5BPDJD7XF0H`.
The kit follows the Soap and Draw retention kits, adapted to a sandbox.

## Diagnosis: where a session ends

Measured, owner analytics, last 7 days (session counts):

| 0 s | 0-10 s | 10-30 s | 30-60 s | 1-2 min | 2-5 min | 5-10 min | 10 min+ |
|---|---|---|---|---|---|---|---|
| 344 | 298 | 959 | 1265 | 1351 | 961 | 232 | 46 |

Median session 61 s; about 5.1% of sessions last over 5 minutes. From the 0525 traffic report: p75 119 s, first
touch 1.75 s, about 1.3K plays a day.

Measured, a bot playing the live build (game time): first fish 0.5 s, first red dot caught 1.5 s, garden open about
4.7 s, 17 fish at 15 s, 45 fish (enough for most of the mirror) at about 90 s.

Inferred: every visible goal (garden, most of the mirror) is used up within about a minute, after which only the
repeating red dot is left, so sessions end at about 60 s. The live build had no goal on screen during play, no reason
to come back tomorrow, and no reward for playing on. The economy is very fast; left as it is (gameplay out of scope).

## What was added (round 1)

Controls, art, levels, the tutorial and old saves are unchanged. Rules in `retain.js` (pure, unit tested), numbers in
`game_config.json` under `retain`.

1. **Gift box that fills with play time.** First box after 45 s of active play, then every 75 s; an idle player (10 s
   without input) does not fill it. HUD pill with the word Gift and a fill bar. It opens at a calm moment: the box drops
   in beside the kitten, bursts with confetti, a ring and a fanfare, a short slow-down and 5 fish; banner "GIFT!" with
   "Tomorrow +N"; the kitten reacts.
2. **Two little tasks** (get stars, catch the dot, find fish, bounce, yarn goal, top shelf). A finished task pays 2 to
   5 fish by itself, shows "Done!", and the next task slides in. Targets grow over three rounds. The dot task pulses
   while the dot is out, with a "Red dot" word at the goal.
3. **Seven-day daily gift** on the first play of a day: a short card with seven pips, "Day N", "+N Fish" and
   "Tomorrow +N", paying 3 to 15 fish. It never takes a tap; a missed day loses nothing.
4. **Words on every icon and button** in all 7 languages, Arabic right to left included (task rewards, daily reward,
   mirror prices, share card count, mirror names).
5. **Full screen.** No bands on tall phones; HUD inside the safe edges; on taller screens the camera keeps the 9:16
   width of the room.
6. **Fixes found on the way.** Share card waits for the gift; opening the mirror closes the share card; the opening
   title sits below the HUD; floats and the guide word stay below the HUD.

New save fields start empty and are checked on load.

## Round 2 (lead visual review of 02, 03, 10 at 360x780)

1. HUD in three rows on the 8 px grid: row 1 Fish, Gift, Sound, Language; row 2 Mischief bar at full width; row 3 the
   two task chips side by side, equal widths, 8 px gap, 56 px tall at 360 px wide, each with icon, name, bar, n/of and
   reward chip with the word "Fish". Long names wrap to 2 lines; smallest text 9 px.
2. Task chips, HUD pills and the daily card are opaque; the ghost text behind "+3 Fish  Tomorrow +4" is gone.
3. Daily card and share card sit just below the task row. The chips no longer hide the garden "n/15" sign on 360x780.

## Load before and after

`tools/live-load.js`, 3 Mbps, 4x CPU, 360x780, runs interleaved (round 1; round 2 is HUD markup and CSS only).

| First picture (ms) | Before (live) | After (draft) |
|---|---|---|
| Normal start | median ~2130 (6 runs) | median ~2096 (5 runs) |
| Feed handover | 2341, 2176 | 2272, 2085 |

No errors, same requests. Game page 92 KB vs 76 KB. Bundle test: 194 KB, no errors, tap reaches the host, 192 draw calls.

## Checks

- Draft checked through the MCP: `game.js` byte-identical, every file the same size, `is_current_draft: true`,
  `is_published: false`.
- `retain.test.mjs` and `tests/tutorial_logic.test.mjs` pass.
- `playtest.js`: round 1 206/206; round 2 188/188 from the retain checks on (row alignment, equal chips, opaque panels,
  9 px minimum text; 360x780, 360x640 in 7 languages with Arabic mirrored, 768x1024).
- `soak.js` passes (round 1).

## Scorecard (1 to 10)

| Screen | Composition | Readability | Style match | Feedback and motion |
|---|---|---|---|---|
| Task chips | 9 | 9 | 9 | 8 |
| Task paid, next task | 8 | 9 | 9 | 9 |
| Daily card | 8 | 9 | 9 | 8 |
| Gift fill, ready, drop, open | 8 | 9 | 8 | 9 |
| Mirror | 8 | 9 | 9 | 8 |

## Owner complaints checklist

Text on everything yes (the small lock badge on locked mirror looks is a state mark; the price beside it gives the
cost). HUD grid yes, measured. Text inside buttons yes, measured. Panels fit and solid yes. Controls 1:1, music, FTUE
unchanged. Layered effects and a 2.1 s cinematic beat on the gift, never blocking input. Kitten reacts. Fast first load
no change. No clipping. Checked on the real draft yes.

## Not known

- Whether the over-5-minute share (5.1%) or the 61 s median moves: only data after a publish can show it.
- Timings and rewards are a first setting. The economy is still very fast (a later, gameplay round).
- FPS on a real phone not measured. On 360x640 the 3D garden sign can still sit partly behind a chip.
- Shot 10: the GIFT banner is frozen at its 0.6 s pose because the test renderer runs slower than real time.

## Shots

Shrunk here; full size in `/mnt/project-files/paws-and-chaos/retention/`. Round 1: `00` to `17`. Round 2 (`r2/`):
`02`, `03`, `05`, `06`, `10`, `12`, `13`, `14`, `16`, `17-crops-2x`.

## Round 3 (coordinator review: numbers on the bars, garden sign)

Draft `01M8MN8AW901EM2CTZKDHE6EGF`, published once on 29 Nov 2026 about 22:05 UTC (saves and leaderboard kept).

1. Mischief bar shows the real meter as "n/max" (for example 4/10). The Gift pill shows the active play time left as
   a countdown ("0:45") that runs only while the box fills, and "Ready" (7 languages) when full. Numbers at least
   10 px, inner padding at least 8 px.
2. The 3D "n/15" garden sign slides down the wall toward the door when its top edge would come within 8 px of the
   HUD, and hides only if that is still not enough. On 360x640 it sits on the door, 9 to 11 px below the chips;
   furniture can partly cover it from some angles.
3. New playtest checks: Mischief count equals the meter; countdown equals play time left; Ready when full; widest
   count and "1:15" fit; sign clear of the HUD or hidden from four camera angles at every tested size.
4. `retain.test.mjs` passes; playtest 204/204 from the retain checks on; bundle test clean (197 KB, 192 draw calls).

Shots in `r3/`: `03-task-chips-in-play`, `13-ar-tasks`, `14-id-360x640-tasks`, `17-crops-2x`.
