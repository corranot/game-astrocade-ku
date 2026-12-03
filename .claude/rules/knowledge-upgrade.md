# Always Upgrade Knowledge (MANDATORY — ALWAYS LOADED)

Owner rule (Larisha, 4 Dec 2026, 04:43 WIB): "selalu upgrade knowledge" (always upgrade knowledge). `[STUDIO RULE]`.

The studio keeps a dated knowledge digest of proven techniques, and every thread starts from the latest one.

## Before work

- Every thread reads the newest file in `docs/knowledge/` (`ls docs/knowledge | sort | tail -1`) before it starts,
  next to `docs/lessons-log.md` and `docs/owner-complaints-checklist.md`, and applies the rows for its game and topic.
- The coordinator names the relevant digest rows in each thread brief (CONTEXT section).

## Writing knowledge

- A digest is `docs/knowledge/YYYY-MM-DD-digest.md`: topics, each a list of techniques. Every technique has:
  what to do, why, its source link, which of her current games it applies to, and an evidence label.
- Labels follow `.claude/rules/astrocade-backend-evidence.md`: `[SEEN]` only for Astrocade backend/runtime facts
  (with source); a technique from official docs, a talk or the three.js forum is `[INFERRED]` (craft knowledge, never
  an Astrocade gate) until we measure it on one of our games, then it cites our own measurement.
- Check the vendored three.js version before using an API from a digest (games ship r161 to r187; e.g. BatchedMesh
  `addInstance` needs r166+).
- A technique proven on one of our games (before/after numbers on the same host, commit named) moves up: into
  `docs/aaa-look-and-feel-stack.md`, `.claude/rules/aaa-studio-standard.md`, and, where a machine can check it, a gate
  (`tools/findings-check.js`, `tools/ui-lint.js`, the owning feel gate) or a `docs/red-team-checklist.md` line, the
  same way as `.claude/rules/learn-from-findings.md`.

## Daily upgrade

- A scheduled task runs once a day (about 02:00 UTC, 09:00 WIB): it checks Astrocade backend/live changes
  (`docs/backend-seen-live.md`, `node tools/market-check.js`), researches new AAA and mobile-web game techniques,
  writes a dated digest to `docs/knowledge/`, opens a PR (auto-merge on green) and sends a 3-line summary to the
  coordinator. A day with nothing new writes a short "no change" digest rather than padding.
- Never copy code from a source with an unclear licence; link it and write our own.
