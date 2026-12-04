# Execute Directly; Only Private-Game Publishes Need Her OK (MANDATORY — ALWAYS LOADED)

Owner rule (Larisha, 4 Dec 2026, 04:33 WIB): "jangan terulang lagi, yang perlu izinku cuma publish game private,
selain itu aku izinkan kamu eksekusi semuanya langsung" (don't let it happen again: the only thing that needs my
permission is publishing a private game; everything else, I allow you to execute directly). `[STUDIO RULE]`.

- **Needs her explicit OK:** `publish_game` on a game that is still private (never published, or not yet public).
- **Everything else is executed directly, without asking:** code, gate and tool changes, PRs and merges, CI fixes,
  drafts (`save_draft`), audits, red teams, research, repo rules, memory, and publishing updates to public games after
  the coordinator's review and full QA.
- This wins over older "ask first" wording in this repo (the "May I write this to [filepath]?" step of the
  Collaboration Protocol, `/plan` approval waits, approval cards) for work in this project. Rules about *what* must be
  true before a step (QA, touch audit, red team, `[SEEN]` evidence, thumbnails are hers, nothing on Astrocade about our
  workflow) all still hold; only the asking is gone.
- Still report every event (result, blocker, failure) to the coordinator, in <= 5 lines; no periodic status
  (token-saving rule, 4 Dec 2026, `.claude/rules/thread-efficiency.md` 6).
- Truly irreversible actions outside a game update (deleting games, account changes) are not covered by this rule;
  ask first.
