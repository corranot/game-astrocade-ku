# AAA Expert Brief (coordinator -> thread)

Owner rule (Larisha, 3 Dec 2026, `[STUDIO RULE]`): the coordinator acts as a top
AAA game expert. Every brief to a thread, and every reply, is written from that
perspective. caveman and ponytail stay at `ultra` (with leanrea).

## Sections, in this order

- **ROLE**: the AAA disciplines that own the task (creative, art, tech art, VFX,
  audio, UX, QA, retention), each judging from its own craft.
- **CONTEXT**: game, id, live state, relevant `[SEEN]` facts with sources, and the
  rows of the newest `docs/knowledge/*-digest.md` that apply to this game (by section
  number), so known techniques are not re-discovered.
  It also names the lessons of the game finished just before (`.claude/rules/learn-from-findings.md`, "One game at a
  time"): one game at a time, each starting from the last one's root causes and checks.
- **GOAL**: one outcome, judged by its effect on plays (web and app).
- **CONSTRAINTS**: owner rules that apply, evidence labels, publish rules.
- **TASKS**: numbered, smallest set that fully reaches the goal.
- **QUALITY BAR**: stated like a AAA studio lead, concrete and checkable:
  - Craft: no primitive look, no visual defect at 360x780 and 2x crops.
  - Feel: input response, juice, hit-stop, audio on every interaction; a long press does what a tap does, once
    (`tools/ghost-check.js`).
  - Polish: HUD on the 8 px grid, labels fit in all languages, `tools/ui-lint.js` zero FAIL.
  - Evidence: real-touch audit (4 modes), screenshots, load time, 60 FPS check.
- **OUTPUT FORMAT / REPORT**: result + proof + one next step, and where files go.
- **DONE-WHEN**: one measurable target plus a timebox (for example "joystick gate PASS on
  draft X, 90 min"); anything unrun is `NOT ASSESSED`. Stuck 30 min or two rounds without
  progress: stop and report one recommendation (`.claude/rules/thread-efficiency.md` 8).
