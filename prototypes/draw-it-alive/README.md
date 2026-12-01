<!-- PROTOTYPE - NOT FOR PRODUCTION -->
# Draw It Alive

Draw the one missing part with a finger; the scene comes alive using the line you drew.

## Question this slice answers

Does a child's own wobbly line look good, and stay reliable, once it becomes part of the scene and is animated?
Three levels cover the three stroke kinds: a short level line (bridge), a closed shape (snail shell), a curve that
joins two things (water to a flower).

## How to run

Serve this folder and open `index.html?local` (`&mode=edit` for edit mode). `node playtest.js <folder>` plays all
three levels, the miss and help rules, lift-and-continue, edit mode and a frame-time check with the processor
slowed four times, and saves screenshots.

## Status

In progress: 3 of a planned 20 launch levels. Waiting for the owner to try it on a phone.

## Findings so far

- The player's line, smoothed twice and drawn with the sticker border, reads as part of the scene in all three kinds.
- Payoffs that follow the line (walking it, drops running along it) work with any shape that passes the check.
- Frame time at 4x processor slowdown: median 16.7 ms in headless Chromium. Not yet measured on a real phone.
- Not built yet: sound mute button, save of more than the level number, languages (the slice has no words), the
  other 17 levels, chapters, stickers.

## Files

- `index.html`: one canvas, loads `game.js`.
- `game.js`: rules, input, stroke check, guide, particles, frame loop. `run(mode)` is the entry point.
- `art.js`: the sticker drawing kit (white-bordered flat shapes, faces with moods) and path maths.
- `levels.js`: the levels; each has a hidden target path, a back layer drawn once and a live layer drawn each frame.
- `game_config.json`: tunable numbers.

## Chapter 6, Under the Sea (30 Nov 2026)

Levels 26-30 (sea grass, a bubble, a turtle path, a lantern fish in the dark, a waking whale), a sixth sticker set
(Deep sea), saves of version 3 (a player past Snowy Day resumes at level 26). `node sea-shots.js <folder> [w h langs]`
shoots and checks the chapter at phone size.

**Never roll back below chapter 6.** Since the publish of 29 Nov 2026 16:30 UTC (version `01M8M296KBSQJXWXTCBPV2M507`)
player saves are `progressVersion: 3`. Any older build reads a version 3 save as a legacy save and remaps the
player's level, so never restore or publish a build from before chapter 6; fix forward instead.

## Chapter 10, Fix It Up (draft 1 Dec 2026)

Levels 46-50 in a faded old town (a patch for a torn teddy, water for a dry fountain, a window for an old house, a lamp
post then its lamp at dusk, a clock then its pendulum on the clock tower). Each picture starts under a dusty film
(`restoreVeil` in `levels.js`) and, when it comes alive, colour washes back in a ring from the drawn part with sparkles
on its edge. A `saturation` blend gave a truer grey but doubled the 4x-CPU p95 frame time (33 ms vs 16.8 ms), so the film
is a plain alpha fill. Saves are `progressVersion: 7` (a version 6 player past Rescue Friends resumes at level 46).
`CH=9 node sea-shots.js <folder> [w h langs]` shoots the chapter. Never roll back below chapter 10 once it is published.

## Chapter 9, Rescue Friends (published 30 Nov 2026 10:43 UTC)

Levels 41-45 at golden hour, all about helping animals (a ladder for a kitten on a branch, a bowl of milk, a lily-pad
path that brings a duckling to its mother, a tub then a soap bubble that wash a muddy puppy, a roof then a door for
the rescue home the friends move into). New characters `kitten`, `puppy`, `duck` in `levels.js`. Saves are
`progressVersion: 6` (a version 5 player past Sunny Farm resumes at level 41). Share push: on the first nod (level 3)
and on each chapter's last picture a "Show a friend!" pill sits under the share button's word, arrow up at it, until
the level is left (the praise banner centres in the space left of it); tapping it shares too. `CH=8 node sea-shots.js <folder> [w h langs]` shoots the chapter. Never
roll back below chapter 9 once it is published.

## Chapter 8, Sunny Farm (published 30 Nov 2026 01:09 UTC, version `01M8N00KZ2EZP4CAHCN1SGM8AZ`)

Levels 36-40 on a sunny farm (a mud puddle for the pig, a carrot for the bunny, windmill sails, a nest then an egg
that hatches, a rope then a seat for the pig's swing), daytime, two butterflies drift over the meadow. No new sticker
set. Saves are `progressVersion: 5` (a version 4 player past Starry Night resumes at level 36).
`CH=7 node sea-shots.js <folder> [w h langs]` shoots the chapter. Never roll back below chapter 8 once it is published.

## Chapter 7, Starry Night (published 29 Nov 2026 20:27 UTC, version `01M8MFTTVNS0F2MB1TCYW3XHXX`)

Levels 31-35 at dusk (a tent, a campfire flame, the moon and an owl, a hammock and a shooting star, a constellation
dog), all `dark: true`; no new sticker set (the book holds six). Saves are `progressVersion: 4` (a version 3 player
past Under the Sea resumes at level 31). The share button now nods each time a picture comes alive (from level 3,
until the player shares once a session), and the share text counts the player's living pictures.
`CH=6 node sea-shots.js <folder> [w h langs]` shoots the chapter. Never roll back below chapter 7 (same reason as
below).
