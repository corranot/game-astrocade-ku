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
