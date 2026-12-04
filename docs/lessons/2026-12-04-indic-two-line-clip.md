**A two-line clip box needs Indic line height** (Dish Stack Frenzy goal line, ui-lint, 4 Dec 2026).
*Broke:* the goal line beside Upgrades and Menu wraps to two lines at line-height 1.3 inside a 40 u clip box; Hindi
and Bengali vowel marks reach above and below the Latin line box, so ui-lint cut them by 2 px. *Worked:* line-height
1.5 for `:lang(hi)` and `:lang(bn)` on that line (two lines still fit 40 u). *Rule:* any text box that clips at N lines
sets line-height >= 1.5 for hi/bn; ui-lint already catches it, so run it in all 8 languages before ready.
