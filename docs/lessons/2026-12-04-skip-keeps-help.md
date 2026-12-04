**Skipping the tutorial skips the dim, not the help; hints must be visible to the gate** (guidance-check on
    HoloPop + Dish, 4 Dec 2026). *Broke:* HoloPop: after Skip on step 1 nothing guided the pack rip, and the Skip press
    itself counted as "move done", so the early hand never came; no mode had a stuck detector; a lost duel gave no
    reason. Dish: the out-of-trips card had no fix and hid the trips upgrade until affordable; the idle hand never
    escalated. Both games' new hands and spotlights were 0x0 anchor boxes, so the gate could not see them. *Fix:*
    HoloPop: stuck help in every mode (6 s goal pop + control pulse, 12 s hand, 22 s spotlight + one sentence; right
    after a skip the hand is up at once and the spotlight comes at 12 s), Skip resets the "move used" flag, a duel loss
    names the lost lane and the card that wins it plus one Try again. Dish: "N dishes left", one how-to line, Extra
    Trips always shown with how to earn it, a spotlight + tip after 15 s idle. The visible parts carry `hint|guide`
    classes, the tip is clamped on screen and the loss line wraps. Both PASS guidance-check with escalation. *Rule:*
    every guide element that has a size carries a `hint|hand|guide` class (an anchor box of 0x0 is invisible to the
    gate); every tip is clamped inside the screen; check the fail screen by eye at 360x780.
