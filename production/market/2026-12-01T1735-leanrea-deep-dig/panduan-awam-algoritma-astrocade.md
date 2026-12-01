# Panduan Bahasa Awam: Cara Kerja Lengkap Backend & Algoritma Astrocade (Update 2 Des 2026)

Dokumen ini menerjemahkan seluruh hasil bedah backend Astrocade terbaru (gabungan temuan 26 Nov – 1 Des 2026 17:35 UTC / 2 Des 00:35 WIB lewat metode Leanrea) ke dalam bahasa sehari-hari yang mudah dipahami, supaya bisa langsung dipakai sebagai pegangan membuat dan meng-update game kita.

> **Keterangan sumber:** Setiap angka dan aturan di bawah berasal langsung dari kode/pengaturan produksi Astrocade yang terbaca secara read-only (`Statsig`, 160 flag `exp-vardata`, 162 berkas JS web, uji live `/v4/feed` Web & Android, serta data live 68 game dari MCP). Bagian kesimpulan strategi ditandai sebagai rekomendasi, dan bagian yang memang terkunci di server dituliskan terus terang di bagian akhir.

---

## 1. Gambaran Besar: Astrocade Itu Bekerja Seperti Apa?

Bayangkan Astrocade seperti **gabungan Mall Raksasa + TikTok khusus game** (10 juta+ pemain per bulan, sekitar 7,3 juta kali main per hari). Ada dua hal paling penting yang wajib kita pahami dulu:

1. **Website dan Aplikasi HP adalah dua "dunia" yang berbeda:**
   - **Website** pakai satu mesin rekomendasi yang lebih sederhana dan baris etalasenya panjang (sampai ~100 game per kategori).
   - **Aplikasi HP (Android & iOS)** menjalankan **5 eksperimen otak AI berbeda** yang jauh lebih ketat: baris etalasenya lebih pendek (10–13 game di baris atas, 40–80 di baris tema), jauh lebih memilih game lama yang sudah terbukti (rata-rata umur 37–45 hari dengan 26K–31K plays), dan **langsung menyusun ulang rekomendasi detik itu juga setelah pemain selesai main satu game**.
