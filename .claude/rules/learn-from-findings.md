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
