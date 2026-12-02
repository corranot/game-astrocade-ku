# Draw It Alive: star leaderboard (draft 01M8SK3XFME3EZN2EGWP5C0BCJ, 1 Dec 2026)

Real-touch audit at 360x780 with `prototypes/draw-it-alive-2/touch-check.js` on the saved upload set, pictures 1-6,
every play-screen button, sticker book, language, wall, wall card, wall next. Three modes, 0 failures each:

- `PLAIN=1`: an ordinary phone.
- default: a script pointerdown that never lifts (lost finger lift).
- `STUCK=1`: the browser holds a finger, so every later touch is non-primary.

New checks: wins post a growing star total to the leaderboard (`[3,6]` after pictures 1-2), and a tap 3 s into a
celebration moves on (the longest forced wait is `skipAfter` 1.8 s, 2.8 s with the daily gift; under the platform's
5 s input heartbeat). `sheet-held.jpg` is every step of the held run.
