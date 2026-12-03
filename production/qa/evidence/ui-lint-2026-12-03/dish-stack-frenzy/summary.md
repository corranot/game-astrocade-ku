# UI lint: dish-stack-frenzy

9 distinct FAIL, 42 distinct WARN (256 findings over 24 language x size runs).

| Level | Rule | Element | Text | Detail | Langs | Sizes | Crop |
|---|---|---|---|---|---|---|---|
| FAIL | contrast | `#app>#hud>#toast` | আগে একটি থালা ছোঁও | 2.52:1 (< 3:1) | bn | 412x915 | crops/09-contrast-bn-412x915-tap.jpg |
| FAIL | clip | `#c-trips>div.two>span.lbl` | বাকি ট্রিপ | cut by #c-trips>div.two>span.lbl (0px x, 2px y), 12 px of ink hidden | bn | 360x640 360x780 | crops/08-clip-bn-360x640-start.jpg |
| FAIL | contrast | `#app>#hud>#toast` | पहले एक बर्तन छुएँ | 2.52:1 (< 3:1) | hi | 412x915 | crops/07-contrast-hi-412x915-tap.jpg |
| FAIL | contrast | `#app>#hud>#toast` | Chạm một đĩa trước | 2.52:1 (< 3:1) | vi | 412x915 | crops/06-contrast-vi-412x915-tap.jpg |
| FAIL | contrast | `#app>#hud>#toast` | Toca un plato primero | 2.52:1 (< 3:1) | es | 412x915 | crops/05-contrast-es-412x915-tap.jpg |
| FAIL | contrast | `#app>#hud>#toast` | المس طبقًا أولًا | 2.52:1 (< 3:1) | ar | 412x915 | crops/04-contrast-ar-412x915-tap.jpg |
| FAIL | clip | `div.nav>#b-sets>span.tl` | أطقم | cut by div.nav>#b-sets>span.tl (0px x, 2px y), 3 px of ink hidden | ar | 360x780 360x640 | crops/03-clip-ar-360x640-start.jpg |
| FAIL | contrast | `#app>#hud>#toast` | Ketuk piring dulu | 2.52:1 (< 3:1) | id | 412x915 | crops/02-contrast-id-412x915-tap.jpg |
| FAIL | contrast | `#app>#hud>#toast` | Tap a dish first | 2.52:1 (< 3:1) | en fr | 412x915 | crops/01-contrast-en-412x915-tap.jpg |
| WARN | grid | `#app>#hud>#b-shelf` | তাকে রাখো! | right gap 9.1 px is off the 8 px grid | bn | 412x915 |  |
| WARN | grid | `#app>#hud>#b-drop` | ফেরত | bottom gap 9.1 px is off the 8 px grid | bn | 412x915 |  |
| WARN | contrast | `div.row4>div.goal>#goal` | একই থালা ছুঁয়ে স্তূপ বানাও | 3.76:1 (< 4.5:1 AA) | bn | 360x640 360x780 412x915 |  |
| WARN | tap-44 | `#ftue>#ftue-card>#ftue-skip` | বাদ দাও | 69x36 px < 44 px | bn | 360x640 360x780 412x915 |  |
| WARN | tap-44 | `#hud>div.row4>#b-lang` | BN | 72x36 px < 44 px | bn | 360x640 360x780 412x915 |  |
| WARN | tap-44 | `#hud>div.top>#c-fever` | ফিভার 0% | 109x40 px < 44 px | bn | 360x640 360x780 |  |
| WARN | grid | `#app>#hud>#b-shelf` | शेल्फ में! | right gap 9.1 px is off the 8 px grid | hi | 412x915 |  |
| WARN | grid | `#app>#hud>#b-drop` | वापस | bottom gap 9.1 px is off the 8 px grid | hi | 412x915 |  |
| WARN | contrast | `div.row4>div.goal>#goal` | एक जैसे बर्तन छूकर ढेर बनाएँ | 3.76:1 (< 4.5:1 AA) | hi | 360x640 360x780 412x915 |  |
| WARN | tap-44 | `#ftue>#ftue-card>#ftue-skip` | छोड़ें | 47x36 px < 44 px | hi | 360x640 360x780 412x915 |  |
| WARN | tap-44 | `#hud>div.row4>#b-lang` | HI | 72x36 px < 44 px | hi | 360x640 360x780 412x915 |  |
| WARN | tap-44 | `#hud>div.top>#c-fever` | फीवर 0% | 109x40 px < 44 px | hi | 360x640 360x780 |  |
| WARN | grid | `#app>#hud>#b-shelf` | CẤT LÊN! | right gap 9.1 px is off the 8 px grid | vi | 412x915 |  |
| WARN | grid | `#app>#hud>#b-drop` | Bỏ lại | bottom gap 9.1 px is off the 8 px grid | vi | 412x915 |  |
| WARN | contrast | `div.row4>div.goal>#goal` | Chạm đĩa giống nhau để xếp | 3.76:1 (< 4.5:1 AA) | vi | 360x640 360x780 412x915 |  |
| WARN | tap-44 | `#ftue>#ftue-card>#ftue-skip` | Bỏ qua | 67x36 px < 44 px | vi | 360x640 360x780 412x915 |  |
| WARN | tap-44 | `#hud>div.row4>#b-lang` | VI | 72x36 px < 44 px | vi | 360x640 360x780 412x915 |  |
| WARN | tap-44 | `#hud>div.top>#c-fever` | Sốt 0% | 109x40 px < 44 px | vi | 360x640 360x780 |  |
| WARN | grid | `#app>#hud>#b-shelf` | ¡AL ESTANTE! | right gap 9.1 px is off the 8 px grid | es | 412x915 |  |
| WARN | grid | `#app>#hud>#b-drop` | Soltar | bottom gap 9.1 px is off the 8 px grid | es | 412x915 |  |
| WARN | contrast | `div.row4>div.goal>#goal` | Toca platos iguales para apilar | 3.76:1 (< 4.5:1 AA) | es | 360x640 360x780 412x915 |  |
| WARN | tap-44 | `#ftue>#ftue-card>#ftue-skip` | Saltar | 62x36 px < 44 px | es | 360x640 360x780 412x915 |  |
| WARN | tap-44 | `#hud>div.row4>#b-lang` | ES | 72x36 px < 44 px | es | 360x640 360x780 412x915 |  |
| WARN | tap-44 | `#hud>div.top>#c-fever` | Fiebre 0% | 109x40 px < 44 px | es | 360x640 360x780 |  |
| WARN | grid | `#app>#hud>#b-shelf` | إلى الرف! | bottom gap 9.1 px is off the 8 px grid | ar | 412x915 |  |
| WARN | grid | `#app>#hud>#b-drop` | إرجاع | right gap 9.1 px is off the 8 px grid | ar | 412x915 |  |
| WARN | contrast | `div.row4>div.goal>#goal` | المس الأطباق المتشابهة لترصّها | 3.77:1 (< 4.5:1 AA) | ar | 360x780 360x640 412x915 |  |
| WARN | tap-44 | `#ftue>#ftue-card>#ftue-skip` | تخطٍّ | 50x36 px < 44 px | ar | 360x780 360x640 412x915 |  |
| WARN | tap-44 | `#hud>div.row4>#b-lang` | AR | 72x36 px < 44 px | ar | 360x780 360x640 412x915 |  |
| WARN | tap-44 | `#hud>div.top>#c-fever` | حماس 0% | 109x40 px < 44 px | ar | 360x780 360x640 |  |
| WARN | grid | `#app>#hud>#b-shelf` | KE RAK! | right gap 9.1 px is off the 8 px grid | id | 412x915 |  |
| WARN | grid | `#app>#hud>#b-drop` | Taruh | bottom gap 9.1 px is off the 8 px grid | id | 412x915 |  |
| WARN | contrast | `div.row4>div.goal>#goal` | Ketuk piring yang sama untuk menumpuk | 3.76:1 (< 4.5:1 AA) | id | 360x640 360x780 412x915 |  |
| WARN | tap-44 | `#ftue>#ftue-card>#ftue-skip` | Lewati | 66x36 px < 44 px | id | 360x640 360x780 412x915 |  |
| WARN | tap-44 | `#hud>div.row4>#b-lang` | ID | 72x36 px < 44 px | id | 360x640 360x780 412x915 |  |
| WARN | tap-44 | `#hud>div.top>#c-fever` | Demam 0% | 109x40 px < 44 px | id | 360x640 360x780 |  |
| WARN | grid | `#app>#hud>#b-shelf` | SHELF IT! | right gap 9.1 px is off the 8 px grid | en fr | 412x915 |  |
| WARN | grid | `#app>#hud>#b-drop` | Drop | bottom gap 9.1 px is off the 8 px grid | en fr | 412x915 |  |
| WARN | contrast | `div.row4>div.goal>#goal` | Tap matching dishes to stack | 3.76:1 (< 4.5:1 AA) | en fr | 360x640 360x780 412x915 |  |
| WARN | tap-44 | `#ftue>#ftue-card>#ftue-skip` | Skip | 52x36 px < 44 px | en fr | 360x640 360x780 412x915 |  |
| WARN | tap-44 | `#hud>div.row4>#b-lang` | EN | 72x36 px < 44 px | en fr | 360x640 360x780 412x915 |  |
| WARN | tap-44 | `#hud>div.top>#c-fever` | Fever 0% | 109x40 px < 44 px | en fr | 360x640 360x780 |  |
