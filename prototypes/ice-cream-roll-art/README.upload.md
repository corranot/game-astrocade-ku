<!-- PROTOTYPE - NOT FOR PRODUCTION -->
# Ice Cream Roll Art: DIY ASMR Maker

Genre: step-by-step food maker, rolled ice cream (Thai stir-fried ice cream) ASMR. Ages 5–12. One finger.

Make rolled ice cream on an ice-cold steel plate for cute animal customers: pour the milk, add the fruit, chop it
with two spatulas, spread it thin, draw on it with syrup, freeze it, then scrape it into real spiral rolls that carry
your drawing inside. Stand the rolls in a cup, add toppings and serve for stars and coins.

## How to play
1. **Pour** — hold on the plate; let go in the yellow zone for PERFECT.
2. **Fruit** — tap the fruit the customer asked for.
3. **Chop** — tap fast; the fruit bursts into juicy chunks.
4. **Spread** — drag to spread the cream into a thin sheet.
5. **Draw** — draw with syrup, or tap a heart, star or smile.
6. **Freeze** — hold the ❄️ button.
7. **Roll** — swipe up each lane; every roll stands up with its spiral on top.
8. **Toppings** — whipped cream, chocolate, sprinkles, cherry and more, then Serve.

After the last roll, the camera looks down into the spirals so you can see your drawing inside.

The first cup is ready to roll, so the fun starts at once. Every third customer is a VIP who pays double, and once a
day there is a Today's Special order, the same for everyone. My Cups (🍨) keeps a photo of every cup you serve and lets
you pick paper cup designs. Coins unlock new flavours (matcha, ocean, taro), fruit,
toppings and syrups; anything locked can be tried for free in the current cup. A cozy winter set adds hot cocoa, peppermint,
gingerbread, snowflake sprinkles and a snowy cup design; each newly added winter item has one free try before purchase.
A Recipe Book holds 8 signature recipes (Strawberry Dream, Choco Banana, Mango Sunshine, Kiwi Splash, Cookies & Cream,
Matcha Berry, Blue Ocean, Dragon Party): every third cup from the fifth, a customer orders the next recipe you can make
with what you own (📖 badge with its name). Two stars or more learn it, with a stamp on the rating card and the book's
progress; the full book pays a 300-coin bonus once. The rating card has a one-tap share image and shared pictures join My Cups. A gift box fills while you play and opens
between cups; two little tasks (serve cups, earn stars, add toppings, perfect pours, draw art) pay coins by themselves
and a new one slides in; a seven-day daily gift pays on the first cup of each day you play (a missed day loses nothing).
Every button and item has its name under it, including each item in the order and on the rating card. The game fills
the whole screen on any phone or tablet.
No losing and no timers. 8 languages (English, Arabic, Spanish, French, Vietnamese, Hindi, Bengali, Indonesian) follow the
device, with a 🌐 button to change.

## Code
- `index.html` — page, HUD styles, loading bar, Three.js r187 from the CDN.
- `game.js` — game flow, input, HUD, sound, save.
- `scene.js` — the 3D stall: plate, fruit, spatulas, rolls, cup, toppings, effects.
- `sheet.js` — the cream sheet painted on canvas (pour, juice, spread, syrup art, frost).
- `roll.js` — the spiral math that turns a lane of the sheet into a roll.
- `logic.js` — orders, recipe book orders, stars, coins, unlocks, gifts.
- `retain.js` — the gift box, little tasks and the seven-day daily gift.
- `game_config.json` — tuning values and all player text in 8 languages.
- `tests/logic.test.mjs` — order, legacy-safe winter save field, daily special, coin unlock and recipe book checks.
