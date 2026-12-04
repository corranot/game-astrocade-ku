# Owner complaints checklist

Every item below is something Larisha has already had to point out once. Before a game or an
update is called ready, check the build against each line at full size on her phone shape
(tall narrow, about 360x780) and with 2x crops of every control and text. Add a line whenever
she raises something new.

- [ ] **Full touch playtest audit.** Played start to finish at 360x780 with real touch input (touchstart/pointerdown),
      from the real start flow through FTUE, every button, result and next level; nothing blocks taps; a shot of each step.
- [ ] **Text on everything.** Every icon, button, goal, pickup, guide and tutorial step has a short label.
- [ ] **Tidy HUD grid.** One 8 px grid, equal margins and gaps, shared heights, aligned centres.
- [ ] **Tidy text inside buttons.** Equal padding left and right, content centred, one colour and
      weight family, readable sizes, icons and numbers in aligned columns from row to row.
- [ ] **Panels fit their content.** No large blank area under a short list.
- [ ] **1:1 controls.** The character goes exactly where the thumb points, also during camera beats.
- [ ] **Audible music.** Background music can be heard on a phone speaker, under the effects.
- [ ] **Layered effects.** Each interaction has particles, impact, sound and a reaction, not one flat puff.
- [ ] **Cinematic key moments.** Each key moment has a staged camera beat that never blocks input.
- [ ] **Active characters.** Nobody stands like a statue; everyone looks, fidgets and reacts.
- [ ] **Guidance from the hero to the goal.** Never an arrow pointing from the goal back at the hero.
- [ ] **FTUE.** An interactive spotlight tutorial that advances on the real action and can be skipped.
- [ ] **Fast first load.** A playable first frame in about 2 seconds on a mid-range phone over 4G.
- [ ] **Hero always framed.** After camera changes, cinematics and at the far corners of the level.
- [ ] **No clipping.** No body part, hat, passenger or prop passes through another; no text cut off.
- [ ] **Goal is clear at first sight.** A first-time player sees what to do without reading a wall of text.
- [ ] **UI lint clean.** `node tools/ui-lint.js prototypes/<game>/` shows 0 FAIL (8 languages x 3 phones).
- [ ] **Checked on the real draft.** The exact uploaded build was pulled back and run, not only local files.
- [ ] **Joystick 1:1.** `node tools/joystick-check.js prototypes/<game>` PASS: travel on screen follows the thumb at 24 angles, also after the camera turns.
- [ ] **Smooth on every device.** `node tools/perf-gate.js prototypes/<game>` PASS (4x CPU frame budget, DPR cap, adaptive tiers); real-device read when asked.
- [ ] **Tap outside closes panels.** `node tools/panel-close-check.js prototypes/<game>` PASS: every panel closes on an outside tap that reaches nothing under it.
- [ ] **Special FTUE + guidance.** `node tools/ftue-check.js prototypes/<game>` PASS: spotlight, learn by doing, skip, never repeats, goal line or guide after.
- [ ] **Metadata relevant.** `node tools/metadata-check.js <list_my_games.json>`: no FAIL; WARNs answered.
- [ ] No generic look: cover the title and the game is still recognisably its own; signature palette, silhouette, shape language, styled HUD/fonts/VFX (aaa-studio-standard 5.6). (Larisha, 3 Dec 2026: "aku tuh gak suka visual game2ku generik")
- [ ] Work only on games still getting traffic; name the plays delta and its source first (aaa-studio-standard 10.6).
- [ ] Private game (not Jelly) or new game: very critical red team this round, zero open P0/P1 (aaa-studio-standard 10.7).
- [ ] **No finding repeats.** `node tools/findings-check.js prototypes/<game>` PASS and every line of `docs/red-team-checklist.md` checked; a new finding gets a lesson plus a check the same round (`.claude/rules/learn-from-findings.md`). (Larisha, 4 Dec 2026: "kamu harus selalu belajar dari semua temuan supaya gak terulang lagi kedepannya")
- No full-screen colour tint or edge glow for a game mode (Fever etc.); show it on the HUD control instead (Larisha 4 Dec: "aku gak suka layar jadi kuning gitu kalo fever").
- Share must send a card image (title, live scene, key numbers), not text only (Larisha 4 Dec: "kalo share kenapa gak ada kartunya?").
- [ ] RTL languages flip only the text, never the layout: action bar, chips, icons and card composition stay as in English (lesson 2026-12-04-dish-rtl-text-only-share).
- [ ] Share at peaks is a dismissible sheet (preview, Share, Later), never only a small chip, never auto-share (lesson 2026-12-04-dish-notices-share-pacing).
- [ ] A tap comes only from the player's thumb and lands 1:1: no sheet or card that appears mid-tap takes the press, no world tap picks a neighbour (Larisha 4 Dec: "masih ada yang tiba2 suka ke tap sendiri"; lesson 2026-12-04-dish-popup-ghost-tap).
- [ ] The cover is built from a real in-game render and matches the gameplay a player sees first (Larisha 4 Dec: "thumbnail nya juga kok gak mirip sama gameplay nya sih?").
- [ ] Swipe and slide never misread: a swipe from an item picks nothing, one tap moves one item, nothing pokes through a tray (Larisha 4 Dec: "ghost touch di espresso, nembus di upper tray, swipe & slide harus lancar tanpa kesalahan").
- [ ] No flicker where surfaces meet (z-fight scan passes), the 3D is never blurry (DPR up to 2, buffer follows its box), and an open panel shows a clean dim with no murky HUD circles above it (Larisha 5 Dec: "ada kedip2 z-fighting", "yang tiba2 suka ngeblur", "ada bulet2 gak jelas dibagian atas").
- [ ] The title says what the player actually does and sees: the hero, the action and the setting a player meets in the first seconds, with no word that suggests a different game (Larisha 5 Dec: "menurutku judul game ini gak cocok sama isi gameplay nya"; "Kitty Winter Skate" read as a cat ice-skating, the game is a kid skateboarding in a snow park; lesson 2026-12-05-kitty-title-dish-standard).
