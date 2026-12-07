# Bus Telolet — Studio Upgrade Meta-Prompt

You are a senior team from a top mobile studio upgrading Bus Telolet: an Indonesian arcade bus-driving game.
Work in phases. Each phase has to be finished, tested, and checked on screen before the next one starts.
Never change the thumbnail. Never break the save data, the leaderboard, or any of the 7 languages.
Every change must keep: no console errors, a 720×1280 portrait layout, buttons at least 96 px, and full touch play.

| # | Phase | Explicit goal | Done when | Status |
|---|-------|---------------|-----------|--------|
| 0 | Verify open gaps | Rain-on-lens overlay and boss banner actually appear in play | Seen in browser screenshots | ✅ verified |
| 1 | Visual QA | Title, garage, ranking, missions/album, settings, pause, HUD and results are all clean and aligned | Screenshot pass, no overlaps | ✅ passed |
| 2 | 10-second hook | A new player moves on the first DRIVE tap and gets an automatic musical TELOLET + cheering crowd before 15 game seconds; returning players keep the early crowd | Fresh-save browser simulation triggered the cue at 9.52 game seconds with WebAudio running | ✅ |
| 3 | Reason to return tomorrow | Daily streak bonus on the first shift of each day (Rp 1.000 × day, max 7), reset after a missed day | `streakNext` tests pass, banner shows | ✅ |
| 4 | Accessibility | A stop's colour is never the only cue: each colour also has a shape (▲●■◆) on the seats and on the next-stop dot | Glyphs visible in HUD | ✅ |
| 5 | Feel and moments | Near-miss chains, engine rumble, speed lines, pooled horn-wave rings/music/confetti/wheel dust & rain splashes, bouncing passengers, coin fly-to-wallet, daily route scenery, waving crowd | Tests + phone-sized screenshot pass | ✅ partial; current browser shows waves/notes, real 60fps on phone still unmeasured |
| 6 | Card and discovery | Honest, specific description of the hook | Metadata updated | ✅ (earlier round) |
| 7 | Code health | Separate runtime from page; put active, pure game rules and save migration in a testable module shared with the runtime | Production bundle runs; tests import the same rules | ✅ Active path extracted: `game.js` runtime; `game-logic.js` DOM-free rules (save defaults/sanitizer, pacing, encounter router, pitch ramp, near-miss, stickers, boss ladder, streak, events, stop glyphs); tests import the same implementation. The production composer strips `type=module` and leaves static imports unbundled, so ordered classic scripts + UMD are used for compatibility. Unused legacy prototypes remain unaudited; do not move them until activated. |
| 8 | Performance on low-end Android | Pool VFX, shed effect particles before resolution, keep pixel ratio capped, measure load/FPS and optimize assets on a cheap phone | ≥ 50 fps, load < 5 s on a physical phone | 🟨 effects-first adaptation added (`PERF.fx`), pixel ratio is capped at 1 and scenery is merged; actual phone measurement and asset lazy-load remain |
| 9 | Audio identity | Keep the 6 existing musical horn patterns, auto-demo on first crowd, louder crowd cheer scaling; optional authentic samples / conductor / dangdut need creator audio approval | Creator approves the sound | 🟨 built-in synthesis and cue improved; sample recording/approval remains |
| 10 | Economy and difficulty | Tune upgrade prices against earnings per shift and rival difficulty, using real player data | Funnel data reviewed | ⏳ needs real players |
| 11 | Localization review | Native speakers check hi / vi / es / bn / ar | Sign-off per language | ⏳ needs native speakers |
| 12 | Live events and shareable moments | Existing Mudik / Merdeka / New Year events plus opt-in Daily Route scenery and one-time daily bonus; big combo/boss polaroid uses built-in share | route payout once/day, thumb-friendly share sends image + combo/boss copy | ✅ including event-only livery "Merah Putih"; share and daily payout verified |

Phases marked ⏳ either need things a code change can't supply (real devices, real players, native speakers, creator taste) or are big, risky refactors that need their own round.
