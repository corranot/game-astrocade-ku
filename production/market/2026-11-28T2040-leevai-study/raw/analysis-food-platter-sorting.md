# Food Platter Sorting (Leevai) - teardown

Game ID 01M8EPCRDF4CGFANHP2BE31AHD. Published 27 Nov 2026, 729 plays at study time, tags cooking / zen / merge / educational.
Observed as a guest on 28 Nov 2026, 360x780 headless Chromium (software GL), nothing sent to Astrocade.

**Method limit (read this first).** The game logic is deliberately encoded by the creator: four
`<script type="application/x-egg-code">` blocks (about 203 KB of the 260 KB page, index.html:540-543), a loader with an
integrity check and an anti-debugger timer (index.html:544-591), and a header that says the work is proprietary
(index.html:2). **The encoded logic was not decoded, dumped or bypassed.** Everything below comes from (1) the plain
parts of the page (markup, CSS, the two plain `<script>` blocks, README.md, _meta.json) and (2) live play: DOM text,
clock timings and screenshots. Numbers that live only in the encoded code (timers, score formula, storage keys, audio
engine) are marked **unknown**. There is no `chat_history` in `_meta.json`.

Marks: **seen** = cited file:line, DOM text read live, or screenshot; **inferred**; **unknown**.

## 1. First 10 seconds
- **seen** Page shows a 3-word logo, a loading bar, then a big PLAY button; no PLAY while loading ("PLAY shows once the
  game has loaded", index.html:438). Loader bar is fed by five real milestones `font, script, boot, table, ready`
  (index.html:515) with a 12 s fallback that shows PLAY anyway (index.html:450, 536). No minimum wait (index.html:512).
- **seen** Timings in headless software GL: game iframe found 3.6-4.0 s after navigation; in-frame loader log
  `script 220, boot 221, font 611, table 1912, ready 5122` ms on a heavily loaded machine; PLAY lit about 6 s after
  navigation on a quiet machine (13-37 s when the machine was overloaded by parallel workers). A real phone GPU should
  be faster: **inferred**.
- **seen** The title screen already shows the real level-1 platter and tray in 3D behind the logo (01-title-or-menu),
  so PLAY only drops the logo; play starts about 0.6 s after the tap (p10 log: play 10.96 s, in game 11.60 s).
- **seen** Taps before play: 1 in-game tap (PLAY), plus the platform's own "Play" overlay on the feed card (00-first-frame).
  The in-game tap also unlocks audio (index.html:446).
- **seen** FTUE: no text. A white glove hand sits on one tray piece (the naan) and that piece's outline on the platter
  glows (02-gameplay). After each placement the next suggested outline glows (03-key-moment at 2/7 in an earlier run).
  No skip button is needed, the hand never blocks input. Touching a piece pops its name ("Banana", "Naan": DOM text).
- **unknown** whether the hand repeats on later platters or after a save.

## 2. Core loop and controls
- **seen** One verb: drag a 3D food from the lower tray onto its matching dark outline on the upper platter. A correct
  drop snaps in with a ring flash and sparkles, the bar at the top counts up (`0/7` ... `7/7`).
- **seen** README: "a quick flick throws a piece to its outline. The spoon shows a hint." Flick worked in some of my
  synthetic-touch tries (2 of 7 placed by flick in one run) but was unreliable at headless frame rates.
- **seen** A wrong drop is never punished: the piece just stays in the tray area, no fail text, no lives, no timer
  (README: "No timer, no fail"; no timer or life element exists in the HUD markup, index.html:471-484).
- **seen** HUD: pause (top-left), a trip pill "India 1/19" (cuisine + platter number), hint spoon with a count badge "3"
  (top-right), piece tally bar (index.html:473-483).
- **seen** Controls: touch drag (CDP touch events moved pieces); README says mouse drag also works. Keyboard: **unknown**.
- **seen** README also says ingredients are "cooked together into real dishes"; the pause sheet has a "cooked" counter
  and the CSS has `.fpCooked`, `.fpRecipe`, `.fpBigPot`. I did not reach a platter with cooking, so how it plays is **unknown**
  (**inferred**: placing the ingredients of a recipe merges them into a dish that gets its own cookbook entry; the
  cookbook shows some tiles marked "+" in the East Asia tab, likely the cooked dishes).

## 3. Mid loop (per platter)
- **seen** Platter 1 = 7 pieces. My bot took 97 s with blind trial drags; a person who sees the shapes needs about
  2-3 s per piece, so roughly 15-30 s for platter 1 (**inferred**).
- **seen** Win: at 7/7 the tray slides away, the camera pushes in on the finished platter, a star and "YUMMY!" banner
  appear, then a dish card (picture, name "Naan", cuisine "India", one-line fact "Soft bread baked on a clay oven wall")
  and a green NEXT button (04-end-screen). No lose state exists.
- **seen** What a platter pays: every placed food is added to the cookbook at once (after 2 placements the India tab
  read `2/25` with Naan and Papadum open and red "new" dots; 05-shop-or-meta), plus +1 to the lifetime "placed" stat
  (pause sheet read "2 placed, 0 cooked"). Finishing the platter unlocks the next one on the map (**inferred** from the
  lock icons on platters 2-19, 06-platter-map).
- **unknown** exact later platter sizes (the tally element is generic `x/N`).

## 4. Long loop (most important)
There is **no currency, no shop, no upgrades, no daily reward, no wheel, no streak, no battle pass, no prestige**
(**seen**: none of these exist in the markup, the CSS class list, or any live screen; the only meta screens are
Cookbook, Platters, Top Chefs and the pause sheet). Retention rests on three collection layers:

| Layer | Real numbers (seen live) |
|---|---|
| World tour (linear unlock) | 19 platters in 9 cuisine stops: India 1-3, Middle East 4-5, Italy 6-7, USA 8-9, Mexico 10-11, Europe 12-13, Brazil 14-15, Southeast Asia 16-17, East Asia 18-19. Only platter 1 open at start; 2-19 show padlocks. |
| Endless mode | "Chef's Mix" tile at the end of the map, locked until the tour is done (README: "then the endless Chef's Mix"). |
| Cookbook (collection) | 208 entries: India 25, Middle East 27, Italy 22, USA 24, Mexico 21, Europe 25, Brazil 23, Southeast Asia 22, East Asia 19. Locked entries show a dark silhouette and "?"; opened ones show the 3D render, name, cuisine and a fact. |
| Leaderboard "Top Chefs" | Top 10 on 28 Nov: 355 (the creator), 212, 199, 155, 129, 129, 123, 109, 108, 88. Higher is better (`sort_ascending: false`, _meta.json). |
| Hints | Spoon badge starts at 3; a ring (`#fpSpoonArc`) around the spoon suggests hints refill over time or by progress (**inferred**; refill rule **unknown**). Arming a hint did not spend one until a piece is helped (badge stayed 3, **seen**). |
| Stamps / passport | CSS has `.fpPass*`, `.fpFinStamp`, `.fpStopStamp`, `.fpBookStamp`, `.fpFinTour`: a passport-stamp reward when a cuisine stop is completed and a tour-complete finale (**inferred** from class names; not reached live). |

Pacing math (**inferred** from the seen counts): platter 1 has 7 pieces and gives 7 of 208 entries (3.4%). 208 entries
over 19 platters is about 11 per platter, so later platters are bigger and/or add cooked dishes. At 2-3 s per piece plus
about 10 s of win screen, the whole tour is roughly 12-20 minutes of play; first unlock (platter 2) at about 30 s, first
new cuisine (Middle East) after 3 platters at about 2 min, typical unlock every 40-60 s, last unlock (Chef's Mix) at the
end of the tour. The leaderboard values (88-355, above the 208 cookbook cap) fit a lifetime counter that keeps growing in
Chef's Mix, most likely pieces placed plus dishes cooked (**inferred**; formula **unknown**). A new guest sees "0".

## 5. "One more round" triggers
- **seen** The end screen has exactly one button, NEXT; no menu, no score table, no choice. NEXT appears after the dish
  card (a short delay), then starts to "rest/breathe" (`fpRest` class added a few seconds later).
- **seen** The win card teaches one thing (dish name + fact), so each clear gives a small "I learned something" reward.
- **seen** Visible next goal everywhere: trip pill "India 1/19", map with the next padlock, cookbook count `2/25`,
  red "new" dots on fresh entries (`.fpNewDot`), silhouettes that show what is still missing.
- **seen** No timers, no gifts, no ads, no auto-restart. Near-miss does not exist (no fail).
- **inferred** The silhouette of the next platter's hero dish on the map tile is the pull: you can see what is next.

## 6. Reward pacing
- **seen** Something good every 2-3 s: each correct drop gives snap ring + sparkles + bar step + a new cookbook entry.
- **inferred** First minute: platter 1 done (7 entries, 1 dish card, platter 2 unlocked). 5 minutes: about 5-6
  platters, into the 3rd cuisine, about 50-60 entries, first passport stamps. 15 minutes: near the end of the tour,
  Chef's Mix about to open. Cadence of cooked dishes: **unknown**.

## 7. Content variety
- **seen** 9 cuisines, 19 hand-made platters, 208 named foods with facts, each a distinct 3D model (25 India
  silhouettes are all different shapes, 05-shop-or-meta). Each cuisine has its own cloth, platter and tray look
  (India: red paisley cloth, brass thali, banana-leaf tray; 02-gameplay) and its own stop icon.
- **seen** Tray layout is shuffled each run (same 7 foods, different slots across my runs); outlines are fixed.
- **inferred** Chef's Mix is procedural (random mix of foods across cuisines), so content does not hard-stop.
- Content repeats only after the 19-platter tour, about 12-20 min (**inferred**).

## 8. Bots / fake multiplayer
- **seen** None. No rivals. The leaderboard uses the platform's real leaderboard API (`getTopNEntriesFromLeaderboard`
  exists on `lib`); names look like platform guest names (SariMars1390, NestTask3256), not in-game bots.
- **seen** Difficulty: platter 1 is 7 large, very different shapes with a guiding hand. Later tuning: **unknown**
  (**inferred**: more pieces and more similar shapes).

## 9. Juice
- **seen** Full 3D scene, soft top-down light, glossy food models with contact shadows, patterned cloth, props beside
  the tray on the title (lamp, cutlery). Snap = white ring flash + small sparkles (03-key-moment). Win = tray exits,
  camera eases in, star + "YUMMY!" banner, card pops in (04-end-screen).
- **seen** (CSS) thump on place (`fpThumpA/B`), wobble "nope" for wrong or locked (`fpNopeA/B`, `fpWobA`, `fpLockP`),
  rising pop text (`fpRiseUp`, `.fpRiseHot`), flying chips to a counter (`fpChipA/B`), stamp slam (`fpStampIn`),
  passport reveal (`fpPassIn`), breathing PLAY button (`fpPlayBreath`).
- **seen** Audio: separate music and sound sliders (defaults master 80, music 45, sfx 75, game_config.json). `asset_map`
  is empty, so there are no audio files; an AudioContext is created on the PLAY tap (index.html:446) -> WebAudio synth
  (**inferred**). Haptics: `lib.haptics` is available; use **unknown**.
- **seen** "Slow & cosy" toggle (class `fpZen`) in the pause sheet: a calmer / reduced-motion mode.
- Hit-stop / screen shake: not seen (it is a zen game).

## 10. Save and return hooks
- **seen** The iframe is sandboxed without same-origin (localStorage throws), so saves must go through
  `lib.saveUserGameState / getUserGameState` (both present on `lib`). Keys and timing: **unknown** (encoded).
- **inferred** Persists: unlocked platters, cookbook entries with "new" dots, placed / cooked totals, language, volumes,
  Slow & cosy.
- **seen** No daily or login logic on any screen.
- **seen** Leaderboard: "Top Chefs", descending, top 10 + own value at the top of the sheet. Metric and submit moment:
  **unknown**; **inferred** lifetime placed (+cooked), submitted on platter clear.

## 11. Share hook
- **unknown / not seen.** No share button on the title, pause, win card or meta sheets I reached. `lib.share` exists on
  the host object; whether the tour finale uses it is unknown.

## 12. Tech and load
- **seen** Three.js r147 as an ES module from jsDelivr via importmap + `modulepreload` (index.html:31-32). Fonts
  Fredoka and Baloo 2 from Google Fonts with preconnect (index.html:33-35). One 260 KB HTML file; about 203 KB of it is
  the encoded, gzip-compressed game module (inflated in the browser, index.html:573, 587).
- **seen** No asset files at all (`asset_map: {}`): every food model, texture, icon (inline SVG) and sound is generated
  in code. Cookbook thumbnails are rendered to canvases (`fpIconCv`) from the same 3D models.
- **seen** `world.quality: "auto"` in config -> adaptive quality tier exists; details **unknown**. Pooling / instancing:
  **unknown**.
- **seen** Protection: integrity hash over three plain page blocks is the decode key, so editing or remixing the page
  breaks it ("This game file is damaged. Please play the original.", index.html:574).
- **seen** UI is DOM/CSS over the canvas with one `--ui` scale variable, `:lang()` font fallbacks and an RTL class
  (`.fpRtl`); 14 languages + Auto (list read live: English, Espanol, Portugues, Francais, Deutsch, Italiano, Turkce,
  Bahasa Indonesia, Hindi, Arabic, Russian, Japanese, Korean, Chinese).
- **seen** Heavy SEO/meta block: title, description, keywords, og/twitter tags (index.html:7-24).

## 13. Astrocade integration
- **seen** Plain `run(mode)` shim that parks the call until the module is ready (`__gamePending`, index.html:429-437);
  default mode `'play'`. It copies `lib` and `gameConfig` to `window`.
- **seen** `lib.log` on window errors (index.html:455). Leaderboard read works live (07-leaderboard). Other calls
  (save state, leaderboard write, haptics, share) are inside the encoded code: use **inferred** / **unknown**.
- **seen** Config exposes only audio volumes and quality (game_config.json); edit-mode handling **unknown**.
- **seen** After the platform's "Play" overlay is tapped the iframe is reloaded (my script's context was destroyed),
  so the game boots twice in the feed; its fast real-milestone loader keeps this cheap.

