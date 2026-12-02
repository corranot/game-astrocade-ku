# Lost-lift tap scan, 2 Dec 2026

Bug: in the Android app a finger's lift can be lost for good, and the next finger arrives with the same pointer id.
A game breaks when a pointerdown is dropped while a pointer is tracked (press-drop), or when its buttons act only on
click or pointerup (click-only; the older non-primary shims also wait for a pointerup). Fix: every pointerdown takes
over, plus the shared shim `tools/shims/lost-lift-tap.js` for DOM buttons. Audit: `tools/live-play.js` MODE=reuse.

Scope: every game `list_my_games` returns (68). Repo-built games were read in the repo; the rest via the MCP file tools.

## Press-drop (fixed first)
Repo: Ice Chip Rescue, Soap Carving, Rub It Away, Ice Cream Roll Art, Block Smash Crew, Meteor Gems, Mow Mow Meadow,
Toy City Stomp, Snowy Snapshot, Voxel Wonderland, Wonder Sprout, Paws & Chaos, Draw It Alive, Fix It Doodle,
Jelly Bump Party.
Live-only: Splash Master #1, Blueprint Builder, Hero Bridge Royale, Megalodon.io, Ambulance Rush, 50 Ways to Kill an
Immortal Mosquito, NEKO ZOOMIES, DIY Squishy Studio, Tiny Town Mayhem.

## Click-only (buttons die when lifts never arrive)
Mutant Lab, 50 Ways to Squash, Get Off My Grass!, Mega Hammer Royale, +1 Mega Hammer, Snip It, Pin & Bloom,
Winter Toy-Box, Aurora Heist (minor), Frosty Heist, Punch Tower, Pixel Blast, Asteroid Wars, FLOW STATE, Turbo Splash,
Kebab Street Tycoon, Escape the Hippo Warden, Titan Gates, Reel & Hatch, Giant Snowball Smash, Juice Face Slice,
Paint Peekaboo, Mega Aura, Candy Mine Vacuum, Grab and Park, 3D Date Stylist, Prop Heist, Miawdoku, Dum Biryani,
Toybox Town (partial), Tame a Dragon, Spooky Squad, Tiptoe & Hatch, Sprint Past the Tsunami, Bus Telolet,
Cozy Room Designer (minor), Splash Master #2, RUN! Pet Thief 3D (minor), Bicep Clash.

## OK
Mega Dozer, Pinata Maker, Fizzy Bath Bomb Maker, Pet Smile Clinic, Martabak Master.

Per-game fixes, diffs and sheets are in this folder as they land.
