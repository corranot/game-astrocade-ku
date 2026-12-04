**A session-end card holds one more step without losing its buttons at 360x640** (Dish Stack Frenzy, 4 Dec 2026).
*Broke:* adding the record line, the next-kitchen bar and tomorrow's gift to the wrap card pushed Next Load and Share
off the card at 360x640 (ui-lint FLOW: 14 FAIL, buttons squeezed to 4 px and clipped in all 8 languages). *Worked:*
Coins and This week side by side, the advice line and tomorrow's line hidden under 700 px height (the bold near-miss
stays), and a ui-lint FLOW (`prototypes/dish-stack-frenzy/tests/wrap-flow.js`) that opens the fullest card: 0 FAIL.
*Rule:* every end card change is linted with a FLOW on its fullest state at 360x640 (CLAUDE.md "Always one more step in
view").
