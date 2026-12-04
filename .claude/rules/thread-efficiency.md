# Thread Efficiency: Smarter, Not Harder (MANDATORY — ALWAYS LOADED)

Owner question (Larisha, 4 Dec 2026, 04:40 WIB): "solusi supaya semua thread kerjanya efektif efisien smarter not
harder apa?" (how do all threads work effectively and efficiently, smarter not harder?). These habits are the
answer; the coordinator holds every thread to them. `[STUDIO RULE]`.

1. **Self-gate before "ready".** A thread calls a draft ready only after it ran, on the LATEST draft, and attached:
   `node tools/feel-gates.js all prototypes/<game>` (joystick, perf, panel, ftue, findings), `node tools/ui-lint.js
   prototypes/<game>/`, the 4-mode real-touch audit (`plain`, `stuck`, `held`, `reuse`) and `docs/red-team-checklist.md`.
   The coordinator reviews only work that passed; anything unrun is `NOT ASSESSED` and is not ready.
2. **One owner per shared tool.** Each shared gate or tool (`tools/gates/`, `tools/*-check.js`, `tools/ui-lint.js`,
   kit modules) has one owning thread at a time, named by the coordinator. Other threads send evidence and asks to the
   owner through the coordinator instead of editing it; changes follow `.claude/rules/learn-from-findings.md`
   (re-run on Sunset Carnival, Kitty Winter Skate, Reel & Hatch, before/after).
3. **Every report names its build and gate commit.** Draft id (or branch + commit) and the commit each gate ran on
   (gate results carry `commit` and `at`). Never cite an evidence file you did not produce this round; checked-in
   evidence can be hours old (lesson 220).
4. **Root cause before fix.** Reproduce, find the cause, fix it once. No noise-chasing micro-cuts: a perf result is
   only acted on when the gate's reference run says the host was healthy (perf noise guard, lesson 220).
5. **Long runs in the background, one at a time.** Gate runs (perf, joystick, touch audit) run sequentially in the
   background (perf is CPU-sensitive; parallel runs skew it) while the thread does other work; never sleep or poll.
6. **Report on events only, 5 lines at most** (Larisha, 4 Dec 2026, 07:36 WIB: "solusi hemat token dong", save
   tokens). No periodic status: a thread reports only a result, a blocker or a failure, at once, in <= 5 lines: draft id,
   gate commit, PASS/FAIL, shot path (plus the one ask, if any). Point to rule files by path instead of quoting them.
7. **Rerun only what the change touches.** Gates rerun on the games the change affects; a shared-gate change still
   reruns its reference games (`.claude/rules/learn-from-findings.md`). Long jobs run in the background; wait silently.
   The quality bar is unchanged.
8. **No wandering: one target, a timebox, then decide** (Larisha, 4 Dec 2026, 19:35 WIB: "solusi supaya semua work
   smarter not harder & gak ngalor ngidul dong", so that all work is smarter, not harder, and never wanders off).
   - Every thread works to **one measurable target with a timebox**, both named in its brief (DONE-WHEN + time).
   - **Stuck 30 minutes** on one problem: stop, report what was tried and **one** recommendation. Do not keep trying.
   - **Noisy cloud host:** when the perf reference says the host is slow (`NOT ASSESSED`), do not poll or re-run in a
     loop; the perf call is made by the real-phone check (memory `real-gpu-fps-probe`). Gates are never loosened.
   - **Pre-check before generating:** before any generate step (cover, image, music, build), check its inputs against
     the source, e.g. the game's exact current title including punctuation, so nothing is generated twice.
   - **Two rounds with no progress:** decide (take the recommendation, or drop the item) instead of a third round.
   - **A report is result + proof + one next step.** No narration of the path taken.
9. **One game at a time, finished, then the next** (Larisha, 4 Dec 2026, 20:57 WIB: "jangan paralel, fokus 1 game dulu
   sampe tuntas, ambil pelajarannya, baru lanjut ke game selanjutnya dengan knowledge terbaru").
   - The coordinator keeps **one active game**; other games wait in a queue (ordered by expected plays). Threads for
     queued games stay paused.
   - **Finished** means: latest draft passes the self-gate (item 1), coordinator review done, and published (public
     game) or sent to her for a private-game greenlight. Waiting only on her greenlight frees the slot.
   - **Close-out before the next game:** the finished game's findings become lessons and guards
     (`.claude/rules/learn-from-findings.md`, "Close-out"), and the next game's brief names them plus the newest digest.
   - Exceptions: an urgent fix on a live game (broken, serious bug) may interrupt, then work returns to the active
     game; studio tooling (gate owners, the daily RSI task) is not game work and keeps running.
