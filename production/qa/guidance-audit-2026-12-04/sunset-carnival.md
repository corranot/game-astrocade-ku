# Sunset Carnival: guidance gaps

Draft 01M8Z28470D7G51WQ8BNW99V8S, code main @ 906b061. Gate: FAIL (stuckHint). Strong base: goal pill with progress
("Clear Midway 0/10"), an edge arrow toward the goal, a Hint button `[SEEN: gate shot]`.

1. **P0: Nothing helps a player who stops.** 12 s idle in first person after the tutorial: no hint, no pulse, the
   Hint button waits to be found `[SEEN: gate, guidance-2-idle-nohint.jpg]`. `hud.hint()` only fires on events and
   fades after 4.2 s `[CODE hud.js]`. First-person 3D is the easiest place to get lost. Add L1 (6-10 s: goal pill pops,
   edge arrow and Hint button pulse), L2 (+6-10 s: animated thumb drag on screen toward the goal with "Walk here"),
   L3 (+10-15 s: spotlight on the target and the Hint text shown automatically); clear on the next move.
2. **P1: Long chores need mid-task rewards.** Honest wash ~51 s and paint ~40 s per ride (red-team fix, 3 Dec,
   PR 583). Inside each chore give a reward beat at 25/50/75% (coins pop, reveal sting, "Halfway!") so nothing runs
   longer than ~20 s without a reward (G5.1, G4.2) `[INFERRED]`.
3. **P2: Out of cash in Shop/Decor.** When an item is too dear, say how to earn ("Guests pay more on lit rides: power
   the Ferris wheel") instead of only a disabled price `[INFERRED]`; check in the red team.
4. **P2: Session-end tease.** Vault, streak and daily exist in code; confirm the pause/leave moment shows the next
   unlock and tomorrow's vault (G5.4) in the red team.
