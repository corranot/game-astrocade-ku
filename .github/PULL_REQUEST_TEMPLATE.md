## Summary

Brief description of what this PR does.

## Type of Change

- [ ] New agent
- [ ] New skill
- [ ] New hook or rule
- [ ] Bug fix
- [ ] Documentation improvement
- [ ] Other:

## Changes

-
-
-

## Checklist

- [ ] **Astrocade Backend Evidence (`SEEN` only — no assumptions):** Every Astrocade platform/algorithm requirement, viral gate, or recommendation cited in this PR comes strictly from `docs/backend-seen-live.md` + `docs/astrocade-distribution-playbook.md` §0.1 (`[SEEN]` + source) or a newly saved live capture under `production/market/`, and follows `.claude/rules/astrocade-backend-evidence.md` (separating `[SEEN]`, `[STUDIO RULE]`, `[DESIGN CHOICE]`, `[INFERRED]`, and `[UNKNOWN]`)
- [ ] **AAA Craft Kit & UI Quality (`.claude/rules/aaa-craft-kit.md`):** Shared `tools/kit/` copies stay byte-identical and UI changes pass `node tools/ui-lint.mjs <game>` with zero clipped/overlapping/low-contrast defects
- [ ] `bash tools/ci-checks.sh` passes cleanly (including `tools/check-seen-gates.mjs`, `tools/check-aaa-craft.mjs`, and `tools/kit/kit.test.mjs`)
- [ ] I've tested this in a Claude Code session
- [ ] New agents include the Collaboration Protocol section
- [ ] New skills use the subdirectory format (`.claude/skills/<name>/SKILL.md`)
- [ ] Reference docs are updated (agent-roster, skills-reference, hooks-reference, rules-reference)
- [ ] Hooks use `grep -E` (POSIX) and fail gracefully without jq/python
- [ ] No hardcoded paths or platform-specific assumptions
