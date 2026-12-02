import { advanceRegularStory, chooseRegularId, sanitizeRegularBook } from './core/regulars.mjs';
import { cutPrecisionScore, gradeAxes, sugarTimingScore } from './core/scoring.mjs';
import {
  calculateOrderTip,
  chefLevelForTotal,
  customersPerNight,
  levelProgress,
  starUpgradePrice,
  upgradePrice,
} from './core/economy.mjs';

      /* =========================================================
   MARTABAK MASTER — by larisha
   Canvas 2D portrait 720x1280 · zero external assets · synth audio
   Astrocade contract: global async function run(mode)
   ========================================================= */
      var MM_LANGS = ['en', 'id', 'hi', 'vi', 'es', 'bn'];
      var MM_LANG_NAMES = {
        en: 'English',
        id: 'Bahasa Indonesia',
        hi: 'हिन्दी',
        vi: 'Tiếng Việt',
        es: 'Español',
        bn: 'বাংলা',
      };
      // key: [en, id, hi, vi, es, pt]
      var MM_STR = {
        ftskip: ['Skip', 'Lewati', 'छोड़ें', 'Bỏ qua', 'Saltar', 'বাদ দাও'],
        shr: ['Share', 'Bagikan', 'शेयर', 'Chia sẻ', 'Compartir', 'শেয়ার'],
        shrtxt: [
          'I scored {n} on my martabak in Martabak Master! Can you beat it?',
          'Martabak buatanku dapat skor {n} di Martabak Master! Bisa kalahkan?',
          'Martabak Master में मेरे मार्तबक को {n} अंक मिले! क्या तुम हरा सकते हो?',
          'Bánh martabak của mình đạt {n} điểm trong Martabak Master! Bạn vượt được không?',
          '¡Mi martabak sacó {n} en Martabak Master! ¿Puedes superarlo?',
          'Martabak Master-এ আমার মার্তাবাক {n} পয়েন্ট পেল! তুমি কি হারাতে পারবে?',
        ],
        sub: [
          'Sweet honeycomb pancake',
          'Martabak manis bersarang',
          'मीठा हनीकॉम्ब पैनकेक',
          'Bánh kếp tổ ong ngọt',
          'Panqueque panal dulce',
          'মিষ্টি মৌচাক প্যানকেক',
        ],
        tap: [
          'TAP TO START',
          'KETUK UNTUK MULAI',
          'शुरू करने के लिए टैप करें',
          'CHẠM ĐỂ BẮT ĐẦU',
          'TOCA PARA EMPEZAR',
          'শুরু করতে ট্যাপ করো',
        ],
        night: ['Night {n}', 'Malam {n}', 'रात {n}', 'Đêm {n}', 'Noche {n}', 'রাত {n}'],
        open: [
          'Night {n} — open for business!',
          'Malam {n} — warung buka!',
          'रात {n} — दुकान खुली!',
          'Đêm {n} — mở hàng!',
          'Noche {n} — ¡abierto!',
          'রাত {n} — দোকান খোলা!',
        ],
        soon: [
          'Coming soon',
          'Segera hadir',
          'जल्द आ रहा है',
          'Sắp ra mắt',
          'Próximamente',
          'শিগগির আসছে',
        ],
        welcome: [
          'Welcome back, chef!',
          'Selamat datang lagi, chef!',
          'वापसी पर स्वागत है, शेफ!',
          'Chào mừng trở lại, đầu bếp!',
          '¡Bienvenido de nuevo, chef!',
          'ফিরে আসায় স্বাগতম, শেফ!',
        ],
        s_batter: [
          'Tap a batter to use',
          'Pilih adonan',
          'बैटर चुनें',
          'Chọn loại bột',
          'Elige la masa',
          'ব্যবহার করতে একটা ব্যাটার ট্যাপ করো',
        ],
        s_batter2: [
          'Your customer asked for one',
          'Sesuai pesanan pelanggan',
          'ग्राहक ने एक माँगा है',
          'Theo yêu cầu của khách',
          'Tu cliente pidió una',
          'তোমার কাস্টমার এটাই চেয়েছে',
        ],
        s_pour: [
          'Hold on the pan to pour',
          'Tahan di loyang untuk menuang',
          'डालने के लिए पैन पर दबाए रखें',
          'Giữ trên chảo để rót bột',
          'Mantén pulsado en la sartén',
          'ঢালতে প্যানে চেপে ধরো',
        ],
        s_pour2: [
          'Let go in the green zone',
          'Lepas di zona hijau',
          'हरे ज़ोन में छोड़ें',
          'Thả tay ở vùng xanh',
          'Suelta en la zona verde',
          'সবুজ জোনে ছেড়ে দাও',
        ],
        s_wait: [
          'Watch the bubbles grow…',
          'Tunggu sarangnya muncul…',
          'बुलबुले बनते देखें…',
          'Chờ bọt nổi lên…',
          'Mira cómo salen las burbujas…',
          'বুদবুদ বড় হতে দেখো…',
        ],
        s_wait2: [
          'Sugar goes on when the needle is green',
          'Taburi gula saat jarum di hijau',
          'सुई हरे पर हो तब चीनी डालें',
          'Rắc đường khi kim ở vùng xanh',
          'El azúcar va cuando la aguja esté en verde',
          'কাঁটা সবুজ হলে চিনি দাও',
        ],
        s_sugar: [
          'NOW! Shake the sugar on',
          'SEKARANG! Taburi gula',
          'अब! चीनी छिड़कें',
          'NGAY! Rắc đường lên',
          '¡AHORA! Echa el azúcar',
          'এখনই! চিনি ছিটাও',
        ],
        s_sugar2: [
          'Move the shaker over the pan',
          'Gerakkan tabung gula di atas loyang',
          'शेकर को पैन पर घुमाएँ',
          'Di chuyển lọ đường trên chảo',
          'Mueve el azucarero sobre la sartén',
          'শেকারটা প্যানের ওপর নাড়াও',
        ],
        s_cook: [
          'Lid on… cooking!',
          'Ditutup… dimasak!',
          'ढक्कन लगाओ… पक रहा है!',
          'Đậy nắp… đang chín!',
          'Tapa puesta… ¡cocinando!',
          'ঢাকনা দাও… রান্না হচ্ছে!',
        ],
        s_lift: [
          'Swipe across to lift it out',
          'Usap menyilang untuk mengangkat',
          'निकालने के लिए आर-पार स्वाइप करें',
          'Vuốt ngang để lấy bánh ra',
          'Desliza de lado a lado para sacarlo',
          'তুলতে আড়াআড়ি সোয়াইপ করো',
        ],
        s_lift2: [
          'Slide the spatula under it',
          'Selipkan sutil ke bawahnya',
          'स्पैचुला नीचे सरकाएँ',
          'Luồn xẻng xuống dưới bánh',
          'Pasa la espátula por debajo',
          'খুন্তিটা নিচে ঢুকিয়ে দাও',
        ],
        s_butter: [
          'Rub butter all over',
          'Olesi mentega sampai rata',
          'पूरे पर मक्खन लगाएँ',
          'Phết bơ khắp mặt bánh',
          'Unta mantequilla por todo',
          'সবখানে মাখন ঘষো',
        ],
        s_butter2: [
          'Cover every spot',
          'Jangan ada yang terlewat',
          'कोई जगह न छूटे',
          'Phủ kín mọi chỗ',
          'Cubre cada rincón',
          'প্রতিটা জায়গা ঢেকে দাও',
        ],
        s_top: [
          'Add the toppings',
          'Tambahkan topping',
          'टॉपिंग डालें',
          'Thêm topping',
          'Añade los toppings',
          'টপিং যোগ করো',
        ],
        s_top2: [
          'Tap a topping, then drag over',
          'Pilih topping, lalu geser di atas',
          'टॉपिंग चुनें, फिर ऊपर खींचें',
          'Chọn topping rồi kéo lên bánh',
          'Toca un topping y arrástralo encima',
          'একটা টপিং ট্যাপ করে ওপর দিয়ে টানো',
        ],
        s_grate: [
          'Rub fast to grate the cheese',
          'Parut cepat bolak-balik',
          'तेज़ रगड़कर चीज़ घिसें',
          'Chà nhanh để bào phô mai',
          'Frota rápido para rallar',
          'পনির ঘষতে জোরে ঘষো',
        ],
        s_fold: [
          'Drag the arrow to fold',
          'Geser panah untuk melipat',
          'मोड़ने के लिए तीर खींचें',
          'Kéo mũi tên để gập bánh',
          'Arrastra la flecha para doblar',
          'ভাঁজ করতে তীর টানো',
        ],
        s_fold2: [
          'Done with toppings? Fold it!',
          'Topping cukup? Lipat!',
          'टॉपिंग हो गई? मोड़ें!',
          'Đủ topping? Gập lại!',
          '¿Listo? ¡Dóblalo!',
          'টপিং হয়ে গেছে? ভাঁজ করো!',
        ],
        s_cut: [
          'Swipe down to cut {n} pieces',
          'Usap ke bawah, potong jadi {n}',
          'नीचे स्वाइप करें: {n} टुकड़े',
          'Vuốt xuống để cắt {n} miếng',
          'Desliza hacia abajo: {n} trozos',
          '{n}টি টুকরো করতে নিচে সোয়াইপ করো',
        ],
        s_cut2: [
          'Keep the pieces even',
          'Usahakan sama besar',
          'टुकड़े बराबर रखें',
          'Cắt đều tay nhé',
          'Que queden iguales',
          'টুকরোগুলো সমান রাখো',
        ],
        s_serve: [
          'Drag the box to your customer',
          'Geser kotak ke pelanggan',
          'डिब्बा ग्राहक तक खींचें',
          'Kéo hộp đến khách',
          'Arrastra la caja al cliente',
          'বাক্সটা কাস্টমারের দিকে টানো',
        ],
        s_tap: [
          'Tap to continue',
          'Ketuk untuk lanjut',
          'जारी रखने के लिए टैप करें',
          'Chạm để tiếp tục',
          'Toca para continuar',
          'চালিয়ে যেতে ট্যাপ করো',
        ],
        pour_ok: [
          'Perfect pour!',
          'Pas banget!',
          'एकदम सही!',
          'Rót chuẩn!',
          '¡Vertido perfecto!',
          'নিখুঁত ঢালা!',
        ],
        pour_low: ['A bit thin', 'Agak tipis', 'थोड़ा पतला', 'Hơi mỏng', 'Algo fino', 'একটু পাতলা'],
        pour_high: [
          'Overflow!',
          'Luber!',
          'छलक गया!',
          'Tràn rồi!',
          '¡Se desborda!',
          'উপচে পড়েছে!',
        ],
        sug_early: [
          'A bit early',
          'Kecepetan',
          'थोड़ा जल्दी',
          'Hơi sớm',
          'Un poco pronto',
          'একটু আগে',
        ],
        sug_ok: [
          'Perfect timing!',
          'Timing pas!',
          'सही समय!',
          'Đúng lúc!',
          '¡Momento perfecto!',
          'নিখুঁত সময়!',
        ],
        sug_late: [
          'A bit late',
          'Agak telat',
          'थोड़ा देर से',
          'Hơi trễ',
          'Un poco tarde',
          'একটু দেরি',
        ],
        crispy: [
          'Crispy edges!',
          'Pinggirnya garing!',
          'कुरकुरे किनारे!',
          'Viền giòn rụm!',
          '¡Bordes crujientes!',
          'মচমচে কিনারা!',
        ],
        rev1: [
          'PERFECT HONEYCOMB!',
          'SARANG SEMPURNA!',
          'परफेक्ट हनीकॉम्ब!',
          'TỔ ONG HOÀN HẢO!',
          '¡PANAL PERFECTO!',
          'নিখুঁত মৌচাক!',
        ],
        rev2: [
          'BEAUTIFUL LAYERS!',
          'LAPISANNYA CANTIK!',
          'शानदार परतें!',
          'LỚP BÁNH ĐẸP QUÁ!',
          '¡QUÉ CAPAS!',
          'সুন্দর স্তর!',
        ],
        rev3: [
          'LOOK AT THAT!',
          'LIHAT ITU!',
          'ये देखो!',
          'NHÌN KÌA!',
          '¡MIRA ESO!',
          'দেখো কী হয়েছে!',
        ],
        ax_sar: ['Honeycomb', 'Sarang', 'हनीकॉम्ब', 'Tổ ong', 'Panal', 'মৌচাক'],
        ax_but: ['Butter', 'Mentega', 'मक्खन', 'Bơ', 'Mantequilla', 'মাখন'],
        ax_top: ['Toppings', 'Topping', 'टॉपिंग', 'Topping', 'Toppings', 'টপিং'],
        ax_cut: ['Cutting', 'Potongan', 'कटिंग', 'Cắt', 'Corte', 'কাটা'],
        h1: ['LEGENDARY!', 'LEGENDARIS!', 'लाजवाब!', 'HUYỀN THOẠI!', '¡LEGENDARIO!', 'কিংবদন্তি!'],
        h2: ['DELICIOUS!', 'MANTAP!', 'स्वादिष्ट!', 'NGON TUYỆT!', '¡DELICIOSO!', 'সুস্বাদু!'],
        h3: ['TASTY!', 'ENAK!', 'बढ़िया!', 'NGON!', '¡RICO!', 'মজাদার!'],
        h4: ['NICE ONE!', 'LUMAYAN!', 'अच्छा है!', 'KHÁ LẮM!', '¡BIEN HECHO!', 'দারুণ!'],
        tip: ['Tip', 'Tip', 'टिप', 'Tiền tip', 'Propina', 'টিপ'],
        score: ['Score', 'Skor', 'स्कोर', 'Điểm', 'Puntos', 'স্কোর'],
        closed: [
          'Stall closed!',
          'Warung tutup!',
          'दुकान बंद!',
          'Đóng quầy!',
          '¡Puesto cerrado!',
          'দোকান বন্ধ!',
        ],
        tonight: [
          "Tonight's tips",
          'Tip malam ini',
          'आज की टिप',
          'Tip đêm nay',
          'Propinas de hoy',
          'আজ রাতের টিপ',
        ],
        served: ['Served', 'Terjual', 'परोसे', 'Đã bán', 'Servidos', 'পরিবেশিত'],
        best: ['Best', 'Terbaik', 'सबसे अच्छा', 'Tốt nhất', 'Mejor', 'সেরা'],
        lb: [
          'Top Chefs',
          'Chef Teratas',
          'टॉप शेफ',
          'Đầu bếp hàng đầu',
          'Mejores chefs',
          'সেরা শেফ',
        ],
        lbload: ['Loading…', 'Memuat…', 'लोड हो रहा है…', 'Đang tải…', 'Cargando…', 'লোড হচ্ছে…'],
        lbnone: [
          'Serve more to rank up!',
          'Jual lebih banyak untuk naik peringkat!',
          'रैंक बढ़ाने के लिए और परोसें!',
          'Bán thêm để lên hạng!',
          '¡Sirve más para subir!',
          'আরও পরিবেশন করে ওপরে ওঠো!',
        ],
        lbhint: [
          'Lifetime points',
          'Total poin seumur main',
          'कुल अंक',
          'Tổng điểm',
          'Puntos totales',
          'সারা জীবনের পয়েন্ট',
        ],
        you: ['You', 'Kamu', 'आप', 'Bạn', 'Tú', 'তুমি'],
        shop: ['SHOP', 'TOKO', 'दुकान', 'CỬA HÀNG', 'TIENDA', 'দোকান'],
        next: [
          'NEXT NIGHT',
          'MALAM BERIKUTNYA',
          'अगली रात',
          'ĐÊM TIẾP THEO',
          'SIGUIENTE NOCHE',
          'পরের রাত',
        ],
        c_top: ['Toppings', 'Topping', 'टॉपिंग', 'Topping', 'Toppings', 'টপিং'],
        c_bat: ['Batters', 'Adonan', 'बैटर', 'Loại bột', 'Masas', 'ব্যাটার'],
        c_dec: ['Stall', 'Gerobak', 'ठेला', 'Quầy', 'Puesto', 'দোকান সাজ'],
        owned: ['Owned', 'Dimiliki', 'आपके पास', 'Đã có', 'Tuyo', 'আছে'],
        back: ['BACK', 'KEMBALI', 'वापस', 'QUAY LẠI', 'VOLVER', 'ফিরে যাও'],
        poor: [
          'Not enough coins',
          'Koin belum cukup',
          'सिक्के कम हैं',
          'Chưa đủ xu',
          'Monedas insuficientes',
          'কয়েন যথেষ্ট নয়',
        ],
        bought: ['Unlocked!', 'Terbuka!', 'अनलॉक!', 'Đã mở!', '¡Desbloqueado!', 'খোলা হলো!'],
        newtop: [
          'New on your shelf!',
          'Baru di rak kamu!',
          'आपकी शेल्फ पर नया!',
          'Mới trên kệ!',
          '¡Nuevo en tu estante!',
          'তোমার তাকে নতুন কিছু!',
        ],
        settings: ['Settings', 'Pengaturan', 'सेटिंग्स', 'Cài đặt', 'Ajustes', 'সেটিংস'],
        lang: ['Language', 'Bahasa', 'भाषा', 'Ngôn ngữ', 'Idioma', 'ভাষা'],
        sound: ['Sound', 'Suara', 'आवाज़', 'Âm thanh', 'Sonido', 'শব্দ'],
        music: ['Music', 'Musik', 'संगीत', 'Nhạc', 'Música', 'সঙ্গীত'],
        on: ['On', 'Nyala', 'चालू', 'Bật', 'Sí', 'চালু'],
        off: ['Off', 'Mati', 'बंद', 'Tắt', 'No', 'বন্ধ'],
        restart: [
          'Start this martabak over',
          'Ulangi martabak ini',
          'यह मर्तबक फिर से बनाएँ',
          'Làm lại bánh này',
          'Rehacer este martabak',
          'এই মার্তাবাক আবার শুরু করো',
        ],
        close: ['CLOSE', 'TUTUP', 'बंद करें', 'ĐÓNG', 'CERRAR', 'বন্ধ করো'],
        want: [
          '{t}, please!',
          '{t} ya!',
          '{t} चाहिए!',
          'Cho mình {t}!',
          '¡{t}, por favor!',
          '{t} দিও, প্লিজ!',
        ],
        surprise: [
          'Surprise me! 2+ toppings',
          'Terserah kamu! 2+ topping',
          'सरप्राइज़ दो! 2+ टॉपिंग',
          'Tùy bạn! 2+ topping',
          '¡Sorpréndeme! 2+ toppings',
          'আমাকে চমকে দাও! ২+ টপিং',
        ],
        special: [
          'SPECIAL — everything!',
          'SPESIAL — semua topping!',
          'स्पेशल — सब कुछ!',
          'ĐẶC BIỆT — đủ hết!',
          '¡ESPECIAL — de todo!',
          'স্পেশাল — সবকিছু!',
        ],
        pieces: [
          '{n} pieces',
          'potong {n}',
          '{n} टुकड़े',
          '{n} miếng',
          '{n} trozos',
          '{n}টি টুকরো',
        ],
        batterof: ['{b} batter', 'adonan {b}', '{b} बैटर', 'bột {b}', 'masa {b}', '{b} ব্যাটার'],
        c1a: [
          'Best martabak in town!',
          'Martabak terenak se-kota!',
          'शहर का सबसे अच्छा मर्तबक!',
          'Martabak ngon nhất phố!',
          '¡El mejor martabak de la ciudad!',
          'শহরের সেরা মার্তাবাক!',
        ],
        c1b: [
          "I'm telling all my friends!",
          'Aku mau cerita ke semua teman!',
          'सब दोस्तों को बताऊँगा!',
          'Mình sẽ kể cho cả hội!',
          '¡Se lo diré a todos!',
          'আমি সব বন্ধুকে বলব!',
        ],
        c2a: [
          'So soft and buttery!',
          'Lembut dan wangi mentega!',
          'बहुत नरम और मक्खनदार!',
          'Mềm và thơm bơ quá!',
          '¡Tan suave y mantecoso!',
          'কী নরম আর মাখনমাখা!',
        ],
        c2b: [
          'Wow, look at that sarang!',
          'Wah, sarangnya cantik!',
          'वाह, क्या हनीकॉम्ब है!',
          'Ồ, tổ ong đẹp quá!',
          '¡Guau, qué panal!',
          'ওয়াও, মৌচাকের নকশাটা দেখো!',
        ],
        c3a: [
          'Yum, thank you!',
          'Enak, makasih ya!',
          'स्वादिष्ट, धन्यवाद!',
          'Ngon, cảm ơn nhé!',
          '¡Rico, gracias!',
          'দারুণ, ধন্যবাদ!',
        ],
        c3b: [
          "I'll come back tomorrow!",
          'Besok aku balik lagi!',
          'कल फिर आऊँगा!',
          'Mai mình lại đến!',
          '¡Vuelvo mañana!',
          'কাল আবার আসব!',
        ],
        c4a: [
          'Still tasty, thanks!',
          'Tetap enak kok, makasih!',
          'फिर भी स्वादिष्ट, धन्यवाद!',
          'Vẫn ngon, cảm ơn!',
          '¡Igual está rico!',
          'এখনও সুস্বাদু, ধন্যবাদ!',
        ],
        c4b: [
          'Practice makes perfect!',
          'Latihan bikin jago!',
          'अभ्यास से माहिर बनते हैं!',
          'Luyện tập sẽ giỏi thôi!',
          '¡La práctica hace al maestro!',
          'অনুশীলনেই নিখুঁত হয়!',
        ],
        tomorrow: [
          'Tomorrow: {n} customers',
          'Besok: {n} pelanggan',
          'कल: {n} ग्राहक',
          'Ngày mai: {n} khách',
          'Mañana: {n} clientes',
          'কাল: {n} জন কাস্টমার',
        ],
        nextbuy: [
          '{c} more coins for {i}',
          '{c} koin lagi untuk {i}',
          '{i} के लिए {c} सिक्के और',
          'Thêm {c} xu để mở {i}',
          '{c} monedas más para {i}',
          '{i}-এর জন্য আরও {c} কয়েন',
        ],
        canbuy: [
          'You can unlock something new!',
          'Ada yang bisa kamu buka!',
          'आप कुछ नया अनलॉक कर सकते हैं!',
          'Bạn có thể mở món mới!',
          '¡Puedes desbloquear algo nuevo!',
          'তুমি নতুন কিছু খুলতে পারো!',
        ],
        coins: ['coins', 'koin', 'सिक्के', 'xu', 'monedas', 'কয়েন'],
        ontop: ['Toppings', 'Topping', 'टॉपिंग', 'Topping', 'Toppings', 'টপিং'],
      };
      var MM_ITEM = {
        meses: [
          'Chocolate sprinkles',
          'Meses',
          'चॉकलेट स्प्रिंकल्स',
          'Cốm sô-cô-la',
          'Chispas de chocolate',
          'চকলেট স্প্রিঙ্কলস',
        ],
        keju: ['Cheese', 'Keju', 'चीज़', 'Phô mai', 'Queso', 'পনির'],
        susu: [
          'Condensed milk',
          'Susu kental manis',
          'कंडेंस्ड मिल्क',
          'Sữa đặc',
          'Leche condensada',
          'কনডেন্সড মিল্ক',
        ],
        kacang: ['Peanuts', 'Kacang', 'मूंगफली', 'Đậu phộng', 'Cacahuetes', 'চিনাবাদাম'],
        oreo: [
          'Cookie crumbs',
          'Remahan biskuit',
          'कुकी क्रम्ब्स',
          'Vụn bánh quy',
          'Galleta triturada',
          'কুকির গুঁড়ো',
        ],
        pisang: ['Banana', 'Pisang', 'केला', 'Chuối', 'Plátano', 'কলা'],
        stroberi: [
          'Strawberry jam',
          'Selai stroberi',
          'स्ट्रॉबेरी जैम',
          'Mứt dâu',
          'Mermelada de fresa',
          'স্ট্রবেরি জ্যাম',
        ],
        almond: ['Almonds', 'Almond', 'बादाम', 'Hạnh nhân', 'Almendras', 'বাদাম'],
        original: ['Classic', 'Original', 'क्लासिक', 'Truyền thống', 'Clásica', 'ক্লাসিক'],
        pandan: ['Pandan', 'Pandan', 'पांडन', 'Lá dứa', 'Pandan', 'প্যান্ডান'],
        redvelvet: [
          'Red Velvet',
          'Red Velvet',
          'रेड वेलवेट',
          'Red Velvet',
          'Red Velvet',
          'রেড ভেলভেট',
        ],
        cokelat: ['Chocolate', 'Cokelat', 'चॉकलेट', 'Sô-cô-la', 'Chocolate', 'চকলেট'],
        lights: [
          'String lights',
          'Lampu hias',
          'झालर लाइट्स',
          'Đèn dây',
          'Guirnalda de luces',
          'স্ট্রিং লাইট',
        ],
        cat: [
          'Stall cat',
          'Kucing warung',
          'दुकान की बिल्ली',
          'Mèo quầy',
          'Gato del puesto',
          'দোকানের বেড়াল',
        ],
        neon: [
          'Neon sign',
          'Papan neon',
          'नियॉन साइन',
          'Biển neon',
          'Letrero de neón',
          'নিয়ন সাইন',
        ],
      };
      var MM_NAMES = {
        en: ['Mia', 'Leo', 'Ava', 'Noah', 'Zoe', 'Sam', 'Ella', 'Max', 'Ruby', 'Finn'],
        id: ['Rina', 'Budi', 'Sari', 'Dimas', 'Ayu', 'Joko', 'Putri', 'Andi', 'Wulan', 'Bayu'],
        hi: ['प्रिया', 'अर्जुन', 'अनन्या', 'रोहन', 'ईशा', 'कबीर', 'मीरा', 'देव', 'तारा', 'आरव'],
        vi: ['Linh', 'Minh', 'Hoa', 'Nam', 'Trang', 'Đức', 'Mai', 'Khoa', 'Lan', 'Huy'],
        es: [
          'Lucía',
          'Mateo',
          'Sofía',
          'Diego',
          'Valeria',
          'Pablo',
          'Elena',
          'Hugo',
          'Martina',
          'Leo',
        ],
        bn: [
          'আয়েশা',
          'রাফি',
          'তানিয়া',
          'সাকিব',
          'নুসরাত',
          'তামিম',
          'মিম',
          'রিয়াদ',
          'সুমি',
          'ফাহিম',
        ],
      };
      MM_LANGS.push('ar');
      MM_LANG_NAMES.ar = 'العربية';
      var MM_LANG_SHORT = {
        en: 'English',
        id: 'Indonesia',
        hi: 'हिन्दी',
        vi: 'Tiếng Việt',
        es: 'Español',
        bn: 'বাংলা',
        ar: 'العربية',
      };
      var MM_AR = {
        ftskip: 'تخطٍّ',
        shr: 'مشاركة',
        shrtxt: 'حصلت المطبق الخاص بي على {n} في Martabak Master! هل يمكنك التغلب عليها؟',
        sub: 'فطيرة خلية العسل الحلوة',
        tap: 'اضغط للبدء',
        night: 'الليلة {n}',
        open: 'الليلة {n} — المحل مفتوح!',
        soon: 'قريباً',
        welcome: 'أهلاً بعودتك يا شيف!',
        s_batter: 'اختر العجينة',
        s_batter2: 'حسب طلب الزبون',
        s_pour: 'اضغط مطوّلاً على المقلاة للصب',
        s_pour2: 'ارفع إصبعك في المنطقة الخضراء',
        s_wait: 'راقب الفقاعات وهي تكبر…',
        s_wait2: 'رشّ السكر عندما يصل المؤشر إلى الأخضر',
        s_sugar: 'الآن! رشّ السكر',
        s_sugar2: 'حرّك المرشّة فوق المقلاة',
        s_cook: 'غطِّها… تُطهى الآن!',
        s_lift: 'اسحب عرضياً لإخراجها',
        s_lift2: 'مرّر الملعقة تحتها',
        s_butter: 'ادهن الزبدة في كل مكان',
        s_butter2: 'لا تترك أي بقعة',
        s_top: 'أضف الإضافات',
        s_top2: 'اختر إضافة ثم اسحبها فوقها',
        s_grate: 'افرك بسرعة لبشر الجبن',
        s_fold: 'اسحب السهم للطي',
        s_fold2: 'انتهيت من الإضافات؟ اطوِها!',
        s_cut: 'اسحب للأسفل لتقطيع {n} قطع',
        s_cut2: 'اجعل القطع متساوية',
        s_serve: 'اسحب العلبة إلى الزبون',
        s_tap: 'اضغط للمتابعة',
        pour_ok: 'صبّ مثالي!',
        pour_low: 'رقيقة قليلاً',
        pour_high: 'فاضت!',
        sug_early: 'مبكر قليلاً',
        sug_ok: 'توقيت مثالي!',
        sug_late: 'متأخر قليلاً',
        crispy: 'حواف مقرمشة!',
        rev1: 'خلية عسل مثالية!',
        rev2: 'طبقات رائعة!',
        rev3: 'انظر إلى هذا!',
        ax_sar: 'الخلية',
        ax_but: 'الزبدة',
        ax_top: 'الإضافات',
        ax_cut: 'التقطيع',
        h1: 'أسطوري!',
        h2: 'لذيذ جداً!',
        h3: 'طيّب!',
        h4: 'أحسنت!',
        tip: 'بقشيش',
        score: 'النقاط',
        closed: 'أُغلق المحل!',
        tonight: 'بقشيش الليلة',
        served: 'المباع',
        best: 'الأفضل',
        lb: 'أفضل الطهاة',
        lbload: 'جارٍ التحميل…',
        lbnone: 'بِع أكثر لترتفع في الترتيب!',
        lbhint: 'مجموع النقاط',
        you: 'أنت',
        shop: 'المتجر',
        next: 'الليلة التالية',
        c_top: 'الإضافات',
        c_bat: 'العجائن',
        c_dec: 'العربة',
        owned: 'تملكه',
        back: 'رجوع',
        poor: 'العملات غير كافية',
        bought: 'تم الفتح!',
        newtop: 'جديد على رفّك!',
        settings: 'الإعدادات',
        lang: 'اللغة',
        sound: 'الصوت',
        music: 'الموسيقى',
        on: 'تشغيل',
        off: 'إيقاف',
        restart: 'أعد هذا المرتبك من البداية',
        close: 'إغلاق',
        want: '{t} من فضلك!',
        surprise: 'فاجئني! إضافتان أو أكثر',
        special: 'خاص — كل شيء!',
        pieces: '{n} قطع',
        batterof: 'عجينة {b}',
        c1a: 'أفضل مرتبك في المدينة!',
        c1b: 'سأخبر كل أصدقائي!',
        c2a: 'طريّة ومليئة بالزبدة!',
        c2b: 'واو، انظر إلى الخلية!',
        c3a: 'لذيذ، شكراً!',
        c3b: 'سأعود غداً!',
        c4a: 'ما زال لذيذاً، شكراً!',
        c4b: 'التمرين يصنع الإتقان!',
        tomorrow: 'غداً: {n} زبائن',
        nextbuy: '{c} عملة أخرى لـ {i}',
        canbuy: 'يمكنك فتح شيء جديد!',
        coins: 'عملات',
        ontop: 'الإضافات',
      };
      var MM_AR_ITEM = {
        meses: 'رشّات الشوكولاتة',
        keju: 'جبن',
        susu: 'حليب مكثّف',
        kacang: 'فول سوداني',
        oreo: 'فتات البسكويت',
        pisang: 'موز',
        stroberi: 'مربى الفراولة',
        almond: 'لوز',
        original: 'كلاسيكية',
        pandan: 'باندان',
        redvelvet: 'ريد فيلفت',
        cokelat: 'شوكولاتة',
        lights: 'أضواء الزينة',
        cat: 'قطة المحل',
        neon: 'لافتة نيون',
        upg: 'ترقية العربة',
      };
      (function (d) {
        for (var k in d) {
          MM_ITEM[k] = d[k].slice(0, 6);
          MM_AR_ITEM[k] = d[k][6];
        }
      })({
        cokechip: [
          'Choco chips',
          'Choco chip',
          'चॉकलेट चिप्स',
          'Sô cô la hạt',
          'Chips de chocolate',
          'চকো চিপস',
          'قطع الشوكولاتة',
        ],
        matcha: ['Matcha', 'Matcha', 'मैचा', 'Matcha', 'Matcha', 'মাচা', 'ماتشا'],
        marshmallow: [
          'Marshmallow',
          'Marshmallow',
          'मार्शमैलो',
          'Kẹo dẻo',
          'Malvaviscos',
          'মার্শম্যালো',
          'مارشميلو',
        ],
        blueberry: [
          'Blueberry',
          'Blueberry',
          'ब्लूबेरी',
          'Việt quất',
          'Arándanos',
          'ব্লুবেরি',
          'توت أزرق',
        ],
        kelapa: [
          'Coconut',
          'Kelapa parut',
          'नारियल',
          'Dừa nạo',
          'Coco rallado',
          'নারকেল',
          'جوز الهند',
        ],
        karamel: [
          'Caramel',
          'Saus karamel',
          'कैरेमल',
          'Caramel',
          'Caramelo',
          'ক্যারামেল',
          'كراميل',
        ],
        sirup: [
          'Choco syrup',
          'Sirup cokelat',
          'चॉकलेट सिरप',
          'Xi-rô sô cô la',
          'Sirope de chocolate',
          'চকো সিরাপ',
          'شراب الشوكولاتة',
        ],
        durian: ['Durian', 'Durian', 'ड्यूरियन', 'Sầu riêng', 'Durián', 'দুরিয়ান', 'دوريان'],
        ube: ['Ube', 'Ubi ungu', 'उबे', 'Khoai môn tím', 'Ube', 'উবে', 'أوبي'],
        telang: [
          'Butterfly pea',
          'Bunga telang',
          'अपराजिता',
          'Đậu biếc',
          'Flor de mariposa',
          'অপরাজিতা',
          'زهرة الفراشة',
        ],
        kopi: ['Mocha', 'Kopi mocha', 'मोका', 'Mocha', 'Moca', 'মোকা', 'موكا'],
        lantern: [
          'Paper lanterns',
          'Lampion',
          'कागज़ी लालटेन',
          'Đèn lồng',
          'Farolillos',
          'কাগজের লণ্ঠন',
          'فوانيس ورقية',
        ],
        radio: [
          'Night radio',
          'Radio malam',
          'रात का रेडियो',
          'Radio đêm',
          'Radio nocturna',
          'রাতের রেডিও',
          'مذياع الليل',
        ],
        star: [
          'Chef Star',
          'Bintang Chef',
          'शेफ स्टार',
          'Sao đầu bếp',
          'Estrella chef',
          'শেফ স্টার',
          'نجمة الشيف',
        ],
      });
      (function (d) {
        for (var k in d) {
          MM_ITEM[k] = d[k].slice(0, 6);
          MM_AR_ITEM[k] = d[k][6];
        }
      })({
        manis: [
          'Sweet Martabak',
          'Martabak Manis',
          'मीठा मार्टाबाक',
          'Martabak ngọt',
          'Martabak dulce',
          'মিষ্টি মার্তাবাক',
          'مارتاباك حلو',
        ],
        telur: [
          'Egg Martabak',
          'Martabak Telur',
          'अंडा मार्टाबाक',
          'Martabak trứng',
          'Martabak de huevo',
          'ডিমের মার্তাবাক',
          'مارتاباك البيض',
        ],
        banh: ['Bánh Mì', 'Bánh Mì', 'बान मी', 'Bánh mì', 'Bánh mì', 'বান মি', 'بان مي'],
        puri: [
          'Pani Puri',
          'Pani Puri',
          'पानी पूरी',
          'Pani Puri',
          'Pani Puri',
          'পানি পুরি',
          'باني بوري',
        ],
        tl_egg: [
          'Beaten egg',
          'Telur kocok',
          'फेंटा अंडा',
          'Trứng đánh',
          'Huevo batido',
          'ফেটানো ডিম',
          'بيض مخفوق',
        ],
        tl_beef: [
          'Minced beef',
          'Daging cincang',
          'कीमा',
          'Thịt bò băm',
          'Carne picada',
          'কিমা গরুর মাংস',
          'لحم مفروم',
        ],
        tl_leek: [
          'Scallions',
          'Daun bawang',
          'हरी प्याज़',
          'Hành lá',
          'Cebollín',
          'পেঁয়াজকলি',
          'بصل أخضر',
        ],
        tl_onion: ['Onion', 'Bawang bombay', 'प्याज़', 'Hành tây', 'Cebolla', 'পেঁয়াজ', 'بصل'],
        tl_chili: ['Chili', 'Cabai', 'मिर्च', 'Ớt', 'Chile', 'মরিচ', 'فلفل حار'],
        tl_cheese: ['Cheese', 'Keju', 'चीज़', 'Phô mai', 'Queso', 'পনির', 'جبن'],
        bm_chicken: [
          'Grilled chicken',
          'Ayam panggang',
          'ग्रिल्ड चिकन',
          'Gà nướng',
          'Pollo asado',
          'গ্রিল করা মুরগি',
          'دجاج مشوي',
        ],
        bm_pickle: [
          'Pickled carrot',
          'Acar wortel',
          'अचार गाजर',
          'Đồ chua',
          'Zanahoria encurtida',
          'আচারি গাজর',
          'جزر مخلل',
        ],
        bm_cuke: ['Cucumber', 'Timun', 'खीरा', 'Dưa leo', 'Pepino', 'শসা', 'خيار'],
        bm_cilantro: [
          'Cilantro',
          'Daun ketumbar',
          'धनिया',
          'Ngò rí',
          'Cilantro',
          'ধনেপাতা',
          'كزبرة',
        ],
        bm_chili: ['Chili', 'Cabai', 'मिर्च', 'Ớt', 'Chile', 'মরিচ', 'فلفل حار'],
        bm_sauce: [
          'Chili sauce',
          'Saus sambal',
          'चिली सॉस',
          'Tương ớt',
          'Salsa picante',
          'মরিচের সস',
          'صلصة حارة',
        ],
        bm_pate: ['Pâté', 'Pâté', 'पाटे', 'Pa-tê', 'Paté', 'প্যাটে', 'باتيه'],
        pp_potato: ['Potato', 'Kentang', 'आलू', 'Khoai tây', 'Papa', 'আলু', 'بطاطس'],
        pp_chickpea: ['Chickpeas', 'Kacang arab', 'छोले', 'Đậu gà', 'Garbanzos', 'ছোলা', 'حمص'],
        pp_onion: ['Onion', 'Bawang', 'प्याज़', 'Hành', 'Cebolla', 'পেঁয়াজ', 'بصل'],
        pp_sev: ['Sev', 'Sev', 'सेव', 'Sev', 'Sev', 'সেভ', 'سيف'],
        pp_chutney: [
          'Tamarind chutney',
          'Saus asam jawa',
          'इमली चटनी',
          'Tương me',
          'Chutney de tamarindo',
          'তেঁতুলের চাটনি',
          'صلصة التمر الهندي',
        ],
        pp_pani: ['Pani', 'Pani', 'पानी', 'Pani', 'Pani', 'পানি', 'باني'],
      });
      MM_NAMES.ar = ['ليلى', 'عمر', 'نور', 'يوسف', 'سارة', 'خالد', 'مريم', 'علي', 'هدى', 'زياد'];
      // new keys: [en, id, hi, vi, es, pt, ar]
      var MM_STR2 = {
        auto: [
          "Kitchen helper!",
          "Asisten dapur!",
          "किचन हेल्पर!",
          "Phụ bếp!",
          "¡Ayudante!",
          "রান্নার সহকারী!",
          "مساعد المطبخ!",
        ],
        auto_unlock: [
          "New perk: Kitchen helper — pause on lift or butter and it does it for you",
          "Perk baru: Asisten dapur — diam sebentar saat angkat/oles mentega, dia yang kerjakan",
          "नया पर्क: किचन हेल्पर — उठाने या मक्खन पर रुको, वह कर देगा",
          "Kỹ năng mới: Phụ bếp — dừng tay ở bước nhấc/phết bơ, phụ bếp làm giúp",
          "Nueva ventaja: Ayudante — espera al levantar o untar y lo hace por ti",
          "নতুন সুবিধা: রান্নার সহকারী — তোলা বা মাখনে থামো, সে করে দেবে",
          "ميزة جديدة: مساعد المطبخ — توقّف عند الرفع أو الزبدة وسيتولّى الأمر",
        ],
        usual: [
          "The usual, please: {t}!",
          "Yang biasa ya: {t}!",
          "हमेशा वाला: {t}!",
          "Như mọi khi nhé: {t}!",
          "Lo de siempre: {t}!",
          "সবসময়ের মতো: {t}!",
          "المعتاد من فضلك: {t}!",
        ],
        reg_new: [
          "{n} became a regular! ❤",
          "{n} jadi pelanggan tetap! ❤",
          "{n} नियमित ग्राहक बन गए! ❤",
          "{n} thành khách quen! ❤",
          "¡{n} ya es cliente fijo! ❤",
          "{n} নিয়মিত অতিথি হলেন! ❤",
          "{n} أصبح زبونًا دائمًا! ❤",
        ],
        reg_up: [
          "Friendship ❤{h} · +{c}",
          "Persahabatan ❤{h} · +{c}",
          "दोस्ती ❤{h} · +{c}",
          "Tình bạn ❤{h} · +{c}",
          "Amistad ❤{h} · +{c}",
          "বন্ধুত্ব ❤{h} · +{c}",
          "صداقة ❤{h} · +{c}",
        ],
        reg_miss: [
          "{n} hoped for 70+… they'll be back!",
          "{n} berharap 70+… nanti dia balik lagi!",
          "{n} को 70+ की उम्मीद थी… वे फिर आएँगे!",
          "{n} mong 70+… sẽ quay lại!",
          "{n} esperaba 70+… ¡volverá!",
          "{n} ৭০+ আশা করেছিল… আবার আসবে!",
          "{n} توقّع 70+… سيعود!",
        ],
        budi1: [
          "Long night driving my taxi. Your martabak keeps me going!",
          "Malam panjang narik taksi. Martabakmu bikin semangat!",
          "टैक्सी चलाते लंबी रात। तुम्हारा मर्तबक हिम्मत देता है!",
          "Đêm dài chạy taxi. Martabak của cháu tiếp sức cho chú!",
          "Noche larga en el taxi. ¡Tu martabak me da energía!",
          "ট্যাক্সি চালিয়ে লম্বা রাত। তোমার মার্তাবাক শক্তি দেয়!",
          "ليلة طويلة في التاكسي. المرتبك خاصتك يمنحني الطاقة!",
        ],
        budi2: [
          "My daughter has her big exam tomorrow. This one is for her!",
          "Besok anakku ujian besar. Yang ini buat dia!",
          "कल मेरी बेटी की बड़ी परीक्षा है। यह उसके लिए!",
          "Mai con gái chú thi lớn. Phần này cho nó!",
          "Mañana mi hija tiene su gran examen. ¡Este es para ella!",
          "কাল মেয়ের বড় পরীক্ষা। এটা ওর জন্য!",
          "غدًا امتحان ابنتي الكبير. هذه لها!",
        ],
        budi3: [
          "She passed! First in our family to go to university! 🎓",
          "Dia lulus! Pertama di keluarga kami yang kuliah! 🎓",
          "वह पास हो गई! परिवार में पहली यूनिवर्सिटी जाने वाली! 🎓",
          "Nó đỗ rồi! Người đầu tiên trong nhà vào đại học! 🎓",
          "¡Aprobó! ¡La primera de la familia en la universidad! 🎓",
          "ও পাস করেছে! পরিবারে প্রথম বিশ্ববিদ্যালয়ে! 🎓",
          "نجحت! أول من يدخل الجامعة في عائلتنا! 🎓",
        ],
        sari1: [
          "I play guitar by the bridge. Sweet martabak, sweet songs!",
          "Aku main gitar dekat jembatan. Martabak manis, lagu manis!",
          "मैं पुल के पास गिटार बजाती हूँ। मीठा मर्तबक, मीठे गाने!",
          "Mình đàn guitar bên cầu. Bánh ngọt, nhạc ngọt!",
          "Toco la guitarra junto al puente. ¡Martabak dulce, canciones dulces!",
          "আমি সেতুর পাশে গিটার বাজাই। মিষ্টি মার্তাবাক, মিষ্টি গান!",
          "أعزف الغيتار قرب الجسر. مرتبك حلو، أغانٍ حلوة!",
        ],
        sari2: [
          "A café asked me to play this weekend! So nervous…",
          "Ada kafe yang minta aku manggung akhir pekan! Deg-degan…",
          "एक कैफ़े ने इस वीकेंड बजाने बुलाया! बहुत घबराहट…",
          "Một quán cà phê mời mình hát cuối tuần! Run quá…",
          "¡Un café me pidió tocar este finde! Qué nervios…",
          "এক ক্যাফে এই সপ্তাহান্তে বাজাতে ডেকেছে! খুব ভয় লাগছে…",
          "مقهى طلب مني العزف هذا الأسبوع! متوترة جدًا…",
        ],
        sari3: [
          "They hired me! I wrote a song about your stall 🎸",
          "Aku diterima! Aku bikin lagu tentang warungmu 🎸",
          "मुझे रख लिया! मैंने तुम्हारी दुकान पर गाना लिखा 🎸",
          "Họ nhận mình rồi! Mình viết bài hát về quán bạn 🎸",
          "¡Me contrataron! Escribí una canción sobre tu puesto 🎸",
          "আমাকে নিয়েছে! তোমার দোকান নিয়ে গান লিখেছি 🎸",
          "وظّفوني! كتبت أغنية عن كشكك 🎸",
        ],
        oma1: [
          "I've eaten martabak for 60 years. Let's see yours, dear.",
          "Oma sudah makan martabak 60 tahun. Coba punyamu, Nak.",
          "मैंने 60 साल मर्तबक खाया है। देखें तुम्हारा कैसा है।",
          "Bà ăn martabak 60 năm rồi. Để bà thử của cháu.",
          "Llevo 60 años comiendo martabak. A ver el tuyo, cariño.",
          "৬০ বছর মার্তাবাক খাচ্ছি। দেখি তোমারটা কেমন।",
          "آكل المرتبك منذ 60 عامًا. لنرَ ما صنعت يا عزيزي.",
        ],
        oma2: [
          "My grandchildren visit on Sunday. I'll bring them yours.",
          "Cucu-cucu Oma datang hari Minggu. Oma bawakan punyamu.",
          "रविवार को पोते-पोतियाँ आएँगे। उनके लिए ले जाऊँगी।",
          "Chủ nhật các cháu về. Bà mang bánh của cháu cho chúng.",
          "Mis nietos vienen el domingo. Les llevaré el tuyo.",
          "রবিবার নাতি-নাতনিরা আসবে। ওদের জন্য নিয়ে যাব।",
          "أحفادي يزورونني الأحد. سآخذ لهم من عندك.",
        ],
        oma3: [
          "They begged for more! You're family now, dear ❤",
          "Mereka minta lagi! Kamu sudah keluarga, Nak ❤",
          "वे और माँग रहे थे! अब तुम परिवार हो ❤",
          "Chúng đòi thêm! Giờ cháu là người nhà rồi ❤",
          "¡Pedían más! Ya eres de la familia, cariño ❤",
          "ওরা আরও চাইছিল! তুমি এখন পরিবারের ❤",
          "طلبوا المزيد! أنت من العائلة الآن ❤",
        ],
        tip_early: [
          'Tip: sugar went on early — wait for the green zone',
          'Tips: gula terlalu cepat — tunggu zona hijau',
          'टिप: चीनी जल्दी डाली — हरे ज़ोन का इंतज़ार करो',
          'Mẹo: rắc đường sớm quá — chờ vùng xanh',
          'Consejo: azúcar muy pronto — espera la zona verde',
          'টিপ: চিনি আগে দিয়েছ — সবুজ জোনের অপেক্ষা করো',
          'نصيحة: السكر مبكر — انتظر المنطقة الخضراء',
        ],
        tip_late: [
          'Tip: sugar went on late — add it in the green zone',
          'Tips: gula terlambat — taburkan di zona hijau',
          'टिप: चीनी देर से डाली — हरे ज़ोन में डालो',
          'Mẹo: rắc đường muộn — rắc trong vùng xanh',
          'Consejo: azúcar tarde — échala en la zona verde',
          'টিপ: চিনি দেরিতে দিয়েছ — সবুজ জোনে দাও',
          'نصيحة: السكر متأخر — أضفه في المنطقة الخضراء',
        ],
        tip_pour: [
          'Tip: let go of the pour inside the green zone',
          'Tips: lepas tuangan tepat di zona hijau',
          'टिप: हरे ज़ोन में ही डालना रोको',
          'Mẹo: thả tay khi kim ở vùng xanh',
          'Consejo: suelta el vertido en la zona verde',
          'টিপ: সবুজ জোনে ঢালা থামাও',
          'نصيحة: توقف عن الصب في المنطقة الخضراء',
        ],
        tip_butter: [
          'Tip: spread butter over the whole cake',
          'Tips: oles mentega ke seluruh permukaan',
          'टिप: पूरे केक पर मक्खन फैलाओ',
          'Mẹo: phết bơ khắp mặt bánh',
          'Consejo: unta mantequilla por todo el pastel',
          'টিপ: পুরো কেকে মাখন লাগাও',
          'نصيحة: وزّع الزبدة على الكعكة كلها',
        ],
        tip_tops: [
          'Tip: cover more with exactly the toppings ordered',
          'Tips: tabur lebih rata, sesuai pesanan',
          'टिप: ऑर्डर वाली टॉपिंग ज़्यादा फैलाओ',
          'Mẹo: rắc đều hơn đúng loại khách gọi',
          'Consejo: cubre más con los toppings pedidos',
          'টিপ: অর্ডারের টপিং আরও ছড়িয়ে দাও',
          'نصيحة: غطِّ أكثر بالإضافات المطلوبة فقط',
        ],
        tip_cut: [
          'Tip: space your cuts evenly',
          'Tips: buat potongan dengan jarak yang sama',
          'टिप: कट बराबर दूरी पर लगाओ',
          'Mẹo: cắt các miếng đều nhau',
          'Consejo: corta en porciones iguales',
          'টিপ: সমান দূরত্বে কাটো',
          'نصيحة: اجعل القطع متساوية',
        ],
        tip_gen: [
          'Tip: next time, focus on {a}',
          'Tips: lain kali, fokus di {a}',
          'टिप: अगली बार {a} पर ध्यान दो',
          'Mẹo: lần sau tập trung vào {a}',
          'Consejo: la próxima vez, cuida {a}',
          'টিপ: পরের বার {a}-এ মন দাও',
          'نصيحة: في المرة القادمة ركّز على {a}',
        ],
        celeb: [
          'Celebrity guest! Signature order · tips ×2.5',
          'Tamu selebriti! Pesanan khas · tip ×2.5',
          'सेलिब्रिटी मेहमान! सिग्नेचर ऑर्डर · टिप ×2.5',
          'Khách nổi tiếng! Món đặc trưng · tip ×2.5',
          '¡Invitado famoso! Pedido estrella · ×2.5',
          'সেলিব্রিটি অতিথি! সিগনেচার অর্ডার · টিপ ×২.৫',
          'ضيف مشهور! طلب مميز · بقشيش ×2.5',
        ],
        sig: [
          'My signature: {t}!',
          'Menu khasku: {t}!',
          'मेरा सिग्नेचर: {t}!',
          'Món ruột của tôi: {t}!',
          'Mi especialidad: {t}!',
          'আমার সিগনেচার: {t}!',
          'طبقي المميز: {t}!',
        ],
        dch: [
          'Daily Challenge!',
          'Tantangan Harian!',
          'दैनिक चुनौती!',
          'Thử thách hằng ngày!',
          '¡Reto diario!',
          'দৈনিক চ্যালেঞ্জ!',
          'التحدي اليومي!',
        ],
        dch_sub: [
          'Score 85+ on this order · +{c}',
          'Skor 85+ untuk pesanan ini · +{c}',
          'इस ऑर्डर पर 85+ स्कोर · +{c}',
          'Đạt 85+ điểm món này · +{c}',
          'Saca 85+ en este pedido · +{c}',
          'এই অর্ডারে ৮৫+ স্কোর · +{c}',
          'احصل على 85+ في هذا الطلب · +{c}',
        ],
        dch_line: [
          'Daily challenge: {t}!',
          'Tantangan hari ini: {t}!',
          'आज की चुनौती: {t}!',
          'Thử thách hôm nay: {t}!',
          'Reto de hoy: {t}!',
          'আজকের চ্যালেঞ্জ: {t}!',
          'تحدي اليوم: {t}!',
        ],
        dch_win: [
          'Daily challenge cleared! +{c}',
          'Tantangan harian selesai! +{c}',
          'दैनिक चुनौती पूरी! +{c}',
          'Hoàn thành thử thách! +{c}',
          '¡Reto diario superado! +{c}',
          'দৈনিক চ্যালেঞ্জ জিতেছ! +{c}',
          'أنجزت التحدي اليومي! +{c}',
        ],
        dch_fail: [
          'So close! Needs 85+ · try again next night',
          'Hampir! Butuh 85+ · coba lagi malam berikutnya',
          'बस थोड़ा! 85+ चाहिए · अगली रात फिर कोशिश करो',
          'Suýt nữa! Cần 85+ · thử lại đêm sau',
          '¡Casi! Necesitas 85+ · inténtalo otra noche',
          'প্রায় হয়ে গেছিল! ৮৫+ লাগবে · পরের রাতে আবার চেষ্টা করো',
          'اقتربت! تحتاج 85+ · حاول في الليلة التالية',
        ],
        dch_done: [
          'Cleared today! Streak {n} 🔥',
          'Selesai hari ini! Beruntun {n} 🔥',
          'आज पूरा! लगातार {n} 🔥',
          'Đã xong hôm nay! Chuỗi {n} 🔥',
          '¡Hecho hoy! Racha {n} 🔥',
          'আজ শেষ! টানা {n} 🔥',
          'أُنجز اليوم! سلسلة {n} 🔥',
        ],
        dch_wait: [
          'Appears as a night\'s first guest',
          'Muncul sebagai tamu pertama malam',
          'रात के पहले मेहमान के रूप में आता है',
          'Xuất hiện là khách đầu tiên mỗi đêm',
          'Aparece como primer cliente de la noche',
          'রাতের প্রথম অতিথি হয়ে আসে',
          'يظهر كأول ضيف في الليلة',
        ],
        cut_perfect: [
          'PERFECT CUT!',
          'POTONGAN SEMPURNA!',
          'परफेक्ट कट!',
          'CẮT HOÀN HẢO!',
          '¡CORTE PERFECTO!',
          'পারফেক্ট কাট!',
          'قطع مثالي!',
        ],
        cut_nice: [
          'Clean cut!',
          'Potongan rapi!',
          'साफ़ कट!',
          'Cắt gọn!',
          '¡Buen corte!',
          'পরিষ্কার কাট!',
          'قطع نظيف!',
        ],
        ready: [
          "LET'S COOK!",
          'AYO MASAK!',
          'चलो पकाएँ!',
          'NẤU THÔI!',
          '¡A COCINAR!',
          'চলো রাঁধি!',
          'هيا نطبخ!',
        ],
        loading: [
          'Heating the pan…',
          'Memanaskan loyang…',
          'पैन गरम हो रहा है…',
          'Đang làm nóng chảo…',
          'Calentando la sartén…',
          'প্যান গরম হচ্ছে…',
          'تسخين المقلاة…',
        ],
        tip1: [
          'Sugar on green = perfect sarang!',
          'Gula saat hijau = sarang sempurna!',
          'हरे पर चीनी = परफेक्ट हनीकॉम्ब!',
          'Rắc đường lúc xanh = tổ ong hoàn hảo!',
          'Azúcar en verde = panal perfecto',
          'সবুজে চিনি = নিখুঁত মৌচাক!',
          'السكر عند الأخضر = خلية مثالية!',
        ],
        tip2: [
          'Every buttered spot counts.',
          'Setiap olesan mentega dihitung.',
          'हर मक्खन वाली जगह गिनी जाती है।',
          'Mỗi chỗ phết bơ đều được tính.',
          'Cada rincón con mantequilla cuenta.',
          'প্রতিটা মাখন-মাখা জায়গা গোনা হয়।',
          'كل بقعة زبدة تُحسب.',
        ],
        tip3: [
          'Even cuts = bigger tips!',
          'Potongan rata = tip lebih besar!',
          'बराबर टुकड़े = ज़्यादा टिप!',
          'Cắt đều = tip nhiều hơn!',
          'Cortes iguales = más propina',
          'সমান কাটা = বেশি টিপ!',
          'قطع متساوية = بقشيش أكبر!',
        ],
        tip4: [
          'Keep a streak of 85+ for bonus tips!',
          'Jaga streak skor 85+ untuk bonus tip!',
          '85+ की लकीर = बोनस टिप!',
          'Giữ chuỗi 85+ để nhận thêm tip!',
          '¡Racha de 85+ = propina extra!',
          'বোনাস টিপের জন্য ৮৫+ ধারা ধরে রাখো!',
          'حافظ على سلسلة 85+ لبقشيش إضافي!',
        ],
        ev_rush: [
          'Rush Hour',
          'Jam Sibuk',
          'रश आवर',
          'Giờ cao điểm',
          'Hora punta',
          'ব্যস্ত সময়',
          'ساعة الذروة',
        ],
        ev_cheese: [
          'Cheese Night',
          'Malam Keju',
          'चीज़ नाइट',
          'Đêm phô mai',
          'Noche de queso',
          'পনির রাত',
          'ليلة الجبن',
        ],
        ev_critic: [
          'Food Critic Night',
          'Malam Kritikus',
          'फूड क्रिटिक नाइट',
          'Đêm nhà phê bình',
          'Noche del crítico',
          'খাদ্য সমালোচক রাত',
          'ليلة الناقد',
        ],
        ev_rain: [
          'Rainy Night',
          'Malam Hujan',
          'बारिश की रात',
          'Đêm mưa',
          'Noche lluviosa',
          'বৃষ্টির রাত',
          'ليلة ماطرة',
        ],
        ev_fest: [
          'Night Festival',
          'Festival Malam',
          'रात का उत्सव',
          'Lễ hội đêm',
          'Festival nocturno',
          'রাতের উৎসব',
          'مهرجان الليل',
        ],
        evd_rush: [
          '+1 customer · tips ×1.2',
          '+1 pelanggan · tip ×1,2',
          '+1 ग्राहक · टिप ×1.2',
          '+1 khách · tip ×1.2',
          '+1 cliente · propina ×1.2',
          '+১ কাস্টমার · টিপ ×১.২',
          '+1 زبون · بقشيش ×1.2',
        ],
        evd_cheese: [
          'Everyone wants cheese · tips ×1.2',
          'Semua mau keju · tip ×1,2',
          'सबको चीज़ चाहिए · टिप ×1.2',
          'Ai cũng muốn phô mai · tip ×1.2',
          'Todos quieren queso · ×1.2',
          'সবাই পনির চায় · টিপ ×১.২',
          'الجميع يريد الجبن · ×1.2',
        ],
        evd_critic: [
          'Last guest is a critic · tips ×3',
          'Tamu terakhir kritikus · tip ×3',
          'आखिरी मेहमान क्रिटिक · टिप ×3',
          'Khách cuối là nhà phê bình · ×3',
          'El último es un crítico · ×3',
          'শেষ অতিথি একজন সমালোচক · টিপ ×৩',
          'آخر زبون ناقد · بقشيش ×3',
        ],
        evd_rain: [
          'Cozy rain · tips ×1.15',
          'Hujan syahdu · tip ×1,15',
          'सुहानी बारिश · टिप ×1.15',
          'Mưa ấm áp · tip ×1.15',
          'Lluvia acogedora · ×1.15',
          'আরামদায়ক বৃষ্টি · টিপ ×১.১৫',
          'مطر دافئ · ×1.15',
        ],
        evd_fest: [
          'Lanterns & specials · tips ×1.25',
          'Lampion & pesanan spesial · tip ×1,25',
          'लालटेन और स्पेशल · टिप ×1.25',
          'Đèn lồng & món đặc biệt · ×1.25',
          'Farolillos y especiales · ×1.25',
          'লণ্ঠন আর স্পেশাল · টিপ ×১.২৫',
          'فوانيس وطلبات خاصة · ×1.25',
        ],
        thick: [
          'EXTRA THICK',
          'EKSTRA TEBAL',
          'एक्स्ट्रा मोटा',
          'SIÊU DÀY',
          'EXTRA GRUESO',
          'অতিরিক্ত মোটা',
          'سميك جداً',
        ],
        crispy2: [
          'THIN & CRISPY',
          'TIPIS KERING',
          'पतला और कुरकुरा',
          'MỎNG GIÒN',
          'FINO Y CRUJIENTE',
          'পাতলা ও মচমচে',
          'رقيق ومقرمش',
        ],
        streak: [
          'Streak ×{n}',
          'Streak ×{n}',
          'लकीर ×{n}',
          'Chuỗi ×{n}',
          'Racha ×{n}',
          'ধারা ×{n}',
          'سلسلة ×{n}',
        ],
        lvup: [
          'Chef level {n}! +{c} coins',
          'Level chef {n}! +{c} koin',
          'शेफ लेवल {n}! +{c} सिक्के',
          'Cấp đầu bếp {n}! +{c} xu',
          '¡Nivel de chef {n}! +{c}',
          'শেফ লেভেল {n}! +{c} কয়েন',
          'مستوى الشيف {n}! +{c}',
        ],
        chef: [
          'Chef Lv {n}',
          'Chef Lv {n}',
          'शेफ Lv {n}',
          'Đầu bếp Lv {n}',
          'Chef Nv {n}',
          'শেফ লেভেল {n}',
          'الشيف مستوى {n}',
        ],
        upgd: [
          '+6% tips per level',
          '+6% tip tiap level',
          'हर लेवल +6% टिप',
          '+6% tip mỗi cấp',
          '+6% propina por nivel',
          'প্রতি লেভেলে +৬% টিপ',
          '+6% بقشيش لكل مستوى',
        ],
        c_upg: ['Upgrades', 'Upgrade', 'अपग्रेड', 'Nâng cấp', 'Mejoras', 'আপগ্রেড', 'الترقيات'],
        golden: [
          'Golden guest! Tips ×2',
          'Tamu emas! Tip ×2',
          'गोल्डन मेहमान! टिप ×2',
          'Khách vàng! Tip ×2',
          '¡Cliente dorado! ×2',
          'সোনালি অতিথি! টিপ ×২',
          'زبون ذهبي! بقشيش ×2',
        ],
        critic: [
          'Food critic!',
          'Kritikus kuliner!',
          'फूड क्रिटिक!',
          'Nhà phê bình!',
          '¡Crítico gastronómico!',
          'খাদ্য সমালোচক!',
          'ناقد طعام!',
        ],
        bonus: ['Bonus', 'Bonus', 'बोनस', 'Thưởng', 'Bonus', 'বোনাস', 'مكافأة'],
      };
      Object.assign(MM_STR2, {
        daily: [
          'Daily gift',
          'Hadiah harian',
          'दैनिक उपहार',
          'Quà hằng ngày',
          'Regalo diario',
          'দৈনিক উপহার',
          'هدية يومية',
        ],
        dayn: ['Day {n}', 'Hari {n}', 'दिन {n}', 'Ngày {n}', 'Día {n}', 'দিন {n}', 'اليوم {n}'],
        claim: ['Claim', 'Klaim', 'पाएँ', 'Nhận', 'Reclamar', 'নাও', 'استلم'],
        claimed: [
          'Claimed',
          'Diambil',
          'ले लिया',
          'Đã nhận',
          'Reclamado',
          'নেওয়া হয়েছে',
          'تم الاستلام',
        ],
        comeback: [
          'Come back tomorrow!',
          'Kembali besok ya!',
          'कल फिर आना!',
          'Mai quay lại nhé!',
          '¡Vuelve mañana!',
          'কাল আবার এসো!',
          'عد غداً!',
        ],
        missions: ['Missions', 'Misi', 'मिशन', 'Nhiệm vụ', 'Misiones', 'মিশন', 'المهام'],
        m_serve: [
          'Serve {n} customers',
          'Layani {n} pelanggan',
          '{n} ग्राहकों को परोसें',
          'Phục vụ {n} khách',
          'Sirve a {n} clientes',
          '{n} জন কাস্টমারকে পরিবেশন করো',
          'قدّم لـ {n} زبائن',
        ],
        m_wow: [
          'Get {n} top ratings (92+)',
          'Raih {n} nilai top (92+)',
          '{n} टॉप रेटिंग पाएँ (92+)',
          'Đạt {n} điểm cao (92+)',
          'Logra {n} notas altas (92+)',
          '{n}টি সেরা রেটিং পাও (৯২+)',
          'احصل على {n} تقييمات عالية (92+)',
        ],
        m_tip: [
          'Earn {n} coins in tips',
          'Kumpulkan tip {n} koin',
          'टिप में {n} सिक्के कमाएँ',
          'Kiếm {n} xu tiền tip',
          'Gana {n} monedas en propinas',
          'টিপে {n} কয়েন জিতো',
          'اكسب {n} عملة بقشيشاً',
        ],
        m_var: [
          'Use {n} different toppings',
          'Pakai {n} topping berbeda',
          '{n} अलग टॉपिंग इस्तेमाल करें',
          'Dùng {n} loại topping khác nhau',
          'Usa {n} coberturas distintas',
          '{n}টি আলাদা টপিং ব্যবহার করো',
          'استخدم {n} إضافات مختلفة',
        ],
        m_spec: [
          'Serve {n} special orders',
          'Layani {n} pesanan spesial',
          '{n} खास ऑर्डर परोसें',
          'Phục vụ {n} đơn đặc biệt',
          'Sirve {n} pedidos especiales',
          '{n}টি স্পেশাল অর্ডার পরিবেশন করো',
          'قدّم {n} طلبات خاصة',
        ],
        m_str: [
          'Reach a ×{n} streak',
          'Capai streak ×{n}',
          '×{n} स्ट्रीक पाएँ',
          'Đạt chuỗi ×{n}',
          'Alcanza una racha ×{n}',
          '×{n} ধারায় পৌঁছাও',
          'حقق سلسلة ×{n}',
        ],
        m_done: [
          'Mission complete!',
          'Misi selesai!',
          'मिशन पूरा!',
          'Hoàn thành nhiệm vụ!',
          '¡Misión cumplida!',
          'মিশন সম্পূর্ণ!',
          'اكتملت المهمة!',
        ],
        allmis: [
          'All missions bonus',
          'Bonus semua misi',
          'सभी मिशन बोनस',
          'Thưởng hoàn thành hết',
          'Bonus de todas las misiones',
          'সব মিশনের বোনাস',
          'مكافأة كل المهام',
        ],
        album: ['Album', 'Album', 'एल्बम', 'Album', 'Álbum', 'অ্যালবাম', 'الألبوم'],
        stamps: [
          '{a}/{b} stamps',
          '{a}/{b} stempel',
          '{a}/{b} स्टैम्प',
          '{a}/{b} tem',
          '{a}/{b} sellos',
          '{a}/{b} স্ট্যাম্প',
          '{a}/{b} ختم',
        ],
        newstamp: [
          'New stamp!',
          'Stempel baru!',
          'नया स्टैम्प!',
          'Tem mới!',
          '¡Sello nuevo!',
          'নতুন স্ট্যাম্প!',
          'ختم جديد!',
        ],
        albumhint: [
          'Serve 80+ orders to collect stamps',
          'Sajikan pesanan 80+ untuk stempel',
          'स्टैम्प के लिए 80+ ऑर्डर परोसें',
          'Phục vụ đơn 80+ để lấy tem',
          'Sirve pedidos 80+ para sellos',
          'স্ট্যাম্প জমাতে ৮০+ অর্ডার পরিবেশন করো',
          'قدّم طلبات 80+ لجمع الأختام',
        ],
        away: [
          'Your stall kept selling!',
          'Warungmu tetap jualan!',
          'आपका ठेला बिकता रहा!',
          'Quầy vẫn bán khi bạn vắng!',
          '¡Tu puesto siguió vendiendo!',
          'তোমার দোকান বিক্রি করেই গেছে!',
          'عربتك واصلت البيع!',
        ],
        awayh: [
          'Away for {h}h',
          'Pergi {h} jam',
          '{h} घंटे दूर रहे',
          'Vắng mặt {h} giờ',
          'Ausente {h} h',
          '{h} ঘণ্টা দূরে',
          'غبت {h} ساعة',
        ],
        todaytop: [
          'Star topping today: {t}',
          'Topping bintang hari ini: {t}',
          'आज का स्टार टॉपिंग: {t}',
          'Topping sao hôm nay: {t}',
          'Cobertura estrella de hoy: {t}',
          'আজকের তারকা টপিং: {t}',
          'إضافة اليوم: {t}',
        ],
        todaytopb: [
          '+30% tips when used',
          '+30% tip jika dipakai',
          'उपयोग पर +30% टिप',
          '+30% tip khi dùng',
          '+30% propinas al usarla',
          'ব্যবহার করলে +৩০% টিপ',
          '+30% بقشيش عند استخدامها',
        ],
        g_gold: [
          'Golden guest',
          'Tamu emas',
          'गोल्डन मेहमान',
          'Khách vàng',
          'Cliente dorado',
          'সোনালি অতিথি',
          'زبون ذهبي',
        ],
        g_spec: [
          'Special order',
          'Pesanan spesial',
          'खास ऑर्डर',
          'Đơn đặc biệt',
          'Pedido especial',
          'স্পেশাল অর্ডার',
          'طلب خاص',
        ],
        g_surp: [
          'Surprise order',
          'Pesanan kejutan',
          'सरप्राइज़ ऑर्डर',
          'Đơn bất ngờ',
          'Pedido sorpresa',
          'চমকের অর্ডার',
          'طلب مفاجأة',
        ],
        closebtn: ['Close', 'Tutup', 'बंद करें', 'Đóng', 'Cerrar', 'বন্ধ করো', 'إغلاق'],
      });
      Object.assign(MM_STR2, {
        m_spec: [
          'Special orders ×{n}',
          'Pesanan spesial ×{n}',
          'खास ऑर्डर ×{n}',
          'Đơn đặc biệt ×{n}',
          'Pedidos especiales ×{n}',
          'স্পেশাল অর্ডার ×{n}',
          'طلبات خاصة ×{n}',
        ],
        m_wow: [
          'Top ratings (92+) ×{n}',
          'Nilai top (92+) ×{n}',
          'टॉप रेटिंग (92+) ×{n}',
          'Điểm cao (92+) ×{n}',
          'Notas altas (92+) ×{n}',
          'সেরা রেটিং (৯২+) ×{n}',
          'تقييمات عالية (92+) ×{n}',
        ],
        m_serve: [
          'Serve customers ×{n}',
          'Layani pelanggan ×{n}',
          'ग्राहकों को परोसें ×{n}',
          'Phục vụ khách ×{n}',
          'Sirve clientes ×{n}',
          'কাস্টমার পরিবেশন ×{n}',
          'قدّم للزبائن ×{n}',
        ],
        m_var: [
          'Different toppings ×{n}',
          'Topping berbeda ×{n}',
          'अलग टॉपिंग ×{n}',
          'Topping khác nhau ×{n}',
          'Coberturas distintas ×{n}',
          'আলাদা টপিং ×{n}',
          'إضافات مختلفة ×{n}',
        ],
      });
      Object.assign(MM_STR2, {
        stard: [
          '+25% tips, forever',
          '+25% tip, selamanya',
          '+25% टिप, हमेशा',
          '+25% tip, vĩnh viễn',
          '+25% propinas, siempre',
          'চিরকাল +২৫% টিপ',
          '+25% بقشيش دائماً',
        ],
        noban: [
          'No {t}, please!',
          'Tanpa {t}, ya!',
          '{t} नहीं, प्लीज़!',
          'Không {t} nhé!',
          '¡Sin {t}, por favor!',
          '{t} দিও না, প্লিজ!',
          'بدون {t} من فضلك!',
        ],
        extraq: [
          'Extra {t}!',
          '{t} ekstra!',
          'एक्स्ट्रा {t}!',
          'Thêm nhiều {t}!',
          '¡Extra de {t}!',
          'বাড়তি {t}!',
          'المزيد من {t}!',
        ],
        starbuy: [
          'Star ×{n}!',
          'Bintang ×{n}!',
          'स्टार ×{n}!',
          'Sao ×{n}!',
          '¡Estrella ×{n}!',
          'স্টার ×{n}!',
          'نجمة ×{n}!',
        ],
      });
      Object.assign(MM_STR2, {
        s_wait: [
          'Tap the big bubbles!',
          'Ketuk gelembung besar!',
          'बड़े बुलबुलों पर टैप करें!',
          'Chạm vào bọt lớn!',
          '¡Toca las burbujas grandes!',
          'বড় বুদবুদে ট্যাপ করো!',
          'اضغط على الفقاعات الكبيرة!',
        ],
      });
      Object.assign(MM_STR2, {
        g_bubble: ['HONEYCOMB', 'SARANG', 'छत्ता', 'TỔ ONG', 'PANAL', 'মৌচাক', 'قرص العسل'],
      });
      Object.assign(MM_STR2, {
        tipbonus: [
          'Your tip bonus',
          'Bonus tip kamu',
          'आपका टिप बोनस',
          'Thưởng tip của bạn',
          'Tu bonus de propinas',
          'তোমার টিপ বোনাস',
          'مكافأة البقشيش لديك',
        ],
      });
      Object.assign(MM_STR2, {
        c_menu: ['Menu', 'Menu', 'मेन्यू', 'Thực đơn', 'Menú', 'মেনু', 'القائمة'],
        needlv: [
          'Needs Chef Lv {n}',
          'Butuh Chef Lv {n}',
          'शेफ Lv {n} चाहिए',
          'Cần Đầu bếp Lv {n}',
          'Requiere Chef Nv {n}',
          'শেফ লেভেল {n} লাগবে',
          'يتطلب الشيف مستوى {n}',
        ],
        needdish: [
          'Unlock the dish first',
          'Buka menunya dulu',
          'पहले व्यंजन खोलें',
          'Hãy mở món trước',
          'Desbloquea el plato primero',
          'আগে খাবারটা খোলো',
          'افتح الطبق أولاً',
        ],
        newdish: [
          'New dish unlocked!',
          'Menu baru terbuka!',
          'नया व्यंजन खुला!',
          'Mở khóa món mới!',
          '¡Plato nuevo desbloqueado!',
          'নতুন খাবার খোলা হলো!',
          'تم فتح طبق جديد!',
        ],
        unlockd: [
          'Ready to unlock',
          'Siap dibuka',
          'खोलने के लिए तैयार',
          'Sẵn sàng mở',
          'Listo para desbloquear',
          'খোলার জন্য তৈরি',
          'جاهز للفتح',
        ],
        t_fill: [
          'Add the fillings',
          'Tambahkan isian',
          'भरावन डालें',
          'Thêm nhân',
          'Añade el relleno',
          'পুর যোগ করো',
          'أضف الحشوة',
        ],
        t_fill2: [
          'Pick a filling, drag it over the dough',
          'Pilih isian, seret ke adonan',
          'भरावन चुनें और आटे पर खींचें',
          'Chọn nhân, kéo lên bột',
          'Elige un relleno y arrástralo',
          'একটা পুর বেছে ময়দার ওপর টানো',
          'اختر حشوة واسحبها فوق العجين',
        ],
        rvd1: [
          'DELICIOUS!',
          'LEZAT BANGET!',
          'बहुत स्वादिष्ट!',
          'NGON TUYỆT!',
          '¡DELICIOSO!',
          'সুস্বাদু!',
          'لذيذ جداً!',
        ],
        rvd2: ['TASTY!', 'ENAK!', 'स्वादिष्ट!', 'NGON!', '¡RICO!', 'মজাদার!', 'لذيذ!'],
        rvd3: ['NOT BAD', 'LUMAYAN', 'ठीक-ठाक', 'ĐƯỢC ĐÓ', 'NO ESTÁ MAL', 'মন্দ না', 'لا بأس'],
        ax_pour: ['Pour', 'Tuang', 'डालना', 'Rót', 'Vertido', 'ঢালো', 'الصب'],
        ax_spread: ['Spread', 'Sebaran', 'फैलाव', 'Độ phủ', 'Reparto', 'ছড়াও', 'التوزيع'],
        ax_slice: ['Slice', 'Belah', 'चीरा', 'Rạch', 'Corte', 'কাটো', 'الشق'],
        ax_pate: ['Spread', 'Olesan', 'लेप', 'Phết', 'Untado', 'ছড়াও', 'الدهن'],
        ax_close: ['Wrap', 'Bungkus', 'लपेटना', 'Gói', 'Envolver', 'মোড়ো', 'اللف'],
        ax_crack: ['Crack', 'Retak', 'फोड़ना', 'Đục lỗ', 'Romper', 'ভাঙো', 'الكسر'],
        ax_fill: ['Filling', 'Isian', 'भरावन', 'Nhân', 'Relleno', 'পুর', 'الحشو'],
        ax_pani: ['Pani', 'Pani', 'पानी', 'Pani', 'Pani', 'পানি', 'باني'],
        ax_plate: ['Speed', 'Kecepatan', 'गति', 'Tốc độ', 'Rapidez', 'গতি', 'السرعة'],
        bm_slice: [
          'Swipe along the bread to open it',
          'Geser di sepanjang roti untuk membelahnya',
          'रोटी खोलने के लिए ऊपर से सरकाएँ',
          'Vuốt dọc ổ bánh để rạch',
          'Desliza sobre el pan para abrirlo',
          'রুটির পাশ বরাবর সোয়াইপ করে খোলো',
          'اسحب على الخبز لفتحه',
        ],
        bm_slice2: [
          'Slide from left to right',
          'Geser dari kiri ke kanan',
          'बाएँ से दाएँ सरकाएँ',
          'Vuốt từ trái sang phải',
          'De izquierda a derecha',
          'বাঁ থেকে ডানে টানো',
          'من اليسار إلى اليمين',
        ],
        bm_spread: [
          'Spread the pâté',
          'Oleskan pâté',
          'पाटे लगाएँ',
          'Phết pa-tê',
          'Unta el paté',
          'প্যাটে ছড়াও',
          'ادهن الباتيه',
        ],
        bm_spread2: [
          'Cover the whole bread',
          'Ratakan ke seluruh roti',
          'पूरी रोटी पर लगाएँ',
          'Phủ kín bánh',
          'Cubre todo el pan',
          'পুরো রুটি ঢেকে দাও',
          'غطِّ الخبز كله',
        ],
        bm_fill: [
          'Stack the fillings',
          'Susun isiannya',
          'भरावन जमाएँ',
          'Xếp nhân vào',
          'Apila los rellenos',
          'পুরগুলো সাজাও',
          'رتّب الحشوات',
        ],
        bm_fill2: [
          'Pick an ingredient, drag it over the bread',
          'Pilih bahan, seret ke roti',
          'सामग्री चुनें और रोटी पर खींचें',
          'Chọn nguyên liệu, kéo lên bánh',
          'Elige un ingrediente y arrástralo',
          'একটা উপকরণ বেছে রুটির ওপর টানো',
          'اختر مكوّناً واسحبه فوق الخبز',
        ],
        bm_close: [
          'Close the sandwich!',
          'Tutup rotinya!',
          'सैंडविच बंद करें!',
          'Đóng bánh lại!',
          '¡Cierra el sándwich!',
          'স্যান্ডউইচ বন্ধ করো!',
          'أغلق الساندويتش!',
        ],
        bm_close2: [
          'Drag the arrow to close',
          'Seret panah untuk menutup',
          'बंद करने के लिए तीर खींचें',
          'Kéo mũi tên để đóng',
          'Arrastra la flecha para cerrar',
          'বন্ধ করতে তীর টানো',
          'اسحب السهم للإغلاق',
        ],
        pp_crack: [
          'Tap each puri to crack it',
          'Ketuk tiap puri untuk melubanginya',
          'हर पूरी को फोड़ने के लिए टैप करें',
          'Chạm từng puri để đục lỗ',
          'Toca cada puri para romperlo',
          'ভাঙতে প্রতিটা পুরিতে ট্যাপ করো',
          'اضغط على كل بوري لكسره',
        ],
        pp_crack2: [
          'Make a little hole on top',
          'Buat lubang kecil di atasnya',
          'ऊपर छोटा छेद करें',
          'Đục một lỗ nhỏ ở trên',
          'Haz un huequito arriba',
          'ওপরে ছোট্ট একটা গর্ত করো',
          'اصنع ثقباً صغيراً في الأعلى',
        ],
        pp_fill: [
          'Fill every puri',
          'Isi setiap puri',
          'हर पूरी भरें',
          'Nhồi nhân vào từng puri',
          'Rellena cada puri',
          'প্রতিটা পুরি ভরো',
          'املأ كل بوري',
        ],
        pp_fill2: [
          'Pick a filling, tap the puris',
          'Pilih isian, ketuk puri',
          'भरावन चुनें, पूरी पर टैप करें',
          'Chọn nhân, chạm vào puri',
          'Elige un relleno y toca los puris',
          'একটা পুর বেছে পুরিগুলোতে ট্যাপ করো',
          'اختر حشوة واضغط على البوري',
        ],
        pp_pour: [
          'Hold to pour the pani',
          'Tahan untuk menuang pani',
          'पानी डालने के लिए दबाए रखें',
          'Giữ để rót pani',
          'Mantén para servir el pani',
          'পানি ঢালতে ধরে রাখো',
          'اضغط مطوّلاً لصب الباني',
        ],
        pp_pour2: [
          'Let go when the puri is full',
          'Lepas saat puri penuh',
          'पूरी भर जाए तब छोड़ें',
          'Thả tay khi puri đầy',
          'Suelta cuando el puri esté lleno',
          'পুরি ভরে গেলে ছেড়ে দাও',
          'اترك عندما يمتلئ البوري',
        ],
      });
      Object.assign(MM_STR2, {
        ds_manis: ['Sweet', 'Manis', 'मीठा', 'Ngọt', 'Dulce', 'মিষ্টি', 'حلو'],
        ds_telur: ['Egg', 'Telur', 'अंडा', 'Trứng', 'Huevo', 'ডিম', 'بيض'],
        ds_banh: ['Bánh Mì', 'Bánh Mì', 'बान मी', 'Bánh Mì', 'Bánh Mì', 'বান মি', 'بان مي'],
        ds_puri: [
          'Pani Puri',
          'Pani Puri',
          'पानी पूरी',
          'Pani Puri',
          'Pani Puri',
          'পানি পুরি',
          'باني بوري',
        ],
      });
      Object.assign(MM_STR2, {
        dishlv: [
          '{d} is ready to unlock!',
          '{d} siap dibuka!',
          '{d} खोलने के लिए तैयार!',
          'Có thể mở {d}!',
          '¡{d} listo para desbloquear!',
          '{d} খোলার জন্য তৈরি!',
          '{d} جاهز للفتح!',
        ],
      });
      MM_ITEM.upg = [
        'Stall upgrade',
        'Upgrade gerobak',
        'ठेला अपग्रेड',
        'Nâng cấp quầy',
        'Mejora del puesto',
        'দোকান আপগ্রেড',
      ];

      // French: index 7 in every table above
      MM_LANGS.push('fr');
      MM_LANG_NAMES.fr = 'Français';
      MM_LANG_SHORT.fr = 'Français';
      MM_NAMES.fr = ['Léa', 'Hugo', 'Chloé', 'Louis', 'Manon', 'Jules', 'Inès', 'Théo', 'Zoé', 'Nathan'];
      (function () {
        var FR_STR = {
          ftskip: 'Passer',
          shr: 'Partager',
          shrtxt: 'Mon martabak a fait {n} dans Martabak Master ! Tu fais mieux ?',
          sub: 'Crêpe nid d\'abeille sucrée',
          tap: 'TOUCHE POUR JOUER',
          night: 'Nuit {n}',
          open: 'Nuit {n} — c\'est ouvert !',
          soon: 'Bientôt',
          welcome: 'Re-bonjour, chef !',
          s_batter: 'Touche une pâte',
          s_batter2: 'Ton client en veut une',
          s_pour: 'Reste appuyé pour verser',
          s_pour2: 'Lâche dans la zone verte',
          s_wait: 'Regarde les bulles grossir…',
          s_wait2: 'Le sucre, quand l\'aiguille est verte',
          s_sugar: 'VAS-Y ! Mets le sucre',
          s_sugar2: 'Passe le sucrier sur la poêle',
          s_cook: 'Couvercle… ça cuit !',
          s_lift: 'Glisse de côté pour la sortir',
          s_lift2: 'Passe la spatule dessous',
          s_butter: 'Étale le beurre partout',
          s_butter2: 'Couvre chaque coin',
          s_top: 'Mets les garnitures',
          s_top2: 'Touche une garniture et glisse',
          s_grate: 'Frotte vite pour râper',
          s_fold: 'Glisse la flèche pour plier',
          s_fold2: 'Fini ? Plie-la !',
          s_cut: 'Glisse en bas : {n} parts',
          s_cut2: 'Des parts égales',
          s_serve: 'Glisse la boîte au client',
          s_tap: 'Touche pour la suite',
          pour_ok: 'Versé parfait !',
          pour_low: 'Un peu fin',
          pour_high: 'Ça déborde !',
          sug_early: 'Un peu tôt',
          sug_ok: 'Pile à l\'heure !',
          sug_late: 'Un peu tard',
          crispy: 'Bords croquants !',
          rev1: 'ALVÉOLES PARFAITES !',
          rev2: 'BELLES COUCHES !',
          rev3: 'REGARDE ÇA !',
          ax_sar: 'Alvéoles',
          ax_but: 'Beurre',
          ax_top: 'Garnitures',
          ax_cut: 'Découpe',
          h1: 'LÉGENDAIRE !',
          h2: 'DÉLICIEUX !',
          h3: 'MIAM !',
          h4: 'BIEN JOUÉ !',
          tip: 'Pourboire',
          score: 'Score',
          closed: 'Stand fermé !',
          tonight: 'Gains du soir',
          served: 'Servis',
          best: 'Record',
          lb: 'Top chefs',
          lbload: 'Chargement…',
          lbnone: 'Sers plus pour monter !',
          lbhint: 'Points au total',
          you: 'Toi',
          shop: 'BOUTIQUE',
          next: 'NUIT SUIVANTE',
          c_top: 'Garnitures',
          c_bat: 'Pâtes',
          c_dec: 'Stand',
          owned: 'À toi',
          back: 'RETOUR',
          poor: 'Pas assez de pièces',
          bought: 'Débloqué !',
          newtop: 'Nouveau sur l\'étagère !',
          settings: 'Réglages',
          lang: 'Langue',
          sound: 'Son',
          music: 'Musique',
          on: 'Oui',
          off: 'Non',
          restart: 'Refaire ce martabak',
          close: 'FERMER',
          want: '{t}, merci !',
          surprise: 'Surprends-moi ! 2+ garnitures',
          special: 'SPÉCIAL — de tout !',
          pieces: '{n} parts',
          batterof: 'pâte {b}',
          c1a: 'Le meilleur martabak du coin !',
          c1b: 'Je vais le dire à tous !',
          c2a: 'Si moelleux et beurré !',
          c2b: 'Waouh, ces alvéoles !',
          c3a: 'Miam, merci !',
          c3b: 'Je reviens demain !',
          c4a: 'C\'est bon quand même !',
          c4b: 'C\'est en forgeant…',
          tomorrow: 'Demain : {n} clients',
          nextbuy: 'Encore {c} pièces pour {i}',
          canbuy: 'Tu peux débloquer un truc !',
          coins: 'pièces',
          ontop: 'Garnitures',
        };
        var FR_ITEM = {
          meses: 'Vermicelles choco',
          keju: 'Fromage',
          susu: 'Lait concentré',
          kacang: 'Cacahuètes',
          oreo: 'Miettes de biscuit',
          pisang: 'Banane',
          stroberi: 'Confiture de fraise',
          almond: 'Amandes',
          original: 'Classique',
          pandan: 'Pandan',
          redvelvet: 'Red Velvet',
          cokelat: 'Chocolat',
          lights: 'Guirlande lumineuse',
          cat: 'Chat du stand',
          neon: 'Enseigne néon',
          cokechip: 'Pépites choco',
          matcha: 'Matcha',
          marshmallow: 'Guimauve',
          blueberry: 'Myrtille',
          kelapa: 'Noix de coco',
          karamel: 'Caramel',
          sirup: 'Sirop choco',
          durian: 'Durian',
          ube: 'Ube',
          telang: 'Pois papillon',
          kopi: 'Moka',
          lantern: 'Lanternes',
          radio: 'Radio de nuit',
          star: 'Étoile du chef',
          manis: 'Martabak sucré',
          telur: 'Martabak à l\'œuf',
          banh: 'Bánh Mì',
          puri: 'Pani Puri',
          tl_egg: 'Œuf battu',
          tl_beef: 'Bœuf haché',
          tl_leek: 'Ciboule',
          tl_onion: 'Oignon',
          tl_chili: 'Piment',
          tl_cheese: 'Fromage',
          bm_chicken: 'Poulet grillé',
          bm_pickle: 'Carotte marinée',
          bm_cuke: 'Concombre',
          bm_cilantro: 'Coriandre',
          bm_chili: 'Piment',
          bm_sauce: 'Sauce piquante',
          bm_pate: 'Pâté',
          pp_potato: 'Patate',
          pp_chickpea: 'Pois chiche',
          pp_onion: 'Oignon',
          pp_sev: 'Sev',
          pp_chutney: 'Chutney tamarin',
          pp_pani: 'Pani',
          upg: 'Stand amélioré',
        };
        var FR_STR2 = {
          auto: 'Commis !',
          auto_unlock: 'Nouveau : un commis — attends en levant ou beurrant, il le fait',
          usual: 'Comme d\'hab : {t} !',
          reg_new: '{n} devient un habitué ! ❤',
          reg_up: 'Amitié ❤{h} · +{c}',
          reg_miss: '{n} voulait 70+… à bientôt !',
          budi1: 'Longue nuit en taxi. Ton martabak me donne la pêche !',
          budi2: 'Ma fille passe un grand examen demain. Celui-ci est pour elle !',
          budi3: 'Elle a réussi ! La 1re de la famille à l\'université ! 🎓',
          sari1: 'Je joue de la guitare au pont. Martabak sucré, chansons douces !',
          sari2: 'Un café veut que je joue ce week-end ! J\'ai le trac…',
          sari3: 'Ils m\'ont prise ! J\'ai écrit une chanson sur ton stand 🎸',
          oma1: 'Je mange du martabak depuis 60 ans. Voyons le tien, mon petit.',
          oma2: 'Mes petits-enfants viennent dimanche. Je leur apporte le tien.',
          oma3: 'Ils en redemandaient ! Tu es de la famille, mon petit ❤',
          tip_early: 'Astuce : sucre trop tôt — attends la zone verte',
          tip_late: 'Astuce : sucre trop tard — mets-le dans le vert',
          tip_pour: 'Astuce : arrête de verser dans la zone verte',
          tip_butter: 'Astuce : beurre tout le gâteau',
          tip_tops: 'Astuce : couvre plus avec les garnitures demandées',
          tip_cut: 'Astuce : coupe des parts égales',
          tip_gen: 'Astuce : soigne mieux {a}',
          celeb: 'Invité star ! Commande culte · pourboire ×2.5',
          sig: 'Ma spécialité : {t} !',
          dch: 'Défi du jour !',
          dch_sub: 'Fais 85+ sur cette commande · +{c}',
          dch_line: 'Défi du jour : {t} !',
          dch_win: 'Défi du jour réussi ! +{c}',
          dch_fail: 'Presque ! Il faut 85+ · réessaie demain soir',
          dch_done: 'Fait aujourd\'hui ! Série {n} 🔥',
          dch_wait: 'Arrive en 1er client de la nuit',
          cut_perfect: 'COUPE PARFAITE !',
          cut_nice: 'Belle coupe !',
          ready: 'EN CUISINE !',
          loading: 'La poêle chauffe…',
          tip1: 'Sucre dans le vert = alvéoles parfaites',
          tip2: 'Chaque coin beurré compte.',
          tip3: 'Parts égales = gros pourboire',
          tip4: 'Série de 85+ = pourboire bonus !',
          ev_rush: 'Coup de feu',
          ev_cheese: 'Nuit fromage',
          ev_critic: 'Nuit du critique',
          ev_rain: 'Nuit de pluie',
          ev_fest: 'Fête de nuit',
          evd_rush: '+1 client · pourboire ×1.2',
          evd_cheese: 'Tout le monde veut du fromage · ×1.2',
          evd_critic: 'Le dernier est un critique · ×3',
          evd_rain: 'Douce pluie · ×1.15',
          evd_fest: 'Lanternes et spéciaux · ×1.25',
          thick: 'EXTRA ÉPAIS',
          crispy2: 'FIN, CROUSTILLANT',
          streak: 'Série ×{n}',
          lvup: 'Niveau chef {n} ! +{c}',
          chef: 'Chef Nv {n}',
          upgd: '+6% pourboire/niveau',
          c_upg: 'Bonus',
          golden: 'Client doré ! ×2',
          critic: 'Critique culinaire !',
          bonus: 'Bonus',
          daily: 'Cadeau du jour',
          dayn: 'Jour {n}',
          claim: 'Prendre',
          claimed: 'Pris',
          comeback: 'Reviens demain !',
          missions: 'Missions',
          m_serve: 'Sers des clients ×{n}',
          m_wow: 'Top notes (92+) ×{n}',
          m_tip: 'Gagne {n} pièces en pourboires',
          m_var: 'Garnitures variées ×{n}',
          m_spec: 'Commandes spéciales ×{n}',
          m_str: 'Atteins une série ×{n}',
          m_done: 'Mission réussie !',
          allmis: 'Bonus toutes missions',
          album: 'Album',
          stamps: '{a}/{b} timbres',
          newstamp: 'Timbre neuf !',
          albumhint: 'Sers des 80+ pour les timbres',
          away: 'Ton stand a vendu sans toi !',
          awayh: 'Absent {h} h',
          todaytop: 'Garniture star du jour : {t}',
          todaytopb: '+30% pourboire avec elle',
          g_gold: 'Client doré',
          g_spec: 'Commande spéciale',
          g_surp: 'Commande surprise',
          closebtn: 'Fermer',
          stard: '+25% pourboire, à vie',
          noban: 'Pas de {t}, merci !',
          extraq: 'Extra {t} !',
          starbuy: 'Étoile ×{n} !',
          s_wait: 'Touche les grosses bulles !',
          g_bubble: 'ALVÉOLES',
          tipbonus: 'Ton bonus pourboire',
          c_menu: 'Menu',
          needlv: 'Il faut Chef Nv {n}',
          needdish: 'Débloque d\'abord le plat',
          newdish: 'Nouveau plat débloqué !',
          unlockd: 'Prêt à débloquer',
          t_fill: 'Ajoute la garniture',
          t_fill2: 'Prends une garniture, glisse-la',
          rvd1: 'DÉLICIEUX !',
          rvd2: 'MIAM !',
          rvd3: 'PAS MAL',
          ax_pour: 'Versé',
          ax_spread: 'Étalage',
          ax_slice: 'Coupe',
          ax_pate: 'Pâté',
          ax_close: 'Fermer',
          ax_crack: 'Casse',
          ax_fill: 'Farce',
          ax_pani: 'Pani',
          ax_plate: 'Vitesse',
          bm_slice: 'Glisse sur le pain pour l\'ouvrir',
          bm_slice2: 'De gauche à droite',
          bm_spread: 'Étale le pâté',
          bm_spread2: 'Couvre tout le pain',
          bm_fill: 'Empile les garnitures',
          bm_fill2: 'Prends un ingrédient, glisse-le',
          bm_close: 'Ferme le sandwich !',
          bm_close2: 'Glisse la flèche pour fermer',
          pp_crack: 'Tape chaque puri pour le casser',
          pp_crack2: 'Fais un petit trou dessus',
          pp_fill: 'Remplis les puris',
          pp_fill2: 'Choisis, puis touche les puris',
          pp_pour: 'Appuie pour verser le pani',
          pp_pour2: 'Lâche quand le puri est plein',
          ds_manis: 'Sucré',
          ds_telur: 'Œuf',
          ds_banh: 'Bánh Mì',
          ds_puri: 'Pani Puri',
          dishlv: '{d} est prêt à débloquer !',
        };
        var fi = MM_LANGS.indexOf('fr');
        for (var k in FR_STR) if (MM_STR[k]) MM_STR[k][fi] = FR_STR[k];
        for (var j in FR_ITEM) if (MM_ITEM[j]) MM_ITEM[j][fi] = FR_ITEM[j];
        for (var m in FR_STR2) if (MM_STR2[m]) MM_STR2[m][fi] = FR_STR2[m];
      })();

      // Recipe Book: named signature recipes. Order of every row: en, id, hi, vi, es, bn, ar, fr
      Object.assign(MM_STR2, {
        r_cheese: ['Choco-Cheese Special', 'Spesial Cokelat Keju', 'चॉको-चीज़ स्पेशल', 'Đặc biệt Sô-cô-la Phô mai', 'Especial choco-queso', 'চকো-চিজ স্পেশাল', 'الشوكولاتة والجبن المميّزة', 'Spécial choco-fromage'],
        r_peanut: ['Peanut Milk Classic', 'Kacang Susu Klasik', 'मूंगफली मिल्क क्लासिक', 'Đậu phộng Sữa cổ điển', 'Cacahuete con leche', 'চিনাবাদাম দুধ ক্লাসিক', 'الفول السوداني والحليب الكلاسيكية', 'Cacahuète-lait'],
        r_velvet: ['Strawberry Velvet', 'Red Velvet Stroberi', 'स्ट्रॉबेरी वेलवेट', 'Velvet Dâu', 'Terciopelo de fresa', 'স্ট্রবেরি ভেলভেট', 'فيلفت الفراولة', 'Velours fraise'],
        r_banana: ['Banana Caramel', 'Pisang Karamel', 'केला कैरामेल', 'Chuối Caramel', 'Plátano y caramelo', 'কলা ক্যারামেল', 'موز بالكراميل', 'Banane caramel'],
        r_pandan: ['Pandan Coconut Dream', 'Pandan Kelapa', 'पांडन नारियल ड्रीम', 'Lá dứa Dừa', 'Sueño de pandan y coco', 'প্যান্ডান নারকেল', 'حلم الباندان وجوز الهند', 'Rêve pandan-coco'],
        r_matcha: ['Matcha Almond', 'Matcha Almond', 'मैचा बादाम', 'Matcha Hạnh nhân', 'Matcha y almendra', 'মাচা বাদাম', 'ماتشا باللوز', 'Matcha amande'],
        r_smores: ['Choco Marshmallow Melt', 'Cokelat Marshmallow', 'चॉको मार्शमैलो मेल्ट', 'Sô-cô-la Kẹo dẻo tan chảy', 'Choco malvavisco fundido', 'চকো মার্শম্যালো মেল্ট', 'شوكولاتة ومارشملو ذائبة', 'Choco guimauve fondante'],
        r_ube: ['Ube Cheese Cream', 'Ubi Ungu Keju Susu', 'उबे चीज़ क्रीम', 'Khoai môn Phô mai Kem', 'Ube con queso y crema', 'উবে চিজ ক্রিম', 'أوبي بالجبن والكريمة', 'Ube fromage-crème'],
        r_telang: ['Blue Pea Blueberry', 'Telang Blueberry', 'ब्लू पी ब्लूबेरी', 'Đậu biếc Việt quất', 'Flor azul y arándano', 'অপরাজিতা ব্লুবেরি', 'الزهرة الزرقاء والتوت', 'Pois bleu myrtille'],
        r_kopi: ['Mocha Caramel Crunch', 'Kopi Karamel Almond', 'मोका कैरामेल क्रंच', 'Mocha Caramel Giòn', 'Moca caramelo crujiente', 'মোকা ক্যারামেল ক্রাঞ্চ', 'موكا بالكراميل المقرمش', 'Moka caramel croquant'],
        rec_tab: ['Recipes {a}/{b}', 'Resep {a}/{b}', 'रेसिपी {a}/{b}', 'Công thức {a}/{b}', 'Recetas {a}/{b}', 'রেসিপি {a}/{b}', 'الوصفات {a}/{b}', 'Recettes {a}/{b}'],
        rec_hint: ['Recipe guests order them. Serve 80+ to learn', 'Pelanggan resep memesannya. Sajikan 80+ untuk belajar', 'रेसिपी ग्राहक ऑर्डर करते हैं। सीखने के लिए 80+ परोसो', 'Khách công thức sẽ gọi. Làm 80+ để học', 'Los clientes de receta las piden. Sirve 80+ para aprenderlas', 'রেসিপি অতিথিরা অর্ডার দেয়। শিখতে 80+ পরিবেশন করো', 'يطلبها زبائن الوصفات. قدّم 80+ لتتعلّمها', 'Les clients recette les commandent. Sers 80+ pour apprendre'],
        rec_want: ['Recipe please: {r}!', 'Pesan resep: {r}!', 'रेसिपी चाहिए: {r}!', 'Cho tôi công thức: {r}!', '¡Una receta: {r}!', 'রেসিপি চাই: {r}!', 'أريد وصفة: {r}!', 'Une recette : {r} !'],
        rec_toast: ['Recipe order!', 'Pesanan resep!', 'रेसिपी ऑर्डर!', 'Đơn công thức!', '¡Pedido de receta!', 'রেসিপি অর্ডার!', 'طلب وصفة!', 'Commande recette !'],
        rec_sub: ['Serve 80+ to add it to your Recipe Book', 'Sajikan 80+ untuk masuk Buku Resep', 'रेसिपी बुक में जोड़ने के लिए 80+ परोसो', 'Làm 80+ để thêm vào Sổ công thức', 'Sirve 80+ para añadirla a tu recetario', 'রেসিপি বইয়ে যোগ করতে 80+ পরিবেশন করো', 'قدّم 80+ لتضيفها إلى كتاب الوصفات', 'Sers 80+ pour l\'ajouter au carnet'],
        rec_learn: ['New recipe: {r}', 'Resep baru: {r}', 'नई रेसिपी: {r}', 'Công thức mới: {r}', 'Nueva receta: {r}', 'নতুন রেসিপি: {r}', 'وصفة جديدة: {r}', 'Nouvelle recette : {r}'],
        rec_new_s: ['New recipe!', 'Resep baru!', 'नई रेसिपी!', 'Món mới!', '¡Receta nueva!', 'নতুন রেসিপি!', 'وصفة جديدة!', 'Recette !'],
        rec_miss: ['Almost! Serve 80+ to learn {r}', 'Hampir! Sajikan 80+ untuk belajar {r}', 'लगभग! {r} सीखने के लिए 80+ परोसो', 'Suýt nữa! Làm 80+ để học {r}', '¡Casi! Sirve 80+ para aprender {r}', 'প্রায়! {r} শিখতে 80+ দাও', 'اقتربت! قدّم 80+ لتتعلّم {r}', 'Presque ! Sers 80+ pour apprendre {r}'],
        rec_master: ['Recipe Master! +{c}', 'Master Resep! +{c}', 'रेसिपी मास्टर! +{c}', 'Bậc thầy công thức! +{c}', '¡Maestro de recetas! +{c}', 'রেসিপি মাস্টার! +{c}', 'سيّد الوصفات! +{c}', 'Maître des recettes ! +{c}'],
        rec_done: ['Learned', 'Dipelajari', 'सीख ली', 'Đã học', 'Aprendida', 'শেখা হয়েছে', 'تعلّمتها', 'Apprise'],
        rec_ready: ['Ready to cook', 'Siap dimasak', 'पकाने को तैयार', 'Sẵn sàng nấu', 'Lista para cocinar', 'রান্নার জন্য তৈরি', 'جاهزة للطهي', 'Prête à cuisiner'],
        rec_needs: ['Needs {t}', 'Perlu {t}', 'चाहिए {t}', 'Cần {t}', 'Necesita {t}', 'দরকার {t}', 'تحتاج {t}', 'Il faut {t}'],
        chal_lbl: ['Challenge', 'Tantangan', 'चुनौती', 'Thử thách', 'Reto', 'চ্যালেঞ্জ', 'تحدٍّ', 'Défi'],
        rec_all: ['All recipes learned!', 'Semua resep dipelajari!', 'सारी रेसिपी सीख लीं!', 'Đã học hết công thức!', '¡Todas las recetas aprendidas!', 'সব রেসিপি শেখা হয়েছে!', 'تعلّمت كل الوصفات!', 'Toutes les recettes apprises !'],
      });

      async function run(mode) {
        if (window.__mmStarted) {
          // A feed preview starts in edit mode; a later play call hands the running game over to play.
          if (mode !== 'edit' && window.__mmToPlay) return window.__mmToPlay();
          return;
        }
        window.__mmStarted = true;
        mode = mode || 'play';
        var LIB = typeof lib !== 'undefined' && lib ? lib : window.lib || null;
        var PLAY = mode !== 'edit';
        function log(m) {
          try {
            if (LIB && LIB.log) LIB.log('[MM] ' + m);
          } catch (e) {}
        }
        function showErr(e) {
          log('ERR ' + ((e && e.stack) || e));
        }

        // ---------- CONFIG (live-tunable) ----------
        var DEF = {
          bubbleSeconds: 7.5,
          pourSeconds: 2.6,
          sweetStart: 0.62,
          sweetEnd: 0.88,
          customersFirstNight: 3,
          resultAutoNext: 6,
          nightAutoNext: 10,
          tipMultiplier: 1,
          startCoins: 0,
          musicVolume: 0.5,
        };
        function rawCfg() {
          var c = window.gameConfig;
          if (typeof c === 'string') {
            try {
              c = JSON.parse(c);
            } catch (e) {
              c = null;
            }
          }
          return c && typeof c === 'object' ? c : {};
        }
        function cfgPath(path, fallback) {
          var cur = rawCfg();
          String(path)
            .split('.')
            .forEach(function (part) {
              if (cur && typeof cur === 'object') cur = cur[part];
              else cur = undefined;
            });
          var n = Number(cur);
          return cur !== '' && cur != null && isFinite(n) ? n : fallback;
        }
        function cfg(k) {
          var c = rawCfg();
          var v = Number(c[k]);
          var value = isFinite(v) && c[k] !== '' && c[k] != null ? v : DEF[k];
          // Configuration can be edited directly, so never let an invalid or
          // extreme value destabilize timers, scoring, audio, or layout.
          if (k === 'bubbleSeconds') return clamp(value, 1, 30);
          if (k === 'pourSeconds') return clamp(value, 0.5, 12);
          if (k === 'sweetStart') return clamp(value, 0.05, 1.15);
          if (k === 'sweetEnd') return clamp(value, 0.1, 1.28);
          if (k === 'customersFirstNight') return clamp(Math.round(value), 1, 12);
          if (k === 'resultAutoNext') return clamp(value, 0, 30);
          if (k === 'nightAutoNext') return clamp(value, 0, 60);
          if (k === 'tipMultiplier') return clamp(value, 0.1, 10);
          if (k === 'startCoins') return clamp(Math.floor(value), 0, 1000000);
          if (k === 'musicVolume') return clamp(value, 0, 1);
          return value;
        }
        try {
          if (LIB && LIB.showGameParameters)
            LIB.showGameParameters({
              name: 'Martabak Master Settings',
              params: {
                'Bubble Seconds': {
                  key: 'bubbleSeconds',
                  type: 'slider',
                  min: 4,
                  max: 14,
                  step: 0.5,
                },
                'Pour Seconds': { key: 'pourSeconds', type: 'slider', min: 1.5, max: 5, step: 0.1 },
                'Sweet Zone Start': {
                  key: 'sweetStart',
                  type: 'slider',
                  min: 0.4,
                  max: 0.8,
                  step: 0.01,
                },
                'Sweet Zone End': {
                  key: 'sweetEnd',
                  type: 'slider',
                  min: 0.7,
                  max: 1.0,
                  step: 0.01,
                },
                'Customers First Night': {
                  key: 'customersFirstNight',
                  type: 'slider',
                  min: 2,
                  max: 6,
                  step: 1,
                },
                'Result Auto Next (0 = off)': {
                  key: 'resultAutoNext',
                  type: 'slider',
                  min: 0,
                  max: 15,
                  step: 0.5,
                },
                'Night Auto Next (0 = off)': {
                  key: 'nightAutoNext',
                  type: 'slider',
                  min: 0,
                  max: 30,
                  step: 1,
                },
                'Tip Multiplier': {
                  key: 'tipMultiplier',
                  type: 'slider',
                  min: 0.5,
                  max: 3,
                  step: 0.1,
                },
                'Start Coins': { key: 'startCoins', type: 'slider', min: 0, max: 2000, step: 10 },
                'Music Volume': { key: 'musicVolume', type: 'slider', min: 0, max: 1, step: 0.05 },
              },
            });
        } catch (e) {
          log('params ' + e.message);
        }

        // ---------- CONSTANTS ----------
        var W = 720,
          H = 1280;
        var FONT =
          '"Baloo 2", "Baloo Bhaijaan 2", "Nirmala UI", "Noto Sans Devanagari", system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
        var PX = 360,
          PY = 730,
          R = 232,
          RIM = 258;
        var HALF_OY = PY + R * 0.5;
        var COL = {
          ink: '#3b1d0e',
          cream: '#fff6e3',
          red: '#d8392b',
          green: '#1e9a57',
          gold: '#ffc83d',
          night1: '#171142',
          night2: '#3a2a70',
          wood: '#c98a52',
          woodD: '#9e6534',
        };
        function ensureEditorConfig() {
          if (PLAY && !window.gameConfig) return;
          var c = window.gameConfig;
          if (!c || typeof c !== 'object' || Array.isArray(c)) return;
          if (!c.editor || typeof c.editor !== 'object') c.editor = {};
          if (!isFinite(Number(c.editor.panX))) c.editor.panX = 360;
          if (!isFinite(Number(c.editor.panY))) c.editor.panY = 730;
          if (!isFinite(Number(c.editor.customerX))) c.editor.customerX = 548;
          if (!isFinite(Number(c.editor.customerY))) c.editor.customerY = 452;
        }
        function setEditorValue(path, value) {
          if (PLAY) return;
          var c = window.gameConfig;
          if (!c || typeof c !== 'object' || Array.isArray(c)) return;
          var p = String(path).split('.'),
            cur = c;
          for (var i = 0; i < p.length - 1; i++) {
            if (!cur[p[i]] || typeof cur[p[i]] !== 'object') cur[p[i]] = {};
            cur = cur[p[i]];
          }
          cur[p[p.length - 1]] = Number(value);
        }
        if (PLAY) {
          PX = clamp(cfgPath('editor.panX', PX), 150, 570);
          PY = clamp(cfgPath('editor.panY', PY), 560, 900);
        } else ensureEditorConfig();

        var TOPS = {
          meses: {
            kind: 'sprinkle',
            price: 0,
            cols: ['#3b2314', '#4d2d19', '#2a170d', '#5a341c'],
            shape: 'rod',
            rate: 1,
          },
          keju: {
            kind: 'grate',
            price: 0,
            cols: ['#ffd84a', '#ffe47e', '#f3c22a'],
            shape: 'shred',
            rate: 1,
          },
          susu: { kind: 'drizzle', price: 0, col: '#fffaf0', edge: '#e6d6b8', hi: '#ffffff' },
          kacang: {
            kind: 'sprinkle',
            price: 40,
            cols: ['#c8914f', '#d9a866', '#b07a3c', '#e3b779'],
            shape: 'chunk',
            rate: 0.8,
          },
          oreo: {
            kind: 'sprinkle',
            price: 90,
            cols: ['#1d1a1f', '#2b272d', '#141114', '#f3efe8'],
            shape: 'crumb',
            rate: 0.9,
          },
          pisang: {
            kind: 'sprinkle',
            price: 150,
            cols: ['#fff1b8', '#f9e59a', '#fbe9a8'],
            shape: 'slice',
            rate: 0.28,
          },
          stroberi: { kind: 'drizzle', price: 200, col: '#e0324e', edge: '#9e1530', hi: '#ff8fa3' },
          almond: {
            kind: 'sprinkle',
            price: 260,
            cols: ['#ecd0a3', '#dbb783', '#f3dfbd'],
            shape: 'flake',
            rate: 0.6,
          },
          cokechip: {
            kind: 'sprinkle',
            price: 300,
            cols: ['#3a1e10', '#4d2915', '#2b1409', '#5e3319'],
            shape: 'chip',
            rate: 0.8,
          },
          matcha: {
            kind: 'sprinkle',
            price: 340,
            cols: ['#6fae3b', '#8cc853', '#5a9a2c', '#a4d76a'],
            shape: 'dot',
            rate: 1.1,
          },
          marshmallow: {
            kind: 'sprinkle',
            price: 390,
            cols: ['#ffffff', '#ffe3ee', '#fff4d6', '#ffd0e2'],
            shape: 'puff',
            rate: 0.7,
          },
          blueberry: {
            kind: 'sprinkle',
            price: 440,
            cols: ['#3b56b8', '#2f4599', '#4c6bd0', '#26367a'],
            shape: 'berry',
            rate: 0.7,
          },
          kelapa: {
            kind: 'sprinkle',
            price: 500,
            cols: ['#fffaf0', '#f4ecdc', '#ffffff'],
            shape: 'shred',
            rate: 1,
          },
          karamel: { kind: 'drizzle', price: 560, col: '#c9822b', edge: '#8a4f14', hi: '#f6c26b' },
          sirup: { kind: 'drizzle', price: 620, col: '#4a2412', edge: '#24100a', hi: '#8a5a3a' },
          durian: {
            kind: 'sprinkle',
            price: 740,
            cols: ['#f6d54a', '#f0c22c', '#ffe27a'],
            shape: 'chunk',
            rate: 0.6,
          },
        };
        var DISH_ORDER = ['manis', 'telur', 'banh', 'puri'];
        var DISHES = {
          manis: { lv: 0, price: 0, icon: '🥞', mul: 1 },
          telur: { lv: 3, price: 400, icon: '🍳', mul: 1.05 },
          banh: { lv: 5, price: 800, icon: '🥖', mul: 1.15 },
          puri: { lv: 7, price: 1300, icon: '🧆', mul: 1.25 },
        };
        TOPS.tl_egg = {
          dish: 'telur',
          kind: 'drizzle',
          price: 0,
          col: '#f6d54a',
          edge: '#b98a10',
          hi: '#fff3a0',
        };
        TOPS.tl_beef = {
          dish: 'telur',
          kind: 'sprinkle',
          price: 0,
          cols: ['#7a3b22', '#93502f', '#5f2c18', '#a4643c'],
          shape: 'crumb',
          rate: 0.9,
        };
        TOPS.tl_leek = {
          dish: 'telur',
          kind: 'sprinkle',
          price: 0,
          cols: ['#3f9a3a', '#5cb84c', '#2f7d2c'],
          shape: 'shred',
          rate: 1,
        };
        TOPS.tl_onion = {
          dish: 'telur',
          kind: 'sprinkle',
          price: 0,
          cols: ['#f4ecd8', '#e8d6f0', '#fffaf0'],
          shape: 'chunk',
          rate: 0.9,
        };
        TOPS.tl_chili = {
          dish: 'telur',
          kind: 'sprinkle',
          price: 150,
          cols: ['#d8231b', '#ef4a2c', '#b01a12'],
          shape: 'dot',
          rate: 1,
        };
        TOPS.tl_cheese = {
          dish: 'telur',
          kind: 'sprinkle',
          price: 220,
          cols: ['#ffd84a', '#ffe47e', '#f3c22a'],
          shape: 'shred',
          rate: 1,
        };
        var TELUR_ORDER = ['tl_egg', 'tl_beef', 'tl_leek', 'tl_onion', 'tl_chili', 'tl_cheese'];
        TOPS.bm_chicken = {
          dish: 'banh',
          kind: 'sprinkle',
          price: 0,
          cols: ['#a8672f', '#c98544', '#8a4f22', '#d9a05a'],
          shape: 'chunk',
          rate: 0.9,
        };
        TOPS.bm_pickle = {
          dish: 'banh',
          kind: 'sprinkle',
          price: 0,
          cols: ['#f28a2c', '#ffb050', '#fff1dc', '#e8741a'],
          shape: 'shred',
          rate: 1,
        };
        TOPS.bm_cuke = {
          dish: 'banh',
          kind: 'sprinkle',
          price: 0,
          cols: ['#7fbf4a', '#a4d86a', '#5fa338'],
          shape: 'rod',
          rate: 1,
        };
        TOPS.bm_cilantro = {
          dish: 'banh',
          kind: 'sprinkle',
          price: 0,
          cols: ['#3f9a3a', '#66c256', '#2f7d2c'],
          shape: 'flake',
          rate: 1,
        };
        TOPS.bm_chili = {
          dish: 'banh',
          kind: 'sprinkle',
          price: 200,
          cols: ['#d8231b', '#ef4a2c', '#b01a12'],
          shape: 'dot',
          rate: 1,
        };
        TOPS.bm_sauce = {
          dish: 'banh',
          kind: 'drizzle',
          price: 300,
          col: '#d8321f',
          edge: '#8a1a0e',
          hi: '#ff8a70',
        };
        var BANH_ORDER = [
          'bm_chicken',
          'bm_pickle',
          'bm_cuke',
          'bm_cilantro',
          'bm_chili',
          'bm_sauce',
        ];
        var PURI = {
          pp_potato: { dish: 'puri', price: 0, col: '#e8c56a' },
          pp_chickpea: { dish: 'puri', price: 0, col: '#c98d3e' },
          pp_onion: { dish: 'puri', price: 0, col: '#d9a8e0' },
          pp_sev: { dish: 'puri', price: 260, col: '#f2c94c' },
          pp_chutney: { dish: 'puri', price: 360, col: '#7a3a1a' },
        };
        var PURI_ORDER = ['pp_potato', 'pp_chickpea', 'pp_onion', 'pp_sev', 'pp_chutney'];
        var TOP_ORDER = [
          'meses',
          'keju',
          'susu',
          'kacang',
          'oreo',
          'pisang',
          'stroberi',
          'almond',
          'cokechip',
          'matcha',
          'marshmallow',
          'blueberry',
          'kelapa',
          'karamel',
          'sirup',
          'durian',
        ];
        var BATTERS = {
          original: {
            price: 0,
            raw: '#f5e3b0',
            cooked: '#f2c45a',
            crust: '#b8702a',
            crust2: '#d99a45',
            sponge: '#f4cf6a',
          },
          pandan: {
            price: 120,
            raw: '#d6ecae',
            cooked: '#8fce5a',
            crust: '#6f8c2a',
            crust2: '#93b23e',
            sponge: '#a4d66c',
          },
          redvelvet: {
            price: 220,
            raw: '#eeb0ae',
            cooked: '#c8423f',
            crust: '#7c1f1f',
            crust2: '#a3302c',
            sponge: '#d24e4b',
          },
          cokelat: {
            price: 300,
            raw: '#c49a78',
            cooked: '#6f4226',
            crust: '#3f2211',
            crust2: '#5b331a',
            sponge: '#7d4c2c',
          },
        };
        BATTERS.ube = {
          price: 360,
          raw: '#e4d3f2',
          cooked: '#a880d6',
          crust: '#5f3f8c',
          crust2: '#7f5cb0',
          sponge: '#b892e0',
        };
        BATTERS.telang = {
          price: 430,
          raw: '#cfe0f7',
          cooked: '#6f95e6',
          crust: '#34519c',
          crust2: '#4b6fc0',
          sponge: '#86a8ee',
        };
        BATTERS.kopi = {
          price: 520,
          raw: '#d8c2a6',
          cooked: '#a37a52',
          crust: '#5a3a20',
          crust2: '#7a5232',
          sponge: '#b58a5e',
        };
        var BAT_ORDER = ['original', 'pandan', 'redvelvet', 'cokelat', 'ube', 'telang', 'kopi'];
        BATTERS.dough = {
          price: 0,
          raw: '#f1e2b8',
          cooked: '#e3bf6a',
          crust: '#a8742c',
          crust2: '#c99544',
          sponge: '#efd08a',
        };
        var DECOR = { lights: 60, cat: 180, neon: 350, lantern: 400, radio: 650 };
        var DEC_ORDER = ['lights', 'cat', 'neon', 'lantern', 'radio'];
        var TOP_NEED = 55;
        // Recipe Book: named sweet-martabak recipes built from shop items. A recipe guest orders the first
        // unlearned recipe the player can cook; a serve of REC_GOAL+ learns it (+REC_PAY, all learned +REC_ALL).
        var RECIPES = [
          { id: 'r_cheese', batter: 'original', tops: ['meses', 'keju'] },
          { id: 'r_peanut', batter: 'original', tops: ['kacang', 'susu'] },
          { id: 'r_velvet', batter: 'redvelvet', tops: ['stroberi', 'susu'] },
          { id: 'r_banana', batter: 'original', tops: ['pisang', 'karamel'] },
          { id: 'r_pandan', batter: 'pandan', tops: ['kelapa', 'susu'] },
          { id: 'r_matcha', batter: 'original', tops: ['matcha', 'almond'] },
          { id: 'r_smores', batter: 'cokelat', tops: ['cokechip', 'marshmallow'] },
          { id: 'r_ube', batter: 'ube', tops: ['keju', 'susu'] },
          { id: 'r_telang', batter: 'telang', tops: ['blueberry', 'susu'] },
          { id: 'r_kopi', batter: 'kopi', tops: ['karamel', 'almond'] },
        ];
        var REC_IDS = RECIPES.map(function (r) {
          return r.id;
        });
        var REC_GOAL = 80,
          REC_PAY = 80,
          REC_ALL = 500;

        // ---------- UTILS ----------
        function clamp(v, a, b) {
          return v < a ? a : v > b ? b : v;
        }
        function lerp(a, b, t) {
          return a + (b - a) * t;
        }
        function rnd(a, b) {
          if (a === undefined) return Math.random();
          return a + Math.random() * (b - a);
        }
        function pick(a) {
          return a[Math.floor(Math.random() * a.length)];
        }
        function dist(ax, ay, bx, by) {
          var dx = ax - bx,
            dy = ay - by;
          return Math.sqrt(dx * dx + dy * dy);
        }
        function eOut(t) {
          t = clamp(t, 0, 1);
          return 1 - Math.pow(1 - t, 3);
        }
        function eIn(t) {
          t = clamp(t, 0, 1);
          return t * t * t;
        }
        function eIO(t) {
          t = clamp(t, 0, 1);
          return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
        }
        function eBack(t) {
          t = clamp(t, 0, 1);
          var c1 = 1.70158,
            c3 = c1 + 1;
          return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
        }
        function hex(h) {
          h = h.replace('#', '');
          if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
          var n = parseInt(h, 16);
          return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
        }
        function mix(a, b, t) {
          var A = hex(a),
            B = hex(b);
          return (
            'rgb(' +
            Math.round(lerp(A[0], B[0], t)) +
            ',' +
            Math.round(lerp(A[1], B[1], t)) +
            ',' +
            Math.round(lerp(A[2], B[2], t)) +
            ')'
          );
        }
        function rgba(h, a) {
          var A = hex(h);
          return 'rgba(' + A[0] + ',' + A[1] + ',' + A[2] + ',' + a + ')';
        }
        function shade(h, t) {
          return t >= 0 ? mix(h, '#ffffff', t) : mix(h, '#000000', -t);
        }
        function mkCanvas(w, h) {
          var c = document.createElement('canvas');
          c.width = Math.max(1, Math.ceil(w));
          c.height = Math.max(1, Math.ceil(h));
          return c;
        }
        function seeded(seed) {
          var s = seed >>> 0 || 1;
          return function () {
            s ^= s << 13;
            s >>>= 0;
            s ^= s >> 17;
            s ^= s << 5;
            s >>>= 0;
            return (s % 100000) / 100000;
          };
        }

        // ---------- SAVE ----------
        var S = {
          v: 1,
          coins: 0,
          night: 1,
          served: 0,
          total: 0,
          best: 0,
          owned: ['meses', 'keju', 'susu', 'original'],
          lang: null,
          langOrder: ['en', 'id', 'hi', 'vi', 'es', 'bn', 'ar', 'fr'],
          sfx: true,
          streak: 0,
          upg: 0,
          stars: 0,
          ts: 0,
          daily: { last: '', streak: 0 },
          q: { d: '', list: [], vs: [], all: false },
          album: [],
          lvl: 1,
          mus: true,
          tut: false,
          custIdx: 0,
          nTips: 0,
          nServed: 0,
          nBest: 0,
          seen: [],
          dch: { d: '', done: false, streak: 0, last: '', r: null },
          reg: {},
          rec: [],
          recV: 0,
        };
        S.coins = cfg('startCoins');
        function sanitize(st) {
          if (!st || typeof st !== 'object') return {};
          var o = {};
          [
            'coins',
            'night',
            'served',
            'total',
            'best',
            'custIdx',
            'nTips',
            'nServed',
            'nBest',
            'streak',
            'upg',
            'stars',
            'lvl',
          ].forEach(function (k) {
            if (st[k] !== undefined && isFinite(Number(st[k])))
              o[k] = Math.max(0, Math.floor(Number(st[k])));
          });
          if (o.night !== undefined) o.night = Math.max(1, o.night);
          if (o.lvl !== undefined) o.lvl = Math.max(1, o.lvl);
          if (Array.isArray(st.owned))
            o.owned = st.owned
              .filter(function (x) {
                return (
                  TOPS[x] ||
                  BATTERS[x] ||
                  DECOR[x] !== undefined ||
                  (DISHES[x] && x !== 'manis') ||
                  PURI[x]
                );
              })
              .filter(function (x, i, a) {
                return a.indexOf(x) === i;
              });
          if (Array.isArray(st.seen)) o.seen = st.seen.slice(0, 40);
          if (isFinite(Number(st.ts))) o.ts = Math.max(0, Number(st.ts));
          if (st.daily && typeof st.daily === 'object')
            o.daily = {
              last: /^\d{4}-\d\d-\d\d$/.test(st.daily.last) ? st.daily.last : '',
              streak: Math.max(0, Math.min(9999, Math.floor(Number(st.daily.streak) || 0))),
            };
          if (st.q && typeof st.q === 'object' && Array.isArray(st.q.list))
            o.q = {
              d: /^\d{4}-\d\d-\d\d$/.test(st.q.d) ? st.q.d : '',
              all: !!st.q.all,
              vs: (Array.isArray(st.q.vs) ? st.q.vs : []).slice(0, 20).map(String),
              list: st.q.list
                .slice(0, 3)
                .filter(function (m) {
                  return m && MISS[m.k];
                })
                .map(function (m) {
                  return {
                    k: m.k,
                    n: Math.max(1, Math.floor(Number(m.n) || 1)),
                    p: Math.max(0, Math.floor(Number(m.p) || 0)),
                    c: !!m.c,
                  };
                }),
            };
          if (st.dch && typeof st.dch === 'object') {
            var dr = st.dch.r;
            o.dch = {
              d: /^\d{4}-\d\d-\d\d$/.test(st.dch.d) ? st.dch.d : '',
              done: !!st.dch.done,
              streak: Math.max(0, Math.min(9999, Math.floor(Number(st.dch.streak) || 0))),
              last: /^\d{4}-\d\d-\d\d$/.test(st.dch.last) ? st.dch.last : '',
              r:
                dr && Array.isArray(dr.tops)
                  ? {
                      tops: dr.tops
                        .filter(function (t) {
                          return TOP_ORDER.indexOf(t) >= 0;
                        })
                        .slice(0, 4),
                      pieces: [4, 6, 8].indexOf(dr.pieces) >= 0 ? dr.pieces : 6,
                      style: ['normal', 'thick', 'crispy'].indexOf(dr.style) >= 0 ? dr.style : 'normal',
                      batter: BATTERS[dr.batter] ? dr.batter : null,
                    }
                  : null,
            };
            if (o.dch.r && o.dch.r.tops.length < 2) o.dch.r = null;
          }
          if (st.reg && typeof st.reg === 'object') {
            o.reg = sanitizeRegularBook(st.reg, REG_IDS);
          }
          if (Array.isArray(st.rec))
            o.rec = st.rec.filter(function (x, i, a) {
              return REC_IDS.indexOf(x) >= 0 && a.indexOf(x) === i;
            });
          if (isFinite(Number(st.recV))) o.recV = Math.max(0, Math.min(REC_IDS.length, Math.floor(Number(st.recV))));
          if (Array.isArray(st.album))
            o.album = st.album
              .filter(function (x, i, a) {
                return ALBUM_IDS.indexOf(x) >= 0 && a.indexOf(x) === i;
              })
              .slice(0, 64);
          // Portuguese left the set for Bengali (audience data 2026-10-04): keep the player's own choice and order
          if (st.lang === 'pt') st.lang = 'bn';
          if (Array.isArray(st.langOrder))
            st.langOrder = st.langOrder.map(function (l) {
              return l === 'pt' ? 'bn' : l;
            });
          // French joined the set: older saves keep their order and get it at the end
          if (Array.isArray(st.langOrder) && st.langOrder.indexOf('fr') < 0) st.langOrder = st.langOrder.concat('fr');
          if (MM_LANGS.indexOf(st.lang) >= 0) o.lang = st.lang;
          if (
            Array.isArray(st.langOrder) &&
            st.langOrder.length === MM_LANGS.length &&
            MM_LANGS.every(function (l) {
              return st.langOrder.indexOf(l) >= 0;
            })
          )
            o.langOrder = st.langOrder.slice();
          ['sfx', 'mus', 'tut'].forEach(function (k) {
            if (typeof st[k] === 'boolean') o[k] = st[k];
          });
          if (o.owned)
            ['meses', 'keju', 'susu', 'original'].forEach(function (b) {
              if (o.owned.indexOf(b) < 0) o.owned.push(b);
            });
          return o;
        }
        var loadComplete = false,
          loadInProgress = false,
          pendingSaves = [];
        async function loadSave() {
          if (!PLAY) {
            loadComplete = true;
            return;
          }
          // A standalone shell or a restricted host may not expose persistence.
          // Mark the read phase complete in that case so normal gameplay is not
          // permanently stuck with every save queued behind a nonexistent API.
          if (!LIB || !LIB.getUserGameState || loadInProgress) {
            if (!loadInProgress) loadComplete = true;
            return;
          }
          loadInProgress = true;
          try {
            // Do not time out the initial read: marking the load complete after a
            // timeout could let default state overwrite a slow, valid save.
            var r = await LIB.getUserGameState();
            var st = r && (r.state !== undefined ? r.state : r);
            if (typeof st === 'string') {
              try {
                st = JSON.parse(st);
              } catch (e) {
                st = null;
              }
            }
            if (st && Number(st.v) === 1) {
              var sanitized = sanitize(st);
              Object.assign(S, sanitized);
            }
          } catch (e) {
            log('load ' + e.message);
          } finally {
            loadComplete = true;
            loadInProgress = false;
            if (pendingSaves.length > 0) {
              pendingSaves = [];
              save();
            }
          }
        }
        var saveTimer = 0,
          saving = false,
          saveAgain = false;
        function save() {
          if (!PLAY) return;
          if (!loadComplete) {
            if (pendingSaves.length === 0) pendingSaves.push(true);
            return;
          }
          saveTimer = 0.5;
        }
        async function doSave() {
          if (!LIB || !LIB.saveUserGameState || !loadComplete) return;
          if (saving) {
            saveAgain = true;
            return;
          }
          saving = true;
          try {
            S.ts = Date.now();
            await LIB.saveUserGameState(JSON.parse(JSON.stringify(S)));
          } catch (e) {
            log('save ' + e.message);
          }
          saving = false;
          if (saveAgain) {
            saveAgain = false;
            doSave();
          }
        }
        function owns(id) {
          if (id === 'manis') return true;
          var t = TOPS[id] || PURI[id];
          if (t && t.dish && t.price === 0) return S.owned.indexOf(t.dish) >= 0;
          return S.owned.indexOf(id) >= 0;
        }
        function ownedDishes() {
          return DISH_ORDER.filter(owns);
        }
        function curDish() {
          return (M && M.dish) || (brief && brief.dish) || 'manis';
        }

        // ---------- LANGUAGE ----------
        var LANG = 'en';
        function detectLang() {
          var list = [];
          try {
            list =
              navigator.languages && navigator.languages.length
                ? navigator.languages
                : [navigator.language || 'en'];
          } catch (e) {}
          for (var i = 0; i < list.length; i++) {
            var c = String(list[i] || '')
              .toLowerCase()
              .slice(0, 2);
            if (c === 'in' || c === 'ms' || c === 'jv' || c === 'su') c = 'id';
            if (c === 'ur' || c === 'fa') c = 'ar';
            if (MM_LANGS.indexOf(c) >= 0) return c;
          }
          return 'en';
        }
        function T(k, vars) {
          var s;
          var b = MM_STR2[k];
          if (b) s = b[MM_LANGS.indexOf(LANG)] || b[0];
          else if (LANG === 'ar' && MM_AR[k]) s = MM_AR[k];
          else {
            var a = MM_STR[k];
            var i = MM_LANGS.indexOf(LANG);
            s = a ? a[i] || a[0] : k;
          }
          if (vars) for (var v in vars) s = s.split('{' + v + '}').join(vars[v]);
          return s;
        }
        function IT(id) {
          if (LANG === 'ar' && MM_AR_ITEM[id]) return MM_AR_ITEM[id];
          var a = MM_ITEM[id];
          return a ? a[MM_LANGS.indexOf(LANG)] || a[0] : id;
        }
        function RTL() {
          return LANG === 'ar';
        }
        function setLang(l) {
          if (MM_LANGS.indexOf(l) < 0) return;
          var ord = S.langOrder,
            i = ord.indexOf(l);
          if (i > 0) {
            ord[i] = ord[0];
            ord[0] = l;
          }
          LANG = l;
          S.lang = l;
          try {
            document.documentElement.lang = l;
            document.documentElement.dir = l === 'ar' ? 'rtl' : 'ltr';
          } catch (e) {}
          loadLangFonts(l).catch(function (e) {
            log('font ' + l + ' ' + (e && e.message));
          });
          save();
        }

        // ---------- AUDIO (fully synthesized) ----------
        var MUSG = 1.1,
          SFXG = 1.5;
        var AC = null,
          master = null,
          sfxBus = null,
          musBus = null,
          noiseBuf = null;
        var sizzleG = null,
          pourG = null,
          lastSfx = {};
        function ensureAudio() {
          try {
            if (!AC) {
              var C = window.AudioContext || window.webkitAudioContext;
              if (!C) return;
              AC = new C();
              master = AC.createGain();
              master.gain.value = 1;
              master.connect(AC.destination);
              var comp = AC.createDynamicsCompressor();
              comp.threshold.value = -10;
              comp.knee.value = 6;
              comp.ratio.value = 14;
              comp.attack.value = 0.003;
              comp.release.value = 0.12;
              comp.connect(master);
              sfxBus = AC.createGain();
              sfxBus.gain.value = S.sfx ? SFXG : 0;
              sfxBus.connect(comp);
              musBus = AC.createGain();
              musBus.gain.value = S.mus ? MUSG * cfg('musicVolume') * 2 : 0;
              musBus.connect(comp);
              var len = AC.sampleRate * 2;
              noiseBuf = AC.createBuffer(1, len, AC.sampleRate);
              var d = noiseBuf.getChannelData(0);
              for (var i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
              // sizzle loop
              var s = AC.createBufferSource();
              s.buffer = noiseBuf;
              s.loop = true;
              var hp = AC.createBiquadFilter();
              hp.type = 'highpass';
              hp.frequency.value = 2400;
              var pk = AC.createBiquadFilter();
              pk.type = 'peaking';
              pk.frequency.value = 5200;
              pk.gain.value = 6;
              sizzleG = AC.createGain();
              sizzleG.gain.value = 0;
              s.connect(hp);
              hp.connect(pk);
              pk.connect(sizzleG);
              sizzleG.connect(sfxBus);
              s.start();
              // pour loop (gurgle)
              var p = AC.createBufferSource();
              p.buffer = noiseBuf;
              p.loop = true;
              p.loopStart = 0.5;
              var lp = AC.createBiquadFilter();
              lp.type = 'lowpass';
              lp.frequency.value = 520;
              lp.Q.value = 6;
              var lfo = AC.createOscillator();
              lfo.frequency.value = 7;
              var lfoG = AC.createGain();
              lfoG.gain.value = 180;
              lfo.connect(lfoG);
              lfoG.connect(lp.frequency);
              lfo.start();
              pourG = AC.createGain();
              pourG.gain.value = 0;
              p.connect(lp);
              lp.connect(pourG);
              pourG.connect(sfxBus);
              p.start();
              startMusic();
            }
            if (AC.state === 'suspended') AC.resume();
          } catch (e) {
            log('audio ' + e.message);
          }
        }
        function applyVolumes() {
          if (!AC) return;
          sfxBus.gain.setTargetAtTime(S.sfx ? SFXG : 0, AC.currentTime, 0.05);
          musBus.gain.setTargetAtTime(
            S.mus ? MUSG * clamp(cfg('musicVolume'), 0, 1) * 2 : 0,
            AC.currentTime,
            0.1
          );
        }
        function setLoop(g, v) {
          if (AC && g) g.gain.setTargetAtTime(v, AC.currentTime, 0.06);
        }
        function gate(key, ms) {
          var n = performance.now();
          if (lastSfx[key] && n - lastSfx[key] < ms) return false;
          lastSfx[key] = n;
          return true;
        }
        function tone(f, dur, type, vol, when, slide, bus) {
          if (!AC) return;
          try {
            var t = AC.currentTime + (when || 0);
            var o = AC.createOscillator();
            o.type = type || 'sine';
            o.frequency.setValueAtTime(f, t);
            if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, slide), t + dur);
            var g = AC.createGain();
            g.gain.setValueAtTime(0.0001, t);
            g.gain.exponentialRampToValueAtTime(vol || 0.2, t + 0.008);
            g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
            o.connect(g);
            g.connect(bus || sfxBus);
            o.start(t);
            o.stop(t + dur + 0.02);
          } catch (e) {}
        }
        function noise(dur, vol, type, freq, q, when, attack) {
          if (!AC) return;
          try {
            var t = AC.currentTime + (when || 0);
            var s = AC.createBufferSource();
            s.buffer = noiseBuf;
            var off = Math.random() * 1.5;
            var f = AC.createBiquadFilter();
            f.type = type || 'bandpass';
            f.frequency.value = freq || 1000;
            f.Q.value = q || 1;
            var g = AC.createGain();
            g.gain.setValueAtTime(0.0001, t);
            g.gain.exponentialRampToValueAtTime(vol || 0.2, t + (attack || 0.004));
            g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
            s.connect(f);
            f.connect(g);
            g.connect(sfxBus);
            s.start(t, off, dur + 0.05);
          } catch (e) {}
        }
        var SFX = {
          click: function () {
            tone(880, 0.07, 'triangle', 0.12);
            tone(1320, 0.05, 'sine', 0.06, 0.02);
          },
          soft: function () {
            tone(620, 0.06, 'sine', 0.08);
          },
          pop: function () {
            if (!gate('pop', 55)) return;
            var f = rnd(700, 1400);
            tone(f, 0.06, 'sine', 0.05, 0, f * 1.6);
          },
          bigpop: function (n) {
            var k = Math.min(9, n || 1);
            var f = 520 * Math.pow(1.0595, k * 2);
            tone(f, 0.14, 'sine', 0.13, 0, f * 1.9);
            tone(f * 2, 0.1, 'triangle', 0.07, 0.04);
            noise(0.05, 0.06, 'highpass', 5000, 1);
          },
          grain: function () {
            if (!gate('grain', 38)) return;
            noise(0.03, 0.05, 'highpass', 6000, 1);
          },
          grate: function () {
            if (!gate('grate', 60)) return;
            noise(0.07, 0.11, 'bandpass', rnd(2500, 3800), 3);
          },
          drizzle: function () {
            if (!gate('driz', 120)) return;
            noise(0.14, 0.06, 'lowpass', 700, 4);
          },
          smear: function () {
            if (!gate('smear', 90)) return;
            noise(0.12, 0.05, 'bandpass', rnd(900, 1400), 1.2, 0, 0.03);
          },
          whoosh: function () {
            noise(0.35, 0.16, 'bandpass', 900, 0.8, 0, 0.08);
          },
          thump: function () {
            tone(140, 0.18, 'sine', 0.35, 0, 60);
            noise(0.08, 0.1, 'lowpass', 500, 1);
          },
          chop: function () {
            noise(0.05, 0.22, 'highpass', 3000, 1);
            tone(220, 0.12, 'triangle', 0.22, 0.01, 90);
            noise(0.09, 0.08, 'bandpass', 1800, 2, 0.03);
          },
          clank: function () {
            tone(520, 0.4, 'triangle', 0.12);
            tone(1310, 0.3, 'sine', 0.07);
            tone(2090, 0.25, 'sine', 0.04);
          },
          hiss: function () {
            noise(0.8, 0.12, 'highpass', 4000, 0.7, 0, 0.05);
          },
          coin: function (i) {
            var w = (i || 0) * 0.07;
            tone(1320, 0.12, 'square', 0.05, w);
            tone(1760, 0.22, 'sine', 0.09, w + 0.06);
          },
          good: function () {
            [523, 659, 784].forEach(function (f, i) {
              tone(f, 0.18, 'triangle', 0.12, i * 0.07);
            });
          },
          fanfare: function () {
            [523, 659, 784, 1046, 784, 1046].forEach(function (f, i) {
              tone(f, i === 5 ? 0.5 : 0.16, 'triangle', 0.14, i * 0.09);
              tone(f / 2, 0.2, 'sine', 0.06, i * 0.09);
            });
          },
          wow: function () {
            tone(500, 0.25, 'sine', 0.12, 0, 900);
            tone(900, 0.2, 'sine', 0.08, 0.18, 700);
          },
          sparkle: function () {
            for (var i = 0; i < 5; i++) tone(rnd(1800, 3200), 0.12, 'sine', 0.04, i * 0.05);
          },
          buy: function () {
            [659, 880, 1175, 1568].forEach(function (f, i) {
              tone(f, 0.16, 'triangle', 0.12, i * 0.06);
            });
          },
          tick: function () {
            tone(1900, 0.03, 'square', 0.03);
          },
          deny: function () {
            tone(220, 0.14, 'triangle', 0.1);
            tone(180, 0.18, 'triangle', 0.1, 0.1);
          },
          step: function () {
            tone(784, 0.1, 'sine', 0.08);
            tone(1175, 0.14, 'sine', 0.07, 0.07);
          },
        };
        // ---------- HAPTICS (paired with sound so every physical moment is felt) ----------
        // [effect, min ms between repeats]
        var HAPT = {
          click: ['tick', 50],
          soft: ['tick', 60],
          tick: ['tick', 60],
          // 'pop' is the ambient bubble burst (not player-caused), so it stays silent to the hand
          bigpop: [{ intensity: 0.65, sharpness: 0.6 }, 80],
          grain: [{ intensity: 0.2, sharpness: 1 }, 70],
          grate: [{ intensity: 0.25, sharpness: 0.8 }, 70],
          drizzle: [{ intensity: 0.25, sharpness: 0.5 }, 90],
          smear: [{ intensity: 0.3, sharpness: 0.25 }, 90],
          whoosh: [{ intensity: 0.4, sharpness: 0.3 }, 120],
          thump: ['thud', 120],
          chop: [{ intensity: 0.85, sharpness: 0.9 }, 60],
          clank: [{ intensity: 0.9, sharpness: 0.55 }, 120],
          coin: [{ intensity: 0.3, sharpness: 1 }, 80],
          step: ['tap', 100],
          good: ['success', 300],
          fanfare: ['success', 400],
          wow: ['success', 400],
          buy: ['success', 300],
          deny: ['error', 300],
        };
        var lastHapt = {},
          rumbleOn = false,
          rumbleAt = 0;
        function hapticsOk() {
          return PLAY && typeof lib !== 'undefined' && lib && lib.haptics;
        }
        function haptic(k) {
          try {
            var h = HAPT[k];
            if (!h || !hapticsOk()) return;
            var n = performance.now();
            if (lastHapt[k] && n - lastHapt[k] < h[1]) return;
            lastHapt[k] = n;
            lib.haptics.play(h[0]);
          } catch (e) {}
        }
        // held pour = continuous soft rumble that follows the pour stream
        function pourLoop(v) {
          setLoop(pourG, v);
          try {
            if (!hapticsOk()) return;
            if (v > 0) {
              var now = performance.now();
              // called every frame while pouring: only (re)start once a second
              if (rumbleOn && now - rumbleAt < 1000) return;
              rumbleAt = now;
              lib.haptics.start({ intensity: 0.25, sharpness: 0.2 });
              rumbleOn = true;
            } else if (rumbleOn) {
              lib.haptics.stop();
              rumbleOn = false;
            }
          } catch (e) {}
        }
        document.addEventListener('visibilitychange', function () {
          if (document.hidden) pourLoop(0);
        });
        function sfx(k, a) {
          haptic(k);
          try {
            if (AC && SFX[k]) {
              SFX[k](a);
              if (DUCKS[k]) duck(DUCKS[k][0], DUCKS[k][1]);
            }
          } catch (e) {}
        }

        // adaptive night-market score: layered (pad/bass/melody/arp/drums), mood-driven, ducked by big events
        var musTimer = null,
          musStep = 0,
          musNext = 0,
          duckG = null,
          MLAY = {},
          musMoodNow = '';
        var CHORDS = [
          [146.83, 174.61, 220],
          [116.54, 146.83, 174.61],
          [174.61, 220, 261.63],
          [130.81, 164.81, 196],
        ];
        var ROOTS = [146.83, 116.54, 174.61, 130.81];
        var MELN = [293.66, 349.23, 392, 440, 523.25, 587.33, 698.46, 783.99];
        var MEL_A = [
          3, -1, 4, 3, 2, -1, 1, 2, 2, -1, 3, 2, 1, -1, 0, 1, 4, -1, 5, 4, 3, -1, 2, 3, 5, 4, 3, 2,
          1, -1, 0, -1,
        ];
        var MEL_B = [
          5, 4, -1, 3, 4, -1, 2, 3, 3, -1, 5, -1, 4, 3, 2, -1, 6, -1, 5, 4, 5, -1, 3, 4, 7, 6, 5, 3,
          4, 2, 3, -1,
        ];
        var MOODS = {
          title: { pad: 1, bass: 0.6, mel: 0, arp: 1, drum: 0, step: 0.24 },
          play: { pad: 0.8, bass: 1, mel: 1, arp: 0, drum: 0.3, step: 0.21 },
          hot: { pad: 0.7, bass: 1, mel: 1, arp: 0.8, drum: 1, step: 0.18 },
          night: { pad: 1, bass: 0.7, mel: 1, arp: 0.5, drum: 0, step: 0.22 },
        };
        function musMood() {
          if (scene === 'play')
            return S.streak >= 2 ||
              eventFor(S.night) === 'rush' ||
              ['cut', 'box', 'serve', 'eat', 'result'].indexOf(step) >= 0
              ? 'hot'
              : 'play';
          if (scene === 'night' || scene === 'shop') return 'night';
          return 'title';
        }
        function mtone(bus, f, dur, type, vol, when, att) {
          if (!AC) return;
          try {
            var t = AC.currentTime + Math.max(0, when || 0);
            var o = AC.createOscillator();
            o.type = type;
            o.frequency.value = f;
            var g = AC.createGain();
            var at = att || 0.01;
            g.gain.setValueAtTime(0.0001, t);
            g.gain.exponentialRampToValueAtTime(vol * 1.7, t + at);
            g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
            o.connect(g);
            g.connect(bus);
            o.start(t);
            o.stop(t + dur + 0.03);
          } catch (e) {}
        }
        function mnoise(bus, dur, vol, type, freq, q, when) {
          if (!AC || !noiseBuf) return;
          try {
            var t = AC.currentTime + Math.max(0, when || 0);
            var sn = AC.createBufferSource();
            sn.buffer = noiseBuf;
            var f = AC.createBiquadFilter();
            f.type = type;
            f.frequency.value = freq;
            f.Q.value = q || 1;
            var g = AC.createGain();
            g.gain.setValueAtTime(0.0001, t);
            g.gain.exponentialRampToValueAtTime(vol, t + 0.004);
            g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
            sn.connect(f);
            f.connect(g);
            g.connect(bus);
            sn.start(t, Math.random() * 1.5, dur + 0.05);
          } catch (e) {}
        }
        function duck(level, hold) {
          if (!AC || !duckG) return;
          var t = AC.currentTime;
          duckG.gain.cancelScheduledValues(t);
          duckG.gain.setTargetAtTime(level, t, 0.025);
          duckG.gain.setTargetAtTime(1, t + hold, 0.3);
        }
        var DUCKS = {
          wow: [0.45, 0.7],
          fanfare: [0.35, 1.1],
          buy: [0.6, 0.35],
          good: [0.65, 0.4],
          sparkle: [0.7, 0.3],
          thump: [0.8, 0.15],
        };
        function startMusic() {
          if (!AC || musTimer) return;
          duckG = AC.createGain();
          duckG.gain.value = 1;
          duckG.connect(musBus);
          ['pad', 'bass', 'mel', 'arp', 'drum'].forEach(function (n) {
            var g = AC.createGain();
            g.gain.value = 0;
            g.connect(duckG);
            MLAY[n] = g;
          });
          musNext = AC.currentTime + 0.25;
          musTimer = setInterval(function () {
            if (!AC) return;
            var mood = musMood();
            if (mood !== musMoodNow) {
              musMoodNow = mood;
              var m0 = MOODS[mood];
              for (var n in MLAY) MLAY[n].gain.setTargetAtTime(m0[n], AC.currentTime, 0.4);
            }
            var stp = MOODS[mood].step;
            while (musNext < AC.currentTime + 0.3) {
              var t = musNext - AC.currentTime,
                st = musStep % 32,
                bar = (st / 8) | 0,
                sub = st % 8,
                sec = ((musStep / 32) | 0) % 4,
                hot = mood === 'hot';
              var ch = CHORDS[bar];
              if (sub === 0)
                ch.forEach(function (f, i) {
                  mtone(MLAY.pad, f * (i === 2 ? 2 : 1), stp * 7.6, 'triangle', 0.05, t, 0.25);
                });
              if (sub % 4 === 0 || (hot && sub === 6)) {
                mtone(MLAY.bass, ROOTS[bar], stp * 3, 'sine', 0.16, t);
                mtone(MLAY.bass, ROOTS[bar] * 2, stp * 2, 'triangle', 0.05, t);
              }
              var mn = (sec % 2 ? MEL_B : MEL_A)[st];
              if (mn >= 0) {
                var f2 = MELN[mn] * (sec === 3 && hot ? 1.5 : 1);
                mtone(MLAY.mel, f2, stp * 2.4, 'triangle', 0.09, t);
                mtone(MLAY.mel, f2 * 2, stp * 1.2, 'sine', 0.025, t);
              }
              if (sub % 1 === 0) {
                var an = ch[sub % 3] * 2 * (sub > 4 ? 2 : 1);
                mtone(MLAY.arp, an, stp * 1.4, 'sine', 0.04, t);
              }
              if (sub % 4 === 0) mtone(MLAY.drum, 130, 0.16, 'sine', 0.3, t, 0.004);
              if (sub % 8 === 4) mnoise(MLAY.drum, 0.1, 0.09, 'bandpass', 1900, 1.5, t);
              if (sub % 2 === 1) mnoise(MLAY.drum, 0.05, 0.035, 'highpass', 7000, 1, t);
              musStep++;
              musNext += stp;
            }
          }, 80);
        }
        document.addEventListener('visibilitychange', function () {
          try {
            if (!AC) return;
            if (document.hidden) AC.suspend();
            else AC.resume();
          } catch (e) {}
        });

        // ---------- CANVAS ----------
        var cvs = document.getElementById('game-canvas');
        var ctx = cvs.getContext('2d', { alpha: false });
        var dprCap = Math.min(2, window.devicePixelRatio || 1),
          SC = 1,
          bgDirty = true,
          // Tall phones: the canvas grows to TH stage units (1280..1640) and every frame is drawn
          // shifted down by OY, so game logic and hit tests keep the 720x1280 stage coordinates;
          // the extra sky and counter are painted around it and the top HUD rides up by OY.
          TH = H,
          OY = 0,
          SHY = 0;
        function resize() {
          var vw = window.innerWidth || W,
            vh = window.innerHeight || H;
          TH = Math.round(Math.max(H, Math.min(1640, (W * vh) / vw)));
          OY = (TH - H) / 2;
          var s = Math.min(vw / W, vh / TH);
          var cw = Math.max(1, Math.floor(W * s)),
            ch = Math.max(1, Math.floor(TH * s));
          cvs.style.width = cw + 'px';
          cvs.style.height = ch + 'px';
          var d = Math.min(dprCap, window.devicePixelRatio || 1);
          cvs.width = Math.max(1, Math.round(cw * d));
          cvs.height = Math.max(1, Math.round(ch * d));
          SC = cvs.width / W;
          bgDirty = true;
          // tall phones: the tool tray sits a little lower so the counter below it holds props, not dead wood
          SHY = Math.round(Math.min(40, OY * 0.3));
          if (M && scene === 'play') layoutShelf();
        }
        window.addEventListener('resize', resize);
        resize();

        // ---------- DRAW HELPERS ----------
        function rr(c, x, y, w, h, r) {
          r = Math.min(r, w / 2, h / 2);
          c.beginPath();
          c.moveTo(x + r, y);
          c.arcTo(x + w, y, x + w, y + h, r);
          c.arcTo(x + w, y + h, x, y + h, r);
          c.arcTo(x, y + h, x, y, r);
          c.arcTo(x, y, x + w, y, r);
          c.closePath();
        }
        function circle(c, x, y, r) {
          c.beginPath();
          c.arc(x, y, Math.max(0.1, r), 0, Math.PI * 2);
        }
        function font(size, weight) {
          return (weight || 800) + ' ' + Math.round(size) + 'px ' + FONT;
        }
        // Language picker labels use device fonts: drawing every script there would eagerly
        // load every embedded game font before the player even starts. Active UI stays on Baloo.
        function txtLang(s, x, y, size, color, lang, max) {
          ctx.save();
          ctx.font = '700 ' + Math.round(size) + 'px system-ui, -apple-system, "Segoe UI", sans-serif';
          ctx.fillStyle = color;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.direction = lang === 'ar' ? 'rtl' : 'ltr';
          if (max) ctx.fillText(s, x, y, max);
          else ctx.fillText(s, x, y);
          ctx.restore();
        }
        function txt(s, x, y, size, color, o) {
          o = o || {};
          ctx.font = font(size, o.w);
          if (o.max) {
            var mw = ctx.measureText(s).width;
            if (mw > o.max) {
              size = Math.max(9, (size * o.max) / mw);
              ctx.font = font(size, o.w);
            }
          }
          var al = o.align || 'center';
          if (RTL()) {
            if (al === 'left' && o.ra !== undefined) {
              al = 'right';
              x = o.ra;
            } else if (al === 'right' && o.la !== undefined) {
              al = 'left';
              x = o.la;
            }
          }
          ctx.direction = RTL() ? 'rtl' : 'ltr';
          ctx.textAlign = al;
          ctx.textBaseline = 'middle';

          if (o.stroke) {
            ctx.lineJoin = 'round';
            ctx.lineWidth = o.sw || 6;
            ctx.strokeStyle = o.stroke;
            ctx.strokeText(s, x, y);
          }
          ctx.fillStyle = color;
          ctx.fillText(s, x, y);
          return size;
        }
        function wrapLines(s, maxW, size, w) {
          ctx.font = font(size, w);
          var words = String(s).split(' '),
            lines = [],
            cur = '';
          for (var i = 0; i < words.length; i++) {
            var tst = cur ? cur + ' ' + words[i] : words[i];
            if (ctx.measureText(tst).width > maxW && cur) {
              lines.push(cur);
              cur = words[i];
            } else cur = tst;
          }
          if (cur) lines.push(cur);
          return lines;
        }
        function btn(x, y, w, h, label, col, o) {
          o = o || {};
          var pr = o.pressed ? 4 : 0;
          ctx.fillStyle = shade(col, -0.35);
          rr(ctx, x, y + 8, w, h, h * 0.42);
          ctx.fill();
          ctx.fillStyle = col;
          rr(ctx, x, y + pr, w, h, h * 0.42);
          ctx.fill();
          ctx.fillStyle = 'rgba(255,255,255,0.28)';
          rr(ctx, x + 10, y + pr + 6, w - 20, h * 0.34, h * 0.2);
          ctx.fill();
          txt(label, x + w / 2, y + pr + h / 2 + 2, o.size || 34, o.color || '#fff', {
            max: w - 30,
            stroke: o.stroke || shade(col, -0.45),
            sw: 6,
          });
          return { x: x, y: y, w: w, h: h };
        }
        function inRect(px, py, r) {
          return r && px >= r.x && px <= r.x + r.w && py >= r.y && py <= r.y + r.h;
        }

        // ---------- BACKGROUND / STALL (cached) ----------
        var bgCvs = null;
        function invalidateStall() {
          bgDirty = true;
        }
        function buildBg() {
          var q = SC;
          bgCvs = mkCanvas(W * q, H * q);
          var c = bgCvs.getContext('2d');
          c.scale(q, q);
          var rng = seeded(1234);
          // sky
          var g = c.createLinearGradient(0, 0, 0, 470);
          g.addColorStop(0, '#120d38');
          g.addColorStop(0.6, '#2f2466');
          g.addColorStop(1, '#5a3a78');
          c.fillStyle = g;
          c.fillRect(0, 0, W, 470);
          for (var i = 0; i < 60; i++) {
            c.fillStyle = 'rgba(255,255,255,' + (0.2 + rng() * 0.6) + ')';
            circle(c, rng() * W, rng() * 260, rng() * 1.6 + 0.4);
            c.fill();
          }
          // moon (terang bulan!)
          var mg = c.createRadialGradient(612, 250, 10, 612, 250, 90);
          mg.addColorStop(0, 'rgba(255,240,190,0.55)');
          mg.addColorStop(1, 'rgba(255,240,190,0)');
          c.fillStyle = mg;
          circle(c, 612, 250, 90);
          c.fill();
          c.fillStyle = '#fff1c4';
          circle(c, 612, 250, 34);
          c.fill();
          c.fillStyle = 'rgba(230,205,140,0.6)';
          circle(c, 602, 242, 7);
          c.fill();
          circle(c, 622, 262, 5);
          c.fill();
          circle(c, 618, 238, 3.5);
          c.fill();
          // city
          var x = -10;
          while (x < W + 10) {
            var bw = 50 + rng() * 70,
              bh = 90 + rng() * 170,
              by = 470 - bh;
            c.fillStyle = rng() < 0.5 ? '#231a52' : '#2a1f5c';
            c.fillRect(x, by, bw, bh);
            for (var wy = by + 12; wy < 450; wy += 20)
              for (var wx = x + 8; wx < x + bw - 10; wx += 16) {
                if (rng() < 0.35) {
                  c.fillStyle = rng() < 0.7 ? 'rgba(255,200,110,0.75)' : 'rgba(140,220,255,0.6)';
                  c.fillRect(wx, wy, 7, 9);
                }
              }
            x += bw + 4;
          }
          // bokeh
          for (i = 0; i < 26; i++) {
            var bx = rng() * W,
              byy = 300 + rng() * 160,
              br = 8 + rng() * 22;
            var cc = pick(['255,170,80', '255,110,120', '120,200,255', '255,230,140']);
            var bgd = c.createRadialGradient(bx, byy, 0, bx, byy, br);
            bgd.addColorStop(0, 'rgba(' + cc + ',0.35)');
            bgd.addColorStop(1, 'rgba(' + cc + ',0)');
            c.fillStyle = bgd;
            circle(c, bx, byy, br);
            c.fill();
          }
          // street
          c.fillStyle = '#2b2140';
          c.fillRect(0, 420, W, 50);
          // poles
          c.fillStyle = '#1e7a45';
          c.fillRect(8, 90, 16, 380);
          c.fillRect(W - 24, 90, 16, 380);
          c.fillStyle = 'rgba(255,255,255,0.18)';
          c.fillRect(11, 90, 4, 380);
          c.fillRect(W - 21, 90, 4, 380);
          // awning board
          c.fillStyle = '#9e2219';
          rr(c, 0, 92, W, 76, 0);
          c.fill();
          var ag = c.createLinearGradient(0, 92, 0, 168);
          ag.addColorStop(0, '#e2463a');
          ag.addColorStop(1, '#b52a20');
          c.fillStyle = ag;
          c.fillRect(0, 92, W, 70);
          c.fillStyle = '#ffd24a';
          c.fillRect(0, 92, W, 5);
          c.fillRect(0, 157, W, 5);
          // scallops
          for (i = 0; i < 12; i++) {
            c.fillStyle = i % 2 ? '#fff4d6' : '#1e9a57';
            c.beginPath();
            c.moveTo(i * 60, 162);
            c.lineTo(i * 60 + 60, 162);
            c.lineTo(i * 60 + 60, 172);
            c.arc(i * 60 + 30, 172, 30, 0, Math.PI);
            c.closePath();
            c.fill();
          }
          // sign text
          c.font = font(50, 800);
          c.textAlign = 'center';
          c.textBaseline = 'middle';
          c.lineJoin = 'round';
          c.lineWidth = 10;
          c.strokeStyle = '#6e140e';
          c.strokeText('MARTABAK MASTER', W / 2, 129);
          c.fillStyle = '#ffe07a';
          c.fillText('MARTABAK MASTER', W / 2, 129);
          c.fillStyle = 'rgba(255,255,255,0.35)';
          c.fillText('MARTABAK MASTER', W / 2, 127);
          c.fillStyle = '#ffe07a';
          c.fillText('MARTABAK MASTER', W / 2, 129);
          // neon (decor)
          if (owns('neon')) {
            var nx = 118,
              ny = 222;
            c.save();
            c.translate(nx, ny);
            c.rotate(-0.08);
            c.fillStyle = 'rgba(20,10,30,0.8)';
            rr(c, -92, -34, 184, 68, 14);
            c.fill();
            c.font = font(34, 800);
            c.textAlign = 'center';
            c.textBaseline = 'middle';
            for (var k = 4; k >= 1; k--) {
              c.lineWidth = k * 5;
              c.strokeStyle = 'rgba(255,60,170,' + 0.12 + ')';
              c.strokeText('MANIS', 0, 2);
            }
            c.lineWidth = 3;
            c.strokeStyle = '#ff9ad8';
            c.strokeText('MANIS', 0, 2);
            c.fillStyle = '#fff0fa';
            c.fillText('MANIS', 0, 2);
            c.restore();
          }
          // counter rail
          var rg = c.createLinearGradient(0, 452, 0, 486);
          rg.addColorStop(0, '#26b36a');
          rg.addColorStop(1, '#16733f');
          c.fillStyle = rg;
          c.fillRect(0, 452, W, 34);
          c.fillStyle = '#ffd24a';
          c.fillRect(0, 468, W, 5);
          c.fillStyle = 'rgba(255,255,255,0.25)';
          c.fillRect(0, 454, W, 3);
          // counter top (wood)
          var wg = c.createLinearGradient(0, 486, 0, 1100);
          wg.addColorStop(0, '#d8a067');
          wg.addColorStop(1, '#c0844c');
          c.fillStyle = wg;
          c.fillRect(0, 486, W, 614);
          for (var py = 486; py < 1100; py += 88) {
            c.fillStyle = 'rgba(90,45,15,0.18)';
            c.fillRect(0, py, W, 3);
            for (var n = 0; n < 7; n++) {
              c.strokeStyle = 'rgba(120,60,20,0.08)';
              c.lineWidth = 2;
              c.beginPath();
              var yy = py + 12 + rng() * 64;
              c.moveTo(0, yy);
              c.bezierCurveTo(200, yy + rng() * 10 - 5, 500, yy + rng() * 10 - 5, W, yy);
              c.stroke();
            }
          }
          // shelf
          var sg = c.createLinearGradient(0, 1100, 0, 1280);
          sg.addColorStop(0, '#8c5328');
          sg.addColorStop(1, '#6b3b19');
          c.fillStyle = sg;
          c.fillRect(0, 1100, W, 180);
          c.fillStyle = '#a8683a';
          c.fillRect(0, 1096, W, 12);
          c.fillStyle = 'rgba(255,255,255,0.2)';
          c.fillRect(0, 1097, W, 3);
          c.fillStyle = 'rgba(0,0,0,0.25)';
          c.fillRect(0, 1108, W, 6);
          bgDirty = false;
        }

        // ---------- PAN / BOARD / LID (cached) ----------
        var panCvs,
          boardCvs,
          lidCvs,
          CQ = 1.25;
        function buildStatic() {
          var s = (RIM + 40) * 2;
          panCvs = mkCanvas(s * CQ, s * CQ);
          var c = panCvs.getContext('2d');
          c.scale(CQ, CQ);
          c.translate(s / 2, s / 2);
          // ears
          c.fillStyle = '#1b1b20';
          rr(c, -RIM - 30, -26, 60, 52, 18);
          c.fill();
          rr(c, RIM - 30, -26, 60, 52, 18);
          c.fill();
          c.fillStyle = '#3a3a44';
          rr(c, -RIM - 24, -18, 20, 36, 8);
          c.fill();
          rr(c, RIM + 4, -18, 20, 36, 8);
          c.fill();
          // cast-iron body: warm seasoned iron, outer bevel, machined rings, sheen
          var g = c.createRadialGradient(-70, -90, 20, 0, 0, RIM);
          g.addColorStop(0, '#6a6470');
          g.addColorStop(0.55, '#3a363e');
          g.addColorStop(0.85, '#26232a');
          g.addColorStop(1, '#141217');
          c.fillStyle = g;
          circle(c, 0, 0, RIM);
          c.fill();
          c.lineWidth = 2;
          for (var ri = R + 18; ri < RIM - 8; ri += 9) {
            c.strokeStyle = ri % 2 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.18)';
            circle(c, 0, 0, ri);
            c.stroke();
          }
          // rim: bright top-left lip, dark bottom-right lip
          c.lineWidth = 5;
          c.strokeStyle = 'rgba(255,236,214,0.42)';
          c.beginPath();
          c.arc(0, 0, RIM - 3, Math.PI * 0.95, Math.PI * 1.6);
          c.stroke();
          c.strokeStyle = 'rgba(0,0,0,0.55)';
          c.beginPath();
          c.arc(0, 0, RIM - 3, Math.PI * 1.95, Math.PI * 0.6);
          c.stroke();
          c.lineWidth = 2;
          c.strokeStyle = 'rgba(255,170,90,0.22)';
          c.beginPath();
          c.arc(0, 0, RIM - 9, Math.PI * 1.7, Math.PI * 0.35);
          c.stroke();
          // cooking well: seasoned black with a warm heat glow and a soft specular sheen
          var g2 = c.createRadialGradient(0, 0, 10, 0, 0, R + 8);
          g2.addColorStop(0, '#4a3a34');
          g2.addColorStop(0.6, '#2e2a2f');
          g2.addColorStop(1, '#1c1a1f');
          c.fillStyle = g2;
          circle(c, 0, 0, R + 8);
          c.fill();
          var g3 = c.createRadialGradient(-R * 0.45, -R * 0.5, 4, -R * 0.45, -R * 0.5, R * 0.75);
          g3.addColorStop(0, 'rgba(255,255,255,0.20)');
          g3.addColorStop(1, 'rgba(255,255,255,0)');
          c.fillStyle = g3;
          circle(c, 0, 0, R + 8);
          c.fill();
          c.strokeStyle = 'rgba(255,255,255,0.10)';
          c.lineWidth = 2;
          for (var rj = 34; rj < R; rj += 30) {
            circle(c, 0, 0, rj);
            c.stroke();
          }
          c.strokeStyle = 'rgba(0,0,0,0.6)';
          c.lineWidth = 5;
          circle(c, 0, 0, R + 8);
          c.stroke();
          c.strokeStyle = 'rgba(255,220,190,0.18)';
          c.lineWidth = 2;
          c.beginPath();
          c.arc(0, 0, R + 5, Math.PI * 0.15, Math.PI * 0.85);
          c.stroke();
          // board
          s = (RIM + 30) * 2;
          boardCvs = mkCanvas(s * CQ, s * CQ);
          c = boardCvs.getContext('2d');
          c.scale(CQ, CQ);
          c.translate(s / 2, s / 2);
          c.fillStyle = 'rgba(60,30,10,0.35)';
          circle(c, 6, 12, RIM + 10);
          c.fill();
          var bg = c.createRadialGradient(-50, -60, 20, 0, 0, RIM + 10);
          bg.addColorStop(0, '#f0c88f');
          bg.addColorStop(1, '#c98d52');
          c.fillStyle = bg;
          circle(c, 0, 0, RIM + 10);
          c.fill();
          c.strokeStyle = '#a86d38';
          c.lineWidth = 6;
          circle(c, 0, 0, RIM + 7);
          c.stroke();
          for (var i = 1; i < 9; i++) {
            c.strokeStyle = 'rgba(140,85,40,' + (0.08 + (i % 2) * 0.06) + ')';
            c.lineWidth = 2;
            circle(c, 8, -4, i * 29);
            c.stroke();
          }
          // lid
          s = (RIM + 10) * 2;
          lidCvs = mkCanvas(s * CQ, s * CQ);
          c = lidCvs.getContext('2d');
          c.scale(CQ, CQ);
          c.translate(s / 2, s / 2);
          var lg = c.createRadialGradient(-70, -90, 20, 0, 0, RIM);
          lg.addColorStop(0, '#ffffff');
          lg.addColorStop(0.35, '#d7dde6');
          lg.addColorStop(1, '#8c96a4');
          c.fillStyle = lg;
          circle(c, 0, 0, RIM);
          c.fill();
          c.strokeStyle = '#6d7684';
          c.lineWidth = 5;
          circle(c, 0, 0, RIM - 3);
          c.stroke();
          c.strokeStyle = 'rgba(255,255,255,0.6)';
          c.lineWidth = 3;
          circle(c, 0, 0, RIM * 0.6);
          c.stroke();
          c.fillStyle = '#3b2a1c';
          circle(c, 0, 0, 34);
          c.fill();
          c.fillStyle = '#6a4a30';
          circle(c, -6, -8, 20);
          c.fill();
        }
        function drawCached(cv, x, y, scale) {
          var w = (cv.width / CQ) * (scale || 1),
            h = (cv.height / CQ) * (scale || 1);
          ctx.drawImage(cv, x - w / 2, y - h / 2, w, h);
        }

        // ---------- TOOL ICONS ----------
        function drawJug(x, y, s, col, tilt) {
          ctx.save();
          ctx.translate(x, y);
          ctx.rotate(tilt || 0);
          ctx.scale(s, s);
          ctx.fillStyle = 'rgba(0,0,0,0.18)';
          circle(ctx, 4, 40, 30);
          ctx.fill();
          ctx.fillStyle = '#f7f3ea';
          ctx.beginPath();
          ctx.moveTo(-30, -34);
          ctx.lineTo(30, -34);
          ctx.lineTo(34, 36);
          ctx.quadraticCurveTo(0, 46, -34, 36);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = col;
          ctx.beginPath();
          ctx.moveTo(-31, -8);
          ctx.lineTo(31, -8);
          ctx.lineTo(33.5, 34);
          ctx.quadraticCurveTo(0, 43, -33.5, 34);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = 'rgba(255,255,255,0.5)';
          ctx.fillRect(-22, -28, 8, 60);
          ctx.strokeStyle = '#d9d1c1';
          ctx.lineWidth = 7;
          ctx.beginPath();
          ctx.arc(38, 2, 16, -1.3, 1.3);
          ctx.stroke();
          ctx.fillStyle = '#f7f3ea';
          ctx.beginPath();
          ctx.moveTo(-30, -34);
          ctx.lineTo(-46, -44);
          ctx.lineTo(-24, -24);
          ctx.fill();
          ctx.restore();
        }
        function drawShaker(x, y, s, rot) {
          ctx.save();
          ctx.translate(x, y);
          ctx.rotate(rot || 0);
          ctx.scale(s, s);
          ctx.fillStyle = 'rgba(210,235,255,0.55)';
          rr(ctx, -24, -20, 48, 62, 12);
          ctx.fill();
          ctx.fillStyle = '#ffffff';
          rr(ctx, -21, 4, 42, 35, 9);
          ctx.fill();
          ctx.fillStyle = 'rgba(200,200,210,0.7)';
          for (var i = 0; i < 14; i++) {
            ctx.fillRect(-18 + ((i * 7) % 36), 8 + ((i * 13) % 26), 2, 2);
          }
          ctx.fillStyle = 'rgba(255,255,255,0.6)';
          ctx.fillRect(-16, -14, 5, 48);
          var g = ctx.createLinearGradient(-26, 0, 26, 0);
          g.addColorStop(0, '#9aa3ad');
          g.addColorStop(0.5, '#eef1f5');
          g.addColorStop(1, '#8a939e');
          ctx.fillStyle = g;
          rr(ctx, -26, -40, 52, 24, 8);
          ctx.fill();
          ctx.fillStyle = '#5c646e';
          for (i = -2; i <= 2; i++) {
            circle(ctx, i * 8, -34, 2);
            ctx.fill();
          }
          ctx.restore();
        }
        function drawSpatula(x, y, s, rot) {
          ctx.save();
          ctx.translate(x, y);
          ctx.rotate(rot || 0);
          ctx.scale(s, s);
          ctx.fillStyle = '#7a4a26';
          rr(ctx, -9, 6, 18, 58, 8);
          ctx.fill();
          ctx.fillStyle = '#9b6536';
          rr(ctx, -6, 10, 6, 50, 3);
          ctx.fill();
          ctx.fillStyle = '#9aa2ab';
          ctx.fillRect(-4, -6, 8, 16);
          var g = ctx.createLinearGradient(-40, 0, 40, 0);
          g.addColorStop(0, '#aeb6bf');
          g.addColorStop(0.5, '#f4f6f8');
          g.addColorStop(1, '#9ca5af');
          ctx.fillStyle = g;
          rr(ctx, -40, -58, 80, 54, 8);
          ctx.fill();
          ctx.strokeStyle = 'rgba(80,90,100,0.4)';
          ctx.lineWidth = 2;
          rr(ctx, -40, -58, 80, 54, 8);
          ctx.stroke();
          ctx.restore();
        }
        function drawButter(x, y, s, rot) {
          ctx.save();
          ctx.translate(x, y);
          ctx.rotate(rot || 0);
          ctx.scale(s, s);
          ctx.fillStyle = '#e8e2d2';
          rr(ctx, -40, -4, 80, 40, 6);
          ctx.fill();
          ctx.fillStyle = '#c9352b';
          ctx.fillRect(-40, 12, 80, 8);
          ctx.fillStyle = '#ffe07d';
          rr(ctx, -34, -30, 68, 38, 8);
          ctx.fill();
          ctx.fillStyle = '#fff0b3';
          rr(ctx, -34, -30, 68, 12, 6);
          ctx.fill();
          ctx.fillStyle = 'rgba(255,255,255,0.7)';
          rr(ctx, -26, -26, 22, 5, 2);
          ctx.fill();
          ctx.restore();
        }
        function drawKnife(x, y, s, rot) {
          ctx.save();
          ctx.translate(x, y);
          ctx.rotate(rot || 0);
          ctx.scale(s, s);
          ctx.fillStyle = '#3a2618';
          rr(ctx, -9, 14, 18, 52, 7);
          ctx.fill();
          ctx.fillStyle = '#c9ccd2';
          circle(ctx, 0, 30, 2.5);
          ctx.fill();
          circle(ctx, 0, 48, 2.5);
          ctx.fill();
          var g = ctx.createLinearGradient(-16, 0, 16, 0);
          g.addColorStop(0, '#dfe3e8');
          g.addColorStop(0.6, '#ffffff');
          g.addColorStop(1, '#9aa3ad');
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.moveTo(-14, 14);
          ctx.lineTo(14, 14);
          ctx.lineTo(14, -60);
          ctx.quadraticCurveTo(0, -78, -14, -70);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = 'rgba(90,100,110,0.5)';
          ctx.lineWidth = 1.5;
          ctx.stroke();
          ctx.restore();
        }
        function drawTopTool(id, x, y, s, rot) {
          var d = TOPS[id];
          ctx.save();
          ctx.translate(x, y);
          ctx.rotate(rot || 0);
          ctx.scale(s, s);
          if (d.kind === 'grate') {
            ctx.fillStyle = '#ffd84a';
            rr(ctx, -18, -54, 36, 30, 5);
            ctx.fill();
            ctx.fillStyle = '#f0b92a';
            circle(ctx, -6, -44, 4);
            ctx.fill();
            circle(ctx, 8, -36, 3);
            ctx.fill();
            var g = ctx.createLinearGradient(-30, 0, 30, 0);
            g.addColorStop(0, '#9aa3ad');
            g.addColorStop(0.5, '#f3f5f7');
            g.addColorStop(1, '#8a939e');
            ctx.fillStyle = g;
            ctx.beginPath();
            ctx.moveTo(-26, -24);
            ctx.lineTo(26, -24);
            ctx.lineTo(32, 40);
            ctx.lineTo(-32, 40);
            ctx.closePath();
            ctx.fill();
            ctx.fillStyle = '#5f6770';
            for (var i = 0; i < 5; i++)
              for (var j = 0; j < 3; j++) {
                rr(ctx, -20 + j * 15, -14 + i * 11, 9, 4, 2);
                ctx.fill();
              }
            ctx.fillStyle = '#3d4450';
            rr(ctx, -12, -34, 24, 10, 4);
            ctx.fill();
          } else if (d.kind === 'drizzle') {
            ctx.fillStyle = d.col;
            rr(ctx, -22, -24, 44, 64, 14);
            ctx.fill();
            ctx.strokeStyle = d.edge;
            ctx.lineWidth = 3;
            rr(ctx, -22, -24, 44, 64, 14);
            ctx.stroke();
            ctx.fillStyle = id === 'susu' ? '#1e4fa3' : '#fff';
            rr(ctx, -22, 0, 44, 18, 2);
            ctx.fill();
            ctx.fillStyle = id === 'susu' ? '#fff' : id === 'stroberi' ? '#e0324e' : d.edge;
            ctx.font = font(12, 800);
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(
              {
                susu: 'SKM',
                stroberi: 'JAM',
                karamel: 'CRM',
                sirup: 'CHOC',
                tl_egg: 'EGG',
                bm_sauce: 'HOT',
              }[id] || 'JAM',
              0,
              10
            );
            ctx.fillStyle = '#e9e2d6';
            ctx.beginPath();
            ctx.moveTo(-12, -24);
            ctx.lineTo(12, -24);
            ctx.lineTo(4, -52);
            ctx.lineTo(-4, -52);
            ctx.closePath();
            ctx.fill();
            ctx.fillStyle = 'rgba(255,255,255,0.5)';
            ctx.fillRect(-15, -16, 5, 44);
          } else {
            ctx.fillStyle = 'rgba(225,240,255,0.5)';
            rr(ctx, -24, -24, 48, 64, 12);
            ctx.fill();
            var rng = seeded(id.length * 97 + 3);
            for (var k = 0; k < 34; k++) {
              ctx.fillStyle = d.cols[k % d.cols.length];
              var px = -18 + rng() * 36,
                py = -6 + rng() * 40;
              drawGrainShape(ctx, d.shape, px, py, rng() * 3, 0.9, d.cols[k % d.cols.length]);
            }
            ctx.fillStyle = 'rgba(255,255,255,0.55)';
            ctx.fillRect(-17, -18, 5, 50);
            ctx.fillStyle = '#d8392b';
            rr(ctx, -27, -42, 54, 20, 7);
            ctx.fill();
            ctx.fillStyle = '#9e2219';
            for (var h = -2; h <= 2; h++) {
              circle(ctx, h * 8, -37, 2.2);
              ctx.fill();
            }
          }
          ctx.restore();
        }
        function drawGrainShape(c, shape, x, y, a, s, col) {
          c.fillStyle = col;
          if (shape === 'rod') {
            c.save();
            c.translate(x, y);
            c.rotate(a);
            c.fillRect(-4 * s, -1.3 * s, 8 * s, 2.6 * s);
            c.restore();
          } else if (shape === 'shred') {
            c.save();
            c.translate(x, y);
            c.rotate(a);
            c.fillRect(-7 * s, -1.6 * s, 14 * s, 3.2 * s);
            c.fillStyle = 'rgba(255,255,255,0.35)';
            c.fillRect(-6 * s, -1.6 * s, 12 * s, 1 * s);
            c.restore();
          } else if (shape === 'chunk') {
            c.beginPath();
            c.ellipse(x, y, 4.2 * s, 3.2 * s, a, 0, Math.PI * 2);
            c.fill();
            c.fillStyle = 'rgba(255,255,255,0.3)';
            circle(c, x - 1, y - 1, 1.2 * s);
            c.fill();
          } else if (shape === 'crumb') {
            c.beginPath();
            c.moveTo(x - 4 * s, y - 2 * s);
            c.lineTo(x + 3 * s, y - 4 * s);
            c.lineTo(x + 4 * s, y + 3 * s);
            c.lineTo(x - 2 * s, y + 4 * s);
            c.closePath();
            c.fill();
          } else if (shape === 'slice') {
            circle(c, x, y, 11 * s);
            c.fill();
            c.fillStyle = '#efd37a';
            circle(c, x, y, 6.5 * s);
            c.fill();
            c.fillStyle = '#8a6a2a';
            for (var i = 0; i < 3; i++) {
              circle(
                c,
                x + Math.cos(i * 2.1 + a) * 3 * s,
                y + Math.sin(i * 2.1 + a) * 3 * s,
                0.9 * s
              );
              c.fill();
            }
          } else if (shape === 'chip') {
            c.save();
            c.translate(x, y);
            c.rotate(a);
            c.beginPath();
            c.moveTo(-3.6 * s, 3 * s);
            c.lineTo(3.6 * s, 3 * s);
            c.lineTo(0, -4 * s);
            c.closePath();
            c.fill();
            c.fillStyle = 'rgba(255,255,255,0.25)';
            c.fillRect(-1 * s, -1 * s, 1.6 * s, 1.6 * s);
            c.restore();
          } else if (shape === 'puff') {
            c.save();
            c.translate(x, y);
            c.rotate(a);
            rr(c, -3.6 * s, -3.6 * s, 7.2 * s, 7.2 * s, 2.4 * s);
            c.fill();
            c.fillStyle = 'rgba(255,170,200,0.35)';
            c.fillRect(-3 * s, 0.8 * s, 6 * s, 1.4 * s);
            c.restore();
          } else if (shape === 'berry') {
            circle(c, x, y, 3.9 * s);
            c.fill();
            c.fillStyle = '#141c4a';
            circle(c, x, y - 1.6 * s, 1.1 * s);
            c.fill();
            c.fillStyle = 'rgba(255,255,255,0.35)';
            circle(c, x - 1.3 * s, y + 0.6 * s, 0.9 * s);
            c.fill();
          } else if (shape === 'flake') {
            c.save();
            c.translate(x, y);
            c.rotate(a);
            c.beginPath();
            c.ellipse(0, 0, 6 * s, 3 * s, 0, 0, Math.PI * 2);
            c.fill();
            c.fillStyle = 'rgba(160,110,60,0.35)';
            c.fillRect(-5 * s, -0.5 * s, 10 * s, 1 * s);
            c.restore();
          } else {
            circle(c, x, y, 2 * s);
            c.fill();
          }
        }
        function drawBox(x, y, s, lid, tilt) {
          ctx.save();
          ctx.translate(x, y);
          ctx.rotate(tilt || 0);
          ctx.scale(s, s);
          ctx.fillStyle = 'rgba(0,0,0,0.25)';
          rr(ctx, -150, -78, 310, 170, 16);
          ctx.fill();
          ctx.fillStyle = '#d8a86a';
          rr(ctx, -150, -90, 300, 170, 14);
          ctx.fill();
          ctx.fillStyle = '#c28f52';
          rr(ctx, -140, -80, 280, 150, 10);
          ctx.fill();
          if (lid < 1) {
            // lid opening flap drawn above
            var h = 170 * (1 - lid);
            ctx.fillStyle = '#e6b97c';
            rr(ctx, -150, -90 - h, 300, h, 14);
            ctx.fill();
          }
          if (lid > 0) {
            ctx.globalAlpha = clamp(lid * 1.5, 0, 1);
            ctx.fillStyle = '#e8bd82';
            rr(ctx, -150, -90, 300, 170, 14);
            ctx.fill();
            ctx.fillStyle = '#d8392b';
            rr(ctx, -150, -20, 300, 26, 4);
            ctx.fill();
            ctx.font = font(30, 800);
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillStyle = '#9e2219';
            ctx.fillText('MARTABAK', 0, -52);
            ctx.font = font(22, 800);
            ctx.fillText('MASTER', 0, 38);
            ctx.fillStyle = '#fff';
            ctx.font = font(18, 800);
            ctx.fillText('★ ★ ★', 0, -7);
            ctx.globalAlpha = 1;
          }
          ctx.restore();
        }

        // ---------- CUSTOMER ----------
        var SKINS = ['#f7d7b5', '#eab98e', '#c98b5e', '#8d5a3b', '#f1c7a1', '#d9a577'];
        var HAIRS = ['#2a1b12', '#4a2f1d', '#141014', '#7b4a22', '#c98a2e', '#5b2f6e'];
        var SHIRTS = [
          '#3b82f6',
          '#ef4444',
          '#10b981',
          '#f59e0b',
          '#8b5cf6',
          '#ec4899',
          '#14b8a6',
          '#f97316',
        ];
        function drawCustomer(c, t) {
          if (!c) return;
          var x = c.x,
            bob = Math.sin(t * 2.2 + c.seed) * 3,
            y = c.y || 452;
          var happy = c.mood === 'happy',
            wow = c.mood === 'wow';
          var jump = happy
            ? Math.abs(Math.sin(c.moodT * 9)) * 16 * Math.max(0, 1 - c.moodT / 1.6)
            : 0;
          var walk = c.walking ? Math.abs(Math.sin(t * 12)) * 8 : 0;
          ctx.save();
          ctx.translate(x, y - bob * 0.3 - jump - walk);
          // body
          ctx.fillStyle = shade(c.shirt, -0.25);
          rr(ctx, -78, -120, 156, 140, 50);
          ctx.fill();
          ctx.fillStyle = c.shirt;
          rr(ctx, -74, -124, 148, 136, 48);
          ctx.fill();
          ctx.fillStyle = 'rgba(255,255,255,0.18)';
          rr(ctx, -60, -116, 40, 90, 20);
          ctx.fill();
          // arms
          var reach = c.reach || 0;
          ctx.strokeStyle = c.shirt;
          ctx.lineWidth = 30;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(-58, -92);
          ctx.lineTo(-86 - reach * 20, -40 - reach * 40);
          ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(58, -92);
          ctx.lineTo(
            86 + reach * 10 - (c.wave ? 0 : 0),
            -40 - reach * 40 - (c.wave ? 60 + Math.sin(t * 14) * 14 : 0)
          );
          ctx.stroke();
          ctx.fillStyle = c.skin;
          circle(ctx, -86 - reach * 20, -40 - reach * 40, 15);
          ctx.fill();
          circle(
            ctx,
            86 + reach * 10,
            -40 - reach * 40 - (c.wave ? 60 + Math.sin(t * 14) * 14 : 0),
            15
          );
          ctx.fill();
          // neck + head
          ctx.fillStyle = shade(c.skin, -0.12);
          rr(ctx, -16, -144, 32, 30, 10);
          ctx.fill();
          var hy = -196;
          if (c.hairStyle === 4) {
            // hijab
            ctx.fillStyle = c.hair2;
            circle(ctx, 0, hy + 4, 70);
            ctx.fill();
            rr(ctx, -62, hy + 10, 124, 90, 30);
            ctx.fill();
          } else if (c.hairStyle === 2) {
            ctx.fillStyle = c.hair;
            rr(ctx, -66, hy - 30, 132, 118, 50);
            ctx.fill();
          }
          ctx.fillStyle = c.skin;
          circle(ctx, 0, hy, 56);
          ctx.fill();
          if (c.hairStyle !== 4) {
            ctx.fillStyle = c.skin;
            circle(ctx, -54, hy + 4, 11);
            ctx.fill();
            circle(ctx, 54, hy + 4, 11);
            ctx.fill();
          }
          // hair
          ctx.fillStyle = c.hair;
          if (c.hairStyle === 0) {
            ctx.beginPath();
            ctx.arc(0, hy - 6, 58, Math.PI * 1.02, Math.PI * 1.98);
            ctx.quadraticCurveTo(20, hy - 30, -58, hy - 4);
            ctx.fill();
          } else if (c.hairStyle === 1) {
            ctx.beginPath();
            ctx.arc(0, hy - 6, 58, Math.PI, 0);
            ctx.quadraticCurveTo(0, hy - 20, -58, hy - 6);
            ctx.fill();
            circle(ctx, 0, hy - 66, 24);
            ctx.fill();
          } else if (c.hairStyle === 2) {
            ctx.beginPath();
            ctx.arc(0, hy - 6, 60, Math.PI, 0);
            ctx.quadraticCurveTo(-10, hy - 34, -60, hy - 2);
            ctx.fill();
          } else if (c.hairStyle === 3) {
            ctx.beginPath();
            for (var i = 0; i <= 8; i++) {
              var a = Math.PI + (i * Math.PI) / 8;
              var rr2 = i % 2 ? 60 : 76;
              ctx.lineTo(Math.cos(a) * rr2, hy - 6 + Math.sin(a) * rr2);
            }
            ctx.closePath();
            ctx.fill();
          } else {
            ctx.fillStyle = shade(c.hair2, 0.15);
            ctx.beginPath();
            ctx.arc(0, hy - 4, 58, Math.PI * 1.05, Math.PI * 1.95);
            ctx.lineTo(40, hy - 22);
            ctx.quadraticCurveTo(0, hy - 34, -40, hy - 22);
            ctx.fill();
          }
          // face
          var blink = c.blinkT < 0.12;
          ctx.fillStyle = '#2b1a12';
          var ey = hy + 2;
          if (happy) {
            ctx.strokeStyle = '#2b1a12';
            ctx.lineWidth = 5;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.arc(-20, ey + 4, 9, Math.PI * 1.15, Math.PI * 1.85);
            ctx.stroke();
            ctx.beginPath();
            ctx.arc(20, ey + 4, 9, Math.PI * 1.15, Math.PI * 1.85);
            ctx.stroke();
          } else if (blink) {
            ctx.fillRect(-28, ey, 16, 4);
            ctx.fillRect(12, ey, 16, 4);
          } else {
            var lookX = (clamp((c.lookX || 360) - x, -200, 200) / 200) * 3,
              lookY = (clamp((c.lookY || 700) - 250, -300, 500) / 500) * 3;
            var er = wow ? 9 : 7;
            ctx.beginPath();
            ctx.ellipse(-20 + lookX, ey + lookY, er, er * 1.15, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.beginPath();
            ctx.ellipse(20 + lookX, ey + lookY, er, er * 1.15, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#fff';
            circle(ctx, -18 + lookX, ey - 3 + lookY, 2.5);
            ctx.fill();
            circle(ctx, 22 + lookX, ey - 3 + lookY, 2.5);
            ctx.fill();
          }
          ctx.fillStyle = 'rgba(255,110,110,0.35)';
          circle(ctx, -34, ey + 20, 10);
          ctx.fill();
          circle(ctx, 34, ey + 20, 10);
          ctx.fill();
          ctx.fillStyle = '#7a2a1c';
          if (wow) {
            ctx.beginPath();
            ctx.ellipse(0, ey + 30, 9, 12, 0, 0, Math.PI * 2);
            ctx.fill();
          } else if (happy) {
            ctx.beginPath();
            ctx.arc(0, ey + 22, 18, 0.1, Math.PI - 0.1);
            ctx.closePath();
            ctx.fill();
            ctx.fillStyle = '#e46a6a';
            ctx.beginPath();
            ctx.arc(0, ey + 32, 8, 0, Math.PI);
            ctx.fill();
          } else {
            ctx.strokeStyle = '#7a2a1c';
            ctx.lineWidth = 4.5;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.arc(0, ey + 20, 11, 0.35, Math.PI - 0.35);
            ctx.stroke();
          }
          if (c.vip) {
            // beret + shades
            ctx.fillStyle = '#1b1b24';
            ctx.beginPath();
            ctx.ellipse(-6, hy - 50, 60, 20, -0.15, 0, 6.283);
            ctx.fill();
            circle(ctx, -6, hy - 70, 6);
            ctx.fill();
            ctx.fillStyle = 'rgba(20,20,30,0.92)';
            rr(ctx, -40, ey - 10, 34, 20, 8);
            ctx.fill();
            rr(ctx, 6, ey - 10, 34, 20, 8);
            ctx.fill();
            ctx.fillRect(-8, ey - 4, 16, 4);
          }
          if (c.celeb) {
            // star-shaped pink shades + paparazzi flashes
            for (var fl = 0; fl < 3; fl++) {
              var ph = (TM * 0.9 + fl * 0.37) % 1;
              if (ph < 0.07) {
                var fx = [-120, 110, -80][fl],
                  fy = hy + [-30, 10, 70][fl],
                  fa = 1 - ph / 0.07;
                ctx.fillStyle = 'rgba(255,255,255,' + 0.85 * fa + ')';
                starPath(fx, fy, 26);
                ctx.fill();
                ctx.fillStyle = 'rgba(255,255,255,' + 0.25 * fa + ')';
                circle(ctx, fx, fy, 50);
                ctx.fill();
              }
            }
            ctx.fillStyle = '#ff4fa3';
            starPath(-23, ey, 19);
            ctx.fill();
            starPath(23, ey, 19);
            ctx.fill();
            ctx.fillStyle = 'rgba(40,10,40,0.85)';
            starPath(-23, ey, 11);
            ctx.fill();
            starPath(23, ey, 11);
            ctx.fill();
            ctx.fillStyle = '#ff4fa3';
            ctx.fillRect(-8, ey - 3, 16, 4);
          }
          if (c.dch) {
            // floating trophy badge
            var by2 = hy - 60 + Math.sin(TM * 3) * 5,
              bxx = Math.min(116, W - 16 - 44 - (c.x || 0));
            ctx.fillStyle = 'rgba(255,220,90,0.35)';
            circle(ctx, bxx, by2, 34);
            ctx.fill();
            ctx.fillStyle = '#ffcf33';
            circle(ctx, bxx, by2, 25);
            ctx.fill();
            ctx.strokeStyle = '#b07a10';
            ctx.lineWidth = 3;
            circle(ctx, bxx, by2, 25);
            ctx.stroke();
            txt('🏆', bxx, by2 + 1, 26, '#fff');
            // text label under the badge (every icon has words)
            ctx.fillStyle = 'rgba(20,10,40,0.78)';
            rr(ctx, bxx - 44, by2 + 32, 88, 24, 12);
            ctx.fill();
            txt(T('chal_lbl'), bxx, by2 + 44, 15, '#ffe07a', { max: 80 });
          }
          if (c.gold) {
            // crown
            ctx.fillStyle = '#ffcf33';
            ctx.beginPath();
            ctx.moveTo(-34, hy - 50);
            ctx.lineTo(-34, hy - 84);
            ctx.lineTo(-17, hy - 66);
            ctx.lineTo(0, hy - 92);
            ctx.lineTo(17, hy - 66);
            ctx.lineTo(34, hy - 84);
            ctx.lineTo(34, hy - 50);
            ctx.closePath();
            ctx.fill();
            ctx.fillStyle = '#ff4d6d';
            circle(ctx, 0, hy - 62, 5);
            ctx.fill();
            for (var sp = 0; sp < 4; sp++) {
              var sa = TM * 2 + sp * 1.57;
              ctx.fillStyle = 'rgba(255,240,150,' + (0.5 + 0.5 * Math.sin(TM * 6 + sp)) + ')';
              starPath(Math.cos(sa) * 90, hy + Math.sin(sa) * 70, 7);
              ctx.fill();
            }
          }
          if (happy && c.moodT < 2.5) {
            // hearts
            for (var hI = 0; hI < 3; hI++) {
              var ht = (c.moodT * 0.9 + hI * 0.33) % 1;
              drawHeart(-40 + hI * 40, hy - 70 - ht * 60, 12 + hI * 2, 1 - ht);
            }
          }
          ctx.restore();
        }
        function drawHeart(x, y, s, a) {
          ctx.save();
          ctx.globalAlpha = clamp(a, 0, 1);
          ctx.fillStyle = '#ff4d6d';
          ctx.translate(x, y);
          ctx.scale(s / 10, s / 10);
          ctx.beginPath();
          ctx.moveTo(0, 4);
          ctx.bezierCurveTo(-10, -4, -6, -12, 0, -6);
          ctx.bezierCurveTo(6, -12, 10, -4, 0, 4);
          ctx.fill();
          ctx.restore();
        }
        function drawCoin(x, y, s) {
          ctx.fillStyle = '#c98a14';
          circle(ctx, x, y + 2 * s, 14 * s);
          ctx.fill();
          ctx.fillStyle = '#ffcc33';
          circle(ctx, x, y, 14 * s);
          ctx.fill();
          ctx.fillStyle = '#ffe58a';
          circle(ctx, x - 3 * s, y - 3 * s, 7 * s);
          ctx.fill();
          ctx.fillStyle = '#c98a14';
          ctx.font = font(15 * s, 800);
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('M', x, y + 1);
        }
        function drawHand(x, y, press, a) {
          ctx.save();
          ctx.globalAlpha = a === undefined ? 1 : a;
          ctx.translate(x, y);
          var s = press ? 0.9 : 1;
          ctx.scale(s, s);
          if (press) {
            ctx.strokeStyle = 'rgba(255,255,255,0.8)';
            ctx.lineWidth = 4;
            circle(ctx, 0, 0, 26);
            ctx.stroke();
          }
          ctx.translate(8, 10);
          ctx.fillStyle = 'rgba(0,0,0,0.25)';
          rr(ctx, -8, 6, 44, 60, 18);
          ctx.fill();
          ctx.fillStyle = '#fff';
          ctx.strokeStyle = '#3b1d0e';
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.moveTo(-9, 0);
          ctx.lineTo(-9, -34);
          ctx.arc(0, -34, 9, Math.PI, 0);
          ctx.lineTo(9, 4);
          ctx.lineTo(30, 6);
          ctx.quadraticCurveTo(40, 8, 38, 24);
          ctx.lineTo(34, 50);
          ctx.quadraticCurveTo(30, 62, 14, 62);
          ctx.lineTo(-2, 62);
          ctx.quadraticCurveTo(-18, 60, -22, 40);
          ctx.lineTo(-26, 18);
          ctx.quadraticCurveTo(-26, 8, -16, 10);
          ctx.lineTo(-9, 18);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        }

        // ---------- CAKE LAYERS ----------
        var L = Math.ceil(2 * R * CQ);
        var holesCv = mkCanvas(L, L),
          butterCv = mkCanvas(L, L),
          topCv = mkCanvas(L, L),
          crustCv = mkCanvas(L, L);
        function lctx(cv) {
          var c = cv.getContext('2d');
          c.setTransform(CQ, 0, 0, CQ, R * CQ, R * CQ);
          return c;
        }
        var HC = lctx(holesCv),
          BC = lctx(butterCv),
          TC = lctx(topCv),
          KC = lctx(crustCv);
        [HC, BC, TC].forEach(function (c) {
          c.beginPath();
          c.arc(0, 0, R - 1, 0, Math.PI * 2);
          c.clip();
        });
        function clearLayer(c) {
          c.save();
          c.setTransform(1, 0, 0, 1, 0, 0);
          c.clearRect(0, 0, L, L);
          c.restore();
        }
        var stamp = mkCanvas(80 * CQ, 80 * CQ);
        (function () {
          var c = stamp.getContext('2d');
          c.scale(CQ, CQ);
          var g = c.createRadialGradient(40, 40, 0, 40, 40, 40);
          g.addColorStop(0, 'rgba(255,236,140,0.38)');
          g.addColorStop(0.6, 'rgba(255,225,120,0.2)');
          g.addColorStop(1, 'rgba(255,225,120,0)');
          c.fillStyle = g;
          circle(c, 40, 40, 40);
          c.fill();
        })();
        var shadeCv = mkCanvas(L, L);
        (function () {
          var c = lctx(shadeCv);
          var g = c.createRadialGradient(-60, -70, 20, 0, 0, R);
          g.addColorStop(0, 'rgba(255,255,255,0.22)');
          g.addColorStop(0.7, 'rgba(0,0,0,0)');
          g.addColorStop(1, 'rgba(90,40,0,0.35)');
          c.fillStyle = g;
          circle(c, 0, 0, R);
          c.fill();
        })();
        var burnCv = mkCanvas(L, L);
        (function () {
          var c = lctx(burnCv);
          var g = c.createRadialGradient(0, 0, R * 0.55, 0, 0, R);
          g.addColorStop(0, 'rgba(60,25,5,0)');
          g.addColorStop(1, 'rgba(60,25,5,0.85)');
          c.fillStyle = g;
          circle(c, 0, 0, R);
          c.fill();
        })();

        // coverage grid
        var G = 26,
          CS = (2 * R) / G,
          insideFlag = new Uint8Array(G * G),
          INSIDE = 0;
        for (var gj = 0; gj < G; gj++)
          for (var gi = 0; gi < G; gi++) {
            var gx = -R + (gi + 0.5) * CS,
              gy = -R + (gj + 0.5) * CS;
            if (gx * gx + gy * gy <= R * 0.95 * (R * 0.95)) {
              insideFlag[gi + gj * G] = 1;
              INSIDE++;
            }
          }
        function mark(set, lx, ly, rad, fresh) {
          var i0 = Math.max(0, Math.floor((lx - rad + R) / CS)),
            i1 = Math.min(G - 1, Math.floor((lx + rad + R) / CS));
          var j0 = Math.max(0, Math.floor((ly - rad + R) / CS)),
            j1 = Math.min(G - 1, Math.floor((ly + rad + R) / CS));
          for (var j = j0; j <= j1; j++)
            for (var i = i0; i <= i1; i++) {
              var idx = i + j * G;
              if (!insideFlag[idx]) continue;
              var cx = -R + (i + 0.5) * CS,
                cy = -R + (j + 0.5) * CS;
              if ((cx - lx) * (cx - lx) + (cy - ly) * (cy - ly) <= rad * rad) {
                if (fresh && !set.has(idx)) fresh.push(idx);
                set.add(idx);
              }
            }
        }

        // ---------- STATE ----------
        var scene = 'boot',
          overlay = null,
          step = null,
          stepT = 0,
          idle = 0,
          nightIdle = 0,
          TM = 0;
        var M = null,
          cust = null,
          brief = null,
          bubbleT = 0;
        var night = { idx: 0, count: 3 };
        var shelf = [],
          grabbed = null,
          parts = [],
          floaters = [],
          RES = null,
          toast = null;
        var lbData = null,
          lbState = 'idle',
          lbRank = null,
          dispCoins = 0,
          sliceCv = null,
          demoSlice = null;
        var P = { x: 360, y: 700, down: false, sx: 0, sy: 0, lx: 0, ly: 0, speed: 0, id: null };
        var TRACK = ['pour', 'bubble', 'lift', 'butter', 'topping', 'fold', 'cut', 'serve'];
        var STEP_TRACK = {
          batter: 0,
          bm_slice: 0,
          pp_crack: 0,
          pp_fill: 2,
          pp_pour: 4,
          pour: 0,
          bubble: 1,
          cook: 1,
          lift: 2,
          butter: 3,
          topping: 4,
          rotate: 5,
          cut: 6,
          reveal: 6,
          box: 7,
          serve: 7,
          eat: 7,
        };

        var fadeA = 0,
          toastQ = [];
        function showToast(o) {
          if (toast && toast.big) toastQ.push(o);
          else toast = o;
        }
        var titleT = 0,
          camIn = 1,
          bootFade = 0;
        function goScene(sn, soft) {
          scene = sn;
          if (soft) return;
          fadeA = 1;
        }
        function ownedTops(d) {
          d = d || curDish();
          var list =
            d === 'telur'
              ? TELUR_ORDER
              : d === 'banh'
                ? BANH_ORDER
                : d === 'puri'
                  ? PURI_ORDER
                  : TOP_ORDER;
          return list.filter(owns);
        }
        function ownedBatters() {
          return BAT_ORDER.filter(owns);
        }
        var EVENTS = ['rush', 'cheese', 'critic', 'rain', 'fest'];
        var EV_ICON = { rush: '⚡', cheese: '🧀', critic: '🎩', rain: '🌧', fest: '🏮' };
        var EV_MUL = { rush: 1.2, cheese: 1.2, critic: 1, rain: 1.15, fest: 1.25 };
        function eventFor(n) {
          if (n < 2 || n % 4 === 1) return null;
          return EVENTS[(n * 3 + 1) % EVENTS.length];
        }
        function customersFor(n) {
          return customersPerNight(cfg('customersFirstNight'), n, eventFor(n) === 'rush');
        }
        function chefLevel(t) {
          return chefLevelForTotal(t);
        }
        function upgPrice() {
          return upgradePrice(S.upg);
        }
        function starPrice() {
          return starUpgradePrice(S.stars);
        }
        function pourZone() {
          var st = brief && brief.style;
          return st === 'thick' ? [0.94, 1.08] : st === 'crispy' ? [0.62, 0.76] : [0.78, 0.94];
        }
        function sugarZone() {
          var a = clamp(cfg('sweetStart'), 0.05, 1.12),
            b = clamp(cfg('sweetEnd'), 0.1, 1.28);
          if (brief && brief.style === 'crispy') {
            a += 0.14;
            b += 0.16;
          }
          a = clamp(a, 0.05, 1.18);
          b = Math.max(a + 0.05, Math.min(1.28, b));
          return [a, b];
        }

        function floater(text, x, y, col, size) {
          floaters.push({ text: text, x: x, y: y, t: 0, col: col || '#fff', size: size || 40 });
        }
        function part(o) {
          if (parts.length > 260) parts.shift();
          o.t = 0;
          parts.push(o);
          return o;
        }
        function burst(x, y, n, cols, spd, size) {
          for (var i = 0; i < n; i++) {
            var a = rnd(0, Math.PI * 2),
              v = rnd(spd * 0.4, spd);
            part({
              type: 'spark',
              x: x,
              y: y,
              vx: Math.cos(a) * v,
              vy: Math.sin(a) * v - spd * 0.3,
              g: 600,
              life: rnd(0.5, 1),
              size: rnd(size * 0.5, size),
              col: pick(cols),
            });
          }
        }

        // ---------- BRIEF / CUSTOMER ----------
        function shuffle(a) {
          a = a.slice();
          for (var i = a.length - 1; i > 0; i--) {
            var j = Math.floor(Math.random() * (i + 1));
            var t = a[i];
            a[i] = a[j];
            a[j] = t;
          }
          return a;
        }
        var sitLast = 'none';
        function needFor(t) {
          return brief && brief.extra === t ? 88 : TOP_NEED;
        }
        var FORCE = null,
          lastDish = 'manis',
          newDishNext = null;

        // ---------- DAILY CHALLENGE + CELEBRITY GUESTS ----------
        // Daily challenge: one seeded signature order per calendar day, served by the first guest
        // of each night until it is cleared with a score of DCH_GOAL+. Streak of cleared days
        // raises the reward. Celebrity: rare guest (night 3+) with a lavish signature order, tips x2.5.
        var DCH_GOAL = 85;
        function dchNextStreak() {
          var t = dayKey();
          if (S.dch.last === t) return S.dch.streak;
          return S.dch.last && dayNum(t) - dayNum(S.dch.last) === 1 ? S.dch.streak + 1 : 1;
        }
        function dchReward() {
          return 250 + 50 * Math.min(6, dchNextStreak() - 1);
        }
        function ensureDch() {
          var t = dayKey();
          if (S.dch.d === t && S.dch.r) return S.dch;
          var tops = TOP_ORDER.filter(owns);
          if (tops.length < 2) return null;
          var rng = seeded(dayNum(t) * 104729 + 77);
          for (var i = tops.length - 1; i > 0; i--) {
            var j = Math.floor(rng() * (i + 1)),
              tmp = tops[i];
            tops[i] = tops[j];
            tops[j] = tmp;
          }
          var bats = ownedBatters();
          S.dch.d = t;
          S.dch.done = false;
          S.dch.r = {
            tops: tops.slice(0, tops.length >= 4 ? 3 : 2),
            pieces: rng() < 0.5 ? 6 : 8,
            style: ['normal', 'thick', 'crispy'][Math.floor(rng() * 3)],
            batter:
              bats.length > 1 && rng() < 0.6 ? bats[1 + Math.floor(rng() * (bats.length - 1))] : null,
          };
          save();
          return S.dch;
        }
        function dchOpen() {
          return PLAY && S.tut && S.night >= 2 && !(S.dch.d === dayKey() && S.dch.done);
        }
        // ---------- REGULARS (recurring guests with a 3-chapter story) ----------
        // From night 2 one regular visits per night (not the first guest). Serving them 70+
        // advances their story one chapter (+1 heart) and pays a friendship bonus.
        var REG = {
          budi: { name: 'Pak Budi', fav: ['meses', 'keju'], style: 'normal', skin: 2, hair: 0, hs: 0, shirt: '#2f6fb0' },
          sari: { name: 'Sari', fav: ['susu', 'kacang'], style: 'thick', skin: 1, hair: 5, hs: 1, shirt: '#e85d9a' },
          oma: { name: 'Oma Lina', fav: ['keju', 'susu'], style: 'crispy', skin: 4, hair: -1, hs: 2, shirt: '#7b61ff' },
        };
        var REG_IDS = ['budi', 'sari', 'oma'];
        var REG_PAY = [0, 60, 120, 300];
        function regState(id) {
          if (!S.reg[id]) S.reg[id] = { c: 0, l: 0 };
          return S.reg[id];
        }
        function pickRegular() {
          return chooseRegularId(S.reg, REG_IDS, 3);
        }
        function regHearts(id) {
          var c = regState(id).c,
            h = '';
          for (var i = 0; i < 3; i++) h += i < c ? '❤' : '♡';
          return h;
        }
        function regBrief(id) {
          var r = REG[id],
            tops = r.fav.filter(owns),
            more = shuffle(ownedTops('manis')).filter(function (t) {
              return tops.indexOf(t) < 0;
            });
          while (tops.length < 2 && more.length) tops.push(more.shift());
          return {
            tops: tops,
            kind: 'normal',
            pieces: 6,
            batter: null,
            style: r.style,
            dish: 'manis',
            reg: id,
          };
        }
        function recCookable(r) {
          return r.tops.every(owns) && owns(r.batter);
        }
        function recLearned(id) {
          return S.rec.indexOf(id) >= 0;
        }
        // first unlearned recipe the player can cook; once all cookable ones are learned, a learned one now and then
        function pickRecipe() {
          var open = RECIPES.filter(function (r) {
            return recCookable(r) && !recLearned(r.id);
          });
          if (open.length) return open[0];
          var known = RECIPES.filter(function (r) {
            return recLearned(r.id) && recCookable(r);
          });
          return known.length && Math.random() < 0.35 ? pick(known) : null;
        }
        function makeBrief() {
          if (FORCE) {
            var fb = FORCE;
            FORCE = null;
            return fb;
          }
          if (dchOpen() && !night.dchSeen && ensureDch()) {
            night.dchSeen = true;
            var dr = S.dch.r;
            lastDish = 'manis';
            return {
              tops: dr.tops.filter(owns),
              kind: 'normal',
              pieces: dr.pieces,
              batter: dr.batter && owns(dr.batter) ? dr.batter : null,
              style: dr.style,
              dish: 'manis',
              dch: true,
            };
          }
          if (PLAY && S.tut && S.night >= 2 && night.idx >= 1 && !night.regSeen) {
            night.regSeen = true;
            lastDish = 'manis';
            return regBrief(pickRegular());
          }
          if (PLAY && S.tut && night.idx >= 1 && !night.recSeen) {
            night.recSeen = true;
            var rec = pickRecipe();
            if (rec) {
              lastDish = 'manis';
              return {
                tops: rec.tops.slice(),
                kind: 'normal',
                pieces: 6,
                batter: rec.batter === 'original' ? null : rec.batter,
                style: 'normal',
                dish: 'manis',
                recipe: rec.id,
              };
            }
          }
          var ds = ownedDishes(),
            dish = 'manis';
          if (S.tut && ds.length > 1) {
            if (newDishNext && ds.indexOf(newDishNext) >= 0) {
              dish = newDishNext;
              newDishNext = null;
            } else {
              var pool2 = ds.filter(function (x) {
                return x !== lastDish;
              });
              dish = pick(Math.random() < 0.3 ? ds : pool2);
            }
          }
          lastDish = dish;
          var tops = ownedTops(dish),
            b = { tops: [], kind: 'normal', pieces: 4, batter: null, style: 'normal', dish: dish };
          if (!S.tut) {
            b.tops = ['meses', 'keju'];
            return b;
          }
          if (dish !== 'manis') {
            var kk = Math.min(tops.length, S.night >= 3 ? 3 : 2);
            b.tops = shuffle(tops).slice(0, kk);
            b.pieces = dish === 'telur' ? pick([4, 6, 6, 8]) : 2;
            if (Math.random() < 0.06) b.gold = true;
            return b;
          }
          var n = S.night,
            i = night.idx;
          if (n >= 2 && i === night.count - 1 && tops.length >= 3) {
            b.kind = 'special';
            b.tops = shuffle(tops).slice(0, Math.min(4, tops.length));
          } else if (n >= 2 && (i + 1) % 3 === 0) {
            b.kind = 'surprise';
          } else {
            var k = n <= 1 ? 1 + (Math.random() < 0.5 ? 1 : 0) : 2 + (Math.random() < 0.35 ? 1 : 0);
            k = Math.min(k, tops.length);
            var fresh = tops.filter(function (t) {
              return TOPS[t].price > 0 && S.seen.indexOf(t) < 0;
            });
            var pool = shuffle(tops);
            if (fresh.length) {
              pool = [fresh[0]].concat(
                pool.filter(function (t) {
                  return t !== fresh[0];
                })
              );
              S.seen.push(fresh[0]);
            }
            b.tops = pool.slice(0, k);
          }
          var ev = eventFor(n);
          if (ev === 'fest' && b.kind === 'normal' && tops.length >= 3 && Math.random() < 0.4) {
            b.kind = 'special';
            b.tops = shuffle(tops).slice(0, Math.min(4, tops.length));
          }
          if (ev === 'cheese' && b.kind !== 'surprise' && b.tops.indexOf('keju') < 0) {
            if (b.tops.length >= 2) b.tops[b.tops.length - 1] = 'keju';
            else b.tops.push('keju');
          }
          if (n >= 2 && b.kind === 'normal' && !b.vip && tops.length >= 4) {
            var opts = ['none', 'ban', 'extra'].filter(function (o) {
              return o !== sitLast;
            });
            var o = pick(opts);
            sitLast = o;
            if (o === 'ban') {
              var bans = tops.filter(function (t) {
                return b.tops.indexOf(t) < 0;
              });
              if (bans.length) b.ban = pick(bans);
            } else if (o === 'extra') b.extra = pick(b.tops);
          }
          b.pieces = n <= 1 ? 4 : pick([4, 6, 6, 8]);
          b.style = n >= 2 && Math.random() < 0.35 ? pick(['thick', 'crispy']) : 'normal';
          var bats = ownedBatters();
          if (bats.length > 1 && Math.random() < 0.55) b.batter = pick(bats.slice(1));
          if (ev === 'critic' && i === night.count - 1) {
            b.vip = true;
            b.kind = 'normal';
            b.tops = shuffle(tops).slice(0, Math.min(3, tops.length));
            b.pieces = 8;
          } else if (n >= 2 && Math.random() < 0.07) b.gold = true;
          if (
            !b.vip &&
            !b.gold &&
            b.kind === 'normal' &&
            n >= 3 &&
            i > 0 &&
            !night.celeb &&
            tops.length >= 3 &&
            Math.random() < 0.14
          ) {
            night.celeb = true;
            b.celeb = true;
            b.ban = null;
            b.extra = null;
            b.tops = shuffle(tops).slice(0, tops.length >= 5 ? 4 : 3);
            b.pieces = 8;
            b.style = pick(['thick', 'crispy', 'normal']);
            if (bats.length > 1) b.batter = pick(bats.slice(1));
          }
          return b;
        }
        function newCustomer() {
          var names = MM_NAMES[LANG] || MM_NAMES.en;
          cust = {
            x: 900,
            tx: clamp(cfgPath('editor.customerX', 548), 360, 650),
            y: clamp(cfgPath('editor.customerY', 452), 360, 520),
            walking: true,
            seed: rnd(0, 10),
            skin: pick(SKINS),
            hair: pick(HAIRS),
            hair2: pick(['#e85d9a', '#4aa3df', '#7b61ff', '#2bb673', '#f2994a', '#c0392b']),
            hairStyle: Math.floor(rnd(0, 5)),
            shirt: pick(SHIRTS),
            name: pick(names),
            mood: 'idle',
            moodT: 0,
            blinkT: rnd(1, 4),
            reach: 0,
            wave: false,
          };
          brief = makeBrief();
          bubbleT = 0;
          cust.vip = !!brief.vip;
          cust.gold = !!brief.gold;
          cust.celeb = !!brief.celeb;
          cust.dch = !!brief.dch;
          cust.rec = !!brief.recipe;
          if (brief.reg) {
            var rg = REG[brief.reg];
            cust.reg = brief.reg;
            cust.name = rg.name;
            cust.skin = SKINS[rg.skin];
            cust.hair = rg.hair < 0 ? '#dcdcdc' : HAIRS[rg.hair];
            cust.hairStyle = rg.hs;
            cust.shirt = rg.shirt;
            regState(brief.reg).l = S.served + 1;
          }
          if (cust.gold) cust.shirt = '#f5c542';
          if (cust.celeb) cust.shirt = '#9b5de5';
          if (cust.dch) cust.shirt = '#17a2b8';
          if (cust.rec) cust.shirt = '#ff7a1a';
          if (brief.vip) showToast({ text: '🎩 ' + T('critic'), t: 0 });
          else if (brief.gold) showToast({ text: '👑 ' + T('golden'), t: 0 });
          else if (brief.celeb) {
            showToast({ text: '🌟 ' + T('celeb'), t: 0 });
            sfx('sparkle');
          } else if (brief.recipe) {
            showToast({ text: '📒 ' + T('rec_toast'), sub: T('rec_sub'), t: 0, big: true });
            sfx('sparkle');
          } else if (brief.dch)
            showToast({
              text: '🏆 ' + T('dch'),
              sub: T('dch_sub', { c: dchReward() }),
              t: 0,
              big: true,
            });
          newMartabak();
          setStep('arrive');
        }
        function custMood(m) {
          if (!cust) return;
          cust.mood = m;
          cust.moodT = 0;
        }

        // ---------- MARTABAK ----------
        function newMartabak() {
          M = {
            dish: (brief && brief.dish) || 'manis',
            batter: 'original',
            fill: 0,
            pouring: false,
            relT: 0,
            bx: PX,
            by: PY,
            started: false,
            fillScore: 1,
            p: 0,
            pSugar: null,
            sugar: 0,
            sugarDone: false,
            bubbles: [],
            bigs: [],
            bigT: 0.5,
            pops: 0,
            emit: 0,
            liftStart: null,
            liftProg: 0,
            liftAnim: -1,
            surface: 'pan',
            panY: PY,
            boardY: PY + 900,
            cakeS: 1,
            cakeLift: 0,
            cakeY: PY,
            butterSet: new Set(),
            butterCov: 0,
            butterRel: -1,
            butterScore: 0,
            lastB: null,
            tops: {},
            topSet: new Set(),
            activeTop: null,
            applying: false,
            lastD: null,
            fold: 0,
            foldDrag: false,
            foldTo: -1,
            topScore: 0,
            rot: 0,
            cuts: [],
            draft: null,
            sepT: -1,
            cutScore: 0,
            box: { x: PX, y: PY + 20, s: 1 },
            boxDrag: false,
            boxOff: null,
            boxBack: null,
            fly: null,
          };
          if (M.dish === 'telur') M.batter = 'dough';
          if (M.dish === 'banh' || M.dish === 'puri') {
            M.panY = PY + 900;
            M.boardY = PY;
            M.surface = 'board';
            M.bmOpen = 0;
            M.sliceP = 0;
            M.sliceErrSum = 0;
            M.sliceN = 0;
            M.foldTries = 0;
            M.pourI = -1;
            M.ppNext = 0;
            M.crackErr = 0;
            M.pp = [];
            if (M.dish === 'puri')
              for (var pr = 0; pr < 2; pr++)
                for (var pc = 0; pc < 3; pc++)
                  M.pp.push({
                    x: PX + (pc - 1) * 140,
                    y: PY + (pr ? 78 : -78),
                    crack: 0,
                    pop: 0,
                    fill: {},
                    pani: 0,
                    done: false,
                    err: 0,
                  });
          }
          clearLayer(HC);
          clearLayer(BC);
          clearLayer(TC);
        }
        function firstStep() {
          if (M.dish === 'telur') {
            M.batter = 'dough';
            return 'pour';
          }
          if (M.dish === 'banh') return 'bm_slice';
          if (M.dish === 'puri') {
            M.ppT0 = TM;
            return 'pp_crack';
          }
          if (ownedBatters().length > 1) return 'batter';
          M.batter = 'original';
          return 'pour';
        }
        function setStep(s) {
          step = s;
          stepT = 0;
          idle = 0;
          grabbed = null;
          if (M) M.applying = false;
          layoutShelf();
        }
        function layoutShelf() {
          var ids = [];
          switch (step) {
            case 'batter':
              ids = ownedBatters().map(function (b) {
                return 'bat:' + b;
              });
              break;
            case 'pour':
              ids = ['bat:' + M.batter];
              break;
            case 'bubble':
            case 'cook':
              ids = ['shaker'];
              break;
            case 'lift':
              ids = ['spatula'];
              break;
            case 'butter':
              ids = ['butter'];
              break;
            case 'bm_slice':
              ids = ['knife'];
              break;
            case 'pp_fill':
              ids = ownedTops('puri').map(function (t) {
                return 'ing:' + t;
              });
              break;
            case 'pp_pour':
              ids = ['pani'];
              break;
            case 'topping':
              ids = ownedTops().map(function (t) {
                return 'top:' + t;
              });
              break;
            case 'cut':
              ids = ['knife'];
              break;
          }
          shelf = [];
          var n = ids.length;
          if (!n) return;
          var rows = n > 6 ? 2 : 1,
            per = Math.ceil(n / rows),
            size = rows === 2 ? 80 : Math.min(112, Math.floor((W - 40 - (n - 1) * 12) / n)),
            gap = rows === 2 ? (per > 6 ? 6 : 12) : n > 5 ? 12 : 16;
          for (var r = 0; r < rows; r++) {
            var cnt = Math.min(per, n - r * per),
              tot = cnt * size + (cnt - 1) * gap,
              x0 = (W - tot) / 2,
              y = (rows === 2 ? 1114 + r * 84 : 1134) + SHY;
            for (var i = 0; i < cnt; i++)
              shelf.push({
                id: ids[r * per + i],
                x: x0 + i * (size + gap),
                y: y,
                w: size,
                h: size,
              });
          }
        }
        function shelfHit(x, y) {
          // The two-row shelf uses compact visuals, but keeps a 96px minimum
          // touch target so small screens do not turn topping/tool selection
          // into a precision test.
          var pad = 8;
          for (var i = shelf.length - 1; i >= 0; i--) {
            var s = shelf[i];
            if (x >= s.x - pad && x <= s.x + s.w + pad && y >= s.y - pad && y <= s.y + s.h + pad)
              return s;
          }
          return null;
        }
        function onCake(x, y, pad) {
          if (M && M.dish === 'banh')
            return Math.abs(x - PX) < R + (pad || 0) && Math.abs(y - PY) < 74 + (pad || 0);
          return dist(x, y, PX, M.cakeY || PY) < R + (pad || 0);
        }

        // --- pour ---
        function pourRadius() {
          return R * Math.min(1, Math.sqrt(M.fill / 0.55));
        }
        function finishPour() {
          M.pouring = false;
          pourLoop(0);
          var z = pourZone(),
            f = M.fill,
            lo = z[0],
            hi = z[1];
          M.fillScore =
            f < lo
              ? Math.max(0.3, 1 - (lo - f) * 2.2)
              : f > hi
                ? Math.max(0.3, 1 - (f - hi) * 2.5)
                : 1;
          var k = f < lo ? 'pour_low' : f > hi ? 'pour_high' : 'pour_ok';
          floater(T(k), PX, PY - 60, k === 'pour_ok' ? '#b6ff8a' : '#ffe07a', 46);
          if (k === 'pour_ok') {
            sfx('good');
            burst(PX, PY - 60, 14, ['#fff3b0', '#b6ff8a', '#ffffff'], 380, 7);
          }
          if (M.dish === 'telur') {
            M.p = 1;
            M.pSugar = 0.75;
            M.sugarDone = true;
            setStep('cook');
          } else setStep('bubble');
        }
        // --- bubbles / sugar ---
        function bakeHole(lx, ly, r) {
          HC.fillStyle = 'rgba(150,85,25,0.38)';
          circle(HC, lx, ly, r * 1.25);
          HC.fill();
          HC.fillStyle = 'rgba(78,38,10,0.62)';
          circle(HC, lx, ly, r * 0.62);
          HC.fill();
          HC.fillStyle = 'rgba(255,245,210,0.35)';
          circle(HC, lx - r * 0.5, ly - r * 0.55, r * 0.28);
          HC.fill();
        }
        function sugarTiming(p) {
          return sugarTimingScore(p, sugarZone());
        }
        function landSugar(lx, ly) {
          HC.save();
          HC.translate(lx, ly);
          HC.rotate(rnd(0, 3));
          HC.fillStyle = 'rgba(255,255,255,0.85)';
          HC.fillRect(-1.6, -1.6, 3.2, 3.2);
          HC.fillStyle = 'rgba(200,170,110,0.35)';
          HC.fillRect(-1.6, 1.6, 3.2, 1);
          HC.restore();
          M.sugar++;
          if (M.pSugar === null) {
            M.pSugar = M.p;
            var z = sugarZone(),
              a = z[0],
              b = z[1];
            var k = M.p < a ? 'sug_early' : M.p > b ? 'sug_late' : 'sug_ok';
            floater(T(k), PX, PY - 150, k === 'sug_ok' ? '#b6ff8a' : '#ffe07a', 44);
            if (k === 'sug_ok') {
              sfx('good');
              custMood('wow');
            }
            if (M.p > 1.02 && brief.style !== 'crispy')
              floater(T('crispy'), PX, PY - 95, '#ffb36b', 34);
          }
          if (M.sugar >= 42 && !M.sugarDone) {
            M.sugarDone = true;
            setStep('cook');
          }
        }
        // --- lift ---
        function buildCrust() {
          var b = BATTERS[M.batter];
          clearLayer(KC);
          var g = KC.createRadialGradient(-70, -80, 20, 0, 0, R);
          g.addColorStop(0, b.crust2);
          g.addColorStop(1, b.crust);
          KC.fillStyle = g;
          circle(KC, 0, 0, R);
          KC.fill();
          var rng = seeded(77);
          for (var i = 0; i < 160; i++) {
            var a = rng() * 6.283,
              rr2 = Math.sqrt(rng()) * R * 0.95;
            KC.fillStyle = 'rgba(60,25,5,' + (0.05 + rng() * 0.12) + ')';
            circle(KC, Math.cos(a) * rr2, Math.sin(a) * rr2, 3 + rng() * 14);
            KC.fill();
          }
          var burn = clamp((M.p - 1) * 1.8, 0, 0.7);
          if (burn > 0) {
            KC.globalAlpha = burn;
            KC.drawImage(burnCv, -R, -R, 2 * R, 2 * R);
            KC.globalAlpha = 1;
          }
          KC.strokeStyle = 'rgba(255,255,255,0.35)';
          KC.lineWidth = 10;
          KC.beginPath();
          KC.arc(0, 0, R * 0.8, Math.PI * 1.1, Math.PI * 1.45);
          KC.stroke();
          KC.fillStyle = 'rgba(255,240,170,0.18)';
          circle(KC, -R * 0.35, -R * 0.4, R * 0.35);
          KC.fill();
        }
        // --- butter ---
        function bmSpread(x0, y0, x1, y1) {
          var d = dist(x0, y0, x1, y1),
            n = Math.max(1, Math.ceil(d / 8));
          M.cells = M.cells || {};
          for (var i = 1; i <= n; i++) {
            var x = lerp(x0, x1, i / n) - PX,
              y = lerp(y0, y1, i / n) - PY;
            if (Math.abs(y) > 58) continue;
            x = clamp(x, -R + 30, R - 30);
            y = clamp(y, -38, 30);
            BC.fillStyle = 'rgba(176,128,86,0.93)';
            circle(BC, x, y, 25);
            BC.fill();
            BC.fillStyle = 'rgba(255,230,190,0.25)';
            circle(BC, x - 6, y - 7, 9);
            BC.fill();
            var bx = Math.floor(((x + R - 30) / (2 * R - 60)) * 24),
              by = y < -13 ? 0 : y < 13 ? 1 : 2;
            for (var kx = bx - 1; kx <= bx + 1; kx++)
              for (var ky = 0; ky < 3; ky++)
                if (kx >= 0 && kx < 24 && Math.abs(ky - by) <= 1) M.cells[kx * 3 + ky] = 1;
          }
          M.butterCov = Object.keys(M.cells).length / 72;
          if (Math.random() < 0.3)
            part({
              type: 'gloss',
              x: x1 + rnd(-20, 20),
              y: y1 + rnd(-20, 20),
              vx: 0,
              vy: -20,
              g: 0,
              life: 0.5,
              size: rnd(3, 6),
              col: '#fffbe0',
            });
          sfx('smear');
          if (M.butterCov >= 0.985) finishButter();
        }
        function paintButter(x0, y0, x1, y1) {
          if (M.dish === 'banh') return bmSpread(x0, y0, x1, y1);
          var d = dist(x0, y0, x1, y1),
            n = Math.max(1, Math.ceil(d / 8));
          for (var i = 1; i <= n; i++) {
            var x = lerp(x0, x1, i / n) - PX,
              y = lerp(y0, y1, i / n) - M.cakeY;
            var rr2 = Math.sqrt(x * x + y * y);
            if (rr2 > R) {
              x = (x / rr2) * R;
              y = (y / rr2) * R;
            }
            var fr = [];
            mark(M.butterSet, x, y, 36, fr);
            for (var k = 0; k < fr.length; k++) {
              var ci = fr[k] % G,
                cj = (fr[k] / G) | 0,
                ccx = -R + (ci + 0.5) * CS,
                ccy = -R + (cj + 0.5) * CS;
              BC.drawImage(stamp, ccx - 24, ccy - 24, 48, 48);
              if (Math.random() < 0.35) {
                BC.fillStyle = 'rgba(255,255,240,0.55)';
                BC.beginPath();
                BC.ellipse(
                  ccx + rnd(-6, 6),
                  ccy + rnd(-6, 6),
                  rnd(3, 7),
                  rnd(1.2, 2.2),
                  rnd(0, 3),
                  0,
                  6.283
                );
                BC.fill();
              }
            }
          }
          M.butterCov = M.butterSet.size / INSIDE;
          if (Math.random() < 0.3)
            part({
              type: 'gloss',
              x: x1 + rnd(-20, 20),
              y: y1 + rnd(-20, 20),
              vx: 0,
              vy: -20,
              g: 0,
              life: 0.5,
              size: rnd(3, 6),
              col: '#fffbe0',
            });
          sfx('smear');
          if (M.butterCov >= 0.985) finishButter();
        }
        // ---------- KITCHEN HELPER (Chef Lv 3+): idle on lift/butter and it is done for you ----------
        // Manual butter can still reach 25; the helper's butter is capped at AUTO_BUTTER_CAP.
        var AUTO_LV = 3,
          AUTO_IDLE = 1.4,
          AUTO_BUTTER_CAP = 22;
        function helperOn() {
          return PLAY && S.lvl >= AUTO_LV && M && M.dish === 'manis';
        }
        function autoButterTick(dt) {
          if (M.autoB === undefined) M.autoB = -1;
          if (M.autoB < 0) {
            if (helperOn() && !grabbed && !P.down && M.butterRel < 0 && M.butterCov < 0.02 && stepT > AUTO_IDLE) {
              M.autoB = 0;
              M.autoUsed = true;
              M.autoRow = -R + 18;
              floater('🤖 ' + T('auto'), PX, M.cakeY - R - 20, '#bff7ff', 36);
              sfx('step');
            }
            return;
          }
          if (grabbed === 'butter' || P.down) {
            M.autoB = -1; // the player took over
            M.autoUsed = false;
            return;
          }
          M.autoB += dt / 1.3;
          var target = -R + 18 + (2 * R - 36) * Math.min(1, M.autoB);
          while (M.autoRow <= target && step === 'butter') {
            var yy = M.autoRow,
              span = Math.sqrt(Math.max(0, R * R - yy * yy)) - 8;
            if (span > 8) paintButter(PX - span, M.cakeY + yy, PX + span, M.cakeY + yy);
            M.autoRow += 28;
          }
          if (M.autoB >= 1 && step === 'butter') {
            M.autoB = -1;
            finishButter();
          }
        }
        function finishButter() {
          if (step !== 'butter') return;
          var c = M.butterCov;
          M.butterScore = 25 * clamp(0.6 + (c - 0.75) * 2, 0.4, 1);
          if (M.autoUsed) M.butterScore = Math.min(M.butterScore, AUTO_BUTTER_CAP);
          if (c > 0.93) {
            floater(T('c2a').split('!')[0] + '!', PX, PY - 40, '#fff3a0', 38);
            sfx('good');
          }
          M.activeTop = (brief.tops && brief.tops[0]) || ownedTops()[0];
          setStep('topping');
        }
        function dishQuality() {
          computeTopScore();
          return clamp((M.fillScore + M.topScore / 25 + (M.cutScore || 20) / 25) / 3, 0, 1);
        }
        // --- toppings ---
        function landTop(id, lx, ly) {
          var d = TOPS[id];
          // Drizzles are painted as strokes in drizzleSeg; this guard keeps
          // malformed or interrupted particle events from throwing.
          if (!d || d.kind === 'drizzle' || !d.cols || !d.shape) return;
          var rr2 = Math.sqrt(lx * lx + ly * ly);
          if (M.dish === 'banh') {
            lx = clamp(lx, -R + 34, R - 34);
            ly = clamp(ly, -40, 32);
          } else if (rr2 > R * 0.96) {
            lx = (lx / rr2) * R * 0.96;
            ly = (ly / rr2) * R * 0.96;
          }
          drawGrainShape(TC, d.shape, lx, ly, rnd(0, 6.28), rnd(1.25, 1.6), pick(d.cols));
          M.tops[id] = (M.tops[id] || 0) + (d.shape === 'slice' ? 3 : 1);
          mark(M.topSet, lx, ly, d.shape === 'slice' ? 16 : 11);
          if (Math.random() < 0.25) sfx('grain');
        }
        function drizzleSeg(id, x0, y0, x1, y1) {
          var d = TOPS[id];
          var a = { x: x0 - PX, y: y0 - M.cakeY },
            b = { x: x1 - PX, y: y1 - M.cakeY };
          function cl(p) {
            if (M.dish === 'banh') {
              p.x = clamp(p.x, -R + 34, R - 34);
              p.y = clamp(p.y, -40, 32);
              return;
            }
            var r2 = Math.sqrt(p.x * p.x + p.y * p.y);
            if (r2 > R * 0.95) {
              p.x = (p.x / r2) * R * 0.95;
              p.y = (p.y / r2) * R * 0.95;
            }
          }
          cl(a);
          cl(b);
          var len = dist(a.x, a.y, b.x, b.y);
          if (len < 1.5) return;
          TC.lineCap = 'round';
          TC.lineJoin = 'round';
          TC.strokeStyle = rgba(d.edge, 0.55);
          TC.lineWidth = 11;
          TC.beginPath();
          TC.moveTo(a.x, a.y + 1.5);
          TC.lineTo(b.x, b.y + 1.5);
          TC.stroke();
          TC.strokeStyle = d.col;
          TC.lineWidth = 8.5;
          TC.beginPath();
          TC.moveTo(a.x, a.y);
          TC.lineTo(b.x, b.y);
          TC.stroke();
          TC.strokeStyle = rgba(d.hi, 0.7);
          TC.lineWidth = 2.4;
          TC.beginPath();
          TC.moveTo(a.x - 1.5, a.y - 2);
          TC.lineTo(b.x - 1.5, b.y - 2);
          TC.stroke();
          M.tops[id] = (M.tops[id] || 0) + len / 12;
          var n = Math.ceil(len / 10);
          for (var i = 0; i <= n; i++)
            mark(M.topSet, lerp(a.x, b.x, i / n), lerp(a.y, b.y, i / n), 13);
          sfx('drizzle');
        }
        function topTotal() {
          var s = 0;
          for (var k in M.tops) s += M.tops[k];
          return s;
        }
        function computeTopScore() {
          var used = [];
          for (var k in M.tops) if (M.tops[k] >= 15) used.push(k);
          var match;
          if (brief.kind === 'surprise') match = Math.min(1, used.length / 2);
          else {
            match = 0;
            brief.tops.forEach(function (t) {
              match += Math.min(1, (M.tops[t] || 0) / needFor(t));
            });
            match /= Math.max(1, brief.tops.length);
            used.forEach(function (t) {
              if (brief.tops.indexOf(t) < 0) match -= t === brief.ban ? 0.4 : 0.12;
            });
          }
          if (brief.batter && brief.batter !== M.batter) match -= 0.2;
          match = clamp(match, 0, 1);
          var gen = Math.min(1, M.topSet.size / (INSIDE * (M.dish === 'banh' ? 0.22 : 1)) / 0.55);
          M.topScore = 25 * (0.7 * match + 0.3 * gen);
        }
        var FOLD_HX = PX + R + 44;
        function foldReady() {
          return step === 'topping' && topTotal() >= 10;
        }
        // --- cut ---
        function halfTop(lx) {
          return Math.sqrt(Math.max(0, R * R - lx * lx));
        }
        // ---------- CUT CAMERA (shake per slice, slow-mo punch-in zoom on the final slice) ----------
        var CAMFX = { shake: 0, amp: 0, zoom: -1, slow: 0, flash: 0, x: 360, y: 900 };
        function cutCam(x, final, quality) {
          CAMFX.shake = final ? 0.45 : 0.16;
          CAMFX.amp = final ? 12 : 6;
          if (!final) return;
          CAMFX.zoom = 0;
          CAMFX.slow = 0.4;
          CAMFX.flash = 1;
          CAMFX.x = x;
          CAMFX.y = HALF_OY - 60;
          var perfect = quality >= 22;
          floater(
            perfect ? '✨ ' + T('cut_perfect') : T('cut_nice'),
            360,
            HALF_OY - 290,
            perfect ? '#ffe07a' : '#ffffff',
            perfect ? 60 : 46
          );
          burst(x, HALF_OY - 80, perfect ? 46 : 24, ['#ffe07a', '#fff', '#ffb347'], 620, 9);
          sfx('thump');
          if (perfect) sfx('sparkle');
        }
        function camFxTick(dt) {
          if (CAMFX.shake > 0) CAMFX.shake = Math.max(0, CAMFX.shake - dt);
          if (CAMFX.slow > 0) CAMFX.slow = Math.max(0, CAMFX.slow - dt);
          if (CAMFX.flash > 0) CAMFX.flash = Math.max(0, CAMFX.flash - dt / 0.35);
          if (CAMFX.zoom >= 0) {
            CAMFX.zoom += dt / 1.1;
            if (CAMFX.zoom >= 1) CAMFX.zoom = -1;
          }
          if (scene !== 'play') {
            CAMFX.zoom = -1;
            CAMFX.shake = 0;
            CAMFX.slow = 0;
            CAMFX.flash = 0;
          }
        }
        function commitCut(x) {
          var lx = x - PX;
          if (Math.abs(lx) > R - 26) return false;
          for (var i = 0; i < M.cuts.length; i++) if (Math.abs(M.cuts[i] - lx) < 26) return false;
          M.cuts.push(lx);
          M.cuts.sort(function (a, b) {
            return a - b;
          });
          sfx('chop');
          var h = halfTop(lx);
          for (var k = 0; k < 10; k++)
            part({
              type: 'spark',
              x: x + rnd(-6, 6),
              y: HALF_OY - rnd(0, h),
              vx: rnd(-80, 80),
              vy: rnd(-160, -40),
              g: 700,
              life: rnd(0.4, 0.8),
              size: rnd(2, 4),
              col: BATTERS[M.batter].sponge,
            });
          if (M.cuts.length >= brief.pieces - 1) {
            M.cutScore = cutPrecisionScore(M.cuts, brief.pieces, R);
            M.sepT = 0;
            sfx('whoosh');
            cutCam(x, true, M.cutScore);
          } else cutCam(x, false);
          return true;
        }
        // --- reveal slice ---
        function buildSlice(tops, batter, sarang, w, h) {
          var b = BATTERS[batter];
          var cv = mkCanvas(w * CQ, h * CQ);
          var c = cv.getContext('2d');
          c.scale(CQ, CQ);
          var rng = seeded(4242);
          var x0 = 30,
            x1 = w - 30,
            top = 40,
            bot = h - 36,
            mid = (top + bot) / 2;
          // plate shadow
          c.fillStyle = 'rgba(0,0,0,0.25)';
          c.beginPath();
          c.ellipse(w / 2, bot + 14, (x1 - x0) / 2 + 20, 16, 0, 0, 6.283);
          c.fill();
          // top face (crust top)
          c.fillStyle = b.crust2;
          c.beginPath();
          c.moveTo(x0 + 26, top - 26);
          c.lineTo(x1 - 6, top - 26);
          c.lineTo(x1, top);
          c.lineTo(x0, top);
          c.closePath();
          c.fill();
          c.fillStyle = 'rgba(255,240,180,0.45)';
          c.fillRect(x0 + 40, top - 20, (x1 - x0) * 0.55, 5);
          // body
          function sponge(y0, y1, flip) {
            c.fillStyle = b.sponge;
            c.fillRect(x0, y0, x1 - x0, y1 - y0);
            var n = Math.round(10 + sarang * 26);
            for (var i = 0; i < n; i++) {
              var x = x0 + 10 + rng() * (x1 - x0 - 20),
                hh = (y1 - y0) * (0.35 + rng() * 0.5) * (0.5 + sarang * 0.5),
                ww = 4 + rng() * 6;
              var yy = flip ? y0 + 4 : y1 - 4 - hh;
              c.fillStyle = 'rgba(120,60,15,0.55)';
              rr(c, x - ww / 2, yy, ww, hh, ww / 2);
              c.fill();
              c.fillStyle = 'rgba(255,245,200,0.35)';
              rr(c, x - ww / 2 - 1.5, yy + 2, 1.8, hh - 4, 1);
              c.fill();
            }
            for (i = 0; i < 40; i++) {
              c.fillStyle = 'rgba(140,80,20,0.25)';
              circle(c, x0 + rng() * (x1 - x0), y0 + rng() * (y1 - y0), 1 + rng() * 2.4);
              c.fill();
            }
          }
          var crustH = 12,
            fillH = 42;
          c.fillStyle = b.crust;
          rr(c, x0, top, x1 - x0, bot - top, 14);
          c.fill();
          sponge(top + crustH, mid - fillH / 2, true);
          sponge(mid + fillH / 2, bot - crustH, false);
          // filling
          c.fillStyle = 'rgba(255,230,140,0.9)';
          c.fillRect(x0, mid - fillH / 2, x1 - x0, fillH);
          tops.forEach(function (t) {
            var d = TOPS[t];
            if (d.kind === 'drizzle') {
              c.fillStyle = d.col;
              c.beginPath();
              c.moveTo(x0, mid);
              for (var x = x0; x <= x1; x += 12) c.lineTo(x, mid - 4 + Math.sin(x * 0.08) * 5);
              for (x = x1; x >= x0; x -= 12) c.lineTo(x, mid + 5 + Math.sin(x * 0.06) * 4);
              c.fill();
            } else
              for (var i = 0; i < 70; i++)
                drawGrainShape(
                  c,
                  d.shape,
                  x0 + 6 + rng() * (x1 - x0 - 12),
                  mid - fillH / 2 + 4 + rng() * (fillH - 8),
                  rng() * 6,
                  d.shape === 'slice' ? 0.7 : 1,
                  pick(d.cols)
                );
          });
          // ooze drips out the front
          tops.slice(0, 2).forEach(function (t, k) {
            var d = TOPS[t];
            var col = d.col || d.cols[1];
            for (var i = 0; i < 4; i++) {
              var x = x0 + 40 + rng() * (x1 - x0 - 80),
                l = 10 + rng() * 26;
              c.fillStyle = col;
              rr(c, x, mid, 9, l + fillH / 2, 5);
              c.fill();
              circle(c, x + 4.5, mid + fillH / 2 + l, 6);
              c.fill();
            }
          });
          // butter gloss
          c.fillStyle = 'rgba(255,255,255,0.28)';
          rr(c, x0 + 8, top + 3, (x1 - x0) * 0.6, 4, 2);
          c.fill();
          c.strokeStyle = 'rgba(0,0,0,0.25)';
          c.lineWidth = 2;
          rr(c, x0, top, x1 - x0, bot - top, 14);
          c.stroke();
          return cv;
        }

        // ---------- DELIVER / RESULT ----------
        function deliver() {
          computeTopScore();
          var dishN = M.dish || 'manis';
          var timing = dishN === 'manis' ? sugarTiming(M.pSugar === null ? 1.35 : M.pSugar) : 1;
          var sar = 25 * (0.7 * timing + 0.3 * M.fillScore);
          var bScore = M.butterScore;
          if (dishN === 'telur') {
            sar = 25 * (0.4 + 0.6 * M.fillScore);
            bScore = 25 * Math.min(1, M.topSet.size / INSIDE / 0.35);
          }
          if (dishN === 'banh') sar = 25 * (M.sliceQ || 0.8);
          var grade = gradeAxes(
              dishN === 'puri' ? M.ppAxes : [sar, bScore, M.topScore, M.cutScore]
            ),
            axes = grade.axes,
            total = grade.total,
            tier = grade.tier;
          var ev = eventFor(S.night);
          var ttop = todayTop(),
            dailyTopBonus = (M.tops[ttop] || 0) >= 15;
          if (dailyTopBonus) floater('★ ' + IT(ttop) + ' +30%', 360, 470, '#ffe07a', 34);
          var reward = calculateOrderTip({
            total: total,
            tipMultiplier: cfg('tipMultiplier'),
            orderMultiplier: brief.kind === 'surprise' || brief.kind === 'special' ? 1.25 : 1,
            styleMultiplier: brief.style !== 'normal' ? 1.1 : 1,
            eventMultiplier: EV_MUL[ev] || 1,
            dishMultiplier: DISHES[dishN].mul,
            gold: !!brief.gold,
            vip: !!brief.vip,
            celebrity: !!brief.celeb,
            upgrades: S.upg,
            stars: S.stars,
            cheesePenalty: ev === 'cheese' && (M.tops.keju || 0) < 15,
            previousStreak: S.streak,
            pops: M.pops,
            dailyTopBonus: dailyTopBonus,
          });
          S.streak = reward.streak;
          var sb = reward.streakBonus,
            tip = reward.tip;
          S.coins += tip;
          if (brief.dch && !S.dch.done) {
            if (total >= DCH_GOAL) {
              var dWin = dchReward();
              S.dch.streak = dchNextStreak();
              S.dch.last = dayKey();
              S.dch.done = true;
              S.coins += dWin;
              showToast({
                text: '🏆 ' + T('dch_win', { c: dWin }),
                sub: T('dch_done', { n: S.dch.streak }),
                t: 0,
                big: true,
              });
              burst(360, 420, 50, ['#ffd24a', '#fff', '#5ee0f0', '#ff8fb1'], 640, 10);
              sfx('fanfare');
            } else showToast({ text: '🏆 ' + T('dch_fail'), t: 0 });
          }
          var recWin = null;
          if (brief.recipe && !recLearned(brief.recipe)) {
            if (total >= REC_GOAL) {
              S.rec.push(brief.recipe);
              S.coins += REC_PAY;
              recWin = { id: brief.recipe, n: S.rec.length };
              showToast({ text: '📒 ' + T('rec_learn', { r: T(brief.recipe) }) + ' +' + REC_PAY, t: 0, big: true });
              if (S.rec.length === REC_IDS.length) {
                S.coins += REC_ALL;
                showToast({ text: '👨‍🍳 ' + T('rec_master', { c: REC_ALL }), t: 0, big: true });
              }
              burst(360, 420, 56, ['#ffd24a', '#fff', '#ff7a1a', '#ff8fb1'], 660, 10);
              sfx('fanfare');
            } else showToast({ text: '📒 ' + T('rec_miss', { r: T(brief.recipe) }), t: 0 });
          }
          S.served++;
          S.total += total;
          S.best = Math.max(S.best, total);
          var nl = chefLevel(S.total),
            lvup = null;
          if (nl > S.lvl) {
            var rw = 15 * nl;
            S.coins += rw;
            lvup = { n: nl, c: rw };
            DISH_ORDER.forEach(function (dd) {
              if (DISHES[dd].lv > S.lvl && DISHES[dd].lv <= nl)
                showToast({
                  text: DISHES[dd].icon + ' ' + T('dishlv', { d: IT(dd) }),
                  t: 0,
                  big: true,
                });
            });
            if (S.lvl < AUTO_LV && nl >= AUTO_LV)
              showToast({ text: '🤖 ' + T('auto_unlock'), t: 0, big: true });
            S.lvl = nl;
          }
          var stamps = [];
          try {
            var topIds = Object.keys(M.tops).filter(function (k) {
              return M.tops[k] >= 15;
            });
            var evn = eventFor(S.night);
            if (total >= 80) {
              stamps = addStamps(
                topIds
                  .map(function (k) {
                    return 'top:' + k;
                  })
                  .concat(['bat:' + M.batter])
                  .concat(evn ? ['ev:' + evn] : [])
                  .concat(['dish:' + dishN])
                  .concat(
                    brief.vip
                      ? ['g:vip']
                      : brief.gold
                        ? ['g:gold']
                        : brief.kind === 'special'
                          ? ['g:spec']
                          : brief.kind === 'surprise'
                            ? ['g:surp']
                            : []
                  )
              );
            }
            ensureQuests();
            qAdd('serve', 1);
            qAdd('tip', tip);
            if (total >= 92) qAdd('wow', 1);
            if (
              brief.kind === 'special' ||
              brief.kind === 'surprise' ||
              brief.vip ||
              brief.gold ||
              brief.celeb ||
              brief.dch ||
              brief.recipe
            )
              qAdd('spec', 1);
            qAdd('str', S.streak, true);
            topIds.forEach(function (k) {
              if (S.q.vs.indexOf(k) < 0) S.q.vs.push(k);
            });
            qAdd('var', S.q.vs.length, true);
          } catch (e) {
            log('ret ' + e.message);
          }
          S.nTips += tip;
          S.nServed++;
          S.nBest = Math.max(S.nBest, total);
          S.tut = true;
          S.custIdx = night.idx + 1;
          save();
          submitLB();
          log('funnel serve n=' + S.served + ' night=' + S.night + ' dish=' + dishN + ' total=' + total);
          RES = {
            t: 0,
            axes: axes,
            total: total,
            tier: tier,
            tip: tip,
            streak: S.streak,
            sb: sb,
            lvup: lvup,
            head: T('h' + tier),
            quote: regQuote(total) || T('c' + tier + (Math.random() < 0.5 ? 'a' : 'b')),
            dish: dishN,
            stars: tier === 1 ? 3 : tier <= 3 ? 2 : 1,
            coinsGiven: 0,
            coach: coachTip(dishN, axes, total, timing),
            recipe: recWin,
          };
          stamps.forEach(function (id) {
            showToast({ text: '📖 ' + T('newstamp') + ' ' + stampName(id), t: 0 });
          });
          custMood(tier <= 2 ? 'happy' : 'happy');
          cust.reach = 1;
          M.fly = { x0: M.box.x, y0: M.box.y, t: 0 };
          sfx(tier <= 2 ? 'wow' : 'good');
          setStep('eat');
        }
        // advances a regular's story on a 70+ serve; returns that chapter's line as the result quote
        function regQuote(total) {
          if (!brief || !brief.reg) return null;
          var id = brief.reg,
            r = regState(id),
            nm = REG[id].name;
          if (r.c >= 3) return T(id + '3');
          var progression = advanceRegularStory(S.reg, id, total, REG_PAY, 70);
          if (!progression.advanced) {
            showToast({ text: '💬 ' + T('reg_miss', { n: nm }), t: 0 });
            return null;
          }
          S.reg = progression.book;
          var pay = progression.reward;
          S.coins += pay;
          if (progression.chapter === 1)
            showToast({ text: '💛 ' + T('reg_new', { n: nm }), t: 0 });
          showToast({
            text: '❤ ' + nm + ' · ' + T('reg_up', { h: progression.chapter, c: pay }),
            t: 0,
          });
          save();
          return T(id + progression.chapter);
        }
        // one concrete, actionable tip for the weakest part of the dish (null when it was great)
        function coachTip(dishN, axes, total, timing) {
          if (total >= 92) return null;
          var wi = 0;
          for (var i = 1; i < 4; i++) if (axes[i] < axes[wi]) wi = i;
          if (axes[wi] >= 21) return null;
          if (dishN !== 'manis') return T('tip_gen', { a: T(AXN[dishN][wi]) });
          if (wi === 0) {
            if (timing < 0.85 && M.pSugar !== null)
              return T(M.pSugar < sugarZone()[0] ? 'tip_early' : 'tip_late');
            if (M.pSugar === null) return T('tip_late');
            return T('tip_pour');
          }
          return T(['', 'tip_butter', 'tip_tops', 'tip_cut'][wi]);
        }
        function afterResult() {
          RES = null;
          cust.walking = true;
          cust.tx = -260;
          cust.reach = 0;
          cust.wave = true;
          setStep('leave');
        }
        function nightEnd() {
          log('funnel night_end night=' + S.night + ' served=' + S.served);
          nightIdle = 0;
          goScene('night');
          overlay = null;
          step = null;
          cust = null;
          lbState = 'idle';
          fetchLB();
          sfx('fanfare');
          setLoop(sizzleG, 0);
          for (var i = 0; i < 40; i++)
            part({
              type: 'confetti',
              x: rnd(0, W),
              y: rnd(-200, 0),
              vx: rnd(-40, 40),
              vy: rnd(120, 260),
              g: 60,
              life: 4,
              size: rnd(6, 11),
              col: pick(['#ffd24a', '#ff5d73', '#4ade80', '#60a5fa', '#fff']),
              rot: rnd(0, 6),
            });
        }
        function startNight() {
          night.count = customersFor(S.night);
          if (S.custIdx >= night.count) {
            S.night++;
            S.custIdx = 0;
            S.nTips = 0;
            S.nServed = 0;
            S.nBest = 0;
            night.count = customersFor(S.night);
            save();
          }
          night.idx = S.custIdx;
          night.dchSeen = false;
          night.celeb = false;
          night.regSeen = false;
          night.recSeen = false;
          var fromTitle = scene === 'title';
          goScene('play', fromTitle);
          if (fromTitle) camIn = 0;
          overlay = null;
          var ev = eventFor(S.night);
          toast = {
            text: ev ? EV_ICON[ev] + ' ' + T('ev_' + ev) : T('open', { n: S.night }),
            sub: ev ? T('evd_' + ev) : '',
            t: -0.3,
            big: true,
          };
          newCustomer();
          if (!ttShown && S.tut && owns(todayTop())) {
            ttShown = true;
            showToast({ text: '★ ' + T('todaytop', { t: IT(todayTop()) }) + ' · +30%', t: 0 });
          }
        }
        var ttShown = false;
        function nextNight() {
          S.night++;
          S.custIdx = 0;
          S.nTips = 0;
          S.nServed = 0;
          S.nBest = 0;
          save();
          startNight();
        }

        // ---------- LEADERBOARD ----------
        function withTimeout(p, ms) {
          return Promise.race([
            p,
            new Promise(function (res, rej) {
              setTimeout(function () {
                rej(new Error('timeout'));
              }, ms);
            }),
          ]);
        }
        async function fetchLB() {
          if (!PLAY || !LIB || !LIB.getTopNEntriesFromLeaderboard) {
            lbState = 'none';
            return;
          }
          lbState = 'loading';
          try {
            var r = await withTimeout(LIB.getTopNEntriesFromLeaderboard(10), 5000);
            var e = (r && r.entries) || (Array.isArray(r) ? r : []);
            var ur = r && typeof r.userRank === 'number' ? r.userRank : null;
            lbRank = ur;
            lbData = e.slice(0, 10).map(function (en, i) {
              return {
                name: String(en.username || en.name || en.displayName || 'Chef').slice(0, 18),
                score: Math.floor(Number(en.score) || 0),
                me:
                  !!(en.isCurrentPlayer || en.isCurrentUser || en.me || en.self) ||
                  (ur !== null && i === ur - 1),
              };
            });
            lbState = 'ok';
          } catch (err) {
            lbState = 'none';
            log('lb ' + err.message);
          }
        }
        var lbSubmitting = false,
          lbPendingScore = null;
        async function submitLB() {
          if (!PLAY || !LIB || !LIB.addPlayerScoreToLeaderboard) return;
          if (lbSubmitting) {
            // Keep the newest cumulative score instead of dropping it while a
            // previous leaderboard request is still in flight.
            lbPendingScore = S.total;
            return;
          }
          lbSubmitting = true;
          var score = S.total;
          try {
            await withTimeout(LIB.addPlayerScoreToLeaderboard(score, 10), 6000);
          } catch (e) {
            log('lbsub ' + e.message);
          } finally {
            lbSubmitting = false;
            if (lbPendingScore !== null && lbPendingScore !== score) {
              lbPendingScore = null;
              submitLB();
            } else {
              lbPendingScore = null;
            }
          }
        }

        // ---------- SHOP ----------
        function shopItems() {
          var a = [];
          TOP_ORDER.forEach(function (t) {
            if (TOPS[t].price > 0) a.push({ id: t, cat: 'top', price: TOPS[t].price });
          });
          BAT_ORDER.forEach(function (b) {
            if (BATTERS[b].price > 0) a.push({ id: b, cat: 'bat', price: BATTERS[b].price });
          });
          DEC_ORDER.forEach(function (d) {
            a.push({ id: d, cat: 'dec', price: DECOR[d] });
          });
          DISH_ORDER.slice(1).forEach(function (d) {
            a.push({ id: d, cat: 'menu', price: DISHES[d].price, dish: true });
          });
          TELUR_ORDER.concat(BANH_ORDER).forEach(function (t) {
            if (TOPS[t].price > 0)
              a.push({ id: t, cat: 'menu', price: TOPS[t].price, need: TOPS[t].dish });
          });
          Object.keys(PURI).forEach(function (t) {
            if (PURI[t].price > 0)
              a.push({ id: t, cat: 'menu', price: PURI[t].price, need: 'puri' });
          });
          a.push({ id: 'upg', cat: 'upg', price: upgPrice() });
          a.push({ id: 'star', cat: 'upg', price: starPrice() });
          return a;
        }
        function itemLocked(i) {
          if (i.dish) return S.lvl < DISHES[i.id].lv;
          if (i.need) return !owns(i.need);
          return false;
        }
        function nextAffordable() {
          var dl = shopItems().filter(function (i) {
            return i.dish && !owns(i.id) && !itemLocked(i);
          });
          if (dl.length) return dl[0];
          var items = shopItems()
            .filter(function (i) {
              return i.id === 'upg' || i.id === 'star' || (!owns(i.id) && !itemLocked(i));
            })
            .sort(function (a, b) {
              return a.price - b.price;
            });
          return items[0] || null;
        }
        function buy(item) {
          var rep = item.id === 'upg' || item.id === 'star';
          if (!rep && owns(item.id)) return;
          if (itemLocked(item)) {
            sfx('deny');
            toast = {
              text: item.dish ? T('needlv', { n: DISHES[item.id].lv }) : T('needdish'),
              t: 0,
            };
            return;
          }
          var price =
            item.id === 'upg' ? upgPrice() : item.id === 'star' ? starPrice() : item.price;
          if (S.coins < price) {
            sfx('deny');
            toast = { text: T('poor'), t: 0 };
            return;
          }
          S.coins -= price;
          if (item.id === 'upg') S.upg++;
          else if (item.id === 'star') S.stars++;
          else S.owned.push(item.id);
          if (item.dish) {
            newDishNext = item.id;
            showToast({ text: DISHES[item.id].icon + ' ' + T('newdish'), t: 0, big: true });
          }
          save();
          sfx('buy');
          if (item.cat === 'dec') invalidateStall();
          toast = {
            text:
              item.id === 'star'
                ? '⭐ ' + T('starbuy', { n: S.stars })
                : IT(item.id) + (item.id === 'upg' ? ' Lv ' + S.upg : '') + ' — ' + T('bought'),
            t: 0,
          };
          burst(360, 640, 30, ['#ffd24a', '#fff', '#ff8fa3', '#8ef0b0'], 520, 9);
        }

        // ---------- RETENTION: daily gift, missions, album, away, star topping ----------
        var DAY_OFF = 0;
        function dayKey() {
          var d = new Date(Date.now() + DAY_OFF * 86400000);
          return (
            d.getFullYear() +
            '-' +
            ('0' + (d.getMonth() + 1)).slice(-2) +
            '-' +
            ('0' + d.getDate()).slice(-2)
          );
        }
        function dayNum(k) {
          var p = k.split('-');
          return Math.floor(Date.UTC(+p[0], +p[1] - 1, +p[2]) / 86400000);
        }
        var DAILY_R = [50, 80, 120, 180, 250, 350, 700];
        function dailyInfo() {
          var t = dayKey();
          if (S.daily.last === t) return { can: false, idx: (S.daily.streak - 1 + 7) % 7 };
          var gap = S.daily.last ? dayNum(t) - dayNum(S.daily.last) : 99;
          var st = gap === 1 ? S.daily.streak : 0;
          return { can: true, idx: st % 7 };
        }
        function claimDaily() {
          var di = dailyInfo();
          if (!di.can) return;
          var t = dayKey(),
            gap = S.daily.last ? dayNum(t) - dayNum(S.daily.last) : 99;
          var r = DAILY_R[di.idx];
          S.daily.streak = gap === 1 ? S.daily.streak + 1 : 1;
          S.daily.last = t;
          S.coins += r;
          save();
          sfx('buy');
          burst(360, 560, 40, ['#ffd24a', '#fff', '#8ef0b0'], 560, 9);
          toast = { text: '🎁 +' + r, t: 0 };
        }
        function todayTop() {
          var list = TOP_ORDER.filter(function (t) {
            return TOPS[t].price > 0;
          });
          return list[dayNum(dayKey()) % list.length];
        }
        var MISS = {
          serve: { ns: [4, 5, 6] },
          wow: { ns: [1, 2, 2] },
          tip: { ns: [150, 220, 300] },
          var: { ns: [3, 3, 4] },
          spec: { ns: [1, 1, 2] },
          str: { ns: [3, 3, 4] },
        };
        var MISS_KEYS = ['serve', 'wow', 'tip', 'var', 'spec', 'str'];
        var MISS_R = [60, 90, 130];
        function ensureQuests() {
          var t = dayKey();
          if (S.q.d === t && S.q.list.length === 3) return;
          var rng = seeded(dayNum(t) * 7919 + 13);
          var keys = MISS_KEYS.slice();
          for (var i = keys.length - 1; i > 0; i--) {
            var j = Math.floor(rng() * (i + 1)),
              tmp = keys[i];
            keys[i] = keys[j];
            keys[j] = tmp;
          }
          S.q = {
            d: t,
            all: false,
            vs: [],
            list: keys.slice(0, 3).map(function (k) {
              var ns = MISS[k].ns;
              return { k: k, n: ns[Math.floor(rng() * ns.length)], p: 0, c: false };
            }),
          };
          save();
        }
        function questsReady() {
          ensureQuests();
          return S.q.list.filter(function (m) {
            return m.p >= m.n && !m.c;
          }).length;
        }
        function qAdd(k, amt, abs) {
          ensureQuests();
          S.q.list.forEach(function (m) {
            if (m.k !== k || m.c) return;
            var was = m.p >= m.n;
            m.p = abs ? Math.max(m.p, amt) : m.p + amt;
            if (!was && m.p >= m.n) {
              showToast({ text: '📜 ' + T('m_done'), t: 0 });
              sfx('good');
            }
          });
        }
        function claimQuest(i) {
          var m = S.q.list[i];
          if (!m || m.c || m.p < m.n) return;
          m.c = true;
          S.coins += MISS_R[i];
          sfx('buy');
          burst(360, 500 + i * 150, 24, ['#ffd24a', '#fff'], 460, 8);
          if (
            !S.q.all &&
            S.q.list.every(function (x) {
              return x.c;
            })
          ) {
            S.q.all = true;
            S.coins += 150;
            toast = { text: '🎉 ' + T('allmis') + ' +150', t: 0, big: true };
          }
          save();
        }
        function missionText(m) {
          return T('m_' + m.k, { n: m.n });
        }
        // album: 16 toppings + 7 batters + 5 events + 4 guests = 32 stamps
        var GUESTS = ['g:vip', 'g:gold', 'g:spec', 'g:surp'];
        var DISH_STAMPS = DISH_ORDER.map(function (d) {
          return 'dish:' + d;
        });
        var ALBUM_IDS = []
          .concat(
            TOP_ORDER.map(function (t) {
              return 'top:' + t;
            })
          )
          .concat(
            BAT_ORDER.map(function (b) {
              return 'bat:' + b;
            })
          )
          .concat(
            EVENTS.map(function (e) {
              return 'ev:' + e;
            })
          )
          .concat(GUESTS)
          .concat(DISH_STAMPS);
        var ALBUM_MS = [
          [8, 100],
          [16, 250],
          [24, 500],
          [36, 1000],
        ];
        function stampName(id) {
          var k = id.split(':');
          if (k[0] === 'top' || k[0] === 'bat' || k[0] === 'dish') return IT(k[1]);
          if (k[0] === 'ev') return T('ev_' + k[1]);
          return { vip: T('critic'), gold: T('g_gold'), spec: T('g_spec'), surp: T('g_surp') }[
            k[1]
          ];
        }
        function addStamps(ids) {
          var fresh = [];
          ids.forEach(function (id) {
            if (S.album.indexOf(id) < 0 && ALBUM_IDS.indexOf(id) >= 0) {
              S.album.push(id);
              S.coins += 25;
              fresh.push(id);
              ALBUM_MS.forEach(function (ms) {
                if (S.album.length === ms[0]) {
                  S.coins += ms[1];
                  if (ms[0] === 36) S.stars++;
                  showToast({
                    text:
                      '📖 ' +
                      T('stamps', { a: ms[0], b: ALBUM_IDS.length }) +
                      ' +' +
                      ms[1] +
                      (ms[0] === 36 ? ' ⭐' : ''),
                    t: 0,
                    big: true,
                  });
                }
              });
            }
          });
          return fresh;
        }
        var pendingAway = null;
        function computeAway(prevTs) {
          if (!prevTs || S.served < 1) return;
          var ms = Date.now() - prevTs;
          if (ms < 600000) return;
          var hrs = Math.min(4, ms / 3600000);
          var c = Math.floor(hrs * (60 + 15 * S.upg + 60 * S.stars));
          if (c > 0) pendingAway = { coins: c, h: Math.max(1, Math.round(hrs)) };
        }

        // ---------- UPDATE ----------
        var sizzleLvl = -1,
          lastMoveT = 0;
        function setSizzle(v) {
          if (Math.abs(v - sizzleLvl) > 0.01) {
            sizzleLvl = v;
            setLoop(sizzleG, v);
          }
        }
        function update(dt) {
          TM += dt;
          stepT += dt;
          idle += dt;
          // the night summary leads into the next night by itself; any touch on it starts the wait again
          if (scene === 'night' && !overlay) {
            nightIdle += dt;
            var nightAuto = cfg('nightAutoNext');
            if (nightAuto > 0 && nightIdle >= nightAuto) nextNight();
          }
          if (saveTimer > 0) {
            saveTimer -= dt;
            if (saveTimer <= 0) doSave();
          }
          if (Math.abs(S.coins - dispCoins) < 0.6) dispCoins = S.coins;
          else dispCoins += (S.coins - dispCoins) * Math.min(1, dt * 5);
          if (toast) {
            toast.t += dt;
            if (toast.t > (toast.big ? 3.4 : 2.8)) toast = null;
          }
          if (!toast && toastQ.length) toast = toastQ.shift();
          if (fadeA > 0) fadeA = Math.max(0, fadeA - dt * 2.6);
          if (scene === 'title') titleT += dt;
          if (camIn < 1) camIn = Math.min(1, camIn + dt / 0.85);
          if (bootFade > 0) bootFade = Math.max(0, bootFade - dt / 0.7);
          if (TM - lastMoveT > 0.08) P.speed *= Math.pow(0.02, dt);
          for (var i = floaters.length - 1; i >= 0; i--) {
            var f = floaters[i];
            f.t += dt;
            f.y -= 46 * dt;
            if (f.t > 1.5) floaters.splice(i, 1);
          }
          for (i = parts.length - 1; i >= 0; i--) {
            var p = parts[i];
            p.t += dt;
            if (p.type === 'fall') {
              if (p.t >= p.life) {
                parts.splice(i, 1);
                if (p.m === M) {
                  if (p.kind === 'sugar') {
                    if (step === 'bubble') landSugar(p.x1 - PX, p.y1 - PY);
                  } else if (step === 'topping') landTop(p.kind, p.x1 - PX, p.y1 - M.cakeY);
                }
              }
              continue;
            }
            p.vy += (p.g || 0) * dt;
            p.x += p.vx * dt;
            p.y += p.vy * dt;
            if (p.rot !== undefined) p.rot += dt * 4;
            if (p.t >= p.life) parts.splice(i, 1);
          }
          if (cust) {
            cust.blinkT -= dt;
            if (cust.blinkT < 0) cust.blinkT = rnd(2, 5);
            cust.moodT += dt;
            if (cust.mood === 'wow' && cust.moodT > 1.3) cust.mood = 'idle';
            if (cust.walking) {
              var d = cust.tx - cust.x,
                sp = 760 * dt;
              if (Math.abs(d) <= sp) {
                cust.x = cust.tx;
                cust.walking = false;
              } else cust.x += Math.sign(d) * sp;
            }
            cust.lookX = P.down ? P.x : PX;
            cust.lookY = P.down ? P.y : PY;
            bubbleT += dt;
          }
          var sz = 0;
          if (scene === 'play' && M) {
            try {
              updatePlay(dt);
            } catch (e) {
              showErr(e);
            }
            if (M.surface === 'pan')
              sz =
                step === 'cook'
                  ? 0.2
                  : step === 'bubble'
                    ? 0.06 + Math.min(1, M.p) * 0.1
                    : step === 'pour' && M.fill > 0
                      ? 0.05
                      : 0;
            if (step === 'lift' && M.liftAnim < 0) sz = 0.08;
          }
          setSizzle(sz);
          if (scene !== 'play') pourLoop(0);
        }
        function emitFall(kind, x0, y0, x1, y1, dur) {
          part({
            type: 'fall',
            kind: kind,
            x0: x0,
            y0: y0,
            x1: x1,
            y1: y1,
            life: dur || 0.17,
            m: M,
            x: x0,
            y: y0,
            vx: 0,
            vy: 0,
            a: rnd(0, 6),
          });
        }
        function updatePlay(dt) {
          switch (step) {
            case 'arrive':
              if (!cust.walking && stepT > 0.45) {
                setStep(firstStep());
              }
              break;
            case 'pour':
              if (M.pouring) {
                M.fill = Math.min(1.25, M.fill + dt / cfg('pourSeconds'));
                pourLoop(0.32);
                if (Math.random() < dt * 20)
                  part({
                    type: 'spark',
                    x: PX + rnd(-40, 40),
                    y: PY + rnd(-30, 30),
                    vx: rnd(-40, 40),
                    vy: rnd(-60, -20),
                    g: 200,
                    life: 0.35,
                    size: rnd(2, 4),
                    col: BATTERS[M.batter].raw,
                  });
                if (M.fill >= 1.25) finishPour();
              } else if (M.started) {
                M.relT += dt;
                if (M.fill >= 0.35 && M.relT > 0.75) finishPour();
              }
              break;
            case 'bubble':
              if (!M.sugarDone) M.p = Math.min(1.35, M.p + dt / cfg('bubbleSeconds'));
              spawnBubbles(dt);
              updateBigs(dt);
              if (M.p > 1.0 && Math.random() < dt * (M.p - 1) * 30)
                part({
                  type: 'smoke',
                  x: PX + rnd(-R, R) * 0.9,
                  y: PY + rnd(-R, R) * 0.6,
                  vx: rnd(-10, 10),
                  vy: rnd(-70, -40),
                  g: 0,
                  life: 1.4,
                  size: rnd(18, 34),
                  col: '#6b6b6b',
                });
              if (P.down && grabbed === 'shaker' && onCake(P.x, P.y, 30) && !M.sugarDone) {
                var rate = clamp(24 + P.speed * 0.09, 24, 100);
                M.emit += rate * dt;
                while (M.emit >= 1) {
                  M.emit--;
                  var tx = P.x + rnd(-30, 30),
                    ty = P.y + rnd(-22, 22);
                  var rr3 = dist(tx, ty, PX, PY);
                  if (rr3 > R * 0.95) {
                    tx = PX + ((tx - PX) / rr3) * R * 0.95;
                    ty = PY + ((ty - PY) / rr3) * R * 0.95;
                  }
                  emitFall('sugar', P.x + rnd(-8, 8), P.y - 40, tx, ty, 0.15);
                  sfx('grain');
                }
              }
              break;
            case 'bm_slice':
              if (M.bmOpening) {
                M.bmOpen = Math.min(1, M.bmOpen + dt / 0.55);
                if (M.bmOpen >= 1) {
                  M.bmOpening = false;
                  M.butterCov = 0;
                  setStep('butter');
                  sfx('step');
                }
              }
              break;
            case 'pp_crack':
            case 'pp_fill':
            case 'pp_pour':
              ppUpdate(dt);
              break;
            case 'cook':
              if (M.dish !== 'telur') spawnBubbles(dt * 0.3);
              if (stepT > 0.32 && !M.lidHit) {
                M.lidHit = true;
                sfx('clank');
                sfx('hiss');
              }
              if (stepT > 0.35 && stepT < 1.3 && Math.random() < dt * 14)
                part({
                  type: 'smoke',
                  x: PX + rnd(-RIM, RIM),
                  y: PY + rnd(-40, 40),
                  vx: rnd(-30, 30),
                  vy: rnd(-120, -60),
                  g: 0,
                  life: 1.2,
                  size: rnd(20, 40),
                  col: '#ffffff',
                });
              if (stepT > 1.75) {
                M.bubbles.forEach(function (b) {
                  bakeHole(b.x, b.y, b.r);
                });
                M.bubbles = [];
                setStep('lift');
              }
              break;
            case 'lift':
              if (M.liftAnim >= 0) {
                M.liftAnim += dt / 1.2;
                var t = M.liftAnim;
                M.panY = PY + eIn(clamp((t - 0.12) / 0.45, 0, 1)) * 900;
                M.boardY = PY + 900 - eOut(clamp((t - 0.32) / 0.5, 0, 1)) * 900;
                M.cakeLift = Math.sin(clamp(t / 0.85, 0, 1) * Math.PI);
                if (t >= 0.85 && !M.landed) {
                  M.landed = true;
                  sfx('thump');
                  for (var k = 0; k < 16; k++)
                    part({
                      type: 'spark',
                      x: PX + rnd(-R, R),
                      y: PY + R * 0.7,
                      vx: rnd(-60, 60),
                      vy: rnd(-120, -40),
                      g: 400,
                      life: 0.6,
                      size: rnd(2, 4),
                      col: '#f7e3b0',
                    });
                }
                if (t >= 1) {
                  M.surface = 'board';
                  M.boardY = PY;
                  M.cakeLift = 0;
                  buildCrust();
                  if (M.dish === 'telur') {
                    M.butterCov = 1;
                    M.activeTop = (brief.tops && brief.tops[0]) || ownedTops()[0];
                    setStep('topping');
                  } else setStep('butter');
                  sfx('step');
                }
              } else if (!P.down) {
                M.liftProg = Math.max(0, M.liftProg - dt * 2.5);
                if (helperOn() && !grabbed && M.liftProg === 0 && stepT > AUTO_IDLE) {
                  M.liftAnim = 0;
                  floater('🤖 ' + T('auto'), PX, PY - R - 20, '#bff7ff', 36);
                  sfx('whoosh');
                }
              }
              break;
            case 'butter':
              if (M.butterRel >= 0 && !P.down) {
                M.butterRel += dt;
                if (M.butterRel > 0.9) finishButter();
              } else if (M.butterRel === undefined || M.butterRel < 0) autoButterTick(dt);
              break;
            case 'topping':
              if (M.applying && P.down && M.activeTop && onCake(P.x, P.y, 40)) {
                var d = TOPS[M.activeTop];
                var r2 = 0;
                if (d.kind === 'sprinkle')
                  r2 = clamp((20 + P.speed * 0.07) * d.rate, 0, 80 * d.rate);
                else if (d.kind === 'grate') {
                  r2 = P.speed > 150 ? Math.min(90, P.speed * 0.11) : 0;
                  if (r2 > 0) sfx('grate');
                }
                M.emit += r2 * dt;
                while (M.emit >= 1) {
                  M.emit--;
                  emitFall(
                    M.activeTop,
                    P.x + rnd(-10, 10),
                    P.y - 44,
                    P.x + rnd(-28, 28),
                    P.y + rnd(-22, 22),
                    0.16
                  );
                }
              }
              if (M.foldTo >= 0) {
                M.fold += (M.foldTo ? 1 : -1) * dt * 3.2;
                if (M.foldTo === 1 && M.fold >= 1) {
                  M.fold = 1;
                  M.foldTo = -1;
                  computeTopScore();
                  sfx('thump');
                  for (k = 0; k < 20; k++)
                    part({
                      type: 'spark',
                      x: PX - rnd(0, R),
                      y: PY + rnd(-R, R) * 0.8,
                      vx: rnd(-100, 20),
                      vy: rnd(-140, -20),
                      g: 500,
                      life: 0.6,
                      size: rnd(2, 5),
                      col: '#fff0b0',
                    });
                  if (M.dish === 'banh') {
                    M.cutScore = 25 * clamp(1 - 0.15 * (M.foldTries || 0), 0.6, 1);
                    finishProduct();
                  } else setStep('rotate');
                } else if (M.foldTo === 0 && M.fold <= 0) {
                  M.fold = 0;
                  M.foldTo = -1;
                  M.foldTries = (M.foldTries || 0) + 1;
                }
              }
              break;
            case 'rotate':
              var q = eIO(stepT / 0.6);
              M.rot = (q * Math.PI) / 2;
              M.cakeY = lerp(PY, HALF_OY, q);
              if (stepT >= 0.6) {
                M.rot = Math.PI / 2;
                M.cakeY = HALF_OY;
                setStep('cut');
              }
              break;
            case 'cut':
              if (M.sepT >= 0) {
                M.sepT += dt / 0.5;
                if (M.sepT >= 1) {
                  M.sepT = 1;
                  var used = Object.keys(M.tops).filter(function (k2) {
                    return M.tops[k2] >= 8;
                  });
                  if (!used.length) used = ['susu'];
                  M.revQ = dishQuality();
                  sliceCv = buildSlice(
                    used,
                    M.batter,
                    M.dish === 'manis' ? sugarTiming(M.pSugar === null ? 1.35 : M.pSugar) : 0.15,
                    560,
                    300
                  );
                  setStep('reveal');
                  sfx('sparkle');
                  custMood('wow');
                }
              }
              break;
            case 'reveal':
              if (Math.random() < dt * 10)
                part({
                  type: 'star',
                  x: 360 + rnd(-280, 280),
                  y: 620 + rnd(-150, 150),
                  vx: 0,
                  vy: -30,
                  g: 0,
                  life: 0.9,
                  size: rnd(8, 16),
                  col: '#fff6c0',
                });
              if (Math.random() < dt * 3)
                part({
                  type: 'drip',
                  x: 360 + rnd(-200, 200),
                  y: 700,
                  vx: 0,
                  vy: 40,
                  g: 500,
                  life: 0.8,
                  size: rnd(4, 7),
                  col: '#ffe27a',
                });
              break;
            case 'box':
              if (stepT >= 1.15) {
                M.box = { x: PX, y: PY + 20, s: 1 };
                setStep('serve');
              }
              break;
            case 'serve':
              if (M.boxBack) {
                M.boxBack.t += dt / 0.3;
                var e = eOut(M.boxBack.t);
                M.box.x = lerp(M.boxBack.x, PX, e);
                M.box.y = lerp(M.boxBack.y, PY + 20, e);
                if (M.boxBack.t >= 1) M.boxBack = null;
              }
              break;
            case 'eat':
              if (M.fly) {
                M.fly.t += dt / 0.45;
                var ef = eIO(M.fly.t);
                M.box.x = lerp(M.fly.x0, cust.x, ef);
                M.box.y = lerp(M.fly.y0, 330, ef);
                M.box.s = lerp(1, 0.36, ef);
                if (M.fly.t >= 1) M.fly = null;
              }
              if (stepT > 1.0) {
                setStep('result');
                sfx('fanfare');
              }
              break;
            case 'result':
              var prevT = RES.t;
              RES.t += dt;
              for (var a = 0; a < 4; a++) {
                var tt = 0.5 + a * 0.35 + 0.3;
                if (prevT < tt && RES.t >= tt) sfx('tick');
              }
              if (prevT < 2.35 && RES.t >= 2.35 && RES.lvup) {
                sfx('buy');
                burst(360, 900, 24, ['#ffd24a', '#fff'], 500, 8);
              }
              if (prevT < 2.2 && RES.t >= 2.2) {
                for (var c = 0; c < 6; c++) sfx('coin', c);
                for (c = 0; c < 10; c++)
                  part({
                    type: 'coinfly',
                    x: 360 + rnd(-40, 40),
                    y: 820,
                    tx: 110,
                    ty: 51,
                    life: 0.7 + c * 0.05,
                    vx: 0,
                    vy: 0,
                    size: 1,
                  });
              }
              if (prevT < 1.9 && RES.t >= 1.9 && RES.tier <= 2) {
                burst(360, 380, 36, ['#ffd24a', '#fff', '#ff8fa3', '#8ef0b0'], 600, 10);
              }
              // the next customer steps up on their own, so the card is never a place to stop
              var autoNext = cfg('resultAutoNext');
              if (autoNext > 0 && !overlay && RES.t >= Math.max(3, autoNext)) afterResult();
              break;
            case 'leave':
              if (!cust || !cust.walking) {
                night.idx++;
                if (night.idx >= night.count) nightEnd();
                else newCustomer();
              }
              break;
          }
        }
        function updateBigs(dt) {
          for (var i = M.bigs.length - 1; i >= 0; i--) {
            var b = M.bigs[i];
            b.t += dt;
            if (b.t >= b.life) M.bigs.splice(i, 1);
          }
          M.bigT -= dt;
          if (M.bigT <= 0 && !M.sugarDone && M.p < sugarZone()[0] + 0.02 && M.bigs.length < 2) {
            var a = rnd(0, 6.283),
              r = Math.sqrt(Math.random()) * R * 0.66;
            M.bigs.push({
              x: Math.cos(a) * r,
              y: Math.sin(a) * r,
              r: rnd(30, 38),
              t: 0,
              life: 1.8,
            });
            M.bigT = rnd(0.55, 0.95);
          }
        }
        function popBig(x, y) {
          for (var i = M.bigs.length - 1; i >= 0; i--) {
            var b = M.bigs[i];
            if (dist(x, y, PX + b.x, M.cakeY + b.y) < b.r + 26) {
              M.bigs.splice(i, 1);
              M.pops++;
              bakeHole(b.x, b.y, b.r * 0.55);
              S.coins += 1;
              sfx('bigpop', M.pops);
              burst(PX + b.x, M.cakeY + b.y, 14, ['#fffbe0', '#ffe07a', '#fff'], 300, 6);
              floater('+1', PX + b.x, M.cakeY + b.y - 30, '#ffe07a', 34);
              if (M.pops % 5 === 0) {
                S.coins += 5;
                floater('+5 ' + T('bonus'), PX, M.cakeY - 120, '#b6ff8a', 40);
                sfx('good');
              }
              return true;
            }
          }
          return false;
        }
        function spawnBubbles(dt) {
          if (M.sugarDone && step !== 'cook') return;
          var rate = M.p < 0.1 ? 0 : M.p < 1.05 ? 22 + 100 * M.p : 25;
          M.bEmit = (M.bEmit || 0) + rate * dt;
          while (M.bEmit >= 1 && M.bubbles.length < 120) {
            M.bEmit--;
            var a = rnd(0, 6.283),
              r = Math.sqrt(Math.random()) * R * 0.93;
            M.bubbles.push({
              x: Math.cos(a) * r,
              y: Math.sin(a) * r,
              r: rnd(2.6, 6.5) * (0.75 + Math.min(1, M.p) * 0.55),
              t: 0,
              life: rnd(0.35, 0.75),
            });
          }
          if (M.bEmit > 3) M.bEmit = 0;
          for (var i = M.bubbles.length - 1; i >= 0; i--) {
            var b = M.bubbles[i];
            b.t += dt;
            if (b.t >= b.life) {
              bakeHole(b.x, b.y, b.r);
              M.bubbles.splice(i, 1);
              if (Math.random() < 0.3) sfx('pop');
            }
          }
        }

        // ---------- EDITOR MODE ----------
        var EDITOR = { selected: null, drag: null, ox: 0, oy: 0 };
        var EDITOR_PREVIEW = {
          x: 548,
          y: 452,
          seed: 2,
          skin: '#eab98e',
          hair: '#2a1b12',
          hair2: '#4aa3df',
          hairStyle: 1,
          shirt: '#3b82f6',
          name: 'Preview',
          mood: 'idle',
          moodT: 0,
          blinkT: 2,
          reach: 0,
          wave: false,
        };
        function editorRects() {
          var px = cfgPath('editor.panX', 360),
            py = cfgPath('editor.panY', 730),
            cx = cfgPath('editor.customerX', 548),
            cy = cfgPath('editor.customerY', 452);
          return [
            { id: 'pan', x: px - RIM - 24, y: py - RIM - 24, w: 2 * (RIM + 24), h: 2 * (RIM + 24) },
            { id: 'customer', x: cx - 100, y: cy - 265, w: 200, h: 310 },
          ];
        }
        function openEditorObject(id) {
          EDITOR.selected = id;
          if (!LIB || !LIB.editMenu || !LIB.editMenu.open) return;
          var common = {
            name: id === 'pan' ? 'Cooking Station' : 'Customer Queue',
            params: {},
          };
          if (id === 'pan') {
            common.params['X position'] = {
              key: 'editor.panX',
              type: 'slider',
              min: 150,
              max: 570,
              step: 1,
              onChange: function (v) {
                setEditorValue('editor.panX', clamp(Number(v), 150, 570));
              },
            };
            common.params['Y position'] = {
              key: 'editor.panY',
              type: 'slider',
              min: 560,
              max: 900,
              step: 1,
              onChange: function (v) {
                setEditorValue('editor.panY', clamp(Number(v), 560, 900));
              },
            };
          } else {
            common.params['X position'] = {
              key: 'editor.customerX',
              type: 'slider',
              min: 360,
              max: 650,
              step: 1,
              onChange: function (v) {
                setEditorValue('editor.customerX', clamp(Number(v), 360, 650));
              },
            };
            common.params['Y position'] = {
              key: 'editor.customerY',
              type: 'slider',
              min: 360,
              max: 520,
              step: 1,
              onChange: function (v) {
                setEditorValue('editor.customerY', clamp(Number(v), 360, 520));
              },
            };
          }
          try {
            LIB.editMenu.open(common);
          } catch (e) {
            log('editor menu ' + e.message);
          }
        }
        function editorHit(x, y) {
          var rs = editorRects();
          for (var i = rs.length - 1; i >= 0; i--) if (inRect(x, y, rs[i])) return rs[i];
          return null;
        }
        function editorDown(x, y) {
          ensureEditorConfig();
          var h = editorHit(x, y);
          if (!h) return;
          var cx = h.id === 'pan' ? cfgPath('editor.panX', 360) : cfgPath('editor.customerX', 548);
          var cy = h.id === 'pan' ? cfgPath('editor.panY', 730) : cfgPath('editor.customerY', 452);
          EDITOR.drag = h.id;
          EDITOR.ox = cx - x;
          EDITOR.oy = cy - y;
          openEditorObject(h.id);
        }
        function editorMove(x, y) {
          if (!EDITOR.drag) return;
          var id = EDITOR.drag;
          if (id === 'pan') {
            setEditorValue('editor.panX', clamp(x + EDITOR.ox, 150, 570));
            setEditorValue('editor.panY', clamp(y + EDITOR.oy, 560, 900));
          } else {
            setEditorValue('editor.customerX', clamp(x + EDITOR.ox, 360, 650));
            setEditorValue('editor.customerY', clamp(y + EDITOR.oy, 360, 520));
          }
        }
        function editorUp() {
          EDITOR.drag = null;
        }
        function resetEditorLayout() {
          setEditorValue('editor.panX', 360);
          setEditorValue('editor.panY', 730);
          setEditorValue('editor.customerX', 548);
          setEditorValue('editor.customerY', 452);
          EDITOR.selected = null;
          if (LIB && LIB.editMenu && LIB.editMenu.close) LIB.editMenu.close();
        }
        function drawEditor() {
          ctx.fillStyle = 'rgba(20,10,40,0.38)';
          ctx.fillRect(0, 486, W, 614);
          var px = cfgPath('editor.panX', 360),
            py = cfgPath('editor.panY', 730),
            cx = cfgPath('editor.customerX', 548),
            cy = cfgPath('editor.customerY', 452);
          drawCached(panCvs, px, py);
          EDITOR_PREVIEW.x = cx;
          EDITOR_PREVIEW.y = cy;
          drawCustomer(EDITOR_PREVIEW, TM);
          // labels drawn after the scene so the pan never covers them
          txt('Drag the cooking station or customer queue.', 360, 1080, 22, '#fff3d0', {
            max: 650,
            stroke: '#3b1d0e',
            sw: 5,
          });
          var rs = editorRects();
          rs.forEach(function (r) {
            ctx.strokeStyle = EDITOR.selected === r.id ? '#ffd24a' : 'rgba(255,255,255,0.55)';
            ctx.lineWidth = EDITOR.selected === r.id ? 7 : 3;
            ctx.setLineDash([12, 8]);
            rr(ctx, r.x, r.y, r.w, r.h, 22);
            ctx.stroke();
            ctx.setLineDash([]);
          });
          txt('Cooking station', px, py + RIM + 52, 24, '#fff', { stroke: '#3b1d0e', sw: 5 });
          txt('Customer queue', cx, cy + 78, 24, '#fff', { stroke: '#3b1d0e', sw: 5 });
          ui(btn(54, 1110, 250, 92, 'COOKING STATION', '#1e9a57', { size: 23 }), function () {
            openEditorObject('pan');
          });
          ui(btn(316, 1110, 190, 92, 'CUSTOMER', '#ff9f1c', { size: 24 }), function () {
            openEditorObject('customer');
          });
          ui(btn(518, 1110, 148, 92, 'RESET', '#8c5328', { size: 24 }), function () {
            resetEditorLayout();
          });
        }

        // ---------- INPUT ----------
        var UI = [],
          UIDY = 0; // vertical offset of what is being drawn (HUD rows anchored to the real screen edges)
        function ui(r, fn) {
          UI.push({ r: UIDY ? { x: r.x, y: r.y + UIDY, w: r.w, h: r.h } : r, fn: fn });
        }
        function toCanvas(e) {
          var rect = cvs.getBoundingClientRect();
          return {
            x: ((e.clientX - rect.left) / rect.width) * W,
            y: ((e.clientY - rect.top) / rect.height) * TH - OY,
          };
        }
        function onDown(x, y) {
          idle = 0;
          nightIdle = 0;
          for (var i = UI.length - 1; i >= 0; i--)
            if (inRect(x, y, UI[i].r)) {
              sfx('click');
              UI[i].fn();
              return;
            }
          if (overlay) return;
          if (scene === 'edit') {
            editorDown(x, y);
            return;
          }
          if (scene === 'title') {
            sfx('click');
            startNight();
            return;
          }
          if (scene !== 'play' || !M) return;
          switch (step) {
            case 'bm_slice':
              var tipX = PX - R + 14 + M.sliceP * (2 * R - 28);
              if (!M.bmOpening && onCake(x, y, 40) && Math.abs(x - tipX) < 120) {
                grabbed = 'knife';
                M.sliceLast = x;
              }
              break;
            case 'pp_crack':
              var ci = ppAt(x, y, 12);
              if (ci >= 0 && !M.pp[ci].crack) crackPuri(ci, x, y);
              break;
            case 'pp_fill':
              var fh = shelfHit(x, y);
              if (fh) {
                M.activeIng = fh.id.slice(4);
                grabbed = 'ing';
                sfx('soft');
                break;
              }
              var fi = ppAt(x, y, 8);
              if (fi >= 0 && M.activeIng) fillPuri(fi);
              break;
            case 'pp_pour':
              var pi = ppAt(x, y, 10);
              if (pi >= 0 && M.pp[pi].crack && !M.pp[pi].done) {
                M.pourI = pi;
                grabbed = 'pani';
                pourLoop(0.3);
              }
              break;
            case 'batter':
              var h = shelfHit(x, y);
              if (h) {
                M.batter = h.id.split(':')[1];
                sfx('click');
                setStep('pour');
              }
              break;
            case 'pour':
              if (onCake(x, y, 60) || shelfHit(x, y)) {
                if (!M.started) {
                  var dx = x - PX,
                    dy = y - PY,
                    dd = Math.sqrt(dx * dx + dy * dy),
                    mx = R * 0.55;
                  if (dd > mx) {
                    dx = (dx / dd) * mx;
                    dy = (dy / dd) * mx;
                  }
                  if (shelfHit(x, y)) {
                    dx = 0;
                    dy = 0;
                  }
                  M.bx = PX + dx;
                  M.by = PY + dy;
                }
                M.started = true;
                M.pouring = true;
                M.relT = 0;
                grabbed = 'jug';
              }
              break;
            case 'bubble':
              if (popBig(x, y)) {
                grabbed = 'pop';
                break;
              }
              if (shelfHit(x, y) || onCake(x, y, 60)) grabbed = 'shaker';
              break;
            case 'lift':
              if (M.liftAnim < 0 && (onCake(x, y, 60) || shelfHit(x, y))) {
                grabbed = 'spatula';
                M.liftStart = x;
              }
              break;
            case 'butter':
              if (onCake(x, y, 110) || shelfHit(x, y)) {
                grabbed = 'butter';
                M.butterRel = -1;
                M.lastB = onCake(x, y, 40) ? { x: x, y: y } : null;
                if (M.lastB) paintButter(x, y, x, y);
              }
              break;
            case 'topping':
              if (M.foldTo < 0 && foldReady() && dist(x, y, FOLD_HX - M.fold * 2 * R, PY) < 70) {
                M.foldDrag = true;
                grabbed = 'fold';
                sfx('soft');
                break;
              }
              var s = shelfHit(x, y);
              if (s) {
                M.activeTop = s.id.split(':')[1];
                grabbed = 'top';
                M.applying = true;
                M.lastD = null;
                sfx('soft');
                break;
              }
              if (onCake(x, y, 30) && M.fold === 0) {
                grabbed = 'top';
                M.applying = true;
                M.lastD = { x: x, y: y };
              }
              break;
            case 'cut':
              if (M.sepT < 0) {
                grabbed = 'knife';
                var lx = x - PX;
                M.draft = { x0: x, y0: y, x: x, y: y, armed: y - HALF_OY < -0.3 * halfTop(lx) };
              }
              break;
            case 'reveal':
              if (stepT > 0.8) {
                setStep('box');
                sfx('whoosh');
              }
              break;
            case 'serve':
              if (Math.abs(x - M.box.x) < 170 && Math.abs(y - M.box.y) < 110) {
                M.boxDrag = true;
                M.boxOff = { x: M.box.x - x, y: M.box.y - y };
                M.boxBack = null;
                grabbed = 'box';
              }
              break;
            case 'eat':
              if (!M.fly && stepT < 1.0) stepT = 1.0; // impatient tap: straight to the result card
              break;
            case 'result':
              if (RES.t < 2.6) RES.t = 2.6;
              else afterResult();
              break;
          }
        }
        function onMove(x, y) {
          if (overlay) return;
          if (scene === 'edit') {
            editorMove(x, y);
            return;
          }
          if (scene !== 'play' || !M) return;
          switch (step) {
            case 'bm_slice':
              if (grabbed === 'knife' && !M.bmOpening) {
                var tip2 = PX - R + 14 + M.sliceP * (2 * R - 28);
                if (Math.abs(y - PY) < 80 && x > tip2 - 120) {
                  M.sliceP = clamp((x - (PX - R + 14)) / (2 * R - 28), M.sliceP, 1);
                  M.sliceErrSum += Math.abs(y - (PY - 8));
                  M.sliceN++;
                  sfx('smear');
                }
                if (M.sliceP >= 0.97) {
                  M.sliceP = 1;
                  M.bmOpening = true;
                  grabbed = null;
                  M.sliceQ = clamp(1 - M.sliceErrSum / Math.max(1, M.sliceN) / 45, 0.5, 1);
                  sfx('whoosh');
                  floater(T('pour_ok'), PX, PY - 150, '#b6ff8a', 44);
                }
              }
              break;
            case 'lift':
              if (grabbed === 'spatula' && M.liftAnim < 0) {
                M.liftProg = clamp(Math.abs(x - M.liftStart) / (R * 1.2), M.liftProg, 1);
                if (Math.abs(y - PY) < RIM + 40) sfx('smear');
                if (M.liftProg >= 1) {
                  M.liftAnim = 0;
                  grabbed = null;
                  sfx('whoosh');
                }
              }
              break;
            case 'butter':
              if (grabbed === 'butter') {
                if (onCake(x, y, 40)) {
                  if (M.lastB) paintButter(M.lastB.x, M.lastB.y, x, y);
                  else paintButter(x, y, x, y);
                  M.lastB = { x: x, y: y };
                } else M.lastB = null;
              }
              break;
            case 'topping':
              if (grabbed === 'fold') {
                M.fold = clamp((FOLD_HX - x) / (2 * R), 0, 1);
                if (Math.random() < 0.1) sfx('smear');
              } else if (M.applying && M.activeTop && TOPS[M.activeTop].kind === 'drizzle') {
                if (onCake(x, y, 20)) {
                  if (M.lastD) drizzleSeg(M.activeTop, M.lastD.x, M.lastD.y, x, y);
                  M.lastD = { x: x, y: y };
                } else M.lastD = null;
              }
              break;
            case 'cut':
              var dr = M.draft;
              if (dr) {
                dr.x = x;
                dr.y = y;
                var lx = (dr.x0 + x) / 2 - PX;
                if (!dr.armed && y - HALF_OY < -0.3 * halfTop(x - PX)) {
                  dr.armed = true;
                  dr.x0 = x;
                  dr.y0 = y;
                }
                if (
                  dr.armed &&
                  y - HALF_OY > -6 &&
                  Math.abs(x - dr.x0) < 0.7 * Math.max(1, y - dr.y0)
                ) {
                  commitCut((dr.x0 + x) / 2);
                  M.draft = null;
                }
              }
              break;
            case 'serve':
              if (M.boxDrag) {
                M.box.x = x + M.boxOff.x;
                M.box.y = y + M.boxOff.y;
              }
              break;
          }
        }
        function onUp(x, y) {
          if (scene === 'edit') {
            editorUp();
            return;
          }
          if (scene !== 'play' || !M) {
            grabbed = null;
            return;
          }
          switch (step) {
            case 'bm_slice':
              if (!M.bmOpening) M.sliceP = Math.max(0, M.sliceP);
              break;
            case 'pp_fill':
              if (grabbed === 'ing') {
                var ui2 = ppAt(x, y, 8);
                if (ui2 >= 0) fillPuri(ui2);
              }
              break;
            case 'pp_pour':
              if (M.pourI >= 0) finishPani();
              break;
            case 'pour':
              if (M.pouring) {
                M.pouring = false;
                M.relT = 0;
                pourLoop(0);
              }
              break;
            case 'butter':
              if (M.butterCov >= 0.72) M.butterRel = 0;
              M.lastB = null;
              break;
            case 'topping':
              if (grabbed === 'fold') {
                M.foldTo = M.fold > 0.4 ? 1 : 0;
                if (M.foldTo) sfx('whoosh');
              }
              M.applying = false;
              M.lastD = null;
              M.foldDrag = false;
              break;
            case 'cut':
              var dr = M.draft;
              if (dr && dr.armed) {
                var lx = (dr.x0 + dr.x) / 2 - PX,
                  h = halfTop(lx);
                if (dr.y - dr.y0 >= 0.6 * h && Math.abs(dr.x - dr.x0) < 0.7 * (dr.y - dr.y0))
                  commitCut((dr.x0 + dr.x) / 2);
              }
              M.draft = null;
              break;
            case 'serve':
              if (M.boxDrag) {
                M.boxDrag = false;
                if (M.box.y < 540 && M.box.x > 300) deliver();
                else M.boxBack = { x: M.box.x, y: M.box.y, t: 0 };
              }
              break;
          }
          grabbed = null;
        }
        cvs.addEventListener(
          'pointerdown',
          function (e) {
            try {
              // mouse: biarkan default agar mousedown/mouseup sampai ke gesture tracker Astrocade (quality-mandate §0n)
              if (e.pointerType !== 'mouse') e.preventDefault();
              ensureAudio();
              if (P.down && P.id !== e.pointerId) forceUp(); // a new finger replaces a stuck one (lost pointerup)
              var p = toCanvas(e);
              P.down = true;
              P.id = e.pointerId;
              P.x = P.lx = P.sx = p.x;
              P.y = P.ly = P.sy = p.y;
              P.speed = 0;
              lastMoveT = TM;
              try {
                cvs.setPointerCapture(e.pointerId);
              } catch (x) {}
              onDown(p.x, p.y);
            } catch (err) {
              showErr(err);
            }
          },
          { passive: false }
        );
        cvs.addEventListener('pointermove', function (e) {
          try {
            var p = toCanvas(e);
            if (P.down && e.pointerId !== P.id) return;
            var dtm = Math.max(0.008, TM - lastMoveT);
            var v = dist(p.x, p.y, P.x, P.y) / dtm;
            P.speed = lerp(P.speed, Math.min(4000, v), 0.35);
            lastMoveT = TM;
            P.lx = P.x;
            P.ly = P.y;
            P.x = p.x;
            P.y = p.y;
            if (P.down) onMove(p.x, p.y);
          } catch (err) {
            showErr(err);
          }
        });
        function up(e) {
          try {
            if (!P.down || e.pointerId !== P.id) return;
            var p = toCanvas(e);
            P.down = false;
            P.id = null;
            onUp(p.x, p.y);
          } catch (err) {
            showErr(err);
          }
        }
        cvs.addEventListener('pointerup', up);
        cvs.addEventListener('pointercancel', function (e) {
          if (M && M.draft) M.draft = null;
          up(e);
        });
        cvs.addEventListener('lostpointercapture', up);
        cvs.addEventListener('contextmenu', function (e) {
          e.preventDefault();
        });
        function forceUp() {
          try {
            if (P.down) {
              P.down = false;
              P.id = null;
              onUp(P.x, P.y);
            }
          } catch (err) {
            showErr(err);
          }
        }

        // ---------- KEYBOARD ACCESSIBILITY ----------
        // Touch remains the primary control scheme, but every major step also
        // has a safe keyboard path for desktop testing and limited-mobility play.
        var KEY = { held: false };
        function keyShelf(id) {
          for (var i = 0; i < shelf.length; i++) if (shelf[i].id === id) return shelf[i];
          return null;
        }
        function keyPressAt(x, y) {
          if (P.down) return false;
          P.down = true;
          P.id = 'keyboard';
          P.x = P.lx = P.sx = x;
          P.y = P.ly = P.sy = y;
          P.speed = 0;
          onDown(x, y);
          return true;
        }
        function keyMoveTo(x, y) {
          if (!P.down || P.id !== 'keyboard') return;
          P.lx = P.x;
          P.ly = P.y;
          P.x = x;
          P.y = y;
          P.speed = 900;
          onMove(x, y);
        }
        function keyRelease() {
          if (!P.down || P.id !== 'keyboard') return;
          var x = P.x,
            y = P.y;
          P.down = false;
          P.id = null;
          onUp(x, y);
        }
        function keyTapAt(x, y) {
          if (keyPressAt(x, y)) keyRelease();
        }
        function keyboardButter() {
          if (!M || step !== 'butter' || P.down) return;
          for (var yy = -R + 18; yy <= R - 18; yy += 28) {
            var span = Math.sqrt(Math.max(0, R * R - yy * yy)) - 8;
            if (span > 8) paintButter(PX - span, M.cakeY + yy, PX + span, M.cakeY + yy);
          }
          if (step === 'butter') finishButter();
        }
        function keyboardTop() {
          if (!M || step !== 'topping' || P.down) return;
          var id = M.activeTop || (brief.tops && brief.tops[0]) || ownedTops()[0];
          if (!id || !TOPS[id]) return;
          M.activeTop = id;
          var d = TOPS[id];
          if (d.kind === 'drizzle') {
            for (var yy = -R * 0.7; yy <= R * 0.7; yy += 42)
              drizzleSeg(id, PX - R * 0.82, M.cakeY + yy, PX + R * 0.82, M.cakeY + yy);
          } else {
            var count = d.shape === 'slice' ? 22 : d.kind === 'grate' ? 42 : 70;
            for (var i = 0; i < count; i++) {
              var a = (i * 2.399) % 6.283,
                rr3 = Math.sqrt((i + 0.5) / count) * R * 0.88;
              landTop(id, Math.cos(a) * rr3, Math.sin(a) * rr3);
            }
          }
          computeTopScore();
          sfx('good');
        }
        function keyboardCut() {
          if (!M || step !== 'cut' || M.sepT >= 0) return;
          var n = brief.pieces;
          for (var i = 1; i < n; i++) {
            var x = -R + (i * 2 * R) / n;
            if (
              !M.cuts.some(function (c) {
                return Math.abs(c - x) < 40;
              })
            ) {
              commitCut(PX + x);
              return;
            }
          }
        }
        function keyboardAction(key) {
          if (scene === 'title') {
            if (key === 'enter' || key === ' ') {
              sfx('click');
              startNight();
            }
            return true;
          }
          if (scene === 'night') {
            if (key === 's') {
              sfx('click');
              openShop();
            } else if (key === 'n' || key === 'enter' || key === ' ') {
              sfx('click');
              nextNight();
            }
            return true;
          }
          if (scene === 'shop') {
            if (key === 'escape' || key === 'b') {
              sfx('click');
              scene = shopFrom;
            }
            return true;
          }
          if (scene !== 'play' || !M) return false;
          if (key === 'escape') {
            overlay = overlay ? null : 'settings';
            return true;
          }
          if (overlay) return true;
          if (
            key === 'r' &&
            ['pour', 'bubble', 'lift', 'butter', 'topping', 'cut', 'batter'].indexOf(step) >= 0
          ) {
            parts.length = 0;
            grabbed = null;
            newMartabak();
            setStep(ownedBatters().length > 1 ? 'batter' : 'pour');
            return true;
          }
          if (step === 'batter' && (key === 'enter' || key === ' ')) {
            var wanted = brief.batter ? keyShelf('bat:' + brief.batter) : shelf[0];
            if (wanted) keyTapAt(wanted.x + wanted.w / 2, wanted.y + wanted.h / 2);
            return true;
          }
          if (key === 'f' && step === 'topping' && foldReady()) {
            if (keyPressAt(FOLD_HX - M.fold * 2 * R, PY)) {
              keyMoveTo(PX - R + 10, PY);
              keyRelease();
            }
            return true;
          }
          if (key === 'c' && step === 'cut') {
            keyboardCut();
            return true;
          }
          if (key === 'enter' || key === ' ') {
            if (step === 'pour') {
              if (!KEY.held) KEY.held = keyPressAt(PX, PY);
            } else if (step === 'bubble') {
              if (!KEY.held) {
                var shaker = keyShelf('shaker') || shelf[0];
                if (shaker) {
                  KEY.held = keyPressAt(shaker.x + shaker.w / 2, shaker.y + shaker.h / 2);
                  keyMoveTo(PX, PY);
                }
              }
            } else if (step === 'lift') {
              if (keyPressAt(PX - R + 30, PY + 60)) {
                keyMoveTo(PX + R - 30, PY + 60);
                keyRelease();
              }
            } else if (step === 'butter') keyboardButter();
            else if (step === 'topping') keyboardTop();
            else if (step === 'reveal') keyTapAt(360, 900);
            else if (step === 'serve') {
              if (cust) {
                M.box.x = cust.x;
                M.box.y = 380;
                deliver();
              }
            } else if (step === 'result') {
              if (RES.t < 2.6) RES.t = 2.6;
              else afterResult();
            }
            return true;
          }
          return false;
        }
        window.addEventListener('keydown', function (e) {
          try {
            var key = String(e.key || '').toLowerCase();
            if (
              key === ' ' ||
              key === 'enter' ||
              key === 'escape' ||
              key === 'arrowup' ||
              key === 'arrowdown'
            )
              e.preventDefault();
            if (e.repeat && (key === ' ' || key === 'enter')) return;
            keyboardAction(key);
          } catch (err) {
            showErr(err);
          }
        });
        window.addEventListener('keyup', function (e) {
          var key = String(e.key || '').toLowerCase();
          if (key === ' ' || key === 'enter') {
            e.preventDefault();
            if (KEY.held) {
              KEY.held = false;
              keyRelease();
            }
          }
        });
        document.addEventListener('visibilitychange', function () {
          if (document.hidden) {
            forceUp();
            save();
          }
        });
        window.addEventListener('blur', forceUp);
        window.addEventListener('pagehide', function () {
          try {
            doSave();
          } catch (e) {}
        });

        // ---------- RENDER ----------
        function render() {
          UI.length = 0;

          ctx.setTransform(SC, 0, 0, SC, 0, SC * OY);
          if (scene !== 'boot' && (bgDirty || !bgCvs)) buildBg();
          if (OY > 0 && bgCvs) {
            // extra sky above and counter below: the stage's own edge rows, mirrored outward
            var oq = Math.ceil(OY);
            ctx.save();
            ctx.scale(1, -1);
            // sky: the stage's top 88 rows (stars only, above the stall banner), mirrored block by block
            for (var ky = 0; ky < oq; ky += 88) {
              var kh = Math.min(88, oq - ky);
              if ((ky / 88) % 2 === 0) ctx.drawImage(bgCvs, 0, 0, W * SC, kh * SC, 0, ky, W, kh);
              else {
                ctx.save();
                ctx.translate(0, ky + kh);
                ctx.scale(1, -1);
                ctx.drawImage(bgCvs, 0, (88 - kh) * SC, W * SC, kh * SC, 0, 0, W, kh);
                ctx.restore();
              }
            }
            ctx.drawImage(bgCvs, 0, (H - oq) * SC, W * SC, oq * SC, 0, -H - oq, W, oq);
            ctx.restore();
          } else if (OY > 0) {
            ctx.fillStyle = '#171142';
            ctx.fillRect(0, -OY, W, H + 2 * OY);
          }
          var camS = 1,
            camX = 0,
            camCY = 380,
            camOn = false;
          if (scene === 'title') {
            camS = 1.035 + 0.012 * Math.sin(TM * 0.3);
            camX = Math.sin(TM * 0.35) * 10;
            camOn = true;
          } else if (scene === 'play' && camIn < 1) {
            camS = 1 + 0.13 * (1 - eOut(camIn));
            camCY = 700;
            camOn = true;
          }
          var camY = 0;
          if (scene === 'play' && PLAY && (CAMFX.zoom >= 0 || CAMFX.shake > 0)) {
            if (CAMFX.zoom >= 0) {
              // fast punch in, short hold, ease back out
              var zt = CAMFX.zoom,
                env = zt < 0.18 ? eOut(zt / 0.18) : zt < 0.5 ? 1 : 1 - eIn((zt - 0.5) / 0.5);
              camS = 1 + 0.16 * env;
              camCY = CAMFX.y;
              camX = (360 - CAMFX.x) * 0.25 * env;
            }
            if (CAMFX.shake > 0) {
              var sa = CAMFX.amp * Math.min(1, CAMFX.shake / 0.15);
              camX += (Math.random() * 2 - 1) * sa;
              camY = (Math.random() * 2 - 1) * sa;
            }
            camOn = true;
          }
          if (camOn) {
            ctx.save();
            ctx.translate(360 + camX, camCY + camY);
            ctx.scale(camS, camS);
            ctx.translate(-360, -camCY);
          }
          if (bgCvs) ctx.drawImage(bgCvs, 0, 0, W, H);
          else {
            var g0 = ctx.createLinearGradient(0, 0, 0, H);
            g0.addColorStop(0, '#171142');
            g0.addColorStop(1, '#6b3b19');
            ctx.fillStyle = g0;
            ctx.fillRect(0, -OY, W, H + 2 * OY);
          }
          if (scene !== 'boot') drawStallDynamic();
          if (camOn && scene === 'title') {
            ctx.restore();
            camOn = false;
          }
          if (scene === 'boot') drawBoot();
          else if (scene === 'edit') drawEditor();
          else if (scene === 'title') drawTitle();
          else if (scene === 'play') drawPlay();
          else if (scene === 'night') drawNight();
          else if (scene === 'shop') drawShop();
          drawParts();
          drawFloaters();
          if (camOn) ctx.restore();
          if (bootFade > 0 && scene === 'title') {
            ctx.globalAlpha = eIn(bootFade);
            drawBoot();
            ctx.globalAlpha = 1;
          }
          if (scene === 'play' && CAMFX.flash > 0) {
            ctx.fillStyle = 'rgba(255,248,225,' + 0.55 * CAMFX.flash * CAMFX.flash + ')';
            ctx.fillRect(0, -OY, W, H + 2 * OY);
          }
          if (scene === 'play' && CAMFX.zoom >= 0) {
            // cinematic letterbox bars during the final-cut punch-in
            var lb = 70 * Math.sin(Math.PI * Math.min(1, CAMFX.zoom * 1.2));
            ctx.fillStyle = 'rgba(0,0,0,0.85)';
            ctx.fillRect(0, -OY, W, lb);
            ctx.fillRect(0, H + OY - lb, W, lb);
          }
          if (scene !== 'boot' && PLAY) {
            ctx.save();
            ctx.translate(0, -OY);
            UIDY = -OY;
            drawHUD();
            UIDY = 0;
            ctx.restore();
          }
          drawToast();

          if (overlay === 'settings') drawSettings();
          else if (overlay === 'daily') drawDaily();
          else if (overlay === 'quests') drawQuests();
          else if (overlay === 'album') drawAlbum();
          else if (overlay === 'away') drawAway();
          if (fadeA > 0) {
            ctx.fillStyle = 'rgba(20,10,40,' + eIn(fadeA) + ')';
            ctx.fillRect(0, -OY, W, H + 2 * OY);
          }
        }
        function drawStallDynamic() {
          var ev = scene === 'play' || scene === 'night' ? eventFor(S.night) : null;
          if (ev === 'fest') {
            for (var f = 0; f < 7; f++) {
              var lx = 70 + f * 97,
                sw = Math.sin(TM * 1.6 + f) * 0.12,
                ly = 196;
              ctx.save();
              ctx.translate(lx, ly);
              ctx.rotate(sw);
              ctx.strokeStyle = '#3a2a1a';
              ctx.lineWidth = 2;
              ctx.beginPath();
              ctx.moveTo(0, -12);
              ctx.lineTo(0, 0);
              ctx.stroke();
              ctx.fillStyle = 'rgba(255,90,60,0.25)';
              circle(ctx, 0, 22, 30);
              ctx.fill();
              ctx.fillStyle = '#e8322a';
              ctx.beginPath();
              ctx.ellipse(0, 22, 17, 22, 0, 0, 6.283);
              ctx.fill();
              ctx.fillStyle = '#ffd24a';
              ctx.fillRect(-9, -1, 18, 5);
              ctx.fillRect(-9, 42, 18, 5);
              ctx.fillStyle = 'rgba(255,230,150,0.5)';
              ctx.fillRect(-3, 6, 6, 32);
              ctx.restore();
            }
          }
          if (ev === 'rain') {
            ctx.strokeStyle = 'rgba(190,210,255,0.45)';
            ctx.lineWidth = 2;
            ctx.beginPath();
            for (var r = 0; r < 70; r++) {
              var rx = (r * 97.3 + TM * 60) % W,
                ry = 180 + ((r * 53.7 + TM * 620) % 272);
              ctx.moveTo(rx, ry);
              ctx.lineTo(rx - 5, ry + 16);
            }
            ctx.stroke();
            ctx.fillStyle = 'rgba(160,190,255,0.12)';
            ctx.fillRect(0, 430, W, 22);
          }
          if (owns('lights')) {
            for (var i = 0; i < 15; i++) {
              var x = 30 + i * 47,
                y = 186 + Math.sin((i / 14) * Math.PI) * 26;
              var on = 0.6 + 0.4 * Math.sin(TM * 3 + i * 1.7);
              var col = ['#ffd24a', '#ff6b8b', '#6be0ff', '#9dff7a'][i % 4];
              ctx.fillStyle = rgba(col, 0.22 * on);
              circle(ctx, x, y + 8, 16);
              ctx.fill();
              ctx.fillStyle = col;
              circle(ctx, x, y + 8, 6);
              ctx.fill();
            }
            ctx.strokeStyle = '#3a2a1a';
            ctx.lineWidth = 2;
            ctx.beginPath();
            for (i = 0; i <= 14; i++) {
              var xx = 30 + i * 47,
                yy = 186 + Math.sin((i / 14) * Math.PI) * 26;
              if (i) ctx.lineTo(xx, yy);
              else ctx.moveTo(xx, yy);
            }
            ctx.stroke();
          }
          if (owns('lantern')) {
            [46, 674].forEach(function (lx, li) {
              var sw = Math.sin(TM * 1.3 + li * 1.9) * 7,
                ly = 262;
              ctx.strokeStyle = '#3a2a1a';
              ctx.lineWidth = 2;
              ctx.beginPath();
              ctx.moveTo(lx, 200);
              ctx.lineTo(lx + sw * 0.4, ly - 34);
              ctx.stroke();
              ctx.save();
              ctx.translate(lx + sw * 0.4, ly);
              ctx.rotate(sw * 0.006);
              ctx.fillStyle = 'rgba(255,120,60,0.18)';
              circle(ctx, 0, 0, 44);
              ctx.fill();
              ctx.fillStyle = '#d8392b';
              ctx.beginPath();
              ctx.ellipse(0, 0, 25, 31, 0, 0, 6.283);
              ctx.fill();
              ctx.strokeStyle = 'rgba(120,10,10,0.55)';
              ctx.lineWidth = 2;
              for (var q = -1; q <= 1; q++) {
                ctx.beginPath();
                ctx.ellipse(0, 0, 25 * Math.abs(q) * 0.7 + 3, 31, 0, 0, 6.283);
                ctx.stroke();
              }
              ctx.fillStyle = '#ffc83d';
              rr(ctx, -12, -35, 24, 8, 3);
              ctx.fill();
              rr(ctx, -12, 27, 24, 8, 3);
              ctx.fill();
              ctx.fillStyle = 'rgba(255,240,180,' + (0.35 + 0.15 * Math.sin(TM * 4 + li)) + ')';
              circle(ctx, 0, 0, 12);
              ctx.fill();
              ctx.restore();
            });
          }
          if (owns('radio')) {
            var rx = 74,
              ry = 462;
            ctx.fillStyle = '#3b2a5a';
            rr(ctx, rx - 40, ry - 20, 80, 46, 10);
            ctx.fill();
            ctx.fillStyle = '#5a4488';
            circle(ctx, rx - 16, ry + 3, 13);
            ctx.fill();
            ctx.fillStyle = '#ffd24a';
            circle(ctx, rx + 20, ry - 6, 4);
            ctx.fill();
            ctx.strokeStyle = '#9aa3ad';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.moveTo(rx + 26, ry - 20);
            ctx.lineTo(rx + 44, ry - 50);
            ctx.stroke();
            ctx.font = font(22, 800);
            ctx.textAlign = 'center';
            for (var nn = 0; nn < 3; nn++) {
              var ph = (TM * 0.7 + nn / 3) % 1;
              ctx.fillStyle = 'rgba(255,224,122,' + (1 - ph) + ')';
              ctx.fillText('♪', rx - 10 + nn * 22 + Math.sin(ph * 6) * 6, ry - 26 - ph * 46);
            }
          }
          if (owns('cat')) {
            var cx = 650,
              cy = 478,
              br = Math.sin(TM * 2) * 1.5;
            ctx.fillStyle = '#f0a04b';
            ctx.beginPath();
            ctx.ellipse(cx, cy - 16 - br * 0.5, 44, 22 + br, 0, 0, 6.283);
            ctx.fill();
            ctx.fillStyle = '#d88632';
            for (var s = -1; s <= 1; s++) {
              ctx.fillRect(cx + s * 16 - 3, cy - 36, 6, 18);
            }
            ctx.fillStyle = '#f0a04b';
            circle(ctx, cx - 38, cy - 22, 18);
            ctx.fill();
            ctx.beginPath();
            ctx.moveTo(cx - 52, cy - 34);
            ctx.lineTo(cx - 48, cy - 50);
            ctx.lineTo(cx - 38, cy - 38);
            ctx.fill();
            ctx.beginPath();
            ctx.moveTo(cx - 36, cy - 38);
            ctx.lineTo(cx - 26, cy - 50);
            ctx.lineTo(cx - 24, cy - 34);
            ctx.fill();
            ctx.strokeStyle = '#6b3a12';
            ctx.lineWidth = 2.5;
            ctx.beginPath();
            ctx.arc(cx - 45, cy - 22, 4, 0.2, Math.PI - 0.2);
            ctx.stroke();
            ctx.beginPath();
            ctx.arc(cx - 31, cy - 22, 4, 0.2, Math.PI - 0.2);
            ctx.stroke();
            ctx.strokeStyle = '#f0a04b';
            ctx.lineWidth = 9;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(cx + 40, cy - 12);
            ctx.quadraticCurveTo(cx + 70, cy - 14 + Math.sin(TM * 1.5) * 6, cx + 56, cy - 34);
            ctx.stroke();
            if (Math.sin(TM * 0.7) > 0.3) {
              ctx.fillStyle = 'rgba(255,255,255,0.8)';
              ctx.font = font(18, 800);
              ctx.textAlign = 'center';
              ctx.fillText('z', cx - 60, cy - 58 - ((TM * 10) % 12));
            }
          }
        }
        var LOAD = { done: 0, total: 0, shown: 0, fin: -1, bub: [] };
        function loadPct() {
          return LOAD.total ? Math.floor(clamp(LOAD.shown / LOAD.total, 0, 1) * 100 + 1e-6) : 0;
        }
        function drawBoot() {
          ctx.fillStyle = 'rgba(20,10,40,0.55)';
          ctx.fillRect(0, -OY, W, H + 2 * OY);
          var pct = loadPct(),
            f = pct / 100,
            fin = LOAD.fin >= 0 ? LOAD.fin : 0;
          var s = 1 + Math.sin(TM * 4) * 0.02 + eOut(fin * 3) * 0.06;
          ctx.save();
          ctx.translate(360, 280);
          ctx.scale(s, s);
          ctx.rotate(-0.04);
          txt('MARTABAK', 0, -30, 100, '#ffd84a', { stroke: '#5c1209', sw: 16 });
          txt('MASTER', 0, 60, 78, '#ffffff', { stroke: '#b52a20', sw: 12 });
          ctx.restore();
          // pan filling with batter = real progress
          var cy = 690,
            pr = 200;
          ctx.fillStyle = 'rgba(0,0,0,0.35)';
          circle(ctx, 366, cy + 12, pr + 22);
          ctx.fill();
          ctx.fillStyle = '#2a2a31';
          circle(ctx, 360, cy, pr + 22);
          ctx.fill();
          ctx.fillStyle = '#3c3c45';
          circle(ctx, 360, cy, pr + 6);
          ctx.fill();
          ctx.fillStyle = 'rgba(255,130,40,' + (0.18 + 0.1 * Math.sin(TM * 6)) + ')';
          ctx.lineWidth = 12;
          ctx.strokeStyle = ctx.fillStyle;
          circle(ctx, 360, cy, pr + 24);
          ctx.stroke();
          var br = pr * Math.sqrt(clamp(f, 0.001, 1));
          ctx.fillStyle = mix('#f5e3b0', '#f2c45a', clamp((f - 0.5) * 2, 0, 1));
          circle(ctx, 360, cy, br);
          ctx.fill();
          ctx.fillStyle = 'rgba(255,255,255,0.2)';
          circle(ctx, 360 - br * 0.25, cy - br * 0.3, br * 0.45);
          ctx.fill();
          if (f > 0.35 && Math.random() < 0.5 && LOAD.bub.length < 40) {
            var a = rnd(0, 6.28),
              rr2 = Math.sqrt(Math.random()) * br * 0.9;
            LOAD.bub.push({ x: Math.cos(a) * rr2, y: Math.sin(a) * rr2, t: 0, r: rnd(3, 7) });
          }
          for (var i = LOAD.bub.length - 1; i >= 0; i--) {
            var b = LOAD.bub[i];
            b.t += 1 / 60;
            if (b.t > 0.6) {
              LOAD.bub.splice(i, 1);
              continue;
            }
            ctx.fillStyle = 'rgba(120,70,20,' + 0.5 * (b.t / 0.6) + ')';
            circle(ctx, 360 + b.x, cy + b.y, b.r * (0.5 + b.t));
            ctx.fill();
            ctx.fillStyle = 'rgba(255,250,225,' + 0.7 * (1 - b.t / 0.6) + ')';
            circle(ctx, 360 + b.x, cy + b.y, b.r * 0.8);
            ctx.fill();
          }
          // percent
          var ps = 1 + (LOAD.fin >= 0 ? 0 : Math.sin(TM * 8) * 0.015);
          ctx.save();
          ctx.translate(360, cy);
          ctx.scale(ps, ps);
          txt(pct + '%', 0, 4, 96, '#ffffff', { stroke: '#3b1d0e', sw: 12 });
          ctx.restore();
          // bar
          var bx = 110,
            by = 945,
            bw = 500;
          ctx.fillStyle = 'rgba(0,0,0,0.45)';
          rr(ctx, bx - 6, by - 6, bw + 12, 40, 20);
          ctx.fill();
          ctx.fillStyle = '#3a2a20';
          rr(ctx, bx, by, bw, 28, 14);
          ctx.fill();
          if (f > 0) {
            var gg = ctx.createLinearGradient(bx, 0, bx + bw, 0);
            gg.addColorStop(0, '#ffb300');
            gg.addColorStop(1, '#ffe07a');
            ctx.fillStyle = gg;
            rr(ctx, bx, by, Math.max(28, bw * f), 28, 14);
            ctx.fill();
            ctx.save();
            rr(ctx, bx, by, Math.max(28, bw * f), 28, 14);
            ctx.clip();
            ctx.fillStyle = 'rgba(255,255,255,0.35)';
            var sx = bx + ((TM * 260) % (bw + 120)) - 60;
            ctx.beginPath();
            ctx.moveTo(sx, by);
            ctx.lineTo(sx + 30, by);
            ctx.lineTo(sx + 10, by + 28);
            ctx.lineTo(sx - 20, by + 28);
            ctx.fill();
            ctx.restore();
          }
          // tips
          if (LOAD.fin < 0) {
            var tips = ['loading', 'tip1', 'tip2', 'tip3', 'tip4'],
              ti = Math.floor(TM / 2.2) % tips.length;
            txt(T(tips[ti]), 360, 1030, 28, '#ffe7b0', { stroke: '#2a1408', sw: 6, max: 640 });
          } else {
            var k = eBack(clamp(LOAD.fin / 0.35, 0, 1));
            ctx.save();
            ctx.translate(360, 1040);
            ctx.scale(k, k);
            txt(T('ready'), 0, 0, 64, '#ffd84a', { stroke: '#5c1209', sw: 12, max: 640 });
            ctx.restore();
          }
        }

        // ----- TITLE -----
        function drawTitle() {
          var ti = titleT;
          ctx.fillStyle = 'rgba(40,18,6,0.35)';
          ctx.fillRect(0, 486, W, 614);
          var bob = Math.sin(TM * 2) * 8;
          var k1 = eBack(clamp((ti - 0.05) / 0.7, 0, 1));
          ctx.save();
          ctx.translate(360, 590 + bob * 0.3 - (1 - clamp(ti / 0.5, 0, 1)) * 60);
          ctx.scale(k1, k1);
          ctx.rotate(-0.04);
          txt('MARTABAK', 0, 0, 108, '#ffd84a', { stroke: '#5c1209', sw: 18 });
          ctx.fillStyle = 'rgba(255,255,255,0.35)';
          ctx.font = font(108, 800);
          ctx.fillText('MARTABAK', 0, -5);
          txt('MARTABAK', 0, 0, 108, '#ffd84a');
          txt('MASTER', 0, 92, 84, '#ffffff', { stroke: '#b52a20', sw: 14 });
          ctx.restore();
          ctx.globalAlpha = clamp((ti - 0.45) / 0.4, 0, 1);
          txt(T('sub'), 360, 740, 32, '#fff3d0', { stroke: '#3b1d0e', sw: 7, max: 620 });
          if (!demoSlice)
            demoSlice = buildSlice(['meses', 'keju', 'susu'], 'original', 1, 560, 300);
          var sw = 520,
            sh = (sw * 300) / 560;
          ctx.save();
          ctx.translate(360, 905 + bob + (1 - eOut(clamp((ti - 0.25) / 0.8, 0, 1))) * 320);
          ctx.rotate(Math.sin(TM * 1.3) * 0.03);
          ctx.drawImage(demoSlice, -sw / 2, -sh / 2, sw, sh);
          ctx.restore();
          if (Math.random() < 0.15)
            part({
              type: 'star',
              x: 360 + rnd(-260, 260),
              y: 905 + rnd(-120, 110),
              vx: 0,
              vy: -20,
              g: 0,
              life: 0.8,
              size: rnd(8, 14),
              col: '#fff6c0',
            });
          if (S.served > 0 && !overlay) drawNextPill(1064);
          ctx.globalAlpha = 1;
          var pulse = (1 + Math.sin(TM * 5) * 0.05) * eBack(clamp((ti - 0.7) / 0.5, 0, 1));
          ctx.save();
          ctx.translate(360, 1150);
          ctx.scale(pulse, pulse);
          btn(-230, -48, 460, 96, T('tap'), '#1e9a57', { size: 38 });
          ctx.restore();
          // brand-new players see one clear action; the menus unlock after the first order
          var fresh = S.served < 1;
          if (!overlay && !fresh) {
            var cw2 = 148,
              cg = 8,
              cx0 = (W - (4 * cw2 + 3 * cg)) / 2;
            DISH_ORDER.forEach(function (d, i) {
              var lock = !owns(d),
                cx = cx0 + i * (cw2 + cg);
              ctx.fillStyle = lock ? 'rgba(20,10,40,0.62)' : 'rgba(20,10,40,0.82)';
              rr(ctx, cx, 382, cw2, 44, 22);
              ctx.fill();
              ctx.strokeStyle = lock ? 'rgba(255,224,122,0.25)' : 'rgba(255,224,122,0.7)';
              ctx.lineWidth = 2;
              rr(ctx, cx, 382, cw2, 44, 22);
              ctx.stroke();
              ctx.globalAlpha = lock ? 0.55 : 1;
              txt(DISHES[d].icon, cx + 24, 405, 24, '#fff');
              txt(T('ds_' + d), cx + 48, 405, 18, '#fff3d0', {
                align: 'left',
                max: cw2 - 64,
                ra: cx + cw2 - 16,
                w: 700,
              });
              ctx.globalAlpha = 1;
              // the lock sits on the dish icon's corner, never beside the name
              if (lock) {
                ctx.fillStyle = 'rgba(20,10,40,0.9)';
                circle(ctx, cx + 32, 415, 9);
                ctx.fill();
                txt('🔒', cx + 32, 415, 11, '#fff');
              }
              ui({ x: cx, y: 382, w: cw2, h: 44 }, function () {
                openShop();
                shopTab = 3;
              });
            });
          }
          drawLangChips(1242);
          if (!overlay && !fresh && ti > 0.95) {
            ctx.globalAlpha = clamp((ti - 0.95) / 0.3, 0, 1);
            var qr = questsReady(),
              di = dailyInfo();
            iconTile(10, 770, 80, 96, '🎁', T('daily'), di.can, function () {
              overlay = 'daily';
            });
            iconTile(10, 880, 80, 96, '📜', T('missions'), qr > 0 ? qr : false, function () {
              overlay = 'quests';
            });
            iconTile(630, 770, 80, 96, '📖', T('album'), recNew(), function () {
              overlay = 'album';
              albumTab = recNew() ? 1 : 0;
              if (albumTab) {
                S.recV = S.rec.length;
                save();
              }
            });
            iconTile(
              630,
              880,
              80,
              96,
              '🛒',
              T('shop'),
              nextAffordable() && S.coins >= nextAffordable().price,
              function () {
                openShop();
              }
            );
            ctx.globalAlpha = 1;
          }
        }

        // progress toward the next shop unlock (tap opens the shop)
        function drawNextPill(cy) {
          var nx = nextAffordable();
          var pw = 520,
            ph = 44,
            px = 360 - pw / 2;
          ctx.fillStyle = 'rgba(20,10,40,0.78)';
          rr(ctx, px, cy - ph / 2, pw, ph, 22);
          ctx.fill();
          ctx.strokeStyle = 'rgba(255,224,122,0.55)';
          ctx.lineWidth = 2;
          rr(ctx, px, cy - ph / 2, pw, ph, 22);
          ctx.stroke();
          if (!nx) {
            txt(T('night', { n: S.night }) + '  ·  ' + T('chef', { n: S.lvl }), 360, cy, 22, '#ffe7b0', {
              max: pw - 40,
            });
            return;
          }
          var price = itemPrice(nx),
            f = clamp(S.coins / Math.max(1, price), 0, 1),
            ready = S.coins >= price;
          txt(T('chef', { n: S.lvl }), px + 22, cy, 20, '#ffe7b0', {
            align: 'left',
            max: 120,
            ra: px + pw - 22,
          });
          var bx = px + 150,
            bw = 200,
            rtl = RTL();
          if (rtl) bx = px + pw - 150 - bw;
          ctx.fillStyle = 'rgba(255,255,255,0.15)';
          rr(ctx, bx, cy - 9, bw, 18, 9);
          ctx.fill();
          ctx.fillStyle = ready ? '#3ddc84' : '#ffc83d';
          var fw = Math.max(18, bw * f);
          rr(ctx, rtl ? bx + bw - fw : bx, cy - 9, fw, 18, 9);
          ctx.fill();
          txt((ready ? '✓ ' : '🎯 ') + IT(nx.id), px + pw - 22, cy, 20, ready ? '#8ef0b0' : '#fff3d0', {
            align: 'right',
            max: 140,
            la: px + 22,
            w: 700,
          });
          ui({ x: px, y: cy - 38, w: pw, h: 76 }, function () {
            openShop();
          });
        }

        // ----- PLAY -----
        function drawPlay() {
          if (!M) return;
          drawCustomer(cust, TM);
          if (cust && (step === 'result' || step === 'leave' || (step === 'eat' && !M.fly)))
            drawBox(cust.x - 6, cust.y || 342, 0.36, 1, -0.05);
          // counter rail over customer
          ctx.drawImage(bgCvs, 0, 452 * SC, W * SC, 40 * SC, 0, 452, W, 40);
          drawBubble();
          // surfaces
          if (M.panY < H + 300) {
            if (M.surface === 'pan' && (step === 'bubble' || step === 'cook')) {
              var gl = 0.25 + 0.15 * Math.sin(TM * 6);
              ctx.strokeStyle = 'rgba(255,120,30,' + gl + ')';
              ctx.lineWidth = 18;
              circle(ctx, PX, M.panY, RIM + 6);
              ctx.stroke();
            }
            drawCached(panCvs, PX, M.panY);
            // hot empty pan: three soft steam wisps rising from the well
            if (M.surface === 'pan' && step === 'pour' && M.fill < 0.02) {
              ctx.save();
              ctx.lineCap = 'round';
              ctx.lineWidth = 10;
              for (var wi = 0; wi < 3; wi++) {
                var wph = (TM * 0.35 + wi / 3) % 1,
                  wx = PX + (wi - 1) * R * 0.5,
                  wy = M.panY + R * 0.3 - wph * R * 0.9;
                ctx.strokeStyle = 'rgba(255,255,255,' + (0.16 * Math.sin(wph * Math.PI)).toFixed(3) + ')';
                ctx.beginPath();
                for (var wk = 0; wk <= 6; wk++) {
                  var yy2 = wy - wk * 16;
                  ctx[wk ? 'lineTo' : 'moveTo'](wx + Math.sin(TM * 2 + wk * 0.9 + wi * 2) * 10, yy2);
                }
                ctx.stroke();
              }
              ctx.restore();
            }
          }
          if (M.boardY < H + 300) drawCached(boardCvs, PX, M.boardY);
          drawCakeAll();
          if (step === 'cook') drawLid();
          if (step === 'pour') {
            var pz = pourZone(),
              pz0 = pz[0] / 1.25,
              pz1 = pz[1] / 1.25,
              ov = Math.min(1, (pz[1] + 0.08) / 1.25);
            drawGauge(
              M.fill / 1.25,
              [
                [0, pz0, '#e9d9b0'],
                [pz0, pz1, '#3ddc84'],
                [pz1, ov, '#ffb347'],
                [ov, 1, '#ff5d5d'],
              ],
              brief.style !== 'normal' ? T(brief.style === 'thick' ? 'thick' : 'crispy2') : null
            );
          }
          if (step === 'bubble' || (step === 'cook' && stepT < 0.4)) {
            var sz2 = sugarZone(),
              a = sz2[0] / 1.35,
              b = sz2[1] / 1.35,
              bb = Math.max(b, Math.min(1, (sz2[1] + 0.12) / 1.35));
            drawGauge(
              (M.pSugar !== null ? M.pSugar : M.p) / 1.35,
              [
                [0, a, '#e9d9b0'],
                [a, b, '#3ddc84'],
                [b, bb, '#ffb347'],
                [bb, 1, '#ff5d5d'],
              ],
              T('g_bubble')
            );
          }
          if (step === 'topping' && foldReady() && M.foldTo < 0) drawFoldHandle();
          if (step === 'cut' && !S.tut && M.sepT < 0) drawCutGuides();
          if (step === 'box' || step === 'serve' || (step === 'eat' && M.fly)) drawBoxStage();
          drawHeld();
          drawCaption();
          drawCounterProps();
          drawShelf();
          if (step === 'reveal') drawReveal();
          drawSpot();
          drawGuide();
          if (step === 'result') drawResult();
        }
        function drawBubble() {
          if (!cust || !brief || (cust.walking && cust.tx < 0)) return;
          if (['result', 'leave', 'eat'].indexOf(step) >= 0) return;
          var s = eBack(clamp(bubbleT / 0.35, 0, 1));
          if (cust.walking) return;
          var bx = 22,
            by = 190,
            bw = 410,
            bh = 176;
          var line;
          if (brief.kind === 'surprise') line = T('surprise');
          else if (brief.kind === 'special') line = T('special');
          else if (brief.celeb) line = T('sig', { t: brief.tops.map(IT).join(' + ') });
          else if (brief.dch) line = T('dch_line', { t: brief.tops.map(IT).join(' + ') });
          else if (brief.reg) line = T('usual', { t: brief.tops.map(IT).join(' + ') });
          else if (brief.recipe) line = T('rec_want', { r: T(brief.recipe) });
          else line = T('want', { t: brief.tops.map(IT).join(' + ') });
          if (brief.dish && brief.dish !== 'manis') line = IT(brief.dish) + ': ' + line;
          if (brief.extra) line += ' ' + T('extraq', { t: IT(brief.extra) });
          if (brief.ban) line += ' ' + T('noban', { t: IT(brief.ban) });
          var lines = wrapLines(line, bw - 44, 27, 800);
          var fs = 27;
          if (lines.length > 2) {
            fs = 23;
            lines = wrapLines(line, bw - 44, fs, 800);
          }
          if (lines.length > 2) bh = 176 + (Math.min(4, lines.length) - 2) * (fs + 4) + 4;
          var nIc = brief.kind === 'surprise' ? 0 : brief.tops.length;
          if (nIc) bh += 20;
          // extras (pieces, style, batter) sit right of the icons, or on their own row when they don't fit
          var extra =
            (brief.dish === 'banh' || brief.dish === 'puri' ? '' : '✂ ' + brief.pieces) +
            (brief.style !== 'normal'
              ? '  ·  ' + T(brief.style === 'thick' ? 'thick' : 'crispy2')
              : '') +
            (brief.batter ? '  ·  ' + IT(brief.batter) : ''),
            eavail;
          var eRow = nIc > 0 && wrapLines(extra, bw - 44 - nIc * 84 - 4, 20, 700).length > 1;
          if (eRow) bh += 24;
          ctx.save();
          ctx.translate(bx + bw, by + 60);
          ctx.scale(s, s);
          ctx.translate(-(bx + bw), -(by + 60));
          ctx.fillStyle = 'rgba(0,0,0,0.25)';
          rr(ctx, bx + 4, by + 8, bw, bh, 28);
          ctx.fill();
          ctx.fillStyle = '#fffaf0';
          rr(ctx, bx, by, bw, bh, 28);
          ctx.fill();
          ctx.beginPath();
          ctx.moveTo(bx + bw - 6, by + 50);
          ctx.lineTo(bx + bw + 40, by + 70);
          ctx.lineTo(bx + bw - 6, by + 90);
          ctx.fill();
          txt(
            (cust.vip ? '🎩 ' : cust.gold ? '👑 ' : cust.celeb ? '🌟 ' : cust.dch ? '🏆 ' : cust.rec ? '📒 ' : '') +
              DISHES[brief.dish || 'manis'].icon +
              ' ' +
              cust.name +
              (brief.reg ? '  ' + regHearts(brief.reg) : ''),
            bx + 24,
            by + 30,
            24,
            cust.gold
              ? '#c98a14'
              : cust.celeb
                ? '#8e3fd6'
                : cust.dch
                  ? '#127a8a'
                  : cust.rec
                    ? '#c4560c'
                    : brief.reg
                    ? '#d6336c'
                    : '#b52a20',
            { align: 'left', max: 240, ra: bx + bw - 24 }
          );
          txt('#' + (night.idx + 1) + '/' + night.count, bx + bw - 22, by + 30, 20, '#a08060', {
            align: 'right',
            la: bx + 22,
          });
          for (var i = 0; i < Math.min(4, lines.length); i++)
            txt(lines[i], bx + 22, by + 68 + i * (fs + 4), fs, COL.ink, {
              align: 'left',
              max: bw - 44,
              ra: bx + bw - 22,
            });
          // icons row: each topping icon gets its name underneath (labels rule)
          var icons = brief.kind === 'surprise' ? [] : brief.tops;
          var CW = 84,
            iy = by + bh - (icons.length ? 50 : 32),
            ix = bx + 22 + CW / 2;
          var ex = icons.length ? bx + 22 + icons.length * CW + 4 : bx + 22;
          icons.forEach(function (t, k) {
            var done = brief.dish === 'puri' ? ppHas(t) : (M.tops[t] || 0) >= needFor(t);
            var cx2 = ix + k * CW;
            ctx.fillStyle = done ? '#d9f7e3' : '#f3e7d2';
            circle(ctx, cx2, iy, 19);
            ctx.fill();
            drawMiniTop(t, cx2, iy);
            if (done) {
              ctx.fillStyle = '#1e9a57';
              circle(ctx, cx2 + 14, iy - 13, 9);
              ctx.fill();
              txt('✓', cx2 + 14, iy - 12, 14, '#fff');
            }
            var tl = wrapLines(IT(t), CW - 4, 14, 700).slice(0, 2);
            for (var li = 0; li < tl.length; li++)
              txt(tl[li], cx2, iy + 31 + li * 14 - (tl.length - 1) * 4, tl.length > 1 ? 13 : 15, done ? '#1e7a47' : '#7a4a26', { max: CW - 4 });
          });
          if (eRow) {
            ex = bx + 22;
            eavail = bw - 44;
          } else eavail = bx + bw - ex - 16;
          var el = wrapLines(extra, eavail, 20, 700);
          if (el.length > 1) el = wrapLines(extra, eavail, 16, 700).slice(0, 2);
          var efs = el.length > 1 ? 16 : 20;
          var ey = eRow ? iy - 44 : iy + 8;
          for (var ei = 0; ei < el.length; ei++)
            txt(el[ei], ex, ey + (ei - (el.length - 1) / 2) * 19, efs, '#7a4a26', {
              align: 'left',
              max: eavail,
              ra: bx + bw - 16,
            });
          ctx.restore();
        }
        function drawMiniTop(t, x, y) {
          if (PURI[t]) {
            drawPuriIcon(t, x, y - 2, 0.5);
            return;
          }
          var d = TOPS[t];
          if (d.kind === 'drizzle') {
            ctx.strokeStyle = d.col === '#fffaf0' ? '#e6d6b8' : d.col;
            ctx.lineWidth = 5;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(x - 11, y + 4);
            ctx.quadraticCurveTo(x - 4, y - 12, x + 1, y + 2);
            ctx.quadraticCurveTo(x + 6, y + 12, x + 12, y - 4);
            ctx.stroke();
          } else {
            var rng = seeded(t.length * 13);
            for (var i = 0; i < 9; i++)
              drawGrainShape(
                ctx,
                d.shape,
                x + (rng() - 0.5) * 20,
                y + (rng() - 0.5) * 20,
                rng() * 6,
                d.shape === 'slice' ? 0.55 : 1,
                d.cols[i % d.cols.length]
              );
          }
        }
        function cakeColor() {
          var b = BATTERS[M.batter];
          return mix(b.raw, b.cooked, clamp(M.p, 0, 1));
        }
        function drawTopAt(x, y, sc) {
          var r = R * sc;
          ctx.fillStyle = cakeColor();
          circle(ctx, x, y, r);
          ctx.fill();
          ctx.drawImage(holesCv, x - r, y - r, 2 * r, 2 * r);
          var burn = clamp((M.p - 1) * 1.8, 0, 0.7);
          if (burn > 0) {
            ctx.globalAlpha = burn;
            ctx.drawImage(burnCv, x - r, y - r, 2 * r, 2 * r);
            ctx.globalAlpha = 1;
          }
          ctx.drawImage(shadeCv, x - r, y - r, 2 * r, 2 * r);
          ctx.drawImage(butterCv, x - r, y - r, 2 * r, 2 * r);
          ctx.drawImage(topCv, x - r, y - r, 2 * r, 2 * r);
        }
        function drawCakeAll() {
          var y = M.cakeY;
          if (M.dish === 'banh') {
            drawBaguette();
            return;
          }
          if (M.dish === 'puri') {
            drawPuriPlate();
            return;
          }
          if (
            step === 'pour' ||
            step === 'batter' ||
            (M.p === 0 && M.surface === 'pan' && step !== 'bubble')
          ) {
            if (M.fill <= 0) return;
            var r = pourRadius(),
              t = r / R,
              cx = lerp(M.bx, PX, t),
              cy = lerp(M.by, PY, t);
            var raw = BATTERS[M.batter].raw;
            var ovT = Math.max(1, pourZone()[1] + 0.06);
            if (M.fill > ovT) {
              ctx.fillStyle = raw;
              for (var i = 0; i < 10; i++) {
                var a = i * 0.628 + 0.3,
                  ov = (M.fill - ovT) * 90 * (0.6 + 0.4 * Math.sin(i * 7));
                circle(ctx, PX + Math.cos(a) * (R + 6), PY + Math.sin(a) * (R + 6), 10 + ov * 0.5);
                ctx.fill();
              }
            }
            ctx.fillStyle = raw;
            circle(ctx, cx, cy, r);
            ctx.fill();
            ctx.fillStyle = 'rgba(255,255,255,' + (0.1 + Math.min(0.2, M.fill * 0.15)) + ')';
            circle(ctx, cx - r * 0.25, cy - r * 0.3, r * 0.45);
            ctx.fill();
            ctx.strokeStyle = 'rgba(255,255,255,0.35)';
            ctx.lineWidth = 3;
            circle(ctx, cx, cy, Math.max(1, r - 5));
            ctx.stroke();
            return;
          }
          if (M.fold === 0 && M.rot === 0) {
            var sc = 1 + 0.07 * M.cakeLift,
              ly = y - M.cakeLift * 34;
            if (M.cakeLift > 0) {
              ctx.fillStyle = 'rgba(0,0,0,' + 0.25 * M.cakeLift + ')';
              ctx.beginPath();
              ctx.ellipse(PX + 14, y + 24, R * 1.02, R * 0.98, 0, 0, 6.283);
              ctx.fill();
            }
            drawTopAt(PX, ly, sc);
            if (M.surface === 'pan')
              for (var k = 0; k < M.bubbles.length; k++) {
                var b = M.bubbles[k],
                  g = b.t / b.life,
                  br = b.r * (0.4 + g * 0.9);
                ctx.fillStyle = 'rgba(255,250,225,0.55)';
                circle(ctx, PX + b.x, PY + b.y, br);
                ctx.fill();
                ctx.fillStyle = 'rgba(255,255,255,0.8)';
                circle(ctx, PX + b.x - br * 0.35, PY + b.y - br * 0.35, br * 0.3);
                ctx.fill();
              }
            if (M.surface === 'pan' && M.bigs.length)
              M.bigs.forEach(function (b) {
                var g = b.t / b.life,
                  pop = eBack(clamp(b.t / 0.22, 0, 1)),
                  rr0 = b.r * pop * (1 + Math.sin(TM * 9 + b.x) * 0.05),
                  al = g > 0.8 ? (1 - g) / 0.2 : 1;
                ctx.globalAlpha = clamp(al, 0, 1);
                ctx.fillStyle = 'rgba(255,224,122,0.28)';
                circle(ctx, PX + b.x, PY + b.y, rr0 * 1.3);
                ctx.fill();
                ctx.fillStyle = 'rgba(255,250,225,0.82)';
                circle(ctx, PX + b.x, PY + b.y, rr0);
                ctx.fill();
                ctx.fillStyle = 'rgba(255,255,255,0.95)';
                circle(ctx, PX + b.x - rr0 * 0.35, PY + b.y - rr0 * 0.38, rr0 * 0.28);
                ctx.fill();
                ctx.strokeStyle = '#ffc83d';
                ctx.lineWidth = 5;
                ctx.beginPath();
                ctx.arc(PX + b.x, PY + b.y, rr0 + 6, -1.5708, -1.5708 + 6.283 * (1 - g));
                ctx.stroke();
                ctx.globalAlpha = 1;
              });
            if (step === 'lift' && M.liftAnim < 0) {
              var lp = M.liftProg;
              if (lp > 0) {
                ctx.fillStyle = 'rgba(80,40,10,0.25)';
                ctx.fillRect(PX - R, PY + R - 16 - lp * 12, 2 * R, 4);
              }
            }
            return;
          }
          if (M.rot === 0) {
            // folding
            ctx.save();
            ctx.beginPath();
            ctx.rect(PX - R - 4, PY - R - 4, R + 4, 2 * R + 8);
            ctx.clip();
            drawTopAt(PX, PY, 1);
            ctx.restore();
            var c = Math.cos(M.fold * Math.PI);
            ctx.save();
            ctx.translate(PX, PY);
            ctx.scale(c === 0 ? 0.001 : c, 1);
            ctx.beginPath();
            ctx.rect(0, -R - 4, R + 4, 2 * R + 8);
            ctx.clip();
            if (c >= 0) drawTopAt(0, 0, 1);
            else ctx.drawImage(crustCv, -R, -R, 2 * R, 2 * R);
            ctx.fillStyle = 'rgba(0,0,0,' + (1 - Math.abs(c)) * 0.35 + ')';
            circle(ctx, 0, 0, R);
            ctx.fill();
            ctx.restore();
            return;
          }
          drawHalfMoon();
        }
        function halfMoonPiece(a, b, off) {
          ctx.save();
          ctx.translate(PX + off, M.cakeY);
          ctx.beginPath();
          ctx.rect(a, -R - 4, b - a, R + 8);
          ctx.clip();
          ctx.save();
          ctx.rotate(M.rot);
          ctx.beginPath();
          ctx.rect(-R - 4, -R - 4, R + 4, 2 * R + 8);
          ctx.clip();
          ctx.drawImage(crustCv, -R, -R, 2 * R, 2 * R);
          ctx.restore();
          ctx.restore();
        }
        function drawHalfMoon() {
          var N = brief.pieces;
          var mainCol = (function () {
            var best = null,
              bv = 0;
            for (var k in M.tops)
              if (M.tops[k] > bv) {
                bv = M.tops[k];
                best = k;
              }
            var d = best ? TOPS[best] : null;
            return d ? d.col || d.cols[0] : '#ffe07a';
          })();
          // shadow
          ctx.fillStyle = 'rgba(60,30,10,0.25)';
          ctx.beginPath();
          ctx.ellipse(PX + 8, M.cakeY + 8, R, 14, 0, 0, 6.283);
          ctx.fill();
          if (
            step === 'box' ||
            step === 'serve' ||
            step === 'eat' ||
            step === 'result' ||
            step === 'leave'
          )
            return;
          var bounds = [-R].concat(M.cuts, [R]);
          var sep = M.sepT >= 0 ? eBack(M.sepT) : 0;
          var cnt = bounds.length - 1;
          for (var i = 0; i < cnt; i++) {
            var off = (i - (cnt - 1) / 2) * 12 * sep;
            halfMoonPiece(bounds[i], bounds[i + 1], off);
            if (sep > 0) {
              // cut faces
              [bounds[i], bounds[i + 1]].forEach(function (bx, side) {
                if (Math.abs(bx) >= R - 1) return;
                var h = halfTop(bx),
                  fx = PX + off + bx + (side ? -6 : 0);
                ctx.fillStyle = BATTERS[M.batter].sponge;
                ctx.fillRect(fx, M.cakeY - h + 4, 6, h - 6);
                ctx.fillStyle = mainCol;
                ctx.fillRect(fx, M.cakeY - h * 0.55, 6, 7);
              });
            }
          }
          // filling peek along the flat edge
          ctx.fillStyle = mainCol;
          ctx.globalAlpha = 0.9;
          for (i = 0; i < 12; i++) {
            var x = PX - R + 20 + (i * (2 * R - 40)) / 11;
            circle(ctx, x, M.cakeY - 1, 2.5 + Math.abs(Math.sin(i * 3.1)) * 2);
            ctx.fill();
          }
          ctx.globalAlpha = 1;
          // cut lines (before separation)
          if (sep === 0)
            M.cuts.forEach(function (cx) {
              var h = halfTop(cx);
              ctx.strokeStyle = 'rgba(70,30,5,0.75)';
              ctx.lineWidth = 3;
              ctx.beginPath();
              ctx.moveTo(PX + cx, M.cakeY - h + 2);
              ctx.lineTo(PX + cx, M.cakeY - 2);
              ctx.stroke();
              ctx.strokeStyle = 'rgba(255,230,160,0.8)';
              ctx.lineWidth = 1.5;
              ctx.beginPath();
              ctx.moveTo(PX + cx + 2.5, M.cakeY - h + 4);
              ctx.lineTo(PX + cx + 2.5, M.cakeY - 3);
              ctx.stroke();
            });
          // knife draft trail
          if (M.draft && M.draft.armed) {
            ctx.strokeStyle = 'rgba(255,255,255,0.6)';
            ctx.lineWidth = 4;
            ctx.setLineDash([10, 8]);
            ctx.beginPath();
            ctx.moveTo(M.draft.x0, M.draft.y0);
            ctx.lineTo(M.draft.x, M.draft.y);
            ctx.stroke();
            ctx.setLineDash([]);
          }
        }
        function drawCutGuides() {
          var N = brief.pieces;
          ctx.setLineDash([8, 10]);
          ctx.strokeStyle = 'rgba(255,255,255,0.55)';
          ctx.lineWidth = 3;
          for (var j = 1; j < N; j++) {
            var x = -R + (j * 2 * R) / N;
            var h = halfTop(x);
            ctx.beginPath();
            ctx.moveTo(PX + x, M.cakeY - h - 24);
            ctx.lineTo(PX + x, M.cakeY + 20);
            ctx.stroke();
          }
          ctx.setLineDash([]);
        }
        function drawLid() {
          // the lid slides in from the right and out to the left at pan height, fading at both ends, so it never
          // crosses the order card or the top bar
          var t = stepT,
            a = 1,
            x = PX,
            y = PY - 10;
          if (t < 0.35) {
            x = lerp(PX + 420, PX, eOut(t / 0.35));
            a = clamp(t / 0.2, 0, 1);
          } else if (t < 1.3) y = PY - 10 + Math.sin(t * 40) * (t < 0.6 ? 4 : 1);
          else {
            var k = clamp((t - 1.3) / 0.45, 0, 1);
            x = lerp(PX, PX - 420, eIn(k));
            a = clamp(1 - k / 0.7, 0, 1);
          }
          if (a <= 0) return;
          ctx.globalAlpha = a;
          drawCached(lidCvs, x, y);
          ctx.globalAlpha = 1;
        }
        function drawGauge(v, zones, label) {
          var rad = RIM + 22,
            a0 = -Math.PI * 0.8,
            a1 = -Math.PI * 0.2;
          ctx.lineCap = 'butt';
          ctx.strokeStyle = 'rgba(30,15,5,0.7)';
          ctx.lineWidth = 24;
          ctx.beginPath();
          ctx.arc(PX, PY, rad, a0 - 0.02, a1 + 0.02);
          ctx.stroke();
          zones.forEach(function (z) {
            ctx.strokeStyle = z[2];
            ctx.lineWidth = 15;
            ctx.beginPath();
            ctx.arc(PX, PY, rad, lerp(a0, a1, z[0]), lerp(a0, a1, z[1]));
            ctx.stroke();
          });
          var a = lerp(a0, a1, clamp(v, 0, 1)),
            nx = PX + Math.cos(a) * rad,
            ny = PY + Math.sin(a) * rad;
          ctx.fillStyle = '#fff';
          circle(ctx, nx, ny, 15);
          ctx.fill();
          ctx.strokeStyle = COL.ink;
          ctx.lineWidth = 4;
          circle(ctx, nx, ny, 15);
          ctx.stroke();
          if (label)
            txt(label, PX, PY - rad + 42, 20, 'rgba(255,255,255,0.9)', {
              stroke: 'rgba(40,20,5,0.8)',
              sw: 5,
            });
        }
        function drawPct(v) {
          var w = 300,
            x = PX - w / 2,
            y = PY + RIM + 14;
          ctx.fillStyle = 'rgba(40,20,5,0.55)';
          rr(ctx, x, y, w, 18, 9);
          ctx.fill();
          ctx.fillStyle = v >= 0.74 ? '#ffe07a' : '#fff3c4';
          rr(ctx, x + 3, y + 3, (w - 6) * clamp(v, 0, 1), 12, 6);
          ctx.fill();
          txt(Math.round(clamp(v, 0, 1) * 100) + '%', x + w + 34, y + 9, 22, '#fff', {
            stroke: COL.ink,
            sw: 5,
          });
        }
        function drawFoldHandle() {
          var x = FOLD_HX - M.fold * 2 * R,
            y = PY,
            pulse = 1 + Math.sin(TM * 6) * 0.08;
          ctx.save();
          ctx.translate(x, y);
          ctx.scale(pulse, pulse);
          ctx.fillStyle = 'rgba(0,0,0,0.25)';
          circle(ctx, 3, 5, 36);
          ctx.fill();
          ctx.fillStyle = '#ffd24a';
          circle(ctx, 0, 0, 36);
          ctx.fill();
          ctx.strokeStyle = COL.ink;
          ctx.lineWidth = 4;
          circle(ctx, 0, 0, 36);
          ctx.stroke();
          ctx.fillStyle = COL.ink;
          ctx.beginPath();
          ctx.moveTo(-20, 0);
          ctx.lineTo(4, -18);
          ctx.lineTo(4, -7);
          ctx.lineTo(18, -7);
          ctx.lineTo(18, 7);
          ctx.lineTo(4, 7);
          ctx.lineTo(4, 18);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        }
        function drawBoxStage() {
          if (step === 'box') {
            var t = stepT;
            var sIn = eBack(clamp(t / 0.35, 0, 1));
            var shrink = 1 - eIn(clamp((t - 0.25) / 0.5, 0, 1));
            drawBox(PX, PY + 20, sIn, 0, 0);
            if (shrink > 0) {
              ctx.save();
              ctx.translate(PX, lerp(M.cakeY, PY + 20, 1 - shrink));
              ctx.scale(shrink * 0.9 + 0.1, shrink * 0.9 + 0.1);
              ctx.translate(-PX, -M.cakeY);
              if (M.dish === 'banh' || M.dish === 'puri') {
                if (sliceCv) ctx.drawImage(sliceCv, PX - 230, M.cakeY - 123, 460, 246);
              } else {
                var bounds = [-R].concat(M.cuts, [R]);
                for (var i = 0; i < bounds.length - 1; i++)
                  halfMoonPiece(bounds[i], bounds[i + 1], (i - (bounds.length - 2) / 2) * 12);
              }
              ctx.restore();
            }
            var lid = eOut(clamp((t - 0.72) / 0.35, 0, 1));
            if (lid > 0) drawBox(PX, PY + 20, 1, lid, 0);
            return;
          }
          var bx = M.box.x,
            by = M.box.y;
          if (step === 'serve' && !M.boxDrag) by += Math.sin(TM * 4) * 4;
          drawBox(
            bx,
            by,
            M.box.s * (M.boxDrag ? 1.05 : 1),
            1,
            M.boxDrag ? Math.sin(TM * 8) * 0.03 : 0
          );
        }
        function drawHeld() {
          if (!P.down || !grabbed) return;
          var x = P.x,
            y = P.y;
          switch (grabbed) {
            case 'jug':
              var jx = x + 60,
                jy = y - 170,
                lipX = jx - 62,
                lipY = jy - 46;
              if (M.pouring) {
                var r = pourRadius(),
                  t = r / R,
                  cx = lerp(M.bx, PX, t),
                  cy = lerp(M.by, PY, t);
                var tx = clamp(x, cx - r * 0.7, cx + r * 0.7),
                  ty = clamp(y, cy - r * 0.7, cy + r * 0.7);
                ctx.strokeStyle = BATTERS[M.batter].raw;
                ctx.lineWidth = 16;
                ctx.lineCap = 'round';
                ctx.beginPath();
                ctx.moveTo(lipX, lipY);
                ctx.quadraticCurveTo(lipX - 10, (lipY + ty) / 2, tx, ty);
                ctx.stroke();
                ctx.strokeStyle = 'rgba(255,255,255,0.35)';
                ctx.lineWidth = 5;
                ctx.beginPath();
                ctx.moveTo(lipX - 3, lipY);
                ctx.quadraticCurveTo(lipX - 13, (lipY + ty) / 2, tx - 3, ty);
                ctx.stroke();
                ctx.strokeStyle = 'rgba(255,255,255,0.5)';
                ctx.lineWidth = 3;
                circle(ctx, tx, ty, 16 + Math.sin(TM * 20) * 4);
                ctx.stroke();
              }
              drawJug(jx, jy, 1.7, BATTERS[M.batter].raw, M.pouring ? -0.95 : -0.3);
              break;
            case 'shaker':
              drawShaker(
                x,
                y - 78,
                1.2,
                Math.PI + Math.sin(TM * 30) * clamp(P.speed / 900, 0.08, 0.35)
              );
              break;
            case 'spatula':
              drawSpatula(x, y, 1.3, (-Math.PI / 2) * (x > PX ? -1 : 1) * 0.0 + 0.2);
              break;
            case 'butter':
              drawButter(x, y - 6, 1.2, Math.sin(TM * 12) * 0.1);
              break;
            case 'top':
              if (!M.activeTop) break;
              var d = TOPS[M.activeTop];
              if (d.kind === 'grate')
                drawTopTool(
                  M.activeTop,
                  x,
                  y - 70,
                  1.3,
                  Math.sin(TM * 25) * clamp(P.speed / 1200, 0, 0.25)
                );
              else if (d.kind === 'drizzle') {
                ctx.strokeStyle = d.col;
                ctx.lineWidth = 6;
                ctx.lineCap = 'round';
                ctx.beginPath();
                ctx.moveTo(x + 4, y - 50);
                ctx.lineTo(x, y);
                ctx.stroke();
                drawTopTool(M.activeTop, x + 20, y - 96, 1.2, Math.PI * 0.85);
              } else
                drawTopTool(
                  M.activeTop,
                  x,
                  y - 82,
                  1.2,
                  Math.PI + Math.sin(TM * 28) * clamp(P.speed / 900, 0.06, 0.3)
                );
              break;
            case 'knife':
              drawKnife(x, y - 50, 1.3, Math.PI);
              break;
            case 'ing':
              if (M.activeIng) drawPuriIcon(M.activeIng, x, y - 40, 1.3);
              break;
            case 'pani':
              drawJug(x + 50, y - 110, 1.4, '#7fc26a', M.pourI >= 0 ? -0.9 : -0.3);
              break;
          }
        }
        function captionFor() {
          switch (step) {
            case 'bm_slice':
              return [T('bm_slice'), T('bm_slice2')];
            case 'pp_crack':
              return [T('pp_crack'), T('pp_crack2')];
            case 'pp_fill':
              return [T('pp_fill'), T('pp_fill2')];
            case 'pp_pour':
              return [T('pp_pour'), T('pp_pour2')];
            case 'batter':
              return [T('s_batter'), brief.batter ? T('batterof', { b: IT(brief.batter) }) : ''];
            case 'pour':
              return [T('s_pour'), T('s_pour2')];
            case 'bubble':
              return M.p < sugarZone()[0] - 0.08 && M.pSugar === null
                ? [T('s_wait'), T('s_wait2')]
                : [T('s_sugar'), T('s_sugar2')];
            case 'cook':
              return [T('s_cook'), ''];
            case 'lift':
              return [T('s_lift'), T('s_lift2')];
            case 'butter':
              if (M.dish === 'banh')
                return [
                  T('bm_spread'),
                  T('bm_spread2') +
                    '  ·  ' +
                    Math.round(clamp(M.butterCov / 0.985, 0, 1) * 100) +
                    '%',
                ];
              return [
                T('s_butter'),
                T('s_butter2') + '  ·  ' + Math.round(clamp(M.butterCov / 0.985, 0, 1) * 100) + '%',
              ];
            case 'topping':
              if (foldReady() && requiredDone()) return [T('s_fold2'), T('s_fold')];
              if (M.dish === 'telur' && !foldReady()) return [T('t_fill'), T('t_fill2')];
              if (M.dish === 'banh')
                return foldReady() && requiredDone()
                  ? [T('bm_close'), T('bm_close2')]
                  : [T('bm_fill'), T('bm_fill2')];
              if (M.activeTop && TOPS[M.activeTop].kind === 'grate')
                return [T('s_grate'), T('s_top2')];
              return [T('s_top'), foldReady() ? T('s_fold') : T('s_top2')];
            case 'rotate':
              return [T('s_fold'), ''];
            case 'cut':
              return [T('s_cut', { n: brief.pieces }), T('s_cut2')];
            case 'reveal':
              return null;
            case 'box':
            case 'serve':
              return [T('s_serve'), ''];
          }
          return null;
        }
        function requiredDone() {
          if (brief.kind === 'surprise') {
            var n = 0;
            for (var k in M.tops) if (M.tops[k] >= 15) n++;
            return n >= 2;
          }
          return brief.tops.every(function (t) {
            return (M.tops[t] || 0) >= needFor(t);
          });
        }
        function drawCaption() {
          var c = captionFor();
          if (!c) return;
          var main = c[0],
            sub = c[1],
            y = 1036,
            hasSub = !!sub;
          ctx.font = font(30, 800);
          var w1 = ctx.measureText(main).width;
          ctx.font = font(21, 700);
          var w2 = sub ? ctx.measureText(sub).width : 0;
          var w = clamp(Math.max(w1, w2) + 56, 280, 690),
            h = hasSub ? 76 : 56;
          var urgent = step === 'bubble' && M.p >= sugarZone()[0] - 0.08 && M.pSugar === null;
          ctx.fillStyle = urgent ? 'rgba(30,140,80,0.92)' : 'rgba(45,22,8,0.82)';
          rr(ctx, 360 - w / 2, y - h / 2, w, h, 26);
          ctx.fill();
          if (urgent) {
            ctx.strokeStyle = 'rgba(255,255,255,' + (0.5 + 0.5 * Math.sin(TM * 10)) + ')';
            ctx.lineWidth = 3;
            rr(ctx, 360 - w / 2, y - h / 2, w, h, 26);
            ctx.stroke();
          }
          txt(main, 360, hasSub ? y - 13 : y + 1, 30, '#ffffff', { max: w - 40 });
          if (hasSub) txt(sub, 360, y + 22, 21, '#ffe2a8', { w: 700, max: w - 40 });
          // step dots
          var cur = STEP_TRACK[step];
          if (cur === undefined) return;
          if (step === 'topping' && M.fold > 0) cur = 5;
          var n = TRACK.length,
            gx = 360 - (n - 1) * 13;
          for (var i = 0; i < n; i++) {
            var on = i < cur,
              now = i === cur;
            ctx.fillStyle = now ? '#ffd24a' : on ? '#fff3d0' : 'rgba(255,255,255,0.28)';
            circle(ctx, gx + i * 26, 1086, now ? 7 : 5);
            ctx.fill();
          }
        }
        // ---------- COUNTER PROPS (tall phones, cached) ----------
        var propsCvs = null,
          PROPS_H = 104;
        function buildProps() {
          propsCvs = mkCanvas(W * CQ, PROPS_H * CQ);
          var keep = ctx;
          ctx = propsCvs.getContext('2d');
          ctx.scale(CQ, CQ);
          var base = PROPS_H - 14;
          // ledge the props stand on
          ctx.fillStyle = '#a8683a';
          ctx.fillRect(0, base, W, 10);
          ctx.fillStyle = 'rgba(255,255,255,0.2)';
          ctx.fillRect(0, base + 1, W, 3);
          ctx.fillStyle = 'rgba(0,0,0,0.28)';
          ctx.fillRect(0, base + 10, W, 4);
          function shadow(x, w) {
            ctx.fillStyle = 'rgba(0,0,0,0.25)';
            ctx.beginPath();
            ctx.ellipse(x, base, w, 6, 0, 0, Math.PI * 2);
            ctx.fill();
          }
          function jar(x, w, h, fill, lid, bits) {
            shadow(x, w * 0.6);
            ctx.fillStyle = 'rgba(230,245,255,0.35)';
            rr(ctx, x - w / 2, base - h, w, h, 12);
            ctx.fill();
            ctx.fillStyle = fill;
            rr(ctx, x - w / 2 + 5, base - h * 0.62, w - 10, h * 0.62 - 5, 8);
            ctx.fill();
            if (bits) {
              ctx.fillStyle = bits;
              for (var k = 0; k < 9; k++) ctx.fillRect(x - w / 2 + 10 + ((k * 13) % (w - 22)), base - h * 0.55 + ((k * 7) % (h * 0.45)), 6, 3);
            }
            ctx.strokeStyle = 'rgba(255,255,255,0.55)';
            ctx.lineWidth = 3;
            rr(ctx, x - w / 2, base - h, w, h, 12);
            ctx.stroke();
            ctx.fillStyle = lid;
            rr(ctx, x - w / 2 - 3, base - h - 12, w + 6, 16, 6);
            ctx.fill();
            ctx.fillStyle = 'rgba(255,255,255,0.3)';
            ctx.fillRect(x - w / 2 + 6, base - h - 9, w - 12, 3);
            ctx.fillStyle = 'rgba(255,255,255,0.35)';
            ctx.fillRect(x - w / 2 + 7, base - h + 8, 5, h - 20);
          }
          function bowl(x, w, fill, bits) {
            shadow(x, w * 0.55);
            ctx.fillStyle = fill;
            ctx.beginPath();
            ctx.ellipse(x, base - 34, w / 2 - 6, 12, 0, 0, Math.PI * 2);
            ctx.fill();
            for (var k = 0; k < 7; k++) {
              ctx.fillStyle = bits;
              ctx.fillRect(x - w / 2 + 12 + k * ((w - 30) / 6), base - 40 + (k % 3) * 4, 7, 3);
            }
            var g = ctx.createLinearGradient(0, base - 34, 0, base);
            g.addColorStop(0, '#f2f6fb');
            g.addColorStop(1, '#b9c6d6');
            ctx.fillStyle = g;
            ctx.beginPath();
            ctx.moveTo(x - w / 2, base - 34);
            ctx.quadraticCurveTo(x - w / 2 + 4, base, x, base - 2);
            ctx.quadraticCurveTo(x + w / 2 - 4, base, x + w / 2, base - 34);
            ctx.closePath();
            ctx.fill();
            ctx.fillStyle = '#2e7fd6';
            ctx.fillRect(x - w / 2 + 8, base - 26, w - 16, 4);
          }
          // stacked takeaway boxes
          shadow(86, 56);
          drawBox(86, base - 30, 0.3, 1, 0);
          drawBox(92, base - 62, 0.28, 1, -0.05);
          jar(206, 58, 74, '#fbf7ee', '#d8392b');
          bowl(318, 104, '#ffe07a', '#f0b429');
          jar(430, 54, 66, '#4a2a18', '#1e9a57', '#e8c79a');
          bowl(540, 96, '#f4efe2', '#d9c9a6');
          // condensed-milk can
          shadow(648, 30);
          var cg = ctx.createLinearGradient(626, 0, 670, 0);
          cg.addColorStop(0, '#9aa7b5');
          cg.addColorStop(0.45, '#eef2f6');
          cg.addColorStop(1, '#8e9aa8');
          ctx.fillStyle = cg;
          rr(ctx, 626, base - 62, 44, 62, 6);
          ctx.fill();
          ctx.fillStyle = '#2e7fd6';
          ctx.fillRect(626, base - 48, 44, 26);
          ctx.fillStyle = '#fff';
          ctx.beginPath();
          ctx.arc(648, base - 35, 8, 0, Math.PI * 2);
          ctx.fill();
          ctx = keep;
        }
        function drawCounterProps() {
          // only where the tall-phone counter has room under the tray; decoration only, takes no taps
          var trayBot = 0;
          for (var i = 0; i < shelf.length; i++) trayBot = Math.max(trayBot, shelf[i].y + shelf[i].h + 6);
          var top = H + OY - 8 - PROPS_H;
          if (top < Math.max(trayBot, 1246 + SHY) + 2) return;
          if (!propsCvs) buildProps();
          ctx.drawImage(propsCvs, 0, top, W, PROPS_H);
        }
        function drawShelf() {
          for (var i = 0; i < shelf.length; i++) {
            var s = shelf[i],
              id = s.id,
              sel = false,
              held = false,
              cx = s.x + s.w / 2,
              cy = s.y + s.h / 2 - (s.w > 100 ? 10 : 6),
              sc = s.w / 112;
            if (id.indexOf('top:') === 0) {
              var t = id.slice(4);
              sel = M.activeTop === t;
              held = sel && grabbed === 'top' && P.down;
            }
            if (id.indexOf('bat:') === 0)
              sel = step === 'batter' ? brief.batter === id.slice(4) : true;
            if (id.indexOf('ing:') === 0) {
              sel = M.activeIng === id.slice(4);
              held = sel && grabbed === 'ing' && P.down;
            }
            var lift = sel ? -6 : 0;
            ctx.fillStyle = 'rgba(0,0,0,0.3)';
            rr(ctx, s.x + 3, s.y + 6, s.w, s.h, 18);
            ctx.fill();
            ctx.fillStyle = sel ? '#fff7d6' : '#f6e6c8';
            rr(ctx, s.x, s.y + lift, s.w, s.h, 18);
            ctx.fill();
            ctx.strokeStyle = sel ? '#ffb300' : '#b98652';
            ctx.lineWidth = sel ? 5 : 3;
            rr(ctx, s.x, s.y + lift, s.w, s.h, 18);
            ctx.stroke();
            var toolHeld =
              P.down &&
              ((grabbed === 'shaker' && id === 'shaker') ||
                (grabbed === 'spatula' && id === 'spatula') ||
                (grabbed === 'butter' && id === 'butter') ||
                (grabbed === 'knife' && id === 'knife') ||
                held ||
                (grabbed === 'jug' && id.indexOf('bat:') === 0) ||
                (grabbed === 'pani' && id === 'pani'));
            ctx.globalAlpha = toolHeld ? 0.3 : 1;
            var iy = cy + lift;
            if (s.w < 100) iy -= 3;
            if (id.indexOf('bat:') === 0) drawJug(cx, iy, 0.8 * sc, BATTERS[id.slice(4)].raw, 0);
            else if (id === 'shaker') drawShaker(cx, iy + 4, 0.95 * sc, 0);
            else if (id === 'spatula') drawSpatula(cx, iy + 4, 0.6 * sc, 0.5);
            else if (id === 'butter') drawButter(cx, iy + 4, 0.8 * sc, 0);
            else if (id === 'knife') drawKnife(cx, iy + 6, 0.55 * sc, 0.6);
            else if (id.indexOf('top:') === 0) drawTopTool(id.slice(4), cx, iy + 2, 0.78 * sc, 0);
            else if (id.indexOf('ing:') === 0) drawPuriIcon(id.slice(4), cx, iy + 2, 1.15 * sc);
            else if (id === 'pani') drawJug(cx, iy, 0.8 * sc, '#7fc26a', 0);
            ctx.globalAlpha = 1;
            var label =
              id.indexOf('bat:') === 0
                ? IT(id.slice(4))
                : id.indexOf('top:') === 0 || id.indexOf('ing:') === 0
                  ? IT(id.slice(4))
                  : id === 'pani'
                    ? IT('pp_pani')
                    : '';
            if (label) {
              var lfs = s.w > 100 ? 16 : 13,
                ll = wrapLines(label, s.w - 8, lfs, 800);
              if (ll.length > 1) {
                lfs = 12.5;
                ll = wrapLines(label, s.w - 6, lfs, 800).slice(0, 2);
              }
              if (ll.length > 1) {
                txt(ll[0], cx, s.y + s.h - 23 + lift, lfs, COL.ink, { max: s.w - 6 });
                txt(ll[1], cx, s.y + s.h - 10 + lift, lfs, COL.ink, { max: s.w - 6 });
              } else txt(label, cx, s.y + s.h - 13 + lift, lfs, COL.ink, { max: s.w - 8 });
            }
            if (
              id.indexOf('top:') === 0 &&
              brief.kind !== 'surprise' &&
              brief.tops.indexOf(id.slice(4)) >= 0
            ) {
              var tt = id.slice(4),
                done = (M.tops[tt] || 0) >= needFor(tt),
                pr = clamp((M.tops[tt] || 0) / needFor(tt), 0, 1);
              var bx = s.x + s.w - 8,
                by = s.y + 8 + lift;
              ctx.fillStyle = done ? '#1e9a57' : '#d8392b';
              circle(ctx, bx, by, 14);
              ctx.fill();
              if (!done && pr > 0) {
                ctx.strokeStyle = '#ffd24a';
                ctx.lineWidth = 4;
                ctx.beginPath();
                ctx.arc(bx, by, 14, -Math.PI / 2, -Math.PI / 2 + pr * 6.283);
                ctx.stroke();
              }
              txt(done ? '✓' : '★', bx, by + 1, 16, '#fff');
            }
          }
        }
        function drawReveal() {
          var t = stepT,
            a = clamp(t / 0.3, 0, 1);
          ctx.fillStyle = 'rgba(20,8,2,' + 0.62 * a + ')';
          ctx.fillRect(0, -OY, W, H + 2 * OY);
          // rays
          ctx.save();
          ctx.translate(360, 640);
          ctx.rotate(TM * 0.3);
          ctx.globalAlpha = 0.18 * a;
          ctx.fillStyle = '#ffe07a';
          for (var i = 0; i < 12; i++) {
            ctx.rotate(Math.PI / 6);
            ctx.beginPath();
            ctx.moveTo(0, 0);
            ctx.lineTo(-60, -620);
            ctx.lineTo(60, -620);
            ctx.closePath();
            ctx.fill();
          }
          ctx.restore();
          ctx.globalAlpha = 1;
          var s = eBack(clamp(t / 0.55, 0, 1));
          var sw = 620 * s,
            sh = (sw * 300) / 560;
          if (sliceCv && s > 0.01) ctx.drawImage(sliceCv, 360 - sw / 2, 660 - sh / 2, sw, sh);
          var tm =
            M.dish === 'manis' ? sugarTiming(M.pSugar === null ? 1.35 : M.pSugar) : M.revQ || 0.8;
          var key =
            M.dish === 'manis'
              ? tm >= 0.95
                ? 'rev1'
                : tm >= 0.7
                  ? 'rev2'
                  : 'rev3'
              : tm >= 0.85
                ? 'rvd1'
                : tm >= 0.65
                  ? 'rvd2'
                  : 'rvd3';
          var ts = eBack(clamp((t - 0.2) / 0.4, 0, 1));
          ctx.save();
          ctx.translate(360, 420);
          ctx.scale(ts, ts);
          ctx.rotate(-0.04);
          txt(T(key), 0, 0, 58, '#ffd84a', { stroke: '#5c1209', sw: 12, max: 660 });
          ctx.restore();
          if (t > 0.8)
            txt(
              T('s_tap'),
              360,
              900,
              28,
              'rgba(255,255,255,' + (0.6 + 0.4 * Math.sin(TM * 5)) + ')',
              { stroke: 'rgba(0,0,0,0.5)', sw: 5 }
            );
        }
        var AXN = {
          manis: ['ax_sar', 'ax_but', 'ax_top', 'ax_cut'],
          telur: ['ax_pour', 'ax_spread', 'ax_top', 'ax_cut'],
          banh: ['ax_slice', 'ax_pate', 'ax_top', 'ax_close'],
          puri: ['ax_crack', 'ax_fill', 'ax_pani', 'ax_plate'],
        };
        function drawResult() {
          var t = RES.t,
            a = clamp(t / 0.25, 0, 1);
          ctx.fillStyle = 'rgba(20,8,2,' + 0.55 * a + ')';
          ctx.fillRect(0, -OY, W, H + 2 * OY);
          var s = eBack(clamp(t / 0.45, 0, 1));
          ctx.save();
          ctx.translate(360, 640);
          ctx.scale(s, s);
          ctx.translate(-360, -640);
          var hasLine2 = RES.streak >= 2 || !!RES.lvup;
          var extraH = RES.coach && hasLine2 ? 56 : 0;
          var x = 60,
            y = 250 - extraH / 2,
            w = 600,
            h = 740 + extraH;
          ctx.fillStyle = 'rgba(0,0,0,0.3)';
          rr(ctx, x + 6, y + 12, w, h, 40);
          ctx.fill();
          ctx.fillStyle = '#fff8ea';
          rr(ctx, x, y, w, h, 40);
          ctx.fill();
          ctx.fillStyle = '#d8392b';
          rr(ctx, x, y, w, 120, 40);
          ctx.fill();
          ctx.fillRect(x, y + 80, w, 40);
          txt(RES.head, 360, y + 62, 56, '#ffe07a', { stroke: '#6e140e', sw: 10, max: w - 60 });
          // stars
          for (var i = 0; i < 3; i++) {
            var st = clamp((t - 0.35 - i * 0.18) / 0.3, 0, 1),
              on = i < RES.stars;
            drawStar(
              360 + (i - 1) * 90,
              y + 180 - (i === 1 ? 14 : 0),
              38 * (on ? eBack(st) : 1),
              on && st > 0 ? '#ffc83d' : '#e8dcc6'
            );
          }
          if (t > 2.6) drawSharePill(580, y + 180);
          if (RES.recipe && t > 0.9) drawRecipeSeal(x + 92, y + 180, clamp((t - 0.9) / 0.4, 0, 1));
          var names = AXN[RES.dish || 'manis'].map(function (k) {
              return T(k);
            }),
            cols = ['#f2b233', '#ffd84a', '#ff7a59', '#4ab3a0'];
          for (i = 0; i < 4; i++) {
            var yy = y + 270 + i * 76,
              pr = clamp((t - 0.5 - i * 0.35) / 0.35, 0, 1),
              v = RES.axes[i] * eOut(pr);
            txt(names[i], x + 44, yy, 28, COL.ink, { align: 'left', max: 196, ra: x + 240 });
            ctx.fillStyle = '#efe2cb';
            rr(ctx, x + 250, yy - 14, 230, 28, 14);
            ctx.fill();
            ctx.fillStyle = cols[i];
            if (v > 0.3) {
              rr(ctx, x + 250, yy - 14, (230 * v) / 25, 28, 14);
              ctx.fill();
            }
            txt(Math.round(v) + '', x + 530, yy, 28, COL.ink, { align: 'center' });
          }
          var tp = clamp((t - 1.9) / 0.4, 0, 1);
          var yy2 = y + 590;
          txt(T('score') + ': ' + Math.round(RES.total * eOut(tp)), 250, yy2, 38, COL.ink, {
            max: 300,
          });
          drawCoin(470, yy2, 1.2);
          txt('+' + Math.round(RES.tip * eOut(tp)), 540, yy2, 38, '#c98a14', {
            stroke: '#fff',
            sw: 4,
          });
          if (t > 1.6)
            txt('“' + RES.quote + '”', 360, y + 648, 25, '#7a4a26', { w: 700, max: w - 50 });
          if (t > 2.3 && (RES.streak >= 2 || RES.lvup)) {
            var line2 =
              (RES.streak >= 2
                ? '🔥 ' +
                  T('streak', { n: RES.streak }) +
                  (RES.sb > 0 ? ' +' + Math.round(RES.sb * 100) + '%' : '')
                : '') +
              (RES.lvup
                ? (RES.streak >= 2 ? '   ' : '') +
                  '⭐ ' +
                  T('lvup', { n: RES.lvup.n, c: RES.lvup.c })
                : '');
            var k2 = eBack(clamp((t - 2.3) / 0.35, 0, 1));
            ctx.save();
            ctx.translate(360, y + 700);
            ctx.scale(k2, k2);
            ctx.fillStyle = '#ffedb8';
            rr(ctx, -270, -24, 540, 48, 24);
            ctx.fill();
            txt(line2, 0, 1, 24, '#b5540c', { max: 520 });
            ctx.restore();
          }
          if (RES.coach && t > 2.5) {
            var cy3 = y + (hasLine2 ? 756 : 700),
              k3 = eBack(clamp((t - 2.5) / 0.35, 0, 1));
            ctx.save();
            ctx.translate(360, cy3);
            ctx.scale(k3, k3);
            ctx.fillStyle = '#e3f1fb';
            rr(ctx, -270, -24, 540, 48, 24);
            ctx.fill();
            txt('💡 ' + RES.coach, 0, 1, 21, '#1d5f8a', { max: 520, w: 700 });
            ctx.restore();
          }
          ctx.restore();
          if (t > 2.6) {
            txt(
              T('s_tap'),
              360,
              1050,
              30,
              'rgba(255,255,255,' + (0.6 + 0.4 * Math.sin(TM * 5)) + ')',
              { stroke: 'rgba(0,0,0,0.5)', sw: 5 }
            );
            // timer bar under the prompt: it empties as the next customer is about to step up
            var autoNext = cfg('resultAutoNext');
            if (autoNext > 0) {
              var left = clamp(1 - (t - 2.6) / Math.max(0.4, Math.max(3, autoNext) - 2.6), 0, 1);
              ctx.fillStyle = 'rgba(0,0,0,0.35)';
              rr(ctx, 280, 1076, 160, 8, 4);
              ctx.fill();
              if (left > 0) {
                ctx.fillStyle = '#ffd24a';
                rr(ctx, 280, 1076, Math.max(8, 160 * left), 8, 4);
                ctx.fill();
              }
            }
          }
        }
        // small share pill on the result card; the host card shows the game's own thumbnail
        function drawSharePill(cx, cy) {
          if (!PLAY || !LIB || typeof LIB.share !== 'function') return;
          var w = 120,
            h = 48,
            k = eBack(clamp((RES.t - 2.6) / 0.3, 0, 1));
          ctx.save();
          ctx.translate(cx, cy);
          ctx.scale(k, k);
          ctx.fillStyle = '#1e9a57';
          rr(ctx, -w / 2, -h / 2, w, h, 24);
          ctx.fill();
          txt('📤 ' + T('shr'), 0, 1, 20, '#fff', { max: w - 16, w: 700 });
          ctx.restore();
          ui({ x: cx - w / 2 - 8, y: cy - h / 2 - 8, w: w + 16, h: h + 16 }, function () {
            try {
              var pr = LIB.share({
                title: 'Martabak Master',
                text: T('shrtxt', { n: Math.round(RES.total) }),
              });
              if (pr && pr.catch) pr.catch(function () {});
            } catch (e) {}
            log('funnel share score=' + Math.round(RES.total));
          });
        }
        function drawStar(x, y, r, col) {
          ctx.fillStyle = 'rgba(0,0,0,0.15)';
          starPath(x + 3, y + 5, r);
          ctx.fill();
          ctx.fillStyle = col;
          starPath(x, y, r);
          ctx.fill();
          ctx.strokeStyle = shade(col, -0.3);
          ctx.lineWidth = 3;
          starPath(x, y, r);
          ctx.stroke();
        }
        function starPath(x, y, r) {
          ctx.beginPath();
          for (var i = 0; i < 10; i++) {
            var a = -Math.PI / 2 + (i * Math.PI) / 5,
              rr2 = i % 2 ? r * 0.45 : r;
            ctx.lineTo(x + Math.cos(a) * rr2, y + Math.sin(a) * rr2);
          }
          ctx.closePath();
        }

        // ----- GUIDE HAND -----
        function guideSpec() {
          if (!M || overlay) return null;
          switch (step) {
            case 'bm_slice':
              return { type: 'drag', x0: PX - R + 16, y0: PY - 8, x1: PX + R - 12, y1: PY - 8 };
            case 'pp_crack':
              var uc = M.pp.filter(function (q) {
                return !q.crack;
              })[0];
              return uc ? { type: 'tap', x: uc.x, y: uc.y } : null;
            case 'pp_fill':
              var need = ppNeed();
              if (!need) return null;
              if (M.activeIng !== need.ing) {
                var sh2 = shelf.filter(function (q) {
                  return q.id === 'ing:' + need.ing;
                })[0];
                return sh2 ? { type: 'tap', x: sh2.x + sh2.w / 2, y: sh2.y + sh2.h / 2 } : null;
              }
              return { type: 'tap', x: need.p.x, y: need.p.y };
            case 'pp_pour':
              var up2 = M.pp.filter(function (q) {
                return !q.done;
              })[0];
              return up2 ? { type: 'hold', x: up2.x, y: up2.y } : null;
            case 'batter':
              var tgt =
                shelf.filter(function (s) {
                  return brief.batter ? s.id === 'bat:' + brief.batter : true;
                })[0] || shelf[0];
              return tgt ? { type: 'tap', x: tgt.x + tgt.w / 2, y: tgt.y + tgt.h / 2 } : null;
            case 'pour':
              return { type: 'hold', x: PX, y: PY };
            case 'bubble':
              if (M.bigs.length && M.pSugar === null)
                return { type: 'tap', x: PX + M.bigs[0].x, y: M.cakeY + M.bigs[0].y };
              if (M.p < sugarZone()[0] - 0.06 && M.pSugar === null) return null;
              return {
                type: 'drag',
                x0: shelf[0].x + 56,
                y0: shelf[0].y + 50,
                x1: PX,
                y1: PY,
                wiggle: true,
              };
            case 'lift':
              return { type: 'drag', x0: PX - R + 30, y0: PY + 60, x1: PX + R - 30, y1: PY + 60 };
            case 'butter':
              return { type: 'zig' };
            case 'topping':
              if (foldReady() && (requiredDone() || idle > 5))
                return { type: 'drag', x0: FOLD_HX, y0: PY, x1: PX - R + 10, y1: PY };
              var sl = shelf.filter(function (s) {
                return s.id === 'top:' + M.activeTop;
              })[0];
              if (!sl) return null;
              var kind = TOPS[M.activeTop].kind;
              return {
                type: 'drag',
                x0: sl.x + sl.w / 2,
                y0: sl.y + sl.h / 2,
                x1: PX - 40,
                y1: PY - 20,
                wiggle: true,
                zig: kind === 'drizzle' || kind === 'grate',
              };
            case 'cut':
              if (M.sepT >= 0) return null;
              var N = brief.pieces;
              for (var j = 1; j < N; j++) {
                var x = -R + (j * 2 * R) / N,
                  taken = M.cuts.some(function (c) {
                    return Math.abs(c - x) < 40;
                  });
                if (!taken) {
                  var h = halfTop(x);
                  return {
                    type: 'drag',
                    x0: PX + x,
                    y0: M.cakeY - h - 40,
                    x1: PX + x,
                    y1: M.cakeY + 30,
                  };
                }
              }
              return null;
            case 'serve':
              return { type: 'drag', x0: M.box.x, y0: M.box.y, x1: cust ? cust.x : 548, y1: 380 };
            case 'reveal':
              return stepT > 1.2 ? { type: 'tap', x: 360, y: 900 } : null;
            case 'result':
              return RES.t > 2.6 ? { type: 'tap', x: 360, y: 1050 } : null;
          }
          return null;
        }
        // dev:start
        window.__mmDev = {
          lb: function (n, st) {
            lbState = st || 'ok';
            lbRank = n ? Math.min(n, 4) : null;
            lbData = [];
            for (var i = 0; i < n; i++)
              lbData.push({ name: i === 3 ? 'Chef Larkspur' : 'Chef ' + (i + 1), score: 9000 - i * 700, me: i === 3 });
          },
          g: function () {
            return guideSpec();
          },
          st: function () {
            return {
              pd: P.down,
              OY: OY,
              pid: P.id,
              step: step,
              scene: scene,
              overlay: overlay,
              brief: brief,
              RES: RES && { total: RES.total, recipe: RES.recipe, t: RES.t },
              fill: M && M.fill,
              pz: M && pourZone(),
              p: M && M.p,
              sz: M && sugarZone(),
              pSugar: M && M.pSugar,
              rec: S.rec.slice(),
              coins: S.coins,
              night: S.night,
              idx: night.idx,
              tops: M && M.tops,
              activeTop: M && M.activeTop,
              shelf: shelf.map(function (q) {
                return { id: q.id, x: q.x, y: q.y, w: q.w, h: q.h };
              }),
              PX: PX,
              PY: PY,
              CY: M ? M.cakeY : PY,
              R: R,
            };
          },
        };
        // dev:end
        // ----- FIRST-ORDER SPOTLIGHT -----
        // During the very first order the kitchen dims softly around the current target
        // (it follows the same live targets as the guide hand). Steps advance only through
        // the real gesture; the spotlight is drawing only and never takes input.
        var SPOT = { x: 360, y: 700, r: 160, a: 0 };
        function spotTarget() {
          if (S.tut || overlay || !M || step === 'reveal' || step === 'result') return null;
          var g = guideSpec();
          if (!g) return null;
          if (g.type === 'tap') return { x: g.x, y: g.y, r: 96 };
          if (g.type === 'hold') return { x: g.x, y: g.y, r: 150 };
          if (g.type === 'zig') return { x: PX, y: PY, r: R + 40 };
          var dx = g.x1 - g.x0,
            dy = g.y1 - g.y0;
          return { x: (g.x0 + g.x1) / 2, y: (g.y0 + g.y1) / 2, r: Math.sqrt(dx * dx + dy * dy) / 2 + 96 };
        }
        function drawSpot() {
          if (scene !== 'play') return;
          var tg = spotTarget();
          var want = tg ? (P.down ? 0.22 : 0.5) : 0;
          SPOT.a += (want - SPOT.a) * 0.12;
          if (tg) {
            if (SPOT.a < 0.02) {
              SPOT.x = tg.x;
              SPOT.y = tg.y;
              SPOT.r = tg.r;
            } else {
              SPOT.x += (tg.x - SPOT.x) * 0.2;
              SPOT.y += (tg.y - SPOT.y) * 0.2;
              SPOT.r += (tg.r - SPOT.r) * 0.2;
            }
          }
          if (S.tut || SPOT.a < 0.01) return;
          var r = SPOT.r * (1 + Math.sin(TM * 3) * 0.03);
          var gr = ctx.createRadialGradient(SPOT.x, SPOT.y, r * 0.8, SPOT.x, SPOT.y, r + 80);
          gr.addColorStop(0, 'rgba(12,5,0,0)');
          gr.addColorStop(1, 'rgba(12,5,0,' + SPOT.a.toFixed(3) + ')');
          ctx.fillStyle = gr;
          ctx.fillRect(0, -OY, W, H + 2 * OY);
          ctx.strokeStyle = 'rgba(255,230,150,' + (0.5 * SPOT.a).toFixed(3) + ')';
          ctx.lineWidth = 4;
          ctx.setLineDash([10, 12]);
          circle(ctx, SPOT.x, SPOT.y, r * 0.86);
          ctx.stroke();
          ctx.setLineDash([]);
          // keep the step hint bright above the dim
          drawCaption();
          // skip button, in the top HUD row between the night pill and settings:
          // same 60 px height and centre (y 50) as the coin/night pills, 8 px gap to the gear
          var sw = 136,
            sh = 60,
            sx = 500,
            sy = 20 - OY;
          ctx.fillStyle = 'rgba(20,10,40,0.78)';
          rr(ctx, sx, sy, sw, sh, 30);
          ctx.fill();
          ctx.strokeStyle = 'rgba(255,224,122,0.6)';
          ctx.lineWidth = 2;
          rr(ctx, sx, sy, sw, sh, 30);
          ctx.stroke();
          txt('⏭ ' + T('ftskip'), sx + sw / 2, sy + sh / 2 + 1, 24, '#fff3d0', { max: sw - 24, w: 700 });
          ui({ x: sx - 4, y: sy - 8, w: sw + 8, h: sh + 16 }, function () {
            S.tut = true;
            SPOT.a = 0;
            save();
            log('funnel ftue_skip step=' + step);
          });
        }
        function drawGuide() {
          if (P.down || overlay) return;
          var need = !S.tut ? idle > 0.35 : idle > 5;
          if (!need) return;
          var g = guideSpec();
          if (!g) return;
          var ph = (TM % 1.8) / 1.8,
            a = clamp((idle - (S.tut ? 5 : 0.35)) * 3, 0, 1);
          if (g.type === 'tap') drawHand(g.x, g.y + (ph < 0.3 ? 0 : 8), ph > 0.3 && ph < 0.5, a);
          else if (g.type === 'hold') drawHand(g.x, g.y, ph > 0.15, a);
          else if (g.type === 'zig') {
            var zx = PX + Math.sin(ph * Math.PI * 4) * R * 0.6,
              zy = PY - R * 0.6 + ph * R * 1.2;
            drawHand(zx, zy, true, a);
          } else {
            var m = clamp((ph - 0.15) / 0.55, 0, 1),
              e = eIO(m);
            var x = lerp(g.x0, g.x1, e),
              y = lerp(g.y0, g.y1, e);
            if (g.wiggle && ph > 0.7) {
              x += Math.sin(TM * 18) * 30;
              y += g.zig ? Math.cos(TM * 9) * 24 : 0;
            }
            if (ph < 0.9) drawHand(x, y, ph > 0.12, a);
            if (ph < 0.8) {
              ctx.strokeStyle = 'rgba(255,255,255,' + 0.35 * a + ')';
              ctx.lineWidth = 5;
              ctx.setLineDash([6, 10]);
              ctx.beginPath();
              ctx.moveTo(g.x0, g.y0);
              ctx.lineTo(g.x1, g.y1);
              ctx.stroke();
              ctx.setLineDash([]);
            }
          }
        }

        // ----- NIGHT END -----
        var nightLbH = 0;
        function drawNight() {
          ctx.fillStyle = 'rgba(20,8,2,0.45)';
          ctx.fillRect(0, -OY, W, H + 2 * OY);
          // the leaderboard panel fits its rows (10 rows ~ 440 tall; empty or loading shows the
          // player's own row plus a hint), and the card and buttons stay centred around it
          var lbRows = lbState === 'ok' && lbData && lbData.length ? lbData.length : 0,
            lbT = lbRows ? 64 + lbRows * 38 : 140;
          nightLbH = nightLbH ? nightLbH + (lbT - nightLbH) * 0.25 : lbT;
          if (Math.abs(nightLbH - lbT) < 1) nightLbH = lbT;
          var lbH = Math.round(nightLbH),
            x = 40,
            y = 170 + Math.round((452 - lbH) / 2),
            w = 640,
            h = 900 - 452 + lbH,
            by = y + h + 40;
          ctx.fillStyle = 'rgba(0,0,0,0.3)';
          rr(ctx, x + 6, y + 12, w, h, 40);
          ctx.fill();
          ctx.fillStyle = '#fff8ea';
          rr(ctx, x, y, w, h, 40);
          ctx.fill();
          ctx.fillStyle = '#1e9a57';
          rr(ctx, x, y, w, 110, 40);
          ctx.fill();
          ctx.fillRect(x, y + 70, w, 40);
          txt(T('closed'), 360, y + 56, 52, '#fff', { stroke: '#0f5a31', sw: 10, max: w - 60 });
          txt(T('night', { n: S.night }), 360, y + 140, 26, '#7a4a26');
          var cols = [
            [T('tonight'), '+' + S.nTips, true],
            [T('served'), S.nServed + ''],
            [T('best'), S.nBest + ''],
          ];
          cols.forEach(function (c, i) {
            var cx = x + 110 + i * 210;
            txt(c[0], cx, y + 190, 21, '#9a7a5a', { max: 190, w: 700 });
            if (c[2]) {
              ctx.font = font(42, 800);
              var nw = Math.min(150, ctx.measureText(c[1]).width),
                gx = cx - (30 + nw) / 2;
              drawCoin(gx + 13, y + 236, 1);
              txt(c[1], gx + 30, y + 236, 42, '#c98a14', {
                align: 'left',
                max: 150,
                ra: gx + 30 + nw,
              });
            } else txt(c[1], cx, y + 236, 42, COL.ink);
          });
          // return hooks
          var nx = nextAffordable(),
            hook;
          if (nx)
            hook =
              S.coins >= nx.price
                ? T('canbuy')
                : T('nextbuy', { c: nx.price - S.coins, i: IT(nx.id) });
          var nev = eventFor(S.night + 1);
          txt(
            T('tomorrow', { n: customersFor(S.night + 1) }) +
              (nev ? '  ·  ' + EV_ICON[nev] + ' ' + T('ev_' + nev) : ''),
            360,
            y + 270,
            22,
            '#b52a20',
            { max: w - 50, w: 700 }
          );
          if (hook) txt(hook, 360, y + 296, 20, '#1e7a47', { max: w - 50, w: 700 });
          var lp = levelProgress(S.total, S.lvl);
          txt('⭐ ' + T('chef', { n: S.lvl }), x + 50, y + 326, 20, COL.ink, {
            align: 'left',
            max: 170,
            ra: x + w - 50,
          });
          var lbx = RTL() ? x + 50 : x + 230;
          ctx.fillStyle = '#efe2cb';
          rr(ctx, lbx, y + 316, 360, 20, 10);
          ctx.fill();
          ctx.fillStyle = '#ffb300';
          if (RTL())
            rr(ctx, lbx + 360 - Math.max(20, 360 * lp), y + 316, Math.max(20, 360 * lp), 20, 10);
          else rr(ctx, lbx, y + 316, Math.max(20, 360 * lp), 20, 10);
          ctx.fill();
          // leaderboard
          ctx.fillStyle = '#f3e7d2';
          rr(ctx, x + 30, y + 342, w - 60, lbH, 24);
          ctx.fill();
          ctx.save();
          rr(ctx, x + 30, y + 342, w - 60, lbH, 24);
          ctx.clip();
          txt('🏆 ' + T('lb'), x + 56, y + 370, 28, COL.ink, {
            align: 'left',
            max: 330,
            ra: x + w - 56,
          });
          txt(T('lbhint'), x + w - 56, y + 372, 18, '#9a7a5a', {
            align: 'right',
            max: 220,
            la: x + 56,
          });
          if (!lbRows) {
            // own row (rank when known, lifetime score) + the state hint under it
            var my = y + 410;
            ctx.fillStyle = '#ffe9a8';
            rr(ctx, x + 42, my - 17, w - 84, 34, 12);
            ctx.fill();
            txt(lbRank ? lbRank + '' : '–', RTL() ? x + w - 70 : x + 70, my, 22, '#c98a14');
            txt(T('you'), x + 100, my, 22, COL.ink, { align: 'left', max: 330, w: 700, ra: x + w - 100 });
            txt(S.total.toLocaleString('en-US'), x + w - 60, my, 22, COL.ink, {
              align: 'right',
              la: x + 60,
            });
            txt(
              T(lbState === 'loading' || lbState === 'idle' ? 'lbload' : 'lbnone'),
              360,
              y + 452,
              22,
              '#9a7a5a',
              { max: w - 100 }
            );
          } else
            lbData.forEach(function (e, i) {
              var ry = y + 410 + i * 38,
                rtl = RTL();
              if (e.me) {
                ctx.fillStyle = '#ffe9a8';
                rr(ctx, x + 42, ry - 17, w - 84, 34, 12);
                ctx.fill();
              }
              txt(i + 1 + '', rtl ? x + w - 70 : x + 70, ry, 22, i < 3 ? '#c98a14' : '#9a7a5a');
              txt(e.name + (e.me ? ' (' + T('you') + ')' : ''), x + 100, ry, 22, COL.ink, {
                align: 'left',
                max: 330,
                w: 700,
                ra: x + w - 100,
              });
              txt(e.score.toLocaleString('en-US'), x + w - 60, ry, 22, COL.ink, {
                align: 'right',
                la: x + 60,
              });
            });
          ctx.restore();
          var qr2 = questsReady(),
            di2 = dailyInfo(),
            ty = y + 342 + lbH + 14;
          iconTile(70, ty, 180, 80, '🎁', T('daily'), di2.can, function () {
            overlay = 'daily';
          });
          iconTile(270, ty, 180, 80, '📜', T('missions'), qr2 > 0 ? qr2 : false, function () {
            overlay = 'quests';
          });
          iconTile(470, ty, 180, 80, '📖', T('album'), recNew(), function () {
            overlay = 'album';
            albumTab = recNew() ? 1 : 0;
            if (albumTab) {
              S.recV = S.rec.length;
              save();
            }
          });
          ui(btn(70, by, 270, 96, T('shop'), '#ff9f1c', { size: 34 }), function () {
            openShop();
          });
          ui(btn(380, by, 270, 96, T('next'), '#1e9a57', { size: 30 }), function () {
            nextNight();
          });
          // timer bar under Next: it empties as the next night is about to open
          var nightAuto = cfg('nightAutoNext');
          if (nightAuto > 0 && !overlay) {
            var nl = clamp(1 - nightIdle / nightAuto, 0, 1);
            ctx.fillStyle = 'rgba(0,0,0,0.35)';
            rr(ctx, 435, by + 120, 160, 8, 4);
            ctx.fill();
            if (nl > 0) {
              ctx.fillStyle = '#ffd24a';
              rr(ctx, 435, by + 120, Math.max(8, 160 * nl), 8, 4);
              ctx.fill();
            }
          }
        }

        // ----- SHOP -----
        var shopTab = 0;
        function itemPrice(i) {
          return i.id === 'upg' ? upgPrice() : i.id === 'star' ? starPrice() : i.price;
        }
        var shopFrom = 'night';
        function openShop() {
          shopFrom = scene === 'title' ? 'title' : 'night';
          scene = 'shop';
          var items = shopItems();
          var cats = ['top', 'bat', 'dec', 'menu', 'upg'];
          shopTab = 0;
          for (var c = 0; c < cats.length; c++) {
            if (
              items.some(function (i) {
                return (
                  i.cat === cats[c] && (i.cat === 'upg' || !owns(i.id)) && S.coins >= itemPrice(i)
                );
              })
            ) {
              shopTab = c;
              break;
            }
          }
        }
        function drawShop() {
          ctx.fillStyle = 'rgba(20,8,2,0.55)';
          ctx.fillRect(0, -OY, W, H + 2 * OY);
          ctx.fillStyle = '#fff8ea';
          rr(ctx, 24, 96, 672, 1004, 36);
          ctx.fill();
          txt(T('shop'), 360, 138, 46, '#d8392b', { stroke: '#fff', sw: 4 });
          var items = shopItems(),
            cats = [
              ['top', T('c_top')],
              ['bat', T('c_bat')],
              ['dec', T('c_dec')],
              ['menu', T('c_menu')],
              ['upg', T('c_upg')],
            ];
          var tw = 120,
            tg = 7,
            tx0 = (W - (5 * tw + 4 * tg)) / 2;
          cats.forEach(function (c, i) {
            var list = items.filter(function (it) {
              return it.cat === c[0];
            });
            var hot = list.some(function (it) {
              return (it.cat === 'upg' || !owns(it.id)) && S.coins >= itemPrice(it);
            });
            var x = tx0 + i * (tw + tg),
              on = i === shopTab;
            ctx.fillStyle = on ? '#d8392b' : '#f3e7d2';
            rr(ctx, x, 168, tw, 56, 20);
            ctx.fill();
            ctx.strokeStyle = on ? '#fff' : '#d6c3a3';
            ctx.lineWidth = 3;
            rr(ctx, x, 168, tw, 56, 20);
            ctx.stroke();
            txt(c[1], x + tw / 2, 197, 22, on ? '#fff' : '#7a4a26', { max: tw - 16 });
            if (hot && !on) {
              ctx.fillStyle = '#ff3b30';
              circle(ctx, x + tw - 10, 176, 9);
              ctx.fill();
            }
            ui({ x: x, y: 168, w: tw, h: 56 }, function () {
              shopTab = i;
            });
          });
          var cat = cats[shopTab][0],
            list = items.filter(function (it) {
              return it.cat === cat;
            });
          for (var i = 0; i < list.length; i++) {
            var col = i % 3,
              row = Math.floor(i / 3),
              inRow = Math.min(3, list.length - row * 3),
              off = ((3 - inRow) * 214) / 2;
            drawShopCard(list[i], 46 + off + col * 214, 248 + row * 136, 200, 128);
          }
          if (cat === 'upg') {
            var tb = (1 + 0.06 * S.upg) * (1 + 0.25 * S.stars);
            ctx.fillStyle = '#f3e7d2';
            rr(ctx, 46, 396, 628, 190, 26);
            ctx.fill();
            txt(T('tipbonus'), 360, 430, 26, '#7a4a26', { w: 800, max: 580 });
            txt('×' + tb.toFixed(2), 360, 498, 64, '#c98a14', { stroke: '#fff', sw: 8, max: 300 });
            txt('🛠 ' + IT('upg') + ' Lv ' + S.upg + '     ⭐ ' + S.stars, 360, 556, 24, COL.ink, {
              w: 700,
              max: 580,
            });
          }
          ui(btn(210, 1116, 300, 90, T('back'), '#8c5328', { size: 34 }), function () {
            scene = shopFrom;
          });
        }
        function drawShopCard(it, x, y, w, h) {
          var up = it.id === 'upg' || it.id === 'star',
            own = !up && owns(it.id),
            price = it.id === 'upg' ? upgPrice() : it.id === 'star' ? starPrice() : it.price,
            can = S.coins >= price && !itemLocked(it);
          ctx.fillStyle = own ? '#e2f6e9' : '#f3e7d2';
          rr(ctx, x, y, w, h, 22);
          ctx.fill();
          ctx.strokeStyle = own ? '#1e9a57' : can ? '#ffb300' : '#d6c3a3';
          ctx.lineWidth = own || can ? 4 : 2;
          rr(ctx, x, y, w, h, 22);
          ctx.stroke();
          if (can && !own) {
            ctx.strokeStyle = 'rgba(255,200,60,' + (0.3 + 0.3 * Math.sin(TM * 5)) + ')';
            ctx.lineWidth = 8;
            rr(ctx, x - 3, y - 3, w + 6, h + 6, 24);
            ctx.stroke();
          }
          var cx = x + w / 2,
            cy = y + 40;
          if (it.cat === 'top') drawTopTool(it.id, cx, cy + 2, 0.62, 0);
          else if (it.cat === 'bat') drawJug(cx, cy + 2, 0.62, BATTERS[it.id].raw, 0);
          else if (it.dish) txt(DISHES[it.id].icon, cx, cy + 4, 46, '#fff');
          else if (it.cat === 'menu' && TOPS[it.id]) drawTopTool(it.id, cx, cy + 2, 0.62, 0);
          else if (it.cat === 'menu' && PURI[it.id]) drawPuriIcon(it.id, cx, cy + 2, 0.8);
          else if (it.id === 'lights') {
            for (var i = 0; i < 5; i++) {
              ctx.fillStyle = ['#ffd24a', '#ff6b8b', '#6be0ff', '#9dff7a', '#ffd24a'][i];
              circle(ctx, cx - 60 + i * 30, cy + Math.sin((i / 4) * Math.PI) * 12, 9);
              ctx.fill();
            }
          } else if (it.id === 'cat') {
            ctx.fillStyle = '#f0a04b';
            ctx.beginPath();
            ctx.ellipse(cx + 8, cy + 10, 42, 20, 0, 0, 6.283);
            ctx.fill();
            circle(ctx, cx - 30, cy + 2, 17);
            ctx.fill();
            ctx.beginPath();
            ctx.moveTo(cx - 44, cy - 8);
            ctx.lineTo(cx - 40, cy - 24);
            ctx.lineTo(cx - 30, cy - 12);
            ctx.fill();
            ctx.beginPath();
            ctx.moveTo(cx - 28, cy - 12);
            ctx.lineTo(cx - 18, cy - 24);
            ctx.lineTo(cx - 16, cy - 8);
            ctx.fill();
          } else if (it.id === 'neon') {
            ctx.fillStyle = '#1a0f22';
            rr(ctx, cx - 70, cy - 24, 140, 48, 10);
            ctx.fill();
            txt('MANIS', cx, cy + 2, 28, '#ffd0f0', { stroke: '#ff3caa', sw: 5 });
          } else if (it.id === 'lantern') {
            [-28, 28].forEach(function (dx) {
              ctx.fillStyle = '#d8392b';
              ctx.beginPath();
              ctx.ellipse(cx + dx, cy + 6, 17, 21, 0, 0, 6.283);
              ctx.fill();
              ctx.fillStyle = '#ffc83d';
              rr(ctx, cx + dx - 8, cy - 16, 16, 6, 2);
              ctx.fill();
              rr(ctx, cx + dx - 8, cy + 23, 16, 6, 2);
              ctx.fill();
            });
          } else if (it.id === 'radio') {
            ctx.fillStyle = '#3b2a5a';
            rr(ctx, cx - 40, cy - 16, 80, 44, 10);
            ctx.fill();
            ctx.fillStyle = '#5a4488';
            circle(ctx, cx - 16, cy + 6, 13);
            ctx.fill();
            ctx.fillStyle = '#ffd24a';
            circle(ctx, cx + 20, cy - 3, 4);
            ctx.fill();
          } else if (it.id === 'star') {
            txt('⭐'.repeat(Math.min(5, S.stars + 1)), cx, cy + 2, 30, '#ffc83d', { max: 180 });
          } else if (up) {
            ctx.fillStyle = '#d8392b';
            rr(ctx, cx - 60, cy - 26, 120, 16, 6);
            ctx.fill();
            ctx.fillStyle = '#1e9a57';
            rr(ctx, cx - 52, cy - 8, 104, 32, 8);
            ctx.fill();
            txt('Lv ' + S.upg + ' → ' + (S.upg + 1), cx, cy + 9, 19, '#fff', { max: 96 });
          }

          var nm = (it.need ? DISHES[it.need].icon + ' ' : '') + IT(it.id),
            nl = wrapLines(nm, w - 16, 18, 800),
            ny = up || it.dish ? y + 76 : y + 82;
          if (nl.length > 1) {
            nl = wrapLines(nm, w - 12, 16, 800).slice(0, 2);
            if (nl.length > 1) {
              txt(nl[0], cx, ny - 9, 16, COL.ink, { max: w - 12 });
              txt(nl[1], cx, ny + 9, 16, COL.ink, { max: w - 12 });
            } else txt(nm, cx, ny, 18, COL.ink, { max: w - 16 });
          } else txt(nm, cx, ny, 18, COL.ink, { max: w - 16 });
          if (up)
            txt(T(it.id === 'star' ? 'stard' : 'upgd'), cx, y + 94, 14, '#7a4a26', {
              max: w - 12,
              w: 700,
            });
          if (it.dish && !own)
            txt(
              itemLocked(it) ? T('needlv', { n: DISHES[it.id].lv }) : T('unlockd'),
              cx,
              y + 94,
              14,
              itemLocked(it) ? '#b52a20' : '#1e7a47',
              { max: w - 12, w: 700 }
            );
          if (itemLocked(it)) txt('🔒', x + w - 24, y + 24, 22, '#fff');
          var bottomY = y + h - 13;
          if (own) txt('✓ ' + T('owned'), cx, bottomY, 17, '#1e9a57', { max: w - 16 });
          else {
            var pstr = price.toLocaleString('en-US');
            ctx.font = font(19, 800);
            var pw = Math.min(w - 44, ctx.measureText(pstr).width),
              gx = cx - (26 + pw) / 2;
            drawCoin(gx + 9, bottomY, 0.62);
            txt(pstr, gx + 26, bottomY, 19, can ? '#c98a14' : '#8f7a5c', {
              align: 'left',
              max: w - 44,
              ra: gx + 26 + pw,
            });
          }
          if (!own)
            ui({ x: x, y: y, w: w, h: h }, function () {
              buy(it);
            });
        }

        // ---------- RETENTION UI ----------
        function panelBase(title, y, h) {
          ctx.fillStyle = 'rgba(10,5,20,0.7)';
          ctx.fillRect(0, -OY, W, H + 2 * OY);
          ui({ x: 0, y: -OY, w: W, h: H + 2 * OY }, function () {
            overlay = null;
          });
          var x = 50,
            w = 620;
          ui({ x: x, y: y, w: w, h: h }, function () {});
          ctx.fillStyle = 'rgba(0,0,0,0.3)';
          rr(ctx, x + 6, y + 12, w, h, 40);
          ctx.fill();
          ctx.fillStyle = '#fff8ea';
          rr(ctx, x, y, w, h, 40);
          ctx.fill();
          ctx.fillStyle = '#d8392b';
          rr(ctx, x, y, w, 96, 40);
          ctx.fill();
          ctx.fillRect(x, y + 60, w, 36);
          txt(title, 360, y + 50, 44, '#ffe07a', { stroke: '#6e140e', sw: 9, max: w - 150 });
          ctx.fillStyle = 'rgba(0,0,0,0.25)';
          circle(ctx, x + w - 44, y + 46, 26);
          ctx.fill();
          txt('✕', x + w - 44, y + 47, 28, '#fff');
          ui({ x: x + w - 76, y: y + 14, w: 64, h: 64 }, function () {
            overlay = null;
          });
        }
        function badge(x, y, n) {
          ctx.fillStyle = '#ff3b30';
          circle(ctx, x, y, n > 0 ? 14 : 10);
          ctx.fill();
          ctx.strokeStyle = '#fff';
          ctx.lineWidth = 3;
          circle(ctx, x, y, n > 0 ? 14 : 10);
          ctx.stroke();
          if (n > 0) txt(String(n), x, y + 1, 18, '#fff');
        }
        function iconTile(x, y, w, h, icon, label, dot, fn) {
          ctx.fillStyle = 'rgba(20,10,40,0.78)';
          rr(ctx, x, y, w, h, 22);
          ctx.fill();
          ctx.strokeStyle = 'rgba(255,224,122,0.6)';
          ctx.lineWidth = 3;
          rr(ctx, x, y, w, h, 22);
          ctx.stroke();
          txt(icon, x + w / 2, y + h * 0.4, Math.min(40, h * 0.5), '#fff');
          txt(label, x + w / 2, y + h - 15, 18, '#ffe7b0', { max: w - 12, w: 700 });
          if (dot !== null && dot !== undefined && dot !== false)
            badge(x + w - 8, y + 8, dot === true ? 0 : dot);
          ui({ x: x, y: y, w: w, h: h }, fn);
        }
        function drawDaily() {
          var y0 = 190,
            h = 760;
          panelBase(T('daily'), y0, h);
          var di = dailyInfo(),
            x0 = 82;
          var claimedUpTo = di.can ? di.idx - 1 : di.idx;
          for (var i = 0; i < 7; i++) {
            var cx = x0 + (i % 4) * 142,
              cy = y0 + 116 + Math.floor(i / 4) * 150;
            if (i >= 4) cx += 71;
            var done = i <= claimedUpTo,
              cur = di.can && i === di.idx;
            ctx.fillStyle = done ? '#e2f6e9' : cur ? '#fff1c2' : '#f3e7d2';
            rr(ctx, cx, cy, 130, 138, 22);
            ctx.fill();
            ctx.strokeStyle = done ? '#1e9a57' : cur ? '#ffb300' : '#d6c3a3';
            ctx.lineWidth = cur || done ? 4 : 2;
            rr(ctx, cx, cy, 130, 138, 22);
            ctx.stroke();
            if (cur) {
              ctx.strokeStyle = 'rgba(255,200,60,' + (0.3 + 0.3 * Math.sin(TM * 5)) + ')';
              ctx.lineWidth = 8;
              rr(ctx, cx - 3, cy - 3, 136, 144, 24);
              ctx.stroke();
            }
            txt(T('dayn', { n: i + 1 }), cx + 65, cy + 26, 22, '#7a4a26', { max: 116, w: 800 });
            if (i === 6) txt('🎁', cx + 65, cy + 74, 44, '#fff');
            else drawCoin(cx + 65, cy + 74, 1.5);
            txt(DAILY_R[i] + '', cx + 65, cy + 114, 26, done ? '#1e9a57' : '#c98a14', { max: 110 });
            if (done) txt('✓', cx + 108, cy + 24, 28, '#1e9a57');
          }
          if (di.can)
            ui(btn(150, y0 + 420, 420, 88, T('claim'), '#1e9a57', { size: 38 }), claimDaily);
          else txt(T('comeback'), 360, y0 + 462, 32, '#7a4a26', { max: 560 });
          // star topping of the day
          var tt = todayTop();
          ctx.fillStyle = '#f3e7d2';
          rr(ctx, 80, y0 + 540, 560, 180, 26);
          ctx.fill();
          ctx.fillStyle = '#fff';
          circle(ctx, 160, y0 + 630, 44);
          ctx.fill();
          ctx.save();
          ctx.translate(160, y0 + 630);
          ctx.scale(1.5, 1.5);
          drawMiniTop(tt, 0, 0);
          ctx.restore();
          txt('★ ' + T('todaytop', { t: IT(tt) }), 220, y0 + 604, 24, COL.ink, {
            align: 'left',
            max: 400,
            ra: 620,
            w: 800,
          });
          txt(T('todaytopb') + (owns(tt) ? '' : '  🔒'), 220, y0 + 646, 22, '#b5540c', {
            align: 'left',
            max: 400,
            ra: 620,
            w: 700,
          });
        }
        function drawQuests() {
          ensureQuests();
          var y0 = 150,
            h = 800;
          panelBase(T('missions'), y0, h);
          drawDchCard(y0 + 636);
          S.q.list.forEach(function (m, i) {
            var ry = y0 + 116 + i * 146,
              done = m.p >= m.n;
            ctx.fillStyle = m.c ? '#e2f6e9' : '#f3e7d2';
            rr(ctx, 76, ry, 568, 134, 24);
            ctx.fill();
            ctx.strokeStyle = m.c ? '#1e9a57' : done ? '#ffb300' : '#d6c3a3';
            ctx.lineWidth = done ? 4 : 2;
            rr(ctx, 76, ry, 568, 134, 24);
            ctx.stroke();
            txt(missionText(m), 100, ry + 32, 26, COL.ink, {
              align: 'left',
              max: 520,
              ra: 620,
              w: 800,
            });
            var f = clamp(m.p / m.n, 0, 1);
            ctx.fillStyle = '#efe2cb';
            rr(ctx, RTL() ? 320 : 100, ry + 62, 300, 24, 12);
            ctx.fill();
            ctx.fillStyle = done ? '#1e9a57' : '#ffb300';
            var bw = Math.max(24, 300 * f);
            if (f > 0) {
              rr(ctx, RTL() ? 620 - bw : 100, ry + 62, bw, 24, 12);
              ctx.fill();
            }
            txt(Math.min(m.p, m.n) + '/' + m.n, RTL() ? 490 : 250, ry + 74, 18, '#fff', {
              stroke: 'rgba(0,0,0,0.35)',
              sw: 4,
            });
            drawCoin(RTL() ? 590 : 130, ry + 108, 0.9);
            txt('+' + MISS_R[i], 176, ry + 108, 24, '#c98a14', {
              align: 'left',
              ra: 564,
            });
            var bx = RTL() ? 96 : 470;
            if (m.c) txt('✓ ' + T('claimed'), bx + 84, ry + 100, 22, '#1e9a57', { max: 160 });
            else if (done)
              ui(btn(bx, ry + 70, 168, 54, T('claim'), '#1e9a57', { size: 26 }), function () {
                claimQuest(i);
              });
          });
          var k = S.q.list.filter(function (m) {
            return m.c;
          }).length;
          txt(
            (S.q.all ? '✓ ' : '') + T('allmis') + ' +150   ' + k + '/3',
            360,
            y0 + 592,
            24,
            S.q.all ? '#1e9a57' : '#b5540c',
            { max: 540, w: 800 }
          );
        }
        function drawDchCard(ry) {
          var open = S.tut && S.night >= 2,
            d = open ? ensureDch() : null,
            done = !!(d && S.dch.done);
          ctx.fillStyle = done ? '#e2f6e9' : '#e3f7fa';
          rr(ctx, 76, ry, 568, 140, 24);
          ctx.fill();
          ctx.strokeStyle = done ? '#1e9a57' : '#17a2b8';
          ctx.lineWidth = 4;
          rr(ctx, 76, ry, 568, 140, 24);
          ctx.stroke();
          txt('🏆 ' + T('dch').replace('!', ''), 100, ry + 32, 28, '#127a8a', {
            align: 'left',
            max: 330,
            ra: 620,
            w: 800,
          });
          if (d && S.dch.r) {
            var tops = S.dch.r.tops;
            for (var k = 0; k < tops.length; k++) {
              var ix = RTL() ? 120 + k * 46 : 600 - (tops.length - 1 - k) * 46;
              ctx.fillStyle = '#fffaf0';
              circle(ctx, ix, ry + 32, 19);
              ctx.fill();
              drawMiniTop(tops[k], ix, ry + 32);
            }
          }
          var sub = !open
            ? T('soon')
            : done
              ? '✓ ' + T('dch_done', { n: S.dch.streak })
              : T('dch_sub', { c: dchReward() });
          txt(sub, 100, ry + 78, 23, done ? '#1e9a57' : COL.ink, {
            align: 'left',
            max: 520,
            ra: 620,
            w: 700,
          });
          if (open && !done)
            txt(T('dch_wait'), 100, ry + 112, 19, '#7a8a8a', {
              align: 'left',
              max: 520,
              ra: 620,
              w: 700,
            });
        }
        // gold seal slammed onto the result card when a recipe is learned
        function drawRecipeSeal(cx, cy, p) {
          var k = p < 1 ? 1.8 - 0.8 * eBack(p) : 1;
          ctx.save();
          ctx.globalAlpha = clamp(p * 2, 0, 1);
          ctx.translate(cx, cy);
          ctx.rotate(-0.21);
          ctx.scale(k, k);
          ctx.fillStyle = 'rgba(0,0,0,0.18)';
          circle(ctx, 3, 6, 58);
          ctx.fill();
          ctx.fillStyle = '#ffd24a';
          circle(ctx, 0, 0, 58);
          ctx.fill();
          ctx.strokeStyle = '#d8392b';
          ctx.lineWidth = 6;
          circle(ctx, 0, 0, 52);
          ctx.stroke();
          ctx.lineWidth = 2;
          circle(ctx, 0, 0, 44);
          ctx.stroke();
          txt('📒', 0, -16, 30, '#fff');
          txt(T('rec_new_s'), 0, 14, 15, '#8a1d12', { max: 74, w: 800 });
          txt(RES.recipe.n + '/' + REC_IDS.length, 0, 34, 16, '#8a1d12', { w: 800 });
          ctx.restore();
        }
        var albumTab = 0;
        // Recipe Book page of the album: 10 cards, 2 columns x 5 rows, 16 px gaps
        function drawRecipeBook(y0) {
          txt(T('rec_hint'), 360, y0 + 178, 20, '#9a7a5a', { max: 560, w: 700 });
          RECIPES.forEach(function (r, i) {
            var cx = 73 + (i % 2) * 295,
              cy = y0 + 200 + Math.floor(i / 2) * 168,
              cw = 279,
              ch = 152,
              got = recLearned(r.id),
              ready = !got && recCookable(r);
            ctx.fillStyle = got ? '#e2f6e9' : ready ? '#fff1c2' : '#efe2cb';
            rr(ctx, cx, cy, cw, ch, 22);
            ctx.fill();
            ctx.strokeStyle = got ? '#1e9a57' : ready ? '#ffb300' : '#d6c3a3';
            ctx.lineWidth = got || ready ? 3 : 2;
            rr(ctx, cx, cy, cw, ch, 22);
            ctx.stroke();
            // ingredients: batter jug + toppings, one centred row
            var items = 1 + r.tops.length,
              ix = cx + cw / 2 - ((items - 1) * 56) / 2;
            ctx.globalAlpha = got || ready ? 1 : 0.55;
            drawJug(ix, cy + 44, 0.36, BATTERS[r.batter].raw, 0);
            r.tops.forEach(function (t, k) {
              ctx.fillStyle = '#fff8ea';
              circle(ctx, ix + (k + 1) * 56, cy + 40, 21);
              ctx.fill();
              drawMiniTop(t, ix + (k + 1) * 56, cy + 40);
            });
            ctx.globalAlpha = 1;
            var nl = wrapLines(T(r.id), cw - 24, 22, 800);
            if (nl.length > 1) {
              nl = wrapLines(T(r.id), cw - 24, 19, 800).slice(0, 2);
              txt(nl[0], cx + cw / 2, cy + 84, 19, COL.ink, { max: cw - 24, w: 800 });
              txt(nl[1] || '', cx + cw / 2, cy + 105, 19, COL.ink, { max: cw - 24, w: 800 });
            } else txt(nl[0], cx + cw / 2, cy + 94, 22, COL.ink, { max: cw - 24, w: 800 });
            var need = [r.batter]
              .concat(r.tops)
              .filter(function (x) {
                return !owns(x);
              })
              .map(IT);
            var st = got
              ? '✓ ' + T('rec_done')
              : ready
                ? '🍳 ' + T('rec_ready')
                : '🔒 ' + T('rec_needs', { t: need[0] + (need.length > 1 ? ' +' + (need.length - 1) : '') });
            txt(st, cx + cw / 2, cy + 132, 19, got ? '#1e9a57' : ready ? '#b5540c' : '#9a7a5a', {
              max: cw - 24,
              w: 700,
            });
          });
          var done = S.rec.length >= REC_IDS.length;
          txt(
            done ? '👨‍🍳 ' + T('rec_all') : '🎯 ' + REC_IDS.length + '/' + REC_IDS.length + ' → +' + REC_ALL,
            360,
            y0 + 1062,
            22,
            '#b5540c',
            { w: 800 }
          );
        }
        function recNew() {
          return S.rec.length > (S.recV || 0);
        }
        function drawAlbum() {
          var y0 = 100,
            h = 1090;
          panelBase(T('album'), y0, h);
          // tabs: stamps | recipes (pills aligned to the stamp grid edges, 16 apart)
          var tabs = [
            '📖 ' + T('stamps', { a: S.album.length, b: ALBUM_IDS.length }),
            '📒 ' + T('rec_tab', { a: S.rec.length, b: REC_IDS.length }),
          ];
          tabs.forEach(function (lb, i) {
            var tx = 73 + i * 295,
              on = albumTab === i;
            ctx.fillStyle = on ? '#d8392b' : '#efe2cb';
            rr(ctx, tx, y0 + 104, 279, 48, 24);
            ctx.fill();
            txt(lb, tx + 140, y0 + 129, 22, on ? '#fff' : COL.ink, { max: 247, w: 800 });
            if (i === 1 && recNew()) badge(tx + 271, y0 + 108, 0);
            ui({ x: tx, y: y0 + 104, w: 279, h: 48 }, function () {
              albumTab = i;
              if (i === 1 && recNew()) {
                S.recV = S.rec.length;
                save();
              }
              sfx('tap');
            });
          });
          if (albumTab === 1) return drawRecipeBook(y0);
          txt(T('albumhint'), 360, y0 + 178, 20, '#9a7a5a', { max: 560, w: 700 });
          for (var i = 0; i < ALBUM_IDS.length; i++) {
            var id = ALBUM_IDS[i],
              k = id.split(':'),
              got = S.album.indexOf(id) >= 0,
              cx = 73 + (i % 4) * 146,
              cy = y0 + 200 + Math.floor(i / 4) * 94;
            ctx.fillStyle = got ? '#e2f6e9' : '#efe2cb';
            rr(ctx, cx, cy, 136, 88, 18);
            ctx.fill();
            ctx.strokeStyle = got ? '#1e9a57' : '#d6c3a3';
            ctx.lineWidth = got ? 3 : 2;
            rr(ctx, cx, cy, 136, 88, 18);
            ctx.stroke();
            if (got) {
              if (k[0] === 'top') drawMiniTop(k[1], cx + 68, cy + 34);
              else if (k[0] === 'bat') drawJug(cx + 68, cy + 36, 0.42, BATTERS[k[1]].raw, 0);
              else if (k[0] === 'dish') txt(DISHES[k[1]].icon, cx + 68, cy + 32, 34, '#fff');
              else if (k[0] === 'ev') txt(EV_ICON[k[1]], cx + 68, cy + 32, 34, '#fff');
              else
                txt(
                  { vip: '🎩', gold: '👑', spec: '⭐', surp: '🎁' }[k[1]],
                  cx + 68,
                  cy + 34,
                  34,
                  '#fff'
                );
              var an = wrapLines(stampName(id), 124, 15, 700);
              if (an.length > 1) {
                an = wrapLines(stampName(id), 126, 14, 700).slice(0, 2);
                txt(an[0], cx + 68, cy + 64, 14, COL.ink, { max: 126, w: 700 });
                txt(an[1] || '', cx + 68, cy + 79, 14, COL.ink, { max: 126, w: 700 });
              } else txt(an[0], cx + 68, cy + 74, 15, COL.ink, { max: 124, w: 700 });
            } else {
              txt('?', cx + 68, cy + 40, 40, '#cdb99a');
              txt('???', cx + 68, cy + 74, 15, '#b7a184');
            }
          }
          var nx = ALBUM_MS.filter(function (m) {
            return S.album.length < m[0];
          })[0];
          if (nx)
            txt(
              '🎯 ' + nx[0] + ' → +' + nx[1] + (nx[0] === 36 ? ' ⭐' : ''),
              360,
              y0 + 1062,
              22,
              '#b5540c',
              { w: 800 }
            );
        }
        function claimAway() {
          if (!pendingAway) {
            overlay = null;
            return;
          }
          S.coins += pendingAway.coins;
          toast = { text: '🪙 +' + pendingAway.coins, t: 0 };
          pendingAway = null;
          overlay = null;
          sfx('buy');
          burst(360, 560, 40, ['#ffd24a', '#fff'], 560, 9);
          save();
        }
        function drawAway() {
          ctx.fillStyle = 'rgba(10,5,20,0.7)';
          ctx.fillRect(0, -OY, W, H + 2 * OY);
          ui({ x: 0, y: -OY, w: W, h: H + 2 * OY }, claimAway);
          if (!pendingAway) return;
          var y0 = 380,
            x = 60,
            w = 600,
            h = 470;
          ui({ x: x, y: y0, w: w, h: h }, function () {});
          ctx.fillStyle = '#fff8ea';
          rr(ctx, x, y0, w, h, 40);
          ctx.fill();
          ctx.fillStyle = '#1e9a57';
          rr(ctx, x, y0, w, 100, 40);
          ctx.fill();
          ctx.fillRect(x, y0 + 60, w, 40);
          txt(T('away'), 360, y0 + 52, 38, '#fff', { stroke: '#0f5a31', sw: 8, max: w - 50 });
          txt(T('awayh', { h: pendingAway.h }), 360, y0 + 150, 28, '#7a4a26', { max: w - 60 });
          var pulse = 1 + Math.sin(TM * 6) * 0.04;
          ctx.save();
          ctx.translate(360, y0 + 236);
          ctx.scale(pulse, pulse);
          drawCoin(-90, 0, 2);
          txt('+' + pendingAway.coins.toLocaleString('en-US'), 30, 2, 60, '#c98a14', {
            stroke: '#fff',
            sw: 8,
          });
          ctx.restore();
          ui(btn(200, y0 + 330, 320, 92, T('claim'), '#1e9a57', { size: 40 }), claimAway);
        }

        // ---------- BÁNH MÌ + PANI PURI ----------
        function capsulePath(c, x, y, w, h) {
          var r = h / 2;
          c.beginPath();
          c.moveTo(x - w / 2 + r * 0.7, y - h / 2);
          c.lineTo(x + w / 2 - r * 0.7, y - h / 2);
          c.quadraticCurveTo(x + w / 2 + 6, y - h / 2, x + w / 2, y);
          c.quadraticCurveTo(x + w / 2 + 6, y + h / 2, x + w / 2 - r * 0.7, y + h / 2);
          c.lineTo(x - w / 2 + r * 0.7, y + h / 2);
          c.quadraticCurveTo(x - w / 2 - 6, y + h / 2, x - w / 2, y);
          c.quadraticCurveTo(x - w / 2 - 6, y - h / 2, x - w / 2 + r * 0.7, y - h / 2);
          c.closePath();
        }
        function drawCrustCapsule(x, y, w, h, marks) {
          capsulePath(ctx, x, y, w, h);
          var g = ctx.createLinearGradient(0, y - h / 2, 0, y + h / 2);
          g.addColorStop(0, '#ecb864');
          g.addColorStop(0.5, '#d1913e');
          g.addColorStop(1, '#a3651f');
          ctx.fillStyle = g;
          ctx.fill();
          ctx.strokeStyle = 'rgba(90,45,10,0.5)';
          ctx.lineWidth = 3;
          ctx.stroke();
          if (marks) {
            ctx.strokeStyle = 'rgba(255,236,190,0.6)';
            ctx.lineWidth = 6;
            ctx.lineCap = 'round';
            for (var i = 0; i < 6; i++) {
              ctx.beginPath();
              ctx.moveTo(x - w / 2 + 70 + i * 68, y - 24);
              ctx.lineTo(x - w / 2 + 98 + i * 68, y + 20);
              ctx.stroke();
            }
          }
          ctx.fillStyle = 'rgba(255,255,255,0.2)';
          rr(ctx, x - w / 2 + 40, y - h / 2 + 8, w - 100, 10, 5);
          ctx.fill();
        }
        var BM_DOTS = (function () {
          var rng = seeded(909),
            a = [];
          for (var i = 0; i < 46; i++)
            a.push([(rng() - 0.5) * 2 * 210, (rng() - 0.5) * 2 * 40, 2 + rng() * 4]);
          return a;
        })();
        function drawBaguette() {
          var open = M.bmOpen || 0,
            fold = M.fold || 0,
            bw = 2 * R - 8,
            bh = 132;
          ctx.fillStyle = 'rgba(60,30,10,0.28)';
          ctx.beginPath();
          ctx.ellipse(PX + 6, PY + bh / 2 + 12, bw / 2, 16, 0, 0, 6.283);
          ctx.fill();
          if (open <= 0) {
            drawCrustCapsule(PX, PY, bw, bh, true);
            if (M.sliceP > 0) {
              var ex = PX - R + 14 + M.sliceP * (2 * R - 28);
              ctx.lineCap = 'round';
              ctx.strokeStyle = '#4a230a';
              ctx.lineWidth = 9;
              ctx.beginPath();
              ctx.moveTo(PX - R + 14, PY - 8);
              ctx.lineTo(ex, PY - 8);
              ctx.stroke();
              ctx.strokeStyle = '#f7e6c0';
              ctx.lineWidth = 3;
              ctx.beginPath();
              ctx.moveTo(PX - R + 14, PY - 8);
              ctx.lineTo(ex, PY - 8);
              ctx.stroke();
            }
            return;
          }
          drawCrustCapsule(PX, PY, bw, bh, false);
          ctx.save();
          capsulePath(ctx, PX, PY, bw - 44, bh - 40);
          ctx.clip();
          ctx.fillStyle = '#f7e8c6';
          ctx.fillRect(PX - R, PY - 80, 2 * R, 160);
          ctx.fillStyle = 'rgba(200,160,100,0.35)';
          for (var i = 0; i < BM_DOTS.length; i++)
            (circle(ctx, PX + BM_DOTS[i][0], PY + BM_DOTS[i][1], BM_DOTS[i][2]), ctx.fill());
          ctx.drawImage(butterCv, PX - R, PY - R, 2 * R, 2 * R);
          ctx.drawImage(topCv, PX - R, PY - R, 2 * R, 2 * R);
          ctx.restore();
          var lidY = PY - (1 - fold) * 175 * open;
          drawCrustCapsule(PX, lidY, bw, bh, true);
        }
        function drawPuriIcon(id, x, y, sc) {
          var d = PURI[id];
          if (!d) return;
          ctx.save();
          ctx.translate(x, y);
          ctx.scale(sc, sc);
          ctx.fillStyle = 'rgba(0,0,0,0.18)';
          ctx.beginPath();
          ctx.ellipse(2, 24, 34, 9, 0, 0, 6.283);
          ctx.fill();
          ctx.fillStyle = '#e9e2d6';
          ctx.beginPath();
          ctx.moveTo(-36, 0);
          ctx.quadraticCurveTo(0, 46, 36, 0);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = d.col;
          ctx.beginPath();
          ctx.ellipse(0, 0, 34, 12, 0, 0, 6.283);
          ctx.fill();
          var rng = seeded(id.length * 31 + 5);
          for (var i = 0; i < 9; i++) {
            ctx.fillStyle = 'rgba(255,255,255,0.28)';
            circle(ctx, (rng() - 0.5) * 50, (rng() - 0.5) * 12 - 2, 2.5);
            ctx.fill();
          }
          ctx.restore();
        }
        var PP_R = 54;
        function drawPuri(p, i) {
          var x = p.x,
            y = p.y,
            sc = 1 + p.pop * 0.18;
          ctx.save();
          ctx.translate(x, y);
          ctx.scale(sc, sc);
          ctx.fillStyle = 'rgba(0,0,0,0.2)';
          ctx.beginPath();
          ctx.ellipse(3, PP_R * 0.85, PP_R * 0.9, 12, 0, 0, 6.283);
          ctx.fill();
          var g = ctx.createRadialGradient(-16, -18, 6, 0, 0, PP_R);
          g.addColorStop(0, '#f6cf7a');
          g.addColorStop(1, '#c58a2a');
          ctx.fillStyle = g;
          circle(ctx, 0, 0, PP_R);
          ctx.fill();
          ctx.strokeStyle = 'rgba(120,70,10,0.4)';
          ctx.lineWidth = 3;
          circle(ctx, 0, 0, PP_R);
          ctx.stroke();
          ctx.fillStyle = 'rgba(255,255,255,0.28)';
          circle(ctx, -PP_R * 0.32, -PP_R * 0.38, PP_R * 0.22);
          ctx.fill();
          if (p.crack) {
            ctx.fillStyle = '#5d2f0c';
            ctx.beginPath();
            ctx.ellipse(0, -PP_R * 0.42, 24, 15, 0, 0, 6.283);
            ctx.fill();
            var ks = Object.keys(p.fill);
            for (var k = 0; k < ks.length; k++) {
              ctx.fillStyle = PURI[ks[k]].col;
              circle(ctx, -14 + k * 14, -PP_R * 0.42 + (k % 2 ? 3 : -3), 7);
              ctx.fill();
            }
            if (p.pani > 0) {
              ctx.save();
              circle(ctx, 0, 0, PP_R - 3);
              ctx.clip();
              var ly = PP_R - clamp(p.pani / 1.1, 0, 1) * PP_R * 1.5;
              ctx.fillStyle = 'rgba(112,190,84,0.85)';
              ctx.fillRect(-PP_R, Math.max(-PP_R * 0.45, ly - PP_R * 0.45), 2 * PP_R, 2 * PP_R);
              ctx.restore();
              ctx.fillStyle = 'rgba(112,190,84,0.9)';
              ctx.beginPath();
              ctx.ellipse(
                0,
                -PP_R * 0.42,
                22 * clamp(p.pani, 0, 1),
                12 * clamp(p.pani, 0, 1),
                0,
                0,
                6.283
              );
              ctx.fill();
            }
          }
          ctx.restore();
          if (M.pourI === i) {
            var z0 = 0.78 / 1.25,
              z1 = 0.98 / 1.25,
              a0 = -Math.PI / 2;
            ctx.lineWidth = 9;
            ctx.strokeStyle = 'rgba(255,255,255,0.35)';
            ctx.beginPath();
            ctx.arc(x, y, PP_R + 14, a0, a0 + 6.283);
            ctx.stroke();
            ctx.strokeStyle = '#3ddc84';
            ctx.beginPath();
            ctx.arc(x, y, PP_R + 14, a0 + z0 * 6.283, a0 + z1 * 6.283);
            ctx.stroke();
            ctx.strokeStyle = p.pani > 0.98 ? '#ff5d5d' : '#ffd24a';
            ctx.lineWidth = 5;
            ctx.beginPath();
            ctx.arc(x, y, PP_R + 14, a0, a0 + (p.pani / 1.25) * 6.283);
            ctx.stroke();
          }
        }
        function drawPuriPlate() {
          ctx.fillStyle = 'rgba(60,30,10,0.25)';
          ctx.beginPath();
          ctx.ellipse(PX + 8, PY + 26, 262, 196, 0, 0, 6.283);
          ctx.fill();
          ctx.fillStyle = '#d9d0c0';
          ctx.beginPath();
          ctx.ellipse(PX, PY + 8, 256, 192, 0, 0, 6.283);
          ctx.fill();
          ctx.fillStyle = '#fbf8f2';
          ctx.beginPath();
          ctx.ellipse(PX, PY + 8, 236, 174, 0, 0, 6.283);
          ctx.fill();
          ctx.strokeStyle = 'rgba(200,60,60,0.35)';
          ctx.lineWidth = 5;
          ctx.beginPath();
          ctx.ellipse(PX, PY + 8, 222, 160, 0, 0, 6.283);
          ctx.stroke();
          for (var i = 0; i < M.pp.length; i++) drawPuri(M.pp[i], i);
        }
        function ppAt(x, y, pad) {
          for (var i = 0; i < M.pp.length; i++)
            if (dist(x, y, M.pp[i].x, M.pp[i].y) < PP_R + (pad || 0)) return i;
          return -1;
        }
        function ppNeed() {
          for (var i = 0; i < M.pp.length; i++)
            for (var k = 0; k < brief.tops.length; k++)
              if (!M.pp[i].fill[brief.tops[k]]) return { p: M.pp[i], ing: brief.tops[k] };
          return null;
        }
        function ppHas(t) {
          return M.pp.every(function (q) {
            return q.fill[t];
          });
        }
        function crackPuri(i, x, y) {
          var p = M.pp[i];
          p.crack = 1;
          p.pop = 1;
          M.crackErr += clamp(dist(x, y, p.x, p.y) / PP_R, 0, 1);
          sfx('chop');
          burst(p.x, p.y - 20, 12, ['#f6cf7a', '#fff', '#c58a2a'], 260, 5);
          if (
            M.pp.every(function (q) {
              return q.crack;
            })
          ) {
            M.ppGo = 'pp_fill';
            M.ppNext = 0.5;
          }
        }
        function fillPuri(i) {
          var p = M.pp[i],
            id = M.activeIng;
          if (!id || !p.crack || p.fill[id]) return;
          p.fill[id] = 1;
          p.pop = 0.7;
          sfx('grain');
          burst(p.x, p.y - 20, 8, [PURI[id].col, '#fff'], 200, 4);
          if (!ppNeed() && !M.ppNext) {
            M.ppGo = 'pp_pour';
            M.ppNext = 0.6;
          }
        }
        function finishPani() {
          var p = M.pp[M.pourI];
          M.pourI = -1;
          grabbed = null;
          pourLoop(0);
          if (!p) return;
          var l = p.pani;
          p.err = l < 0.78 ? 0.78 - l : l > 0.98 ? (l - 0.98) * 1.6 : 0;
          p.done = true;
          var ok = p.err === 0;
          floater(
            T(ok ? 'pour_ok' : l < 0.78 ? 'pour_low' : 'pour_high'),
            p.x,
            p.y - 70,
            ok ? '#b6ff8a' : '#ffe07a',
            34
          );
          sfx(ok ? 'good' : 'soft');
          if (ok) burst(p.x, p.y - 30, 12, ['#b6ff8a', '#fff'], 300, 5);
          if (
            M.pp.every(function (q) {
              return q.done;
            })
          ) {
            M.ppGo = 'finish';
            M.ppNext = 0.7;
          }
        }
        function ppUpdate(dt) {
          for (var i = 0; i < M.pp.length; i++)
            if (M.pp[i].pop > 0) M.pp[i].pop = Math.max(0, M.pp[i].pop - dt * 3);
          if (M.pourI >= 0) {
            var p = M.pp[M.pourI];
            if (P.down) {
              p.pani = Math.min(1.25, p.pani + dt / 1.5);
              if (Math.random() < dt * 16)
                part({
                  type: 'spark',
                  x: p.x + rnd(-8, 8),
                  y: p.y - 40,
                  vx: rnd(-20, 20),
                  vy: rnd(-60, -20),
                  g: 300,
                  life: 0.4,
                  size: rnd(2, 4),
                  col: '#8fd070',
                });
              if (p.pani >= 1.25) finishPani();
            } else finishPani();
          }
          if (M.ppNext > 0) {
            M.ppNext -= dt;
            if (M.ppNext <= 0) {
              M.ppNext = 0;
              if (M.ppGo === 'finish') finishProduct();
              else setStep(M.ppGo);
            }
          }
        }
        function buildBanhProd(tops, w, h) {
          var cv = mkCanvas(w * CQ, h * CQ),
            c = cv.getContext('2d');
          c.scale(CQ, CQ);
          var rng = seeded(515);
          c.fillStyle = 'rgba(0,0,0,0.25)';
          c.beginPath();
          c.ellipse(w / 2, h - 34, 230, 18, 0, 0, 6.283);
          c.fill();
          function half(y, hh, col1, col2) {
            var g = c.createLinearGradient(0, y, 0, y + hh);
            g.addColorStop(0, col1);
            g.addColorStop(1, col2);
            c.fillStyle = g;
            rr(c, 50, y, w - 100, hh, hh / 2);
            c.fill();
            c.strokeStyle = 'rgba(90,45,10,0.5)';
            c.lineWidth = 3;
            rr(c, 50, y, w - 100, hh, hh / 2);
            c.stroke();
          }
          half(h - 118, 70, '#d9a04e', '#a3651f');
          c.fillStyle = '#f7e8c6';
          c.fillRect(74, h - 130, w - 148, 40);
          c.fillStyle = 'rgba(176,128,86,0.95)';
          c.fillRect(74, h - 132, w - 148, 12);
          tops.forEach(function (t, k) {
            var d = TOPS[t];
            for (var i = 0; i < 46; i++) {
              var x = 84 + rng() * (w - 168),
                y = h - 158 + rng() * 34 + k * 3;
              if (d.kind === 'drizzle') {
                c.strokeStyle = d.col;
                c.lineWidth = 7;
                c.lineCap = 'round';
                c.beginPath();
                c.moveTo(x, y);
                c.lineTo(x + 18, y + 4);
                c.stroke();
              } else drawGrainShape(c, d.shape, x, y, rng() * 6, 1.5, pick(d.cols));
            }
          });
          half(h - 228, 96, '#ecb864', '#c98a3c');
          c.strokeStyle = 'rgba(255,236,190,0.6)';
          c.lineWidth = 6;
          c.lineCap = 'round';
          for (var i = 0; i < 6; i++) {
            c.beginPath();
            c.moveTo(130 + i * 62, h - 210);
            c.lineTo(154 + i * 62, h - 160);
            c.stroke();
          }
          return cv;
        }
        function buildPuriProd(w, h) {
          var cv = mkCanvas(w * CQ, h * CQ),
            c = cv.getContext('2d');
          c.scale(CQ, CQ);
          c.fillStyle = 'rgba(0,0,0,0.25)';
          c.beginPath();
          c.ellipse(w / 2, h - 26, 250, 26, 0, 0, 6.283);
          c.fill();
          c.fillStyle = '#d9d0c0';
          c.beginPath();
          c.ellipse(w / 2, h / 2 + 10, 262, 122, 0, 0, 6.283);
          c.fill();
          c.fillStyle = '#fbf8f2';
          c.beginPath();
          c.ellipse(w / 2, h / 2 + 10, 240, 106, 0, 0, 6.283);
          c.fill();
          for (var i = 0; i < 6; i++) {
            var x = w / 2 + ((i % 3) - 1) * 130,
              y = h / 2 + (i < 3 ? -30 : 44);
            var g = c.createRadialGradient(x - 14, y - 16, 5, x, y, 48);
            g.addColorStop(0, '#f6cf7a');
            g.addColorStop(1, '#c58a2a');
            c.fillStyle = g;
            circle(c, x, y, 46);
            c.fill();
            c.fillStyle = '#5d2f0c';
            c.beginPath();
            c.ellipse(x, y - 20, 22, 13, 0, 0, 6.283);
            c.fill();
            c.fillStyle = 'rgba(112,190,84,0.95)';
            c.beginPath();
            c.ellipse(x, y - 20, 18, 9, 0, 0, 6.283);
            c.fill();
            var f = M.pp[i] ? Object.keys(M.pp[i].fill) : [];
            f.forEach(function (id, k) {
              c.fillStyle = PURI[id].col;
              circle(c, x - 10 + k * 10, y - 22, 5);
              c.fill();
            });
          }
          return cv;
        }
        function finishProduct() {
          var used = Object.keys(M.tops).filter(function (k) {
            return M.tops[k] >= 8;
          });
          if (M.dish === 'banh') {
            M.revQ = clamp(
              ((M.sliceQ || 0.8) + M.butterScore / 25 + M.topScore / 25 + M.cutScore / 25) / 4,
              0,
              1
            );
            sliceCv = buildBanhProd(used.length ? used : brief.tops.slice(0, 2), 560, 300);
          } else {
            var crackQ = clamp(1 - M.crackErr / 6, 0.4, 1),
              fq = 0,
              pq = 0,
              i;
            for (i = 0; i < M.pp.length; i++) {
              var p = M.pp[i],
                have = 0,
                extra = 0;
              for (var k in p.fill)
                if (brief.tops.indexOf(k) >= 0) have++;
                else extra++;
              fq += clamp(have / brief.tops.length - 0.2 * extra, 0, 1);
              pq += clamp(1 - p.err * 1.6, 0.3, 1);
            }
            fq /= M.pp.length;
            pq /= M.pp.length;
            var tSec = TM - (M.ppT0 || TM);
            var plate = clamp(1 - (tSec - 26) / 45, 0.55, 1);
            M.ppAxes = [25 * crackQ, 25 * fq, 25 * pq, 25 * plate];
            M.revQ = (crackQ + fq + pq + plate) / 4;
            sliceCv = buildPuriProd(560, 300);
          }
          setStep('reveal');
          sfx('sparkle');
          custMood('wow');
        }

        function drawHUD() {
          ctx.fillStyle = 'rgba(20,10,40,0.7)';
          rr(ctx, 16, 20, 196, 60, 30);
          ctx.fill();
          drawCoin(50, 50, 1.2);
          txt(Math.round(dispCoins).toLocaleString('en-US'), 128, 51, 32, '#ffe07a', { max: 120 });
          if (S.streak >= 2 && scene === 'play') {
            ctx.fillStyle = 'rgba(255,90,30,0.9)';
            rr(ctx, 500, 26, 120, 48, 24);
            ctx.fill();
            txt('🔥 ×' + S.streak, 560, 51, 24, '#fff');
          }
          if ((scene === 'play' || scene === 'night') && !(toastCompact && toast && toast.t >= 0)) {
            var ev = eventFor(S.night);
            ctx.fillStyle = 'rgba(20,10,40,0.7)';
            rr(ctx, 236, 20, 248, 60, 30);
            ctx.fill();
            txt(
              (ev ? EV_ICON[ev] + ' ' : '') +
                T('night', { n: S.night }) +
                (scene === 'play'
                  ? '  ' + Math.min(night.idx + 1, night.count) + '/' + night.count
                  : ''),
              360,
              51,
              26,
              '#fff',
              { max: 228 }
            );
          }
          // short screens (OY < 22): the stall sign starts at y 92, so the gear and its label
          // tuck up to keep the label bottom at 84 (8 px clear of the sign); the gear top stays
          // on the pills' top line (20) and the label sits as a tab over the gear's lower rim
          var gC = OY < 22,
            gy = gC ? 46 : 50;
          ctx.fillStyle = 'rgba(20,10,40,0.7)';
          circle(ctx, 674, gy, gC ? 26 : 30);
          ctx.fill();
          ctx.save();
          ctx.translate(674, gy);
          if (gC) ctx.scale(0.8, 0.8);
          ctx.rotate(TM * 0.2);
          ctx.fillStyle = '#fff';
          for (var i = 0; i < 8; i++) {
            ctx.rotate(Math.PI / 4);
            ctx.fillRect(-4, -18, 8, 8);
          }
          circle(ctx, 0, 0, 12);
          ctx.fill();
          ctx.fillStyle = 'rgba(20,10,40,1)';
          circle(ctx, 0, 0, 5);
          ctx.fill();
          ctx.restore();
          // text label under the gear (every icon has words)
          ctx.fillStyle = 'rgba(20,10,40,0.7)';
          if (gC) {
            ctx.fillStyle = 'rgba(20,10,40,0.85)';
            rr(ctx, 628, 64, 92, 20, 10);
            ctx.fill();
            txt(T('settings'), 674, 74, 13, '#fff', { max: 84 });
          } else {
            rr(ctx, 628, 84, 92, 22, 11);
            ctx.fill();
            txt(T('settings'), 674, 96, 14, '#fff', { max: 84 });
          }
          ui({ x: 628, y: 14, w: 92, h: gC ? 70 : 92 }, function () {
            overlay = overlay ? null : 'settings';
          });
        }
        var toastCompact = false;
        function drawToast() {
          if (!toast || toast.t < 0) return;
          var life = toast.big ? 3.4 : 2.8,
            a = toast.t < 0.2 ? toast.t / 0.2 : toast.t > life - 0.5 ? (life - toast.t) / 0.5 : 1;
          var y =
            scene === 'play' ? (step === 'result' ? 1150 : 138 - OY * 0.5) : scene === 'shop' ? 1060 : 110;
          var sz = toast.big ? 34 : 28,
            th = toast.sub ? 92 : 56,
            compact = false;
          if (scene === 'play' && step !== 'result') {
            // in the sky between the HUD (incl. gear label, bottom 106) and the stall sign (top 92), 8 px clear of both
            var top = 106 - OY + 8,
              bot = 92 - 8;
            if (bot - top >= th) y = (top + bot) / 2;
            else {
              // short screens have no sky: the toast takes the top bar's centre slot over the night pill
              compact = true;
              y = 50 - OY;
            }
          }
          toastCompact = compact && toast.t >= 0;
          ctx.globalAlpha = clamp(a, 0, 1);
          if (compact) {
            ctx.font = font(26, 800);
            var cw2 = Math.min(264, ctx.measureText(toast.text).width + 48);
            if (toast.sub) {
              ctx.font = font(15, 700);
              cw2 = Math.min(264, Math.max(cw2, ctx.measureText(toast.sub).width + 40));
            }
            ctx.save();
            ctx.translate(360, y);
            ctx.fillStyle = toast.big ? 'rgba(160,30,20,0.96)' : 'rgba(30,14,4,0.92)';
            rr(ctx, -cw2 / 2, -30, cw2, 60, 30);
            ctx.fill();
            if (toast.big) {
              ctx.strokeStyle = '#ffd24a';
              ctx.lineWidth = 3;
              rr(ctx, -cw2 / 2, -30, cw2, 60, 30);
              ctx.stroke();
            }
            txt(toast.text, 0, toast.sub ? -8 : 1, toast.sub ? 22 : 26, '#ffe07a', { max: cw2 - 32 });
            if (toast.sub) txt(toast.sub, 0, 16, 15, '#fff3d0', { max: cw2 - 32, w: 700 });
            ctx.restore();
            ctx.globalAlpha = 1;
            return;
          }
          ctx.font = font(sz, 800);
          var w = Math.min(680, ctx.measureText(toast.text).width + 70);
          if (toast.sub) {
            ctx.font = font(22, 700);
            w = Math.min(680, Math.max(w, ctx.measureText(toast.sub).width + 60));
          }
          var h = th,
            sc = toast.big ? eBack(clamp(toast.t / 0.35, 0, 1)) : 1;
          ctx.save();
          ctx.translate(360, y + (1 - a) * 20);
          ctx.scale(sc, sc);
          ctx.fillStyle = toast.big ? 'rgba(160,30,20,0.94)' : 'rgba(30,14,4,0.88)';
          rr(ctx, -w / 2, -h / 2, w, h, 28);
          ctx.fill();
          if (toast.big) {
            ctx.strokeStyle = '#ffd24a';
            ctx.lineWidth = 4;
            rr(ctx, -w / 2, -h / 2, w, h, 28);
            ctx.stroke();
          }
          txt(toast.text, 0, toast.sub ? -16 : 1, sz, '#ffe07a', { max: w - 40 });
          if (toast.sub) txt(toast.sub, 0, 24, 22, '#fff3d0', { max: w - 40, w: 700 });
          ctx.restore();
          ctx.globalAlpha = 1;
        }
        function drawLangChips(y) {
          y += OY;
          // tall screens: two rows with roomy chips; short screens: one row, each chip sized to its name
          var others = S.langOrder.slice(1),
            gap = 8,
            two = OY >= 60 && others.length > 4,
            perRow = two ? Math.ceil(others.length / 2) : others.length,
            fs = 19;
          ctx.font = '700 ' + fs + 'px system-ui, -apple-system, "Segoe UI", sans-serif';
          var tw = others.map(function (l) {
            return ctx.measureText(MM_LANG_SHORT[l]).width;
          });
          others.forEach(function (l, i) {
            var row = two ? Math.floor(i / perRow) : 0,
              rowItems = others.slice(row * perRow, row * perRow + perRow),
              k = i - row * perRow,
              cw,
              x;
            if (two) {
              cw = 160;
              x = (W - (rowItems.length * cw + (rowItems.length - 1) * gap)) / 2 + k * (cw + gap);
            } else {
              var pad = 12,
                sum = 0;
              rowItems.forEach(function (_, j) {
                sum += tw[j] + 2 * pad;
              });
              var avail = W - 24 - (rowItems.length - 1) * gap,
                sc = Math.min(1, avail / sum);
              cw = (tw[k] + 2 * pad) * sc;
              x = 12;
              for (var j = 0; j < k; j++) x += (tw[j] + 2 * pad) * sc + gap;
              x += (avail - Math.min(avail, sum)) / 2;
            }
            var cy = two ? y - 54 + row * 54 : y;
            ctx.fillStyle = 'rgba(20,10,40,0.72)';
            rr(ctx, x, cy - 22, cw, 44, 22);
            ctx.fill();
            ctx.strokeStyle = 'rgba(255,224,122,0.5)';
            ctx.lineWidth = 2;
            rr(ctx, x, cy - 22, cw, 44, 22);
            ctx.stroke();
            txtLang(MM_LANG_SHORT[l], x + cw / 2, cy + 1, two ? fs : fs * Math.min(1, cw / (tw[k] + 24)), '#fff', l, cw - 24);
            ui({ x: x, y: cy - 26, w: cw, h: 52 }, function () {
              setLang(l);
            });
          });
        }
        function drawSettings() {
          ctx.fillStyle = 'rgba(10,5,20,0.7)';
          ctx.fillRect(0, -OY, W, H + 2 * OY);
          ui({ x: 0, y: -OY, w: W, h: H + 2 * OY }, function () {
            overlay = null;
          });
          var x = 50,
            y = 150,
            w = 620,
            h = 960,
            rtl = RTL();
          ui({ x: x, y: y, w: w, h: h }, function () {});
          ctx.fillStyle = '#fff8ea';
          rr(ctx, x, y, w, h, 40);
          ctx.fill();
          txt(T('settings'), 360, y + 58, 46, '#d8392b');
          txt(T('lang'), x + 40, y + 122, 26, '#7a4a26', { align: 'left', ra: x + w - 40 });
          ctx.fillStyle = '#1e9a57';
          rr(ctx, x + 40, y + 148, w - 80, 76, 26);
          ctx.fill();
          txtLang('🌐 ' + MM_LANG_NAMES[LANG], 360, y + 188, 32, '#fff', LANG);
          var lrows = Math.ceil((S.langOrder.length - 1) / 2),
            lpitch = lrows > 3 ? 64 : 82,
            lh = lrows > 3 ? 56 : 68;
          S.langOrder.slice(1).forEach(function (l, i) {
            var bx = x + 40 + (i % 2) * 280,
              by = y + 244 + Math.floor(i / 2) * lpitch;
            ctx.fillStyle = '#f3e7d2';
            rr(ctx, bx, by, 260, lh, 22);
            ctx.fill();
            txtLang(MM_LANG_NAMES[l], bx + 130, by + lh / 2 + 1, 25, COL.ink, l, 244);
            ui({ x: bx, y: by, w: 260, h: lh }, function () {
              setLang(l);
            });
          });
          var ty = y + 506;
          [
            ['sound', 'sfx'],
            ['music', 'mus'],
          ].forEach(function (r, i) {
            var yy = ty + i * 88,
              on = S[r[1]],
              tx = rtl ? x + 40 : x + w - 200;
            txt(T(r[0]), x + 40, yy + 35, 30, COL.ink, { align: 'left', ra: x + w - 40, max: 300 });
            ctx.fillStyle = on ? '#1e9a57' : '#c9b89c';
            rr(ctx, tx, yy, 160, 70, 35);
            ctx.fill();
            ctx.fillStyle = '#fff';
            circle(ctx, on ? tx + 125 : tx + 35, yy + 35, 28);
            ctx.fill();
            txt(on ? T('on') : T('off'), on ? tx + 50 : tx + 110, yy + 36, 20, '#fff', { max: 76 });
            ui({ x: tx, y: yy, w: 160, h: 70 }, function () {
              S[r[1]] = !S[r[1]];
              applyVolumes();
              save();
            });
          });
          if (
            scene === 'play' &&
            M &&
            ['pour', 'bubble', 'lift', 'butter', 'topping', 'cut', 'batter'].indexOf(step) >= 0 &&
            M.sepT < 0 &&
            M.foldTo < 0
          ) {
            ui(
              btn(x + 60, y + 700, w - 120, 84, T('restart'), '#ff9f1c', { size: 28 }),
              function () {
                overlay = null;
                parts.length = 0;
                grabbed = null;
                newMartabak();
                setStep(firstStep());
              }
            );
          }
          ui(btn(x + 150, y + 830, w - 300, 90, T('close'), '#d8392b', { size: 32 }), function () {
            overlay = null;
          });
        }
        function drawParts() {
          for (var i = 0; i < parts.length; i++) {
            var p = parts[i],
              k = p.t / p.life;
            if (p.type === 'fall') {
              var e = eIn(k),
                x = lerp(p.x0, p.x1, e),
                y = lerp(p.y0, p.y1, e);
              if (p.kind === 'sugar') {
                ctx.fillStyle = '#ffffff';
                ctx.fillRect(x - 1.8, y - 1.8, 3.6, 3.6);
              } else if (TOPS[p.kind] && TOPS[p.kind].shape && TOPS[p.kind].cols) {
                drawGrainShape(
                  ctx,
                  TOPS[p.kind].shape,
                  x,
                  y,
                  p.a + k * 4,
                  1.1,
                  TOPS[p.kind].cols[0]
                );
              }
              continue;
            }
            ctx.globalAlpha = clamp(1 - k, 0, 1);
            if (p.type === 'smoke') {
              ctx.fillStyle = rgba(p.col, 0.25 * (1 - k));
              circle(ctx, p.x, p.y, p.size * (1 + k));
              ctx.fill();
            } else if (p.type === 'star') {
              ctx.fillStyle = p.col;
              starPath(p.x, p.y, p.size * Math.sin(k * Math.PI));
              ctx.fill();
            } else if (p.type === 'confetti') {
              ctx.save();
              ctx.translate(p.x, p.y);
              ctx.rotate(p.rot);
              ctx.fillStyle = p.col;
              ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
              ctx.restore();
              ctx.globalAlpha = 1;
            } else if (p.type === 'coinfly') {
              var e2 = eIO(k);
              ctx.globalAlpha = 1;
              drawCoin(
                lerp(p.x, p.tx, e2),
                lerp(p.y, p.ty, e2) - Math.sin(e2 * Math.PI) * 120,
                0.9
              );
            } else if (p.type === 'drip') {
              ctx.fillStyle = p.col;
              ctx.beginPath();
              ctx.ellipse(p.x, p.y, p.size * 0.7, p.size, 0, 0, 6.283);
              ctx.fill();
            } else {
              ctx.fillStyle = p.col;
              circle(ctx, p.x, p.y, p.size);
              ctx.fill();
            }
            ctx.globalAlpha = 1;
          }
        }
        function drawFloaters() {
          for (var i = 0; i < floaters.length; i++) {
            var f = floaters[i],
              s = eBack(clamp(f.t / 0.25, 0, 1)),
              a = f.t > 1.1 ? 1 - (f.t - 1.1) / 0.4 : 1;
            ctx.globalAlpha = clamp(a, 0, 1);
            ctx.save();
            ctx.translate(f.x, f.y);
            ctx.scale(s, s);
            txt(f.text, 0, 0, f.size, f.col, { stroke: '#3b1d0e', sw: 8, max: 640 });
            ctx.restore();
            ctx.globalAlpha = 1;
          }
        }

        // ---------- LOOP ----------
        var last = performance.now(),
          ewma = 16,
          slowT = 0,
          perf = { n: 0, js: 0, max: 0, frames: 0 };
        function frame(now) {
          var dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
          last = now;
          var t0 = performance.now();
          try {
            camFxTick(dt);
            if (CAMFX.slow > 0) dt *= 0.3;
          } catch (e) {}
          try {
            update(dt);
          } catch (e) {
            showErr(e);
          }
          try {
            if (scene === 'boot') updateLoader(dt);
          } catch (e) {
            showErr(e);
          }
          try {
            render();
          } catch (e) {
            showErr(e);
            try {
              ctx.setTransform(1, 0, 0, 1, 0, 0);
              ctx.globalAlpha = 1;
            } catch (x) {}
          }
          var js = performance.now() - t0;
          perf.frames++;
          if (scene === 'play') {
            perf.n++;
            perf.js += js;
            if (js > perf.max) perf.max = js;
          }

          // one-way quality watchdog (only while actually playing)
          if ((scene === 'play' || (scene === 'title' && titleT > 3)) && !document.hidden) {
            ewma = ewma * 0.95 + dt * 1000 * 0.05;
            if (ewma > 19.5 && dprCap > 1) {
              slowT += dt;
              if (slowT > 2) {
                // far too slow: drop straight to 1x so the cache rebuild hitch happens only once
                dprCap = ewma > 26 ? 1 : Math.max(1, dprCap - 0.5);
                resize();
                slowT = 0;
                ewma = 16;
                log('quality down dpr ' + dprCap);
              }
            } else slowT = 0;
          }
          requestAnimationFrame(frame);
        }
        requestAnimationFrame(frame);

        // ---------- LOADER (real tasks, weighted, never ahead of reality) ----------
        var TASKS = [];
        function task(w, max, fn) {
          TASKS.push({ w: w, max: max, fn: fn });
          LOAD.total += w;
        }
        function nextFrame() {
          return new Promise(function (r) {
            var done = false;
            function go() {
              if (!done) {
                done = true;
                r();
              }
            }
            requestAnimationFrame(go);
            setTimeout(go, 60);
          });
        }
        function updateLoader(dt) {
          if (LOAD.shown < LOAD.done)
            LOAD.shown = Math.min(
              LOAD.done,
              LOAD.shown +
                Math.max(LOAD.total * dt * 1.6, (LOAD.done - LOAD.shown) * Math.min(1, dt * 9))
            );
          if (LOAD.fin >= 0) {
            LOAD.fin += dt;
            if (LOAD.fin > 0.95) {
              goScene(PLAY ? 'title' : 'edit', true);
              titleT = 0;
              bootFade = 1;
              if (PLAY && pendingAway) overlay = 'away';
              if (!PLAY && LIB && LIB.editMenu && LIB.editMenu.close) {
                try {
                  LIB.editMenu.close();
                } catch (e) {}
              }
            }
          } else if (LOAD.total && LOAD.done >= LOAD.total && LOAD.shown >= LOAD.total) {
            LOAD.fin = 0;
            sfx('sparkle');
            burst(360, 690, 40, ['#ffd24a', '#fff', '#ff8fa3'], 600, 9);
          }
        }
        LANG = detectLang();
        saveTimer = 0;
        function fontLoad(spec, text) {
          return document.fonts && document.fonts.load
            ? document.fonts.load(spec, text)
            : Promise.resolve();
        }
        // Load saved language before fonts so startup fetches only the glyph subset this player uses.
        var FONT_LOADS = Object.create(null);
        function loadLangFonts(l) {
          l = l || LANG;
          if (FONT_LOADS[l]) return FONT_LOADS[l];
          var jobs = [
            fontLoad('800 40px "Baloo 2"', 'Martabak'),
            fontLoad('700 20px "Baloo 2"', 'Martabak'),
          ];
          if (l === 'hi') jobs.push(fontLoad('800 40px "Baloo 2"', 'नमस्ते'));
          else if (l === 'bn') jobs.push(fontLoad('800 40px "Baloo 2"', 'বাংলা'));
          else if (l === 'vi') jobs.push(fontLoad('800 40px "Baloo 2"', 'Tiếng Việt'));
          if (l === 'ar') jobs.push(fontLoad('800 40px "Baloo Bhaijaan 2"', 'مرحبا'));
          FONT_LOADS[l] = Promise.all(jobs).then(function (r) {
            return r;
          }).catch(function (e) {
            delete FONT_LOADS[l];
            throw e;
          });
          return FONT_LOADS[l];
        }
        async function loadSaveAndLang() {
          await loadSave();
          if (S.lang) LANG = S.lang;
          else S.lang = LANG;
          if (!S.langOrder || S.langOrder.length !== MM_LANGS.length)
            S.langOrder = ['en', 'id', 'hi', 'vi', 'es', 'bn', 'ar', 'fr'];
          // the active language heads the list, so the chips offer every other language once
          var li = S.langOrder.indexOf(LANG);
          if (li > 0) {
            S.langOrder[li] = S.langOrder[0];
            S.langOrder[0] = LANG;
          }
          try {
            computeAway(S.ts);
            ensureQuests();
          } catch (e) {
            log('ret ' + e.message);
          }
          try {
            document.documentElement.lang = LANG;
            document.documentElement.dir = LANG === 'ar' ? 'rtl' : 'ltr';
          } catch (e) {}
          saveTimer = 0;
        }
        task(18, 3200, loadSaveAndLang);
        task(28, 3000, function () {
          return loadLangFonts(LANG);
        });
        task(14, 2000, function () {
          buildBg();
        });
        task(12, 2000, function () {
          buildStatic();
        });
        task(10, 2000, function () {
          demoSlice = buildSlice(['meses', 'keju', 'susu'], 'original', 1, 560, 300);
        });
        task(8, 2000, function () {
          // warm glyph caches for the active language + shared UI
          var c = mkCanvas(64, 64).getContext('2d');
          [
            's_pour',
            's_sugar',
            's_butter',
            's_top',
            's_cut',
            's_serve',
            'h1',
            'h2',
            'score',
            'tip',
          ].forEach(function (k) {
            c.font = font(30, 800);
            c.fillText(T(k), 0, 30);
            c.font = font(21, 700);
            c.fillText(T(k), 0, 30);
          });
          TOP_ORDER.forEach(function (t) {
            c.fillText(IT(t), 0, 30);
          });
        });
        task(10, 2000, function () {
          // warm cake layers & crust path once
          newMartabak();
          M.batter = 'original';
          buildCrust();
          bakeHole(0, 0, 4);
          clearLayer(HC);
          M = null;
        });
        window.__ftState = function () {
          return scene;
        };
        // Switch a game that started in edit mode over to normal play: load the player's save,
        // then open the title screen (or let the loader open it if it is still running).
        var toPlayP = null;
        window.__mmToPlay = function () {
          if (PLAY) return toPlayP || Promise.resolve();
          PLAY = true;
          PX = clamp(cfgPath('editor.panX', PX), 150, 570);
          PY = clamp(cfgPath('editor.panY', PY), 560, 900);
          loadComplete = false;
          loadInProgress = false;
          toPlayP = (async function () {
            try {
              await loadSaveAndLang();
              loadLangFonts(LANG).catch(function () {});
            } catch (e) {
              log('play handover ' + (e && e.message));
            }
            dispCoins = S.coins;
            bgDirty = true;
            if (scene !== 'boot') {
              overlay = pendingAway ? 'away' : null;
              goScene('title', true);
              titleT = 0;
            }
          })();
          return toPlayP;
        };
        // run() resolve saat semua task loader selesai (host mencatat runMs)
        await (async function () {
          for (var i = 0; i < TASKS.length; i++) {
            var t = TASKS[i];
            try {
              await Promise.race([
                Promise.resolve().then(t.fn),
                new Promise(function (r) {
                  setTimeout(r, t.max);
                }),
              ]);
            } catch (e) {
              log('load task ' + i + ' ' + (e && e.message));
            }
            LOAD.done += t.w;
            await nextFrame();
          }
          dispCoins = S.coins;
          bgDirty = true;
        })();
      }

      window.run = run;

      // ---------- Standalone fallback (only when opened outside Astrocade) ----------
      (function () {
        function mockLib() {
          var store = null,
            board = [];
          return {
            log: function (m) {
              try {
                console.log(m);
              } catch (e) {}
            },
            getAsset: function () {
              return null;
            },
            showGameParameters: function () {},
            getUserGameState: function () {
              return Promise.resolve({ state: store });
            },
            saveUserGameState: function (s) {
              store = s;
              return Promise.resolve();
            },
            addPlayerScoreToLeaderboard: function (s) {
              board = [{ username: 'You', score: s, isCurrentPlayer: true }];
              return Promise.resolve();
            },
            getTopNEntriesFromLeaderboard: function () {
              return Promise.resolve({
                entries: board
                  .concat([
                    { username: 'chef_rina', score: 4210 },
                    { username: 'budi.bakes', score: 2980 },
                  ])
                  .sort(function (a, b) {
                    return b.score - a.score;
                  }),
                userRank: null,
              });
            },
          };
        }
        window.addEventListener('load', function () {
          setTimeout(function () {
            if (window.__mmStarted) return;
            if (typeof lib === 'undefined' && !window.lib) {
              window.lib = window.__mmMock || mockLib();
              run('play');
            }
          }, 400);
        });
      })();
    