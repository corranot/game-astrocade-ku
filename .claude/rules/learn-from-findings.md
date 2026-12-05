# Learn From Every Finding (MANDATORY — ALWAYS LOADED)

Owner rule (Larisha, 4 Dec 2026, 03:26 WIB): "kamu harus selalu belajar dari semua temuan supaya gak terulang lagi
kedepannya" (always learn from every finding so it never happens again). `[STUDIO RULE]`, not an Astrocade backend gate.

## The loop, every finding, the same round

A finding is any defect caught by the coordinator's visual review, a red team, a touch audit, a gate, CI, a live check
or Larisha herself. For each one, before the round is called done:

1. **Fix it** in the game where it was found.
2. **Lesson**: a numbered entry in `docs/lessons-log.md` (what broke, root cause, what worked, the rule).
3. **Make it un-repeatable**, the strongest that applies:
   - (a) **Automated check** when a machine can see it: add it to `tools/findings-check.js` (in-game DOM/scene/state
     checks, runs in `tools/feel-gates.js all`), `tools/ui-lint.js` (text, layout, contrast, 8 languages) or the
     owning feel gate. A new check ships with a fixture case in its self-test (`node tools/findings-check.js
     --self-test`, `node tools/ui-lint.js --self-test`).
   - (b) Otherwise a line in `docs/red-team-checklist.md` (the pre-ready manual pass every game thread runs), with the
     lesson number.
   - Owner complaints also get a line in `docs/owner-complaints-checklist.md`.
4. **Spread it**: project memory "Lessons" gets the one-line form; the coordinator names the relevant lessons in every
   thread brief.

## Close-out: one game finished, then the next

One game is worked at a time (`.claude/rules/thread-efficiency.md` 9). When it is finished, before the next game
starts: every finding of that game has its lesson and guard per the loop above, a drop-in lesson
(`docs/lessons/YYYY-MM-DD-<game>-closeout.md`) lists what to repeat and what to avoid on the next game, and the next
game's brief cites it.

## Shared gates stay consistent

- Never loosen an existing gate to make a game pass. A game that legitimately differs (an ice game that glides) sets a
  documented plan value (`tools/gates/plans/<game>.json`, for example `coastMs`) with the reason in `notes`.
- A change to a shared gate (`tools/gates/`, `tools/*-check.js`, `tools/ui-lint.js`) is re-run on the games already
  using it (at least Sunset Carnival, Kitty Winter Skate, Reel & Hatch) with before/after results in the PR, so no
  thread's results contradict another's.
- Every gate result names the commit and time it ran on; a result from an older commit or a build that did not boot is
  void (lessons 213, 214, 217).

## Done means

A finding is closed only when the fix, the lesson entry and the check (a, or b with the reason a is not automatable)
are all merged. A report that says "fixed" without the check is incomplete.

## One game at a time, lessons carried forward (Larisha, 4 Dec 2026)

Her words: "kalo kerja jangan paralel, fokus 1 game dulu sampe tuntas, ambil pelajarannya, baru lanjut ke game
selanjutnya dengan knowledge terbaru" (20:57 WIB). One game is worked to done (ready to publish: red team, every gate,
perf on her phone) before the next starts. At the end the game's thread writes its lessons below (root cause, new
check, brief-template change), and the next game's brief starts from them.

### Dish Stack Frenzy (4 Dec 2026, order: Dish, then Kitty)
- **Root cause, ghost touch:** tap handlers deduped by time (450 ms `lastTap`) and per button. The lost-lift shim clicks
  at 450 ms; a long press then fired again on the late lift, and a buy row re-rendered under the finger got a fresh
  handler that the per-button flag never saw (two levels bought, Sound toggled back). A finger held across an app pause
  kept its gesture and swiped after resume.
- **Fix pattern:** one action per press (a global press counter bumped on capture `pointerdown`/`keydown`, registered
  after the shim; a tap handler fires only once per counter value); clear any followed pointer on `blur`,
  `visibilitychange` and `pagehide`.
- **New checks:** `tools/ghost-check.js` (in `feel-gates.js all`; long press vs tap on every DOM button and one panel
  level deep; self-test fixture `tools/fixtures/ghost/`) and the game's own `tests/ghost-steps.js` for two fingers and
  pause mid-swipe. The audit's long presses must be >= 1.2 s: at 0.9 s the late lift lands inside the old 450 ms
  window and hides the bug.
- **Template change:** `.claude/rules/aaa-expert-brief.md` CONTEXT names the previous game's lessons from this section;
  QUALITY BAR Feel includes "a long press does what a tap does".
- **Close-out file:** `docs/lessons/2026-12-05-dish-closeout.md` (repeat/avoid list for the next game, Sunset).
- **Perf on a noisy host:** the potato gate read the reference at 10-11 ms (healthy 8) twice; per
  `.claude/rules/thread-efficiency.md` 8 the call goes to her phone instead of a third run.

