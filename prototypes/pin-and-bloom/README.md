# Pin & Bloom: Water Puzzle

A cozy pull-the-pin physics puzzle for Astrocade (genre: puzzle, casual, all ages). Pull the golden pins in the right order so water reaches Kubo's thirsty sprout. Grow a garden of 60 flowers across three worlds: the sunny garden, moon garden and Snow Garden.

## Why it is fun

- **One-tap controls:** tap a pin and the fluid falls. It works on a phone straight away, with no tutorial text.
- **Real fluid physics:** water, mud, lava and snow are particles. Water plus lava makes steam; heat from lava or that steam melts snow into usable water.
- **Quick wins:** the first bloom comes about 10 seconds after the first tap. After that there is a reward about every 12 seconds.
- **Gentle on mistakes:** a miss shows a funny puff, then the level restarts by itself after about 1.5 s. After two misses a hand shows the next pin.
- **Rewards:** stars, a gold flower every fifth level, a rain party (or snowy flurry in Snow Garden), a shareable garden card, and flowers that bounce and sing when tapped.
- **Three worlds, 60 levels:** the sunny garden and moon garden lead to a snowy winter garden with falling flakes, frosted tanks and scarf-wearing Kubo.
- **Leaderboard and saving:** the total of all stars goes to the global leaderboard, and progress is saved for each player.
- **Light and fast:** no outside assets or gameplay-time network requests. Every picture is painted in code; the adaptive renderer keeps play responsive on phones.
- **Languages:** the in-game words show in English, Indonesian, Spanish or Portuguese, following the device language.

## How to play

- Tap a gold pin ring (a tap within 100 px counts). The pin slides out and the fluid above it falls.
- Goal: each pot gets its water (30 particles, or the `need` of that pot). Then the sprout blooms and Kubo cheers.
- Fluids: water (good), mud (4 particles in a pot make the sprout dirty), lava (burns the sprout; water and lava cancel out as steam), and snow (a soft, settled pile; lava or steam melts it into water). The moon garden's level 21 adds the mud sponge and level 22 the frozen gate. Snow Garden levels 41–60 gently introduce snow, then mix it with familiar fluids.
- Level shapes in `src/levels.js`: one tank, two tanks, three tanks, a lid, a column, two pots. Levels 1–20 are the garden, 21–40 the moon garden, and 41–60 Snow Garden. Level 1 and the one-pin snow introduction at level 41 show the hand.
- Old saves keep their stars, level order and completion data. Completing legacy level 40 unlocks Snow Garden; the only added save value is `snowUnlocked`.
- A miss: time slows to 45 % for 0.5 s, then a bubble over the pot it is about (`potsToBlame(w)` in `src/levels.js`, drawn by `ART.whyBubble` and `R.why`) shows why. Flame = lava, mud drop = mud, crossed-out drop = too little water left, question mark = stuck. The level restarts after `retryDelay`.

## Stars, garden and sound

- Stars for a level: 3 with no miss, 2 with one miss, 1 with more. The best result of each level is saved (`lib.saveUserGameState`).
- The leaderboard score is the sum of all stars, so it only grows (`persistent_storage_config.leaderboard`, higher is better).
- Garden: one flower for each finished level. Every fifth level (5, 10, ... 60) gives a gold flower and a bonus party; Snow Garden adds a soft snowfall party.
- The flower button on the title screen opens the garden. Tap the garden header to switch to the snowy flower rows once level 40 is complete. The last level opens the garden too.
- After each gold-flower party, a poster shows all 60 flower slots and the current star total. Tap **Share** once to send the poster through `lib.share`; **Next** remains available and never waits on sharing.
- Replay from the garden: tap a flower and it bounces, sings and shows a play badge for 2.5 s. A second tap on the same flower plays that level again.
- NEW! teaser: when the next level brings something new (`isNovel(i)` in `src/levels.js`: a new fluid, sponge, ice, more pots, more pins or a thirstier pot), a yellow NEW! sits on the corner of the NEXT button.
- Sound effects and a short music loop are made in code. Music starts on the first tap and stops when the page is hidden.
- Haptics: a tap on a pin pull and a buzz on a bloom (`lib.haptics.play`).

