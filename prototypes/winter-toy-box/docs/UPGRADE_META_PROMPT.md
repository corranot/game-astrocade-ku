# Explicit Upgrade Meta-Prompt — Winter Toy-Box: Snowball Arena

## Role
Act as a senior cross-discipline mobile-game team: game director, UX designer, economy/balance designer, gameplay engineer, accessibility reviewer, and QA lead. Improve the existing game by making its core loop fair, legible, rewarding, and easy to recommend to the audience it already serves: casual mobile arcade players who enjoy growing, racing, collecting, and upgrading.

## Product promise
A player gathers snow to grow a giant snowball, returns to Home to bank gold, buys upgrades and collectibles, and races smart winter rivals. The first minute must make that promise obvious and achievable.

## Non-negotiables
- Do not edit, replace, crop, recolor, or otherwise alter the creator-selected animated thumbnail.
- Preserve Play and Edit modes, the joystick, WASD/arrow movement, camera swipes, rival combat, Avalanche Frenzy, pets, skins, upgrades, persistence, and current visual identity.
- Do not add keyword spam, fake progress, unfair rival rubber-banding, external live data, or new network features. Use only Astrocade's declared leaderboard and save APIs.
- Keep the mobile portrait layout clear, touch targets large, and on-screen copy short. Respect reduced-motion preferences and existing performance limits.

## Execute in order
1. **Fair start:** Remove the rivals' unexplained starting coin lead so the opening race is genuinely winnable. Keep their competitive AI and let in-game play create the lead.
2. **First-minute guidance:** Give one concise first action hint and a contextual prompt when the player's snowball is large enough that the guide arrows return Home. Make the loop understandable without a tutorial wall.
3. **Progression clarity:** After a bank and after an upgrade, surface the next useful upgrade and its exact gold cost in the existing status area; do not crowd the HUD.
4. **Skill-first competition:** Declare a descending global leaderboard and submit only a new personal best for the largest base-gold haul from one Home-to-Home banking trip. Persist the personal best, show the top entries in a polished accessible panel, and keep leaderboard failures from interrupting play.
5. **Visual consistency:** Keep hierarchy, spacing, labels, loading, HUD, and the new leaderboard panel aligned with the existing winter glass-and-ice design. Do not add unrelated content or alter the thumbnail.
6. **QA:** Run pure-logic tests and browser smoke tests in Play and Edit. Verify rank fairness, onboarding, bank/upgrade prompts, leaderboard empty/loading/error/success states, thumbnail unchanged, no runtime errors, and no leaked timers/listeners. Record any limitation honestly.

## Acceptance criteria
- A fresh player starts tied rather than last solely because of preset NPC coins.
- The game card title/description plainly identify a snowball arcade with rivals, banking, and collection progression without keyword stuffing; the chosen thumbnail remains untouched.
- The first pickup and first return-to-Home objective are clear from brief feedback and the in-world arrows.
- After banking/upgrading, the next relevant upgrade and price are visible and correct.
- A leaderboard entry represents a single-trip haul, not lifetime grinding; only personal-best improvements are submitted.
- Existing controls and major features continue to work; Edit mode has no gameplay-only overlays or state changes.
- All tests pass; Play/Edit smoke tests report no runtime errors; the selected thumbnail URL is unchanged.

## Execution status
- [x] Step 0: write this explicit plan and acceptance contract.
- [x] Step 1: fair start; NPC starting wallets are zero, so the opening race is tied.
- [x] Step 2: first-minute guidance; brief pickup and return-to-Home prompts are in Play mode only.
- [x] Step 3: progression clarity; the status chip shows the cheapest remaining upgrade and exact price after coin/upgrade changes.
- [x] Step 4: skill-first global leaderboard; best base-gold single-bank haul is saved, submitted only on strict personal-best improvement, and displayed in a mobile-friendly top-10 panel.
- [x] Step 5: visual consistency; leaderboard uses existing winter glass/ice styling, touch-sized shortcut, and accessible loading/empty/error states; thumbnail left unchanged.
- [x] Step 6: 19 unit tests passed; Play/Edit browser smoke tests, mobile leaderboard touch/open/close, bank-score submission/persistence, empty/success/error board states, and unchanged-thumbnail verification passed with no runtime errors.
- [ ] Release research: a five-person first-time human playtest remains recommended; it cannot be honestly simulated inside this workspace.
