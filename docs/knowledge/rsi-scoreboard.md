# RSI scoreboard

Loop: `.claude/rules/rsi-loop.md`. One row per improvement; counts are occurrences of the cause in the 24 h window
before the change (baseline) and after it. Verdict: `pending`, `kept`, `reverted`, `replaced`.

| Date | Root cause | Improvement | PR | Baseline | +1 day | +3 days | Verdict |
|---|---|---|---|---|---|---|---|
| 2026-12-04 | Techniques re-learned each round; research lived only in chat | Knowledge digest read before work + daily digest (`.claude/rules/knowledge-upgrade.md`) | #608 | n/a (new) | 1 re-discovery (lesson 223) | | pending |
| 2026-12-04 | Parallel PRs collide on `docs/lessons-log.md` tail + `automerge` race failures | Drop-in `docs/lessons/` + `tools/lessons-merge.mjs` + `pr-keeper.yml` + `automerge` retry | feat/github-autonomy-rsi | 4/6 PRs DIRTY, 2 automerge race fails/24h | | | pending |
| 2026-12-04 | Uncached Playwright (~250 MB) re-downloaded every game PR (~4 min) | `actions/cache@v4` for `~/.cache/ms-playwright` + `~/.npm` in `checks.yml` | feat/github-autonomy-rsi | ~240 s setup/PR | | | pending |
| 2026-12-04 | No automated 24 h GitHub health/RSI metric collector | `tools/github-rsi.mjs` + daily `rsi-daily.yml` scoreboard sync + deduped alert | feat/github-autonomy-rsi | 0 automated snapshots | | | pending |
| 2026-12-04 | Gate passed or said NOT ASSESSED on what it could not see | Red-team checklist "Gate blind spots" line | daily 4 Dec | 6 | | | pending |
| 2026-12-04 | Framing defects found only in coordinator review | Checklist: shoot every view the player is left in (225) | daily 4 Dec | 3 | | | pending |
| 2026-12-04 | Known technique re-discovered inside a thread | Brief CONTEXT names applicable digest rows | daily 4 Dec | 1 | | | pending |
