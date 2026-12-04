# HoloPop Card Shop Studio: red team + full touch playtest audit (3 Dec 2026)

Target: private game `01M8XPNP3XRXS0KX0ENW3JBHX7`, current draft `01M8XTBR83D832EJFKFSGGHG7C`, repo
`prototypes/holopop-card-shop/` at PR 576 head `5a559ed`. The draft was pulled back (`pull_game`, multi_file):
`game_config.json` is identical to the repo and the bundled `game.js` carries the round-2 fixes, so the repo build is
the draft. Read-only review: no draft saves. The wish-made "HoloPop Card Shop" (`01M8WFSP7GJ6ZG2J14D2SN6YZC`) was not
touched. Reference: the owner's Master GDD v1.0.

Labels follow `.claude/rules/astrocade-backend-evidence.md`.

## #1 recommendation

Fix the four blockers below in one round, then re-run the four-mode audit plus `tools/touch-audit/holopop-redteam.js`
(it must reach 0 FAIL). The single most important fix is **P0-1 (buttons inside scroll lists fire on the press)**: a
player who scrolls the Packs list spends coins on a pack they did not choose, and a scroll on the Prism list locks a
card for 12 hours with no undo. Not ready until then. `[STUDIO RULE: full touch audit, zero visual defects]`

## Audit verdict per mode

Builder's flow `tools/touch-audit/holopop-card-shop.js` (first session + returning session, 17 checks, real CDP touch):

| Run | Result |
|---|---|
| 360x780 `plain` | PASS 17/17, 0 page errors |
| 360x780 `stuck` (script pointerdown never lifted) | PASS 17/17 |
| 360x780 `held` (browser keeps a finger down) | PASS 17/17 |
| 360x780 `reuse` (no lift, same pointer id) | PASS 17/17 |
| 360x640 `plain` | PASS 17/17 (visual defects below) |
| 720x1280 `plain` | PASS 17/17 (visual defects below) |
| 360x780 `plain`, `ar` / `hi` / `bn` | PASS 17/17 each (visual defects below) |
| Red-team probes `holopop-redteam.js` (360x780 `plain`) | **FAIL 5 of 13** |

The flow covers title, FTUE rip/flip/collect/sell/showcase/polish, VIP gift pack, haggle, Mini-Duel, Packs, Album,
Inspect, VIP/Prism/Decor/Rank sheets and Photo share. Gaps in the builder's flow that the red-team probes cover: the
duel is forced through a probe (`cu.clash = true`), Skip, level-up, chest, decor buy, mute, scroll gestures on lists,
app-close during a reward, the finished collector. **Verdict: functional taps pass in all four finger modes; the build
is NOT ready** because of the P0 list.

## P0: blockers

1. **Scroll on a list = an action.** Buttons act on `pointerdown` (`LayeredHud.tap`), also inside the scrollable sheets.
   Probe: a finger that starts on a row and swipes up 126 px **bought a pack** (Packs), **locked a card in the Prism Box
   for 12 h** (Prism) and **placed a card on a stand** (Showcase). Evidence: `audit-rt.log`, `780-scroll-bought-pack.jpg`.
   Fix: inside `.scroll` containers fire on lift when the finger moved < 10 px; keep the lost-lift rule by firing on the
   next pointerdown or after 450 ms without movement (the shared shim pattern), and cancel on > 10 px movement. Add a
   confirm step before the Prism lock (12 h, no undo).
2. **VIP gift pack is lost if the app closes before Collect.** `claimVip` saves `vip.day+1` at once, but the pack is
   rolled only in the reward sheet's `onClose` (`openFreePack`). Probe: claim day 2, reload from the last save:
   `packsOpened` unchanged, no pending pack in the state. The Mini-Duel win pack has the same shape (`afterClash` saves
   coins, the pack opens after `#rok`). Fix: write `pendingPacks: [sid]` in the same save as the claim, open pending
   packs on the next shop entry, clear on open.
