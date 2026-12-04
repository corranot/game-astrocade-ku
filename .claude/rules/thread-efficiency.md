# Thread Efficiency: Smarter, Not Harder (MANDATORY — ALWAYS LOADED)

Owner question (Larisha, 4 Dec 2026, 04:40 WIB): "solusi supaya semua thread kerjanya efektif efisien smarter not
harder apa?" (how do all threads work effectively and efficiently, smarter not harder?). These habits are the
answer; the coordinator holds every thread to them. `[STUDIO RULE]`.

1. **Self-gate before "ready".** A thread calls a draft ready (for publish) only after it ran, ONCE, on the LATEST draft, and attached:
   `node tools/feel-gates.js all prototypes/<game>` (joystick, perf, panel, ftue, findings), `node tools/ui-lint.js
   prototypes/<game>/`, the 4-mode real-touch audit (`plain`, `stuck`, `held`, `reuse`) and `docs/red-team-checklist.md`.
   The coordinator reviews only work that passed; anything unrun is `NOT ASSESSED` and is not ready. Between fixes,
   run only the gates item 10 names for what changed; the full suite runs once, right before publish.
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
10. **SATSET: fast by default** (Larisha, 4 Dec 2026, 21:14 WIB: "aku mau workflow kita satset", I want our workflow
    fast). This changes WHEN gates run, never their thresholds; no gate is loosened or skipped before publish.
    - **Tiered QA.** A fix runs only the gates for what it touched (table below). The full suite (item 1) runs ONCE,
      right before publish (private: before her greenlight request).
    - **FPS and feel are decided on her phone.** Larisha plays the draft about 1 minute on her real phone; that read
      is the perf and feel verdict. No cloud perf polling: run `perf` at most once per round (only when render, assets
      or load changed) and at the final full suite; a noisy host result is `NOT ASSESSED`, never a re-run loop.
    - **One game = one thread, autonomous.** The thread builds, self-gates and saves drafts without waiting on the
      coordinator. The coordinator reviews only the final shots and does the publish (private game: her OK).
    - **One report at the end:** what changed (<= 5 lines) + one link to try (draft id / play link). No step reports;
      blockers and failures still go out at once (item 6).
    - **Target: a playable draft in 1-2 h per game.** Past 2 h without a playable draft: stop and report one
      recommendation (item 8).

    | Change type | Gates to run (per fix) |
    |---|---|
    | Text, labels, i18n strings, HUD/CSS layout | `ui-lint` (+ `panel` if a panel changed) |
    | Input, touch, buttons, panels | 4-mode touch audit (`tools/live-play.js`) + `panel` |
    | Movement, joystick, camera | `joystick` + `visible` |
    | FTUE, hints, goal line, fail screen | `ftue` + `guidance` |
    | Render, VFX, models, assets, load path | `perf` (once) + 360x780 shots with 2x crops |
    | Audio only | none (listen pass in her phone play) |
    | Logic or bug fix in one system | `findings` + the gate owning that system |
    | Metadata (title, description) | `tools/metadata-check.js` |
    | **Right before publish** | **full suite once:** `feel-gates.js all` + `ui-lint` + 4-mode touch audit + red team (private/new only) |
