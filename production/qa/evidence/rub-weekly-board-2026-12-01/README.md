# Rub It Away: weekly board, SHARE on every card, under-5 s flow (1 Dec 2026)

Draft `01M8SMR70XNKKFVWFCZ1QWEVZX` (not published; review fix: the week pill moved from the card's top edge into the card's extra row, so it never covers the picture). Touch audit at 360x780 (720x1560 frame scaled 0.5, CDP touch),
real start flow, three modes: plain, script (a pointerdown never lifted), held (a browser finger held down, so
every later touch is non-primary).

| Mode | Levels by touch | Longest hands-off gap, fix to next picture | SHARE | Board score sent | Errors |
|---|---|---|---|---|---|
| plain (6.5 min run) | 1-72, all | 4.4 s after the finale fix (was 6.5 s at level 60, 15 s only at level 72 = end screen) | yes | every fix | none |
| script | 1-29 | 4.0 s | yes | every fix | none |
| held | 1-29 | 4.1 s | yes | every fix | none |
| held, on the saved draft's files | 1-12 | 4.2 s | yes | every fix | none |
| held, final draft (pill in card), en / id / ar | 1-12 | 4.2-4.3 s | yes | every fix | none |

Every button reached by touch: PLAY, the FTUE spotlight step and NEXT, HINT, SETTINGS and BACK, MAP, MENU, PLAY again,
SHARE, NEXT. Shots: `held-flow-sheet.jpg` (each step, before the pill moved), `held-world-end-card.jpg`; the final
result card in English, Indonesian and Arabic (`card-en.jpg`, `card-id.jpg`, `card-ar.jpg`) with 2x crops of the pill
and the buttons. The white bar on NEXT is its auto-advance countdown, which runs down to the reading-end side.

## Tall-phone fill (draft 01M8SNDN6H48HXYW4QC94ZZEZ0)

- `tall-card-{en,id,ar}-full.jpg`, `tall-play-id-full.jpg`: 360x780 full size, no dead bands; HUD at the top,
  card and buttons at the bottom, frame fills the rest.
- `tall-crop-pill-id-2x.jpg`: week pill, inner padding >= 24 px each side (`w = textW + 56`, text fit to 480).
- `tall-held-id-sheet.jpg`: held-finger touch audit, every step reached by touch.
- Held audit: en/id/ar 12 levels each, longest passive gap 4.2 s; levels 58-70 longest 4.4 s; 0 errors.

## Menu, map and settings fill tall phones (draft 01M8T286W8EK1VHHSZMHHXJ7TN)

- `tall-{menu,map,settings}-id-full.jpg`: 360x780 full size. Menu background covers the screen; top buttons at the
  top edge, bottom row at the bottom edge; map and settings headers at the top, content spread over the height.
- Held audit after the change: en/id/ar 43 levels each, longest passive gap 4.3 s, settings, map, menu and play
  reached by touch, 0 errors.

## Settings panel (draft 01M8T2PD75WDVCS8AC5WAASZ3V)

- `tall-settings-id-full.jpg`: the four rows on one panel (16 px gaps) centred on the garden art; title centred at x 360.
- `crop-toggles-id-2x.jpg`: 176 px toggles; measured ON/OFF word to knob gap 17-27 px (canvas px, 720 wide) in en/id/ar.
- Held audit: en/id/ar 43 levels each, longest passive gap 4.2 s, 0 errors.
