# Kitty Winter Skate — Red Team: Notifications, Toasts, Banners and Beats (2 Dec 2026, ~21:20 UTC)

Scope: every message the game shows the player, end to end. That covers toasts (`showToast`/`hint`), the combo
banner, world tags, cinematic beats (letterbox), pill pulses, the vault/frenzy pills, the share prompt and the
moments that have no message at all. Code: `prototypes/kitty-winter-skate/game.js` at PR #554. The test was a
scripted event burst (`__game` hooks) at 360x780 and 360x640 in en, bn, ar and vi. Shots are in
`/mnt/project-files/kitty-winter-skate/redteam/notif/`.

Labels follow `.claude/rules/astrocade-backend-evidence.md`.

## #1 recommendation

**Fix the two P0s before any publish: the toast queue loses the most important message, and the cinematic
letterbox covers the HUD and action buttons.** Neither shows up in the 49-check touch audit, because the audit
never fires several events at once and never takes a screenshot during a beat. `[STUDIO RULE: zero visual defects;
cinematic beats never block input]`

## P0 (confirmed by test)

1. **The Quest Clear toast is never shown.** `showToast` queues at most 3 toasts. A 4th toast skips the queue
   and replaces the toast on screen. One bank can fire up to 5 messages at once: quest clear (with Share),
   bounty, new best (with Share), vault armed, and a letter or bag pickup.
   - Test timeline, en: "Letter E 2/4" → "Bounty done" → "New best [Share]" → "Vault: ready tomorrow".
   - "Quest clear! +150 [Share]" was overwritten within 0 ms in every language.
   - The player loses the biggest reward message and its Share button.
2. **The letterbox bars cover the HUD.** `.lbox` is `z-index:3`, 7 % tall, and sits above the HUD. During
   every beat (quest clear 1.0 s, zone open 1.6 s, new best, ring, vault armed):
   - At the top it hides the Coins pill, the goal pill and the Quests button, right when the coins change.
   - At the bottom it cuts Grind/Jump in half (shots `en-360x780-burst.jpg`, `bn-360x640-burst.jpg`).
   - Taps still pass through (`pointer-events:none`), but a hidden button looks broken.

## P1

3. **Messages arrive late and out of context.** The queue plays one toast after another with no age limit. The
   last message of a burst arrived 9.5–14 s after its event in the test. Software GL stretches this; on a phone
   it is still about 9 s `[INFERRED]`. "Vault: ready tomorrow" then pops up mid-trick, long after the bank that
   armed it.
4. **"New best!" spam.** It fires on every bank that beats the best combo and is ≥1,000. Early in a session that
   is almost every bank, each time with a Share button for 3.6 s.
5. **Share shares the wrong moment.** Every Share button (quest clear, zone open, new best, vault) calls the same
   `share()`, which always posts the best combo. The `[SEEN]` experiment `leaderboard-share-experiment:
   share-to-compete-dynamic-thumbnail` (`/api/exp-vardata`) suggests share text that matches the moment matters;
   the payoff is `[INFERRED]`.
6. **A world tag overlaps the toast.** The "Letter M" tag is drawn under the toast (en shot). The 18 % top
   cut-off for tags does not take the toast band into account `[STUDIO RULE: world bubbles never under HUD]`.
7. **Return moments have no message.**
   - No welcome-back message on D1–D7. Only a glow on the Vault pill tells the player the vault is ready.
   - No message when the 2x Frenzy ends.
   - No "rank up" message.
   - The vault and the weekly rank are the return hooks (`retention_weight:15`, `OWNED_RETURN_*` passbacks
     `[SEEN: CFG 3478718458, 0y644js3sinla.js mod 94481]`). A return the player is not told about is a hook
     that leaks `[INFERRED]`.
8. **Bounty toasts are vague and silent.** "Bounty done! +60" does not say which bounty. The bank path
   (`onBanked`) plays no sound for it, while the `bumpB` path does.

## P2

9. The quest toast reads "+150" with no unit (coins or points?) `[STUDIO RULE: text label on everything]`.
10. No `aria-live` on the toast, so screen readers stay silent.
11. Haptics fire only on quest clear: not on zone open, vault or new best.

## Proposed fix (smallest change that solves it)

- **Toast:**
  - Each toast gets a priority: zone/quest/vault-got 3, new-best/vault-armed 2, bounty/pickup 1.
  - A new toast never replaces a higher one. Equal toasts in a burst merge ("Quest clear! +150 coins · Bounty +60").
  - A queued toast older than 3 s is dropped unless its priority is 3.
  - "New best" only when the new best beats the old one by ≥ 25 %, or once per session.
