# Metadata proposal: Paws & Chaos, Fix It Doodle (3 Dec 2026)

**Update 3 Dec 23:19 WIB:** Larisha OKed the new Fix It Doodle description for its next publish (her reply "iya boleh", as read by the coordinator). Paws & Chaos stays a proposal.

Proposal only. Live metadata is NOT changed. A `save_draft` with a description goes live at once, even on a
published game (MCP `save_draft` doc), so this waits for the next approved publish round of each game.
Fix It Doodle's draft is held for Larisha's own OK.

## Why `[SEEN]`

- Toys definition, `production/market/2026-11-25T1630-distribution/theme-taxonomy.json` `themes.toys`: "no winning or
  losing, no fail state, no levels ... no leaderboards ... if the game presents a score to beat, a leaderboard, levels
  to clear, or any way to fail or win, it is NOT toys." `[SEEN]`
- Both games have `hasLeaderboard: true` (live `v3/games?view=profile`, 3 Dec 16:05 UTC) `[SEEN]`, yet their
  descriptions say "never a fail" / "no game over" / "sandbox", which are the toys words. The game and its text point
  to two different themes. How the taxonomy LLM weighs the two is `[UNKNOWN]`; the expected gain is `[INFERRED]`.
- Themes come from an LLM taxonomy over the game; its exact inputs are `[UNKNOWN]` (aaa-studio-standard 9.1).

## Proposal

| Game | Now (live) | Proposed (English, <= 200 chars) |
|---|---|---|
| Fix It Doodle: Pet Rescue `01M8RFB452KEYRZKG8FV9AAENM` | Puppy needs a leash, Teddy lost an ear, the train has no track! Draw what's missing with one finger and watch it come alive. Silly misses, never a fail. Fix every picture and save the town! | Doodle the missing part to fix each picture: a leash for the puppy, an ear for Teddy, track for the train. Watch every drawing come alive, rescue each pet and climb the weekly board. (182) |
| Paws & Chaos: Sunbeam Kingdom `01M864715VW2G1XCCDYA262YEZ` | Knock toys off tables, chase the red dot, climb the bookshelf for golden fish, dress up your kitten and open the sunny garden. A cozy 3D kitten sandbox with no game over. | Cause cute chaos as a curious kitten: knock toys off tables, chase the red dot and climb the bookshelf for golden fish. Dress up your kitten, open the Sunbeam Kingdom garden, top the weekly board. (196) |

What changes: the toys words are gone; the description names the progression (rescue each pet / clear pictures,
open the garden) and the weekly board the game really has; the title nouns now recur in the description
(Fix It Doodle: doodle, fix, pet, rescue; Paws & Chaos: chaos, Sunbeam Kingdom), which `tools/metadata-check.js`
reports as INFO for 9.1. No brand words, no craft/mine, no workflow words.

Alternative (runner-up): keep the "no fail" wording and drop the leaderboard to aim at the Toys row. Not recommended:
a leaderboard is one of the return hooks we keep (`[DESIGN CHOICE]` from `[SEEN]` app top_picks champions), and both
games have levels/unlocks, which also rule out Toys.
