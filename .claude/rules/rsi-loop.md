# Recursive Self-Improvement Loop (MANDATORY — ALWAYS LOADED)

Owner rule (Larisha, 4 Dec 2026, 04:44-04:46 WIB): "memori kamu rsi", "Recursive self-improvement (RSI)". It extends
the 30 Nov rule in `CLAUDE.md` ("Recursive self-improvement, always on and synced") from per-round lessons to a daily,
measured loop over the studio system itself. `[STUDIO RULE]`.

Runs once a day inside the knowledge-upgrade scheduled task (`.claude/rules/knowledge-upgrade.md`).

## The loop

1. **Collect the last 24 h of evidence:** coordinator rejections and fix requests, red-team findings
   (`production/qa/evidence/*/redteam-*`), gate FAILs and false results (`production/qa/evidence/feel-gates/`), stale
   or wrong reports, threads that went idle or silent over 30 min (project thread list), new `docs/lessons-log.md`
   entries, CI failures on PRs, and plays per game on web and app (`tools/traffic/`, account snapshots).
2. **Find the top 3 root causes** of wasted work or lost quality (count how often each cause appeared; a cause, not a
   symptom: "threads relay old evidence", not "Reel report was wrong").
3. **Apply one improvement per cause, directly:** a new or stricter gate check (with a self-test case), a
   `docs/red-team-checklist.md` line, a rule in `.claude/rules/`, a change to the brief template
   (`.claude/rules/aaa-expert-brief.md`), or a lesson. Smallest change that removes the cause.
4. **Measure the next day** whether each improvement reduced its failure count, in `docs/knowledge/rsi-scoreboard.md`
   (cause, improvement, PR, baseline count, count after 1 day, after 3 days, verdict). An improvement with no effect
   after 3 days is reverted or replaced; one that worked stays and is marked `kept`.
5. **Report 3 lines to the coordinator:** top cause + fix, scoreboard change, anything that needs a thread.

## Limits

- Never loosen a gate to make a number look better (`.claude/rules/learn-from-findings.md`); a shared-gate change is
  re-run on Sunset Carnival, Kitty Winter Skate and Reel & Hatch with before/after results.
- One owner per shared tool (`.claude/rules/thread-efficiency.md`): a gate owned by a working thread is changed by
  asking that thread through the coordinator, not edited directly.
- Only a private-game publish needs her OK (`.claude/rules/owner-autonomy.md`); the loop never publishes anything.
- A day with no evidence of a cause writes "no change" in the scoreboard rather than inventing one.
