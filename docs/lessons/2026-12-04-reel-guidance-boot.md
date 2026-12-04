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
