---
name: plan
description: "Research thoroughly and write a detailed, verifiable implementation plan for explicit user approval before editing code. Use when the user invokes /plan or asks for a step-by-step plan before building."
argument-hint: "<task, feature, or game to plan>"
user-invocable: true
allowed-tools: Read, Glob, Grep, AskUserQuestion, Write
---

# Plan

Think and plan carefully before changing code. Research the codebase first, align
with the user on goals and tradeoffs, present a detailed implementation plan,
and wait for explicit approval before editing source files or running modifying
commands.

## Phase 1: Research & Align

1. Parse `$ARGUMENTS` (the task, feature, bug, or new game to plan). If empty,
   use the active conversation topic or ask one focused question.
2. Thoroughly explore the relevant files, architecture, tests, and standing
   rules (`CLAUDE.md`, `ASTROCADE.md`, `.claude/rules/astrocade-backend-evidence.md`,
   `docs/backend-seen-live.md`, `docs/astrocade-distribution-playbook.md` §0.1).
3. If `/grill-me` was also requested, complete `/grill-me` first so every major
   design branch is resolved before drafting the plan.
4. Question scope (`ponytail` ultra): push back on parts the actual need does
   not justify, and always lead with your #1 recommendation backed by evidence.
   Mark any fact you could not verify as `NOT ASSESSED`.

## Phase 2: Write Implementation Plan & Wait for Approval

Present a clear, concrete plan before making any code edits. Ask for explicit
approval ("May I write..." / "Approve this plan to proceed?") before modifying
source files or creating plan files on disk.

Include only the sections relevant to the task:
- **Goal Description:** problem, context, and exact outcome.
- **User Review Required:** breaking changes, risky tradeoffs, or decisions.
- **Proposed Changes:** grouped by component, marking `[NEW]`, `[MODIFY]`, or
  `[DELETE]` files with key interfaces, configs, or diffs.
- **Verification Plan:** exact automated commands and manual/visual checks.
- **New Astrocade games:** must cover all 11 mandatory `CLAUDE.md` "Plan Before
  Building" items and tag every backend gate with `[SEEN]` + source.

**Hard gate:** Do **not** edit source code or run modifying commands until the
user gives an explicit yes. An unanswered plan is `BLOCKED`, never approval.

## Phase 3: Execute, Verify & Walkthrough

Only after explicit approval:

1. Implement the smallest complete change that fulfills the approved plan.
2. Run every check in the Verification Plan and inspect real outputs. Any check
   that could not run must be reported as `NOT ASSESSED` with the reason, never
   as a pass.
3. Summarize the completed work in a concise Walkthrough (changes made, checks
   run, exact results, remaining risks or skipped items).
4. Emit a clear verdict: **`COMPLETE`** (approved plan executed and verified),
   **`READY`** (plan written and awaiting user approval), **`BLOCKED`**
   (missing approval or external blocker), or **`NOT ASSESSED`** (verification
   incomplete).

## Next Steps

- **Before `/plan` on fuzzy ideas:** Run `/grill-me` to lock every design branch
  one question at a time.
- **After plan approval on multi-step or long tasks:** Run `/goal <verifiable
  exit criteria>` to execute autonomously until every check passes.
