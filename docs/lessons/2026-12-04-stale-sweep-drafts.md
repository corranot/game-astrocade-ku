# Stale sweep drafts sit unpublished when a worker hits a usage limit

- What broke: the 2 Dec lost-lift sweep saved fixes for Paint Peekaboo, Grab and Park and Prop Heist, then its workers hit the weekly limit; the drafts sat unreviewed for 2 days while players kept the dead-tap build. `unpublished_edits` also stays true after a publish (Ambulance Rush), so the flag alone misleads.
- What worked: list_versions shows exactly which saves follow the published version; capture the live host shell and drop the draft files into it to audit a live-only game in all 4 finger modes.
- Rule: a sweep that stops early lists every saved-but-unpublished draft in its report and memory; the coordinator checks list_versions (not only `unpublished_edits`) when it audits pending updates.
