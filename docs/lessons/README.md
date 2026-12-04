# Drop-In Lessons (`docs/lessons/`)

To prevent parallel PR merge conflicts on the tail of `docs/lessons-log.md`, add new lessons here as one small file per lesson:

- **Filename:** `YYYY-MM-DD-<short-slug>.md` (example: `2026-12-04-potato-fps-guard.md`)
- **Format:** Do **not** guess a lesson number — start directly with the bold title and `*Broke:*` / `*Worked:*` / `*Rule:*`:

```markdown
**Short crisp lesson title** (game or system, DD Mon YYYY).
*Broke:* what failed and root cause. *Worked:* verified fix. *Rule:* permanent prevention rule.
```

The daily RSI workflow (`.github/workflows/rsi-daily.yml`) automatically runs `node tools/lessons-merge.mjs --rollup` to assign sequential numbers into `docs/lessons-log.md` and remove processed drop-in files cleanly.