## 14. Creator chat history
- None in `_meta.json` (keys: game_config, asset_map, persistent_storage_config, game_metadata).

## 15. Designed session length
- **inferred** One sitting of about 12-20 minutes to finish the 19-platter tour (19 platters x roughly 8-14 pieces x
  2-3 s + about 10 s win beat each), then open-ended in Chef's Mix chasing the 208-entry cookbook and the leaderboard.
  Evidence: leaderboard values 88-355 placed-like units mean the top 10 players each placed on the order of 100-350
  pieces, i.e. about 5-20 minutes each at 2-3 s per piece. No timer, no fail and a one-button NEXT mean nothing ever
  ends the session except the player.

## 16. Weak points
- No reason to come back tomorrow: no daily, streak, gift or timed event; once the cookbook is full the game is done.
- No share moment seen; a finished cuisine stamp or full cookbook page would be a natural share card.
- Leaderboard number is unexplained (just a trophy and a number), and a new player sees "0".
- Icon-only title buttons (book, grid, trophy) with no text labels; the hint spoon's refill rule is not explained.
- Zero challenge: no fail, no timer, no combo; players who want mastery have nothing but the count.
- Flick-to-place is finicky when the frame rate is low (seen in headless; may not affect real phones).
- The win card's NEXT comes after a delay, which slows fast players a little.

