# AAA Studio War-Room Blueprint: Membawa *Reel & Hatch* ke Players' Choice Secepatnya (2–8 Des 2026)

Disusun melalui kolaborasi 2 ronde (Audit Kode/Data Mandiri → Debat Lintas-Disiplin & Resolusi Konflik) oleh 5 pakar senior studio AAA berdasarkan **bedah backend Astrocade terbaru (Leanrea 1 Des)**, **snapshot live MCP (`1 Des 19:05 UTC` / `2 Des 02:05 WIB`)**, **snapshot `pc.json` Players' Choice (1 Des)**, dan **audit langsung seluruh kode `prototypes/reel-and-hatch/`**.

---

## 0. Susunan Tim Gabungan War-Room AAA

| Pakar | Spesialisasi | Fokus Audit di *Reel & Hatch* |
|---|---|---|
| **Dr. Elena Vance** | Principal RecSys & Growth Data Scientist *(ex-Roblox / Supercell / Riot)* | Formula `top_picks` (`CFG 3478718458`), kurva `τ=0.25`, pemodelan sprint `6.248` plays → 50K sebelum 8 Des, benchmark pemenang PC (`pc.json`), jembatan Web→App |
| **Kenji Takahashi** | Principal Game Director & Retention Architect *(ex-Supercell / Nintendo EPD)* | Audit `js/58_clocks.js`, `75_extra.js`, `85_gift.js`, `56_home.js`, `70_play.js`, `05_data.js`, `88_event_ui.js` untuk **retensi D1/D3/D7 (`15×`)** & **sesi >5 mnt (`10×`)** |
| **Marcus Lindqvist** | Principal Client Engine, Telemetry & Mobile WebGL Architect *(ex-Unity / Riot)* | Audit `src/game.entry.js`, `90_boot.js`, `10_audio.js`, `83_aura.js`, `53_atmos.js`, `66_itemart.js`, `22_alive.js`, `00_core.js` terhadap **`hadInput` 5 dtk**, **`FEED_GAME_FPS`**, PowerVR Android, TTFI, `window.run()` |
| **Sofia Alvarez** | Principal LiveOps, Viral Loop & ASO Strategist *(ex-King / Scopely)* | Audit `weekly-leaderboard-2`, `share-to-compete`, `lib.share`, `dedup-description`, lokalisasi 6 bahasa (`js/strings.js`), kalender boost 2–8 Des |
| **Camille Laurent** | Principal UX, Mobile Game-Feel & Art Director *(ex-Nintendo EPD / Blizzard / Supercell)* | Audit muted feed preview (`79b_hero.js`, `78a_intro.js`), HUD portrait `360×780` (`index.html`, `81_hudctx.js`), tactile feel Web tanpa haptics, `polish_level: exceptional` |

---

## 1. Posisi Live & Matematika Players' Choice (SEEN)

