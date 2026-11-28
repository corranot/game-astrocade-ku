# Teardown: "Zombies vs Humans with Guns" (Leevai) — GAME_ID 01M71YM4G1BA64TMV0M1Z64T43

Read-only guest study, 28 Nov 2026. Paths below: `index.html` = `/tmp/re/leevai/ws/01M71YM4G1BA64TMV0M1Z64T43/index.html`,
shots = `/tmp/re/leevai/out/01M71YM4G1BA64TMV0M1Z64T43/shots/`.

## Evidence limits (read first)

- **The game logic is encoded by the creator and was NOT decoded.** `index.html:472-475` are four
  `application/x-egg-code` blocks (about 361 KB of the 422 KB page) unpacked at run time by a loader with an
  integrity check and an anti-debugger timer (`index.html:476-523`); line 2 carries a proprietary notice. Nothing in
  those blocks was decoded, dumped or bypassed. So every number that lives in code (rewards, timers, AI, damage) is
  **unknown** unless the game showed it on screen.
- Sources used: the plain HTML markup, CSS and meta tags, the plain `run()` shim, `README.md`, `_meta.json`,
  and live play as a guest (visible DOM text, a clock, screenshots).
- **Live play was only partly possible.** The shared headless machine ran at load average ~30 on 4 cores; the game
  rendered at about 1 FPS and its own clock advanced about 3 game-seconds in 120 real seconds (gift timer went
  5:00 -> 4:57). Four tries. The title, the whole shop (all four tabs) and the round-intro cinematic were captured;
  the night phase, the results screen and a coin payout were **not reached**. No `03` hit/win shot and no `04`
  end-screen shot exist; `03-key-moment` is the round-intro camera beat instead.
- `_meta.json` has no `chat_history`.

## 1. First 10 seconds

- **seen** (`00-first-frame.jpg`): the host shows the thumbnail card over a blurred title while the game boots.
- **seen** (live): game iframe ready 4.2-4.9 s after navigation. A loading bar with flavour stages runs on the title:
  "Building the harbor..." -> "Waking the dead..." (50% at 6.6 s) -> "Lighting the floodlights..." (90%)
  (`index.html` `#ss-stage`, `#ss-bar-pct`). The 3D harbor with a crowd of idle characters is already visible behind
  the title while it loads (`01-title-or-menu.jpg`).
- **seen**: PLAY appeared 46-95 s after navigation here. That is software GL on an overloaded box and is **not** a
  phone number; real time to first input is **unknown**.
- **seen** (markup comments, `index.html:34-36, 445-447`): the creator works on first paint: non-blocking font,
  title zoom set by an inline script before the module loads, three.js fetched while the title is already drawn.
- Taps before play: **1** (PLAY). A second button, SHOP, sits on the title (`01-title-or-menu.jpg`).
- After PLAY: a letterboxed intro cinematic with a progress bar and a "BUILD" caption sweeps over a pre-built sample
  fort (`02-gameplay.jpg`, `03-key-moment.jpg`); CSS has a skip button for it (`.cine .btn.skip`) — **seen** in CSS,
  not seen on screen.
- Tutorial: no step-by-step FTUE was observed. Teaching is by the cinematic caption, a hint line (`#zone-hint`,
  `.feed .fi.hint`), role cards (`.rolecard`) and, on desktop, a key-hint column (`#keyhints`). **inferred** from
  markup/CSS; content of the hints **unknown**.

## 2. Core loop and controls

- **seen** (README, meta description): by day, build a block fort with your crew; by night some of the crew turn
  into zombies; humans hold the fort with guns; infected players switch sides and hunt the last humans as a zombie
  class. Verbs: move, jump, place block, delete block, shoot, swap gun, scope, (as zombie) use class ability.
- **seen** (live HUD at round start): hotbar `WOOD 40 | STONE 24 | GLASS 4 | BRICK | METAL | DELETE`, action button
  `PLACE`, `BLOCKS 40` budget label in markup, coins 0, `DAY 1:00`, teams `10 VS 0`.
- Touch (**seen** in markup): left virtual joystick (`#joystick`), jump button (`#jump-btn`), one large gold action
  button (`#action-btn`, with a cooldown overlay `#action-cd` and ammo count `#ammo-cnt`), gun swap (`#gun-swap`),
  scope button (`#gun-scope-btn`), zombie-class button (`.zclass-btn`), crosshair.