## Top 5 reasons players stay (evidence)
1. **Zero friction, zero fail.** One tap to play, the real level already visible behind the title, one verb, no timer,
   no lose state (README; HUD markup has no timer/lives). Nothing pushes a player out.
2. **A reward every 2-3 seconds that is also permanent.** Each placed food = snap VFX + bar step + a new cookbook
   entry right away (2 placed -> `2/25` with "new" dots). 208 entries make a long, always-visible checklist.
3. **Visible, themed progression.** "India 1/19" in the HUD, a 9-stop world map with padlocks and silhouettes, a new
   cloth/platter/tray look per cuisine, an endless mode locked behind the tour.
4. **Curiosity + learning beat on every clear.** Silhouette "?" tiles show what is missing; each win card names a real
   dish with a one-line fact; touching a piece shows its name. Fits the "educational" tag and gives parents/kids a reason.
5. **One-button continue.** The end screen offers only NEXT; unlock cadence is about one platter per 40-60 s for the
   whole 12-20 min tour, then Chef's Mix and a lifetime leaderboard keep the count going.

## What a small team could reuse (mechanic, not code)
- Show the real first level behind the title and make PLAY a camera/logo change, not a scene load.
- Make every correct action add to a permanent collection page with silhouettes, counts per category and "new" dots.
- Use a no-text FTUE: a hand on the piece plus a glowing target, advancing only when the player does the action.
- Theme content in short stops (2-3 levels each) on a visible path, with a new look per stop and a stamp when it is done.
- End each level with a tiny payoff card (name + one fact) and a single NEXT button; keep an endless mix locked behind
  the tour so the session has a second half.
- Rank a lifetime, always-growing count on the leaderboard so every placement moves the number.
- Add what this game lacks: a daily platter or streak, and a share card at each cuisine stamp.
- Fill a real-milestone loading bar with a hard fallback so PLAY always appears.
