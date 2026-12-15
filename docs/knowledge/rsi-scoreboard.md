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
| 2026-12-04 | Perf polled on a noisy cloud host (~2 h of re-runs) | Noisy host: no polling, real-phone check decides (thread-efficiency 8) | this PR | 1 (~2 h) | | | pending |
| 2026-12-04 | Cover regenerated because the title on it was not checked first | Pre-check exact title incl. punctuation before any generate step | this PR | 1 | | | pending |
| 2026-12-04 | Reel & Hatch boot fix looped without progress | 30-min stuck stop + two-round decide rule; brief timebox | this PR | 1 | | | pending |

<!-- github-rsi-snapshot:start -->

## Automated 24 h GitHub Health Snapshot

- **Date (UTC):** `2026-12-15`
- **Checks (24 h):** 100% pass (0 ok, 0 fail, 0 cancelled)
- **Open PRs:** 1 total, **0 DIRTY** (0 stuck > 12 h)
- **Branches:** 5 total, 2 orphan unmerged
- **Lessons log:** 316 numbered (0 pending drop-in)
- **Schedules:** Backend SEEN drift watch: ok (1.7h ago, 0 fail); Traffic snapshot: OVERDUE (21.9h ago, 0 fail); Auto Sync Game Studios & Skills: ok (0.6h ago, 0 fail)

<!-- github-rsi-snapshot:end -->
