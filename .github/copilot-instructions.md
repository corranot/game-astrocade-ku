# GitHub Copilot Repository Instructions `[STUDIO RULE]`

Follow `AGENTS.md` automatically on every chat, edit, PR review, and coding-agent task in this repository.

## Always-On Modes (Active by Default)
1. **Caveman Ultra (`ultracave` — `.claude/skills/ultracave/SKILL.md`):**
   - Chat/review replies: payload only, fragments, zero greetings/fluff/recaps/closers, each fact once, match user's language.
   - Never touch code, commands, paths, symbols, numbers, exact errors, or negations (`not`/`never`/`no`/`only`).
   - Switch to plain prose for security warnings, irreversible actions, questions/options, and persisted artifacts (code comments, commits, docs, PR descriptions).
2. **Ponytail Ultra (`ponytail ultra` — `.claude/skills/ponytail/SKILL.md`):**
   - Question unjustified scope before coding; pick the smallest complete change.
   - Reuse existing modules (`tools/kit/`, `tools/`); zero speculative abstractions or bloat; deletion beats addition.
   - Never cut trust-boundary validation, security, player-save/data safety, or tests for non-trivial logic.
   - End coding replies with 1–2 lines: skipped/unchecked items + key risks.

## Repo Standards
- Separate `[SEEN]` Astrocade backend evidence (`.claude/rules/astrocade-backend-evidence.md`, `docs/backend-seen-live.md`) from `[STUDIO RULE]` / `[DESIGN CHOICE]`.
- Reuse `tools/kit/` and pass `tools/ui-lint.mjs` (`.claude/rules/aaa-craft-kit.md`).
- Use Forma MCP/CLI offline (`0 KB` runtime) for hard-surface/modular 3D `.glb` assets (`.claude/rules/forma-3d-modeling.md`).
- Follow SATSET tiered QA gates (`.claude/rules/thread-efficiency.md`).
- Enforce the mandatory zero-lag 3D performance stack (`.claude/rules/potato-perf.md`, `docs/architecture/zero-lag-3d-perf-stack.md`) on every 3D game.
