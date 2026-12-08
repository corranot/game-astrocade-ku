# Red team: Floor Is Lava, 2026-12-08

Story type: Integration (playtest). Gate: BLOCKING (`.claude/rules/aaa-studio-standard.md` 10.7).
Build: working tree `prototypes/floor-is-lava/` as of 2026-12-08, `?local` stub lib. Viewport 360x780 and 360x640,
Playwright Chromium, real CDP touch for stick/JUMP/finger modes; keyboard bot (no teleports) for levels 1-3.
Scripts: `/tmp/rt/rt.cjs`, `/tmp/rt/rt2.cjs`. Zero page/console errors in all runs.

## Findings

### F1 (P1) Reset stays armed after closing Settings: one later tap wipes all progress
Repro: Settings > tap "Reset progress" once (label becomes "press again") > tap outside to close > play on >
reopen Settings: label still says "press again"; a single tap resets coins/level/outfits to zero.
Seen: hi, coins 999 -> 0 with one tap after reopen. Fix direction: disarm on panel close and after ~3 s.
Shot: `hi-640-resetarm.jpg`, `hi-640-afterreset.jpg` (reset itself correctly returns to FTUE in place).

### F2 (P1) HUD pills and buttons stay fully visible behind open panels
Repro: open Settings, Missions, Pajamas, gift or the win card. Level/Stars/Coins pills, goal line and
Pajamas/Missions/Settings buttons stay at full opacity above the dim (CLAUDE.md "open panel sits on a clean dim").
Shot: `en360x780-05-settings.jpg`, `en360x780-07-win1.jpg`.

### F3 (P1) Game keeps running under an open panel
Repro: open Settings and keep playing with keys (the bot ran level 1 to win with Settings open). Lava keeps rising while
a kid reads a panel; the run can be lost behind a modal. Shot: `en360x780-06-play.jpg` (Settings open mid-level).

### F4 (P1) Outfit names not localized
Repro: `?lang=ar` (also hi) > Pajamas: "Blue Bear", "Pink Bunny", "Mint Frog", "Star Cat", "Dream Dino" stay English
while price/labels are translated. Shot: `ar-640-ward.jpg`.

### F5 (P1) FTUE has no spotlight dim
Repro: fresh save. Step "Drag here to move" shows a pill + hand + soft glow only; the screen is not dimmed around a
cutout (CLAUDE.md "FTUE is mandatory": dim except soft cutout). Shot: `en360x780-01-start.jpg`, `hi-640-start.jpg`.
Steps do advance only on real actions (empty tap: no change; drag -> 1; jump -> 2; star -> 3) and Skip works (-> 4).

### F6 (P1) Goal line low contrast
"Jump to the trophy!" is muted red text on a red pill over red lava; hard to read for a 6-year-old at arm's length.
Run `tools/ui-lint.js` contrast to confirm. Shot: `en360x780-01-start.jpg`.

### F7 (P2) Share is only a button on the win card
No Share sheet with a card preview at peak moments (new best, level clear) per CLAUDE.md "Share is assertive and
dismissible". Shot: `en360x780-07-win1.jpg`.

### F8 (P2) Levels 1-3 are very short and the win card hides an empty dark scene
Honest bot clears L1/L2/L3 in 8.7 / 7.5 / 8.3 s. Pacing rule wants a new hook every 30 s for 10 min; three
near-identical 8 s levels risk repetition. Upper half behind win card is a flat dark band. Shot: `en360x780-07-win1..3.jpg`.

### F9 (P2) Daily gift checked only at boot and on Next
First session: FTUE finished mid-level, gift not offered until the next level loads. Acceptable, note only.

## Passed
- Tap outside closes Pajamas, Missions, Settings; outside tap did not jump the hero.
- Long press (1.3 s) on Settings opens it once; long press JUMP acts once.
- Stuck finger on stick + second finger on JUMP: jump fires. Reuse mode (same id, no lift): jump fires.
- 10 taps/s JUMP burst: hero kept hopping each landing, no freeze or dropped input visible.
- Stuck hint appears at ~6.5 s idle ("Tap JUMP to hop!").
- ar/hi at 360x640: no clipped glyphs in shots; RTL keeps layout.

## NOT ASSESSED
- Save/reload: `?local` stub does not persist (ftue 0 after reload) -> test on Astrocade draft.
- Lava Rush (needs best>=6; not reached in timebox), lava death fail card, real-device FPS, audio.
