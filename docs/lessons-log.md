<!-- Arsip verbatim dari ASTROCADE.md bagian 0, dipindahkan 2026-11-24 saat ASTROCADE.md dipadatkan ke <=150 baris. Nomor pelajaran tetap sama; ASTROCADE.md merujuk ke sini dengan "pelajaran N". Pelajaran baru tetap ditulis singkat di ASTROCADE.md bagian 0 dan lengkapnya ditambahkan di sini. -->
# Log pelajaran (lengkap)

### 0. Kesalahan yang sudah pernah terjadi (baca ini dulu, jangan diulang)
Semua terjadi di sesi Pinata Maker 2026-11-18. Tiap butir: apa yang salah, lalu aturannya.
1. **Bilang "audit bersih" padahal layarnya salah.** Tangkapan layar hanya dilihat kecil berjajar; user yang menemukan stiker tertutup jumbai, kepala piñata tertutup kotak pesanan, tamu menutupi piñata. *Aturan:* buka tiap layar ukuran penuh 720×1280 satu per satu, untuk tiap varian (semua bentuk, semua langkah), sebelum bilang selesai. Sebutkan layar mana yang dilihat.
2. **Uji lulus tidak berarti tampilan benar.** Uji tata letak hanya memeriksa kotak HUD. *Aturan:* benda utama (3D atau kanvas) punya ujinya sendiri: terlihat dari kamera, tidak tertutup, muat di jalurnya (`scene.seen()` di `prototypes/pinata-maker/`).
3. **Mengubah tampilan tanpa melihat ulang layar yang terdampak.** Jumbai ditambah, layar dekorasi tidak dilihat lagi. *Aturan:* setelah perubahan visual apa pun, lihat ulang semua layar yang memakai benda itu.
4. **Menerapkan saran penilai (agen) tanpa mengecek akibatnya.** Kamera digeser membuat kepala tertutup; "sembunyikan dekor di HP lambat" membuat halaman kosong. *Aturan:* tiap saran dicek di layar setelah diterapkan; saran adalah usul, bukan kebenaran.
5. **Suntingan lewat skrip merusak kode — terulang 11×** (Block Smash 21 Nov 3×: `stick = {...}; // komentar ... e.preventDefault(); return;` menelan `return` diam-diam — `node --check` lolos, uji lolos, tapi sentuhan stick juga jadi jari kamera yang tak pernah dilepas sehingga swipe & ketukan mati setelah stick dipakai sekali; ketahuan saat uji ketukan-jauh baru gagal. Cari kode di komentar: `awk` per baris untuk `// ...; kata(`; komentar penjelas disisipkan di TENGAH string pengganti Python lalu sisa baris tertelan di 3 berkas sekaligus; sebelumnya `{ // komentar` lalu `try {` di baris yang sama → seluruh `game.js` gagal diurai, playtest timeout; Jelly Bump 21 Nov: komentar penjelas di akhir baris menelan `if (d < best)`, tertangkap uji logika; Toy City Stomp 2×, Soap Carving 4×, Ice Cream Roll Art 1× 21 Nov: komentar penjelas ditempel di akhir baris lalu reset `rotation`/`scale` cup ikut tertelan → cup tinggal 25%): komentar `//` disisipkan di tengah baris menelan kode (bunyi hilang; game tak termuat; `lastAct: 0, added: false` hilang dari state dan pulih sendiri saat sentuhan pertama sehingga playtest lolos), dan `const [cx, cy]` lalu `cx +=` di cabang jarang (cap di tepi) yang lolos `node --check` + 23 bagian playtest. `try/catch` yang mencoba ulang diam-diam pernah menelan errornya. *Aturan:* komentar selalu di baris sendiri; setelah tiap suntingan lewat skrip jalankan (1) `node --check` dalam mode modul (salin ke `.mjs`), (2) `node tools/astrocade-bundle-test.js <folder>` — esbuild menolak tulis ke `const` yang tidak dilihat Node, (3) playtest penuh; uji bahwa semua kolom state sabun/ronde baru terisi (`typeof S.x === "number"`); jangan bungkus kode game sendiri dengan penangkap error yang diam; uji menunggu keadaan game, bukan milidetik.
6. **Merge tanpa bertanya.** Hook repo meminta izin untuk merge. *Aturan:* tanya dulu. Pengecualian yang sudah diizinkan user: `git merge -s ours` tanpa perubahan berkas untuk membereskan riwayat setelah PR di-squash, baik `origin/main` maupun branch kerja remote yang masih berisi riwayat lama (push ditolak, push paksa dilarang), asal dicek dulu `git diff --quiet` isinya sama, lalu dilaporkan.
7. **Lama diam saat bekerja.** *Aturan:* satu kalimat kabar tiap ganti tahap. 8. **Istilah user yang tidak dikenal** ("daemon (panca) indera lengkap", "para top pakar super jenius"). Tidak ada alat atau panel seperti itu. Maksudnya: periksa seperti pemain sungguhan dan kerjakan sebaik mungkin. Katakan terus terang, lalu jalankan audit penuh di bagian 5.
8. **Menyimpulkan "bukan kreator teramai" dari total seumur hidup dan sampel 301 game** (2026-11-18); user yang membetulkan lewat astrotopper. Juga menulis "tidak ada game gagal" padahal hanya melihat game yang lolos ke feed. *Aturan:* traffic berarti plays per minggu/bulan; sebut ukuran sampel; game yang tidak terlihat bukan berarti tidak ada.
9. **Berkas unggahan memuat jejak cara kerja** (README yang menyebut `ASTROCADE.md`, riset feed dan `playtest.js`; komentar "playtest"; header `PROTOTYPE - NOT FOR PRODUCTION`). User: AI Astrocade membaca semua kode untuk mengelompokkan game. *Aturan:* lihat bagian 4, "Unggahan bersih".
10. **Bilang "versi bersih sudah tayang" padahal pemain masih disajikan versi lama** (Fizzy, 2026-11-18), lalu memanggil publish dua kali. User: update game yang sudah tayang ditinjau dulu sebelum tayang lagi, walau `publish_game` menjawab "approved, live". *Aturan:* setelah publish update, laporkan "dikirim, menunggu tinjauan", bukan "tayang". Bukti tayang hanya `servedVersionId` di respons `/v3/games?gameId=` halaman publik (atau `is_published` di `list_versions`). Publish cukup sekali. (Deskripsi tool MCP 22 Nov menyebut update game approved "live right away"; tetap percaya `servedVersionId`. Judul/deskripsi lewat `save_draft` langsung tampil tanpa publish.)
11. **Artifact kosong** (Draw It Alive versi 4, 2026-11-18): penggabung satu berkas menaruh semua modul dalam satu ruang nama, dua modul punya `const ease`, seluruh skrip gagal; uji main memakai modul terpisah jadi tidak menangkapnya, dan halaman artifact tidak dibuka ulang. *Aturan:* setiap kali sebelum menerbitkan artifact, jalankan `node tools/check-artifact.js <halaman.html> <tangkapan.png>` dan lihat tangkapannya; `tools/single-file.js` kini memberi tiap modul ruangnya sendiri dan menolak halaman yang tidak bisa diurai. 13. **Membanggakan visual tanpa memainkan pesaingnya** (Toy City Stomp, 2026-11-19): Kaiju City hanya dibedah kodenya; user yang bilang visual kita lebih jelek. **Terulang 2026-11-20 (Crazy Hair Salon):** dirilis ke artifact tanpa memainkan DIY Beauty Salon (pesaing langsung, #9 mingguan); user yang menunjukkan jaraknya. Pesaing itu port game Poki: ilustrasi lukis + atlas tekstur + skeleton animasi, wajah memenuhi ±70% layar, HUD cuma 2 tombol; kita bentuk kode datar, kepala kecil, HUD padat, lantai kosong 25% layar. *Aturan diperketat:* bandingkan berdampingan (`scratchpad` gambar 2 kolom) **sebelum menulis kode gambar pertama** dan lagi sebelum artifact; tanpa itu jangan menyebut tampilan "bagus". *Aturan:* sebelum menyebut sebuah rupa "istimewa", mainkan game teratas genrenya sebagai tamu, tangkap layarnya, taruh berdampingan dengan milik kita. 14. **Hanya melihat tangkapan layar diam, tidak memainkan gerakannya** (sama, 2026-11-19): user pusing karena layar diguncang tiap gigitan dan tiap langkah, kamera miring, dan pantulan melompat. *Aturan:* mainkan dengan seret sungguhan dan ukur kamera tiap bingkai (uji kenyamanan di `playtest.js`: tanpa miring, lonjakan < 1,0); guncangan hanya untuk momen besar, maks 0,6, tanpa roll; kamera mengikuti posisi yang dihaluskan (pegas teredam kritis); hormati `prefers-reduced-motion`. Pelajaran rupa 3D dari perbandingan itu: kamera rendah di belakang monster dengan cakrawala (laut, kota jauh) membuat raksasa terasa raksasa; `NeutralToneMapping` (ACES memudarkan warna mainan); ShaderMaterial buatan sendiri wajib `#include <colorspace_fragment>`; monster dari primitif butuh kepala, rahang, cakar, dan material permen berpantulan (PMREM dari langit sendiri) agar tidak terlihat seperti bola.
12. **Tombol tidak pernah dicek di layar** (Draw It Alive, 2026-11-18; user yang bertanya): tombol dinding hanya muncul setelah satu bab, jadi tidak ada di satu pun tangkapan uji, dan dua tombol menimpa bunga. *Aturan:* tiap tombol atau elemen bersyarat dipaksa tampil di tiap level lalu dilihat ukuran penuh; uji otomatis memeriksa jaraknya ke bagian yang dimainkan dan bahwa tidak ada benda latar di bawahnya. Uji yang mengukur kelancaran menutup halaman uji sebelumnya (halaman yang tertinggal terus berjalan dan memperlambat ukuran).
13. **Game tanpa kata membingungkan** (Draw It Alive, 2026-11-19; user: "bikin bingung"): rancangan "tanpa kata" melanggar aturan 7 bahasa di atas. *Aturan:* tiap game punya perintah 2–4 kata per aksi, pujian, dan label layar khusus dari hari pertama. Uji layar bahasa butuh font: `apt-get install -y fonts-noto-core` (tanpa itu Hindi/Bengali/Arab jadi kotak di tangkapan). Artifact yang terakhir terbit di sesi lain: baca dulu (`action: read`, baca semua barisnya), baru publish ke `url` yang sama.
14. **Mengaudit versi lama** (Draw It Alive, 2026-11-19): versi terbaru ada di branch sesi lain yang belum masuk `main`; audit pertama memeriksa `main`. *Aturan:* sebelum audit, baca artifact uji yang tayang dan `git branch -r` + `git log --all -S<fitur>`; audit versi yang dimainkan user. Juga: `soak.js` kini wajib per game (menangkap bunyi pensil yang hilang di level kedua, penghitung waktu tingkat modul).
15. **Regresi dari suntingan sendiri** (Draw It Alive, 2026-11-19): menyembunyikan tombol suara lewat `muteShown` ikut menyembunyikan stoples dan tetes yang terbang (syaratnya dipakai bersama); ganti teks `{ LEVELS,` menghapus kunci; daun yang dimakan digambar di belakang siput, jadi tak terlihat. *Aturan:* sebelum mengubah syarat tampil, grep semua pemakainya; tiap perubahan visual dilihat pada beberapa detik animasinya (0,8 / 1,3 / 1,7 s), bukan satu bingkai; playtest penuh setelah tiap suntingan, sekecil apa pun.
16. **Benda nyaru dengan latar tidak dicek** (Draw It Alive, 2026-11-19; user yang menemukan): 6 level berlangit mint dengan bukit, rumput, dan daun hijau; anak ayam kuning di latar kuning; batu biru di langit biru. Audit hanya memeriksa letak dan gerak, bukan warna. *Aturan:* `node prototypes/draw-it-alive/contrast.js <folder> [jarak]` (mencari wilayah berwarna mirip langit/tanah di belakangnya, jarak Lab di bawah 22; mencetak pengamatan, bukan vonis) di **semua layar**, bukan hanya level (user: "semuanya dicek"): level awal/payoff, salah coretan, dinding tiap bab terkunci/terbuka/kartu besar, kotak, buku, putaran cermin, dan lembar semua stiker di atas latar tempat stiker muncul (stiker putih hilang di lingkaran putih, stiker pink di panel pink: kini lila `STICKER_BG`); langit dipilih melawan benda di depannya (tanah/bukit hijau → langit biru; benda kuning → latar bukan kuning); titik progres dan penanda HUD harus terlihat di semua latar. 18. **Memilih genre karakter tanpa mengecek bisa menyamai visual #1-nya** (Crazy Hair Salon, 2026-11-20): 4 putaran visual (vektor → lukis AI → UI glossy → WebGL PixiJS) tetap "jelek parah" kata user, karena #1-nya (DIY Beauty Salon) port Poki dengan rig Spine profesional. *Aturan:* sebelum memilih genre, jalankan `node tools/competitor-check.js <id> <folder>` pada #1 genre itu (main sebagai tamu + tech stack + aset + remix) dan pilih hanya kalau stack kita bisa menyamai: benda/makanan/mainan (Three.js atau 2D + gambar generator) ya; karakter rig Spine/rambut lukis tidak. User minta **porting** game Poki itu: ditolak (milik developer aslinya, `disableRemix: true`, akun "PokiGames" di Astrocade diduga palsu); jalur sah hanya remix bila `disableRemix` false, aset berlisensi, atau buat sendiri. 19. **Arena sempit, ketahuan user di tengah kerja** (Jelly Bump Party, 21 Nov; user: "area bermain terlalu sempit, ikutin dia"): pesaing sudah dimainkan dan ditangkap layarnya, tapi baru dibandingkan setelah game jadi; kue lingkaran kita ±45% frame, pulau pesaing ±85%. Pindah ke tata letaknya = tulis ulang lantai, AI, kamera, HUD, dan tuning ulang. *Aturan:* sebelum menulis tata letak, ukur dari tangkapan #1 genrenya: bagian frame yang dipakai area main, letak dan ukuran tombol, jumlah elemen HUD; tulis angkanya di brief dan samakan (atau lebih besar) sejak awal.
17. **Kartu hasil tiap ±14 detik = pintu keluar.** Block Smash Crew membuka kartu LEVEL CLEAR di detik 13, 27, 40, 56 (bot ketuk 0,5 s) dengan bangunan baru hancur 18–30%: tiga kartu sebelum detik 60. Ukur dulu dengan simulasi garis waktu (kapan kartu, berapa persen hancur, jeda hadiah terpanjang) sebelum bilang gameplay "betah". Obatnya: rantai tanpa panel, kartu tiap N bangunan dan ≥ 60 s.
18. **Kartu feed: yang terlihat hanya cincin.** Thumbnail dan tombol Play menutup tengah; lapisan gelap 50% + buram. Demo sebelum sentuhan harus dibuat untuk cincin itu (judul di pita atas, ajakan di pita bawah, gerak dan kilat di tepi) dan diukur dengan `node tools/feed-card-test.js`, bukan dinilai dari tangkapan layar mentah.
19. **Kelas CSS umum bocor.** `.title{display:none}` untuk demo ikut menyembunyikan judul kartu hasil; lolos semua uji karena tak ada yang mengukur judul kartu. Kelas baru untuk layar khusus diberi awalan layarnya, dan pemburu bug disuruh membandingkan tiap layar lama sesudah CSS berubah.
20. **`perintah | tail -1 && git commit` menelan kegagalan.** Status keluar pipa adalah milik `tail`, jadi commit dan push tetap jalan walau cek gagal (gambar bukti > 250 KB ikut terdorong). Tulis hasil cek ke berkas, baca status keluarnya sendiri, baru commit.
21. **Uji tampilan di mesin sibuk memberi kegagalan acak.** Subagen yang memakai Chromium bersamaan menaikkan beban ke 4–7; kata-kata bertumpuk dan cek opacity gagal bergantian. Jalankan suite berurutan, ulang di mesin tenang sebelum menyimpulkan; yang masih gagal di mesin tenang adalah bug nyata (di sini: tempat kata dibebaskan sebelum elemennya hilang).
22. **Tugas subagen terlalu besar untuk batas 20 giliran** (Block Smash Crew, 2026-11-23): empat dari lima spesialis berhenti di batas giliran tanpa melapor; tiap kali butuh pesan lanjutan dan menunggu ulang. Satu tugas subagen = paling banyak 2–3 perubahan + satu putaran uji; uji penuh (±15 menit di mesin ini) dijalankan oleh sesi utama, bukan oleh subagen di giliran terakhirnya.
23. **Hasil uji hilang karena pipa dan batas waktu** (2026-11-23): satu perintah panjang dengan `| tail` tidak menulis apa pun sampai selesai, lalu terbunuh di batas waktu latar; 10 menit uji terbuang. Tiap suite menulis ke berkas log sendiri, perintah latar diberi batas waktu ≥ 25 menit, dan hasil dibaca dari berkas.
24. **Auditor membaca bukti lama** (2026-11-23): gambar demo di `production/qa/evidence/` masih layar lama, jadi auditor tak bisa menilai 3 detik pertama yang baru. Sesudah sebuah layar berubah, gambar bukti layar itu diganti di commit yang sama; sebelum audit, cek tanggal gambar terhadap perubahan terakhir.
25. **Klaim subagen dicek sebelum diteruskan ke user** (2026-11-23): audit menyebut kepala PROTOTYPE ikut terunggah; salinan unggahan menunjukkan tidak. Temuan yang bisa dicek dengan satu perintah dicek dulu, dan yang salah dikoreksi di laporan.
26. **Bonus berskala tanpa batas atas** (Block Smash Crew, 2026-11-23): hadiah harian "10% dari harga berikutnya" jadi 17 juta di level 29, dan simpanan 500 rb jadi 1,2 juta di ketukan pertama; pemburu bug yang menemukannya, bukan aku. Tiap rumus hadiah yang bergantung pada harga atau pendapatan diberi batas atas di config, dan uji unitnya mengecek ujung kurva (level awal, tengah, maksimum minus satu, maksimum).
27. **Tombol yang berganti isi di bawah jari** (2026-11-23): baris tujuan di kartu hasil berubah jadi barang berikutnya sesudah pembelian, jadi ketukan kedua membeli barang lain (pengaman lama per id barang tidak kena). Tombol beli yang isinya berganti sesudah ditekan diberi jeda tolak berbasis waktu pembelian terakhir, dan uji memakai dua klik sungguhan berjarak 90 ms.
28. **Uji yang membandingkan hal tak setara terlihat seperti flake** (2026-11-23): cek waktu frame di soak gagal kadang-kadang selama dua hari dan kusebut "goyang"; sebabnya ia membandingkan bangunan kecil dengan bangunan besar. Kegagalan berselang diselidiki sampai ketemu apa yang dibandingkan, sebelum diberi label mesin sibuk.
29. **`rm -rf` terulang** (2026-11-23): perintah uji panjang ditolak seluruhnya karena memuat `rm -rf` untuk folder gores, padahal aturannya sudah kutahu; subagen juga kena. Tidak pernah menghapus folder gores: pakai nama folder baru (`v11`, `v12`, …), dan tulis larangan itu di tiap brief subagen.
30. **Syarat siap di uji yang tak berlaku untuk satu mode** (Block Smash Crew, 2026-11-23): spesialis menambah syarat "font Baloo sudah siap" di pembuka halaman uji; mode edit tak menggambar teks, jadi syarat itu tak pernah terpenuhi dan playtest macet 40 detik tanpa pesan. Batas waktu polos tidak boleh jadi satu-satunya keluaran: pembuka halaman uji mencetak syarat mana yang belum terpenuhi. Subagen yang mengubah pembantu bersama di berkas uji wajib menjalankan seluruh berkas, bukan hanya bagiannya.
31. **Pemanasan uji meninggalkan keadaan** (2026-11-23): pemanasan bos di soak buatanku pindah ke level 5 dan tidak kembali, jadi lima cek level gagal. Langkah pemanasan selalu mengembalikan keadaan yang diubahnya.
32. **Pengaman yang hidup di berkas yang belum tentu jalan** (Block Smash Crew, 2026-11-23): timer "tombol ulang 12 detik" ada di `game.js`, modul yang baru dieksekusi sesudah impor Three.js selesai; kalau CDN macet, pengaman itu tak pernah mulai dan pembuka jalan selamanya. Pengaman untuk kegagalan muat ditaruh di skrip inline paling awal, dan diuji dengan menahan serta memutus permintaan pustaka (`page.route`).
33. **Cek uji yang mengambil dua sampel berjarak waktu** (2026-11-23): "balok bergerak" membandingkan sampel 100 ms dan +60 ms; saat serah-terima cepat, sampel kedua sudah tanpa balok dan terbaca "0 bergerak". Cek berbasis dua sampel memilih sampel menurut keadaan (masih punya elemennya), bukan menurut jam.
34. **Tombol yang bergantung pada `click` mati saat jari lain menempel** (Block Smash Crew, 2026-11-23; user yang menemukan): browser hanya mengenali ketukan (dan mengirim `click`) untuk satu jari; saat jempol kiri di stik, ketukan jempol kanan di tombol alat dan pil koin tak pernah jadi klik. Semua uji lolos karena memakai satu jari. Game dua-jempol wajib punya cek dua jari: jari pertama ditahan, jari kedua (`isPrimary: false`, tanpa `click`) mengetuk tiap tombol. Obatnya satu pengaman umum: `pointerdown` + `pointerup` jari kedua di tombol yang sama dijadikan `click()`.
35. **Benda 3D yang terbang ke kamera menutupi layar** (Block Smash Crew, 2026-11-23; user yang menemukan): koin 3D mengejar pemain sampai 0,3 m dari mata; satu koin sedekat itu menutup seluruh layar, dan bola penghancur memunculkan ±21 sekaligus. Tiga dugaanku (bola api, serpihan, debu) salah; ketemu setelah efek dimatikan satu per satu. Tidak ada benda yang bergerak menuju kamera; hadiah naik lalu hilang di tempat. Kalau layar tertutup warna polos: matikan efek satu per satu, jangan menebak.
36. **Batas arena lebih sempit dari batas jalan pemain** (2026-11-23; user yang menemukan): pemain boleh mundur 12 m di luar lahan, tembakan dianggap keluar di 4 m, jadi bola penghancur dari tepi belakang hilang seketika. Tiap batas "keluar arena" untuk tembakan diuji dari posisi pemain terjauh ke empat arah.
37. **Tembakan hanya bertabrakan dengan balok** (2026-11-23; user yang menemukan): roket menembus robot, bola dan lubang hitam tidak menyentuhnya. Uji lama menaruh robot di dekat balok, jadi robot jatuh karena reruntuhan, bukan karena alatnya. Uji "alat X mengenai Y" dilakukan di tanah terbuka, tanpa balok di dekatnya.
38. **Foto bukti memperlihatkan tingkat kualitas terendah** (Block Smash Crew, 2026-11-23): GPU uji (SwiftShader) selalu turun ke tingkat rendah, jadi semua foto yang kupakai menilai rupa menunjukkan versi termurah. Foto penilaian rupa dikunci di tingkat tinggi (`?tier=high` di blok dev) dan diambil gerak-lambat (`?speed=0.15`).
39. **Nama peristiwa baru bentrok dengan yang lama** (2026-11-23): spesialis menamai peristiwa mendarat bola `land`, sama dengan kepingan bangunan jatuh; penangan lama membaca `e.fall.cells` dan melempar galat, tertangkap cek sentuh acak. Sebelum menambah jenis peristiwa: `grep "type === '<nama>'"` di semua berkas. Galat halaman di uji dicetak beserta letaknya (berkas:baris), bukan hanya pesannya.
40. **Efek mahal dibayar di detik-detik pertama** (2026-11-23): lapisan pijar aktif sejak awal memperlambat perangkat lemah tepat di 3 detik penentu. Efek mahal harus "lolos dulu": menyala setelah beberapa jendela frame lancar, mati di jendela lambat pertama, sebelum resolusi diturunkan.
41. **Dengarkan dulu apa yang dilihat pemain** (2026-11-23): "kepala robot melayang" kutebak sebagai ragdoll yang terpisah, padahal maksudnya robot tidak punya leher. Bug yang kutemukan nyata, tapi bukan yang dikeluhkan. Sebelum memperbaiki keluhan tampilan, ambil tangkapan layar dekat dan cocokkan dengan kata-kata pemain.
42. **Satu blok tidak boleh menahan satu bangunan** (2026-11-23): aturan "terhubung ke tanah" saja membuat 130 blok menahan 1.628. Aturan penyangga perlu ambang berat (`crush.ratio`), bukan hanya keterhubungan.
43. **Patah-patah diukur, bukan ditebak** (2026-11-23): profil dengan CPU diperlambat menunjukkan penyebab terbesar justru tulisan dan koin di layar (tata letak paksa), bukan efek 3D. Ukur dulu per fungsi sebelum memotong efek.
44. **Cache posisi harus dibatalkan oleh setiap hal yang mengubahnya** (2026-11-23): cache kotak baris status membuat spanduk salah tempat karena chip misi disembunyikan di frame yang sama. Uji tampilan menangkapnya; uji cepat tidak.
45. **"Gak boleh keliatan nembus objek"** (Paws & Chaos, 2026-11-23; user yang menemukan): collider hanya untuk badan; kamera tanpa tabrakan, kepala/ekor kucing, sudut balok, anyaman keranjang, tepi kasur/kolam, batang bunga, kupu-kupu tidak punya bentuk padat; solusi awalku menyembunyikan mainan di depan kamera = tetap terlihat "tembus". *Aturan:* tiap benda yang terlihat punya collider seukuran tintanya (atau melentur: bunga, ekor melengkung), kamera raycast ke semua collider + mundur/naik/berputar, kepala & ekor = lingkaran tabrak sendiri setinggi bagiannya; uji: kamera 16 titik × 8 arah tak di dalam/di balik benda padat, ujung hidung & ekor (posisi dunia dari rig) tak di dalam collider, tiap perbaikan dibuktikan mutan. `rm -rf` kuulangi lagi di perintah mutan (ditolak sistem): cek gores pakai nama folder baru saja.
46. **Analisis AI lain dicek dulu sebelum dipakai** (jawaban Gemini, 2026-11-24): angka plays-nya benar, tapi ia menyebut leaderboard Rub It Away "hilang tak sengaja" padahal dihapus sengaja oleh wish user, dan menyarankan mengembalikan blok config padahal kode tidak punya satu pun `addPlayerScoreToLeaderboard`; ia juga tidak menyebut kompetisi hanya untuk 25 kreator terpilih. *Aturan:* klaim per game dicek dengan `search_game_files` + `list_versions`, klaim platform dengan sumber resmi; detail tanpa sumber (DynamoDB, "static AST scanner", bobot sinyal, tarif payout, demografi) diperlakukan sebagai tebakan dan dilaporkan begitu. Dan sebaliknya: aku menyebut tarif payout Gemini "tidak ditemukan" hanya dari satu pencarian web, padahal benar dan ada di chunk halaman Earn; "tidak kutemukan" bukan "salah", cek sumber primer (kode aplikasi) sebelum membantah.
47. **HUD lahir tanpa uji jarak** (Snip It, 2026-11-24; user: "layout teks/ikon harus auto resize fleksibel tapi rapi presisi"): tahap 1 memakai posisi absolut dan angka lepas, padahal aturan "Margin presisi" sudah ada; begitu `layout.js` ditulis ia langsung menangkap dua bug (`.hud button{padding:0;border:0}` menghapus padding dan bingkai pil). *Aturan:* HUD baru = zona flex + tiga token (`--m`, `--g`, `--h`) + semua teks di kotak `data-fit` yang menyusut sendiri, dan `layout.js` (8 bahasa, toleransi 2 unit, contoh `prototypes/snip-it/layout.js`) ditulis bersama HUD-nya, bukan menyusul; aturan CSS umum untuk `button` tidak boleh menyetel padding/border.
48. **Nama kelas CSS baru menabrak yang lama, dua kali dalam satu jam** (Snip It, 2026-11-24): `.slot` (kotak stiker) vs `.slot` (tempat kartu) dan `.top` (pengubah baris buku) vs `.top` (baris atas) membuat buku stiker bertumpuk di atas kepala lembar; uji lolos, tangkapan layar yang memperlihatkannya. Ini pelajaran 20 yang terulang. *Aturan:* sebelum menambah kelas, `grep -n "^\.<nama>[{ .:,]" index.html`; kelas layar baru diberi awalan layarnya (`w-`, `stk`). Dari subagen dunia: (a) akhir "terlalu cepat" tidak boleh mewarisi field kemenangan, (b) warna awal tokoh (lumpur, dingin) harus kembali setelah gag berwarna, bukan ikut hilang, (c) nama model dipakai bersama semua dunia: beri awalan dunia dan uji keunikannya (`physics.test.mjs`).
49. **Sepuluh bug lolos dari 5 rangkaian uji hijau** (Snip It, 2026-11-24; pemburu bug dari nol yang menemukan, 9 terbukti lewat run): petunjuk tangan menunjuk tali yang belum gilirannya (anak terjebak mengulang gag selamanya di level "satu dulu") dan lantai kosong untuk tali pasak; semua tombol mati saat jari lain menempel (pelajaran 35 terulang: `click` saja); mode edit berbunyi dan bergetar saat disentuh; jari yang menempel tetap memotong di balik peta; simpanan versi 3 level mengunci level 4; angka simpanan pecahan/raksasa diterima; slider gravitasi 1,6 membuat benda tersangkut; uji gravitasi hanya satu waktu potong. *Aturan:* petunjuk dihitung dari keadaan (tali yang gilirannya, posisi tali sekarang), bukan dari data awal; tombol lewat satu helper `tap()` (klik + jari kedua, tanpa `stopPropagation`); buka lembar = `slicer.reset()`; angka dari simpanan dibulatkan dan dibatasi; uji parameter kreator menyapu seluruh kisi waktu × ruas; pemburu bug dijalankan sebelum PR isi besar, bukan sesudah merge.
50. **Properti bernama sama dengan method menimpa method-nya** (Voxel Wonderland, 2026-11-24): `SoundEngine` punya `this.step = 0` (hitungan ketukan musik) dan method `step()` (bunyi langkah); di konstruktor properti menimpa method, jadi berjalan pertama kali melempar `step is not a function`. `node --check` lolos, tur tangkapan layar lolos karena tidak pernah berjalan; ketahuan di playtest pertama yang berjalan. Pemburu bug lalu menemukan 12 bug nyata lain (kolom spawn digali ke void = respawn tanpa akhir, peliharaan membongkar kastel yang sudah jadi, wonder setengah jadi saat simpan = bayar dua kali, bijih yang ditaruh lalu digali = hadiah tak terbatas) + 1 klaim salah (preload `three.core.min.js`: dicek `curl`, r187 memang mengimpor `three.core.js`). *Aturan:* nama properti hitungan tidak boleh sama dengan nama method (`grep -n 'this\.\(\w\+\) = '` dibanding daftar method); uji pertama tiap game wajib berjalan, melompat, menggali, menaruh; tiap blok yang ditaruh pemain dibandingkan dengan dunia hasil generate (`W.base`) sebelum memberi hadiah.
51. **Draft Astrocade hanya tombol ↻ di semua perangkat padahal bundle test lulus** (Voxel Wonderland, 2026-11-24; user yang menemukan): tombol itu pengaman kita sendiri, jadi tak ada pesan apa pun yang bisa dibaca. Dua kemungkinan yang ketemu dan sama-sama terbukti oleh mutan: (1) game menulis ke objek config host (`isl.tops = …` saat membangun dunia); config host yang dibekukan/read-only melempar di mode strict modul, sedangkan emulator memberi objek biasa; (2) timer 12 dtk menampilkan ↻ walau host hanya terlambat memanggil `run()`. *Aturan:* game tidak pernah menulis ke `window.gameConfig`: `run()` memakai salinan hasil `mergeCfg(DEFAULT_CFG, gameConfig)` (default tertanam, uji menyamakannya dengan `game_config.json`; config hilang/parsial/teks/beku tetap jalan); layar gagal selalu menulis kode alasan di bawah ↻ (E1 pustaka 3D tak datang, E2 error sebelum mulai, E3 konstruktor melempar + baris, E4 host tak memanggil `run`), dan ↻ karena waktu hanya bila pustaka benar-benar tak ada. Emulator lulus bukan bukti host lulus: tiap game baru diuji juga dengan config beku dan `run()` terlambat (`playtest.js ONLY=boot`).
52. **Hadiah terbesar terjadi di luar layar, dan tombol BUILD! mati** (Voxel Wonderland, 2026-11-24; user: "build gak muncul apa pun, cuma dapet telor"): wonder dibangun 85–134° dari arah datang ke pad, padahal layar potret hanya ±32°; pemain melihat telur di kakinya saja. Pemburu bug lalu menemukan tombol BUILD! di layar memanggil `tryBuild()` tanpa pad (langsung `return`) sejak versi pertama; uji memanggil `placeOrBuild()` langsung, tak pernah mengetuk tombolnya; di desktop dengan pointer lock tombol HUD memang tak bisa diklik. *Aturan:* momen hadiah besar dicek dari posisi pemain yang membelakanginya (uji: pusat benda di frustum dan tak terhalang ≥95% frame, kamera tak di dalam blok); kamera pamer orbit + kartu finale di tengah, bisa dilewati ketuk; tiap tombol aksi utama diuji dengan ketukan jari DAN klik mouse sungguhan pada elemennya (bukan memanggil fungsinya), termasuk mode pointer lock; pesan berwaktu (toast, kartu) pakai waktu game dan antre, jangan `setTimeout` waktu nyata.
53. **Delapan playtest headless paralel saling mencekik** (studi Leevai, 2026-11-28): delapan worker menjalankan game three.js di browser headless (GL perangkat lunak) bersamaan pada mesin 4 inti; load naik ke 30 sampai 39, game berjalan 0,3 sampai 1 FPS dan lima worker tidak pernah mencapai layar akhir ronde dalam 30 sampai 55 menit. Sesudah worker selesai, satu putaran serial 4 menit per game langsung mencapai ronde penuh dan kartu hasil. Aturan: baca kode dan menu secara paralel, tetapi playtest live jalan satu per satu (paling banyak dua) dalam satu antrean. Juga: worker tidak bisa menulis berkas laporan; minta hasil sebagai teks. Dan cek dulu apakah kode game pihak lain dilindungi pembuatnya sebelum membagi tugas; bila ya, amati dari layar dan bagian terbuka saja.
54. **Alat ukur yang salah dipakai untuk game ini, dan aturan rupa malam** (Draw It Alive bab 7, 2026-11-29): `tools/load-time.js` hanya untuk game three.js multi-modul (menunggu `__load`/`#app`), jadi ia gagal untuk game kanvas 2D dan sempat dilaporkan "tool error, tak terukur". Alat yang benar: `tools/live-capture.js <gameId>` lalu `tools/live-load.js` (PROFILE=3mbps VP=360x780); untuk build baru, ganti isi `<script>` game di srcdoc tangkapan dengan bundle esbuild (iife) dan `gameConfig` di RUN_WITH_CONFIG, lalu bandingkan dengan bundle `origin/main` yang dibuat sama. Hasil: first draw 551-603 ms (main) jadi 632-688 ms (bab 7), +16 KB gzip. Review visual bab malam menemukan: mahkota pohon dan burung hantu terbang menyentuh pil "Pictures n/35" (gerak payoff harus di bawah y ~520 game), garis bintang jatuh mulai di atas mahkota pohon (titik mulai tak boleh di atas benda lain), glow `lighter` terpotong di tepi adegan pada tablet (radius harus pudar sebelum x 0/720). Bug lama: bunyi dan getar tap share tertelan komentar `//` sejak 27 Nov (pelajaran 5 terulang; dicari dengan `rg '// .*;\s*\w+\('`). Klon tidak punya tombol share di game; share-nya dari tombol host. *Aturan:* ukur load game kanvas dengan `live-load.js`; tiap bab baru diuji `sea-shots.js` (CH=n) di 360x780, 360x640 dan 768x1024 lalu dilihat ukuran penuh.

55. **Urutan publish lalu deskripsi** (Draw It Alive bab 7, 2026-11-29): `publish_game` menerbitkan draft yang sedang aktif, dan simpan deskripsi saja lewat `save_draft` tetap membuat versi draft baru. Jadi publish dulu draft yang sudah disetujui, baru simpan deskripsi (berlaku seketika), supaya draft yang disetujui tak tergeser. Draft bab berikutnya baru disimpan sesudah publish. Sesudah publish, cek halaman live dengan `tools/live-capture.js` (cari penanda kode baru, misalnya `progressVersion:4`), bukan hanya jawaban "approved" dari tool.
56. **Retention kit for a sandbox and a cup maker; what the lead's review caught** (Ice Cream Roll Art and Paws & Chaos, 2026-11-29): both games sat in a 9:16 box with flat bands on her 360x780 phone; neither worker noticed until the lead looked at the full-size shot, so "fills the screen at 360x780" is now a playtest check in both. Ice Cream's rating-card cup photo was washed out by a second colour conversion on an image already in screen colour (root cause, not exposure). Words added to small tiles first shrank to ~6.5 px and two items both read "Strawberry"; checks now assert a 9 px CSS minimum and distinct names per language. Paws stacked four HUD rows down the left side and its chips were see-through; three balanced rows with opaque panels fixed both. Two parallel three.js playtests on one 4-core machine made timing tests flaky (lesson 54 again); fix the waits, not the game. Workers may be blocked from writing report files; ask for the report text and write it as the lead. *Rule:* every kit round checks full-screen fill at 360x780, a minimum label size, distinct names, and opaque HUD panels before the lead review.
57. **A 30-45 s first round and a PR stuck after a squash merge** (Rub It Away and Soap Carving, 2026-11-29): human-paced timing bots gave the real baseline. Soap's first soap took 69 s at a typical pace, which matches the field median of 73 s. Rub's first world took 37-50 s. A time cap on the first soap's carving (16 s or 62%, with the finishing sweep starting only while no finger is down, so it never cuts a stroke) brought it to 42 s with 3 stars. The coordinator's full-size review caught four problems no test did: the flying photo crossed the verdict, the Next ring touched the result panel, 28 px poster thumbs were too small, and the taller result card hid the winning hero because `calcLift` still aimed at the old card height. A suggested "3 s idle or 80%" sweep rule was declined, because it would undo the shorter round. Separately, PR 371 sat 50 min with no CI: the branch still carried PR 370's pre-squash commits, so it conflicted with main and GitHub ran no `pull_request` checks. *Rule:* merge `origin/main` into a branch before new work once its PR has merged, then confirm a Checks run started (now in CLAUDE.md). When a card or panel grows, re-check every lift, overlap and inset that was tuned to its old size.
58. **Kupu-kupu dua titik terbaca sebagai mata** (Draw It Alive bab 8, 2026-11-29): kupu-kupu pertama digambar sebagai dua blob berwarna; di layar 360x780 pasangan blob itu terbaca seperti sepasang mata yang melayang di langit. Diganti dua pasang sayap + badan navy. Menara kincir krem pucat hampir hilang di langit biru muda; diberi warna lebih hangat dan jendela. Unggah draft: semua berkas lewat `begin_upload` + `curl -X PUT -T`, lalu `save_draft` dengan `file_upload_ids` (hanya `asset_map.json` inline), supaya tak ada berkas besar yang ditempel di panggilan tool. *Aturan:* hewan kecil/serangga harus punya badan dan bentuk yang jelas; cek tiap benda baru di langit terang di ukuran penuh 360x780.
59. **38 covers in one round; a slow publish queue is not a failure** (thumbnail refresh, 2026-11-29): five parallel workers made four candidates each for 38 low-traffic games and set and published the best. The account allows 8 generations at once, so two games per worker at a time is the limit. "Redesign the current cover" gave near-copies; action, payoff and hero close-up briefs gave the real options, and many candidates invented objects or characters not in the game or put stray words on signs, so the pick checks "only what the game shows" first. From 21:36 UTC `publish_game` said "approved, live" while `list_versions` and the public page stayed old for 10-30 minutes; workers held further publishes, and all landed by 22:10 with nothing re-published. *Rule:* after a publish, wait about 30 minutes and re-check the public page before calling it stuck; never re-publish on a slow check alone.
60. **Auto mode blocks a publish without the owner's own yes** (covers for games over 30 days, 2026-11-30): her ask "make Astrocade change the thumbnail" was enough for `generate_thumbnail` and `set_thumbnail`, but `publish_game` (needed, because the listing follows the published version) was refused by auto mode for 2 of the first 3 games; a coordinator note does not count as her approval. A decision card ("publish all?") got her tap within two minutes and every later publish went through. Each `pull_game` of a big game returns 10-30 KB of inline files only to read one sync token, so pulls and sets went to small background workers. *Rule:* when a thread needs to publish for her ask, post a decision card at the first refusal instead of waiting or retrying; never retry a refused publish on a peer's note. Delegate `pull_game` + `set_thumbnail` batches to a worker that returns only the result lines.
61. **Our own traffic leaderboard; two traps in the public profile data** (traffic dashboard, 2026-11-30): Larisha asked for our own version of the astrotopper daily board. Built as a GitHub Action that snapshots public guest data every 6 h onto a `traffic-data` branch, plus a private Claude "Data" dashboard refreshed twice a day by a scheduled task (`tools/traffic/README.md`). The first full snapshot tracked 58,506 games with a 12 MB meta file, far too big to commit four times a day; games under 2,000 plays from profiles are now skipped and old snapshots pruned. Draw It Alive was missing because the profile API marks a public game with unsaved draft edits as `draft: true`; only `isPublic` decides now. The profile `plays` is the public play count (same as `list_my_games`), lower than owner analytics. The Draw It Alive gap was caught by checking her own top games in the first board, not by any test. *Rule:* before trusting a new data pipeline, check that the owner's known top games appear with the numbers `list_my_games` gives; size a snapshot before scheduling its commits.

62. **A row the feed API serves empty can still be on its own page** (Jelly Bump Party multiplayer row, 2026-11-30): the guest feed call for `local_multiplayer` returned no games, so we told Larisha the row was not on the web. She sent https://www.astrocade.com/category/local_multiplayer, which server-renders 20 games (all standardcombo); the browser's own feed call only fetches offset 20 and gets nothing. Lesson: before calling a row missing, open its category page and read the rendered HTML, not only the API. The snapshot now falls back to that page.

63. **An intraday projection overshot by 13K; the analytics page path moved** (boost check, 2026-11-30): the 29 Nov 15:36 UTC projection of about 66K assumed the afternoon rate held, but the full day closed at 53.2K because the evening rate halved. The owner analytics page is `astrocade.com/create/analytics` (`/studio/analytics` is a 404); its API calls need the page's own headers, captured by wrapping `fetch` in the page and replaying in-page, and the tool output blocks query strings, so print only aggregates. Replaying 3 graphs for 63 games takes about 10 min. *Rule:* never project a full day from an afternoon rate; judge a game's boost by its full-day ratio against the account ratio, plus row placement.

64. **The repo was behind the live game, and a test script was stale, not the game** (Block Smash Crew retention round, 2026-11-30): the live version carried a 25 Nov wish (first-crash tower intro, crash share card) and a 27 Nov minified-library edit that never came back to the repo. Pulling the live draft and diffing it against the repo's stripped upload set showed it; the wish's changes merged as a clean patch on top of the dev hooks. Eight `journey.js` checks then failed, all because the script still expected the old first tap (boom barrel); updating it surfaced one real bug the wish brought in: the walk lesson needs 2 m of movement, and walking forward runs into the toppled tower's rubble after 1.7 m, so the hint stayed up. Fix: a second of pushing the stick also counts (`coach.walkSec`). Also: the level card lives 2.3 s of wall time and a fading CSS animation, so headless screenshots missed it until the capture script disabled that animation; and at 360x780 the game sits in a 9:16 box with 70 px sky-blue bands top and bottom (same as Ice Cream and Paws, lesson 57), reported, not changed in this round. *Rule:* before any work on a live game, pull it and diff it against the repo's upload set; when an old test fails after someone else's change, read the change before calling it a bug or a stale test.

65. **A wrapper div moved the bottom controls up by the letterbox offset** (Block Smash Crew review round 2, 2026-11-30): to let the 3D scene fill 360x780, the frame-placed HUD layer (`#fmid`) slides down by the extra height. The first try wrapped one contiguous block of the HUD markup, which also caught the tool tray, HIT button and level lane; at 360x780 the tray then sat 70 px above the bottom and overlapped the stick. Measuring element rects at four viewports (not only eyeballing one shot) found it; the fix lists exactly which elements are frame-placed. Also: a "free gift tomorrow" level tag outranked by a boss tag was silently dropped; the tease now waits for the next card. And the coordinator was right that a fixture result card ("3 stars, smashed 0 blocks") hides problems: shots now come from a real bot-played first session. *Rule:* after a layout change, measure rects at small, tall, extra-tall and tablet sizes and check bottom margins equal; review screens from a real play flow, not only fixtures.

66. **"Trending #6" was a moment in a rotating pool; a game can fall out of its theme row after an update** (traffic check, 2026-11-30): the `trending` row is now labelled "Discover More" and redrawn per visit (12 fresh guests saw 220 games; the same seed shared 3 of 30 games two hours apart), so a single crawl's rank there is not a stable placement. Reel & Hatch dropped from 1,852 plays a day to about 7% of yesterday's pace on the day after its 29 Nov update, and it was in no row at all while the Farm row still held games with 411 plays, so the cut is not plays (the re-tag cause is inferred). *Rule:* report rotating rows as "share of draws" over several fresh guests, never as one rank; after any update to a row-fed game, check its row placement within a few hours of the publish.

67. **Rows are filtered by language, and a published game's description changes only with a publish** (Reel & Hatch, 2026-11-30): Reel fell to 7% of its pace and looked absent from every row; crawling the Farm row with Indonesian device headers found it at #10-19, and with English headers nowhere. Its description was the only Indonesian text on the card, and the 29 Nov publish likely re-tagged its language. The first fix (English description via `save_draft`) did not reach the public card: for a published game the listing follows the published version. *Rule:* every title and description is English; check row placement with both en and id device headers after a publish (`tools/row-language-check.js`); a text fix on a published game needs a publish to show.

68. **One crawl language is not "the" home page** (backend deep dig, 2026-11-30): earlier digs crawled rows with an
    English device only and read the result as the platform. With the same seed, Indonesian, Spanish, Arabic, French
    and Portuguese devices each get a different home page (1-4 of 30 shared in the top rows, about 950 games an
    English device never sees), and Reel & Hatch was still Indonesian-only 4.5 h after its English description went
    live. The guest traffic snapshot had also run only once: its 6-hourly schedule never fired, and nobody noticed
    because the dashboard showed numbers. *Rule:* row and placement claims name their device language, and row checks
    cover en, id, es, ar, fr and pt; a scheduled job is checked by its run list, not by the presence of data.

69. **A one-row check turned into a wrong root cause** (Reel & Hatch, 2026-11-30): lesson 68 blamed an Indonesian language tag because Reel was in the id Farm row and not the en one. A crawl of the whole Farm and Simulation pools later showed that each device language has its own pool (27 of 98 Farm games differ, mostly English-described), so the description language was not the cause and the owner approved three publishes on a wrong reading. *Rule:* before naming a cause from a difference, compare the same difference across the whole population (all games in both pools), not only the one game; say "inferred" until it holds there.

70. **Neither scheduler fired on day one** (traffic dashboard, 2026-11-30): the GitHub `schedule` cron of traffic.yml did not run at 02:17 or 06:02 UTC (only manual dispatches ran), and the new-thread scheduled task failed at its first fire with no reason (fire_trigger: internal error). Larisha's 16:53 WIB question found the dashboard still on the 01:48 UTC snapshot. Fix: the refresh task now runs in the dashboard's own thread, dispatches the workflow itself when no run exists for the slot, waits for it, then refreshes. Lesson: after setting up any schedule, check its first real fire (run list, task last_run) instead of trusting the setup.

71. **Check what a game already has before building a "retention round"** (Rub It Away, Soap Carving, 2026-11-30):
    a strategy line asked both games for "a reason to return tomorrow and a goal at minute 5"; both already had
    today's picture or a daily gift strip, a tomorrow teaser, a play-time gift box, tasks and a collection, all live
    for less than a day. Building a third layer would have been blind. The one real gap was a clean stopping point
    (Rub's world-complete card at ~45 s, near the new p50) with nothing pointing forward. *Rule:* before a retention
    build, list the game's live return and session hooks and how long they have been live; build only what fills a
    gap the data points at, and wait about 48 h to read a kit before stacking another.
72. **The repo was behind the live game again, and a test edited mid-run fails on its old copy** (Draw It Alive chapter 9,
    2026-11-30): the pull-and-diff before work (lesson 65) found that chapter 8's round-2 polish (lower sun and cloud,
    the swing's second rope, the pig on its seat) was live but never merged to the repo; building chapter 9 on the repo
    would have silently undone it at the next publish. Patched in from the live files first. Midway, the localization
    thread asked for French; the playtest that was already running read the new config with its old test code and
    failed one check ("fr-FR shows fr"), so it was rerun after the test was updated, not treated as a game bug. The
    `LOCALE` switch of `astrocade-bundle-test.js` was not on main yet, so the French screen came from `sea-shots.js`
    with `setLang('fr')` and the playtest's fr-FR device check. New share push: a "Show a friend!" pill in the pips'
    place on level 3 and each chapter finale, tappable, pointing at the share button. *Rule:* after a round-2 save, merge
    its repo changes in the same PR as the save, so the repo never trails a live build; don't edit tests or config while
    a suite that reads them is running.

73. **Draw It Alive chapter 9 round 2 (30 Nov 2026).** *Broke:* the first "Show a friend!" pill sat in the pips' row,
    covered the progress dots and wrapped to two lines in some languages; review caught it from the top-HUD crops.
    *Worked:* moving it under the share button with its arrow pointing up, shrinking the font before wrapping, and
    centring the result banner in the space left of it; crops in five languages (en, fr, ar, id, es) settled it in one
    round. FPS at 360x780 with 4x CPU on the L44/L45 reveal: median 16.7 ms, p99 50 ms. Published 30 Nov 10:43 UTC;
    the live page still served the old build right after, as with chapter 8. *Rule:* any new HUD callout is checked
    against every HUD element in top-HUD 2x crops for the longest language before it goes to review.
74. **A new language breaks fonts and language lists more than strings** (French for 16 games, 2026-11-30): a scan of
    all 60 live games with `tools/lang-probe.js` (device locale per run) found French missing almost everywhere while
    en/id/es/ar/hi/vi/bn were in. Adding fr exposed: 5 of 19 games with subset fonts lacking œ or ’ (fallback glyphs),
    language-count logic hard-coded to 7 (`=== 7` save checks, tests expecting 7), Martabak's lists dropping English
    whenever the language came from the device (already broken live for id), Pin & Bloom's es/id play label
    overflowing live, and Cozy's theme chip half English in every language. Review caught labels near round-button
    edges (Paws, Dragon) and a one-word orphan line (Date Stylist). *Rule:* a language addition checks font glyph
    coverage for every new string, searches for language counts and "all but current" list logic, shoots every
    language at the longest label inside round buttons with >= 8 px from the edge, and shoots after the tutorial
    dim settles.

75. **"All games" means every game on the account** (2026-11-30). *Broke:* reports from 29-30 Nov tagged Get Off My
    Grass! and the two 50 Ways games "not ours" and left them out of checks, because they were made with Astrocade's
    wish, not in this repo; Larisha said every game on her account must be watched. *Worked:* the traffic dashboard
    already tracks them (it reads her whole public profile). *Rule:* status, traffic and test-window checks start
    from `list_my_games`, never from the repo's prototype list (CLAUDE.md, "Every game on the account is monitored").

76. **A new-game pick needs a live acceleration read, not only a day's ranking** (new-game plan, 2026-11-30). *Worked:*
    re-reading the 45 fastest young games' public profiles at 12:37 UTC against the 09:49 board showed which ones were
    speeding up (Kitten Princess Rescue 2.4K to 6.1K plays/h) rather than which were biggest (VERITY CITY); the board's
    `day` field alone would have ranked them by size. *Broke:* the first live read got HTTP 401 because the guest id must
    carry the `guest-` prefix, and the profile API keys games by `gameId`, not `id`. *Rule:* a concept pick compares
    plays per hour now with the previous window (`production/market/2026-11-30T1237-new-game-trend/live.js`) and names
    our own dead game in the same genre (here Pet Smile Clinic, 66% significant) with how the plan avoids its cause.

77. **A GDD for a kids' cozy game must name the toys-row conflict up front** (Muddy Pet Rescue GDD, 2026-11-30). The
    plan said "Toys row", but the toys definition forbids levels, and a pet sequence reads as levels; the GDD targets
    zen and simulation instead and keeps every toys-safe choice (no currency, shop, score, fail or leaderboard).
    *Rule:* when a GDD picks a theme row, quote the row's definition next to the design and list each mechanic that
    could break it.

78. **Check what a game already does before porting a rival's feature to it** (before/after handle, 2026-11-30).
    The Waterpark study listed four ports. Reading the live code first showed two were already there: Draw It Alive
    has chapter pips with "Picture n/5" and moves on by itself, and Mow Mow Meadow shows its receipt once per garden
    while the restoration stages chain without a card. Only Rub It Away and Soap Carving lacked a before/after view,
    so only those changed. *Worked:* one small snapshot of the untouched picture, taken on the first played frame,
    then a draggable split on the result that the player can hold as long as they like. *Broke:* the first Soap
    version drew the "before" block and its line over the result panel and the customer's bubble; clipping to the
    bowl and moving the label above the knob fixed it, and only a full-size 360x780 shot showed it. *Rule:* a study's
    "apply" list is a hypothesis; pull the live game and grep for the feature before building, and report "already
    there" as a result.

79. **Multi-module games: upload the tree, then fix small things with edit_game_file** (Muddy Pet Rescue M1,
    2026-11-30). `tools/astrocade-upload-set.sh` only copies top-level files, so a `modules/` game needs its own
    upload set (strip the prototype header from every module, scan the banned words across `modules/` too: a step
    named `feed` would have tripped it). A multi-file `save_draft` replaces the whole tree, so every later small fix
    went through `edit_game_file` + `save_edits` instead of re-uploading 20 files. Also: procedural mud made of flat
    blobs read as camouflage; a metaball density field shaded with a light direction, dark rim and specular reads as
    wet mud. *Rule:* review the first frame of any procedural dirt layer at 2x before building on it.

80. **Muddy Pet Rescue M2: one obstacle model for eight pets, and a test caught a missing key (30 Nov 2026).** Eight
    new "free" scenes (hedge, fence top, pothole, sty, pond weed, hay, bucket, mud pit) became three drawing kinds
    (`behind`, `sunk`, `top`) driven by data (obstacle id, width, sink, lip, taps, exit) instead of eight code paths.
    Generated obstacles came back at very different aspect ratios (0.27 to 0.8), so first-pass widths hid two pets
    completely; sizes were tuned from the measured aspect, not the prompt. A roster test asserting every step has a
    goal string failed on `goal.free` (free goals are per species), which was the test's bug, not the game's: write
    such assertions against the real key scheme. The worker crashed mid-round on an API error and lost about three
    hours: *Rule:* post the ETA and push work in progress early, so a crash never hides finished work.

81. **An automatic finish needs its own camera, and the old beats must step aside** (Mow Mow Meadow finish, 2026-11-30).
    The last tufts now cut themselves from 85% and every garden ends on a before/after reveal. *Broke:* the first
    version was invisible, because the gate's shot at 90% cut the camera away while the wave ran, and in the
    restoration garden the wave's stars pre-empted the new-tool beat (the flow test caught it). *Worked:* a wide shot
    owned by the wave, the gate's shot skipped while it runs, the restoration garden left out, and the reveal hung on
    the three-star finish, which is where a full clear really ends (not the gate). The restoration reveal's
    `beforePic` served every garden once each kept its untouched lawn. *Rule:* before adding an automatic moment, list
    the camera beats that can fire inside it and decide for each: skip, queue or replace; then prove it with a flow
    test that also runs as a brand-new player.

82. **A screenshot taken mid-transition reports bugs that are not there** (Mow Mow Meadow finish review, 2026-11-30).
    Review saw the finish card clipped at the top with hollow stars. *Broke:* the test drew frames in one synchronous
    call and shot at once, so the card was caught sliding in and its star timers (real time) had not fired; the game
    was right, the proof was wrong. Real and fixed: the goal line and star chips kept changing under the before/after
    reveal. *Worked:* a `quiet` HUD state for the whole finish, a real-time wait before the card shot, and the test
    now measures the card (inside the screen, 8 px from the button column, three stars filled). *Rule:* shoot a UI
    state only after its transitions and timers have had real time to finish, and assert the settled layout in the
    test, so a picture can never disagree with the game.

83. **A goal UI gated on the whole tutorial hides the goal for the first minute** (Wonder Sprout first-15 s pass,
    2026-11-30). *Broke:* the garden-goal chip only showed once all five FTUE steps were done, and two of them (plant,
    evolve) need the first landmark and ~900 gems, so a new player had no goal line from ~10 s to 2+ min; the chip was
    also icon-only. The live wish build had meanwhile dropped two duplicate sounds and fixed rush-gem counting that
    the repo still had wrong. *Worked:* show the goal line from the first core action (first fling) whenever no
    spotlight is up, put words and the count in it, name the growing landmark, and show the first hint on frame 1.
    *Rule:* a first-session goal line is gated on the first core action, never on tutorial completion; check what is
    on screen at 10, 20 and 40 s on a fresh save, not only the FTUE steps.
84. **A wish-made multi-file game ships through server-side edits, and a bot found the first job could be lost in the
    tutorial** (Get Off My Grass! first-15 s pass, 2026-11-30). *Broke:* `astrocade-upload-set.sh` and `load-time.js`
    assume our flat layout (top-level `*.js`, cdnjs three r187); this game keeps 30 modules under `src/` and loads
    three r160 from jsDelivr, so a full `begin_upload` + PUT of 43 files meant hand-copying 43 signed URLs. Headless
    SwiftShader ran the game at ~2-3 fps, so wall-clock "at 10 s" shots all showed the same frame; game time
    (`__game.time`) was the usable clock. A turning bot rubbed a flower bed nine times and got FIRED at 11% mowed,
    still inside the tutorial. *Worked:* diff the pulled snapshot against the edited folder, turn each hunk into a unique
    `edit_game_file` replacement (verified by replaying them locally), `save_edits`, then pull the draft back and
    `diff -r` it against the upload set (identical) before the bundle test on the pulled files. First-job mercy
    (half damage, health floor while the tutorial talks) closed the early fail. *Rule:* for a multi-file game with
    nested folders, ship changed files as verified server-side edits and prove the result with a byte-level pull-back
    diff; time first-minute shots by game time or game state, never wall time, in headless runs.
85. **The first toy looked like the end, and the canvas was stretched on tall phones** (Fizzy Bath Bomb first-15 s pass,
    2026-11-30). *Broke:* the repo held the pre-21-Nov single-file build while live ran the wish's module split
    (`logic.js`, `game-data.js`, tests) plus the 27 Nov saves; the old `playtest.js` then failed on three stale
    expectations (daily-streak coins, the wish's edit-mode step preview, and missing ar/hi/bn Rush strings, which were a
    real live gap). At about 20 s the first toy's gift pill had no words and swallowed every tap except one on itself,
    so MAKE ANOTHER never appeared for a player who did not find it; feature intros also swallowed taps for up to 6 s.
    `canvas{height:100%;max-width:100%;aspect-ratio:9/16}` ignores the aspect ratio once both sizes are bound, so at
    360x780 the 720x1280 game was drawn 22% taller (round bombs as ovals). Arabic book tabs used `mx()` on a box's
    left edge, pushing tab 0 off screen. *Worked:* labelled gift that any tap opens, a short button delay after it
    (mashing never skips the unlock), a hand under MAKE ANOTHER, intros that close on any play tap, a halfway second
    bomb (`cfg.second`), and `width:min(100vw,100vh*9/16);height:auto` in a flex-centred body. Second toy at about
    48-52 s instead of 65+ s in the bot run. *Rule:* on every reveal or result card a first-time player must see one
    labelled next action within 2 s and no tap may be silently swallowed; check a canvas game at 360x780 for stretch
    (a circle must measure round), not only in the 9:16 feed iframe.
86. **The tutorial taught the chore before the fantasy, and a shared scratchpad mixed two games' pulls** (Snowy
    Snapshot first-15 s pass, 2026-11-30). *Broke:* the first FTUE step was "Drag here to walk" although the fox stood
    in photo range; the viewfinder stayed shut until the stick had walked 2 m and a tap on the snow did nothing, so an
    idle or tapping visitor saw no photo in 40 s (median 38 s, 31% gone in 0-10 s). After the first photo the book
    step waited for a tap with no end, and nothing said what photos were for. The live build also held the owner's
    28 Nov wish fixes (null-safe stick, haptics, save merge, a stale-listener guard) that the repo lacked. And the
    first pull was written to `scratchpad/live/`, which a parallel thread pulling Snip It wrote to at the same time:
    the diff showed a different game. *Worked:* teach in fantasy order (snap first: the lens opens on the fox by
    itself and any tap takes it; then walk to the nearest friend with no photo), keeping the save bits in place and
    only changing the teaching order (`FTUE_ORDER`); a book step that steps aside after `hero.ftueBookS` and returns
    after the next photo; a goal line ("Open Frozen Lake", bar, 2/14) from the first photo on. First photo at ~1.2 s
    of game time for any first tap; the uploaded draft, pulled back, paid off on the feed bundle test's single tap.
    *Rule:* the first tutorial step is the game's payoff action when the target is already in reach, never the
    movement lesson; a tutorial step that waits on an optional tap must time out into normal play. Parallel threads
    keep their own subfolder in a shared scratchpad (`scratchpad/<game-slug>/`).
87. **The repo was a whole world behind live, and a camera beat leaked into the next level** (Snip It first-15 s pass,
    2026-11-30). *Broke:* the 25 Nov wish (Candy Land world, `progress.js`, a sticker share card, two sounds, its
    `tests/` file) had never been merged, so a build from the repo would have deleted five live levels; the wish's
    share card also popped a Share button over the scene on the very first sticker (level 1, ~5 s), and its cherry
    balloon floated off to y=131 because it was the only lifting thing without `pop`. The new first-win camera beat ran
    on into the next level, so a swipe aimed right after NEXT missed the rope (the playtest's straight run timed out).
    *Worked:* `diff -ruN upload-set live` as a patch, applied with fuzz to the repo files, kept the dev blocks and made
    the repo's upload set byte-identical to live before any change; beats end in `scene.loadLevel`; the share card waits
    for the first world (`shareFromLevel`); the top pill counts 1/5 inside a world and each win shows "N more to a new
    world", so the world-complete celebration lands near 60 s. Baseline and new playtests fail the same 2-3 real-time
    checks when the machine load is 20+ (toast timer, late-save delay, bar slide-in); compare against the baseline run
    under the same load before calling them regressions. *Rule:* a camera beat or other transient view effect is reset
    when the stage changes; a check added to a timing-sensitive test goes into the existing evaluate, not a new
    round trip between the action and the assertion.
88. **A skip tap aimed through the cutscene camera, and a test replay ate the cutscene budget** (+1 Mega Hammer
    first-15 s pass, 2026-11-30). *Broke:* making the tap that skips the 3.5 s opening also smash first used the
    finger's screen point, but the camera was still in the sky (the cutscene camera blends out over 0.5 s), so the
    slam landed in the next zone, the view leaned there and the fruit stand went off screen; the playtest's "first
    tap breaks the fruit" check caught it. Under a machine load of 20 the opening ended before the old playtest could
    tap it (pre-existing failure, also on the untouched build), and replaying it from the test with `playCine` used
    up the run's 16 s cutscene budget, so the boss cutscenes were skipped later in the run. *Worked:* the skip tap
    slams the best spot (as Space does); the test replays the intro only when it is nearly over and gives the budget
    back through a dev-only `cineBudget()`; game-time waits are polled with longer timeouts. *Rule:* any input that
    can arrive during a cutscene picks targets from game state, not through the camera; a test that replays a
    cutscene restores every per-run counter the replay touched.

89. **A full-bleed canvas still flashed a different backdrop on load, and HUD pills were icon+number only** (Fizzy
    Bath Bomb Maker first-15 s, round 2, 30 Nov). *Broke:* the first frames drew a yellow-pink-blue gradient that
    looked nothing like the bathroom art, and the page body was flat pink before the script ran; the coin pill,
    next-reward bar and toy-book chip had no words. *Worked:* the page CSS and the canvas fallback use a gradient
    sampled from the backdrop image (stops in `game_config.json`), and the loop waits for the image's `decode()`
    (capped by `bgWaitMs`) before the first game frame; each HUD pill puts icon+number on top and a 22 px label
    under it with `maxW = w - 16`. *Rule:* a loading fallback is sampled from the art it stands in for; when one
    HUD pill gets a label, label every pill in that row the same round.

90. **Arabic signed amounts were fixed in one spot only** (Fizzy Bath Bomb Maker first-15 s, round 3, 30 Nov).
    *Broke:* the result-card coins read "+30" after a one-off fix, but the order pill still read "20+" in Arabic,
    and four more `'+' + n` spots (bubble bonus, gift, decor, duplicate star) had the same bug. *Worked:* one
    `plus(n)` helper that flips the order under RTL, used at every site; grep for `'+' +` to find them all.
    *Rule:* a direction or format fix goes into one helper and every call site in the same pass, never a single
    inline patch.

91. **Small fixes to a multi-file draft go through edit_game_file + save_edits** (Wonder Sprout, 2026-11-30).
    *Broke:* a 3-file change still needed begin_upload + PUT for all 16 files (save_draft drops any file left out)
    and upload ids expire after 15 minutes, so a second round meant re-issuing every upload. *Worked:* after pull_game
    with the sync_token shows "unchanged", apply the exact local diff with edit_game_file (old/new strings copied
    from the upload set) and save_edits, then pull the draft back and diff it against the upload set (only
    game_config.json came back re-formatted). Also: moving one goal later in Wonder Sprout's goal list broke two
    pacing tests, so goal order counts as pacing, not cosmetics. *Rule:* use save_draft with uploads for large or
    many-file changes; use edit_game_file + save_edits for a few-line patch, and always verify it by pulling back.

92. **New sky detail was invisible in the review shots because the headless browser runs the low tier** (Wonder Sprout
    round 3 visual lift, 30 Nov 2026). The first pass gated the new islets, flock and sparkles behind `!art.lite`, like
    the older sky extras. Headless Chromium in the container reports 4 cores, so `guessTier()` picks tier 0, the lite
    path. Many budget phones land there too. The screenshots showed the same empty sky, and the change only looked
    "done" in code. A second miss: positions in stage units ignored `VIEW.dy` (280 on a 360x780 phone), so the islets
    sat lower than planned. *Rule:* before gating an effect on a quality tier, check which tier the evidence browser and
    the target phones run (`__ws.quality.tier`). Draw cheap ambient detail (a few drawImage calls or paths) on every tier,
    and anchor sky detail to the HUD (`HUD.y + HUD.h + ...`), never to fixed stage y.

93. **A `//` comment added inside a one-line statement swallowed the code after it** (Snip It final pass, 30 Nov).
    In game.js's packed win callback, a trailing `// the jingle climbs` was inserted mid-line, so `buzz('success')`,
    the confetti and the star burst after it became comment text. Lint and the bundle test stayed green; only the
    playtest's "the win buzzes" check caught it. Separately, "a swipe during an ending cuts nothing" raced the game
    clock on a machine at load 20+: the ending finished before Playwright's second swipe landed. *Rule:* in packed
    one-line code use `/* */` comments, never `//` mid-line. A test that needs a timed state to still be up holds the
    game clock (dev-only `__game.speed = 0`) and asserts the state is still up, instead of hoping the round trip is
    fast. Also: for a five-file change, lesson 83's edit_game_file + save_edits path beats re-uploading 28 files.

94. **A usage-limit pause expired the upload URLs mid-ship, and the playtest looked hung through `| tail`** (Fizzy Bath
    Bomb Maker first-15 s, round 4 art pass, 30 Nov 2026). The pause came between begin_upload and save_draft, so the
    15-minute PUT URLs were dead on resume. list_versions showed nothing had been saved, so all 9 uploads were re-issued
    and saved once (no double draft). The playtest grew to about 10.5 min after the extra room-light and prop drawing,
    and piping it through `| tail` hid all progress until the foreground timeout killed it. Painted counter props
    (about 27 KB webp each) were kept off the play lane and loaded after the first frame through `FIRST_IMAGE_IDS`,
    so load start stayed at 0.7-0.8 s. *Rule:* after any pause, check list_versions and re-issue begin_upload before
    the PUTs; run long playtests in the background with a log file; new decorative art loads after the first frame.

95. **A 2D canvas game was raster-bound on the low-end proxy, and the shared box made frame numbers swing 3x**
    (Wonder Sprout round 4, 30 Nov 2026). At 360x800, DPR 2 and 6x CPU throttle, game JS took about 1 ms per frame,
    but frames ran 117 ms median and 183 ms p95. The rest was software rasterising. Section timing (a `getImageData`
    flush after each draw call group) found the costs: resampled full-screen sprites, gradients rebuilt every frame,
    `shadowBlur` pills, and a full-screen radial gradient for the tutorial dim. Fixes, all drawing-only: blit sprites
    from copies pre-scaled to canvas pixels (`putFast`), draw static panels once and blit them (`cachedDraw`), use a
    baked hole texture for the spotlight, and on the lowest tier redraw the far backdrop every 4th frame. Median
    frame time dropped to about 33-50 ms. While other threads ran headless browsers, the load average was about 20
    on 4 cores, and the same build measured anywhere from 33 to 133 ms. *Rule:* profile canvas games per draw call
    group, not only JS. Compare A/B builds with interleaved repeat runs, and report the box load next to any
    frame-time number. A full-screen software canvas cannot reach 16.7 ms p95 at 6x CPU; say so plainly instead of
    chasing it.

96. **A style reference turned a bowl prompt into a jar, and frame-time numbers were drowned by a shared machine**
    (Fizzy Bath Bomb Maker round 5 art pass, 30 Nov 2026). The first painted-bowl generation passed the jar sprite as a
    reference and came back as a jar; the same prompt with no reference gave a clean bowl. The painted bowl went in
    behind the canvas contents, which are clipped to its opening, so the alignment cannot drift. A pale light over pastel
    art stayed invisible until it was drawn with `screen` blending and fixed beams. The 6x-CPU frame probe ran while
    other sessions' browsers held a load average of 24-27 on 4 cores, so intervals and even script time swung 3-10x
    between runs; a CPU profile showed the game's own JS was a few ms and the rest was software raster, which a phone
    does on its GPU. Baking the backdrop, veil and props into one canvas per screen size cut the 1x p95 from 33-50 ms to
    16.8 ms on a quieter run. A wall-clock playtest check (intro gone after 6.4 s) failed once under that load and
    passed when run alone. *Rule:* pass a reference image only when the subject matches; light on pastel art uses
    `screen` or `lighter`; check `uptime` before any timing measurement and report the load with the number; run the
    playtest with nothing else of yours running.

97. **Corner framing leaves built from outward-leaning leaf sprites floated as wedges, and a 3-module polish cost 16 uploads** (Wonder Sprout round 5, 30 Nov).
    What broke: leaf sprites anchored at their stem and leaning outward could not be mirrored into the upper screen corners; they read as floating wedges or sat off-screen. What worked: a dedicated baked "sprig" sprite (hanging vine, leaves, two blossoms) placed just under the HUD, mirrored for the right corner, outside the play lane. Material grain laid `source-atop` on a cached layer must never run on the live context (guard `g !== ctx`), or it paints over the whole scene. Shipping: when only a few modules change, `edit_game_file` + `save_edits` (26 edits, one save) beat begin_upload for all 16 files; verify the same way (pull, diff against the upload set, bundle test).
    Rule: bake a purpose-built sprite for framing elements instead of reusing a gameplay sprite with a different anchor; prefer edit_game_file for small multi-module diffs.

98. **Button captions need their own row in the HUD grid, and the tutorial hand covered them** (Snowy Snapshot round 2, 30 Nov).
    What broke: adding text captions under the icon-only top pills pushed into row 2 (skip, toast, goal) until a caption band
    (`--cap`) was added to the grid and every row-2 position moved to a shared `--r1`. The book/sound pair then needed a 2g gap
    so the two captions did not touch, and long counters needed a measured `tight` fallback. During the FTUE the tapping hand
    sat on the shutter and book captions, so they showed half a word ("Sn", "B"). A title/skip overlap check that read
    `getBoundingClientRect` failed under load because the title's real-time fade had already moved it. Also, writing
    `A && (job1) & (job2) & wait` in bash backgrounds the whole `A && (job1)` list, so a variable set in `A` is unset in job2/job3.
    Rule: reserve a caption band in the HUD grid before adding labels; hide a button's caption while the tutorial hand taps it
    (the coach bubble carries the word); layout checks compare layout boxes (`offsetTop`), not animated rects; set shared
    shell variables on their own line before starting parallel jobs.

99. **Tinted painted skins came out see-through because destination-in ran once per slice** (Fizzy Bath Bomb Maker
    round 6, 30 Nov 2026). The three-slice skin was tinted with `multiply`, then cut back to its shape by redrawing the
    three slices with `destination-in`. Each destination-in draw erases everything outside that one draw, so the result
    was a half-transparent pill that let the backdrop through; round 5 shipped it on the HUD pills and nobody named the
    cause. Fix: draw the untinted skin into a mask canvas once and apply destination-in with that single image. The
    same round, the playtest's wall-clock intro check failed once at load average 20-24 and passed alone on a rerun; a
    side-by-side game-clock probe showed the round-5 build drifting the same way, so the cause was the shared machine.
    *Rule:* a compositing mask is applied in one draw call; when a timing check fails, run the previous build through the
    same probe before blaming the change.

100. **A painted tub needed its water clipped to the opening, and a screen-blend-only room had no shadow to contrast with**
    (Fizzy Bath Bomb Maker round 7, 30 Nov 2026). The flat purple bath tub was swapped for a generated clawfoot tub;
    the water, foam, ripples and the dropped bomb are drawn inside an ellipse fitted to the sprite's opening
    (`tubOpening()`), so nothing spills over the rim, and the shop tub colour is applied with the same single-mask tint as
    the pill skins. Room light had only ever added light (`screen`), so the beams washed out against a bright pastel room;
    a gentle `multiply` radial baked into the cached backdrop, darkest far from the window (`roomLight.shade` 0.35), made
    them read without dimming the pastel. The coin fly-in started behind the "NEW TOY!" headline; starting each coin
    beside the toy card and curving out around the headline fixed it in both LTR and RTL. The upload URLs from the first
    `begin_upload` expired across a context compaction, so all nine were reissued before the PUTs.
    *Rule:* a painted container defines its opening once and clips every drawn content to it; lighting a pastel scene
    adds a shadow side (multiply, baked) before adding more light; issue `begin_upload` only right before the PUTs.

101. **A canvas `saturation` blend doubled the slow-phone frame time, and `S.part` fills closed shapes** (Draw It Alive
    chapter 10, 1 Dec 2026). The restoration chapter first greyed each picture with a full-screen
    `globalCompositeOperation = 'saturation'` fill: at 4x CPU the pre-win p95 went from 16.8 ms to 33.4 ms on all five
    levels (load 0.4); a plain alpha film gave the same before/after read at 16.8 ms. The first review also found the
    window and clock face solid brown, because `S.part` fills a closed part; outlines are drawn with `stick` on the
    closed line instead. *Rule:* non-separable blend modes (saturation, color, hue, luminosity) are measured at 4x CPU
    before they ship, and a full-screen one is replaced by an alpha layer; a closed part that must stay see-through is
    outlined with `stick`, not `S.part`.

102. **Every row read so far was the website's; the app ranks differently, and one seed is noise** (backend dig, 1 Dec 2026).
    What broke: all earlier digs and the traffic snapshot read home rows with `x-app-platform: web` and one seed. The
    app (where Larisha tests) runs its own recsys experiments with real-time re-ranking and shorter, older rows; our
    games barely appear there (6 of 480 app row reads). The same seed kept only 34% of the English theme-row catalogue
    overnight, so "Reel gone from English rows" and "Ice Cream gone from en Cooking" were partly sampling noise
    (5 seeds: Reel en Farm 4/5, Ice Cream 3/5). What worked: replaying the Studio analytics page headers in her Chrome
    gave daily plays, CTR and session buckets for all games in one pass (run the loop un-awaited and poll; a 45 s
    eval limit kills an awaited loop).
    *Rule:* row placement is measured on android and web, over at least 5 random seeds, before any claim that a game
    entered or left a row.

103. **A sequel plan starts from the parent's live numbers and the account list, not from memory** (Draw It Alive 2 plan,
    1 Dec 2026). What worked: ranking the next sequels from `list_my_games` lifetime plays plus the owner-analytics daily
    plays showed that two "big" parents (Splash Master, Paint Peekaboo) are dormant (65-186 plays a day), so their
    sequels have weaker neighbour pull than the young hits (Soap, Rub). The same read showed Mega Dozer and Mutant Lab
    already approved, while the morning dig still listed them as pending. *Rule:* rank remix or sequel candidates by
    current daily plays and session profile, not lifetime plays; read `list_my_games` in the same round before writing
    any status line.

104. **A timed event that only lives in the last sea is invisible, and its end date is a cliff** (Reel & Hatch, 1 Dec 2026).
    The Festival of Lights shipped on 25 Nov as a fixed 7-day window with its egg only in sea 11 (unlocked at 180M
    cash), so almost no player could catch it, and on 2 Dec it would have left the game with no live event. Making it
    weekly and every-sea was a small rules change: the hatch odds follow the sea the egg came from, so early seas
    gain no late-sea income, and a pity counter gives a new player the first Lantern Egg right after the tutorial.
    Also: `edit_game_file` decodes `\uXXXX` in old_string, so an old_string copied from game.js escapes never matches;
    anchor on ASCII text next to it instead. *Rule:* every live event reaches the first sea and has no end date
    without a follow-up; check event end dates in every game update.

105. **A shortening that hits one game only is a regression, not the audience** (Rub It Away and Soap Carving, 1 Dec
    2026). What broke: Rub's 10-30 s sessions jumped from 12-14% to 22% on the first full day after its 30 Nov 17:03
    publish (SHARE on every three-star card, before/after handle), while Draw It Alive, Reel & Hatch and Soap stayed
    flat on the same partial day; and Soap's handle set a flag that stopped the next soap for good once touched. What
    worked: day buckets from `/v3/analytics` by differencing `numDays=n` and `n-1` (the page header capture via a
    wrapped `fetch`, then clicking a game and a range to see the real query keys `gameId,numDays,filter`), compared
    across games on the same partial day; plays divided by CTR to show the fall is impressions. Fix: result cards
    flow on by themselves (any touch restarts the wait, share holds the card), share only at a world's end, releasing
    the handle restarts the countdown.
    *Rule:* after every publish, read the day-bucket shift against two other games on the same day; a touch on an
    optional control pauses an auto-advance, never cancels it for good.
106. **A same-creator near-copy cannibalizes its parent; the remix flag itself is not penalized** (remix study, 1 Dec 2026).
    What we found: no ranking field reads `isRemix` (only the beta row gives x0.9), but feed and gallery dedup remix
    families, keep one creator's games 3 slots apart and drop title-bigram and description near-duplicates. Splash
    Master #2, published as a fresh game on 18 Aug, took 67% of Splash Master #1's plays the next day, then fell under
    300 a day. What worked: owner analytics accepts `startDate`/`endDate`, so a launch months ago can be read day by day.
    *Rule:* a sequel is a remix with a new theme, new content, new title words and a new description, launched when the
    parent's daily plays have settled; measure parent and sequel together for 48 hours on web and app.


107. **A 360-px-wide iframe is the wrong phone for games laid out in 720 px, and a full-screen view can show past the
    world's edge** (pending drafts check, 1 Dec 2026). What broke: shooting Get Off My Grass! with a 360 CSS px iframe
    clipped its HUD (Mower label cut, timer and pause off-screen); the host gives games a 720 px wide frame, and in a
    720-wide frame the HUD fits. +1 Mega Hammer's new full-screen view added the extra tall-phone height below the
    9:16 view, so the bottom showed the island's edge and the empty cloud sea; a view offset that adds the height on
    top fixed it. Also: a whole young-games round (4 games) stopped on a usage limit with drafts saved but no review
    package and no repo commit, and the drafts sat for 14 hours. *Rule:* app-shape shots use a 720 px wide, phone-tall
    iframe (`tools/app-shape-shots.js`); a full-screen change is checked at the bottom edge after the camera pulls
    back; a thread that saves drafts commits their sources the same round.

108. **A scheduled task whose session hits a usage limit stops firing, silently** (GitHub health check, 1 Dec 2026).
    The hourly account watch hit its 5-hour limit at 20:19 UTC on 30 Nov; neither it nor the dashboard refresh task
    fired again for about 14 hours, so the 1 Dec 00:30 refresh, the 30 Nov account-snapshot PR and the watch reports
    were all missing, and the GitHub cron had also skipped its 00:02 traffic slot. On GitHub itself nothing was
    broken: the failed Checks runs were each followed by a green run and a merge (one "Head branch was modified"
    auto-merge race, one CI failure fixed by the next push). *Rule:* a repo or monitoring health check reads each
    scheduled task's `last_fired_at`, not only `enabled`, and treats a gap longer than two intervals as an outage.

109. **A capture that presses keys turns a phone into a desktop, and a test save is not a play flow** (Reel & Hatch,
    1 Dec 2026). Review found keyboard help and a SPACE tag in the shots: the capture script pressed keys, and the game
    switched to desktop mode on any keydown, even on hosts that declare touch. Fix: keydown switches to desktop only
    when `lib.shouldUseTouchControls()` is false, and evidence comes from a touch-emulated bot (CDP touch, isMobile)
    that plays the real flow: cast, catch, place the egg, wait, hatch. The bot caught the guaranteed Lantern Egg on
    egg 4 (77 s) and hatched it at 179 s with no errors. Review also caught a LUCKY chip showing "0:00" for a
    permanent boost; a timer shows only while one runs. *Rule:* capture phone evidence with touch input only, and
    prove a new drop with a bot run of the real flow, not a crafted save that skips to the result.

110. **A sequel in its parent's feed family must not carry the parent's name where players see it** (Draw It Alive 2
    M2, 1 Dec 2026). Feed dedup makes near-copies compete with the parent (remix study, PR 438), and the M1 build still
    had the old name in the share text of all 8 languages, the settings panel and the page title. *Rule:* keep the
    working name in as few player-visible places as possible and grep for the parent's name before every draft save.
    Also: `begin_upload` ids last 15 minutes, so stage files only after the last code change, and stage small files
    the same way instead of pasting them inline. A branch restarted from main needs a fresh `git fetch` first: a
    stale main dropped the just-merged M1 files from the restart.

111. **A shot run can hide a frame-time cliff that only shows in one view** (Draw It Alive 2 M3, 1 Dec 2026). The
    town looked fine but ran 50-66 ms p95 at 4x CPU against 33 ms for a picture: seven rare friends re-tinted and
    re-haloed every frame, plus bordered sparkles. Caching each rare friend as a tinted sprite with the halo baked in,
    and the sky once per day/night, brought the town to 33 ms, equal to a picture. Also: the M2 funny-miss check
    failed once under 4x CPU throttling (mouse steps dropped) and passed twice unthrottled on both the old and new
    build. *Rule:* measure every new view against an existing view on the same machine, and re-run a gesture test
    unthrottled before blaming the code.

112. **Two systems that each declutter their own labels still overlap each other** (Reel & Hatch, 1 Dec 2026).
    Review found a farm egg label over a creature label. Own-farm tags had a declutter pass; neighbour-farm egg
    tags and runner name tags did not take part, and a first-shown tag was clamped to the screen edge only after
    the pass (its width was unknown), so it could slide onto a neighbour for a frame. Fix: one pass for every world
    tag of the farms, clamped with the measured width inside the pass, a blocked tag stacks up to two rows higher
    before it hides, and 8 CSS px between kept tags; runner tags compare real widths with a 10 px gap. A touch bot
    logged every visible tag pair each step: 0 overlaps in two 240 s runs and a 70-step crowded-farm probe. The same
    review pass found the rare-catch card over the move controls with a glyph-only close button. *Rule:* when a game
    has more than one source of world labels, check overlaps across all of them with a bot that measures every
    visible pair while walking, not one screenshot.

113. **Fill a tall phone by growing the canvas, not by stretching the stage** (Draw It Alive 2 M4, 1 Dec 2026). The
    720x1280 stage left a ~140 px dead band at 360x780 (coordinator review of M3). Fix: canvas height
    `TH = clamp(720*h/w, 1280, 1640)` with a fixed offset `OY = (TH-1280)/2` folded into every `setTransform`, so all
    game logic and hit tests stay in stage coordinates; the top HUD row moves up by OY, the bottom row down by OY,
    and the extra sky/ground is painted from the scene itself (sky mirrored, ground continued by a per-column most
    common colour over the bottom 300 rows; 90 rows streaked flowers). Also: labels near screen edges get a clamp
    option, and a "N friends" counter must match what is visible (show the crowd). Frame time under 4x CPU in
    swiftshader is raster-bound and noisy (p95 33-67 ms with ~1.5 ms of JS); judge by JS draw time and cut raster
    cost with trimmed sprite caches and cached ground tiles, not by one p95 number.

114. **A sequel plan starts from an empty search slot, not from the base's theme** (Soap Carving 2 plan, 1 Dec 2026).
    Guest `/v3/search` for 24 queries showed the carve genre is large (Woodturner Workshop 517K, Wood Sculpt 3D 215K)
    while "ice carving", "carve ice" and "ice sculpture" hold only shaved-ice food games under 8.3K plays, and animal
    rescue is the fastest riser. The plan keeps Soap Carving's verb and code and moves the fantasy to freeing frozen
    animals, with a title that shares no word with the base or with our other sequel ("Pet Rescue"). Search hides
    games under 500 plays, so a title check can only rule out bigger namesakes. *Rule:* before naming a sequel, search
    the genre words and each candidate title, save the raw results, and avoid the base's key words, our other titles'
    bigrams and IP words (e.g. "Frozen").

115. **A new language does not move a game into rows by itself** (French wave 1, 1 Dec 2026). 24 h after 19 games got
    French, French rows held the same 3 games at the same depth as en/id, all there before. What broke: wave 1 was
    justified by an inferred payoff. What worked: a gate ("wave 2 only once wave 1 shows") stopped 30 more publishes.
    Rule: a localization wave needs a measured row or play gain from the previous wave first; the daily visibility run
    (`tools/traffic/visibility.js`) is the measure. Also: on the app, 15 of 18 low-play young row entries are remixes.

116. **A remix keeps the base engine and gets its fantasy through art, particles and sound first** (Ice Chip Rescue
    M0-M1, 1 Dec 2026). What worked: remixing Soap Carving on Astrocade and swapping the carve's material (a translucent
    ice top alpha with the frozen friend drawn under it), the outline (a template dilated from the friend sprite's own
    alpha, so the dashed line hugs the animal), the tool (a procedural pick) and the debris (bouncing shards instead of
    soap curls) gave a new-looking game in one round while every Soap rule test still passed. What broke: the remix's
    test harness wrote saves without the new `game: 'ice'` id, so the save gate ignored them and the playtest timed out;
    a new save id means every test fixture that writes a save changes in the same round. Generated images go through
    `begin_upload` (asset) + `upload_asset` after local trimming; the raw CDN url in `asset_map.json` is only a
    placeholder until then. Open in M2: step row still shows Soap's Stamp/Sparkle, the Friends icon is the soap shelf,
    and the shard spray is a little heavy.

