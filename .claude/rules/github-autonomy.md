# GitHub Autonomy, Zero-Conflict Sync & RSI Rule (MANDATORY — ALWAYS LOADED)

Owner standing rule (Larisha, 4 Dec 2026): **GitHub runs autonomously, conflict-free, always synced to `main`, and self-improving (`smarter, not harder`) without weakening CI or `Ruleset 28565636`.** `[STUDIO RULE]`.

## 1. Zero-Conflict Lessons (No Tail Bottlenecks)
- Parallel threads recording a new lesson MUST drop one small file in `docs/lessons/YYYY-MM-DD-<short-slug>.md` (see `docs/lessons/README.md`) instead of appending directly to `docs/lessons-log.md`.
- `.github/workflows/rsi-daily.yml` runs `node tools/lessons-merge.mjs --rollup` daily to assign sequential numbers into `docs/lessons-log.md` cleanly.
- If a legacy branch still conflicts on the tail of `docs/lessons-log.md` or `docs/knowledge/rsi-scoreboard.md`, `.github/workflows/pr-keeper.yml` automatically merges `origin/main` and resolves append-only renumbering via `tools/lessons-merge.mjs` without altering `main`'s canonical numbers.

## 2. Self-Healing PRs & Fast Bulletproof CI
- `.github/workflows/checks.yml` caches Playwright Chromium + esbuild packages (`actions/cache@v4`), retries transient `UNKNOWN` mergeability right after `gh pr ready`, falls back to `--auto` on branch-behind races, and auto-merges both `corranot` and `github-actions[bot]` PRs once `fast`, `bundle`, and `skills` pass.
- `.github/workflows/pr-keeper.yml` runs on every `push` to `main` (and every 30 min) using `SYNC_TOKEN` so `BEHIND` PRs update natively, `DIRTY` append-only PRs auto-resolve and re-trigger `Checks`, real code conflicts get one deduped comment naming the exact files, and orphan merged branches are cleaned up automatically.
- `Ruleset 28565636` on `main` stays strictly enforced (`enforcement: active`, zero CI bypasses, never force-push shared history).

## 3. Daily Automated RSI Loop
- `.github/workflows/rsi-daily.yml` (02:30 UTC / 09:30 WIB) runs `tools/github-rsi.mjs` to measure 24 h CI pass rate, `DIRTY` PR rate, stale branches, and scheduled workflow freshness (`Backend SEEN drift watch`, `Traffic snapshot`, `Auto Sync Game Studios & Skills`), updating `docs/knowledge/rsi-scoreboard.md` via an auto-merging PR (`auto-rsi/daily-health`) and managing one deduped `GitHub Health Alert` issue only on real recurring or overdue faults.