- Keyboard/mouse (**seen** in markup): `Shift Lock` indicator with a SHIFT key cap (Roblox-style camera lock),
  key-hint rows, `kbd` badges on buttons; W moved the character in live play. Full key map **unknown**.
- Layout handles portrait, landscape and short screens (7 media queries) and seven extra languages
  (`html:lang(ar|de|es|fr|ja|ru|tr)` rules) — **seen** in CSS.

## 3. Mid loop (per round)

- **seen**: the round opens in DAY with a countdown shown as `1:00`; the config default says `"round":{"dayTime":90}`
  (`index.html:454`, `_meta.json`). The two disagree; which one the live round uses is **unknown** (the HUD value was
  read during the intro, possibly before the round config applied).
- **seen** (CSS): the phase pill has three states: day, `.night`, and `.blood` (with a horde icon and a
  `bloodpulse` animation), so the night escalates into a final "blood/horde" phase. Lengths **unknown**.
- **seen**: team counter Humans vs Zombies starts 10 v 0 and is the round's scoreboard; own team is marked
  (`.team.mine`). HP bar switches skin when the player is a zombie (`.hp.zombie`, `.vignette.zombie`, `.role.zombie`).
- Win/lose: **inferred** from the description: humans win by outlasting the horde, zombies win by infecting all.
  Being infected does not end the round for the player; they keep playing on the other team.
- Results screen (**seen** in CSS only): a card with a kicker pill, a big headline, a large gold "earn" line with a
  coin icon (40 px, the biggest text on the card), a row of stat chips and buttons. What a round pays: **unknown**.

## 4. Long loop (meta) — numbers read live from the shop DOM

One soft currency (coins), shown top-left in play and in the shop wallet. A new guest starts with **0**.
Shop has four tabs (`05-shop-or-meta.jpg`, `06-shop-skins.jpg`, `07-shop-zombies.jpg`), all **seen**:

| Tab | Items and prices (coins) | Sum |
|---|---|---|
| GUNS (2 slots: MAIN + SIDEARM; three stat bars each) | Glock sidearm free/equipped; Deagle 300; Shotgun 650; P90 900; M4A1-S 1200; AK-47 1500 | 4,550 |
| SKINS (cosmetic) | "Leevai" free/equipped; Polo 150; Y2K 150; Hoops 250; Striker 250; Gridiron 250; Ponytail 300; Hoodie 300; Tracksuit 300; Varsity 350; Goth 350; Pastel 350; Space Buns 350; Afro Hoops 350; Neon Kicks 450; Camo 450; Frost 800 | 5,400 |
| ZOMBIES (classes, each with a one-line power) | Bomber "boom near humans" free/equipped; Snowballer "freezes humans" shown as EQUIP (already owned); Rusher "fast, small boom" 250; Hunter "arrows + marks" 500; Cannoneer "rockets break forts" 600; Gravedigger "new spawn points" 650; Gladiator "katana, no bomb" 1200; Golden (no power text; looks cosmetic) 1500 | 4,700 |
| BLOCKS | Brick: 400 and "x14" for 150; Metal: 800 and "x8" for 400 | 1,200 + refills |

- Total one-time sink: about **15,850 coins** across 6 guns, 17 skins, 8 zombie classes, 2 block types, plus a
  **repeatable consumable sink** (block packs: x14 brick for 150, x8 metal for 400). The pack reading is
  **inferred** from the two prices per row and the count-less BRICK/METAL hotbar slots (CSS `.slot.locked`).
- Gun stat bars (**seen**, bar widths): Glock 48/61/59, Deagle 46/36/80, Shotgun 71/26/45, P90 86/100/60,
  M4A1-S 90/73/100, AK-47 100/69/75 (icons: damage, fire rate, accuracy). Upgrades are clear side-grades, not a
  straight ladder; the main-weapon slot starts **empty** ("MAIN —"), which makes the first main gun (Shotgun, 650)
  the obvious first big goal and the Deagle (300) the first small one.
- Price ladder: first buys 150 (skin) / 250 (Rusher) / 300 (Deagle); mid 600-900; top 1200-1500.
- **Free gift on a timer**: a gift chip in the HUD counts down from `5:00` from the start of play and has a
  separate "ready" state with a hopping icon (`.gift.chip.ready`, `giftHopUi`). **seen** (timer text live, states in
  CSS). Its payout is **unknown**.
