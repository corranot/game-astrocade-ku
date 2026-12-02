---
name: goal
description: "Run an autonomous, thorough execution and self-audit loop until every measurable completion criterion is proven by real verification output. Use when the user invokes /goal for long or multi-step tasks."
argument-hint: "<verifiable completion goal or task>"
user-invocable: true
allowed-tools: Read, Glob, Grep, Write, Edit, Bash, Agent, AskUserQuestion
---

# Goal

Execute a multi-step or long-running task autonomously with extra thoroughness.
Do **not** stop early with a progress summary while work or verification items
remain open — keep iterating, fixing, and auditing until the goal is completely
fulfilled and verified, or an unrecoverable external blocker is proven.

## Phase 1: Lock Measurable Exit Criteria (`DONE-WHEN`)

1. Parse `$ARGUMENTS` (the target outcome). Convert it into an explicit list of
   measurable `DONE-WHEN` criteria (for example: files delivered, unit tests
   exit `0`, `ci-checks.sh` passes, bundle/touch/visual audits pass, PR opened).
2. If `/grill-me` or `/plan` was also requested in the same turn, honor them in
   order first (grill unresolved branches, then get explicit approval before
   writing code — ask "May I write..." before crossing any approval gate or
   irreversible action).
3. Record the active goal, `DONE-WHEN` checklist, and current step in
   `production/session-state/active.md` so progress survives context compaction
   or thread handoffs.

## Phase 2: Autonomous Execution Loop

1. Work through the tasks sequentially (or in parallel for independent checks)
   without waiting for user nudges between steps.
2. Fix root causes immediately when tests, linters, or audits fail; never paper
   over failures or silently skip a check.
3. Update `production/session-state/active.md` after each milestone with exact
   command results and open items.
4. Respect all standing project guardrails (`CLAUDE.md`, `ASTROCADE.md`,
   `.claude/rules/astrocade-backend-evidence.md`): never bypass CI/rulesets,
   never set thumbnails, never publish without explicit owner permission.

## Phase 3: Independent Self-Audit Gate

Before stopping, audit every `DONE-WHEN` item from scratch:

1. Re-run the relevant automated tests, linters, and build/bundle checks on the
   final state (not stale output from an earlier edit).
2. Verify every required file, diff, artifact, or PR state directly.
3. If any fixable item fails or was missed, loop back to Phase 2 and resolve it.
4. Any check that could not run (for example, an external service outage) must
   be explicitly marked **`NOT ASSESSED`** with the exact reason — never report
   it as passed.

## Phase 4: Completion Verdict

Stop only when one of these four states is proven:

- **`COMPLETE`** — every `DONE-WHEN` criterion is verified with real evidence.
  Include `<!-- GOAL_COMPLETE -->` at the end of the final response.
- **`BLOCKED`** — an external dependency, missing permission, or unrecoverable
  error prevents completion. Report the exact blocker, evidence, and what is
  already complete.
- **`NOT ASSESSED`** — required verification could not execute; state what ran
  and what could not be checked.
- **`CANCELLED`** — the user explicitly asked to stop or cancel the goal.
  Include `<!-- GOAL_CANCELLED -->`.

## Next Steps

- **Before starting an ambiguous `/goal`:** Run `/grill-me` and `/plan` first
  so the autonomous loop builds the exact right thing.
- **After `COMPLETE`:** Hand off the PR link, verification proof, and any
  skipped items or residual risks to the user or project coordinator.
