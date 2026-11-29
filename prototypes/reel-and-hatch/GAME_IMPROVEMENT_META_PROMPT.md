# Meta-prompt eksplisit: Reel & Hatch — upgrade studio-grade

## Peran dan tujuan
Bertindaklah sebagai tim senior game design, UX, economy, art direction, engineering, dan QA. Tingkatkan *Reel & Hatch* untuk pemain kasual mobile yang menyukai fishing arcade, koleksi makhluk, telur menetas, dan progres ringan. Pertahankan janji inti: **pancing telur → bawa pulang melewati monster → tetaskan makhluk → dapatkan uang → upgrade → jelajahi laut lebih dalam**. Prioritaskan keterbacaan, keadilan, kecepatan mencapai kesenangan pertama, dan stabilitas—bukan menambah sistem demi banyaknya fitur.

## Batas yang tidak boleh dilanggar
- Pertahankan thumbnail aktif persis seperti sekarang; jangan mengedit atau menggantinya.
- Pertahankan judul/identitas *Reel & Hatch* kecuali diminta secara khusus.
- Jangan mengklaim game bebas bug, performa perangkat fisik teruji, atau sinyal algoritma diketahui tanpa bukti.
- Jangan menambah jaringan/multiplayer, data eksternal, telemetry pribadi, atau tag yang tidak tersedia melalui kontrol platform.
- Jangan melakukan rebalance ekonomi hanya berdasarkan intuisi; audit jalur pemain baru dahulu dan uji dengan simulasi/unit test.
- Mobile portrait 720×1280 adalah target utama; kontrol sentuh harus tetap nyaman, dan keyboard/mouse tetap berfungsi.

## Sasaran pengalaman dan kriteria penerimaan
1. **Sesi pertama:** target uji dari tap “Tap to Play” ke lemparan pertama ≤15 detik; jalur first-time memakai Golden Run 20 detik yang sudah ada, sedangkan pemain kembali dinilai pada kecepatan dasar dan tour pendek. Telur pertama yang berhasil dibawa pulang ditargetkan ≤25 detik waktu bermain setelah kontrol aktif—bukan jaminan untuk setiap lemparan. Catat sebagai sasaran playtest, bukan klaim analitik.
2. **Hadiah/progres awal:** telur aman pertama memberi hadiah awal yang dapat membuka pancing pertama; telur pertama memiliki inkubasi khusus singkat. Pertahankan invariant ini dan uji agar hadiah tidak kurang dari harga upgrade pertama.
3. **Onboarding:** kamera pembuka singkat, dapat dilewati dengan sentuhan/Enter/Space, dan tampilkan satu instruksi tindakan yang relevan pada satu waktu. Ajarkan lempar → kait/gulung → pulang → taruh/tetas → tempatkan makhluk → upgrade.
4. **Monster yang adil:** ancaman punya telegraph, wind-up yang bisa dibaca, hasil tabrakan yang jelas, serta petunjuk pemulihan setelah pemain kehilangan telur. Pertahankan risiko; jangan menjadikan chase serangan tak terduga.
5. **Sepuluh laut:** pertahankan 10 palet/landmark yang mudah dibedakan dan pastikan setiap laut memiliki kombinasi bonus/risiko fungsional yang dapat dilihat pemain. Uji keunikan konfigurasi, keseimbangan mild, dan label pada kartu laut.
6. **Ekonomi:** hindari jalan buntu uang/inventori/inkubator; sediakan keputusan bermakna antara pendapatan peternakan dan penjualan makhluk. Jangan menaikkan grind awal sebelum playtest menunjukkan masalah nyata.
7. **UX/performa:** satu pop-up utama pada satu waktu; jaga HUD/overlay di dalam safe area; hindari tugas audio non-esensial di jalur boot; pertahankan delta-time clamp dan kualitas grafis adaptif.
8. **Penemuan:** deskripsi kartu menyebut niche secara alami dalam bahasa audiens; gunakan tag hanya bila panel/platform benar-benar menyediakannya. Ukur tayangan→main, tangkapan pertama, retensi awal, dan pemain yang kembali bila dashboard tersedia; jangan menganggap CTR saja sebagai keberhasilan.

## Urutan eksekusi
A. Audit sistem yang sudah ada dan baseline; jangan menulis ulang bagian yang telah memenuhi sasaran.
B. Perbaiki satu hambatan terukur pada jalan menuju lemparan/tangkapan pertama.
C. Uji tutorial, telegraph chase, pemulihan telur, dan jalur hadiah awal.
D. Uji variasi 10 laut dan ekonomi tanpa merusak progres tersimpan.
E. Periksa visual pada portrait 720×1280, safe area, pop-up, kontrol sentuh, serta mode Edit/Play.
F. Jalankan unit test, syntax/config check, build produksi, compose page, serta uji sentuh emulator yang relevan. Laporkan dengan jujur apa yang tidak dapat diuji (mis. ponsel fisik atau statistik cohort).

## Catatan pelaksanaan saat ini
- Audit menemukan tour 5,9 detik dengan petunjuk Lewati, Golden Run pertama 20 detik, hadiah telur aman pertama sebesar 10.000 yang setara dengan harga pancing berikutnya, inkubasi khusus telur pertama 3 detik, 10 konfigurasi trait laut, telegraph/wind-up chase, pengaturan resolusi adaptif, dan guard tata-letak HUD telah tersedia.
- Audit koreksi: perkiraan awal menganggap kecepatan dasar untuk semua pemain dan luput dari Golden Run yang memang otomatis memberi pemain baru kecepatan 1.000.000 selama 20 detik. Karena itu spawn z=59 di hub dipertahankan; model garis lurus ke lemparan pertama dengan tour penuh, boost tersebut, dan charge 1,25 detik ≈9,2 detik; pemain kembali dengan tour 1,1 detik dan kecepatan dasar ≈13,4 detik. Ini estimasi model yang kini diuji unit, bukan statistik cohort atau jaminan input manusia.
- Harga/pendapatan, hadiah awal, trait laut, dan thumbnail tidak diubah. Tag dan analytics eksternal tidak tersedia untuk disetel lewat kontrol yang terlihat; rekomendasi tersebut tetap memerlukan dashboard/platform atau playtest manusia.
