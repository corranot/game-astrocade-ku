# Sunset Carnival round 4 "Supernova" (5 Dec 2026)

What broke and the guard for each:

- **Instanced meshes on the shared gloss material rendered black.** The kit `gloss` material reads vertex colours;
  a plain `SphereGeometry`/`IcosahedronGeometry` has no `color` attribute, so balloons and golden litter drew
  black. Fix: give every geometry drawn with a kit material a white `color` attribute. Guard: the round's shot
  sheet (balloons, cleanup); red-team line "event meshes show their instance colour".
- **The neon rail sleeve was invisible except at its edges.** `sweep()` tubes wind inward, so a front-side additive
  sleeve only showed its far inner wall, which the rail hides. Fix: `side: DoubleSide` on the sleeve. Guard:
  on/off shot pair in the round's evidence.
- **"prototype" in a code comment failed the upload-set workflow-word scan.** Use "piece cache" or "template".
  Guard: `tools/astrocade-upload-set.sh` (already FAILs; run it before the upload step, not after).
- **A refund toast printed "$$35".** `t_refund` already has `$` in the string; pass `fmtNum`, not `fmtCash`.
  Guard: `tests/round4.test.mjs` formats the strings through `t()`.
- **Source guard regexes need care with `\s*` and lookaheads.** `/=\s*(?!1\b)/` matches `= 1` because `\s*` backs
  off; use a character class (`[^1\s]`).

Repeat on the next game: new per-event meshes are built on first use and freed in `_disposeGpu`; every self-opening
modal ignores presses for 0.3 s; speedrun invite is one tap and always has Later.