## Settings panel (`game_config.json`)

| Setting | Key | Default |
|---|---|---|
| Gravity | `physics.gravity` | 1800 |
| Pin pull speed | `pins.pullSpeed` | 1800 |
| Win panel delay (s) | `winPanelDelay` | 1.2 |
| Retry delay (s) | `retryDelay` | 1.5 |
| Sound / Music | `sound`, `music` | on |
| Renderer | `renderer` (`auto` or `canvas`) | auto |

Edit mode loads level 1 as a still preview; gameplay is off there.

## Structure

| File | Job |
|---|---|
| `game.js`, `index.html` | entry: `run(mode)`, `window.run` |
| `src/app.js` | screens, input, main loop, save and load, words for each language |
| `src/sim.js` | pure particle fluid, pins, win and lose rules, as one function `simFactory()` with no outside names |
| `src/simthread.js` | the physics thread: Worker, message protocol (snow, sponge and ice state), main-thread fallback |
| `src/levels.js`, `src/geometry.js` | level data for three worlds, solution/bad pin orders, novelty and unlock helpers, sponge targets and snow-pile layouts |
| `src/render.js` | the scene: pictures, panels, text, pins, sprites; also the 2D canvas fallback. The ribbon word is cut to the outline of its letters and set in the middle of the ribbon band |
| `src/gl.js` | WebGL2 backend: quads, tinted dots, and a four-channel water/lava/mud/snow liquid shader |
| `src/fx.js` | particle pool (256) and screen shake |
| `src/art.js` | art drawn in code: Kubo/scarf, sprout, flowers, sponge, ice gate, snow piles/background, star, ribbon, miss bubbles, hand and garden life |
| `src/audio.js` | sounds made in code |
| `src/performance.js` | adaptive fluid quality |
| `src/font.js` | Fredoka Bold (OFL 1.1), embedded |

## Checks

- `node tests/game.test.mjs` plays all 60 levels headless at 1/60 s. Every solution wins; each Snow Garden level contains and melts snow. It checks direct lava and steam thawing, the level-41 one-pin tutorial, legacy level-40 unlock derivation without mutating old save fields, the sponge regression, and the frozen-gate regression.

## Upgrade plan (meta-prompt, 2026)

Role: a senior team from a top casual-puzzle studio. Goal: more players stay past the first minute and come back, with no bug and every layout pixel-checked. Rules: one phase at a time; each phase ends with the tests green and a screenshot check on a 720x1280 touch phone.

| # | Phase | Status |
|---|---|---|
| 0 | Safety net: headless tests for all 60 levels | done |
| 1 | Ribbon text set in the exact middle of the band | done |
| 2 | Replay any finished level from the garden (tap, then tap again) | done |
| 3 | NEW! teaser on the win panel when the next level has something new | done |
| 4 | Clear misses: a bubble over the sprout shows why it lost (flame, mud drop, crossed-out water drop, question mark) | done |
| 4b | A short slow-motion replay of the miss | planned |
| 5a | First new toy, mud-filter sponge: absorbs mud so water can reach the sprout | done |
| 5b | Ice gate, melted by lava | done |
| 5c | Seed and hinged pin toys in later puzzles | planned |
| 6 | Bonus goals: "no mud drop", "fewest pins" for extra stars | planned |
| 7 | Daily puzzle with a streak counter (date seed, saved state) | planned |
| 8 | Unlockable looks: hats for Kubo, pots, flower kinds bought with stars | planned |
| 9 | Accessibility: lava and mud differ in pattern, not only in colour | planned |
| 10 | Editor mode: drag tanks, pins and pots to make new levels | planned |
| 11 | In-game art matched to the cover style (Kubo, stone tower) | planned |
| 12 | A play test with 3 to 5 real children, then tune the hard levels | owner |

## Test hook