117. **A part 1 playtest fails in a sequel for reasons that are not bugs, and one that is** (Draw It Alive 2 M5,
    1 Dec 2026). playtest.js still expected part 1: 20 levels, sad misses, its own save without a game id, part 1
    coordinates, the wall button. Each check was moved to part 2's real flow (10 levels, funny misses, the dia2 save,
    the town's Pictures button, targets read from the level) and one real crash surfaced: a wall card with a stored
    line under three points threw in the robot level. Frame checks now assert the game's own work per frame (its
    requestAnimationFrame callback, p95 4.7-10.9 ms at 4x CPU) and print the headless interval, which is 33 ms even
    for the part 1 build. Review also found the town full of puppy clones (half of chapter 1's residents were puppy
    variants): every picture now sends its own kind of friend. *Rule:* when a sequel reuses a test suite, port every
    check to the new flow before calling a failure pre-existing, and judge frame cost by measured game work.

118. **A remix's new verbs reuse the base's steps, and the art must be placed per item, not per slot** (Ice Chip
    Rescue M2, 1 Dec 2026). What worked: Warm, Dress and Cocoa reuse Soap's smooth, stamp and bath step keys, so FTUE,
    scoring, saves and tests kept working while the play changed; Warm is a coarse frost grid (12 px cells) over the
    friend that a mitten rub thaws, drawn with one masked canvas. What broke: one anchor per slot put the scarf on
    the belly, boots off the feet and mittens nowhere useful, so each item got its own scale and offset (k, dy) and
    a render of every friend wearing every item (`dress-all-friends.jpg`) became the check; mittens were dropped
    from Dress. An image model given a penguin as reference drew the duckling as a penguin: generate distinct
    animals without a reference. The cocoa tub first covered the result rows; a full-size shot at 360x780 caught it.
    *Rule:* for any wearable or attachable item, render every item on every character before review.