- **Game:** *Reel & Hatch* (`01M6H8H0CNN2WGAA3VE9GEAFF9`)
- **Plays Live (`1 Des 19:05 UTC`):** **`43.752`** (kurang **`6.248 plays`** ke gerbang `min_plays: 50.000`).
- **Kecepatan Rolling 24 Jam (SEEN):** `42.607` (30 Nov `19:20Z`) → `43.752` (1 Des `19:05Z`) = **`1.157 plays/hari`** (minimum yang dibutuhkan ke 8 Des = `938/hari`).
- **Tenggat Update Boost 30 Hari (SEEN):** `firstPublishedTimestamp = 1794135285` = **`2026-11-08 10:54:45 UTC`** → `update_recency_boost` (`α=0.12`, `half_life=3 hari`) berakhir **`2026-12-08 10:54:45 UTC` (`17:54 WIB`, sisa 6,66 hari)**. *(Catatan: Players' Choice sendiri tidak punya batas umur 30 hari, tetapi 8 Des adalah batas bonus boost `+12%`.)*
- **Publish Terakhir:** `2026-12-01 11:00:44 UTC` (`18:00 WIB`, Festival of Lights mingguan di semua laut) → jendela aturan jeda 24 jam terbuka **`2 Des 11:00 UTC` (`18:00 WIB`)**.
- **Metrik 7 Hari (`analytics-7d.txt:39`, SEEN):** `p50 = 111 dtk` | `p75 = 262 dtk` | `>5 mnt (deep_spr) = 20,5%` | `CTR = 53–59%` (cover GIF — elite, **JANGAN diubah**) | `likes = 16,5/1K` | `shares = 24,7/1K` (3,4× median PC `7,3/1K`!).
- **Visibilitas (`board/visibility.json`, 1 Des `12:32Z`, SEEN):** Web `3,6%` (terbaik `#5` di `farm:en`, `farm:fr`, `farm:id`), **`app = 0%`**, `webFeed = 0%`, `appFeed = 0%`.

### Formula Exact `top_picks` (`CFG 3478718458`, byte-identical 1 Des)
$$\text{score} = 15 \times \text{retention} + 10 \times \text{deep\_spr}_{>300\text{s}} + 0.033 \times p_{50} + 0.01 \times p_{75}$$
- Parameter aktif: `min_plays: 50000`, `pool_size: 60`, `min_pool_size: 20`, **`selection_temperature: 0.25`**, `knn_dedup_enabled: true` (`neighbor_model: "dedup-description"`), `top-picks-realtime-v2: treatment`.
- **Subtotal sesi *Reel & Hatch* saat ini:** `3.663 (p50) + 2.620 (p75) + 2.050 (>5m) = 8.333` (**#1 di seluruh akun**, jauh di atas *Draw It Alive* `6.001` dan *Rub It Away* `5.482`).
- **Tiga Fakta Matematis Kunci dari Dr. Elena Vance:**
  1. **Jembatan Langsung ke App Android/iOS (`platform-compare.json`, SEEN):** Berbeda dengan *Trending* (0/30 overlap Web vs App), **`top_picks` di Android & iOS mengambil dari pool Players' Choice yang SAMA dengan Web**. Tembus 50K + skor tinggi = tiket instan menembus `app = 0%`!
  2. **Tebing `τ = 0.25` (Winner-Take-Most):** Di suhu `0.25`, **`+0.50` skor = `7,4×` bobot undian**, **`+1.00` skor = `54,6×` bobot undian**. Sekadar lewat 50K dengan retensi lemah (12–16%, skor `10,1–10,7`) hanya masuk ekor `<10–15%` undian; menaikkan skor ke `12,4–14,8` membuka **`35–90%` draw share (`6K–22K plays/hari` gabungan Web+App)**.
  3. **Tebing 38 Detik di `p75`:** `p75 = 262 dtk` cuma **38 detik di bawah gerbang `300 dtk` (`deep_spr`)**! Menggeser `p75` dari `262s → 320s` (+58s) otomatis mendorong `deep_spr` `20,5% → ≥27%`, memicu lonjakan skor gabungan **`+1,23` hingga `+1,70`**!

---

## 2. 10 Temuan "Smoking Gun" Hasil Audit Kode & Data (SEEN)

| # | Penemu | File & Simbol Kode | Masalah Nyata di Build Live Sekarang | Dampak ke Players' Choice |
|---|---|---|---|---|
| **1** | Marcus | `src/game.entry.js:11` vs `js/90_boot.js:1` | `bootRun = window.run()` dipanggil otomatis setelah `90_boot.js` memproses `__runQ`, **menimpa `runResolve` skalar** sehingga Promise `window.run("play"|"preview")` milik host **TIDAK PERNAH RESOLVE** (sekaligus menimpa mode `edit`). | Merusak `runMs`, `GAME_PREVIEW_LOAD_TIME`, dan `play-without-reload` feed preview! |
| **2** | Marcus | `js/10_audio.js:1` (`hap()`) | Memanggil `lib.haptics.play(...)` **tanpa null-check atau `try/catch`** (berbeda dari `50_fish.js` & `65_shop.js`). | Meledakkan `GAME_ERROR` & memutus tick input di browser/WebView yang tidak punya `lib.haptics.play`. |
| **3** | Marcus | `js/90_boot.js:1`, `83_aura.js:1`, `53_atmos.js:1`, `66_itemart.js:1`, `22_alive.js:21-28` | `gfxBase()` mendeteksi PowerVR/Mali-G5x **tetapi membiarkan `GFX.tier = 0`**; HP Android 8-core tetap menyalakan `bloomWanted` (`copyFramebufferToTexture` + 4 pass fullscreen/frame) + **WebGLRenderer ke-2** (`iaTick` 30Hz readback) + `CUT_GLSL` `discard` di semua material opaque (mematikan Early-Z). | Biang kerok `fpsMin`/`fpsStd` drop di Android & ikut menahan visibilitas App (`app = 0%`). |
| **4** | Kenji + Marcus | `js/70_play.js:1` (`guideTarget`, `treadMount`) + `js/05_data.js:1` | Begitu `TUT.DONE` (~detik 90), panah panduan permanen memaksa pemain naik **treadmill Belt 1 AFK selama 115 detik diam tanpa input** (`20 → 250` speed) sementara fishing/chase tidak memberi Speed. | **Double killer:** menyebabkan tebing `p75 = 262s → 300s` **DAN** membuang ~23 denyut `hadInput: false` (ActiveGameSessionTracker berhenti menghitung durasi!). |
| **5** | Kenji | `js/75_extra.js:1` (`dailyCheck`, `DAILY_EGG`) + `index.html:216-252` | Di Hari 0 (`!S.dDay`), `dailyCheck()` **diam-diam return tanpa UI apapun**, dan **tidak ada tombol HUD** untuk membuka `pnDaily`. D1 tidak dapat telur; Hari ke-3 jatuh di D2, melewatkan jendela **D3 Astrocade (72–96 jam)**! Tidak ada "telur semalam" untuk memicu balik besok. | Mematikan pengali terbesar formula Players' Choice (**`retention × 15`**)! |
| **6** | Marcus + Camille | `js/intro_rules.js:2`, `78a_intro.js:1`, `05_data.js:1`, `65_shop.js:1`, `56_home.js:1` | **5 Lubang `hadInput: false` (>5 detik):** (1) Tur kamera pasif **5,9 detik**; (2) Treadmill AFK; (3) `CAST.WAIT [1.5,5]` + swing = **6,07 dtk**; (4) Spin Mystery/Aura **5,7 dtk** tak bisa di-skip; (5) Kartu beruntun **5,2 dtk** + tunggu telur. Ditambah `#spShade`/`#spTiles`/`#tap` menumpuk di atas kartu preview Astrocade. | Membuang denyut `hadInput` 5 dtk pertama, menaikkan TTFI > 5 dtk, menyusutkan `p50`/`p75`/`>5m` terukur. |
| **7** | Sofia + Marcus | `js/00_core.js:1` (`scoreCode`, `submitScore`) | Mengirim integer 14 digit bit-packed (`11.000.000.100.116`) ke `lib.addPlayerScoreToLeaderboard`. Modal native `weekly-leaderboard-2` & kartu `share-to-compete-dynamic-thumbnail` menampilkan angka 14 digit mentah yang terlihat seperti bug! | Merusak fitur viral native Astrocade (`share-to-compete`) dan spam panggilan leaderboard tiap 60 detik. |
| **8** | Sofia + Camille + Kenji | `js/78_cut.js:1`, `88_event_ui.js:57-96`, `82_ftue.js:1` | `shareRareCatch` dikunci di Mythic+ (`r.index >= 5`, peluang **0,7%** — 99% pemain D0 tak pernah lihat tombol Share!), menggambar **oval 2D kasar** alih-alih pet 3D, memakai `click` bukan `pointerup`, `c.biome` di-hardcode `11`, dan `UNL.RANKS` terkunci sampai 8 tangkapan. | Menyia-nyiakan potensi viral `lib.share` (`24,7/1K → 40+/1K`) & rivalitas dini. |
| **9** | Sofia + Elena | Listing live (`game-01M6H8H0CNN2WGAA3VE9GEAFF9.json`) + `js/strings.js:1-27` | Deskripsi live salah fakta (**"upgrade your boat to explore 10 seas"** — padahal tidak ada kapal & sudah 11 laut!) dan memakai kata-kata mirip `Steal an Egg` (risiko `knn_dedup` di Players' Choice). **Bahasa Prancis (`fr`) 100% hilang** di `_extraUI`/`_extraNameLocales` padahal `farm:fr` salah satu dari 3 row aktif! | Risiko kena filter `dedup-description` di `top_picks`, salah baca `semantic-code` di App, dan teks Inggris bocor di pool `farm:fr`. |
| **10** | Camille | `index.html:60-67,180,215`, `81_hudctx.js:2`, `58_clocks.js:1` | **`#bite` (`!`) tidak bisa di-tap langsung** (`pointer-events:none`); tumpukan kiri HUD memakan 57% tinggi layar (`408px`) & menabrak `#banner`; `BAG 6/9` terpotong ke kiri layar; Golden Spot pertama terbuang saat tutorial; pemain balik D1 mendarat di spawn kosong, bukan di farm hidup mereka. | Mengurangi rasa "instant click" pemain baru (`learning_curve: instant`) & nilai emosi `polish_level: exceptional`. |

*Catatan teknis tambahan dari Marcus:* `mergeSession()` di `js/00_core.js` juga menjatuhkan `S.auras` dan `S.codexPaid` saat late-save merge; `warmAudio` (35+ SFX + `OfflineAudioContext`), `ambMusFetch` (5 musik), dan `7× 2048×1024 skinLoad` berjalan **sebelum tap pertama** di muted preview; serta `tools/build.sh` belum memakai `--minify-identifiers` (~200 KB hemat instan dari `748,9 KB` `game.js`).

---

## 3. Resolusi 5 Debat Besar Lintas-Disiplin (Ronde 2)

1. **Jadwal Rilis (Elena + Sofia + Kenji + Marcus — SEPAKAT 2 GELOMBANG):**
   - **Semula:** Elena minta 1 update besar (4 Des), Sofia minta Wave 1 Viral (2 Des) + Wave 2 Retensi (5 Des).
   - **Resolusi Final:** **2 Gelombang Bedah (`2 Des 14:00Z / 21:00 WIB` + `5 Des 14:00Z / 21:00 WIB`)**, dengan **seluruh fondasi Retensi D1/D3/D7 + P0 Engine + jembatan 38 detik `deep_spr` masuk di Gelombang 1!**
   - **Alasan Matematis & Fisika Pengukuran:**
     - Integrasi `B(t) = 0.12 · 2^(-Δt/3)` menunjukkan 2 Gelombang memberi rata-rata boost **`8,84%` vs `7,64%`** (`+15,7%` energi boost lebih tinggi, lantai ≥`6%`, reset penuh `+12%` pada 5 Des tepat saat menembus 50K).
     - D1 butuh `24–48 jam` dan **D3 butuh `72–96 jam`** untuk tercatat. Jika retensi baru rilis 5 Des, metrik D3 baru matang 8–9 Des (lewat tenggat!). Rilis 2 Des membuat **D1 matang 3–4 Des** dan **D3 matang 5–6 Des** — siap penuh saat lewat 50K!
     - **Koordinasi portofolio:** Geser peluncuran perdana `Fix It Doodle: Pet Rescue` ke **3–4 Des** (nol tabrakan hari yang sama dengan Wave 1 `2 Des` atau Wave 2 `5 Des`).

2. **Teks Deskripsi `dedup-description` vs Identitas Row `Farm` (Elena + Sofia — SEPAKAT):**
   - Menghapus total kata-kata kloningan `Steal an Egg` (*"outrun, magic eggs, monsters, coin-making, train speed"*) sekaligus mengunci verba taksonomi `farm` (`CFG 2545188187`: *grow, harvest, farm*) dan fakta kode (`11 seas`, `71 sea creatures`, `Festival of Lights`, tanpa "boat").
   - **Kandidat Final Gabungan (144 karakter — simpan sinkron di listing & `index.html:8`):**
     > `Cast off the pier, reel ocean surprises & grow a sunny island farm! Raise & harvest 71 sea creatures across 11 seas in weekly Lantern Festivals!`
   - *(Alternatif A dari Sofia, 142 kar: `Cozy pier fishing & island farming! Cast rods across 11 ocean biomes, raise 71 sea creatures on your sunny farm & join the Festival of Lights.` | Alternatif B dari Elena, 140 kar: `Cast off the pier, reel rare ocean eggs, dodge sea monsters & grow a coastal farm! Hatch, harvest & sell across 11 seas in weekly Festivals!`)*

3. **Tur Pembuka 5,9 Detik vs Perlindungan `p50 = 111 dtk` (Kenji + Marcus + Camille — SEPAKAT):**
   - **Keputusan:** Potong tur 5,9 dtk → **1,2 detik camera swoop (`REPEAT_TOUR_DURATION`) yang langsung batal pada sentuhan pertama (`TOUR_SKIP_AFTER_SECONDS = 0`)**, **SAMBIL mempertahankan `SPAWN.z = 59` + `DREAM` Golden Run (`31,6 m/s`)**.
   - **Hasil:** Pemain baru tetap melihat Farm mereka sekilas (sehingga "RUN HOME!" masuk akal) saat berlari aktif `2,0 detik` ke dermaga (`hadInput: true` tercatat di denyut 5 detik pertama, lemparan pertama `<4,5 detik`, tes `onboarding.test.mjs` tetap utuh, dan nol risiko menurunkan `p50 = 111 dtk`).

4. **Budget GPU PowerVR Android vs Visual `exceptional` & HUD `360×780` (Marcus + Camille + Kenji — SEPAKAT):**
   - **Matikan `bloomWanted()` & `lensWanted()` secara keras pada `!GFX.lowGpu && !TOUCH`** — ganti glow dengan sprite additive tanpa `discard` + vignette bahaya CSS (hanya animasi `opacity` dengan `will-change:opacity`, nol `box-shadow`/`backdrop-filter`).
   - **Hapus loop readback 30Hz `iaTick`/`iaWarm` di Wave 1** (Wave 2: hapus WebGLRenderer ke-2 `IA.r` sepenuhnya). Untuk **kartu `#rareShare`**, ambil 1 snapshot crop langsung dari `RENDER.domElement` saat `cutHatch` (pet 3D asli sudah dirender di `CUT.scene` — nol konteks WebGL baru, nol spike FPS!).
   - **HUD Portrait `360×780` dipangkas `408px → 136px`:** Kiri maksimal 3 baris (`pCash`+`pLuck`, `pSpeed`, dan 1 **Context Pill** bergilir yang sembunyi saat chase); kanan jadi grid `2×2` (`FARM` menyerap Eggs+Settings, `CODEX`, `RANKS`, **`GIFTS`** berbadge `"EGG 1:20"` / `"VAULT!"` yang menampung strip 7 hari + Tide Vault + Playtime Gifts); **Tide Vault** juga tampil diegetik di gerbang Farm dengan beacon emas `52_hilite.js`.
   - **Aturan keras input:** `#rareShare` ditempatkan di banner atas (`top:14px`, jauh dari joystick `#stk` & `#bCast`), pakai `pointerup` **TANPA `stopPropagation()`** agar gesture tetap naik ke `document` (Playbook §10 #3), pemicu: **`(isNew && (r.index >= 3 || c.event)) || r.index >= 5`** (cooldown 180 dtk, sembunyi saat `CHASE.on`).

5. **Migrasi Bug Skor Leaderboard 14-Digit `1e13` (Marcus + Sofia + Elena — 2 OPSI UNTUK KEPUTUSAN LARISHA):**
   - **Opsi A (Aman Tanpa Wipe — Direkomendasikan Default):** Di Wave 1 (`js/00_core.js`), hentikan spam `actS` 60 dtk, pasang `scoreSpeed(v)` dual-decode (`v >= 1e13 ? legacyDecode(v) : v`), dan pasang gerbang otomatis **`CLEAN_LB_EPOCH = Date.UTC(2026, 11, 7, 0, 0, 0)`** (Senin 7 Des `00:00Z`) agar tepat saat tab *Weekly* reset, skor langsung bersih menjadi integer `Math.floor(S.speed)` tanpa kalah dari entri lama `1e13`.
   - **Opsi B (Bersih Instan Mulai 2 Des):** Langsung ganti ke `Math.floor(S.speed)` di Wave 1 dan publish dengan **`keep_leaderboard: false`** (menghapus skor 14-digit lama yang memang tidak terbaca) sehingga `weekly-leaderboard-2` dan `share-to-compete-dynamic-thumbnail` langsung tampil rapi sejak 2 Des.

---

## 4. Rencana Eksekusi Detail 7 Hari (2–8 Des 2026)

### PRE-WAVE — SEKARANG s/d `2 Des 18:00 WIB` *(Nol Kuota Publish — Eksekusi Owner)*
1. **Pin 2 game di profil Astrocade Larisha:** **`Reel & Hatch`** + **`Draw It Alive`** (`isPinned: false` saat ini).
2. **Balas komentar terbaru** di halaman *Reel & Hatch* (33 komentar — khusus bahas game, nol jargon internal) menggoda Laut ke-11 *Crystal Reef* & *Festival of Lights* Minggu ke-2.
3. **Siapkan 1–2 klip pendek** (TikTok/Reels/Shorts + tautan creator share) menyorot *Prism Shard Storm* boss chase, *Golden Run* rainbow aura, atau *Lantern Egg* hatch.
4. **Biarkan cover GIF apa adanya** (CTR `53–59%` sudah sangat kuat).
5. **Tetap `disableRemix: true`** hingga lewat 50K (menghindari tabrakan `remix_family_dedup` di Farm & Players' Choice; baru pertimbangkan sekuel *self-remix* **setelah** 50K/8 Des untuk menembus row App tambahan).

### WAVE 1 — "Operation Heartbeat, Retention & Stability" (`2 Des ~14:00Z / 21:00 WIB`)
*Target: Menghentikan seluruh kebocoran telemetri/crash, menyalakan retensi D1/D3 tepat waktu, memecah tebing 38 detik `p75 → 300s`, memperbaiki viral share + ASO + `fr`, mereset boost `+12%` tepat 4 jam sebelum rollover Festival Minggu ke-2 (`18:16Z`).*

- **A. P0 Engine, Telemetri `hadInput` & Stabilitas Android (`Marcus`):**
  1. `src/game.entry.js:11` & `js/90_boot.js:1`: Hapus panggilan dobel `bootRun=window.run()`, ganti skalar `runResolve` menjadi array `runResolvers[]`, pastikan tap pertama di preview langsung masuk play tanpa double-tap `#tap`.
  2. `js/10_audio.js:1`: Bungkus `hap()` dengan `try { window.lib?.haptics?.play?.(...); } catch {}` (nol `GAME_ERROR`).
  3. `js/90_boot.js:1`, `83_aura.js:1`, `53_atmos.js:1`: Set `GFX.lowGpu=true` pada PowerVR/Mali-G5x/Adreno-61x, matikan `bloomWanted()` & `lensWanted()` pada `!GFX.lowGpu && !TOUCH`, matikan auto-upgrade balik ke Tier 0; hentikan loop 30Hz `iaTick`/`iaWarm` (`js/66_itemart.js:1`).
  4. Boot & Muted Preview: Tunda `warmAudio`, `ambMusFetch`, dan `sk1..sk6` hingga `startPlay()`; tambahkan `--minify-identifiers` di `tools/build.sh` (~200 KB lebih ringan); update `DATA.lastIn` di `pointermove`.
  5. Save Hygiene (`js/00_core.js:1`): Pertahankan **`SAVE_V = 1`**, patch `mergeSession()` agar tidak menghapus `S.auras`/`S.codexPaid` serta menggabungkan `vaultEgg` & `pt` harian, tambahkan `saveDirty` + flush `pagehide`, terapkan fix leaderboard (Opsi A `CLEAN_LB_EPOCH` atau Opsi B).
- **B. Fondasi Retensi D1/D3/D7 `15×` & Jembatan 38 Detik `deep_spr` `10×` (`Kenji`):**
  1. **Kalender 7-Hari Terlihat + Tangga Telur D1/D3/D7 (`75_extra.js`, `85_gift.js`):** Tanam strip 7 hari di dalam `pnGift` + tampilkan stamp Hari 1 non-blocking setelah Peti #1 (`S.chestN >= 1`). Peta ulang `DAILY_EGG` ke `{2: Epic, 3: Legendary, 4: Mythic, 7: Secret/Divine}` (kena tepat di jendela **D1 24–48j**, **D3 72–96j**, dan **D7 168–192j**).
  2. **Overnight "Tide Vault" + 5-Min Welcome-Back Frenzy (`00_core.js`, `60_farm.js`, `58_clocks.js`):** Field aditif `S.vaultEgg` (terpisah dari 2 slot inkubator) diberikan pada tangkapan #3 di D0, matang dalam 16 jam / hari UTC berikutnya menjadi makhluk Epic+ **+ memicu Frenzy 5 menit (`×2 Luck + ×2 Speed + bonus 3 misi`)** saat ditetaskan — memaksa balik D1 + mendorong sesi balik `≥5 mnt` (tier iklan `50×`) sekaligus cocok dengan `push_new_player_v2: continue`! Perpanjang `CLK.AWAY_MAX = 86400` (24 jam).
  3. **Hancurkan Tembok Treadmill AFK 115 Detik & Tebing Menit 2–5 (`56_home.js`, `70_play.js`, `05_data.js`):**
     - `homeTick()`: berikan **`+8 × TREADS[S.tmId-1].perStep × boostMult("speed")` Speed** setiap telur aman pulang (`2×` untuk Boss) + ubah `HOME.HATCH_CUT` menjadi `Math.max(20, Math.round(remaining * 0.25))`.
     - Treadmill interaktif: tap/hold saat di treadmill memberi **burst kecepatan `2×`** (tetap ada fallback `1×`, menjaga `hadInput: true`).
     - `guideTarget()`: prioritaskan `SPOT.on` → `S.chest > 0` → telur siap tetas → Belt terjangkau; tidak pernah mengunci pemain di `"TRAIN SPEED"` Belt 1.
     - Re-curve harga awal (`05_data.js`): `BIOME_REQ[1..2]: 250→150, 1000→600`; Belt 2 `$15K→$6K`; Inc Lv1 `$50K→$12K`; Reel Lv1 `$60K→$15K`; Trail 1 `$50K→$18K`; Cane Rod `$250K→$75K`.
  4. **Jangkar Playtime Gifts ke 3m/5m/15m & Hilangkan Sisa Lubang `hadInput` (`85_gift.js`, `58_clocks.js`, `05_data.js`, `65_shop.js`):**
     - Pindah hadiah: **Aura Roll di 180s (3m)**, **Mystery Egg Rare+ di 300s (5m)**, **Epic+ Egg di 900s (15m)**, **Legendary+ di 1800s (30m)**; simpan `S.pt` selama hari UTC sama (`dayNum()`); badge hitung mundur `"EGG 1:20"` di tombol `GIFTS`.
     - `CAST.WAIT: [1.5, 5] → [1.1, 2.8]` + prompt tap-to-lure; `MYSTERY.SPIN_S: 4.2→2.2s`, `SPIN.HOLD: 1.5→0.8s` + tap-to-skip `0.5s`; gabung kartu Starter+Welcome; gerbang `spotStart()` pasca `TUT.DONE` (`SPOT.next = 12s`); `BOSS.MIN_CAUGHT = 4`.
- **C. UX Preview/HUD P0, Viral `lib.share`, ASO & 6 Bahasa (`Camille` + `Sofia`):**
  1. **Preview & 1,2 dtk Swoop (`index.html`, `78a_intro.js`, `intro_rules.js`):** Bersihkan `#spShade`/`#spPromise`/`#spTiles` saat `#title.on`; 1,2 dtk swoop batal instan saat disentuh (`TOUR_SKIP_AFTER_SECONDS = 0`, tetap `SPAWN.z=59` + `DREAM`); jadikan **`#bite` bisa di-tap langsung** (`pointer-events:auto` → `castTap()`).
  2. **HUD Portrait `360×780` Rapi (`index.html`, `81_hudctx.js`):** Pangkas tumpukan kiri `408px → 136px` (3 baris max + 1 Context Pill bergilir, sembunyi saat chase), kanan jadi 2×2 (`FARM`, `CODEX`, `RANKS`, `GIFTS`), pindahkan `BAG X/9` ke atas slot 1, sembunyikan `#festivalHud` sebelum `S.tut >= 7`.
  3. **Viral `lib.share` (tanpa `image`, cover Larisha tetap tampil):** Banner `#rareShare` di atas layar (`top:14px`, `pointerup` tanpa `stopPropagation`), crop pet 3D langsung dari `RENDER.domElement`, pemicu `(isNew && (r.index >= 3 || c.event)) || r.index >= 5` (cooldown 180 dtk, pakai `f.sea` asli); tambah tombol `"CHALLENGE FRIENDS"` di `#pnRanks`, New Sea Unlock, dan Boss Escaped; turunkan `UNL.RANKS: 8 → 3`.
  4. **ASO & Lokalisasi (`js/strings.js`, `index.html:8`, listing):** Lengkapi 100% bahasa **Prancis (`fr`)** di `_extraUI`/`_extraNameLocales` + 6 kunci inventory `es/pt/fr/ar`; perbarui deskripsi listing anti-`dedup-description` saat publish Wave 1.
  5. **QA Wajib Sebelum Publish Wave 1:** Jalankan semua unit test `tests/*.test.mjs`, audit sentuh `360×780` (`STUCK=1`), verifikasi `servedVersionId`, dan jalankan `tools/row-language-check.js` 2–4 jam pasca live di 6 bahasa + App (`android`/`ios`).

### 3–4 DES — Jeda Pengukuran 48 Jam & Jendela Aman Portofolio
- Pantau dampak Wave 1 pada: plays/hari (target `1.500–1.850/hari`), `p50/p75/>5m`, D1 return, `shares/1K`, FPS Android, dan `row-language-check.js` (Web + Android/iOS, 5 seeds / 5 guests).
- **Jendela aman rilis `Fix It Doodle: Pet Rescue`** (3 atau 4 Des — nol tabrakan dengan Wave 1 maupun Wave 2 *Reel & Hatch*).

### WAVE 2 — "Operation Exceptional Polish & Weekend Boost Refresh" (`5 Des ~14:00Z / 21:00 WIB`)
*Target: Reset penuh update boost `+12%` tepat pada setengah-umur 72 jam untuk lonjakan akhir pekan melewati 50.000 plays + mengangkat `polish_level` menuju `exceptional`.*
1. **Engine Soak Upgrades (`Marcus`):** Hapus `WebGLRenderer` ke-2 (`IA.r`) ke `WebGLRenderTarget` tunggal di `RENDER` utama; batasi `CUT_GLSL` `discard` hanya untuk occluder dekat kamera (mengembalikan Early-Z PowerVR).
2. **Visual Juice & D1 Living Farm (`Camille`):** Orbit kamera `1,4 dtk` melintasi Farm hidup yang memancarkan `coinFly` saat pemain kembali D1 (tap-to-skip); siluet sea-monster melompat di `79b_hero.js`; `#bCast` recoil + ring bidik air + vignette bahaya CSS (`opacity`-only) + `+8°` FOV warp saat chase; squash-stretch + 60ms hit-stop saat telur menetas; beacon emas diegetik untuk Tide Vault di gerbang Farm; ganti kartu negatif `POWER FADED!` menjadi toast progres aura aspiratif.
3. **Festival Stickiness (`Kenji`):** Checklist Festival klik-bisa (5 makhluk, 3 milestone mingguan) + pity 2-lemparan untuk Lantern Egg pertama tiap hari UTC baru + tuning angka berdasarkan data 48 jam Wave 1.

---

## 5. Proyeksi Skor & Hasil Pasca-50K (INFERRED — Dr. Elena Vance)

| Skenario | `p50` | `p75` | `>5 mnt` | Retensi | Skor `top_picks` | Estimasi Draw Share (Web + App) | Estimasi Plays/Hari |
|---|---:|---:|---:|---:|---:|---:|---:|
| **Baseline Sekarang** *(bila langsung 50K tanpa fix)* | 111s | 262s | 20,5% | ~12–16% *(inferred)* | **10,13 – 10,73** | `<15%` (ekor pool) | `~1,5K – 3K/hari` |
| **Konservatif Pasca Wave 1+2** | 125s | 300s | 26,0% | 18–20% | **12,4 – 12,9** | **`35% – 60%`** | **`6K – 12K/hari`** |
| **Target Pasca Wave 1+2** | 140s | 330s | 30,0% | 24–26% | **13,6 – 14,8** | **`70% – 90%`** *(setara Frost Harbor 85%)* | **`12K – 22K/hari`** |

- **Prediksi Tembus 50.000 Plays:** ~**5 Des malam (`19:00Z`)** — memberi **~3 hari penuh** sisa boost sebelum batas 8 Des `10:54Z`, sekaligus membuka pintu langsung ke **App Android/iOS `top_picks`**.
