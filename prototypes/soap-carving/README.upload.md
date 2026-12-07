# Soap Carving: Satisfying ASMR

A painted, mobile-first soap-carving craft game. Players use a knife to follow a dotted silhouette, watch curly shavings fall, smooth the edges with a sponge, decorate with glitter and gems, then place the soap in a bath bowl for a customer reaction and 1–3 stars. Some orders hide charms; players can browse finished soaps on the shelf or start a no-fail free carve after six completed soaps.

The original eight shapes, marbles, glitter, gems, golden soaps, charm album, gift boxes, helper hand, seven languages, saved progress and total-stars leaderboard remain in place. After soap six, four winter silhouettes (snowman, penguin, mitten, snowflake) and two seasonal marbles join orders and free carve; their first appearances get a saved NEW badge. After the winter shapes, a Sweets pack (cupcake, ice cream, strawberry, candy) arrives one shape per soap, each with its NEW badge; a returning player meets it at their very next soap. Finished soaps can be shared from the star reveal or their shelf photo with a one-tap share card containing the soap, stars and a smiling customer. Winter carving has icy sparkle accents, frosted marble sheen and a tiny muted-aware jingle.

A gift box fills while playing and opens between soaps, holding by turns a new decoration and coins. Two little tasks sit under the board (make soaps, earn stars, add gems, three-star soaps); a finished one pays coins by itself and the next takes its place. The first soap of each day pays a daily gift that grows over seven days. Five soaps make a set under one strip at the bottom: each finished soap fills a pip around today's soap, a shape and colour that changes every day. The first set of a day brings today's soap into a seven-day album for the week and pays coins; later sets that day pay coins and a gift. The strip also shows the stars earned this week, which is the score on the game's leaderboard, so the board starts fresh every Monday. Every button carries a short word, and the result's next button counts down to the next soap. The very first soap is a short, complete round of about 40 seconds: once the player has carved for a while the knife sweeps off the last of the outside by itself, smoothing and sparkle finish sooner, and the star reveal holds longer on the finished soap and its Share button before the next order comes.

## Code
| File | What |
|---|---|
| `index.html` | Page, fonts and canvas |
| `game.js` | Game flow, input, HUD, share card, sound, save and languages |
| `soap.js` | Soap carving, smoothing, scoring, marble albedo and soap drawing |
| `fx.js` | Shavings, chunks, glitter, foam, sparkles and confetti |
| `sprites.js` | Painted art |
| `ui.js` | Glossy buttons and panels |
| `game_config.json` | Tuning values, shape/marble data and seven-language text |
| `winter.js` | Pure seasonal shape unlock and winter-marble order rules |
| `retain.js` | Pure rules for the play-time gift box, the two little tasks, the seven-day gift, the five-soap set, today's soap and the week |
| `tests/winter-marble.mjs` | Seasonal unlock, free-carve, marble pattern and determinism checks |

Before and after: in the bath, a handle slides in over the finished soap, shows the plain block it was carved from and rests at the bowl's edge. Drag it across to compare; holding it keeps the soap on show until Next is tapped.
