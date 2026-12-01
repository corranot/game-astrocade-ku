# Tap-lock scan of every game on the account (1 Dec 2026)

Bug: a touch handler latches one finger id and ignores every new touch until that finger lifts. When the Astrocade
app swallows a lift, the game stops answering taps. Found first in Ice Chip Rescue.

## Repo games (code scan + touch audit)
- AFFECTED, fixed in this thread: Soap Carving, Toy City Stomp, Meteor Gems, Block Smash Crew (world taps), Ice Chip Rescue.
- AFFECTED, other threads: Wonder Sprout, Mow Mow Meadow, Snowy Snapshot (+ Voxel/Blocky concepts), Ice Cream Roll Art, Martabak Master.
- Crazy Hair Salon: affected in repo, not on the account.

## Account games outside the repo (read-only scan of the live code)
AFFECTED (main control): Voxel Wonderland (game.js:1705), NEKO ZOOMIES (game.js:1837, 1816), Paws & Chaos (game.js:1814, 1792),
DIY Squishy Studio (index.html:6489), Tiny Town Mayhem (index.html:7255, 7244), Megalodon.io (index.html:4323),
Dum Biryani (src/kitchen.js:5137), Cozy Room Designer (src/app.js:4440), Ambulance Rush (index.html:18909 bindHold, 18944),
Splash Master #1 (index.html:9435, 9419), Blueprint Builder (src/main.js:4016).

PARTIAL (one control, usually the joystick or camera): Mega Dozer (src/input.js:29), Get Off My Grass! (src/InputManager.js:86/92),
Mega Hammer Royale (src/ui.js:87), Jelly Bump Party (game.js:232-243 seat counter), Winter Toy-Box (game.js:2386),
Aurora Heist (src/input.js:16), Frosty Heist (src/play.js:1209), Asteroid Wars (src/ui.js:399, 362-363),
Turbo Splash (game.js:549), Prop Heist (index.html:11723), Toybox Town (index.html:17543/17552),
Tame a Dragon (index.html:22212/22221), Spooky Squad (index.html:15560/15569), Tiptoe & Hatch (src/main.js:7618/7627),
RUN! Pet Thief 3D (index.html:18324/18335), Splash Master #2 (index.html:8099).

LOW RISK (isPrimary guard only): Fix It Doodle, 50 Ways Mosquito, Draw It Alive.

SAFE: Mutant Lab, 50 Ways to Squash, Pinata Maker, Fizzy Bath Bomb, Pin & Bloom, Rub It Away, Pet Smile Clinic, Punch Tower,
Pixel Blast, FLOW STATE, Giant Snowball Smash, Juice Face Slice, 3D Date Stylist, Miawdoku, Sprint Past the Tsunami,
Bus Telolet, Bicep Clash, Kebab Street Tycoon, Escape the Hippo Warden, Reel & Hatch, Paint Peekaboo, Mega Aura,
Candy Mine Vacuum, Grab and Park (JS bridge only; core is WASM), Hero Bridge Royale, Titan Gates.

Fix pattern everywhere: a new finger down takes over (drop the old latch, release its action), plus blur clears it.
Test: tools/touch-audit/audit.js (real CDP touch at 360x780, one lost lift injected first).
