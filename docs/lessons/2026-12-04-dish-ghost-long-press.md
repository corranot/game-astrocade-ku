**A long press must fire a button once; a pause ends the followed finger** (Dish Stack Frenzy, 04 Dec 2026).
*Broke:* holding a buy row or the Sound tile about 1 s bought two levels or toggled twice. The lost-lift shim clicks a
button at 450 ms; the real lift (or its click) then fired again, because the 450 ms `lastTap` debounce had expired and a
buy row re-renders under the finger, so a per-button flag cannot see the first fire. Separately, a finger kept down
across an app pause (visibilitychange, no blur) kept its gesture, and moving it after resume swipe-delivered the stack.
*Worked:* a global press counter (capture `pointerdown`/`keydown`, registered after the shim) and `onTap` fires at most
once per press; `visibilitychange` and `pagehide` clear the followed gesture. New `tests/ghost-steps.js` failed 4 checks
on the old build (plain) and passes in plain, stuck, held and reuse.
*Rule:* tap handlers dedupe per press, never by time alone; any followed pointer is dropped on blur, visibilitychange
and pagehide. Every game with the shim plus pointerup-or-click buttons gets a long-press (~1 s) check in its audit.
