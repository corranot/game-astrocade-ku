# Knowledge digest, 4 Dec 2026, daily run (02:00 UTC)

Rule: `.claude/rules/knowledge-upgrade.md`. First digest of the day: `2026-12-04-digest.md` (still current). Labels:
`[SEEN]` Astrocade backend/runtime only, `[INFERRED]` docs/forums not yet measured on our games, `[MEASURED]` ours.

## 1. Astrocade backend and live changes (last 24 h)

1. **`featured` row is gone from the home row order.** CFG 3478718458 `row_order` went from
   `["top_picks","featured","trending","because_you_played","beta","halloween_2026"]` to
   `["top_picks","trending","because_you_played","beta","halloween_2026"]`, and `featured_min_p50:50` was removed.
   `[SEEN: docs/backend-seen-live.md, auto-sync #619, captured 2026-12-04T01:39Z]`
   Consequence: plans that aim a beat at "clears `featured_min_p50: 50`" (Dish Stack Frenzy, Kitty Winter Skate,
   Wash Island plans) now aim at a gate that no longer exists; the theme floors `min_p50:40`, `min_p75:75` and the
   dead-game gate `min_p50_secs:40` still hold. Playbook §0.1 row updated in this PR. The 40 s+ beats stay as
   `[DESIGN CHOICE]` for those floors; nothing to change in the games.
2. **Feed dedup config left the guest payload.** CFG 1881526868 (`creator_reduce_min_gap:3`,
   `remix_family_dedup_enabled`, `replay_reduce_*`, `rank_gumbel_temperature:0.3`) now reads `undefined` for a guest.
   Absent is not "turned off": current values are `[UNKNOWN]` until seen again. Keep spacing her launches and avoiding
   remix-family duplicates as `[INFERRED]` good practice. `[SEEN: docs/backend-seen-live.md HIGH drift line]`
3. **Platform traffic snapshot** saved: `production/market/2026-12-04T0200/` (`node tools/market-check.js`). Players'
   Choice (guest, one session): city/sandbox sims, transform and "smash/meat" toys, .io arenas; the fastest new game is
   VERITY CITY (677,805 plays in 7 days, about 104K/day). `[SEEN: guest home page requests, 4 Dec 02:00 UTC]`

## 2. three.js releases

1. **Shadow type:** `PCFSoftShadowMap` was removed (r186 notes: "Remove remaining PCFSoftShadowMap code"). Six of her
   active games load 0.187.0. Sunset Carnival already switched to `PCFShadowMap` (`prototypes/sunset-carnival/game.js`
   line 69). No other active game uses it (grep, 4 Dec); old folders (Block Smash Crew, Ice Cream Roll Art) still do
   and need the same swap if ever touched. `[INFERRED]` ([three.js releases](https://www.github.com/mrdoob/three.js/releases))
2. **Render targets no longer scale their viewport by the pixel ratio** (r186, #34333): any game that sets a render
   target viewport or scissor in CSS pixels and relied on the old scaling renders a quarter-size pass at DPR 2. Check
   bloom/outline passes after a three.js bump. `[INFERRED]` (same source)
3. **No MSAA on fullscreen passes** (r186, #33936) and **BatchedMesh deprecated instancing paths removed** (r184):
   re-run the perf and visual gates after any version bump; Reel & Hatch (r161) must not copy BatchedMesh code from
   r184+ examples. `[INFERRED]` (same source)
4. Note: the releases page read today shows r186 as the newest tagged release while our games load 0.187.0 from
   cdnjs; which tag 0.187.0 maps to is `[UNKNOWN]` (check before the next bump).

## 3. Mobile performance

1. **Budget reference:** about 100 draw calls and 100k vertices per frame for mobile, quoted from a three.js
   maintainer. Our potato gate allows 150 calls / 200k triangles (`.claude/rules/potato-perf.md`); aim under 100 when a
   game has headroom work left. Reel & Hatch went 52 to 30 draws (#610). `[INFERRED]`
   ([utsubo: 100 three.js tips](https://www.utsubo.com/blog/threejs-best-practices-100-tips)), `[MEASURED]` Reel #610.
2. **Static objects kept separate:** `matrixAutoUpdate = false` plus one `updateMatrix()` call skips the per-frame
   matrix walk; cheap win for props that can't be merged (interactables that never move). Applies: Sunset Carnival,
   Dish Stack Frenzy, Kitty Winter Skate. `[INFERRED]` (same source)
3. **KTX2 / Meshopt:** 4-8x less GPU memory than PNG/JPEG textures; needs `KTX2Loader.setTranscoderPath()` +
   `detectSupport(renderer)` and a WASM transcoder. Upload set accepts only `index.html`, `*.js`, `*.mjs`
   (`tools/astrocade-upload-set.sh`), so `.ktx2` files cannot ship today; stays in the research queue. `[UNKNOWN]` for
   platform support.

## 4. FTUE and guidance

1. **Time hints from playtest data, not a fixed number:** if most players find a control within 10 s, a hint at 11 s
   catches only the stragglers; A/B 5 s vs 10 s where possible. Our stuck detector window (6-12 s,
   `.claude/rules/player-guidance.md`) fits; set each game's value from its own touch-audit timings. Applies: every
   private game except Jelly. `[INFERRED]` ([Roblox: onboarding techniques](https://create.roblox.com/docs/production/game-design/onboarding-techniques))
2. **Contextual tutorials fire on natural play** (teach "combine" the moment the player holds two of the same item);
   first-time spotlights for a new system should trigger on the first moment it is usable, not on a timer. Applies:
   HoloPop Card Shop (duel, packs), Reel & Hatch (hatch). `[INFERRED]` (same source)

## 5. RSI loop, this run (`.claude/rules/rsi-loop.md`)

Evidence window 3 Dec 02:00 to 4 Dec 02:00 UTC: 52 commits on main, lessons 223-235 plus 2 drop-in lessons, 23 threads
active, 5 still working.

| # | Root cause (count in window) | Fix applied in this PR |
|---|---|---|
| 1 | A gate passed or said NOT ASSESSED on something it could not see (6: lessons 227, 231, 232, 233, 235, FTUE gate one-argument bug) | `docs/red-team-checklist.md` "Gate blind spots": each gate result names what it could not see, checked by eye |
| 2 | Framing and overlap defects caught only in coordinator review (3: lessons 225, 228, 230; 228 and 230 already had lines) | Checklist line for 225: shoot every view the player is left in (after FTUE, after each camera beat, after a panel closes) |
| 3 | Known technique re-discovered inside a thread (1: draw-call merge, lesson 223, already in digest §1 of 4 Dec) | `.claude/rules/aaa-expert-brief.md` CONTEXT now names the digest rows that apply |

Already handled by other threads in the window (not re-fixed): perf reference too lenient (potato gate, lesson 234),
lessons-log merge conflicts (drop-in `docs/lessons/`, #618).

## Next research queue

- Which three.js tag cdnjs 0.187.0 is; r186 migration guide (`dispose()` async, removed deprecated code).
- Does Astrocade accept `.ktx2`/`.wasm` in the upload set? `[UNKNOWN]`
- Real-device FPS read for the potato budgets (memory `real-gpu-fps-probe`).
