# Astrocade Backend, Algoritma Discovery & Playbook Strategi Game (Update Des 2026)

> **Catatan Metodologi & Pelabelan Bukti (Disiplin `leanrea`)**
> Analisis ini menggabungkan tiga sumber data utama: (1) Dokumentasi resmi Astrocade MCP & Game Dev Guide, (2) Audit langsung kode & portofolio 42 game di akun Anda, serta (3) Engineering Blog Astrocade, Astro Academy (Lesson 6–8), dan data pelacakan empiris 208.421 game publik Astrocade per Nov–Des 2026.
> - **[VERIFIED]**: Terverifikasi langsung dari spesifikasi resmi/MCP/dokumen Astrocade.
> - **[EMPIRICAL]**: Berdasarkan data pelacakan pasar & analitik katalog publik Astrocade.
> - **[INFERRED]**: Disimpulkan dari pola arsitektur & perilaku sistem.
> - **[UNKNOWN]**: Infrastruktur privat/internal yang tidak terbuka untuk publik (memerlukan inspeksi bundle/APK lokal via CLI `leanrea` secara terpisah).

---

## 1. Bedah Lengkap Arsitektur Backend & Runtime Astrocade

| Lapisan Sistem | Spesifikasi & Mekanisme Aktual | Status Bukti |
|---|---|---|
| **Runtime Sandbox** | Portrait fixed iframe **720 × 1280 CSS px** (scaling ditangani host). Atribut `sandbox="allow-scripts allow-pointer-lock"`. Memblokir `localStorage`, `sessionStorage`, cookies, popup, `alert`/`confirm`, dan semua network call eksternal (no custom API/WebSocket/analytics) kecuali CDN JS yang disetujui & aset CDN Astrocade. | **[VERIFIED]** |
| **Build & Storage Pipeline** | Game multi-file di-rebundle menjadi **IIFE publish bundle** (batas bundle akhir **6 MB**, unpacked source **64 MB**, single asset **5 MB**, single game file **10 MB** via signed PUT URL). Aset wajib berada di CDN Astrocade. | **[VERIFIED]** |
| **Host–Iframe Bridge** | Host menyuntikkan 3 global sebelum `window.run(mode)` dipanggil: `window.lib`, `window.gameConfig` (serializable JSON dari `game_config.json`), dan `window.mode` (`'edit'` atau `'play'`). | **[VERIFIED]** |
| **Static Code Scanner (Feature Detection)** | Platform **memindai kode game secara statis** untuk mendeteksi pemanggilan `lib.haptics.*`, `lib.motion.*`, `lib.camera.*`, `lib.mic.*`. Kode dilarang meng-alias `lib` agar scanner backend tahu fitur hardware apa yang dipakai game. | **[VERIFIED]** |
| **Persistence Backend** | **1) User Save State:** `lib.saveUserGameState()` — 1 slot JSON per user per game, sifatnya *full overwrite* (bukan merge).<br>**2) Leaderboard:** Hanya di-provision backend jika `persistent_storage_config.leaderboard` dideklarasikan di `game_config.json` (key ini otomatis di-strip dari `window.gameConfig` saat runtime). Mengubah `sort_ascending` mereset seluruh leaderboard saat publish. | **[VERIFIED]** |
| **Server-Side AI Proxy** | `lib.llm()` meneruskan chat completion ke backend Astrocade dengan *server-side rate limit*. Cap keras: maks 100 pesan, 50.000 karakter/pesan, 200.000 karakter agregat, 10.000 karakter `systemPrompt`, maks 4.096 output token. | **[VERIFIED]** |
| **Native Device Bridge (iOS App Nov 2026 & Android)** | - `lib.haptics`: rate-limit motor maks 20 efek/detik, burst 6, multi-efek jeda min 500 ms, maks 8 efek/pola, buzz maks 1000 ms.<br>- `lib.motion`: sensor 60–100 Hz, tilt terkalibrasi 2°–25° dengan auto-fallback drag/keys.<br>- `lib.camera`: video/snapshot lokal.<br>- `lib.mic`: `level`, `onPeak`, dan `onWord` pengenalan kata on-device hingga 16 daftar × 256 entri.<br>Semua data kamera/mikrofon diproses on-device dan dilarang dikirim ke `lib.llm` atau save state. | **[VERIFIED]** |
| **Telemetry & Causal World-Model Engine** | Mencatat **140M–220M+ sesi bulanan** (10M+ pemain bulanan). Backend merekam setiap tap, retry, dan durasi sesi dalam 5 bucket presisi: **0–10 dtk**, **10–30 dtk**, **30–60 dtk**, **2–5 menit**, dan **10+ menit** — sekaligus dipakai untuk melatih model ranking & AI world-model kausal mereka. | **[VERIFIED]** |
| **Review, Live-Update & Delisting Pipeline** | Publish pertama / pasca-reject masuk antrean `pending_review` (wajib punya thumbnail 2:3 non-placeholder dari `generate_thumbnail` + `set_thumbnail`, plus moderasi judul/deskripsi).<br>**Celah strategis:** Setelah game berstatus `approved`, update berikutnya via `publish_game` **langsung live tanpa menunggu review ulang**. Sebaliknya, game baru yang gagal menahan pemain dalam **1–2 hari pertama** berisiko di-delist / diputus distribusinya dari feed. | **[VERIFIED]** |
| **Remix Lineage Backend** | Setiap remix menyimpan *family tree* (jejak relasi) ke game sumber asli. | **[VERIFIED]** |
| **Internal DB / Cloud Infrastructure** | Detail database privat, bobot pasti (*exact weights*) model RecSys, dan endpoint internal tidak dipublikasikan dan tidak terlihat dari MCP. | **[UNKNOWN]** |

