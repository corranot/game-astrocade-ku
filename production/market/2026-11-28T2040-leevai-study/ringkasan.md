# Ringkasan studi Leevai (28 Nov 2026)

Laporan lengkap: `report.md` (bahasa Inggris). Bukti: 29 screenshot di `shots/`, data mentah di `raw/`.

## Kenapa pemain betah lama

1. Ronde tidak pernah mengakhiri sesi. Mati ditawari Revive, Watch atau Skip; kartu hasil punya satu tombol NEXT
   besar dan bar yang memulai ronde berikutnya sendiri (`shots/lava-04-*.jpg`, `shots/lava-05-*.jpg`).
2. Server pesta palsu: lawan adalah bot bernama ramah, 7 sampai 11 "pemain" langsung main tanpa menunggu.
3. Toko yang jauh lebih besar dari satu sesi, tapi pembelian pertama terjadi di sesi pertama (Floor is Lava
   sekitar 56.700 koin; Protein Smash sisa 443 koin setelah ronde pertama, cukup untuk 4 upgrade).
4. "Paket balik" di judul, pause dan kartu hasil: kotak hadiah yang terisi tiap sekitar 1 menit main, roda
   hadiah, hadiah harian 6 sampai 8 hari, dan tugas yang ditempel di HUD, semuanya dengan titik notifikasi.
5. Ada hadiah tiap beberapa detik di dalam ronde (kado tiap 4 detik, poin di tiap pukulan, entri buku resep di
   tiap potongan).
6. Tutorial sudah berupa permainan dan dibayar koin; layar loading adalah mainan dengan tips.
7. Skor papan peringkat hanya naik (koin seumur hidup, total menang).
8. Fantasi yang sudah dikenal audiens platform, dengan avatar balok mainan.

## Angka terukur

- 33 game publik, 22,9 juta plays, 12 game dalam 19 hari terakhir (satu game tiap sekitar 1,3 hari).
- 7 game Leevai ada di Players' Choice (terbanyak ketiga). Players' Choice menilai retensi dan durasi main, jadi
  ini bukti terukur bahwa sesinya panjang. Durasi median per game tidak dibuka untuk umum.

## Yang kita kerjakan

Mow Mow Meadow (dalam satu publish): kartu hasil yang menyambung sendiri, kotak hadiah per menit main, dua tugas
di HUD, hadiah harian 7 hari, layar loading sebagai mainan, tutorial yang dibayar. Game 2D utama: koleksi yang
terlihat penuh sejak awal, kotak hadiah, hadiah harian, tombol NEXT tunggal. Game baru berikutnya: ronde pesta
dengan bot bernama dan mati yang lunak (perlu rencana dan persetujuan dulu).

## Batas

Logika game Leevai dikodekan dan dilindungi pembuatnya; kami tidak membongkarnya. Semua angka dibaca dari layar
game yang berjalan, bagian halaman yang terbuka, dan API publik.
