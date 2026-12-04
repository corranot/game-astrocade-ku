# HoloPop Card Shop Studio: guidance gaps

Draft 01M8YKS6G01HW5R1F79ES8VZF7, code PR 602 @ c5a2976. Gate: FAIL (stuckHint).

1. **P0: Skip on step 1 leaves the player with no help.** After Skip the goal says "Swipe across the pack to rip it"
   but the gesture hand is gone and nothing animates for 12+ s (`guidance-2-idle-nohint.jpg`) `[SEEN: gate]`.
   `skipTut()` marks every step done and `updateNudge()` only runs in shop mode, so the pack screen has no guidance at
   all `[CODE game.js skipTut/updateNudge]`. Fix: after a skip, keep showing the gesture hand for the current verb
   until the player has done it once; the skip skips the dim, not the help.
2. **P1: No stuck detector in any mode.** The gold "nudge" glow on the next control is permanent (good, G1.3) but
   nothing reacts to a player who stops: add L1 (6-10 s: goal pill pops, nudged control pulses harder), L2 (+6-10 s:
   hand demonstrates the gesture on that control, 1-3 word label), L3 (+10-15 s: soft spotlight + one sentence) in
   pack, shop, polish, stand and duel modes; it clears on the next touch. Name the elements `hint|hand|guide` so the
   gate sees them `[CODE]`.
3. **P1: A lost duel gives no reason or fix.** The loss sheet shows "Good try!" and rewards, then closes `[CODE
   afterClash, cl_lose]`. Add one line on why and how ("Their Fire beat your Leaf lane: polish a Water card") and a
   Rematch button beside Close; after 2 losses in a row offer an easier rival.
4. **P2: No daily return gift.** No `daily` system in code `[CODE]`; the 7-day VIP week and the overnight Prism Box are
   the return reasons. Show "Tomorrow: ..." on the close of every session-end/result sheet (G5.4) and a daily free pack.
5. **P2: Next unlock tease.** The level star bar is on the HUD; add the name of the next unlocked series beside it
   ("Shop Lv 3: Ocean series") so the near goal is concrete (G5.2) `[INFERRED]`.
6. **NOT ASSESSED: the pack art did not render in the cloud's software GL** (blank pack in the gate shots). Most likely
   a software-GL limit; the red team checks it on the real draft.

## Fixes (recheck thread, 4 Dec 2026)

guidance-check: **PASS** on the empty-save Skip path (plan `tools/gates/guidance-plans/holopop-card-shop.json`,
`save: null`, fail hook = forced duel loss); the mid-game shop path also PASSes and escalates (goal pop -> hand ->
spotlight). Code: branch `claude/project-thread-m0ysxu`.

1. **P0 fixed: help survives Skip.** Skip resets the "move done" flag (the Skip press is not the move), so the
   animated swipe hand is on the pack 1.2 s after Skip; a player still idle gets the spotlight and one sentence at 12 s.
2. **P1 fixed: stuck detector in every mode** (`updateStuck`, `helpTarget`, `cfg.help`): 6 s idle pops the goal line
   and pulses the nudged control, 12 s an animated hand doing the move on the target (pack swipe, card tap, Collect,
   polish rub, duel card/Go, shop next control), 22 s a soft spotlight plus one sentence. Quiet on the title, tutorial,
   open sheets, beats and inspect; any press clears it. Elements are `hint-pop`, `hint-nudge`, `hint-finger`,
   `hint-spot`, `hint-tip`.
3. **P1 fixed: a lost duel names the fix.** The loss sheet leads with "Your Fire lane lost: put a Fire card there for
   +2 power." (or "play your strongest cards first" when no element lane lost) and one **Try again** per rival, which
   reopens the duel (once per visitor, so it is no coin farm). The line wraps at 360 px.
4. P2 (daily gift, next-unlock tease): not in this round; open for the next HoloPop round.