> **Catatan Inspeksi Lokal (`leanrea`):** Jika ingin menggali endpoint API internal atau bundle frontend/APK secara lokal, jalankan `npx skills add aicodeking/leanrea` di Claude Code / Gemini CLI / Cursor, lalu targetkan file `.apk` Astrocade Android atau bundle JS dari `astrocade.com`.

---

## 2. Analisis Mendalam Pola Algoritma Discovery & Monetisasi (Update Nov–Des 2026)

### A. Cara Kerja Learned Ranking Model Astrocade
Berdasarkan publikasi engineering RecSys Astrocade (*The Hardest Recommendation Problem in Tech*) dan Astro Academy:

1. **Depth of Engagement di atas Clickbait CTR [VERIFIED]**
   Algoritma Astrocade secara eksplisit menolak optimasi CTR murni. Thumbnail clickbait yang memicu tap tinggi tetapi ditinggalkan dalam hitungan detik justru **menghancurkan skor ranking game**.
2. **Cold-Start AI Understanding [VERIFIED]**
   Karena game baru tidak punya review atau histori, model AI Astrocade membaca **judul, thumbnail, dan kode sumber game** saat publish untuk mengklasifikasikan genre/mekanik dan melemparnya ke *seed cohort* awal.
3. **Jendela Evaluasi Brutal (5 Bucket Sesi) [VERIFIED]**
   - **0–10 detik (Download & FTUE Gate):** Drop-off besar di sini didiagnosis sebagai kegagalan loading atau kebingungan layar awal. Standar keras Astro Academy (Lesson 7): game harus selesai muat dan siap dimainkan **di bawah 10 detik** pada simulasi jaringan **3.000 kbps / latensi 150 ms** (cache dimatikan), dihitung sejak tombol Play ditekan.
   - **10–30 detik (Time-to-Fun / Core Loop Gate):** Ambang batas krusial. Sesi baru dihitung sebagai **Significant Play** (dan dibayar) jika menembus **30 detik**.
   - **30–60 detik & 2–5 menit (Retention & Ranking Engine):** Astrocade menyebut 3–5 menit sebagai jendela evaluasi sejati apakah pemain benar-benar menyukai game. Inilah sinyal utama yang mendorong distribusi feed skala besar.
   - **10+ menit (Staying Power / Players' Choice Signal):** Dipicu oleh *meta-loop*, progresi, dan koleksi.
4. **Live Content Re-scoring [VERIFIED]**
   Karena game terus diupdate, fitur ranking mengalami *decay*. Update rutin pada game yang sudah `approved` (tanpa merusak stabilitas) dapat memicu evaluasi ulang kualitas.

### B. Dua Mesin Distribusi: *Trending* vs *Players' Choice*
Data pelacakan per jam terhadap 208.421 game publik dan 7.215 kreator (Arcadar, 30 Nov 2026):

| Metrik Empiris | Trending | Players' Choice | Implikasi Strategis |
|---|---|---|---|
| **Slot Aktif Bersamaan** | ~31 game | ~34 game | Persaingan ketat; rotasi cepat |
| **Durasi Bertahan (Median)** | ~1 jam (sangat cepat) | ~4 jam (terlama 26+ jam) | Trending = tes cepat; Players' Choice = panen trafik |
| **Usia Game saat Masuk (Median)** | 15 hari (25/207 usia ≤ 3 hari) | 23 hari (**0 game** usia < 1 hari) | Game baru wajib target **Trending** dulu, bukan langsung Players' Choice |
| **Median Total Plays** | 11.964 plays | 257.452 plays | Players' Choice hanya mengangkat game yang sudah terbukti |
| **Proporsi Game Remix** | **61,8%** | 27,7% | Remix sangat kuat untuk menembus Trending cepat |
| **Median Like Rate (Likes/Plays)** | **1,49%** | **1,75%** (rata-rata platform: 1,3–1,45%) | **Like Rate ≥ 1,75%** adalah ambang kunci masuk Players' Choice |
| **Judul Mengikuti Pola Teruji** | 36,7% | **47,9%** | Pola judul teruji mendongkrak peluang tembus 100K plays |
| **Dampak Trafik Harian** | Gabungan featured: **+6.485 plays/hari** (7× lebih tinggi dibanding non-featured +909/hari) | — | Masuk slot featured memberi akselerasi eksponensial |

### C. Ekonomi Payout & Pola Hit Terkini **[EMPIRICAL & VERIFIED]**
- **Threshold Payout:** 100.000 lifetime *Significant Plays* (durasi ≥ 30 detik). Mencapai 100K plays menempatkan 1 game di **Top 2%** dari seluruh katalog Astrocade.
- **Rate Aktual (Nov–Des 2026):** Base **$0,10 per 1.000 significant plays × 4× bonus sementara = ~$0,40 per 1.000 significant plays** (turun dari 5× sebelum 31 Okt 2026). Dengan rasio konversi rata-rata ~84% play menembus 30 detik, 1 juta raw plays menghasilkan estimasi **~$336**.
- **Pola Judul & Konsep Pemenang:**
  - Formula judul dengan median plays tertinggi: **`+1 ...`** (median 13,3K), **`...craft`** (median 8,87K), **Makeover / Dress-up** (median 4,33K), serta kata aksi cepat (`Run`, `Rush`, `Eat`, `Steal`, `.io`, `Wash & Flip`).
  - Di Top 25 All-Time, **konsep fisik 1 detik mendominasi** (menghancurkan, memotong, meluncur, menggali, menabrak) — pemain langsung paham apa yang harus dilakukan dari thumbnail dalam **1 detik** tanpa membaca teks.

---

## 3. Audit Forensik Portofolio Akun (42 Game · 1.855.752 Total Plays)

Ringkasan performa akun: **37 game publik** dengan total **1.855.752 plays** (rata-rata **~50.155 plays/game**) dan **7 game menembus 100K+ plays (Top 2% platform)**.

### A. Pola DNA Pemenang di Akun
| Tier | Contoh Game | Total Plays | DNA Keberhasilan |
|---|---|---|---|
| **Mega Hit (100K–220K)** | *Splash Master #1* (220,6K), *Draw It Alive* (197,3K), *Splash Master #2* (154,0K), *Blueprint Builder* (132,3K), *Rub It Away* (115,1K), *RUN! Pet Thief 3D* (113,5K), *Paint Peekaboo* (100,8K) | 1.033.649 (55,7% total akun) | **Aksi fisik/taktil 1 detik**, judul langsung menjelaskan kata kerja (*Draw, Rub, RUN!, Splash, Paint*), dan efek sekuel (*Splash Master #1 → #2*). |
| **Strong Mid-Hit (45K–98K)** | *Hero Bridge Royale* (97,9K), *Soap Carving: ASMR* (93,6K), *Tiptoe & Hatch* (87,5K), *Bus Telolet* (73,3K), *3D Date Stylist* (71,0K), *Dum Biryani* (53,0K), *Reel & Hatch* (47,3K), *Martabak Master* (45,4K) | 568.851 | **ASMR taktil + kultural/viral niche** (*Bus Telolet, Dum Biryani, Martabak Master*) dengan daya tarik organik kuat & rasio retention tinggi. |
| **Stalled Terbaru (< 10K)** | *Fix It Doodle: Pet Rescue* (174), *Block Smash Crew* (1,2K), *NEKO ZOOMIES* (4,4K), *Paws & Chaos* (9,4K), *Aurora Heist* (1,0K), *Frosty Heist* (806) | — | Pergeseran pola ke beban awal lebih berat & judul naratif/abstrak yang memicu penahanan distribusi. |

### B. Bedah Kode Forensik: *Draw It Alive* (197.294 Plays) vs *Fix It Doodle* (174 Plays)
1. **Pembengkakan Payload Awal (+61% lebih berat):**
   - *Draw It Alive* (197K): total source ~302 KB (`levels.js` 136 KB, `game_config.json` 36 KB).
   - *Fix It Doodle* (174 plays): membengkak menjadi **~488 KB** (`levels.js` **237 KB** untuk 74 level sekaligus + `game_config.json` **70 KB** berisi kamus 8 bahasa + `town.js` **32 KB**). Semua dimuat langsung di awal, memperbesar risiko drop-off di bucket **0–10 detik** pada HP Android kelas menengah.
2. **Judul Kehilangan Kata Kerja 1-Detik:**
   - *"Draw It Alive: Draw the Missing Part"* → 100% jelas mekaniknya dalam 0,5 detik.
   - *"Fix It Doodle: Pet Rescue"*, *"NEKO ZOOMIES: The Great Toyroom Caper"*, *"Paws & Chaos: Sunbeam Kingdom"* → terlalu naratif/abstrak. Model AI cold-start dan pemain di feed tidak langsung menangkap sensasi fisiknya.
3. **Arsitektur Retensi di `retain.js` Sudah Sangat Kuat (Pertahankan!):**
   - Di *Soap Carving* (93,6K), penggunaan **`boxFirstS` lebih pendek dari `boxEveryS`** (kotak hadiah pertama cair cepat sebelum pemain bosan), 2 micro-task bergilir (`keepTasks`), album mingguan deterministik (`todaySoap`), dan 7-day gift tanpa penalti bolong adalah aset emas. Pertahankan pola ini, cukup pastikan ia tidak memperlambat layar pertama.
4. **Minimnya Pemakaian Fitur Baru Platform (iOS Nov 2026):**
   - Game-game terbaru belum mengeksploitasi penuh kombinasi **`lib.haptics` + `lib.share` (card 720×1080) + `lib.addPlayerScoreToLeaderboard`** sebagai pendorong *Like Rate* dan *Share Loop* untuk trafik mobile/iOS.

---

## 4. Strategi Wajib untuk Game-Game ke Depannya

### Pillar 1: Rekayasa 5 Bucket Telemetry (Desain Berbasis Algoritma)
- **Detik 0–5 (Anti-Delisting & Anti-Dropoff):**
  - Target waktu muat **< 5 detik** (wajib lulus tes Chrome DevTools **3.000 kbps / 150 ms** dengan cache mati).
  - Pisahkan aset kritis (level 1 + UI inti) dari aset level 2–60 menggunakan **lazy loading**. Jangan masukkan seluruh data puluhan level atau kamus 8 bahasa jika memblokir frame pertama.
  - **Zero-Menu Entry:** Begitu terbuka, tampilkan objek interaktif langsung di tengah layar (seperti *Rub It Away* / *Draw It Alive*) dengan 1 tombol/aksi utama minimal `96×96 px` di separuh bawah layar (`y > 640 px`).
- **Detik 10–30 (Jaminan 90%+ Konversi Significant Play):**
  - Trigger **micro-payoff pertama di detik ke-8 hingga ke-15** (efek partikel, suara memuaskan, `lib.haptics.play('success')`, dan *first gift box* cepat ala `boxFirstS` di *Soap Carving*).
  - Level 1 harus mustahil gagal atau punya *funny fail* instan tanpa layar Game Over yang lambat.
- **Menit 1–5 (Mesin Naik ke Trending & Players' Choice):**
  - Terapkan eskalasi visual/fisik setiap 30–45 detik (buka alat baru, objek baru, atau skenario absurd).
  - Masukkan **Leaderboard** (`persistent_storage_config` di `game_config.json`) untuk game berbasis skor/race agar pemain mengulang sesi (*retry signal* sangat kuat bagi algoritma).
  - Tambahkan tombol **Share** via `lib.share?.()` tepat di momen puncak emosional (hasil gambar lucu / skor rekor / sebelum-sesudah makeover) dengan kartu `720×1080` yang menyisakan zona aman tombol PLAY (`x: 79–641, y: 940–1041`).

### Pillar 2: Optimasi Sinyal Like Rate (Target ≥ 1,75% untuk *Players' Choice*)
- Berikan **kejutan emosional/komedi kecil** di akhir ronde 1 atau 2 (momen yang membuat pemain tersenyum dan spontan menekan Like).
- Manfaatkan **Haptics fisik** (`lib.haptics.play('thud')` saat tabrakan/pecah, `lib.haptics.start()` saat memotong/menggosok/mesin menyala).
- **Pola Judul & Thumbnail 1 Detik:**
  - Format judul: **`[Kata Kerja/Sensasi Fisik] + [Objek Jelas] : [Hook Populer]`** — hindari sub-judul puitis.
  - Fokus pada genre dengan rasio hit tertinggi di akun + pasar saat ini:
    1. Tactile ASMR / Carving / Rubbing
    2. Draw / Fix-It Visual Puzzle
    3. 3D Chaos / Chase / Heist dengan judul aksi langsung
    4. Viral Local / Street Food Sim
    5. Sequel dari hit sendiri (*Splash Master #3*, *Draw It Alive #2*, *Rub It Away 2*, *Soap Carving 2*)

### Pillar 3: Strategi Publikasi & Iterasi Cepat (Memanfaatkan Mekanik Review)
- **Aturan 48 Jam Pertama:** Pantau analitik di Creator Hub 12–24 jam pasca-rilis.
  - Jika drop-off **0–10 detik** tinggi → pangkas payload awal & percepat loading.
  - Jika drop-off **10–30 detik** tinggi → ubah detik ke-10 menjadi lebih instan/memuaskan.
  - Karena game sudah `approved`, **push fix langsung via `publish_game` tanpa antre review lagi**.

---

## 5. Rencana Eksekusi 5 Draft Privat Saat Ini

| Draft Privat | Potensi Algoritma | Rekomendasi Wajib Sebelum Publish |
|---|---|---|
| **Dish Stack Frenzy: Cozy Kitchen** | **Tinggi** (aksi fisik 1 detik + genre masak/cozy terbukti 45K–53K+) | Pastikan kontrol tumpuk piring 1 jari super responsif + tambah `lib.haptics` saat tumpukan goyang/jatuh; pertimbangkan judul lebih punchy (misal *Stack It High: Kitchen Frenzy*). |
| **HoloPop Card Shop Studio** | **Tinggi** (tren *card pack opening* / *TCG Shop* sangat adiktif untuk sesi 2–5 menit) | Jadikan aksi **sobek bungkus kartu (swipe-to-rip)** sebagai interaksi pertama di detik ke-3 untuk menjamin konversi 30 detik & sesi panjang. |
| **Kitty Winter Skate: 3D Snow Park** | **Sedang–Tinggi** (mirip DNA *Splash Master* & *Pet Thief 3D*) | Cek ukuran bundle Three.js & tekstur agar muat `< 10 detik` pada 3.000 kbps; tambahkan *trick combo* + Leaderboard agar pemain retry berkali-kali. |
| **Sunset Carnival: Theme Park Revival** | **Sedang** (risiko terlalu berat/lambat di awal jika bertipe tycoon kompleks) | Pastikan di 10 detik pertama pemain langsung melakukan 1 aksi fisik memuaskan (perbaiki/nyalakan 1 wahana → kembang api meledak), bukan membaca tutorial. |
| **Jelly Bump Party: 1-4 Player Sumo** | **Sedang** (perlu bot AI seru untuk solo player) | Karena mayoritas pemain Astrocade main sendiri di feed, pastikan **mode 1-Player vs 3 AI Bot** langsung aktif dalam 1 tap tanpa layar pilih jumlah pemain yang membingungkan. |

---

## 6. Checklist Pra-Publish Cepat (Wajib Lulus)
- [ ] Loading time `< 5 detik` (maks `< 10 detik`) pada simulasi **3.000 kbps / 150 ms** (cache mati).
- [ ] Tidak ada alias `window.lib` agar *static code scanner* mendeteksi `haptics`, `motion`, dll.
- [ ] Layar pertama langsung interaktif (**Zero-Menu Entry**), tombol utama `≥ 96×96 px` di separuh bawah layar.
- [ ] Micro-payoff pertama + haptic feedback terjadi di **detik ke-8 s.d. ke-15**.
- [ ] Thumbnail rasio `2:3` non-placeholder, mekanik langsung terbaca dalam **1 detik** tanpa teks panjang.
- [ ] Judul memakai kata kerja fisik / pola teruji (bukan kalimat naratif abstrak).
- [ ] Leaderboard (`persistent_storage_config`) & tombol Share (`lib.share` 720×1080 dengan zona aman PLAY) terpasang jika relevan.
- [ ] Siap pantau Creator Hub di **jam ke-12 dan ke-24** untuk push hotfix instan tanpa antre review.