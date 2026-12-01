# Pending drafts check, 1 Dec 2026

Six games had unpublished draft edits on 1 Dec 09:34 UTC. Every one is a polish pass the team saved on 30 Nov
(12:00-19:33 UTC) in the "young games" round, which stopped on a usage limit before its review package went out.
None is a wish, an autosave or a half-done edit. Larisha's own wish edits (Get Off My Grass!) sit underneath and are kept.

| Game | Draft (version) | What the draft adds over live | Checks | Verdict |
|---|---|---|---|---|
| Get Off My Grass! | 01M8PYH9QYRHFPYYAS853719V3 | Instant first mow, tutorial that never pauses, goal line, HUD word labels, title captions, 10% milestone, remodelled cockpit/house/trees/fence, new impact and mowing effects, full-screen on tall phones | 11 test files pass; feed bundle: started 1.6 s, 0 errors, tap reaches host | Ready |
| Snowy Snapshot | 01M8PYT881S4NF4X3YR67PV151 | First photo in the first seconds, goal line, captions on every button, frost lens, warm sun, drifts, snap puff and shockwave, shy animals | 13 tests pass; feed bundle 1.4 s, 0 errors | Ready (nit below) |
| Wonder Sprout | 01M8PSQW5P0F4J7VEN792JEJAY | Instant fling hint, worded goal, labels in 7 languages, juicier combos and gem gains, cracking crystals, painted materials, smoother low-end | tests pass; feed bundle 0.6 s, 0 errors | Ready |
| +1 Mega Hammer | 01M8RGBVKHDC1KJE9KQHXXS2VA (new, this check) | First tap always smashes, spotlight tutorial, goal line, HUD captions, full-screen view, crafted hammer and gem rewards | feed bundle 2.7 s, 0 errors | Fixed here, then ready |
| Snip It | 01M8PZ4ZZ0R6QZAHTFQPB66K5T | Guided first snip, world progress, new-world celebration, counter pops, rising win jingle, remodelled props, wooden floors, confetti | 6 tests pass; feed bundle 1.4 s, 0 errors | Ready |
| Fizzy Bath Bomb Maker | 01M8PVFHP4VCGXT9WB6YKRF9DH | Labelled gift, quicker second bomb, top-bar words, full-screen bathroom, painted bowl/tub/props, window light, bigger toy reveal, perfect-press shockwave | tests pass; feed bundle 0.6 s, 0 errors; draft = repo (PR 429) | Ready |

## Fixed in this check (+1 Mega Hammer)

- On a tall phone (360x780) the bottom 15% of the screen showed the island's near edge, a flat empty area and a
  grey blob (the cloud sea), because the full-screen view added the extra height below the old 9:16 view. The extra
  height now goes above it (more of the island ahead) and the bottom edge moves up a little, so the bottom stays on
  grass as the camera pulls back (`scene.js` resize/fitFov, view offset). Before: `BEFORE-h-06-hold14s-edge-void.jpg`.
- The "×4 COMBO" badge sat on top of the tutorial's "Smash more to grow your hammer!" tip; it now drops below the tip
  while that step shows (`index.html`).

## Published, 1 Dec 09:56-09:59 UTC

All six went out as one publish each ("submitted, approved"). Publish copies: Get Off My Grass!
01M8RGNAG3XRVC8JV6DY1GS9NS, +1 Mega Hammer 01M8RGNBSN2XCYJCFMW7TSNNP2, Snip It 01M8RGND4X8Z1VT7K3K0MJS7YD,
Wonder Sprout 01M8RGGXBV4SFNFSE0X1PAYXVK, Fizzy 01M8RGNQRX1GD0EPH1NFEK17SW, Snowy Snapshot 01M8RGPFX76Z4MAQFYF7DHNN8Z.

- Snowy: the New friend camera beat now sits wider and higher (`game_config.json` camera.beat sideM 1.0 -> 2.8,
  upM 3.4 -> 4.2), so Pip's hat no longer covers the animal. Save 01M8RGP8N3BAMPJFAQH5KW55YQ; shots in `snowy-fix/`.
- Fizzy: the review saw "Tap a color!" clipped, but that was the crop edge of `crops-hud-2x.jpg`; the full
  `f-04-color.jpg` shows it whole, so no change.
- Hammer "Now smash the 8!" banner over the 18/8 labels: left for the next round.

## Open

- Real-GPU frame times not measured: Larisha's Chrome is signed out of astrocade.com, so owner-only draft links do not
  open there. The headless software renderer only compares runs. Draw calls per frame: Grass 147, Snowy 70, Snip 74,
  Hammer 85 (all under the 150 mobile budget); Sprout and Fizzy are 2D canvas.
- The repo is behind the live drafts for Snip It, Snowy Snapshot and +1 Mega Hammer, and has no folder for Get Off My
  Grass!; pull before the next change to any of them (lesson 65).

Shots are 360x780 at 2x, iframe 720 CSS px wide like the web host (`tools/app-shape-shots.js`); also in
`/mnt/project-files/pending-drafts/`.
