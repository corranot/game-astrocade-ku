**The FTUE gate never got its own pattern, so it graded the whole HUD** (Reel & Hatch, 4 Dec 2026).
*Broke:* Reel's FTUE gate passed 1 run in 3. `tools/ftue-check.js` called its in-page finder with two arguments,
but the gate helper `A.ev(fn, a)` passes one, so the layer regex was `undefined`, matched every element, and the
"tutorial layer" became the Skip button's parent: the whole stage, with a live "19s" timer in its text. On top of
that, an opening cinematic card hid the Skip for a few seconds after the first action, which the gate read as
"tutorial finished", so the reload that showed the tutorial again counted as a repeat. *Root cause:* the gate, not
the game. *Fix:* the finder takes `[sel, re]`; a tutorial hidden for a moment is polled for 8 s before it counts as
gone, and a reloaded save is watched for 8 s for a late tutorial. Reel now groups its spotlight, Skip, hand and
bubble in one `#ftue` layer, and the fixed gate then found a real defect: the first step's bubble was one word
("Run!"), now the translated sentence "Go to the pier!" (fits in 10 languages). Re-run old vs fixed on Sunset, Kitty, Paws, NEKO, Dish (same PASS, same step text) and
HoloPop, whose layer `#T` has a neutral id: its plan now names it (`"ftue": "#T"`) and a Skip inside a plan-named
layer anchors to it (PASS). *Guard:* `node tools/ftue-check.js
--self-test` (fixtures `tools/fixtures/ftue-good`, `ftue-bad`): the good page has a live HUD timer, a Skip in a
plain wrapper and a 4 s cinematic hide; the old gate FAILs it, the fixed one PASSes it and FAILs the page that
never saves. *Rule:* an in-page function passed to a gate helper takes one argument; a self-test fixture must
fail the old code before the fix counts.
