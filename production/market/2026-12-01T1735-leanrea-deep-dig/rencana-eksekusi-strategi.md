# Rencana Eksekusi Strategi Terbaik Akun Astrocade (2–8 Des 2026)

Disusun berdasarkan **data live MCP 1 Des 18:56 UTC (2 Des 01:56 WIB)**, audit `list_versions` (aturan jeda publish 24 jam), audit kode 9 game utama terhadap checklist algoritma terbaru (leaderboard, share, save), dan seluruh temuan bedah backend Leanrea 1 Des (`report.md`).

---

## 1. Audit Kesiapan 9 Game Kunci Terhadap Checklist Algoritma Terbaru (SEEN)

| Game | Status Live (`18:56 UTC`) | Publish Terakhir | Leaderboard (`cfg`/`API`) | `lib.share` | `saveState` | Celah Utama |
|---|---|---|:-:|:-:|:-:|---|
| **Draw It Alive** | `159,878` (`1,100/jam`, draft fix sentuh siap) | 1 Des 08:43Z (`15:43 WIB`) | **NO / NO** | YES | YES | **Belum punya Leaderboard** (`polish_level` + `weekly-leaderboard-2`), share masih 9,7/1K |
| **Fix It Doodle: Pet Rescue** | Private draft (0 plays, touch audit `28/28`) | Belum pernah | **NO / NO** | YES | YES | **Belum punya Leaderboard** — wajib pasang SEBELUM publish perdana! |
| **Rub It Away** | `112,041` (`124/jam`) | 1 Des 09:35Z (`16:35 WIB`) | **NO / NO** | YES | YES | **Belum punya Leaderboard**, CTR turun `53% → 46%` pasca pindah WebP |
| **Soap Carving** | `76,209` (`233/jam`, draft fix sentuh siap) | 1 Des 09:35Z (`16:35 WIB`) | YES / YES | YES | YES | Sesi `>5 mnt` rendah (**7,2%**), turun `-52%` di jam ramai |
| **Reel & Hatch** | `43,735` (`65/jam`, kurang **6.265** ke 50K) | 1 Des 11:00Z (`18:00 WIB`) | YES / YES | YES | YES | Jendela update boost 30h tutup **~8 Des**; kandidat #1 Players' Choice |
| **Ice Cream Roll Art** | `6,540` (`20/jam`) | 1 Des 17:41Z (`00:41 WIB`) | YES / YES | YES | YES | Baru publish 1 jam lalu (Recipe Book) → **tunggu 24–48 jam**, pantau App Cooking Row |
| **Ice Chip Rescue** | Private draft (3 plays, touch fix selesai) | Belum pernah | YES / YES | YES | YES | **Tahan 4–5 hari** setelah `Fix It Doodle` agar tidak kena penalti `beta` `0,25×` |
| **Dum Biryani** | `52,619` (satu-satunya di App Row!) | 30 Nov | YES / YES | YES | YES | Umur 54h (tanpa update boost); pertahankan di App Cooking Row |
| **Martabak Master** | `45,265` | 30 Nov | YES / YES | YES | YES | Umur 70h (tanpa update boost) |

*Catatan live:* `Mega Dozer` (`130` plays, `+2` dalam 1,7 jam) dan `Mutant Lab` (`77` plays, `+0` dalam 1,7 jam) yang baru masuk hari ini melambat di bawah 200 plays — contoh langsung efek rilis 2 game bersamaan di `cold_list` / `beta`.

---

## 2. Urutan Eksekusi Strategi (Peringkat Dampak Terbesar)

### Prioritas #1 — SEGERA (2 Des): Lengkapi `Fix It Doodle: Pet Rescue` dengan Weekly Leaderboard → Rilis Perdana (Sendiri, Jangan Bareng `Ice Chip Rescue`!)
- **Kenapa ini langkah #1:**
  1. Memecah risiko konsentrasi **61%** trafik akun di 1 game (`Draw It Alive`).
  2. Induknya (*Draw It Alive*) berkecepatan **`1,100 plays/jam`** (**4,7×** lebih besar dari *Soap Carving* `233/jam`) dan sudah stabil (`+6%` jam sama) → klaster tetangga **`i2i_ratio: 0.5`** di Swipe Feed paling raksasa dan paling aman dari kanibalisasi.
  3. Mereset penuh **play boost 30 hari (+20% di 5K)** + **update boost 30 hari (+12%)**.
- **Yang wajib dilakukan sebelum submit review:**
  1. **Pasang Leaderboard** (`persistent_storage_config.leaderboard` di `game_config.json` + `lib.addPlayerScoreToLeaderboard` untuk skor bintang/progres kota) → membuka `weekly-leaderboard-2`, `share-to-compete`, dan menaikkan penilaian LLM `polish_level: high`.
  2. **Audit cepat `hadInput` ≤ 4 detik** (pastikan tidak ada animasi/tunggu pasif > 5 detik) + re-run real-touch audit `STUCK=1`.
  3. Pasang **thumbnail buatan Larisha**, lalu submit publish perdana.
