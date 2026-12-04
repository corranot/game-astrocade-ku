# Pending updates on public games, 4 Dec 2026

Scope: public games with `unpublished_edits: true` (list_my_games 4 Dec 12:35 UTC) other than Reel & Hatch, NEKO and Paws (owned by their threads).

| Game | Draft | Pending edits (list_versions) | Touch audit 360x780, 4 modes | Verdict |
|---|---|---|---|---|
| Paint Peekaboo 01M5P4XVCSEW5HG1Y6SPZ2EFJV | 01M90FB9GFTZ0RWSYNTSPW8KA8 | lost-lift fix (2 Dec, `../tap-reuse-sweep-2026-12-02/paint-peekaboo.diff`) + new cover | plain/stuck/held/reuse: 0 errors, 0 dead taps, 0 double fires, 10 button presses each | publish |
| Grab and Park 01M5E0WJN48YN5H2H0979RMT4P | 01M90EWNNC5A90ZMAXH1FXE2PP | lost-lift fix + Missions / Got it text labels + readable locked badges (`grab-and-park.diff`) + new cover | same, 5 presses each; ui-lint: labels 0 clip/overlap in 8 languages | publish |
| Prop Heist 01M4PYCE06RE08NQTB1STY8ZH3 | 01M90CJP74ZY78K69M3ZG58DN3 | lost-lift tap shim only (`prop-heist.diff`) + new cover | same, 4 presses each | publish |
| Ambulance Rush 01M2RGTJT86J3JEW95HMVYYX4A | 01M90FK6GR2PPZZB6ACDRPP5WB | none: current draft is the published version (4 Dec 12:13 UTC) | not needed | nothing to do |

Method: `tools/live-capture.js` captured each live page and the host RUN_WITH_CONFIG; the draft files (pull_game) were
placed into the same host shell (injected styles, error handlers, gesture tracking, game library, ready signal at the
live positions; Grab's game.js bundled with esbuild iife) and played with `tools/live-play.js` MODE=plain|stuck|held|reuse.
Gate commit: main 3f84124. Sheets: `*-reuse-sheet.jpg`.

Pre-existing (not in the pending diffs, which touch input and two labels only), left for a later round:
- Paint Peekaboo: flat pink band at the bottom of tall phones (stage is 720x1280).
- Grab and Park: ui-lint deadband FAIL, 25 px flat band at the bottom at 360x780 and 412x915 (`grab-ui-lint.md`).
- Prop Heist: the olive strip in play is the museum floor edge moving with the camera, not a HUD band.
