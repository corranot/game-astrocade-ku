# Account watch

Hourly watch of every game on the owner's Astrocade account, from `list_my_games` (the source of truth,
wish-made games included). Read-only: it never publishes or edits.

- A scheduled task in the project thread "Pantau list my games rutin" calls `list_my_games` every hour, saves
  the result, and runs `node tools/account-watch/watch.js <result.json>`.
- Live snapshots and diff state: `/mnt/project-files/account-snapshots/` (`<UTC date>.jsonl`, one line per run:
  `[id, title, visibility, unpublished_edits, review_status, plays]`; `state.json`).
- Once a day the previous UTC day's file is copied to `data/account-snapshots/` in the repo.
- Events (`watch.js` header has the thresholds): new or removed game, visibility change, review status change,
  a public game with `unpublished_edits` true for 90 min or more (then `list_versions` tells a stuck publish from
  a plain draft), a per-game spike, a stall of a game that had traffic, and an account-wide swing. Each fires once
  per state change. Only events that matter are reported to the coordinator.