3. **Goal pill cut under the Rank button; VIP bubble off the right edge** at 360x780 in en, hi and bn ("A VIP is
   visitin|g", "VIP मेहमान आ|", "VIP অতিথি এ|"). The VIP request bubble runs past x = 360. Evidence:
   `780-vip-goal-cut-bubble-offscreen.jpg`, `crop2x-goal-under-rank.jpg`, `hi-vip-goal-cut.jpg`, `bn-vip-goal-cut.jpg`.
   The 8-language label fit test missed it because the goal is measured alone, not against the tool columns.
4. **Title feature row covers the title cards** at 720x1280 (the host's own frame size) and 360x640: Toast Pup and
   Volt Raptor names and badges sit under the Packs/Duel buttons. Evidence: `720x1280-title-overlap.jpg`,
   `640-title-overlap.jpg`.

## P1: must fix before publish

5. **Rewards are not shown.** The VIP reward sheet lists nothing for day 1 and day 2 (pack and decor are never pushed
   into `parts`); the VIP Week sheet shows 7 tiny portraits with no reward per day, so the Day 7 Crown Astral Mythic
   Gold (the GDD's D7 hook) is never teased. Evidence: `780-vip-reward-empty-bars-cut-hud.jpg`,
   `780-vip-week-no-rewards.jpg`. `[STUDIO RULE: text on everything]`
6. **Bolt and water element icons are invisible**: the emoji sits on a disc of its own colour (`#ffd23d`, `#3db8ff`).
   Evidence: `crop2x-bolt-badge-invisible.jpg`. Emoji drawn into textures also change look per device (iOS vs Android).
7. **Card names and powers keep the fallback font** when the web fonts arrive late: card textures are drawn once and
   cached, no `document.fonts.ready`. With fonts delayed 6 s the title cards stay in a plain sans while the HUD turns
   Baloo. Evidence: `780-title-late-font.jpg` vs `780-title.jpg`. Fix: await `document.fonts.load` for the three faces
   (with a 1.5 s cap) before the first card texture, or clear `infoCache` once fonts load.
8. **Empty playmat.** Between visitors and in the level-up beat the lower 30 % of the shop is bare cloth
   (`780-levelup-empty-playmat.jpg`). The GDD puts the Prism Box (left) and the polish pad (right) on that mat with the
   three stands; here they are HUD buttons and separate screens. Putting the Prism Box and polish pad on the mat fixes
   the dead band and matches GDD §3.
9. **Mini-Duel has no tension and misses its reward.** The rival draws only commons and rares at tier ≤ 3 and ties go
   to the player; the audit duel ended 15:5, 30:5, 14:4 (`780-clash-30-to-5.jpg`). The GDD win reward "gold pack +
   first Rainbow Foil card" gives only a pack. Duels come from a 22 % roll per visitor after 2 packs (hardcoded, the
   `economy.clashChance` config key is ignored), so many players never meet one in minutes 2-5, where the GDD stages a
   scripted VIP duel. Fix: scripted first duel after level 2, rival scaled to the player's hand (about 80-95 % of
   its power), first win gives the Rainbow Foil card, read `clashChance` from config.
10. **D8-D30 and the endgame are empty.** VIP ends on day 7; after the album is full every sink is gone (packs and 4
    decor = 700 coins); the finished collector's goal line is still "Sell the card to the visitor"
    (`780-endgame-no-goal.jpg`). Collector Power is capped at 13,370 (202 total power x 6 tiers x 10 + 5 chests x 250),
    so a weekly board fills with ties at the top. Retention target `[SEEN: retention_weight 15, deep_spr_threshold_sec
    300, min_plays 50000, CFG 3478718458]`; the fix is `[DESIGN CHOICE]`: repeatable daily orders after day 7, an
    uncapped score part (sales streak, duel wins this week), Series 6 per GDD §5 within 10-14 days.
11. **Load is slow.** Local, unbundled, SwiftShader, 360x780, 4x CPU: Play button at 3.76 s on 4G (9 Mbps, 60 ms) and
    8.81 s on slow 4G (1.6 Mbps, 150 ms); about 2.6 MB moved in the first seconds (11 images). Astrocade bundles
    `game.js`, so the real number is lower, but the art weight stays. Benchmark shown by Astrocade: TTFI < 5 s
    `[SEEN: production JS 37svu44lwn72f.js, docs/backend-seen-live.md]`; owner target ~2 s `[STUDIO RULE]`. Fix: smaller
    title art (512 px webp), load series art per unlock, defer visitor sprites until after the first frame.
    `tools/load-time.js` timed out because the game has no `__load.done()` hook: add it so load can be tracked.
12. **Badge look-alikes.** The Shop tab icon (🏪) prints "24" and reads as a notification count
    (`crop2x-shop-tab-24-badge.jpg`); red dots sit on VIP, Packs and Album. Use an authored shop icon; keep at most one
    dot and never near a label.
13. **Pack reveal row.** The "Collect" tutorial tip covers the third mini card; NEW! tags cover the top of each mini
    card; mini-card names are about 5 px (`780-collect-tip-overlap.jpg`). The same small cards on the showcase stands
    and in the duel hand have unreadable names.

## P2: polish and GDD fit

14. HUD and buttons use system emoji (🎁🤝✨⚔️📖🏆📷💎🪴🎉🔊) instead of authored icons: generic, and different on every
    phone. `[STUDIO RULE: Game Quality Standard]`
15. Coins, starflakes and level pills have no text label; the level pill shows a bare star. `[STUDIO RULE]`
16. Series names stay English in all 7 other languages ("Cozy Paws", "Dino Pals" ...) and differ from the GDD names
    (Pocket Slimes & Paws, Crystal Dinos, Sky & Snack Dragons, Cosmic Legends). Card names as proper nouns are fine.
17. The HUD credits duplicate starflakes before the rip (3 flakes shown on a sealed pack), spoiling the reveal.
18. The "first polish is free" comment only applies when the player cannot pay; with 16 flakes it charged 6. After
    the polish step the goal line still says "Rub the card to polish it" though the next tier needs 14 flakes.
19. Polish heading: the Frame Break cherry is drawn over the "Frame Break" label (`crop2x-polish-heading-cherry.jpg`).
20. Letterbox bars cut the top pills and the tab bar in half during the VIP beat instead of sliding over them.
21. "Ask more" is white on yellow (low contrast) and has no downside (70 % for +30 %, a miss keeps the offer), so it is
    always right to press it first: a free click, not a choice.
22. All five packs use the same foil art in the Packs sheet; every decor row says "Visitors tip more" with no number.
23. Album pages turn by Prev/Next only (GDD: swipe), and the visitor shows through behind the album cards.
24. GDD §4 says no start menu and a pack in the first 3 s; the build has a title screen with Play `[DESIGN CHOICE]`.
25. Two games on the account share the title stem: "HoloPop Card Shop" (wish) and "HoloPop Card Shop Studio" (this
    one). Feed de-duplication keys exist `[SEEN: knn_dedup_enabled true, remix_family_dedup_enabled true, Statsig,
    docs/backend-seen-live.md]`; how they treat two same-creator games with near-identical text is `[UNKNOWN]`. Only one
    should go public, with its own description. The share poster prints "HoloPop Card Shop", not the game's title.
26. Polishing a card to tier 6 while it sits in the Prism Box wastes the box.

## Backend checks `[SEEN]`

- `capabilities.needs` = `{ "haptics": "optional" }` only: pass `[SEEN: 163l_g10al3p5.js mod 819997/532269]`.
- No `craft` / `mine` in the title: pass `[SEEN: CFG 1130303889]`.
- `persistent_storage_config.leaderboard` declared, `addPlayerScoreToLeaderboard` on save, `getTopNEntriesFromLeaderboard`
  with a real empty state: pass (weekly default `[SEEN: weekly-leaderboard-2: tabs-default-weekly]`).
- `saveUserGameState` after a read, retry on read failure: pass. `lib.share` with a 720x1080 poster: present (image
  passed by owner GDD request).
- 0 `console.error` / page errors in all 10 runs: pass.
- Still cover before publish: owner's job, not checked.

## Not run

- `tools/ui-lint.js` is not on `main` yet, so it was not run.
- Real-device FPS: not measured (SwiftShader only).

## Files

Logs `audit-*.log`; full-size shots and 2x crops named after the defect; contact sheets `contact-*.jpg` (a/b: returning
session; rt: probes; 640, 720, ar, hi, bn). Probe script: `tools/touch-audit/holopop-redteam.js`
(`MODE=plain node tools/touch-audit/audit.js prototypes/holopop-card-shop tools/touch-audit/holopop-redteam.js <out>`).