- Coin income per round, rounds or minutes to each unlock: **unknown** (not shown before a round ends, logic
  encoded). Planning guess only, **inferred**: with a 5-minute gift cadence and a 150-300 first tier, the first
  unlock is plausibly meant to land inside the first sitting.
- Not found in markup, CSS or live UI: levels/ranks/XP, missions, daily login reward, wheel, streak, battle pass,
  prestige, collections page. **unknown/absent** (absent from the plain page; could exist only inside encoded UI).

## 5. "One more round" triggers

- **seen** (CSS): results card leads with the coin earn line, and its buttons are styled as the primary action.
  Whether the next round auto-starts: **unknown**.
- **seen**: the shop is reachable from the title and from an in-HUD shop button (`.hud .shop-btn`), with the wallet
  always on screen, so the next price is one tap away at any time.
- **seen**: gift countdown always visible during play; it pulls the player to stay until 5:00 and then restarts
  (restart **inferred**).
- **inferred**: the role flip is the strongest pull. Each round is different depending on when you get infected, and
  being infected is a second game (zombie class with its own power), not a game over.
- **seen**: the empty MAIN gun slot at the top of the shop is a standing visible goal.

## 6. Reward pacing

- First 1 minute (**seen**): cinematic beat, a full block inventory handed out for free (40 wood, 24 stone,
  4 glass), a countdown and a team score. Building gives instant visible output.
- First 5 minutes: day -> night -> role reveal -> (blood/horde phase) -> results with coins, and the first gift
  becomes ready at 5:00. **inferred** from phase states and the gift timer; exact times **unknown**.
- 15 minutes: about three gifts and several rounds; unlock cadence **unknown**.

## 7. Content variety

- **seen**: one map (a sunny cargo harbor: cranes, stacked containers, floodlights; `02-gameplay.jpg`).
- **seen**: 6 guns in 2 slots, 8 zombie classes with distinct powers (bomb, speed, freeze, ranged marks, fort-
  breaking rockets, new spawn points, melee katana), 5 block types (wood, stone, glass, brick, metal) plus delete,
  17 skins, 3 round phases, 2 roles.
- Procedural content: the fort is player-built each round, so the "level" is new every time (**inferred**).
- Random events, extra modes: **unknown**.

## 8. Bots / fake multiplayer

- **seen**: the round starts 10 humans v 0 zombies with other characters walking around the player
  (`03-key-moment.jpg`); keywords call it "multiplayer style", and the page has no networking in its plain part.
  The other nine are **inferred** to be bots.
- Names over heads use world labels (`#wlabels`); whether they look like player names: **unknown** (labels were empty
  during the intro). Difficulty tuning and rubber-banding: **unknown**.

## 9. Juice

- **seen** (screens): chunky Roblox/LEGO-like studded blocks with soft shadows, bright saturated palette, bold
  outlined "sticker" UI font (Fredoka), a consistent ink-rim button kit in six colours.
- **seen** (CSS): letterboxed cinematic (`.cine`), vignette that changes for zombies, floating popups (`.popup`,
  0.8 s), a kill/event feed with big and hint variants (`.feed`, 1.9 s rise), toasts, button pop/pulse, coin `bump`,
  blood-phase pulse, gun scope overlay (`#gun-scope`), action-button `.boom` state, animated title (drop + float).
- Camera shake, hit-stop, particles in 3D: **unknown** (not reached live). Sound and music: config has
  `masterVolume 100, musicVolume 30` so both exist; no audio files are referenced in the plain page and
  `asset_map` is empty, so audio is **inferred** to be synthesised or embedded in the encoded part. Haptics: **unknown**.

## 10. Save and return hooks

- **seen**: the game frame is sandboxed without same-origin, so browser `localStorage` is not available to it; saves
  must go through the host `lib` storage (**inferred**). Keys: **unknown**.
- **seen** (`_meta.json`): a leaderboard is configured, higher is better (`"sort_ascending": false`). The metric and
  the submit moment are **unknown**.
- Daily/login logic: none visible; **unknown**.
- Persisting items (**inferred** from the shop): coins, owned guns, skins, zombie classes, block unlocks/packs,
  equipped loadout.

## 11. Share hook

- **unknown**. No share button in the plain markup or on the screens reached (title, shop, round start).

## 12. Tech and load

- **seen**: three.js **0.147.0** as an ES module from jsDelivr through an import map (`index.html:471`); Fredoka
  from Google Fonts, loaded non-blocking. No other external requests in the page.
