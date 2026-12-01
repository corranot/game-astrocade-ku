# Ice Chip Rescue: publish candidate review (1 Dec 2026)

## Coordinator M4 fixes
1. Finale: opaque frosted plate, the result bubble and bars are hidden behind it from t=3.2 s, plate moved down (y 640) so the hero in the cocoa stays framed; one hopping row of all 36 friends, clipped to the plate. Shot e1/e2, crop x3.
2. Village: both page arrows solid with labels (Back / Next, 8 languages), pages wrap so neither is ever disabled. The sledding friend stays inside the screen (x 90 to W-90) and fades in/out. Shots f1-f3, crops x1, x2, x5.
3. Outfits: per-friend `skip` list. No boots/earmuffs on goldfish, narwhal, firefly; no boots on seal pup, walrus pup, fruit bat, sea turtle. Skipped items are not offered in the tray and never drawn from old saves. Shot b1/b2, crop x4.

## Visual scorecard (threejs-aaa-graphics-builder 10 categories, 2D translation)
| Category | Score | Note |
|---|---|---|
| Readability | 9 | Goal line, labels on every control; arrow labels added |
| Art cohesion | 9 | 50 friends one chibi style, 6 painted regions |
| Character appeal | 10 | Frozen and happy variants, outfits refit |
| Environment richness | 9 | Snowfall, smoke, sledder, ice silhouettes |
| Lighting/colour | 9 | Per-region palette, warm cocoa contrast |
| VFX layering | 9 | Ice chips, chunks, steam, confetti, sun sweep |
| UI polish | 9 | Glossy pills on 8 px grid; finale plate solid |
| Motion/juice | 9 | Hops, pops, parade, sled bob |
| Performance | 10 | Feed start 1.0 s, 60 fps, lazy friend art |
| Key moments | 9 | Region ribbon, rare gold beat, finale parade |

## Past complaints checklist (docs/owner-complaints-checklist.md)
- Text on everything: yes (arrows now labelled; every tray item has the "Wear" row label and the goal line).
- Tidy HUD grid / text inside buttons: yes, 2x crops x1, x2, x5.
- Panels fit content: yes (finale plate sized to its rows).
- 1:1 controls: chip and rub follow the finger (playtests).
- Audible music: winter music from M3, unchanged.
- Layered effects, cinematic moments: yes (region, rare, finale beats).
- Active characters: friends hop and react; Tug fidgets.
- Guidance hero-to-goal: hand hint points at the target; no reversed arrows.
- FTUE: spotlight, advances on the real action, skippable (a1-a5).
- Fast first load: 1.0 s feed start.
- Hero framed: finale hero visible above the plate.
- No clipping: no boots on finless/legless friends; long names fit (fit.js all >= 0.77 scale).
- Goal clear at first sight: "Chip the ice!" plus the hand.
- Checked on the real draft: see report (draft pulled back and run).

## Checks
Playtests 0/8 (goldie)/8 rare/17 id/35 finale: 0 errors, 3 stars. Unit pass, ci-checks pass, bundle start 1.0 s 60 fps 0 errors.
