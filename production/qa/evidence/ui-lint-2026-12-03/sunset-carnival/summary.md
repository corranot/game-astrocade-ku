# UI lint: sunset-carnival

3 distinct FAIL, 21 distinct WARN (162 findings over 24 language x size runs).

| Level | Rule | Element | Text | Detail | Langs | Sizes | Crop |
|---|---|---|---|---|---|---|---|
| FAIL | clip | `#h-goal>div.gt>#h-gt` | পথ পরিষ্কার | cut by #h-goal>div.gt>#h-gt (0px x, 3px y), 16 px of ink hidden | bn | 360x640 360x780 412x915 | crops/03-clip-bn-360x640-start.jpg |
| FAIL | clip | `#h-goal>div.gt>#h-gt` | रास्ता साफ़ करो | cut by #h-goal>div.gt>#h-gt (0px x, 2px y), 8 px of ink hidden | hi | 360x640 360x780 412x915 | crops/02-clip-hi-360x640-start.jpg |
| FAIL | clip | `#h-goal>div.gt>#h-gt` | نظّف الممر | cut by #h-goal>div.gt>#h-gt (0px x, 3px y), 15 px of ink hidden | ar | 360x640 360x780 412x915 | crops/01-clip-ar-360x640-start.jpg |
| WARN | tap-44 | `#h-ftue>div.card>#h-fskip` | বাদ দাও | 69x32 px < 44 px | bn | 360x640 360x780 412x915 |  |
| WARN | tap-44 | `div.top>#h-right>#h-hint` | ইঙ্গিত | 75x40 px < 44 px | bn | 360x640 360x780 412x915 |  |
| WARN | tap-44 | `#h-safe>div.top>#h-menu` | মেনু | 84x40 px < 44 px | bn | 360x640 360x780 412x915 |  |
| WARN | tap-44 | `#h-ftue>div.card>#h-fskip` | छोड़ें | 47x32 px < 44 px | hi | 360x640 360x780 412x915 |  |
| WARN | tap-44 | `div.top>#h-right>#h-hint` | संकेत | 73x40 px < 44 px | hi | 360x640 360x780 412x915 |  |
| WARN | tap-44 | `#h-safe>div.top>#h-menu` | मेनू | 84x40 px < 44 px | hi | 360x640 360x780 412x915 |  |
| WARN | tap-44 | `#h-ftue>div.card>#h-fskip` | Bỏ qua | 67x32 px < 44 px | vi | 360x640 360x780 412x915 |  |
| WARN | tap-44 | `div.top>#h-right>#h-hint` | Gợi ý | 75x40 px < 44 px | vi | 360x640 360x780 412x915 |  |
| WARN | tap-44 | `#h-ftue>div.card>#h-fskip` | Passer | 66x32 px < 44 px | fr | 360x640 360x780 412x915 |  |
| WARN | tap-44 | `div.top>#h-right>#h-hint` | Aide | 71x40 px < 44 px | fr | 360x640 360x780 412x915 |  |
| WARN | tap-44 | `#h-ftue>div.card>#h-fskip` | Saltar | 62x32 px < 44 px | es | 360x640 360x780 412x915 |  |
| WARN | tap-44 | `div.top>#h-right>#h-hint` | Pista | 74x40 px < 44 px | es | 360x640 360x780 412x915 |  |
| WARN | tap-44 | `#h-safe>div.top>#h-menu` | Menú | 84x40 px < 44 px | es | 360x640 360x780 412x915 |  |
| WARN | tap-44 | `#h-ftue>div.card>#h-fskip` | تخطٍّ | 50x32 px < 44 px | ar | 360x640 360x780 412x915 |  |
| WARN | tap-44 | `div.top>#h-right>#h-hint` | تلميح | 74x40 px < 44 px | ar | 360x640 360x780 412x915 |  |
| WARN | tap-44 | `#h-safe>div.top>#h-menu` | القائمة | 84x40 px < 44 px | ar | 360x640 360x780 412x915 |  |
| WARN | tap-44 | `#h-ftue>div.card>#h-fskip` | Lewati | 66x32 px < 44 px | id | 360x640 360x780 412x915 |  |
| WARN | tap-44 | `div.top>#h-right>#h-hint` | Petunjuk | 97x40 px < 44 px | id | 360x640 360x780 412x915 |  |
| WARN | tap-44 | `#h-ftue>div.card>#h-fskip` | Skip | 52x32 px < 44 px | en | 360x780 360x640 412x915 |  |
| WARN | tap-44 | `div.top>#h-right>#h-hint` | Hint | 69x40 px < 44 px | en | 360x780 360x640 412x915 |  |
| WARN | tap-44 | `#h-safe>div.top>#h-menu` | Menu | 84x40 px < 44 px | en id fr vi | 360x780 360x640 412x915 |  |
