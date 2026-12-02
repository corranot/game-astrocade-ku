# Held-finger touch audit, 2 Dec 2026

Fix drafts for buttons that went dead when the browser kept a finger down (a lost lift makes every
later touch `isPrimary: false`, and such a touch fires no `click`). Each draft adds the capture-phase
click replay; Giant Snowball also lets a new finger take over steering.

Method: `tools/live-play.js` on the live served page (`tools/live-capture.js`) with the draft's change
applied, 360x780, real CDP touch, in three modes: plain, stuck (a scripted pointerdown that never lifts)
and held (finger 0 down for the whole run). Each run: load, first tap, about 25 s of taps and swipes, a
tour of every visible DOM button (closing the panels they open), 70 s more play, a second button tour
(result screens), 15 s more play. Each button tap counts its click events (0 = dead, 2+ = double fire).

Result: 45 runs (15 games x 3 modes), 0 page errors, 0 double fires. One dead set was found and fixed:
Punch Tower's pause menu toggles are `div[role=button]`, so its shim now covers `[role=button]` too
(re-run: 0 dead). 50 Ways Squash's SKIP acts on pointerdown and hides itself, so it reports 0 clicks in
plain mode by design.

Sheets (`<game>-held.jpg`) hold every shot of the held-mode run in order. The bot reached a round result
in Giant Snowball (Retry, Next, shop), Snip It (Again), 50 Ways Squash (Next) and Pixel Blast (perk
pick); the other games were played through their core loop and every visible button.

3D Date Stylist and Snip It needed no change: their tap handlers already work for non-primary touches.

| Game | Draft |
|---|---|
| Paint Peekaboo | 01M8SNE9M0R8NR9ZA352HS34BM |
| Hero Bridge Royale | 01M8SNFBE0DRE0SM3ZPX032HP6 |
| Giant Snowball Smash | 01M8SNGPWEXM5W5M3S5VA2BSNV |
| +1 Mega Hammer | 01M8SNPKZERX29Q5MRGHNMB26T |
| Pixel Blast | 01M8SNPNNZMCHCJ0WWS55HQ011 |
| 50 Ways to Squash | 01M8SNPQGJMV5NXQGJW04EGX4Q |
| Candy Mine Vacuum | 01M8SNPSNMJMT3GW2AHYFYZP77 |
| Mega Aura | 01M8SNPW5FGA7228DRB7HW50Z1 |
| Punch Tower | 01M8T40RES8EP3QD6G925VGYK8 |
| FLOW STATE | 01M8T1Q2JMWMEG92X5VBX2XH57 |
| Juice Face Slice | 01M8T1Q4RDZ2F9GC7054ZXMXB0 |
| Titan Gates | 01M8T1Q7HCDDZZ32QKZ024G7Q9 |
| Kebab Street Tycoon | 01M8T1QAYT1FB27K9Q88SMEA26 |
| Bicep Clash | 01M8T1QDEA3162WNEZP6QXTT99 |
