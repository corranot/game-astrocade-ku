<!-- PROTOTYPE - NOT FOR PRODUCTION -->
# HoloPop Card Shop (studio build): plan

Source: the owner's Master GDD v1.0 "HoloPop Card Shop" (approved by her as the plan; she asked for the full game
built from it, 3 Dec 2026). This file maps the GDD onto the build. Labels follow
`.claude/rules/astrocade-backend-evidence.md`.

## 1. Concept
A cozy first-person card shop for kids and casual collectors. Fantasy: owning the shiniest card shop in town,
where every card can be polished into a living, glowing treasure.

## 2. Core loop
- Seconds: rip a pack (swipe), flip cards (tap), sell to the visitor (Sell / Ask more / Swap), rub a card to polish.
- Minute: fill album pages (chests), place cards on 3 stands (tips), win a 35 s Mini Duel for a gold pack.
- Days: Prism Box turns a card Mythic Gold overnight; the 7-day VIP week (Milo, Rexy, Bubu, Volt, Luma, Kiki,
  Astral King) gives packs, starflakes, decor and two special cards; weekly Collector Power leaderboard.

## 3. Controls
Touch: swipe across the pack top, tap cards, tap buttons (act on press), rub with a finger, drag to tilt a card.
Mouse works the same. Every control has an icon plus a short text label `[STUDIO RULE]`.

## 4. Progression
Shop level from xp (packs, sales, polish, duels, chests); series unlock at levels 1, 2, 4, 6, 8. Pity: every pack
has something new or rare+, every 3rd pack an epic+ at Frame Break, every 7th a Rainbow Foil. First pack is free
and scripted (a duplicate for the first sale, an epic Frame Break as the 4th card). Sessions are open-ended
(`deep_spr_threshold_sec: 300` `[SEEN: CFG 3478718458]`; open-ended progression `[DESIGN CHOICE]`).

## 5. Art and 3D direction
2.5D: painted shop counter (generated art), perspective camera, cards as 5-layer mesh stacks with holo shaders per
tier; visitors behind the window sill; living room (fairy lights, dust in the window light, breathing visitors).
Palette: candy pinks, violets, gold.
AAA pass (3 Dec): every card has an extruded slab (thickness), a soft table shadow and a rarity glow rim; one key
light that follows the finger lights the bevelled frame (paper, silver, gold, crystal, prism, cosmic gold by tier),
the character's rim, the slab edge and a laminate gloss sweep; the art window shifts against the tilt (parallax);
cards idle-sway. The room blurs (pre-blurred painting) whenever the counter is in focus; vignette <= 0.12.

## 6. VFX
Pooled additive particles (sparks on the tear, rarity bursts, coin bursts, glints while rubbing), shockwave rings,
light rays behind rare reveals, card halos, sparkle orbits for Alive FX / Mythic Gold. Cinematic beats with
a vignette (no hard bars), hit-stop and slow motion via a priority queue with cooldown `[STUDIO RULE]`. Duel: a
placed card lifts and slams (shake, hit-stop, dust, coaster flash); on reveal power numbers pop, the cards lunge into
each other, the winner flares and the loser is knocked back. Pack: the strip curls along the tear, flutters off, foil
shards burst and light pours from the opening.

## 7. Audio
Shop and duel music loops, rip, flip, coins, bell, rub (follows finger speed), sparkle, level up, rare, win, camera,
whoosh, tap; music ducks under big moments; suspends when hidden.

## 8. UI
Top bar (coins, starflakes, level + xp), goal line, tool columns (VIP, Prism, Decor, Sound | Rank, Photo), 4 tabs
(Shop, Packs, Album, Polish), sheets, spotlight FTUE with Skip (rip, flip, collect, sell, showcase, polish).
8 languages (en, id, es, fr, ar RTL, vi, hi, bn).

## 9. Performance plan
One renderer, no post-processing passes (halos and rays instead of bloom), card art drawn down to 512 px, lazy
art per series, pooled particles in one draw call, adaptive device pixel ratio, three.js from cdnjs with module
preload, audio after the first gesture.

## 10. Test plan
Unit tests for the economy and duel (`tests/logic.test.mjs`); touch audit in 4 modes at 360x780 covering the
whole first session and a returning session (`tools/touch-audit/holopop-card-shop.js`); visual review at 360x780
and 720x1280 plus 2x crops; 8-language label fit; load timing on a throttled profile.

## 11. Milestones
1. Logic + tests (done). 2. Card renderer (done). 3. Screens and FTUE (done). 4. Assets (done).
5. Touch audit + visual zero-defect pass. 6. Draft on a new private game "HoloPop Card Shop Studio". No publish,
no thumbnail: those are the owner's calls.

## Platform requirements used
- `capabilities.needs.haptics: "optional"` only `[SEEN: 163l_g10al3p5.js mod 819997/532269]`.
- `lib.saveUserGameState`, weekly leaderboard (`persistent_storage_config.leaderboard`), `lib.share` with a poster
  `[DESIGN CHOICE]` backed by `[SEEN]` top_picks champion stacks (playbook §0.1).
- Share poster passes an image because the owner's GDD asks for a 720x1080 poster `[STUDIO RULE: owner request]`.
