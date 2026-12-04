# Dish Stack Frenzy: guidance gaps

Draft 01M8YMG4HSREN8YFCJ19QZKXT9, code PR 602 @ c5a2976. Gate: FAIL (failSolution). Strong base: idle hand at 4.1 s,
animated, 1.5% of the screen, taps pass, goal line stays, gone after the tapped move `[SEEN: gate]`.

1. **P1: Out-of-trips screen gives no fix.** The wrap card says "Rack 60% cleared!", coins, week score, Next Load and
   Share; the only extra line is "Tap Next Load" `[SEEN: gate, guidance-5-fail.jpg]`. The Extra Trips upgrade button
   shows only when it is already affordable `[CODE renderWrap]`. Add one line naming the fix ("Bigger stacks save
   trips: stack 4+ before you shelf") and always show the trips upgrade with its cost/progress, plus the near miss
   ("8 dishes left").
2. **P1: The idle hand never escalates.** Same small "Tap" hand at 4 s and at 16 s (`escalates: false`) `[SEEN: gate]`.
   Add L3: after ~15 s idle or 3 spills in a row, a soft spotlight on the best dish/stack with one sentence ("Match 3
   of a kind, then swipe up").
3. **P2: No welcome back.** No returning-player greeting in code (`welcome` 0 hits) `[CODE]`: on load with a save,
   show what waits (vault ready, streak day, weekly rank) in one toast.
4. **P2: Hand only in the play phase after the tutorial.** Menus (Upgrades, Sets) have no first-time spotlight per
   system (G1.4) `[CODE guide()]` `[INFERRED]`.

## Fixes (recheck thread, 4 Dec 2026)

guidance-check: **PASS**, escalates (hand at 4 s -> spotlight ring + tip at 15 s). Fail hook unchanged
(`window.__game.afterEnd("wrap")`). Code: branch `claude/project-thread-m0ysxu`.

1. **P1 fixed: the out-of-trips card gives the fix.** It shows the near miss ("11 dishes left: so close!"), one how-to
   line ("Bigger stacks save trips: stack 4+ of a kind, then shelf.") and always the **Extra Trips** upgrade with its
   cost; when it is not affordable it is shown dimmed with how to earn it ("Need 100 more coins: clear loads and daily
   tasks.") and a tap explains instead of buying. 7 languages.
2. **P1 fixed: the idle hand escalates.** After 15 s idle a soft spotlight ring dims the kitchen around the dish to tap
   (or the stack to shelf) with one sentence; the tip is clamped inside the screen; any press clears it. Elements are
   `guide-spot`, `guide-ring`, `guide-tip`.
3. P2 (welcome back, per-system first-time spotlight): not in this round.