119. **A character's mood is art, not a tint: generate the happy variant and refit the outfits to it** (Ice Chip Rescue
    M3, 1 Dec 2026). Review caught the friend still wearing its worried frozen face in the cocoa under "I love you!".
    What worked: one generated smiling sprite per friend with the frozen one as reference ("same pose, same framing"),
    fitted onto the old canvas size so every anchor fraction still applied; the frozen picture stays for Chip and the
    smile shows from Warm on. What broke: one model answer changed the pose (the beagle lifted its head), so the hat,
    bow and earmuffs landed on its face; the all-friends-all-items render caught it before review. Also: a playtest
    shot timed near a camera flash looked like a white-out bug; check the reveal timeline before chasing one.
    *Rule:* every new character variant reruns the every-item render, and evidence shots avoid flash frames.


120. **Content at scale needs fit tests and fixtures that grow with it** (Draw It Alive 2 chapters 3-12, 1 Dec 2026).
    Adding 50 pictures and 50 town friends broke three things no single-picture check showed: tall friends (bird
    house, carousel, festival stage, igloo) were cut off by a fixed 260x250 town sprite; ring parts (hoop, lifebuoy)
    drew as filled discs because a closed part is always filled; and a level comment with "soaked" failed CI because
    the upload-set word check matches inside words. A playtest fixture that marked every picture drawn but kept
    `blds = 2` also stopped matching the game once 12 chapters existed (the wall correctly went to the town to raise
    the missing buildings). Fixes: a 340x320 sprite plus `resident-fit.js`, which renders every friend and fails on
    any that spills out (watched failing on 9 friends first); rings drawn as stroked loops; the fixture derives the
    building count from the level count. *Rule:* when content multiplies, add a check that walks every item
    (fit, render, words), run the upload-set check before each push, and derive test fixtures from the data, never
    from the count at the time the test was written.
    Review then showed the town crowded: friends on a 620 px block overlapped the house corners and each other. Each
    friend now gets its own lot (block 1260 px), checked by measuring every friend at its real size and stroll
    against buildings and same-row neighbours (78 hits before, 0 after), and name bubbles sit above the friend's own
    top. *Rule:* place props and characters by measured extents, never by guessed slot numbers.

121. **Test fixtures leak into review shots, and spacing alone trades away density** (Draw It Alive 2 publish
    candidate review, 1 Dec 2026). The shot script set every task's target to 999 to stop task pop-ups, and the
    review read "Pictures 1/999" as a game bug; fixtures that change what the player sees must keep real values (the
    script now resets counts instead). Spreading friends to a 1260 px block cured overlaps but left 2-3 friends per
    screen; using three depths (back lane behind the lawn, street between) kept zero same-row and building
    collisions at a 980 px block with 8-10 residents per screen. *Rule:* a fixture may speed a test up but never
    change on-screen numbers or text, and a layout fix is checked for density as well as collisions.

122. **A grid built from one formula breaks at the row where the formula changes; render the full set before review**
    (Ice Chip Rescue M4, 1 Dec 2026). The rare-friends page used `row = floor(i / 4)` for every slot, but rows 3 and 4
    hold three slots each, so two friends landed on the same spot and the page showed 13 of 14; only a shot with the
    page nearly full caught it. Review also found the finale parade drawn straight over the result card's bars (fixed
    with a frosted plate behind it), the rare order still showing the golden "Sparkle" banner and the sled naming the
    wrong next friend while a rare was pending, the page background left over from the base game (orange letterbox
    on a tablet), and a duplicate getter key that only the bundle build warned about. What worked: lazy-loading the
    50 friend sprites and five region scenes kept the feed start at 1.1 s with 60 fps, and a save-field argument on
    the playtest (`firstDay`) made the once-a-day rare testable at once.
    *Rule:* any layout with mixed row sizes is checked with every slot filled, and a remix's page background and
    preview are replaced with the new game's in its first milestone.

123. **A cover panel that is not opaque is not a cover, and an item list needs a fits-this-character rule**
    (Ice Chip Rescue publish candidate, 1 Dec 2026). Review found the finale panel at 95% opacity letting the result
    screen's bubble and bars ghost through, the hero friend half under it, a disabled page arrow at 40% alpha that read
    as broken, a sledding friend clipped at the screen edge, and boots offered to a goldfish. What worked: hiding the
    UI under the panel instead of tinting over it, wrapping pages so no arrow is ever disabled, keeping moving actors
    inside the screen with a fade, and a per-character `skip` list that filters the tray and the drawing. Pulling the
    saved draft back and diffing it against the upload set proved the real build matched.
    *Rule:* a panel shown over another screen hides that screen's UI; every wearable list is filtered per character;
    an arrow or button is never shown half-transparent as "off".

124. **On the app cooking row, the update boost decides which game's update matters most, and review rounds are where
    the polish lands** (Ice Cream Roll Art, Martabak Master, Dum Biryani recipe updates, 1 Dec 2026). The app Cooking
    row was old and proven (median 48 days, 14K plays), and its #1 slots used "<Dish>: Cooking Simulator" and
    "<Dish> Master" titles, which our titles already matched, so nothing was renamed. Only Ice Cream (8 days old) gets
    the update boost (games up to 30 days); Dum (54 d) and Martabak (70 d) were updated for longer sessions and a
    reason to return (a recipe book with stamps and a full-book reward). What broke:
    - Upload ids expired after 15 minutes, before a late fix; `edit_game_file` + `save_edits` did the fix instead.
    - A PR auto-merged before its fix commit, so the fix needed a follow-up PR after merging main.
    - Evidence files over 250 KB failed CI.
    - A recipe order never appeared for a returning player because a "save loaded" flag was set after the first cup.
    Coordinator visual review caught, over three rounds:
    - navy bands on tall phones;
    - unlabelled topping, trophy and settings icons;
    - a flat pan;
    - a banner over the stall sign;
    - dead space under the tray;
    - a floating Share pill;
    - an unlock line touching its chips.
    *Rule:* before review, render every screen at 360x640, 360x780 and 390x844 and check three things: is there any
    empty band, does any icon lack words, and does any overlay sit on a sign or title. Shrink evidence before
    committing it, and pull the draft back to confirm it is the tested build.

125. **An approval without a real-touch playtest is not an approval** (Ice Chip Rescue, 1 Dec 2026). The sequel passed
    review and screenshots, yet did not respond to taps in the Astrocade Android app. Checks had clicked with the mouse
    or driven state directly, so a layer that swallowed touch went unseen. Larisha made the full playtest audit
    ("cek audit uji main") very mandatory (2 Dec 00:00 WIB).
    *Rule:* before any draft is called ready, approved or published, play it start to finish at 360x780 with real touch
    input from the real start flow, and attach a shot of each step reached by touch (`CLAUDE.md`, QA skill step 7,
    complaints checklist).

126. **One lost finger lift must never lock a touch game** (Ice Chip Rescue, 1 Dec 2026). Larisha found the draft
    dead to taps in the Android app while web and every local test worked. Root cause: input kept one `penId` and
    ignored every new `pointerdown` until that pointer's `pointerup`/`pointercancel` arrived; when the app's own
    gesture handling swallows the lift, the game ignores all later touches. Reproduced by dispatching one
    `pointerdown` with no lift, then real touch events: chipping 0%, Friends button dead. Fix: a new primary
    pointer replaces a stale one, and `lostpointercapture` and window `blur` also end the touch. Soap Carving has
    the same code and the same latent bug. `playtest.js` now has `TOUCH=1` (CDP touch events plus one swallowed
    lift up front). *Rule:* every touch game is played start to finish with real touch events and one injected
    lost lift before review; mouse-only playtests do not count as an app test.

127. **A touch harness needs its own viewport meta, and the input path is only proven on the shipped files** (Fix It
    Doodle: Pet Rescue touch audit, 1 Dec 2026). The first real-touch run (`isMobile: true`) passed, but the shots
    showed the game at 37% width: the outer test page had no viewport meta, so the phone emulation laid it out at
    980 px and scaled it down. Touches still landed, so the pass was real, but the shots were not the phone shape.
    The audit ran on the pulled draft (the shipped, dev-stripped files) inside the host's sandboxed iframe, both
    app-sized (360x780) and feed-sized (720x1280 scaled), with CDP touch events only: 28/28 steps, 0 errors.
    *Rule:* a touch harness page carries `<meta name="viewport" content="width=device-width,initial-scale=1">`, and
    the audit plays the pulled draft, not the repo folder (`prototypes/draw-it-alive-2/touch-check.js`).

128. **A stuck browser finger makes every later touch non-primary** (Fix It Doodle: Pet Rescue, 1 Dec 2026). After
    lesson 126 the touch audit added a second kind of lost lift: the browser itself keeps one finger down (CDP
    touchStart with no touchEnd), so every new touch arrives with `isPrimary: false`. The saved draft, which only
    followed primary pointers, ignored all of them: no picture drawn and no button worked. A JS-dispatched stuck
    `pointerdown` alone did not show it, because it does not change the browser's own primary state. Fix: the game
    follows one `pointerId`; a non-primary touch takes over once the followed finger has been quiet for
    `staleFinger` (0.4 s), and `lostpointercapture` and window `blur` end the touch. Old draft 0/28 under `STUCK=1`,
    new draft 28/28 (`touch-check.js`). *Rule:* a touch audit injects both kinds of lost lift: a script
    `pointerdown` and a browser-held touch (`STUCK=1`).

129. **The lost-lift lock was in every touch game, in three shapes** (Wonder Sprout, Mow Mow Meadow, Snowy Snapshot,
    1 Dec 2026). After Ice Chip Rescue, the same lock turned up in three more live games: Sprout ignored every
    `pointerdown` while a fling pointer was held (all canvas buttons dead too), Mow ignored new touches while
    `S.stick.on`, and Snowy kept a walk finger and a look finger and gave a new walk-zone touch to neither. Each
    `touch-audit.js` (CDP touch at 360x780, one swallowed lift first) failed on the old code and passed on the fix.
    Snowy's repo folder was behind live, so the fix went onto the pulled live set (`photo-safari/live-upload/`).
    *Rule:* any game that keeps a pointer id lets a new primary pointer replace a stale one and ends the touch on
    `lostpointercapture` and window `blur`; grep new games for `pointerId` before review.

130. **Client `exp-vardata` + runtime telemetry reveal `i2i_ratio: 0.5`, `recsys_cold_games_v2`, `beta` at `dayN >= 1`, and the 5-second `hadInput` trap** (Leanrea backend deep-dig, 1 Dec 2026 17:35 UTC). What we missed before: earlier digs only captured Statsig (`/v1/initialize`) and probed `/v4/feed` with `user-day-n: 0`, missing the 160-flag `/api/exp-vardata/sdk/v2/vardata` payload and returning-user surfaces. Live capture showed `beam-web` feed uses `i2i_ratio: 0.5` (`modelEntity-2-seq20260916_02`), `recsys_cold_games_v2` splits `graduated` vs `cold_list` on `dayN >= 1` (4/10 Android D7 guests vs 0/10 D0), and `beta` ("Community Playtests") is active at `dayN >= 1` (`beta_min_day_n: 1`) with `beta_same_creator_penalty: 0.25`. Runtime chunks (`0t6dhg1_dyy1h.js`, `19nyn3kf0j8yr.js`, `0omp5f-yu1d5f.js`) showed active play only accrues on 5-second heartbeats with `hadInput: true`, `FEED_GAME_FPS` sends `fpsStd/fpsMin/fpsP99`, ad conversion values `D1-7` 5-15 min returns at `$5-$15` (50-150x a 40s session), and `CFG 2545188187` scores `polish_level` (`high` explicitly rewards leaderboard support & juicy feedback). Neither Larisha nor `standardcombo` is in `top_creators` (`CFG 2471504554`). Larisha also set the standing rule: "semua apapun wajib simpan ke repo".
    *Rule:* design for touch every <=3-4 s (no >5 s passive waits), ship Weekly Leaderboard + `lib.saveUserGameState` + `lib.share`, space new launches >=3-5 days apart, test `/v4/feed` at both `dayN=0` and `dayN>=1`, and save every research/analytics/deep-dig artifact to the repo (`production/market/`, `data/account-snapshots/`, playbook, `ASTROCADE.md`).


131. **DOM buttons on `pointerup` survive a held finger; `click` buttons do not** (Draw It Alive, 50 Ways to Kill an
    Immortal Mosquito, 1 Dec 2026). With a browser-held finger every new touch is non-primary and fires no `click`.
    Draw It Alive and Fix It Doodle draw every button on the canvas, and Mosquito's DOM buttons listen to
    `pointerup`, so pause, resume and the card buttons all worked under `STUCK=1`; only the canvas `isPrimary` filter
    was dead (live Mosquito: the first-kill tutorial tap did nothing, 0 kills; fixed: kills and buttons work in both
    modes). A wish-made game is pulled live, fixed on that pull only and audited from its real start flow
    (intro, title, night list, tutorial) with its own small harness (`production/qa/evidence/mosquito-touch-fix/`).
    *Rule:* in the held-finger audit, check what each button listens to: `click` needs the capture-phase shim,
    `pointerup` and canvas hit tests need only the stale-finger takeover.

132. **The tap lock was in most of the account, not one game** (1 Dec 2026). After Ice Chip Rescue, a scan of every
    game on the account found the same latch (one finger id kept, every other touch ignored until it lifts) in 5
    repo games we own here (Soap Carving, Toy City Stomp, Meteor Gems, Block Smash Crew, Ice Chip Rescue), 5 more in
    other threads, and 27 of the 56 games outside the repo (11 on the main control, 16 on a joystick or camera only);
    full list in `production/qa/evidence/tap-lock-2026-12-01/account-scan.md`. The touch audit reproduced it on the
    live Soap, Toy City and Meteor builds before the fix. Fix used: any new finger with another id takes over at
    once (its old action is released), and `blur` / `lostpointercapture` end the touch. It needs no `isPrimary`, so
    it also passes the browser-held touch of lesson 128. A shared harness now does this for any game:
    `tools/touch-audit/audit.js` with a per-game step file (real CDP touch at 360x780, script lost lift by default,
    browser-held touch with `STUCK=1`). Toy City's live build had an intro the repo lacked; pulling first (lesson 65)
    kept it. Also, again: a `//` comment pasted into the middle of a one-line handler commented out the rest of the
    line. *Rule:* when one input bug is found, scan every game on the account for the same pattern the same day;
    and a code comment always goes on its own line, never inside a line of code.

133. **The isPrimary-only fix was not enough on the three live touch games** (Wonder Sprout, Mow Mow Meadow, Snowy
    Snapshot, 1 Dec 2026). Their first fix (lesson 129, published 17:31 UTC) let only a new *primary* pointer replace a
    stuck one. Under a browser-held finger (`STUCK=1`: CDP touchStart with no touchEnd) every new touch is non-primary,
    so the audits failed again: Sprout flings, Mow stick and sound/Shop/album, Snowy walk, shutter, book, treat and sound.
    Fix: a non-primary touch takes over a pointer that has been quiet for 0.4 s (on its down, or on its first move if it
    landed sooner), and a once-per-page capture shim turns a still non-primary tap on a button (`closest('button')`,
    so an icon canvas inside a button counts) into a synchronous click, dropping a late trusted click for it. All six
    audits (normal and held) pass. *Rule:* every touch audit runs twice, normal and `STUCK=1`, before a draft is called
    ready; an icon `<canvas>` inside a `<button>` is a button target, not the game canvas.


134. **A rule in prose is not a default** (2 Dec 2026). The "caveman and ponytail always ultra" rule lived in
    CLAUDE.md and the SessionStart echo, but both plugins still fell back to their own defaults (`caveman`, `full`)
    on any host that loads them, and the synced skill files say "full (default)". Both plugins read an env default,
    so `.claude/settings.json` now sets `CAVEMAN_DEFAULT_MODE=ultracave` and `PONYTAIL_DEFAULT_MODE=ultra`. *Rule:*
    when a standing rule maps to a tool's own config switch, set the switch too; never patch synced upstream skill
    files (the daily auto-sync wipes them).

135. **A click shim must not stack on a game's own second-finger handling** (Voxel Wonderland, NEKO ZOOMIES, Paws &
   Chaos, DIY Squishy Studio, Tiny Town Mayhem, 1 Dec 2026). The five account games outside the repo each latched one
   pointer id (stick, camera or press) and went dead after a lost lift; a new finger now takes over the slot, and blur
   or lostpointercapture release it. With a browser-held finger, Squishy and Tiny Town buttons (click handlers) also
   died, so they got the capture-phase click replay. Voxel did not: its button helper already fires on a non-primary
   pointerup, and the replay toggled build mode twice (caught by the held-finger audit). NEKO and Paws buttons are
   pointerdown, so they need nothing. Rule: before adding the replay shim, grep the game for `isPrimary` and `'click'`;
   add it only where buttons rely on click and nothing handles non-primary taps. Audit every fix in all three modes
   (plain, stuck pointerdown, browser-held finger) with `tools/touch-audit/served.js` (`LOST=2`, on a live capture) or `audit.js` (`MODE=held`, on a game folder), live and fix side by
   side, so the before shows the bug and the after shows the cure. In the held mode, CDP touchEnd lists only the
   released fingers, and each new gesture needs fresh finger ids or the browser reads it as a move.
   The host also dropped an inline `<script>` from Tiny Town's `index.html` head when it built the served page (the
   shim never reached players; Squishy's survived). Put such shims in `game.js`, and verify the fix on a fresh
   `tools/live-capture.js` capture after publish, not only on the draft.
136. **Idle prompts must come from no input, not from no reward** (1 Dec 2026, Voxel, NEKO, Paws, Tiny Town). Three
   of five live games showed nothing to a player who stopped touching (Voxel after its tutorial, NEKO only a purr,
   Paws only 10 s after the last fish), and Tiny Town's opening scene ran about 8 s hands-off. Each idle timer must
   reset on touch and fire a worded prompt by 3-4 s; story scenes stay under 5 s or advance on tap. Test an idle
   prompt by watching the element's class changes (a MutationObserver), not with shots 2 s apart: a 1.9 s banner
   falls between them. Container WebGL is software rendered, so its FPS numbers are not phone numbers.
137. **A publish is not live until the served page says so; the host keeps an inline head script** (tap-lock live check,
   2026-12-01). Asked whether the host strips the click shim from `index.html`, the served `srcdoc` of all five fixed
   games was captured (`tools/live-capture.js`) and a held-finger tap was fired on the real astrocade.com page: the shim
   was served and a non-primary tap clicked the button in Blueprint, Cozy, Megalodon, Ambulance and Splash #1. At first
   Splash and Ambulance still served the 29-30 Nov build about 15 minutes after their publish (the published copy was
   still `is_published: false`); 45 minutes later both served the fix. The host collapses whitespace in what it serves
   (`endPtr(null,true)`), so a marker check must ignore whitespace and comments. *Rule:* confirm a fix live by grepping
   the served page and running one held-finger tap there, not by `unpublished_edits`; a game with no DOM `<button>` is
   tested on its tap text. In a local sandboxed-iframe harness, a classic script's `import()` resolves against
   `about:blank` (opaque origin), so module games need `allow-same-origin` there.
138. **A finale's show counts toward the passive gap** (Rub It Away weekly round, 2026-12-01). Cutting auto NEXT to 2.6 s
   (3.4 s after a world) kept every fix-to-next gap near 3-4 s, but the level 60 finale holds the card 2.5 s for its
   fireworks, which made 6.5 s hands-off. The card's countdown now subtracts the hold (minimum 1.3 s), giving 4.4 s.
   A bot that rubs all 72 levels hands-off found it; a 2-minute run would not have reached level 60. *Rule:* measure
   the hands-off gap on every level, finales and world ends included, not on a sample.
139. **A touch audit needs both lost-lift types, and headless timing is not the game's timing** (Dum Biryani, 1 Dec
    2026). Type 1: a finger whose lift never arrived kept the stage's `d.down` set, so every later stir was ignored
    (live build burnt the onions at 0/100). Type 2: with one finger held, every later touch is `isPrimary:false` and
    the browser fires no click, so title buttons, panel close, Cook again and Next dish all went dead on live. Fixes:
    a new pointerdown releases a stuck pointer, `lostpointercapture` releases it too, and a capture-phase shim clicks
    a button for a non-primary touch tap. Two test traps: a scripted stuck pointer must use an id Chrome will not
    reuse (Chrome numbers real touches 2, 3, ... so id 7 collided; 999 did not), and while a CDP finger is held,
    CSS transitions in headless Chrome can lag past a second, so read a panel's state by its class and tap a
    button only once its box is stable.
    *Rule:* every touch audit runs plain, script-stuck and held-finger modes and taps every DOM button by real touch.
140. **Measure input gaps and low-end fps with the right probe** (Martabak Master, 1 Dec 2026). A touch bot that logs
    every pointer event's time found one passive stretch per order: from dropping the box until "Tap to continue"
    took 5.0 to 5.2 s, because the customer's reaction ran 1.4 s and the continue hint waited until 3.2 s into the
    result card. Fixed by shortening the reaction to 1.0 s, letting a tap skip it, and showing the hint at 2.6 s, when
    the button is ready. The gap is now 4.0 to 4.1 s and no gap passes 5 s. At 4x CPU throttle the profile was about
    65% native "(program)" time and under 20% game JS, and a lower DPR barely changed it. The real lever was the
    adaptive-quality watchdog: it ignored the title screen (28 fps there) and stepped down one 0.5 at a time (two
    cache-rebuild hitches). Running it on the title too (after 3 s) and dropping straight to 1x when far too slow
    gave a title mean of 54 fps and a play fpsMin of 51 instead of 28. Bot polling costs fps, so measure fps with a
    no-poll probe, not only the touch bot.
    *Rule:* every hadInput audit lists all gaps over 3 s with their step, and every fps check reports both the
    full-flow run and a no-poll idle probe.

141. **Fill the tall phone, not only the HUD** (Rub It Away tall-phone round, 2026-12-01). The pill fix passed, but
    review found ~150 px and ~170 px dead bands at 360x780 because the canvas stayed 720x1280 letterboxed. Fix:
    the canvas height follows the screen (`VIEW.th = clamp(720*h/w, 1280, 1640)`), the top HUD shifts up by `oy`,
    the bottom HUD and result card shift down by `oy`, the picture frame grows by `oy` each way with the
    background's own edges mirrored into the gap, and hit boxes and pointer mapping carry the same offset. Held
    audit after the change: en/id/ar 12 levels each, longest gap 4.2 s, levels 58-70 longest 4.4 s, 0 errors.
    *Rule:* every 2D game review shot at 360x780 is checked for empty bands above the top bar and below the
    bottom row before anything else; a fixed-aspect canvas is not done until it fills tall screens.
142. **A board's score decides who can climb it** (2 Dec 2026, Soap Carving). The host's leaderboard opens on its
   weekly tab, but Soap sent lifetime total stars, so a new player could never pass a veteran there. The score is now
   stars earned this week (reset Monday, kept in the save), and the rank the call returns is shown in the game. Pair
   the score change with `keep_leaderboard: false` at the next publish, or the old lifetime totals sit on top. Also:
   a retention moment must wait until its widget is on screen (the set cheer is held while a making step hides the
   strip), and touch-audit steps that reboot the page must reset earlier init flags (`__fullRecipe`) and press the
   lost finger again, or a later part plays the wrong recipe or sends stale held touches.
143. **Never present `INFERRED` heuristics as mandatory Astrocade backend gates** (2 Dec 2026, 05:41 WIB). When asked
   what a new game must pass to go viral, we mixed directly verified backend configs (`SEEN`) with inferred design
   heuristics (such as "space new launches 3–5 days", "stage 1 in 12–18 s", "significant play >= 80%", and "14-char
   title"). Checking `bedah.md` §5 confirmed that `80% significant play` was an old analytics observation, not a server
   threshold — the real `SEEN` gate is `{"plays_threshold":200,"min_p50_secs":40}`, and the real `beta` overlap rule is
   `max_plays_for_beta:75` + `beta_same_creator_penalty:0.25`. Larisha set a permanent rule: mandatory Astrocade
   requirements must come exclusively from directly verified backend/runtime evidence (`SEEN`), never assumptions.
   *Rule:* cite only `docs/astrocade-distribution-playbook.md` §0.1 for mandatory Astrocade platform gates, keep owner
   studio rules explicitly distinct from platform gates, and label every assumption `INFERRED` or `UNKNOWN`.
144. **Never present neutral options without naming one #1 recommendation** (2 Dec 2026, 06:21 WIB). When presenting
   3 new-game brainstorm options, we listed pros/cons and asked Larisha to pick without naming our single best
   recommendation. She set a permanent rule: "kamu wajib selalu kasih aku rekomendasi terbaik selama kita ngobrol."
   *Rule:* in every discussion, brainstorm, or decision point, lead with one clear #1 recommendation backed by `SEEN`
   data and concrete reasons, then briefly list alternatives and tradeoffs.

145. **Idle prompts and spotlights must be checked in the real frame and on input idle** (2 Dec 2026, hadInput round 2).
   Get Off My Grass!'s FTUE hole was right at 720x1280 and wrong on a tall 720x1560 frame because targets stayed in
   design space while the overlay used CSS px. Tiny Town's idle hand never appeared because reward events reset the
   timer and another tick cleared it. Two threads edited Mega Dozer and Mutant Lab the same evening.
   *Rule:* audit spotlights in a phone-tall frame at the game's own layout width (`VW=720 VH=1560`); idle prompts reset
   on touch, not reward; run `list_versions` before editing a shared game and build on the newest draft.

146. **A joystick or camera latch dies the same way, and pixels alone can lie** (16-game joystick sweep, 1-2 Dec
   2026). Mega Dozer, Toybox Town, Tiptoe & Hatch and 13 more kept one pointer id per stick or camera and returned
   early while it was set (`if (IN.id !== null) return;`), so one swallowed lift left the control dead. Fix: a new
   finger on the same control takes it over (guard removed, never an `isPrimary` check), plus `blur` and
   `lostpointercapture` release. The held-finger audit then showed click-only buttons dead in 13 of the 16 games
   (shop buy, daily Claim, Pets, Skip, result Free play, a div-as-button chest gift that trapped the Turbo Splash
   player); each got a capture-phase click shim in the game's own main code, skipping buttons that already act on
   pointerdown. Pixel-change scores missed dead sticks wherever the original routed the finger to the camera, the
   hero hit a wall, or the scene scrolls; a mid-drag state readout or knob position decided those. One harness run
   tapped during loading and measured the title screen. *Rule:* `tools/touch-audit/joystick-audit.js` per control
   (plain, stuck, held) plus a held-finger flow over every reachable button with the click log; check every sheet
   reached play; use a state readout where pixels are ambiguous; a test-only hook in a test copy may end a round,
   never in saved code.
147. **A requested feature already existed, and one ask conflicted with a standing rule** (Draw It Alive leaderboard,
    1 Dec 2026). The round asked for a weekly leaderboard, a share button at the reveal with a before/after card, and
    the picture count in the description. Checked first: the share button already nods at every reveal (and a pill
    asks on each chapter finale); the description already said "50 pictures"; a game-side weekly reset is not
    possible (one platform board, no reset API). Built only the missing part: a leaderboard of total stars (best per
    picture, at most 150, only grows, posted after each win and once when a returning save loads, never 0). The image
    card was left out because CLAUDE.md allows a custom share image only when the owner asks; reported instead of
    built. Also: the coordinator worried that the host strips inline head scripts; the tap shims live in `game.js`,
    and a held-finger probe on the captured served pages (Toy City, Meteor Gems, Block Smash) clicked buttons.
    *Rule:* before building an asked feature, check whether the game already has it, and check each ask against
    CLAUDE.md; build the gap, report the rest in one line.
148. **Probe every DOM button under a held finger, by listener type, on the served page** (1-2 Dec 2026, account
    sweep). The first tap-lock scan read game code for `isPrimary` gates and missed buttons that act only on `click`:
    with a browser-held finger every new touch is non-primary and fires no click. A held-finger probe on the live served
    pages of 60 public games found 31 with such buttons. Classifying each button's own listeners (click only, down
    only, both) told them apart: down-only buttons are fine, click-only ones need the capture-phase click replay, and
    "both" needs the code read first (Snip It already replays non-primary taps, so a shim would double-fire; Bicep
    Clash routes every tap through a delegated document click, so its replay clicks whatever was touched).
    `DOMDebugger.getEventListeners` returns nothing from an isolated world; call it with objects from the frame's
    default context. Giant Snowball also hid the steering lock (`!e.isPrimary` ignored a new finger while a lost one
    held the slot). `tools/live-play.js` plays a patched capture by touch in plain, stuck and held modes and counts
    clicks per button tap (0 = dead, 2+ = double fire).
    *Rule:* a touch audit checks every visible DOM button under a held finger on the served page; fix by listener type.

