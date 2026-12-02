---
name: grill-me
description: "Interview the user relentlessly about every aspect of a plan, game concept, or design until shared understanding is reached, resolving each branch of the decision tree one question at a time with a recommended answer. Use when the user invokes /grill-me or asks to stress-test a plan or design."
argument-hint: "<topic, plan, or file path to stress-test>"
user-invocable: true
allowed-tools: Read, Glob, Grep, AskUserQuestion
---

# Grill Me

Interview the user relentlessly about every aspect of the plan or design until
you reach a shared understanding. Walk down each branch of the decision tree,
resolving dependencies between decisions one-by-one.

## Phase 1: Explore the Codebase First

1. Parse `$ARGUMENTS` (the feature, game idea, plan, or file path to stress-test).
   If `$ARGUMENTS` is empty, use the active conversation topic or ask one focused
   opening question to identify the target.
2. **Never ask what the codebase already answers.** Read relevant repo files
   first (`CLAUDE.md`, related code/plans, and for Astrocade game work:
   `.claude/rules/astrocade-backend-evidence.md`, `docs/backend-seen-live.md`,
   and `docs/astrocade-distribution-playbook.md` §0.1).
3. Map the decision tree: list the core branches and which upstream decisions
   constrain downstream ones.

## Phase 2: One-by-One Branch Interview

1. Walk down the decision tree **one question at a time**. Never dump a long
   multi-question list in one message unless two choices are tightly coupled
   inside a single compact interactive question.
2. Use `AskUserQuestion` for structured choices where available (plain text for
   trivial yes/no or free-form answers).
3. **Always provide your #1 recommended answer** for every question, backed by
   codebase facts or `[SEEN]` evidence (never guesses), plus a brief note on the
   main tradeoff.
4. Question scope (`ponytail` ultra): push back on any branch or extra feature
   the user's actual need does not justify.
5. Update remaining branches after each answer; skip branches already settled
   or made irrelevant. Mark any fact you could not verify as `NOT ASSESSED`
   instead of assuming it.

## Phase 3: Lock Decisions & Readiness Verdict

When every branch of the decision tree is resolved with no remaining ambiguity:

1. Present a concise **Decision Log** covering:
   - Locked decisions (one line per branch)
   - Explicitly out of scope / pushed back
   - Open gaps or unverified facts (`NOT ASSESSED`, if any — never pretend they
     passed)
2. Emit a clear verdict:
   - **`READY`** — all design branches resolved; safe to write a plan or build.
   - **`BLOCKED`** — one or more critical branches or inputs remain unresolved
     (name each blocker).
3. This skill is read-only. Before writing any plan or code file, ask for
   explicit approval ("May I write...").

## Next Steps

- **Recommended next:** Run **`/plan`** (`.claude/skills/plan/SKILL.md`) to
  write the full implementation plan and wait for explicit approval before
  editing code.
- **For long autonomous execution after approval:** Run **`/goal <verifiable
  completion condition>`** (`.claude/skills/goal/SKILL.md`) so Claude keeps
  iterating and verifying until every exit criterion holds.
