# Astrocade Backend Evidence Rule (MANDATORY — ALWAYS LOADED)

Owner standing rule (Larisha, 2 Dec 2026): **every mandatory Astrocade platform/algorithm requirement, viral gate, strategy recommendation, or ship verdict MUST rely strictly on directly proven backend/runtime evidence (`SEEN`) — zero assumptions.**

## 1. Single Source of Truth
- Canonical verified `SEEN` gate tables:
  1. `docs/backend-seen-live.md` — auto-synced daily by GitHub Actions (`.github/workflows/backend-watch.yml`) directly from live read-only Astrocade `Statsig /v1/initialize` + `/api/exp-vardata` payloads (zero human clicks, auto-merged to `main`).
  2. `docs/astrocade-distribution-playbook.md` §0.1 — paired runtime JS chunks, live API telemetry, cover publish rules, and top-5 stack checks.
  - Whenever a live verbatim key in `docs/backend-seen-live.md` is newer than an older row in §0.1, `docs/backend-seen-live.md` wins.
- A claim counts as `SEEN` **only** if directly observed verbatim in Astrocade backend configs (`Statsig`, `exp-vardata`), production runtime JS chunks, live API responses (`/v4/feed`, `v3/games`, `contextCdnUrl`), or `theme-taxonomy.json` — with exact key/value and file/endpoint citation.
- Anything not directly observed in `docs/backend-seen-live.md`, §0.1, or a saved live capture under `production/market/` is **NOT** a backend requirement.

## 2. Mandatory Label Contract (Every Plan, Recommendation, Audit, and Ship Report)
Never mix proven backend gates with studio preferences or guesses in one unmarked list. Every platform rule, numeric threshold, or algorithm claim MUST carry one explicit label:
- **`[SEEN]`** — verbatim backend/runtime config or live API fact + exact source (for example `{"plays_threshold":200,"min_p50_secs":40}` `[SEEN: Statsig dead_game_config, bedah.md §5]`). Only `[SEEN]` facts may be enforced as Astrocade backend gates.
- **`[STUDIO RULE]`** — owner rule in `CLAUDE.md` (for example 8 px HUD grid, text on every control, 8 languages, `360x780` real-touch audit, owner-made thumbnail). Enforce as owner policy, NEVER call it an Astrocade backend requirement.
- **`[DESIGN CHOICE]`** — our game design implementation intended to clear a `[SEEN]` gate.
- **`[INFERRED]`** — reasoning or small-sample correlation from `[SEEN]` data. May inform hypotheses, **NEVER** enforced or stated as a mandatory Astrocade backend gate.
- **`[UNKNOWN]`** — unexposed server internal. State `UNKNOWN`; never invent or guess numbers.

## 3. Banned Unproven Assumptions (NEVER Cite as Astrocade Backend Gates)
| Banned claim if stated as a backend rule | Required handling |
|---|---|
| "Wait 2 / 3 / 5 / 7 days between launches" | `[INFERRED]` — actual `[SEEN]`: `max_plays_for_beta: 75`, `beta_same_creator_penalty: 0.25`, `creator_reduce_min_gap: 3`, `remix_family_dedup`. |
| "Rewards at 10 / 20 / 30 / 40 s" or "no game over before 60 s" | `[DESIGN CHOICE]` — actual `[SEEN]`: `dead_game_config {plays_threshold:200, min_p50_secs:40}`, `GAME_INTERACTION_HEARTBEAT: 5000 ms`, `GAME_PLAY_30S`. |
| "Significant play must be >= 80%" | `[INFERRED]` — actual `[SEEN]` prior: `p_sig: 0.266` at `sig_threshold: 90s`. |
| "Max 2 new games/day" or "title <= N chars" or "description = N chars" | `[STUDIO RULE]` / `[INFERRED]` — actual `[SEEN]`: `bigram` and `knn_dedup: "dedup-description"`. |
| "28 Nov PDF thresholds not in playbook §0.1" | Where `production/market/2026-11-28T2135-distribution-pdf/checklist.md` differs from `docs/astrocade-distribution-playbook.md` §0.1, `[SEEN]` backend evidence ALWAYS wins. |

## 4. Verification Gate Before Claiming Any Backend Rule
Before asserting any new Astrocade platform/algorithm rule not in `docs/astrocade-distribution-playbook.md` §0.1:
1. Verify it directly against live backend/runtime (`node tools/market-check.js`, Statsig/`exp-vardata`, production JS, or live `/v4/feed` + `v3/games`), save the capture in `production/market/`, and update `docs/astrocade-distribution-playbook.md` §0.1.
2. If you cannot verify it directly, do NOT state it as a backend requirement — label it `[INFERRED]` or `[UNKNOWN]`.
