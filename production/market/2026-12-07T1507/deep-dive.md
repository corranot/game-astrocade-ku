# Bedah backend live Astrocade + strategi (7 Des 2026, 15:07 UTC)

Sumber (semua publik / read-only tamu, tanpa bypass auth):
- Statsig + `exp-vardata` live: `docs/backend-seen-live.md` (auto-sync 2026-12-07T09:48Z).
- Runtime JS astrocade.com (43 chunk `_next`, 2,2 MB) dibedah statis ala `leanrea` (skill RE repo ini).
- Leaderboard publik astrotopper (`topper.json`, updated ~8 jam lalu) via `tools/market-check.js`.
- Astrocade MCP `list_my_games` (42 game) vs snapshot akun 1 Des (`data/account-snapshots/2026-12-01.jsonl`).

## 1. Cara distribusi bekerja sekarang

| Mekanisme | Fakta | Label |
|---|---|---|
| Feed swipe (web) | model `modelEntity-2-seq20260916_02`, rank 2.000 lalu rerank 100, `i2i_ratio 0.5` (separuh feed = "mirip game yang baru dimainkan"), riwayat disimpan server | `[SEEN: exp-vardata beam-web]` |
| Gallery/home | model `modelEntity-1`, rank 5.000, head row `recommended_trending`; skor = p50 x1 + SPR x1 + feed CTR x0,2 | `[SEEN: CFG 338691910, beam-web]` |
| Cold start | game baru disisipkan 7,5% slot gallery (3 slot teratas dilindungi) selama plays 75-150 dan p50 >= 40 s; theme row 25% | `[SEEN: CFG 338691910, 3478718458]` |
| Mati/hidup | < 200 plays atau p50 < 40 s = "dead game" | `[SEEN: CFG 288433364]` |
| Boost umur | play boost s.d. x1,2 (puncak 5.000 plays, habis 10.000 / 30 hari); update boost alpha 0,12 half-life 3 hari, 30 hari | `[SEEN: CFG 3478718458]` |
| Players' Choice | min 50.000 plays, retensi x15, sesi >= 300 s x10, dedup deskripsi (kNN) | `[SEEN: CFG 3478718458]` |
| Theme row | p50 >= 40 s dan p75 >= 75 s; `theme-affinity-ordering: treatment` (row diurutkan selera pemain) | `[SEEN]` |
| Search | plays x0,8 + kualitas x0,7 + nama x0,5, min 500 plays | `[SEEN: CFG 1005514169]` |
| Penalti | kreator sama di beta x0,25, remix x0,9; tema `minecraft`/`chess` disembunyikan dari row | `[SEEN: CFG 3478718458]` |
| Review ulang | otomatis bila plays >= 1.000 dan rasio report 24/48 jam >= 5% (shadow mode) | `[SEEN: CFG 1533132705]` |
| Kuota | publish 2/hari, republish 5/hari | `[SEEN: CFG 1244603571]` |
| Perubahan baru | `top-picks-realtime-v2` balik `treatment` -> `control` (Players' Choice tidak lagi realtime) | `[SEEN: drift log 7 Des]` |

Sinyal yang dikirim halaman ke pipeline data (Kinesis = jalur ranking/analitik) `[SEEN: chunk c34.js, LOGGER_EVENTS]`:
`GAME_IMPRESSION_STARTED`, `GAME_LOAD_STARTED`, `GAME_PLAY_LOAD_TIME`, `GAME_PREVIEW_LOAD_TIME`, `FEED_PLAY_BUTTON_CLICKED`,
`FEED_GAME_AREA_CLICKED`, `GAME_RUN_COMPLETED`, `GAME_SHARE`, `FEED_GAME_FPS`, `GAME_AUDIO_SESSION`, `ACTIVE_GAME_EVENT`,
`PAGE_VISIBILITY_CHANGE`, `CONTENT_REPORT_SUBMITTED`. `GAME_INTERACTION_HEARTBEAT` (`hadInput`) dan `GAME_PLAY_TIME_UPDATED`
tidak ke Kinesis langsung. Konversi iklan Google: `SECOND_SESSION_WITH_PLAY` (`activePlaySeconds`) = Astrocade membeli
pengguna yang kembali main. Bobot tiap sinyal di model: `[UNKNOWN]`.

## 2. Pola game yang sedang meledak (top 50 mingguan)

- 33 Original / 17 Remix. Banyak "MUDA": hampir semua plays didapat minggu ini (Kitten Princess Rescue +470K, Don't Touch the
  Lava +302K, Complete the Drawing +229K, Clean It Up ASMR +134K) = cold start + i2i bisa membawa game baru ke 100K+ dalam 7 hari.
- Kluster genre: voxel/TNT/"craft" (Minecraft-like, tapi ingat tema `minecraft` disembunyikan dari row), "steal"/heist, lava/obby,
  menggambar ("Draw One Part", "Complete the Drawing"), ASMR/satisfying (Clean It Up, Squishy Balloon Slime, Ice Cream Rolls),
  runner, simulator kerja kecil (Little Shop Cashier, Waterpark Restoration), sekolah/nyontek (Cheat Sheet, Sneaky Students).
- Kreator teratas menang lewat volume: CrazyHaribo 203 game (median 1,7K), CashFlowGames 240, Jdevs 167. Leevai beda: 73 game
  median 76K = kualitas per game. `[SEEN: astrotopper]`; kaitannya ke algoritma `[INFERRED]`.

## 3. Performa game kita (1 Des -> 7 Des, `list_my_games`)

Total 1.770.902 -> 1.884.464 (+113.562 dalam ~6 hari).
- Draw It Alive +45.085, Soap Carving +21.477, Blueprint Builder +14.632, Grab and Park +8.193, Reel & Hatch +4.786:
  5 game = 83% pertumbuhan. Semuanya 2D/one-finger atau puzzle santai; 2 teratas cocok persis dengan kluster pasar
  "menggambar" dan "ASMR".
- Game 3D baru tertahan di bawah ambang cold-start: Fix a Theme Park 47, Snow Skate Park 113, Wobbly Dish Tower 161,
  Draw to Save 217. Mereka belum melewati 150 (keluar `new`) / 200 (`dead_game_config`).
- 15+ game lama tumbuh < 300 plays/6 hari = praktis berhenti didistribusikan.

## 4. Strategi (urut dampak)

1. **#1: Gandakan kluster pemenang kita sendiri: menggambar + ASMR 2D.** Draw It Alive dan Soap Carving sedang naik dan pasar
   minggu ini juga dipimpin genre itu. Buat 1 game baru per minggu di kluster ini (mekanik baru, bukan remix: remix x0,9) dan beri
   update ke dua game itu: update boost alpha 0,12 berlaku 30 hari `[SEEN]`. Runner-up: simulator kerja kecil (kasir/restorasi).
2. **Lewati gerbang 40 s / 200 plays untuk game 3D baru.** p50 >= 40 s dan p75 >= 75 s adalah syarat row tema `[SEEN]`. Untuk
   Theme Park/Skate/Dish: aksi pertama < 5 s, level 1 tidak bisa gagal, loop 60-90 s sebelum layar hasil. Sampai lewat 200 plays,
   jangan rilis game baru lain (penalti kreator beta x0,25 `[SEEN]`).
3. **Kejar i2i:** separuh feed = game mirip yang barusan dimainkan `[SEEN]`. Judul + deskripsi harus memakai kata inti kluster yang
   sedang ramai ("draw", "ASMR", "satisfying", "steal", "lava") supaya model menaruh kita di sebelah hit besar, tapi tetap unik
   (dedup deskripsi kNN `[SEEN]`). Mekanisme pasti embedding `[UNKNOWN]`.
4. **Load & FPS = sinyal yang dikirim:** `GAME_PLAY_LOAD_TIME`, `GAME_PREVIEW_LOAD_TIME`, `FEED_GAME_FPS` dikirim ke Kinesis
   `[SEEN]`. Pertahankan aturan load <= 2 s dan potato-perf.
5. **Kembali main = yang dibayar Astrocade:** `SECOND_SESSION_WITH_PLAY` adalah konversi iklan mereka, Players' Choice memberi bobot
   retensi x15 `[SEEN]`. Hadiah harian, streak, leaderboard mingguan di semua game non-Toys.
6. **Hindari:** kata `craft`/`mine` di judul 3D, tema minecraft/chess (disembunyikan dari row), dan report pemain (review ulang
   otomatis di 1.000 plays + 5% report `[SEEN]`).
7. **Jangan habiskan energi pada 15+ game yang sudah datar**; satu update kecil hanya bila tujuannya memicu update boost dan
   game itu masih punya p50 > 40 s.
