<!-- PROTOTYPE - NOT FOR PRODUCTION -->
# Ice Chip Rescue

Sequel to Soap Carving, made as a remix of it on Astrocade (game `01M8RPV3DXRN8ZWH8F0W73G6SE`, `isRemix: true`,
`baseGameId` = Soap Carving `01M7XNBZ4G6HXCWJ8QW902Q4ES`, confirmed 1 Dec 2026). Design: `gdd-storyboard.md`
(approved plan: `plan.md`). Portrait 720x1280 stage, touch first, 8 languages.

**Status:** M0 (1 Dec 2026): own save (`game: 'ice'`, `progressVersion: 1`; any other save is ignored), title and
description set, share text and page title renamed. Gameplay is still the Soap Carving engine; M1 brings the ice and
the first friends (GDD §19).

## Run
- Local: serve this folder and open `index.html?local`.
- Tests: `node soap.test.mjs`, `node retain.test.mjs`, `node tests/winter-marble.mjs`, `node save-check.js <dir>`,
  `node playtest.js <dir>`, `node soak.js 14`.
