**Lint an end card with every optional line on, and frame a share picture on what it brags about** (Dish Stack Frenzy, 5 Dec 2026).
*Broke:* the wrap-card ui-lint FLOW left the optional chef line off, so a card with the chef line and tomorrow's gift
squashed Share to 4 px; the share card cropped the bottom 90% of the screen (an emptied drawer) while its ribbon said
"3 dishes stacked"; a slow drag from a dish fired the 220 ms still-hold tap before it passed the 10 px slop.
*Worked:* FLOW sets every optional line; buttons never shrink and the card scrolls as a last resort; short screens drop
flavour lines; the share crop centres on the projected stack base; the still-hold timer is cancelled on any move over
3 px. *Rule:* an end-card FLOW turns on every optional line; a share image crop is anchored on a projected game point,
never a fixed screen fraction; a hold-to-tap fallback needs the finger still, not just under the slop.