`window.__pin` gives `ready()`, `S`, `LEVELS`, `loadLevel(i)`, `startBonus()`, `mergeState(state)` (save migration test), `pull(i)`, `threads()`, `useMainThread()`, `backend()` and `force2d()`. A browser check can load a level and pull its `solution` pins in order to reach the win panel.

## Zero assets

- `asset_map.json` is empty. Every picture is painted in `src/art.js` (owner 2026-11-17: "pake 0 aset sepenuhnya").
- The font (Fredoka Bold, OFL 1.1) is embedded in `src/font.js`; no asset downloads occur during play.
- Kubo is a puppet of 12 parts. He breathes, blinks, looks at the hint pin, points, waves, cheers, waters and reacts to a miss.
- A sprout grows and opens its leaves. A flower opens petal by petal. Seven flower kinds differ in colour and petal count.
- The backgrounds are painted once from a fixed seed. Clouds, grass, butterflies and fireflies move.
- No code path loads a picture.

## Plan for 600 seconds (target: a child does not leave)

| Time | What the child gets |
|---|---|
| 0:00 to 0:10 | One tap starts level 1. One pin, a hand that points. The first bloom, stars and Kubo's cheer. |
| 0:10 to 1:00 | Levels 2 to 4: mud, "choose the water", three tanks. A reward about every 12 s. |
| 1:00 to 2:00 | Levels 5 to 8: a lid (two steps), lava, steam. After level 5: the first rain party and a gold flower. |
| 2:00 to 3:30 | Levels 9 to 12: "do not touch", two sprouts. After level 10: a rain party. |
| 3:30 to 5:00 | Levels 13 to 20: mixes of all toys. Rain parties after 15 and 20. The first half of the garden is full. |
| 5:00 to 5:15 | A new world: the moon garden (night, a moon, fireflies). |
| 5:15 to 9:30 | Levels 21 to 40: the moon garden, sponge and ice gate. A rain party after each fifth level. |
| 9:30 to 10:00+ | Snow Garden levels 41–60 introduce thawable snow, then mix it with familiar fluids. |
| After a gold party | A garden-card preview offers Share or Next; sharing is optional. |

- A miss costs 1.5 s and never shows a panel. After two misses the hand shows the next pin.
- A rain party cannot be lost: tap a cloud three times and its sprout blooms.
- The former 40-level game needed 161 s of pure flow in the solution runner; the 20 Snow Garden additions are covered by the current 60-level automated solve tests.
- Not measured: how long a real child stays. Only real plays can show that.

## Renderer

- `renderer: "auto"` in `game_config.json` uses WebGL2. `"canvas"` forces the 2D canvas.
- With WebGL2 the particles are drawn as soft blobs into a 360x640 field. Water, lava and mud use RGB; snow uses alpha. A shader cuts the field at one level and adds the outline, rim, foam and shine.
- The game changes to the 2D canvas by itself when WebGL2 is slow. On the title screen: under 50 fps for 0.7 s. In a level: under 42 fps for 2 s sets a flag, and the change happens when the next level opens, behind the iris. A device without WebGL2 starts on the 2D canvas.
- With WebGL2 the cavity and the rim are drawn as a box around the level shape, and the liquid shader runs only inside that box (scissor).
- The 2D canvas draws the liquid from a 90x160 field and skips glows, small pulses and small sways.
- `window.__pin.backend()` gives the active backend. `window.__pin.force2d()` changes to the 2D canvas.
- The test browser has no GPU, so only the 2D canvas speed can be measured here.

## Layout rules (tidy pass 2026-11-17)

- The top band (y < 190) holds the moon (night), level sign, restart button and (in Snow Garden) sparse falling flakes.
- The lower right corner belongs to Kubo. Decorations stay in the side margins and the lower left.
- Each pin ring is at least 30 px inside the screen and at least 20 px away from the next pin.
- A miss has no panel, so there are no "lose" texts, sounds or buttons in the code.
- The win panel draws one Kubo and the real flowers of the pots, bright over the dim layer. The scene Kubo is not drawn under it.
- The NEXT button (x 150 to 510) stays clear of Kubo (x 550 to 700).
- In the garden Kubo stands beside the sign, clear of every flower place.
- Kubo's open mouth is one shape (flat top, round bottom, teeth, tongue). In the miss pose both hands are in front of the head and the can is not drawn.
- On the title screen the sun, clouds and butterflies are drawn before the logo, so nothing covers the game's name.

