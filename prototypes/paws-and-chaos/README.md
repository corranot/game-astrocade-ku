<!-- PROTOTYPE - NOT FOR PRODUCTION -->
# Paws & Chaos: Sunbeam Kingdom (prototype)

3D kitten sandbox for ages 5–11, built from the user's full spec (2026-11-23), adapted to the Astrocade rules in
`ASTROCADE.md`: no blocking PLAY screen (the PLAY card floats over a live attract show and any tap starts and acts),
`lib` save instead of browser storage, 7 languages, Three.js r187 via import map.

- Run locally: serve this folder and open `index.html?local` (the dev block stands in for the host).
- Tests: `node retain.test.mjs`, `node tests/tutorial_logic.test.mjs`, `node playtest.js <out>` (FROM=retain or FROM=layout for a quick round),
  `node soak.js 14`, `node ../../tools/astrocade-bundle-test.js .`. Evidence shots: `node shots.js <out>`.
- Upload set: `tools/astrocade-upload-set.sh` takes index.html and *.js; add `tutorial_logic.mjs` and `tests/tutorial_logic.test.mjs`
  by hand (the live game has them), plus `game_config.json`.
- Retention kit (29 Nov): gift box, two little tasks, daily gift; rules in `retain.js`, numbers under `retain` in the config.
- Single-file page: `node build-single.js <out.html>` (inlines config, code and a browser-only save).

Status: in progress. Not yet proven: real phone FPS, sound on real speakers, translations by native speakers.
