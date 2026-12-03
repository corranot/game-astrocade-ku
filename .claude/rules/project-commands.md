# Project Slash Commands (`/grill-me`, `/plan`, `/goal`)

Every Claude Code session, cloud thread, and Project coordinator thread in this
repository supports three workflow commands — individually or combined in one
message (for example, `/plan /grill-me /goal <task>`):

1. **`/grill-me`** (`.claude/skills/grill-me/SKILL.md`):
   - Explore the codebase and `[SEEN]` evidence first — never ask what the repo
     already answers.
   - Interview the owner **one question at a time** down each branch of the
     decision tree until shared understanding is reached.
   - Always lead every question with your **#1 recommended answer** backed by
     codebase/evidence facts.
   - Read-only; finish with a Decision Log and `READY` or `BLOCKED` verdict.

2. **`/plan`** (`.claude/skills/plan/SKILL.md`):
   - Research thoroughly and produce a detailed implementation plan (Goal,
     User Review Required, Proposed Changes `[NEW]`/`[MODIFY]`/`[DELETE]`,
     Verification Plan, plus all 11 mandatory `CLAUDE.md` sections for new
     games).
   - **Stop and wait for explicit owner approval** before editing source files
     or running modifying commands.
   - After approval, execute, verify with real command/visual proof, and finish
     with a concise Walkthrough.

3. **`/goal`** (`.claude/skills/goal/SKILL.md`):
   - Lock measurable `DONE-WHEN` exit criteria and checkpoint to
     `production/session-state/active.md`.
   - Execute autonomously without stopping early on progress summaries.
   - Run a final self-audit verifying every exit criterion with real evidence
     (mark anything unrun as `NOT ASSESSED`, never as pass).
   - Stop only on `COMPLETE` (`<!-- GOAL_COMPLETE -->`), verified external
     `BLOCKED`, or user `CANCELLED` (`<!-- GOAL_CANCELLED -->`).

## Combination Order

When multiple commands appear in the same request, always run them in order:
1. **`/grill-me`** — resolve every design decision first.
2. **`/plan`** — write the full plan and get explicit owner approval before
   coding.
3. **`/goal`** — once approved (or immediately if `/plan` was not requested),
   execute and audit thoroughly until every `DONE-WHEN` criterion is proven.