149. **A host `run()` that never resolves, and a tutorial that ends on a 2-minute idle belt** (Reel & Hatch Wave 1,
    2 Dec 2026). The war-room audit's ten findings were all real in the live build. The worst two were invisible in
    play: the entry called `window.run()` itself after boot, which overwrote the host's pending resolver (so the host's
    own `run("play")` promise never settled), and `hap()` called `lib.haptics.play` bare (`lib is not defined` showed up
    in the first local touch audit). The retention killer was data: the tutorial ended at speed 20 and the next sea
    needed 250 on a 1-per-step belt, so a new player stood still on the treadmill for about 2 minutes with no input.
    Fix: resolvers are an array and the entry stores `run` instead of calling it; eggs brought home add 8 belt steps of
    speed, a tap on the belt is an extra step (one per 0.4 s), and seas 2 and 3 need 150 and 600. The touch audit for a
    3D walk-around game had to steer by the game's own nav route (`NAV.route`), not straight at the goal, or the bot
    walks into the back of a stall; the treadmill is mounted from a shop row (`Run!`), not the action button.
    *Rule:* in a game with a host entry, grep for the entry calling its own exported `run()`; in a progression game,
    compute the seconds from the end of the tutorial to the next gate at the starting rate before shipping.

150. **A pill that pulses past the screen edge, and a second CSS rule nobody grepped** (Reel & Hatch Wave 1 review,
    2 Dec 2026). The coordinator's 2x review found five HUD faults the overlap test passed: the live Golden Spot chip
    used the daily tile's glow keyframe, which also scales to 1.06, so a 218 px chip grew 6 px past its 8 px margin;
    the luck boost badge sat at `top:-8px` across the Lucky pill's border; the treadmill sign was text on a
    transparent canvas, grey on sand at an angle; and the treadmill plate stayed one cramped row after its text got a
    `<br>`, because a second, later `#plate` rule (multi-line, so a one-line grep missed it) made it `display:flex`
    row. Fix: a separate glow keyframe with no scale, the badge seated inside the pill, a navy backing on the sign,
    the plate text wrapped in one `<span>`, and Golden Spot plus the festival badge sharing one row (a live spot owns
    it, else they take turns every 5 s), which cut the left stack to 185 of 780 px. The audit now asserts one left
    edge, the badge inside its pill and never both chips at once, and logs every control's rect for the 2x crops.
    *Rule:* before reasoning about an element's layout, read its computed style in the browser (all matching rules),
    not a grep of one rule; and never put a `scale` in a keyframe shared by an edge-aligned HUD item.

151. **Fixed 405x720 stages letterbox on tall phones; widen the stage, not the HUD** (full-height pass, 2 Dec 2026).
    Blueprint, Megalodon and Splash #1 scaled a fixed 405x720 DOM stage by min(w/405, h/720), leaving ~70 px bands
    top and bottom at 360x780; Cozy and Ambulance already filled. Fix in one pattern: stage height
    `clamp(405*h/w, 720, 900)`, backbuffer height follows, wrap `camera.updateProjectionMatrix` so the design fov
    is kept and the real vertical fov grows (same width framing), projection uses the stage height, full-screen
    layers `height:100%`, mid-screen layers `margin-top: var(--dy)`, hard-coded hit rects shift by dy. A test bot's
    held finger parked on a corner can land on a control once bottom rows move to the edge: park it off controls.
    *Rule:* the dead-band scan (flat rows at the top and bottom of a 720x1560 shot) runs on every game review.

152. **A HUD button that opens a panel on pointerup gets its own click on the panel backdrop** (Reel & Hatch Wave 2,
    2 Dec 2026). The festival badge opened its goals panel on `pointerup` (so a held second finger still works), then
    the browser's synthetic click landed on the new panel's backdrop and closed it again: plain and held runs passed,
    the stuck-pointer run failed. `pMis` already had the guard (a capture click listener on its panel that swallows a
    backdrop click within 500 ms of the opening touch); the new badge needed the same. The Wave 2 audit also showed
    that random Golden Run and aura cards can cover the controls at any moment, so audit steps wait for `#cut` and
    retry the tap once instead of failing on timing.
    *Rule:* every element that opens a panel on `pointerup` also guards that panel's backdrop click; run new
    panel-opening controls in all three touch modes (plain, stuck, held) before calling them done.
153. **Find no-input windows from the phase timeline, and stack every sheet above the result card** (Dum Biryani,
    2 Dec 2026). A bot that taps all the time measures no gaps, so the windows with nothing to do were read from the
    logged phase timeline instead. Dum Biryani had no gap over 5 s; the longest waits were the tasting plus the result
    transition (about 3.8 s) and the lid reveal (about 2.9 s). A tap during the reveal or the tasting now plays it
    2.5x faster (with a swoosh and a fire pulse), so no moment makes the player wait and nothing new is mandatory.
    The rank pill on the result card became a button that opens the leaderboard, but the leaderboard sheet first
    opened behind the card: `#panel` sat before `#result` in the DOM and neither had a z-index. The touch audit's
    "panel closes" step caught it from the screenshot. Fixed with `#veil,#panel{z-index:1}` and the wipe and loader
    raised to 2.
    *Rule:* a panel that can open from any screen has an explicit z-index above every screen layer, and the touch
    audit opens and closes it from each of those screens.

154. **Measure passive time with a player who taps nothing** (Fix It Doodle: Pet Rescue, 2 Dec 2026). An input-pacing
    check that takes every tap offered looks fine (3.3 s at most between inputs, a tap always offered within 2.4 s),
    but a player who only draws sat through 33.9 s at a chapter's end: win, gift box, and a wall that played its five
    pictures one at a time before going on. Final (strict) fix: the gift box and its sticker wait for a tap (pulsing
    "Tap!" label and a pointing hand, no auto-advance), the wall unlocks Next after 2.5 s and waits for it, and the
    daily gift banner is 1.8 s. Longest stretch with nothing to do is now 4.7 s (was 33.9 s); a tap is always offered
    within 2.5 s. `input-gaps.js` prints both views.
    *Rule:* report input pacing for both a tapping and a non-tapping player; any screen that plays on by itself for
    more than 5 s either offers a tap that moves on at once or is cut.

155. **A permanent effect on every drawn line reads as a defect on every animal** (Fix It Doodle: Pet Rescue, 2 Dec
    2026). The owner tested the remix on her phone and called every animal defective. The 2x audit of all 60 pictures
    found two root causes shared by every picture, not 60 separate art bugs: each drawn part kept a pink blur halo
    after the win, and while drawing (most of play time) a 55% beige film greyed every animal and turned its white
    outline muddy. The halo now fades out 0.8 s after the win and the film is a light 24% haze, so friends keep their
    colours and crisp outlines. Eight pictures also had layering faults (puppy under the flagpole, chicks stacked into
    one chain, a sub over the octopus's face, see-through carousel horses, a festival pile, ghost rails, a cat floating
    off its post, a grey beam) and were fixed one by one. Separately, touch-check now fails on any HUD label touching
    another drawn control (it caught nothing new), and its tap marker is a hollow ring, because the old red dot was
    read in review as a notification dot clipping "My Town".
    *Rule:* in an art audit, look first at the state the player sees longest (the drawing state, not the win frame)
    and for effects that every picture shares; fix those once before touching single pictures.

156. **A sheet's close button must clear the first row, and an automatic overlap check must skip what is covered** (Dum Biryani,
    2 Dec 2026). The zero-defect review found the 54 px close button on every sheet reaching 5 px into the first row
    (the Settings language button, the Kitchen coin bar), long sheets cutting their last row in half at the scroll
    edge, and the player's own leaderboard row reading "You · You". Fixed with a 48 px button, a 20 px header gap and
    title padding, a sticky fade at the sheet's bottom edge, and "You" shown once. A DOM overlap lint flagged dozens of
    false hits until it ignored elements that are not topmost at their own centre (things under an open sheet).
    *Rule:* every screen of a touch audit also runs the clip and overlap lint on topmost elements only, and every
    sheet is checked with its close button against the first row at 2x.

157. **A full-flow audit that passes can still hide defects only a 2x crop shows (2 Dec 2026, Martabak and Ice Cream).**
    Both games had passed their real-touch audits and were live. 2x crops of every control then found three small
    defects: Martabak's lock icon touched the "Pani Puri" name on the locked dish chip, Martabak's language chips put
    "Indonesia" about 2 px from its border and 5 px from the screen edges, and Ice Cream's "Language" caption nearly
    touched "My cups" (and had shrunk below its neighbours). Fixed with the lock on the dish icon's corner, two rows
    of roomy language chips on tall phones (one row of chips sized to their names on short ones), and one shared
    caption size with side room for any caption wider than its button. A held-finger tour that started the game
    early showed "album not opened" on the old build as well, so it was a test-sequence artefact, not a regression.
    *Rule:* the zero-defect check crops every chip strip and caption row at 2x in at least en, id and ar, and a
    failure in one audit mode is re-run on the previous build before it is called a regression.
158. **An optional hint that waits for its tap must not dim the screen** (Ice Chip Rescue, 2 Dec 2026). The zero-defect
    audit of all 50 friends at 360x780 found that the "See your village!" hint, which stays up until the player opens
    Friends, laid a 30% dark film over every frozen friend and every result from the sixth friend on: the same grey-film
    fault as Fix It Doodle, from a different cause. It is now a pulsing ring with a soft glow and no dim; only the short
    in-village step that one tap ends keeps the dim. The same audit found seven smaller faults shared across friends or screens:
    the friend was cut by a straight line through the cocoa's marshmallows (now cut on the cocoa's near curve, behind the
    front marshmallows), Soap Carving's water rings and bubbles floated over the mug's face, the favourite item
    carried a pink dot that read as a notification badge (now a small heart), an empty step ring drew as a lone green
    dot (now a light track with the green arc on top), a dress tray of three or four items left an empty band (now
    sized to its items), the village snowfall crossed the page title and the arrows' words, and the chisel note sat
    over the ice block. One leftover was not visual at all: the "Add gems" task came from Soap Carving and could never
    be finished, because the ice game has no gems; it is gone, and an old save's gem task is replaced by the next one.
    *Rule:* any overlay that stays up until the player acts (a hint, a badge, a spotlight) is checked in the screenshots
    of the later screens it stays over; if it dims, it may only last one tap.

159. **A help that hides after the first levels reads as a missing guide** (Draw It Alive and Fix It Doodle, 2 Dec
    2026). Both games drew the dashed outline only on the easy levels, after a miss, or on a chapter's first picture,
    so most pictures showed just a start dot and the owner asked for "a guideline on every picture". The same review
    found the chapter wall locked its Next button until each picture had played one by one, which she read as a wait.
    *What worked:* render every picture's waiting frame on contact sheets (all 110) before judging the guide; show
    the outline always with a dark under-stroke; play every wall card at once but repaint only 1.25-1.5 cards per
    frame (round robin) and draw them unscaled, which kept the wall's work under 8 ms at 4x CPU slowdown.
    *Rule:* any player help (outline, hint, arrow) is on by default on every level; a gate the player cannot skip
    (lock, forced wait, one-by-one replay) needs the owner's explicit wish, otherwise it is removed.

160. **A lost lift can come back with the same pointer id, so a down with the held id is a new touch** (Ice Chip Rescue,
    2 Dec 2026). Larisha could chip and rub but tap nothing in the Dress step on her Android phone. The take-over fix of
    1 Dec still ignored a pointerdown whose id equalled the held finger's (`if (e.pointerId === penId) return`); after a
    lost lift Android hands the next finger that same id, so every tap was dropped while drags kept working on the old
    stroke. The audit missed it because the held and stuck modes always used a different id for later touches. Fix: any
    pointerdown while a finger is held ends the old one and starts the new one. New audit mode `reuse` (playtest.js and
    touch-tour.js): no lift ever reaches the game and every finger has the same id; the old code stalls in Warm, the new
    passes the whole loop and all 13 button steps. Rule: the touch audit runs plain, stuck, held AND reuse. Soap Carving
    has the same early return; Crazy Hair Salon ignores every touch while one is held.

161. **A new cover reaches players only through a publish, and only if it is set before that publish** (GIF covers,
    2 Dec 2026). Ten games still had the owner's animated GIF covers; Astrocade made still covers for all ten. The
    public `thumbnailUrl` stayed the old GIF 10+ minutes after `set_thumbnail`, despite the tool text, so four games
    with clean drafts got a thumbnail-only publish. Ice Cream Roll Art's cover was set 31 s after the coordinator
    published its reviewed draft, so it missed that publish. *Rule:* before publishing a game whose cover is being
    changed, check `list_versions` that the "Thumbnail" version sits under the version being published; never
    thumbnail-only publish a draft that also carries another thread's unreviewed code.
    Report: `production/market/2026-12-02T1145-gif-thumbnails/`.

162. **A disabled button still reads as a button; live 3D icons crop at 44 px; `<br>` does nothing in a flex box**
    (Reel & Hatch Wave 2, 2 Dec 2026). Review found three defects the touch audit passed: unfinished festival goals
    showed a grey CLAIM that did nothing, the "Hatch a Lantern creature" goal used a live creature render that came
    out as a cropped smear with a stray lantern bulb, and the held-item plate ran "Aurora Glass Egg - Big" across two
    ragged lines. In French the festival badge title also wrapped and left its star alone on a line. Fixes: a goal
    that is not ready shows a plain progress chip (0/1) and turns into a DONE chip after claiming, so CLAIM is the
    only button; the goal uses a drawn lantern in the HUD icon style; the plate shows name and size as two lines
    inside a `<span>` (the plate is a flex box, where a bare `<br>` between flex items is ignored) and shrinks its
    font until it fits; the badge title is one nowrap line that shrinks to fit. The audit now checks each of these.
    *Rule:* only an action the player can take right now is drawn as a button; small icons are drawn, not cropped
    from 3D renders; every new label is checked in a long language (fr) and RTL (ar) as well as en.

163. **A line that wraps in another language needs its break placed, not just room** (Reel & Hatch Wave 4, 2 Dec
    2026). The Tide Frenzy line "x2 Luck + x2 Speed" fit on one line in English, but in Spanish and French the card
    wrapped it as "... x2" / "Velocidad", leaving a number cut from its word; the fit check passed because nothing
    was clipped. Fix: non-breaking spaces inside "x2 Suerte + x2 Velocidad" in every translation, so a long language
    breaks once, after the title. Built from current data without waiting for the 3-4 Dec reads (the owner said not
    to wait); Reel & Hatch input has no same-pointer-id early return, so lesson 160's reuse bug does not apply there.
    *Rule:* every new player string is screenshotted in its longest language (es or fr) and checked for a number or
    unit left alone on a line, not only for clipping.
164. **When lifts are lost for good, anything that acts on the lift dies: buttons, world taps and held controls**
    (lost-lift sweep over every list_my_games game, 2 Dec 2026). Fixing the press path was not enough: DOM buttons acting
    on click, pointerup-only tap helpers, world taps (pounce, honk, throw, place) and hold buttons that let go only on
    their own pointerup all stayed dead or stuck. Fixes: the shared shim `tools/shims/lost-lift-tap.js` as the first
    script (fires el.click() after 450 ms without a lift or at the next press, then drops the late real click for 10 s;
    1.5 s was too short and a resting finger fired twice); world taps fire once on the lift, after 450 ms still, or at
    the next press; holds also release on the next press. Audit notes: `live-play.js` MODE=reuse must install its
    interceptor at document start (installed after load, the shim saw two downs per touch), must serve
    `charset=utf-8` (else every non-Latin label looks garbled), and its click counter reads press-acting buttons as
    dead, so judge those from the shots. Run SwiftShader audits at most 2 at a time; under load a lift can arrive
    seconds late and fake double fires. Zero-defect review of the sheets also caught old defects in the same drafts
    (dead bands, icon-only buttons, a camera inside the cat, a hint stuck in the old language, Arabic "!" at the wrong
    end under RTL); fix them in the same publish.

165. **Audit the whole account from the public profile, not game by game** (SEEN compliance audit, 2 Dec 2026).
    `GET /v3/games?view=profile&username=Larisha` carries `capabilities`, `thumbnailUrl`, `animatedThumbnailUrl`,
    `hasLeaderboard` and `playContextCdnUrl`; one fetch per game of that gzip gives the live code to grep. 65 games
    audited in about a minute (`production/market/2026-12-02T1400-seen-compliance-audit/`). Grep `share` with
    wrappers in mind (`hostLib?.share?.(`, `window.lib?.share?.(`, a local `share(` alias): a narrow regex reported
    four false misses. A title saved through `save_draft` on a published game does NOT go live at once, whatever the
    tool text says: `list_my_games` and the profile kept the old title (`unpublished_edits: true`) until the
    coordinator published; live 2 Dec 14:26 UTC. A rename is a normal draft plus publish.

166. **`three.module.min.js` pulls the unminified core, and slow phones cut the wrong thing first** (Dum Biryani,
    2026-12-02). The owner analytics page showed Dum as the only cooking game missing two platform benchmarks
    (TTFI 5.7 s against under 5 s, FPS Moderate). Root causes: Dum imported cdnjs `three.module.min.js`, which
    imports `three.core.js` (205 kB gzip unminified), because it lacked the import-map remap the newer games
    carry; and its adaptive quality spent three 1.2 s slow windows lowering particles before it touched
    resolution, though fill rate is what slows a phone GPU. Fix: the import map plus modulepreload, resolution
    first, phones start at 648p and climb on the title, lean shadows while a switch-off waits. Measured on the
    4x-throttled profile: 122 kB less, loader 0.9 s sooner to 50%. *Rule:* every Three game that imports the
    cdnjs module build carries the `three.core.js` → `three.core.min.js` import map (grep the served srcdoc's
    request waterfall, `WF=1 node tools/live-load.js`, for `three.core.js`); an adaptive-quality ladder drops
    resolution before effects. The touch audit also found that the reveal speed-up tap could land on the
    result card's Rank pill as the card appears and open the leaderboard; result-card buttons now ignore taps for
    450 ms after the card shows. Audit runs in parallel on 4 cores starved the 2-second masala prompts and
    stalled every mode on both old and new builds: run SwiftShader touch audits one at a time.

167. **A rename checks the cover the same round; word-for-word means spaces and symbols too (2 Dec 2026).** Mega
    Dozer ("Crush & Mine" to "Crush & Dig") and Candy Cave Vacuum ("Candy Mine" to "Candy Cave") were renamed and
    published with covers still showing the old words; the owner caught it ("judul di thumbnail juga harus sama").
    Fix: an edit-only `generate_thumbnail` that keeps the art and swaps the words, reviewed full size and at card
    size, `set_thumbnail`, then a publish. Review then rejected "CandyCave" (no space) and "Splash Master 2" (no
    "#"): spell out spacing and symbols in the instruction and check them letter by letter. Rule in `CLAUDE.md`
    ("The title on a cover matches the game's title"). Report:
    `production/market/2026-12-02T1545-cover-title-check/report.md`.

168. **An icon-only close button and a game missing the lost-lift shim; strict reuse audit (Dum Biryani, 2 Dec
    2026).** Review found the Kitchen panel's close button was an X with no text (the "text on every control"
    rule). Fix: a localized "Close" label under the round button in all 8 languages, measured on every panel (the
    widest, French, kept 8 px from the sheet edge only after the button moved from right 6 px to 10 px; the title
    gap grew to 28 px so the label never touches the first row). Dum was also on the sweep's "click-only" list:
    its DOM buttons fired on click, which never comes after a lost lift. It now carries the shared
    `tools/shims/lost-lift-tap.js` as its first script. The audit bot's `REUSE=1` mode now also swallows trusted
    touchend and click (not only pointerup), matching what the Android app does; plain, stuck, held and strict
    reuse all passed 12/12. *Rule:* measure a new label after the panel's open animation ends (1.5 s), or the
    scale transform reports false overlaps and false tap misses.

169. **A result card that waits for a tap is a stopping point; a Skip pill placed in game space drifts on tall
    phones (Martabak Master, 2 Dec 2026).** Owner analytics put Martabak's median session at 77 s, under the
    90 s significant-play threshold (`sig_threshold` 90 s, `[SEEN: backend-seen-live.md]`). A touch bot that
    cooks perfectly needs about 40 s per customer, about 123 s for night 1's three, so the median player leaves
    inside night 1, around the first result card `[INFERRED]` (the exact drop point is `[UNKNOWN]`: the funnel
    logs go to `lib.log`, which we cannot read). The card waited for "Tap to continue" with no time limit. Fix
    `[DESIGN CHOICE]`: after 6 s (`resultAutoNext` in the game's settings, 0 turns it off) the next customer steps
    up on their own, and a timer bar under the prompt empties to show it; a tap still skips at once. The same
    run found the first-order tutorial's Skip pill drawn at y 20 in game space, which on a 360x780 phone lands
    140 px down, under the "Night 1 open for business" banner; it now sits at `20 - OY`, in the top bar like
    the other pills. *Rule:* anything meant to sit in the top bar is placed relative to the screen top
    (`-OY`), never at a fixed game-space y; and every between-rounds card in a short-session game advances on
    its own.
    Review then caught the pan lid of the "Lid on... cooking!" beat flying in from above the screen and across
    the Night pill for a moment; a momentary overlap counts as a defect too. A first fix kept it below the top
    bar but it still crossed the order card's text, so the lid now slides in from the right and out to the left
    at pan height, fading at both ends. *Rule:* check animation paths against the HUD and every text card, not
    only resting positions; a sideways path at the object's own height is the simplest clear route.

170. **Read the play-duration chart against its benchmark before changing session length (cooking games, 2 Dec
    2026).** The owner analytics page draws each game's play-duration buckets with the platform benchmark as a
    dotted curve `[SEEN]`. Ice Cream (median 1:43) follows the curve within 3 points in every bucket, and a touch
    bot found no screen in its loop that waits for the player, so it got no change. Martabak (median 1:18) sits
    8 points over the curve at 1-2 min and 10 under at 5-10 min; night 1 takes ~2 min and its summary waited for
    a tap. Fix `[DESIGN CHOICE]`: the summary opens the next night after 10 s with no touch (`nightAutoNext`),
    with a timer bar under Next Night; any touch restarts the wait, so the shop, gifts, missions and album stay
    reachable. *Rule:* find the bucket that is out of line with the benchmark and the screen where the game
    waits at that time, then change only that screen.

171. **A panel sized for live data must also fit its empty state (Martabak Master, 2 Dec 2026).** The night
    summary's Top Chefs panel was a fixed 452 px box built for 10 leaderboard rows; with no rows yet (loading,
    or a new player) it showed one line in a big empty band, and the coordinator's review flagged it. Fix: the
    panel sizes to its rows, the empty or loading state shows the player's own row (rank when known, lifetime
    points) plus the hint, and the card and buttons stay centred around it. On 360x640 the Settings label under
    the gear touched the stall sign (label bottom 106, sign top 92); short screens now tuck the gear and label
    up so the label ends at 84, 8 px clear. *Rule:* every list or panel is shot in its empty, loading and full
    states at 360x780 and 360x640 before review, and every HUD label is checked against the world art below it
    on the shortest screen.
172. **Parallel headless audits fail on timing, and a new game must check `list_my_games` before `create_game`
    (Kitty Winter Skate, 2 Dec 2026).** *Broke:* seven touch audits started at once on one container failed on
    timing (a GRIND hold, a sound tap read late, a language tap counted twice); the same code passed all seven run
    one after another. A Fresh-Eyes Bug Hunter found 8 real bugs that a full 4-mode audit had passed: GRIND's own
    press cleared its hold, the final save was dropped on destroy, the Frost Vault paid twice a day, a clock set
    back farmed bounties, timers ran under open menus, a long press fired twice, a stale stick ghosted, and a late
    cloud save lost the session's coins. The new game again imported cdnjs `three.module.min.js` without the
    `three.core.js` -> `three.core.min.js` remap (lesson 166): 574 kB transfer became 290 kB, three-ready on slow
    4G 3.1 s -> 1.6 s. A boot-time `setGear` rebuilt the whole rig for unchanged gear (~0.5 s throttled). A scroll
    list showed a sliver of a cut card at its bottom edge. Before uploading, `list_my_games` showed a private game
    of the same name made by wish the same hour; the build went to a new game instead of over it. *Worked:*
    regression tests watched failing on the old code first (4 fail -> 24/24); the RTL audit caught the stick zone
    moving to the right side. *Rule:* run headless touch audits one at a time (or one per core) and treat a
    failure that only appears in parallel as timing, re-run it alone before fixing code; start every new Three game
    from an index.html that already has the core remap; skip rebuilding a rig when the gear did not change; a
    scroll list gets a bottom fade so a partly visible row reads as "more"; call `list_my_games` before
    `create_game` and never save over a wish-made game without the owner.
173. **A reload check finds what a single-session audit cannot, and raw CDP touches break the held harness
    (Kitty Winter Skate full playtest, 2 Dec 2026).** Asked whether the full playtest audit had been run, the touch
    steps grew from 30 to 49 checks: every quest's Go, buying a hat and a jacket, the weekly score reaching
    `lib.addPlayerScoreToLeaderboard`, and a save -> reload -> restore pass. The reload found a real defect: the
    Rank pill showed "Go" instead of the week's rank until a new combo banked; it now reads the rank on load. In held
    mode, the step's own two-finger `Input.dispatchTouchEvent` calls (and the reload) dropped the harness's held
    finger, after which no touch event reached the page at all; pressing the held finger again (`A.lostLift`) after
    them made held real again. *Rule:* every touch audit ends with a reload pass (coins, gear, streak, tutorial,
    rank pill, one tap after reload); a held-mode failure where the page logs no pointer events is the harness, not
    the game, and is proved by logging events before changing game code.

174. **Review at 360 wide even when the app frame is 720, and the shim double-fires on redrawn buttons (tap-reuse
    sweep wave 2, 2 Dec 2026).** Ten click-only games got the lost-lift shim and passed the four-mode audit, yet the
    coordinator rejected all five "clean" ones on the 360-wide frames: titles cut, pills over scores, button rows
    overflowing. The real host frame is a 720x1280 iframe scaled down (bedah.md §1), but the 360 check is the owner's
    rule; a `--fit720 = innerWidth/720` zoom on the UI layers fixed them all with no change at 720. Two more root
    causes: tooltip and ring positioning added up element offsets but missed the CSS translate used to push the HUD
    to tall-phone edges (Snow tip over Retry), and a press held over 450 ms on a button whose click redraws it gives
    the shim's click plus a late real click on the new element (Turbo shop; fixed with a game-side `oncePerPress`).
    A label class we added (`.fs-lbl`) collided with the game's own class name. *Rule:* check every sheet at 360x780
    before sending it; when HUD elements move by transform, position overlays from `getBoundingClientRect`, not
    offset sums; guard buy-and-redraw buttons with one action per press; prefix any class we add to a game.

175. **A red-team pass finds what a passing audit cannot: run-together numbers, per-frame layout reads and a load hook
    the tool never sees (Kitty Winter Skate red team, 2 Dec 2026).** *Found:* a combo badge built as `x1  90` collapses
    to "x190" in HTML; `updateGoal` reads `clientWidth/clientHeight` and writes `style.left/top` every frame and `fmt`
    calls `toLocaleString` per frame (top game-side self-times at 4x CPU); the game never calls `__load.done()`, so
    `tools/load-time.js` cannot report its first frame; three blocking font stylesheets load for every language.
    *Worked:* checking launch order against `[SEEN]` gates (plays-based hold, `beta_same_creator_penalty:0.25`,
    seasonal row timing `[UNKNOWN]`). *Rule:* never join two numbers with spaces in one text node (use separate
    elements or a visible separator); cache viewport size on resize and write HUD text only on change; every Three
    game calls `__load.done()` after its first drawn frame; load only the active language's font, non-blocking.

176. **Make load measurable before optimising it (Kitty Winter Skate P0 round, 2 Dec 2026).** *Broke:* the game never
    called `__load.done()`, so `tools/load-time.js` timed out and the only number was an emulator 4.1 s with no breakdown.
    *Worked:* a stub `window.__load` in index.html plus `done()` after the first `render()`; then the timeline split
    cleanly: three-ready 0.38 s on 4G, first picture 2.39 s (4x CPU, SwiftShader), of which world build is ~0.3 s JS
    and the rest is compiling 34 shader programs in software GL. Plain `THREE.Points` draw square flakes; give them a
    round texture. *Rule:* every game calls `__load.done()` after its first drawn frame; report load as three-ready /
    first picture with the CPU and GL profile named; count `renderer.info.programs` when the first frame is slow.
177. **Fire messages in a burst and look at the screen mid-beat (Kitty Winter Skate notification red team, 2 Dec
    2026).** *Broke:* a 3-slot toast queue let the 4th message overwrite the biggest one (Quest clear and its Share
    never showed), the rest arrived 9.5–14 s late, and the cinematic letterbox sat above the HUD and cut Jump/Grind in
    half. A 49-check touch audit passed through all of it because it fires one event at a time and never shoots
    during a beat. The fix's own re-test then found a centred toast only 180 px wide (`left:50%` + `translateX(-50%)`
    shrinks to half the parent), which turned a merged message into a 9-line block. *Worked:* priority + merge (one
    line per part, each part on its own timer) instead of a queue; HUD above the letterbox; `width:max-content` on
    centred overlays. *Rule:* every game's QA fires a scripted burst (quest + bounty + record + pickup in one frame)
    and screenshots it mid-beat at 360x780 and 360x640 in an RTL and a tall-script language; a centred absolute
    overlay gets `width:max-content` + `max-width`.
178. **A fresh-eyes code read finds state bugs a passing touch audit never reaches (Dish Stack Frenzy M3, 2 Dec 2026).**
    *Found:* the first load was built before the save was read, so returning players got the tutorial rack and level-1
    trips; a timed 2x bonus kept paying after its timer ended because the cached modifiers were only rebuilt on
    purchases; Fever music and tint stayed on when a new load replaced a fevered one; the vault unlock counted clears per
    session instead of lifetime; rush waves always fell back to one fixed split because the solvability check used
    trips minus one; a second 16 h vault claim on the same day grew the streak; a reuse-mode audit caught the Fever
    meter firing only on click. *Worked:* a bug-hunter subagent with a 20,000-load random simulation of the pure logic
    found no stuck loads, then each bug got a regression check watched failing on an unfixed copy before the fix.
    *Rule:* rebuild a load that nothing has touched when a late save arrives; recompute cached modifiers when any
    timed effect ends; end every effect of a state (audio, CSS class) wherever that state object is replaced; gameplay
    buttons in the HUD act on pointerdown, like the action buttons.
179. **A test script's own strings and shortcuts look like game bugs (Kitty Winter Skate review, 2 Dec 2026).**
    *Broke:* the coordinator flagged English toasts in a Bengali shot and a Coins pill stuck at 0, both made by the
    burst script (English literals, a toast call that skipped the coin award). Real defects found in the same round:
    hard letterbox bars still crossed the corner buttons, and `overflow:hidden` + `line-height:1` cut the Indic
    i-vowel sign (ि) on every HUD label in hi and bn. *Worked:* drive tests through the game's own `T()` and real
    award paths; a vignette instead of bars; room above clipped labels. *Rule:* test scripts never type player-facing
    text and never call a display helper in place of the real game path; every clipped label is checked in hi and bn,
    whose vowel signs rise above the em box.

180. **A width-bound camera leaves dead bands; an inline span hides overflow from probes (Dish Stack Frenzy review
    round 2, 2 Dec 2026).** *Broke:* the coordinator saw a 15 % empty floor band on a tall phone, jagged edges (MSAA
    off below "high" quality, DPR capped at 1.2) and a HUD of 9 pills; my overflow probe had passed a clipped Spanish
    label because an inline span reports 0 width, and Hindi/Bengali vowel signs were cut by `line-height:1`.
    *Worked:* fit the camera's width to what the player uses (dishes, doors), not the outermost frame, then tilt until
    the height fills; a stat row plus one row of labelled tiles; per-control 2x crops per language, read at 2x.
    *Rule:* labels the probe or `fit()` must measure are block elements; every clipped-text check zooms the hi and bn
    crops; antialias stays on for every quality level.


181. **Fill height without cropping what the player reads (Dish Stack Frenzy review round 3, 2 Dec 2026).**
    *Broke:* to kill the floor band in round 2 I let the camera crop the outer cabinets; review rejected it (cut
    Plates and Mugs), the step 2 ring ran off screen over a label, and hiding the action bar with no stack brought the
    band back in Fever. *Worked:* fit the camera to keep every gameplay object whole with an edge margin, then spend
    the leftover height above the scene on wall decor instead of cropping; keep fixed bars visible and dim them when
    idle; cap a spotlight ring by its distance to every screen edge. *Rule:* never trade a cut gameplay object for a
    filled screen; check every bottom bar in each game state (Fever, empty stack, tutorial), not only the default.
182. **Rebuilt buttons fire twice and shared class names move HUD pills (Sunset Carnival M1-M4, 3 Dec 2026).**
    *Broke:* a shop button that redraws its list on the touch lift bought twice, because Chrome sends the trailing
    click to the new button under the finger (per-element dedupe never sees it); the photo Drone toggle and the
    Ferris Exit failed the same way. The goal pill's "pop" animation class collided with the floating world-pop
    `.pop{position:absolute}` rule and slid the goal pill over the Menu button. A decor drag that set the piece to
    the ground point under the finger ran away because the camera follows the piece. A paint guidance point was
    set by hand in empty air, so the aim and chevron pointed at nothing. *Worked:* the full real-touch audit
    (60 checks, four finger modes, en + hi) found every one; a module-wide "a click within 450 ms of a fired
    touch lift is dropped" rule in `onTap`; drag by ground delta; guidance points snapped to the nearest real
    vertex of each target mesh. *Rule:* one touch is one action across all buttons, not per element; animation
    classes get unique names; drags that move the camera are relative; every guidance point is derived from the
    mesh it points at.
183. **Sunset Carnival draw-call gate and code-read bugs (3 Dec 2026).** *Broke:* draw calls 68 against a plan budget of
    55 were first written down as a "documented deviation"; the coordinator ruled a measured budget miss a gate fail.
    A read-only bug hunt then found seven bugs the 60-check touch audit could not see: one failed save read disabled
    saving for the whole session, a speedrun's paint overwrote the saved park, quitting a run left tool loops on, a
    lost stick finger with a different pointer id kept walking, a line-end comment swallowed an assignment, and the
    vault dots ignored a broken streak. *Worked:* a per-vertex roughness/metalness/tint "kit" material (one draw per
    multi-material instanced prop), hiding idle pools and empty batches, `forceSinglePass` on additive double-sided
    beams: 68 -> 46-54 with no feature cut; measuring per-object draws (`onBeforeRender` per camera) instead of
    guessing. *Rule:* a plan budget is a gate, never a note; run a code-reading bug hunt alongside the touch audit,
    and test lost lifts with a different pointer id in another screen zone, not only the same id.
184. **A toast fired inside a menu hides behind it; trigger every message from every state (Dish Stack Frenzy red team, 3 Dec 2026).**
    *Broke:* the toast had z-index 24 and menus 30, so "Need 80 coins" and "Steady Hands Lv.2!" fired from the Upgrades
    and Sets menus showed as a dimmed strip cut off by the panel edge: the answer to a tap was lost and the text was
    cut. Three earlier review rounds missed it because they shot toasts only over open play. Also `hemiFever` was
    declared but never wired, so Fever's golden-hour light never happened, and a golden dish (pale tint) read as a
    dirty bowl. *Worked:* a notification probe that fires each toast from each state (open play, menu, wrap card,
    empty board, locked vault) and shoots it; a fresh-eyes code read then caught the toast aligning to the hidden wrap
    card when a menu sits over it, and an async `suspend()` race. *Rule:* a message layer sits above every panel it
    can fire from and is placed against the panel that is visible; audit notifications by trigger x state, not by
    screen; grep for declared-but-unused look values (colours, lights) in every review.

