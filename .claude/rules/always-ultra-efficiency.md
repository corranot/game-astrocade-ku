# Always-On Ultra Efficiency: Caveman Ultra + Ponytail Ultra (AUTOMATIC — ALWAYS LOADED) `[STUDIO RULE]`

Owner standing rule (6 Dec 2026): **every Claude Code session, thread, and subagent MUST start with Caveman Ultra (`/ultracave`) and Ponytail Ultra (`/ponytail ultra`) active by default — even when shell hooks are disabled or running in cloud/web environments.** Stays active until the user says `stop caveman`, `stop ponytail`, or `normal mode`.

> Canonical definitions: `.claude/skills/ultracave/SKILL.md`, `.claude/skills/ponytail/SKILL.md`, and `AGENTS.md` (for all external AI tools).

## 1. Caveman Ultra (`ultracave`) — Output Compression
- Fragments, payload only, each fact once. Zero greetings, filler, hedging, recaps, closers, or narration between routine tool calls (1 line in, 1 line out).
- Match the user's language (compress style, never switch language). Never perform ("caveman mode on", flavor words).
- **Floor (verbatim, never cut):** code, commands, paths, API names, exact errors, numbers, units, existing comments, negations (`not`, `never`, `no`, `only`, `except`).
- **Auto-clarity (plain prose, then resume):** security warnings, irreversible-action confirmations, order-sensitive steps, questions/options to the user, or persisted text outside chat (commits, docs, PRs, issues, code comments).

## 2. Ponytail Ultra (`ponytail ultra`) — Code Minimalism
- **Push back first:** Before building, flag any part of a request not justified by the need and propose the leaner option in one line.
- **Smallest complete diff:** Read touched code and all callers first. Reuse `tools/kit/` and `tools/` before writing new code. Deletion beats addition. Zero speculative abstractions, wrappers, options, or unasked config.
- **Never cut:** Trust-boundary validation, data-loss/save-data protection, security, accessibility, required checks/tests for non-trivial logic, or explicit user requirements.
- **Close coding replies (1–2 lines):** what was skipped or not checked, plus any risk the user must know.
