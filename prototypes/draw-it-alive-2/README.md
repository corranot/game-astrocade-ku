<!-- PROTOTYPE - NOT FOR PRODUCTION -->
# Draw It Alive 2: Fix & Rescue

Sequel to Draw It Alive, made as a remix of it on Astrocade (game `01M8RFB452KEYRZKG8FV9AAENM`, `isRemix: true`,
`baseGameId` = Draw It Alive `01M7S3R108GQ3T2VKX5P9412MT`, confirmed 1 Dec 2026). Design: `gdd-storyboard.md`
(approved plan: `plan.md`).

## Question this build answers

Does a fix-and-rescue sequel with a cinematic before/after reveal, funny misses and a growing town beat part 1's
session numbers (p50 >= 90 s, >= 15% of sessions past 5 minutes, >= 15 shares per 1,000 plays) on web and app?

## How to run

Serve this folder and open `index.html?local`. `node --test tests/*.mjs` for the unit tests,
`node save-check.js <folder>` for the save check, `node playtest.js <folder>` for the full bot run (part 1's,
updated per milestone).

## Status

M1 done (1 Dec 2026): remix, family link, own save (`game: 'dia2'`, `progressVersion: 1`; a part 1 save is ignored),
title and description. The pictures are still part 1's until M2 replaces them with the new chapters.
Not published; the coordinator reviews each milestone.