- **seen**: single HTML file, 422 KB; about 361 KB is the packed game code (gzip inside a custom text encoding), the
  rest is CSS (37.5 KB), HUD markup and inline SVG icons. `asset_map` is empty: no image, model or audio files; all
  art is **inferred** procedural (geometry and canvas-drawn icons such as `#ico-coin`, `#ico-phase`).
- **seen** (config): `"quality":"auto"`, `"dynamicResolution":true` -> an automatic quality tier and resolution
  scaling. Pooling/instancing: **unknown** (the studded block look suggests instanced or merged geometry, inferred).
- **seen**: code protection: packed blocks, integrity hash, debugger-timing check, "file is damaged, play the
  original" screen for tampered copies.

## 13. Astrocade integration

- **seen** (`index.html:458-469`): a classic `run(mode)` shim copies the host `lib` and `gameConfig` onto `window`,
  defaults mode to `'play'`, and parks the call until the game module is ready (`__gamePending` / `__gameRun`), so a
  fast host never calls into a half-loaded game.
- **seen** (console): the host logged "Checking for run function: function" and "IFRAME_READY signal sent".
- Which `lib.*` calls are used (storage, leaderboard, share): **unknown**; only the leaderboard config is visible.

## 14. Creator chat history

- None in `_meta.json`. **unknown**.

## 15. Designed session length (estimate)

- **inferred**: 10-20 minutes per sitting. Reasons: a round is a 60-90 s build phase plus a night and a horde phase
  (about 3-5 minutes total is the likely size); the gift timer is exactly 5:00, which sets the minimum "stay" unit
  and repeats; the shop needs about 15,850 coins for everything with a top tier of 1,200-1,500, far more than one
  sitting, while the 150-300 entry tier looks reachable in the first one. The 428K plays in 18 days and the Players'
  Choice presence fit a game that holds people for several rounds.

## 16. Weak points

- Heavy first load for a feed game: three.js from a CDN plus a 361 KB packed module that must be decoded,
  inflated and compiled before PLAY appears; on a weak device the wait behind the loading bar is long.
- One map only.
- No visible daily reward, missions or rank track; the long loop is shop-only.
- No guided FTUE seen; a building + shooting + role-swap game is explained by captions and hints.
- The 60 vs 90 second day value is inconsistent between HUD and config.
- No share prompt found.

## Top 5 reasons players stay (evidence)

1. **Two games in one round, and death is not the end.** Build -> defend -> get infected -> hunt as a zombie class
   (README; role/hp/vignette zombie states in CSS; 10 v 0 team counter live). No dead time, no "game over" exit point.
2. **A wide, clearly priced shop with four reasons to earn** — power (guns 300-1500), second-role power (zombie
   classes 250-1500), identity (16 paid skins 150-800) and consumables (block packs 150/400). About 15,850 coins of
   one-time goals plus an endless sink (shop DOM, shots 05-07).
3. **A visible standing goal from second one**: the MAIN gun slot is empty and the wallet is always on screen; the
   cheapest items (150-300) are close, the best (1500) are far (shot 05).
4. **A 5:00 free-gift timer in the HUD** that rewards simply staying in the session (live DOM `.gift` = "5:00",
   ready state in CSS).
5. **Player-made content and social fantasy**: every round the fort is different, the crowd of 10 feels like a
   lobby, and the look copies a familiar Roblox-style block world with strong polish (shots 01-03), on a short
   phase clock that keeps escalating (day -> night -> blood).

## What a small team could reuse (mechanic, not code)

- **Switch sides instead of dying.** When the player loses, give them a second role with its own toy, in the same
  round.
- **Short phase clock with a visible escalation**: prepare (60-90 s) -> defend -> final surge, shown as one pill
  with a timer and a two-team score.
- **Four-tab shop on one currency**: power for role A, power for role B, cosmetics, and a cheap repeatable
  consumable; entry price about 150-300, top price about 5x the entry of the same tab; show three stat bars so
  upgrades read at a glance; start one loadout slot empty.
- **A free-gift countdown in the HUD** (5 minutes) with a "ready" animation.
- **Shop button on the title next to PLAY**, and the same shop in the HUD.
- **Title that is already the live world**: the 3D scene with idle characters behind the logo, a loading bar with
  flavour text, then one tap to play and a short letterboxed intro beat with a one-word instruction.
- **Describe each unlock in 2-4 words** ("freezes humans", "rockets break forts") so the price tag sells a new way
  to play, not a stat.
