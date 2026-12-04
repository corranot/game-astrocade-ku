**A card that opens between press and lift must not swallow the tap** (Reel & Hatch, 4 Dec 2026).
*Broke:* one plain-mode touch audit run failed "HOP OFF leaves the belt by touch": the Golden Run ran out on the
belt and its "GOLDEN RUN OVER!" card hid the HUD after the press but before the lift, so the lift check
(`elementFromPoint` over the button) saw the card and dropped the tap. Three reruns passed, which hid it. *Worked:*
the action button's lift also counts while a card is showing (`html.cutting`). *Guard:*
`STEPS=reel-and-hatch-hopcut.js` presses HOP OFF, opens a card, lifts: FAIL on the old code, PASS on the fix. *Rule:*
a one-off touch fail is a bug (lesson 229): read the failing shot for what was on screen and reproduce it on purpose.