2. **Pemain menemukan game lewat dua pintu:**
   - **Etalase / Baris Kategori (Rows)** — seperti beranda Netflix (*Players' Choice*, *Trending*, *Cooking*, *Farm*, *Puzzle*, dll.).
   - **Feed Geser (Swipe Feed)** — seperti TikTok/Reels, game langsung berjalan di layar sebelum disentuh, geser ke bawah langsung ganti game.

---

## 2. Perjalanan Nyawa Sebuah Game (Dari 0 Plays Sampai Meledak 100K+)

### Tahap 0: Begitu Publish, Game Dinilai "Juri AI" (14 Label + Nilai Kerapian)
Saat game diterbitkan, AI otomatis milik Astrocade membaca game kita (judul, deskripsi, dan kode) lalu menempelkan **14 label**, seperti tema, genre, gaya gambar, durasi main, jenis kontrol, hingga **`polish_level` (tingkat kerapian)**.

Menariknya, panduan penilaian juri AI ini terlihat jelas di pengaturan backend:
- Untuk dapat nilai **`high` (tinggi)**, AI secara eksplisit mencari: *umpan balik yang memuaskan ("juicy"), waktu muat cepat, dan **adanya papan skor (leaderboard)**.*
- Untuk dapat nilai **`exceptional` (luar biasa)**, AI mencari: *beberapa sistem polesan yang saling bekerja sama dan **kode yang terlihat matang/terencana**.*
- **Peringatan tema:** Baris tema **`minecraft`** dan **`chess`** disembunyikan sistem. Selain itu, tema **`chess`, `merge`, `creative`, dan `minecraft`** kena penyaringan dobel lebih ketat di baris-baris utama.

### Tahap 1: Ujian Bayi ("Cold Start", 0–200 Plays)
Astrocade **melindungi pemain baru hari pertama (`D0`)** agar mereka hanya melihat game-game terbaik dan mapan — supaya tidak kecewa lalu menutup aplikasi. Lalu ke mana game baru kita diuji?

Ternyata game baru diuji ke **pemain lama yang sudah balik minimal hari ke-2 (`dayN >= 1`)**, lewat dua jalur:
1. **Baris *Community Playtests* (`beta`):** Khusus game di bawah **150 plays**, hanya tampil untuk pemain hari ke-2 ke atas (di Web tampil 22–25 game, di Aplikasi tampil 3–4 game).
   - **Jebakan besar di sini:** Sistem punya penalti **`0,25×`** untuk game kedua dari kreator yang sama di baris ini! Artinya, kalau kita rilis 2 game baru di hari yang sama, game kedua langsung **dipotong nilainya 75%**. Jadi **beri jarak minimal 3–5 hari antar rilis game baru**.
2. **Sisipan Uji Coba Otomatis (`cold_list`):** Sistem terbaru (`recsys_cold_games_v2`) memisahkan kolam game **"sudah lulus" (`graduated`)** dan **"masih diuji" (`cold_list`)**. Begitu game menembus **75 plays** dengan waktu main tengah minimal **40 detik**, ia boleh disisipkan ke:
   - **5%–7,5%** kartu di Swipe Feed (mulai kartu ke-4; kartu 1–3 dilindungi untuk game besar).
   - **25%** slot di baris tema (mulai posisi ke-2; posisi #1 dilindungi).

**Gerbang Hidup-Mati di 200 Plays:**
Setelah dicoba 200 kali, sistem melihat **waktu main tengah (`p50`)**:
- Kalau separuh pemain keluar sebelum **40 detik** (`p50 < 40 dtk`), game dicap **"game mati"** dan distribusi dihentikan.
- Kalau **≥ 40 detik**, game **lulus (`graduated`)** masuk kolam utama!

### Tahap 2: Masa "Bulan Madu" 30 Hari Pertama (Bonus Game Muda)
Selama game berumur **maksimal 30 hari** sejak pertama kali publish, Astrocade memberi dua "vitamin":
1. **Bonus Plays (`play_boost`):** Nilai dorongan naik perlahan dari 0 plays, mencapai **puncak +20% (`1,2×`) di 5.000 plays**, lalu turun lagi hingga habis di **10.000 plays**.
2. **Bonus Update (`update_recency_boost`):** Setiap kali kita publish pembaruan, game langsung dapat dorongan **+12%**, yang berkurang separuh setiap **3 hari** (`+6%` di hari ke-3, `+3%` di hari ke-6).
   - **Penting:** Begitu umur game lewat **30 hari**, kedua bonus ini **hilang total**! (Namun untuk game yang sudah *approved*, publish update tetap langsung live dalam hitungan menit tanpa menunggu review manual lagi.)

### Tahap 3: Cara Game Dipilih di Swipe Feed & Etalase
- **Di Swipe Feed (sumber utama trafik kita sekarang):**
  **50% (`i2i_ratio: 0,5`)** dari seluruh game yang muncul di feed adalah **"game tetangga"**! Maksudnya: kalau pemain baru saja asyik main *Draw One Part*, mesin langsung menyodorkan game tetangganya yang mirip dan sering dimainkan pemain yang sama (seperti *Draw It Alive*). Sisanya diurutkan oleh AI urutan main berdasarkan 3 angka: **waktu main tengah (`p50`)**, **persen sesi panjang (`SPR`)**, dan **0,2 × rasio klik/main di feed (`CTR`)**.
- **Di Baris Kategori / Etalase (Rows):**
  Syarat masuk baris tema: `p50 ≥ 40 detik` **dan** `p75 ≥ 75 detik` (25% pemain paling betah main minimal 75 detik). Setiap game **cuma boleh duduk di 1 baris tema** — maka baris yang sepi (*Farm*, *Toys*, *Rhythm*, *Meme*) jauh lebih mudah diduduki daripada baris yang penuh sesak (*Action*, *Puzzle*, *Simulation*). Di baris atas beranda juga ada **jatah khusus keragaman** untuk game yang pemainnya sanggup bertahan melewati **2 menit (120 dtk)** dan **5 menit (300 dtk)**.
- **Setiap Bahasa HP Punya Etalase Sendiri:**
  Pemain yang HP-nya berbahasa Inggris, Arab, Spanyol, Prancis, dan Indonesia melihat urutan game yang berbeda-beda (5 bahasa inilah pasar prioritas kurasi Astrocade). Judul & deskripsi tetap wajib **bahasa Inggris** agar tidak terkunci hanya di satu negara, sedangkan teks di dalam game otomatis menyesuaikan bahasa HP pemain.
- **Jumlah Plays Sekarang Disembunyikan di Kartu (`hide_play_count: true`):**
  Pemain tamu tidak lagi melihat tulisan "100K plays" di kartu game, dan pemain yang menggeser cepat langsung diperlihatkan **gambar thumbnail** sebelum game dimuat. Artinya, **thumbnail + judul yang langsung kebaca dalam 1 detik** sekarang memikul 100% beban agar orang mau mengetuk!

### Tahap 4: Jalur Cepat "Players' Choice" (50.000+ Plays)
Ini adalah etalase paling berharga di Astrocade (game yang sering muncul di sini bisa kebanjiran **20.000–60.000 plays per hari**):
- **Tiket masuk gerbang:** minimal **50.000 plays** seumur hidup.
- **Begitu tembus 50K, jumlah plays tidak lagi menentukan!** Sistem mengurutkan kandidat dengan rumus eksak:
  - **15 × Retensi (pemain balik lagi di hari berikutnya)** — *bobot paling besar!*
  - **10 × Persen pemain yang betah > 5 menit** — *bobot terbesar kedua!*
  - **0,033 × p50 (detik)** + **0,01 × p75 (detik)**.
- Sistem juga menghapus game yang deskripsinya terlalu mirip dengan game lain di daftar ini (`dedup-description`).

---

## 3. Rahasia Besar di Balik Algoritma: Harga Uang Setiap Menit Bermain

Dari kode pelacakan iklan Google Ads dan Meta yang tertanam langsung di Astrocade, kita menemukan **daftar "harga" yang dipasang Astrocade** untuk menilai seberapa berharganya seorang pemain:

| Perilaku Pemain | Nilai di Mata Astrocade | Perbandingan vs 40 Detik |
|---|---:|---:|
| Main 30–40 detik di hari pertama | **\$0,10** | 1× |
| Main 5 menit di hari pertama | **\$0,50** | 5× |
| Main 10 menit / sesi ke-2 ≥ 1 menit / balik lagi Hari 1–7 | **\$1,00** | 10× |
| Main 15 menit di hari pertama | **\$1,50** | 15× |
| **Balik lagi Hari 1–7 DAN main 5 menit** | **\$5,00** | **50× lipat!** |
| **Balik lagi Hari 1–7 DAN main 15 menit** | **\$15,00** | **150× lipat!** |
| **Balik lagi Hari 1–7 DAN main 30 menit** | **\$30,00** | **300× lipat!** |

**Kenapa info ini luar biasa penting?**
Karena ini menjelaskan *alasan sejati* di balik seluruh algoritma Astrocade! Game yang cuma lucu 45 detik lalu habis nilainya "recehan" (\$0,10). Sebaliknya, game yang membuat anak **balik lagi besok dan betah 5–15 menit** bernilai **50 sampai 150 kali lipat** bagi bisnis Astrocade — maka algoritma akan mati-matian mendorong game jenis itu!

---

## 4. Cara Astrocade "Mengintip" Game Kita Detik demi Detik (Jebakan Teknis)

Dari pembacaan langsung kode pemutar game Astrocade, ada 4 hal teknis yang langsung menentukan hidup-matinya angka analitik kita:

1. **Jebakan "Denyut Jantung" 5 Detik (`hadInput`):**
   - Setiap **5 detik**, sistem mengecek: *"apakah pemain menyentuh layar dalam 5 detik terakhir?"*
   - **Kalau pemain cuma diam menonton animasi, cutscene, atau proses masak lebih dari 5 detik tanpa menyentuh apa pun, waktu itu TIDAK dihitung sebagai waktu main aktif!**
   - Di detik ke-30, sesi juga baru dihitung sah kalau minimal sudah ada sentuhan nyata.
   - **Solusi:** Pastikan pemain menyentuh/menggeser layar **minimal setiap 3–4 detik**, termasuk saat menunggu proses (misal: ketuk cepat untuk percepat, sapu partikel, ambil koin).
2. **FPS Bukan Cuma Rata-Rata — Macet Sesaat Langsung Terdeteksi:**
   - Sistem mencatat 6 angka FPS sekaligus, termasuk **FPS terendah (`fpsMin`)** dan **tingkat patah-patah/jitter (`fpsStd`)**.
   - Bahkan Astrocade punya daftar perbaikan khusus untuk HP Android murah dengan chip grafis **PowerVR** yang sering berat merender efek Canvas 2D tertentu.
   - **Solusi:** Jangan pakai filter blur/bayangan berat per frame dan jangan biarkan ada jeda macet mendadak saat ganti level.
3. **Loading Instan Tanpa Reload (`play-without-reload`):**
   - Begitu pemain mengetuk pratinjau game di feed, layar langsung berubah jadi mode main tanpa muat ulang. Makin cepat game tampil (< 2 detik) dan langsung bergerak, makin sedikit yang menggeser lewat sebelum menyentuh.
4. **Jadwal Hitung "Balik Lagi" (Retensi):**
   - Sistem menghitung retensi pada jendela jam eksak: **Hari ke-1 (24–48 jam)**, **Hari ke-3 (72–96 jam)**, **Hari ke-7 (168–192 jam)**, dan **Hari ke-30 (720–744 jam)** — dan hanya sah kalau pemain **benar-benar menyentuh/main di dalam game**, bukan sekadar membuka aplikasi.

---

## 5. Fakta Penting Soal Remix, Sekuel, Whitelist Kreator, & Fitur Sosial Baru

- **Apakah fitur Remix merusak plays? TIDAK.**
  Tidak ada hukuman skor untuk game remix di feed atau baris utama (hanya potongan kecil `0,9×` di baris uji coba `beta`). Justru **29 dari 47 game muda tercepat** di Astrocade adalah **sekuel remix dari game sukses milik kreator itu sendiri** — karena sekuel mendapat ulang bonus 30 hari sekaligus langsung duduk di klaster tetangga `i2i` (50% feed!) milik induknya.
- **Yang merusak adalah "Kembaran yang Terlalu Mirip":**
  Sistem memisahkan keluarga remix, memberi jarak minimal 3 slot antar game dari 1 kreator, dan menyaring judul/deskripsi yang terlalu mirip. Itulah kenapa dulu *Splash Master #2* (padahal dibuat sebagai game baru, bukan remix) malah memakan 67% plays *Splash Master #1*.
  - **Aturan aman sekuel:** Pakai `remix_game`, tapi **tema baru, konten 100% baru, kata judul baru (jangan mengulang kata utama induk), deskripsi baru, dan rilis saat grafik induknya sudah stabil** (jangan di hari yang sama dengan update induk).
- **Whitelist `top_creators` (133 kreator):**
  Ada daftar khusus 133 kreator lama yang diberi jatah 20 kandidat di baris beranda. Akun Larisha (1,77 juta plays) — bahkan *standardcombo* sekalipun — **tidak ada di daftar ini**. Artinya, game kita harus menang murni lewat kualitas sesi, retensi, dan klaster tetangga.
- **Pemeriksaan Keamanan Otomatis Saat Viral:**
  Game yang melonjak melewati 1.000 plays dengan cepat bisa memicu audit moderasi otomatis (deteksi gambar & teks). Jadi game viral wajib 100% bersih dari merek/karakter berhak cipta orang lain dan kekerasan grafis.
- **3 Fitur Baru Platform yang Sedang Didorong Astrocade Sekarang:**
  1. **Leaderboard Mingguan (`weekly-leaderboard-2`):** Default papan skor sekarang direset tiap minggu → pemain baru bisa merasakan naik ke posisi #1 tiap minggu!
  2. **Kartu Share "Ajak Adu Skor" (`share-to-compete`):** Astrocade aktif mendorong kartu bagikan bergambar otomatis dari papan skor dan layar ulang.
  3. **Notifikasi HP "Lanjutkan Main" (`push_new_player_v2: continue`):** Kalau game kita punya simpanan progres (`lib.saveUserGameState`) yang bikin penasaran (album kurang sedikit lagi, telur mau menetas, resep belum tamat), notifikasi ini langsung menarik pemain balik dan menghasilkan nilai sesi **\$5–\$15**!

---

## 6. Posisi Akun Larisha Saat Ini & 6 Strategi Utama Ke Depan

### Kondisi Live Akun (2 Des 2026, 00:15 WIB)
- **Total:** 68 game (65 publik, 3 draft private) dengan **1.774.385 plays** seumur hidup.
- **Tren 24 jam terakhir:** **38.703 plays** (`-10,3%` dibanding 30 Nov `43.138`; di jam puncak yang sama `-11%`). Penurunan tajam 3 hari sebelumnya (`-22%`, `-19%`) **mulai mengerem** karena **Draw It Alive berhasil stabil (+6% di jam ramai)** — namun ketergantungan pada 1 game ini naik jadi **61,0%** dari seluruh akun (Top 3 = **82,9%**).
- **PR Terbesar:** Visibilitas di baris **Aplikasi HP** masih nyaris nol (**cuma 1 dari 65 game**, yaitu *Dum Biryani*, yang muncul di baris Cooking App; seluruh Top 5 akun masih 0% di baris App).

### 6 Langkah Strategi yang Wajib Diterapkan (Urutan Dampak Terbesar)

1. **Rancang Setiap Game untuk "Kurva \$5–\$15" (`<2 dtk` → `40 dtk` → `2 mnt` → `5 mnt` → `Balik Besok`):**
   - Frame pertama langsung bergerak < 2 detik, gestur pertama langsung terjadi tanpa menu.
   - Ada sentuhan pemain **setiap 3–4 detik** (jangan ada jeda pasif > 5 detik supaya heartbeat selalu `hadInput: true`).
   - Ronde mengalir otomatis menembus **2 menit** dan **5 menit** (ada buku resep, album stiker, upgrade, atau tahap bos).
   - Wajib ada alasan balik besok: simpanan progres (`lib.saveUserGameState`), hadiah harian beruntun (D1/D3/D7), dan **Weekly Leaderboard**.
2. **Kejar 1 Game Masuk Players' Choice Dulu: `Reel & Hatch` Sebelum ~8 Des:**
   - Sekarang di **43.625 plays** (kurang **6.375 plays** ke 50K), naik **+27%** dalam 24 jam terakhir, dan punya kualitas sesi **terbaik di seluruh akun** (`p50 111 dtk`, `p75 262 dtk`, **20,5% sesi > 5 menit**). Jendela bonus update 30 harinya (sejak 8 Nov) masih buka sampai **~8 Des** — waktu paling pas untuk 1 update penguat retensi D1–D7 & Weekly Leaderboard.
3. **Pecah Ketergantungan 61% Lewat Sekuel Self-Remix yang Beda Tema (`Fix It Doodle: Pet Rescue`):**
   - Mumpung *Draw It Alive* sudah stabil, sekuel self-remix dengan tema, judul, deskripsi, dan gambar 100% baru akan menangkap jalur **`i2i` 50% feed** tanpa memakan induknya.
4. **Disiplin Spasi Rilis Baru (Minimal 3–5 Hari) & Manfaatkan 30 Hari Pertama:**
   - Jangan rilis beberapa game baru berdekatan agar tidak kena penalti `0,25×` di baris `beta`.
   - Untuk game muda yang lolos gerbang awal (umur ≤ 30 hari), lakukan update tiap **3–4 hari** mengikuti paruh waktu bonus update (`3 hari`).
5. **Poles untuk "Juri AI" (`polish_level`) & Performa HP Murah:**
   - Selalu pasang **leaderboard** + **tombol share kartu hasil (`lib.share`)**, pakai kata genre bahasa Inggris yang jelas di deskripsi (mis. `"cooking game"` untuk *Ice Cream Roll Art*), hindari tema `chess`/`minecraft`, dan jaga agar tidak ada frame drop/jitter (`fpsMin`/`fpsStd`).
6. **Perbaiki Sesi `>5 Menit` pada `Soap Carving` & Tahan Ganti Cover GIF Top Earners:**
   - *Soap Carving* turun `-52%` di jam ramai karena sesi `>5 menit`-nya cuma **7,2%** (padahal CTR 67% dan share-nya bagus) → butuh tujuan jangka panjang & alasan balik.
   - Refresh cover WebP membantu membangkitkan katalog lama (+10%–20%), tetapi *Rub It Away* justru turun CTR (`53% → 46%`) setelah pindah WebP → **jangan ganti cover GIF game-game utama dulu** sebelum melihat hasil CTR 1–2 Des di dashboard analytics akun.

---

## 7. Bagian yang Masih Tidak Bisa Dilihat dari Luar (`UNKNOWN`)

Agar kita selalu jujur berbasis data, berikut hal-hal yang memang terkunci di server Astrocade dan tidak terlihat dari luar:
- Bobot angka di dalam model AI server (`gbdt-ranker` dan `modelEntity-1/2`).
- Perbandingan pasti berapa persen total pemain Astrocade memakai Aplikasi HP vs Website (hanya indikasi kuat bahwa Aplikasi adalah prioritas utama).
- Format persis riwayat main (`history`) yang dikirim aplikasi HP native ke server.
- Angka terbaru **CTR 1–2 Des, % Significant Play, % FPS Optimal, dan Retensi D1 aktual** per game milik akun Larisha (ini hanya muncul di halaman Creator Analytics saat Larisha login sendiri).