## Cinematic look (2026-11-17)

- Colour script: the sunny/moon worlds keep their original five-level looks. Levels 41–60 use the new snowy garden, frost and winter light. Each baked look is kept to one background at a time.
- Light: with WebGL2, four sun rays and 14 dust motes are drawn with additive light in the day looks.
- The level shape has a soft shadow on the lawn, down and to the right.
- Camera (WebGL2 only): a push at the start of a level, a small punch on a pin pull, a push-in on the flower on a win, and a slow breath on the title screen. The HUD and the panels do not move.
- Time slows to 45 % for 0.6 s when the water arrives.
- The 2D canvas has no camera moves and no additive light.
- A level opens like a camera iris from the sprout (WebGL2). The 2D canvas uses a short dark fade.
- With WebGL2 a shine runs along each pin.
- The sun rays are weak (alpha 0.03 to 0.09) so that the picture does not turn pale.

## Threads (owner rule 2026-10-12)

- Off the main thread: the whole physics step (particles, walls, pins, pot rules, win and lose).
- On the main thread: input, drawing, sound, save.
- The Worker is a classic worker from a Blob URL (a `data:` URL when the Blob fails). Its code is the text of `simFactory()`.
- One message goes to the Worker each frame (the number of fixed steps, at most 6) and one comes back.
- The position buffers (`x`, `y`, `alive`) are transferables that travel back and forth. Snow particle types are sent only on thaw; no new physics buffer is allocated each frame.
- When more than 2 answers are missing, the frame sends no new steps. The game then runs slower; work does not pile up.
- Boot probe: no answer in 1.5 s, an error, or no `Worker` gives the main-thread mode. `lib.log` gets one line. The level starts again.
- `window.__pin.threads()` gives `worker` or `main`. `window.__pin.useMainThread()` forces the fallback.
- Not in a Worker: drawing (`OffscreenCanvas`). It is adopted only when a phone measurement shows a need.

Measured in the test browser: the existing physics Worker remains enabled with snow melt counters and type updates; unit tests solve all 60 levels. The software-GPU harness uses the existing Canvas fallback when its frame-time probe requests it.

## Phone emulation (2026-11-17)

Run in five device profiles (Moto G4 and Galaxy S5 at CPU 4x, Pixel 5 at CPU 2x, Galaxy S9+ and iPhone 12 at CPU 1x), inside a host page with the game in `sandbox="allow-scripts allow-pointer-lock"` at 720x1280, scaled to the screen, with real touches. The test browser has a software GPU, so WebGL2 is slow there.

- The check passed when each device starts on a tap, wins level 1, has 30 fps or more in play, flow and the win panel, and no frame longer than 250 ms in the flow. `BROKEN=1` does not pull the pin and must FAIL.
- Result 2026-11-17: all five devices pass with 60 fps and a worst frame of 17 ms. The renderer changes to the 2D canvas on the title screen.
- Before the fix the WebGL2 path ran at 19 to 23 fps there, and the change of renderer froze the game for up to 1.5 s in the middle of level 1.

## No micro-stutter (owner rule 2026-11-17)

- Rule: no frame is longer than 20 ms because of the game.
- The check plays boot, title, levels 1 to 6, a miss, the rain party and the garden on two phone profiles (Pixel 5, and Moto G4 with CPU 4x).
- All pictures are made during boot, behind the loading screen.
- The next level is built while the player thinks. One small part is built in one frame (`cavitySteps`, `buildLevel`).
- A frame with an event (a win, a star, a save) does no building.
- The renderer is chosen during boot. A change in the game goes through the loading screen.
