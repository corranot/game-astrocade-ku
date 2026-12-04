# Reel & Hatch: stuck helper, fail fix card, boot order (4 Dec 2026)

- What broke: the guidance gate read FAIL on Reel; the game had an always-on hint but no stuck detector, and the
  lost-egg card ("EGG LOST! Into the sea!") gave no fix and no retry. The gate had no guidance plan for Reel, so its
  goal check also missed the coach bubble and mission pill.
- Fix: `#stall` helper (8 s idle pulses the current goal, 18 s grows with a bobbing hand, any touch/key/move clears
  it); the lost-egg card says "Train Speed on the treadmill, then run home" with a TRY AGAIN button; plan
  `tools/gates/guidance-plans/reel-and-hatch.json` (goal selector, real fail via `window.__rhFail`). Gate 7/7 PASS.
- Boot: the harness fetched three.js twice (game.js imported the CDN URL, the page preload was rewritten); the entry
  now imports the URL the page preloads. Ghost fishers, creature/monster/card shader warm-up and hotbar art moved
  after the title. Potato title-ready 10.9 s -> 9.1 s; TTI <= 5 s is still FAIL.
- [SEEN 2026-12-04, draft play page]: Astrocade runs the game in a sandboxed `srcdoc` iframe (no same-origin) with
  game.js inlined as one classic script; the other uploaded js files are not served, so a lazy chunk or a separate
  title chunk cannot download ahead of game.js.
- Rule: every game with a fail state names it in its guidance plan (`fail` expression through the real code path),
  and a game without a guidance plan is NOT ASSESSED, never trusted as PASS or FAIL.

## r7 follow-up (same day)

- Reuse-mode "HOP OFF 2.8 s" flake: instrumented 3 runs (bAct pointerdown -> shim click at +450 ms -> promptTick ->
  treadOff) all acted in 700-760 ms. The failing run exceeded the audit's 2 s wall budget because the main thread
  stalled on a 1.6x slow host (the shim's 450 ms timer cannot fire during a long task); no input was lost.
- HUD cover 23-26% when standing still: the new stuck helper added a second card with the same words as the hint card,
  and the Lucky pill showed on the pier while standing. Fix: the stuck helper pulses the existing hint card when it
  already names the goal; Lucky hides while standing still. Rule: a new overlay that repeats on-screen text reuses
  that element instead of adding another; re-run the HUD cover check after any new HUD element.
- Correction after more runs: the Hop off miss also hit held mode, and its diagnostic showed `cut: true, hit: cv`. A
  short action beat had started between the audit's "no beat" check and its tap, so the press landed on the canvas
  under the hidden HUD and was lost. That is a real game defect (beats must never block input). Fix: during an action
  beat, a press on the action button's spot still triggers the action. Red-team line "Beats never eat a tap".

## r7 addendum: messages stacked at the tutorial's end

- What broke: one reuse touch run read the resting HUD at 23% (max 22%). The resting HUD sits near 21%, and the Tide
  Vault toast fired on the very frame the tutorial ended, on top of the tutorial's own cards.
- Fix: the vault starts silently and is named 20 s later, once no card, beat or panel is open (one message at a time).
- Guard: red-team line "One message at the tutorial's end".