- **Aturan anti-tabrakan:**
  - **JANGAN publish update `Draw It Alive` di hari yang sama** dengan rilis `Fix It Doodle`.
  - **TAHAN rilis `Ice Chip Rescue` minimal 4–5 hari** sampai `Fix It Doodle` lolos gerbang 200 plays (menghindari **`beta_same_creator_penalty: 0.25`** yang memotong 75% skor uji coba).

### Prioritas #2 — 2–3 Des (Ikuti Aturan Jeda 24 Jam): Pasang Leaderboard + Publish Draft Fix Sentuhan di Top 3 Live
- **`Soap Carving`** (jendela 24j buka **2 Des 16:35 WIB**, sisa boost ~20 hari):
  - Gabungkan draft fix sentuhan (`17:32Z`) dengan upgrade **jembatan sesi > 5 menit** (saat ini baru **7,2%**, penyebab utama jatuh `-52%` jam ramai): rantai pesanan berlanjut otomatis, koleksi/album ukiran jangka menengah, target menit ke-3–7, dan pastikan tidak ada tunggu pasif > 5 detik (`hadInput`).
- **`Draw It Alive`** (geser ke **3 Des** jika `Fix It Doodle` rilis 2 Des, sisa boost ~18 hari):
  - Gabungkan draft fix sentuhan (`17:37Z`) dengan **Leaderboard** (`persistent_storage_config.leaderboard` + `addPlayerScoreToLeaderboard`) dan perkuat ajakan **`lib.share`** di momen reveal (share sekarang baru 9,7/1K vs pesaing 18,6/1K).
- **`Rub It Away`** (jendela 24j buka **2 Des 16:35 WIB**, sisa boost ~13 hari):
  - Tambahkan **Leaderboard** (`lbCfg: NO`). Cek dulu **CTR 1–2 Des** di dashboard analytics Larisha — jika CTR WebP masih di bawah 50%, pertimbangkan kembali ke cover GIF.

### Prioritas #3 — 4–5 Des (Wajib Sebelum ~8 Des): Dorong `Reel & Hatch` Tembus 50K untuk Players' Choice Pertama
- Sekarang **43.735 plays** (kurang **6.265 plays** ke gerbang 50K), kualitas sesi **#1 di akun** (`p50 111 dtk`, `p75 262 dtk`, **`>5 mnt 20,5%`**), dan jendela update boost 30 hari (sejak 8 Nov) masih buka sampai **~8 Des**.
- Karena baru publish 1 Des `18:00 WIB` (Festival of Lights mingguan), **pantau efeknya 48 jam dulu** (2–3 Des). Lalu kirim **1 update puncak pada 4–5 Des** fokus pada alasan balik **D1/D3/D7** (hadiah streak harian + sorotan Weekly Leaderboard + nol jeda pasif > 5 detik) supaya saat lewat 50K langsung memenuhi skor `15×retensi + 10×(>5 mnt)`.

### Prioritas #4 — 3–4 Des: Pantau `Ice Cream Roll Art` di App Cooking Row & Evaluasi Cover 2 Des
- `Ice Cream Roll Art` baru publish `00:41 WIB` hari ini (Recipe Book + deskripsi cooking) → **jangan disentuh 24–48 jam**. Pantau `visibility.js` harian untuk cek apakah mulai masuk **App Cooking Row** (saat ini cuma *Dum Biryani* yang masuk).
- Jangan ganti cover GIF pada game top earners (`Draw It Alive`, `Soap Carving`, `Reel & Hatch`, `Ice Cream`, `Paws & Chaos`, `NEKO`) sebelum baca CTR 1–2 Des.

### Prioritas #5 — ~6–7 Des (Minimal 4–5 Hari Setelah `Fix It Doodle`): Rilis `Ice Chip Rescue`
- Sudah lengkap `lb/share/save` + fix sentuhan + sudah dites langsung oleh Larisha (`3 plays`). Begitu `Fix It Doodle` lewat cold-start 200 plays dan jarak ≥ 4–5 hari aman dari `beta_same_creator_penalty: 0.25`, luncurkan `Ice Chip Rescue` sebagai gelombang sekuel ke-2 (induk *Soap Carving*, `233/jam`).

### Yang Sengaja Di-STOP (Hemat Waktu & Fokus ke Pemenang)
- **Stop merilis 2 game baru berdekatan** (`Mega Dozer` & `Mutant Lab` cukup dipantau dulu).
- **Stop membuang waktu update berulang pada 7 game gagal cold-start** (`Snowy`, `Wonder Sprout`, `Meteor Gems`, `+1 Mega Hammer`, `50 Ways`, `Mow Mow`) kecuali fix kritis.
- **`Jelly Bump Party`:** tetap private sampai Larisha memutuskan apakah mau ubah aturan menunggu *Party* row (yang terbukti dibangun server-side 20/20 satu kreator).