- **Letterbox:** move the HUD above the bars, or make the bars ≤ the safe margin. The bars stay a cinematic
  frame and stop covering controls.
- **Share text per moment:** `share(kind, n)` with one string per kind (quest, zone, best, rank).
- **Return messages:**
  - A welcome-back toast when the vault is ready on load.
  - A frenzy-end toast.
  - A rank-up toast with Share.
- **Tags:** hide a world tag whose box intersects the visible toast.
- **Test:** add a burst step and a mid-beat screenshot to `tests/touch-steps.js`, so the audit covers both from
  now on.

## Not assessed

- Real-phone timing.
- Host-side push notifications: the game has no API for them. The `user:push:newgame:day` quota `[SEEN: CFG
  1244603571]` is platform-side.

## Fix status (2 Dec 2026, same round)

All P0 and P1 items above are fixed in `prototypes/kitty-winter-skate/` `[DESIGN CHOICE]` unless noted.

| # | Fix | Re-test result |
|---|---|---|
| 1 | Toasts carry a priority (3 quest/zone/vault-got/welcome, 2 new best/vault armed/rank up, 1 bounty/pickup/frenzy end). A new toast joins the visible one at once (one line per part, biggest first, at most 3); each part leaves on its own time. Nothing waits in a line. | Burst in en, bn, ar, vi: "Quest clear! … +150 coins" shows within 0.2 s, with Share, in every language. The whole burst is gone after 3.7 s (was 9.5–14 s). |
| 1b | Found in the re-test: the toast was only 180 px wide at 360 px (`left:50%` + `translateX` shrink-to-fit), so a merged toast wrapped into a 9-line block. Now `width:max-content`, so it spans the HUD margins. | 3-part toast is 78–96 px tall at 360x640 bn/ar, no clipping. |
| 2 | `.hud` is now `z-index:4`, above the letterbox (`z-index:3`). The bars stay as the cinematic frame behind the HUD. | Coins, goal, Quests, Jump and Manual fully visible mid-beat in all 4 shots. |
| 3 | Late messages: covered by #1 (no queue outside menus). Messages that arrive while a menu is open wait (max 3, by priority) and show when it closes. | Timeline above. |
| 4 | "New best" only when the new total is ≥ 1.25x the last one told in the session. | Unit tests 24/24. |
| 5 | `share(ctx)` posts text for the moment: quest (named), zone, rank, best. | Code review; host share call is unchanged (`lib.share`, no image) `[STUDIO RULE]`. |
| 6 | A world tag whose box meets the visible toast band is hidden. | en shot: no tag under the toast. |
| 7 | Welcome-back toast when the vault is ready on load (once, with the unlock sound); Frenzy-end toast; Rank-up toast with Share (45 s apart, not from menu or load reads). | Shots `*-rankup.jpg`, `*-welcome.jpg` in 4 languages. |
| 8 | Bounty toast names the bounty ("Bounty: Land 5 Kickflips +60 coins") and plays the quest sound on both paths. | Burst timeline. |
| 9 | Quest toast says "coins". | Shots. |

Still open (P2): `aria-live` on the toast, haptics on zone/vault/new best. Real-phone timing is not assessed.
Evidence: `production/qa/evidence/kitty-winter-skate/notif/`.

## Coordinator review round (2 Dec 2026, ~21:45 UTC)

| Finding | Cause | Fix |
|---|---|---|
| English lines ("Frost Vault: Ready tomorrow", "New best!") in the bn burst shot | The burst script passed English literals; the game's own strings were already in all 7 languages | The script now calls the game's `T()` and the real quest path; all 7 languages re-shot. Also found: the welcome toast named the vault differently from the Vault pill in es, vi, hi, bn, id; now the same name |
| Manual/Jump cut by the bottom letterbox bar | Hard 7 % bars at top and bottom | Bars replaced by a soft edge vignette under the HUD (`[STUDIO RULE]` allows "letterbox bars or a vignette"); nothing crosses a control. The dark strip low in some shots is the rink wall and water in the 3D scene |
| Coins pill stayed 0 while the toast said +150 | The old script called the toast directly without awarding coins | Real path (`quest()`): pill reads 150 in the same frame as the toast, all 7 languages |
| Found in this round: Hindi/Bengali pill labels showed the i-vowel sign (ि) as a dot (मिशन, गियर, তিজোরী) | `overflow:hidden` + `line-height:1` clipped the vowel sign that rises above the em box | `.lbl` gets 0.3 em room above (padding with matching negative margin), layout unchanged |
