# SATSET workflow (4 Dec 2026)

- What broke: 4 Dec work was slow. Full gate suites ran on tiny fixes, the cloud perf host was polled for hours,
  the coordinator reviewed every step, and parallel asks spread work across games.
- Root cause: no rule said WHICH gates a given change needs, so every fix paid for the whole suite; perf on a noisy
  shared host was treated as a verdict.
- Fix / rule: `.claude/rules/thread-efficiency.md` 10 (SATSET): tiered QA by change type, full suite once before
  publish, FPS/feel from Larisha's ~1 min phone play, one autonomous thread per game, one end report, playable draft
  in 1-2 h. Gate thresholds unchanged.
