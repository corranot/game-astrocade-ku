# Dish Stack Frenzy: taps that the player did not make (4 Dec 2026)

**What broke.** On draft 01M90XAD6WKAD1N8CWMKZ3HZJP Larisha saw buttons "tap themselves" and asked for taps that are
1:1 with her thumb.

**Root causes.**
1. The share, upgrade and kitchen sheets (and the load card) now open by themselves at a load break, often while the
   player is tapping. The browser's compat `click` after a touch is sent to whatever element is under the finger at the
   lift; `onTap` also listened to `click`, so a press that began on the play area and lifted on the new sheet's Share
   button fired Share. A quick tap right as the sheet appeared did the same.
2. `hitSlot` preferred a dish matching the stack within an 18 px "forgiveness" over the nearest dish, so a tap slightly
   off a dish could take its neighbour, and the 45 px radius let empty table taps take a dish.

**Fix.** `onTap` fires only for a press that started on that element (`downSeq === pressSeq`; keyboard clicks keep
their own key press); a panel or card that opens arms a 0.3 s guard (`armPanelGuard`) during which a pointerdown starts
no tap. `hitSlot` takes the nearest dish within its own visual radius (27 px at 360 wide, scaled), nothing else.

**Guard.** `tests/ghost-steps.js` step 10 (press before a sheet opens, quick tap as it opens, card under a busy thumb)
and step 11 (taps 12 px off a dish take that dish), run in all 4 finger modes. Red-team line "Nothing pops up under a
busy thumb". Rule in `CLAUDE.md` ("A tap comes only from the player's thumb, 1:1").

**Next games.** Any self-opening UI arms the guard; never pick a world target other than the nearest one.