185. **Coordinator visual review of Sunset Carnival (3 Dec 2026).** *Broke:* guests' hair shell covered their faces
    (a sphere cap reaching below the eyes, open at the bottom) and the instance tint turned hands, neck and shoes
    the shirt colour; guests pushed out of the player's 2.8 m ring stacked inside each other; the goal pill wrapped
    to two lines; the decor strip cut its last card at the screen edge; the Polaroid photographed whatever wall the
    player faced; the deck filled the lower half of every portrait shot, at a low render scale (low tier 0.65 DPR, no
    MSAA) that made it look pixelated and moire. *Worked:* kit material tint masks per surface (skin, cloth, hair keep
    the guest's colours, eyes and sneakers keep theirs), a hair cap that leaves the face open, guest-to-guest
    separation, goal words on one line with the count beside the bar and a shrink-to-fit floor of 10 units, a 5x2
    decor grid, a drone default for photos, a slight upward start pitch, painted boardwalk planks with low-frequency
    grain, higher DPR caps with MSAA on every tier. A new 8-language fit test (`tests/lang-fit.js`) found French
    "Lampadaire" breaking mid-word. *Rule:* review faces and characters at full size before calling a crowd done,
    and measure every label in every language (not only English) with a script that fails on overflow.

186. **A photo camera must frame the subject from every place the player can stand (Sunset Carnival, 3 Dec 2026).**
   *Broke:* the Polaroid "drone" sat 6 m behind the player at 8 m, so a snap taken at the entrance framed only the arch
   sign. A wood texture with two painted planks read as rainbow noise across the whole deck. *Worked:* the drone
   orbits the park centre, not the player, and was checked from two headings before the audit. *Rule:* check a
   camera that depends on the player's position from the real audit flow and from at least two positions. Keep
   floor textures that cover the whole view calm: small tone steps, no saturated stripes.

187. **A key moment's camera must face what the moment is about (Sunset Carnival, 3 Dec 2026).** *Broke:* after
   Open Park! the hero still faced the entrance arch, so the new guests walked straight into the camera and the shot
   showed a crowd and empty floor, not the revived park. At 360x640 the centred side column also rose into the hint
   card. *Worked:* turn the hero to face the park and spawn the first guests ahead of the hero, cheering toward it.
   Pin the side column below the hint's lowest possible edge. *Rule:* for each key moment, set the hero's pose so the
   subject fills the frame, and run the audit at 360x640 as well as 360x780.
188. **A drawing game must judge a finished line without its lift** (Fix It Doodle: Pet Rescue pre-publish audit, 3 Dec
    2026). *Broke:* the draft passed plain, stuck and held touch audits, but `touch-check.js` had no `reuse` mode; once
    added (no pointerup, touchend or click ever reaches the game, every finger has the same id) the first line drawn was
    never judged, because a stroke ends only on a lift. Every later tap then landed one step behind: 12 of 33 checks
    failed and chapter 1 never reached its wall. Buttons already acted on the press, so only drawing broke. *Fix:* a
    line that already fits and has had no move for `stillJudgeMs` (450 ms) is judged as if lifted; a line that does
    not fit still waits for a lift or the next touch. All four modes then passed the whole flow (33 steps each). The
    same audit's 2x review found two defects all earlier rounds missed: an unbuilt building's dashed outline, drawn
    without its name at the town's edge, read as a stray line through friends (now drawn only with its name), and a
    plain yellow dot on My Town for the picture of the day read as a notification badge (now a small gold star).
    `retain-shots.js` also still asserted the old Next lock ring and a Back limit that ignored tall screens; both were
    stale tests, updated to the owner's open-Next wish and the stage's real height.
    *Rule:* every audit tool a game uses runs all four finger modes; for anything that completes on a lift (a stroke,
    a drag, a swipe) the reuse mode must finish it without one.

189. **Two pops in the same beat collide; a CSS pop scale can undo a centring translate (Dish Stack Frenzy round 2, 3 Dec 2026).**
    *Broke:* the "Load 1 clear!" card landed on the "Nice Stack! x3" combo pop and the coins pill; the Sets list cut its
    last item with no sign it scrolls; a new `@keyframes` name collided with an existing one; a pop animation on
    `transform: scale()` replaced `translateX(-50%)` and slid the card right. *Worked:* queue the second banner until
    the combo pop ends (pending banner, combo shortened to 0.9 s), sample overlap every 40 ms across 7 languages at
    360x780 and 360x640; an overflow-only fade plus a "Scroll for more" hint that hides at the end. *Rule:* celebratory
    pops share one queue, never one beat; animate the individual `scale` property on centred elements; grep keyframe
    names before adding one; every scrolling list shows that it scrolls.
    *Round 3:* at 360x640 the cabinets touch the HUD, so the top toast slot sat on the cabinet frames; toasts now drop
    to the drawer rim under the island (below the card, pop and tutorial card) when the wall has no room. Probe every
    message layer against world objects at the shortest phone, not only against other HUD.

190. **A touch audit that finishes stages by probe proves buttons, not pacing (Sunset Carnival red team, 3 Dec 2026).**
    *Broke:* every finger mode passed, but the steps file wipes wash and paint with `grid.finishAll()`, so nobody had
    measured honest play: an honest 20 s hold moved the wash 5.8% (about 290 s to finish) and the paint 2.7% (about
    590 s), and the washed planks looked the same as dirty ones. The same review found a park sign clipped to
    "UNSET CARNIVA" (canvas text with no fit, also on the shared Polaroid) and a ride button stuck on BOARD.
    *Worked:* a separate pacing probe (real holds, no `finishAll`, game-time measured) plus full-size review of each
    stage shot. *Rule:* any stage the audit skips by probe also gets an honest-pacing check with a time budget and a
    before/after shot that shows the change; world text drawn on a canvas is measured to fit its board.

191. **Research before recommending: grep our own games first, measure library sizes, check licences at the source
     (AAA look-and-feel stack research, 3 Dec 2026).** *Worked:* a grep of all 33 prototypes showed what we already
     do (tone mapping, tiers, tweens, compressor) so the report recommends only gaps; npm + jsDelivr gave real
     gzip sizes (pmndrs postprocessing 117 KB, Rive wasm 377 KB, three's SMAAPass 35.6 KB, ZzFX 3.6 KB).
     *Found:* `nidorx/matcaps` has no clear licence; MSAA is lost under `EffectComposer` without `samples:4`;
     `compileAsync` skips hidden or culled meshes. *Rule:* every tool or library recommendation names version,
     date, licence and measured gzip size, and is checked against a repo grep so we never recommend what we have.
     Report: `docs/aaa-look-and-feel-stack.md`.

192. **A tall object painted into a picture's backdrop becomes a strip to the screen bottom (Fix It Doodle red team, 3 Dec
    2026).** *Broke:* picture 30 showed a bare cream slab under the arch that ran behind the task chips to the bottom
    edge; every earlier review read it as odd art. Cause: on tall screens the ground below the 1280-high picture repeats
    each column's most common colour from the bottom 300 rows (`columnStrip`), so a tall shape drawn in `back()` wins the
    vote and is stretched down. The same round found the My Town button vanishing mid-picture (a hole in the top row),
    a drawn zigzag left in the sky after its flake fell, and farm animals cut by the right edge; all three were visible
    only by looking at every one of the 60 pictures full size, not only the flow the touch audit walks. *Worked:* objects
    near the ground go in `live()`; a HUD button that cannot act right now stays in place, dimmed, and swallows the tap.
    *Rule:* a red team renders every picture/level (waiting and finished) at 360x780 and checks each full size; a helper
    script that times out is fixed in the same round (`hero-shots.js` still waited for the old auto-advancing wall).

193. **Shared craft modules must ship as plain JS ES modules (no standalone `.css`), pass upload-set banned-word checks,
     and be enforced in CI (AAA Studio Craft Kit, 3 Dec 2026).** *Found:* `tools/astrocade-upload-set.sh` ships only
     `index.html`, `*.js` and `*.mjs`, so a standalone shared `.css` file would silently never upload; similarly any
     workflow word inside kit comments breaks uploads. *Worked:* implemented all 6 top-ranked adoption items from
     `docs/aaa-look-and-feel-stack.md` as zero-dependency plain-JS modules in `tools/kit/` (`render-preset.js`,
     `fx-juice.js`, `hud-tactile.js`, `audio-synth.js`), build-time `tools/optimize-assets.sh`, shared automated UI gate
     `tools/ui-lint.mjs`, and `tools/check-aaa-craft.mjs` wired into `tools/ci-checks.sh` + unconditional rule
     `.claude/rules/aaa-craft-kit.md` + `SessionStart`/`SubagentStart` hooks + live Playwright 360x780/360x640 visual
     verification across EN, AR RTL, HI, and BN. *Rule:* new games and polish passes copy verbatim `tools/kit/` modules
     and pass `tools/ui-lint.mjs` instead of rebuilding lighting, juice, tactile HUD CSS, icons or SFX from scratch.

194. **A measured clip is not a clip until the pixels agree; contrast is read inside the pill (UI lint gate, 3 Dec 2026).**
     *Broke:* glyph metrics alone (canvas `measureText` ink box vs the overflow box) flagged a 2 px Hindi overflow
     that looked fine at 1x; a contrast ring sampled outside small pills and called navy-on-yellow 2.7:1; a masked
     progress ring's box read as "covering" its button label. *Worked:* confirm each clip with three shots (overflow
     on, off, on again: ink that appears only when lifted, and is stable between the two clipped shots, is cut text);
     take the background as the most common non-text colour inside the padded text box; ignore masked or clip-path
     elements as occluders. Every remaining finding was real at 4x: the Arabic shadda, Hindi ो and Bengali ি cut by a
     `line-height:1.15` + `overflow:hidden` goal pill (Sunset Carnival), Bengali/Arabic labels in Dish Stack Frenzy,
     "Peringkat" in Kitty Winter Skate. *Rule:* `node tools/ui-lint.js prototypes/<game>/` shows 0 FAIL before a
     draft is called ready; never put `overflow:hidden` on a single text line without line-height room for matras.
     Report: `production/qa/evidence/ui-lint-2026-12-03/report.md`.

195. **Two threads built the same gate on the same day (UI lint, 3 Dec 2026).** *Broke:* PRs 580 and 581 each
     added a UI lint tool (`tools/ui-lint.js`, `tools/ui-lint.mjs`) with different thresholds and two rule texts; on
     Kitty Winter Skate the `.mjs` one failed 14 times on 42 px buttons and missed the real clipped label. *Worked:*
     one tool (`ui-lint.js`, pixel-confirmed and validated on 5 drafts), the other kept as a forwarding alias, both rule
     texts point at one threshold list, and the kit's `window.__kitCanvasBoxes` is read by the one tool. *Rule:* before
     building a shared tool, grep `tools/` and open PRs for one with the same job; thresholds live in one place.

196. **Honest-pace bots must play like a player (Sunset Carnival red-team fix round, 3 Dec 2026; follows 190).**
    *Broke:* the 60-check touch audit passed in every mode, yet an honest hold needed ~290 s to wash and ~590 s to
    paint, and after 20 s of spraying the deck looked unchanged. Root causes: the deck slab's rounded bevel (top at
    y 0.068) sat above the wash planes (y 0.06), so the deck hid the reveal; a moving jet sprayed a third of a still
    one; paint spread 0.05 every 0.2 s. The audit's `grid.finishAll()` skipped both stages, so nobody felt it.
    *Worked:* raise the planes above the slab, give the grime real contrast, and spray at full power along a sweep.
    `tests/pacing.test.mjs` simulates a 60 fps player with no finishAll and fails on the old tuning. The touch audit
    now holds SPRAY and PAINT by real touch while a second-thumb probe mows rows at walking speed, and asserts the
    game-time budget (wash 51.6 s, paint 16 s of holding). The bot must stand where a player can stand: off solid
    rides, and facing back when the deck ends behind the target. *Rule:* a stage-skipping probe may prove that
    buttons work, never pacing. Every hold-to-finish stage gets an honest-pace test with a time budget, and a reveal
    is checked by eye after a few seconds of real play.
    *Review after:* near-black grime read as a missing texture, and the clean patch ended in a hard flat cutout. Dirt
    now tints the stone (mud brown, moss in patches and joints, fallen leaves, stains), never below ~60% of the
    stone's own value, and the reveal edge feathers through a wet, darker band. Dirt is a colour over the surface,
    not a void.

197. **A tap during a card flip must be kept, and one tip text must not hide a new target** (HoloPop Card Shop Studio,
    3 Dec 2026). *Broke:* in the final four-mode touch audit, `held` mode stalled on a VIP gift pack: the pack ignored
    any tap during its 0.32 s flip lock, and a rare card's slow-motion beat stretched that lock, so a quick third tap
    was dropped and the pack never finished. The 2x review of the same run found the first-polish spotlight still
    ringing the Polish tab on the polish bench, because the tutorial keyed its spotlight on the tip text alone and the
    tab step and the card step share one tip. It also found the Card Packs sheet cutting its fifth row at the sheet
    edge with no sign that the list scrolls. *Fix:* a tap during the flip lock is queued and plays when the lock ends;
    the spotlight key is mode plus text; sheet lists size to the screen, pack rows are compact, and a list that still
    overflows fades at its foot. The Astrocade save also refused `aspect_ratio` as a number: it must be a
    `[width, height]` list `[SEEN: save_draft validation_failed invalid_asset_entry, 3 Dec 2026]`.
    *Rule:* never drop a tap because an animation is running (queue it); key a spotlight on its target, not its words;
    a scroll list that cuts a row shows a fade.

198. **A coordinator 2x review found what four green touch audits did not** (HoloPop Card Shop Studio, 3 Dec 2026).
    *Broke:* the first draft passed every audit, yet the review found: the goal pill (a bare star) showing over the
    title logo, because `unspot()` un-hid the goal even while the HUD chrome was off; title side cards with cut names
    and an empty band above Play; duel scores drawn on top of the lane cards and the Rival tag under the timer; a rank
    sheet whose dev mock showed invented players; small 9-11 px tool and tab labels; a heavy dim behind sheets; an
    empty counter between visitors. *Fix:* the goal follows the chrome state; title cards spread clear of each other
    with a feature row (Packs, Sell, Polish, Duel); scores take the lane label's place; the Rival tag sits under the
    rival's cards and the timer sits one grid step under the goal; the rank sheet shows only real board entries, with
    a localized empty state; labels 11-13 px with label fit at 0 issues in 8 languages; lighter dims; the best card
    stands on the counter between visitors and opens on tap. *Rule:* a dev mock never shows made-up people; review
    every shot at full size, including title and result screens, before calling a draft ready.

199. **Scroll lists need tap-on-lift, packs owed must outlive the app, and one repo folder is one game (HoloPop red
    team round, 3 Dec 2026).** *Broke:* buttons inside scroll lists acted on pointerdown, so a swipe bought a pack or
    locked a Prism card; gift packs lived only in a sheet's onClose; a `bump` keyframe animating `transform` threw the
    centred goal pill under Rank; PR 580 pulled the wish-made HoloPop into the same folder as the studio build.
    *Worked:* a scroll-safe tap (fires on a still lift, or 450 ms without movement / the next press when the lift is
    lost, cancels on 10 px scroll), `pendingPacks` in the save, keyframes on the `scale` property, title cards fitted
    to the logo-to-feature band from DOM rects; the wish pull now lives in `prototypes/holopop-card-shop-wish/`.
    *Rule:* buttons in a scroll list act on a still lift (with the lost-lift fallback), never on the press; any
    reward owed is written to the save before its sheet opens; a pulled live game gets its own `-wish` or `-live`
    folder, never an existing game's folder.

200. **An effect that "comes from the tool" must be checked at the nozzle, with lookAt's axis in mind (Sunset Carnival,
    3 Dec 2026).** *Broke:* the owner saw the pressure-washer water as a faint column rising from the bottom of the
    screen with splashes floating at the reticle. Root cause: the jet cylinder was built along -Z, but `Object3D.lookAt`
    points a mesh's +Z at the target, so the jet ran backwards from the nozzle through the camera. The vacuum's suction
    cone was never positioned at all (it sat at the world origin), and paint mist left the can along the camera's view
    axis, so it never met the reticle. Splash used the warm glow sprite and looked golden. *Worked:* one stream tube
    rebuilt per frame along a quadratic curve from the nozzle tip (leaving along the wand) to the hit point, fanning
    out with scrolling streaks; blue-white droplets and mist on normal blending; a wet ring at the hit; a pressure buzz
    in the hand while spraying; the same tube as a soft colour cone for paint; the suction cone placed at the nozzle
    and aimed at the debris. *Rule:* every tool effect gets a 2x crop at its origin and at its impact before review;
    geometry meant for `lookAt` is built along +Z.

201. **Anything glued to a camera-held tool is built after the camera moves (Sunset Carnival, 3 Dec 2026).** *Broke:* the
    owner asked that the water jet always be straight and stay on the nozzle while walking. The jet was a curve, and
    it was built in the game update from the tool's world matrix of the previous frame, because the camera is placed
    in render(); walking or turning left a gap between nozzle and jet. *Worked:* tools only record their target
    during update; `rig.lateUpdate()` runs after `camera.updateMatrixWorld()` and builds the straight jet, paint cone
    and suction cone from this frame's nozzle. Sprites closer than ~1.7 m fade out, and spray particles live 0.2-0.3 s,
    so walking forward does not drag a blob trail across the lens. `tests/nozzle-move.js` holds the spray by real touch
    while walking and turning and fails on any nozzle gap over 1 px or bend over 1 mm. *Rule:* first-person tool FX are
    built in a late pass after the camera, and get a moving capture, not only a still one.

202. **Clip on x only; read contrast only on text that holds still (ui-lint fix round, 3 Dec 2026).** *Broke:* HUD
     labels used `overflow:hidden` to stop long words spilling sideways, which also cut Hindi/Bengali/Arabic marks
     above and below the line; white toast text sat on light orange/teal under 3:1; a moving world tag gave a false
     contrast FAIL because it moved between measuring and the screenshot. *Worked:* `overflow-x:clip;
     overflow-y:visible` keeps the sideways guard and frees the marks; a dark text shadow in the toast's own hue fixes
     contrast without changing the look; ui-lint now skips contrast for text whose box moved. *Rule:* never use
     `overflow:hidden` on a one-line label; use `overflow-x:clip`.

203. **The `scale` property does not keep a `translateX(-50%)` centre unless `transform-origin` is `0` (Dish Stack
     Frenzy AAA UI pass, 3 Dec 2026).** *Broke:* a toast and the load-clear card, centred with `left:50%;
     transform:translateX(-50%)`, slid sideways while they popped (right edge fixed, left edge moving), and the card
     grew past both screen edges at its 1.15 overshoot. A frame strip from a recorded video showed it; a single
     screenshot never would. CSS applies `translate`, `rotate`, `scale` and then `transform` around one origin, so the
     scale also scales the -50% shift. *Worked:* `transform-origin:0 0` on every centred element that animates `scale`
     (toast, banner, tutorial ring); a gentler 1.04 overshoot on the wide card; motion evidence from a recorded video
     (Playwright `recordVideo` at a 2x viewport, frames cut with ffmpeg), because swiftshader screenshots take longer
     than the whole animation. *Rule:* a centred element that pops with `scale` gets `transform-origin:0 0`; judge
     motion from video frame strips, not from screenshots. Also: renderModal re-renders must not replay the enter
     animation (add the enter class only on open), and an exit animation plays on an inert copy so taps never wait.

204. **A still frame is the test of a UI pass; glows animate opacity, never filters (Dish Stack Frenzy AAA round 2,
     3 Dec 2026).** *Broke:* round 1 (springs, count-ups, toast queue) was correct but the before/after stills looked
     almost the same, so the coordinator called it a polish pass, not the AAA leap asked for. The first round-2 build
     also used a dotted "glaze speck" tile that read as a cheap grid at 2x, infinite `filter: drop-shadow` and
     `box-shadow` animations (repaint every frame on a phone), a gameplay toast that sat on an open sheet's edge, and a
     cheer stamp placed from the card's old position. *Worked:* a themed kit with clear tiers (glazed ceramic plates
     for coins/trips/Fever, teak tiles with espresso icon saucers for the six menus, enamel ribbon toasts, an orange
     glazed sheet header with pips and can/max/lock row states); idle life done only with `transform`/`opacity` (a
     pre-drawn glow whose opacity pulses, a sheen that slides, motes on one composited layer); play toasts wait while a
     sheet is open; coins count up when the flying coins land. *Rule:* judge a visual pass by before/after stills at
     full size first, motion second; every looping glow is a static shadow on a pseudo-element with an animated
     opacity; a tap on the dim outside a panel closes it on the press (armed 0.4 s after it opens) and gameplay ignores
     presses while a panel is open; the tutorial shows a hand that does the move (tap on the target, swipe from the
     stack to its shelf), cheers each step, and comes back as idle guidance after 6 s without a touch.

205. **HoloPop AAA 2.5D pass (3 Dec 2026).** The cards read as flat stickers: no thickness, no shadow, one flat
    rarity colour for the frame, specular only from tier 3. The scene broke the kit's eye-comfort defaults (exposure
    1.02, DPR 2, hard letterbox bars over corner buttons, a 0.6 cinematic vignette) and the visitor's bubble covered
    the inspected card. *Fix:* one key light that follows the finger drives every layer (bevelled frames that climb
    paper, silver, gold, crystal, prism, cosmic gold; character rim light; slab edge; a laminate gloss sweep), an
    extruded slab and a soft table shadow per card, a rarity glow rim, window parallax, idle sway; star glints drawn as
    soft round shapes in cell space (hash-per-cell squares read as broken pixels); duel slam with hit-stop and lunge
    impact, power pops; a curling pack strip; depth of field from one pre-blurred copy of the painting instead of a
    post pass; kit `fx-juice` shake and `render-preset` tone mapping copied verbatim. *Rule:* a card or object in a
    2.5D game needs thickness, a contact shadow and one consistent light before any shader detail; check the kit's
    eye-comfort numbers (exposure, DPR, vignette, bars) on every visual pass, not only new games.

206. **Feel gates need calibration on a known-good game before their FAILs are trusted** (AAA studio standard round,
    3 Dec 2026). *Built:* shared gates that drive any game with real CDP touch and touch no game code
    (`tools/gates/common.js` hooks three's `__THREE_DEVTOOLS__` to read the renderer, scene and camera):
    `tools/joystick-check.js`, `tools/perf-gate.js`, `tools/panel-close-check.js`, `tools/ftue-check.js`, plus
    `tools/metadata-check.js` on the live profile API. *Broke:* the first joystick run failed every game, including
    Mow Mow Meadow whose own deterministic test reads 0 deg. Three causes, found one by one on Mow: the "hero" was an
    empty camera-target helper that moved with the stick; the kart's hop (y) skewed the projected direction; and 0.6 s
    windows at software-GL frame rates caught turn transients and fence slides. The FTUE gate matched a state class on
    the app root (`spot`), so it read the whole HUD as the tutorial. *Fix:* the hero must draw a mesh (largest drawn
    group among equal movers), ground travel only, local screen Jacobian at the hero (as Mow's own test), 2.6 s holds,
    wall slides (< 65% of free-run travel) not measured, and a FAIL needs two angles off; the FTUE gate keeps the
    innermost matching layer. Projection was proven identical to the game's own `toScreen()`. *Rule:* a new automated
    gate is run first on a game known to pass and on one known to fail, and its numbers compared with that game's own
    test, before any verdict goes to a game thread. Perf proxies run alone on the host (parallel runs inflate frame
    times).
    Later in the round: the FTUE gate also read HUD labels ("Stick Rod", "BEST BANK") as tutorial steps; now a layer
    without a Skip counts only when the spotlight sits on it, and "never repeats" is judged only after the tutorial
    finished. The joystick gate took a rival that moves on its own and a blob under a first-person camera as the hero;
    both are now excluded (idle movement, camera-matched x/z travel).

207. **A world-tracked label fails a pixel contrast check by moving, and a list that slides in counts as overflow**
    (Kitty Winter Skate UI polish, 3 Dec 2026). *Broke:* `tools/ui-lint.js` reported 6 contrast FAILs on the
    floating "Letter M" tag before any change (1.18:1): the tag follows the camera, so between the DOM measure and the
    screenshot it slid off its box. A combo badge whose text colour swapped with its state (gold on navy, dark on gold)
    failed the same way. The new menu entry animation also made `scrollHeight` count rows still sliding in, so a short
    list got the scroll fade and padding. *Worked:* a thin outline shadow on moving text (light under dark text, dark
    under light text) keeps it readable over any background and passes the check; state changes vary only the border
    and glow, never the text colour; overflow is measured from the last row's layout box (`offsetTop + offsetHeight`
    on a `position: relative` list), which ignores transforms. *Rule:* moving or state-switching text carries an
    outline; measure list overflow from layout boxes, not `scrollHeight`, while rows animate.

208. **An outside tap that closes a panel on its lift lets the browser's click press what is underneath, and a wall
    bounce can fake a joystick error** (Kitty Winter Skate, 3 Dec 2026). *Broke:* the new tap-outside-to-close
    closed the panel on `pointerup`; the browser's following `click` then landed on the Quests button under the
    vanished backdrop and reopened the panel. The touch audit caught it only because the outside tap was aimed over a
    HUD button. A later 8-angle joystick test showed 50-60 degree heading errors at 225 and 270 degrees: the board
    had skated into a locked zone wall and bounced. *Worked:* after an outside close, a window capture-phase `click`
    listener eats the one click that lands within 40 px of the tap inside 600 ms; the joystick test pins the board's
    position each 100 ms so only steering is measured. *Rule:* aim outside-tap checks over a real button and assert
    nothing under it changed; measure input mapping with the world held still, so physics cannot mask or fake it.

209. **A tutorial that "has" a spotlight and a hand can still fail a AAA review** (Kitty Winter Skate, 3 Dec 2026).
    *Broke:* the coordinator's review of the frame strips found a spotlight too faint to isolate JUMP (edge alpha
    0.34), a demo hand resting on the button's icon and touching its neighbour, the Boost bar crowding the hint card,
    8 dark pills in the top third, a near-black halfpipe that read as a missing material and flat untextured snow. Two
    things the automated gates could not see: a flying coin crossing the Coins value also tripped ui-lint once.
    *Worked:* a 0.58 surround dim with a soft cutout just outside the ring; the hand hovers above the button pointing
    down at its rim while the tap ring pulses on the button; controls a step does not teach (Boost) hide during the
    tutorial; Sound and Language move into one Options panel and the letter tracker shows only while letters are the
    goal; kit rim light plus world-space grain, drift tint and round distance-faded glints on bright up-facing faces;
    world coins fly under the glass pills (over them only when launched from a menu). A two-finger test that started
    from the previous step's camera heading was made deterministic (fixed position and camera). *Rule:* review frame
    strips as a player first: the target must be the brightest, least crowded thing on screen, and nothing a step does
    not teach may compete with it.

210. **Chase-cam games need a camera-relative stick, a camera that holds its heading after the lift, and a lite
    shader tier** (Kitty Winter Skate r4, 3 Dec 2026). The steer-and-carve stick read 157 degrees off in the
    joystick feel gate: input was hero-relative and the camera re-centred between drags, so the same drag pointed
    somewhere new. Fix: project the drag through the camera at the hero's spot (2x2 solve), hold the camera heading
    1.4 s after the lift, keep carve as a visual lean. The official gate still cannot find a chase-cam hero (it drops
    anything that moves with the camera); excluding only objects within 2.5 m of the lens finds it. The perf gate
    failed at 4x CPU (p95 17-18 ms) until the snow shader got a `KWS_LITE` define tier the adaptive quality floor
    switches on, idle pools stopped uploading buffers, and substeps were capped at 3 (p95 15.3-15.8 ms). A/B one
    shader block at a time to find the cost before cutting looks.

211. **Gates passed, the game still looked generic: red team reads the pixels, not the gate table** (red team round,
    HoloPop Card Shop Studio + Dish Stack Frenzy, 3 Dec 2026). *Broke:* both drafts were green on touch (4 modes),
    ui-lint and feel gates, yet HoloPop drew every HUD, tab, button and card badge with system emoji (they change per
    phone and read as stock art, standard 5.6), its level-up beat panned the camera past the painted backdrop (a dark
    empty third of the screen) while world-pinned labels floated over the framed moment, and Dish Stack's glass wall
    cabinets read as empty outline frames; Dish's quality tiers only ever stepped down. *Fix:* HoloPop got its own
    foil icon set (`HoloIcons.js`: SVG in the DOM, Path2D on card textures, emoji mapped so old markup still renders
    the game's icon), a camera clamp that keeps any beat inside the backdrop, labels that fade with `--cine`, and a
    bigger hero card on the title; the touch audit and red-team probe now fail on any visible emoji. Dish got tinted
    cabinet interiors, muntins and crown moulding, a star-stamped coin, and tiers that step back up after 8 s of
    smooth frames. *Rule:* a red team opens every screen shot full size and asks the 5.6 questions before reading any
    gate verdict; a check that can be automated (emoji, camera past the backdrop) becomes a probe the same round.

212. **A reuse-mode audit finds what three finger modes cannot, and one stuck flag can freeze a whole FTUE** (Reel &
    Hatch Wave 6, 3 Dec 2026). *Broke:* with no lift ever reaching the game (Android after a lost lift), a tap on CAST
    became an endless charge, the joystick walked the hero forever, and the action button acted through the shim's
    click but left its pending tap flag set; that flag read as "thumb busy", so the Golden Run never ended and unlock
    cards and the Aura Roll never showed. Plain, stuck and held audits all passed. *Fix:* a cast hold releases itself
    at the top of the first swing; once lifts are proven lost (a new press with the id of a stick that never lifted),
    a silent stick lets go after 600 ms and resumes on the next move; the click path clears the pending tap. *Worked:*
    logging time-to-first beats from the game's own FTUE event log in every audit run (first hatch 31.8 s to about
    24 s, tutorial end 92.7 s to about 68 s by holding unlock cards during the first hatch and moving the free roll to
    the tutorial finish). Joystick "feel" code (lane snap, turn-rate limit, latched camera yaw, velocity blending) was
    four separate ways the hero drifted from the drag direction; an 8-angle real-touch drag test measures it in
    degrees. A HUD pill added over the world needs adding to the list that hides world tags under HUD pieces.
    *Rule:* every lift-dependent state (holds, sticks, pending taps, busy flags) must clear without its lift, and the
    reuse audit must reach the end of the tutorial, not just press buttons. The 360x640 run then found two defects
    the 780 runs never showed: the event banner sat over the festival pill, and the bite "!" was hidden at opacity 0
    by the rule that hides world tags under HUD pieces. A control the player must tap is never a hideable world tag:
    it moves below the HUD instead. Run every audit at 640 as well as 780 before calling a build ready.

213. **Measure the joystick on screen, and check what build a gate ran** (Reel & Hatch, 3 Dec 2026). *Broke:* a
    joystick gate read 46-82 degrees off because it ran old main, not the draft; after that the real gap was
    perspective: ground-yaw-exact input still drew 10-20 degrees off on screen on diagonals. *Fix:* map the stick
    through the camera projection at the hero's feet (`screenStickToGround`), measured worst 1.6 degrees on screen by
    real touch over 3 camera yaws x 8 angles. Transparent two-sided materials in three r161 render in two passes and
    recompile state each frame; `forceSinglePass` (all had depthWrite off) and one merged static-scenery draw took 4x
    CPU p50 from 15.7 to 12.8 ms on SwiftShader, where raster back-pressure inflates render time. A cached tap rect
    looked free but risks stale hit points; event-rate work is not worth caching. *Rule:* name the commit a gate ran
    on, test the joystick by on-screen angle, and judge perf on windows of 200+ frames, not 8.

214. **A joystick gate must judge chase and follow cameras by distance, not by "moves with the camera"** (feel gates,
    3 Dec 2026). *Broke:* the hero filter dropped anything whose travel matched the camera, so a tight follow camera's
    hero (Reel & Hatch, Kitty Winter Skate) was taken for a camera prop and the gate read NOT ASSESSED or picked a far
    sky object; pixel-only wall-slide detection also marked chase-camera angles moving away from the lens as blocked.
    A comment pasted mid-declaration (`a = 1, // ...` then `b = 2`) turned the run into a SyntaxError that the runner
    swallowed, so old JSONs looked like fresh results. *Fix:* the hero sits 2.5-30 world units from the lens; an angle
    is obstructed only when screen AND world travel both fall short; a stick-driven hero covers >= 0.25 units.
    Kitty now measures 16/24 (was 8), Reel 11/24, Sunset stays first person. *Rule:* after any gate edit, run
    `node -e "require('./tools/<gate>.js')"` and check the evidence file's timestamp before reading a verdict.

215. **A direction gate must read the hold before the hero reaches a wall, not after** (feel gates, 3 Dec 2026).
     What broke: Sunset Carnival failed the joystick gate at 2 back-diagonals although fresh drags from the spawn read
     0.00 deg. Each 2.6 s hold walks the hero ~7 u, the back rail is 3.5 u from the spawn, and the angles ran back to
     back, so the reading (last 0.6 s) was a slide along the rail. A return hold alone did not fix it: from the spawn
     the hold still reached the rail. What worked: read the FIRST settled window (3 steps in a row within 3 deg, so a
     turn-to-face vehicle is past its turn) and steer the hero back to the start spot between angles. Sunset 24/24
     within 1 deg, Kitty PASS, Reel keeps its real foreshortening FAIL. Also: a first-person camera's own screen
     projection is meaningless, so "no travel" and "obstructed" use world travel only there. Coordinator ask the same
     round: the perf gate now FAILs on shader/program compile errors and WebGL warnings (a tier that fails to compile
     drops scenery and still "passed"); three's "KHR_parallel_shader_compile not supported" notice on software GL is
     not a game error and is filtered.

