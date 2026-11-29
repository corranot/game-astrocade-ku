# Soap Carving retention draft, round 3: tray cells (29 Nov 2026)

Follows `../r2/report.md`. Private draft `01M8K2SYHBCS2JJEE7GGV9ET8D` on game `01M7XNBZ4G6HXCWJ8QW902Q4ES`, not
published; live stays `01M8DZA36NYC8Y693FBMZHDRPP`. The draft pulled back by MCP equals the upload set byte for byte.

## What changed

- **Tray cells.** Every tray item has its own 98 x 78 cell (stamps 98 x 86). The glitter and gem rows sit 8 px apart.
  A locked item draws a smaller picture in the upper part of its cell with the lock on its corner, and the price chip
  in the lower part, so picture, lock and price stay inside the cell and nothing reaches the row below. The whole
  cell is the button. Row words stay on the row centres. Same code for the stamp tray and for right-to-left.
- **Layout test** (`playtest.js`, end of section 34): in the sparkle and the stamp tray, each picture, lock and price
  chip lies inside its own cell, a price chip never touches its own picture, no part touches any part or cell of
  another item, rows are at least 8 px apart and end above y 1088. The game exposes the rectangles it draws
  (`trayRects`), so the test measures what is drawn.
- One older check assumed a 96 px tall tray button; it now uses the cell's real tap height.

Known limit: a tray cell is 98 px wide and 86 px tall to tap (43 CSS px), under the 96 px target in height. Two rows
with a gap do not fit taller cells between the board and y 1088; rows were this close before, they only overlapped.

## Checks

- `playtest.js` full run: 227 of 227 pass. `retain.test.mjs`, `soak.js`, `tools/astrocade-bundle-test.js` (60 FPS,
  no errors) and `tools/ci-checks.sh` pass.
- First picture, median of 3, same method as before: 9 Mbps 1.01 s, 3 Mbps at 360x780 1.26 s, after the feed
  handover 1.06 s (live 1.07, 1.27, 0.99). No errors.

## Shots

Full size in `/mnt/project-files/soap-carving/retention/r3/`; this folder holds the same files shrunk.
01, 02: real play flow, sparkle tray at 360x780 and 360x640. 03: stamp tray. 04: Vietnamese (longest row word) stamp
tray at 360x640. 05: Vietnamese sparkle tray. 06: Arabic, right to left. 07: 2x crops of the trays.
