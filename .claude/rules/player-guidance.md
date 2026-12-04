# Player Guidance and Retention (MANDATORY — ALWAYS LOADED)

Owner rule (Larisha, 4 Dec 2026, 06:58 WIB): "pemain harus selalu dikasih solusi, dipermudah, dipandu, dibimbing, dll
dengan super jelas, super animatif, super menarik, untuk semua game2ku yang masih private (kecuali jelly) mulai dari
sekarang dan game2 baruku kedepan seterusnya ... supaya pemain gak pernah kebingungan & boring lalu meninggalkan game".
`[STUDIO RULE]`. Scope: every private game except Jelly Bump Party, and every new game.

Full standard with pass checks and labels: `docs/player-guidance-retention-standard.md`. In short:

1. **Always know what to do now:** one goal line (verb + object + count) always visible; a guide from the hero or the
   active control to the goal; the next useful control breathes; each new system gets its own first-time spotlight.
2. **Stuck detector:** idle or no progress for 6-12 s brings an animated, labelled, non-blocking hint that escalates
   (pulse, then a demonstrating hand, then a spotlight with one line of advice or an easier path) and leaves at once
   when the player acts.
3. **Every fail shows a solution:** why in one line, the fix, one big retry/continue CTA, near-miss shown honestly,
   a gentle assist after repeated fails, no fail in the first minute.
4. **Every action feels good:** feedback within one frame (squash, particles, sound, popping numbers), rewards fly to
   their counter, labels in all 8 languages.
5. **Never boring:** the hook map (0-10 s, 30 s, 60 s, 2 min, 5 min, session end, D1, D7, D30) is written in every
   plan; early on something new every 60-90 s; a next unlock always one step away; surprise rewards; session-end
   tease, daily gift and streak.
6. **Ethical:** compelling, never deceptive: no fake timers, guilt messages, pay pressure, or progress wipes.

## Gate

`node tools/guidance-check.js prototypes/<game>` (part of `node tools/feel-gates.js all`) must PASS before a draft is
called ready: goal line, stuck hint within 12 s, animated, non-blocking, goal still visible, clears on action, fail
screen with a solution (`tools/gates/guidance-plans/<game>.json` names the fail state). Anything it cannot see is
`NOT ASSESSED` and is checked by the red team (`docs/red-team-checklist.md`, "Guidance" lines) and the coordinator's
review. Never loosen it to pass (`.claude/rules/learn-from-findings.md`).
