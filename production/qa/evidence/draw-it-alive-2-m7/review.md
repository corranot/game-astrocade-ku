# Fix It Doodle: Pet Rescue: publish candidate, round 2 (coordinator review fixes)

All shots are 360x780 at 2x (720x1560). The game is not published.

## 1. The "/999" on the goal chips

This was not a bug in the game. The shot script set every task's target to 999, so that a task finishing could not pop
up in the middle of a shot. The game itself uses the targets in `game_config.json`: pictures 2/3/5, stars 5/8/12 and
perfect 1/2/3, rising each round.

The script now keeps the real targets and resets each count before every picture. The chips in the shots now read, for
example, "Pictures 1/2" and "Stars 3/5" (`crops/*-goal-chips.jpg`).

The "Pictures n / 60" pill under the stars counts the pictures finished in the save. Each chapter's shots start a
fresh run, so that pill reads 1-5/60 in them.

## 2. Town density, with no collisions

The town now uses three depths:
- **The back lane.** Two of each chapter's five friends live there, right behind the two lawn friends. The lane and
  the lawn never meet on screen.
- **The street.** One friend strolls between the lawn friends.
- **The lawn.** Two friends.

Other changes:
- The back row now has twice as many little houses: 2 of every 3 spots, up from 1 of 3.
- Walkers still stroll the lane.
- The block shrank from 1260 px to 980 px.

Each screen now shows a building, 6-8 houses or trees, and 8-10 residents (`sheet-town-density.jpg`).

`resident-fit.js` checks, on the full street of 60 friends at their real size and stroll:
- no friend in any row comes within 16 px of a building;
- no friend touches a neighbour in its own row.

Result: 0 problems.

## 3. The finale after picture 60

The chapter 12 wall leads to the town, where the Festival Stage rises. The finale then plays in this order:
1. The gold "Town Hero!" medal drops in with a fanfare and four confetti bursts.
2. The line "All 60 friends are home!" appears.
3. The credits roll: every friend with its name, three per row.
4. "Thank you!" appears.
5. "Tap to keep playing" appears, with a tapping hand.

A tap rolls the credits to their end, and a tap at the end plays on into round 2. The finale is saved
(`ftue.hero`) and shows once. The text is in 8 languages.

The run is checked by `hero-shots.js`, which passes. The shots are in `finale/`.

## Checks

| Check | Result |
|---|---|
| Unit tests | 9/9 |
| Full bot playtest | PASS |
| Every picture solved at 360x780 (`ch-shots.js`) | 60/60, no page errors |
| Finale flow (`hero-shots.js`) | 4/4 |
| Town fit (`resident-fit.js`) | 0 problems |
| Town frame cost | p95 4.7 ms at 4x CPU with 74 friends |
| Bundle test | Start 0.6 s, 60 FPS, no errors, share works, saves on hide. Draft `01M8S0TW9FCT4DXKPPFFKCFFHQ`, file sizes checked against the build. |

## Release timing

The coordinator's call stands: the first publish goes no earlier than tomorrow, after the Draw It Alive numbers are
checked. It is not published.
