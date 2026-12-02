# Batch C (joystick/camera tap-lock): 5 drafts saved, none published

All five also got a click shim (inside the game's main code, never a <head> script) because held-finger audit showed click-only buttons dead in every game. Evidence per game in this folder (sheet.jpg, audit.json, audit-orig.json). No errors. Numbers: pixel-change share fresh/stuck/held, orig vs patched.

1. Prop Heist - draft 01M8SH8GTRXZ596KH069126T0J. index.html ~11723 tap-input latch, ~29163 stick latch. Stick orig 0.634/0.562/0.125 (held dead), patched 0.625/0.570/0.625. Orig lost lift also killed the title tap. Held: morph, pause, quit, title OK.
2. Winter Toy-Box - draft 01M8SH0VSP18S3Y3V91Z5PD335. game.js:2386 guard removed, lostpointercapture release. Stick orig 0.918/0.070/0.052 (dead), patched 0.913/0.464/0.385. Camera never latched. Held: Skins opens (orig no). Skins close not proven (tap missed).
3. Turbo Splash - draft 01M8SHYQ71X3JAYETA0XZM66A7. game.js:549 swipe guard removed, blur release, steer buttons clear stale. Pixels unusable (scrolling); state: orig drag.id stuck on old pointer (lost and held), patched new pointer takes over. Held: Pause/Resume OK (orig no). Result screen not held-tested.
4. Asteroid Wars - draft 01M8SKRE6NW53P84M7R9BA799M. src/ui.js ~401 new finger takes over stick (was turned into camera finger); held buttons clear + blur. State: orig stick 0/0 lost/held, patched jy=-1. Held: attack, jump, 3P, pause OK; Resume dead on orig, OK patched. Note (untouched): HUD very crowded at 360x780.
5. Jelly Bump Party (private) - draft 01M8SJ9KZDH15Y632Q9ZMTG3XK. New finger on a seat replaces its stale finger; blur releases all. Seat count: orig 2-3 then stuck at 1 (red can never dash), patched 1 then 0. Held: bag/settings OK (orig dead).
