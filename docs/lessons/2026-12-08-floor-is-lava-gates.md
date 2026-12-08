# Floor is Lava: first gate run (2026-12-08)

- findings `dupe`: the FTUE card and the goal line showed the same sentence. Fix: goal line keeps the level goal
  ("Jump to the trophy!") while the card shows the step. Guard: existing findings dupe check.
- guidance: a stuck detector gated on "tutorial finished" never fires on a fresh save, and a hidden goal line fails
  `goal`. Fix: the stuck hint runs during the FTUE too; never hide the goal line. Guard: guidance-check.
- perf: no adaptive quality in code fails the gate even when play is fast. Fix: one-way DPR step-down after 4 s under
  28 FPS. Guard: perf gate `code.adaptive`.
- Cloud servers: a background `http.server` was refused by the session's safety layer; Playwright `page.route` serving
  files from disk works for local runs.
