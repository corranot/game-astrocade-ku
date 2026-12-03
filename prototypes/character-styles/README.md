# Character style catalog (reference only, not a game)

18 procedural Three.js character styles rendered in one sunset plaza scene, same pose and lighting, 3 colour
variants each. Built 3 Dec 2026 so the owner can pick a guest style for Sunset Carnival by picture.

- `index.html?s=N` renders style N (0-17); `&rec=9` shows the #1 badge on that tile.
- `node cap.js <outDir>` writes `01.jpg`..`18.jpg` (needs Playwright; serves `prototypes/`). Three.js comes from
  cdnjs here; vendor it for offline runs.
- Chibi (#1) reuses `../chibi-base/chibi.js`.
- Triangle counts on the tiles are the catalog build (high segment counts); an in-game version would be lower
  and merged into one instanced batch per part.
- Contact sheet: `production/qa/evidence/character-styles/contact-sheet.jpg`; full-size tiles in the project
  files under `sunset-carnival/character-styles/`.

#1 recommendation for a cozy theme park, kid audience, phone camera: Kawaii Animal Mascots (#10)
[DESIGN CHOICE / INFERRED: strong ear silhouettes read at small crowd size, cheap round shapes]; runner-up
Designer Toy / Vinyl (#3). No Astrocade backend claim is made here.
