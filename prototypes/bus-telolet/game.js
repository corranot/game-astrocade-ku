// Bus Telolet main game module.
const { defaultSave, sanitizeSave, pacing, createEncounterRouter, createPitchRamp, nearMissTier, nearMissPay, STICKERS, stickersEarned, BOSSES, bossFor, dayNum, streakNext, STOP_GLYPH, EID, eventFor, DAILY_ROUTES, dailyRouteFor, dailyRoutePayout } = window.BTLogic;

      /* BUS TELOLET — full game (three.js r186 ES modules). Contract: global async run(mode). */
      'use strict';
      const BT = (window.BT = {});
      const LANG_LIST = ['en', 'id', 'hi', 'vi', 'es', 'bn', 'ar'];
      const LANG_NATIVE = {
        en: 'English',
        id: 'Indonesia',
        hi: 'हिन्दी',
        vi: 'Tiếng Việt',
        es: 'Español',
        bn: 'বাংলা',
        ar: 'العربية',
      };
      /* ---------- I18N: key -> [en,id,hi,vi,es,pt,ar] ---------- */
      const TR = {
        dailyRoute: ['DAILY ROUTE', 'RUTE HARIAN', 'दैनिक रूट', 'TUYẾN HÔM NAY', 'RUTA DIARIA', 'দৈনিক রুট', 'المسار اليومي'],
        dailyRouteBonus: ['Daily route bonus +{0}', 'Bonus rute harian +{0}', 'दैनिक रूट बोनस +{0}', 'Thưởng tuyến hôm nay +{0}', 'Bono de ruta diaria +{0}', 'দৈনিক রুট বোনাস +{0}', 'مكافأة المسار اليومي +{0}'],
        dailyRouteDone: ['BONUS CLAIMED', 'BONUS DIAMBIL', 'बोनस मिल गया', 'ĐÃ NHẬN THƯỞNG', 'BONO COBRADO', 'বোনাস নেওয়া হয়েছে', 'تم استلام المكافأة'],
        dailyRouteOn: ['ON', 'AKTIF', 'चालू', 'BẬT', 'ACTIVA', 'চালু', 'مفعّل'],
        dailyRouteOff: ['OFF · TAP TO JOIN', 'NONAKTIF · KETUK UNTUK IKUT', 'बंद · शामिल करने को टैप', 'TẮT · CHẠM ĐỂ THAM GIA', 'INACTIVA · TOCA PARA UNIRTE', 'বন্ধ · যোগ দিতে ট্যাপ', 'متوقف · اضغط للانضمام'],
        dailyRouteToggle: ['Toggle today\'s route', 'Ubah pilihan rute harian', 'आज का रूट बदलें', 'Đổi tuyến hôm nay', 'Cambiar la ruta de hoy', 'আজকের রুট বদলান', 'تبديل مسار اليوم'], 
        dr_rice: ['Rice Fields', 'Jalur Sawah', 'धान के खेत', 'Đường Đồng Lúa', 'Arrozales', 'ধানের মাঠ', 'حقول الأرز'],
        dr_beach: ['Beach Road', 'Jalan Pantai', 'समुद्र तट सड़क', 'Đường Ven Biển', 'Carretera de Playa', 'সমুদ্রসৈকত সড়ক', 'طريق الشاطئ'],
        dr_city: ['City Night', 'Kota Malam', 'रात का शहर', 'Thành Phố Đêm', 'Ciudad Nocturna', 'রাতের শহর', 'مدينة الليل'],
        dr_mountain: ['Mountain Pass', 'Jalur Pegunungan', 'पहाड़ी दर्रा', 'Đèo Núi', 'Paso de Montaña', 'পাহাড়ি গিরিপথ', 'ممر الجبل'],
        dr_market: ['Market Lights', 'Lampu Pasar', 'बाज़ार की रोशनी', 'Chợ Đêm', 'Mercado Nocturno', 'বাজারের আলো', 'أضواء السوق'],
        share: ['SHARE', 'BAGIKAN', 'शेयर करें', 'CHIA SẺ', 'COMPARTIR', 'শেয়ার', 'مشاركة'],
        shareTitle: ['Bus Telolet highlight', 'Momen Bus Telolet', 'बस टेलोलेट का पल', 'Khoảnh Khắc Bus Telolet', 'Momento Bus Telolet', 'বাস টেলোলেট মুহূর্ত', 'لقطة باص تيلوليت'],
        shareCombo: ['I hit TELOLET combo x{0} in Bus Telolet!', 'Aku dapat combo TELOLET x{0} di Bus Telolet!', 'Bus Telolet में मेरा TELOLET कॉम्बो x{0}!', 'Tôi đạt combo TELOLET x{0} trong Bus Telolet!', '¡Logré combo TELOLET x{0} en Bus Telolet!', 'Bus Telolet-এ আমার TELOLET কম্বো x{0}!', 'حققت سلسلة تيلوليت x{0} في Bus Telolet!'],
        shareBoss: ['I beat {0} in Bus Telolet!', 'Aku mengalahkan {0} di Bus Telolet!', 'मैंने Bus Telolet में {0} को हराया!', 'Tôi đã đánh bại {0} trong Bus Telolet!', '¡Vencí a {0} en Bus Telolet!', 'আমি Bus Telolet-এ {0}-কে হারিয়েছি!', 'هزمت {0} في Bus Telolet!'],
        shareUnavailable: ['Sharing is unavailable right now.', 'Fitur berbagi belum tersedia.', 'शेयर अभी उपलब्ध नहीं है।', 'Chia sẻ hiện chưa khả dụng.', 'Compartir no está disponible ahora.', 'শেয়ার এখন পাওয়া যাচ্ছে না।', 'المشاركة غير متاحة الآن.'],
        evOnly: ['Event only', 'Khusus event', 'सिर्फ़ इवेंट में', 'Chỉ trong sự kiện', 'Solo en eventos', 'শুধু ইভেন্টে', 'خاص بالفعاليات'],
        evLiv: ['Event livery unlocked: Red & White!', 'Livery event terbuka: Merah Putih!', 'इवेंट लिवरी खुली: लाल-सफ़ेद!', 'Mở khóa sơn sự kiện: Đỏ Trắng!', '¡Librea de evento: Rojo y Blanco!', 'ইভেন্ট লিভারি খুলল: লাল-সাদা!', 'تم فتح طلاء الفعالية: أحمر وأبيض!'],
        ev_mudik: ['Mudik Season', 'Musim Mudik', 'मुदिक सीज़न', 'Mùa Mudik', 'Temporada Mudik', 'মুদিক মৌসুম', 'موسم العودة'],
        ev_merdeka: ['Independence Week', 'Pekan Merdeka', 'आज़ादी सप्ताह', 'Tuần Độc Lập', 'Semana de la Independencia', 'স্বাধীনতা সপ্তাহ', 'أسبوع الاستقلال'],
        ev_newyear: ['New Year Rush', 'Tahun Baru', 'नया साल', 'Năm Mới', 'Año Nuevo', 'নববর্ষ', 'رأس السنة'],
        s_event: ['Festival Driver', 'Sopir Festival', 'त्योहार चालक', 'Tài Xế Lễ Hội', 'Conductor Festivo', 'উৎসবের চালক', 'سائق المهرجان'],
        streakB: ['Day {0} streak! +{1}', 'Hari ke-{0} beruntun! +{1}', 'लगातार {0} दिन! +{1}', 'Chuỗi {0} ngày! +{1}', '¡Racha de {0} días! +{1}', 'টানা {0} দিন! +{1}', 'سلسلة {0} أيام! +{1}'],
        album: ['Sticker Album', 'Album Stiker', 'स्टिकर एल्बम', 'Album Nhãn Dán', 'Álbum de Pegatinas', 'স্টিকার অ্যালবাম', 'ألبوم الملصقات'],
        newStk: ['New sticker: {0}!', 'Stiker baru: {0}!', 'नया स्टिकर: {0}!', 'Nhãn mới: {0}!', '¡Pegatina nueva: {0}!', 'নতুন স্টিকার: {0}!', 'ملصق جديد: {0}!'],
        boss: ['BOSS: {0}', 'BOS: {0}', 'बॉस: {0}', 'TRÙM: {0}', 'JEFE: {0}', 'বস: {0}', 'الزعيم: {0}'],
        s_shift: ['First Shift', 'Setoran Pertama', 'पहली शिफ्ट', 'Ca Đầu Tiên', 'Primer Turno', 'প্রথম শিফট', 'أول وردية'],
        s_tel5: ['Telolet x5', 'Telolet x5', 'टेलोलेट x5', 'Telolet x5', 'Telolet x5', 'টেলোলেট x5', 'تيلوليت x5'],
        s_tel10: ['Telolet Legend', 'Legenda Telolet', 'टेलोलेट लीजेंड', 'Huyền Thoại Telolet', 'Leyenda Telolet', 'টেলোলেট কিংবদন্তি', 'أسطورة تيلوليت'],
        s_near: ['Close Call', 'Nyaris!', 'बाल-बाल', 'Suýt Chạm', 'Por Poco', 'অল্পের জন্য', 'نجاة'],
        s_near5: ['Dodge Master x5', 'Raja Selip x5', 'चकमा मास्टर x5', 'Vua Né x5', 'Maestro Esquivo x5', 'ডজ মাস্টার x5', 'سيد المراوغة x5'],
        s_rival: ['Rival Beaten', 'Rival Kalah', 'प्रतिद्वंदी हारा', 'Hạ Đối Thủ', 'Rival Vencido', 'প্রতিদ্বন্দ্বী হারল', 'هزيمة المنافس'],
        s_boss: ['Boss Slayer', 'Penakluk Bos', 'बॉस विजेता', 'Diệt Trùm', 'Cazajefes', 'বস বিজয়ী', 'قاهر الزعماء'],
        s_rain: ['Rain Rider', 'Tembus Hujan', 'बारिश सवार', 'Lái Dưới Mưa', 'Bajo la Lluvia', 'বৃষ্টির চালক', 'سائق المطر'],
        s_night: ['Night Owl', 'Bus Malam', 'रात का उल्लू', 'Cú Đêm', 'Búho Nocturno', 'রাতের পেঁচা', 'بومة الليل'],
        s_perf: ['10 Perfect Stops', '10 Halte Sempurna', '10 परफेक्ट स्टॉप', '10 Điểm Dừng Hoàn Hảo', '10 Paradas Perfectas', '১০ নিখুঁত স্টপ', '10 توقفات مثالية'],
        s_km: ['10 km Driven', 'Tempuh 10 km', '10 km चलाया', 'Chạy 10 km', '10 km Recorridos', '১০ কিমি চালানো', 'قطع 10 كم'],
        s_rich: ['Rp 50.000 Shift', 'Setoran Rp 50.000', 'Rp 50.000 शिफ्ट', 'Ca Rp 50.000', 'Turno Rp 50.000', 'Rp ৫০.০০০ শিফট', 'وردية 50.000 روبية'],
        s_route: ['Route Complete', 'Rute Tamat', 'रूट पूरा', 'Hoàn Thành Tuyến', 'Ruta Completa', 'রুট সম্পূর্ণ', 'اكتمال المسار'],
        nearMiss: ['CLOSE CALL! x{0}', 'NYARIS! x{0}', 'बाल-बाल! x{0}', 'SUÝT CHẠM! x{0}', '¡POR POCO! x{0}', 'অল্পের জন্য! x{0}', 'نجاة! x{0}'],
        play: ['DRIVE', 'JALAN', 'चलाओ', 'LÁI XE', 'CONDUCIR', 'চালাও', 'انطلق'],
        best: [
          'Best shift',
          'Setoran terbaik',
          'सबसे अच्छी शिफ्ट',
          'Ca tốt nhất',
          'Mejor turno',
          'সেরা শিফট',
          'أفضل وردية',
        ],
        wallet: ['Wallet', 'Dompet', 'बटुआ', 'Ví', 'Cartera', 'মানিব্যাগ', 'المحفظة'],
        garage: ['Garage', 'Garasi', 'गैराज', 'Gara', 'Garaje', 'গ্যারেজ', 'المرآب'],
        ranking: [
          'Ranking',
          'Peringkat',
          'रैंकिंग',
          'Xếp hạng',
          'Ranking',
          'র‍্যাঙ্কিং',
          'الترتيب',
        ],
        missions: ['Missions', 'Misi', 'मिशन', 'Nhiệm vụ', 'Misiones', 'মিশন', 'المهام'],
        settings: [
          'Settings',
          'Pengaturan',
          'सेटिंग्स',
          'Cài đặt',
          'Ajustes',
          'সেটিংস',
          'الإعدادات',
        ],
        sound: ['Sound', 'Suara', 'आवाज़', 'Âm thanh', 'Sonido', 'শব্দ', 'الصوت'],
        music: ['Music', 'Musik', 'संगीत', 'Nhạc', 'Música', 'সঙ্গীত', 'الموسيقى'],
        vibration: ['Vibration', 'Getar', 'कंपन', 'Rung', 'Vibración', 'কম্পন', 'الاهتزاز'],
        on: ['ON', 'NYALA', 'चालू', 'BẬT', 'SÍ', 'চালু', 'تشغيل'],
        off: ['OFF', 'MATI', 'बंद', 'TẮT', 'NO', 'বন্ধ', 'إيقاف'],
        loading: [
          'Loading',
          'Memuat',
          'लोड हो रहा है',
          'Đang tải',
          'Cargando',
          'লোড হচ্ছে',
          'جارٍ التحميل',
        ],
        ready: ['Ready!', 'Siap!', 'तैयार!', 'Sẵn sàng!', '¡Listo!', 'তৈরি!', 'جاهز!'],
        telolet: ['TELOLET', 'TELOLET', 'टेलोलेट', 'TELOLET', 'TELOLET', 'টেলোলেট', 'تيلوليت'],
        brake: ['BRAKE', 'REM', 'ब्रेक', 'PHANH', 'FRENO', 'ব্রেক', 'فرامل'],
        next: [
          'Next stop',
          'Halte berikut',
          'अगला स्टॉप',
          'Trạm kế',
          'Próxima parada',
          'পরের স্টপ',
          'المحطة التالية',
        ],
        perfect: [
          'PERFECT STOP!',
          'BERHENTI PAS!',
          'परफेक्ट स्टॉप!',
          'DỪNG HOÀN HẢO!',
          '¡PARADA PERFECTA!',
          'নিখুঁত স্টপ!',
          'توقف مثالي!',
        ],
        good: [
          'Nice stop',
          'Berhenti bagus',
          'अच्छा स्टॉप',
          'Dừng tốt',
          'Buena parada',
          'ভালো স্টপ',
          'توقف جيد',
        ],
        missed: [
          'Missed stop!',
          'Kelewatan halte!',
          'स्टॉप छूट गया!',
          'Lỡ trạm!',
          '¡Parada perdida!',
          'স্টপ মিস!',
          'فاتتك المحطة!',
        ],
        crash: ['CRASH!', 'TABRAKAN!', 'टक्कर!', 'VA CHẠM!', '¡CHOQUE!', 'ধাক্কা!', 'اصطدام!'],
        combo: [
          'Combo x{0}',
          'Kombo x{0}',
          'कॉम्बो x{0}',
          'Combo x{0}',
          'Combo x{0}',
          'কম্বো x{0}',
          'كومبو x{0}',
        ],
        chant: [
          'OM TELOLET OM!',
          'OM TELOLET OM!',
          'OM TELOLET OM!',
          'OM TELOLET OM!',
          'OM TELOLET OM!',
          'ওম টেলোলেট ওম!',
          'OM TELOLET OM!',
        ],
        welcome: [
          'Welcome to {0}',
          'Selamat datang di {0}',
          '{0} में स्वागत है',
          'Chào mừng đến {0}',
          'Bienvenido a {0}',
          '{0}-এ স্বাগতম',
          'مرحبًا بك في {0}',
        ],
        b_city: [
          'Big City',
          'Kota Besar',
          'बड़ा शहर',
          'Thành phố lớn',
          'Gran ciudad',
          'বড় শহর',
          'المدينة الكبيرة',
        ],
        b_rice: [
          'Rice Fields',
          'Sawah',
          'धान के खेत',
          'Cánh đồng lúa',
          'Arrozales',
          'ধানখেত',
          'حقول الأرز',
        ],
        b_mount: [
          'Mountain Pass',
          'Jalur Gunung',
          'पहाड़ी दर्रा',
          'Đèo núi',
          'Paso de montaña',
          'পাহাড়ি পথ',
          'ممر الجبل',
        ],
        b_beach: [
          'Beach Road',
          'Jalan Pantai',
          'समुद्र तट सड़क',
          'Đường biển',
          'Carretera de playa',
          'সৈকতের সড়ক',
          'طريق الشاطئ',
        ],
        b_market: [
          'Market Town',
          'Kota Pasar',
          'बाज़ार नगर',
          'Thị trấn chợ',
          'Pueblo de mercado',
          'বাজার শহর',
          'بلدة السوق',
        ],
        ev_rain: [
          'Rain! Road is slippery',
          'Hujan! Jalan licin',
          'बारिश! सड़क फिसलन भरी है',
          'Mưa! Đường trơn',
          '¡Lluvia! Carretera resbaladiza',
          'বৃষ্টি! রাস্তা পিচ্ছিল',
          'مطر! الطريق زلق',
        ],
        ev_market: [
          'Market day! Left lane closed',
          'Pasar tumpah! Lajur kiri ditutup',
          'बाज़ार का दिन! बायीं लेन बंद',
          'Chợ họp! Làn trái bị chặn',
          '¡Día de mercado! Carril izquierdo cerrado',
          'হাটের দিন! বাঁ লেন বন্ধ',
          'يوم السوق! المسار الأيسر مغلق',
        ],
        ev_convoy: [
          'Truck convoy ahead',
          'Konvoi truk di depan',
          'आगे ट्रकों का काफ़िला',
          'Đoàn xe tải phía trước',
          'Convoy de camiones adelante',
          'সামনে ট্রাকের সারি',
          'قافلة شاحنات أمامك',
        ],
        ev_vip: [
          'VIP passenger at the next stop!',
          'Penumpang VIP di halte berikut!',
          'अगले स्टॉप पर VIP यात्री!',
          'Khách VIP ở trạm kế!',
          '¡Pasajero VIP en la próxima parada!',
          'পরের স্টপে ভিআইপি যাত্রী!',
          'راكب VIP في المحطة التالية!',
        ],
        ev_rival: [
          'Rival bus! Overtake it',
          'Bus saingan! Salip dia',
          'प्रतिद्वंद्वी बस! आगे निकलो',
          'Xe buýt đối thủ! Vượt nó',
          '¡Bus rival! Adelántalo',
          'প্রতিদ্বন্দ্বী বাস! ওভারটেক করো',
          'حافلة منافسة! تجاوزها',
        ],
        ev_holes: [
          'Potholes ahead!',
          'Jalan berlubang!',
          'आगे गड्ढे!',
          'Ổ gà phía trước!',
          '¡Baches adelante!',
          'সামনে গর্ত!',
          'حفر أمامك!',
        ],
        rivalWin: [
          'Rival beaten! +{0}',
          'Saingan kalah! +{0}',
          'प्रतिद्वंद्वी हारा! +{0}',
          'Thắng đối thủ! +{0}',
          '¡Rival vencido! +{0}',
          'প্রতিদ্বন্দ্বী হার! +{0}',
          'هُزم المنافس! +{0}',
        ],
        rivalLost: [
          'The rival got away',
          'Saingan lolos',
          'प्रतिद्वंद्वी निकल गया',
          'Đối thủ đã thoát',
          'El rival escapó',
          'প্রতিদ্বন্দ্বী পালিয়ে গেল',
          'هرب المنافس',
        ],
        lowFuel: [
          'Low fuel! Stop at the gas station',
          'BBM menipis! Berhenti di SPBU',
          'ईंधन कम! पेट्रोल पंप पर रुको',
          'Sắp hết xăng! Dừng ở trạm xăng',
          '¡Poco combustible! Para en la gasolinera',
          'তেল কম! পেট্রোল পাম্পে থামো',
          'الوقود منخفض! توقف في المحطة',
        ],
        refuel: [
          'Refueling…',
          'Isi BBM…',
          'ईंधन भर रहे हैं…',
          'Đang đổ xăng…',
          'Repostando…',
          'তেল ভরা হচ্ছে…',
          'جارٍ التزود بالوقود…',
        ],
        full_tank: [
          'Tank full!',
          'Tangki penuh!',
          'टंकी फुल!',
          'Đầy bình!',
          '¡Tanque lleno!',
          'ট্যাংক ভরা!',
          'الخزان ممتلئ!',
        ],
        gas: ['GAS', 'SPBU', 'पेट्रोल', 'XĂNG', 'GASOLINA', 'তেল', 'وقود'],
        stop: ['BUS STOP', 'HALTE', 'बस स्टॉप', 'TRẠM XE', 'PARADA', 'বাস স্টপ', 'موقف'],
        coinsR: [
          'Road coins',
          'Koin jalan',
          'सड़क के सिक्के',
          'Xu trên đường',
          'Monedas',
          'রাস্তার কয়েন',
          'عملات الطريق',
        ],
        passR: ['Overtakes', 'Menyalip', 'ओवरटेक', 'Vượt xe', 'Adelantos', 'ওভারটেক', 'تجاوزات'],
        gift: [
          'PLAY GIFT +{0}',
          'HADIAH MAIN +{0}',
          'खेल उपहार +{0}',
          'QUÀ CHƠI +{0}',
          'REGALO +{0}',
          'খেলার উপহার +{0}',
          'هدية اللعب +{0}',
        ],
        newLook: [
          'NEW LOOK +{0}',
          'GAYA BARU +{0}',
          'नया लुक +{0}',
          'DIỆN MẠO MỚI +{0}',
          'NUEVO ESTILO +{0}',
          'নতুন লুক +{0}',
          'مظهر جديد +{0}',
        ],
        topDrv: [
          '#1 {0}  ·  YOU #{1}',
          '#1 {0}  ·  KAMU #{1}',
          '#1 {0}  ·  तुम #{1}',
          '#1 {0}  ·  BẠN #{1}',
          '#1 {0}  ·  TÚ #{1}',
          '#1 {0}  ·  তুমি #{1}',
          '#1 {0}  ·  أنت #{1}',
        ],
        drvLv: [
          'DRIVER LEVEL {0}!',
          'LEVEL SOPIR {0}!',
          'ड्राइवर लेवल {0}!',
          'TÀI XẾ CẤP {0}!',
          '¡CONDUCTOR NIVEL {0}!',
          'চালক লেভেল {0}!',
          'مستوى السائق {0}!',
        ],
        routeDone: [
          'ROUTE COMPLETE!',
          'RUTE SELESAI!',
          'रूट पूरा!',
          'HOÀN THÀNH TUYẾN!',
          '¡RUTA COMPLETA!',
          'রুট শেষ!',
          'اكتمل المسار!',
        ],
        stopN: [
          'Stop {0}/{1}',
          'Halte {0}/{1}',
          'स्टॉप {0}/{1}',
          'Trạm {0}/{1}',
          'Parada {0}/{1}',
          'স্টপ {0}/{1}',
          'محطة {0}/{1}',
        ],
        lastStop: [
          'Last stop: everyone gets off!',
          'Halte terakhir: semua turun!',
          'आखिरी स्टॉप: सब उतरें!',
          'Trạm cuối: mọi người xuống!',
          '¡Última parada: todos bajan!',
          'শেষ স্টপ: সবাই নামো!',
          'المحطة الأخيرة: الجميع ينزل!',
        ],
        shiftOver: [
          'Shift over',
          'Shift selesai',
          'शिफ्ट ख़त्म',
          'Hết ca',
          'Fin del turno',
          'শিফট শেষ',
          'انتهت الوردية',
        ],
        outFuel: [
          'Out of fuel',
          'BBM habis',
          'ईंधन ख़त्म',
          'Hết xăng',
          'Sin combustible',
          'তেল শেষ',
          'نفد الوقود',
        ],
        outRep: [
          'Passengers gave up on you',
          'Penumpang kapok naik',
          'यात्री नाराज़ हो गए',
          'Hành khách đã bỏ đi',
          'Los pasajeros se hartaron',
          'যাত্রীরা হাল ছেড়ে দিল',
          'الركاب غير راضين',
        ],
        earnings: [
          "Today's earnings",
          'Setoran hari ini',
          'आज की कमाई',
          'Thu nhập hôm nay',
          'Ganancias de hoy',
          'Ganhos de hoje',
          'أرباح اليوم',
        ],
        dist: ['Distance', 'Jarak', 'दूरी', 'Quãng đường', 'Distancia', 'দূরত্ব', 'المسافة'],
        riders: [
          'Passengers',
          'Penumpang',
          'यात्री',
          'Hành khách',
          'Pasajeros',
          'যাত্রী',
          'الركاب',
        ],
        perfects: [
          'Perfect stops',
          'Berhenti pas',
          'परफेक्ट स्टॉप',
          'Dừng hoàn hảo',
          'Paradas perfectas',
          'নিখুঁত স্টপ',
          'توقفات مثالية',
        ],
        bestCombo: [
          'Best telolet',
          'Telolet terbaik',
          'सबसे अच्छा टेलोलेट',
          'Telolet tốt nhất',
          'Mejor telolet',
          'সেরা টেলোলেট',
          'أفضل تيلوليت',
        ],
        rank: ['Rank', 'Peringkat', 'रैंक', 'Hạng', 'Puesto', 'র‍্যাঙ্ক', 'المركز'],
        again: [
          'DRIVE AGAIN',
          'JALAN LAGI',
          'फिर चलाओ',
          'LÁI TIẾP',
          'OTRA VEZ',
          'আবার চালাও',
          'مرة أخرى',
        ],
        menu: ['Menu', 'Menu', 'मेन्यू', 'Menu', 'Menú', 'মেনু', 'القائمة'],
        newBest: [
          'NEW BEST!',
          'REKOR BARU!',
          'नया रिकॉर्ड!',
          'KỶ LỤC MỚI!',
          '¡NUEVO RÉCORD!',
          'নতুন সেরা!',
          'رقم قياسي جديد!',
        ],
        buy: ['Buy', 'Beli', 'ख़रीदो', 'Mua', 'Comprar', 'কিনো', 'شراء'],
        use: ['Use', 'Pakai', 'लगाओ', 'Dùng', 'Usar', 'ব্যবহার', 'استخدام'],
        inUse: ['In use', 'Dipakai', 'लगा है', 'Đang dùng', 'En uso', 'ব্যবহারে', 'قيد الاستخدام'],
        livery: ['Livery', 'Livery', 'रंग-रूप', 'Sơn xe', 'Pintura', 'রং-সাজ', 'الطلاء'],
        horn: ['Horn', 'Klakson', 'हॉर्न', 'Còi', 'Bocina', 'হর্ন', 'البوق'],
        upgrade: ['Upgrade', 'Upgrade', 'अपग्रेड', 'Nâng cấp', 'Mejoras', 'আপগ্রেড', 'ترقية'],
        u_tank: [
          'Fuel tank',
          'Tangki BBM',
          'ईंधन टंकी',
          'Bình xăng',
          'Tanque',
          'তেলের ট্যাংক',
          'خزان الوقود',
        ],
        u_brake: ['Brakes', 'Rem', 'ब्रेक', 'Phanh', 'Frenos', 'ব্রেক', 'الفرامل'],
        u_cap: ['Seats', 'Kursi', 'सीटें', 'Ghế', 'Asientos', 'আসন', 'المقاعد'],
        u_tip: [
          'Tip bonus',
          'Bonus tip',
          'टिप बोनस',
          'Thưởng tip',
          'Bono de propina',
          'টিপ বোনাস',
          'مكافأة البقشيش',
        ],
        lvl: ['Lv {0}', 'Lv {0}', 'स्तर {0}', 'Cấp {0}', 'Nv {0}', 'লেভেল {0}', 'مستوى {0}'],
        max: ['MAX', 'MAKS', 'अधिकतम', 'TỐI ĐA', 'MÁX', 'সর্বোচ্চ', 'الأقصى'],
        test: ['Test', 'Coba', 'सुनो', 'Thử', 'Probar', 'পরীক্ষা', 'تجربة'],
        pause: ['Paused', 'Jeda', 'रुका हुआ', 'Tạm dừng', 'Pausa', 'বিরতি', 'إيقاف مؤقت'],
        resume: ['Resume', 'Lanjut', 'जारी रखो', 'Tiếp tục', 'Seguir', 'চালিয়ে যাও', 'متابعة'],
        endShift: [
          'End shift',
          'Akhiri shift',
          'शिफ्ट ख़त्म करो',
          'Kết thúc ca',
          'Terminar turno',
          'শিফট শেষ করো',
          'إنهاء الوردية',
        ],
        h_swipe: [
          'Swipe to change lanes',
          'Geser untuk pindah lajur',
          'लेन बदलने के लिए स्वाइप करो',
          'Vuốt để đổi làn',
          'Desliza para cambiar de carril',
          'লেন বদলাতে সোয়াইপ করো',
          'اسحب لتغيير المسار',
        ],
        h_brake: [
          'Hold BRAKE to stop in the green zone',
          'Tahan REM, berhenti di zona hijau',
          'हरे ज़ोन में रुकने के लिए ब्रेक दबाए रखो',
          'Giữ PHANH để dừng trong vùng xanh',
          'Mantén FRENO para parar en la zona verde',
          'সবুজ জোনে থামতে ব্রেক ধরে রাখো',
          'اضغط الفرامل للتوقف في المنطقة الخضراء',
        ],
        h_lane: [
          'Move to the right lane for the stop',
          'Pindah ke lajur kanan untuk halte',
          'स्टॉप के लिए दाईं लेन में जाओ',
          'Chuyển sang làn phải để vào trạm',
          'Ve al carril derecho para la parada',
          'স্টপের জন্য ডান লেনে যাও',
          'انتقل إلى المسار الأيمن للمحطة',
        ],
        h_gas: [
          'Low fuel! Right lane, stop at the gas station',
          'Bensin tipis! Lajur kanan, berhenti di SPBU',
          'ईंधन कम! दाईं लेन, पेट्रोल पंप पर रुको',
          'Sắp hết xăng! Làn phải, dừng ở trạm xăng',
          '¡Poca gasolina! Carril derecho, para en la gasolinera',
          'তেল কম! ডান লেনে গিয়ে পেট্রোল পাম্পে থামো',
          'الوقود منخفض! المسار الأيمن، توقف عند المحطة',
        ],
        h_honk: [
          'Honk! Cars move aside',
          'Klakson! Kendaraan minggir',
          'हॉर्न! गाड़ियाँ हट जाएँगी',
          'Bấm còi! Xe sẽ tránh',
          '¡Pita! Los coches se apartan',
          'হর্ন দাও! গাড়ি সরে যাবে',
          'زمّر! السيارات تبتعد',
        ],
        h_idle: [
          'Swipe, brake or honk — keep moving!',
          'Geser, rem, atau klakson — ayo jalan!',
          'स्वाइप, ब्रेक या हॉर्न — चलते रहो!',
          'Vuốt, phanh hoặc bấm còi — đi tiếp nào!',
          '¡Desliza, frena o pita — sigue!',
          'সোয়াইপ, ব্রেক বা হর্ন — চলতে থাকো!',
          'اسحب أو افرمل أو زمّر — واصل!',
        ],
        h_goal: [
          'Next goal: beat {n}',
          'Target berikutnya: lewati {n}',
          'अगला लक्ष्य: {n} पार करो',
          'Mục tiêu tiếp: vượt {n}',
          'Próxima meta: supera {n}',
          'পরের লক্ষ্য: {n} ছাড়িয়ে যাও',
          'الهدف التالي: تجاوز {n}',
        ],
        h_tel: [
          'Hold TELOLET to build a crowd combo!',
          'Tahan TELOLET untuk merangkai combo!',
          'भीड़ का कॉम्बो बनाने के लिए TELOLET दबाए रखो!',
          'Giữ TELOLET để tạo combo cho đám đông!',
          '¡Mantén TELOLET para crear un combo con la multitud!',
          'ভিড়ের কম্বো গড়তে TELOLET ধরে রাখো!',
          'استمر بالضغط على TELOLET لصنع سلسلة إعجاب الحشد!',
        ],
        board: [
          'Boarding +{0}',
          'Naik +{0}',
          'चढ़े +{0}',
          'Lên xe +{0}',
          'Suben +{0}',
          'ওঠা +{0}',
          'صعود +{0}',
        ],
        fare: [
          'Fare +{0}',
          'Ongkos +{0}',
          'किराया +{0}',
          'Tiền vé +{0}',
          'Pasaje +{0}',
          'ভাড়া +{0}',
          'الأجرة +{0}',
        ],
        backUp: [
          'Missed it? Hold BRAKE to reverse',
          'Kelewatan? Tahan REM untuk mundur',
          'छूट गया? पीछे जाने के लिए ब्रेक दबाए रखो',
          'Lỡ trạm? Giữ PHANH để lùi',
          '¿Te pasaste? Mantén FRENO para retroceder',
          'মিস হলো? পেছাতে ব্রেক ধরে রাখো',
          'فاتتك؟ اضغط الفرامل للرجوع',
        ],
        busFull: [
          'Bus is full!',
          'Bus penuh!',
          'बस भरी है!',
          'Xe đã đầy!',
          '¡Bus lleno!',
          'বাস ভর্তি!',
          'الحافلة ممتلئة!',
        ],
        daily: [
          'Daily missions',
          'Misi harian',
          'दैनिक मिशन',
          'Nhiệm vụ hằng ngày',
          'Misiones diarias',
          'দৈনিক মিশন',
          'المهام اليومية',
        ],
        claim: ['Claim', 'Ambil', 'लो', 'Nhận', 'Cobrar', 'নাও', 'استلام'],
        claimed: ['Done', 'Selesai', 'हो गया', 'Xong', 'Hecho', 'শেষ', 'تم'],
        m_perfect: [
          'Make {0} perfect stops',
          'Berhenti pas {0} kali',
          '{0} परफेक्ट स्टॉप करो',
          'Dừng hoàn hảo {0} lần',
          'Haz {0} paradas perfectas',
          '{0}টি নিখুঁত স্টপ করো',
          'نفّذ {0} توقفات مثالية',
        ],
        m_combo: [
          'Reach telolet combo x{0}',
          'Capai kombo telolet x{0}',
          'टेलोलेट कॉम्बो x{0} पाओ',
          'Đạt combo telolet x{0}',
          'Logra combo telolet x{0}',
          'টেলোলেট কম্বো x{0} ছোঁও',
          'حقق كومبو تيلوليت x{0}',
        ],
        m_rival: [
          'Beat {0} rival buses',
          'Kalahkan {0} bus saingan',
          '{0} प्रतिद्वंद्वी बसों को हराओ',
          'Thắng {0} xe đối thủ',
          'Vence {0} buses rivales',
          '{0}টি প্রতিদ্বন্দ্বী বাস হারাও',
          'اهزم {0} حافلات منافسة',
        ],
        m_pass: [
          'Deliver {0} passengers',
          'Antar {0} penumpang',
          '{0} यात्रियों को पहुँचाओ',
          'Chở {0} hành khách',
          'Lleva {0} pasajeros',
          '{0} জন যাত্রী পৌঁছে দাও',
          'أوصل {0} راكبًا',
        ],
        m_dist: [
          'Drive {0} km',
          'Nyetir {0} km',
          '{0} किमी चलाओ',
          'Lái {0} km',
          'Conduce {0} km',
          '{0} কিমি চালাও',
          'قد {0} كم',
        ],
        you: ['You', 'Kamu', 'आप', 'Bạn', 'Tú', 'তুমি', 'أنت'],
        noScores: [
          'No scores yet',
          'Belum ada skor',
          'अभी कोई स्कोर नहीं',
          'Chưa có điểm',
          'Aún no hay puntuaciones',
          'এখনও কোনো স্কোর নেই',
          'لا توجد نتائج بعد',
        ],
        lbOff: [
          'Ranking is unavailable right now',
          'Peringkat belum tersedia',
          'रैंकिंग अभी उपलब्ध नहीं',
          'Chưa thể xem xếp hạng',
          'El ranking no está disponible',
          'র‍্যাঙ্কিং এখন পাওয়া যাচ্ছে না',
          'الترتيب غير متاح الآن',
        ],
        language: ['Language', 'Bahasa', 'भाषा', 'Ngôn ngữ', 'Idioma', 'ভাষা', 'اللغة'],
        vip: ['VIP x3', 'VIP x3', 'VIP x3', 'VIP x3', 'VIP x3', 'ভিআইপি x3', 'VIP x3'],
        bumpy: [
          'Ouch! Bumpy road',
          'Aduh! Jalan rusak',
          'आउच! ऊबड़-खाबड़ सड़क',
          'Ối! Đường xóc',
          '¡Ay! Camino con baches',
          'উহ! ঝাঁকুনির রাস্তা',
          'آه! طريق وعر',
        ],
        tapClose: [
          'Tap outside to close',
          'Ketuk di luar untuk menutup',
          'बंद करने के लिए बाहर टैप करो',
          'Chạm bên ngoài để đóng',
          'Toca fuera para cerrar',
          'বন্ধ করতে বাইরে ট্যাপ করো',
          'انقر خارجها للإغلاق',
        ],
        notEnough: [
          'Not enough money',
          'Uang belum cukup',
          'पैसे कम हैं',
          'Không đủ tiền',
          'Dinero insuficiente',
          'টাকা যথেষ্ট নয়',
          'المال غير كافٍ',
        ],
      };
      const HORN_NAMES = [
        ['Classic', 'Klasik', 'क्लासिक', 'Cổ điển', 'Clásico', 'ক্লাসিক', 'كلاسيكي'],
        [
          'Om Telolet',
          'Om Telolet',
          'Om Telolet',
          'Om Telolet',
          'Om Telolet',
          'ওম টেলোলেট',
          'Om Telolet',
        ],
        ['Dangdut', 'Dangdut', 'Dangdut', 'Dangdut', 'Dangdut', 'ডাংডুট', 'Dangdut'],
        ['Fanfare', 'Fanfare', 'फ़ैनफ़ेयर', 'Kèn lệnh', 'Fanfarria', 'ফ্যানফেয়ার', 'فانفار'],
        ['Carnival', 'Karnaval', 'कार्निवल', 'Lễ hội', 'Carnaval', 'কার্নিভাল', 'كرنفال'],
        [
          'Night Train',
          'Kereta Malam',
          'रात की ट्रेन',
          'Tàu đêm',
          'Tren nocturno',
          'নাইট ট্রেন',
          'قطار الليل',
        ],
      ];
      const LIV_NAMES = [
        [
          'Classic Red',
          'Merah Klasik',
          'क्लासिक लाल',
          'Đỏ cổ điển',
          'Rojo clásico',
          'ক্লাসিক লাল',
          'أحمر كلاسيكي',
        ],
        ['Ocean', 'Samudra', 'सागर', 'Đại dương', 'Océano', 'সাগর', 'المحيط'],
        ['Jungle', 'Rimba', 'जंगल', 'Rừng xanh', 'Selva', 'জঙ্গল', 'الغابة'],
        ['Sunset', 'Senja', 'सूर्यास्त', 'Hoàng hôn', 'Atardecer', 'সূর্যাস্ত', 'الغروب'],
        ['Rainbow', 'Pelangi', 'इंद्रधनुष', 'Cầu vồng', 'Arcoíris', 'রংধনু', 'قوس قزح'],
        ['Royal', 'Bangsawan', 'शाही', 'Hoàng gia', 'Real', 'রাজকীয়', 'ملكي'],
        ['Candy', 'Permen', 'कैंडी', 'Kẹo ngọt', 'Caramelo', 'ক্যান্ডি', 'حلوى'],
        ['Midnight', 'Tengah Malam', 'आधी रात', 'Nửa đêm', 'Medianoche', 'মধ্যরাত', 'منتصف الليل'],
        ['Red & White', 'Merah Putih', 'लाल-सफ़ेद', 'Đỏ Trắng', 'Rojo y Blanco', 'লাল-সাদা', 'أحمر وأبيض'],
      ];
      let LANG = 'en';
      const LI = () => LANG_LIST.indexOf(LANG);
      function T(k, ...a) {
        const r = TR[k];
        let s = r ? r[LI()] || r[0] : k;
        a.forEach((v, i) => {
          s = s.split('{' + i + '}').join(v);
        });
        return s;
      }
      function detectLang() {
        const n = ((navigator.languages && navigator.languages[0]) || navigator.language || 'en')
          .toLowerCase()
          .slice(0, 2);
        const m = { in: 'id', ms: 'id', jv: 'id', su: 'id' };
        const c = m[n] || n;
        return LANG_LIST.includes(c) ? c : 'en';
      }
      /* ---------- utils ---------- */
      const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
      const lerp = (a, b, t) => a + (b - a) * t;
      const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
      const smooth = (t) => t * t * (3 - 2 * t);
      function hashSeed(n) {
        n = Math.imul(n ^ 0x9e3779b9, 0x85ebca6b);
        n ^= n >>> 13;
        n = Math.imul(n, 0xc2b2ae35);
        n ^= n >>> 16;
        return n >>> 0;
      }
      function rng(seed) {
        let s = hashSeed(seed) || 1;
        return () => {
          s ^= s << 13;
          s >>>= 0;
          s ^= s >>> 17;
          s ^= s << 5;
          s >>>= 0;
          return s / 4294967296;
        };
      }
      const R = Math.random;
      const pick = (a, r = R) => a[Math.floor(r() * a.length) % a.length];
      function fmtRp(n) {
        n = Math.round(n);
        const s = Math.abs(n)
          .toString()
          .replace(/\B(?=(\d{3})+(?!\d))/g, '.');
        return '\u2066Rp ' + (n < 0 ? '-' : '') + s + '\u2069';
      }
      function fmtKm(m) {
        return '\u2066' + (m / 1000).toFixed(m < 10000 ? 2 : 1) + ' km\u2069';
      }
      /* ---------- lib wrappers (Astrocade) ---------- */
      let MODE = 'play';
      const L = () => (typeof lib !== 'undefined' ? lib : null);
      function withTimeout(p, ms) {
        return Promise.race([
          p,
          new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), ms)),
        ]);
      }
      function blog(m) {
        try {
          L() && L().log && L().log(String(m));
        } catch (e) {}
      }
      /* ---------- save ---------- */
      /* STICKER ALBUM: [id, emoji]; earned by the pure rule below, kept in SAVE.stk */

      let SAVE = defaultSave(),
        saveReady = false,
        saveTimer = 0;
      function sanitize(o) {
        return sanitizeSave(o, LANG_LIST, STICKERS.map((x) => x[0]));
      }
      // PC.md 32 (createSaver rules): 3 read tries ({success:false} = a failed read); a save that could not be read is NEVER overwritten
      // (the read is retried every 10 s and this session's progress is merged on top); the local mirror is stamped with the account id and
      // applied only inside a successful read of the same account; one write in flight with a timeout; unchanged state skipped;
      // a total below half the loaded peak is refused
      // session memory only: browser storage is forbidden by the Astrocade sandbox (quality-mandate 0ac), so the mirror lives in this page
      const MEM = new Map();
      const MIRROR = 'bt.mirror';
      let UID = '',
        savePeak = 0,
        saveLast = '',
        saveBusy = false;
      function readMirror(uid) {
        try {
          const j = JSON.parse(MEM.get(MIRROR) || 'null');
          return j && j.s && j.uid && j.uid === uid ? j.s : null;
        } catch (e) {
          return null;
        }
      }
      function bankPend() {
        if (SAVE.pend > 0) ((SAVE.coins += SAVE.pend), (SAVE.total += SAVE.pend), (SAVE.pend = 0)); // an interrupted shift still pays
      }
      async function readSave() {
        const l = L();
        for (let i = 0; i < 3; i++) {
          try {
            const r = await withTimeout(l.getUserGameState(), 2500);
            if (r && r.success === false) throw new Error('read failed');
            const st = r && (r.state !== undefined ? r.state : r);
            const sv = sanitize(typeof st === 'string' ? JSON.parse(st) : st);
            UID = (r && typeof r === 'object' && typeof r.userId === 'string' && r.userId) || '';
            const m = UID && readMirror(UID); // a write the server never got (tab closed mid-save): newest progress wins
            return m && sanitize(m).total > sv.total ? sanitize(m) : sv;
          } catch (e) {
            blog('load try ' + i + ' ' + e.message);
          }
        }
        return null;
      }
      async function loadSave() {
        const l = L();
        if (!l || !l.getUserGameState || MODE === 'edit') {
          saveReady = true;
          return;
        }
        const sv = await readSave();
        if (sv) {
          SAVE = sv;
          bankPend();
          savePeak = SAVE.total;
          saveReady = true;
          return;
        }
        const retry = () =>
          setTimeout(async () => {
            const sv2 = await readSave();
            if (!sv2) return retry();
            const keep = SAVE; // this session ran on a fresh save: only what it EARNED is added to the account's save
            SAVE = sv2;
            bankPend();
            SAVE.coins += keep.coins + keep.pend;
            SAVE.total += keep.total + keep.pend;
            SAVE.shifts += keep.shifts;
            savePeak = SAVE.total;
            saveReady = true;
            persistNow();
          }, 10000);
        retry();
      }
      function persistNow() {
        if (!saveReady || MODE === 'edit') return;
        if (saveBusy) return void scheduleSave();
        if (SAVE.total < savePeak * 0.5) return blog('save refused');
        const js = JSON.stringify(SAVE);
        if (js === saveLast) return;
        savePeak = Math.max(savePeak, SAVE.total);
        try {
          if (UID) MEM.set(MIRROR, JSON.stringify({ uid: UID, s: JSON.parse(js) }));
        } catch (e) {}
        try {
          const l = L();
          if (l && l.saveUserGameState) {
            saveBusy = true;
            withTimeout(Promise.resolve(l.saveUserGameState(JSON.parse(js))), 8000)
              .then(() => (saveLast = js))
              .catch(() => scheduleSave())
              .finally(() => (saveBusy = false));
          }
        } catch (e) {
          saveBusy = false;
        }
      }
      function scheduleSave() {
        clearTimeout(saveTimer);
        saveTimer = setTimeout(persistNow, 600);
      }
      /* ---------- leaderboard / identity ---------- */
      let PLAYER_NAME = '';
      async function submitScore(s) {
        if (MODE === 'edit') return;
        try {
          const l = L();
          if (l && l.addPlayerScoreToLeaderboard)
            await withTimeout(l.addPlayerScoreToLeaderboard(Math.round(s), 10), 6000);
        } catch (e) {}
      }
      const LB = { top: '', rank: 0 }; // cached for the road gantries
      async function fetchBoard() {
        const l = L();
        if (!l || !l.getTopNEntriesFromLeaderboard) throw new Error('no lb');
        const r = await withTimeout(l.getTopNEntriesFromLeaderboard(10), 6000);
        const d = (r && r.data) || r || {};
        if (d.userUsername && !/^Google_\d+$/.test(d.userUsername)) PLAYER_NAME = d.userUsername;
        const e = (d.entries || []).map((x) => ({
          name: x.username || x.name || '—',
          score: Number(x.score) || 0,
          me: !!x.isCurrentPlayer,
        }));
        const t = e[0];
        if (t) LB.top = String(t.name).slice(0, 12) + ' ' + fmtRp(t.score);
        LB.rank = d.userRank || 0;
        return { entries: e, rank: d.userRank || 0 };
      }
      /* ---------- missions ---------- */
      const MIS_POOL = [
        ['m_perfect', [3, 5, 8], 6000],
        ['m_combo', [5, 8, 12], 5000],
        ['m_rival', [1, 2, 3], 7000],
        ['m_pass', [10, 20, 35], 6000],
        ['m_dist', [3, 6, 10], 5000],
      ];
      function todayKey() {
        const d = new Date();
        return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate();
      }
      function ensureMissions() {
        const k = todayKey();
        if (SAVE.mis.day === k && SAVE.mis.list.length === 3) return;
        const r = rng(k.split('-').reduce((a, b) => a * 31 + Number(b), 7));
        const pool = MIS_POOL.slice();
        const list = [];
        for (let i = 0; i < 3; i++) {
          const j = Math.floor(r() * pool.length);
          const m = pool.splice(j, 1)[0];
          const t = Math.floor(r() * 3);
          list.push({ k: m[0], n: m[1][t], p: 0, c: 0, r: (m[2] * (1 + t * 0.6)) | 0 });
        }
        SAVE.mis = { day: k, list };
        scheduleSave();
      }
      function misAdd(k, v, isMax) {
        let ch = false;
        for (const m of SAVE.mis.list)
          if (m.k === k && !m.c) {
            const np = isMax ? Math.max(m.p, v) : m.p + v;
            if (np !== m.p) {
              m.p = Math.min(m.n, np);
              ch = true;
            }
          }
        if (ch) {
          scheduleSave();
          UI && UI.misDot && UI.misDot();
        }
      }
      let UI = null;

      /* ---------- AUDIO (Web Audio synth, created after first gesture) ---------- */
      const AU = {
        ctx: null,
        master: null,
        sfx: null,
        mus: null,
        musGainVal: 0.16,
        eng: null,
        roadNode: null,
        rainNode: null,
        hornVoices: null,
        hornOn: false,
        noiseBuf: null,
        musTimer: 0,
        musStep: 0,
        musNext: 0,
        init() {
          if (this.ctx) {
            if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
            return;
          }
          try {
            const C = window.AudioContext || window.webkitAudioContext;
            if (!C) return;
            const c = (this.ctx = new C());
            this.master = c.createGain();
            this.master.gain.value = SAVE.snd ? 0.9 : 0;
            const comp = c.createDynamicsCompressor();
            comp.threshold.value = -14;
            comp.ratio.value = 4;
            this.master.connect(comp);
            comp.connect(c.destination);
            this.sfx = c.createGain();
            this.sfx.gain.value = 1;
            this.sfx.connect(this.master);
            this.mus = c.createGain();
            this.musGainVal = SAVE.mus ? 0.16 : 0;
            this.mus.gain.value = this.musGainVal;
            this.mus.connect(this.master);
            const len = c.sampleRate * 2.0,
              b = c.createBuffer(1, len, c.sampleRate),
              d = b.getChannelData(0);
            for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
            this.noiseBuf = b;
            this.initAmbientNodes();
            this.startMusic();
          } catch (e) {
            this.ctx = null;
          }
        },
        setSnd(on) {
          if (this.master && this.ctx)
            this.master.gain.setTargetAtTime(on ? 0.9 : 0, this.ctx.currentTime, 0.05);
        },
        setMus(on) {
          this.musGainVal = on ? 0.16 : 0;
          if (this.mus && this.ctx)
            this.mus.gain.setTargetAtTime(this.musGainVal, this.ctx.currentTime, 0.1);
        },
        duckMusic(val = 0.04, time = 0.2) {
          if (this.mus && this.ctx && SAVE.mus) {
            this.mus.gain.setTargetAtTime(val, this.ctx.currentTime, time);
          }
        },
        unduckMusic(time = 0.5) {
          if (this.mus && this.ctx && SAVE.mus) {
            this.mus.gain.setTargetAtTime(this.musGainVal, this.ctx.currentTime, time);
          }
        },
        initAmbientNodes() {
          const c = this.ctx;
          if (!c || this.roadNode) return;
          try {
            // Road tire hiss / asphalt roll
            const rSrc = c.createBufferSource();
            rSrc.buffer = this.noiseBuf;
            rSrc.loop = true;
            const rFl = c.createBiquadFilter();
            rFl.type = 'lowpass';
            rFl.frequency.value = 350;
            const rGain = c.createGain();
            rGain.gain.value = 0.0001;
            rSrc.connect(rFl);
            rFl.connect(rGain);
            rGain.connect(this.sfx);
            rSrc.start();
            this.roadNode = { src: rSrc, fl: rFl, gain: rGain };

            // Rain patter ambient loop
            const rnSrc = c.createBufferSource();
            rnSrc.buffer = this.noiseBuf;
            rnSrc.loop = true;
            const rnFl = c.createBiquadFilter();
            rnFl.type = 'bandpass';
            rnFl.frequency.value = 2400;
            rnFl.Q.value = 0.85;
            const rnGain = c.createGain();
            rnGain.gain.value = 0.0001;
            rnSrc.connect(rnFl);
            rnFl.connect(rnGain);
            rnGain.connect(this.sfx);
            rnSrc.start();
            this.rainNode = { src: rnSrc, fl: rnFl, gain: rnGain };
          } catch (e) {}
        },
        setRoadNoise(speed, wet) {
          const rn = this.roadNode,
            c = this.ctx;
          if (!rn || !c || !SAVE.snd) return;
          const t = c.currentTime;
          const spNorm = clamp(speed / 24, 0, 1.2);
          const f = 280 + spNorm * 520 + (wet ? 400 : 0);
          const vol = (spNorm > 0.05 ? 0.015 + spNorm * 0.05 : 0) * (wet ? 1.3 : 1);
          rn.fl.frequency.setTargetAtTime(f, t, 0.12);
          rn.gain.gain.setTargetAtTime(vol, t, 0.12);
        },
        setRain(wet) {
          const rn = this.rainNode,
            c = this.ctx;
          if (!rn || !c) return;
          const t = c.currentTime;
          const vol = SAVE.snd && wet > 0.02 ? clamp(wet * 0.055, 0, 0.065) : 0.0001;
          rn.gain.gain.setTargetAtTime(vol, t, 0.25);
        },
        noise(t0, dur, f, q, vol, type = 'bandpass', f2) {
          const c = this.ctx;
          if (!c) return;
          const s = c.createBufferSource();
          s.buffer = this.noiseBuf;
          s.loop = true;
          const fl = c.createBiquadFilter();
          fl.type = type;
          fl.frequency.setValueAtTime(f, t0);
          if (f2) fl.frequency.exponentialRampToValueAtTime(f2, t0 + dur);
          fl.Q.value = q;
          const g = c.createGain();
          g.gain.setValueAtTime(0.0001, t0);
          g.gain.exponentialRampToValueAtTime(vol, t0 + Math.min(0.02, dur * 0.2));
          g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
          s.connect(fl);
          fl.connect(g);
          g.connect(this.sfx);
          s.start(t0, Math.random());
          s.stop(t0 + dur + 0.05);
        },
        tone(t0, f, dur, type, vol, f2, dest) {
          const c = this.ctx;
          if (!c) return;
          const o = c.createOscillator();
          o.type = type;
          o.frequency.setValueAtTime(f, t0);
          if (f2) o.frequency.exponentialRampToValueAtTime(f2, t0 + dur);
          const g = c.createGain();
          g.gain.setValueAtTime(0.0001, t0);
          g.gain.exponentialRampToValueAtTime(vol, t0 + 0.008);
          g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
          o.connect(g);
          g.connect(dest || this.sfx);
          o.start(t0);
          o.stop(t0 + dur + 0.03);
        },
        play(name, v = 1) {
          const c = this.ctx;
          if (!c || !SAVE.snd) return;
          const t = c.currentTime;
          switch (name) {
            case 'coin':
              this.tone(t, 1320, 0.09, 'square', 0.07 * v);
              this.tone(t + 0.06, 1980, 0.14, 'square', 0.06 * v);
              break;
            case 'cash':
              [0, 0.07, 0.14].forEach((d, i) =>
                this.tone(t + d, 880 * [1, 1.25, 1.5][i], 0.16, 'triangle', 0.12 * v)
              );
              this.noise(t, 0.12, 6000, 1, 0.05 * v);
              break;
            case 'tap':
              this.tone(t, 600, 0.05, 'sine', 0.08 * v);
              break;
            case 'ui':
              this.tone(t, 520, 0.06, 'triangle', 0.09 * v);
              this.tone(t + 0.04, 780, 0.08, 'triangle', 0.07 * v);
              break;
            case 'swoosh':
              this.noise(t, 0.22, 900, 0.8, 0.07 * v, 'bandpass', 2600);
              break;
            case 'airbrake':
              this.noise(t, 0.7, 3500, 0.6, 0.16 * v, 'highpass');
              this.noise(t + 0.05, 0.5, 1800, 1.5, 0.08 * v);
              break;
            case 'door':
              this.noise(t, 0.35, 1200, 2, 0.09 * v, 'bandpass', 500);
              this.tone(t + 0.3, 180, 0.08, 'square', 0.05 * v);
              break;
            case 'crash':
              this.noise(t, 0.5, 400, 0.7, 0.5 * v, 'lowpass', 120);
              this.noise(t, 0.25, 2500, 0.5, 0.2 * v);
              this.tone(t, 90, 0.35, 'sawtooth', 0.25 * v, 40);
              // Comedic crowd/passenger reaction ("Ouch!")
              setTimeout(() => {
                if (this.ctx && SAVE.snd) {
                  const t2 = this.ctx.currentTime;
                  this.tone(t2, 280, 0.22, 'sine', 0.06 * v, 160);
                  this.noise(t2, 0.18, 1400, 1.2, 0.04 * v);
                }
              }, 90);
              break;
            case 'bump':
              this.tone(t, 110, 0.18, 'sine', 0.3 * v, 55);
              this.noise(t, 0.12, 300, 1, 0.15 * v, 'lowpass');
              break;
            case 'cone':
              // Hollow plastic cone thud + rattle
              this.tone(t, 220, 0.12, 'triangle', 0.22 * v, 95);
              this.noise(t, 0.08, 1800, 2, 0.12 * v, 'bandpass');
              this.tone(t + 0.06, 320, 0.1, 'sine', 0.14 * v, 140);
              break;
            case 'pothole':
              // Deep thump + puddle wet splash
              this.tone(t, 95, 0.24, 'sine', 0.35 * v, 45);
              this.noise(t, 0.28, 850, 1.2, 0.18 * v, 'lowpass', 240);
              this.noise(t + 0.04, 0.22, 2800, 1.8, 0.12 * v, 'bandpass');
              break;
            case 'good':
              // Warm pleasant 2-tone melodic chime for good stop
              this.tone(t, 659, 0.18, 'triangle', 0.11 * v);
              this.tone(t + 0.1, 784, 0.25, 'triangle', 0.12 * v);
              break;
            case 'alert':
              // Dashboard gentle double ping
              this.tone(t, 1046, 0.09, 'sine', 0.12 * v);
              this.tone(t + 0.13, 1046, 0.12, 'sine', 0.14 * v);
              break;
            case 'tank_full':
              // Mechanical nozzle click + cheerful bell ding
              this.noise(t, 0.06, 1400, 2, 0.12 * v, 'bandpass');
              this.tone(t + 0.06, 1760, 0.45, 'triangle', 0.15 * v);
              break;
            case 'car_horn':
              // Quick double-toot of nearby traffic
              this.tone(t, 440, 0.08, 'sawtooth', 0.05 * v);
              this.tone(t, 554, 0.08, 'sawtooth', 0.04 * v);
              this.tone(t + 0.11, 440, 0.11, 'sawtooth', 0.05 * v);
              this.tone(t + 0.11, 554, 0.11, 'sawtooth', 0.04 * v);
              break;
            case 'rival_horn':
              // Assertive rival bus dual-tone blast
              this.tone(t, 349, 0.26, 'sawtooth', 0.14 * v);
              this.tone(t, 440, 0.26, 'sawtooth', 0.12 * v);
              this.tone(t + 0.28, 349, 0.32, 'sawtooth', 0.15 * v);
              this.tone(t + 0.28, 440, 0.32, 'sawtooth', 0.13 * v);
              break;
            case 'thunder':
              // Distant low rolling thunder rumble
              this.noise(t, 1.8, 160, 0.8, 0.16 * v, 'lowpass', 50);
              this.tone(t, 55, 1.4, 'sine', 0.18 * v, 35);
              break;
            case 'kids_call':
              // Playful high vocalized callout
              this.tone(t, 587, 0.12, 'sine', 0.08 * v, 659);
              this.tone(t + 0.14, 784, 0.16, 'sine', 0.09 * v, 880);
              break;
            case 'blink':
              this.tone(t, 1800, 0.03, 'square', 0.025 * v);
              break;
            case 'perfect':
              [0, 0.08, 0.16, 0.26].forEach((d, i) =>
                this.tone(t + d, [784, 988, 1175, 1568][i], 0.24, 'triangle', 0.12 * v)
              );
              break;
            case 'bad':
              this.tone(t, 330, 0.18, 'sawtooth', 0.07 * v, 220);
              this.tone(t + 0.15, 247, 0.25, 'sawtooth', 0.06 * v, 165);
              break;
            case 'cheer': {
              for (let i = 0; i < 3; i++)
                this.noise(t + i * 0.05, 0.9 + i * 0.2, 1100 + i * 500, 3, 0.07 * v);
              const f = [523, 659, 784];
              f.forEach((x, i) =>
                this.tone(
                  t + 0.05 * i,
                  x * (1 + Math.random() * 0.03),
                  0.5,
                  'triangle',
                  0.04 * v,
                  x * 1.12
                )
              );
              break;
            }
            case 'fuel':
              this.noise(t, 1.2, 700, 2, 0.06 * v, 'bandpass', 1400);
              break;
            case 'win':
              [0, 0.1, 0.2, 0.3, 0.45].forEach((d, i) =>
                this.tone(t + d, [523, 659, 784, 1047, 1319][i], 0.3, 'square', 0.07 * v)
              );
              break;
            case 'beep':
              this.tone(t, 1150, 0.22, 'square', 0.05 * v);
              break;
            case 'rev':
              this.tone(t, 70, 0.6, 'sawtooth', 0.12 * v, 140);
              break;
          }
        },
        /* telolet horn: layered air horns playing a melody while held */
        MEL: [
          [[0, 0.5]],
          [
            [0, 0.14],
            [4, 0.14],
            [7, 0.14],
            [12, 0.28],
            [7, 0.14],
            [12, 0.32],
            [7, 0.14],
            [4, 0.14],
            [0, 0.35],
          ],
          [
            [0, 0.12],
            [3, 0.12],
            [7, 0.22],
            [5, 0.12],
            [3, 0.12],
            [0, 0.24],
            [7, 0.16],
            [5, 0.16],
            [3, 0.32],
          ],
          [
            [7, 0.13],
            [7, 0.13],
            [7, 0.13],
            [3, 0.45],
            [5, 0.13],
            [5, 0.13],
            [5, 0.13],
            [2, 0.45],
            [0, 0.15],
            [4, 0.15],
            [7, 0.4],
          ],
          [
            [0, 0.1],
            [4, 0.1],
            [7, 0.1],
            [12, 0.14],
            [7, 0.1],
            [4, 0.1],
            [7, 0.1],
            [12, 0.28],
            [11, 0.12],
            [12, 0.38],
          ],
          [
            [0, 0.15],
            [2, 0.15],
            [3, 0.15],
            [5, 0.15],
            [7, 0.28],
            [5, 0.15],
            [3, 0.25],
            [2, 0.15],
            [0, 0.4],
          ],
        ],
        hornStart(idx) {
          const c = this.ctx;
          if (!c || this.hornOn) return;
          this.hornOn = true;
          const g = c.createGain();
          g.gain.value = 0.0001;
          const bp = c.createBiquadFilter();
          bp.type = 'bandpass';
          bp.frequency.value = 1100;
          bp.Q.value = 0.7;
          const sh = c.createWaveShaper();
          const cv = new Float32Array(256);
          for (let i = 0; i < 256; i++) {
            const x = i / 128 - 1;
            cv[i] = Math.tanh(x * 2.2);
          }
          sh.curve = cv;
          const oscs = [];
          const base = 311;
          for (const [mul, type, vol] of [
            [1, 'sawtooth', 0.5],
            [1.005, 'square', 0.3],
            [2, 'sawtooth', 0.18],
            [1.498, 'sawtooth', 0.22],
          ]) {
            const o = c.createOscillator();
            o.type = type;
            o.frequency.value = base * mul;
            const og = c.createGain();
            og.gain.value = vol;
            o.connect(og);
            og.connect(sh);
            o.start();
            oscs.push([o, mul]);
          }
          sh.connect(bp);
          bp.connect(g);
          g.connect(this.sfx);
          g.gain.setTargetAtTime(SAVE.snd ? 0.2 : 0, c.currentTime, 0.015);
          this.hornVoices = { g, oscs, idx, step: 0, next: c.currentTime, base };
        },
        hornUpdate() {
          const h = this.hornVoices,
            c = this.ctx;
          if (!h || !c) return;
          const mel = this.MEL[h.idx] || this.MEL[1];
          while (h.next < c.currentTime + 0.08) {
            const [semi, dur] = mel[h.step % mel.length];
            const f = h.base * Math.pow(2, semi / 12);
            for (const [o, mul] of h.oscs) {
              o.frequency.setValueAtTime(f * mul, h.next);
            }
            h.g.gain.setValueAtTime(SAVE.snd ? 0.2 : 0, h.next);
            h.g.gain.setValueAtTime(SAVE.snd ? 0.13 : 0, h.next + dur * 0.85);
            h.next += dur;
            h.step++;
          }
        },
        hornStop() {
          const h = this.hornVoices,
            c = this.ctx;
          this.hornOn = false;
          if (!h || !c) return;
          this.hornVoices = null;
          h.g.gain.cancelScheduledValues(c.currentTime);
          h.g.gain.setTargetAtTime(0.0001, c.currentTime, 0.03);
          for (const [o] of h.oscs) o.stop(c.currentTime + 0.25);
        },
        hornPreview(idx) {
          clearTimeout(this._previewTimer);
          this.hornStop();
          this.hornStart(idx);
          this._previewTimer = setTimeout(() => this.hornStop(), 1300);
        },
        /* engine */
        engineStart() {
          const c = this.ctx;
          if (!c || this.eng) return;
          const g = c.createGain();
          g.gain.value = 0;
          const lp = c.createBiquadFilter();
          lp.type = 'lowpass';
          lp.frequency.value = 380;
          const o1 = c.createOscillator();
          o1.type = 'sawtooth';
          const o2 = c.createOscillator();
          o2.type = 'square';
          const o2g = c.createGain();
          o2g.gain.value = 0.35;
          o1.connect(lp);
          o2.connect(o2g);
          o2g.connect(lp);
          const n = c.createBufferSource();
          n.buffer = this.noiseBuf;
          n.loop = true;
          const nf = c.createBiquadFilter();
          nf.type = 'lowpass';
          nf.frequency.value = 260;
          const ng = c.createGain();
          ng.gain.value = 0.5;
          n.connect(nf);
          nf.connect(ng);
          ng.connect(g);
          lp.connect(g);
          g.connect(this.sfx);
          o1.start();
          o2.start();
          n.start();
          this.eng = { g, o1, o2, lp, ng };
        },
        engineSet(speed, load) {
          const e = this.eng;
          if (!e) return;
          const t = this.ctx.currentTime;
          const f = 34 + speed * 2.4 + load * 10;
          e.o1.frequency.setTargetAtTime(f, t, 0.08);
          e.o2.frequency.setTargetAtTime(f * 1.49, t, 0.08);
          e.lp.frequency.setTargetAtTime(260 + speed * 18 + load * 200, t, 0.1);
          e.g.gain.setTargetAtTime(SAVE.snd ? 0.06 + speed * 0.0022 + load * 0.03 : 0, t, 0.1);
          e.ng.gain.setTargetAtTime(0.25 + speed * 0.02, t, 0.2);
        },
        engineStop() {
          const e = this.eng;
          if (!e) return;
          this.eng = null;
          const t = this.ctx.currentTime;
          e.g.gain.setTargetAtTime(0, t, 0.15);
          setTimeout(() => {
            try {
              e.o1.stop();
              e.o2.stop();
            } catch (x) {}
          }, 800);
        },
        /* music: joyful Indonesian dangdut/campursari groove (non-fatiguing, smooth background) */
        kendangDut(t, vol) {
          this.tone(t, 80, 0.28, 'sine', vol * 0.42, 45, this.mus);
          this.tone(t, 160, 0.08, 'triangle', vol * 0.16, 90, this.mus);
        },
        kendangTak(t, vol) {
          this.tone(t, 460, 0.05, 'triangle', vol * 0.22, 190, this.mus);
          this.noiseM(t, 0.035, 3800, vol * 0.12);
        },
        kendangTung(t, vol) {
          this.tone(t, 310, 0.16, 'sine', vol * 0.18, 220, this.mus);
        },
        startMusic() {
          const c = this.ctx;
          if (!c || this.musTimer) return;
          this.musNext = c.currentTime + 0.1;
          const root = 146.83, // D3
            spb = 60 / 124 / 4; // 124 BPM sixteenths

          // 64-step bassline (D dorian/pentatonic groove)
          const bass = [
            0, -1, 0, 7, 5, -1, 3, 5, 0, -1, 0, 7, 10, -1, 7, 5, 0, -1, 0, 7, 5, -1, 5, 7, 8, -1, 7,
            5, 3, -1, 2, 0, 0, -1, 7, 0, 5, -1, 3, 5, 0, -1, 7, 0, 10, -1, 7, 5, 3, -1, 5, -1, 7,
            -1, 10, -1, 12, -1, 10, 7, 5, 3, 2, 0,
          ];

          // 64-step lead melody (catchy, cheerful, with rests to breathe)
          const leadA = [
            12, -1, 15, -1, 17, 19, -1, 17, 15, -1, 12, -1, 10, -1, -1, -1, 10, -1, 12, -1, 15, -1,
            12, 10, 7, -1, 10, -1, 12, -1, -1, -1, 17, -1, 19, -1, 22, -1, 24, -1, 22, 19, 17, -1,
            15, -1, 17, -1, 19, -1, 17, 15, 12, -1, 10, -1, 12, -1, 15, 12, 10, -1, 12, -1,
          ];
          const leadB = [
            24, -1, 22, -1, 19, -1, 17, -1, 15, 17, 19, -1, 15, -1, -1, -1, 12, -1, 15, -1, 17, -1,
            15, 12, 10, -1, 12, -1, 10, 7, -1, -1, 15, -1, 17, -1, 19, -1, 22, -1, 24, -1, 22, 19,
            17, -1, 19, -1, 17, -1, 15, -1, 12, -1, 10, -1, 7, 10, 12, -1, 12, -1, -1, -1,
          ];

          this.musTimer = setInterval(() => {
            if (!this.ctx) return;
            const now = this.ctx.currentTime;
            while (this.musNext < now + 0.28) {
              const s16 = this.musStep % 16,
                s64 = this.musStep % 64,
                cycle = Math.floor(this.musStep / 64) % 2,
                t = this.musNext;

              if (SAVE.mus && this.mus) {
                // Kendang Percussion pattern (Koplo / Dangdut swing)
                if (s16 === 0 || s16 === 8 || s16 === 12) {
                  this.kendangDut(t, s16 === 0 ? 0.75 : 0.6);
                }
                if (s16 === 2 || s16 === 7 || s16 === 10 || s16 === 14) {
                  this.kendangTak(t, s16 === 10 ? 0.65 : 0.5);
                }
                if (s16 === 15) {
                  this.kendangTak(t, 0.4); // quick pickup
                }
                if (s16 === 6 || s16 === 11) {
                  this.kendangTung(t, 0.55);
                }
                // Soft shaker / hat on 16ths
                if (s16 % 2 === 1) {
                  this.noiseM(t, 0.025, 8500, 0.035);
                }

                // Offbeat chord stab (Campursari / Koplo keyboard offbeat skank)
                if (s16 % 4 === 2) {
                  const chRoot = bass[s64] >= 0 ? bass[s64] : 0;
                  const c1 = root * Math.pow(2, (chRoot + 12) / 12);
                  const c2 = root * Math.pow(2, (chRoot + 15) / 12);
                  const c3 = root * Math.pow(2, (chRoot + 19) / 12);
                  this.tone(t, c1, 0.07, 'triangle', 0.05, 0, this.mus);
                  this.tone(t, c2, 0.07, 'triangle', 0.04, 0, this.mus);
                  this.tone(t, c3, 0.07, 'sine', 0.03, 0, this.mus);
                }

                // Bass
                const bNote = bass[s64];
                if (bNote >= 0) {
                  const bf = (root / 2) * Math.pow(2, bNote / 12);
                  this.tone(t, bf, spb * 2.2, 'triangle', 0.28, 0, this.mus);
                  this.tone(t, bf * 2, spb * 0.8, 'sine', 0.08, 0, this.mus);
                }

                // Lead flute / synth
                const leadArr = cycle === 0 ? leadA : leadB;
                const lNote = leadArr[s64];
                if (lNote >= 0) {
                  const lf = root * Math.pow(2, lNote / 12);
                  // Soft rounded flute/bell tone
                  this.tone(t, lf, spb * 1.8, 'triangle', 0.085, 0, this.mus);
                  this.tone(t, lf * 2, spb * 0.9, 'sine', 0.035, 0, this.mus);
                }
              }

              this.musNext += spb;
              this.musStep++;
            }
          }, 70);
        },
        noiseM(t0, dur, f, vol) {
          const c = this.ctx;
          const s = c.createBufferSource();
          s.buffer = this.noiseBuf;
          const fl = c.createBiquadFilter();
          fl.type = 'highpass';
          fl.frequency.value = f;
          const g = c.createGain();
          g.gain.setValueAtTime(vol, t0);
          g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
          s.connect(fl);
          fl.connect(g);
          g.connect(this.mus);
          s.start(t0, Math.random());
          s.stop(t0 + dur + 0.02);
        },
      };
      let vibOk = false;
      function vib(ms) {
        if (!vibOk || !SAVE.vib) return;
        try {
          const arr = Array.isArray(ms) ? ms : [ms];
          const fx = [];
          for (let i = 0; i < arr.length && fx.length < 8; i += 2)
            fx.push({
              duration: Math.min(1000, arr[i]),
              delay: i ? Math.min(1000, arr[i - 1]) : 0,
              intensity: Math.min(1, 0.35 + arr[i] / 60),
              sharpness: arr[i] > 35 ? 0.25 : 0.7,
            });
          lib.haptics.play(fx.length === 1 ? fx[0] : fx);
        } catch (e) {}
      }

      /* ---------- GRAPHICS CORE ---------- */
      let THREE = null,
        ADD = null;
      const G = {
        renderer: null,
        scene: null,
        cam: null,
        sun: null,
        hemi: null,
        uBend: null,
        uWind: { value: 0 },
        mats: {},
        sky: null,
        road: null,
        roadTex: null,
        rain: null,
        tier: 0,
        bbW: 720,
        bbH: 1280,
      };
      const LANE_W = 3.5,
        LANES = [-3.5, 0, 3.5],
        ROAD_HALF = 7,
        CHUNK = 40,
        VIEW_AHEAD = 440,
        VIEW_BEHIND = 60;
      const SKIP_BEND = new WeakSet();
      /* world bend (curved horizon + fake curves), applied to every patched material in view space */
      function patchBend(mat) {
        if (SKIP_BEND.has(mat)) return mat;
        const prev = mat.onBeforeCompile;
        mat.onBeforeCompile = (sh, r) => {
          prev && prev.call(mat, sh, r);
          sh.uniforms.uBend = G.uBend;
          let vs = sh.vertexShader;
          if (mat.userData.wind) {
            sh.uniforms.uWind = G.uWind;
            vs = 'uniform float uWind;\n' + vs.replace(
              '#include <begin_vertex>',
              `#include <begin_vertex>
#ifdef USE_COLOR
   float foliage = smoothstep(0.06, 0.28, color.g - max(color.r, color.b)) * smoothstep(1.4, 4.5, position.y);
   transformed.x += sin(uWind + position.x * 0.16 + position.z * 0.11) * 0.09 * foliage;
#endif`
            );
          }
          sh.vertexShader =
            'uniform vec2 uBend;\n' +
            vs.replace(
              '#include <project_vertex>',
              `#include <project_vertex>
   { float zz = min(mvPosition.z + 6.0, 0.0); zz = zz * zz; mvPosition.y -= uBend.y * zz; mvPosition.x += uBend.x * zz; gl_Position = projectionMatrix * mvPosition; }`
            );
        };
        mat.customProgramCacheKey = () => 'bend1' + (mat.userData.wind ? '-wind' : '');
        return mat;
      }
      function stdMat(o) {
        return patchBend(new THREE.MeshStandardMaterial(o));
      }
      function lamMat(o) {
        return patchBend(new THREE.MeshLambertMaterial(o));
      }
      function basMat(o) {
        return patchBend(new THREE.MeshBasicMaterial(o));
      }
      function initGfx(canvas) {
        const r = (G.renderer = new THREE.WebGLRenderer({
          canvas,
          antialias: false, // never MSAA (CLAUDE.md, quality-mandate 0s)
          powerPreference: 'high-performance',
          stencil: false,
          depth: true,
          alpha: false,
        }));
        r.setPixelRatio(1);
        r.debug.checkShaderErrors = false; // info-log reads are half of every compile (quality-mandate 0aa)
        r.setSize(G.bbW, G.bbH, false);
        r.outputColorSpace = THREE.SRGBColorSpace;
        r.toneMapping = THREE.ACESFilmicToneMapping;
        r.toneMappingExposure = 1.02;
        r.shadowMap.enabled = true;
        r.shadowMap.type = THREE.PCFShadowMap;
        G.uBend = { value: new THREE.Vector2(0, 0.0011) };
        const sc = (G.scene = new THREE.Scene());
        G.cam = new THREE.PerspectiveCamera(56, 720 / 1280, 0.3, 700);
        G.hemi = new THREE.HemisphereLight(0xcfe8ff, 0x6b7a4a, 1.15);
        sc.add(G.hemi);
        const s = (G.sun = new THREE.DirectionalLight(0xfff1d8, 2.3));
        s.castShadow = true;
        s.shadow.mapSize.set(1024, 1024);
        const sc2 = s.shadow.camera;
        sc2.left = -18;
        sc2.right = 18;
        sc2.top = 26;
        sc2.bottom = -22;
        sc2.near = 1;
        sc2.far = 90;
        s.shadow.bias = -0.0006;
        s.shadow.normalBias = 0.03;
        sc.add(s);
        sc.add(s.target);
        try {
          const pm = new THREE.PMREMGenerator(r);
          sc.environment = pm.fromScene(new ADD.RoomEnvironment(), 0.04).texture;
          sc.environmentIntensity = 0.45;
          pm.dispose();
        } catch (e) {}
        buildSky();
        buildRoad();
        buildRain();
        G.mats.world = stdMat({ vertexColors: true, roughness: 0.92, metalness: 0 });
        G.mats.world.userData.wind = true;
        G.mats.win = basMat({ color: 0x33475c });
        G.mats.water = stdMat({ color: 0x2f8fb5, roughness: 0.25, metalness: 0.1 });
      }
      /* ---------- sky ---------- */
      function buildSky() {
        const m = new THREE.ShaderMaterial({
          side: THREE.BackSide,
          depthWrite: false,
          fog: false,
          uniforms: {
            top: { value: new THREE.Color(0x3a8fe0) },
            hor: { value: new THREE.Color(0xcfeaff) },
            sunDir: { value: new THREE.Vector3(0.3, 0.5, -1).normalize() },
            sunCol: { value: new THREE.Color(0xfff2c8) },
            sunI: { value: 1 },
            stars: { value: 0 },
          },
          vertexShader:
            'varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); gl_Position.z = gl_Position.w; }',
          fragmentShader: `uniform vec3 top,hor,sunDir,sunCol; uniform float sunI,stars; varying vec3 vD;
  float h(vec3 p){ return fract(sin(dot(p,vec3(12.9898,78.233,45.164)))*43758.5453); }
  void main(){ float y = max(vD.y, 0.0); vec3 c = mix(hor, top, pow(y, 0.55));
   float sd = max(dot(vD, sunDir), 0.0); c += sunCol * (pow(sd, 900.0) * 1.2 + pow(sd, 18.0) * 0.18) * sunI;
   if (stars > 0.0) { vec3 q = floor(vD * 220.0); float s = step(0.996, h(q)) * smoothstep(0.08, 0.35, vD.y); c += vec3(s) * stars * 0.8; }
   c = mix(c, hor * 0.92, smoothstep(0.02, -0.12, vD.y));
   gl_FragColor = vec4(c, 1.0); }`,
        });
        SKIP_BEND.add(m);
        const sky = (G.sky = new THREE.Mesh(new THREE.SphereGeometry(600, 32, 16), m));
        sky.frustumCulled = false;
        sky.renderOrder = 1000; /* draw last: depth test kills sky pixels covered by the world (huge overdraw saving) */
        G.scene.add(sky);
        /* clouds: merged puffs, drift slowly, not bent */
        const parts = [];
        const r = rng(77);
        for (let i = 0; i < 14; i++) {
          const cx = (r() - 0.5) * 900,
            cz = -200 - r() * 380,
            cy = 70 + r() * 70;
          const n = 4 + ((r() * 4) | 0);
          for (let j = 0; j < n; j++) {
            const g = new THREE.IcosahedronGeometry(10 + r() * 12, 1);
            g.scale(1.6, 0.7, 1);
            g.translate(cx + (j - n / 2) * 14 + r() * 6, cy + r() * 5, cz + r() * 10);
            parts.push(g);
          }
        }
        const cm = new THREE.MeshLambertMaterial({
          color: 0xffffff,
          emissive: 0xffffff,
          emissiveIntensity: 0.1,
          flatShading: true,
        });
        SKIP_BEND.add(cm);
        G.clouds = new THREE.Mesh(
          ADD.mergeGeometries(parts.map((g) => (g.index ? g.toNonIndexed() : g))),
          cm
        );
        G.clouds.frustumCulled = false;
        G.scene.add(G.clouds);
        G.cloudMat = cm;
      }
      /* ---------- road: one long bent strip, canvas texture scrolled by distance ---------- */
      function makeRoadTexture() {
        const c = document.createElement('canvas');
        c.width = 512;
        c.height = 512;
        const x = c.getContext('2d');
        x.fillStyle = '#4a4f55';
        x.fillRect(0, 0, 512, 512);
        /* grain drawn as speckles: no pixel readback (sandbox forbids image data export) */
        for (let i = 0; i < 6000; i++) {
          x.globalAlpha = 0.05 + Math.random() * 0.06;
          x.fillStyle = Math.random() < 0.5 ? '#000' : '#fff';
          x.fillRect(Math.random() * 512, Math.random() * 512, 2, 2);
        }
        x.globalAlpha = 1;
        const px = (v) => ((v + 7) / 14) * 512; /* road x -7..7 */
        x.fillStyle = '#8a8378';
        x.fillRect(0, 0, px(-6.1), 512);
        x.fillRect(px(6.1), 0, 512 - px(6.1), 512);
        x.fillStyle = '#eef0ea';
        x.fillRect(px(-5.6), 0, 7, 512);
        x.fillRect(px(5.6) - 7, 0, 7, 512);
        x.fillStyle = '#f2f2ec';
        for (const lx of [-1.75, 1.75])
          for (let y = 0; y < 512; y += 128) x.fillRect(px(lx) - 4, y, 8, 64);
        x.globalAlpha = 0.08;
        x.fillStyle = '#000';
        for (const lx of LANES)
          (x.fillRect(px(lx - 0.9), 0, 18, 512), x.fillRect(px(lx + 0.9) - 18, 0, 18, 512));
        x.globalAlpha = 1;
        const t = new THREE.CanvasTexture(c);
        t.wrapS = THREE.ClampToEdgeWrapping;
        t.wrapT = THREE.RepeatWrapping;
        t.colorSpace = THREE.SRGBColorSpace;
        t.anisotropy = 4;
        return t;
      }
      function buildRoad() {
        const len = VIEW_AHEAD + VIEW_BEHIND,
          g = new THREE.PlaneGeometry(14, len, 1, len / 5);
        g.rotateX(-Math.PI / 2);
        g.translate(0, 0.02, -(len / 2 - VIEW_BEHIND));
        const uv = g.attributes.uv;
        for (let i = 0; i < uv.count; i++) uv.setY(i, (uv.getY(i) * len) / 20);
        G.roadTex = makeRoadTexture();
        G.mats.road = stdMat({ map: G.roadTex, roughness: 0.88, metalness: 0 });
        const m = (G.road = new THREE.Mesh(g, G.mats.road));
        m.receiveShadow = true;
        m.frustumCulled = false;
        G.scene.add(m);
      }
      /* ---------- rain streaks (shader-animated, one draw call) ---------- */
      function buildRain() {
        const n = 700,
          p = new Float32Array(n * 6),
          a = new Float32Array(n * 2);
        for (let i = 0; i < n; i++) {
          const x = (Math.random() - 0.5) * 40,
            y = Math.random() * 22,
            z = -Math.random() * 60 + 8;
          p.set([x, y, z, x - 0.12, y - 1.1, z], i * 6);
          a[i * 2] = a[i * 2 + 1] = Math.random();
        }
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.BufferAttribute(p, 3));
        g.setAttribute('seed', new THREE.BufferAttribute(a, 1));
        const m = new THREE.ShaderMaterial({
          transparent: true,
          depthWrite: false,
          uniforms: { t: { value: 0 }, op: { value: 0 } },
          vertexShader:
            'attribute float seed; uniform float t; varying float vA; void main(){ vec3 p = position; p.y = mod(p.y - t * 26.0 * (0.8 + seed * 0.4), 22.0) - 1.0; vA = 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(p,1.0); }',
          fragmentShader:
            'uniform float op; void main(){ gl_FragColor = vec4(0.75,0.82,0.9, op); }',
        });
        SKIP_BEND.add(m);
        const l = (G.rain = new THREE.LineSegments(g, m));
        l.frustumCulled = false;
        l.visible = false;
        G.scene.add(l);
      }
      /* ---------- time of day ---------- */
      const TOD = [
        /* t, skyTop, horizon, hemiSky, hemiGround, hemiI, sunCol, sunI, winCol, stars, sunElev */
        [0.0, 0x5aa6f0, 0xffe2c0, 0xffe8d0, 0x6d6a4a, 1.0, 0xffd9a8, 1.9, 0x3a4a5c, 0, 0.22],
        [0.2, 0x3a8fe0, 0xcfeaff, 0xcfe8ff, 0x6b7a4a, 1.15, 0xfff1d8, 2.3, 0x33475c, 0, 0.75],
        [0.45, 0x4f84d0, 0xffd6a6, 0xffe0bc, 0x6d6448, 1.0, 0xffc088, 1.9, 0x3a4658, 0, 0.18],
        [0.58, 0x2b3a6e, 0xe6a07e, 0xb0a0c8, 0x4a4458, 0.7, 0xffa070, 0.8, 0x8a7440, 0.3, 0.04],
        [0.72, 0x070b20, 0x1b2448, 0x4a5a90, 0x1c2230, 0.42, 0x9fb4ff, 0.45, 0x8c7a45, 1, 0.5],
        [0.88, 0x0b1230, 0x3a3f70, 0x5a6aa0, 0x2a2e38, 0.5, 0xaab8ff, 0.5, 0x7a6a40, 0.8, 0.4],
        [1.0, 0x5aa6f0, 0xffe2c0, 0xffe8d0, 0x6d6a4a, 1.0, 0xffd9a8, 1.9, 0x3a4a5c, 0, 0.22],
      ];
      const _c1 = { a: null, b: null };
      function applyTOD(t, wet) {
        if (!_c1.a) {
          _c1.a = new THREE.Color();
          _c1.b = new THREE.Color();
        }
        let i = 0;
        while (i < TOD.length - 2 && TOD[i + 1][0] < t) i++;
        const A = TOD[i],
          B = TOD[i + 1];
        const k = smooth(clamp((t - A[0]) / (B[0] - A[0]), 0, 1));
        const col = (ia, out) => out.setHex(A[ia]).lerp(_c1.b.setHex(B[ia]), k);
        const u = G.sky.material.uniforms;
        col(1, u.top.value);
        col(2, u.hor.value);
        col(3, G.hemi.color);
        col(4, G.hemi.groundColor);
        G.hemi.intensity = lerp(A[5], B[5], k) * (wet ? 0.8 : 1);
        col(6, G.sun.color);
        G.sun.intensity = lerp(A[7], B[7], k) * (wet ? 0.55 : 1);
        u.sunCol.value.copy(G.sun.color);
        col(8, G.mats.win.color);
        u.stars.value = lerp(A[9], B[9], k) * (wet ? 0 : 1);
        const el = lerp(A[10], B[10], k);
        u.sunDir.value.set(0.45, Math.max(el, 0.02), -1).normalize();
        u.sunI.value = wet ? 0.2 : 1;
        const night = clamp(lerp(A[9], B[9], k), 0, 1);
        G.night = night;
        if (wet) {
          u.top.value.lerp(_c1.a.setHex(0x6d7885), 0.6);
          u.hor.value.lerp(_c1.a.setHex(0x9aa4ad), 0.6);
        }
        G.cloudMat.color.copy(u.hor.value).lerp(_c1.a.setHex(0xffffff), 0.55);
        G.cloudMat.emissive.copy(u.hor.value);
        G.cloudMat.emissiveIntensity = 0.12;
        return night;
      }

      /* ---------- WORLD CHUNKS (merged vertex-colored geometry per variant) ---------- */
      const BIOMES = ['city', 'rice', 'mount', 'beach', 'market'];
      const BIOME_KEY = {
        city: 'b_city',
        rice: 'b_rice',
        mount: 'b_mount',
        beach: 'b_beach',
        market: 'b_market',
      };
      const BIOME_GROUND = {
        city: 0x8f9a86,
        rice: 0x7cbf4e,
        mount: 0x5f8f48,
        beach: 0xe8d5a6,
        market: 0x9aa383,
      };
      const VARIANTS = 3;
      const W = { variants: {}, chunks: [], chunkPool: [], seq: [], seqLen: 1200 };
      class GB {
        /* geometry bucket */
        constructor() {
          this.parts = [];
          this.win = [];
          this.water = [];
          this._c = new THREE.Color();
        }
        add(g, col, x, y, z, ry = 0, bucket = 'parts') {
          g = g.index ? g.toNonIndexed() : g;
          g.deleteAttribute('uv');
          if (ry) g.rotateY(ry);
          g.translate(x, y, z);
          if (bucket !== 'water') {
            const n = g.attributes.position.count,
              a = new Float32Array(n * 3);
            this._c.set(col);
            const sh = 0.94 + Math.random() * 0.1;
            for (let i = 0; i < n; i++) {
              a[i * 3] = this._c.r * sh;
              a[i * 3 + 1] = this._c.g * sh;
              a[i * 3 + 2] = this._c.b * sh;
            }
            g.setAttribute('color', new THREE.BufferAttribute(a, 3));
          }
          this[bucket].push(g);
          return g;
        }
        box(w, h, d, col, x, y, z, ry, bucket, segZ = 1) {
          return this.add(
            new THREE.BoxGeometry(w, h, d, 1, 1, segZ),
            col,
            x,
            y + h / 2,
            z,
            ry,
            bucket
          );
        }
        cyl(rt, rb, h, col, x, y, z, seg = 7) {
          return this.add(new THREE.CylinderGeometry(rt, rb, h, seg), col, x, y + h / 2, z);
        }
        cone(r, h, col, x, y, z, seg = 7) {
          return this.add(new THREE.ConeGeometry(r, h, seg), col, x, y + h / 2, z);
        }
        ico(r, col, x, y, z, sy = 1) {
          const g = new THREE.IcosahedronGeometry(r, 0);
          g.scale(1, sy, 1);
          return this.add(g, col, x, y, z);
        }
        build() {
          const out = {};
          if (this.parts.length) out.main = ADD.mergeGeometries(this.parts);
          if (this.win.length) out.win = ADD.mergeGeometries(this.win);
          if (this.water.length) out.water = ADD.mergeGeometries(this.water);
          return out;
        }
      }
      const PAL = {
        wall: [0xf2d7b6, 0xe7b9a0, 0xc9dbe8, 0xf5e6a8, 0xd8c3e6, 0xbfe3cf, 0xf0c2c2, 0xe0e0d6],
        roof: [0xb4553a, 0x8a4a3a, 0x5c6b73, 0xc0703f],
        awning: [0xe0503f, 0x3f7fe0, 0xf0c030, 0x3fbf6a, 0xe67fb1, 0xff8c42],
      };
      function tree(b, x, y, z, r, kind) {
        if (typeof z === 'function' || typeof z === 'string') {
          kind = r;
          r = z;
          z = y;
          y = 0;
        }
        if (kind === 'palm') {
          const h = 5 + r() * 3;
          const lean = (r() - 0.5) * 0.22;
          const tr = new THREE.CylinderGeometry(0.16, 0.28, h + 0.4, 6);
          tr.translate(0, (h + 0.4) / 2 - 0.3, 0);
          tr.rotateZ(lean);
          b.add(tr, 0x7c5838, x, y, z);
          const topX = -(h + 0.1) * Math.sin(lean);
          const topY = (h + 0.1) * Math.cos(lean);
          for (let i = 0; i < 7; i++) {
            const lf = new THREE.ConeGeometry(0.55, 3.5, 4);
            lf.rotateZ(Math.PI / 2 + 0.45);
            lf.translate(1.7, 0, 0);
            lf.rotateY((i / 7) * Math.PI * 2 + r() * 0.4);
            b.add(lf, i % 2 ? 0x368e3e : 0x47a34f, x + topX, y + topY, z);
          }
          b.ico(0.48, 0x4d3820, x + topX, y + topY - 0.12, z);
          return;
        }
        if (kind === 'pine') {
          const h = 4.8 + r() * 3.6;
          b.cyl(0.18, 0.3, h * 0.6 + 0.3, 0x5a3e26, x, y - 0.3, z, 6);
          for (let i = 0; i < 3; i++) {
            const cr = 2.3 - i * 0.55;
            const ch = 2.5 - i * 0.3;
            const cy = y + 0.8 + i * (h * 0.28);
            b.cone(cr, ch, i % 2 ? 0x25562e : 0x2e6638, x, cy, z, 7);
          }
          return;
        }
        const h = 1.8 + r() * 1.2;
        b.cyl(0.16, 0.25, h + 0.3, 0x6a482e, x, y - 0.3, z, 6);
        const rad = 1.35 + r() * 0.65;
        b.ico(rad, pick([0x3c8834, 0x4aa242, 0x33742d], r), x, y + h + rad * 0.6, z, 0.88);
        b.ico(
          rad * 0.65,
          pick([0x45983c, 0x54aa48], r),
          x + (r() - 0.5) * 0.5,
          y + h + rad * 0.85,
          z + (r() - 0.5) * 0.5,
          0.85
        );
      }
      function kite(b, x, y, z, color) {
        const g = new THREE.OctahedronGeometry(0.42, 0);
        g.scale(0.72, 1.35, 0.22);
        b.add(g, color, x, y, z);
        b.box(0.035, 2.1, 0.035, 0xfff0cf, x, y - 1.35, z);
      }
      function bird(b, x, y, z, color) {
        const sh = new THREE.Shape();
        sh.moveTo(-0.46, 0.1);
        sh.lineTo(-0.18, 0.04);
        sh.lineTo(0, -0.12);
        sh.lineTo(0.18, 0.04);
        sh.lineTo(0.46, 0.1);
        sh.lineTo(0.2, 0.14);
        sh.lineTo(0, 0.06);
        sh.lineTo(-0.2, 0.14);
        sh.closePath();
        b.add(new THREE.ShapeGeometry(sh), color, x, y, z);
      }
      function lamp(b, x, z, side) {
        b.box(0.14, 6, 0.14, 0x5b6268, x, 0, z);
        b.box(1.4, 0.12, 0.14, 0x5b6268, x - side * 0.7, 5.9, z);
        b.box(0.5, 0.12, 0.3, 0xfff3c4, x - side * 1.3, 5.8, z, 0, 'win');
      }
      function building(b, x, z, w, d, h, col, side, r, shop) {
        b.box(w, h, d, col, x, 0, z, 0, 'parts', 2);
        b.box(w + 0.4, 0.5, d + 0.4, pick(PAL.roof, r), x, h, z);
        const fx = x - side * (w / 2 + 0.03);
        const floors = Math.max(1, Math.floor((h - 1) / 3.2));
        for (let f = shop ? 1 : 0; f < floors; f++)
          for (let k = -1; k <= 1; k++) {
            if (d < 6 && k !== 0) continue;
            b.box(
              0.06,
              1.5,
              Math.min(1.6, d / 4),
              0,
              fx,
              1.3 + f * 3.2,
              z + (k * d) / 3.3,
              0,
              'win'
            );
          }
        if (shop) {
          const aw = new THREE.BoxGeometry(1.8, 0.2, d * 0.9);
          aw.rotateZ(side * 0.35);
          b.add(aw, pick(PAL.awning, r), fx - side * 0.8, 3.1, z);
          b.box(0.06, 2.2, d * 0.7, 0x2c2c2c, fx, 0, z, 0, 'win');
        }
      }
      function buildVariant(biome, seed) {
        const r = rng(seed),
          b = new GB(),
          L = CHUNK,
          z0 = -L / 2;
        const gcol = BIOME_GROUND[biome];
        for (const side of [-1, 1]) {
          const sx = side;
          if (biome === 'city' || biome === 'market') {
            b.box(3.2, 0.18, L, 0xb8b3a8, sx * 8.6, 0, 0, 0, 'parts', 4);
            b.box(0.25, 0.22, L, 0xd8d4c8, sx * 7.1, 0, 0, 0, 'parts', 4);
            b.box(60, 0.05, L, gcol, sx * 40, -0.05, 0, 0, 'parts', 4);
          } else if (biome === 'beach' && side < 0) {
            b.box(12, 0.1, L, 0xe8d5a6, sx * 13, -0.08, 0, 0, 'parts', 4);
            b.box(140, 0.1, L, 0, sx * 90, -0.35, 0, 0, 'water', 4);
          } else if (biome === 'mount' && side < 0) {
            b.box(4, 0.1, L, 0x6f8f55, sx * 9, -0.05, 0, 0, 'parts', 4);
            b.box(80, 0.1, L, 0x5a7f45, sx * 50, -9, 0, 0, 'parts', 4);
            for (let z = z0 + 2; z < -z0; z += 4) {
              b.box(0.12, 0.8, 0.12, 0x9aa0a4, sx * 7.6, 0, z);
            }
            b.box(0.08, 0.3, L, 0xd9dde0, sx * 7.6, 0.55, 0, 0, 'parts', 4);
          } else {
            b.box(60, 0.05, L, gcol, sx * 37, -0.05, 0, 0, 'parts', 4);
            b.box(2, 0.06, L, 0xa89a7a, sx * 8, -0.03, 0, 0, 'parts', 4);
          }
          if (biome === 'city') {
            let z = z0;
            while (z < -z0 - 4) {
              const d = 8 + r() * 8,
                w = 8 + r() * 8,
                h = 9 + r() * 24;
              const cz = z + d / 2;
              if (cz + d / 2 > -z0) break;
              building(
                b,
                sx * ((side > 0 ? 12 : 10.5) + w / 2),
                cz,
                w,
                d,
                h,
                pick(PAL.wall, r),
                sx,
                r,
                r() < 0.5
              );
              z += d + 1 + r() * 2;
            }
            lamp(b, sx * 7.6, -10, sx);
            lamp(b, sx * 7.6, 10, sx);
            if (side < 0 && r() < 0.6) tree(b, sx * 9.6, 0.18, (r() - 0.5) * 30, r, 'round');
          } else if (biome === 'market') {
            let z = z0;
            while (z < -z0 - 4) {
              const d = 5 + r() * 3,
                w = 7 + r() * 3,
                h = 6 + r() * 5;
              const cz = z + d / 2;
              if (cz + d / 2 > -z0) break;
              building(
                b,
                sx * ((side > 0 ? 12 : 10.5) + w / 2),
                cz,
                w,
                d,
                h,
                pick(PAL.wall, r),
                sx,
                r,
                true
              );
              z += d + 0.3;
            }
            if (side < 0)
              for (let i = 0; i < 2; i++) {
                const z2 = (r() - 0.5) * 32,
                  c = pick(PAL.awning, r);
                b.box(1.6, 0.9, 1.4, 0x9a7048, sx * 9.4, 0, z2);
                const um = new THREE.ConeGeometry(1.4, 0.7, 8);
                b.add(um, c, sx * 9.4, 2.4, z2);
                b.cyl(0.04, 0.04, 2.1, 0x444444, sx * 9.4, 0, z2, 4);
              }
            lamp(b, sx * 7.6, 0, sx);
            if (side > 0)
              for (let i = 0; i < 9; i++)
                b.box(
                  0.4,
                  0.5,
                  0.04,
                  pick(PAL.awning, r),
                  -6 + i * 1.5,
                  6.4 - Math.abs(i - 4) * 0.1,
                  -6
                );
          } else if (biome === 'rice') {
            for (let k = 0; k < 7; k++)
              b.box(20, 0.18, 0.35, 0x5ea83a, sx * (18 + 0), 0, z0 + 3 + k * 5.5, 0, 'parts');
            for (let i = 0; i < 3; i++)
              tree(b, sx * ((side > 0 ? 12 : 9.5) + r() * 18), 0, (r() - 0.5) * 36, r, 'palm');
            if (r() < 0.5) {
              const hx = sx * (26 + r() * 10),
                hz = (r() - 0.5) * 20;
              b.box(4, 2.4, 3.4, 0xc9a26b, hx, 0, hz);
              const rf = new THREE.ConeGeometry(3.4, 1.8, 4);
              rf.rotateY(Math.PI / 4);
              b.add(rf, 0x8a5a3a, hx, 3.3, hz);
            }
            b.ico(18 + r() * 10, 0x6aa85a, sx * (90 + r() * 30), -2, (r() - 0.5) * 30, 0.45);
          } else if (biome === 'mount') {
            if (side > 0) {
              const h = 10 + r() * 8;
              b.box(12, h, L, 0x8a7a64, sx * 17.5, 0, 0, 0, 'parts', 4);
              for (let i = 0; i < 3; i++)
                b.ico(1.4 + r() * 1.2, 0x8f8a82, sx * (12 + r()), 0.4, (r() - 0.5) * 34, 0.7);
              b.box(4.5, 0.1, L, 0x6f8f55, sx * 9.3, -0.02, 0, 0, 'parts', 4);
              for (let i = 0; i < 2; i++)
                tree(b, sx * (8.6 + r() * 2), 0, (r() - 0.5) * 36, r, 'pine');
              for (let i = 0; i < 3; i++)
                tree(b, sx * (14 + r() * 6), h, (r() - 0.5) * 36, r, 'pine');
              b.box(1.2, 0.1, L, 0x6f8f55, sx * 8, -0.04, 0, 0, 'parts', 4);
            } else {
              for (let i = 0; i < 2; i++)
                tree(b, sx * (8.5 + r() * 1.5), 0, (r() - 0.5) * 36, r, 'pine');
              for (let i = 0; i < 4; i++)
                tree(b, sx * (14 + r() * 18), -9, (r() - 0.5) * 36, r, 'pine');
              for (let i = 0; i < 2; i++)
                b.ico(
                  30 + r() * 30,
                  pick([0x4f7a40, 0x5b8a4a, 0x7b8c90], r),
                  sx * (120 + r() * 80),
                  -10,
                  (r() - 0.5) * 40,
                  0.6
                );
            }
          } else if (biome === 'beach') {
            if (side < 0) {
              for (let i = 0; i < 2; i++)
                tree(b, sx * (9 + r() * 6), 0, (r() - 0.5) * 34, r, 'palm');
              if (r() < 0.5) {
                const c = pick(PAL.awning, r);
                const z2 = (r() - 0.5) * 26;
                b.cyl(0.04, 0.04, 2.4, 0xffffff, sx * 15, 0, z2, 4);
                b.add(new THREE.ConeGeometry(1.5, 0.6, 8), c, sx * 15, 2.5, z2);
              }
            } else {
              for (let i = 0; i < 2; i++) {
                const z2 = -14 + i * 22 + r() * 4,
                  c = pick(PAL.awning, r);
                b.box(4, 2.6, 3, 0xd9b784, sx * 14, 0, z2);
                const rf = new THREE.BoxGeometry(4.8, 0.25, 3.8);
                rf.rotateZ(sx * -0.25);
                b.add(rf, c, sx * 13.8, 2.9, z2);
              }
              for (let i = 0; i < 2; i++)
                tree(b, sx * (17 + r() * 8), 0, (r() - 0.5) * 34, r, 'palm');
              b.ico(14 + r() * 8, 0xd9c08e, sx * (40 + r() * 20), -3, (r() - 0.5) * 30, 0.45);
            }
          }
          if ((biome === 'rice' || biome === 'beach') && side > 0) {
            if (r() < 0.82) kite(b, sx * (19 + r() * 8), 12 + r() * 4, (r() - 0.5) * 34, pick(PAL.awning, r));
            for (let i = 0; i < 2; i++) bird(b, sx * (16 + i * 2.2), 10.5 + r() * 2, (r() - 0.5) * 34, 0x303d48);
          }
        }
        return b.build();
      }
      function buildAllVariants(onStep) {
        const list = [];
        for (const bm of BIOMES) for (let v = 0; v < VARIANTS; v++) list.push([bm, v]);
        return list.map(([bm, v]) => () => {
          (W.variants[bm] = W.variants[bm] || [])[v] = buildVariant(
            bm,
            1000 + BIOMES.indexOf(bm) * 50 + v
          );
          onStep && onStep();
        });
      }
      function makeChunkObj() {
        const grp = new THREE.Group();
        const m = new THREE.Mesh(undefined, G.mats.world);
        m.receiveShadow = true;
        m.castShadow = false;
        const w = new THREE.Mesh(undefined, G.mats.win);
        const wa = new THREE.Mesh(undefined, G.mats.water);
        grp.add(m, w, wa);
        grp.userData = { m, w, wa, idx: -1 };
        G.scene.add(grp);
        return grp;
      }
      /* biome sequence: 1200 m segments, never same twice in a row */
      function biomeAt(s) {
        if (GS.dailyRouteActive && GS.dailyRoute && GS.dailyRoute.biome) return GS.dailyRoute.biome;
        const i = Math.max(0, Math.floor(s / W.seqLen));
        while (W.seq.length <= i) {
          const last = W.seq[W.seq.length - 1];
          let b;
          do {
            b = pick(BIOMES);
          } while (b === last);
          W.seq.push(b);
        }
        return W.seq[i];
      }
      function resetWorld(firstBiome) {
        W.seq = [firstBiome || 'city'];
        for (const c of W.chunks) {
          c.visible = false;
          c.userData.idx = -1;
          W.chunkPool.push(c);
        }
        W.chunks = [];
      }
      function updateChunks(S) {
        const first = Math.floor((S - VIEW_BEHIND) / CHUNK),
          last = Math.floor((S + VIEW_AHEAD) / CHUNK);
        for (let i = W.chunks.length - 1; i >= 0; i--) {
          const c = W.chunks[i];
          if (c.userData.idx < first || c.userData.idx > last) {
            c.visible = false;
            W.chunkPool.push(c);
            W.chunks.splice(i, 1);
          }
        }
        for (let idx = first; idx <= last; idx++) {
          if (idx < 0) continue;
          let have = false;
          for (let i = 0; i < W.chunks.length; i++)
            if (W.chunks[i].userData.idx === idx) {
              have = true;
              break;
            }
          if (have) continue;
          const c = W.chunkPool.pop() || makeChunkObj();
          const bm = biomeAt(idx * CHUNK + CHUNK / 2);
          const v = W.variants[bm][hashSeed(idx) % VARIANTS];
          const u = c.userData;
          u.m.geometry = v.main;
          u.w.geometry = v.win || EMPTY_GEO();
          u.wa.geometry = v.water || EMPTY_GEO();
          u.m.visible = !!v.main;
          u.w.visible = !!v.win;
          u.wa.visible = !!v.water;
          u.idx = idx;
          u.biome = bm;
          c.visible = true;
          W.chunks.push(c);
        }
        for (const c of W.chunks) c.position.z = -(c.userData.idx * CHUNK + CHUNK / 2 - S);
      }
      let _empty = null;
      function EMPTY_GEO() {
        return _empty || (_empty = new THREE.BufferGeometry());
      }

      /* ---------- OBJECTS: bus, traffic, halte, gas station, props ---------- */
      const LIVERIES = [
        /* lower, upper, stripe A, stripe B, price */ [0xc8392b, 0xf4f1ea, 0xe0a21a, 0x1d2c3a, 0],
        [0x1f6fb5, 0xeef5fb, 0x33c3d6, 0x0e2a4a, 60000],
        [0x2f8a4a, 0xf3f1e2, 0xf0c030, 0x163a22, 100000],
        [0xe8743b, 0xfff1dc, 0xc8392b, 0x5a2a4a, 150000],
        [0xf4f1ea, 0xf4f1ea, 0xe0503f, 0x3f7fe0, 250000],
        [0x5a2a86, 0xf1e9f7, 0xe0b040, 0x2a1440, 350000],
        [0xf29bc3, 0xfff4fa, 0x6ad0c8, 0xb04a86, 450000],
        [0x1f2733, 0x2d3847, 0x3fb3a6, 0xe0a21a, 600000],
        [0xd42a2a, 0xfbfbf7, 0xa81c1c, 0xfbfbf7, Infinity], // 8: event-only (given free while a live event runs)
      ];
      const EVENT_LIV = 8;
      const HORN_PRICE = [0, 0, 40000, 120000, 200000, 350000];
      function textTex(txt, w, h, bg, fg, size, font) {
        const c = document.createElement('canvas');
        c.width = w;
        c.height = h;
        const x = c.getContext('2d');
        if (bg) {
          x.fillStyle = bg;
          x.fillRect(0, 0, w, h);
        }
        x.fillStyle = fg;
        x.textAlign = 'center';
        x.textBaseline = 'middle';
        x.font = (font || '800 ') + size + "px 'Baloo 2','Baloo Bhaijaan 2',sans-serif";
        const lines = String(txt).split('\n');
        lines.forEach((l, i) => {
          let s = size;
          x.font = (font || '800 ') + s + "px 'Baloo 2','Baloo Bhaijaan 2',sans-serif";
          while (x.measureText(l).width > w * 0.92 && s > 10) {
            s -= 2;
            x.font = (font || '800 ') + s + "px 'Baloo 2','Baloo Bhaijaan 2',sans-serif";
          }
          x.fillText(l, w / 2, h / 2 + (i - (lines.length - 1) / 2) * size * 1.05);
        });
        const t = new THREE.CanvasTexture(c);
        t.colorSpace = THREE.SRGBColorSpace;
        t.anisotropy = 4;
        return t;
      }
      /* merge helper for small vehicles into one colored geometry */
      function mergeParts(list) {
        const gs = list.map(([g, col, x, y, z, rx, ry, rz]) => {
          g = g.index ? g.toNonIndexed() : g;
          g.deleteAttribute('uv');
          if (rx) g.rotateX(rx);
          if (rz) g.rotateZ(rz);
          if (ry) g.rotateY(ry);
          g.translate(x, y, z);
          const n = g.attributes.position.count,
            a = new Float32Array(n * 3),
            c = new THREE.Color(col);
          for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3);
          g.setAttribute('color', new THREE.BufferAttribute(a, 3));
          return g;
        });
        return ADD.mergeGeometries(gs);
      }
      const RB = (w, h, d, r = 0.12) => new ADD.RoundedBoxGeometry(w, h, d, 2, r);
      function wheelParts(xs, zs, r = 0.42, w = 0.3) {
        const out = [];
        for (const x of xs)
          for (const z of zs) {
            out.push([
              new THREE.CylinderGeometry(r, r, w, 12),
              0x1b1d20,
              x,
              r,
              z,
              0,
              0,
              Math.PI / 2,
            ]);
            out.push([
              new THREE.CylinderGeometry(r * 0.55, r * 0.55, w + 0.02, 10),
              0xb8bec4,
              x,
              r,
              z,
              0,
              0,
              Math.PI / 2,
            ]);
          }
        return out;
      }
      const GLASS = 0x1c2a36;
      const VEH_DEF = {
        car: {
          len: 4.2,
          wid: 1.8,
          build: (col) =>
            mergeParts([
              [RB(1.8, 0.75, 4.2, 0.2), col, 0, 0.72, 0],
              [RB(1.6, 0.66, 2.2, 0.18), col, 0, 1.36, 0.25],
              [new THREE.BoxGeometry(1.62, 0.5, 2.0), GLASS, 0, 1.38, 0.25],
              [new THREE.BoxGeometry(1.5, 0.18, 0.05), 0xfff4d6, 0, 0.82, -2.11],
              [new THREE.BoxGeometry(1.5, 0.16, 0.05), 0xd23a2a, 0, 0.88, 2.11],
              ...wheelParts([-0.82, 0.82], [-1.35, 1.35], 0.36, 0.26),
            ]),
        },
        angkot: {
          len: 4.6,
          wid: 1.9,
          build: (col) =>
            mergeParts([
              [RB(1.9, 1.85, 4.6, 0.16), col, 0, 1.25, 0],
              [new THREE.BoxGeometry(1.92, 0.6, 3.2), GLASS, 0, 1.75, 0.45],
              [new THREE.BoxGeometry(1.7, 0.7, 0.05), GLASS, 0, 1.7, -2.31],
              [new THREE.BoxGeometry(1.94, 0.14, 4.5), 0xf4f1ea, 0, 1.2, 0],
              [new THREE.BoxGeometry(1.6, 0.16, 0.05), 0xfff4d6, 0, 0.7, -2.31],
              [new THREE.BoxGeometry(1.94, 0.18, 4.62), 0xf0c030, 0, 0.95, 0],
              ...wheelParts([-0.86, 0.86], [-1.5, 1.5], 0.38, 0.26),
            ]),
        },
        motor: {
          len: 1.9,
          wid: 0.7,
          build: (col) =>
            mergeParts([
              [RB(0.36, 0.5, 1.5, 0.1), col, 0, 0.7, 0],
              [
                new THREE.CylinderGeometry(0.3, 0.3, 0.1, 10),
                0x1b1d20,
                0,
                0.3,
                -0.7,
                0,
                0,
                Math.PI / 2,
              ],
              [
                new THREE.CylinderGeometry(0.3, 0.3, 0.1, 10),
                0x1b1d20,
                0,
                0.3,
                0.7,
                0,
                0,
                Math.PI / 2,
              ],
              [
                RB(0.46, 0.62, 0.32, 0.1),
                pick([0x2f4f7a, 0x7a2f2f, 0x3a6a3a, 0x5a5a5a]),
                0,
                1.35,
                0.15,
              ],
              [
                new THREE.SphereGeometry(0.2, 10, 8),
                pick([0xe0503f, 0xf0c030, 0xffffff, 0x3f7fe0]),
                0,
                1.86,
                0.12,
              ],
              [new THREE.BoxGeometry(0.12, 0.12, 0.05), 0xfff4d6, 0, 0.95, -0.78],
              [new THREE.BoxGeometry(0.5, 0.06, 0.06), 0x333333, 0, 1.15, -0.55],
            ]),
        },
        truck: {
          len: 9,
          wid: 2.5,
          build: (col) =>
            mergeParts([
              [RB(2.4, 2.4, 2.4, 0.14), col, 0, 1.75, -3.2],
              [new THREE.BoxGeometry(2.2, 0.9, 0.05), GLASS, 0, 2.3, -4.41],
              [RB(2.5, 3, 6.2, 0.08), pick([0xe9e4d8, 0xc9a26b, 0x5d7a8a, 0x8a5a3a]), 0, 2.1, 1.2],
              [new THREE.BoxGeometry(2.3, 0.45, 8.6), 0x2a2d31, 0, 0.72, -0.2],
              [new THREE.BoxGeometry(2, 0.16, 0.05), 0xfff4d6, 0, 1.0, -4.41],
              ...wheelParts([-1.08, 1.08], [-3.2, 1.8, 3.2], 0.5, 0.36),
            ]),
        },
      };
      const VEH_COLORS = {
        car: [0xe9e7e2, 0x2a2f36, 0xc0392b, 0x2f6fb5, 0x8c9399, 0xd7a42a, 0x4a7a5a],
        angkot: [0x2a9d8f, 0x3f7fe0, 0xe0a21a, 0x7ac74f, 0xe0503f],
        motor: [0x1d1d1d, 0xc8392b, 0x2f6fb5, 0xf0f0f0],
        truck: [0xe0a21a, 0x2f6fb5, 0xc8392b, 0x3a8a5a],
      };
      let VEH_GEO = {};
      function prepVehicles() {
        for (const k in VEH_DEF) VEH_GEO[k] = VEH_COLORS[k].map((c) => VEH_DEF[k].build(c));
        G.mats.veh = stdMat({
          vertexColors: true,
          roughness: 0.45,
          metalness: 0.25,
          envMapIntensity: 0.8,
        });
        G.mats.blink = basMat({ color: 0xffa21a });
      }
      /* ---------- the player's bus (also used for the rival) ---------- */
      function buildBus(livIdx, isRival) {
        const grp = new THREE.Group(),
          body = new THREE.Group();
        grp.add(body);
        const L = LIVERIES[livIdx];
        const M = {
          lower: stdMat({ color: L[0], roughness: 0.35, metalness: 0.3, envMapIntensity: 1 }),
          upper: stdMat({ color: L[1], roughness: 0.35, metalness: 0.3, envMapIntensity: 1 }),
          sa: stdMat({ color: L[2], roughness: 0.4, metalness: 0.2 }),
          sb: stdMat({ color: L[3], roughness: 0.4, metalness: 0.2 }),
          glass: stdMat({ color: 0x28405a, roughness: 0.05, metalness: 0.5, envMapIntensity: 2 }),
          dark: stdMat({ color: 0x1b1e22, roughness: 0.7 }),
          chrome: stdMat({ color: 0xdfe4ea, roughness: 0.15, metalness: 1, envMapIntensity: 1.2 }),
          head: basMat({ color: 0xfff6dc }),
          tail: basMat({ color: 0x8a1f18 }),
          blink: basMat({ color: 0x6a4a20 }),
        };
        const add = (g, m, x, y, z, parent = body, cast = true) => {
          const o = new THREE.Mesh(g, m);
          o.position.set(x, y, z);
          o.castShadow = cast;
          parent.add(o);
          return o;
        };
        add(RB(2.5, 1.5, 12, 0.22), M.lower, 0, 1.2, 0);
        add(RB(2.48, 1.35, 11.7, 0.2), M.upper, 0, 2.55, 0);
        add(RB(2.3, 0.28, 11, 0.12), M.upper, 0, 3.3, 0.2);
        add(
          RB(1.5, 0.3, 2.2, 0.1),
          (M.dark2 = stdMat({ color: 0xc9ced3, roughness: 0.5, metalness: 0.4 })),
          0,
          3.55,
          1.8
        );
        for (const sx of [-1, 1]) {
          add(new THREE.BoxGeometry(0.03, 0.16, 11.6), M.sa, sx * 1.25, 1.62, 0, body, false);
          add(new THREE.BoxGeometry(0.03, 0.08, 11.6), M.sb, sx * 1.25, 1.42, 0, body, false);
          const swoosh = new THREE.BoxGeometry(0.03, 0.5, 3.2);
          swoosh.rotateX(-0.35);
          add(swoosh, M.sa, sx * 1.252, 1.1, 3.2, body, false);
          add(
            new THREE.BoxGeometry(0.03, 1.02, sx > 0 ? 8.9 : 10.6),
            M.glass,
            sx * 1.245,
            2.55,
            sx > 0 ? 0.75 : -0.1,
            body,
            false
          );
          for (let z = -4.6; z <= 5.4; z += 1.55)
            add(new THREE.BoxGeometry(0.045, 1.04, 0.12), M.upper, sx * 1.25, 2.55, z, body, false);
          add(new THREE.BoxGeometry(0.6, 0.06, 0.06), M.dark, sx * 1.55, 2.9, -5.65);
          add(new THREE.BoxGeometry(0.08, 0.45, 0.2), M.dark, sx * 1.83, 2.65, -5.65);
        }
        add(
          new THREE.BoxGeometry(2.3, 1.45, 0.05),
          (M.glassF = stdMat({
            color: 0x3a5a72,
            roughness: 0.04,
            metalness: 0.35,
            envMapIntensity: 2.2,
          })),
          0,
          2.28,
          -5.995,
          body,
          false
        );
        add(new THREE.BoxGeometry(0.06, 1.45, 0.06), M.dark, 0, 2.28, -6.03, body, false);
        const refl = add(
          new THREE.PlaneGeometry(0.35, 1.9),
          basMat({ color: 0xffffff, transparent: true, opacity: 0.1, depthWrite: false }),
          -0.5,
          2.3,
          -6.03,
          body,
          false
        );
        refl.rotation.set(0, Math.PI, 0.55);
        const dash = add(new THREE.BoxGeometry(2.1, 0.25, 0.5), M.dark, 0, 1.65, -5.6, body, false);
        const drv = add(new THREE.SphereGeometry(0.2, 10, 8), M.dark, -0.6, 2.3, -5.3, body, false);
        add(
          new THREE.BoxGeometry(2.14, 1.0, 0.05),
          (M.glassR = stdMat({
            color: 0x2c4458,
            roughness: 0.06,
            metalness: 0.55,
            envMapIntensity: 1.6,
          })),
          0,
          2.58,
          5.99,
          body,
          false
        );
        add(new THREE.BoxGeometry(2.14, 0.07, 0.06), M.chrome, 0, 3.1, 6.0, body, false);
        const rs = add(
          new THREE.PlaneGeometry(1.9, 0.42),
          basMat({
            map: textTex(
              isRival ? 'RIVAL' : 'TELOLET',
              512,
              112,
              null,
              isRival ? '#ffffff' : '#ffffff',
              84
            ),
            transparent: true,
          }),
          0,
          1.78,
          6.035,
          body,
          false
        );
        add(new THREE.BoxGeometry(2.3, 0.5, 0.04), M.sa, 0, 1.78, 6.01, body, false);
        add(
          new THREE.BoxGeometry(0.62, 0.2, 0.03),
          basMat({ map: textTex('B 7070 TL', 256, 80, '#15181c', '#f4f4f4', 52) }),
          0,
          0.9,
          6.085,
          body,
          false
        );
        add(new THREE.BoxGeometry(2.3, 0.08, 0.1), M.chrome, 0, 1.12, 6.06, body, false);
        for (const sx of [-1, 1])
          add(
            new THREE.BoxGeometry(0.22, 0.06, 0.04),
            M.chrome,
            sx * 0.98,
            2.08,
            6.02,
            body,
            false
          );
        add(new THREE.BoxGeometry(2.3, 0.42, 0.12), M.dark, 0, 0.62, -6.02);
        add(new THREE.BoxGeometry(2.3, 0.42, 0.12), M.dark, 0, 0.62, 6.02);
        add(new THREE.BoxGeometry(1.2, 0.32, 0.05), M.chrome, 0, 1.1, -6.03, body, false);
        for (const sx of [-1, 1]) {
          add(new THREE.BoxGeometry(0.42, 0.2, 0.05), M.head, sx * 0.88, 1.15, -6.04, body, false);
          add(new THREE.BoxGeometry(0.2, 0.95, 0.06), M.tail, sx * 1.1, 1.05, 6.03, body, false);
        }
        const blinkers = [-1, 1].map((sx) =>
          add(
            new THREE.BoxGeometry(0.2, 0.12, 0.06),
            (M.blink = M.blink),
            sx * 1.12,
            0.98,
            -6.04,
            body,
            false
          )
        );
        const bMat = [basMat({ color: 0x6a4a20 }), basMat({ color: 0x6a4a20 })];
        blinkers[0].material = bMat[0];
        blinkers[1].material = bMat[1];
        for (const sx of [-1, 1])
          add(
            new THREE.BoxGeometry(0.2, 0.22, 0.06),
            bMat[sx < 0 ? 0 : 1],
            sx * 1.1,
            1.66,
            6.03,
            body,
            false
          );
        const signTex = textTex(
          isRival ? 'RIVAL EXPRESS' : 'TELOLET',
          512,
          96,
          '#101418',
          isRival ? '#ff8a8a' : '#ffc23a',
          64
        );
        add(
          new THREE.PlaneGeometry(1.9, 0.34),
          basMat({ map: signTex }),
          0,
          3.12,
          -6.04,
          body,
          false
        ).rotation.y = Math.PI;
        /* roof horns (the telolet trumpets) */
        const horns = [];
        for (let i = 0; i < 3; i++) {
          const h = new THREE.Mesh(
            new THREE.ConeGeometry(0.12 + i * 0.02, 0.7 + i * 0.12, 10, 1, true),
            M.chrome
          );
          h.rotation.x = -Math.PI / 2;
          h.position.set(-0.5 + i * 0.5, 3.6, -4.4 - i * 0.1);
          h.castShadow = true;
          body.add(h);
          horns.push(h);
        }
        /* door (right side, front), slides back when open */
        const door = add(
          new THREE.BoxGeometry(0.05, 2.3, 1.1),
          M.glass,
          1.265,
          1.7,
          -4.6,
          body,
          false
        );
        add(new THREE.BoxGeometry(0.06, 2.35, 0.06), M.chrome, 1.27, 1.7, -5.15, body, false);
        /* wheels */
        const wheels = [];
        const wg = new THREE.CylinderGeometry(0.55, 0.55, 0.4, 16);
        wg.rotateZ(Math.PI / 2);
        const hg = new THREE.CylinderGeometry(0.3, 0.3, 0.42, 10);
        hg.rotateZ(Math.PI / 2);
        for (const z of [-3.9, 3.3])
          for (const sx of [-1, 1]) {
            const w = new THREE.Group();
            w.position.set(sx * 1.1, 0.55, z);
            const t = new THREE.Mesh(wg, M.dark);
            t.castShadow = true;
            w.add(t);
            w.add(new THREE.Mesh(hg, M.chrome));
            grp.add(w);
            wheels.push(w);
          }
        const shadow = new THREE.Mesh(
          new THREE.PlaneGeometry(3.4, 13.2),
          basMat({
            map: blobTex(),
            transparent: true,
            depthWrite: false,
            opacity: 0.55,
            polygonOffset: true,
            polygonOffsetFactor: -2,
            polygonOffsetUnits: -4,
          })
        );
        shadow.rotation.x = -Math.PI / 2;
        shadow.position.y = 0.04;
        grp.add(shadow);
        grp.userData = { body, M, wheels, door, blinkers, horns, len: 12, wid: 2.5 };
        return grp;
      }
      function setLivery(bus, i) {
        const L = LIVERIES[i],
          M = bus.userData.M;
        M.lower.color.setHex(L[0]);
        M.upper.color.setHex(L[1]);
        M.sa.color.setHex(L[2]);
        M.sb.color.setHex(L[3]);
      }
      let _blob = null;
      function blobTex() {
        if (_blob) return _blob;
        const c = document.createElement('canvas');
        c.width = c.height = 64;
        const x = c.getContext('2d');
        const g = x.createRadialGradient(32, 32, 4, 32, 32, 32);
        g.addColorStop(0, 'rgba(0,0,0,.8)');
        g.addColorStop(1, 'rgba(0,0,0,0)');
        x.fillStyle = g;
        x.fillRect(0, 0, 64, 64);
        _blob = new THREE.CanvasTexture(c);
        return _blob;
      }
      /* ---------- halte (bus stop) ---------- */
      const STOP_COLORS = [0xe0503f, 0x3f7fe0, 0xf0c030, 0x3fbf6a];
      const STOP_CSS = ['#e0503f', '#3f7fe0', '#f0c030', '#3fbf6a'];
      function buildHalte() {
        const g = new THREE.Group();
        const geo = mergeParts([
          [new THREE.BoxGeometry(2.4, 0.3, 9), 0xc9c4b8, 0, 0.15, 0],
          [new THREE.BoxGeometry(0.12, 2.8, 0.12), 0x55606a, -0.9, 1.7, -4],
          [new THREE.BoxGeometry(0.12, 2.8, 0.12), 0x55606a, -0.9, 1.7, 4],
          [new THREE.BoxGeometry(0.12, 2.8, 0.12), 0x55606a, 0.9, 1.7, -4],
          [new THREE.BoxGeometry(0.12, 2.8, 0.12), 0x55606a, 0.9, 1.7, 4],
          [new THREE.BoxGeometry(2.6, 0.16, 9.2), 0xe9e7e2, 0, 3.15, 0, 0, 0, -0.08],
          [new THREE.BoxGeometry(0.6, 0.12, 5), 0x8a6a48, 0.5, 0.75, 0],
          [new THREE.BoxGeometry(0.1, 0.45, 5), 0x8a6a48, 0.82, 1.02, 0],
          [new THREE.BoxGeometry(0.06, 2.2, 7.6), 0x9fc6d8, 1.05, 1.4, 0],
          [new THREE.BoxGeometry(0.1, 3.6, 0.1), 0x55606a, -1.2, 1.8, -4.6],
        ]);
        const m = new THREE.Mesh(geo, G.mats.veh);
        m.castShadow = true;
        m.receiveShadow = true;
        g.add(m);
        const signMat = basMat({ color: 0xffffff });
        const sign = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.08, 20), signMat);
        sign.rotation.z = Math.PI / 2;
        sign.rotation.y = Math.PI / 2;
        sign.position.set(-1.2, 3.7, -4.6);
        g.add(sign);
        const stripe = new THREE.Mesh(new THREE.BoxGeometry(2.62, 0.12, 9.22), signMat);
        stripe.position.set(0, 3.03, 0);
        stripe.rotation.z = -0.08;
        g.add(stripe);
        const decalMat = basMat({
          map: stopDecalTex(),
          transparent: true,
          opacity: 0.9,
          depthWrite: false,
          polygonOffset: true,
          polygonOffsetFactor: -2,
          polygonOffsetUnits: -4,
          color: 0xffffff,
        });
        const decal = new THREE.Mesh(new THREE.PlaneGeometry(3.3, 14), decalMat);
        decal.rotation.x = -Math.PI / 2;
        decal.position.set(-9.2 + LANES[2], 0.05, 0);
        g.add(decal);
        g.userData = { signMat, decal, decalMat };
        g.visible = false;
        G.scene.add(g);
        return g;
      }
      let _stopDecal = null;
      function stopDecalTex() {
        if (_stopDecal) return _stopDecal;
        const c = document.createElement('canvas');
        c.width = 128;
        c.height = 512;
        const x = c.getContext('2d');
        x.fillStyle = 'rgba(70,200,110,.42)';
        x.fillRect(0, 0, 128, 512);
        x.strokeStyle = 'rgba(255,255,255,.95)';
        x.lineWidth = 8;
        x.strokeRect(6, 6, 116, 500);
        x.fillStyle = 'rgba(255,255,255,.9)';
        x.fillRect(4, 250, 120, 12);
        for (let i = 0; i < 6; i++) {
          x.fillRect(12, 30 + i * 36, 104, 6);
        }
        const t = new THREE.CanvasTexture(c);
        t.colorSpace = THREE.SRGBColorSpace;
        _stopDecal = t;
        return t;
      }
      /* ---------- gas station ---------- */
      function buildGas() {
        const g = new THREE.Group();
        const geo = mergeParts([
          [new THREE.BoxGeometry(7, 0.45, 12), 0xf4f1ea, 0, 5.2, 0],
          [new THREE.BoxGeometry(7.05, 0.5, 12.05), 0xc8392b, 0, 4.8, 0],
          [new THREE.BoxGeometry(0.3, 4.6, 0.3), 0xf4f1ea, -2.5, 2.3, -4],
          [new THREE.BoxGeometry(0.3, 4.6, 0.3), 0xf4f1ea, -2.5, 2.3, 4],
          [new THREE.BoxGeometry(0.3, 4.6, 0.3), 0xf4f1ea, 2.5, 2.3, -4],
          [new THREE.BoxGeometry(0.3, 4.6, 0.3), 0xf4f1ea, 2.5, 2.3, 4],
          [new THREE.BoxGeometry(6, 0.2, 11), 0xa9aaa4, 0, 0.1, 0],
          [RB(0.7, 1.6, 1, 0.08), 0xc8392b, 1.2, 1, -2.5],
          [RB(0.7, 1.6, 1, 0.08), 0xc8392b, 1.2, 1, 2.5],
          [new THREE.BoxGeometry(0.3, 7, 0.3), 0x55606a, 4.2, 3.5, -7],
        ]);
        const m = new THREE.Mesh(geo, G.mats.veh);
        m.castShadow = true;
        m.receiveShadow = true;
        g.add(m);
        const signMat = basMat({ map: textTex('GAS', 256, 256, '#c8392b', '#ffffff', 90) });
        const sign = new THREE.Mesh(new THREE.BoxGeometry(0.3, 2, 2), signMat);
        sign.position.set(4.2, 7.6, -7);
        g.add(sign);
        const decal = new THREE.Mesh(
          new THREE.PlaneGeometry(3.3, 14),
          basMat({
            map: stopDecalTex(),
            transparent: true,
            opacity: 0.9,
            depthWrite: false,
            polygonOffset: true,
            polygonOffsetFactor: -2,
            polygonOffsetUnits: -4,
            color: 0xffb070,
          })
        );
        decal.rotation.x = -Math.PI / 2;
        decal.position.set(-8 + LANES[2], 0.05, 0);
        g.add(decal);
        g.userData = { signMat };
        g.visible = false;
        G.scene.add(g);
        return g;
      }
      /* ---------- crowd banner, welcome gantry, cones, potholes ---------- */
      function buildBanner() {
        const g = new THREE.Group();
        const t = textTex('OM TELOLET OM!', 512, 128, '#fff6d8', '#c8392b', 78);
        const bm = basMat({ map: t });
        const b = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 1.1), bm);
        b.position.y = 2.5;
        b.rotation.y = Math.PI / 2;
        g.add(b);
        const b2 = new THREE.Mesh(b.geometry, bm);
        b2.position.set(-0.01, 2.5, 0);
        b2.rotation.y = -Math.PI / 2;
        g.add(b2);
        const pg = new THREE.CylinderGeometry(0.05, 0.05, 3.1, 5);
        for (const z of [-2.2, 2.2]) {
          const p = new THREE.Mesh(pg, G.mats.veh);
          p.position.set(0, 1.55, z);
          g.add(p);
        }
        g.visible = false;
        G.scene.add(g);
        return g;
      }
      function buildGantry() {
        const g = new THREE.Group();
        const geo = mergeParts([
          [new THREE.BoxGeometry(0.3, 7, 0.3), 0x8a939a, 8.4, 3.5, 0],
          [new THREE.BoxGeometry(6.6, 0.2, 0.2), 0x8a939a, 5.3, 6.6, 0],
        ]);
        g.add(new THREE.Mesh(geo, G.mats.veh));
        const mat = basMat({ color: 0xffffff });
        const s = new THREE.Mesh(new THREE.BoxGeometry(5.4, 1.6, 0.1), mat);
        s.position.set(4.9, 7.4, 0);
        g.add(s);
        g.userData = { mat, s };
        g.visible = false;
        G.scene.add(g);
        return g;
      }
      const GANTRY_TEX =
        new Map(); /* one texture per biome name: never build a canvas while driving */
      function gantryTex(txt) {
        let t = GANTRY_TEX.get(txt);
        if (!t) {
          t = textTex(txt, 640, 190, '#1e6b3e', '#ffffff', 64);
          GANTRY_TEX.set(txt, t);
        }
        return t;
      }
      function setGantryText(g, txt) {
        const m = g.userData.mat,
          t = gantryTex(txt);
        if (m.map !== t) {
          m.map = t;
          m.needsUpdate = true;
        }
      }
      let CONE_GEO = null,
        HOLE_GEO = null;
      function prepProps() {
        CONE_GEO = mergeParts([
          [new THREE.ConeGeometry(0.28, 0.8, 10), 0xff6a1a, 0, 0.45, 0],
          [new THREE.CylinderGeometry(0.19, 0.23, 0.12, 10), 0xffffff, 0, 0.45, 0],
          [new THREE.BoxGeometry(0.6, 0.06, 0.6), 0x222222, 0, 0.03, 0],
        ]);
        const h = new THREE.CircleGeometry(0.9, 14);
        h.rotateX(-Math.PI / 2);
        h.scale(1, 1, 0.7);
        HOLE_GEO = h;
        G.mats.hole = basMat({
          color: 0x2a2724,
          transparent: true,
          opacity: 0.85,
          polygonOffset: true,
          polygonOffsetFactor: -3,
          polygonOffsetUnits: -6,
          depthWrite: false,
        });
      }

      /* ---------- CHARACTERS (Hero Motion Kit: Xbot rig + approved clips) ---------- */
      const CH = { src: null, clips: {}, pool: [], active: [] };
      const b64gz = async (b64) => {
        const bin = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
        if (typeof DecompressionStream !== 'undefined')
          return new Response(
            new Blob([bin]).stream().pipeThrough(new DecompressionStream('gzip'))
          );
        throw new Error('no DecompressionStream');
      };
      async function loadHero() {
        const glb = await (await b64gz(window.HERO_GZ_B64)).arrayBuffer();
        const clipsJ = JSON.parse(await (await b64gz(window.CLIPS_GZ_B64)).text());
        const gl = await new Promise((res, rej) =>
          new ADD.GLTFLoader().setMeshoptDecoder(ADD.MeshoptDecoder).parse(glb, '', res, rej)
        );
        CH.src = gl.scene;
        try {
          const MS = ADD.MeshoptSimplifier;
          await MS.ready;
          gl.scene.traverse((o) => {
            if (!o.isMesh || !o.geometry.index) return;
            const g = o.geometry,
              pa = g.attributes.position,
              n = pa.count,
              pos = new Float32Array(n * 3);
            for (let i = 0; i < n; i++) {
              pos[i * 3] = pa.getX(i);
              pos[i * 3 + 1] = pa.getY(i);
              pos[i * 3 + 2] = pa.getZ(i);
            }
            const idx = new Uint32Array(g.index.array);
            const [ni] = MS.simplify(
              idx,
              pos,
              3,
              Math.floor((idx.length * 0.34) / 3) * 3,
              0.02,
              []
            );
            if (ni && ni.length > 300) {
              g.setIndex(new THREE.BufferAttribute(new Uint32Array(ni), 1));
              CH.tris = (CH.tris || 0) + ni.length / 3;
            }
          });
        } catch (e) {
          blog('simplify skip ' + e.message);
        }
        for (const a of gl.animations) CH.clips[a.name] = a;
        for (const j of clipsJ) {
          const c = THREE.AnimationClip.parse(j);
          CH.clips[c.name] = c;
        }
      }
      const SKIN = [0xf3d0b0, 0xe2b48c, 0xc8915f, 0xa0693f, 0x7a4b2c];
      const HAIRC = [0x1c1410, 0x2e1f16, 0x4a2e1c, 0x6b4526, 0x151515, 0x8a5a2e];
      const PANTS = [0x2c3e5c, 0x1f2a36, 0x5a4a3a, 0x3a3a3a, 0x7a6a50, 0x2f4a3a, 0x8a2f3a];
      const SHOE = [0xf2f2f2, 0x1d1d1d, 0xc8392b, 0x3f7fe0, 0x7a5a3a];
      const HIJAB = [0xe8d9c4, 0x3a4a6a, 0x8a3a5a, 0x2f6a5a, 0xd9a0b0, 0x1d1d1d];
      const LOOK_R = rng(4242);
      function randomLook(i) {
        const r = rng(9000 + i * 77);
        const hij = r() < 0.22;
        return {
          skin: pick(SKIN, r),
          hair: pick(HAIRC, r),
          pants: pick(PANTS, r),
          shoe: pick(SHOE, r),
          top: pick(['tee', 'tee', 'long', 'hoodie', 'polo'], r),
          bottom: pick(['long', 'long', 'shorts', hij ? 'skirt' : 'long'], r),
          hairStyle: hij ? 'hijab' : pick(['short', 'spiky', 'bob', 'bun', 'short', 'side'], r),
          hijabC: pick(HIJAB, r),
          hat: hij ? 'none' : pick(['none', 'none', 'cap', 'beanie'], r),
          hatC: pick([0xe0503f, 0x3f7fe0, 0xf0c030, 0x1d1d1d, 0xffffff], r),
          bag: r() < 0.35,
          bagC: pick([0x3a4a5a, 0x8a4a2a, 0xe0a21a, 0x2f6a5a], r),
          glasses: r() < 0.2,
          brow: r() < 0.5 ? 1 : 0,
        };
      }
      /* R15 body + layered clothing, rigid-skinned onto the Hero Motion Kit skeleton as ONE SkinnedMesh (2 material groups: base, top garment) */
      const _V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
      function buildR15(root, look) {
        let sm = null;
        root.traverse((o) => {
          if (
            o.isSkinnedMesh &&
            (!sm || o.geometry.attributes.position.count > sm.geometry.attributes.position.count)
          )
            sm = o;
        });
        const sk = sm.skeleton,
          bi = {};
        sk.bones.forEach((b, i) => (bi[b.name] = i));
        const J = (n) => {
          const i = bi['mixamorig' + n];
          return _V().setFromMatrixPosition(new THREE.Matrix4().copy(sk.boneInverses[i]).invert());
        };
        const P = {
          hips: J('Hips'),
          sp1: J('Spine1'),
          sp2: J('Spine2'),
          neck: J('Neck'),
          head: J('Head'),
          top: J('HeadTop_End'),
        };
        for (const sd of ['Left', 'Right']) {
          P[sd + 'arm'] = J(sd + 'Arm');
          P[sd + 'fore'] = J(sd + 'ForeArm');
          P[sd + 'hand'] = J(sd + 'Hand');
          P[sd + 'mid'] = J(sd + 'HandMiddle1');
          P[sd + 'up'] = J(sd + 'UpLeg');
          P[sd + 'leg'] = J(sd + 'Leg');
          P[sd + 'foot'] = J(sd + 'Foot');
          P[sd + 'toe'] = J(sd + 'Toe_End');
        }
        const H = P.top.y - Math.min(P.Leftfoot.y, P.Rightfoot.y) + 0.1,
          k = H / 1.75; /* body scale */

        const parts = [],
          col = new THREE.Color(),
          Y = new THREE.Vector3(0, 1, 0),
          FWD = new THREE.Vector3(0, 0, 1);
        const push = (g, color, bone, group = 0, eye) => {
          g = g.index ? g.toNonIndexed() : g;
          g.deleteAttribute('uv');
          const n = g.attributes.position.count;
          const c = new Float32Array(n * 3),
            si = new Uint16Array(n * 4),
            sw = new Float32Array(n * 4),
            ey = new Float32Array(n * 4);
          col.set(color);
          const b = bi['mixamorig' + bone];
          for (let i = 0; i < n; i++) {
            c[i * 3] = col.r;
            c[i * 3 + 1] = col.g;
            c[i * 3 + 2] = col.b;
            si[i * 4] = b;
            sw[i * 4] = 1;
            if (eye) {
              ey[i * 4] = eye.x;
              ey[i * 4 + 1] = eye.y;
              ey[i * 4 + 2] = eye.z;
              ey[i * 4 + 3] = 1;
            }
          }
          g.setAttribute('color', new THREE.BufferAttribute(c, 3));
          g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4));
          g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4));
          g.setAttribute('aEye', new THREE.BufferAttribute(ey, 4));
          g.userData.group = group;
          parts.push(g);
          return g;
        };
        /* box along segment a->b (local Y = segment), thickness w (side) & d (front-back) */
        const seg = (a, b, w, d, color, bone, o = {}) => {
          const dir = _V().subVectors(b, a);
          const len = dir.length() * (o.lenMul || 1) + (o.ext || 0);
          dir.normalize();
          let z = FWD.clone().sub(dir.clone().multiplyScalar(FWD.dot(dir)));
          if (z.lengthSq() < 1e-4) z = Y.clone();
          z.normalize();
          const x = _V().crossVectors(dir, z).normalize();
          const g =
            o.round === 0
              ? new THREE.BoxGeometry(w, len, d)
              : new ADD.RoundedBoxGeometry(w, len, d, 1, Math.min(w, d, len) * (o.round || 0.22));
          const m = new THREE.Matrix4().makeBasis(x, dir, z);
          const c = _V()
            .copy(a)
            .addScaledVector(dir, (o.start || 0) + len / 2 - (o.back || 0));
          if (o.off) c.add(o.off);
          m.setPosition(c);
          g.applyMatrix4(m);
          return push(g, color, bone, o.group || 0);
        };
        const box = (w, h, d, x, y, z, color, bone, o = {}) => {
          const g =
            o.round === 0
              ? new THREE.BoxGeometry(w, h, d)
              : new ADD.RoundedBoxGeometry(
                  w,
                  h,
                  d,
                  o.seg || 1,
                  Math.min(w, h, d) * (o.round || 0.25)
                );
          if (o.rx) g.rotateX(o.rx);
          if (o.rz) g.rotateZ(o.rz);
          g.translate(x, y, z);
          return push(g, color, bone, o.group || 0, o.eye);
        };
        const L1 = 0.014 * k,
          L2 = 0.03 * k,
          sk0 = look.skin,
          armUp = _V(0, 0.045 * k, 0);
        const isTop = look.top,
          longSleeve = isTop === 'long' || isTop === 'hoodie';
        /* ---- base body (skin) ---- */
        const tw = 0.36 * k,
          td = 0.21 * k;
        box(
          tw * 0.92,
          P.sp1.y - P.hips.y + 0.1 * k,
          td * 0.95,
          P.hips.x,
          (P.hips.y - 0.1 * k + P.sp1.y) / 2,
          P.hips.z,
          sk0,
          'Hips'
        );
        box(
          tw,
          P.neck.y - P.sp1.y - 0.02 * k,
          td,
          P.sp1.x,
          (P.sp1.y + P.neck.y - 0.02 * k) / 2,
          P.sp1.z,
          sk0,
          'Spine1',
          { seg: 2 }
        );
        seg(P.neck, P.head, 0.12 * k, 0.12 * k, sk0, 'Neck', {
          ext: 0.03 * k,
          back: 0.015 * k,
          round: 0.45,
        });
        const hh = (P.top.y - P.head.y) * 1.0,
          hc = _V(P.head.x, P.head.y + hh * 0.52, P.head.z + 0.005);
        box(0.25 * k, hh * 1.02, 0.25 * k, hc.x, hc.y, hc.z, sk0, 'Head', { seg: 2, round: 0.32 });
        for (const sd of ['Left', 'Right']) {
          seg(P[sd + 'arm'], P[sd + 'fore'], 0.11 * k, 0.115 * k, sk0, sd + 'Arm', { off: armUp });
          seg(P[sd + 'fore'], P[sd + 'hand'], 0.1 * k, 0.1 * k, sk0, sd + 'ForeArm', {
            off: armUp,
          });
          seg(P[sd + 'hand'], P[sd + 'mid'], 0.05 * k, 0.095 * k, sk0, sd + 'Hand', {
            ext: 0.06 * k,
            off: armUp,
            round: 0.35,
          });
          seg(P[sd + 'up'], P[sd + 'leg'], 0.15 * k, 0.16 * k, sk0, sd + 'UpLeg');
          seg(P[sd + 'leg'], P[sd + 'foot'], 0.125 * k, 0.13 * k, sk0, sd + 'Leg');
          const f = P[sd + 'foot'],
            t = P[sd + 'toe'],
            fy = Math.min(P.Leftfoot.y, P.Rightfoot.y) - 0.075 * k;
          const fl = t.z - f.z + 0.09 * k;
          box(
            0.11 * k,
            0.085 * k,
            fl,
            f.x,
            fy + 0.0425 * k + 0.004,
            f.z - 0.07 * k + fl / 2,
            sk0,
            sd + 'Foot'
          );
          /* shoes (layer 1) + sole */
          box(
            0.11 * k + L1 * 2,
            0.085 * k + L1,
            fl + L1 * 2,
            f.x,
            fy + 0.0425 * k + 0.004 + L1 * 0.5,
            f.z - 0.07 * k + fl / 2,
            look.shoe,
            sd + 'Foot'
          );
          box(
            0.11 * k + L1 * 2.4,
            0.025 * k,
            fl + L1 * 2.6,
            f.x,
            fy + 0.0125 * k + 0.002,
            f.z - 0.07 * k + fl / 2,
            0xf4f4f0,
            sd + 'Foot',
            { round: 0 }
          );
          /* pants / shorts (layer 1) */
          if (look.bottom !== 'skirt') {
            seg(
              P[sd + 'up'],
              P[sd + 'leg'],
              0.15 * k + L1 * 2,
              0.16 * k + L1 * 2,
              look.pants,
              sd + 'UpLeg',
              { back: 0.03 * k, ext: 0.03 * k, lenMul: look.bottom === 'shorts' ? 0.72 : 1 }
            );
            if (look.bottom === 'long')
              seg(
                P[sd + 'leg'],
                P[sd + 'foot'],
                0.125 * k + L1 * 2,
                0.13 * k + L1 * 2,
                look.pants,
                sd + 'Leg',
                { back: 0.02 * k, lenMul: 0.93 }
              );
          }
          /* sleeves (layer 1, garment group = shirt colour) */
          if (isTop !== 'tank')
            seg(
              P[sd + 'arm'],
              P[sd + 'fore'],
              0.11 * k + L1 * 2,
              0.115 * k + L1 * 2,
              0xffffff,
              sd + 'Arm',
              { off: armUp, back: 0.03 * k, ext: 0.03 * k, lenMul: longSleeve ? 1 : 0.55, group: 1 }
            );
          if (longSleeve)
            seg(
              P[sd + 'fore'],
              P[sd + 'hand'],
              0.1 * k + L1 * 2,
              0.1 * k + L1 * 2,
              0xffffff,
              sd + 'ForeArm',
              { off: armUp, back: 0.01 * k, lenMul: 0.92, group: 1 }
            );
        }
        /* torso garment (layer 1, group 1) */
        box(
          tw + L1 * 2,
          P.neck.y - P.sp1.y - 0.02 * k + L1,
          td + L1 * 2,
          P.sp1.x,
          (P.sp1.y + P.neck.y - 0.02 * k) / 2 - L1 * 0.3,
          P.sp1.z,
          0xffffff,
          'Spine1',
          { seg: 2, group: 1 }
        );
        box(
          tw * 0.92 + L1 * 2,
          (P.sp1.y - P.hips.y) * 0.9,
          td * 0.95 + L1 * 2,
          P.hips.x,
          P.sp1.y - (P.sp1.y - P.hips.y) * 0.45,
          P.hips.z,
          0xffffff,
          'Hips',
          { group: 1 }
        );
        if (look.bottom !== 'skirt')
          box(
            tw * 0.92 + L1 * 2.2,
            0.13 * k,
            td * 0.95 + L1 * 2.2,
            P.hips.x,
            P.hips.y - 0.045 * k,
            P.hips.z,
            look.pants,
            'Hips'
          );
        else {
          const g = new THREE.CylinderGeometry(0.19 * k, 0.27 * k, 0.42 * k, 10);
          g.translate(P.hips.x, P.hips.y - 0.2 * k, P.hips.z);
          push(g, look.pants, 'Hips');
        }
        if (isTop === 'polo') {
          box(
            0.2 * k,
            0.05 * k,
            0.05 * k,
            P.neck.x,
            P.neck.y - 0.03 * k,
            P.neck.z + td / 2 + L1,
            0xffffff,
            'Spine1',
            { group: 1, round: 0.4 }
          );
        }
        if (isTop === 'hoodie') {
          box(
            tw * 0.8,
            0.16 * k,
            0.12 * k,
            P.neck.x,
            P.neck.y - 0.02 * k,
            P.neck.z - td / 2 - L2,
            0xffffff,
            'Spine1',
            { group: 1, round: 0.45 }
          );
          box(
            tw * 0.55,
            0.1 * k,
            0.02 * k,
            P.hips.x,
            P.sp1.y - 0.02 * k,
            P.hips.z + td / 2 + L2,
            0x000000,
            'Hips',
            { round: 0.3 }
          );
        }
        /* face (on head front, +Z) */
        const fz = hc.z + 0.125 * k + 0.004,
          ey = hc.y + hh * 0.06;
        for (const sx of [-1, 1]) {
          const ec = _V(hc.x + sx * 0.055 * k, ey, fz);
          box(0.05 * k, 0.05 * k, 0.012, ec.x, ec.y, ec.z, 0xffffff, 'Head', {
            round: 0.45,
            eye: ec,
          });
          box(
            0.026 * k,
            0.034 * k,
            0.012,
            ec.x + sx * 0.004,
            ec.y - 0.003,
            ec.z + 0.004,
            0x1d1a18,
            'Head',
            { round: 0.45, eye: ec }
          );
          if (look.brow)
            box(0.055 * k, 0.012 * k, 0.01, ec.x, ec.y + 0.045 * k, fz + 0.002, look.hair, 'Head', {
              round: 0,
              rz: sx * -0.12,
            });
          if (look.glasses)
            box(0.075 * k, 0.06 * k, 0.008, ec.x, ec.y, fz + 0.01, 0x1d1d1d, 'Head', {
              round: 0.2,
            });
        }
        box(0.07 * k, 0.016 * k, 0.01, hc.x, hc.y - hh * 0.22, fz, 0x8a3a30, 'Head', {
          round: 0.45,
        });
        box(
          0.03 * k,
          0.04 * k,
          0.02,
          hc.x,
          hc.y - hh * 0.07,
          fz + 0.008,
          new THREE.Color(sk0).multiplyScalar(0.9).getHex(),
          'Head',
          { round: 0.45 }
        );
        /* hair / hijab / hat (layer 2) */
        const hw = 0.25 * k,
          top = hc.y + hh * 0.51;
        if (look.hairStyle === 'hijab') {
          box(
            hw + L2 * 2.6,
            hh * 1.06 + L2,
            hw + L2 * 2.2,
            hc.x,
            hc.y + L2 * 0.4,
            hc.z - L2 * 0.8,
            look.hijabC,
            'Head',
            { seg: 2, round: 0.35 }
          );
          box(
            hw * 0.8,
            0.02,
            0.02,
            hc.x,
            hc.y + hh * 0.1,
            hc.z + hw / 2 + L2 * 0.6,
            look.hijabC,
            'Head',
            { round: 0 }
          );
          const g = new THREE.CylinderGeometry(0.13 * k, 0.24 * k, 0.2 * k, 10);
          g.translate(P.neck.x, P.neck.y - 0.04 * k, P.neck.z);
          push(g, look.hijabC, 'Spine2');
        } else {
          box(
            hw + L2 * 2,
            hh * 0.34,
            hw + L2 * 2,
            hc.x,
            top - hh * 0.15 + L2,
            hc.z - L2 * 0.3,
            look.hair,
            'Head',
            { round: 0.4 }
          );
          box(
            hw + L2 * 2,
            hh * 0.75,
            0.07 * k,
            hc.x,
            hc.y + hh * 0.05,
            hc.z - hw / 2 - L2 * 0.6,
            look.hair,
            'Head',
            { round: 0.4 }
          );
          if (look.hairStyle === 'spiky')
            for (let i = 0; i < 5; i++) {
              const g = new THREE.ConeGeometry(0.04 * k, 0.11 * k, 5);
              g.rotateZ((i - 2) * 0.35);
              g.translate(hc.x + (i - 2) * 0.05 * k, top + 0.04 * k, hc.z);
              push(g, look.hair, 'Head');
            }
          if (look.hairStyle === 'bob')
            for (const sx of [-1, 1])
              box(
                0.05 * k,
                hh * 0.8,
                hw * 0.9,
                hc.x + sx * (hw / 2 + L2),
                hc.y - hh * 0.05,
                hc.z - L2,
                look.hair,
                'Head',
                { round: 0.4 }
              );
          if (look.hairStyle === 'bun') {
            const g = new THREE.SphereGeometry(0.07 * k, 10, 8);
            g.translate(hc.x, top + 0.02 * k, hc.z - 0.1 * k);
            push(g, look.hair, 'Head');
          }
          if (look.hairStyle === 'side')
            box(
              hw * 0.7,
              0.05 * k,
              0.09 * k,
              hc.x + 0.03 * k,
              top - 0.02 * k,
              hc.z + hw / 2 - 0.02 * k,
              look.hair,
              'Head',
              { round: 0.4, rz: -0.2 }
            );
          if (look.hat === 'cap') {
            box(
              hw + L2 * 3,
              hh * 0.28,
              hw + L2 * 3,
              hc.x,
              top - hh * 0.08 + L2 * 1.5,
              hc.z,
              look.hatC,
              'Head',
              { round: 0.45, seg: 2 }
            );
            box(
              hw * 0.9,
              0.02 * k,
              0.12 * k,
              hc.x,
              top - hh * 0.2 + L2,
              hc.z + hw / 2 + 0.06 * k,
              look.hatC,
              'Head',
              { round: 0.3 }
            );
          }
          if (look.hat === 'beanie')
            box(
              hw + L2 * 3,
              hh * 0.42,
              hw + L2 * 3,
              hc.x,
              top - hh * 0.12 + L2 * 1.5,
              hc.z - L2 * 0.5,
              look.hatC,
              'Head',
              { round: 0.45, seg: 2 }
            );
        }
        if (look.bag) {
          box(
            tw * 0.78,
            (P.neck.y - P.sp1.y) * 0.95,
            0.12 * k,
            P.sp1.x,
            (P.sp1.y + P.neck.y) / 2 - 0.02 * k,
            P.sp1.z - td / 2 - L2 - 0.06 * k,
            look.bagC,
            'Spine1',
            { round: 0.3 }
          );
          for (const sx of [-1, 1])
            box(
              0.035 * k,
              (P.neck.y - P.sp1.y) * 0.9,
              td + L2 * 2.4,
              P.sp1.x + sx * tw * 0.3,
              (P.sp1.y + P.neck.y) / 2,
              P.sp1.z,
              look.bagC,
              'Spine1',
              { round: 0 }
            );
        }
        /* merge by material group, then move into the skinned mesh's local bind space */
        const g0 = parts.filter((g) => !g.userData.group),
          g1 = parts.filter((g) => g.userData.group === 1);
        const geo = ADD.mergeGeometries([ADD.mergeGeometries(g0), ADD.mergeGeometries(g1)], true);
        const inv =
          new THREE.Matrix4(); /* joints come from boneInverses = the skinned vertex space; no extra transform */
        const ae = geo.attributes.aEye;
        const tv = _V();
        for (let i = 0; i < ae.count; i++)
          if (ae.getW(i) > 0.5) {
            tv.set(ae.getX(i), ae.getY(i), ae.getZ(i)).applyMatrix4(inv);
            ae.setXYZ(i, tv.x, tv.y, tv.z);
          }
        geo.computeBoundingSphere();
        const up = _V(0, 1, 0).transformDirection(inv);
        return { geo, sm, up };
      }
      function makeChar(idx) {
        const root = ADD.SkeletonUtils.clone(CH.src);
        const g = new THREE.Group();
        g.add(root);
        root.updateMatrixWorld(true);
        const look = randomLook(idx);
        const { geo, sm, up } = buildR15(root, look);
        const blink = { value: 1 };
        const base = new THREE.MeshStandardMaterial({
          vertexColors: true,
          roughness: 0.72,
          metalness: 0,
        });
        base.onBeforeCompile = (sh) => {
          sh.uniforms.uOpen = blink;
          sh.uniforms.uUp = { value: up };
          sh.vertexShader =
            'attribute vec4 aEye; uniform float uOpen; uniform vec3 uUp;\n' +
            sh.vertexShader.replace(
              '#include <begin_vertex>',
              '#include <begin_vertex>\n if (aEye.w > 0.5) { vec3 t = transformed - aEye.xyz; t -= uUp * dot(t, uUp) * (1.0 - uOpen); transformed = aEye.xyz + t; }'
            );
        };
        patchBend(base);
        base.customProgramCacheKey = () => 'bend1-r15';
        const shirt = patchBend(
          new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85, metalness: 0 })
        );
        const mesh = new THREE.SkinnedMesh(geo, [base, shirt]);
        mesh.frustumCulled = false;
        mesh.castShadow = false;
        sm.parent.add(mesh);
        mesh.position.copy(sm.position);
        mesh.quaternion.copy(sm.quaternion);
        mesh.scale.copy(sm.scale);
        mesh.bind(sm.skeleton, sm.bindMatrix.clone());
        root.traverse((o) => {
          if (o.isSkinnedMesh && o !== mesh) o.visible = false;
        });
        const mixer = new THREE.AnimationMixer(root);
        const acts = {};
        for (const n of [
          'idle',
          'walk',
          'run',
          'MRun',
          'Wave',
          'Yes',
          'Dance',
          'ThumbsUp',
          'MRJump',
          'Jog',
          'Sprint',
        ])
          if (CH.clips[n]) {
            acts[n] = mixer.clipAction(CH.clips[n]);
          }
        const sh = new THREE.Mesh(
          new THREE.PlaneGeometry(1, 1),
          basMat({
            map: blobTex(),
            transparent: true,
            opacity: 0.45,
            depthWrite: false,
            polygonOffset: true,
            polygonOffsetFactor: -2,
            polygonOffsetUnits: -4,
          })
        );
        sh.rotation.x = -Math.PI / 2;
        sh.position.y = 0.03;
        g.add(sh);
        const tag = new THREE.Mesh(
          new THREE.ConeGeometry(0.16, 0.3, 4),
          basMat({ color: 0xffffff })
        );
        tag.rotation.x = Math.PI;
        tag.position.y = 2.25;
        g.add(tag);
        g.visible = false;
        G.scene.add(g);
        return {
          g,
          root,
          mesh,
          shirt,
          blink,
          look,
          mixer,
          acts,
          cur: null,
          busy: false,
          s: 0,
          x: 0,
          y: 0,
          tag,
          kind: '',
          color: 0,
          t: 0,
          st: '',
          tx: 0,
          ts: 0,
          face: 0,
          gest: '',
          bob: 0,
          nb: 2 + Math.random() * 3,
          bt: 0,
        };
      }
      function initChars(n) {
        for (let i = 0; i < n; i++) CH.pool.push(makeChar(i));
      }
      function charTake(kind, col, kid) {
        const free = CH.pool.filter((p) => !p.busy);
        const c = free.length ? free[Math.floor(R() * free.length)] : null;
        if (!c) return null;
        c.busy = true;
        c.kind = kind;
        c.g.visible = true;
        c.cv = 0;
        c.t = 0;
        c.st = 'idle';
        c.gest = '';
        c.bob = 0;
        c.y = 0;
        c.jt = -1;
        c.fid = 0;
        c.fidOn = false;
        c.fidAt = 0;
        c.after2 = null;
        const sc = kid ? 0.74 + R() * 0.08 : 0.92 + R() * 0.12;
        c.g.scale.setScalar(sc);
        c.shirt.color.setHex(col);
        c.tag.visible = kind === 'wait';
        c.tag.material.color.setHex(col);
        c.color = col;
        c.mixer.stopAllAction();
        c.cur = null;
        charPlay(c, 'idle', 0);
        c.mixer.setTime(R() * 3);
        CH.active.push(c);
        return c;
      }
      function charFree(c) {
        if (!c) return;
        c.busy = false;
        c.g.visible = false;
        c.mixer.stopAllAction();
        c.cur = null;
        const i = CH.active.indexOf(c);
        if (i >= 0) CH.active.splice(i, 1);
      }
      /* measured locomotion clip speeds (m/s at timeScale 1) used to lock stride to ground speed */
      const CLIP_SPEED = { walk: 1.68, Jog: 4.0, Sprint: 6.5, MRun: 5.97 };
      function charPlay(c, name, fade = 0.25, ts = 1) {
        const a = c.acts[name] || c.acts.idle;
        if (c.cur === a) {
          a.timeScale = ts;
          return;
        }
        a.reset();
        a.enabled = true;
        a.setEffectiveWeight(1);
        a.timeScale = ts;
        if (name === 'Wave' || name === 'Yes' || name === 'ThumbsUp') {
          a.setLoop(THREE.LoopRepeat);
        }
        if (c.cur && fade > 0) a.crossFadeFrom(c.cur, fade, true);
        a.play();
        c.cur = a;
      }
      /* motion vocabulary: idle+fidgets, wave at bus, walk, run, jog, sprint-chase, jump-for-joy (MRJump driven by physics arc), cheer gestures */
      const FIDGETS = ['Yes', 'ThumbsUp', 'Wave'];
      const JV0 = 9.2 * 0.55,
        JG = 27 * 0.55; /* scaled for small hops: air = 2*v0/G = 0.68 s */
      function charJump(c) {
        if (c.jt !== undefined && c.jt >= 0) return;
        c.jt = 0;
        const a = c.acts.MRJump;
        if (!a) return;
        if (c.cur && c.cur !== a) c.cur.fadeOut(0.08);
        a.reset();
        a.setEffectiveWeight(1);
        a.play();
        a.paused = true;
        c.cur = a;
      }
      function jumpStep(c, dt) {
        /* crouch 0.1 s -> clip 0..0.04, air -> 0.04..0.72 by physics, land 0.38 s -> 0.72..0.90 */
        const a = c.acts.MRJump;
        c.jt += dt;
        const t = c.jt,
          air = (2 * JV0) / JG;
        if (t < 0.1) {
          a.time = (0.04 * t) / 0.1;
          c.y = 0;
        } else if (t < 0.1 + air) {
          const ta = t - 0.1;
          c.y = JV0 * ta - (JG * ta * ta) / 2;
          a.time = 0.04 + 0.68 * (ta / air);
        } else if (t < 0.1 + air + 0.38) {
          c.y = 0;
          a.time = 0.72 + (0.18 * (t - 0.1 - air)) / 0.38;
        } else {
          c.y = 0;
          c.jt = -1;
          c.cur = null;
          charPlay(c, c.after2 || 'idle', 0.15);
          return false;
        }
        return true;
      }
      function updateChars(dt, S) {
        for (const c of CH.active) {
          c.t += dt;
          const z = -(c.s - S);
          if (c.jt >= 0) {
            jumpStep(c, dt);
          } else if (c.st === 'walk') {
            /* move toward target (x, s) */
            const dx = c.tx - c.x,
              ds = c.ts - c.s,
              d = Math.hypot(dx, ds);
            if (d < 0.15) {
              c.st = c.after || 'idle';
              if (c.st === 'gone') {
                c.gone = true;
                if (c.kind === 'wait' && GS.phase === 'dock') addMoney(500, 60, 40); // the second half of the flat boarding fare
                continue;
              }
              charPlay(c, c.st === 'wave' ? 'Wave' : 'idle');
              if (c.faceAfter !== undefined) c.face = c.faceAfter;
            } else {
              /* smooth locomotion: turn toward target first, then accelerate; ease out near arrival; clip rate follows real speed (no foot sliding) */
              c.face = Math.atan2(dx, -ds);
              let fd = c.face - c.g.rotation.y;
              fd = Math.abs(Math.atan2(Math.sin(fd), Math.cos(fd)));
              const want =
                fd > 1.3
                  ? 0
                  : Math.min(c.spd, Math.max(0.6, d * 2.2)) * (1 - Math.min(1, fd / 1.3) * 0.6);
              c.cv = damp(c.cv || 0, want, want > (c.cv || 0) ? 5 : 8, dt);
              const sp = Math.min(d, c.cv * dt);
              c.x += (dx / d) * sp;
              c.s += (ds / d) * sp;
              const kind = c.spd > 4.5 ? 'MRun' : c.spd > 2.4 ? 'Jog' : 'walk',
                cs = CLIP_SPEED[kind];
              if (c.cv < 0.25) charPlay(c, 'idle', 0.3);
              else charPlay(c, kind, 0.3, clamp(c.cv / cs, 0.55, 1.25));
            }
          } else if (c.st === 'chase') {
            /* kids sprint alongside the bus */
            c.ct -= dt;
            const tv = c.ct > 0.45 ? c.cspd : 0;
            c.cv = damp(c.cv || 0, tv, tv > (c.cv || 0) ? 4 : 7, dt);
            c.s += c.cv * dt;
            c.face = Math.PI;
            charPlay(
              c,
              c.cv > 4 ? 'Sprint' : 'Jog',
              0.3,
              clamp(c.cv / (c.cv > 4 ? CLIP_SPEED.Sprint : CLIP_SPEED.Jog), 0.55, 1.25)
            );
            if (c.ct <= 0 && c.cv < 0.4) {
              c.cv = 0;
              c.st = 'cheer';
              c.gest = '';
              c.face = c.home;
            }
          } else if (c.st === 'cheer') {
            if (!c.gest || c.t > c.gt) {
              const opts = ['Dance', 'Yes', 'Wave', 'ThumbsUp', 'jump'].filter((x) => x !== c.gest);
              const g = pick(opts);
              c.gest = g;
              c.gt = c.t + 1.3 + R() * 1.2;
              if (g === 'jump') {
                c.after2 = 'Yes';
                charJump(c);
              } else charPlay(c, g, 0.25);
            }
          } else if (c.st === 'wave') {
            charPlay(c, 'Wave', 0.3);
          } else if (c.st === 'idle') {
            /* waiting passengers wave at an approaching bus; otherwise idle with random fidgets (never the same twice) */
            if (c.kind === 'wait' && z > -85 && z < -8 && GS.phase === 'play') {
              charPlay(c, 'Wave', 0.35);
              c.fid = 0;
            } else {
              c.fid = (c.fid || 0) + dt;
              if (!c.fidOn && c.fid > (c.fidAt || (c.fidAt = 3 + R() * 4))) {
                const f = pick(FIDGETS.filter((x) => x !== c.lastFid));
                c.lastFid = f;
                c.fidOn = true;
                c.fid = 0;
                charPlay(c, f, 0.35);
              } else if (c.fidOn && c.fid > 1.6) {
                c.fidOn = false;
                c.fid = 0;
                c.fidAt = 3 + R() * 4;
                charPlay(c, 'idle', 0.4);
              } else if (!c.fidOn && c.cur !== c.acts.idle && c.cur !== c.acts.Wave)
                charPlay(c, 'idle', 0.4);
              else if (
                !c.fidOn &&
                c.cur === c.acts.Wave &&
                !(c.kind === 'wait' && z > -85 && z < -8)
              )
                charPlay(c, 'idle', 0.4);
            }
          }
          if (c.kind === 'off' && z > 30) {
            c.gone = true;
            continue;
          }
          c.g.position.set(c.x, c.y, z);
          c.g.visible = z > -110 && z < 30;
          {
            let d = c.face - c.g.rotation.y;
            d = Math.atan2(Math.sin(d), Math.cos(d));
            const turn = d * (1 - Math.exp(-7 * dt)),
              maxT = 5.5 * dt;
            c.g.rotation.y += clamp(turn, -maxT, maxT);
          }
          if (c.tag.visible) c.tag.position.y = 2.3 + Math.sin(c.t * 3) * 0.08;
          c.bt += dt;
          if (c.bt > c.nb) {
            const k = (c.bt - c.nb) / 0.14;
            c.blink.value = k < 1 ? Math.abs(1 - 2 * k) * 0.9 + 0.1 : 1;
            if (k >= 1) {
              c.bt = 0;
              c.nb = 2 + R() * 3.5;
            }
          }
          if (c.g.visible) {
            /* far characters animate at 24 fps: same look on screen, half the skinning work */
            const acc = (c.mAcc || 0) + dt;
            if (z > -45 || acc > 0.0417) {
              c.mixer.update(acc);
              c.mAcc = 0;
            } else c.mAcc = acc;
          }
        }
        for (let i = CH.active.length - 1; i >= 0; i--)
          if (CH.active[i].gone) {
            CH.active[i].gone = false;
            charFree(CH.active[i]);
          }
      }

      /* ---------- GAME STATE & LOGIC ---------- */
      /* ---------- FTUE-5 events (skills/astrocade-proven-recipes/references/ftue-kit.js makeFtue, inlined) ---------- */
      const ftue = (() => {
        const F = (window.__ftue = { t0: null, ev: [] }),
          lastAt = {};
        return function ev(name, data) {
          const n = performance.now();
          if (name === 'start') {
            if (F.t0 !== null) return;
            F.t0 = n;
          }
          if (F.t0 === null) return;
          const t = Math.max(0, Math.round(n - F.t0));
          if (name === 'action') {
            if (lastAt.action !== undefined && t - lastAt.action < 250) return;
            lastAt.action = t;
          }
          if (F.ev.length >= 3000) {
            const i = F.ev.findIndex((e) => e[1] === 'action');
            F.ev.splice(i < 0 ? 0 : i, 1);
          }
          F.ev.push(data === undefined ? [t, name] : [t, name, data]);
        };
      })();
      // pc-kit (skills/astrocade-proven-recipes/references/pc-kit.js), inlined by tools/build.py (exports and its clamp dropped)
      // pc-kit.js: craft systems distilled from 101 Players' Choice games (radar/intel/2026-10-10-players-choice-tech.md).
      // Own implementations, no copied code. Plain ES module, no dependencies, no per-frame allocations.
      // Self-test: node tools/pckit/test.mjs

      // 1. FPS governor. Warm-up, spike filter, asymmetric streaks, cooldown,
      //    vsync-cap lock (a step down that gains < minGain is a refresh cap: undo + lock),
      //    ceiling memory with doubling back-off after a failed step up.
      //    tick(dtSeconds) -> new tier index or null. Tier 0 = lowest quality.
      function createGovernor(o = {}) {
        const c = Object.assign(
          {
            tiers: 4,
            start: 3,
            warmup: 4,
            spike: 0.12,
            window: 1,
            downFps: 45,
            downAfter: 3,
            upFps: 57,
            upAfter: 8,
            cooldown: 3,
            minGain: 1.08,
            backoff: 8,
            backoffMax: 180,
          },
          o
        );
        const g = {
          tier: clamp(c.start, 0, c.tiers - 1),
          ceiling: c.tiers - 1,
          locked: false,
          t: 0,
          n: 0,
          acc: 0,
          bad: 0,
          good: 0,
          cool: 0,
          wait: c.backoff,
          probe: null,
        };
        g.tick = (dt) => {
          g.t += dt;
          if (g.t < c.warmup) return null; // loading
          if (dt > c.spike) dt = c.spike; // a hitch counts as one slow frame: capped, never dropped (a steady 7 fps phone must still step down)
          g.acc += dt;
          g.n++;
          if (g.acc < c.window) return null;
          const fps = g.n / g.acc;
          g.acc = 0;
          g.n = 0;
          if (g.cool > 0) {
            g.cool -= c.window;
            return null;
          }
          if (g.probe) {
            // judge the last change after its cooldown
            const p = g.probe;
            g.probe = null;
            if (p.dir < 0 && fps < p.fps * c.minGain) {
              // stepping down did not help: refresh cap
              g.locked = true;
              g.tier = p.from;
              g.cool = c.cooldown;
              return g.tier;
            }
            if (p.dir > 0 && fps < c.downFps) {
              // step up failed: remember the ceiling
              g.ceiling = p.from;
              g.wait = Math.min(c.backoffMax, g.wait * 2);
              g.tier = p.from;
              g.cool = g.wait;
              return g.tier;
            }
          }
          if (fps < c.downFps) {
            g.bad++;
            g.good = 0;
          } else if (fps >= c.upFps) {
            g.good++;
            g.bad = 0;
          } else {
            g.bad = 0;
            g.good = 0;
          }
          if (!g.locked && g.bad >= c.downAfter && g.tier > 0) return step(-1, fps);
          if (g.good >= c.upAfter && g.tier < g.ceiling) return step(+1, fps);
          return null;
        };
        function step(dir, fps) {
          g.probe = { dir, from: g.tier, fps };
          g.tier += dir;
          g.bad = 0;
          g.good = 0;
          g.cool = c.cooldown;
          return g.tier;
        }
        return g;
      }

      // 4. Rubber band: keep bots within target ±1 of a level just below the player.
      function rubberBand(playerLevel, botLevel, pace) {
        const target = Math.max(1, playerLevel - 1);
        return {
          level: clamp(botLevel, target - 1, target + 1),
          catchUp: clamp(0.5 + pace * 0.11, 0.4, 0.92),
        };
      }

      // 5. Monotonic leaderboard scores. All results are integers <= Number.MAX_SAFE_INTEGER.
      const score = {
        composite: (major, minor, base = 1e7) =>
          Math.floor(major) * base + clamp(Math.floor(minor), 0, base - 1),
        // huge idle numbers (0..1e300) keep their order: 1e15 + log10(1+v)*1e10
        log: (v) => Math.floor(1e15 + Math.log10(1 + Math.max(0, v)) * 1e10),
      };
      // Grow-only, throttled submitter: send(value) -> Promise. push(v, big) queues; tick(dt) flushes.
      function createSubmitter(send, o = {}) {
        const c = Object.assign({ every: 30 }, o);
        let best = 0,
          pending = 0,
          since = c.every,
          busy = false;
        return {
          push(v, big = false) {
            if (v > best && v > pending) pending = v;
            if (big) since = c.every;
          },
          tick(dt) {
            since += dt;
            if (busy || pending <= best || since < c.every) return;
            busy = true;
            since = 0;
            const v = pending;
            Promise.resolve()
              .then(() => send(v))
              .then(
                () => {
                  best = Math.max(best, v);
                },
                () => {}
              )
              .finally(() => {
                busy = false;
              });
          },
          get best() {
            return best;
          },
        };
      }

      // 6. Save layer: load gate, merge onto defaults, debounce + max delay, skip unchanged,
      //    revision so an older in-flight write never wins, refuse progress drops below `floor` of the peak.
      function createSaver({
        load,
        save,
        defaults,
        progress = () => 0,
        debounce = 1.2,
        maxDelay = 4,
        timeout = 8,
        floor = 0.5,
      }) {
        let data = null,
          loaded = false,
          failed = false,
          dirtyT = -1,
          firstDirty = -1,
          t = 0,
          last = '',
          rev = 0,
          peak = 0,
          inFlight = false;
        const s = {
          async load() {
            let timer;
            try {
              const raw = await Promise.race([
                Promise.resolve().then(load),
                new Promise((_, r) => {
                  timer = setTimeout(() => r(new Error('timeout')), timeout * 1000);
                }),
              ]);
              data = Object.assign(defaults(), raw && typeof raw === 'object' ? raw : {});
            } catch (e) {
              data = defaults();
              failed = true;
            } finally {
              clearTimeout(timer);
            }
            loaded = true;
            last = JSON.stringify(data);
            peak = progress(data);
            return data;
          },
          get data() {
            return data;
          },
          get failed() {
            return failed;
          },
          mark() {
            if (!loaded) return;
            dirtyT = t;
            if (firstDirty < 0) firstDirty = t;
          },
          tick(dt) {
            t += dt;
            if (dirtyT >= 0 && (t - dirtyT >= debounce || t - firstDirty >= maxDelay)) s.flush();
          },
          flush() {
            // also call on visibilitychange(hidden) + pagehide
            if (!loaded || failed || inFlight) return false; // never write over a failed or missing load
            dirtyT = -1;
            firstDirty = -1;
            const p = progress(data);
            if (p < peak * floor) return false; // corrupt / reset state: refuse
            peak = Math.max(peak, p);
            const json = JSON.stringify(data);
            if (json === last) return false;
            const my = ++rev;
            inFlight = true;
            Promise.resolve()
              .then(() => save(JSON.parse(json)))
              .then(
                () => {
                  if (my === rev) last = json;
                },
                () => {
                  s.mark();
                }
              )
              .finally(() => {
                inFlight = false;
              });
            return true;
          },
        };
        return s;
      }

      // 7. Feedback table + one time-scale gate (hitstop, then slow-mo). Tune per game, keep the shape.
      const FEEDBACK = {
        light: { stop: 0.03, shake: 0.15, slow: 1, slowT: 0, haptic: 10 },
        heavy: { stop: 0.072, shake: 0.35, slow: 0.78, slowT: 0.25, haptic: 25 },
        charged: { stop: 0.108, shake: 0.5, slow: 0.62, slowT: 0.4, haptic: 40 },
        finisher: { stop: 0.14, shake: 0.7, slow: 0.45, slowT: 1.0, haptic: 60 },
      };
      function createTimeGate() {
        let stop = 0,
          slowT = 0,
          slow = 1;
        return {
          hit(kind) {
            const f = FEEDBACK[kind] || FEEDBACK.light;
            stop = Math.max(stop, f.stop);
            if (f.slowT > 0 && f.slowT >= slowT) {
              slowT = f.slowT;
              slow = f.slow;
            }
            return f;
          },
          scale(dt) {
            // game dt; rendering keeps real dt
            if (stop > 0) {
              stop -= dt;
              return 0;
            }
            if (slowT > 0) {
              slowT -= dt;
              return dt * slow;
            }
            return dt;
          },
        };
      }

      // 9. Puzzle rescue: early hands must fit; send an easy piece when the board is nearly full.
      const needsRescue = (fill, easyFits) => fill >= 0.72 || (fill >= 0.65 && easyFits <= 3);

      // a shift is a ROUTE of stops (3 on the very first shift, +1 per shift up to 6): every shift ends with a win (FTUE-5 guaranteed win,
      // sessions built for 2-5 min); the last stop is the terminal where every rider gets off and pays
      const routeLen = () => Math.min(6, 3 + SAVE.shifts);
      const COIN_V = () => Math.round((150 * (1 + SAVE.up.tip * 0.12)) / 50) * 50; // road coins (reward every few seconds)
      const PITCH = createPitchRamp(0.7, 0.05, 0.3); // PC.md 23
      let playT = 0, // seconds of play this session (pacing director)
        giftI = 0;
      // PC.md 20/21: one feedback table per hit class (pc-kit shape tuned for a bus); stop = hitstop, slow / slowT through GS.slow
      const FEEL = {
        light: { stop: 0.03, shake: 0.25, slow: 1, slowT: 0, haptic: 12 },
        heavy: { stop: 0.07, shake: 0.6, slow: 1, slowT: 0, haptic: 30 },
        charged: { stop: 0.1, shake: 1, slow: 0.6, slowT: 0.35, haptic: [40, 30, 40] },
        finisher: { stop: 0.12, shake: 0.5, slow: 0.5, slowT: 0.6, haptic: [30, 30, 60] },
      };
      function feel(kind) {
        const f = FEEL[kind];
        GS.stop = Math.max(GS.stop || 0, f.stop);
        GS.shake = Math.max(GS.shake, f.shake);
        if (f.slowT && !(GS.slowT > f.slowT)) ((GS.slow = f.slow), (GS.slowT = f.slowT));
        vib(f.haptic);
      }
      const ROUTER = createEncounterRouter({
        alone: 4,
        radius: 70,
        near: [75, 95],
        cooldown: [6, 9],
      }); // PC.md 2
      const GIFTS = [180, 360, 600, 900]; // PC.md 18: playtime gifts (s of play this session)
      const COMBO_COL = ['#ffd23f', '#ffb21a', '#ff7a1a', '#ff4fa0', '#a35bff', '#2fb8ff']; // PC.md 24
      const GS = {
        phase: 'boot',
        S: 0,
        v: 0,
        lane: 2,
        prevLane: 2,
        x: LANES[2],
        braking: false,
        horn: false,
        fuel: 100,
        rep: 100,
        earn: 0,
        riders: [],
        perfect: 0,
        comboBest: 0,
        delivered: 0,
        dayT: 0.08,
        time: 0,
        invuln: 0,
        shake: 0,
        slow: 0,
        slowT: 0,
        heroDone: false,
        lastHero: -99,
        wet: 0,
        rainT: 0,
        camLift: 0,
        dockT: 0,
        dock: null,
        overT: 0,
        overReason: '',
        lastEvent: '',
        rival: null,
        closure: null,
        nextStopS: 0,
        nextGasS: 0,
        nextCrowdS: 0,
        nextEventS: 0,
        nextSpawnS: 0,
        lastBiomeIdx: 0,
        vipPending: false,
        stopColorLast: -1,
        lowFuelWarned: false,
        hints: {},
        tel: { lvlShown: 0 },
        routeLen: 3,
        routeDone: 0,
      };
      const E = { traffic: [], stops: [], gas: [], crowds: [], cones: [], holes: [], gantries: [] };
      const POOL = { halte: [], gas: [], banner: [], gantry: [], veh: {}, cone: [], hole: [] };
      let BUS = null,
        RIVAL = null,
        HEAD = null;
      function vMax() {
        const mul =
          (typeof window !== 'undefined' &&
            window.gameConfig &&
            window.gameConfig.busSpeedMultiplier) ||
          1;
        return (17 + Math.min(9, GS.S / 1400)) * mul;
      }
      function capacity() {
        return 8 + SAVE.up.cap * 2;
      }
      function poolGet(key, make) {
        const p = POOL[key];
        const o = p.pop() || make();
        o.visible = true;
        return o;
      }
      function poolPut(key, o) {
        o.visible = false;
        POOL[key].push(o);
      }
      function makeCone() {
        const o = new THREE.Mesh(CONE_GEO, G.mats.veh);
        o.castShadow = true;
        o.visible = false;
        G.scene.add(o);
        return o;
      }
      function makeHole() {
        const o = new THREE.Mesh(HOLE_GEO, G.mats.hole);
        o.visible = false;
        G.scene.add(o);
        return o;
      }
      function vehGet(type) {
        const p = (POOL.veh[type] = POOL.veh[type] || []);
        let m = p.pop();
        if (!m) {
          m = new THREE.Mesh(undefined, G.mats.veh);
          m.castShadow = true;
          const bl = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.14, 0.1), G.mats.blink);
          m.add(bl);
          m.userData.bl = bl;
          G.scene.add(m);
        }
        m.geometry = pick(VEH_GEO[type]);
        const d = VEH_DEF[type];
        m.userData.bl.position.set(
          d.wid / 2 - 0.08,
          type === 'motor' ? 0.95 : 0.9,
          -d.len / 2 - 0.02
        );
        m.userData.bl.visible = false;
        m.visible = true;
        m.rotation.set(0, 0, 0);
        m.position.y = 0;
        return m;
      }
      function vehPut(type, m) {
        m.visible = false;
        POOL.veh[type].push(m);
      }
      /* ---------- new shift ---------- */
      function newShift() {
        for (const v of E.traffic) {
          if (v.isRival) RIVAL.visible = false;
          else vehPut(v.type, v.mesh);
        }
        for (const s of E.stops) freeStop(s);
        for (const g of E.gas) poolPut('gas', g.obj);
        for (const c of E.crowds) freeCrowd(c);
        for (const c of E.cones) poolPut('cone', c.mesh);
        for (const h of E.holes) poolPut('hole', h.mesh);
        for (const g of E.gantries) poolPut('gantry', g.obj);
        for (const k in E) E[k] = [];
        for (const c of CH.active.slice()) charFree(c);
        Object.assign(GS, {
          crashLog: [],
          crashes: 0,
          S: 0,
          v: 0,
          lane: 2,
          prevLane: 2,
          x: LANES[2],
          braking: false,
          horn: false,
          fuel: 100,
          rep: 100,
          earn: 0,
          riders: [],
          perfect: 0,
          comboBest: 0,
          delivered: 0,
          invuln: 0,
          shake: 0,
          slow: 0,
          slowT: 0,
          heroDone: false,
          lastHero: -99,
          wet: 0,
          rainT: 0,
          camLift: 0,
          dock: null,
          dockT: 0,
          overT: 0,
          overReason: '',
          lastEvent: '',
          rival: null,
          closure: null,
          nextStopS: 230,
          nextGasS: 1700,
          nextCrowdS: 480,
          nextEventS: 950,
          nextRivalS: 550,
          nextSpawnS: 60,
          lastBiomeIdx: 0,
          vipPending: false,
          stopColorLast: -1,
          lowFuelWarned: false,
          hints: {},
          time: 0,
          routeLen: routeLen(),
          routeDone: 0,
          stopsMade: 0,
          nextCoinS: 9,
          coinN: 0,
          lineN: 0,
        });
        // Daily Route keeps today's theme for the whole shift; bonus is claimed once per day.
        GS.dailyRoute = SAVE.drOn !== 0 ? dailyRouteFor(todayKey()) : null;
        GS.dailyRouteActive = !!GS.dailyRoute;
        GS.dailyBonus = 0;
        GS.firstDrive = SAVE.shifts === 0;
        GS.firstTeloletCue = false;
        if (GS.firstDrive) {
          GS.nextStopS = 150;
          GS.nextCrowdS = 200;
          GS.crowdFirst = true;
        } else {
          GS.nextCrowdS = 90;
          GS.crowdFirst = true;
        }
        for (const c of COINS.list) c.on = false;
        GS.dayT = GS.dailyRoute && GS.dailyRoute.night ? 0.78 : 0.06 + R() * 0.1;
        resetWorld(GS.dailyRoute ? GS.dailyRoute.biome : pick(['city', 'market', 'rice']));
        for (let s = 70; s < 380; s += 38 + R() * 20) spawnVehicle(s, true);
        BUS.position.set(GS.x, 0, 0);
        if (BUS.userData && BUS.userData.door) {
          BUS.userData.door.position.set(1.265, 1.7, -4.6);
        }
        setLivery(BUS, SAVE.liv);
        updateChunks(0);
        for (let k = 1; k <= 2; k++) placeGantry(k);
      }
      /* ---------- spawning ---------- */
      function laneBusy(s, lane, win) {
        return (
          E.traffic.some((v) => !v.fly && v.lane === lane && Math.abs(v.s - s) < win) ||
          (lane === GS.lane && Math.abs(GS.S - s) < win + 6)
        );
      }
      function stopNear(s, d) {
        return (
          E.stops.some((st) => Math.abs(st.s - s) < d) || E.gas.some((g) => Math.abs(g.s - s) < d)
        );
      }
      function spawnVehicle(s, initial, forceType, forceLane) {
        const type =
          forceType ||
          (() => {
            const r = R();
            return r < 0.44 ? 'car' : r < 0.64 ? 'angkot' : r < 0.84 ? 'motor' : 'truck';
          })();
        let lanes = [0, 1, 2].filter((l) => !laneBusy(s, l, 16));
        if (stopNear(s, 60)) lanes = lanes.filter((l) => l !== 2);
        if (GS.closure && s > GS.closure.s0 - 40 && s < GS.closure.s1 + 10)
          lanes = lanes.filter((l) => l !== 0);
        const occupied = 3 - [0, 1, 2].filter((l) => !laneBusy(s, l, 16)).length;
        if (occupied >= 2 && forceLane === undefined) return;
        if (forceLane !== undefined) lanes = [forceLane];
        if (!lanes.length) return;
        const lane = pick(lanes);
        const d = VEH_DEF[type];
        const vd = type === 'truck' ? 8 + R() * 2 : type === 'motor' ? 11 + R() * 4 : 9 + R() * 4;
        const m = vehGet(type);
        const x = LANES[lane] + (type === 'motor' ? (R() - 0.5) * 1.2 : 0);
        E.traffic.push({
          type,
          lane,
          x,
          s,
          v: vd,
          vd,
          len: d.len,
          wid: d.wid,
          mesh: m,
          cut: type === 'angkot' && R() < 0.45 && !initial ? 1 : 0,
          blinkT: 0,
          weave: type === 'motor',
        });
      }
      /* keep every cinematic moment (stop, fuel, kids, biome gate, events) apart so none is missed or overlapped */
      function gantryNear(s, d) {
        const k = Math.round((s + 25) / W.seqLen);
        return k >= 1 && Math.abs(k * W.seqLen - 25 - s) < d;
      }
      function momentNear(s, d, kind) {
        if (gantryNear(s, d)) return true;
        if (E.crowds.some((c) => !c.done && Math.abs(c.s - s) < d)) return true;
        if (Math.abs(GS.nextCrowdS - s) < d) return true;
        if (
          kind === 'stop' &&
          (E.stops.some((st) => Math.abs(st.s - s) < 110) ||
            E.gas.some((g) => Math.abs(g.s - s) < 110))
        )
          return true;
        return false;
      }
      function eventWindowBusy(S) {
        const lo = S + 20,
          hi = S + 190;
        const inW = (x) => x > lo && x < hi;
        return (
          E.stops.some((st) => !st.done && inW(st.s)) ||
          E.gas.some((g) => !g.done && inW(g.s)) ||
          E.crowds.some((c) => !c.done && inW(c.s)) ||
          gantryNear(S + 100, 110) ||
          GS.phase !== 'play' ||
          !!CINE.k ||
          !!GS.heroCr
        );
      }
      function spawnRival() {
        if (RIVAL.visible) return;
        RIVAL.visible = true;
        const lane = GS.lane === 0 ? 1 : 0;
        const r = {
          type: 'rival',
          isRival: true,
          lane,
          x: LANES[lane],
          s: GS.S - 22,
          v: GS.v + 8,
          vd: vMax() * bossFor(SAVE.rw || 0).speed,
          len: 12,
          wid: 2.5,
          mesh: RIVAL,
          s0: GS.S,
          won: false,
          weave: true,
        };
        E.traffic.push(r);
        GS.rival = r;
        AU.play('rival_horn', 0.9);
        cine('rivalIn', 5, {}, () => !GS.rival || GS.rival.s > GS.S + 16);
      }
      function nextStopColor() {
        let c;
        do {
          c = Math.floor(R() * 4);
        } while (c === GS.stopColorLast);
        GS.stopColorLast = c;
        return c;
      }
      function spawnStop(s) {
        const obj = poolGet('halte', buildHalte);
        const ci = nextStopColor();
        obj.userData.signMat.color.setHex(STOP_COLORS[ci]);
        const st = {
          s,
          ci,
          obj,
          waiting: [],
          done: false,
          passed: false,
          vip: false,
          term: ++GS.stopsMade >= GS.routeLen,
        };
        const cap = capacity();
        const n = st.term ? 0 : 1 + Math.floor(R() * (GS.S < 400 ? 2 : 4));
        for (let i = 0; i < n; i++) {
          let dc;
          do {
            dc = Math.floor(R() * 4);
          } while (dc === ci);
          const c = charTake('wait', STOP_COLORS[dc], false);
          if (!c) break;
          c.dest = dc;
          c.x = 9.0 + (i % 2) * 0.6;
          c.s = s - 3 + i * 1.6;
          c.face = -Math.PI / 2;
          c.g.rotation.y = c.face;
          st.waiting.push(c);
        }
        if (GS.vipPending) {
          const c = charTake('wait', 0xffd24a, false);
          if (c) {
            c.dest = pick([0, 1, 2, 3].filter((x) => x !== ci));
            c.vip = true;
            c.tag.material.color.setHex(STOP_COLORS[c.dest]);
            c.x = 9.3;
            c.s = s + 3.4;
            c.face = -Math.PI / 2;
            st.waiting.push(c);
            st.vip = true;
          }
          GS.vipPending = false;
        }
        E.stops.push(st);
      }
      function freeStop(st) {
        for (const c of st.waiting) charFree(c);
        st.waiting = [];
        poolPut('halte', st.obj);
      }
      function spawnGas(s) {
        const obj = poolGet('gas', buildGas);
        E.gas.push({ s, obj, done: false });
      }
      function spawnCrowd(s) {
        const side = GS.S < 600 ? 1 : R() < 0.5 ? -1 : 1;
        GS.crowdN = (GS.crowdN || 0) + 1;
        const banner = poolGet('banner', buildBanner);
        const cr = { s, side, banner, kids: [], level: 0, lvlInt: 0, done: false, paid: false };
        const n = 5 + Math.floor(R() * 3);
        for (let i = 0; i < n; i++) {
          const c = charTake(
            'kid',
            pick([0xe0503f, 0x3f7fe0, 0xf0c030, 0x3fbf6a, 0xe67fb1, 0xff8c42, 0xffffff]),
            true
          );
          if (!c) break;
          c.x = side * (7.7 + (i % 2) * 0.8 + R() * 0.2);
          c.s = s - 4 + i * 1.3;
          c.face = side > 0 ? -Math.PI / 2 : Math.PI / 2;
          c.g.rotation.y = c.face;
          c.st = 'wave';
          c.hype = 0;
          cr.kids.push(c);
        }
        E.crowds.push(cr);
      }
      function freeCrowd(c) {
        for (const k of c.kids) charFree(k);
        c.kids = [];
        poolPut('banner', c.banner);
      }
      function placeGantry(k) {
        if (E.gantries.some((g) => g.k === k)) return;
        const obj = poolGet('gantry', buildGantry);
        const bm = biomeAt(k * W.seqLen + 5);
        // PC.md 11: every other gantry carries the global board (the #1 driver and the player's own rank) once it is known
        setGantryText(
          obj,
          k % 2 === 0 && LB.top ? T('topDrv', LB.top, LB.rank || '-') : T(BIOME_KEY[bm])
        );
        E.gantries.push({ k, s: k * W.seqLen - 25, obj, bm, shown: false });
      }
      function startEvent(force) {
        const opts = ['rain', 'market', 'convoy', 'vip', 'rival', 'holes'].filter(
          (e) =>
            e !== GS.lastEvent &&
            !(e === 'rain' && GS.rainT > 0) &&
            !(e === 'rival') &&
            !(e === 'vip' && GS.vipPending) &&
            !(e === 'market' && GS.closure)
        );
        const e = force || pick(opts);
        GS.lastEvent = e;
        if (e !== 'vip') cine('preview', 1.4);
        const S = GS.S;
        if (e === 'rain') {
          GS.rainT = 42;
          UI.banner(T('ev_rain'), 'rain');
          AU.play('thunder', 0.85);
        }
        if (e === 'market') {
          const s0 = S + 300,
            s1 = s0 + 220;
          GS.closure = { s0, s1 };
          for (let s = s0; s < s1; s += 15) {
            const m = poolGet('cone', makeCone);
            E.cones.push({ s, x: LANES[0] + (R() - 0.5) * 0.4, mesh: m });
          }
          for (const v of E.traffic) if (v.lane === 0 && v.s > s0 - 60 && v.s < s1) v.lane = 1;
          UI.banner(T('ev_market'), 'cone');
        }
        if (e === 'convoy') {
          for (let i = 0; i < 3; i++) spawnVehicle(S + 330 + i * 15, false, 'truck', 1);
          UI.banner(T('ev_convoy'), 'truck');
        }
        if (e === 'vip') {
          GS.vipPending = true;
          UI.banner(T('ev_vip'), 'vip');
        }
        if (e === 'rival') {
          spawnRival();
          UI.banner(T('boss', bossFor(SAVE.rw || 0).name), 'bus');
          AU.play('rev');
        }
        if (e === 'holes') {
          for (let i = 0; i < 6; i++) {
            const m = poolGet('hole', makeHole);
            const lane = i % 3 === 0 ? pick([0, 1, 2]) : (i + Math.floor(R() * 2)) % 3;
            E.holes.push({
              s: S + 280 + i * 32 + R() * 10,
              x: LANES[lane] + (R() - 0.5) * 0.8,
              mesh: m,
              hit: false,
            });
          }
          UI.banner(T('ev_holes'), 'hole');
        }
      }
      /* ---------- per-frame game update ---------- */
      function toast(txt, kind) {
        UI && UI.toast(txt, kind);
      }
      function addRep(d) {
        GS.rep = clamp(GS.rep + d, SAVE.shifts === 0 && d < 0 ? Math.min(GS.rep, 35) : 0, 100); // FTUE: the first shift cannot be lost
      }
      function liveEvent() {
        const d = new Date();
        return eventFor(d.getFullYear(), d.getMonth() + 1, d.getDate());
      }
      function addMoney(n, x, y) {
        const ev = GS.evMul || 1;
        if (ev !== 1) n = Math.round((n * ev) / 50) * 50;
        GS.earn += n;
        UI.floatMoney(n, x, y);
        ftue('reward');
      }
      // run-safe shift money: the shift's earnings are kept in the save at every stop (a closed tab never loses them) and the
      // grow-only score (best shift) is submitted at every stop = every round end (quality-mandate 0n)
      // driver level (lifetime riders): 4, 10, 18, 30, 46, 68, 96, 130, then every 50 ... each level pays a bonus (the 2-4 min payoff)
      const DRV = [4, 10, 18, 30, 46, 68, 96, 130];
      const drvLv = (n) =>
        DRV.filter((x) => n >= x).length + Math.max(0, Math.floor((n - 130) / 50));
      function driverLevel() {
        const n = SAVE.stats.riders + GS.delivered;
        if (drvLv(n) <= drvLv(n - 1)) return;
        const lv = drvLv(n);
        ftue('payoff', 'level');
        UI.banner(T('drvLv', lv), 'star');
        addMoney(5000 * lv, 160, 40);
        FX.confetti(GS.x, 3.9, -4.5, 80);
        AU.play('perfect');
      }
      function bankShift() {
        SAVE.pend = Math.round(GS.earn);
        persistNow();
        const sc = Math.max(SAVE.best || 0, Math.round(GS.earn));
        if (sc > (GS.sent || 0)) ((GS.sent = sc), submitScore(sc));
      }
      /* ---------- road coins: a line of 5 in one lane every 70-110 m (FTUE reward cadence, pitch ramp) ---------- */
      const COINS = { mesh: null, list: [] };
      function initCoins() {
        const g = new THREE.CylinderGeometry(0.55, 0.55, 0.14, 20);
        g.rotateZ(Math.PI / 2);
        // stdMat = same world-bend shader as the road, so coin lines follow road curves and the horizon drop
        const m = stdMat({
          color: 0xf2b632,
          emissive: 0x8a5a00,
          emissiveIntensity: 0.55,
          metalness: 0.6,
          roughness: 0.35,
        });
        COINS.mesh = new THREE.InstancedMesh(g, m, 96);
        COINS.mesh.frustumCulled = false;
        COINS.mesh.count = 0;
        G.scene.add(COINS.mesh);
        for (let i = 0; i < 96; i++) COINS.list.push({ on: false, s: 0, lane: 0 });
      }
      function spawnCoins() {
        const s0 = GS.nextCoinS;
        GS.nextCoinS += 25 + R() * 12;
        // a stop ahead: the line becomes a runway in the stop lane that ends at the green zone (guidance + reward while braking)
        const st = E.stops.find(
          (x) =>
            !x.done &&
            s0 > x.s - 150 &&
            s0 < x.s + 6 &&
            (x.term || x.waiting.length || GS.riders.some((r) => r.dest === x.ci))
        ); // only a stop that matters gets the runway
        if (st && (GS.lineN || 0) >= 2) return void (s0 < st.s - 4 && coinLine(s0, 2)); // (lines 1-2 keep teaching: own lane, then a swipe)
        coinLine(s0, null);
      }
      function coinLine(s0, laneIn) {
        // early on the line sits in the bus's own lane (a reward without a swerve); later it asks for a lane change
        // line 1 sits in the bus's own lane (a reward without a swerve), line 2 next to it (invites the first swipe), then any lane
        GS.lineN = (GS.lineN || 0) + 1;
        const lane =
          laneIn != null ? laneIn : GS.lineN === 2 ? (GS.lane === 2 ? 1 : GS.lane + 1) : GS.lane; // later lines: one in the bus's lane + one in another
        let k = 0;
        for (const c of COINS.list)
          if (!c.on && k < 6) ((c.on = true), (c.s = s0 + k * 4), (c.lane = lane), k++);
        // from the 3rd line on a second lane carries a line too: a blocked lane never means a dry stretch
        if (laneIn == null && GS.lineN > 2) {
          const l2 = lane === 1 ? (R() < 0.5 ? 0 : 2) : 1; // the centre lane is one swipe from anywhere
          k = 0;
          for (const c of COINS.list)
            if (!c.on && k < 6) ((c.on = true), (c.s = s0 + k * 4), (c.lane = l2), k++);
        }
      }
      const _cm = { m: null };
      function updateCoins(dt) {
        if (!COINS.mesh) return;
        if (!_cm.m) _cm.m = new THREE.Matrix4();
        const S = GS.S;
        let n = 0;
        for (const c of COINS.list) {
          if (!c.on) continue;
          if (c.s < S - 12) {
            c.on = false;
            continue;
          }
          if (
            GS.phase === 'play' &&
            Math.abs(c.s - S) < 5 &&
            Math.abs(LANES[c.lane] - GS.x) < 1.6
          ) {
            c.on = false;
            const v = COIN_V();
            GS.earn += v;
            GS.coinN++;
            ftue('reward');
            if (AU.ctx && SAVE.snd) {
              const k = PITCH.next(AU.ctx.currentTime),
                t = AU.ctx.currentTime;
              AU.tone(t, 1320 * k, 0.08, 'square', 0.05);
              AU.tone(t + 0.05, 1980 * k, 0.12, 'square', 0.045);
            }
            if (GS.coinN % 6 === 0) UI.floatMoney(v * 6, 150 + R() * 60, 40);
            continue;
          }
          _cm.m
            .makeRotationY(GS.time * 4)
            .setPosition(LANES[c.lane], 1.1 + Math.sin(GS.time * 5 + c.s) * 0.12, -(c.s - S));
          COINS.mesh.setMatrixAt(n++, _cm.m);
        }
        COINS.mesh.count = n;
        COINS.mesh.instanceMatrix.needsUpdate = true;
        if (GS.phase === 'play') {
          // PC.md 2: an empty road for 4 s (no car within 70 m ahead) -> one car appears 75-95 m ahead in another lane
          let near = 1e9;
          for (const v of E.traffic) if (!v.fly && v.s > S && v.s - S < near) near = v.s - S;
          const want = ROUTER.tick(dt, near);
          if (want) spawnVehicle(S + want, false);
          // PC.md 12: the best shift is the pace to beat: passing it mid-shift pops NEW BEST
          if (!GS.pbShown && SAVE.best > 0 && GS.earn > SAVE.best)
            ((GS.pbShown = true), UI.banner(T('newBest'), 'trophy'), AU.play('perfect'));
          // PC.md 18: playtime gifts at 3 / 6 / 10 / 15 min of play
          if (giftI < GIFTS.length && playT >= GIFTS[giftI]) {
            const amt = 5000 * (giftI + 1);
            giftI++;
            addMoney(amt, 160, 40);
            UI.banner(T('gift', fmtRp(amt)), 'coin');
          }
        }
        // overtaking a car in the next lane pays a small tip (the steady drive reward between coin lines and stops)
        if (GS.phase === 'play')
          for (const v of E.traffic) {
            if (v.fly || v.isRival) continue;
            const ahead = v.s > S;
            if (v._ah && !ahead && Math.abs(v.x - GS.x) < 4.4 && GS.v > v.v + 1) {
              GS.earn += 100;
              GS.passN = (GS.passN || 0) + 1;
              ftue('reward');
              if (AU.ctx && SAVE.snd)
                AU.tone(
                  AU.ctx.currentTime,
                  880 * PITCH.next(AU.ctx.currentTime),
                  0.07,
                  'triangle',
                  0.05
                );
              if (GS.passN % 4 === 0) UI.floatMoney(400, 150 + R() * 60, 40);
            }
            v._ah = ahead;
          }
      }
      function busCollide(v) {
        if (GS.invuln > 0 || GS.phase !== 'play' || v.fly) return;
        const ds = v.s - GS.S,
          dx = v.x - GS.x;
        if (Math.abs(ds) < (12 + v.len) / 2 - 0.35 && Math.abs(dx) < (2.5 + v.wid) / 2 - 0.25) {
          const side =
            Math.abs(ds) < (12 + v.len) / 2 - 2.2 && Math.abs(GS.x - LANES[GS.lane]) > 0.3;
          const hitV = Math.max(4, GS.v - v.v);
          if (side) {
            GS.lane = GS.prevLane;
          } else if (ds > 0) {
            GS.v =
              Math.min(GS.v, v.v) * (v.type === 'motor' ? 0.8 : v.type === 'truck' ? 0.3 : 0.5);
            v.s = GS.S + (12 + v.len) / 2 + 0.2;
          } else {
            v.v = Math.min(v.v, GS.v) * 0.5;
            if (GS.v < 0) {
              GS.v = 0;
              v.s = GS.S - (12 + v.len) / 2 - 0.2;
            }
          }
          /* knock-back: light vehicles get launched and tumble, heavy ones shove and skid */
          const sideSign = Math.sign(v.x - GS.x) || (R() < 0.5 ? -1 : 1),
            m = { motor: 1, car: 0.55, angkot: 0.45, truck: 0.12, rival: 0.1 }[v.type] || 0.4;
          v.fly = {
            t: 0,
            y: 0,
            vy: (v.type === 'motor' ? 7.5 : 3.2) * m + (1.2 * m * hitV) / 8,
            vx: sideSign * (2 + hitV * 0.35) * m + (side ? sideSign * 3 : 0),
            vs: v.v + hitV * (0.6 + m),
            rx: -(3 + R() * 4) * m,
            ry: sideSign * (2 + R() * 3) * m,
            rz: sideSign * (4 + R() * 6) * m,
            ax: 0,
            ay: 0,
            az: 0,
          };
          FX.confetti(
            v.x,
            1,
            -(v.s - GS.S) + v.len / 2,
            30,
            [0xffd060, 0xff8a2a, 0x9aa0a6, 0x3a3d40, 0xffffff]
          );
          GS.invuln = 1.3;
          feel('charged');
          for (const l of [0, 1, 2]) coinLine(GS.S + 12, l); // mercy: a line in every lane right ahead gets the drive going again
          GS.hitBlink = 1.3;
          {
            cine(
              'crash',
              2.6,
              { v },
              () =>
                !v.fly ||
                v.fly.t > 2.3 ||
                (v.fly.t > 0.9 &&
                  v.fly.y <= 0.01 &&
                  Math.abs(v.fly.vy) < 0.6 &&
                  Math.abs(v.fly.rz) < 0.4)
            );
            GS.slow = 0.35;
            GS.slowT = 0.9;
          }
          addRep(-12);
          GS.lastHit = GS.time;
          GS.crashes = (GS.crashes || 0) + 1;
          (GS.crashLog = GS.crashLog || []).push(
            (side ? 'side:' : ds > 0 ? 'rear:' : 'back:') + v.type + (v.cut === 2 ? ':cut' : '')
          );
          AU.play('crash');
          vib([40, 30, 60]);
          toast(T('crash'), 'bad');
          UI.flash('#ff4a3a');
        }
      }
      /* NEAR-MISS (pure): the bus front passes a vehicle's centre with a hair of side gap. 0 = none, 1 = close, 2 = razor. */

      function nearMissCheck(v) {
        const ds = v.s - GS.S,
          prev = v.nmDs;
        v.nmDs = ds;
        if (v.fly || v.isRival || v.nmDone || GS.phase !== 'play' || GS.invuln > 0) return;
        if (GS.time - (GS.lastHit || -99) < 2.5) return;
        const tier = nearMissTier(prev, ds, v.x - GS.x, v.wid, GS.v, v.v);
        if (!tier) return;
        v.nmDone = true;
        GS.nmChain = GS.time - (GS.nmT || -99) < 4 ? (GS.nmChain || 0) + 1 : 1;
        GS.nmT = GS.time;
        GS.nearN = (GS.nearN || 0) + 1;
        addMoney(nearMissPay(GS.nmChain, tier), 150 + R() * 80, undefined);
        toast(T('nearMiss', GS.nmChain), 'good');
        FX.confetti(v.x, 1.6, -(v.s - GS.S), tier === 2 ? 12 : 6, tier === 2 ? [0xffffff, 0xffd23f, 0x2fb8ff] : [0xffffff, 0xffd23f]);
        AU.play('swoosh', tier === 2 ? 1 : 0.7);
        feel('light');
        if (tier === 2) {
          GS.slow = GS.nmChain >= 2 ? 0.55 : 0.72;
          GS.slowT = Math.max(GS.slowT || 0, GS.nmChain >= 2 ? 0.3 : 0.14);
        }
        UI.flash(tier === 2 ? '#ffe07a' : '#ffffff');
      }
      const BUS_LEAD = { v: 0, bus: 1 }; /* reused: no per-frame garbage in the traffic brain */
      function updateTraffic(dt) {
        const S = GS.S;
        for (const v of E.traffic) {
          if (v.fly) {
            const f = v.fly;
            f.t += dt;
            f.vy -= 24 * dt;
            f.y += f.vy * dt;
            v.x += f.vx * dt;
            v.s += f.vs * dt;
            f.vs = damp(f.vs, 0, 0.8, dt);
            f.vx = damp(f.vx, 0, f.y > 0 ? 0.3 : 2.5, dt);
            f.ax += f.rx * dt;
            f.ay += f.ry * dt;
            f.az += f.rz * dt;
            if (f.y < 0) {
              f.y = 0;
              if (f.vy < -2) {
                f.vy *= -0.32;
                f.rx *= 0.5;
                f.rz *= 0.5;
                f.ry *= 0.6;
                AU.play('bump', 0.5);
                FX.confetti(v.x, 0.3, -(v.s - S), 8, [0x9aa0a6, 0x6b6f73]);
              } else {
                f.vy = 0;
                f.rx = damp(f.rx, 0, 4, dt);
                f.rz = damp(f.rz, 0, 4, dt);
                f.ry = damp(f.ry, 0, 2, dt);
                const up = Math.round(f.az / Math.PI) * Math.PI,
                  upx = Math.round(f.ax / Math.PI) * Math.PI;
                f.az = damp(f.az, up, 5, dt);
                f.ax = damp(f.ax, upx, 5, dt);
              }
            }
            if (v.mesh) {
              v.mesh.position.set(v.x, f.y + (v.type === 'motor' ? 0.0 : 0.0), -(v.s - S));
              v.mesh.rotation.set(f.ax, f.ay, f.az);
              v.mesh.visible = true;
            }
            if (f.t > 3.2) {
              if (v.isRival) {
                v.fly = null;
                v.v = v.vd;
                v.lane = [0, 1, 2].reduce(
                  (a, l) => (Math.abs(LANES[l] - v.x) < Math.abs(LANES[a] - v.x) ? l : a),
                  0
                );
              } else v.s = S - 1000;
            }
            continue;
          }
          /* leader in lane */
          let lead = null,
            gap = 1e9;
          for (const o of E.traffic) {
            if (o === v || o.fly) continue;
            if (Math.abs(o.x - v.x) < (o.wid + v.wid) / 2 + 0.2) {
              const d = o.s - v.s - (o.len + v.len) / 2;
              if (d > -0.5 && d < gap) {
                gap = d;
                lead = o;
              }
            }
          }
          if (Math.abs(GS.x - v.x) < (2.5 + v.wid) / 2 + 0.2) {
            const d = S - v.s - (12 + v.len) / 2;
            if (d > -0.5 && d < gap) {
              gap = d;
              BUS_LEAD.v = GS.v;
              lead = BUS_LEAD;
            }
          }
          if (GS.closure && v.lane === 0 && v.s > GS.closure.s0 - 50 && v.s < GS.closure.s1) {
            v.lane = 1;
          }
          let target = v.vd;
          /* brain: TELOLET behind me -> signal and move aside, or speed away if boxed in */
          const bgap = v.s - S - (12 + v.len) / 2;
          if (v.yieldCd > 0) v.yieldCd -= dt;
          if (
            !v.isRival &&
            GS.horn &&
            GS.phase === 'play' &&
            !(v.yieldCd > 0) &&
            bgap > -1 &&
            bgap < 60 &&
            Math.abs(v.x - GS.x) < (2.5 + v.wid) / 2 + 0.6
          ) {
            v.yieldCd = 1.5;
            v.cut = 3;
            const opts = [v.lane - 1, v.lane + 1].filter(
              (l) =>
                l >= 0 &&
                l <= 2 &&
                l !== GS.lane &&
                !laneBusy(v.s, l, 12) &&
                !(GS.closure && l === 0 && v.s > GS.closure.s0 - 50 && v.s < GS.closure.s1)
            );
            if (opts.length) {
              const l =
                opts.length > 1
                  ? Math.abs(LANES[opts[0]] - GS.x) > Math.abs(LANES[opts[1]] - GS.x)
                    ? opts[0]
                    : opts[1]
                  : opts[0];
              v.lane = l;
              v.cutLane = l;
              v.blinkT = 0.9;
              if (!v.yielded) {
                v.yielded = 1;
                GS.yields = (GS.yields || 0) + 1;
              }
            } else v.boostT = 2.5;
          }
          if (v.boostT > 0) {
            v.boostT -= dt;
            target = Math.max(target, GS.v + 3);
          }
          if (lead && gap < 18) {
            target = Math.min(target, lead.v + (gap - 6) * 0.6);
            if (v.weave && gap < 14) tryLane(v);
          }
          if (v.isRival && lead && gap < 24) tryLane(v);
          v.v = damp(v.v, Math.max(0, target), gap < 6 ? 6 : 1.6, dt);
          const cgap = v.s - S - (12 + v.len) / 2,
            clos = Math.max(0, GS.v - v.v);
          if (
            v.cut === 1 &&
            !GS.horn &&
            cgap > clos * 3.6 + 12 &&
            cgap < 60 &&
            Math.abs(LANES[v.lane] - GS.x) < 3.8 &&
            v.lane !== GS.lane
          ) {
            v.cut = 2;
            v.blinkT = 1.3;
            v.cutLane = GS.lane;
            if (cgap < 40) AU.play('car_horn', 0.55);
          }
          if (v.isRival && !v.fly && Math.abs(cgap) < 14 && GS.time - (v.lastHonk || 0) > 8) {
            v.lastHonk = GS.time;
            AU.play('rival_horn', 0.8);
          }
          if (v.blinkT > 0) {
            v.blinkT -= dt;
            const on = ((v.blinkT * 4) | 0) % 2 === 0;
            v.mesh.userData.bl && (v.mesh.userData.bl.visible = on);
            v.mesh.userData.bl &&
              (v.mesh.userData.bl.position.x =
                Math.sign(LANES[v.cutLane] - v.x) * (v.wid / 2 - 0.08));
            if (v.blinkT <= 0) {
              v.mesh.userData.bl && (v.mesh.userData.bl.visible = false);
              if (
                !laneBusy(v.s, v.cutLane, 9) &&
                (v.cutLane !== GS.lane || cgap > clos * 2.2 + 7)
              ) {
                v.lane = v.cutLane;
              }
            }
          }
          v.s += v.v * dt;
          v.x = damp(
            v.x,
            LANES[v.lane] +
              (v.weave && !v.isRival ? Math.sin(GS.time * 0.7 + v.s * 0.05) * 0.4 : 0),
            v.type === 'motor' ? 3 : 2,
            dt
          );
          if (v.mesh) {
            v.mesh.visible = !(GS.slowT > 0 && GS.heroCr && v.s > GS.heroCr.s - 3);
            v.mesh.position.set(v.x, 0, -(v.s - S));
            v.mesh.rotation.y = clamp((LANES[v.lane] - v.x) * -0.08, -0.25, 0.25);
          }
          busCollide(v);
          nearMissCheck(v);
        }
        for (let i = E.traffic.length - 1; i >= 0; i--) {
          const v = E.traffic[i];
          if (v.s < S - 50 || v.s > S + 520) {
            if (v.isRival) {
              RIVAL.visible = false;
              if (GS.rival === v && !v.won) {
                toast(T('rivalLost'), 'info');
              }
              GS.rival = null;
            } else vehPut(v.type, v.mesh);
            E.traffic.splice(i, 1);
          }
        }
        if (GS.rival) {
          const r = GS.rival;
          if (!r.won && GS.S > r.s + 14 && GS.S - r.s0 > 60) {
            r.won = true;
            const defeatedBoss = bossFor(SAVE.rw || 0);
            requestHighlight(2, { kind: 'boss', name: defeatedBoss.name });
            const pay = defeatedBoss.pay;
            SAVE.rw = (SAVE.rw || 0) + 1;
            scheduleSave();
            addMoney(pay);
            toast(T('rivalWin', fmtRp(pay)), 'good');
            cine('rivalWin', 4, {}, () => !GS.rival || GS.rival.s < GS.S - 18);
            GS.slow = 0.45;
            GS.slowT = 1.1;
            AU.play('win');
            misAdd('m_rival', 1);
            addRep(5);
            r.vd = vMax() * 0.8;
          }
          if (!r.won && GS.S - r.s0 > 1100) {
            r.vd = vMax() * 1.4;
            if (!r.lostCine && r.s - GS.S > 40) {
              r.lostCine = true;
              cine('rivalLost', 3, {}, () => !GS.rival || GS.rival.s - GS.S > 150);
            }
          }
        }
      }
      function tryLane(v) {
        const opts = [v.lane - 1, v.lane + 1].filter(
          (l) =>
            l >= 0 &&
            l <= 2 &&
            !laneBusy(v.s, l, 14) &&
            !(GS.closure && l === 0 && v.s > GS.closure.s0 - 50 && v.s < GS.closure.s1)
        );
        if (opts.length) v.lane = pick(opts);
      }
      function updateStops(dt) {
        const S = GS.S;
        for (const st of E.stops) {
          st.obj.position.set(9.2, 0, -(st.s - S));
          const dm = st.obj.userData.decalMat;
          dm.opacity = 0.75 + Math.sin(GS.time * 4) * 0.15 * (st.done ? 0 : 1);
          if (!st.done && !st.passed && GS.phase === 'play' && S > st.s + 8 && !st.warned) {
            st.warned = true;
            if (GS.riders.some((r) => r.dest === st.ci) || st.waiting.length)
              toast(T('backUp'), 'info');
          }
          if (!st.done && !st.passed && GS.phase === 'play' && S > st.s + 55) {
            st.passed = true;
            if (!st.counted) ((st.counted = true), GS.routeDone++);
            if (st.term) {
              bankShift();
              endShift('passed'); // drove past the terminal: the shift ends without the route bonus
            }
            const missed = GS.riders.filter((r) => r.dest === st.ci);
            if (missed.length && !st.penalized) {
              st.penalized = true;
              addRep(-8);
              toast(T('missed'), 'bad');
              AU.play('bad');
            }
          }
          if (st.passed && S < st.s + 20) st.passed = false;
          if (
            !st.done &&
            GS.phase === 'play' &&
            GS.lane === 2 &&
            Math.abs(GS.x - LANES[2]) < 0.7 &&
            Math.abs(GS.v) < 0.7 &&
            Math.abs(S - st.s) < 7 &&
            !(GS.v < 0 && GS.braking && Math.abs(S - st.s) > 1.4)
          )
            startDock(st);
        }
        for (let i = E.stops.length - 1; i >= 0; i--)
          if (E.stops[i].s < S - 60) {
            freeStop(E.stops[i]);
            E.stops.splice(i, 1);
          }
        for (const g of E.gas) {
          g.obj.position.set(8, 0, -(g.s - S));
          if (
            !g.done &&
            GS.phase === 'play' &&
            GS.lane === 2 &&
            Math.abs(GS.x - LANES[2]) < 0.7 &&
            Math.abs(GS.v) < 0.7 &&
            Math.abs(S - g.s) < 7
          )
            startRefuel(g);
        }
        for (let i = E.gas.length - 1; i >= 0; i--)
          if (E.gas[i].s < S - 60) {
            poolPut('gas', E.gas[i].obj);
            E.gas.splice(i, 1);
          }
      }
      function startDock(st) {
        cine('dock', Infinity);
        st.done = true;
        st.counted = true;
        GS.phase = 'dock';
        GS.v = 0;
        const off = Math.abs(GS.S - st.s);
        const perfect = off < 1.4;
        GS.dock = {
          st,
          t: 0,
          step: 0,
          next: 0.7,
          perfect,
          alight: GS.riders.filter((r) => st.term || r.dest === st.ci),
          mult: perfect ? 1.5 : 1,
        };
        GS.routeDone++;
        ftue('goal', 'stop');
        ftue('progress', GS.routeDone);
        if (st.term) toast(T('lastStop'), 'info');
        AU.play('airbrake');
        setTimeout(() => AU.play('door'), 250);
        addMoney(perfect ? 1500 : 500, 60, 40); // the stop bonus: every stop is a reward, even with nobody to board
        if (perfect) {
          GS.perfect++;
          misAdd('m_perfect', 1);
          addRep(3);
          if (st.penalized) addRep(6);
          toast(T('perfect'), 'perfect');
          AU.play('perfect');
          feel('light');
        } else {
          if (st.penalized) addRep(6);
          toast(T('good'), 'good');
          AU.play('good');
        }
        if (!SAVE.tut.brake) {
          SAVE.tut.brake = 1;
          scheduleSave();
        }
      }
      function startRefuel(g) {
        cine('dock', Infinity);
        g.done = true;
        GS.phase = 'dock';
        GS.v = 0;
        GS.dock = { gas: g, t: 0 };
        AU.play('airbrake');
        AU.play('fuel');
        toast(T('refuel'), 'info');
      }
      function updateDock(dt) {
        const d = GS.dock;
        d.t += dt;
        const door = BUS.userData.door;
        const open = d.gas
          ? 0
          : clamp(d.t / 0.4, 0, 1) * (d.closing ? clamp(1 - (d.t - d.closeT) / 0.4, 0, 1) : 1);
        door.position.z = -4.6 + open * 1.05;
        door.position.x = 1.265 + open * 0.06;
        if (d.gas) {
          GS.fuel = Math.min(100, GS.fuel + dt * 45);
          if (GS.fuel >= 100 && d.t > 1.6) {
            toast(T('full_tank'), 'good');
            AU.play('tank_full');
            GS.lowFuelWarned = false;
            endDock();
          }
          return;
        }
        const st = d.st,
          S = GS.S,
          doorS = S + 4.6 - 0.5,
          doorX = GS.x + 1.9;
        if (d.t > d.next && !d.closing) {
          if (d.alight.length) {
            const r = d.alight.shift();
            const rIdx = GS.riders.indexOf(r);
            if (rIdx >= 0) GS.riders.splice(rIdx, 1);
            UI.seats();
            const pay =
              Math.round(
                ((3000 + r.dist * 1.6) * d.mult * (r.vip ? 3 : 1) * (1 + SAVE.up.tip * 0.12)) / 100
              ) * 100;
            r.dist = 0;
            addMoney(pay, 60, 40);
            AU.play('cash');
            GS.delivered++;
            misAdd('m_pass', 1);
            driverLevel();
            toast(T('fare', fmtRp(pay)), 'money');
            const c = charTake('off', STOP_COLORS[st.ci], false);
            if (c) {
              c.x = doorX;
              c.s = doorS;
              c.st = 'walk';
              c.tx = 9.6;
              c.ts = st.s + (R() - 0.5) * 6;
              c.spd = 1.6;
              c.after = 'wave';
              c.faceAfter = -Math.PI / 2;
              c.leaveT = 4;
            }
            d.next = d.t + 0.5;
          } else if (st.waiting.length) {
            if (GS.riders.length >= capacity()) {
              toast(T('busFull'), 'bad');
              st.waiting.forEach((c) => {
                c.st = 'idle';
              });
              st.waiting = [];
              d.next = d.t + 0.2;
            } else {
              const c = st.waiting.shift();
              c.st = 'walk';
              c.tx = doorX;
              c.ts = doorS;
              c.spd = c.vip ? 3 : 5 + R() * 2; // a brisk boarding: the dock never feels like waiting (FTUE dead_gap)
              c.after = 'gone';
              c.after2 = 'idle';
              charJump(c);
              FX.confetti(c.side * 7.5, 1.25, -(c.s - GS.S), 3, [0xffd23f, 0xfff0a8, 0xffffff]);
              c.tag.visible = false;
              GS.riders.push({ dest: c.dest, dist: 0, vip: !!c.vip });
              UI.seats();
              addMoney(c.vip ? 2500 : 500, 60, 40); // the flat boarding fare, half when stepping on, half at the door (the distance fare is paid at the drop-off)
              AU.play('coin', 0.6);
              d.next = d.t + 0.45;
              d.boarded = (d.boarded || 0) + 1;
            }
          } else if (
            st.term ||
            !CH.active.some(
              (c) =>
                c.st === 'walk' &&
                Math.abs(c.s - doorS) < 6 &&
                c.after === 'gone' &&
                c.kind === 'wait'
            )
          ) {
            d.closing = true;
            d.closeT = d.t;
            AU.play('door');
            if (d.boarded) toast(T('board', d.boarded), 'info');
          }
        }
        if (d.closing && d.t - d.closeT > 0.55) endDock();
      }
      function endDock() {
        if (CINE.k === 'dock') CINE.k = null;
        const d = GS.dock;
        if (d && d.st) {
          GS.riders = d.st.term ? [] : GS.riders.filter((r) => r.dest !== d.st.ci);
        }
        GS.phase = 'play';
        GS.dock = null;
        BUS.userData.door.position.set(1.265, 1.7, -4.6);
        UI.seats();
        if (d && d.st) bankShift(); // run-safe: fares are banked + the score submitted at every stop (round end)
        if (d && d.st && d.st.term) return endShift('route');
        if (d && d.st && GS.routeDone < GS.routeLen)
          UI.banner(T('stopN', GS.routeDone + 1, GS.routeLen), 'map');
        coinLine(GS.S + 5, 2); // a departure line right in front of the doors: the drive resumes with a reward
      }
      function updateCrowds(dt) {
        const S = GS.S;
        for (const cr of E.crowds) {
          cr.banner.position.set(cr.side * 9.6, 0, -(cr.s - S + 2));
          cr.banner.rotation.y = cr.side > 0 ? Math.PI + 0.95 : -0.95;
          const rel = cr.s - S;
          if (rel < 65 && rel > 22 && !cr.called && GS.phase === 'play') {
            cr.called = true;
            AU.play('kids_call', 0.85);
            if (GS.firstDrive && !GS.firstTeloletCue) {
              GS.firstTeloletCue = true;
              GS.firstTeloletAt = performance.now();
              GS.firstTeloletGameTime = GS.time;
              if (!GS.horn) AU.hornPreview(SAVE.horn);
              AU.play('cheer', 0.55);
              FX.wave(1);
              FX.music(rel, 2, 1);
            }
          }
          const inZone = rel < 48 && rel > -14 && !cr.done;
          if (inZone && GS.horn && GS.phase === 'play') {
            cr.level = Math.min(12, cr.level + dt * 2.6);
            const li = Math.floor(cr.level);
            if (li > cr.lvlInt) {
              cr.lvlInt = li;
              const pay = 250 * li;
              addMoney(pay);
              AU.play('coin');
              if (li >= 2) AU.play('cheer', Math.min(1.1, 0.5 + li / 8));
              UI.combo(li);
              GS.comboBest = Math.max(GS.comboBest, li);
              if (GS.comboBest > (SAVE.bestCombo || 0)) {
                SAVE.bestCombo = GS.comboBest;
                scheduleSave();
              }
              misAdd('m_combo', li, true);
              FX.confetti(cr.side * 8, 3, -(cr.s - S), Math.min(64, 24 + li * 4));
              FX.wave(li);
              FX.music(cr.side * 8, Math.min(5, 1 + Math.floor(li / 2)), li);
              if (li >= 3) cr.heroReady = true;
              if (li >= 5) requestHighlight(1, { kind: 'combo', combo: GS.comboBest });
            }
            for (const k of cr.kids) {
              if (k.st !== 'cheer' && k.st !== 'chase') {
                k.st = 'cheer';
                k.gest = '';
              }
              k.hype = Math.min(1.4, 0.4 + cr.level * 0.12);
            }
            if (li >= 4 && !cr.chased) {
              cr.chased = true;
              cr.kids.forEach((k, j) => {
                if (j % 2 === 0) {
                  k.st = 'chase';
                  k.ct = 2.2 + R() * 0.8;
                  k.cspd = 5.2 + R() * 1.2;
                  k.home = k.face;
                  k.x = cr.side * 7.6;
                }
              });
            }
            if (!SAVE.tut.tel) {
              SAVE.tut.tel = 1;
              scheduleSave();
            }
          }
          /* cinematic: fire when the bus is close enough that kids + bus fit in one frame */
          if (!cr.heroFired && rel < 16 && rel > -4 && GS.phase === 'play' && cr.kids.length) {
            /* every "Om Telolet Om" crowd gets its cinematic, honked or not */
            GS.invuln = Math.max(GS.invuln, 1.9);
            cr.heroFired = true;
            GS.lastHero = GS.time;
            GS.slow = 0.45;
            GS.slowT = 6; /* safety cap; normally ends when the bus has passed the kids */
            GS.heroCr = cr;
            UI.chant();
            AU.duckMusic(0.04, 0.08);
            AU.play('cheer', 1);
            FX.confetti(cr.side * 8, 3.5, -(cr.s - S), 90);
          }
          if (GS.heroCr === cr && (rel < -10 || GS.slowT <= 0.05)) {
            GS.slowT = 0;
            GS.heroCr = null;
            AU.unduckMusic(0.6);
          }
          if (!cr.done && rel < -14) {
            cr.done = true;
            for (const k of cr.kids)
              if (k.st === 'chase') {
                k.st = 'wave';
                k.face = k.home;
              }
            if (GS.heroCr === cr) GS.heroCr = null;
            if (cr.lvlInt >= 1)
              (addRep(Math.min(6, 1 + cr.lvlInt)), addMoney(1000 * cr.lvlInt, 220, 40)); // the kids tip the TELOLET
            for (const k of cr.kids) if (k.st === 'cheer') k.st = 'wave';
          }
        }
        for (let i = E.crowds.length - 1; i >= 0; i--)
          if (E.crowds[i].s < S - 50) {
            freeCrowd(E.crowds[i]);
            E.crowds.splice(i, 1);
          }
      }
      function updateProps(dt) {
        const S = GS.S;
        for (const c of E.cones) {
          c.mesh.position.set(c.x, 0, -(c.s - S));
          if (
            GS.invuln <= 0 &&
            Math.abs(c.s - S) < 6.4 &&
            Math.abs(c.x - GS.x) < 1.5 &&
            GS.phase === 'play'
          ) {
            GS.invuln = 1;
            feel('heavy');
            GS.v *= 0.6;
            addRep(-6);
            AU.play('cone');
            toast(T('crash'), 'bad');
            c.s -= 1e4;
          }
        }
        for (let i = E.cones.length - 1; i >= 0; i--)
          if (E.cones[i].s < S - 40) {
            poolPut('cone', E.cones[i].mesh);
            E.cones.splice(i, 1);
          }
        if (GS.closure && S > GS.closure.s1 + 20) GS.closure = null;
        for (const h of E.holes) {
          h.mesh.position.set(h.x, 0.03, -(h.s - S));
          if (
            !h.hit &&
            Math.abs(h.s - (S - 3.9)) < 0.8 &&
            Math.abs(h.x - GS.x) < 1.6 &&
            GS.phase === 'play'
          ) {
            h.hit = true;
            feel('heavy');
            BUS.userData.bump = 1;
            addRep(-4);
            AU.play('pothole');
            vib(25);
            toast(T('bumpy'), 'bad');
          }
        }
        for (let i = E.holes.length - 1; i >= 0; i--)
          if (E.holes[i].s < S - 40) {
            poolPut('hole', E.holes[i].mesh);
            E.holes.splice(i, 1);
          }
        for (let i = E.gantries.length - 1; i >= 0; i--) {
          const g = E.gantries[i];
          g.obj.position.set(0, 0, -(g.s - S));
          g.obj.visible = g.s - S < VIEW_AHEAD && g.s - S > -40;
          if (!g.shown && S > g.s) {
            g.shown = true;
            GS.camLift = 1;
            cine('welcome', 2.0);
            UI.banner(T('welcome', T(BIOME_KEY[g.bm])), 'map');
            AU.play('swoosh');
            addMoney(2000, 160, 40); // a new zone pays a welcome bonus (FTUE payoff between 2 and 4 min)
            ftue('payoff', 'zone');
          }
          if (g.s < S - 60) {
            poolPut('gantry', g.obj);
            E.gantries.splice(i, 1);
          }
        }
      }
      function stickerTick() {
        const tod = GS.dayT;
        const got = stickersEarned({
          shifts: SAVE.shifts,
          combo: Math.max(GS.comboBest || 0, SAVE.bestCombo || 0),
          near: GS.nearN || 0,
          chain: GS.nmChain || 0,
          rw: SAVE.rw || 0,
          rain: GS.phase === 'play' && GS.wet > 0.5,
          night: GS.phase === 'play' && tod > 0.66 && tod < 0.92,
          perfect: SAVE.stats.perfect + (GS.perfect || 0),
          km: SAVE.stats.km + (GS.phase === 'over' ? 0 : GS.S),
          earn: GS.earn,
          route: GS.overReason === 'route',
          event: GS.phase === 'play' && liveEvent(),
          have: SAVE.stk,
        });
        if (!got.length) return;
        for (const k of got) SAVE.stk.push(k);
        const st = STICKERS.find((x) => x[0] === got[0]);
        toast(st[1] + ' ' + T('newStk', T(got[0])), 'good');
        AU.play('win', 0.6);
        scheduleSave();
      }
      function gameStep(dt) {
        const S0 = GS.S;
        GS.time += dt;
        if ((GS.stkT = (GS.stkT || 0) - dt) <= 0) ((GS.stkT = 1), stickerTick());
        if (GS.phase === 'play') {
          const rain = GS.wet > 0.5;
          const acc = 4.6,
            dec = (11 + SAVE.up.brake * 1.6) * (rain ? 0.78 : 1);
          /* brake; keep holding while stopped = reverse (max 4.5 m/s) so a missed stop can be reached again */
          if (GS.braking) {
            if (GS.v > 0) {
              GS.v = Math.max(0, GS.v - dec * dt);
              GS.revHold = 0;
            } else {
              GS.revHold = (GS.revHold || 0) + dt;
              if (GS.revHold > 0.35) GS.v = Math.max(-4.5, GS.v - 3.2 * dt);
            }
          } else if (GS.v < 0) GS.v = Math.min(0, GS.v + 9 * dt);
          else
            GS.v = Math.min(
              vMax(),
              GS.v + acc * dt * (GS.v < 6 ? 1.3 : 1) * (GS.invuln > 0 ? 1.7 : 1)
            ); // back up to speed fast after a bump
          if (GS.v < -0.3 && (GS.beepT = (GS.beepT || 0) - dt) <= 0) {
            GS.beepT = 0.55;
            AU.play('beep');
          }
          GS.S += GS.v * dt;
          const fRate =
            (typeof window !== 'undefined' &&
              window.gameConfig &&
              window.gameConfig.fuelConsumption) ||
            1;
          GS.fuel -= (Math.abs(GS.v) * dt * fRate) / (58 * (1 + SAVE.up.tank * 0.25));
          if (GS.fuel < 25 && !GS.lowFuelWarned) {
            GS.lowFuelWarned = true;
            toast(T('lowFuel'), 'bad');
            AU.play('alert');
          }
          if (GS.fuel <= 0) {
            GS.fuel = 0;
            endShift('outFuel');
          }
          if (GS.rep <= 0) endShift('outRep');
          for (const r of GS.riders) r.dist += Math.max(0, GS.v) * dt;
          if (GS.time - (GS.lastHit || -99) > 10) {
            GS.regen = (GS.regen || 0) + dt;
            if (GS.regen > 6) {
              GS.regen = 0;
              addRep(1);
            }
          }
        } else if (GS.phase === 'dock') updateDock(dt);
        else if (GS.phase === 'over') {
          GS.v = Math.max(0, GS.v - 8 * dt);
          GS.S += GS.v * dt;
          GS.overT += dt;
          if (GS.overT > (GS.overReason === 'route' ? 0.7 : 1.4) && !GS.resultsShown) {
            GS.resultsShown = true;
            showResults();
          }
        }
        {
          /* critically damped spring = S-curve lane change (no snap, no overshoot) */
          const kk = GS.wet > 0.5 ? 4.6 : 7.2,
            h = Math.min(dt, 0.05);
          GS.xv = (GS.xv || 0) + (kk * kk * (LANES[GS.lane] - GS.x) - 2 * kk * (GS.xv || 0)) * h;
          GS.x += GS.xv * h;
        }
        GS.invuln = Math.max(0, GS.invuln - dt);
        GS.shake = Math.max(0, GS.shake - dt * 2.2);
        GS.camLift = Math.max(0, GS.camLift - dt * 0.7);
        const S = GS.S;
        /* scheduled spawns */
        if (GS.phase !== 'over') {
          const ahead = S + 380;
          if (ahead >= GS.nextStopS && GS.stopsMade < GS.routeLen) {
            for (let g = 0; g < 8 && momentNear(GS.nextStopS, 170, 'stop'); g++) GS.nextStopS += 60;
            spawnStop(GS.nextStopS);
            GS.nextStopS += (SAVE.shifts === 0 ? 300 : 380) + R() * 160;
          }
          if (S + 95 >= GS.nextCoinS) spawnCoins(); // a line of road coins every 25-37 m, placed 95 m ahead (lanes fit the road as it is now)
          if (ahead >= GS.nextGasS) {
            let s = GS.nextGasS;
            if (stopNear(s, 110)) s += 130;
            for (let g = 0; g < 8 && momentNear(s, 170, 'stop'); g++) s += 60;
            spawnGas(s);
            GS.nextGasS = s + 2000 + R() * 600;
            if (GS.nextStopS < s + 110 && GS.nextStopS > s - 110) GS.nextStopS = s + 130;
          }
          if (ahead >= GS.nextCrowdS) {
            let s = GS.nextCrowdS;
            const first = GS.crowdFirst;
            GS.crowdFirst = false;
            for (
              let g = 0;
              g < 10 &&
              !first &&
              (stopNear(s, 170) ||
                Math.abs(GS.nextStopS - s) < 170 ||
                Math.abs(GS.nextGasS - s) < 170 ||
                gantryNear(s, 170));
              g++
            )
              s += 60;
            spawnCrowd(s);
            GS.nextCrowdS = s + 360 + R() * 280;
          }
          if (!GS.rival && S >= GS.nextRivalS) {
            if (eventWindowBusy(S) || S > GS.nextEventS - 150) GS.nextRivalS = S + 60;
            else {
              spawnRival();
              UI.banner(T('boss', bossFor(SAVE.rw || 0).name), 'bus');
              GS.nextRivalS = S + 520 + R() * 280;
            }
          }
          if (S >= GS.nextEventS && eventWindowBusy(S)) GS.nextEventS = S + 60;
          if (S >= GS.nextEventS) {
            startEvent();
            GS.nextEventS = S + 650 + R() * 350;
          }
          const tDens =
            (typeof window !== 'undefined' &&
              window.gameConfig &&
              window.gameConfig.trafficDensity) ||
            1;
          // PC.md 1: pacing director, traffic is up to 60% sparser in the first 20 s of a session and back to normal by 90 s
          const gap =
            Math.max(16, (46 - S / 260) / Math.max(0.3, tDens)) * (1 + 0.6 * pacing(playT).protect);
          while (S + 360 >= GS.nextSpawnS) {
            if (E.traffic.length < Math.round(24 * tDens)) spawnVehicle(GS.nextSpawnS + 20, false);
            GS.nextSpawnS += gap * (0.7 + R() * 0.6);
          }
          const bi = Math.floor((S + VIEW_AHEAD) / W.seqLen) + 1;
          if (bi > GS.lastBiomeIdx) {
            for (let k = GS.lastBiomeIdx + 1; k <= bi; k++) placeGantry(k);
            GS.lastBiomeIdx = bi;
          }
        }
        if (GS.rainT > 0) GS.rainT -= dt;
        GS.wet = damp(GS.wet, GS.rainT > 0 ? 1 : 0, 0.8, dt);
        updateTraffic(dt);
        updateStops(dt);
        updateCoins(dt);
        updateCrowds(dt);
        updateProps(dt);
        if (!(GS.dailyRouteActive && GS.dailyRoute && GS.dailyRoute.night)) GS.dayT = (GS.dayT + dt / 260) % 1;
        G.uWind.value = GS.time * 0.72;
        if (GS.phase === 'play' && S - S0 > 0) {
          if (S > (SAVE.bestDist || 0)) SAVE.bestDist = Math.round(S);
        }
      }
      function endShift(reason) {
        if (GS.phase === 'over') return;
        const routePay = dailyRoutePayout(SAVE.drPaid, GS.dailyRoute);
        if (reason === 'route' && MODE !== 'edit' && routePay) {
          SAVE.drPaid = routePay.day;
          SAVE.coins += routePay.coins;
          SAVE.total += routePay.coins;
          GS.dailyBonus = routePay.coins;
          scheduleSave();
          persistNow();
          toast(T('dailyRouteBonus', fmtRp(routePay.coins)), 'good');
        }
        CINE.k = null;
        cine('over', Infinity);
        GS.phase = 'over';
        GS.overReason = reason;
        GS.overT = 0;
        GS.resultsShown = false;
        GS.horn = false;
        GS.braking = false;
        AU.hornStop();
        UI.setHorn(false);
        UI.setBrake(false);
        if (reason === 'route')
          (addMoney(2000 * GS.routeLen, 160, 40),
            AU.play('perfect'),
            FX.confetti(GS.x, 3.9, -4.5, 120),
            feel('finisher'));
        // route bonus
        else (AU.play('bad'), vib([60, 40, 60]));
      }
      function showResults() {
        const earn = Math.round(GS.earn),
          isBest = earn > SAVE.best;
        SAVE.pend = 0; // banked for good now
        if (GS.overReason === 'route')
          (ftue('win', GS.routeLen), SAVE.shifts >= 1 && ftue('payoff', 'route')); // the next route is one stop longer
        else ftue('fail', GS.overReason);
        if (isBest && SAVE.shifts > 0) ftue('payoff', 'best');
        SAVE.coins += earn;
        SAVE.total += earn;
        SAVE.shifts++;
        if (isBest) SAVE.best = earn;
        if (GS.S > (SAVE.bestDist || 0)) SAVE.bestDist = Math.round(GS.S);
        if (GS.comboBest > (SAVE.bestCombo || 0)) SAVE.bestCombo = GS.comboBest;
        SAVE.stats.km += Math.round(GS.S);
        try {
          stickerTick();
        } catch (e) {}
        SAVE.stats.riders += GS.delivered;
        SAVE.stats.perfect += GS.perfect;
        const kmDone = Math.floor(GS.S / 1000);
        if (kmDone > 0) misAdd('m_dist', kmDone);
        persistNow();
        const topScore = Math.max(earn, SAVE.best || 0);
        if (topScore > 0) submitScore(topScore);
        AU.engineStop();
        AU.setRoadNoise(0, 0);
        AU.setRain(0);
        UI.results({
          earn,
          isBest,
          km: GS.S,
          riders: GS.delivered,
          perfect: GS.perfect,
          combo: GS.comboBest,
          reason: GS.overReason,
        });
      }

      /* ---------- RENDER LOOP, CAMERA, BUS ANIMATION, PERF WATCHDOG ---------- */
      const V3 = { a: null, b: null, c: null };
      const CAM = { pos: null, look: null, fov: 56, bend: 0 };
      let TITLE_KIDS = [];
      function busAnim(dt) {
        const u = BUS.userData,
          b = u.body;
        const vx = (GS.x - (u.px ?? GS.x)) / Math.max(dt, 1e-4);
        u.px = GS.x;
        u.roll = damp(u.roll || 0, clamp(-vx * 0.03, -0.08, 0.08), 6, dt);
        const pitchT =
          GS.braking && GS.v > 0.5
            ? 0.035
            : GS.phase === 'play' && GS.v < vMax() - 0.5 && !GS.braking
              ? -0.012
              : 0;
        u.pitch = damp(u.pitch || 0, pitchT, 5, dt);
        u.bump = Math.max(0, (u.bump || 0) - dt * 3);
        b.rotation.z = u.roll;
        b.rotation.x = u.pitch + Math.sin(GS.time * 30) * 0.012 * u.bump;
        b.rotation.y = clamp(vx * -0.012, -0.05, 0.05);
        b.position.y =
          Math.sin(GS.time * 11.3) * 0.012 * Math.min(1, GS.v / 10) +
          Math.abs(Math.sin(GS.time * 25)) * 0.06 * u.bump;
        for (const w of u.wheels) w.rotation.x -= (GS.v * dt) / 0.55;
        const chg = GS.lane !== undefined && Math.abs(GS.x - LANES[GS.lane]) > 0.25;
        const on = chg && ((GS.time * 3.2) | 0) % 2 === 0;
        const dir = Math.sign(LANES[GS.lane] - GS.x);
        u.blinkers[0].material.color.setHex(on && dir < 0 ? 0xffb020 : 0x6a4a20);
        u.blinkers[1].material.color.setHex(on && dir > 0 ? 0xffb020 : 0x6a4a20);
        u.M.tail.color.setHex(GS.braking || GS.phase === 'dock' ? 0xff3524 : 0x8a1f18);
        if (chg && on !== u.lastBlink) {
          u.lastBlink = on;
          if (on) AU.play('blink');
        }
        const hp = GS.horn ? 1 + Math.sin(GS.time * 40) * 0.06 : 1;
        for (const h of u.horns) h.scale.set(hp, 1, hp);
        BUS.position.set(GS.x, 0, 0);
        GS.hitBlink = Math.max(0, (GS.hitBlink || 0) - dt);
        BUS.visible = !(GS.hitBlink > 0) || Math.floor(GS.hitBlink * 14) % 2 === 0;
        if (HEAD) {
          HEAD.material.opacity = 0.07 * G.night;
          HEAD.visible = G.night > 0.05;
        }
      }
      function rivalAnim(dt) {
        if (!RIVAL.visible || !GS.rival) return;
        for (const w of RIVAL.userData.wheels) w.rotation.x -= (GS.rival.v * dt) / 0.55;
        const f = GS.rival.fly;
        RIVAL.position.set(GS.rival.x, f ? f.y : 0, -(GS.rival.s - GS.S));
        if (f) RIVAL.rotation.set(f.ax, f.ay, f.az);
        else RIVAL.rotation.set(0, 0, 0);
      }
      /* hero shot: frame every kid of the crowd AND the whole bus. Direction fixed (ahead of crowd, opposite side, raised),
   distance found by binary search so all points project inside the safe area between HUD top and control pads */
      const HERO_FOV = 55;
      let HCAM = null;
      const HPTS = [];
      const _hv = { c: null, d: null, p: null };
      function heroFrame(cr) {
        if (!HCAM) {
          HCAM = new THREE.PerspectiveCamera(HERO_FOV, 720 / 1280, 0.3, 700);
          for (let i = 0; i < 40; i++) HPTS.push(new THREE.Vector3());
          _hv.c = new THREE.Vector3();
          _hv.d = new THREE.Vector3();
          _hv.p = new THREE.Vector3();
        }
        let n = 0;
        const S = GS.S;
        for (const k of cr.kids) {
          if (!k.busy || n > 30) continue;
          const z = -(k.s - S),
            h = 1.75 * k.g.scale.x;
          HPTS[n++].set(k.x, 0.05, z);
          HPTS[n++].set(k.x, h + 0.2, z);
        }
        for (const sx of [-1.3, 1.3])
          for (const sz of [-6.1, 6.1]) {
            HPTS[n++].set(GS.x + sx, 0, sz);
            HPTS[n++].set(GS.x + sx, 3.8, sz);
          }
        const c = _hv.c.set(0, 0, 0);
        let mnx = 1e9,
          mxx = -1e9,
          mny = 1e9,
          mxy = -1e9,
          mnz = 1e9,
          mxz = -1e9;
        for (let i = 0; i < n; i++) {
          const p = HPTS[i];
          mnx = Math.min(mnx, p.x);
          mxx = Math.max(mxx, p.x);
          mny = Math.min(mny, p.y);
          mxy = Math.max(mxy, p.y);
          mnz = Math.min(mnz, p.z);
          mxz = Math.max(mxz, p.z);
        }
        c.set((mnx + mxx) / 2, (mny + mxy) / 2, (mnz + mxz) / 2);
        const d = _hv.d.set(cr.side * 0.22, 0.2, -0.95).normalize();
        let lo = 3,
          hi = 90;
        for (let it = 0; it < 9; it++) {
          const m = (lo + hi) / 2;
          HCAM.position.copy(c).addScaledVector(d, m);
          HCAM.lookAt(c);
          HCAM.updateMatrixWorld();
          HCAM.matrixWorldInverse.copy(HCAM.matrixWorld).invert();
          let ok = true;
          for (let i = 0; i < n && ok; i++) {
            const p = _hv.p.copy(HPTS[i]).applyMatrix4(HCAM.matrixWorldInverse);
            if (p.z > -0.5) {
              ok = false;
              break;
            }
            p.applyMatrix4(HCAM.projectionMatrix);
            if (p.x < -0.86 || p.x > 0.86 || p.y < -0.5 || p.y > 0.56) ok = false;
          }
          if (ok) hi = m;
          else lo = m;
        }
        const m = hi * 1.04;
        return [c.x + d.x * m, c.y + d.y * m, c.z + d.z * m, c.x, c.y, c.z];
      }
      /* ---------- CINEMATICS: one director for every key moment (hard cut in, hard cut out, never through the bus) ---------- */
      const CINE = { k: null, t: 0, dur: 0, d: {}, key: '' };
      /* cine(kind, maxDuration, data, until): runs until the moment is over (until() true) or the cap is reached */
      function cine(kind, dur, data, until) {
        if (GS.slowT > 0 && GS.heroCr) return;
        if (CINE.k === 'dock' && kind !== 'dock') return;
        CINE.k = kind;
        CINE.t = 0;
        CINE.dur = dur;
        CINE.d = data || {};
        CINE.until = until || null;
        if (isFinite(dur) && kind !== 'start' && kind !== 'over')
          GS.invuln = Math.max(GS.invuln, dur + 0.4);
      }
      function cineShot(o) {
        const k = CINE.k,
          p = isFinite(CINE.dur) ? clamp(CINE.t / CINE.dur, 0, 1) : 0,
          bx = GS.x;
        if (k === 'start') {
          const e = smooth(p),
            a = lerp(-2.3, 0, e),
            r = lerp(16, 17.5, e);
          o.px = bx + Math.sin(a) * r * 0.9;
          o.py = lerp(3.4, 7.4, e);
          o.pz = Math.cos(a) * r;
          o.lx = bx;
          o.ly = lerp(1.8, 0, e);
          o.lz = lerp(0, -22, e);
          o.fov = lerp(48, 56, e);
          return;
        }
        if (k === 'dock') {
          const gas = GS.dock && GS.dock.gas;
          o.px = bx + 3.1;
          o.py = gas ? 3.6 : 2.9;
          o.pz = gas ? -15 : -13.5;
          o.lx = bx + (gas ? 2.6 : 2.2);
          o.ly = 1.5;
          o.lz = gas ? -1 : -3;
          o.fov = 52;
          return;
        }
        if (k === 'crash') {
          const v = CINE.d.v,
            vz = v ? -(v.s - GS.S) : -8,
            vx = v ? v.x : bx,
            sd = vx >= bx ? 1 : -1;
          o.px = bx - sd * 5.5;
          o.py = 3.2;
          o.pz = vz + 11;
          o.lx = (vx + bx) / 2;
          o.ly = 1.4 + (v && v.fly ? v.fly.y * 0.5 : 0);
          o.lz = vz - 1;
          o.fov = 52;
          return;
        }
        if (k === 'rivalIn') {
          const r = GS.rival,
            rz = r ? -(r.s - GS.S) : 12,
            rx = r ? r.x : bx - 3.5,
            sd = rx < bx ? -1 : 1;
          o.px = rx + sd * 4.2;
          o.py = 2.4;
          o.pz = Math.min(rz, 0) - 13;
          o.lx = (rx + bx) / 2;
          o.ly = 1.6;
          o.lz = Math.min(rz, 4) + 2;
          o.fov = 54;
          return;
        }
        if (k === 'rivalLost') {
          const r = GS.rival,
            rz = r ? -(r.s - GS.S) : -60;
          o.px = bx * 0.5;
          o.py = 11;
          o.pz = 12;
          o.lx = r ? r.x : bx;
          o.ly = 1;
          o.lz = rz;
          o.fov = 52;
          return;
        }
        if (k === 'rivalWin') {
          const r = GS.rival,
            rz = r ? -(r.s - GS.S) : 8;
          o.px = bx - 9.5;
          o.py = 2.6;
          o.pz = rz / 2 - 3;
          o.lx = bx - 1;
          o.ly = 1.8;
          o.lz = rz / 2;
          o.fov = 50;
          return;
        }
        if (k === 'welcome') {
          const e = smooth(p);
          o.px = bx * 0.5;
          o.py = lerp(9, 20, e);
          o.pz = lerp(14, 26, e);
          o.lx = bx;
          o.ly = 0;
          o.lz = lerp(-30, -70, e);
          o.fov = 58;
          return;
        }
        if (k === 'preview') {
          o.px = bx * 0.5;
          o.py = 15;
          o.pz = 16;
          o.lx = bx * 0.5;
          o.ly = 0;
          o.lz = -80;
          o.fov = 55;
          return;
        }
        if (k === 'over') {
          const a = CINE.t * 0.35 + 0.6;
          o.px = bx + Math.sin(a) * 15;
          o.py = 4.6;
          o.pz = Math.cos(a) * 15;
          o.lx = bx;
          o.ly = 1.6;
          o.lz = 0;
          o.fov = 50;
          return;
        }
      }
      const _co = { px: 0, py: 0, pz: 0, lx: 0, ly: 0, lz: 0, fov: 56 };
      /* no vehicle may block a cinematic: hide any non-subject vehicle between the camera and the bus / look target / subject */
      function segD(cp, tx, ty, tz, x, y, z) {
        const dx = tx - cp.x,
          dy = ty - cp.y,
          dz = tz - cp.z,
          L = dx * dx + dy * dy + dz * dz || 1;
        const t = clamp(((x - cp.x) * dx + (y - cp.y) * dy + (z - cp.z) * dz) / L, 0, 1);
        if (t > 0.97) return 1e9;
        const ex = cp.x + dx * t - x,
          ey = cp.y + dy * t - y,
          ez = cp.z + dz * t - z;
        return Math.sqrt(ex * ex + ey * ey + ez * ez);
      }
      function clearShot(cp, on) {
        if (!on) return;
        const subj = CINE.d && CINE.d.v,
          riv = GS.rival;
        const tg = [
          [GS.x, 1.5, 0],
          [CAM.look.x, CAM.look.y, CAM.look.z],
        ];
        if (subj) tg.push([subj.x, 1, -(subj.s - GS.S)]);
        if (riv && /^rival/.test(CINE.key)) tg.push([riv.x, 1.5, -(riv.s - GS.S)]);
        for (const v of E.traffic) {
          if (!v.mesh || v === subj || (v === riv && /^rival/.test(CINE.key))) continue;
          const x = v.x,
            z = -(v.s - GS.S),
            rr = Math.max(v.wid, 1.2) / 2 + 0.9 + (v.len || 4) * 0.25;
          for (const q of tg)
            if (segD(cp, q[0], q[1], q[2], x, 1.2, z) < rr) {
              v.mesh.visible = false;
              break;
            }
        }
      }
      function updateCamera(dt, rdt) {
        const c = G.cam;
        if (window.__camOv) {
          const o = window.__camOv;
          c.position.set(o[0], o[1], o[2]);
          c.lookAt(o[3], o[4], o[5]);
          c.fov = o[6] || 40;
          c.updateProjectionMatrix();
          return;
        }
        let px,
          py,
          pz,
          lx,
          ly,
          lz,
          fov = 56;
        if (GS.phase === 'title' || GS.phase === 'boot') {
          const a = GS.time * 0.12;
          px = GS.x + 7.8 + Math.sin(a) * 1.2;
          py = 3.3 + Math.sin(a * 0.7) * 0.25;
          pz = -18.5 + Math.cos(a) * 1.0;
          lx = GS.x - 1.2;
          ly = 0.9;
          lz = -0.5;
          fov = 46;
        } else {
          px = GS.x * 0.6;
          py = 7.4 + GS.camLift * 1.8;
          pz = 17.5 - GS.v * 0.06;
          lx = GS.x * 0.75;
          ly = 0;
          lz = -22;
          fov = 54 + GS.v * 0.4;
          if (GS.phase === 'dock') {
            px += 2.2;
            lx += 1.2;
            py -= 0.6;
          }
          if (GS.slowT > 0 && GS.heroCr) {
            const f = heroFrame(GS.heroCr);
            px = f[0];
            py = f[1];
            pz = f[2];
            lx = f[3];
            ly = f[4];
            lz = f[5];
            fov = HERO_FOV;
          }
          if (GS.phase === 'over') {
            px += 3;
            py += 1.2;
            pz += 3;
          }
        }
        const k =
          GS.phase === 'title' ? 3 : CINE.k === 'start' ? 20 : GS.slowT > 0 ? 8 : CINE.k ? 6 : 4.2;
        let cineKey = '';
        const heroNow = GS.slowT > 0 && !!GS.heroCr;
        if (CINE.k && !heroNow && GS.phase !== 'title' && GS.phase !== 'boot') {
          if (GS.phase !== 'pause') CINE.t += rdt;
          let ended = isFinite(CINE.dur) && CINE.t >= CINE.dur;
          if (!ended && CINE.until && CINE.t > 0.35) {
            try {
              ended = !!CINE.until();
            } catch (e) {
              ended = true;
            }
          }
          if (!ended && CINE.k !== 'start' && CINE.k !== 'over' && CINE.k !== 'dock')
            GS.invuln = Math.max(GS.invuln, 0.35);
          if (ended) CINE.k = null;
          else {
            cineShot(_co);
            if (_co.py < 8) _co.px = clamp(_co.px, -6.8, 6.8);
            px = _co.px;
            py = _co.py;
            pz = _co.pz;
            lx = _co.lx;
            ly = _co.ly;
            lz = _co.lz;
            fov = _co.fov;
            cineKey = CINE.k;
          }
        }
        if (cineKey !== CINE.key) {
          CINE.key = cineKey;
          if (!(cineKey === '' && CINE.lastKey === 'start')) {
            CAM.pos.set(px, py, pz);
            CAM.look.set(lx, ly, lz);
            c.fov = fov;
            c.updateProjectionMatrix();
          }
          CINE.lastKey = cineKey;
        }
        const heroOn = GS.slowT > 0 && !!GS.heroCr;
        if (heroOn !== CAM.hero) {
          CAM.hero = heroOn;
          CAM.pos.set(px, py, pz);
          CAM.look.set(lx, ly, lz);
          c.fov = fov;
          c.updateProjectionMatrix();
        }
        CAM.pos.x = damp(CAM.pos.x, px, k, rdt);
        CAM.pos.y = damp(CAM.pos.y, py, k, rdt);
        CAM.pos.z = damp(CAM.pos.z, pz, k, rdt);
        CAM.look.x = damp(CAM.look.x, lx, k, rdt);
        CAM.look.y = damp(CAM.look.y, ly, k, rdt);
        CAM.look.z = damp(CAM.look.z, lz, k, rdt);
        c.position.copy(CAM.pos);
        if (GS.shake > 0) {
          const s = GS.shake * 0.35;
          c.position.x += (R() - 0.5) * s;
          c.position.y += (R() - 0.5) * s;
        }
        c.lookAt(CAM.look);
        clearShot(c.position, heroNow || !!cineKey);
        const nf = damp(c.fov, fov, 3, rdt);
        if (Math.abs(nf - c.fov) > 0.02) {
          c.fov = nf;
          c.updateProjectionMatrix();
        }
      }
      function updateEnv(dt) {
        const S = GS.S,
          bm = biomeAt(S);
        const bendT =
          (Math.sin(S / 260) * 0.0009 + Math.sin(S / 97 + 1.3) * 0.00035) *
          (bm === 'mount' ? 1.9 : bm === 'city' ? 0.6 : 1);
        CAM.bend = damp(CAM.bend, GS.phase === 'title' ? 0 : bendT, 1.5, dt);
        G.uBend.value.x = CAM.bend;
        G.roadTex.offset.y = (S / 20) % 1;
        applyTOD(GS.dayT, GS.wet > 0.3);
        G.mats.road.roughness = lerp(0.88, 0.32, GS.wet);
        G.mats.road.color.setScalar(lerp(1, 0.72, GS.wet));
        G.sky.position.copy(G.cam.position);
        G.clouds.position.set(G.cam.position.x * 0.9 + Math.sin(GS.time * 0.01) * 30, 0, 0);
        G.rain.visible = GS.wet > 0.02;
        if (G.rain.visible) {
          G.rain.material.uniforms.t.value = GS.time;
          G.rain.material.uniforms.op.value = GS.wet * 0.32;
          G.rain.position.set(GS.x, 0, 0);
        }
        AU.setRain(GS.wet);
        AU.setRoadNoise(GS.v, GS.wet);
        const sd = G.sky.material.uniforms.sunDir.value;
        G.sun.position.set(GS.x + sd.x * 45, 8 + Math.max(sd.y, 0.25) * 40, sd.z * 30 - 4);
        G.sun.target.position.set(GS.x, 0, -6);
        updateChunks(S);
        if (AU.eng) AU.engineSet(GS.v, GS.braking ? 0 : GS.v < vMax() - 0.5 ? 1 : 0.3);
        if (AU.hornOn) AU.hornUpdate();
      }
      /* frame pacing: hold 60 fps by scaling ONLY the render resolution.
         It settles in the first seconds, then stays put (hysteresis + cooldown) and can climb back,
         so quality never collapses mid-shift and nothing is ever recompiled while driving. */
      const PERF = { ew: 16.7, scale: 1, fx: 1, slow: 0, fast: 0, cool: 0, warm: 0, shadow: 1024 };
      function setRenderScale(s) {
        s = clamp(s, 0.62, 1);
        if (Math.abs(s - PERF.scale) < 0.03) return false;
        PERF.scale = s;
        G.bbW = Math.round((720 * s) / 2) * 2;
        G.bbH = Math.round((1280 * s) / 2) * 2;
        G.renderer.setSize(G.bbW, G.bbH, false);
        PERF.cool = 1.5;
        blog('render scale ' + s.toFixed(2));
        return true;
      }
      function perfTick(ms) {
        if (window.__noPerf) return;
        if (GS.phase !== 'play' && GS.phase !== 'dock') {
          PERF.slow = PERF.fast = 0;
          return;
        }
        const f = Math.min(ms, 60),
          dt = f / 1000;
        PERF.warm += dt;
        if (PERF.warm < 1.2) return; /* ignore start-up jank (audio, first cinematic) */
        PERF.ew += (f - PERF.ew) * 0.12;
        // Shed burst particles first; only lower render resolution if frame time stays high.
        if (PERF.ew > 18.2) PERF.fx = Math.max(0.35, PERF.fx - dt * 0.65);
        else if (PERF.ew < 15 && PERF.fast > 2) PERF.fx = Math.min(1, PERF.fx + dt * 0.12);
        if (PERF.cool > 0) {
          PERF.cool -= dt;
          PERF.slow = PERF.fast = 0;
          return;
        }
        if (PERF.ew > 17.6) {
          PERF.slow += dt;
          PERF.fast = 0;
        } else if (PERF.ew < 14) {
          PERF.fast += dt;
          PERF.slow = 0;
        } else {
          PERF.slow = Math.max(0, PERF.slow - dt);
          PERF.fast = Math.max(0, PERF.fast - dt);
        }
        const quick = PERF.warm < 6;
        if (PERF.slow > (quick ? 0.6 : 2)) {
          PERF.slow = 0;
          if (!setRenderScale(PERF.scale - (quick ? 0.12 : 0.08)) && PERF.shadow > 512) {
            PERF.shadow = 512;
            G.sun.shadow.mapSize.set(512, 512);
            if (G.sun.shadow.map) {
              G.sun.shadow.map.dispose();
              G.sun.shadow.map = null;
            }
            PERF.cool = 1.5;
          }
        } else if (PERF.fast > 6 && PERF.scale < 1) {
          PERF.fast = 0;
          setRenderScale(PERF.scale + 0.06);
        }
      }
      let lastT = 0,
        frame = 0,
        running = false;
      function loop(now) {
        requestAnimationFrame(loop);
        const ms = lastT ? now - lastT : 16.7;
        lastT = now;
        let rdt = Math.min(ms / 1000, 0.1);
        if (window.__stepMode) rdt = window.__freeze ? 0.0001 : 1 / 60;
        if (GS.phase === 'pause') {
          if (++frame % 8 === 0) G.renderer.render(G.scene, G.cam); // PC.md 31: a paused game draws 1 frame in 8
          return;
        }
        let dt = rdt;
        if (GS.slowT > 0) {
          GS.slowT -= rdt;
          dt = rdt * GS.slow;
        }
        if (GS.stop > 0) ((GS.stop -= rdt), (dt = 0)); // PC.md 22: hitstop first, then slow-mo, one gate
        if (GS.phase === 'play' || GS.phase === 'dock' || GS.phase === 'over')
          ((playT += rdt), gameStep(dt));
        else {
          GS.time += dt;
          if (!(GS.dailyRouteActive && GS.dailyRoute && GS.dailyRoute.night)) GS.dayT = (GS.dayT + dt / 400) % 1;
          if (GS.phase === 'title' && (GS.titleT = (GS.titleT || 0) + dt) > 3.2) {
            GS.titleT = 0;
            FX.confetti(GS.x, 3.9, -4.5, 26);
          }
        }
        busAnim(dt);
        rivalAnim(dt);
        updateChars(dt, GS.S);
        FX.update(dt);
        updateEnv(dt);
        updateCamera(dt, rdt);
        if (window.__noRender) {
          const n = window.__simN || 1;
          for (let i = 1; i < n; i++) {
            if (GS.phase === 'play' || GS.phase === 'dock' || GS.phase === 'over') gameStep(dt);
            busAnim(dt);
            updateChars(dt, GS.S);
            updateEnv(dt);
          }
        } else {
          G.renderer.render(G.scene, G.cam);
          if (GS.snapReq) takeSnap();
        }
        if (++frame % 3 === 0) UI.hud();
        perfTick(ms);
        engineRumble(rdt);
        speedFx();
      }
      function requestHighlight(priority, meta) {
        if ((GS.snapDone || 0) >= priority || (GS.snapReq || 0) > priority) return;
        if (priority > (GS.snapReq || 0) || !GS.snapReqMeta) {
          GS.snapReq = priority;
          GS.snapReqMeta = meta;
        } else if (priority === 1 && GS.snapReqMeta.kind === 'combo') {
          GS.snapReqMeta.combo = Math.max(GS.snapReqMeta.combo || 0, meta.combo || 0);
        }
      }
      function shareHighlight() {
        const l = L();
        if (!GS.snap || !l || typeof l.share !== 'function') return toast(T('shareUnavailable'), 'bad');
        const meta = GS.snapShareMeta || { kind: 'combo', combo: GS.comboBest || 5 };
        const text = meta.kind === 'boss' ? T('shareBoss', meta.name) : T('shareCombo', meta.combo || GS.comboBest || 5);
        try {
          const result = l.share({ title: T('shareTitle'), text });
          if (result && typeof result.catch === 'function') result.catch(() => toast(T('shareUnavailable'), 'bad'));
        } catch (e) {
          toast(T('shareUnavailable'), 'bad');
        }
      }
      /* highlight photo: grabbed right after render (same task, so no preserveDrawingBuffer needed); shown on the results card */
      function takeSnap() {
        const pri = GS.snapReq;
        GS.snapReq = 0;
        if ((GS.snapDone || 0) >= pri) return;
        try {
          const src = G.renderer.domElement,
            c = document.createElement('canvas');
          c.width = 135;
          c.height = 240;
          const sw = src.width,
            sh = src.height,
            k = Math.min(sw / 135, sh / 240);
          c.getContext('2d').drawImage(src, (sw - 135 * k) / 2, (sh - 240 * k) / 2, 135 * k, 240 * k, 0, 0, 135, 240);
          GS.snap = c.toDataURL('image/jpeg', 0.7);
          GS.snapShareMeta = GS.snapReqMeta || { kind: 'combo', combo: GS.comboBest || 5 };
          GS.snapReqMeta = null;
          GS.snapDone = pri;
        } catch (e) {}
      }
      /* engine rumble: a soft continuous buzz while driving, rising with speed */
      let rumbleT = 0,
        rumbleOn = false;
      function engineRumble(rdt) {
        const want = GS.phase === 'play' && vibOk && SAVE.vib && GS.v > 1;
        try {
          if (want) {
            rumbleT -= rdt;
            if (rumbleT <= 0 || !rumbleOn) {
              rumbleT = 1.5;
              rumbleOn = true;
              lib.haptics.start({ intensity: 0.08 + 0.22 * clamp(GS.v / vMax(), 0, 1), sharpness: 0.15 });
            }
          } else if (rumbleOn) {
            rumbleOn = false;
            lib.haptics.stop();
          }
        } catch (e) {}
      }
      /* speed lines: fade in near top speed and on near-miss chains */
      let spdEl = null,
        spdO = -1;
      function speedFx() {
        if (!spdEl) spdEl = document.getElementById('speedfx');
        if (!spdEl) return;
        const on = GS.phase === 'play' && !CINE.k;
        const r = on ? clamp((GS.v / vMax() - 0.82) / 0.18, 0, 1) : 0;
        const chain = on && GS.time - (GS.nmT || -99) < 1.2 ? 0.5 : 0;
        const o = Math.round(Math.min(0.6, r * 0.4 + chain) * 20) / 20;
        if (o !== spdO) ((spdO = o), (spdEl.style.opacity = o));
        const ro = GS.phase === 'play' || GS.phase === 'dock' ? (GS.wet > 0.4 ? 0.8 : 0) : 0;
        if (ro !== rainO) {
          rainO = ro;
          const re = document.getElementById('rainfx');
          re && (re.style.opacity = ro);
        }
      }
      let rainO = -1;

      /* ---------- UI (DOM, logical 400 wide, one transform scale) ---------- */
      const ICON = {
        horn: '<svg viewBox="0 0 48 48"><path d="M6 20h6l18-10v28L12 28H6z" fill="currentColor"/><path d="M34 16c3 2 4 5 4 8s-1 6-4 8M38 11c5 3 7 8 7 13s-2 10-7 13" stroke="currentColor" stroke-width="3.2" fill="none" stroke-linecap="round"/><rect x="11" y="28" width="5" height="9" rx="1.5" fill="currentColor"/></svg>',
        brake:
          '<svg viewBox="0 0 48 48"><rect x="11" y="8" width="26" height="30" rx="6" fill="none" stroke="currentColor" stroke-width="3.4"/><path d="M16 15h16M16 21h16M16 27h16" stroke="currentColor" stroke-width="3" stroke-linecap="round"/><path d="M20 38v5h8v-5" fill="currentColor"/></svg>',
        pause:
          '<svg viewBox="0 0 48 48"><rect x="13" y="11" width="7" height="26" rx="2" fill="currentColor"/><rect x="28" y="11" width="7" height="26" rx="2" fill="currentColor"/></svg>',
        bus: '<svg viewBox="0 0 48 48"><rect x="9" y="6" width="30" height="32" rx="6" fill="currentColor"/><rect x="13" y="11" width="22" height="12" rx="2" fill="#fff" opacity=".85"/><circle cx="16" cy="31" r="2.6" fill="#fff"/><circle cx="32" cy="31" r="2.6" fill="#fff"/><rect x="12" y="37" width="6" height="6" rx="1.5" fill="currentColor"/><rect x="30" y="37" width="6" height="6" rx="1.5" fill="currentColor"/></svg>',
        trophy:
          '<svg viewBox="0 0 48 48"><path d="M14 7h20v10c0 7-4 12-10 12S14 24 14 17z" fill="currentColor"/><path d="M14 11H7c0 7 3 10 8 10M34 11h7c0 7-3 10-8 10" stroke="currentColor" stroke-width="3" fill="none"/><rect x="21" y="28" width="6" height="7" fill="currentColor"/><rect x="14" y="35" width="20" height="6" rx="2" fill="currentColor"/></svg>',
        list: '<svg viewBox="0 0 48 48"><rect x="9" y="6" width="30" height="36" rx="5" fill="none" stroke="currentColor" stroke-width="3.4"/><path d="M15 17l3 3 6-6M15 29l3 3 6-6" stroke="currentColor" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M28 18h6M28 30h6" stroke="currentColor" stroke-width="3" stroke-linecap="round"/></svg>',
        gear: '<svg viewBox="0 0 48 48"><path d="M24 4l4 5 6-2 1 6 6 2-2 6 5 3-5 4 2 6-6 1-1 6-6-2-4 5-4-5-6 2-1-6-6-1 2-6-5-4 5-3-2-6 6-2 1-6 6 2z" fill="currentColor"/><circle cx="24" cy="24" r="7" fill="#fff"/></svg>',
        fuel: '<svg viewBox="0 0 48 48"><rect x="8" y="8" width="20" height="34" rx="3" fill="currentColor"/><rect x="12" y="12" width="12" height="9" rx="1.5" fill="#fff"/><path d="M28 16h5l5 6v14a3 3 0 0 1-6 0V26h-4" stroke="currentColor" stroke-width="3" fill="none" stroke-linejoin="round"/></svg>',
        star: '<svg viewBox="0 0 48 48"><path d="M24 4l6 13 14 1-11 9 4 14-13-8-13 8 4-14L4 18l14-1z" fill="currentColor"/></svg>',
        close:
          '<svg viewBox="0 0 48 48"><path d="M13 13l22 22M35 13L13 35" stroke="currentColor" stroke-width="5" stroke-linecap="round"/></svg>',
        hand: '<svg viewBox="0 0 48 48"><path d="M18 26V9a3.5 3.5 0 0 1 7 0v12l1-1a3.4 3.4 0 0 1 5 1l1 1a3.4 3.4 0 0 1 5 1l1 1a3.4 3.4 0 0 1 5 2v9c0 7-5 11-11 11h-4c-4 0-7-2-9-5l-7-10a3.3 3.3 0 0 1 5-4z" fill="#fff" stroke="#1b2430" stroke-width="2.4" stroke-linejoin="round"/></svg>',
        seat: '<svg viewBox="0 0 24 24"><path d="M6 3h8a2 2 0 0 1 2 2v9H8a2 2 0 0 1-2-2z" fill="currentColor"/><path d="M5 15h13v3H5z" fill="currentColor"/><path d="M7 18v3M16 18v3" stroke="currentColor" stroke-width="2"/></svg>',
        note: '<svg viewBox="0 0 48 48"><path d="M18 34V10l20-5v24" stroke="currentColor" stroke-width="3.4" fill="none"/><ellipse cx="13" cy="35" rx="6" ry="5" fill="currentColor"/><ellipse cx="33" cy="30" rx="6" ry="5" fill="currentColor"/></svg>',
        speaker:
          '<svg viewBox="0 0 48 48"><path d="M8 18h8l11-9v30l-11-9H8z" fill="currentColor"/><path d="M32 17c2 2 3 4 3 7s-1 5-3 7M37 12c4 3 6 7 6 12s-2 9-6 12" stroke="currentColor" stroke-width="3" fill="none" stroke-linecap="round"/></svg>',
        phone:
          '<svg viewBox="0 0 48 48"><rect x="15" y="6" width="18" height="36" rx="4" fill="currentColor"/><rect x="18" y="11" width="12" height="22" rx="1" fill="#fff"/><path d="M8 17v14M40 17v14" stroke="currentColor" stroke-width="3" stroke-linecap="round"/></svg>',
        globe:
          '<svg viewBox="0 0 48 48"><circle cx="24" cy="24" r="17" fill="none" stroke="currentColor" stroke-width="3.2"/><path d="M7 24h34M24 7c-6 6-6 28 0 34M24 7c6 6 6 28 0 34" stroke="currentColor" stroke-width="3" fill="none"/></svg>',
        coin: '<svg viewBox="0 0 48 48"><circle cx="24" cy="24" r="18" fill="#f2b632" stroke="#b37a10" stroke-width="3"/><text x="24" y="31" text-anchor="middle" font-size="18" font-weight="800" fill="#7a4d00" font-family="Baloo 2,sans-serif">Rp</text></svg>',
        pin: '<svg viewBox="0 0 48 48"><path d="M24 4c8 0 14 6 14 14 0 10-14 26-14 26S10 28 10 18c0-8 6-14 14-14z" fill="currentColor"/><circle cx="24" cy="18" r="5.5" fill="#fff"/></svg>',
        rain: '<svg viewBox="0 0 48 48"><path d="M14 26a9 9 0 0 1 1-18 12 12 0 0 1 22 4 7 7 0 0 1-1 14z" fill="currentColor"/><path d="M16 32l-3 8M25 32l-3 8M34 32l-3 8" stroke="currentColor" stroke-width="3" stroke-linecap="round"/></svg>',
        cone: '<svg viewBox="0 0 48 48"><path d="M20 6h8l9 32H11z" fill="currentColor"/><path d="M16 22h16M14 30h20" stroke="#fff" stroke-width="3.4"/><rect x="7" y="38" width="34" height="5" rx="2" fill="currentColor"/></svg>',
        truck:
          '<svg viewBox="0 0 48 48"><rect x="4" y="12" width="26" height="20" rx="2" fill="currentColor"/><path d="M30 18h8l6 7v7H30z" fill="currentColor"/><circle cx="12" cy="35" r="4.5" fill="currentColor" stroke="#fff" stroke-width="2"/><circle cx="36" cy="35" r="4.5" fill="currentColor" stroke="#fff" stroke-width="2"/></svg>',
        vip: '<svg viewBox="0 0 48 48"><path d="M6 36l4-22 9 9 5-13 5 13 9-9 4 22z" fill="currentColor"/><rect x="6" y="37" width="36" height="5" rx="2" fill="currentColor"/></svg>',
        hole: '<svg viewBox="0 0 48 48"><ellipse cx="24" cy="28" rx="18" ry="10" fill="currentColor"/><path d="M10 20l6 3M38 19l-5 4M24 12v6" stroke="currentColor" stroke-width="3" stroke-linecap="round"/></svg>',
        map: '<svg viewBox="0 0 48 48"><path d="M6 12l12-5 12 5 12-5v29l-12 5-12-5-12 5z" fill="currentColor"/><path d="M18 7v29M30 12v29" stroke="#fff" stroke-width="2.4"/></svg>',
      };
      const $ = (s, r = document) => r.querySelector(s);
      function el(tag, cls, html) {
        const e = document.createElement(tag);
        if (cls) e.className = cls;
        if (html !== undefined) e.innerHTML = html;
        return e;
      }
      function tap(e, fn) {
        e.addEventListener('pointerdown', (ev) => {
          ev.stopPropagation();
          e._pd = true;
          e.classList.add('down');
          try {
            e.setPointerCapture(ev.pointerId);
          } catch (x) {}
        });
        e.addEventListener('pointerup', (ev) => {
          ev.stopPropagation();
          e.classList.remove('down');
          if (e._pd) {
            e._pd = false;
            const r = e.getBoundingClientRect();
            if (
              ev.clientX >= r.left &&
              ev.clientX <= r.right &&
              ev.clientY >= r.top &&
              ev.clientY <= r.bottom
            ) {
              AU.init();
              vibOk = true;
              fn(ev);
            }
          }
        });
        e.addEventListener('pointercancel', () => {
          e._pd = false;
          e.classList.remove('down');
        });
        return e;
      }
      UI = {
        root: null,
        scale: 1,
        toasts: [],
        openPanel: null,
        build() {
          const ui = (this.root = $('#ui'));
          ui.innerHTML = `
  <div id="title" class="layer hide">
   <div class="logo" data-qa-skip><span class="l1">BUS</span><span class="l2">TELOLET</span></div>
   <div class="chips"><div class="chip" id="tBest"></div><div class="chip" id="tWallet"></div></div>
   <div class="evchip hide" id="tEvent"></div>
   <button class="dailyRouteHit" id="tRoute" type="button" aria-pressed="true"><span class="dailyRouteChip"></span></button>
   <div class="tbottom">
    <button class="big play" id="bPlay"><span class="pi">${ICON.bus}</span><span id="tPlay"></span></button>
    <div class="menu4"><button class="mb" id="bGarage">${ICON.bus}<span></span></button><button class="mb" id="bRank">${ICON.trophy}<span></span></button><button class="mb" id="bMis">${ICON.list}<span></span><i class="dot hide" id="misDot"></i></button><button class="mb" id="bSet">${ICON.gear}<span></span></button></div>
    <div class="langs" id="langs"></div>
   </div>
  </div>
  <div id="hud" class="layer hide">
   <div class="top">
    <div class="money" id="hMoney"></div>
    <div class="stars" id="hStars"></div>
    <button class="round sm" id="bPause">${ICON.pause}</button>
   </div>
   <div class="row2">
    <div class="fuel"><span class="fi">${ICON.fuel}</span><div class="fbar"><i id="hFuel"></i></div></div>
    <div class="next" id="hNext"><span class="dotc" id="hNextC"></span><span id="hNextT"></span></div>
   </div>
   <div class="seats" id="hSeats"></div>
   <div class="banner hide" id="hBanner"><span class="bi" id="hBannerI"></span><span id="hBannerT"></span></div>
   <div class="toasts" id="hToasts"></div>
   <div class="combo hide" id="hCombo"></div>
   <div class="chant hide" id="hChant"></div>
   <div class="hint hide" id="hHint"><div class="hand">${ICON.hand}</div><div class="ht" id="hHintT"></div><div class="gb"><i id="hBar"></i></div><div class="chev" id="hChev">›››</div></div>
   <div class="ctrls" dir="ltr">
    <button class="pad horn" id="bHorn">${ICON.horn}<span id="tHorn"></span></button>
    <div class="dist" id="hDist"></div>
    <button class="pad brake" id="bBrake">${ICON.brake}<span id="tBrake"></span></button>
   </div>
  </div>
  <div id="rainfx"></div>
  <div id="speedfx"></div>
  <div id="flash"></div>
  <div id="modal" class="layer hide"><div class="panel" id="panel"><button class="x" id="bX">${ICON.close}</button><div class="pbody" id="pbody" data-native-touch></div></div></div>
  <div id="floats"></div>`;
          tap($('#bPlay'), () => startPlay());
          tap($('#tRoute'), () => {
            SAVE.drOn = SAVE.drOn === 0 ? 1 : 0;
            scheduleSave();
            AU.play('ui');
            this.titleInfo();
          });
          // a tap anywhere on the title = DRIVE (first feed tap must start play); buttons/languages keep their own action
          let tDown = null;
          $('#title').addEventListener('pointerdown', (ev) => {
            tDown = [ev.clientX, ev.clientY];
          });
          $('#title').addEventListener('pointerup', (ev) => {
            const d = tDown;
            tDown = null;
            if (!d || GS.phase !== 'title' || ev.target.closest('button, #langs')) return;
            if (Math.hypot(ev.clientX - d[0], ev.clientY - d[1]) > 14) return;
            AU.init();
            vibOk = true;
            startPlay();
          });
          tap($('#bGarage'), () => this.panel('garage'));
          tap($('#bRank'), () => this.panel('rank'));
          tap($('#bMis'), () => this.panel('mis'));
          tap($('#bSet'), () => this.panel('set'));
          tap($('#bPause'), () => pauseGame());
          tap($('#bX'), () => this.close());
          const modal = $('#modal');
          modal.addEventListener('pointerdown', (e) => {
            if (e.target === modal) {
              e.stopPropagation();
              modal._pd = true;
            }
          });
          modal.addEventListener('pointerup', (e) => {
            if (e.target === modal && modal._pd) this.close();
            modal._pd = false;
          });
          const hold = (b, on, off) => {
            b.addEventListener('pointerdown', (e) => {
              e.stopPropagation();
              AU.init();
              vibOk = true;
              try {
                b.setPointerCapture(e.pointerId);
              } catch (x) {}
              on();
            });
            for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture'])
              b.addEventListener(ev, (e) => {
                e.stopPropagation();
                off();
              });
          };
          hold(
            $('#bHorn'),
            () => hornDown(),
            () => hornUp()
          );
          hold(
            $('#bBrake'),
            () => brakeDown(),
            () => brakeUp()
          );
          /* swipe anywhere: short flick or 22px drag = 1 lane; keep dragging 56px more = next lane;
             vertical-dominant moves ignored; quick tap on the left/right third also steers */
          let sw = null;
          const SC = () => window.__uiScale || 1;
          ui.addEventListener('pointerdown', (e) => {
            if (GS.phase !== 'play' && GS.phase !== 'dock') return;
            sw = {
              x0: e.clientX,
              y0: e.clientY,
              ax: e.clientX,
              t0: performance.now(),
              n: 0,
              moved: false,
              id: e.pointerId,
            };
            AU.init();
            vibOk = true;
          });
          ui.addEventListener('pointermove', (e) => {
            if (!sw || e.pointerId !== sw.id) return;
            const dx = (e.clientX - sw.ax) / SC(),
              tx = (e.clientX - sw.x0) / SC(),
              ty = (e.clientY - sw.y0) / SC();
            if (Math.abs(tx) > 8 || Math.abs(ty) > 8) sw.moved = true;
            if (Math.abs(tx) < Math.abs(ty) * 1.1) return;
            const need = sw.n === 0 ? 22 : 56,
              dt = performance.now() - sw.t0;
            if (
              Math.abs(dx) > need ||
              (sw.n === 0 && Math.abs(dx) > 12 && Math.abs(dx) / Math.max(dt, 1) > 0.45)
            ) {
              laneMove(Math.sign(dx));
              sw.ax = e.clientX;
              sw.n++;
              vib(8);
            }
          });
          const endS = (e) => {
            if (
              sw &&
              e &&
              e.type === 'pointerup' &&
              !sw.moved &&
              sw.n === 0 &&
              performance.now() - sw.t0 < 220 &&
              GS.phase === 'play'
            ) {
              const r = ui.getBoundingClientRect(),
                fx = (e.clientX - r.left) / r.width;
              if (fx < 0.33) laneMove(-1);
              else if (fx > 0.67) laneMove(1);
            }
            sw = null;
          };
          ui.addEventListener('pointerup', endS);
          ui.addEventListener('pointercancel', endS);
          window.addEventListener('keydown', (e) => {
            if (e.repeat) return;
            const k = e.key.toLowerCase();
            if (k === 'arrowleft' || k === 'a') {
              laneMove(-1);
              e.preventDefault();
            }
            if (k === 'arrowright' || k === 'd') {
              laneMove(1);
              e.preventDefault();
            }
            if (k === ' ' || k === 'h' || k === 'arrowup' || k === 'w') {
              AU.init();
              hornDown();
              e.preventDefault();
            }
            if (k === 'arrowdown' || k === 's') {
              brakeDown();
              e.preventDefault();
            }
            if (k === 'escape' || k === 'p') {
              e.preventDefault();
              if (UI.openPanel === 'pause') UI.close();
              else pauseGame();
            }
          });
          window.addEventListener('keyup', (e) => {
            const k = e.key.toLowerCase();
            if (k === ' ' || k === 'h' || k === 'arrowup' || k === 'w') {
              hornUp();
              e.preventDefault();
            }
            if (k === 'arrowdown' || k === 's') {
              brakeUp();
              e.preventDefault();
            }
          });
          this.applyLang();
        },
        applyLang() {
          document.documentElement.lang = LANG;
          this.root.setAttribute('dir', LANG === 'ar' ? 'rtl' : 'ltr');
          this.root.classList.toggle('ar', LANG === 'ar');
          this.root.classList.toggle('hi', LANG === 'hi');
          $('#tPlay').textContent = T('play');
          $('#bGarage span').textContent = T('garage');
          $('#bRank span').textContent = T('ranking');
          $('#bMis span').textContent = T('missions');
          $('#bSet span').textContent = T('settings');
          $('#tHorn').textContent = T('telolet');
          $('#tBrake').textContent = T('brake');
          const lw = $('#langs');
          lw.innerHTML = '';
          const order = SAVE.langOrder || [LANG, ...LANG_LIST.filter((l) => l !== LANG)];
          order.slice(1).forEach((l, i) => {
            const b = el('button', 'flag', FLAGS[l]);
            b.setAttribute('aria-label', LANG_NATIVE[l]);
            b.title = LANG_NATIVE[l];
            tap(b, () => setLang(l));
            lw.appendChild(b);
          });
          this.titleInfo();
          if (this.openPanel) this.panel(this.openPanel, true);
          this.seats();
          if (G.scene) for (const g of E.gantries) setGantryText(g.obj, T(BIOME_KEY[g.bm]));
        },
        titleInfo() {
          $('#tBest').innerHTML =
            `<span class="ci">${ICON.trophy}</span><span><b>${T('best')}</b>${fmtRp(SAVE.best)}</span>`;
          $('#tWallet').innerHTML =
            `<span class="ci">${ICON.coin}</span><span><b>${T('wallet')}</b>${fmtRp(SAVE.coins)}</span>`;
          this.misDot();
          const ev = liveEvent(),
            ec = $('#tEvent');
          if (ec) {
            ec.classList.toggle('hide', !ev);
            if (ev) ec.textContent = `${ev[1]} ${T(ev[0])} \u00B7 \u00D7${ev[2]}`;
          }
          const dr = dailyRouteFor(todayKey()),
            routeChip = $('#tRoute'),
            claimed = SAVE.drPaid === dr.day,
            routeOn = SAVE.drOn !== 0,
            reward = claimed ? T('dailyRouteDone') : '+' + fmtRp(dr.bonus);
          if (routeChip) {
            const label = `${dr.emoji} ${T('dailyRoute')} \u00B7 ${T(dr.key)} \u00B7 ${routeOn ? T('dailyRouteOn') + (claimed ? '' : ' ' + reward) : T('dailyRouteOff')}`;
            routeChip.querySelector('.dailyRouteChip').textContent = label;
            routeChip.setAttribute('aria-label', `${T('dailyRouteToggle')}: ${T(dr.key)}, ${routeOn ? reward : T('dailyRouteOff')}`);
            routeChip.setAttribute('aria-pressed', String(routeOn));
            routeChip.title = T('dailyRouteToggle');
            routeChip.dir = LANG === 'ar' ? 'rtl' : 'ltr';
          }
        },
        misDot() {
          const d = $('#misDot');
          if (d) d.classList.toggle('hide', !SAVE.mis.list.some((m) => m.p >= m.n && !m.c));
        },
        show(id) {
          for (const l of ['#title', '#hud']) $(l).classList.toggle('hide', l !== id);
        },
        hud() {
          if (GS.phase !== 'play' && GS.phase !== 'dock' && GS.phase !== 'over') return;
          const m = fmtRp(GS.earn);
          if (this._m !== m) {
            this._m = m;
            $('#hMoney').innerHTML = `<span class="ci">${ICON.coin}</span>${m}`;
          }
          const st = Math.max(0, Math.min(5, Math.ceil(GS.rep / 20 - 0.001)));
          if (this._st !== st) {
            this._st = st;
            $('#hStars').innerHTML = [0, 1, 2, 3, 4]
              .map((i) => `<i class="${i < st ? 'on' : ''}">${ICON.star}</i>`)
              .join('');
          }
          const f = $('#hFuel'),
            fu = Math.round(GS.fuel * 2) / 2,
            lo = GS.fuel < 25;
          if (this._fu !== fu) {
            this._fu = fu;
            f.style.width = fu + '%';
          }
          if (this._lo !== lo) {
            this._lo = lo;
            f.parentNode.classList.toggle('low', lo);
          }
          const nx = E.stops.find((s) => !s.done && !s.passed && s.s > GS.S - 55);
          const nd = nx ? Math.round(nx.s - GS.S) : 0;
          const nt = nx
            ? `${T('next')} ${Math.min(GS.routeDone + 1, GS.routeLen)}/${GS.routeLen} · \u2066${nd < -7 ? '\u21A9 ' : ''}${Math.abs(nd)} m\u2069`
            : T('next');
          if (this._nt !== nt) {
            this._nt = nt;
            $('#hNextT').textContent = nt;
          }
          const nc = nx ? STOP_CSS[nx.ci] : '#9aa4ad';
          if (this._nc !== nc) {
            this._nc = nc;
            $('#hNextC').style.background = nc;
            $('#hNextC').dataset.g = nx ? STOP_GLYPH[nx.ci] : '';
          }
          const d = fmtKm(GS.S);
          if (this._d !== d) {
            this._d = d;
            $('#hDist').textContent = d;
          }
          this.hints();
        },
        seats() {
          const s = $('#hSeats');
          if (!s) return;
          const cap = capacity();
          let h = '';
          for (let i = 0; i < cap; i++) {
            const r = GS.riders[i];
            h += `<i style="color:${r ? (r.vip ? '#ffd24a' : STOP_CSS[r.dest]) : 'rgba(255,255,255,.28)'}"${r && !r.vip ? ` data-g="${STOP_GLYPH[r.dest]}"` : ''}>${ICON.seat}</i>`;
          }
          s.innerHTML = h;
        },
        toast(txt, kind) {
          const box = $('#hToasts');
          const t = el('div', 'toast ' + (kind || ''), txt);
          box.appendChild(t);
          this.toasts.push(t);
          while (this.toasts.length > 3) {
            const o = this.toasts.shift();
            o.remove();
          }
          setTimeout(() => {
            t.classList.add('out');
            setTimeout(() => {
              t.remove();
              const i = this.toasts.indexOf(t);
              if (i >= 0) this.toasts.splice(i, 1);
            }, 300);
          }, 1500);
        },
        banner(txt, icon) {
          const b = $('#hBanner');
          $('#hBannerT').textContent = txt;
          $('#hBannerI').innerHTML = ICON[icon] || ICON.map;
          b.classList.remove('hide', 'in');
          void b.offsetWidth;
          b.classList.add('in');
          clearTimeout(this._bt);
          this._bt = setTimeout(() => b.classList.add('hide'), 2600);
        },
        combo(n) {
          const c = $('#hCombo');
          c.textContent = T('combo', n);
          c.style.color = COMBO_COL[Math.min(n, COMBO_COL.length) - 1];
          if (AU.ctx && SAVE.snd)
            AU.tone(AU.ctx.currentTime, 660 * (1 + 0.08 * Math.min(n, 10)), 0.12, 'triangle', 0.07);
          c.classList.remove('hide', 'pop');
          void c.offsetWidth;
          c.classList.add('pop');
          clearTimeout(this._ct);
          this._ct = setTimeout(() => c.classList.add('hide'), 900);
        },
        chant() {
          const c = $('#hChant');
          c.textContent = T('chant');
          c.classList.remove('hide', 'pop');
          void c.offsetWidth;
          c.classList.add('pop');
          setTimeout(() => c.classList.add('hide'), 1500);
        },
        flash(col) {
          const f = $('#flash');
          f.style.background = col;
          f.classList.remove('on');
          void f.offsetWidth;
          f.classList.add('on');
        },
        floatMoney(n, x, y) {
          const f = el('div', 'fm', `<span class="fmCoin">${ICON.coin}</span><span>\u2066+${fmtRp(n)}\u2069</span>`);
          const left = x !== undefined ? x : 150 + R() * 60,
            top = y !== undefined ? 90 : 380;
          f.style.left = left + 'px';
          f.style.top = top + 'px';
          f.style.setProperty('--dx', 40 - left + 'px');
          f.style.setProperty('--dy', 20 - top + 'px');
          $('#floats').appendChild(f);
          setTimeout(() => f.remove(), 1100);
        },
        setHorn(on) {
          $('#bHorn').classList.toggle('on', on);
        },
        setBrake(on) {
          $('#bBrake').classList.toggle('on', on);
        },
        hints() {
          const h = $('#hHint');
          let show = null,
            bar = -1,
            cueB = false,
            cueH = false;
          const now = performance.now(),
            idle = GS.phase === 'play' && now - (GS.lastIn || now) > 5000;
          if (GS.phase === 'play' && !(GS.slowT > 0) && !CINE.k) {
            const S = GS.S;
            const st = E.stops.find(
              (s) =>
                !s.done &&
                s.s - S < 150 &&
                s.s - S > -55 &&
                (s.waiting.length || GS.riders.some((r) => r.dest === s.ci))
            );
            const gs = GS.fuel < 30 && E.gas.find((g) => !g.done && g.s - S < 220 && g.s - S > -30);
            const cr = E.crowds.find((c) => !c.done && c.s - S < 70 && c.s - S > -10);
            if (cr && !GS.horn) {
              show = ['horn', T('h_tel'), !SAVE.tut.tel];
              cueH = true;
            } else if (
              !GS.horn &&
              E.traffic.some(
                (v) =>
                  !v.isRival &&
                  !v.fly &&
                  v.s - S > 8 &&
                  v.s - S < 40 &&
                  Math.abs(v.x - GS.x) < 2.2 &&
                  v.v < GS.v - 1
              )
            ) {
              show = ['horn', T('h_honk'), !(GS.yields > 0)];
              cueH = true;
            } else if (st) {
              const d = st.s - S;
              if (GS.lane !== 2) show = ['swipeR', T('h_lane'), !SAVE.tut.brake];
              else if (d < -7) {
                show = ['brake', T('backUp'), true];
                cueB = true;
              } else {
                show = ['brake', T('h_brake'), !SAVE.tut.brake];
                bar = 1 - Math.max(0, d) / 150;
                cueB = d < 60;
              }
            } else if (gs) {
              const d = gs.s - S;
              if (GS.lane !== 2) show = ['gas', T('h_gas'), true];
              else {
                show = ['brake', T('h_gas'), false];
                bar = 1 - Math.max(0, d) / 220;
                cueB = d < 60;
              }
            } else if (!SAVE.tut.swipe && S > 20) show = ['swipe', T('h_swipe'), true];
            else if (idle) show = ['swipe', T('h_idle'), true];
            if (show && idle) show[2] = true;
          }
          $('#bBrake').classList.toggle('cue', cueB && !GS.braking);
          $('#bHorn').classList.toggle('cue', cueH);
          if (bar >= 0) $('#hBar').style.width = (clamp(bar, 0, 1) * 100).toFixed(0) + '%';
          // a NEW teaching card (hand) waits until 1.5 s after the previous one (FTUE tip_gap); the plain text line shows meanwhile
          if (
            show &&
            show[2] &&
            !(this._tipped || {})[show[1]] &&
            now - (this._tipT || -9e9) < 1500
          )
            show[2] = false;
          const key = show ? show[0] + show[1] + show[2] + (bar >= 0) : '';
          if (this._hk === key) return;
          this._hk = key;
          if (!show) {
            h.classList.add('hide');
            return;
          }
          h.className = 'hint ' + show[0] + (show[2] ? ' nh' : '') + (bar >= 0 ? ' bar' : '');
          $('#hHintT').textContent = show[1];
          if (
            show[2] &&
            !(this._tipped || (this._tipped = {}))[show[1]] &&
            now - (this._tipT || -9e9) > 1500
          )
            ((this._tipped[show[1]] = 1), (this._tipT = now), ftue('tip', show[0]));
        },
        panel(kind, refresh) {
          this.openPanel = kind;
          const m = $('#modal'),
            b = $('#pbody');
          m.classList.remove('hide');
          m.dataset.kind = kind;
          b.innerHTML = '';
          $('#bX').classList.toggle('hide', kind === 'results');
          if (!refresh) {
            m.classList.remove('in');
            void m.offsetWidth;
            m.classList.add('in');
            AU.play('ui');
          }
          const H = (t) => b.appendChild(el('h2', '', t));
          if (kind === 'garage') {
            H(T('garage'));
            this.garage(b);
          }
          if (kind === 'mis') {
            H(T('daily'));
            ensureMissions();
            for (const [i, ms] of SAVE.mis.list.entries()) {
              const r = el('div', 'mrow');
              const pct = Math.min(1, ms.p / ms.n) * 100;
              r.innerHTML = `<div class="mt">${T(ms.k, ms.n)}</div><div class="mbar"><i style="width:${pct}%"></i></div><div class="mp">${Math.min(ms.p, ms.n)}/${ms.n} · ${fmtRp(ms.r)}</div>`;
              const bt = el(
                'button',
                'sbtn ' + (ms.c ? 'done' : ms.p >= ms.n ? 'go' : 'off'),
                ms.c ? T('claimed') : T('claim')
              );
              if (!ms.c && ms.p >= ms.n)
                tap(bt, () => {
                  ms.c = 1;
                  SAVE.coins += ms.r;
                  ftue('payoff', 'mission');
                  persistNow();
                  AU.play('cash');
                  this.titleInfo();
                  this.panel('mis', true);
                });
              r.appendChild(bt);
              b.appendChild(r);
            }
            H(T('album') + ` <small>${SAVE.stk.length}/${STICKERS.length}</small>`);
            const g = el('div', 'stkgrid');
            for (const [k, e] of STICKERS) {
              const on = SAVE.stk.includes(k);
              g.appendChild(el('div', 'stk' + (on ? ' on' : ''), `<i>${on ? e : '?'}</i><span>${escapeHtml(T(k))}</span>`));
            }
            b.appendChild(g);
          }
          if (kind === 'rank') {
            H(T('ranking'));
            const pb = el(
              'div',
              'stats',
              `<div><span>${T('best')}</span><b>${fmtRp(SAVE.best || 0)}</b></div><div><span>${T('dist')}</span><b>${fmtKm(SAVE.bestDist || 0)}</b></div><div class="wide"><span>${T('bestCombo')}</span><b>x${SAVE.bestCombo || 0}</b></div>`
            );
            b.appendChild(pb);
            const box = el('div', 'rlist', '<div class="spin"></div>');
            b.appendChild(box);
            fetchBoard()
              .then((d) => {
                if (this.openPanel !== 'rank') return;
                if (!d.entries.length) {
                  box.innerHTML = `<p class="muted">${T('noScores')}</p>`;
                  return;
                }
                box.innerHTML =
                  d.entries
                    .map(
                      (e, i) =>
                        `<div class="rrow ${e.me ? 'me' : ''}"><span class="rk">${i + 1}</span><span class="rn" dir="auto">${escapeHtml(e.me ? (PLAYER_NAME || e.name) + ' (' + T('you') + ')' : e.name)}</span><span class="rs">${fmtRp(e.score)}</span></div>`
                    )
                    .join('') +
                  (d.rank > 10 ? `<p class="muted">${T('rank')}: #${d.rank}</p>` : '');
              })
              .catch(() => {
                if (this.openPanel === 'rank') box.innerHTML = `<p class="muted">${T('lbOff')}</p>`;
              });
          }
          if (kind === 'set' || kind === 'pause') {
            H(kind === 'pause' ? T('pause') : T('settings'));
            const tg = (key, label, icon, fn) => {
              const r = el('div', 'srow');
              r.innerHTML = `<span class="si">${ICON[icon]}</span><span class="sl">${label}</span>`;
              const bt = el(
                'button',
                'tog ' + (SAVE[key] ? 'on' : ''),
                SAVE[key] ? T('on') : T('off')
              );
              tap(bt, () => {
                SAVE[key] = SAVE[key] ? 0 : 1;
                fn && fn(SAVE[key]);
                scheduleSave();
                this.panel(kind, true);
              });
              r.appendChild(bt);
              b.appendChild(r);
            };
            tg('snd', T('sound'), 'speaker', (v) => AU.setSnd(v));
            tg('mus', T('music'), 'note', (v) => AU.setMus(v));
            tg('vib', T('vibration'), 'phone');
            if (kind === 'set') {
              b.appendChild(
                el(
                  'div',
                  'shead',
                  `<span class="si">${ICON.globe}</span><span>${T('language')}: ${LANG_NATIVE[LANG]}</span>`
                )
              );
              const lw = el('div', 'langs in');
              b.appendChild(lw);
              const order = SAVE.langOrder || [LANG, ...LANG_LIST.filter((l) => l !== LANG)];
              order.slice(1).forEach((l) => {
                const bt = el('button', 'lang', LANG_NATIVE[l]);
                bt.classList.toggle('ar', l === 'ar');
                tap(bt, () => setLang(l));
                lw.appendChild(bt);
              });
            }
            if (kind === 'pause') {
              const r = el('div', 'brow');
              const a = el('button', 'big', T('resume'));
              tap(a, () => this.close());
              const q = el('button', 'big alt', T('endShift'));
              tap(q, () => {
                this.close();
                endShift('quit');
              });
              r.append(a, q);
              b.appendChild(r);
            }
          }
          if (kind === 'results') this.resultsBody(b);
        },
        close() {
          const m = $('#modal');
          if (m.classList.contains('hide')) return;
          const k = this.openPanel;
          m.classList.add('hide');
          this.openPanel = null;
          AU.play('tap');
          if (k === 'pause' && GS.phase === 'pause') {
            GS.phase = this.pausedFrom || 'play';
            lastT = 0;
            AU.engineStart();
            AU.unduckMusic();
          }
          if (k === 'results') toTitle();
          if (k === 'garage') setLivery(BUS, SAVE.liv);
          if (k === 'garage' && this._fromRes) ((this._fromRes = false), toTitle());
        },
        garage(b) {
          const tabs = el('div', 'tabs');
          const cur = this._gtab || 'liv';
          for (const [k, lab] of [
            ['liv', T('livery') + ' ' + SAVE.ownLiv.length + '/' + LIVERIES.length],
            ['horn', T('horn') + ' ' + SAVE.ownHorn.length + '/' + HORN_PRICE.length],
            ['up', T('upgrade')],
          ]) {
            const t = el('button', 'tab ' + (k === cur ? 'on' : ''), lab);
            tap(t, () => {
              this._gtab = k;
              this.panel('garage', true);
            });
            tabs.appendChild(t);
          }
          b.appendChild(tabs);
          b.appendChild(
            el('div', 'wallet', `<span class="ci">${ICON.coin}</span>${fmtRp(SAVE.coins)}`)
          );
          const grid = el('div', 'grid');
          b.appendChild(grid);
          const buyBtn = (owned, inUse, price, onBuy, onUse) => {
            const evOnly = !isFinite(price);
            const bt = el(
              'button',
              'sbtn ' + (inUse ? 'done' : owned ? 'go' : SAVE.coins >= price ? 'buy' : 'off'),
              inUse
                ? T('inUse')
                : owned
                  ? T('use')
                  : evOnly
                    ? '\u{1F389} ' + T('evOnly')
                    : `${T('buy')} · ${fmtRp(price)}`
            );
            tap(bt, () => {
              if (inUse) return;
              if (!owned && evOnly) {
                this.toastPanel(T('evOnly'));
                AU.play('ui');
                return;
              }
              if (owned) {
                onUse();
              } else if (SAVE.coins >= price) {
                SAVE.coins -= price;
                onBuy();
                ftue('buy', 'look');
                AU.play('cash');
              } else {
                this.toastPanel(T('notEnough'));
                AU.play('bad');
                return;
              }
              persistNow();
              this.titleInfo();
              this.panel('garage', true);
            });
            return bt;
          };
          if (cur === 'liv')
            LIVERIES.forEach((L, i) => {
              const c = el('div', 'card');
              const hx = (n) => '#' + n.toString(16).padStart(6, '0');
              c.innerHTML = `<div class="sw" style="background:linear-gradient(180deg,${hx(L[1])} 0 46%,${hx(L[2])} 46% 56%,${hx(L[0])} 56% 100%)"></div><div class="cn">${LIV_NAMES[i][LI()]}</div>`;
              c.appendChild(
                buyBtn(
                  SAVE.ownLiv.includes(i),
                  SAVE.liv === i,
                  L[4],
                  () => {
                    SAVE.ownLiv.push(i);
                    SAVE.liv = i;
                    setLivery(BUS, i);
                  },
                  () => {
                    SAVE.liv = i;
                    setLivery(BUS, i);
                  }
                )
              );
              tap(c.querySelector('.sw'), () => setLivery(BUS, i));
              grid.appendChild(c);
            });
          if (cur === 'horn')
            HORN_NAMES.forEach((N, i) => {
              const c = el('div', 'card');
              c.innerHTML = `<div class="hi2">${ICON.horn}</div><div class="cn">${N[LI()]}</div>`;
              const tb = el('button', 'sbtn test', T('test'));
              tap(tb, () => AU.hornPreview(i));
              c.appendChild(tb);
              c.appendChild(
                buyBtn(
                  SAVE.ownHorn.includes(i),
                  SAVE.horn === i,
                  HORN_PRICE[i],
                  () => {
                    SAVE.ownHorn.push(i);
                    SAVE.horn = i;
                  },
                  () => {
                    SAVE.horn = i;
                  }
                )
              );
              grid.appendChild(c);
            });
          if (cur === 'up') {
            grid.classList.add('one');
            for (const [k, lab, icon] of [
              ['tank', T('u_tank'), 'fuel'],
              ['brake', T('u_brake'), 'brake'],
              ['cap', T('u_cap'), 'seat'],
              ['tip', T('u_tip'), 'coin'],
            ]) {
              const lv = SAVE.up[k];
              const price =
                lv === 0 ? 25000 : Math.round((60000 * Math.pow(lv + 1, 1.5)) / 1000) * 1000; // FTUE: the first level is buyable after shift 1
              const r = el('div', 'urow');
              r.innerHTML = `<span class="si">${ICON[icon]}</span><div class="ul"><div>${lab}</div><div class="pips">${[0, 1, 2, 3, 4].map((i) => `<i class="${i < lv ? 'on' : ''}"></i>`).join('')}</div></div>`;
              const bt =
                lv >= 5
                  ? el('button', 'sbtn done', T('max'))
                  : el('button', 'sbtn ' + (SAVE.coins >= price ? 'buy' : 'off'), fmtRp(price));
              if (lv < 5)
                tap(bt, () => {
                  if (SAVE.coins < price) {
                    this.toastPanel(T('notEnough'));
                    AU.play('bad');
                    return;
                  }
                  SAVE.coins -= price;
                  SAVE.up[k]++;
                  ftue('buy', k);
                  AU.play('cash');
                  persistNow();
                  this.titleInfo();
                  this.panel('garage', true);
                });
              r.appendChild(bt);
              grid.appendChild(r);
            }
          }
        },
        toastPanel(t) {
          const p = $('#panel');
          let n = p.querySelector('.ptoast');
          if (!n) {
            n = el('div', 'ptoast');
            p.appendChild(n);
          }
          n.textContent = t;
          n.classList.remove('in');
          void n.offsetWidth;
          n.classList.add('in');
        },
        results(r) {
          this._res = r;
          this.show('#hud');
          $('#hud').classList.add('dim');
          this.panel('results');
        },
        resultsBody(b) {
          const r = this._res;
          b.appendChild(el('h2', '', r.reason === 'route' ? T('routeDone') : T('shiftOver')));
          b.appendChild(
            el(
              'p',
              'muted c',
              r.reason === 'outFuel' ? T('outFuel') : r.reason === 'outRep' ? T('outRep') : ''
            )
          );
          const big = el(
            'div',
            'earn',
            `<div class="el">${T('earnings')}</div><div class="ev" id="rEarn">${fmtRp(0)}</div>${r.isBest ? `<div class="nb">${T('newBest')}</div>` : ''}`
          );
          if (GS.snap) {
            big.classList.add('hs');
            big.appendChild(el('div', 'snap', `<img alt="" src="${GS.snap}">`));
          }
          b.appendChild(big);
          if (GS.snap) {
            const share = el(
              'button',
              'big alt shareBtn',
              `<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M24 31V7m0 0 9 9M24 7l-9 9M10 26v13h28V26" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg>${T('share')}`
            );
            share.type = 'button';
            share.setAttribute('aria-label', T('share'));
            tap(share, () => shareHighlight());
            b.appendChild(share);
          }
          const rows = [
            [T('dist'), fmtKm(r.km)],
            [T('riders'), r.riders],
            [T('coinsR'), fmtRp(GS.coinN * COIN_V())],
            [T('passR'), GS.passN || 0],
            [T('perfects'), r.perfect],
            [T('bestCombo'), 'x' + r.combo],
          ];
          const tb = el('div', 'stats');
          tb.innerHTML =
            rows.map((x) => `<div><span>${x[0]}</span><b>${x[1]}</b></div>`).join('') +
            `<div id="rRank" class="wide"><span>${T('rank')}</span><b>…</b></div>`;
          b.appendChild(tb);
          if (GS.dailyBonus > 0 && GS.dailyRoute) {
            b.appendChild(
              el('div', 'dailyReward', `${GS.dailyRoute.emoji} ${T('dailyRouteBonus', fmtRp(GS.dailyBonus))}`)
            );
          }
          b.appendChild(
            el(
              'div',
              'ngoal',
              T('h_goal').replace('{n}', fmtRp(Math.max(SAVE.best || 0, r.earn) + 5000))
            )
          );
          const br = el('div', 'brow');
          const a = el('button', 'big play', T('again'));
          tap(a, () => {
            $('#modal').classList.add('hide');
            this.openPanel = null;
            startPlay();
          });
          const m = el('button', 'big alt', T('menu'));
          tap(m, () => this.close());
          br.append(a, m);
          b.appendChild(br);
          // FTUE first buy: when an upgrade is affordable the card offers it (the garage opens on the upgrade tab)
          const cheap = Math.min(
            ...['tank', 'brake', 'cap', 'tip'].map((k) => (SAVE.up[k] === 0 ? 25000 : 1e12))
          );
          if (SAVE.coins >= cheap) {
            const u = el('button', 'big alt', T('upgrade'));
            u.id = 'rUp';
            u.style.marginTop = '8px';
            u.style.width = '100%';
            tap(u, () => {
              this._gtab = 'up';
              this._fromRes = true;
              this.panel('garage');
            });
            b.appendChild(u);
          }
          const t0 = performance.now(),
            ev = $('#rEarn');
          const step = () => {
            const k = Math.min(1, (performance.now() - t0) / 1100);
            ev.textContent = fmtRp(k < 1 ? Math.round((r.earn * smooth(k)) / 100) * 100 : r.earn);
            if (k < 1 && this.openPanel === 'results') requestAnimationFrame(step);
          };
          step();
          setTimeout(
            () =>
              fetchBoard()
                .then((d) => {
                  const n = $('#rRank b');
                  if (n) n.textContent = d.rank ? '#' + d.rank : '—';
                  ftue('end', { gap: !!d.rank, next: true, again: true });
                })
                .catch(() => {
                  const n = $('#rRank b');
                  if (n) n.textContent = '—';
                  ftue('end', { gap: false, next: true, again: true });
                }),
            300
          );
        },
      };
      /* language flags (custom SVG, 3:2) */
      const FLAGS = {
        en: '<svg viewBox="0 0 60 40"><rect width="60" height="40" fill="#012169"/><path d="M0 0L60 40M60 0L0 40" stroke="#fff" stroke-width="8"/><path d="M0 0L60 40M60 0L0 40" stroke="#C8102E" stroke-width="3"/><path d="M30 0V40M0 20H60" stroke="#fff" stroke-width="12"/><path d="M30 0V40M0 20H60" stroke="#C8102E" stroke-width="7"/></svg>',
        id: '<svg viewBox="0 0 60 40"><rect width="60" height="20" fill="#E70011"/><rect y="20" width="60" height="20" fill="#fff"/></svg>',
        hi: '<svg viewBox="0 0 60 40"><rect width="60" height="13.4" fill="#FF9933"/><rect y="13.3" width="60" height="13.4" fill="#fff"/><rect y="26.6" width="60" height="13.4" fill="#138808"/><circle cx="30" cy="20" r="5" fill="none" stroke="#000080" stroke-width="1.2"/><circle cx="30" cy="20" r="1.2" fill="#000080"/></svg>',
        vi: '<svg viewBox="0 0 60 40"><rect width="60" height="40" fill="#DA251D"/><path d="M30 8l2.9 8.9h9.4l-7.6 5.5 2.9 8.9-7.6-5.5-7.6 5.5 2.9-8.9-7.6-5.5h9.4z" fill="#FFFF00"/></svg>',
        es: '<svg viewBox="0 0 60 40"><rect width="60" height="40" fill="#AA151B"/><rect y="10" width="60" height="20" fill="#F1BF00"/></svg>',
        bn: '<svg viewBox="0 0 60 40"><rect width="60" height="40" fill="#006a4e"/><circle cx="26" cy="20" r="9" fill="#f42a41"/></svg>',
        ar: '<svg viewBox="0 0 60 40"><rect width="60" height="40" fill="#006C35"/><path d="M16 14h28M18 18h24M20 22h20" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".9"/><path d="M16 29h26l3-2" stroke="#fff" stroke-width="2" fill="none" stroke-linecap="round"/></svg>',
      };
      function escapeHtml(s) {
        return String(s).replace(
          /[&<>"']/g,
          (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]
        );
      }
      function setLang(l) {
        const order = SAVE.langOrder || [LANG, ...LANG_LIST.filter((x) => x !== LANG)];
        const i = order.indexOf(l);
        if (i > 0) {
          order[i] = order[0];
          order[0] = l;
        }
        SAVE.langOrder = order;
        SAVE.lang = l;
        LANG = l;
        if (l === 'bn' && document.fonts) document.fonts.load("800 20px 'Baloo 2'", 'বাংলা');
        scheduleSave();
        UI.applyLang();
        AU.play('ui');
      }
      /* ---------- input actions ---------- */
      function laneMove(d) {
        if (GS.phase !== 'play') return;
        GS.lastIn = performance.now();
        const nl = clamp(GS.lane + d, 0, 2);
        if (nl === GS.lane) return;
        GS.prevLane = GS.lane;
        GS.lane = nl;
        ftue('action');
        // a swerve into an empty lane finds a coin line (one per lane until it is passed): active driving is never a dry stretch
        if (!COINS.list.some((c) => c.on && c.lane === nl && c.s > GS.S + 10 && c.s < GS.S + 80))
          ((GS.swerveT = GS.time), coinLine(GS.S + 30, nl));
        AU.play('swoosh');
        if (!SAVE.tut.swipe) {
          SAVE.tut.swipe = 1;
          scheduleSave();
        }
      }
      function hornDown() {
        if (GS.phase !== 'play' && GS.phase !== 'dock') return;
        GS.lastIn = performance.now();
        GS.horn = true;
        ftue('action');
        if (AU._previewTimer) {
          clearTimeout(AU._previewTimer);
          AU._previewTimer = null;
          AU.hornStop();
        }
        AU.hornStart(SAVE.horn);
        UI.setHorn(true);
        vib(15);
      }
      function hornUp() {
        GS.horn = false;
        AU.hornStop();
        UI.setHorn(false);
      }
      function brakeDown() {
        if (GS.phase !== 'play') return;
        GS.lastIn = performance.now();
        GS.braking = true;
        ftue('action');
        UI.setBrake(true);
      }
      function brakeUp() {
        GS.braking = false;
        UI.setBrake(false);
      }

      /* ---------- FLOW ---------- */
      function startPlay() {
        AU.init();
        vibOk = true;
        UI.close();
        $('#hud').classList.remove('dim');
        for (const k of TITLE_KIDS) charFree(k);
        TITLE_KIDS = [];
        newShift();
        GS.phase = 'play';
        if (window.__ftue.t0 !== null) ftue('again'); // a new shift after a result card (DRIVE AGAIN or DRIVE on the title)
        // PC.md 17: the first shift with each new livery / horn pays a NEW LOOK bonus
        const lk = ['l' + SAVE.liv, 'h' + SAVE.horn].filter(
          (k) => k !== 'l0' && k !== 'h1' && !SAVE.used.includes(k)
        );
        if (lk.length) {
          SAVE.used.push(...lk);
          addMoney(3000 * lk.length, 160, 40);
          setTimeout(() => UI.banner(T('newLook', fmtRp(3000 * lk.length)), 'star'), 2600);
        }
        ftue('start');
        GS.evMul = (liveEvent() || [0, 0, 1])[2];
        if (GS.evMul > 1 && !SAVE.ownLiv.includes(EVENT_LIV) && MODE !== 'edit') {
          SAVE.ownLiv.push(EVENT_LIV);
          scheduleSave();
          setTimeout(() => toast('\u{1F389} ' + T('evLiv'), 'good'), 3200);
        }
        GS.snap = '';
        GS.snapDone = 0;
        GS.snapReq = 0;
        GS.snapReqMeta = null;
        GS.snapShareMeta = null;
        {
          const tk = todayKey(),
            dsr = streakNext(SAVE.ds, SAVE.dsN, tk);
          if (dsr.reward > 0 && MODE !== 'edit') {
            SAVE.ds = tk;
            SAVE.dsN = dsr.streak;
            addMoney(dsr.reward, 160, 40);
            scheduleSave();
            setTimeout(() => {
              if (GS.phase === 'play' || GS.phase === 'dock')
                (UI.banner(T('streakB', dsr.streak, fmtRp(dsr.reward)), 'star'), AU.play('cash'));
            }, 5200);
          }
        }
        GS.lastIn = performance.now();
        UI.banner(T('stopN', 1, GS.routeLen), 'map');
        fetchBoard().catch(() => {}); // the road gantries show the global #1 and the player's rank
        UI.show('#hud');
        UI.seats();
        UI._hk = null;
        UI._m = UI._st = UI._nt = UI._d = null;
        AU.unduckMusic();
        AU.engineStart();
        AU.play('rev');
        ensureMissions();
        cine('start', 2.4);
      }
      function toTitle() {
        CINE.k = null;
        GS.dailyRouteActive = false;
        GS.phase = 'title';
        GS.v = 0;
        GS.horn = false;
        GS.braking = false;
        AU.hornStop();
        UI.setHorn(false);
        UI.setBrake(false);
        AU.engineStop();
        AU.setRoadNoise(0, 0);
        AU.setRain(0);
        AU.unduckMusic();
        UI.show('#title');
        UI.titleInfo();
        $('#hud').classList.remove('dim');
        for (const v of E.traffic) {
          if (v.isRival) {
            RIVAL.visible = false;
          } else vehPut(v.type, v.mesh);
        }
        E.traffic = [];
        GS.rival = null;
        for (const c of E.cones) poolPut('cone', c.mesh);
        E.cones = [];
        for (const h of E.holes) poolPut('hole', h.mesh);
        E.holes = [];
        for (const g of E.gas) poolPut('gas', g.obj);
        E.gas = [];
        if (BUS && BUS.userData && BUS.userData.door) {
          BUS.userData.door.position.set(1.265, 1.7, -4.6);
        }
        titleScene();
      }
      function titleScene() {
        for (const c of CH.active.slice()) charFree(c);
        for (const s of E.stops) freeStop(s);
        E.stops = [];
        for (const c of E.crowds) freeCrowd(c);
        E.crowds = [];
        GS.S = 12;
        GS.x = LANES[2];
        GS.lane = 2;
        resetWorld('city');
        updateChunks(GS.S);
        TITLE_KIDS = [];
        for (let i = 0; i < 3; i++) {
          const c = charTake('kid', pick([0xe0503f, 0x3f7fe0, 0xf0c030, 0x3fbf6a, 0xe67fb1]), true);
          if (!c) break;
          c.x = 6.4 + (i % 2) * 0.5;
          c.s = GS.S + 1.5 + i * 1.5;
          c.face = 2.7;
          c.g.rotation.y = c.face;
          c.st = i % 2 ? 'wave' : 'cheer';
          c.hype = 0.5;
          TITLE_KIDS.push(c);
        }
      }
      /* one-time GPU warm-up: upload EVERY geometry/texture and compile EVERY program (incl. shadow depth),
         so a new biome, the first bus stop, a rain shower or an unseen car colour never costs a frame. */
      function prewarmGPU() {
        const pw = new THREE.Group();
        pw.position.set(0, -420, -20);
        G.scene.add(pw);
        const push = (geo, mat) => {
          if (!geo || !mat) return;
          /* both shadow-flag combos: three.js compiles a different program for receiveShadow on/off */
          for (const rc of [1, 0]) {
            const m = new THREE.Mesh(geo, mat);
            m.frustumCulled = false; /* off-screen but still drawn once => buffers uploaded */
            m.castShadow = !!rc;
            m.receiveShadow = !!rc;
            pw.add(m);
          }
        };
        for (const bm in W.variants)
          for (const v of W.variants[bm] || []) {
            if (!v) continue;
            push(v.main, G.mats.world);
            push(v.win, G.mats.win);
            push(v.water, G.mats.water);
          }
        for (const t in VEH_GEO) for (const g of VEH_GEO[t]) push(g, G.mats.veh);
        push(CONE_GEO, G.mats.veh);
        push(HOLE_GEO, G.mats.hole);
        const show = [];
        const on = (o, x, z) => {
          o.visible = true;
          o.position.set(x, 0, z);
          show.push(o);
        };
        for (const k of ['halte', 'gas', 'banner', 'gantry'])
          for (const o of POOL[k]) on(o, 4, -24);
        for (const t in POOL.veh) for (const m of POOL.veh[t]) on(m, 0, -34);
        for (const c of CH.pool) if (!c.busy) on(c.g, 1, -18);
        RIVAL.visible = true;
        RIVAL.position.set(-3.5, 0, -30);
        const hv = HEAD && HEAD.visible;
        if (HEAD) HEAD.visible = true;
        G.rain.visible = true;
        const op = G.rain.material.uniforms.op.value;
        G.rain.material.uniforms.op.value = 0;
        for (const bm of BIOMES) {
          const tx = gantryTex(T(BIOME_KEY[bm]));
          try {
            G.renderer.initTexture(tx);
          } catch (e) {}
        }
        if (COINS.mesh) COINS.mesh.count = 1;
        try {
          G.renderer.compile(G.scene, G.cam);
        } catch (e) {}
        G.renderer.render(G.scene, G.cam);
        G.renderer.render(G.scene, G.cam);
        for (const o of show) o.visible = false;
        if (COINS.mesh) COINS.mesh.count = 0;
        RIVAL.visible = false;
        if (HEAD) HEAD.visible = !!hv;
        G.rain.visible = false;
        G.rain.material.uniforms.op.value = op;
        pw.clear();
        G.scene.remove(pw);
      }
      /* ---------- LOADER (progress = real finished tasks, never ahead of reality) ---------- */
      const LOAD = { done: 0, total: 1, shown: 0, el: null };
      function setProg(done, total) {
        LOAD.done = done;
        LOAD.total = total;
      }
      function loaderTick() {
        const target = LOAD.done / LOAD.total;
        LOAD.shown = Math.min(target, LOAD.shown + Math.max(0.004, (target - LOAD.shown) * 0.25));
        const p = Math.floor(LOAD.shown * 100);
        const pe = document.getElementById('lpct');
        if (pe) pe.textContent = p + '%';
        const bar = document.getElementById('lbar');
        if (bar) bar.style.width = LOAD.shown * 100 + '%';
        const bus = document.getElementById('lbus');
        if (bus) bus.style.left = LOAD.shown * 100 + '%';
        if (LOAD.shown < 1 || !LOAD.finished) requestAnimationFrame(loaderTick);
        else LOAD.onFull && LOAD.onFull();
      }
      async function boot() {
        const steps = [];
        let done = 0;
        const tick = () => setProg(++done, steps.length);
        steps.push(async () => {
          await Promise.race([
            document.fonts ? document.fonts.load("800 20px 'Baloo 2'") : 0,
            document.fonts && ((typeof SAVE !== 'undefined' && SAVE.lang === 'bn') || LANG === 'bn')
              ? document.fonts.load("800 20px 'Baloo 2'", 'বাংলা')
              : 0,
            new Promise((r) => setTimeout(r, 1500)),
          ]);
        });
        steps.push(async () => {
          const threeSpec = 'three';
          THREE = await import(threeSpec);
        });
        steps.push(async () => {
          if (!window.__ADD)
            await new Promise((r) => window.addEventListener('bt-addons', r, { once: true }));
          ADD = window.__ADD;
        });
        steps.push(async () => {
          initGfx(document.getElementById('c'));
        });
        steps.push(async () => {
          await loadHero();
        });
        steps.push(async () => {
          prepVehicles();
          prepProps();
          FX.init();
          initCoins();
        });
        const vs = buildAllVariants();
        for (const f of vs)
          steps.push(async () => {
            f();
            await new Promise((r) => setTimeout(r, 0));
          });
        steps.push(async () => {
          BUS = buildBus(SAVE.liv, false);
          G.scene.add(BUS);
          RIVAL = buildBus(5, true);
          RIVAL.visible = false;
          G.scene.add(RIVAL);
          const hm = basMat({
            map: blobTex(),
            transparent: true,
            depthWrite: false,
            blending: THREE.AdditiveBlending,
            color: 0xfff1c0,
            opacity: 0,
          });
          HEAD = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 16), hm);
          HEAD.rotation.x = -Math.PI / 2;
          HEAD.position.set(0, 0.06, -14);
          BUS.add(HEAD);
        });
        steps.push(async () => {
          initChars(18);
        });
        steps.push(async () => {
          /* pre-fill every pool so nothing is constructed while driving */
          for (let i = 0; i < 4; i++) poolPut('halte', buildHalte());
          for (let i = 0; i < 2; i++) poolPut('gas', buildGas());
          for (let i = 0; i < 4; i++) poolPut('banner', buildBanner());
          for (let i = 0; i < 3; i++) poolPut('gantry', buildGantry());
          for (let i = 0; i < 22; i++) poolPut('cone', makeCone());
          for (let i = 0; i < 10; i++) poolPut('hole', makeHole());
          for (const [t, n] of [
            ['car', 10],
            ['angkot', 7],
            ['motor', 8],
            ['truck', 5],
          ]) {
            const tmp = [];
            for (let i = 0; i < n; i++) tmp.push(vehGet(t));
            for (const m of tmp) vehPut(t, m);
          }
        });
        steps.push(async () => {
          await saveP;
          SAVE.lang = SAVE.lang || detectLang();
          LANG = SAVE.lang;
          if (!SAVE.langOrder) SAVE.langOrder = [LANG, ...LANG_LIST.filter((l) => l !== LANG)];
          ensureMissions();
          setLivery(BUS, SAVE.liv);
        });
        steps.push(async () => {
          CAM.pos = new THREE.Vector3(12, 4, -14);
          CAM.look = new THREE.Vector3(3.5, 2, -1);
          titleScene();
          updateEnv(0);
          updateCamera(0, 1);
          prewarmGPU();
        });
        setProg(0, steps.length);
        requestAnimationFrame(loaderTick);
        for (const s of steps) {
          await s();
          tick();
        }
        LOAD.finished = true;
        await new Promise((r) => {
          LOAD.onFull = r;
        });
      }
      function initGameParams() {
        const l = L();
        if (!l || !l.showGameParameters) return;
        try {
          l.showGameParameters({
            name: 'Bus Telolet Settings',
            params: {
              'Bus Speed': {
                key: 'busSpeedMultiplier',
                type: 'slider',
                min: 0.5,
                max: 2.0,
                step: 0.1,
              },
              'Fuel Burn Rate': {
                key: 'fuelConsumption',
                type: 'slider',
                min: 0.2,
                max: 2.5,
                step: 0.1,
              },
              'Traffic Density': {
                key: 'trafficDensity',
                type: 'slider',
                min: 0.3,
                max: 2.0,
                step: 0.1,
              },
            },
          });
        } catch (e) {}
      }
      function openEditMenu() {
        const l = L();
        if (!l || !l.editMenu || !l.editMenu.open) return;
        try {
          l.editMenu.open({
            name: 'Bus Settings',
            params: {
              'Speed Multiplier': {
                key: 'busSpeedMultiplier',
                type: 'slider',
                min: 0.5,
                max: 2.0,
                step: 0.1,
                onChange: (v) => {
                  if (window.gameConfig) window.gameConfig.busSpeedMultiplier = v;
                },
              },
              'Fuel Burn Rate': {
                key: 'fuelConsumption',
                type: 'slider',
                min: 0.2,
                max: 2.5,
                step: 0.1,
                onChange: (v) => {
                  if (window.gameConfig) window.gameConfig.fuelConsumption = v;
                },
              },
              'Traffic Density': {
                key: 'trafficDensity',
                type: 'slider',
                min: 0.3,
                max: 2.0,
                step: 0.1,
                onChange: (v) => {
                  if (window.gameConfig) window.gameConfig.trafficDensity = v;
                },
              },
            },
          });
        } catch (e) {}
      }
      let saveP = null,
        STARTED = false;
      async function start(mode) {
        if (STARTED) return;
        STARTED = true;
        MODE = mode || 'play';
        saveP = loadSave();
        try {
          await boot();
        } catch (e) {
          console.error(e);
          const t = document.getElementById('ltxt');
          if (t) t.textContent = 'Error: ' + (e && e.message);
          blog('boot fail ' + (e && e.stack));
          return;
        }
        UI.build();
        initGameParams();
        if (MODE === 'edit') {
          openEditMenu();
          const cvs = document.getElementById('c');
          if (cvs) cvs.addEventListener('click', () => openEditMenu());
        }
        GS.phase = 'title';
        const ld = document.getElementById('loader');
        document.getElementById('lpct').textContent = T('ready');
        ld.classList.add('done');
        setTimeout(() => ld.remove(), 450);
        UI.show('#title');
        requestAnimationFrame(loop);
        document.addEventListener('visibilitychange', () => {
          if (document.hidden) {
            if (GS.phase === 'play' || GS.phase === 'dock') pauseGame();
            AU.ctx && AU.ctx.suspend && AU.ctx.suspend().catch(() => {});
          } else if (AU.ctx) AU.ctx.resume().catch(() => {});
        });
        window.__bt = {
          GS,
          E,
          startEvent,
          spawnRival,
          SAVE: () => SAVE,
          UI,
          setLang,
          T,
          startPlay,
          W,
          G,
          CH,
          ADD: () => ADD,
          charTake,
          charJump,
          charPlay,
          vehGet,
        };
        window.__btDbg = () => ({
          phase: GS.phase,
          S: GS.S,
          v: GS.v,
          lane: GS.lane,
          x: GS.x,
          fuel: GS.fuel,
          rep: GS.rep,
          earn: GS.earn,
          riders: GS.riders.length,
          stops: E.stops.map((s) => ({ s: s.s, done: s.done, w: s.waiting.length })),
          gas: E.gas.map((g) => g.s),
          crowds: E.crowds.map((c) => ({ s: c.s, l: c.lvlInt })),
          traffic: E.traffic.length,
          scale: +PERF.scale.toFixed(2),
          calls: G.renderer.info.render.calls,
          tris: G.renderer.info.render.triangles,
          chars: CH.active.length,
          dock: !!GS.dock,
          biome: biomeAt(GS.S),
        });
      }
      function pauseGame() {
        if (GS.phase === 'play' || GS.phase === 'dock') {
          UI.pausedFrom = GS.phase;
          GS.phase = 'pause';
          hornUp();
          brakeUp();
          AU.engineStop();
          AU.setRoadNoise(0, 0);
          AU.duckMusic(0.04);
          UI.panel('pause');
          try {
            rumbleOn = false;
            lib.haptics.stop();
          } catch (e) {}
        }
      }
      /* Astrocade entry point */
      async function run(mode) {
        await start(mode);
      }

      /* ---------- FX: confetti (one Points draw call, pooled) ---------- */
      const FX = {
        pts: null,
        n: 260,
        i: 0,
        pos: null,
        vel: null,
        life: null,
        col: null,
        init() {
          const n = this.n;
          this.pos = new Float32Array(n * 3);
          this.vel = new Float32Array(n * 3);
          this.life = new Float32Array(n);
          this.col = new Float32Array(n * 3);
          const g = new THREE.BufferGeometry();
          g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3));
          g.setAttribute('color', new THREE.BufferAttribute(this.col, 3));
          const m = new THREE.PointsMaterial({
            size: 0.22,
            vertexColors: true,
            sizeAttenuation: true,
            transparent: true,
            depthWrite: false,
          });
          SKIP_BEND.add(m);
          this.pts = new THREE.Points(g, m);
          this.pts.frustumCulled = false;
          G.scene.add(this.pts);
          for (let i = 0; i < n; i++) this.pos[i * 3 + 1] = -99;
          // Reused horn-wave rings: three meshes, one shared geometry/material set.
          this.rings = [];
          this.ringI = 0;
          const ringGeo = new THREE.TorusGeometry(0.72, 0.055, 6, 28);
          const ringCols = [0xffd23f, 0xff4fa0, 0x2fb8ff];
          for (let i = 0; i < 3; i++) {
            const mat = new THREE.MeshBasicMaterial({ color: ringCols[i], transparent: true, opacity: 0, depthWrite: false });
            const mesh = new THREE.Mesh(ringGeo, mat);
            mesh.visible = false;
            G.scene.add(mesh);
            this.rings.push({ mesh, mat, life: 0, power: 1 });
          }
          // Music-note particles use one draw call and a fixed pool.
          this.noteN = 18;
          this.noteI = 0;
          this.noteLife = new Float32Array(this.noteN);
          this.noteMax = new Float32Array(this.noteN);
          this.notePos = new Float32Array(this.noteN * 3);
          this.noteVel = new Float32Array(this.noteN * 3);
          this.noteBase = new Float32Array(this.noteN * 3);
          this.noteCol = new Float32Array(this.noteN * 3);
          this.noteColor = new THREE.Color();
          for (let i = 0; i < this.noteN; i++) this.notePos[i * 3 + 1] = -99;
          const nc = document.createElement('canvas');
          nc.width = nc.height = 96;
          const nx = nc.getContext('2d');
          nx.font = 'bold 78px serif';
          nx.textAlign = 'center';
          nx.textBaseline = 'middle';
          nx.lineWidth = 7;
          nx.strokeStyle = '#ffffff';
          nx.fillStyle = '#ffffff';
          nx.strokeText('♫', 48, 48);
          nx.fillText('♫', 48, 48);
          const nt = new THREE.CanvasTexture(nc);
          nt.colorSpace = THREE.SRGBColorSpace;
          const ng = new THREE.BufferGeometry();
          ng.setAttribute('position', new THREE.BufferAttribute(this.notePos, 3));
          ng.setAttribute('color', new THREE.BufferAttribute(this.noteCol, 3));
          const nm = new THREE.PointsMaterial({ size: 0.82, map: nt, vertexColors: true, transparent: true, alphaTest: 0.12, depthWrite: false, sizeAttenuation: true });
          this.notePts = new THREE.Points(ng, nm);
          this.notePts.frustumCulled = false;
          G.scene.add(this.notePts);
          this.roadT = 0;
        },
        wave(power = 1) {
          if (!this.rings || !this.rings.length) return;
          const r = this.rings[this.ringI++ % this.rings.length];
          r.life = 0.55;
          r.power = clamp(power, 1, 12);
          r.mat.color.setHex([0xffd23f, 0xff4fa0, 0x2fb8ff][(this.ringI + Math.floor(power)) % 3]);
          r.mesh.visible = true;
        },
        music(x, y, z, count = 1, combo = 1) {
          if (!this.notePts) return;
          count = Math.max(1, Math.round(count * PERF.fx));
          for (let j = 0; j < count; j++) {
            const i = (this.noteI++ % this.noteN),
              q = i * 3,
              hue = [0xffd23f, 0xff4fa0, 0x2fb8ff, 0xa35bff][(Math.floor(combo) + j) % 4];
            this.notePos[q] = x + (R() - 0.5) * 1.4;
            this.notePos[q + 1] = y + R() * 0.7;
            this.notePos[q + 2] = z + (R() - 0.5) * 1.4;
            this.noteVel[q] = (R() - 0.5) * 1.1;
            this.noteVel[q + 1] = 1.3 + R() * 1.1;
            this.noteVel[q + 2] = (R() - 0.5) * 0.5;
            this.noteLife[i] = this.noteMax[i] = 1.15 + R() * 0.3;
            this.noteColor.setHex(hue);
            this.noteBase[q] = this.noteColor.r;
            this.noteBase[q + 1] = this.noteColor.g;
            this.noteBase[q + 2] = this.noteColor.b;
            this.noteCol[q] = this.noteBase[q];
            this.noteCol[q + 1] = this.noteBase[q + 1];
            this.noteCol[q + 2] = this.noteBase[q + 2];
          }
          this.notePts.geometry.attributes.position.needsUpdate = true;
          this.notePts.geometry.attributes.color.needsUpdate = true;
        },
        puff(x, y, z, color, splash = false) {
          const i = (this.i = (this.i + 1) % this.n), q = i * 3;
          this.pos[q] = x + (R() - 0.5) * 0.22;
          this.pos[q + 1] = y;
          this.pos[q + 2] = z + (R() - 0.5) * 0.28;
          this.vel[q] = (R() - 0.5) * (splash ? 4 : 1.4);
          this.vel[q + 1] = splash ? 1.4 + R() * 2 : 0.5 + R() * 1.3;
          this.vel[q + 2] = (R() - 0.5) * (splash ? 3.2 : 1.2);
          this.life[i] = splash ? 0.55 : 0.65;
          const c = this._fxColor || (this._fxColor = new THREE.Color());
          c.setHex(color);
          this.col[q] = c.r; this.col[q + 1] = c.g; this.col[q + 2] = c.b;
          this.pts.geometry.attributes.color.needsUpdate = true;
        },
        confetti(x, y, z, k, pal) {
          k = Math.max(1, Math.round(k * PERF.fx));
          const c = new THREE.Color();
          const cols = pal || [0xe0503f, 0xffc23a, 0x3fbf6a, 0x3f7fe0, 0xe67fb1, 0xffffff];
          for (let j = 0; j < k; j++) {
            const i = (this.i = (this.i + 1) % this.n);
            this.pos.set([x + (R() - 0.5), y, z + (R() - 0.5) * 3], i * 3);
            this.vel.set([(R() - 0.5) * 5 - Math.sign(x) * 2, 3 + R() * 5, (R() - 0.5) * 5], i * 3);
            this.life[i] = 1.6 + R();
            c.setHex(pick(cols));
            this.col.set([c.r, c.g, c.b], i * 3);
          }
          this.pts.geometry.attributes.color.needsUpdate = true;
        },
        update(dt) {
          if (!this.pts) return;
          const p = this.pos,
            v = this.vel;
          let any = false;
          const dz = GS.phase === 'play' || GS.phase === 'over' ? GS.v * dt : 0;
          for (let i = 0; i < this.n; i++) {
            if (this.life[i] <= 0) continue;
            any = true;
            this.life[i] -= dt;
            v[i * 3 + 1] -= 9 * dt;
            v[i * 3] *= 0.98;
            v[i * 3 + 2] *= 0.98;
            if (v[i * 3 + 1] < -2.2) v[i * 3 + 1] = -2.2;
            p[i * 3] += v[i * 3] * dt + Math.sin(this.life[i] * 9 + i) * 0.02;
            p[i * 3 + 1] += v[i * 3 + 1] * dt;
            p[i * 3 + 2] += v[i * 3 + 2] * dt + dz;
            if (this.life[i] <= 0 || p[i * 3 + 1] < 0 || p[i * 3 + 2] > 3) {
              this.life[i] = 0;
              p[i * 3 + 1] = -99;
            }
          }
          // Tiny reused wheel puffs: warm dust on rice/mountain roads, cool splashes in rain.
          this.roadT += dt;
          if (GS.phase === 'play' && GS.v > 4 && this.roadT >= 0.12) {
            this.roadT = 0;
            const wet = GS.wet > 0.35,
              biome = GS.dailyRoute && GS.dailyRoute.biome;
            if (wet) {
              this.puff(GS.x - 1.15, 0.38, 4.15, 0xb8f2ff, true);
              if (PERF.fx > 0.55) this.puff(GS.x + 1.15, 0.38, 4.15, 0x67c8ef, true);
              any = true;
            } else if (PERF.fx > 0.35 && (biome === 'rice' || biome === 'mount' || biome === 'market')) {
              this.puff(GS.x - 1.15, 0.38, 4.15, 0xc9a46b);
              if (PERF.fx > 0.55) this.puff(GS.x + 1.15, 0.38, 4.15, 0xe7cc99);
              any = true;
            }
          }
          if (any || this._any) this.pts.geometry.attributes.position.needsUpdate = true;
          this._any = any;
          // Pooled sound-wave toruses expand from the rear horn area and fade.
          for (const r of this.rings) {
            if (r.life <= 0) continue;
            r.life = Math.max(0, r.life - dt);
            const t = 1 - r.life / 0.55,
              scale = 0.28 + t * (1.12 + r.power * 0.07);
            r.mesh.position.set(GS.x, 2.5, 6.45);
            r.mesh.quaternion.copy(G.cam.quaternion);
            r.mesh.scale.setScalar(scale);
            r.mesh.rotation.z = t * 0.28;
            r.mat.opacity = (1 - t) * 0.86;
            if (r.life <= 0) r.mesh.visible = false;
          }
          // One draw call for all pooled, fading musical-note particles.
          let notesAny = false;
          for (let i = 0; i < this.noteN; i++) {
            if (this.noteLife[i] <= 0) continue;
            notesAny = true;
            this.noteLife[i] -= dt;
            const q = i * 3,
              fade = Math.max(0, this.noteLife[i] / this.noteMax[i]);
            this.notePos[q] += this.noteVel[q] * dt;
            this.notePos[q + 1] += this.noteVel[q + 1] * dt;
            this.notePos[q + 2] += this.noteVel[q + 2] * dt + dz;
            this.noteVel[q + 1] -= 0.45 * dt;
            this.noteCol[q] = this.noteBase[q] * fade;
            this.noteCol[q + 1] = this.noteBase[q + 1] * fade;
            this.noteCol[q + 2] = this.noteBase[q + 2] * fade;
            if (this.noteLife[i] <= 0) {
              this.noteLife[i] = 0;
              this.notePos[q + 1] = -99;
              this.noteCol[q] = this.noteCol[q + 1] = this.noteCol[q + 2] = 0;
            }
          }
          if (notesAny || this._notesAny) {
            this.notePts.geometry.attributes.position.needsUpdate = true;
            this.notePts.geometry.attributes.color.needsUpdate = true;
          }
          this._notesAny = notesAny;
        },
      };
      /* Start only after every module binding (including FX) is initialized. */
      if (window.__runQ) run(window.__runQ[0]).then(window.__runQ[1]);
      setTimeout(() => {
        if (typeof lib === 'undefined' && !STARTED) start('play');
      }, 400);
      window.run = run;