216. **A tap outside a panel closes it, and the same finger must not press what was under it (Sunset Carnival,
    3 Dec 2026).** *Asked:* the owner made tap-outside-to-close mandatory for every panel, a 1:1 joystick, smooth
    frames on every device, a living AAA HUD and a special FTUE. *Worked:* panels close on the outside press (so a
    lost lift still closes them) and that finger's lift and click are swallowed in the capture phase, so a button under
    the panel (the audit taps the Shop button's own spot) never fires. *Broke:* a first version laid a clear shield
    element over the screen; with no lift (reuse mode) it stayed 600 ms and ate the next tap (Exit, then Ride, failed).
    A new press must end the swallow at once and reach its own target; the closing sheet drops its `.modal` class at once
    and fades out. The kit `ToastMerger` (verbatim `hud-tactile.js`) queues big toasts one at a time and merges small
    ones into a short stack; cash counts up with a coin arcing into the pill. A stick test drags at 8 angles x 3
    headings by real touch and needs 0 deg error; it must stand at the most open plaza spot, because a wall slide
    reads as a 9-20 deg error. Headless software GL starts CSS animations late, so motion strips pause the
    animations at fixed times instead of racing screenshots, and an effect hides on its own `animationend`, not on a
    timer. *Rule:* outside-close uses press + a swallow of that finger's lift/click, never a covering element; joystick checks run away from colliders; motion evidence is
    sampled at fixed animation times.

217. **A perf gate that passes because shaders failed to compile is not a pass; check the console and the picture**
    (Sunset Carnival, 3 Dec 2026). *Broke:* to cut fragment cost on low-tier phones the standard materials were
    switched to Lambert in place (`type`/`isMeshLambertMaterial`), but each kept the `STANDARD` shader define, so
    about 38 programs failed to link (`dfgLUT`, `roughness` undeclared) and three.js skipped those draws. The perf gate
    then read 7-8 ms p50 "PASS 3/3" because the carousel canopy, trees and deck were simply not drawn; the red-team
    shot showed it as an odd flat band. *Worked:* drop `defines.STANDARD`/`PHYSICAL` on the switch (0 shader errors,
    scenery back, low tier looks the same as the PBR shot), apply the same switch to hooked materials (kit vertex
    tint, dirt wash, sway; hooks on PBR-only chunks just do not apply) and to the finished-surface swap, and build
    rounded edges and bulbs with fewer segments on low tier (147K to 121K triangles). Honest result at 4x CPU: p50
    8.7-9.4 ms, p95 15.0-16.6 ms, 3/3 PASS; the remaining spikes are software-GL stalls inside `renderer.render`, not
    game JS. *Rule:* every perf run also records console errors (`WebGLProgram`, `VALIDATE_STATUS`) and a screenshot;
    any shader error voids the perf result.

218. **A portrait first-person view needs a narrower vertical FOV, and a fading hint pill reads as a ghost** (Sunset
    Carnival review, 3 Dec 2026). *Broke:* a vertical FOV of 86 deg on a 360x780 screen spent ~35% of the frame on
    empty foreground plaza; a glass hint pill caught mid-fade floated at 10% opacity in the sky; the FTUE tap hand sat
    inside the ring over the button label; 40 px pills and a 32 px Skip were ui-lint WARNs. *Worked:* vertical FOV
    capped at 76 deg with idle pitch 0.2 (rides fill the frame), finer plaza tiles, the vault notice as a stack toast,
    the hand entering from the open side of the ring, 44 px pills and Skip (ui-lint 0 FAIL, 0 WARN). *Rule:* check the
    idle frame's ground share and any fading UI at a fixed time, and keep FTUE pointers outside the target's label.

219. **A gate's argv, a gate's camera, and a dither that hit the floor** (Reel & Hatch wave 6, 3 Dec 2026). *Broke:*
    `perf-gate.js <dir> --json` read `--json` as the run length (NaN), measured 8 frames and looked like a hang; a
    "speckle" at the treadmill edge was the hero see-through Bayer dither discarding floor fragments near the feet;
    the joystick gate read 20 deg errors on rows that ended in a wall slide because it projected every early step
    through the camera from the end of the hold, after the camera had followed the slide (the game read 2 deg with
    the camera of each moment). *Worked:* reading the gate source before tuning; a heartbeat probe proved the window
    was 0.5 s, not 12 s; splitting frame cost (sim 2 ms, render 7 ms at 4x, tiny pixel ratio only -1.5 ms) showed
    the render tier was already at its floor, so the cuts had to be CPU: one sim step up to 1/15 s on slow frames,
    hidden subtrees skip the matrix pass, a far instanced field hidden. Perf went from p50 10.4-11.5 to 9.0-9.7 ms.
    Treadmill floaters summed into one label instead of one per stride. *Rule:* run a gate exactly as its own
    `require.main` line expects; a see-through dither must stop at the hero's feet; a gate that judges motion must
    project each sample with the camera of that sample (fix owned by the gates thread).

220. **Every finding becomes a check, or it comes back** (owner rule, 4 Dec 2026, 03:26 WIB: "kamu harus selalu
    belajar dari semua temuan supaya gak terulang lagi kedepannya"). *Broke:* the same defect classes kept coming
    back in review across games and rounds (ghost text from a fading pill, the FTUE hand over a label, HUD icons
    flipped edge-on by a looping rotateY, a start tap that also started play, a hero gliding long after the lift, a
    perf "pass" on a build whose shaders failed, status relayed from an older run), because each was fixed only in
    the game where it was seen. *Worked:* `tools/findings-check.js` (in `tools/feel-gates.js all`) now runs the
    machine-visible ones on every game: boot, console errors, buttons without text, ghost text, edge-on icons, hand
    over label, hero framed, idle drift, coast after lift (FAIL) and empty foreground, heavy HUD, symbol-only buttons
    (WARN), every result stamped with its commit. A fixture (`tools/fixtures/findings/`) proves each DOM check fires
    (`--self-test`). The ones only an eye can judge (aliasing, cut edges, primitive faces, garish textures, brand
    lookalikes, VFX off tool tips, toggles with no state, near-camera props over controls, test scripts injecting
    English) are lines in `docs/red-team-checklist.md`. First runs: Sunset Carnival PASS, Kitty Winter Skate FAIL coast
    (still gliding 1.6 s after the lift, 12 units on top of 25 held), Reel & Hatch PASS (no `plan.hero` yet, so
    framed/idle/coast NOT ASSESSED). An early read that Reel's start tap never left the title came from a build older
    than wave 6 plus checked-in evidence from 15:56: re-run on the current main before believing any gate file.
    Same night, perf verdicts flipped on host noise alone (Sunset FAIL then PASS, Reel p50 11 then 15.9 ms, no code
    change): the perf gate now runs a fixed reference scene (`tools/fixtures/perf-ref`) right before and after the game
    and reports NOT ASSESSED when the reference itself is over budget or 1.5x its healthy p50 while the game fails. *Rule:* `.claude/rules/learn-from-findings.md`:
    a finding is closed only when the fix, the lesson and the guard (automated, else a checklist line) are merged;
    gates are never loosened, a game that legitimately differs sets a documented plan value; WebGL canvases read back
    blank without `preserveDrawingBuffer`, so pixel checks decode a real screenshot.

221. **Smarter, not harder: the coordinator reviews only self-gated work** (owner question, 4 Dec 2026, 04:40 WIB).
    *Broke:* the coordinator caught defects a gate would have caught, two threads edited the same gate, reports
    relayed stale evidence files, perf was "fixed" against host noise, and threads went quiet for an hour. *Worked:*
    `.claude/rules/thread-efficiency.md`: self-gate on the latest draft before "ready", one owner per shared tool,
    draft id + gate commit in every report, root cause before fix, long runs sequential in the background, a status
    at least every 30 minutes.

222. **Always upgrade knowledge** (owner rule, 4 Dec 2026, 04:43 WIB: "selalu upgrade knowledge"). *Broke:* threads
    re-learned the same three.js perf, camera and FTUE techniques each round, and research results lived only in chat.
    *Worked:* `.claude/rules/knowledge-upgrade.md`: every thread reads the newest `docs/knowledge/*-digest.md` first;
    each technique carries a source, the games it applies to and an evidence label (`[INFERRED]` until measured on our
    games); proven ones move into the studio standard and a gate or checklist line; a daily scheduled task writes the
    next digest. First digest: `docs/knowledge/2026-12-04-digest.md` (batching, skinned meshes, layout reads, perf
    noise, chase camera, FTUE, HUD motion). Note: Reel & Hatch is on three.js r161, so BatchedMesh `addInstance`
    (r166+) is not available there.

223. **Count draw calls before tuning pixels: one baked mesh per static instanced family** (Reel & Hatch wave 6 perf,
    3 Dec 2026). *Broke:* the 4x-CPU perf gate read p95 19-23 ms; pixel ratio was already at its floor, and a profile
    showed the frame was per-draw GL work, not pixels or game logic. 52 draws at the spawn view: six pier instanced
    families plus lamps, deco pairs per sea, three farm glass walls, a rim+arrow pair, a far hut sign 800 m away and
    a neighbour farm's creatures 45 m off. *Worked:* bake static instanced families (matrix + instance colour into
    vertex colour, sway pivots moved with the instance) into one mesh; one shared glass mesh for all farms; rim and
    arrow as one RGBA vertex-coloured geometry; hide far neighbour farms with hysteresis and a grow-in; draw only the
    camera-facing side of one-sided signs. 52 -> 30 draws (hero body, eyes and mouths also one skinned draw), same picture. *Rule:* before a perf round, run a
    renderBufferDirect probe at the gate view and list every draw with its owner; merge or cull anything static,
    far or back-facing first. A same-moment A/B (old build vs new, alternating order) is the only fair read on a
    noisy cloud host.

224. **A noise-guarded perf gate exposes thin margins: cut the work the slow tier still draws** (Sunset Carnival perf r3,
3 Dec 2026). *Broke:* the approved draft read p95 17.0 ms on the guarded perf gate while the reference scene was
healthy, so the earlier PASS had been host luck. *Worked:* two cuts that keep the look: the low tier builds a coarser
coaster (sweep every 4th point, 5-sided rails, plain-box ties, 7-segment feet), and static scenery batches are keyed by
material per ~22 m cell so a batch out of view is culled whole. Guarded perf then passed 3/3 (p95 13.0-14.0, reference
p50 4.8-5.3). *Rule:* judge perf only on the guarded gate, run 3x; when margin is thin, merge per area (not per
material across the whole map) so frustum culling still works.

225. **Fixing the start view is not enough: every view the player is left in must frame the rides** (Sunset Carnival
perf r3 review, 3 Dec 2026). *Broke:* the coordinator rejected shots where ~45% of the portrait frame was empty
near cobblestone. The default start view was fine (17% near floor); the bad shots were a walked-to spot left looking
slightly down (pitch -0.05, the same pose some ride exits set), 35% near floor. The r2 fix only raised the start pitch.
*Worked:* in the open park, after 2.5 s with no look or move input the camera eases back up to the framing pitch
(tuning in `game_config.json`), so any idle view settles with the rides filling the frame. *Guard:*
`tools/findings-check.js` FAIL `groundband` (opt-in `plan.ground`): for each listed view setup, the share of screen rows
whose centre ray meets the floor within 6 m must stay <= `max` (Sunset 0.25); self-test fixture case added. *Rule:* a
framing fix is checked on the views a player ends up in (after walking, after a ride, after a panel), not only the spawn.

226. **A tutorial step must be reachable by the real thumb, and its targets must stay in reach** (Paws & Chaos and
    NEKO ZOOMIES feel round, 3 Dec 2026). NEKO's first-play balls sat to the left while its yarn trail led right, so
    the "run to the yarn" step carried the kitten away and the "tap a ball" step pointed off screen; a batted ball then
    rolled 5-7 m away. Fix: the trail runs behind the ball row, tutorial bats are half strength and any toy pounced
    fills the first Purr-Meter. A spotlight whose target leaves the screen falls back to the hero, with the guide
    arrow showing the way. Praise lives inside the coach card (a world float collided with +N floats in ui-lint), and
    floats step around banners and the paw button. The spotlight hole moves by transform only (a radial-gradient
    repaint every frame costs main-thread time). Touch-audit step files must keep lost-lift points off live buttons:
    a stray pointerdown at (300, 120) landed on Skip and ended the tutorial in stuck mode. ui-lint without `HOST=1`
    reads a game that needs the host stub as one flat colour (a false "dead band"). panel-close-check now ignores a
    tutorial layer a first tap starts (learn-by-doing is ftue-check's job). Perf on a slower container: compare
    against the previous build in the same container before blaming the change. Round 2 (coordinator review): near-camera props
    and yarn balls covered the joystick; anything between the lens and the hero now fades (ghost material) or shrinks,
    the same rule that stops the camera passing through blocks. Every HUD button got a text pill, and the mute and
    language pills show their state. A share card pinned to a corner overlapped the quest row: centre it over a scrim,
    close on an outside press in the capture phase. A start tap on PLAY must only start the game, and a second tap
    on where PLAY was (the title still fading) must not pounce: ignore world presses for 600 ms after start.
    *Rule:* in the touch audit a lost-lift press can itself start the game, so every later step must tolerate the
    title being gone already. The shared joystick gate (main's first-settled-window version) failed both games in
    their small, full room while a direct check (`tools/touch-audit/stick-dir.js`: real touch, the kitten's own
    velocity projected through the game camera, furniture out of the way, 24 angles incl. after a camera turn)
    read 0.4 deg worst: when a gate and a direct measurement disagree, report both and hand the gate case to its
    owner instead of tuning the game or the plan until the gate goes green. Own 2x review of the final shots found two
    more: a share card that opened the moment the tutorial ended covered the kitten (now 3 s later, after the
    celebration, and the daily gift waits for it), and a kitten standing with its back to a wall got a steep 3-4 m
    close shot looking down the wall. The camera swung round only when every look (high ones too) was cut under
    2.2 m, and it eased per frame, so it stalled half-turned at the threshold. Fix: swing when the usual low look is
    cut (`camera.swingBelow`), pick the smallest turn that gives the low look its full distance, and ease to it as a
    goal (never while the thumb steers, so the stick stays 1:1). *Rule:* test camera framing with the hero placed
    against each wall and corner, not only along the audit's path.

227. **A faded occluder is still a blob, a fading title still reads as a ghost, and a gate that cannot see a panel is
    not a pass** (Paws & Chaos and NEKO ZOOMIES coordinator review, 3 Dec 2026). Toys between the lens and the hero
    were swapped to 22% see-through materials; over the joystick that read as a blurry brown smudge, and a golden fish
    with its glow right by the lens was a bright blob behind Jump. Now they are hidden outright: their meshes move to
    layer 1, which the camera, the shadow cameras and the tap raycaster never see (tutorial targets excepted). NEKO's
    MEGA ZOOMIES title was white with a thin outline and faded over its last 0.4 s, so a shot in that window read as
    ghost text; it now has a solid yellow fill, a thicker ink outline and a 0.15 s lift-out, and the audit shoots it
    at full opacity. The panel gate saw no panel in either game (their cards open from game events, and their
    language and share buttons are skipped by name), so it said NOT ASSESSED: plans can now list `panels` with the
    script that opens each one and, for a small popup, its `selector`. NEKO's share card did not close on an outside
    tap at all; it now does, and that press is swallowed. Re-running the gate on Sunset Carnival, Kitty Winter Skate
    and Reel & Hatch caught a bug in this branch's earlier tutorial-layer filter: Kitty's `#app.ftue-on` matched it, so
    every panel was skipped on the title screen; the filter now skips only tutorial layers that hold no canvas.
    *Rule:* hide an occluder fully or not at all; shoot titles at their peak; a gate result of NOT ASSESSED gets a
    plan hook, not a shrug.

228. **World tags step aside for messages too, not only for HUD pills** (Reel & Hatch wave 6 shots, 4 Dec 2026). *Broke:*
    at 360x780 three stacked toasts ("Running!", "Go deeper!", "Tide Vault is filling...") sat over the "TIDE VAULT 0%"
    world tag, so half the tag's text peeked out beside a toast. *Cause:* `tagUnderHud` hid tags only under the listed
    HUD pills; toasts and the banner were not in the list, and ui-lint never sees a toast burst. *Fix:* the banner joins
    the list and every live toast box is added, re-read when the toast lane moves. *Rule:* any screen message (toast,
    banner, pop) is an obstacle for world tags; check a burst moment by eye (red-team checklist).

229. **A one-off touch fail that passes on rerun is a bug, not noise** (Reel & Hatch wave 6 touch reruns, 4 Dec 2026).
    *Broke:* three one-off fails: HOP OFF in `reuse` mode, the treadmill step in `held` at 640, and a panel close in
    `held`. *Causes:* (a) the audit waited a fixed 600 ms for a press that, with no lift, acts through the 450 ms
    lost-lift fallback plus a frame; (b) the tutorial's last step leaves the Rod Shop open and the treadmill loop did not
    close it; (c) a real game bug: the queued "NEW AURA" card (and a rank-up card) started while a panel was open, and
    `.cutting .panel.on` hid that panel and its close button for the whole beat. *Fix:* the audit polls up to 2 s,
    closes a leftover panel the way a player does, waits out a card before walking to the treadmill,
    and counts only cut-free time toward the Aura Roll budget (cut timers are clamped at 0.1 s a frame, so a 3 s beat
    took 15 s of wall time at 640 px under two parallel SwiftShader runs); the game holds unsolicited cards until no panel is open; the audit
    waits out a card before the next button. *Rule:* read the shot of every one-off fail before calling it flaky; a
    card or beat that the player did not cause never starts over an open panel. A new import added at the top of a
    module's import list changed the bundle's evaluation order and broke boot (`AURA_BY` undefined); add new imports at
    the end of the list, and boot-check a build before any long run.

230. **One message, a light HUD column and a camera that fills the screen** (Reel & Hatch wave 6, coordinator visual
    review, 4 Dec 2026). *Broke:* three toasts stacked under the banner and a floater in one centre block; the left HUD
    column (cash, speed, quest, event) took about a quarter of the screen; an empty sand band sat between the hero and
    the controls at 360x780. *Cause:* the toast lane kept up to 3 for 2.6 s; speed and quest pills were 60 px tall for
    two short lines; the follow camera looked straight at the hero, so the hero sat at screen centre while the controls
    fill the bottom third. *Fix:* one toast at a time (newest replaces, 1.6 s); pills 48 px (column 200 -> 173 px);
    the view tilts up 0.15 rad after `lookAt` (tour landing eases into the same tilt) so the hero and bridge sit just
    above the controls. *Rule:* on a phone the hero sits in the lower half, just above the thumb controls; one
    message on screen at a time; the info column stays under about a fifth of the screen height.

231. **Measure each step through the camera of that moment** (joystick gate, Kitty Winter Skate / Reel & Hatch,
    3 Dec 2026). *Broke:* `tools/joystick-check.js` read the hero's early steps (300-750 ms) but projected them through
    the camera as it was after the 2.6 s hold. A chase camera travels with a fast hero (Kitty cruises 10.5 u/s, ~20 m
    per hold), so those steps were seen from another distance and pitch: diagonals bent 10-20 deg, the same angles every
    run, on games that read 0-3 deg frame by frame through the live camera. Moving the spawn, tightening the camera and
    adding friction did not change it; only measuring differently did. Rows that slid along a rail but kept the
    thumb's direction were also thrown out as "obstructed", leaving games NOT ASSESSED. *Worked:* each sample measures
    the step since the previous sample right away, through the live camera (local screen Jacobian for the direction,
    chord for screen travel); a short row counts as a wall slide only when it is also off the bar; every unmeasured
    row gets one retry from the start spot. Bar unchanged (5 deg, one outlier). *Rule:* a gate that judges what the
    player sees must sample the view at the moment it judges, never reconstruct it later from positions.
232. **A goal line is not a stuck detector; skip must not remove the help** (player-guidance audit, 4 Dec 2026).
    *Broke:* on the 4 private games a player who stopped touching for 12 s got no new help in 3 of 4 (HoloPop,
    Sunset, Kitty); HoloPop's Skip on step 1 left the pack screen with no hand at all; Dish's out-of-trips card only
    said "Tap Next Load"; Kitty's bail says only "Oops!". *Root cause:* the FTUE rule and gate checked that guidance
    exists after the tutorial (a goal line or a trail), not that help reacts when the player is stuck or fails.
    *What worked:* Dish's idle hand (6 s, small, animated, taps pass, gone on the next move). *Rule:* every private game
    (not Jelly) and every new game has a stuck detector that escalates and clears on action, and every fail state
    names the fix (`.claude/rules/player-guidance.md`); guarded by `tools/guidance-check.js` (self-test fixtures
    `tools/fixtures/guidance/`) and the red-team "Guidance and retention" lines.

233. **A gate that boots the game untouched must still read the plan's start taps** (findings-check, 4 Dec 2026).
    *Broke:* `tools/findings-check.js` opened the game with `plan: { start: [] }` (so `open()` leaves it untouched) and
    then read its start taps from that same emptied plan, so no start tap ever ran. Every game whose plan starts with a
    tap (HoloPop's Play, Sunset, Kitty, Reel, Paws, NEKO) was judged on its title screen: HoloPop's HUD read 30% when the
    shop itself is 49%, and Reel/Paws read WARNs on their title while their play view is clean. *Fix:* read the full
    plan from `tools/gates/plans/<game>.json`, count the taps (`startTaps` in the report). *Guard:* the self-test
    fixture plan has a start tap and the self-test FAILs unless it ran (watched failing on the old line first).
    *Rule:* a gate that overrides a plan key for `open()` reads every other plan key from the file, never from the
    overridden plan; each gate report says how many start taps ran.

234. **Judge FPS on a potato phone, not a mid-tier one** (perf gate, Sunset Carnival, 4 Dec 2026). *Broke:* the perf
    gate (4x CPU, DPR 3 screen, play only) passed Sunset Carnival (p50 4.4 / p95 8.1 ms) while Larisha's real phone
    showed lag and a slow boot. The gate modelled a mid-tier phone, measured only steady main-thread time, and never
    timed the cold load or counted frame gaps and GPU work. *Worked:* a potato profile as the default (10x CPU from
    Lighthouse's low-end multiplier, DPR 2, Slow 4G, feed-shaped bundled load) with stricter budgets, frame-gap
    hitches, draw calls / triangles / drawing buffer as a GPU proxy, and cold time-to-title / time-to-interactive.
    The same Sunset build then reads FAIL: 7 gaps > 100 ms, title 5.0 s, interactive 17.7 s (reference 2.3 s).
    *Rule:* perf budgets are set on the weakest phone a player brings, and a gate that passes what the owner sees
    lagging is itself a finding (`.claude/rules/potato-perf.md`).

235. **A green four-mode audit does not test gestures the flow never makes** (HoloPop Card Shop Studio red team, 3 Dec
    2026). *Broke:* the build passed plain, stuck, held and reuse (17/17 each), yet red-team probes found that buttons
    acting on the press also fire inside scroll lists (a swipe bought a pack, locked a card in the Prism Box for 12 h,
    placed a stand card), and that a VIP gift pack is lost when the app closes before Collect, because the claim is saved
    and the pack is only rolled when the sheet closes. The 2x review also found a goal pill cut under the Rank button in
    three languages that the label-fit test passed, because it measured the label alone. *Worked:* a separate probe
    file (`tools/touch-audit/holopop-redteam.js`) that scrolls every list, reloads mid-reward, skips the tutorial,
    crosses a level, opens a chest and loads a finished collector. *Rule:* act-on-press is for single buttons only; in a
    scroll list fire on a still lift (or the lost-lift fallback). Save any granted reward as pending in the same write
    as the claim. Measure labels against their neighbours, not alone.

236. **The FTUE gate never got its own pattern, so it graded the whole HUD** (Reel & Hatch, 4 Dec 2026).
    *Broke:* Reel's FTUE gate passed 1 run in 3. `tools/ftue-check.js` called its in-page finder with two arguments,
    but the gate helper `A.ev(fn, a)` passes one, so the layer regex was `undefined`, matched every element, and the
    "tutorial layer" became the Skip button's parent: the whole stage, with a live "19s" timer in its text. On top of
    that, an opening cinematic card hid the Skip for a few seconds after the first action, which the gate read as
    "tutorial finished", so the reload that showed the tutorial again counted as a repeat. *Root cause:* the gate, not
    the game. *Fix:* the finder takes `[sel, re]`; a tutorial hidden for a moment is polled for 8 s before it counts as
    gone, and a reloaded save is watched for 8 s for a late tutorial. Reel now groups its spotlight, Skip, hand and
    bubble in one `#ftue` layer, and the fixed gate then found a real defect: the first step's bubble was one word
    ("Run!"), now the translated sentence "Go to the pier!" (fits in 10 languages). Re-run old vs fixed on Sunset, Kitty, Paws, NEKO, Dish (same PASS, same step text) and
    HoloPop, whose layer `#T` has a neutral id: its plan now names it (`"ftue": "#T"`) and a Skip inside a plan-named
    layer anchors to it (PASS). *Guard:* `node tools/ftue-check.js
    --self-test` (fixtures `tools/fixtures/ftue-good`, `ftue-bad`): the good page has a live HUD timer, a Skip in a
    plain wrapper and a 4 s cinematic hide; the old gate FAILs it, the fixed one PASSes it and FAILs the page that
    never saves. *Rule:* an in-page function passed to a gate helper takes one argument; a self-test fixture must
    fail the old code before the fix counts.

237. **Drop-in lesson files plus `pr-keeper.yml` eliminate concurrent `DIRTY` PR storms and `automerge` races** (GitHub autonomy & RSI, 4 Dec 2026).
    *Broke:* 4 of 6 open PRs (`#615`, `#602`, `#585`, `#582`) turned `DIRTY` because 40 parallel PRs in 13 hours all appended to the same tail of `docs/lessons-log.md`; `checks.yml` `automerge` also failed twice in 24 h on GitHub's transient post-`ready` `not mergeable` race while re-downloading Playwright Chromium (~250 MB) on every game PR. *Worked:* drop-in `docs/lessons/YYYY-MM-DD-<slug>.md` rolled up daily by `tools/lessons-merge.mjs --rollup`, automatic `pr-keeper.yml` (`BEHIND` native update + deterministic append-only conflict renumbering via `SYNC_TOKEN` + merged orphan branch cleanup), Playwright cache + `automerge` retry/`--auto` in `checks.yml`, and automated 24 h telemetry via `tools/github-rsi.mjs` + `rsi-daily.yml`. *Rule:* parallel threads drop new lessons in `docs/lessons/` instead of editing the tail of `docs/lessons-log.md`; `pr-keeper.yml` and `rsi-daily.yml` keep GitHub self-healing without weakening `Ruleset 28565636`.

238. **Review shots must show the top quality tier, and per-pixel patterns beat vertex-colour checkers** (Kitty Winter
    Skate r5, 3 Dec 2026). The r4 shots came from software GL, where the adaptive tier had already dropped to the lite
    snow (no sheen, glints or grain), so the coordinator judged a look players on good phones never see; the shot
    script now pins the top tier, and the lite tier is checked separately. The plaza checker was painted in ground vertex
    colours at about 1 m per vertex, so 2 m tiles came out blurry and stair-stepped; a few lines in the existing snow
    shader (running-bond stones, rounded corners, grout and curb antialiased with `fwidth`, blended to the mean far away)
    is crisp at every distance with no texture. A blocky hash grain (`floor(p * 6)`) reads as pixels on a phone; use
    smooth value noise. Pickups get a screen-size cap against the hero (projected size ratio), not only a near-camera
    fade, and snow tracks skip stone floors.
    Red team the same round (lesson 234 cont.): a camera that only fades props still loses the hero behind walls, so the
    chase cam walks the sight line over the physics height field and cranes up; tutorial shortcuts that complete a step
    for the player (auto-grind near a rail) break "advance only on the real action"; ambient riders must be routed on
    paths checked against the physics layout, or they clip through ramps.

239. **Prove every goal spot is reachable with the game's own physics, and never leave a stuck player alone** (Kitty
    Winter Skate r5, 4 Dec 2026). Letter W of the MEOW quest floated 4.6 m over the halfpipe floor, where the qp walls
    send a rider straight up and back down, so the first quest could never finish; two bowl coins hung 3.5 m over the
    floor. Nobody saw it because no check rode the park. `tests/reach.test.mjs` now flood-fills the ground from the
    spawn with the real ground sampler and runs real `step()` launches over every ramp and bowl (three speeds, boost,
    ollie) against each pickup's own radius; it failed on W and coin 43 before the move and passes after. Guidance:
    the floating stick was invisible until touched and sat 28 px off the thumb; a resting stick ring now shows where
    to drag, and a player who stops touching gets an escalating hint (7 s pulsing stick + "Drag here to skate", 14 s a
    thumb drags toward the goal, 24 s a ring marks the goal), cleared by any press. A bail now says how to land it, and
    three bails in a row save the next landing. *Rule:* every collectible a quest needs gets a physics reachability
    test; a hint that only exists while the player is already doing well is not guidance.

240. **On a potato phone the load budget is mostly bytes and the first shader compile, so paint early and start light**
    (Kitty Winter Skate r5, potato gate, 4 Dec 2026). *Broke:* title at 4.1 s and interactive at 9.3 s on 10x CPU +
    Slow 4G. Nothing was painted until the first 3D frame; a weak phone started at the full tier and needed 3 s of
    warm-up before the adaptive drop; stick input read `clientWidth` every step (a forced layout per frame); unused kit
    modulepreloads spent 21 kB of the bundled feed load. *Worked:* a boot splash painted from the HTML alone (title
    0.3-0.4 s); a CPU probe (the world build is fixed work, > 1000 ms means a potato) starts at the floor tier, and a
    fast window wins shadows back; cached viewport sizes; `compileAsync` only where `KHR_parallel_shader_compile`
    exists (elsewhere it only added 260 ms of main-thread work). Interactive fell to 5.7-6.4 s. *Did not work:* building
    the locked zones in per-frame slices (steps of 20-40 ms at 10x made frames over 50 ms, so interactive got later)
    and a coarser ground (lost in the run-to-run noise). *Still open:* the network floor alone is about 2 s for 317 kB
    (three.js is 187 kB), and the first frame compiles about 30 shader programs, so under 5 s needs a lighter boot,
    not micro-cuts. *Rule:* measure the cold load with a trace (long tasks, GPU waits) before cutting, and check every
    boot change for a thrown error first (a missing `const T` here blanked the game).

241. **"NOT ASSESSED" hid a real ghost click; WARNs under a tutorial dim are a layering bug** (HoloPop + Dish Stack
    P2 round, 3 Dec 2026). *Broke:* HoloPop's panel gate read NOT ASSESSED because the empty-save start flow ends in a
    mandatory pack rip, so no HUD sheet was ever opened; once the plan seeded a returning player's save (`plan.save`),
    the gate failed at once: the veil closed the sheet on the press and the following click landed on the tab under it.
    Dish's 44 ui-lint WARNs were three root causes: 36-40 px controls, margins scaled by `--u` (9.1 px at 412 wide)
    and the goal line sitting under the FTUE dim. *Fix:* a transparent catcher holds the spot for 450 ms after an
    outside close; 44 px controls; a fixed 8 px edge margin; the goal line lifts above the dim while the tutorial runs.
    *Rule:* a NOT ASSESSED gate is a task, not a result: give it a plan (seeded save, skip list) the same round. The red team also scans every painted asset as a contact sheet: a VIP visitor's backpack pin looked like a famous
    franchise ball (repainted as an original badge), and a tutorial ring cut through a stand's name tag (the spotlight
    now takes in the tag).

242. **A looping icon flip is a defect in any frozen frame** (Dish Stack Frenzy, 3 Dec 2026). *Broke:* the Coins
    icon's idle glint and gain pop used `rotateY`, so a screenshot taken mid-flip showed the coin edge-on as a thin
    sliver; every gate passed because none reads icon shape. *Fix:* tilt, scale and brightness only, the face always
    to the camera. *Rule:* idle and feedback animations on HUD icons never use `rotateY`/`rotateX` or `scaleX` towards
    0; a 2x crop of the HUD from a mid-animation shot is part of the visual review.

243. **A quest target the player cannot reach is a soft lock nobody's gate saw** (Sunset Carnival, Larisha, 4 Dec 2026).
    *Broke:* 2 of the 4 cracked coaster joints sat on track stretches 8.5-8.7 m from any walkable spot (weld range
    8.5 m), so the repair stage could not be finished. *Root cause:* targets were placed by arc length along the track
    with no check against the walkable deck; every gate drove the stage by probe (`finishAll`), never by walking.
    *What worked:* move the joints to the two track stretches over the deck (s 10, 15, 189, 193) and a pure flood-fill
    test from the spawn that requires every target inside its action range and the camera's pitch range
    (`prototypes/sunset-carnival/tests/reach.test.mjs`, seen failing on the old spots). *Rule:* every game with placed
    quest targets has a reachability test from the spawn; red-team line "Every quest target reachable".

244. **"High" tier on a phone that reports 8 cores and 6+ GB** (Sunset Carnival, Larisha, 4 Dec 2026: "fps masih
    sangat ngelag, boot sangat lama"). *Broke:* `detectTier` gave mid-range Androids the desktop tier (DPR 2, bloom,
    1024 shadows), and boot ran a hidden aerial render with `readPixels` before the first frame: 9.0 s to first frame
    at 6x CPU. *Root cause:* the perf gate and boot checks ran a desktop context (no mobile UA, no `deviceMemory`), so
    the phone path was never measured. *What worked:* mobile never starts above mid; a 6 s boot window that drops
    quality fast on slow frames, ending with shadows off; a painted splash instead of a blank canvas; the aerial
    "before" shot taken lazily at the opening; `compileAsync` before the loop with a 2.5 s cap; cached tree
    geometry. First frame 9.0-9.3 s -> 3.7-4.0 s at 6x CPU. *Rule:* measure boot and FPS with a phone profile (Android
    UA, `deviceMemory`, cores, DPR 2.75, 6x CPU), never only the desktop default; unit test "mobile 8/8 -> mid".

245. **`-webkit-text-stroke` draws seams on overlapping glyph contours** (HoloPop thread finding on Sunset, 4 Dec 2026).
    *Broke:* the `.pop` reward text showed dark seams inside letters. *Root cause:* the stroke is drawn per contour,
    over the fill. *What worked:* an 8-direction `text-shadow` outline plus a drop shadow. *Rule:* no
    `-webkit-text-stroke` on game text; use a text-shadow outline or `paint-order: stroke fill` on an opaque fill;
    red-team line under "Look for".

246. **Long chores need beats inside them, and a stuck player needs help that grows** (Sunset Carnival guidance audit,
    4 Dec 2026, lesson 232 applied). *What worked:* a stall timer (no move, look, press or hold; walk mode, no panel,
    no tutorial step) escalating at 8 s (goal pill, edge arrow and Hint pulse), 16 s (drag hand over the stick zone
    with "Drag here to walk") and 26 s (the stage hint), cleared by any input; toasts with a chime at 25/50/75% of
    each restoration stage that do not fire for progress loaded from a save; "Need $N" now adds how to earn.
    `tools/guidance-check.js` FAIL -> PASS.

247. **A quality step that resizes the canvas after the frame is drawn presents one blank frame** (NEKO ZOOMIES and
   Paws & Chaos, 4 Dec 2026). *Broke:* a 360x780 shot of the NEKO share card showed the whole 3D room gone (bare page
   colour behind the HUD). *Root cause:* the frame loop called `render()` and then `tunePerf()`; a tier drop calls
   `setPixelRatio` + `setSize`, which clears the canvas, so that frame is presented empty. The share capture's
   `readPixels` stall makes the long frame that triggers the drop, so the blank lands exactly on a key moment; a slow
   phone sees the same white blink on every tier step. *Fix:* step quality first, then draw (both games). *Rule:* any
   code that resizes the renderer runs before that frame's render, never after it. Guard: red-team checklist line.


248. **A tap-to-pounce must lead a toy that is still rolling** (NEKO ZOOMIES, 4 Dec 2026). *Broke:* the 4-mode touch
   audit failed now and then on "the full Purr-Meter starts MEGA ZOOMIES": the third tutorial pounce leapt but counted
   no hit. *Root cause:* `pounceAt` aimed at where the ball was at the tap; the previous pounce had batted it, so it
   rolled on and the kitten landed beside its old spot (more than 1.6 m away), a miss the player also sees as a dead
   tap. Seen in DBG logs: `pounce` set, `welcomeHits` unchanged. *Second cause (reuse mode):* a tap on a ball while the kitten was
   still airborne from the previous (lost-lift) tap fell back to a plain jump, so the pounce was dropped. *Fix:* aim at
   the toy's position after the leap time (velocity times flight time, clamped), and queue a pounce tapped mid-air until
   the landing (0.9 s), per standard 1.5 "taps during an animation are queued, never dropped". *Rule:* a tap on a moving target aims where it will be; an intermittent audit
   FAIL is a bug to reproduce with DBG logs, not a flake to rerun.

249. **A slow phone needs a light tier at boot and a runtime tier that drops the shadow pass** (Paws & Chaos and
   NEKO ZOOMIES potato gate, 4 Dec 2026). *Broke:* both FAILed the potato gate (PR 615): Paws 158-165 draw calls p95,
   NEKO interactive at 11.4 s and frame gaps. *Root cause:* the only runtime steps were DPR and a smaller shadow map
   redrawn every other frame, so the shadow pass (half the draw calls) and per-pixel bump and anisotropic taps on the
   floor and rug (the software-GL frame went 67 -> 34 ms without them) stayed on; a phone that is slow from the first
   second paid the full tier while the monitor waited for two slow seconds. *Fix:* a 3-run CPU micro-benchmark at boot
   picks the light tier (no MSAA, no shadow map, DPR 0.75, half particles, no bump, anisotropy 1, NEKO's tiniest trims
   hidden and coarser orbs); at runtime one second under 24 FPS steps straight to that tier and it turns the shadow pass
   off (casters off, one clearing pass, no recompile). Paws calls p95 165 -> 72, NEKO tris 93k -> 79k, cold title
   0.5 s. *Rule:* the light tier is reachable both at boot and at runtime and removes whole passes, not just pixels.

250. **A second tap where PLAY was must not reach the button that replaces it** (Paws & Chaos, stuck-mode touch audit,
   4 Dec 2026). *Broke:* 1 of 4 stuck-mode runs at 360x780 found the tutorial already on step 2 a second after PLAY,
   the kitten on the table and the tower down. *Root cause:* a press anywhere on the title starts the game; the tutorial
   paw button then appears over the tower, which sits where PLAY was, so the next tap (PLAY, while the title fades)
   fired the paw button. World taps already ignored the first 600 ms after start; the gameplay buttons did not.
   *Fix:* the paw, Pounce and Jump buttons ignore presses in the first 600 ms after the start, like world taps.
   *Rule:* every gameplay control, DOM or canvas, shares the same start guard; the 4-mode touch audit (stuck mode) is
   the check. The NEKO audit script also learned to tap only balls on screen (it once tapped x = -28 px).

251. **An animated WebP cover never animates when Astrocade hosts it under /assets/images/** (thumbnail thread, 4 Dec 2026).
    *Broke:* the owner asked for animated WebP covers on every game; the MCP cover route always lands at
    `/assets/images/thumbnail_<uuid>.webp`, and the web card plays a `.webp` only outside `/assets/images/`
    (live chunk `12m5940c_ay_-.js`). An animated WebP reference upload is refused (`invalid_request`).
    *Worked:* checking the live card rule and one cheap generate_thumbnail test before making 42 covers.
    *Guard:* red-team checklist line "Animated cover". *Rule:* before promising an animated cover, check the final
    `thumbnailUrl` against the card rule; report: `production/market/2026-12-04T1050-animated-webp-cover-check/`.

252. **On a slow phone, boot low and climb; never start sharp and step down** (Dish, potato perf gate, 4 Dec 2026).
    *Broke:* Dish started at DPR 1.5-2 with MSAA and frequent shadow refreshes and stepped down only after 1.5 s of slow
    frames per tier: 12.8 s to interactive, 53 frame gaps over 100 ms. Software-GL frame time tracked the drawing
    buffer size (DPR 1.5 -> 1 cut the cold load from ~12 s to ~4.5 s); CSS loops and MSAA mattered less. *Fix:* boot on
    the DPR 1 floor tier, climb after 2 s of smooth frames (top steps still wait 8 s), stop decorative CSS loops on low
    tiers, refresh the floor tier's shadow map every 24th frame: interactive 4.4 s, 0 gaps, p95 19.9 ms at 10x.
    *Guard:* the potato perf gate. *Rule:* adaptive quality starts at the cheapest tier and earns its way up.

253. **An image with an empty source is a broken-image glyph on the player's screen** (HoloPop recheck, 4 Dec 2026).
    *Broke:* the Prism Box mat prop rendered `<img src="">` when its art key was missing, which shows a broken-image
    icon. *Fix:* an icon fallback when the art is missing, and every `img()` hides itself on `onerror`. *Rule:* every
    runtime image has a fallback; never emit an `<img>` without a real source.

254. **A card that opens between press and lift must not swallow the tap** (Reel & Hatch, 4 Dec 2026).
    *Broke:* one plain-mode touch audit run failed "HOP OFF leaves the belt by touch": the Golden Run ran out on the
    belt and its "GOLDEN RUN OVER!" card hid the HUD after the press but before the lift, so the lift check
    (`elementFromPoint` over the button) saw the card and dropped the tap. Three reruns passed, which hid it. *Worked:*
    the action button's lift also counts while a card is showing (`html.cutting`). *Guard:*
    `STEPS=reel-and-hatch-hopcut.js` presses HOP OFF, opens a card, lifts: FAIL on the old code, PASS on the fix. *Rule:*
    a one-off touch fail is a bug (lesson 229): read the failing shot for what was on screen and reproduce it on purpose.

255. **Cover title keeps the game title's punctuation, colon included** (still-WebP cover rollout, 4 Dec 2026).
    *Broke:* round 2 prompts split "Main: Subtitle" into a main line and a banner, and the designer dropped the colon
    (Candy Cave Vacuum B, Grab and Park A, Dum Biryani A, Paint Peekaboo B, Martabak Master); the coordinator rejected them.
    The designer also invented a chef character on Martabak. *Worked:* the prompt spells the main part with its colon
    visible ("main part \"AMBULANCE RUSH:\" with the colon visible at its end") and forbids extra characters/text; the
    regenerated covers kept the colon. *Rule:* cover title text matches the `list_my_games` title character for
    character, punctuation included; check the colon on the sheet at full size before `set_thumbnail`. Guard:
    `docs/red-team-checklist.md` "Cover title == game title" (punctuation now named there).

256. Cover title must carry the full game title, subtitle included

    - **What broke:** batch 1 of the still-WebP cover rollout (4 Dec 2026) asked the thumbnail designer for only the part
    of the title before the colon. Five new covers (Splash Master #1, Blueprint Builder, Hero Bridge Royale,
    Tiptoe & Hatch, 3D Date Stylist) dropped the subtitle their old covers showed and were published that way.
    - **Root cause:** the prompt template named a short title, and the designer also strips subtitles on its own when
    asked for a "huge, clean" title.
    - **What worked:** prompts that spell the full title, main line plus a smaller subtitle banner, and say "so the full
    title reads exactly ...".
    - **Rule:** the cover's title text equals the `list_my_games` title word for word, subtitle included; check it on the
    sheet before `set_thumbnail`. Guard: `docs/red-team-checklist.md` "Cover title == game title".

257. **The lowest quality tier must actually be lower** (Dish Stack Frenzy recheck, 4 Dec 2026). *Broke:* the guarded
    perf gate read 10.8 fps at 4x CPU; the adaptive monitor had stepped down to its last tier, but that tier still ran
    DPR 1.5 and shadows every 4th frame, so "stepping down" had no room left. *Fix:* a floor tier (DPR 1, shadow map
    every 8th frame), and a step up from a lower tier restores the low-tier cadence: 19.4 fps, p50 3.2 ms, PASS.
    *Rule:* the adaptive ladder ends at a tier that is cheap enough for the slowest phone; read the tier the gate ended
    on, not only the verdict.

258. Dish lite tiers draw with Lambert twins; PBR returns only after an off-thread compile

    - **What broke:** Dish Stack Frenzy's potato cold load reached interactive in 4.3-5.4 s (limit 5.0): software GL spent
    about 0.9 s building 29 shader programs at boot, 13 of them PBR.
    - **What worked:** lite tiers (DPR <= low, boot included) twin every Standard/Physical material to Lambert (copy
    colours, maps, vertex and instance colours, flags, hooks; drop the STANDARD/PHYSICAL defines, per the Kitty lesson;
    metal twins get a darker colour so steel and gold do not wash out pale). Holder fields point at the twin so set swaps
    and pulses keep working, and a new kitchen joins the current tier.
    - **Never a mid-play compile:** climbing out of the lite tiers swaps back to PBR only after `compileAsync` of stand-in
    meshes with the PBR materials has finished under `KHR_parallel_shader_compile`; a GPU without it keeps the Lambert
    look.
    - **Rule:** a cheaper tier's shaders must not cost a hitch when the game leaves that tier; build the next tier's
    programs off the main thread first, or stay.

259. **The first tutorial frame is the game's first impression: one message, a readable hero** (Reel & Hatch, 4 Dec 2026).
    *Broke:* the coordinator's review of Reel's first FTUE step found the hero buried in the borrowed top aura's bolts,
    spiral and shell during the opening Golden Run, a navy dim that turned pale sand grey, "Go to the pier!" beside the
    stick with a "TO THE PIER" chip right under it, and a "STICK ROD" bar with no sign of what it was. All gates passed:
    none of them looks at readability or repetition. *Worked:* the Golden Run shows only the aura's glow, ring, halo and
    motes; the spotlight dim is lighter (0.20 near, 0.34 at the edges); the goal chip goes quiet while the bubble says
    the goal; the rod plate hides during a coach step and otherwise carries the rod icon. *Rule:* review the first FTUE
    frame at 360x780 full size before calling a draft ready; red-team lines "readable", "twice", "meaning".

260. FTUE card and goal line said the same thing; meters looked empty

    - **What broke (coordinator review, 4 Dec):** Dish Stack Frenzy's first FTUE step showed the goal chip "Tap matching
    dishes to stack" and the FTUE card "Tap matching plates to stack!" at once; the hand's "Tap" label sat under the
    fingertip; the soft spotlight edge washed the scene grey; the top HUD read as 6 panels in 2 rows. HoloPop's level
    pill showed an empty grey bar with no number.
    - **Root cause:** each layer was built alone (goal line, tutorial card, hand label, HUD tiles) and checked alone; no
    check looked at what the player reads at the same moment. A bar at 0% has no visible fill.
    - **What worked:** hide the goal line while the FTUE card shows (the card carries the step); hand label absolutely
    beside the wrist, on the side away from the screen edge; a sharp cutout (transparent to 2 px before the radius) with
    a lighter 0.3 dim; Upgrades/Menu as round icon buttons with a nameplate label (labels stay: every control has text);
    the level bar always shows a sliver and "xp/need".
    - **Also:** the stuck-help bubble after the FTUE repeated the goal line word for word; it now gives advice (pick one
    kind; the stack is ready to shelve) in all 7 languages.
    - **Rule:** at each FTUE step and each hint, one message on screen; a hint adds advice, never repeats the goal. Every
    meter shows a fill and its number.
    - **Guard:** `tools/findings-check.js` check `dupe` (tutorial text vs goal text, word overlap >= 0.5, fixture case);
    red-team lines "FTUE step reads once and clearly" and "No empty meters".

261. **A heavy HUD is cut by moving chrome, never by dropping labels** (HoloPop + Dish recheck, 4 Dec 2026). *Broke:*
    findings-check read HUD cover 29% (Dish) and 49% (HoloPop shop) against the 22% bar. *Fix:* Dish's 6-tile nav row
    became one Menu tile beside a kept Upgrades tile (20.5%); HoloPop's tool pills moved into a More sheet, the tab
    bar lost its plate, coins and Starflakes share one pill, VIP joined More in the one top row, and the bubble, Claim
    and open tab got slimmer (21.5%). Documenting 32% as "core-loop content" was rejected by the coordinator: the bar
    is the bar. Every moved control keeps its text label, the FTUE and guidance still point at visible buttons, and
    the touch audits walk the new menu path. *Rule:* compact by grouping rarely used controls behind one labelled
    button and merging counters into one row; never document a WARN instead of cutting; the tutorial and touch steps are updated in the same change.

262. **A two-line clip box needs Indic line height** (Dish Stack Frenzy goal line, ui-lint, 4 Dec 2026).
    *Broke:* the goal line beside Upgrades and Menu wraps to two lines at line-height 1.3 inside a 40 u clip box; Hindi
    and Bengali vowel marks reach above and below the Latin line box, so ui-lint cut them by 2 px. *Worked:* line-height
    1.5 for `:lang(hi)` and `:lang(bn)` on that line (two lines still fit 40 u). *Rule:* any text box that clips at N lines
    sets line-height >= 1.5 for hi/bn; ui-lint already catches it, so run it in all 8 languages before ready.

263. Kitty Winter Skate: the kitty skated through props and props hid her from the camera

    - What broke (owner, 4 Dec 2026): the kitty passed through lamps, trees, benches and rocks, and props between the lens
    and the kitty hid her.
    - Root cause: physics knew only the height field (ramps, walls, boxes) and zone bounds; decorative props (lamps,
    snowmen, gift stacks, benches, pines, the waterfall rock, posts) had no collider, and the skater was a point with no
    body radius. The camera's sight-line check walked the height field only, so the same props never cleared.
    - Fix: every drawn prop registers a solid (`W.solids`, circles and boxes sized to the mesh); the skater has a 0.45 m
    body that is pushed out and slides along (inward speed removed), with a lead-edge check on walls. World shaders
    dissolve pixels on the lens-to-kitty segment (screen dither, same programs); a lens inside a solid slides in along
    the arm (in fast, out slow). Comfort: no camera roll, FOV widening capped at 6 deg, shake translate 0.3.
    - Guard: `tools/hero-visible-check.js` (in `tools/feel-gates.js` as `visible`) steers by real touch into each prop in
    the plan's `visible.visit` and measures hero pixels actually shown (>= 98% of frames), horizontal-ray penetration
    (zero), roll and FOV. Red-team line "Hero never clipped or hidden".
    - Rule: a prop that is drawn is solid unless the design says it is not; visibility is judged on rendered pixels, not on
    a collider list.

264. Floor tiers lose grounding and surface detail: bake them back

    - **What broke:** on Kitty Winter Skate's potato tier (sun shadows off, lite snow shader) the coordinator's review
    found the snowman and skater floating, the lower 40% of the screen as flat snow (dead band), and a heavy top HUD
    (five big panels).
    - **Root cause:** contact grounding and snow detail lived only in real-time shadows and the full snow shader; the
    floor tier switched both off and nothing replaced them. The HUD used 96 px two-line pills for four small controls.
    - **What worked:** contact shade baked into the ground vertex colours under every prop and pine (zero runtime cost),
    a blob shadow under the skater only when sun shadows are off, baked wind drifts, a two-sine ripple in the lite snow
    path, world-fixed twinkling glints (one Points draw), and 64 px icon-over-label chips.
    - **Rule:** every quality tier must keep grounding (a contact shadow for each grounded object) and surface detail
    near the lens; review a floor-tier shot, not only the top tier.

    ## Boot and frame cost found the same round

    - The world build ran Vector3 maths and array allocation per vertex (Mesher.put, chibi merges, `norm4` with a Map,
    spread and sort per skinned vertex) and rebuilt the same decor shapes per spot: inlining the maths, sharing shapes
    and sampling the ground only inside dips cut the park build from ~0.95 s to ~0.55 s at 10x CPU (same geometry,
    checksummed).
    - Splitting the ground into 25 culled tiles cut triangles 141k to 121k but raised main-thread p95: at 10x CPU each
    extra draw call costs more than the triangles it saves. Reverted.
    - A floor-tier phone that won back the full look mid-play compiled a dozen shaders at once (a freeze); the floor
    shaders now stay for the session.

265. Kitty Winter Skate: goal flash pushed MEOW letters under 3:1 contrast on slow CI

    - What broke: CI ui-lint (PR 634, fr 360x640) failed contrast on the MEOW letters and the 0/4 count inside the goal pill
    (2.0-2.8:1). It did not reproduce locally: the slow runner caught the goal's flash animation, whose
    `filter: brightness(1.35)` lightened the purple behind the text.
    - Root cause: the resting contrast was only about 3.0:1 (yellow #ffe066 and pale #d9ecfa on #8a66ec), so any brightening
    animation dropped it under the gate.
    - Fix: darker goal top (#6f4fd6), white unlit letters, flash peak brightness 1.15. Resting contrast is now about 4:1 and
    stays over 3:1 at the flash peak.
    - Rule: text on an animated (flash, pulse, glow) surface must clear 3:1 at the animation's brightest frame, not only at rest.
    Red-team checklist line added.

266. Lambert floor tier: strip PBR defines from material twins

    - **What broke:** Kitty Winter Skate's potato floor tier swapped every `MeshStandardMaterial` for a
    `MeshLambertMaterial` twin. The first version copied `defines` wholesale, so the Lambert program got
    `STANDARD`, which pulls PBR-only chunks into the Lambert shader: the world rendered as a flat fill and the
    skater, ramps and trees vanished, with no console error in the gate.
    - **Root cause:** `MeshStandardMaterial.defines = { STANDARD: '' }` (Physical adds `PHYSICAL`); they are type
    markers, not user data.
    - **What worked:** copy colours, maps, flags and hooks (`onBeforeCompile`, `customProgramCacheKey`), copy
    `defines` minus `STANDARD`/`PHYSICAL`. Look stays the same at 360x780 (vertex gradients and emissive kept).
    - **Rule:** when twinning a three.js material across types, never carry the source type's marker defines.
    Render a std-vs-twin shot pair before trusting a tier swap; "no errors" is not "renders".

267. Kitty Winter Skate r5: a "regression" that was host noise

    - What happened: r5 (d2cbd36) failed the potato perf gate 0/3 and looked like a regression against cdac3dc, which had passed 3/3 earlier in the day.
    - Check: same-period A/B, alternating old/new, 3 runs each (4 Dec 2026 ~05:00 UTC, host slowdown 1.15-1.25):

    | build | first frame ms | interactive ms | p50 / p95 ms | hitches | calls p95 | tris p95 |
    |---|---|---|---|---|---|---|
    | cdac3dc | 4155 / 4214 / 4200 | 5842 / 6146 / 5229 | 14.7-17.4 / 26.0-32.4 | 4 / 9 / 2 | 40-41 | 141k |
    | d2cbd36 | 3616 / 3872 / 4075 | 5489 / 5815 / 6810 | 15.8-16.1 / 27.2-36.8 | 1 / 1 / 4 | 42-43 | 141k |

    - Root cause: the host, not the review fixes. Both builds fail the same way in the same period; r5 adds 2 draw calls and reaches its first frame about 0.3 s sooner.
    - Rule: never compare a perf run with one from another hour. Before calling a regression, run old and new alternating in the same period and compare those.

268. **Fewer shader programs and no layout reads per frame: the lighter boot that keeps the look** (Kitty Winter Skate r5, potato gate, 4 Dec 2026). *Broke:* the first 3D frame still compiled 18 visible programs (46 in all), so interactive sat at 5.3-6.4 s; a flat-shaded crystal compiled its own program mid-play (a >100 ms hitch); the FTUE, combo pill and pointer handlers called `getBoundingClientRect` every frame (style recalcs at 10x CPU). *Worked:* unify programs without changing a pixel: white vertex colours, white `instanceColor` and baked face normals in place of `flatShading` make standard materials share one program (46 to 36, visible 18 to 14; before/after shots 0.8-2.2% pixel diff, all of it hero pose); cache layout rects on resize and refresh them every 15-30 frames; rewrite the mesh merger to read typed arrays straight; bake the ground heights in plain JS at bundle eval, while three.js is still downloading. *Rule:* before adding a material flag (`flatShading`, vertex colours on only some meshes), check it does not split the program set; count programs at the first frame and during play (`renderer.info.programs`), and never read layout inside the frame loop.

269. **Find what the slow frames do before cutting: MSAA, anisotropy and a late shadow compile** (Dish Stack Frenzy, potato
    perf gate, 4 Dec 2026).
    *Broke:* Dish failed the potato gate 3/3 at its DPR 1 floor (p95 27-32 ms, 9-11 frame gaps over 100 ms, one 7.6 s
    interactive). Probes showed three causes: context MSAA (`antialias: true`, about a fifth of each software-GL frame and
    impossible to drop without a new context), 4x anisotropic filtering on every canvas texture (about a fifth more), and
    5 shadow-depth shaders compiled mid-play at the first shadow refresh after the tray was dealt (frame 24, ~2 s in).
    *Worked:* context without MSAA; every tier draws into one offscreen target (4x MSAA above the floor, none on it, light
    FXAA in the blit, same scene shaders on every tier); anisotropy 1 on the floor tier, 4 above; floor DPR 0.75; one
    extra shadow refresh on frame 2 so the depth shaders compile at boot. *Rule:* before cutting quality, probe the slow
    frames (renderer.info.programs before/after, shadow flag, render ms, per-texture filtering); a tier that must shed
    MSAA renders through a target; every caster's depth shader compiles before the first second of play.

270. **No text stroke on a see-through fill** (HoloPop title, Larisha's eye, 4 Dec 2026). *Broke:* the "HoloPop" logo
    showed thin lines inside the H, o and P. *Cause:* `-webkit-text-stroke` on gradient text (`color: transparent`,
    `background-clip: text`); Baloo 2's glyphs are built from overlapping contours, and a stroke draws every contour,
    so the joins show through the transparent fill. Strokes with `paint-order: stroke fill` on an opaque fill hide
    them. *Fix:* the outline is four 2u drop-shadows around the glyph alpha, no stroke. *Guard:* findings-check FAILs
    any visible text with a stroke that is not stroke-first under an opaque fill. *Rule:* outline gradient text with
    drop-shadows; any stroke on text is `paint-order: stroke fill` with an opaque colour.

271. **One target, a timebox, then decide** (studio process, 4 Dec 2026).
    *Broke:* a thread polled perf on a noisy cloud host for about 2 hours, a cover was regenerated because its title was not checked against the game's exact title first, and the Reel & Hatch boot fix looped without progress. *Worked:* one measurable target and a timebox per brief; stop after 30 minutes stuck with one recommendation; the real-phone check decides perf on a noisy host; pre-check inputs before generating. *Rule:* `.claude/rules/thread-efficiency.md` 8; two rounds without progress means decide, not loop.

272. **A slow phone pays for texture uploads and serial layout reads before its first frame** (Paws & Chaos and NEKO ZOOMIES, potato gate, 4 Dec 2026). *Broke:* interactive sat at 5.2-7.5 s on a 1.5-2.8x busy host; the first commit after the first 3D frame waited ~0.5-0.9 s on the GPU (program links plus uploads of 512x512 and 1024x320 painted canvases), and `fitTitle` reset and re-measured three title lines one at a time (three forced layouts, ~170 ms at 10x CPU). *Worked:* at the potato tier the PBR materials get Lambert twins (NEKO ~0.7 s sooner, interleaved A/B), flat-shaded parts get baked face normals so they share the smooth program, painted canvases of 256x256 or more are drawn at half size (`canvasTex` scales its context, so draw code is unchanged), and text fitting batches all writes, then all reads, then all writes. *Rule:* on a light tier, shrink generated textures and program variants before the first frame; never interleave style writes and layout reads in a loop; judge cold load against the reference run on the same host, never a single run.

273. Reel & Hatch: stuck helper, fail fix card, boot order (4 Dec 2026)

    - What broke: the guidance gate read FAIL on Reel; the game had an always-on hint but no stuck detector, and the
    lost-egg card ("EGG LOST! Into the sea!") gave no fix and no retry. The gate had no guidance plan for Reel, so its
    goal check also missed the coach bubble and mission pill.
    - Fix: `#stall` helper (8 s idle pulses the current goal, 18 s grows with a bobbing hand, any touch/key/move clears
    it); the lost-egg card says "Train Speed on the treadmill, then run home" with a TRY AGAIN button; plan
    `tools/gates/guidance-plans/reel-and-hatch.json` (goal selector, real fail via `window.__rhFail`). Gate 7/7 PASS.
    - Boot: the harness fetched three.js twice (game.js imported the CDN URL, the page preload was rewritten); the entry
    now imports the URL the page preloads. Ghost fishers, creature/monster/card shader warm-up and hotbar art moved
    after the title. Potato title-ready 10.9 s -> 9.1 s; TTI <= 5 s is still FAIL.
    - [SEEN 2026-12-04, draft play page]: Astrocade runs the game in a sandboxed `srcdoc` iframe (no same-origin) with
    game.js inlined as one classic script; the other uploaded js files are not served, so a lazy chunk or a separate
    title chunk cannot download ahead of game.js.
    - Rule: every game with a fail state names it in its guidance plan (`fail` expression through the real code path),
    and a game without a guidance plan is NOT ASSESSED, never trusted as PASS or FAIL.

    ## r7 follow-up (same day)

    - Reuse-mode "HOP OFF 2.8 s" flake: instrumented 3 runs (bAct pointerdown -> shim click at +450 ms -> promptTick ->
    treadOff) all acted in 700-760 ms. The failing run exceeded the audit's 2 s wall budget because the main thread
    stalled on a 1.6x slow host (the shim's 450 ms timer cannot fire during a long task); no input was lost.
    - HUD cover 23-26% when standing still: the new stuck helper added a second card with the same words as the hint card,
    and the Lucky pill showed on the pier while standing. Fix: the stuck helper pulses the existing hint card when it
    already names the goal; Lucky hides while standing still. Rule: a new overlay that repeats on-screen text reuses
    that element instead of adding another; re-run the HUD cover check after any new HUD element.
    - Correction after more runs: the Hop off miss also hit held mode, and its diagnostic showed `cut: true, hit: cv`. A
    short action beat had started between the audit's "no beat" check and its tap, so the press landed on the canvas
    under the hidden HUD and was lost. That is a real game defect (beats must never block input). Fix: during an action
    beat, a press on the action button's spot still triggers the action. Red-team line "Beats never eat a tap".

    ## r7 addendum: messages stacked at the tutorial's end

    - What broke: one reuse touch run read the resting HUD at 23% (max 22%). The resting HUD sits near 21%, and the Tide
    Vault toast fired on the very frame the tutorial ended, on top of the tutorial's own cards.
    - Fix: the vault starts silently and is named 20 s later, once no card, beat or panel is open (one message at a time).
    - Guard: red-team line "One message at the tutorial's end".

274. **A hand-rolled matrix pass skipped SkinnedMesh.updateMatrixWorld: the hero vanished and every gate passed** (Reel & Hatch, 4 Dec 2026).
    *Broke:* the potato round replaced three.js's per-frame `scene.updateMatrixWorld` with a visible-only walk (`visMat`). It recomputed `matrixWorld` but not what `SkinnedMesh.updateMatrixWorld` adds (`bindMatrixInverse` for `bindMode: "attached"`). Once the hero walked, his skin was drawn ~11 units from the rig: only the aura dome stayed on the treadmill. findings, joystick, FTUE and the touch audit all passed because they read the game's position (`PLAYER.pos`), never the drawn mesh; the coordinator's eye caught it. *Worked:* `visMat` refreshes `bindMatrixInverse` for attached skins (and the camera's view matrix, as before); a new findings check `herodraw` samples the hero's skinned vertices (`getVertexPosition` + `matrixWorld`, what the GPU draws) after the start flow and after a walk and FAILs when they sit > 2.5 units from the hero root. It FAILs the broken build (11.03) and passes the fix (1.12); self-test fixture added.
    *Rule:* replacing a three.js engine pass means repeating every subclass override it skipped (SkinnedMesh, Camera, LOD); a gate that judges the hero must look at the drawn mesh, not the game's position. Every game with a third-person hero sets `heroMesh` in its gate plan.

275. **A calm HUD at 35% with three labels stacked mid-screen** (Reel & Hatch r4 review, 4 Dec 2026).
    *Broke:* the context HUD hid itself while walking, so the findings shot (taken while moving) read 14% and passed, but standing still or on the treadmill every row showed: cash, speed, quest, festival, Lucky and a 2x2 tile grid, plus a Golden Run banner, a toast and a world tag stacked in the middle and the hint, plate, HOP OFF and a dimmed CAST around the stick. *Worked:* speed lives inside the cash pill, the festival is a one-line chip, tiles are one 46 px labelled column, Lucky shows by the water, the belt counts as busy (menus wait), Golden Run uses the top event chip, tags step aside from toasts by a wide band, the action button takes the cast slot when there is no cast, a plate yields to a hint. Cover 38.5% -> 11.8% on the belt, 21.8% standing by a station (findings DOMCHK metric).
    *Rule:* measure HUD cover in the calm state (standing still, every unlock), not only while moving; the Reel touch audit now checks <= 22% standing still after the tutorial and on the treadmill. One message owns the middle of the screen at a time.

276. **An animated title line can pass ui-lint by luck of the animation phase** (Reel & Hatch, 4 Dec 2026).
    *Broke:* the HATCH logo line (squash-bounce up 6 px and scale 1.1 plus a 7 px letter wave) reached into the REEL line; ui-lint caught it in vi at 360x640 on one run after many clean runs, because it only fails when the snapshot lands on the bounce peak. *Worked:* 14 px margin above the bouncing line, ui-lint 0 FAIL. *Rule:* leave room for the full travel of any looping title animation (sum of translate, scale growth and wave), not for its rest pose; a ui-lint FAIL that appears "randomly" on an animated element is real.

277. **World tags with countdowns rewrote innerHTML on the same tick and forced a layout each: potato spike once a second** (Reel & Hatch, 4 Dec 2026).
    *Broke:* potato play p95 36.8 ms with 5 gaps > 100 ms. Per-system timing at 10x showed `nbUpdate`/`farmUpdate` spikes of 13-25 ms once a second: every egg tag's countdown changed on the same second, each rewrite was `innerHTML` (HTML parse + style invalidation) and the own-farm tag then read `offsetWidth` right after style writes (one forced layout per tag). *Worked:* a shared `tagSet` that builds the tag once and then only sets the countdown text node, tag sizes read from the existing ResizeObserver cache (`_w`/`_h`), colour set only when it changes; plus a visible-only matrix walk and the hero's look-only pose once per frame. Gate p95 36.8 -> 32.6 ms, gaps 5 -> 2 (same host class). Guard: `prototypes/reel-and-hatch/tests/tag_textnode.test.mjs`.
    *Rule:* per-frame or per-second DOM updates write a text node or a transform, never `innerHTML`; never read `offsetWidth`/`getBoundingClientRect` inside a frame loop after a style write (use a ResizeObserver cache); timers that tick together are a once-a-second spike on the potato.

278. **A gate result must say what it could not see** (daily RSI loop, 4 Dec 2026).
    *Broke:* in 24 h six findings were gates that passed or said NOT ASSESSED on things they never drove (event-opened panels, canvas tutorials, gestures the flow never makes, skipped start taps, a one-argument helper bug), and three framing defects reached coordinator review. Backend: CFG 3478718458 dropped the `featured` row and `featured_min_p50`; feed CFG 1881526868 left the guest payload. *Worked:* red-team lines "Gate blind spots" and "every view the player is left in"; brief CONTEXT names digest rows; playbook §0.1 marked the removed keys. *Rule:* every gate result lists its blind spots and they are checked by eye; a removed backend key is marked gone or `[UNKNOWN]`, never kept as a target.

279. **The findings gate now boots every game in the host's cross-origin frame** (4 Dec 2026, after the Paws & Chaos / NEKO ZOOMIES light-tier crash, drop-in 2026-12-04-sandbox-window-walk). *Broke:* every gate served the game same-origin and top-level, so a walk that read a property of the host's parent window could not fail there. *Worked:* `tools/findings-check.js` `sandbox` loads the game in a sandboxed iframe on another origin with the CPU 10x slower (adaptive tiers step down as on a slow phone), then runs each `plan.sandboxTiers` expression in the frame and needs zero errors and a live loop after each. It reproduces the old Paws build's `SecurityError` at boot and passes the fixed one; Dish Stack (PBR, Lambert, climb, floor) and HoloPop pass. *Rule:* a game with tier-only code paths lists them in `sandboxTiers`, so each one is booted in the host's frame before a draft is called ready.

280. **A light-tier walker crashed the game in the host's sandboxed frame** (Paws & Chaos and NEKO ZOOMIES, 4 Dec 2026). *Broke:* `setLambert` re-pointed material fields by walking the game object two levels deep; one field held a listener list with `window`, so the walk read `isMaterial` on the host's cross-origin parent frame and threw `SecurityError` at start, on phones in the light tier only. Every gate runs the game same-origin, so all gates passed; Larisha's own play found it and an Astrocade wish patched it before publish. *Worked:* walk only plain game objects (skip `Window`, `EventTarget`, DOM nodes, typed arrays; wrap each read in try/catch); a check that loads the game inside a sandboxed, cross-origin iframe at the light tier reproduces the old crash and passes the fix. *Rule:* never walk arbitrary object graphs at runtime; when a tier-only code path is added, boot that tier inside a sandboxed cross-origin iframe before calling the draft ready.

281. **Skipping the tutorial skips the dim, not the help; hints must be visible to the gate** (guidance-check on
    HoloPop + Dish, 4 Dec 2026). *Broke:* HoloPop: after Skip on step 1 nothing guided the pack rip, and the Skip press
    itself counted as "move done", so the early hand never came; no mode had a stuck detector; a lost duel gave no
    reason. Dish: the out-of-trips card had no fix and hid the trips upgrade until affordable; the idle hand never
    escalated. Both games' new hands and spotlights were 0x0 anchor boxes, so the gate could not see them. *Fix:*
    HoloPop: stuck help in every mode (6 s goal pop + control pulse, 12 s hand, 22 s spotlight + one sentence; right
    after a skip the hand is up at once and the spotlight comes at 12 s), Skip resets the "move used" flag, a duel loss
    names the lost lane and the card that wins it plus one Try again. Dish: "N dishes left", one how-to line, Extra
    Trips always shown with how to earn it, a spotlight + tip after 15 s idle. The visible parts carry `hint|guide`
    classes, the tip is clamped on screen and the loss line wraps. Both PASS guidance-check with escalation. *Rule:*
    every guide element that has a size carries a `hint|hand|guide` class (an anchor box of 0x0 is invisible to the
    gate); every tip is clamped inside the screen; check the fail screen by eye at 360x780.

282. Stale sweep drafts sit unpublished when a worker hits a usage limit

    - What broke: the 2 Dec lost-lift sweep saved fixes for Paint Peekaboo, Grab and Park and Prop Heist, then its workers hit the weekly limit; the drafts sat unreviewed for 2 days while players kept the dead-tap build. `unpublished_edits` also stays true after a publish (Ambulance Rush), so the flag alone misleads.
    - What worked: list_versions shows exactly which saves follow the published version; capture the live host shell and drop the draft files into it to audit a live-only game in all 4 finger modes.
    - Rule: a sweep that stops early lists every saved-but-unpublished draft in its report and memory; the coordinator checks list_versions (not only `unpublished_edits`) when it audits pending updates.

283. **Paint a static title before any script runs** (HoloPop + Dish, potato perf gate, 4 Dec 2026). *Broke:* both
    games showed nothing until three.js and the bundle had run: title at 2.7-2.9 s on the potato profile (budget 2 s).
    *Fix:* a splash in `index.html` (the game's own logo or name and a CSS loading bar, game palette, no script) that
    the game's HUD replaces (HoloPop) or removes after the first rendered frame (Dish): title at 0.4 / 0.8 s. *Guard:*
    the potato perf gate's title budget. *Rule:* every game's first paint is plain HTML/CSS in `index.html`.

284. Sunset Carnival: cheering guests raised their arms behind the head

    - **What broke (Larisha, 4 Dec 2026):** when guests raised both arms (cheering, coaster drops), the arms went too
    far back and the pose looked wrong.
    - **Root cause:** the guests face -z and the arm hangs down -y, so a positive x rotation lifts the arm forward. The
    cheer used rx = -2.9 (and the shoulder clamp allowed -3.0 to 0.9), so raised arms swung up past vertical and ended
    behind the head. The clamp itself had the joint range backwards: it allowed a 172 deg backward swing and capped
    forward flexion at 0.9 rad.
    - **Fix:** `armPose()` in visitors.js. Raised arms go up about 11 deg in front of vertical (17 deg while clapping),
    in an open V that clears the face. Shoulder range: forward flexion up to 3.0 rad, backward extension at most 0.9 rad.
    - **Guard:** `prototypes/sunset-carnival/tests/armPose.test.mjs` checks that raised arms point up and in front, and
    that no pose leaves the shoulder range. Red-team line: "Raised-arm poses" (render front and 3/4 views; a hand
    must never end behind the head).
    - **Rule:** clamp a joint range against the rig's facing axis and check it with a test. A clamp that is merely
    symmetric-looking can hide a reversed range.

285. **Measure a boot idea on the potato cold load before building it: three "obvious" cuts were slower or noise** (Sunset Carnival, 4 Dec 2026).
    *Broke:* cold-load interactive stayed 5.0-6.4 s (budget 5.0). Timeline at 10x: game code runs at ~1.95 s (it arrives with three.js, so nothing can overlap the download), the park builds in ~1.6 s, shader compile + first picture + software-GL shader finish ~1.6 s. Revealing the park a few shaders per frame was ~1 s slower (each extra frame pays a ~30 ms commit/readback), deferring far scenery and hiding point lights changed nothing, stripping low-tier textures gave only ~0.25 s, and pre-drawing shaders mid-build with an all-seeing camera added 14-50 mismatched programs (programs are only final after the low-tier merge) and was slower. *Worked:* an in-game reach test (`tests/reach-live.js`) that walks to every quest target with real touch around the game's own colliders: 21/21 now, and it fails on the build before the far-joint fix (joint at x 20.4 out of reach).
    *Rule:* time each boot phase with `performance.now()` marks under the potato cold load and A/B new ideas over at least 3 interleaved runs before committing them; programs warmed before the scene is final must match its final cache keys or they cost more than they save.

286. Sunset Carnival: random 100-133 ms play gaps on the potato gate are host jitter, not game work

    - **What broke:** the potato perf gate's play phase sometimes reported 1-2 gaps over 100 ms and p95 near 29 ms.
    - **Root cause (Chrome trace + CPU profile + per-frame WebGL counters, 10x CPU):** the gap frames had no GC
    (scavenges <= 7 ms in total), no layout, toast or save work, and no shader compile (40 programs, unchanged).
    Both the frame's JS (25-34 ms vs 13-15) and the wait for the software-GL readback (50-70 ms vs ~32) doubled
    in the same frame. That is host preemption multiplied by the 10x throttle. The fixed reference showed the same
    thing (a 150 ms gap at 9 ms of main-thread work). A few small canvas textures and about 10 geometries upload
    on first sight during play, but the gaps did not line up with them.
    - **What helped:** fewer triangles in view gives more headroom (hiding 72k of 97k triangles: max frame 34-51 ms
    down to 23-27 ms). The rides (carousel horses, ferris cabins, coaster train and lap bars) had
    `frustumCulled = false` and were drawn every frame. They now cull against one fixed sphere over their whole path.
    - **Result:** the official gate ran 3/3 with play PASS (last run: p50 14.2, p95 18.8, 0 gaps, reference healthy,
    hostSlowdown 1.13). The cold load still FAILs (5150-5657 ms > 5000).
    - **Rule:** before cutting work, check whether the reference hitched in the same run and whether the gap frame
    doubled both JS and GPU time. If both doubled, re-run instead of micro-cutting. The guard is a red-team line
    ("Moving rides cull").

287. Dish Stack Frenzy: blurry and stuttering on a weak phone (4 Dec 2026)

    - **What broke:** on her phone the game looked blurry and small and stuttered now and then.
    - **Root cause:** adaptive quality booted at the floor tier (DPR 0.75 + FXAA) and climbed only on sustained >= 57 FPS,
    so a weak phone never left the blurry tier; every tier switch (setPixelRatio, material swaps, texture re-uploads)
    was itself a hitch mid-play.
    - **Fix:** fixed DPR min(devicePixelRatio, 2) from the first frame, tier fixed at boot, the runtime monitor only toggles
    particle lite mode; UI scale x1.15 with text refit after fonts load.
    - **Rule:** never start below native sharpness and never swap resolution or materials mid-play; cut cost by draw calls,
    not pixels. Red-team line: "a weak phone shows the game sharp from the first frame".
    - **Also this round:** Menu "Reset progress" (tap twice) wipes the host save and reloads to the FTUE (verified: ftue 1,
    coins 0, muted false after reload); default volume 100% (owner rule in CLAUDE.md).
    - **Reset follow-up:** the first reset called `location.reload()` and she got an error on her phone right after the
    second tap; the host frame does not allow a reload. Rule: never reload or navigate the page from game code; a reset
    rebuilds state, scene and FTUE in place. Red-team line added.
    - **Fever tint:** she disliked the whole screen turning yellow in Fever (edge glow overlay + warm light lerp). Rule: a
    mode state is shown on its HUD control (glowing pill, countdown) and in effects at the action, never as a
    full-screen colour wash. Owner-complaints line added.

288. **Tap on lift with a 10 px swipe split; one tap moves one item; trays clear the tallest item below** (Dish Stack Frenzy, 4 Dec 2026).
    *Broke:* (1) Espresso ghost touch: a nest rule pulled a second cup on every espresso tap, and gameplay acted on
    `pointerdown`, so a swipe that started on a cup picked it; the 31 px fallback circle was larger than a small cup.
    (2) The open Upper Tray floor (y 0.96) sat under the tallest lower dish (crystal top 1.026), and the closed tray stuck
    12 cm out of the island front. (3) No tap/drag threshold and no velocity: every swipe began with a pick, and a quick
    flick read as a tap. *Worked:* a gesture per press: a world tap fires on the lift, on the next press or after 220 ms
    still; moving past 10 px turns it into a swipe that picks nothing; a swipe shelves on 36 px up or on a flick
    (>= 0.5 px/ms over the last tracked moves, since a CDP/Android lift can carry a stale point); the espresso nest rule
    removed; the tray rises by `lift * trayK` and sits 0.06 inside the island when closed; fallback radius capped at the
    projected dish radius + 4 px. Proof: `/tmp` input bot (burst 10/10, swipe from a dish = shelf only, flick = shelf,
    lost lift = one tap, 6 px jitter = tap), 4-mode ghost-steps audit all ok, ghost/findings PASS, unit test "upper tray
    clears every lower dish". A flick test driven by CDP awaits measured 0.1 px/ms (each await ~100 ms on the host), so a
    velocity test is driven in-page with timed synthetic pointer events. *Rule:* CLAUDE.md "Swipe and slide are exact";
    red-team lines for swipe-from-item and tray-vs-tallest-item.

289. **A long press must fire a button once; a pause ends the followed finger** (Dish Stack Frenzy, 04 Dec 2026).
    *Broke:* holding a buy row or the Sound tile about 1 s bought two levels or toggled twice. The lost-lift shim clicks a
    button at 450 ms; the real lift (or its click) then fired again, because the 450 ms `lastTap` debounce had expired and a
    buy row re-renders under the finger, so a per-button flag cannot see the first fire. Separately, a finger kept down
    across an app pause (visibilitychange, no blur) kept its gesture, and moving it after resume swipe-delivered the stack.
    *Worked:* a global press counter (capture `pointerdown`/`keydown`, registered after the shim) and `onTap` fires at most
    once per press; `visibilitychange` and `pagehide` clear the followed gesture. New `tests/ghost-steps.js` failed 4 checks
    on the old build (plain) and passes in plain, stuck, held and reuse.
    *Rule:* tap handlers dedupe per press, never by time alone; any followed pointer is dropped on blur, visibilitychange
    and pagehide. Every game with the shim plus pointerup-or-click buttons gets a long-press (~1 s) check in its audit.

290. Dish Stack Frenzy: notices, assertive share, 10-minute pacing (4 Dec 2026)

    - **Notices hid each other.** A late toast was cut to 0.35 s by a higher-priority one (unreadable), and a toast and a
    floating Share chip overlapped at 360x780. **Fix:** one placer (`freeY`) moves a toast past anything it would cover
    (HUD, labels, banner, combo, slam, tutorial card, hand, action bar), re-placed when a banner hides; a toast always
    stays >= 1 s. Guard: burst test (every notice at once, 360x640 and 360x780, rect overlap = FAIL) in the red-team list.
    - **Share must be assertive but dismissible.** The chip was easy to miss. **Fix:** a Share sheet with the card preview,
    big Share and Later opens after the celebration of a new best, mega stack or fever end (mega and fever spaced 90 s);
    never auto-shares; Later, Close or a tap outside closes it. The end card keeps its big Share button.
    - **Pacing.** An honest bot (0.55 s per tap, 0.9 s per shelf, empty save) showed the same 20 s load rhythm repeating
    with nothing new between unlocks the player had to find. **Fix:** a rotating load goal with coins on every load from
    the 2nd (stack N of a kind, 3+ stacks, a 5-stack, clear with trips left), a two-wave rush every 3rd load in every
    kitchen, and the Kitchens or Upgrades sheet opens once per session when first affordable. Each plan now carries a
    0-10 min timeline in 30 s rows from the bot run.
    - **Rule:** the CLAUDE.md block "Every game, from her Dish Stack Frenzy feedback" holds all of today's rules.

291. Dish Stack Frenzy: taps that the player did not make (4 Dec 2026)

    **What broke.** On draft 01M90XAD6WKAD1N8CWMKZ3HZJP Larisha saw buttons "tap themselves" and asked for taps that are
    1:1 with her thumb.

    **Root causes.**
    1. The share, upgrade and kitchen sheets (and the load card) now open by themselves at a load break, often while the
    player is tapping. The browser's compat `click` after a touch is sent to whatever element is under the finger at the
    lift; `onTap` also listened to `click`, so a press that began on the play area and lifted on the new sheet's Share
    button fired Share. A quick tap right as the sheet appeared did the same.
    2. `hitSlot` preferred a dish matching the stack within an 18 px "forgiveness" over the nearest dish, so a tap slightly
    off a dish could take its neighbour, and the 45 px radius let empty table taps take a dish.

    **Fix.** `onTap` fires only for a press that started on that element (`downSeq === pressSeq`; keyboard clicks keep
    their own key press); a panel or card that opens arms a 0.3 s guard (`armPanelGuard`) during which a pointerdown starts
    no tap. `hitSlot` takes the nearest dish within its own visual radius (27 px at 360 wide, scaled), nothing else.

    **Guard.** `tests/ghost-steps.js` step 10 (press before a sheet opens, quick tap as it opens, card under a busy thumb)
    and step 11 (taps 12 px off a dish take that dish), run in all 4 finger modes. Red-team line "Nothing pops up under a
    busy thumb". Rule in `CLAUDE.md` ("A tap comes only from the player's thumb, 1:1").

    **Next games.** Any self-opening UI arms the guard; never pick a world target other than the nearest one.

292. Dish Stack Frenzy: very light on a potato phone (4 Dec 2026)

    Owner ask (Larisha, 4 Dec 2026): "aku mau keseluruhan game ini sangat ringan di hp kentang".

    - **What cost the frame:** GPU fill, not JS. A trace at 10x CPU showed script ~15% of the main thread and the rest
    `Commit` (waiting on the GPU); DPR 1 halved the frame gap against DPR 1.5. The game drew the scene into a half-float
    offscreen target at full DPR (2) and then blitted it to the screen: a whole extra full-screen pass plus a 720x1560
    half-float buffer, for a blit that by then did nothing (the FXAA floor tier was already gone).
    - **Fix:** render straight to the canvas (context MSAA chosen once at boot, off at DPR >= 1.75); the 3D scene is
    capped at DPR 1.5 on phones (`quality.maxDprTouch`), the DOM HUD stays native-sharp; the low tier (cores <= 4,
    memory <= 3 GB, or an entry-level GPU by renderer string) also drops the shadow map entirely (about a third of the
    software-GL frame, invisible at phone size), the vignette and mote overlays. The tier is chosen once at boot.
    - **Rule:** before cutting resolution, check for a pass that no longer earns its cost (offscreen target + blit).
    Measure with a trace (`Commit` vs `FunctionCall`) before touching JS.
    - **Guard:** `tools/perf-gate.js` already FAILs a drawing buffer above DPR 1.5 at 360x780; it caught this (1,123,200 px).
    - **Stale plan:** `tools/gates/plans/dish-stack-frenzy.json` sandboxTiers called `__game.wantLambert`, which no longer
    existed; tiers in a plan must match the game's current hooks (findings sandbox now forces pbr, lambert, low).

293. Dish Stack Frenzy: dishes poking through the rack (4 Dec 2026)

    Owner report (Larisha, 4 Dec 2026): "kamu gak fix piring ijo yang nembus ujung tray?" (the green bowl pokes through
    the tray's edge, and it had not been fixed).

    - **Root cause:** every dish type was put on the same slot centre, whatever its size and tilt. A tilted plate's front
    edge dipped 0.06-0.09 below the rack floor, a front-row bowl's rim reached 0.02 past the front rail's inner face, and
    the tall front rails (lower rack 0.28, upper tray 0.21) cut the front row's dishes along a straight line, which reads as
    clipping from the game camera.
    - **Fix:** `restPos(type, slot)` lifts and pulls each dish in from its own swept-profile box (`dishBox`) against the
    rack's inner faces (`rackBox`), cached per type and slot; the front rails are lower (lower rack 0.14, upper tray 0.11)
    and the lower rack's front rail sits 0.1 further out.
    - **Guard:** unit test "every dish type rests inside the rack walls and above its floor in every slot"
    (`prototypes/dish-stack-frenzy/tests/logic.test.mjs`), seen failing on the old placement (floor and front wall) and
    passing after. Red-team line: front-row dishes show whole above the rack rail.
    - **Rule:** placement of objects of several sizes in a container is checked per size against the container's inner
    faces, not per slot centre; and a fix the owner reported must be confirmed against her own screenshot before it is
    called done.

    ## Same round: stutter on her phone

    - **Cause:** the stack's sway angle was stepped by the fixed 60 Hz rules and drawn as-is, so on a 90/120 Hz phone
    screen it moved on every other frame (a visible judder on the most-watched object).
    - **Fix:** keep the angle before each rule step and draw it interpolated by the leftover time (`drawA`); ambient
    sparkle picks a slot without allocating an array per frame. Camera and lerps were already scaled by real dt, dt is
    clamped to 50 ms after a resume, and the loop is rAF-only.
    - **Rule:** anything moved by a fixed-step simulation is drawn interpolated between steps.

294. **A session-end card holds one more step without losing its buttons at 360x640** (Dish Stack Frenzy, 4 Dec 2026).
    *Broke:* adding the record line, the next-kitchen bar and tomorrow's gift to the wrap card pushed Next Load and Share
    off the card at 360x640 (ui-lint FLOW: 14 FAIL, buttons squeezed to 4 px and clipped in all 8 languages). *Worked:*
    Coins and This week side by side, the advice line and tomorrow's line hidden under 700 px height (the bold near-miss
    stays), and a ui-lint FLOW (`prototypes/dish-stack-frenzy/tests/wrap-flow.js`) that opens the fullest card: 0 FAIL.
    *Rule:* every end card change is linted with a FLOW on its fullest state at 360x640 (CLAUDE.md "Always one more step in
    view").

295. Dish Stack Frenzy: Arabic flips text only; share at peaks; threads need evidence (4 Dec 2026)

    - **What broke:** Arabic mirrored the whole HUD (root `dir=rtl`, action bar and chips swapped). Owner: only the text
    should read right-to-left. **Fix:** root stays `dir=ltr`; a `txt-rtl` class gives every element
    `unicode-bidi: plaintext` (each text picks its own direction, punctuation lands right) with `text-align: left`.
    Long Arabic labels now overflow to the left, so ui-lint caught "Trips left" covering its icon: shorter string.
    - **Share:** a Share chip springs in on the wall under the HUD for 6 s after a new best stack, a mega stack or the end
    of Sparkle Fever; the card got a ribbon with the moment, sun rays, sparkles, a big stack number and "Can you beat
    it?"; the wrap card's Share is a full-width breathing button with the best stack.
    - **Multi-threading:** Blob workers and OffscreenCanvas work in the sandbox; SharedArrayBuffer does not (no COOP/COEP).
    Measure the candidate first: save, logic and share composition cost under 3 ms together; the WebGL frame read cannot
    leave the main thread. Evidence: `production/qa/evidence/dish-stack-frenzy/alive-share-2026-12-04/multithread.md`.
    - **Also found:** the wrap card title touched the top edge (padding-top 0 for head-banded modals); a helper named like
    an existing method (`countUp`) silently replaced it and threw every frame. Boot smoke with zero errors caught it.

296. Dish Stack Frenzy: z-fighting, stack clipping, full-shape taps, fast taps (4 Dec 2026)

    Owner words: "z-fighting, yang nembus, area tap barang full bentuk"; "tap super responsif di tap super fast, pemain
    jago kesel kalo tap delay".

    ## What broke and why
    - **Z-fighting.** Camera near plane 0.3 with the scene ~9 units away wasted depth precision (phone GPUs have 16-24 bit
    depth). The coloured rim band was a second lathe a hair off the body. Box panels shared faces: island panels with
    their side columns, the tub floor/ceiling strips with the tub walls, the upper-tray wires with the tray plate, the
    herb pot body top 5 mm under its rim. Stacked dishes sat on the exact plane of the tray pad and shelf.
    - **Clipping.** Stack steps were set by eye: crystal glasses (0.40 step, 0.54 nest depth) and espresso cups (0.10 /
    0.06 alternating, 0.20 depth) went into the one below; cabinet piles sank 1.5 cm into the liner.
    - **Tap area.** A 27 px circle around the dish centre: a tap on a plate's rim or a mug's handle missed.
    - **Fast taps.** DOM buttons kept a 450 ms global time window from before the press counter existed, so two quick
    presses on different buttons (buy, buy) lost the second.

    ## Fix
    - `fitCamera` sets near = 0.25 x camera distance, far = distance + 30; rim band material `polygonOffset` (-1, -4);
    boxes tucked 1 cm into each other and recessed 3 mm; objects rest 4 mm above floors.
    - `STACK_DY` from each profile's nesting depth (crystal 0.56, espresso 0.21); unit test checks the cross-sections of
    every type at every stack step and pile step.
    - `hitSlot` raycasts the instanced dish meshes (front-most rack dish wins), falling back to the radius in gaps.
    - `onTap` drops the time window; the press counter alone keeps one action per press.

    ## Checks
    - Unit test "a stacked dish never pokes through the one below it".
    - In-page coplanar detector (visible overlapping triangles in one plane, ray-checked) over all 4 kitchens: 0 hits left
    except two 1 cm-apart wire/plate faces.
    - Burst run: 10 taps at 10/s on rack dishes, every touch on a dish fired; rim taps 8/8 pick their own dish; a second
    finger acts while the first is held.
    - Red-team checklist lines: no z-fighting, stacks never clip, full-shape instant taps.

    ## Also found this round
    - Kitchens with an upper tray: with Drop hidden (empty stack), Upper Tray centred mid-screen and covered SHELF IT! at
    360 wide. `placeTray` now puts it on the free side when only one of the pair shows. Red-team line "Bottom bar in every
    state".

    ## Cover finding
    - First CTR covers showed mixed-colour stacks; in the game a stack is always one dish type, so that misleads. The cover
    instruction now names one dish type for the stack, and covers are checked against the core rule, not only the look.

297. **Drag and drop must finish without a lift** (HoloPop Card Shop, 4 Dec 2026, owner ask "boleh drag n drop, buat super interaktif"). *Built:* the counter card drags up onto the visitor to sell and, between visitors, onto a stand to show it; a duel hand card drags onto its lane. Each drop place lights up with a label while a card is in the hand, the card rides the finger with the holo sheen leaning into the move, and the old buttons and taps still work. The sell tutorial step now shows a hand carrying a ghost card from the counter to the visitor and hides the haggle row so its tip never sits on buttons. *Rule:* a drop gesture can never depend on the lift alone, because the Android app can lose it: a card held over its lit place for `dragDwellMs` (450 ms) drops itself, and the next press with a lit place drops there too. The touch audit drags in all four finger modes.

298. SATSET workflow (4 Dec 2026)

    - What broke: 4 Dec work was slow. Full gate suites ran on tiny fixes, the cloud perf host was polled for hours,
    the coordinator reviewed every step, and parallel asks spread work across games.
    - Root cause: no rule said WHICH gates a given change needs, so every fix paid for the whole suite; perf on a noisy
    shared host was treated as a verdict.
    - Fix / rule: `.claude/rules/thread-efficiency.md` 10 (SATSET): tiered QA by change type, full suite once before
    publish, FPS/feel from Larisha's ~1 min phone play, one autonomous thread per game, one end report, playable draft
    in 1-2 h. Gate thresholds unchanged.

299. Dish Stack Frenzy: hidden stack chips, BGM asset, low-GPU tiers and SDK hygiene (5 Dec 2026)

    **What broke (pre-release audit of draft 01M91BDX9YBBTNSR62XPY55ARG):**
    - P0: `#chip-n` (stack value) and `#chip-w` (wobble) never showed. Their `setHidden` calls sat at the end of a `//`
    comment on the Drop line (`game.js`), so they stayed `hidden` all game. Every screenshot review passed because a
    missing element is not a visual defect.
    - P1: music was a procedural scheduler and `fanfare()` restored the music bus to 0.34, not 1.0 (100% volume rule broken
    after the first Fever or vault claim).
    - P1: `lowGpu()` made a second WebGL context at boot, missed Mali-G57/G68/G7x, Adreno 51x-620, IMG, SwiftShader and
    llvmpipe, and the low tier still drew at DPR 2 (1.12 Mpx, potato budget is 631,800 px). No emergency step-down.
    Transparent DoubleSide glass (`matCrystal`, `doorGlass`) drew twice per frame.
    - P1: `askChef()` had no French; `showGameParameters` ran only in edit; the 0.3 s panel guard was armed for every sheet,
    so a fast player's tap on a sheet they opened was eaten; `lib.haptics.start/stop` unguarded and never stopped on
    hide, reset or destroy; font stylesheets blocked the first picture.
    - P2: share failed silently when the host refused the card image; haptic names were not filtered; the kit's
    `triggerOptionalHaptic` called `lib.haptics(kind)` (wrong signature); README said 7 languages; `destroy()` left
    `panel-open`.

    **Fix:** chips toggled on their own line (`!bar || !has`). BGM `bgm_cozy_kitchen` (Astrocade `generate_music`, 34.3 s
    loop, asked 42 s) through `lib.getAsset` after `__load.done()`, gapless `AudioBufferSourceNode` -> `bgmGain` 0.65 ->
    music 1.0; fanfare ducks `bgmGain` to 0.28 for 1.3 s then back to 0.65; Fever eases the track to 1.08x; blur/pagehide
    silence, focus resumes; `dispose()` stops the track. Tier from `gpuName(r.getContext())` + `pickTier()` once at boot
    (low 1.0/1.25, med 1.5, high 2; phones no MSAA; med shadows every 2nd frame) and one emergency step-down (4 s of play,
    two windows < 28 FPS: DPR 1.15, no shadows, lite VFX). `forceSinglePass` on both glasses. `openModal(kind, auto)`:
    guard only for `pumpShare`/`pumpSheets` (and the shift card). Haptic presets filtered (tick|tap|thud|success|warning|error,
    50 ms), spill thud, success on unlock/upgrade/vault, warning on mismatch. Fonts `media="print" onload`, refit on
    `loadingdone`. Kit `triggerOptionalHaptic` now maps to a preset and calls `lib.haptics.play`.

    **Found by showing the chips (ui-lint FLOW `production/qa/evidence/dish-stack-frenzy/chips-bgm-lowgpu-2026-12-05/flow-chips.js`,
    8 languages x 360x640/780, 19 FAIL -> 0):** the tutorial card covered the chips (chips now hide while the tutorial
    shows); in Spanish "Bandeja alta" ran under Drop (the tray button's text now shrinks to its gap); in four-cabinet
    kitchens the highlighted label grew 1.12x into its neighbour in Arabic (no growth with four cabinets, per-label shrink,
    end labels slide inward); white text on the amber Platters fill was 2.36:1 (labels pick dark ink when white is under
    3:1). None of these flows had a stack plus an upper-tray kitchen before.

    **Guards:** `tests/audit-guards.test.mjs` (node, 10 tests: 7 FAIL on the old code) and `tests/audit-steps.js` (browser,
    22 checks: 11 FAIL on the old code). The browser test forces 8 cores / 8 GB: on a <= 4 core cloud host the old code
    never called `lowGpu()`, so the second context hid from the test.

    **Repeat:** a guard for "an element that should appear does appear" (state-driven `hidden` checks), not only
    screenshots; a commented-out call reads as working code in review. Run a node test that strips comments and asserts
    the live call exists. **Avoid:** arming a tap guard for panels the player opened; restoring a bus to a literal other
    than its default.

    ## Patch, same day (draft after 01M929S5P9TQQV5XMMRQRAW1HX)

    **Owner feedback:** the Fever BGM speed-up (`playbackRate` 1.08 on an AudioBufferSource) also raised the pitch about
    1.3 semitones and sounded wrong. Rule for every game: the BGM stays at 1.0 tempo and pitch; modes show on the HUD, VFX
    and SFX. **Audit P1s:** a `navigator.vibrate` fallback was left in the kit haptic helper (platform guide: device features
    only through `lib`); a doubled `.lite .lite` selector never matched, so the Share button kept animating on the low tier;
    `resetProgress()` kept the old run's pending share, pending sheet, toast queue, seen sheets, goal, chef line and number
    counters, and started two shifts (`switchKitchen` then `newShift(true)`); a window `blur` with no `focus` back left
    `away` true, so the wobble rumble never came back. **P2:** the `<audio>` fallback could start while hidden; wrap trip
    upgrades and dish sets had no haptics.

    **Guards:** five node tests (all FAIL on #670, PASS now) and three browser checks in `tests/audit-steps.js` (Fever rate
    stays 1, reset runs one `newShift` with no leftovers, a press clears `away`). **Repeat:** scan the whole upload set for
    banned device calls, not one file. **Avoid:** using playback rate as a "speed-up" cue on music.

300. **Dish Stack Frenzy close-out: what the next game repeats and avoids** (Dish Stack Frenzy, 5 Dec 2026).
    *Broke:* over 20 rounds (PR 585-671) her phone found what our gates did not: ghost taps from time-window dedupe,
    z-fighting under the tray, a sudden blur from a mid-play tier swap, a yellow Fever tint, a 1.08x Fever BGM, stacked
    toasts, a text-only share, page reload on reset, invisible stack chips. *Worked:* one action per press (global press
    counter), 0.3 s guard only on self-opening panels, raycast taps on the drawn shape, `near` = 0.25 x camera distance with
    `polygonOffset` bands, `lowGpu()` boot tiers with one one-way emergency step-down, BGM as a `generate_music` asset at
    1.0, one notice queue, a 720x1080 share card with a dismissible sheet, reset in place, a test per state-driven HUD
    element, and `tests/coplanar.js`/`tests/ghost-steps.js`/`tests/audit-guards.test.mjs` as reusable guards. *Rule:* the
    next game (Sunset Carnival) starts from these patterns and copies Dish's guards before its first draft; its brief cites
    this file, the `CLAUDE.md` "Every game, from her Dish Stack Frenzy feedback" list and `tools/lint-game.mjs`.

301. **Lint an end card with every optional line on, and frame a share picture on what it brags about** (Dish Stack Frenzy, 5 Dec 2026).
    *Broke:* the wrap-card ui-lint FLOW left the optional chef line off, so a card with the chef line and tomorrow's gift
    squashed Share to 4 px; the share card cropped the bottom 90% of the screen (an emptied drawer) while its ribbon said
    "3 dishes stacked"; a slow drag from a dish fired the 220 ms still-hold tap before it passed the 10 px slop.
    *Worked:* FLOW sets every optional line; buttons never shrink and the card scrolls as a last resort; short screens drop
    flavour lines; the share crop centres on the projected stack base; the still-hold timer is cancelled on any move over
    3 px. *Rule:* an end-card FLOW turns on every optional line; a share image crop is anchored on a projected game point,
    never a fixed screen fraction; a hold-to-tap fallback needs the finger still, not just under the slop.

302. Dish Stack Frenzy: dish shapes read as flat, jagged discs (5 Dec 2026)

    - **Finding (Larisha):** "bentuk piring dll yang gak proper": plates looked like flat discs with a ragged orange band,
    bowls read as plates, handles were thin.
    - **Root cause:** lathe profiles were raw polylines (hard corners, 28 segments) and the colour band was a second lathe
    scaled from a hand-written outline, so it cut in and out of the body (jagged edge, z-fight). A first fix matched band
    ends to the nearest profile *point*, which on a thin mug wall picked the inner wall (blue rim inside the mug).
    - **Fix:** one Chaikin pass on every profile (stays inside the original outline, so nesting and rack fits hold), 36
    segments, the band cut from the smoothed body by projecting its ends onto the nearest *segment* and lifted 3.5 mm
    along the body normal; thicker torus handles. Triangles about 2x (still far under the 200k budget).
    - **Guard:** unit test "dish rim bands hug the outer glaze" in `prototypes/dish-stack-frenzy/tests/logic.test.mjs`;
    red-team line "decals and bands follow the body". Evidence: `production/qa/evidence/dish-stack-frenzy/shapes-2026-12-05/`.
    - **Rule for every game:** build decals, bands and trims from the body's own surface (offset along its normal), never
    as a separate hand-drawn outline; smooth lathe profiles before meshing; check silhouettes at 360x780 with a 2x crop.

303. Dish Stack Frenzy: door flicker, sudden blur, murky circles above panels (5 Dec 2026)

    Owner, on her phone: "ada kedip2 z-fighting dibagian bawah tray yang ditengah bawah deket tombol upper tray", "yang
    tiba2 suka ngeblur itu juga masalah", "saat panel terbuka, ada bulet2 gak jelas dibagian atas", and the whole game
    must be very smooth on low-spec phones.

    - **Z-fight root cause:** the dishwasher door's front lip ended exactly on the floor (y = 0) and its handle sat below
    the floor with its top on y = 0: same-facing coplanar faces under the rack, right above the Upper Tray button. A
    desktop GPU with a 24-bit depth buffer showed nothing; a phone GPU flickered. Earlier z-fight work (near/far,
    polygonOffset on bands) did not cover geometry that touches the floor.
    - **Fix:** the lip runs 2 cm below the floor, the handle sits on the lip's face; a cabinet interior that shared its
    side planes is tucked in.
    - **Guard:** `prototypes/dish-stack-frenzy/tests/coplanar.js` scans every camera-facing triangle in every kitchen, tray
    shut and open, and fails on a same-facing coplanar overlap over 0.01 m2 (it reported 0.12 on the old door).
    - **Blur:** the 3D drew at DPR 1.5 on phones (softer than the native HUD), and the canvas buffer only followed window
    resize events; the app can resize the view without one, leaving a stretched buffer. Now: phones up to DPR 2 (MSAA
    off at 1.75+), a `ResizeObserver` on the game box, and a pixel-ratio check every half second.
    - **Panel circles:** the HUD behind an open panel stayed at 40% opacity under the dim: round buttons and pills read as
    murky circles. Now opacity 0 (motes too).
    - **Low-spec cost:** under an open panel the kitchen draws every other frame without a shadow pass; the low tier skips
    the additive light shaft.
    - **Known trade-off:** the potato perf gate fails its drawing-buffer budget (1,123,200 px > 631,800) at DPR 2 and its
    software-GL frame gaps rise with it; the owner's phone play decides between sharpness and that budget.

304. Kitty Winter Skate -> Skateboard Snow Park: title, and the Dish lessons carried over (5 Dec 2026)

    - **Title did not match the game (owner finding).** Larisha: "menurutku judul game ini gak cocok sama isi gameplay
    nya". "Kitty Winter Skate" reads as a cat ice-skating; the game is a kid in a cat-ear helmet on a skateboard doing
    kickflips and grinds in a snow park. She picked "Skateboard Snow Park: Tricks & Grinds". **Rule:** a title names the
    hero, action and setting the player sees in the first seconds; a costume detail (cat ears) is not the hero, and a
    winter word next to "skate" means ice skates. Guard: owner-complaints line and red-team "title test".
    - **Carried over from Dish (close-out order Dish -> Kitty):** one action per press with no 450 ms window and the
    0.3 s guard on self-opening panels (onTap copied from Dish); DPR up to 2 from the first frame, no resolution or
    shadow-off steps mid-play, ResizeObserver + DPR poll; near plane 1.0 (was 0.3); HUD fully hidden behind an open
    panel; Reset progress in the Menu (two taps, rebuilds in place, no reload); the boot-fail retry no longer calls
    `location.reload()`; Arabic keeps the LTR layout (text-only RTL, stick stays left); French added (8 languages);
    share sends a 720x1080 card and a dismissible Share sheet (preview, Share, Later) opens after peak moments, 90 s
    apart, never in the first minute or the tutorial, only when the thumb is off the stick.
    - **Z-fight scan found five real overlaps** (`prototypes/kitty-winter-skate/tests/coplanar.js`, whole park, all zones):
    the lodge box built twice, the spine's two copings on one ridge, the roof front on the drop-in ramp's back wall, the
    megaramp's gold bar on the ramp wall, shared rail-end posts, E/M/W letter bars sharing front and top faces; candy rail
    stripes overlapped 1 cm with the same radius (alternate stripes are now 2 mm fatter). 0 pairs over 0.01 m2 now.
    - **Guards:** `tests/coplanar.js`, `tests/share-reset.js` (sheet, card size, Later, reset in place), touch-steps share
    check expects the card; unit test expects 8 languages and fr detection.
    - **Red team 5 Dec (fresh eyes) found what our own gates missed:**
    - P0: Menu > Reset progress left `#hud.panel-on` set (the reset restarts the game while the Menu is open and
    `destroy()` did not clear it), so the whole HUD and tutorial sat at opacity 0. Fix: close the open sheet before the
    restart and clear `panel-on` in `destroy()`. Guard: `tests/share-reset.js` now checks the HUD is visible after a
    reset (verified to FAIL with the fix removed).
    - P1: buses were 0.8/0.42/0.9 with no limiter, against the "volume 100%" rule. Fix: buses at 1.0 into a glue
    compressor and a -1 dB brick-wall limiter (Dish pattern). Guard: same test reads the three gains after the reset.
    - The panel guard (0.3 s) armed on every sheet opening, also one the player tapped open; in `reuse` mode the shim's
    late click opens the sheet 450 ms after the press, so the next tap (a tab) fell inside the guard and was eaten
    (touch audit "Gear hats" FAIL). The rule says the guard is only for sheets that open by themselves: `openModal`
    takes an `auto` flag (share ask, vault on arrival). Guard: the 4-mode touch audit.
    - P2: the off-screen goal arrow moved below the trick pill, onto the hero's helmet; it now goes above the pill first.
    The z-fight scan now also runs with zones 2 and 3 unlocked (its header promised it; the loop did not).
    - Rule for every game: a reset/restart path must leave no modal class on the HUD, and its test checks visibility,
    not only state.

305. **Owner rules that a grep can see become lint rules, not only checklist lines** (studio knowledge, 5 Dec 2026).
    *Broke:* the Dish and Skate pre-release audits (PR 667, 670, 671) found the same SDK mistakes the checklist already
    named: `haptic('light')`/`('medium')` silently ignored, a `navigator.vibrate` fallback left in a helper, a Fever
    `playbackRate` 1.08 on the BGM, a doubled `.lite .lite` selector, fonts blocking the first picture. Each was found by a
    person reading code, late. *Worked:* `tools/lint-game.mjs` now FAILs on `navigator.vibrate`, a non-preset
    `lib.haptics.play/start` name, a BGM `playbackRate` write and `.lite .lite`, and WARNs on `haptic('x')` names, a
    `window.lib` alias, a blocking Google Fonts link and `location.reload`; CI runs it on every game a PR touches, with
    fixtures `tools/lint-fixtures/sdk.js` / `sdk-clean.js` in its self-test. A sweep on 5 Dec: FAIL in photo-safari,
    snowy-blocky-concept, snowy-voxel-concept (`navigator.vibrate`) and toy-city-stomp (BGM rate), to fix when touched;
    `location.reload` stays a WARN because every hit today is a boot-fail retry button. *Rule:* when an owner rule names a
    code pattern, add the grep to `tools/lint-game.mjs` with a fixture the same round; the checklist keeps only what a
    grep cannot see.

306. Skateboard Snow Park: third-person camera, two-finger controls, living NPCs, one indicator, real BGM (5 Dec 2026)

    **What she asked (08:57 WIB brief):** the camera always behind the hero and never flipping, whipping or clipping; the
    joystick only bottom-left, every other spot a camera swipe, true multi-touch, and an empty-area tap that never jumps;
    one direction indicator only; no coin toasts in play; NPCs that ride like real players; a real music track.

    **Root causes in the old build:**
    - The camera had a 14 m crane-up ("camLift") that cleared walls by flying over them, and key-moment beats moved the
    lens 14 m away to frame the moment. Both took the view away from behind the hero.
    - Input: everything left of 55% was the stick and everything right of it was a jump on press. A stick that had not
    moved for 1.2 s was ended by any new finger, so holding the stick still while touching elsewhere killed it.
    - Three indicators competed: ground chevrons, an off-screen `#edge` arrow and an idle spot ring.
    - A bank showed `+points · +coins` in a centre box with a `×N` line during play.
    - Ghost skaters rode fixed ellipses on flat snow with a hop timer: no ramps, no rails, no reactions.
    - Music was a procedural 114 BPM scheduler.

    **What worked:**
    - Camera: yaw eases behind `sk.yaw` at most `maxAutoYaw` (3.6 rad/s) with `wrapA`; it holds while the stick steers
    (the drag stays 1:1 on screen), for `manualHold` after a swipe, and 0.6 s after a 180-degree bounce. Pitch is clamped
    to [0.18, 0.72]. A spring arm sweeps pivot to lens over the height field (12 samples) and the solids, pulls in fast,
    lets out slowly, never goes under `minDist` 2.6 m (it tilts up instead), and `lensOut` lifts or slides a lens out of
    any solid. Beats only nod the look 15% toward the moment.
    - Input: the stick zone is `x < 46% && y > 50%`. Other non-button touches are a camera drag with their own pointer id.
    The stick is replaced only by a new touch in its zone or the same id. A ghost stick is detected by `touchstart` with
    `touches.length <= 1`, not by a timer.
    - NPCs: 4 instanced meshes (jacket, body, deck, hat) cover all riders, 4 on low and 6 otherwise. A small state
    machine (GO, RAMP, AIR, HOP, RAIL, STOP) uses the real `SURFACES` ramps and `RAILS`. Riders steer with a 9-direction
    probe and are pushed out with the player's own `pushOut`. They keep a soft distance from the player and each other.
    - BGM: `lib.getAsset('bgm_snow_park')` is fetched after the first frame. It is decoded on the first gesture and played
    as one looping `AudioBufferSourceNode` through `bgmGain` 0.65, then the music bus at 1.0. An `<audio loop>` fallback
    runs only when decoding fails. When offline it stays silent. `dispose()` stops the source and closes the context, so
    two resets keep one track.

    **Guards:**
    - `prototypes/kitty-winter-skate/tests/camera-npc-bgm.js`: camera behind, pitch bounds, arm >= 2.6 m against walls,
    never inside a solid, no whip; no `#edge` or coin banner; NPC states, never inside a solid, 4 meshes; BGM single
    loop after 2 resets, gains 1.0, offline silent, zero console errors.
    - `tests/touch-steps.js` step 6: a right-side tap does not jump and a swipe turns the camera.
    - Step 13b: the stick held 2 s plus a second-finger camera swipe keeps the stick and does not jump.
    - A red-team checklist line covers the same behaviour.

    **Cost:** draw calls on the low tier went from 22 to 38 at the spawn view. The lower default pitch (0.40) shows more of
    the park, and the riders add 2 meshes. Triangles went from 96k to 112k. Both stay inside the potato budget (150 / 200k).
    Real-phone FPS is still decided on her phone.

307. Skateboard Snow Park: haptic presets and SDK hygiene (5 Dec 2026)

    Found by a code audit of draft 01M91GT8PRYNSCE3W9EZP0RRYX after the red team had passed it.

    - **Haptics were silent on the core actions.** `boost`/`bank` called `haptic('light')` and `bail` `haptic('medium')`;
    `lib.haptics.play` only knows `tick | tap | thud | success | warning | error` (or an effect object), so those calls
    did nothing. Ollie, trick, grind start and landing had no haptic at all. Fix: the save bridge passes only valid
    presets (or an effect object) and spaces effects >= 50 ms (host motor takes 20/s); core actions map to
    ollie `tick`, trick `tap` (big trick `{ intensity: 0.75, sharpness: 0.8 }`), grind start `tick`, landing `thud` when
    hard else `tick`, boost `tap`, bank `tap` (`success` at x4+), bail `thud`.
    Guard: `tests/logic.test.mjs` scans every `haptic(...)`/`haptics.play(...)` string in the game for a valid preset.
    - **`lib.showGameParameters` ran only in edit mode.** The host wants it once per `run()` in play and edit.
    Guard: `tests/share-reset.js` counts the calls over `run('edit')` + `run('play')`.
    - **A window click listener leaked on every restart.** `bindInput()` used a bare `window.addEventListener('click', …,
    true)`, so `destroy()` never removed it and each Reset kept the old app alive. Fix: `this.on(window, …)`.
    Guard: `tests/share-reset.js` counts window click listeners over two resets (CDP `getEventListeners`).
    - **Reset could resurrect the old save.** `flush()` returns before the first read succeeds, so a Reset after a failed
    read never wiped the server copy, and `destroy()` flushed the old state again. Fix: `SaveBridge.reset(fresh)` calls
    `lib.deleteUserGameState`, writes the fresh state and stops further writes from that instance.
    Guard: `tests/logic.test.mjs` (failed read, then reset: delete + fresh save only).
    - Every guard was shown to FAIL with the fix removed and PASS with it.
    - **Rule for every game:** haptic names come from the SDK preset list only; every window/document listener goes
    through the app's tracked `on()` helper; `showGameParameters` runs in both modes; a reset deletes the host save
    explicitly instead of relying on the normal save path.

308. Skateboard Snow Park: low-GPU tiers, early-Z ground, per-frame CPU cuts (5 Dec 2026)

    **What broke:** draft #667 lagged badly on Larisha's real low-end phone although cloud gates passed.

    **Root cause:**
    - The tier came only from cores and memory, with no GPU check. Phones drew at DPR 2 (1.12 Mpx) with 512 to 1024 PCF shadows.
    - Every world material, the ground included, ran the sight-line dissolve `discard` and was DoubleSide. That turns off
    early-Z on Mali, Adreno and PowerVR tile GPUs, so the full-screen ground shaded every pixel at full cost.
    - `updateCamera` made up to 122 `sampleGround` calls a frame.
    - The globe snow, glints, flakes and all world updates still ran, and the scene still drew every frame, behind an
    open menu.

    **Fix:**
    - `lowGpu()` reads the GPU name from the renderer's own context (no probe context, no boot cost).
    - The tier is picked once at boot:
    - low: DPR 1.0 to 1.25, no shadow map, Lambert and lite snow from the start;
    - med: DPR 1.5, 512 shadows every 3rd frame, lite snow unless a flagship GPU;
    - high: desktop only, DPR 2.
    - The ground has its own one-sided `groundMat` with no `discard`, and only it draws the plaza stones. The dissolve
    stays on props and pines, with an early-out on height.
    - The sea is unlit and the mountains are front-side only.
    - Ground grid N 150 to 100.
    - Static matrices are frozen.
    - The camera now makes 8 to 16 ground samples a frame.
    - Low tier has no glints and 20 flakes. Med has a 6x6 glint grid updated every 3rd frame.
    - The globe snow updates only within 38 m.
    - Behind a menu: no world updates, one draw every 3rd frame, no shadow pass.
    - Low-tier CSS loops and filters are off.
    - One emergency step-down: after 4 s of play, two windows under 28 FPS drop to DPR 1.15, no shadows, no glints and
    lite snow. It happens once, one way.

    **Also found:** on the low tier the pine list was cut to the first 70 spots, which are all ring trees. So every
    in-park pine cluster vanished, together with its collision. Low now keeps all 50 cluster pines plus every 9th ring
    tree (60 in all).

    **Numbers (360x780):**
    - Buffer at DPR 2/3: 1,123,200 px before. After: 438,750 px (low), 280,800 px (ultra-low), 631,800 px (med).
    - Discard materials: 25 of 28 before (ground included), 3 after (ground 0, FrontSide).
    - Main-pass draw calls (low): 36 before, 22 after.
    - Triangles (low): 138k before, 96k after.
    - `sampleGround` calls per frame: ~100 before, ~23 after.

    **Rule:**
    - Never a mid-play blur. Low GPUs cap DPR cleanly at boot.
    - Big floors never `discard` and are never DoubleSide.
    - A tier reduction must never drop gameplay objects or collision. Filter by role, not by list order.

    **Guard:** red-team checklist line "no discard on ground + lowGpu() detection"; CLAUDE.md "Always sharp" rule updated.

309. **One-way DPR, shadows never toggled, recorded BGM after the first frame** (Sunset Carnival, 05 Dec 2026).
    *Broke:* the adaptive quality stepped DPR down and up mid-play (a visible blur) and switched shadows off mid-play (every
    lit shader recompiled, a long hitch); the tier ignored the GPU, so an 8-core budget phone booted mid tier with MSAA;
    destroy() freed geometry only (materials, textures, PMREM env and the module-level `KIT_MATS` list grew on every
    run()); the share card was 600x900 with the caption inside the PLAY band; boot-fail retry called `location.reload()`
    (dead in the sandbox); delayed `setTimeout` callbacks could land on a reset surface. *Worked:* tier from
    `WEBGL_debug_renderer_info` before the first compile (low DPR 1.0, mid 1.5, high 2.0), one emergency DPR step after 4 s
    under 28 FPS, slow frames shed bloom, then shadow refresh (every 4th, then 6th frame), then ambient motes; full GPU
    disposal walk plus `clearKitMats()`; 720x1080 card with the band y 940-1041 clear and a no-image share retry; in-place
    retry and WebGL context-loss recovery; a `later()` helper with a generation counter; held tools rumble through
    `lib.haptics.start` (refreshed every 4 s, stopped on release, panel, hide); the calliope synth replaced by the
    `generate_music` loop fetched after the first frame at `playbackRate` 1. *Rule:* a mid-play quality step never touches
    `shadowMap.enabled`/`castShadow`; any delayed callback in a game goes through a generation-guarded helper.

310. Sunset Carnival round 2: a HUD grid change broke the goal pill (5 Dec 2026)

    - **What broke:** adding a third column to the top HUD row (`.top`, `.row2`) for the round-2 combo/party chips let the
    cash pill take the free space; the goal pill was clipped and overlapped in 14 language x size cases, and the
    "Hint" label was clipped in Indonesian.
    - **Root cause:** fixed columns sized in px next to a `1fr` middle column with no `minmax(0, 1fr)`, so long words
    pushed the grid wider than the screen.
    - **What worked:** `minmax(0,1fr)` for the goal column, `minmax(<fixed>, max-content)` for the cash side, then
    `node tools/ui-lint.js` went from 14 FAIL to 0 FAIL / 0 WARN in 8 languages x 3 sizes.
    - **Rule:** any HUD grid change runs ui-lint before the draft is saved (already the SATSET table row "HUD/CSS
    layout"); a middle column that holds text is always `minmax(0, 1fr)`.
    - **Also:** the upload-set scanner flags a variable named `ai` (banned upload word); name loop indexes `aIdx`.
    - **Guard:** existing `tools/ui-lint.js` caught it (overlap + clip checks), no new check needed.

311. Sunset Carnival round 3: 16 visual fixes (2026-12-05)

    Draft 01M93EKNE96QJZDS24MBTNEM15 (private). Unit 70/70, ui-lint 0 FAIL 0 WARN, lint-game 0.

    ## What broke
    - After adopting live `game.js` from `pull_game`, the local boot showed "E4 no run": the upload set strips
    `// dev:start ... // dev:end` blocks, so the `?local` lib stub and `window.__game` hook were gone.
    - Ferris seat view: eye 0.43 m behind the front wall showed the roof bar and the tub over ~45% of the screen.

    ## What worked
    - Restoring the dev blocks from `origin/main` after adopting live files.
    - Seat eye moved toward the open front window (local z 0.42): clear view with only a rim hint.
    - Shared floor helpers (`markerY`, `groundY`) instead of per-object magic heights; `userData.noUnify` to keep
    transparent ghost materials out of the low-tier vertex-colour merge; `#include <colorspace_fragment>` in every
    custom ShaderMaterial; point sprites scaled with the drawing buffer (`uScale`, `uDpr`).

    ## Rule
    - After adopting files from `pull_game`, diff `dev:start` block counts against `origin/main` and restore them before
    any local gate. Guard: `tests/round3.test.mjs` source checks; red-team line below.
    - A seated/in-vehicle camera keeps its eye within ~0.25 m of the window it faces.

312. Sunset Carnival round 4 "Supernova" (5 Dec 2026)

    What broke and the guard for each:

    - **Instanced meshes on the shared gloss material rendered black.** The kit `gloss` material reads vertex colours;
    a plain `SphereGeometry`/`IcosahedronGeometry` has no `color` attribute, so balloons and golden litter drew
    black. Fix: give every geometry drawn with a kit material a white `color` attribute. Guard: the round's shot
    sheet (balloons, cleanup); red-team line "event meshes show their instance colour".
    - **The neon rail sleeve was invisible except at its edges.** `sweep()` tubes wind inward, so a front-side additive
    sleeve only showed its far inner wall, which the rail hides. Fix: `side: DoubleSide` on the sleeve. Guard:
    on/off shot pair in the round's evidence.
    - **"prototype" in a code comment failed the upload-set workflow-word scan.** Use "piece cache" or "template".
    Guard: `tools/astrocade-upload-set.sh` (already FAILs; run it before the upload step, not after).
    - **A refund toast printed "$$35".** `t_refund` already has `$` in the string; pass `fmtNum`, not `fmtCash`.
    Guard: `tests/round4.test.mjs` formats the strings through `t()`.
    - **Source guard regexes need care with `\s*` and lookaheads.** `/=\s*(?!1\b)/` matches `= 1` because `\s*` backs
    off; use a character class (`[^1\s]`).

    Repeat on the next game: new per-event meshes are built on first use and freed in `_disposeGpu`; every self-opening
    modal ignores presses for 0.3 s; speedrun invite is one tap and always has Later.

313. **Zero-lag 3D performance stack locked as studio standard** (Fix a Theme Park! Ride Coasters, 7 Dec 2026).
    *Broke:* Earlier 3D games lagged and booted slowly on potato phones due to MSAA, full PBR/PMREM shaders on mobile GPUs, unmerged draw calls, shader variant explosion, and main-thread texture/audio/PostFX boot stalls. *Worked:* `Fix a Theme Park! Ride Coasters` eliminated lag using `antialias: false`, GPU-first `detectTier` booting mobile/integrated GPUs on an in-place Lambert `toLite` pipeline (`shadows: false`, `128px` Web Worker procedural textures, zero PMREM), `consolidateStatic` + `shareMaterials` + `mergeUnpinned` + `unifyVariants`, `compileAsync` capped at `900 ms` with `checkShaderErrors = false` at boot, deferred PostFX/audio, and one-way `AdaptiveResolution` DPR shedding (`1.0–1.5`). *Rule:* All future 3D games MUST implement `docs/architecture/zero-lag-3d-perf-stack.md` and pass `.claude/rules/potato-perf.md` budgets.

314. Feel gates read 2D canvas games (7 Dec 2026)

    - **What broke:** every feel gate waited for a three.js perspective render, so 2D canvas games (Draw It Alive, Soap
    Carving) read as "did not boot" and every gate was FAIL or NOT ASSESSED, whatever the game did.
    - **Fix:** `tools/gates/common.js` hooks the 2d context: the first large on-page canvas that draws is the render
    (`__gates.c2d`, `firstAt`). Plans may add `query` (`?local` state hooks); guidance takes `goalText`, `drag` and a
    two-read `hintAnimated`; ftue takes `ftueCanvas`, `ftueDrag`, `goalText`; perf measures a 2D canvas backing store
    as its buffer. Thresholds unchanged. Reference re-run (Sunset, Kitty, Reel): findings, guidance, ftue PASS before
    and after; self-tests OK.
    - **Found by it, not yet fixed (pre-existing on live):** Draw It Alive draws a 720x1280 canvas (DPR 2 at 360 wide,
    perf buffer FAIL) and its first tutorial step has no Skip.
    - **Rule:** a 2D game gets a gate plan with these hooks before its first full suite; never call a game ready on gates
    that could not see it.

    ## Follow-up (same day): 2D games on the potato perf gate
    - A 2D canvas sized at DPR 2 (720 px wide design space x tall screen) breaks the 631,800 px buffer budget. Fix: a config render scale (`renderScale` / `resTiers`) whose top tier is 0.75 of the 720-wide design space.
    - A `?local` dev stub that replaces `window.lib` hides the gate harness's save stub, so FTUE "never repeats" reads false. Dev stubs must keep a host-provided `lib` (`if (!window.lib)` / `if (!window.__gates)`).
    - Soap Carving still shows rAF hitches under cloud software raster at 631,800 px (zero at ~180,000 px). Main thread is fine (p50 5.5 ms, p95 12 ms). It is raster-bound, so her phone play decides. It is not published on the cloud result alone.

315. Mirroring Astrocade code drops the dev harness

    - **What broke:** PR 687 copied each game's live Astrocade code into `prototypes/`. Astrocade only ever receives the
    upload set (`tools/astrocade-upload-set.sh`), which strips `// dev:start` .. `// dev:end`. The mirrored games had no
    `?local` lib stub, so they stayed on the splash and ui-lint failed (flat dead bands, screenshot timeouts) in CI.
    - **Fix:** re-insert each `dev:start` block from the repo version at the same anchor line (the tail bootstrap at the
    end of `game.js`). Shipped code is unchanged because the upload set strips them again.
    - **Rule:** when pulling a live game into the repo, diff it against the repo first and keep the repo's dev blocks;
    a mirrored game must boot under `?local` before the PR is opened. A sync PR touching 40+ games also needs the bundle
    job's longer timeout (now 150 min).

316. ui-lint: hold the game's frame while a check measures and shoots

    - **What broke:** on the CI runner, `page.screenshot` timed out (30 s) on 2D canvas games (Draw It Alive, Soap Carving).
    Different languages failed on each run. Locally the same runs passed in about 80 s with 0 FAIL.
    - **Root cause:** a canvas game that redraws every frame on a slow runner can starve the compositor, so the screenshot never gets a frame.
    As a side effect, the measured frame and the screenshot could also differ.
    - **Fix:** `tools/ui-lint.js` check() holds `requestAnimationFrame` (callbacks are queued) from after its two-frame settle until the shots are done.
    It then releases the queue. No threshold changed.
    - **Re-run:** Sunset Carnival 0 FAIL, Kitty Winter Skate 0 FAIL, Reel & Hatch 12 FAIL (the same 12 before the change, a pre-existing vi logo overlap). The self-test passes.

    ## Follow-up: cold boot
    - Even with the frame held, the first language's pages (en) still timed out on CI. Every later language passed. Cause: a cold browser (font cache, raster and GPU process start-up).
    - Fix: `lint()` first warms the browser with one throwaway page that draws text in every script the languages use, and takes one screenshot of it. No finding comes from that page.
    - Re-run: Sunset 0 FAIL, Kitty 0 FAIL, Reel & Hatch the same vi/logo overlap class as before (the animated letters vary between runs). Self-test passes.
