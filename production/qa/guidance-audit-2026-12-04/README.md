# Player guidance audit, 4 Dec 2026

Owner rule (Larisha, 4 Dec 2026, 06:58 WIB): players are always given a solution, guided and kept playing.
Standard: `docs/player-guidance-retention-standard.md`. Gate: `tools/guidance-check.js` (real CDP touch, 360x780,
tutorial skipped, 12 s idle, then a real action, then the fail state). Read-only audit: no game code changed; fixes go
to each game's owning thread through the coordinator.

## Builds audited (latest drafts, `list_versions` 4 Dec ~00:20 UTC)

| Game | Draft (current) | Code audited |
|---|---|---|
| HoloPop Card Shop Studio | 01M8YKS6G01HW5R1F79ES8VZF7 | PR 602 branch `claude/project-thread-l00sdz` @ c5a2976 |
| Dish Stack Frenzy | 01M8YMG4HSREN8YFCJ19QZKXT9 | PR 602 branch @ c5a2976 |
| Sunset Carnival | 01M8Z28470D7G51WQ8BNW99V8S | main @ 906b061 (`prototypes/sunset-carnival`, PR 609) |
| Kitty Winter Skate | 01M8YEF38YYGARMR5FEE698ZT9 | main @ 906b061 (PR 592) |

Gate tool from branch `claude/project-thread-6c46af` (this PR), run 4 Dec 2026 00:30-00:55 UTC. Shots and JSON:
`production/qa/evidence/feel-gates/<game>/guidance-*.jpg`, `guidance.json`.

## Results

| Game | Verdict | goal | stuckHint | animated | nonBlocking | goalStill | clears | failSolution | escalates (INFO) |
|---|---|---|---|---|---|---|---|---|---|
| HoloPop Card Shop | **FAIL** | yes ("Swipe across the pack to rip it") | **no** (nothing in 12 s after Skip) | - | - | - | - | NOT ASSESSED (no hook) | - |
| Dish Stack Frenzy | **FAIL** | yes ("Tap matching dishes to stack") | yes (hand at 4.1 s) | yes | yes (1.5% of screen, taps pass) | yes | yes | **no** (wrap screen: only "Tap Next Load") | no |
| Sunset Carnival | **FAIL** | yes ("Clear Midway 0/10") | **no** | - | - | - | - | N/A (no fail state) | - |
| Kitty Winter Skate | **FAIL** | yes ("Grab letter M") | **no** (permanent trail + tag only) | - | - | - | - | N/A (no fail screen) | - |

Gap lists, ranked by retention impact: `holopop-card-shop.md`, `dish-stack-frenzy.md`, `sunset-carnival.md`,
`kitty-winter-skate.md`. Severity: P0 a player can be stuck with no help, P1 rule gap with a clear player cost, P2 polish.
Labels: `[SEEN: gate]` = measured by the gate this round; `[CODE]` = read in the audited code; `[INFERRED]` = craft
judgement to confirm in the red team.
