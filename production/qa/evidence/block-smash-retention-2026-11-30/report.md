# Block Smash Crew: retention round (30 Nov 2026)

Draft `01M8N7EQFTXMK5SSS0J6J0K3SR` (saved 03:18 UTC, pulled back and byte-identical). Not published. Live stays
`01M8M1V9Y0TZE8H4A41MWJXV7V`. Earliest publish by the 24 h rule: 30 Nov ~16:30 UTC, after coordinator review.

## Why this scope
The game already has missions, a daily gift, a daily ×2 challenge, a 30-level shop per tool, an album, boss
buildings and a share card. Its sessions are the deepest on the account (p50 115 s, 43% over 2 min). So no new
system: the round makes the existing hooks visible at the two moments a player can leave (the result card and the
level start) and adds the missing day-two reason.

## Changes
1. **NEXT names the next building** (result card): "Up next: Candy Shop"; before a boss a crown and "BOSS: Toy Factory".
2. **Level card tag** (one, most important first): DAILY ×2 > BOSS BUILDING! > FREE GIFT TOMORROW! > BOSS NEXT! > NEW BUILDING!
   - FREE GIFT TOMORROW!: once a calendar day, on the first level card after a result card. Day one gives no gift,
     so a new player never learned the daily gift exists.
3. **Walk lesson fix:** walking forward hit the intro tower's rubble at 1.7 m (lesson needs 2 m), so the hint stuck. A
   second of pushing the stick now counts.
4. Repo synced with live first (25 Nov wish + 27 Nov edit were only on Astrocade).

Not touched: cover, first frame, first tap, intro, economy, controls. Load: bundle 363 KB, start 2.3 s headless (same path).

## Evidence (360x780, dpr 2)
`/mnt/project-files/block-smash/retention/`: `en|id|ar-00..06-*.jpg` full frames, `*-crop2x.jpg` per control,
`crops-*-sheet.jpg`, `next-button-7-langs.jpg`.

## Checks
logic.test 228/228 (8 new), first-crash test ok, journey en + id all pass (updated for the tower intro, +3 checks),
look.js 7 languages no fail, checks.js no fail, feed bundle test `fail: []`.

## Complaints checklist (touched screens)
- Text on everything: every new tag has icon + words; NEXT line has words. OK.
- Grid / text inside controls: NEXT line centred inside the button, ≥ 8 px from its edges (journey check); tags reuse the existing pill. OK.
- Small text: NEXT line 27 units = 13.5 px at 360 wide. OK.
- FTUE: walk step no longer stuck; spotlight steps unchanged. OK.
- Fills the screen at 360x780: **no**, 70 px bands above and below (pre-existing, not in this round).

## Scorecard (touched UI only, 1-10)
Readability 9, hierarchy 9 (one tag, one line), consistency 9 (house pills and colours), localisation 9 (7 languages,
RTL checked), motion 8 (reuses the card's slam), clutter 9. Art of the 3D world unchanged.

## Risks
- The gift tag promises tomorrow's gift; the gift is real (`dailyGift`), but a player who opens the game on a new
  day gets it at start, not from the tag.
- Real-phone feel and fonts not measured; effect on D1 unknown until after publish.
