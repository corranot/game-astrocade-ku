# Dish Stack Frenzy: AAA UI/UX and feel pass (3 Dec 2026)

Private game `01M8WATJ9SFS7MNGB9XRKRMQ8K`, new draft `01M8Y3JVZX14G7H3REF54JCM37` (not published, no thumbnail).
Gameplay, rules and tuning are unchanged; this pass is look, motion and sound only `[STUDIO RULE: Game Quality Standard]`.

## What changed
| Area | Change |
|---|---|
| Design tokens | Motion tokens (`--t-enter` .24 s, `--t-exit` .14 s, `--spring`, `--out`) and a lip colour per control family on the existing `--u` 8 px grid. |
| Buttons and pills | 3D candy anatomy: inner top highlight, bottom lip in the control's own darker hue, soft drop shadow, embossed label shadow. Every button sinks 3 px onto its lip on the press (class set on pointerdown, so a lost lift still shows it) and springs back. |
| Numbers | Coins and trips roll to the new value (0.55 s ease-out, soft ZzFX tick); the pill bumps, its icon flips, and the small label shows `+N` (mint) or `-N` (coral) for 1.1 s in place, so nothing floats over the tile row. Trips at 1 or 0 pulse coral. |
| Icons | Fever star wiggles when ready and spins during Fever over a shimmering fill; highlighted tiles (Upgrades, Vault) hop. Upgrade rows got their own icons (hand, plate, spark, gem, magnet) in badges; bounty rows got badges. |
| Toasts | Priority queue (warnings > rewards > hints; a higher one cuts a lower one short), an icon per kind, slide-and-pop enter, fade-up exit, its own sound. |
| Reward moments | Load-clear card: shine sweep, stars pop one by one with rising sparkle notes. Combo card counts its points and coins up from zero; its lines pop in staggered. Bought upgrade row flashes gold. |
| Transitions | Menus and the shift card fade in with a spring pop and rows sliding up in a stagger; closing plays a 0.14 s fade on an inert copy (taps never wait). Re-renders do not replay the entrance. |
| Juice | Shared kit `JuiceDirector` trauma shake (max 0.05 world units, 0.01 rad roll) on spills, Fever start and x2+ stacks. Shared kit ZzFX presets for UI tap, toast, coin tick, upgrade, error and menu whoosh. |
| Fix found on the way | Centred elements (`translateX(-50%)`) drifted sideways while popping with `scale`; `transform-origin:0 0` fixes toast, card and tutorial ring (lessons-log 201). |

Shared kit files `tools/kit/fx-juice.js` and `tools/kit/audio-synth.js` are copied byte-identical `[STUDIO RULE: aaa-craft-kit]`.
Fonts stay Baloo 2 / Baloo Da 2 / Baloo Bhaijaan 2 (Latin, Vietnamese, Devanagari, Bengali, Arabic) with Noto fallbacks.

## Gates
| Gate | Result |
|---|---|
| `node tools/ui-lint.js prototypes/dish-stack-frenzy/` (8 langs x 3 phones) | 0 FAIL, 42 WARN (tap-44 on 36-41 px secondary buttons, goal-line AA contrast 3.76:1, 9 px bar gap at 412x915; all pre-existing) |
| Touch audit 360x780 (`tools/touch-audit/audit.js` + `tests/touch-steps.js`) | plain, stuck, held, reuse: 30/30 each, 0 page errors |
| Touch audit 360x640 | plain, reuse: 30/30 each |
| Pulled draft `01M8Y3JVZX14G7H3REF54JCM37` | file sizes match the upload set byte for byte; `tools/astrocade-bundle-test.js` on the pulled files: started, 0 errors, 230 KB bundle, 20 draw calls, leaderboard + share detected (the touch audit needs the dev hooks the upload strips, so it runs on the repo copy) |
| `bash tools/ci-checks.sh`, `node tools/check-aaa-craft.mjs`, logic tests | pass |
| Load (`tools/load-time.js`, 3 runs) | 4G: first drawn frame 1.17-1.36 s (before 1.21-1.35 s); slow 4G 2.34-2.42 s |
| Upload set | 268 KB (13 files); kit modules preloaded |
| FPS on a phone | NOT ASSESSED (software GL in this container) |
| Sound by ear | NOT ASSESSED (no speaker); presets are the shared kit's, gains 0.12-0.32 under the music |

## Evidence
- `ba-*.jpg`: before/after at 360x780 (Fever, load clear, Upgrades, Vault, Arabic).
- `crops-2x.jpg`: 2x crops of the HUD (en, ar, 360x640), action bar, upgrade row and a toast.
- `strip-*.jpg`: frame strips cut from a recorded video: coin roll + label, trips loss, toast enter, card shine + stars, combo count-up, menu open/close.
- `after-360x780-start.jpg`, `after-360x640-fever.jpg`.
