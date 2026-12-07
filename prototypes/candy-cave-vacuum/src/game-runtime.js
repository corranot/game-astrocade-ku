// Candy Mine Vacuum runtime module: rendering, gameplay shell and Astrocade run bridge.
const THREE = window.__THREE;
const PRO_LOGIC = window.__PRO_LOGIC;
if (!THREE || !PRO_LOGIC || !window.__ADD) throw new Error('Game helpers were not ready');

      // Candy Mine Vacuum strings: key: [en, ar, es, bn, vi, id, hi] (LANGS order, audience 2026-10-04). Kid copy: 1-2 words.
      // Brand rows (identical in all 7) are listed in SAME_OK. Placeholders {n} must match English.
      const LANGS = ['en', 'ar', 'es', 'bn', 'vi', 'id', 'hi'];
      const SAME_OK = ['logo1', 'logo2', 'logo3', 'rankFmt', 'fps'];
      const STR = {
        logo1: ['CANDY', 'CANDY', 'CANDY', 'CANDY', 'CANDY', 'CANDY', 'CANDY'],
        logo2: ['MINE', 'MINE', 'MINE', 'MINE', 'MINE', 'MINE', 'MINE'],
        logo3: ['VACUUM', 'VACUUM', 'VACUUM', 'VACUUM', 'VACUUM', 'VACUUM', 'VACUUM'],
        rankFmt: ['#{n}', '#{n}', '#{n}', '#{n}', '#{n}', '#{n}', '#{n}'],
        fps: ['FPS', 'FPS', 'FPS', 'FPS', 'FPS', 'FPS', 'FPS'],
        loading: [
          'Loading',
          'جارٍ التحميل',
          'Cargando',
          'লোড হচ্ছে',
          'Đang tải',
          'Memuat',
          'लोड हो रहा है',
        ],
        play: ['Play', 'العب', 'Jugar', 'খেলো', 'Chơi', 'Main', 'खेलो'],
        pause: ['Pause', 'إيقاف', 'Pausa', 'বিরতি', 'Tạm dừng', 'Jeda', 'रुको'],
        ranks: ['Ranks', 'الترتيب', 'Ranking', 'র‍্যাঙ্ক', 'Xếp hạng', 'Peringkat', 'रैंक'],
        music: ['Music', 'موسيقى', 'Música', 'গান', 'Nhạc', 'Musik', 'संगीत'],
        sound: ['Sound', 'صوت', 'Sonido', 'শব্দ', 'Âm thanh', 'Suara', 'आवाज़'],
        candyScore: [
          'Candy Score',
          'نقاط الحلوى',
          'Puntos dulces',
          'ক্যান্ডি স্কোর',
          'Điểm kẹo',
          'Skor Permen',
          'कैंडी स्कोर',
        ],
        you: ['You', 'أنت', 'Tú', 'তুমি', 'Bạn', 'Kamu', 'तुम'],
        full: ['Full!', 'ممتلئ!', '¡Lleno!', 'ভরে গেছে!', 'Đầy rồi!', 'Penuh!', 'भर गया!'],
        boost: ['Boost', 'انطلق', 'Turbo', 'জোরে', 'Tăng tốc', 'Ngebut', 'तेज़'],
        newArea: [
          'New land!',
          'أرض جديدة!',
          '¡Nueva tierra!',
          'নতুন জায়গা!',
          'Vùng mới!',
          'Tempat baru!',
          'नई जगह!',
        ],
        candyRain: [
          'Candy rain!',
          'مطر الحلوى!',
          '¡Lluvia dulce!',
          'ক্যান্ডি বৃষ্টি!',
          'Mưa kẹo!',
          'Hujan permen!',
          'कैंडी बारिश!',
        ],
        upgrade: [
          'Upgrade!',
          'ترقية!',
          '¡Mejora!',
          'আপগ্রেড!',
          'Nâng cấp!',
          'Naik level!',
          'अपग्रेड!',
        ],
        mega: [
          'Mega suck!',
          'شفط كبير!',
          '¡Mega aspira!',
          'মেগা টান!',
          'Hút siêu mạnh!',
          'Sedot super!',
          'मेगा खिंचाव!',
        ],
        turbo: ['Turbo!', 'سرعة!', '¡Turbo!', 'টার্বো!', 'Siêu tốc!', 'Super cepat!', 'टर्बो!'],
        magnet: ['Magnet!', 'مغناطيس!', '¡Imán!', 'চুম্বক!', 'Nam châm!', 'Tarik semua!', 'चुंबक!'],
        area0: [
          'Jelly Garden',
          'حديقة الجيلي',
          'Jardín de gelatina',
          'জেলি বাগান',
          'Vườn thạch',
          'Taman Jeli',
          'जेली बाग़',
        ],
        area1: [
          'Gummy Cave',
          'كهف العلكة',
          'Cueva de gomitas',
          'গামি গুহা',
          'Hang kẹo dẻo',
          'Gua Gummy',
          'गमी गुफा',
        ],
        area2: [
          'Choco River',
          'نهر الشوكولا',
          'Río de chocolate',
          'চকো নদী',
          'Sông sô-cô-la',
          'Sungai Cokelat',
          'चॉको नदी',
        ],
        area3: [
          'Lolli Forest',
          'غابة المصاصات',
          'Bosque de piruletas',
          'ললি বন',
          'Rừng kẹo mút',
          'Hutan Lolipop',
          'लॉली जंगल',
        ],
        area4: [
          'Rainbow Castle',
          'قلعة قوس قزح',
          'Castillo arcoíris',
          'রংধনু দুর্গ',
          'Lâu đài cầu vồng',
          'Istana Pelangi',
          'इंद्रधनुष किला',
        ],
        area5: [
          'Marshmallow Clouds',
          'غيوم المارشميلو',
          'Nubes de malvavisco',
          'মার্শম্যালো মেঘ',
          'Mây kẹo dẻo',
          'Awan Marshmallow',
          'मार्शमैलो बादल',
        ],
        area6: [
          'Ice Cream Glacier',
          'نهر الآيس كريم الجليدي',
          'Glaciar de helado',
          'আইসক্রিম হিমবাহ',
          'Sông băng kem',
          'Gletser Es Krim',
          'आइसक्रीम ग्लेशियर',
        ],
        area7: [
          'Cotton Candy Sky',
          'سماء غزل البنات',
          'Cielo de algodón',
          'হাওয়াই মিঠাই আকাশ',
          'Bầu trời kẹo bông',
          'Langit Gulali',
          'बुढ़िया के बाल आसमान',
        ],
        area8: [
          'Caramel Volcano',
          'بركان الكراميل',
          'Volcán de caramelo',
          'ক্যারামেল আগ্নেয়গিরি',
          'Núi lửa caramel',
          'Gunung Karamel',
          'कैरामेल ज्वालामुखी',
        ],
        area9: [
          "Candy King's Vault",
          'خزنة ملك الحلوى',
          'Bóveda del Rey Dulce',
          'ক্যান্ডি রাজার ভান্ডার',
          'Kho báu Vua Kẹo',
          'Brankas Raja Permen',
          'कैंडी राजा का खज़ाना',
        ],
        youDidIt: [
          'You did it!',
          'لقد نجحت!',
          '¡Lo lograste!',
          'তুমি পেরেছ!',
          'Bạn làm được rồi!',
          'Kamu berhasil!',
          'तुमने कर दिखाया!',
        ],
        stickers: ['Stickers', 'الملصقات', 'Pegatinas', 'স্টিকার', 'Nhãn dán', 'Stiker', 'स्टिकर'],
        garage: ['Garage', 'المرآب', 'Garaje', 'গ্যারেজ', 'Ga-ra', 'Garasi', 'गैराज'],
        newSticker: [
          'New sticker!',
          'ملصق جديد!',
          '¡Nueva pegatina!',
          'নতুন স্টিকার!',
          'Nhãn dán mới!',
          'Stiker baru!',
          'नया स्टिकर!',
        ],
        dailyGift: [
          'Daily gift!',
          'هدية اليوم!',
          '¡Regalo diario!',
          'আজকের উপহার!',
          'Quà hôm nay!',
          'Hadiah harian!',
          'आज का तोहफ़ा!',
        ],
        retry: [
          'Tap to retry',
          'اضغط للإعادة',
          'Toca para reintentar',
          'আবার চেষ্টা করো',
          'Chạm để thử lại',
          'Ketuk untuk ulang',
          'फिर से टैप करो',
        ],
        noSave: [
          'Not saved',
          'لم يُحفظ',
          'Sin guardar',
          'সেভ হয়নি',
          'Chưa lưu',
          'Tidak tersimpan',
          'सेव नहीं हुआ',
        ],
        calm: ['Calm', 'حركة هادئة', 'Menos movimiento', 'কম নড়াচড়া', 'Giảm chuyển động', 'Gerak minim', 'कम गति'],
        haptics: ['Haptics', 'اهتزاز', 'Vibración', 'কম্পন', 'Rung', 'Getaran', 'कंपन'],
        dailySweet: ['Sweet', 'حلوى', 'Dulce', 'মিষ্টি', 'Kẹo', 'Permen', 'मीठा'],
        dailySweetFull: [
          'Sweet of the Day',
          'حلوى اليوم',
          'Dulce del día',
          'আজকের মিষ্টি',
          'Kẹo hôm nay',
          'Permen Hari Ini',
          'आज की मिठाई',
        ],
        share: ['Share', 'مشاركة', 'Compartir', 'শেয়ার', 'Chia sẻ', 'Bagikan', 'शेयर करें'],
        shareFail: ['Sharing unavailable', 'المشاركة غير متاحة', 'Compartir no disponible', 'শেয়ার করা যাচ্ছে না', 'Không thể chia sẻ', 'Berbagi tidak tersedia', 'साझा करना उपलब्ध नहीं'],
        landLabel: ['LAND', 'أرض', 'TIERRA', 'ভূমি', 'VÙNG', 'DUNIA', 'भूमि'],
        shareDesc: [
          'I just unlocked {land} in Candy Mine Vacuum!',
          'لقد فتحت {land} في مكنسة منجم الحلوى!',
          '¡Desbloqueé {land} en Candy Mine Vacuum!',
          'Candy Mine Vacuum-এ {land} আনলক করেছি!',
          'Mình vừa mở khóa {land} trong Candy Mine Vacuum!',
          'Aku baru membuka {land} di Candy Mine Vacuum!',
          'मैंने Candy Mine Vacuum में {land} अनलॉक किया!',
        ],
        // PRO pack: combo tiers, Golden Hour, mini missions, candy ranks
        cSweet: ['Sweet!', 'لذيذ!', '¡Dulce!', 'মিষ্টি!', 'Ngọt!', 'Manis!', 'मीठा!'],
        cRush: [
          'Sugar Rush!',
          'اندفاع السكر!',
          '¡Subidón!',
          'চিনির ঝড়!',
          'Bùng nổ!',
          'Gula Ngebut!',
          'शुगर रश!',
        ],
        cStorm: [
          'CANDY STORM!',
          'عاصفة الحلوى!',
          '¡TORMENTA!',
          'ক্যান্ডি ঝড়!',
          'BÃO KẸO!',
          'BADAI PERMEN!',
          'कैंडी तूफ़ान!',
        ],
        goldenHour: [
          'Golden Hour!',
          'الساعة الذهبية!',
          '¡Hora dorada!',
          'সোনালি সময়!',
          'Giờ vàng!',
          'Jam Emas!',
          'सुनहरा समय!',
        ],
        mSuck: ['Suck {n}', 'اسحب {n}', 'Aspira {n}', '{n} টানো', 'Hút {n}', 'Sedot {n}', '{n} खींचो'],
        mCoins: ['Earn {n}', 'اربح {n}', 'Gana {n}', '{n} জেতো', 'Kiếm {n}', 'Dapat {n}', '{n} कमाओ'],
        mUnload: [
          'Unload {n}x',
          'أفرغ {n}x',
          'Vacía {n}x',
          '{n}x খালি করো',
          'Đổ {n}x',
          'Tuang {n}x',
          '{n}x खाली करो',
        ],
        mCombo: ['Combo {n}', 'كومبو {n}', 'Combo {n}', 'কম্বো {n}', 'Combo {n}', 'Kombo {n}', 'कॉम्बो {n}'],
        mUpgrade: ['Upgrade!', 'طوّر!', '¡Mejora!', 'আপগ্রেড!', 'Nâng cấp!', 'Upgrade!', 'अपग्रेड!'],
        missionDone: [
          'Mission done!',
          'تمت المهمة!',
          '¡Misión lista!',
          'মিশন শেষ!',
          'Xong nhiệm vụ!',
          'Misi beres!',
          'मिशन पूरा!',
        ],
        newRank: ['New rank!', 'رتبة جديدة!', '¡Nuevo rango!', 'নতুন র‍্যাঙ্ক!', 'Hạng mới!', 'Gelar baru!', 'नई रैंक!'],
        rank0: ['Rookie', 'مبتدئ', 'Novato', 'নবীন', 'Tân binh', 'Pemula', 'नौसिखिया'],
        rank1: [
          'Candy Kid',
          'طفل الحلوى',
          'Niño dulce',
          'ক্যান্ডি খোকা',
          'Bé kẹo',
          'Bocah Permen',
          'कैंडी बच्चा',
        ],
        rank2: [
          'Sweet Sucker',
          'شافط الحلوى',
          'Aspirador',
          'মিষ্টি টানুক',
          'Thợ hút',
          'Penyedot Manis',
          'मीठा खींचू',
        ],
        rank3: [
          'Sugar Pro',
          'محترف السكر',
          'Pro dulce',
          'চিনি প্রো',
          'Cao thủ',
          'Jago Gula',
          'शुगर प्रो',
        ],
        rank4: [
          'Candy Hero',
          'بطل الحلوى',
          'Héroe dulce',
          'ক্যান্ডি বীর',
          'Anh hùng kẹo',
          'Pahlawan Permen',
          'कैंडी हीरो',
        ],
        rank5: [
          'Candy Master',
          'سيد الحلوى',
          'Maestro dulce',
          'ক্যান্ডি গুরু',
          'Bậc thầy kẹo',
          'Master Permen',
          'कैंडी मास्टर',
        ],
        rank6: [
          'Candy King',
          'ملك الحلوى',
          'Rey dulce',
          'ক্যান্ডি রাজা',
          'Vua kẹo',
          'Raja Permen',
          'कैंडी राजा',
        ],
      };

      /* Candy Mine Vacuum - Kubo drives a candy vacuum through ten candy lands.
   Loop: suck candy into the tank -> unload it at the land's funnel (the pipe feeds the Lollipop Factory) -> coins ->
   upgrade pads (tank, suction, speed) -> open the next land's gate. Candy rain refills each land, so play never ends.
   Entry: game.js. The DOM-free reward and progression rules live in src/pro-logic.js and are covered by tests/pro.test.mjs. */
      const ADD = window.__ADD;
      const $ = (id) => document.getElementById(id);
      const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
      const lerp = (a, b, t) => a + (b - a) * t;
      const damp = (k, dt) => 1 - Math.exp(-k * dt);
      const smooth = (t) => t * t * (3 - 2 * t);
      const TAU = Math.PI * 2;
      function rng(seed) {
        let a = seed >>> 0;
        return () => {
          a = (a + 0x6d2b79f5) >>> 0;
          let t = a;
          t = Math.imul(t ^ (t >>> 15), t | 1);
          t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
          return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
        };
      }
      const R = rng(20261022);
      function log(m) {
        try {
          window.lib && window.lib.log && window.lib.log(String(m));
        } catch (e) {
          /* host log is optional */
        }
      }

      /* ---------- i18n: language follows the device, no language buttons ---------- */
      function pickLang() {
        const L = (
          navigator.languages && navigator.languages.length
            ? navigator.languages
            : [navigator.language || 'en']
        ).map((x) => String(x).toLowerCase());
        for (const l of L) {
          const p = l.split('-')[0];
          if (p === 'in') return 'id';
          if (LANGS.includes(p)) return p;
        }
        return 'en';
      }
      let LG = pickLang();
      function T(k, vars) {
        const row = STR[k];
        let s = row ? row[LANGS.indexOf(LG)] || row[0] : k;
        if (vars) for (const n in vars) s = s.split('{' + n + '}').join(String(vars[n]));
        return s;
      }
      function applyLang() {
        $('stage').classList.toggle('ar', LG === 'ar');
        document.documentElement.lang = LG;
        for (const el of document.querySelectorAll('[data-t]'))
          el.textContent = T(el.getAttribute('data-t'));
        for (const id of ['pnPause', 'pnRanks', 'toast']) $(id).dir = LG === 'ar' ? 'rtl' : 'ltr';
      }

      /* ---------- FTUE-5 log (ftue-kit makeFtue, quality-mandate 0x): [ms since first tap, event, data] ---------- */
      const FT = (() => {
        const F = (window.__ftue = { t0: null, ev: [], n: 0 }),
          lastAt = {}; // n = events ever logged (the ring below drops the oldest)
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
          if (F.ev.length >= 12000) F.ev.splice(0, 1);
          F.ev.push(data === undefined ? [t, name] : [t, name, data]);
          F.n++;
        };
      })();
      const fmt = (n) => {
        n = Math.floor(n);
        if (n < 10000) return n.toLocaleString('en-US');
        const u = ['K', 'M', 'B', 'T'];
        let i = -1;
        while (n >= 1000 && i < 3) {
          n /= 1000;
          i++;
        }
        return (n >= 100 ? Math.floor(n) : n.toFixed(1).replace(/\.0$/, '')) + u[i];
      };

      /* ---------- game config (Astrocade sets window.gameConfig before run) ---------- */
      const CFG_DEF = {
        vacuum: { speed: 5.2, radius: 1.7, tank: 24 },
        economy: { priceMul: 1, valueMul: 1 },
        powerups: { every: 24, duration: 10 },
      };
      let CFG = JSON.parse(JSON.stringify(CFG_DEF));
      function readConfig() {
        const g = window.gameConfig || {};
        for (const k in CFG_DEF)
          for (const j in CFG_DEF[k]) {
            const v = g[k] && g[k][j];
            if (typeof v === 'number' && isFinite(v) && v > 0) CFG[k][j] = v;
          }
      }

      /* ---------- save (lib only; the sandbox forbids browser storage), hardened: clamp + whitelist every field ---------- */
      const SAVE_V = 1;
      const UPS = ['tank', 'suck', 'speed'];
      function defaultSave() {
        return {
          schemaVersion: SAVE_V,
          coins: 0,
          life: 0,
          lv: { tank: 0, suck: 0, speed: 0 },
          gates: 0,
          tut: 0,
          left: [1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
          unloads: 0,
          ended: false,
          // Additive progression-only fields: legacy saves keep their existing economy/unlocks untouched.
          firstLaunchSeen: false,
          sweetDay: -1,
          sweetType: 0,
          sweetCount: 0,
          paint: 0,
          hat: 0,
          own: [],
          gold: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
          day: 0,
          streak: 0,
          settings: { music: 0.6, sfx: 0.85, showFps: false, reduceMotion: false, haptics: true },
        };
      }
      let S = defaultSave();
      let saveOk = false,
        saveReady = false,
        saveBlocked = false,
        hasExistingSave = false;
      const num = (v, lo, hi, d) => (typeof v === 'number' && isFinite(v) ? clamp(v, lo, hi) : d);
      function sanitize(raw) {
        const d = defaultSave();
        if (!raw || typeof raw !== 'object') return d;
        if (typeof raw.schemaVersion === 'number' && raw.schemaVersion > SAVE_V) {
          saveBlocked = true;
          return d;
        } // never overwrite a newer schema
        d.coins = num(raw.coins, 0, 1e15, 0);
        d.life = Math.max(d.coins, num(raw.life, 0, 1e15, 0));
        const lv = raw.lv || {};
        for (const k of UPS) d.lv[k] = num(lv[k], 0, 60, 0) | 0;
        d.gates = num(raw.gates, 0, 9, 0) | 0;
        d.ended = raw.ended === true && d.gates >= 9;
        d.firstLaunchSeen = raw.firstLaunchSeen === true;
        d.sweetDay = num(raw.sweetDay, -1, 1e7, -1) | 0;
        d.sweetType = num(raw.sweetType, 0, 3, 0) | 0;
        d.sweetCount = num(raw.sweetCount, 0, PRO_LOGIC.SWEET_DAILY_CAP, 0) | 0;
        d.tut = num(raw.tut, 0, 9, 0) | 0;
        d.unloads = num(raw.unloads, 0, 1e7, 0) | 0;
        if (Array.isArray(raw.left))
          for (let i = 0; i < 10; i++) d.left[i] = num(raw.left[i], 0.2, 1, 1);
        if (Array.isArray(raw.gold))
          for (let i = 0; i < 10; i++) d.gold[i] = num(raw.gold[i], 0, 10, 0) | 0;
        d.own = Array.isArray(raw.own)
          ? [...new Set(raw.own.filter((x) => typeof x === 'string' && /^[ph][1-5]$/.test(x)))]
          : [];
        d.paint = num(raw.paint, 0, 5, 0) | 0;
        d.hat = num(raw.hat, 0, 5, 0) | 0;
        if (d.paint && !d.own.includes('p' + d.paint)) d.paint = 0;
        if (d.hat && !d.own.includes('h' + d.hat)) d.hat = 0;
        d.day = num(raw.day, 0, 1e7, 0) | 0;
        d.streak = num(raw.streak, 0, 7, 0) | 0;
        const st = raw.settings || {};
        d.settings.music = num(st.music, 0, 1, 0.6);
        d.settings.sfx = num(st.sfx, 0, 1, 0.85);
        d.settings.showFps = st.showFps === true;
        Object.assign(d.settings, PRO_LOGIC.sanitizeComfortSettings(st));
        return d;
      }
      function withTimeout(p, ms) {
        return Promise.race([
          p,
          new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), ms)),
        ]);
      }
      async function loadSave() {
        try {
          if (!window.lib || !window.lib.getUserGameState) return false;
          const r = await withTimeout(window.lib.getUserGameState(), 6000);
          hasExistingSave = !!(r && r.state && typeof r.state === 'object');
          S = sanitize(r && r.state);
          return true;
        } catch (e) {
          log('save load failed: ' + e.message);
          return false;
        }
      }
      let saveT = 0,
        saveLast = 0,
        saving = false;
      function saveSoon(critical) {
        if (!saveReady || saveBlocked) return;
        const now = performance.now();
        if (critical && now - saveLast > 1000) return saveNow();
        clearTimeout(saveT);
        saveT = setTimeout(saveNow, Math.max(1500, 4000 - (now - saveLast)));
      }
      async function saveNow() {
        if (saving || !saveReady || saveBlocked || !window.lib || !window.lib.saveUserGameState)
          return;
        saving = true;
        saveLast = performance.now();
        try {
          await withTimeout(window.lib.saveUserGameState(JSON.parse(JSON.stringify(S))), 8000);
          saveOk = true;
        } catch (e) {
          log('save failed: ' + e.message);
        }
        saving = false;
      }

      /* ---------- global leaderboard: Candy Score = lifetime coins earned (never decreases; METADATA.md) ---------- */
      let board = { entries: [], userRank: null },
        lbLast = 0,
        lbT = 0,
        lbSent = -1;
      async function submitScore() {
        lbLast = performance.now();
        const sc = Math.floor(S.life);
        if (sc === lbSent) return;
        try {
          if (!window.lib || !window.lib.addPlayerScoreToLeaderboard) return;
          const r = await withTimeout(window.lib.addPlayerScoreToLeaderboard(sc, 20), 8000);
          lbSent = sc;
          if (r && Array.isArray(r.entries))
            board = { entries: r.entries, userRank: r.userRank == null ? null : r.userRank };
          onBoard();
        } catch (e) {
          log('lb submit failed: ' + e.message);
        }
      }
      function submitSoon() {
        clearTimeout(lbT);
        lbT = setTimeout(submitScore, performance.now() - lbLast > 20000 ? 400 : 6000);
      }
      async function fetchBoard() {
        try {
          if (!window.lib || !window.lib.getTopNEntriesFromLeaderboard) return;
          const r = await withTimeout(window.lib.getTopNEntriesFromLeaderboard(20), 8000);
          if (r && Array.isArray(r.entries))
            board = { entries: r.entries, userRank: r.userRank == null ? null : r.userRank };
          onBoard();
        } catch (e) {
          log('lb read failed: ' + e.message);
        }
      }

      /* ---------- threads (quality-mandate 0ad): every CPU job that needs neither DOM nor GL runs in a worker ----------
   Kernel jobs: procedural textures + normal maps, candy piles per land, the per-frame candy physics (worker 0 owns every
   land's pieces: Verlet + grid + sleep/wake, cart push, suction; one small message per frame), particles,
   each land's candy grid; one small message per frame), SFX + music PCM synthesis. No worker (old browser, blocked
   Blob) = the same kernel on the main thread; the game never crashes on it. */
      function cmKernel() {
        function hash(x, y, s) {
          let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(s, 982451653)) | 0;
          h = Math.imul(h ^ (h >>> 13), 1274126177);
          return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
        }
        function vnoise(x, y, s, P) {
          // tileable value noise, period P cells
          const xi = Math.floor(x),
            yi = Math.floor(y),
            xf = x - xi,
            yf = y - yi;
          const a = hash(((xi % P) + P) % P, ((yi % P) + P) % P, s),
            b = hash((((xi + 1) % P) + P) % P, ((yi % P) + P) % P, s);
          const c = hash(((xi % P) + P) % P, (((yi + 1) % P) + P) % P, s),
            d = hash((((xi + 1) % P) + P) % P, (((yi + 1) % P) + P) % P, s);
          const u = xf * xf * (3 - 2 * xf),
            v = yf * yf * (3 - 2 * yf);
          return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
        }
        function fbm(x, y, s, P) {
          return (
            vnoise(x, y, s, P) * 0.55 +
            vnoise(x * 2, y * 2, s + 7, P * 2) * 0.3 +
            vnoise(x * 4, y * 4, s + 13, P * 4) * 0.15
          );
        }
        const hex = (c) => [(c >> 16) & 255, (c >> 8) & 255, c & 255];
        const mix = (a, b, t) => [
          a[0] + (b[0] - a[0]) * t,
          a[1] + (b[1] - a[1]) * t,
          a[2] + (b[2] - a[2]) * t,
        ];
        // textures: n x n RGBA albedo + a height field turned into a tangent-space normal map (all tileable)
        function tex(kind, n) {
          const rgba = new Uint8Array(n * n * 4),
            H = new Float32Array(n * n);
          for (let y = 0; y < n; y++)
            for (let x = 0; x < n; x++) {
              const u = x / n,
                v = y / n,
                i = y * n + x;
              let c,
                h = 0;
              const nz = fbm(u * 8, v * 8, kind * 11 + 3, 8);
              if (kind === 0) {
                // Jelly Garden: mint jelly tiles, soft domes, sprinkles
                const gx = (u * 4) % 1,
                  gy = (v * 4) % 1,
                  d = Math.hypot(gx - 0.5, gy - 0.5);
                h = Math.max(0, 0.42 - d) * 2.2;
                c = mix(hex(0x7fe0b4), hex(0xb8f5d6), h * 1.4 + nz * 0.2);
                const sp = hash(Math.floor(u * 64), Math.floor(v * 64), 5);
                if (sp > 0.965) {
                  c = hex([0xff6fae, 0xffd23f, 0x6fc8ff, 0xffffff][Math.floor(sp * 400) % 4]);
                  h += 0.3;
                }
              } else if (kind === 1) {
                // Gummy Cave: glossy pink-purple rock with gummy pebbles
                const cell = vnoise(u * 10, v * 10, 21, 10);
                h = Math.pow(cell, 2) + nz * 0.3;
                c = mix(hex(0xb0508c), hex(0xf08ac4), h);
              } else if (kind === 2) {
                // Choco River banks: waffle grid in milk chocolate
                const gx = Math.abs(((u * 6) % 1) - 0.5),
                  gy = Math.abs(((v * 6) % 1) - 0.5),
                  e = Math.max(gx, gy);
                h = e > 0.4 ? 1 : 0.35 + nz * 0.15;
                c = mix(hex(0x6a3a1e), hex(0xb07040), h * 0.8 + nz * 0.2);
              } else if (kind === 3) {
                // Lolli Forest: lilac ground with soft swirl candies
                const gx = ((u * 3) % 1) - 0.5,
                  gy = ((v * 3) % 1) - 0.5,
                  r = Math.hypot(gx, gy),
                  a = Math.atan2(gy, gx);
                const sw = Math.sin(r * 40 - a * 2) > 0 && r < 0.42;
                h = r < 0.42 ? 0.6 : 0.2 + nz * 0.2;
                c = sw
                  ? hex(0xff8fc8)
                  : r < 0.42
                    ? hex(0xfff0f8)
                    : mix(hex(0xc9a8f0), hex(0xe2cdf8), nz);
              } else if (kind === 4) {
                // Rainbow Castle: pastel diagonal stripes with stars
                const s = Math.floor(((u + v) * 7) % 6),
                  cols = [0xff9aa8, 0xffc87a, 0xfff08a, 0x9ff0b0, 0x9ad0ff, 0xc8a8ff];
                c = mix(hex(cols[s]), [255, 255, 255], 0.15 + nz * 0.2);
                h = 0.3 + nz * 0.4;
              } else if (kind === 5) {
                // candy-cane wall: red / white diagonal stripes with a glossy band
                const st = (u * 2 + v * 2) % 1 < 0.5;
                c = st ? hex(0xf03a5a) : hex(0xfff4f4);
                h = 0.5 + 0.3 * Math.sin(v * TAU2 * 2) + nz * 0.1;
                c = mix(c, [255, 255, 255], Math.max(0, Math.sin(v * TAU2)) * 0.15);
              } else if (kind === 6) {
                // candy gloss: near-white speckled sugar (tinted by instance colour)
                h = nz;
                c = mix([235, 235, 235], [255, 255, 255], nz);
                if (hash(x, y, 9) > 0.985) c = [255, 255, 255];
              } else if (kind === 8) {
                // Marshmallow Clouds: soft pillow tiles, white and baby pink
                const gx = ((u * 3) % 1) - 0.5,
                  gy = ((v * 3) % 1) - 0.5,
                  e = Math.max(Math.abs(gx), Math.abs(gy));
                h = Math.max(0, 0.5 - e) * 2 + nz * 0.15;
                c = mix(
                  (Math.floor(u * 3) + Math.floor(v * 3)) % 2 ? hex(0xffe4f0) : hex(0xfffaf4),
                  [255, 255, 255],
                  h * 0.4
                );
              } else if (kind === 9) {
                // Ice Cream Glacier: pastel ice with waffle-cone crumbs
                h = Math.pow(fbm(u * 4, v * 4, 31, 4), 1.5);
                c = mix(hex(0x9fd8ff), hex(0xeaf8ff), h);
                if (hash(Math.floor(u * 48), Math.floor(v * 48), 8) > 0.97) {
                  c = hex(0xd8a060);
                  h += 0.3;
                }
              } else if (kind === 10) {
                // Cotton Candy Sky: fluffy pink / blue swirls
                const sw = Math.sin((u + fbm(u * 3, v * 3, 41, 3) * 0.6) * TAU2 * 3);
                h = 0.4 + sw * 0.2 + nz * 0.3;
                c = mix(hex(0xffb0dc), hex(0xb0d8ff), sw * 0.5 + 0.5);
              } else if (kind === 11) {
                // Caramel Volcano: amber caramel with glossy cracks
                const cr = Math.abs(vnoise(u * 9, v * 9, 51, 9) - 0.5);
                h = cr < 0.05 ? 0 : 0.6 + nz * 0.3;
                c = cr < 0.05 ? hex(0xffd070) : mix(hex(0xa8581c), hex(0xd88a30), nz);
              } else if (kind === 12) {
                // Candy King's Vault: gold tiles with gem studs
                const gx = (u * 6) % 1,
                  gy = (v * 6) % 1,
                  e = Math.max(Math.abs(gx - 0.5), Math.abs(gy - 0.5));
                h = e > 0.44 ? 0 : 0.7;
                c = e > 0.44 ? hex(0x8a5a10) : mix(hex(0xe8b030), hex(0xfff0a0), nz);
                if (Math.hypot(gx - 0.5, gy - 0.5) < 0.08)
                  c = hex(
                    [0xff4f8f, 0x4fc8ff, 0x6fe07f][(Math.floor(u * 6) + Math.floor(v * 6)) % 3]
                  );
              } else {
                // factory: cream and pink tiles
                const gx = Math.floor(u * 8),
                  gy = Math.floor(v * 8),
                  e = Math.max(Math.abs(((u * 8) % 1) - 0.5), Math.abs(((v * 8) % 1) - 0.5));
                c = (gx + gy) % 2 ? hex(0xffd6e8) : hex(0xfff6ec);
                h = e > 0.45 ? 0 : 0.6;
                c = mix(c, [120, 70, 90], e > 0.45 ? 0.35 : nz * 0.08);
              }
              rgba[i * 4] = c[0];
              rgba[i * 4 + 1] = c[1];
              rgba[i * 4 + 2] = c[2];
              rgba[i * 4 + 3] = 255;
              H[i] = h;
            }
          const nrm = new Uint8Array(n * n * 4),
            k = 2.2;
          for (let y = 0; y < n; y++)
            for (let x = 0; x < n; x++) {
              const l = H[y * n + ((x - 1 + n) % n)],
                r = H[y * n + ((x + 1) % n)],
                t = H[((y - 1 + n) % n) * n + x],
                b = H[((y + 1) % n) * n + x];
              let nx = (l - r) * k,
                ny = (t - b) * k,
                nz2 = 1;
              const L = Math.hypot(nx, ny, nz2);
              nx /= L;
              ny /= L;
              nz2 /= L;
              const i = (y * n + x) * 4;
              nrm[i] = (nx * 0.5 + 0.5) * 255;
              nrm[i + 1] = (ny * 0.5 + 0.5) * 255;
              nrm[i + 2] = (nz2 * 0.5 + 0.5) * 255;
              nrm[i + 3] = 255;
            }
          return { rgba, nrm };
        }
        const TAU2 = Math.PI * 2;
        // candy piles (2026-10-23: physical candy like Zombie Miner's ore). Pieces are packed into domes on a hex lattice, layer
        // on layer, plus a few strays; no two pieces overlap. Sorted by 2 m cell so neighbours share an index range (small GPU
        // uploads). Layout per piece, stride 6: x, z, angle word, scale, colour index (4 = golden), y.
        function pileGen(count, seed, x0, x1, z0, z1, rb) {
          let s = seed >>> 0;
          const rnd = () => {
            s = (s + 0x6d2b79f5) >>> 0;
            let t = s;
            t = Math.imul(t ^ (t >>> 15), t | 1);
            t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
            return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
          };
          const sp = rb * 2 * 1.22,
            occ = new Map(),
            pts = [];
          const key = (x, y, z) =>
            Math.floor(x / sp) + ',' + Math.floor(y / sp) + ',' + Math.floor(z / sp);
          const free = (x, y, z) => {
            const cx = Math.floor(x / sp),
              cy = Math.floor(y / sp),
              cz = Math.floor(z / sp);
            for (let a = -1; a <= 1; a++)
              for (let b = -1; b <= 1; b++)
                for (let c = -1; c <= 1; c++) {
                  const l = occ.get(cx + a + ',' + (cy + b) + ',' + (cz + c));
                  if (l)
                    for (let q = 0; q < l.length; q += 3) {
                      const dx = l[q] - x,
                        dy = l[q + 1] - y,
                        dz = l[q + 2] - z;
                      if (dx * dx + dy * dy + dz * dz < sp * sp * 0.97) return false;
                    }
                }
            return true;
          };
          const place = (x, y, z) => {
            if (!free(x, y, z)) return false;
            const k = key(x, y, z);
            let l = occ.get(k);
            if (!l) occ.set(k, (l = []));
            l.push(x, y, z);
            pts.push(x, y, z);
            return true;
          };
          const strays = Math.floor(count * 0.08);
          for (let m = 0; m < 60 && pts.length / 3 < count - strays; m++) {
            // domes until the count is reached
            const R = 2.0 + rnd() * 1.8,
              H = 1.3 + rnd() * 1.3;
            const cx = x0 + R * 0.5 + rnd() * (x1 - x0 - R),
              cz = z0 + R * 0.5 + rnd() * (z1 - z0 - R);
            const rows = Math.ceil(R / (sp * 0.866)) + 1;
            for (let l = 0; l < 12; l++) {
              const y = rb * 1.15 + l * sp * 0.82;
              if (y > H) break;
              const ox = (l & 1) * sp * 0.5,
                oz = (l & 1) * sp * 0.29;
              for (let j = -rows; j <= rows; j++)
                for (let i = -rows; i <= rows; i++) {
                  if (pts.length / 3 >= count - strays) break;
                  const x = cx + i * sp + (j & 1) * sp * 0.5 + ox + (rnd() - 0.5) * 0.03,
                    z = cz + j * sp * 0.866 + oz + (rnd() - 0.5) * 0.03;
                  const d = Math.hypot(x - cx, z - cz) / R;
                  if (d >= 1 || y > H * (1 - d * d) || x < x0 || x > x1 || z < z0 || z > z1)
                    continue;
                  place(x, y, z);
                }
            }
          }
          for (let g = 0; g < count * 20 && pts.length / 3 < count; g++)
            place(x0 + rnd() * (x1 - x0), rb * 1.15, z0 + rnd() * (z1 - z0));
          const n = pts.length / 3,
            ord = new Array(n);
          for (let i = 0; i < n; i++) ord[i] = i;
          const ck = (i) =>
            Math.floor((pts[i * 3 + 2] - z0) / 2) * 64 + Math.floor((pts[i * 3] - x0) / 2);
          ord.sort((a, b) => ck(a) - ck(b));
          const out = new Float32Array(count * 6);
          for (let k = 0; k < count; k++) {
            const i = ord[k % n];
            out[k * 6] = pts[i * 3];
            out[k * 6 + 1] = pts[i * 3 + 2];
            out[k * 6 + 5] = k < n ? pts[i * 3 + 1] : -60;
            out[k * 6 + 2] = Math.floor(rnd() * 64) * 16 + rnd() * 6.28;
            out[k * 6 + 3] = 0.85 + rnd() * 0.35;
            out[k * 6 + 4] = rnd() < 1 / 45 ? 4 : Math.floor(rnd() * 4);
          }
          return out;
        }
        // candy physics per land: Verlet spheres on a uniform grid, sleep / wake. Every pile starts asleep; the cart body, the
        // suction and moving neighbours wake pieces, which fall, roll, collapse and settle back to sleep. Only awake pieces
        // are integrated and sent back (records: land, index, x, y, z, angle word).
        const SIM = {},
          MAXAW = 1500,
          GRAV = 22;
        function simInit(land, pos, alive, x0, x1, z0, z1, rb) {
          const n = alive.length,
            h = rb * 2 * 1.6;
          const L = {
            n,
            alive,
            x0,
            x1,
            z0,
            z1,
            h,
            gx: x0 - 1,
            gz: z0 - 1,
            gw: Math.ceil((x1 - x0 + 2) / h),
            gd: Math.ceil((z1 - z0 + 2) / h),
            px: new Float32Array(n),
            py: new Float32Array(n),
            pz: new Float32Array(n),
            ox: new Float32Array(n),
            oy: new Float32Array(n),
            oz: new Float32Array(n),
            r: new Float32Array(n),
            w: new Float32Array(n),
            ex: new Float32Array(n),
            ey: new Float32Array(n),
            ez: new Float32Array(n),
            ew: new Float32Array(n),
            aw: new Uint8Array(n),
            still: new Uint8Array(n),
            list: new Int32Array(MAXAW),
            na: 0,
            slept: new Int32Array(MAXAW),
            ns: 0,
          };
          L.cnt = new Int32Array(L.gw * L.gd + 1);
          L.fill = new Int32Array(L.gw * L.gd);
          L.cells = new Int32Array(n);
          for (let k = 0; k < n; k++) {
            L.px[k] = L.ox[k] = pos[k * 6];
            L.pz[k] = L.oz[k] = pos[k * 6 + 1];
            L.py[k] = L.oy[k] = pos[k * 6 + 5];
            L.w[k] = L.ew[k] = pos[k * 6 + 2];
            L.ex[k] = L.px[k];
            L.ey[k] = L.py[k];
            L.ez[k] = L.pz[k];
            L.r[k] = rb * pos[k * 6 + 3] * (pos[k * 6 + 4] === 4 ? 1.3 : 1);
          }
          SIM[land] = L;
        }
        function cellOf(L, i) {
          return (
            Math.min(L.gd - 1, Math.max(0, Math.floor((L.pz[i] - L.gz) / L.h))) * L.gw +
            Math.min(L.gw - 1, Math.max(0, Math.floor((L.px[i] - L.gx) / L.h)))
          );
        }
        function grid(L) {
          const C = L.gw * L.gd;
          L.cnt.fill(0);
          for (let i = 0; i < L.n; i++) if (L.alive[i]) L.cnt[cellOf(L, i) + 1]++;
          for (let c = 0; c < C; c++) {
            L.cnt[c + 1] += L.cnt[c];
            L.fill[c] = L.cnt[c];
          }
          for (let i = 0; i < L.n; i++) if (L.alive[i]) L.cells[L.fill[cellOf(L, i)]++] = i;
        }
        function wake(L, i) {
          if (L.aw[i] || !L.alive[i] || L.na >= MAXAW) return;
          L.aw[i] = 1;
          L.still[i] = 0;
          L.list[L.na++] = i;
          L.ox[i] = L.px[i];
          L.oy[i] = L.py[i];
          L.oz[i] = L.pz[i];
        }
        function wakeNear(L, x, z, R) {
          const c0 = Math.max(0, Math.floor((x - R - L.gx) / L.h)),
            c1 = Math.min(L.gw - 1, Math.floor((x + R - L.gx) / L.h));
          const r0 = Math.max(0, Math.floor((z - R - L.gz) / L.h)),
            r1 = Math.min(L.gd - 1, Math.floor((z + R - L.gz) / L.h));
          for (let cz = r0; cz <= r1; cz++)
            for (let cx = c0; cx <= c1; cx++) {
              const c = cz * L.gw + cx;
              for (let q = L.cnt[c]; q < L.cnt[c + 1]; q++) {
                const i = L.cells[q];
                const dx = L.px[i] - x,
                  dz = L.pz[i] - z;
                if (dx * dx + dz * dz < R * R) wake(L, i);
              }
            }
        }
        // one frame: cart = position, yaw, velocity; suction = nozzle point, radius, max pieces to take, on/off
        function simStep(land, dt, cx, cz, cyaw, cvx, cvz, sx, sz, sr, smax, son, rec, col) {
          let nr = 0,
            nc = 0;
          const cs = Math.cos(cyaw),
            sn = Math.sin(cyaw);
          for (const key in SIM) {
            const L = SIM[key],
              cur = +key === land;
            if (!cur && L.na === 0) continue;
            const nsub = 2,
              h = Math.min(dt, 1 / 30) / nsub,
              h2 = h * h,
              vmax = 14 * h;
            for (let sub = 0; sub < nsub; sub++) {
              grid(L);
              if (cur && sub === 0) {
                wakeNear(L, cx + sn * 0.45, cz + cs * 0.45, 2.75);
                if (son) wakeNear(L, sx, sz, sr + 0.35);
              }
              for (let a = 0; a < L.na; a++) {
                // integrate
                const i = L.list[a];
                let vx = (L.px[i] - L.ox[i]) * 0.993,
                  vy = (L.py[i] - L.oy[i]) * 0.993,
                  vz = (L.pz[i] - L.oz[i]) * 0.993;
                L.ox[i] = L.px[i];
                L.oy[i] = L.py[i];
                L.oz[i] = L.pz[i];
                vy -= GRAV * h2;
                if (cur && son) {
                  // suction: pulled along the floor toward the nozzle, lifted in the last metre, taken at the mouth
                  const dx = sx - L.px[i],
                    dz = sz - L.pz[i],
                    d = Math.sqrt(dx * dx + dz * dz) + 1e-5;
                  if (d < sr) {
                    const acc = (16 + 46 * (1 - d / sr)) * h2;
                    vx += (dx / d) * acc;
                    vz += (dz / d) * acc;
                    if (d < 1.1) vy += (0.45 - L.py[i]) * 30 * h2 + GRAV * h2 * 0.8;
                    if (d < 0.55 && nc < smax) {
                      L.alive[i] = 0;
                      L.aw[i] = 0;
                      col[nc++] = i;
                      rec[nr * 6] = +key;
                      rec[nr * 6 + 1] = i;
                      rec[nr * 6 + 2] = L.px[i];
                      rec[nr * 6 + 3] = -60;
                      rec[nr * 6 + 4] = L.pz[i];
                      rec[nr * 6 + 5] = L.w[i];
                      nr++;
                      L.list[a] = L.list[--L.na];
                      a--;
                      continue;
                    }
                  }
                }
                const v2 = vx * vx + vy * vy + vz * vz;
                if (v2 > vmax * vmax) {
                  const f = vmax / Math.sqrt(v2);
                  vx *= f;
                  vy *= f;
                  vz *= f;
                }
                L.px[i] += vx;
                L.py[i] += vy;
                L.pz[i] += vz;
              }
              for (let it = 0; it < 2; it++)
                for (let a = 0; a < L.na; a++) {
                  // constraints: neighbours, floor, field walls, cart body
                  const i = L.list[a],
                    ri = L.r[i];
                  const moving =
                    (L.px[i] - L.ox[i]) ** 2 + (L.pz[i] - L.oz[i]) ** 2 > (0.25 * h) ** 2;
                  const gcx = Math.min(L.gw - 1, Math.max(0, Math.floor((L.px[i] - L.gx) / L.h))),
                    gcz = Math.min(L.gd - 1, Math.max(0, Math.floor((L.pz[i] - L.gz) / L.h)));
                  for (let bz = Math.max(0, gcz - 1); bz <= Math.min(L.gd - 1, gcz + 1); bz++)
                    for (let bx = Math.max(0, gcx - 1); bx <= Math.min(L.gw - 1, gcx + 1); bx++) {
                      const c = bz * L.gw + bx;
                      for (let q = L.cnt[c]; q < L.cnt[c + 1]; q++) {
                        const j = L.cells[q];
                        if (j === i || !L.alive[j]) continue;
                        const dx = L.px[i] - L.px[j],
                          dy = L.py[i] - L.py[j],
                          dz = L.pz[i] - L.pz[j],
                          rr = ri + L.r[j],
                          d2 = dx * dx + dy * dy + dz * dz;
                        if (d2 >= rr * rr) {
                          if (moving && !L.aw[j] && d2 < (rr + 0.05) * (rr + 0.05)) wake(L, j);
                          continue;
                        }
                        const d = Math.sqrt(d2) + 1e-6,
                          ov = rr - d,
                          nx = dx / d,
                          ny = dy / d,
                          nz = dz / d;
                        if (!L.aw[j] && (ov > 0.025 || moving)) wake(L, j);
                        const mi = L.aw[j] ? 0.5 : 1;
                        L.px[i] += nx * ov * mi;
                        L.py[i] += ny * ov * mi;
                        L.pz[i] += nz * ov * mi;
                        if (L.aw[j]) {
                          L.px[j] -= nx * ov * 0.5;
                          L.py[j] -= ny * ov * 0.5;
                          L.pz[j] -= nz * ov * 0.5;
                        }
                      }
                    }
                  if (L.py[i] < ri) {
                    // floor with friction (piles keep a slope)
                    L.py[i] = ri;
                    if (L.oy[i] < ri) L.oy[i] = ri;
                    L.ox[i] = L.px[i] - (L.px[i] - L.ox[i]) * 0.8;
                    L.oz[i] = L.pz[i] - (L.pz[i] - L.oz[i]) * 0.8;
                  }
                  if (L.px[i] < L.x0 + ri) L.px[i] = L.x0 + ri;
                  else if (L.px[i] > L.x1 - ri) L.px[i] = L.x1 - ri;
                  if (L.pz[i] < L.z0 + ri) L.pz[i] = L.z0 + ri;
                  else if (L.pz[i] > L.z1 - ri) L.pz[i] = L.z1 - ri;
                  if (cur && L.py[i] < 2.9 + ri) {
                    // the cart body (box, local: side +-1.05, back -1.35 .. front 2.2, as tall as a pile) shoves pieces out
                    const dx = L.px[i] - cx,
                      dz = L.pz[i] - cz,
                      f = dx * sn + dz * cs,
                      s = dx * cs - dz * sn;
                    const e1 = 1.05 + ri - s,
                      e2 = s + 1.05 + ri,
                      e3 = 2.2 + ri - f,
                      e4 = f + 1.35 + ri;
                    if (e1 > 0 && e2 > 0 && e3 > 0 && e4 > 0) {
                      let m = e1,
                        ux = cs,
                        uz = -sn;
                      if (e2 < m) {
                        m = e2;
                        ux = -cs;
                        uz = sn;
                      }
                      if (e3 < m) {
                        m = e3;
                        ux = sn;
                        uz = cs;
                      }
                      if (e4 < m) {
                        m = e4;
                        ux = -sn;
                        uz = -cs;
                      }
                      L.px[i] += ux * m;
                      L.pz[i] += uz * m;
                      L.ox[i] = L.px[i] - cvx * h * 1.05 - ux * 0.6 * h;
                      L.oz[i] = L.pz[i] - cvz * h * 1.05 - uz * 0.6 * h;
                    }
                  }
                }
              for (let a = 0; a < L.na; a++) {
                // roll + sleep
                const i = L.list[a];
                const dx = L.px[i] - L.ox[i],
                  dy = L.py[i] - L.oy[i],
                  dz = L.pz[i] - L.oz[i],
                  hd = Math.sqrt(dx * dx + dz * dz);
                if (hd > 2e-4) {
                  const q =
                    Math.round(((Math.atan2(dz, dx) + Math.PI * 1.5) / (Math.PI * 2)) * 64) & 63;
                  L.w[i] = q * 16 + (((L.w[i] % 16) + hd / L.r[i]) % 6.2832);
                }
                if (hd * hd + dy * dy < 0.12 * h * (0.12 * h)) {
                  if (++L.still[i] > 20) {
                    L.aw[i] = 0;
                    L.list[a] = L.list[--L.na];
                    a--;
                    if (L.ns < MAXAW) L.slept[L.ns++] = i;
                  }
                } else L.still[i] = 0;
              }
            }
            const emit = (i, force) => {
              // only pieces that visibly moved since their last record (GPU upload stays small)
              if (
                !force &&
                Math.abs(L.px[i] - L.ex[i]) +
                  Math.abs(L.py[i] - L.ey[i]) +
                  Math.abs(L.pz[i] - L.ez[i]) <
                  0.012 &&
                Math.abs(L.w[i] - L.ew[i]) < 0.09
              )
                return;
              L.ex[i] = L.px[i];
              L.ey[i] = L.py[i];
              L.ez[i] = L.pz[i];
              L.ew[i] = L.w[i];
              rec[nr * 6] = +key;
              rec[nr * 6 + 1] = i;
              rec[nr * 6 + 2] = L.px[i];
              rec[nr * 6 + 3] = L.py[i];
              rec[nr * 6 + 4] = L.pz[i];
              rec[nr * 6 + 5] = L.w[i];
              nr++;
            };
            for (let a = 0; a < L.na && nr < MAXAW * 2; a++) emit(L.list[a]);
            for (let a = 0; a < L.ns && nr < MAXAW * 2; a++)
              if (L.alive[L.slept[a]]) emit(L.slept[a], true);
            L.ns = 0;
          }
          return nr * 1024 + nc;
        }
        function simRevive(land, idx, xz, seed) {
          // candy rain: pieces come back high above a new spot and fall onto the piles
          const L = SIM[land];
          if (!L) return;
          let s = seed >>> 0;
          for (let j = 0; j < idx.length; j++) {
            const i = idx[j];
            s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
            L.alive[i] = 1;
            L.px[i] = xz[j * 2];
            L.pz[i] = xz[j * 2 + 1];
            L.py[i] = 7 + (s / 4294967296) * 6;
            L.aw[i] = 0;
            wake(L, i);
            L.oy[i] = L.py[i] + 0.02;
            L.ey[i] = -99; // forces its first record
          }
        }
        // sound: mono PCM, pure math (no audio API needed in the worker)
        function env(t, a, d) {
          return t < a ? t / a : Math.exp(-(t - a) / d);
        }
        function sfx(name, sr) {
          const dur =
            {
              pop: 0.12,
              coin: 0.32,
              buy: 0.6,
              gate: 1.4,
              boost: 0.6,
              power: 0.8,
              full: 0.45,
              whoosh: 0.5,
              rain: 1.2,
              step: 0.08,
              ding: 0.9,
              chest: 1.1,
            }[name] || 0.3;
          const N = Math.floor(dur * sr),
            o = new Float32Array(N);
          let ph = 0,
            ph2 = 0,
            seed = 1;
          const noise = () => {
            seed = (seed * 16807) % 2147483647;
            return seed / 1073741823.5 - 1;
          };
          for (let i = 0; i < N; i++) {
            const t = i / sr;
            let v = 0;
            if (name === 'pop') {
              const f = 900 - t * 4200;
              ph += f / sr;
              v = Math.sin(ph * TAU2) * env(t, 0.004, 0.035);
            } else if (name === 'coin') {
              const f = t < 0.08 ? 1320 : 1980;
              ph += f / sr;
              v = (Math.sin(ph * TAU2) + 0.3 * Math.sin(ph * TAU2 * 2)) * env(t, 0.003, 0.11) * 0.7;
            } else if (name === 'buy') {
              const notes = [523, 659, 784, 1047],
                k = Math.min(3, Math.floor(t / 0.11)),
                f = notes[k];
              ph += f / sr;
              v =
                (Math.sin(ph * TAU2) * 0.7 + Math.sin(ph * TAU2 * 3) * 0.12) *
                env(t - k * 0.11, 0.004, 0.14) *
                0.8;
            } else if (name === 'gate') {
              const notes = [392, 523, 659, 784, 1047],
                k = Math.min(4, Math.floor(t / 0.16)),
                f = notes[k];
              ph += f / sr;
              ph2 += (f * 1.5) / sr;
              v =
                (Math.sin(ph * TAU2) * 0.6 + Math.sin(ph2 * TAU2) * 0.25) *
                env(t - k * 0.16, 0.01, k === 4 ? 0.5 : 0.2) *
                0.8;
            } else if (name === 'boost') {
              const f = 160 + t * 900;
              ph += f / sr;
              v = (((ph % 1) * 2 - 1) * 0.35 + noise() * 0.25) * env(t, 0.03, 0.25);
            } else if (name === 'power') {
              const f = 700 + Math.sin(t * 40) * 200 + t * 900;
              ph += f / sr;
              v = Math.sin(ph * TAU2) * env(t, 0.01, 0.3) * 0.6;
            } else if (name === 'full') {
              const f = 330 - t * 300 + Math.sin(t * 60) * 40;
              ph += f / sr;
              v = Math.sin(ph * TAU2) * env(t, 0.01, 0.18) * 0.7;
            } else if (name === 'whoosh') {
              v = noise() * env(t, 0.12, 0.15) * 0.5 * (0.5 + 0.5 * Math.sin(t * 30));
            } else if (name === 'rain') {
              const k = Math.floor(t / 0.07),
                f = 1200 + ((k * 7919) % 9) * 160;
              ph += f / sr;
              v = Math.sin(ph * TAU2) * env(t - k * 0.07, 0.002, 0.06) * 0.35 * (1 - t / dur);
            } else if (name === 'ding') {
              const f = 1568;
              ph += f / sr;
              ph2 += (f * 2.76) / sr;
              v = (Math.sin(ph * TAU2) * 0.6 + Math.sin(ph2 * TAU2) * 0.25) * env(t, 0.002, 0.28);
            } // bell: golden candy
            else if (name === 'chest') {
              const notes = [523, 659, 784, 1047, 1319],
                k = Math.min(4, Math.floor(t / 0.09)),
                f = notes[k];
              ph += f / sr;
              v =
                (Math.sin(ph * TAU2) * 0.6 + noise() * 0.08 * env(t, 0.005, 0.05)) *
                env(t - k * 0.09, 0.003, k === 4 ? 0.4 : 0.1) *
                0.8;
            } else {
              v = noise() * env(t, 0.002, 0.02) * 0.4;
            }
            o[i] = v;
          }
          return o;
        }
        // music: 16 bars at 112 bpm, bouncy candy pop, rendered as 3 sample-aligned layers that loop together (adaptive mix:
        // 0 base = bass, chords, kick, hats; 1 rhythm = shaker 16ths + chord arpeggio; 2 festive = lead melody + bells)
        function music(sr, layer) {
          const bpm = 112,
            beat = 60 / bpm,
            bars = 16,
            N = Math.floor(bars * 4 * beat * sr),
            o = new Float32Array(N);
          const prog = [
            [60, 64, 67],
            [57, 60, 64],
            [65, 69, 72],
            [67, 71, 74],
          ];
          const mel = [
            72, 74, 76, 79, 76, 74, 72, -1, 69, 72, 74, 72, 69, 67, -1, -1, 77, 76, 74, 72, 74, 76,
            77, 79, 79, 76, 72, 74, 76, -1, 72, -1,
          ];
          const mf = (m) => 440 * Math.pow(2, (m - 69) / 12);
          for (let i = 0; i < N; i++) {
            const t = i / sr,
              b = t / beat,
              bar = Math.floor(b / 4),
              ch = prog[bar % 4],
              bb = b % 1;
            let v = 0;
            if (layer === 0) {
              const bf = mf(ch[0] - 24),
                bt = b % 0.5; // bass on eighths
              v += Math.sin(TAU2 * bf * t) * Math.exp(-bt * 5) * 0.22;
              for (let c = 0; c < 3; c++)
                v += Math.sin(TAU2 * mf(ch[c]) * t) * 0.035 * (0.6 + 0.4 * Math.exp(-bb * 3));
              const ht = (b * 2) % 1;
              v += (hash(i, 3, 1) * 2 - 1) * Math.exp(-ht * 40) * 0.05;
              if (bb < 0.12 && Math.floor(b) % 2 === 0)
                v += Math.sin(TAU2 * (80 - bb * 300) * t) * (1 - bb / 0.12) * 0.25;
            } else if (layer === 1) {
              const st = (b * 4) % 1,
                k = Math.floor(b * 4); // 16ths: shaker + arpeggio up the chord
              v += (hash(i, 7, 2) * 2 - 1) * Math.exp(-st * 30) * (k % 2 ? 0.03 : 0.05);
              const f = mf(ch[k % 3] + 12 * ((k >> 2) % 2));
              v +=
                (Math.sin(TAU2 * f * t) + 0.35 * Math.sin(TAU2 * f * 3 * t)) *
                Math.exp(-st * 7) *
                0.06;
            } else {
              const s2 = Math.floor(b * 2) % 32,
                m = mel[(s2 + (bar >= 8 ? 8 : 0)) % 32],
                mt = (b * 2) % 1;
              if (m > 0 && bar % 8 !== 7) {
                const f = mf(m);
                v +=
                  (Math.sin(TAU2 * f * t) * 0.6 + Math.sin(TAU2 * f * 2 * t) * 0.2) *
                  Math.exp(-mt * 4) *
                  0.16;
              }
              if (bb < 0.5 && Math.floor(b) % 4 === 0) {
                const f = mf(ch[2] + 24);
                v += Math.sin(TAU2 * f * t) * Math.exp(-bb * 6) * 0.05;
              } // bell on each bar
            }
            o[i] = v * 0.9;
          }
          const F = Math.floor(sr * 0.02); // seamless loop: crossfade the tail into the head (same length for every layer)
          for (let i = 0; i < F; i++) {
            const a = i / F;
            o[i] = o[i] * a + o[N - F + i] * (1 - a);
          }
          return o.subarray(0, N - F);
        }
        // particle simulation (fx): spawns arrive as [x y z vx vy vz life size grav r g b] x spn; the step writes the instance
        // matrices (uniform scale + position) and colours of the live particles; swap-remove keeps them packed (count = n)
        const PS = 13,
          PMAX = 700,
          PP = new Float32Array(PMAX * PS);
        let pn = 0;
        function pStep(dt, sp, spn, outM, outC) {
          for (let j = 0; j < spn && pn < PMAX; j++) {
            const a = j * 12,
              o = pn * PS;
            PP[o] = sp[a];
            PP[o + 1] = sp[a + 1];
            PP[o + 2] = sp[a + 2];
            PP[o + 3] = sp[a + 3];
            PP[o + 4] = sp[a + 4];
            PP[o + 5] = sp[a + 5];
            PP[o + 6] = sp[a + 6];
            PP[o + 7] = sp[a + 6];
            PP[o + 8] = sp[a + 7];
            PP[o + 9] = sp[a + 8];
            PP[o + 10] = sp[a + 9];
            PP[o + 11] = sp[a + 10];
            PP[o + 12] = sp[a + 11];
            pn++;
          }
          for (let i = 0; i < pn; i++) {
            const o = i * PS;
            PP[o + 6] -= dt;
            if (PP[o + 6] <= 0 || PP[o + 1] < -0.5) {
              pn--;
              if (i !== pn) {
                const q = pn * PS;
                for (let k = 0; k < PS; k++) PP[o + k] = PP[q + k];
              }
              i--;
              continue;
            }
            PP[o + 4] -= PP[o + 9] * dt;
            PP[o] += PP[o + 3] * dt;
            PP[o + 1] += PP[o + 4] * dt;
            PP[o + 2] += PP[o + 5] * dt;
            if (PP[o + 1] < 0.05 && PP[o + 4] < 0) {
              PP[o + 1] = 0.05;
              PP[o + 4] *= -0.35;
              PP[o + 3] *= 0.7;
              PP[o + 5] *= 0.7;
            }
          }
          for (let i = 0; i < pn; i++) {
            const o = i * PS,
              m = i * 16,
              k = PP[o + 6] / PP[o + 7],
              sc = PP[o + 8] * (k < 0.3 ? k / 0.3 : 1) * 10;
            outM[m] = sc;
            outM[m + 1] = 0;
            outM[m + 2] = 0;
            outM[m + 3] = 0;
            outM[m + 4] = 0;
            outM[m + 5] = sc;
            outM[m + 6] = 0;
            outM[m + 7] = 0;
            outM[m + 8] = 0;
            outM[m + 9] = 0;
            outM[m + 10] = sc;
            outM[m + 11] = 0;
            outM[m + 12] = PP[o];
            outM[m + 13] = PP[o + 1];
            outM[m + 14] = PP[o + 2];
            outM[m + 15] = 1;
            outC[i * 3] = PP[o + 10];
            outC[i * 3 + 1] = PP[o + 11];
            outC[i * 3 + 2] = PP[o + 12];
          }
          return pn;
        }
        return { tex, pileGen, simInit, simStep, simRevive, sfx, music, pStep };
      }
      const CM_KERNEL = cmKernel();
      const THREADS = {
        workers: [],
        ok: false,
        rt: [],
        seq: 1,
        wait: new Map(),
        sBusy: false,
        sOut: null,
        acc: 0,
        rec: new Float32Array(6 * 3000),
        col: new Int32Array(512),
        c: new Float32Array(10),
      };
      function threadsInit() {
        const n = clamp((navigator.hardwareConcurrency || 2) - 1, 1, 3);
        const src =
          'const K=(' +
          cmKernel.toString() +
          ')();onmessage=(e)=>{const d=e.data;' +
          "if(d.t==='tex'){const r=K.tex(d.kind,d.n);postMessage({id:d.id,r},[r.rgba.buffer,r.nrm.buffer]);}" +
          "else if(d.t==='pile'){const r=K.pileGen(d.count,d.seed,d.x0,d.x1,d.z0,d.z1,d.rb);postMessage({id:d.id,r},[r.buffer]);}" +
          "else if(d.t==='sfx'){const r=K.sfx(d.name,d.sr);postMessage({id:d.id,r},[r.buffer]);}" +
          "else if(d.t==='music'){const r=K.music(d.sr,d.layer).slice();postMessage({id:d.id,r},[r.buffer]);}" +
          "else if(d.t==='si'){K.simInit(d.land,d.pos,d.alive,d.x0,d.x1,d.z0,d.z1,d.rb);}" +
          "else if(d.t==='sr'){K.simRevive(d.land,d.idx,d.xz,d.seed);}" +
          "else if(d.t==='s'){const c=d.c,n=K.simStep(d.land,d.dt,c[0],c[1],c[2],c[3],c[4],c[5],c[6],c[7],c[8],c[9],d.rec,d.col);postMessage({t:'s',n,rec:d.rec,col:d.col,ts:d.ts},[d.rec.buffer,d.col.buffer]);}" +
          "else if(d.t==='p'){const n=K.pStep(d.dt,d.sp,d.spn,d.m,d.c);postMessage({t:'p',n,m:d.m,c:d.c,sp:d.sp,ts:d.ts},[d.m.buffer,d.c.buffer,d.sp.buffer]);}};";
        let url = null;
        try {
          url = URL.createObjectURL(new Blob([src], { type: 'text/javascript' }));
        } catch (e) {
          url = null;
        }
        for (let i = 0; i < n; i++) {
          let w = null;
          try {
            w = new Worker(url || 'data:text/javascript;charset=utf-8,' + encodeURIComponent(src));
          } catch (e) {
            try {
              w = new Worker('data:text/javascript;charset=utf-8,' + encodeURIComponent(src));
            } catch (e2) {
              w = null;
            }
          }
          if (!w) break;
          w.onmessage = onWorkerMsg;
          w.onerror = (e) => {
            log('worker error ' + (e.message || ''));
          };
          THREADS.workers.push(w);
        }
        THREADS.ok = THREADS.workers.length > 0 && !window.__noWorkers; // QA: __noWorkers proves the main-thread fallback plays
        log(
          'threads: ' + (THREADS.ok ? THREADS.workers.length + ' workers' : 'main-thread fallback')
        );
      }
      function onWorkerMsg(e) {
        const d = e.data;
        if (d.t === 'p') {
          fxResult(d);
          return;
        } // particle step (55_fx)
        if (d.t === 's') {
          // candy physics result (records of moved pieces + pieces taken by the nozzle)
          THREADS.sBusy = false;
          THREADS.sOut = d;
          THREADS.rec = d.rec;
          THREADS.col = d.col;
          THREADS.rt.push(performance.now() - d.ts);
          if (THREADS.rt.length > 240) THREADS.rt.shift();
          return;
        }
        const cb = THREADS.wait.get(d.id);
        if (cb) {
          THREADS.wait.delete(d.id);
          cb(d.r);
        }
      }
      let rr = 0;
      function job(msg) {
        // texture / scatter / sound jobs, round-robin over the workers after the first (the first owns suction)
        if (!THREADS.ok) {
          const K = CM_KERNEL;
          return Promise.resolve(
            msg.t === 'tex'
              ? K.tex(msg.kind, msg.n)
              : msg.t === 'pile'
                ? K.pileGen(msg.count, msg.seed, msg.x0, msg.x1, msg.z0, msg.z1, msg.rb)
                : msg.t === 'music'
                  ? K.music(msg.sr, msg.layer)
                  : K.sfx(msg.name, msg.sr)
          );
        }
        return new Promise((res) => {
          const id = THREADS.seq++;
          THREADS.wait.set(id, res);
          const w =
            THREADS.workers.length > 1
              ? THREADS.workers[1 + (rr++ % (THREADS.workers.length - 1))]
              : THREADS.workers[0];
          w.postMessage(Object.assign({ id }, msg));
        });
      }
      function simInitLand(land, pos, alive, F, rb) {
        // the worker gets its own copy (the main thread keeps drawing from its own)
        if (THREADS.ok)
          THREADS.workers[0].postMessage({
            t: 'si',
            land,
            pos: pos.slice(),
            alive: alive.slice(),
            x0: F.x0,
            x1: F.x1,
            z0: F.z0,
            z1: F.z1,
            rb,
          });
        else CM_KERNEL.simInit(land, pos.slice(), alive.slice(), F.x0, F.x1, F.z0, F.z1, rb);
      }
      function simReviveLand(land, idx, xz) {
        const seed = (R() * 4294967295) >>> 0;
        if (THREADS.ok) THREADS.workers[0].postMessage({ t: 'sr', land, idx, xz, seed });
        else CM_KERNEL.simRevive(land, idx, xz, seed);
      }
      // one step per frame; the answer arrives next frame (render is one frame behind the worker, never waits on it).
      // A frame that finds the worker still busy adds its dt to the next step, so physics time never drops.
      function simSend(land, dt, cx, cz, yaw, vx, vz, sx, sz, sr, smax, son) {
        THREADS.acc += dt;
        if (THREADS.sBusy) return;
        const c = THREADS.c;
        c[0] = cx;
        c[1] = cz;
        c[2] = yaw;
        c[3] = vx;
        c[4] = vz;
        c[5] = sx;
        c[6] = sz;
        c[7] = sr;
        c[8] = smax;
        c[9] = son ? 1 : 0;
        const step = Math.min(THREADS.acc, 1 / 20);
        THREADS.acc = 0;
        if (!THREADS.ok) {
          const n = CM_KERNEL.simStep(
            land,
            step,
            cx,
            cz,
            yaw,
            vx,
            vz,
            sx,
            sz,
            sr,
            smax,
            son ? 1 : 0,
            THREADS.rec,
            THREADS.col
          );
          THREADS.sOut = { n, rec: THREADS.rec, col: THREADS.col };
          return;
        }
        THREADS.sBusy = true;
        THREADS.workers[0].postMessage(
          { t: 's', land, dt: step, c, rec: THREADS.rec, col: THREADS.col, ts: performance.now() },
          [THREADS.rec.buffer, THREADS.col.buffer]
        );
      }
      function simTake() {
        const o = THREADS.sOut;
        THREADS.sOut = null;
        return o;
      }

      /* ---------- world: ten candy lands in a row to the north, the Lollipop Factory to the south ----------
   Land i spans x -12..12, z zS(i) .. zN(i) (22 m deep). Each land: candy field, a funnel (its pipe runs down the east
   wall to the factory), three upgrade pads, and a jelly gate in its north wall. Static meshes are merged per material
   (draw calls <= 80); no dynamic shadows (blob shadows for the movers). */
      const LAND_W = 24,
        LAND_D = 22,
        NLAND = 10;
      const zS = (i) => -LAND_D * i,
        zN = (i) => -LAND_D * (i + 1);
      const LANDS = [
        {
          key: 'area0',
          tex: 0,
          sky: 0xbff0e0,
          fog: 0xd8f6ea,
          value: 1,
          count: 640,
          gate: 300,
          col: [0x6fe07f, 0xff6fae, 0xffd23f, 0x6fc8ff],
          glow: 0x6fe0a0,
        },
        {
          key: 'area1',
          tex: 1,
          sky: 0xf6c8e6,
          fog: 0xf8dcee,
          value: 4,
          count: 600,
          gate: 2600,
          col: [0xff4f6f, 0xffa040, 0x6fe07f, 0xffe04a],
          glow: 0xff7fc0,
        },
        {
          key: 'area2',
          tex: 2,
          sky: 0xf0dcc4,
          fog: 0xf4e6d4,
          value: 15,
          count: 560,
          gate: 30000,
          col: [0x5a2e14, 0x8a4a22, 0xf2e6d0, 0xd08a50],
          glow: 0xffb070,
        },
        {
          key: 'area3',
          tex: 3,
          sky: 0xe4d4fa,
          fog: 0xece0fa,
          value: 40,
          count: 520,
          gate: 260000,
          col: [0xff5fa8, 0x6fc8ff, 0xffd23f, 0x9f7fff],
          glow: 0xd09fff,
        },
        {
          key: 'area4',
          tex: 4,
          sky: 0xcfe8ff,
          fog: 0xe0f0ff,
          value: 120,
          count: 480,
          gate: 1400000,
          col: [0xff6f8f, 0xffd23f, 0x6fe0b0, 0x8fb0ff],
          glow: 0xfff0a0,
        },
        {
          key: 'area5',
          tex: 8,
          sky: 0xfde8f4,
          fog: 0xfff2f8,
          value: 320,
          count: 460,
          gate: 3500000,
          col: [0xffffff, 0xffc8e0, 0xc8f0ff, 0xfff0b0],
          glow: 0xffffff,
        },
        {
          key: 'area6',
          tex: 9,
          sky: 0xd0ecff,
          fog: 0xe4f4ff,
          value: 800,
          count: 440,
          gate: 8600000,
          col: [0xff9ac0, 0xfff0d0, 0x9fe0b0, 0x8a5030],
          glow: 0xbfe8ff,
        },
        {
          key: 'area7',
          tex: 10,
          sky: 0xf4dcff,
          fog: 0xf8e8ff,
          value: 2000,
          count: 420,
          gate: 22000000,
          col: [0xff9ad8, 0x9ad0ff, 0xd8a8ff, 0xffffff],
          glow: 0xffb0e8,
        },
        {
          key: 'area8',
          tex: 11,
          sky: 0xffd8b0,
          fog: 0xffe6cc,
          value: 5000,
          count: 400,
          gate: 53000000,
          col: [0xd8842a, 0xffc860, 0xa8501c, 0xfff0c0],
          glow: 0xffa040,
        },
        {
          key: 'area9',
          tex: 12,
          sky: 0xfff0c0,
          fog: 0xfff6d8,
          value: 12000,
          count: 380,
          gate: 0,
          col: [0xffd23f, 0xff4f8f, 0x4fc8ff, 0x6fe07f],
          glow: 0xfff080,
        },
      ];
      const GOLDEN = 250000000; // the Golden Lollipop in the Candy King's Vault: the ending (owner pop-up 2026-10-22)
      // the grinder stands WEST: the diagonal camera looks north-west from the south-east, so the machine is always behind
      // the cart on screen and never hides the trunk spraying into it (owner 2026-10-23); the pads (flat) stand east
      const GR_X = -8.4,
        PIPE_X = -11.4;
      const FIELD = (i) => ({ x0: -10.6, x1: 10.6, z0: zN(i) + 4.2, z1: zS(i) - 5.6 });
      const W = {
        landMeshes: [],
        scene: null,
        tex: [],
        gloss: null,
        mats: {},
        gates: [],
        funnels: [],
        pads: [],
        lolli: null,
        lolliS: 0.5,
        decoT: [],
        sun: null,
        hemi: null,
      };
      function dataTex(r, n, srgb) {
        const t = new THREE.DataTexture(r, n, n, THREE.RGBAFormat);
        t.wrapS = t.wrapT = THREE.RepeatWrapping;
        t.magFilter = THREE.LinearFilter;
        t.minFilter = THREE.LinearMipmapLinearFilter;
        t.generateMipmaps = true;
        t.anisotropy = 4;
        if (srgb) t.colorSpace = THREE.SRGBColorSpace;
        t.needsUpdate = true;
        return t;
      }
      async function makeTextures(n) {
        // 8 tileable texture pairs, generated in the workers in parallel
        const kinds = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]; // 0-4 lands, 5 wall, 6 gloss, 7 factory, 8-12 lands 5-9
        const res = await Promise.all(kinds.map((k) => job({ t: 'tex', kind: k, n })));
        W.tex = res.map((r) => ({ map: dataTex(r.rgba, n, true), nrm: dataTex(r.nrm, n, false) }));
      }
      function texMat(k, rep, rough, extra) {
        const T2 = W.tex[k],
          map = T2.map.clone(),
          nrm = T2.nrm.clone();
        map.repeat.set(rep[0], rep[1]);
        nrm.repeat.set(rep[0], rep[1]);
        map.needsUpdate = nrm.needsUpdate = true;
        return new THREE.MeshStandardMaterial(
          Object.assign(
            {
              map,
              normalMap: nrm,
              normalScale: new THREE.Vector2(0.8, 0.8),
              roughness: rough,
              metalness: 0,
            },
            extra || {}
          )
        );
      }
      function makeMaterials() {
        const M = W.mats;
        M.floor = LANDS.map((L, i) => texMat(L.tex, [6, 5.5], 0.42, { color: 0x4a3c50 })); // dark floor, bright candy (2026-10-23 owner pick: contrast like Zombie Miner)
        M.wall = texMat(5, [6, 1], 0.35);
        M.factory = texMat(7, [3, 2], 0.5);
        M.deco = new THREE.MeshStandardMaterial({
          map: W.tex[6].map,
          normalMap: W.tex[6].nrm,
          normalScale: new THREE.Vector2(0.4, 0.4),
          vertexColors: true,
          roughness: 0.32,
          metalness: 0,
        });
        M.ground = texMat(0, [40, 40], 0.8, { color: 0x8a7090 });
        M.gate = new THREE.MeshStandardMaterial({
          map: W.tex[6].map,
          color: 0xff7fc8,
          transparent: true,
          opacity: 0.62,
          roughness: 0.15,
          emissive: 0xff3fa0,
          emissiveIntensity: 0.25,
          depthWrite: false,
        });
        M.glow = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false });
        M.blob = new THREE.MeshBasicMaterial({
          color: 0x3a1a40,
          transparent: true,
          opacity: 0.28,
          depthWrite: false,
        });
        M.pad = new THREE.MeshStandardMaterial({
          map: W.tex[6].map,
          vertexColors: true,
          roughness: 0.3,
          emissive: 0xffffff,
          emissiveIntensity: 0.0,
        });
      }
      // geometry bucket: colour every vertex, merge per material at the end (one draw per material per land)
      const BUCKET = new Map();
      function put(mat, geo, color, x, y, z, ry, sx, sy, sz) {
        const g = geo.clone();
        if (sx) g.scale(sx, sy === undefined ? sx : sy, sz === undefined ? sx : sz);
        if (ry) g.rotateY(ry);
        g.translate(x, y, z);
        const c = new THREE.Color(color),
          n = g.attributes.position.count,
          arr = new Float32Array(n * 3);
        for (let i = 0; i < n; i++) {
          arr[i * 3] = c.r;
          arr[i * 3 + 1] = c.g;
          arr[i * 3 + 2] = c.b;
        }
        g.setAttribute('color', new THREE.BufferAttribute(arr, 3));
        if (!g.attributes.uv)
          g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
        const key = mat.uuid + '|' + BUCKET_LAND; // one merged mesh per material per land (far lands are hidden, not drawn)
        if (!BUCKET.has(key)) BUCKET.set(key, { mat, land: BUCKET_LAND, list: [] });
        BUCKET.get(key).list.push(g.index ? g.toNonIndexed() : g);
      }
      let BUCKET_LAND = -1; // -1 = shared (side walls, pipe, factory): always drawn
      function flushBuckets(scene) {
        for (const { mat, land, list } of BUCKET.values()) {
          const m = new THREE.Mesh(ADD.mergeGeometries(list, false), mat);
          m.matrixAutoUpdate = false;
          m.updateMatrix();
          m.userData.land = land;
          scene.add(m);
          if (land >= 0) W.landMeshes.push(m);
        }
        BUCKET.clear();
      }
      /* pad + funnel rings: one InstancedMesh for all of them (was 40 meshes, up to 6 drawn): the current land's 3 pads and
   the funnels of the land +-1; colour = affordable (green) or white, one shared opacity pulse */
      const RING = { mesh: null, pulse: 0.85 };
      function buildRings(scene) {
        const g = new THREE.RingGeometry(0.81, 1, 40);
        g.rotateX(-Math.PI / 2);
        RING.mesh = new THREE.InstancedMesh(
          g,
          new THREE.MeshBasicMaterial({
            color: 0xffffff,
            transparent: true,
            opacity: 0.85,
            depthWrite: false,
            toneMapped: false,
          }),
          8
        );
        RING.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
        for (let i = 0; i < 8; i++) RING.mesh.setColorAt(i, _wc.set(0xffffff));
        RING.mesh.instanceColor.setUsage(THREE.DynamicDrawUsage);
        RING.mesh.frustumCulled = false;
        RING.mesh.count = 0;
        scene.add(RING.mesh);
      }
      const _rm = new THREE.Matrix4();
      function ringPut(n, x, y, z, s, col) {
        _rm.makeScale(s, 1, s);
        _rm.setPosition(x, y, z);
        RING.mesh.setMatrixAt(n, _rm);
        RING.mesh.setColorAt(n, _wc.set(col));
      }
      function ringTick(land) {
        let n = 0;
        for (let i = 0, p = W.pads[0]; i < W.pads.length; p = W.pads[++i])
          if (p.i === land && n < 8)
            ringPut(n++, p.pos.x, 0.2, p.pos.z, p.rs, p.can ? 0x6fffa0 : 0xffffff);
        for (let i = 0, f = W.funnels[0]; i < W.funnels.length; f = W.funnels[++i])
          if (Math.abs(f.i - land) <= 1 && n < 8)
            ringPut(n++, f.pos.x, 0.03, f.pos.z, f.rs, 0xffffff);
        RING.mesh.count = n;
        RING.mesh.material.opacity = RING.pulse;
        const im = RING.mesh.instanceMatrix,
          ic = RING.mesh.instanceColor;
        im.clearUpdateRanges();
        im.addUpdateRange(0, n * 16);
        im.needsUpdate = true;
        ic.clearUpdateRanges();
        ic.addUpdateRange(0, n * 3);
        ic.needsUpdate = true;
      }
      function landVis(cur) {
        // indexed loops: no iterator objects per frame
        for (let i = 0, m = W.landMeshes[0]; i < W.landMeshes.length; m = W.landMeshes[++i])
          m.visible = Math.abs(m.userData.land - cur) <= 1;
      }
      const G = {}; // shared primitive geometries
      function prims() {
        G.box = new THREE.BoxGeometry(1, 1, 1);
        G.rbox = new ADD.RoundedBoxGeometry(1, 1, 1, 3, 0.18);
        G.sph = new THREE.SphereGeometry(0.5, 12, 8);
        G.cyl = new THREE.CylinderGeometry(0.5, 0.5, 1, 12);
        G.cone = new THREE.ConeGeometry(0.5, 1, 10);
        G.icone = new THREE.ConeGeometry(0.5, 1, 20).rotateX(Math.PI); // point down (funnel bowl)
        G.tor = new THREE.TorusGeometry(0.5, 0.14, 8, 20);
        G.disc = new THREE.CylinderGeometry(0.5, 0.5, 0.18, 20);
        G.cylX = new THREE.CylinderGeometry(0.5, 0.5, 1, 12).rotateZ(Math.PI / 2); // lying along x (pipes)
      }
      function skyAndLights(scene) {
        scene.background = new THREE.Color(LANDS[0].sky);
        scene.fog = new THREE.Fog(LANDS[0].fog, 26, 62);
        W.hemi = new THREE.HemisphereLight(0xfff6fb, 0x6a4a70, 1.45);
        scene.add(W.hemi);
        const sun = new THREE.DirectionalLight(0xfff0dc, 2.0);
        sun.position.set(-8, 18, 10);
        scene.add(sun, sun.target);
        W.sun = sun;
      }
      function buildWorld(scene) {
        prims();
        const M = W.mats;
        // big pastel ground under everything + the floors of the ten lands (one textured plane each)
        const gnd = new THREE.Mesh(new THREE.PlaneGeometry(220, 220), M.ground);
        gnd.rotation.x = -Math.PI / 2;
        gnd.position.set(0, -0.03, -50);
        scene.add(gnd);
        for (let i = 0; i < NLAND; i++) {
          const f = new THREE.Mesh(new THREE.PlaneGeometry(LAND_W, LAND_D), M.floor[i]);
          f.rotation.x = -Math.PI / 2;
          f.position.set(0, 0, zS(i) - LAND_D / 2);
          f.matrixAutoUpdate = false;
          f.updateMatrix();
          scene.add(f);
        }
        // candy-cane walls: east / west along the whole row, north walls with a 7 m gate gap
        const wallH = 3.2,
          zEnd = zN(NLAND - 1); // tall canyon walls frame the dark floor
        for (const sx of [-1, 1])
          put(M.wall, G.rbox, 0xffffff, sx * 12.3, wallH / 2, zEnd / 2, 0, 0.6, wallH, -zEnd);
        for (let i = 0; i < NLAND; i++) {
          const z = zN(i);
          BUCKET_LAND = i;
          for (const sx of [-1, 1])
            put(M.wall, G.rbox, 0xffffff, sx * 7.85, wallH / 2, z, 0, 8.3, wallH, 0.6);
          for (const sx of [-1, 1]) {
            // gate posts: tall candy canes with a glowing gumdrop on top
            put(M.wall, G.cyl, 0xffffff, sx * 3.75, 1.6, z, 0, 0.7, 3.2, 0.7);
            put(M.deco, G.sph, LANDS[Math.min(i + 1, NLAND - 1)].col[0], sx * 3.75, 3.4, z, 0, 1.0);
          }
          if (i < NLAND - 1) {
            put(M.deco, G.tor, 0xff5fa8, 0, 3.3, z, 0, 7.2, 1.6, 2.4); // arch over the gate
            const g = new THREE.Mesh(G.rbox, M.gate);
            g.scale.set(7.0, 2.8, 0.5);
            g.position.set(0, 1.4, z);
            scene.add(g);
            W.gates.push({ i, mesh: g, open: 0, z, pad: new THREE.Vector3(0, 0, z + 2.3) });
          }
          if (i <= 1) decorate(i);
          else LATE_DECO.push(i); // decorated after the first frame (lateBuild)
        }
        BUCKET_LAND = -1;
        buildFactory(scene);
        buildStations(scene);
        // blob shadow geometry (movers)
        W.blobGeo = new THREE.CircleGeometry(1, 24);
        W.blobGeo.rotateX(-Math.PI / 2);
      }
      // after the first frame: one far land's decoration or one hat mesh per tick, so no frame takes the whole build
      const LATE_DECO = [];
      function lateBuild() {
        const i = LATE_DECO.shift();
        if (i !== undefined) {
          BUCKET_LAND = i;
          decorate(i);
          BUCKET_LAND = -1;
          flushBuckets(W.scene);
        } else {
          const h = HATS.find((k) => !Object.prototype.hasOwnProperty.call(META.hatGeo, k));
          if (!h) return;
          META.hatGeo[h];
        }
        setTimeout(lateBuild, 40);
      }
      function decorate(i) {
        // each land's own silhouette outside its walls (ART.md 2): readable from the play camera
        const L = LANDS[i],
          z0 = zS(i),
          M = W.mats;
        const r = rng(77 + i * 13);
        for (let k = 0; k < 9; k++) {
          for (const sx of [-1, 1]) {
            const x = sx * (13.6 + r() * 4.5),
              z = z0 - 1.5 - k * 2.4 - r() * 1.2,
              c = L.col[Math.floor(r() * 4)],
              s = 0.8 + r() * 0.7;
            if (i === 0) {
              // Jelly Garden: gumdrop trees on mint stems + jelly bean bushes
              put(M.deco, G.cyl, 0x8fe0a0, x, 0.9 * s, z, 0, 0.25 * s, 1.8 * s, 0.25 * s);
              put(M.deco, G.sph, c, x, 2.1 * s, z, 0, 1.6 * s, 1.3 * s, 1.6 * s);
              put(
                M.deco,
                G.sph,
                L.col[(k + 1) % 4],
                x + 0.9,
                0.35,
                z + 0.6,
                r() * 3,
                0.9,
                0.55,
                0.6
              );
            } else if (i === 1) {
              // Gummy Cave: crystal stalagmites + gummy boulders
              put(
                M.deco,
                G.cone,
                k % 2 ? 0xb06ae0 : 0xff7fc8,
                x,
                1.4 * s,
                z,
                r() * 3,
                1.1 * s,
                2.8 * s,
                1.1 * s
              );
              put(M.deco, G.sph, c, x + 0.8, 0.45, z - 0.5, 0, 1.0, 0.8, 1.0);
            } else if (i === 2) {
              // Choco River: chocolate bar blocks + wafer stacks, a choco fountain every third
              put(M.deco, G.rbox, 0x6a3418, x, 0.5 * s, z, r(), 1.8 * s, 1.0 * s, 1.0 * s);
              put(
                M.deco,
                G.rbox,
                0xf2d8a0,
                x + 0.4,
                1.2 * s,
                z + 0.2,
                r(),
                1.2 * s,
                0.4 * s,
                1.2 * s
              );
              if (k % 3 === 0) {
                put(M.deco, G.cyl, 0xf0e0d0, x, 1.6, z, 0, 1.4, 0.3, 1.4);
                put(M.deco, G.cone, 0x5a2e14, x, 2.3, z, 0, 1.0, 1.4, 1.0);
              }
            } else if (i === 3) {
              // Lolli Forest: giant swirl lollipops on white sticks
              put(M.deco, G.cyl, 0xffffff, x, 1.4 * s, z, 0, 0.18, 2.8 * s, 0.18);
              put(M.deco, G.disc, c, x, 3.0 * s, z, 0, 2.0 * s, 1.0, 2.0 * s);
              put(M.deco, G.tor, 0xffffff, x, 3.0 * s, z + 0.1, 0, 1.3 * s, 1.3 * s, 0.6);
            } else if (i === 4) {
              // Rainbow Castle: towers with cone roofs + cloud puffs
              if (k % 2 === 0) {
                put(M.deco, G.cyl, 0xfff4fa, x, 2.2 * s, z, 0, 1.8 * s, 4.4 * s, 1.8 * s);
                put(M.deco, G.cone, c, x, 5.0 * s, z, 0, 2.2 * s, 1.8 * s, 2.2 * s);
              } else put(M.deco, G.sph, 0xffffff, x, 3.5 + r() * 2, z, 0, 2.2, 1.2, 1.4);
            } else if (i === 5) {
              // Marshmallow Clouds: stacked marshmallow pillars + cloud puffs
              for (let q = 0; q < 3; q++)
                put(
                  M.deco,
                  G.cyl,
                  q % 2 ? 0xffd8ea : 0xffffff,
                  x,
                  0.6 + q * 1.1,
                  z,
                  r(),
                  1.6 * s,
                  1.0,
                  1.6 * s
                );
              put(M.deco, G.sph, 0xffffff, x + 1, 4.5 + r(), z, 0, 2.4, 1.1, 1.6);
            } else if (i === 6) {
              // Ice Cream Glacier: giant cones with scoops + ice blocks
              put(M.deco, G.icone, 0xd8a060, x, 1.6 * s, z, 0, 1.4 * s, 3.2 * s, 1.4 * s);
              put(M.deco, G.sph, c, x, 3.6 * s, z, 0, 1.8 * s);
              put(M.deco, G.rbox, 0xc8ecff, x + 1.2, 0.5, z + 0.8, r(), 1.2, 1.0, 1.2);
            } else if (i === 7) {
              // Cotton Candy Sky: tall sticks with fluffy clouds of candy floss
              put(M.deco, G.cyl, 0xffffff, x, 1.8 * s, z, 0, 0.15, 3.6 * s, 0.15);
              put(M.deco, G.sph, c, x, 4.0 * s, z, 0, 2.4 * s, 2.0 * s, 2.4 * s);
              put(M.deco, G.sph, L.col[(k + 1) % 4], x + 0.7, 4.6 * s, z + 0.3, 0, 1.4 * s);
            } else if (i === 8) {
              // Caramel Volcano: amber volcano cones with a glowing caramel top
              put(M.deco, G.cone, 0xa8501c, x, 1.8 * s, z, r(), 2.6 * s, 3.6 * s, 2.6 * s);
              put(M.glow, G.sph, 0xffb040, x, 3.6 * s, z, 0, 0.9 * s, 0.4 * s, 0.9 * s);
            } else {
              // Candy King's Vault: gold columns and coin stacks
              put(M.deco, G.cyl, 0xe8b030, x, 2.4 * s, z, 0, 1.0 * s, 4.8 * s, 1.0 * s);
              put(M.deco, G.rbox, 0xfff0a0, x, 4.9 * s, z, 0, 1.6 * s, 0.4, 1.6 * s);
              for (let q = 0; q < 4; q++)
                put(M.deco, G.disc, 0xffd23f, x + 1.3, 0.1 + q * 0.18, z + 0.5, 0, 0.9, 1, 0.9);
            }
          }
        }
      }
      function buildFactory(scene) {
        // the Lollipop Factory south of land 0; its lollipop grows with the Candy Score
        const M = W.mats;
        put(M.wall, G.rbox, 0xffffff, 0, 0.75, 0.3, 0, 24.6, 1.5, 0.6); // south wall of Jelly Garden (the factory yard lies beyond)
        for (const x of [-9, -3, 3, 9])
          put(M.deco, G.sph, LANDS[0].col[((x + 9) / 6) | 0], x, 1.7, 0.3, 0, 0.9);
        put(M.factory, G.rbox, 0xffffff, 0, 2.6, 13.4, 0, 18, 5.2, 8);
        put(M.deco, G.rbox, 0xff5fa8, 0, 5.4, 13.4, 0, 19, 0.7, 8.8);
        for (const x of [-6, -2, 2, 6])
          put(M.glow, G.sph, 0xfff4b0, x, 3.2, 9.35, 0, 1.4, 1.4, 0.3); // round glowing windows
        put(M.deco, G.cyl, 0xb06ae0, 6.5, 7.2, 14.5, 0, 1.6, 3.4, 1.6); // chimney
        put(M.deco, G.cyl, 0xffffff, 0, 7.5, 14, 0, 0.4, 4.8, 0.4); // lollipop stick
        const lol = new THREE.Group();
        const disc = new THREE.Mesh(
          G.disc,
          new THREE.MeshStandardMaterial({
            map: W.tex[3].map,
            roughness: 0.25,
            emissive: 0xff5fa8,
            emissiveIntensity: 0.12,
          })
        );
        disc.rotation.x = Math.PI / 2;
        disc.scale.set(5, 1.4, 5);
        lol.add(disc);
        lol.position.set(0, 10.2, 14);
        scene.add(lol);
        W.lolli = lol;
        W.smoke = { x: 6.5, y: 9.2, z: 14.5 };
      }
      function buildStations(scene) {
        // per land: grinder (west) + three upgrade pads (east), pipe down the west wall
        const M = W.mats;
        for (let i = 0; i < NLAND; i++) {
          BUCKET_LAND = i;
          const z = zS(i) - 3.0;
          const f = { i, pos: new THREE.Vector3(GR_X, 0, z), r: 1.9 };
          // the candy grinder (2026-10-23 owner pick): a big plum machine with a yellow band, a hopper rim in the land's
          // colour, two candy-tooth rollers inside (shared InstancedMesh, they spin and race while the cart unloads), a chimney
          const C0 = LANDS[i].col[0];
          put(M.deco, G.rbox, 0x5a2a5a, GR_X, 0.95, z, 0, 3.0, 1.9, 3.0);
          put(M.deco, G.rbox, 0xffd23f, GR_X, 1.72, z, 0, 3.12, 0.34, 3.12);
          for (const s of [-1, 1]) {
            put(M.deco, G.rbox, C0, GR_X + s * 1.5, 2.15, z, 0, 0.34, 0.5, 3.3);
            put(M.deco, G.rbox, C0, GR_X, 2.15, z + s * 1.5, 0, 3.3, 0.5, 0.34);
          }
          put(M.deco, G.box, 0x2a1030, GR_X, 1.9, z, 0, 2.6, 0.1, 2.6); // dark mouth under the rollers
          put(M.deco, G.cyl, 0xff5fa8, GR_X - 1.3, 2.9, z - 1.1, 0, 0.6, 2.2, 0.6); // chimney
          put(M.deco, G.tor, 0xffffff, GR_X - 1.3, 4.0, z - 1.1, 0, 0.8, 0.8, 0.8);
          put(M.deco, G.cylX, 0xfff4fa, GR_X - 2.15, 2.4, z, 0, 1.9, 0.7, 0.7); // pipe from the grinder to the wall pipe
          W.funnels.push(f);
          f.rs = 1.95; // ring radius (drawn by the shared ring InstancedMesh, ringTick)
          UPS.forEach((u, k) => {
            const p = {
              i,
              up: u,
              pos: new THREE.Vector3(2.8 + k * 2.9, 0, zS(i) - 2.6),
              r: 1.15,
              fill: 0,
            };
            put(
              M.pad,
              G.disc,
              [0x6fc8ff, 0xff6fae, 0xffd23f][k],
              p.pos.x,
              0.09,
              p.pos.z,
              0,
              2.2,
              1,
              2.2
            );
            p.rs = 1.2;
            p.can = false;
            W.pads.push(p);
          });
        }
        BUCKET_LAND = NLAND - 1;
        // the ending: a giant Golden Lollipop beyond the Vault's north wall, its pad in front of the wall (GDD 9)
        const zE = zN(NLAND - 1);
        put(M.deco, G.cyl, 0xfff4d0, 0, 4.5, zE - 4, 0, 0.7, 9, 0.7);
        put(M.deco, G.cyl, 0xe8b030, 0, 0.4, zE - 4, 0, 4, 0.8, 4);
        const gold = new THREE.Mesh(
          G.disc,
          new THREE.MeshStandardMaterial({
            map: W.tex[6].map,
            normalMap: W.tex[6].nrm,
            color: 0xffc81f,
            roughness: 0.18,
            metalness: 0.7,
            emissive: 0xffb020,
            emissiveIntensity: 0.25,
          })
        );
        gold.rotation.x = Math.PI / 2;
        gold.scale.set(7, 2, 7);
        gold.position.set(0, 10.5, zE - 4);
        scene.add(gold);
        buildRollers(scene);
        W.golden = {
          mesh: gold,
          pad: new THREE.Vector3(0, 0, zE + 2.3),
          pos: new THREE.Vector3(0, 10.5, zE - 4),
        };
        put(M.pad, G.disc, 0xffd23f, 0, 0.09, zE + 2.3, 0, 3.2, 1, 3.2);
        BUCKET_LAND = -1;
        // the long candy pipe along the east wall to the factory (glass tube, candy pellets ride inside it: fx)
        put(
          M.deco,
          G.cyl,
          0xfff4fa,
          PIPE_X,
          2.4,
          zN(NLAND - 1) / 2 + 4.5,
          0,
          0.8,
          -zN(NLAND - 1) + 9,
          0.8
        );
        W.pipeGeo = true;
      }
      // Tiny instanced land life: swaying lollipop trees and bouncing gummy bears, safely outside the candy/drive lanes.
      const LAND_LIFE = { trunks: null, heads: null, bears: null, choco: null, flow: null };
      function buildLandLife(scene) {
        const n = NLAND;
        const trunkMat = new THREE.MeshStandardMaterial({ color: 0xfff0d0, roughness: 0.7 });
        const headMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.28, emissive: 0x24102d, emissiveIntensity: 0.08 });
        const bearMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.24, emissive: 0x24102d, emissiveIntensity: 0.06 });
        LAND_LIFE.trunks = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.11, 0.15, 1.8, 8), trunkMat, n);
        LAND_LIFE.heads = new THREE.InstancedMesh(new THREE.SphereGeometry(0.62, 14, 10), headMat, n);
        const parts = [];
        const addPart = (x, y, z, sx, sy, sz) => { const g = new THREE.SphereGeometry(1, 12, 8); g.scale(sx, sy, sz); g.translate(x, y, z); parts.push(g); };
        addPart(0, 0.49, 0, 0.33, 0.41, 0.27); addPart(0, 1.04, 0, 0.28, 0.29, 0.25);
        addPart(-0.19, 1.27, 0, 0.1, 0.12, 0.1); addPart(0.19, 1.27, 0, 0.1, 0.12, 0.1);
        addPart(-0.34, 0.64, 0, 0.13, 0.28, 0.14); addPart(0.34, 0.64, 0, 0.13, 0.28, 0.14);
        addPart(-0.17, 0.14, 0, 0.16, 0.17, 0.18); addPart(0.17, 0.14, 0, 0.16, 0.17, 0.18);
        const bearGeo = ADD.mergeGeometries(parts, false); for (const g of parts) g.dispose();
        LAND_LIFE.bears = new THREE.InstancedMesh(bearGeo, bearMat, n);
        for (const mesh of [LAND_LIFE.trunks, LAND_LIFE.heads, LAND_LIFE.bears]) { mesh.frustumCulled = false; mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); }
        const color = new THREE.Color(), identity = new THREE.Matrix4();
        for (let i = 0; i < n; i++) {
          LAND_LIFE.trunks.setMatrixAt(i, identity); LAND_LIFE.heads.setMatrixAt(i, identity); LAND_LIFE.bears.setMatrixAt(i, identity);
          LAND_LIFE.heads.setColorAt(i, color.set(LANDS[i].col[0])); LAND_LIFE.bears.setColorAt(i, color.set(LANDS[i].col[2]));
        }
        const riverShape = new THREE.Shape();
        riverShape.moveTo(-0.55, -LAND_D * 0.46);
        riverShape.bezierCurveTo(-1.2, -LAND_D * 0.12, 0.2, LAND_D * 0.12, -0.35, LAND_D * 0.46);
        riverShape.lineTo(1.15, LAND_D * 0.46);
        riverShape.bezierCurveTo(1.55, LAND_D * 0.1, 0.25, -LAND_D * 0.16, 0.85, -LAND_D * 0.46);
        riverShape.closePath();
        LAND_LIFE.choco = new THREE.Mesh(
          new THREE.ShapeGeometry(riverShape, 8),
          new THREE.MeshStandardMaterial({ color: 0x5a2d26, roughness: 0.22, metalness: 0.02, emissive: 0x25100a, emissiveIntensity: 0.14 })
        );
        LAND_LIFE.choco.rotation.x = -Math.PI / 2;
        LAND_LIFE.choco.position.set(8.9, 0.035, zS(2) - LAND_D / 2);
        const flowMat = new THREE.MeshStandardMaterial({ color: 0xd18a52, roughness: 0.2, emissive: 0x52210d, emissiveIntensity: 0.2 });
        LAND_LIFE.flow = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 10, 8), flowMat, 12);
        LAND_LIFE.flow.frustumCulled = false;
        LAND_LIFE.flow.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
        scene.add(LAND_LIFE.trunks, LAND_LIFE.heads, LAND_LIFE.bears, LAND_LIFE.choco, LAND_LIFE.flow);
        landLifeTick(0);
      }
      const _lifeM = new THREE.Matrix4(), _lifeP = new THREE.Vector3(), _lifeQ = new THREE.Quaternion(), _lifeE = new THREE.Euler(), _lifeS = new THREE.Vector3();
      function landLifeTick(t) {
        if (!LAND_LIFE.trunks) return;
        const calm = S.settings.reduceMotion, wind = calm ? 0.012 : 0.055;
        for (let i = 0; i < NLAND; i++) {
          const z = zS(i) - LAND_D / 2, a = Math.sin(t * (calm ? 0.35 : 0.9) + i * 1.7) * wind;
          _lifeE.set(0, 0, a); _lifeQ.setFromEuler(_lifeE); _lifeS.set(1, 1, 1);
          _lifeP.set(-11.7 - Math.sin(a) * 0.8, 0.9, z); LAND_LIFE.trunks.setMatrixAt(i, _lifeM.compose(_lifeP, _lifeQ, _lifeS));
          _lifeP.set(-11.7 - Math.sin(a) * 2.2, 2.45 * Math.cos(a), z); _lifeS.set(1.25, 1.28, 0.48);
          LAND_LIFE.heads.setMatrixAt(i, _lifeM.compose(_lifeP, _lifeQ, _lifeS));
          const hop = calm ? 0.035 : 0.13 * Math.abs(Math.sin(t * 2.1 + i * 1.9));
          _lifeE.set(0, Math.sin(t * 0.9 + i) * 0.04, Math.sin(t * 2.1 + i * 1.9) * (calm ? 0.012 : 0.045));
          _lifeQ.setFromEuler(_lifeE); _lifeP.set(11.7, hop + 0.05, z); _lifeS.set(1, 1 + hop * 0.24, 1);
          LAND_LIFE.bears.setMatrixAt(i, _lifeM.compose(_lifeP, _lifeQ, _lifeS));
        }
        LAND_LIFE.trunks.instanceMatrix.needsUpdate = LAND_LIFE.heads.instanceMatrix.needsUpdate = LAND_LIFE.bears.instanceMatrix.needsUpdate = true;
        if (LAND_LIFE.flow) {
          const center = zS(2) - LAND_D / 2, span = LAND_D * 0.82, speed = calm ? 0.35 : 1.25;
          for (let i = 0; i < 12; i++) {
            const along = ((t * speed + i * span / 12) % span) - span / 2;
            _lifeP.set(8.9 + Math.sin(t * 0.8 + i) * 0.42, 0.085, center - along);
            _lifeE.set(0, t * (calm ? 0.2 : 0.8) + i, 0); _lifeQ.setFromEuler(_lifeE);
            _lifeS.set(0.52, 0.055, 0.25); LAND_LIFE.flow.setMatrixAt(i, _lifeM.compose(_lifeP, _lifeQ, _lifeS));
          }
          LAND_LIFE.flow.instanceMatrix.needsUpdate = true;
        }
      }
      // grinder rollers: one InstancedMesh (2 per land), only the +-1 lands are updated each frame
      function buildRollers(scene) {
        const parts = [],
          col = (g, c) => {
            const cc = new THREE.Color(c),
              n = g.attributes.position.count,
              a = new Float32Array(n * 3);
            for (let k = 0; k < n; k++) {
              a[k * 3] = cc.r;
              a[k * 3 + 1] = cc.g;
              a[k * 3 + 2] = cc.b;
            }
            g.setAttribute('color', new THREE.BufferAttribute(a, 3));
            return g.index ? g.toNonIndexed() : g;
          };
        parts.push(
          col(new THREE.CylinderGeometry(0.42, 0.42, 2.5, 14).rotateX(Math.PI / 2), 0xfff4fa)
        );
        for (let r = 0; r < 4; r++)
          for (let a = 0; a < 6; a++) {
            const c = new THREE.ConeGeometry(0.12, 0.3, 6);
            c.translate(0, 0.55, 0);
            c.rotateZ((a / 6) * Math.PI * 2 + r * 0.5);
            c.translate(0, 0, -0.9 + r * 0.6);
            parts.push(col(c, a % 2 ? 0xff5fa8 : 0x6fc8ff));
          }
        const g = ADD.mergeGeometries(parts, false);
        const m = new THREE.InstancedMesh(g, W.mats.deco, NLAND * 2);
        m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
        m.frustumCulled = false;
        W.rollers = { m, spin: new Float32Array(NLAND), fast: 0 };
        for (let i = 0; i < NLAND; i++) rollerSet(i);
        scene.add(m);
      }
      const _rq = new THREE.Quaternion(),
        _rv = new THREE.Vector3(),
        _rs = new THREE.Vector3(1, 1, 1),
        _rlm = new THREE.Matrix4(),
        _rz = new THREE.Vector3(0, 0, 1);
      function rollerSet(i) {
        const R2 = W.rollers,
          z = zS(i) - 3.0,
          a = R2.spin[i];
        for (let s = 0; s < 2; s++) {
          _rq.setFromAxisAngle(_rz, s ? -a : a);
          R2.m.setMatrixAt(
            i * 2 + s,
            _rlm.compose(_rv.set(GR_X + (s ? 0.5 : -0.5), 2.05, z), _rq, _rs)
          );
        }
      }
      function rollerTick(dt, land, busy) {
        // slow idle turn, racing (with a little shake) while candy pours in
        const R2 = W.rollers;
        R2.fast += ((busy ? 1 : 0) - R2.fast) * damp(6, dt);
        let lo = 99,
          hi = -1;
        for (let i = Math.max(0, land - 1); i <= Math.min(NLAND - 1, land + 1); i++) {
          R2.spin[i] += dt * (i === land ? 1.2 + R2.fast * 9 : 1.2);
          rollerSet(i);
          lo = Math.min(lo, i * 2);
          hi = Math.max(hi, i * 2 + 1);
        }
        const a = R2.m.instanceMatrix;
        a.clearUpdateRanges();
        a.addUpdateRange(lo * 16, (hi - lo + 1) * 16);
        a.needsUpdate = true;
      }
      function worldTick(t, dt, land) {
        // fog + sky ease to the land the vacuum is in (each land has its own air)
        landLifeTick(t);
        const L = LANDS[land];
        W.scene.background.lerp(_wc.set(L.sky), damp(1.5, dt));
        W.scene.fog.color.lerp(_wc.set(L.fog), damp(1.5, dt));
        for (let gi = 0, g = W.gates[0]; gi < W.gates.length; g = W.gates[++gi]) {
          // opened gates melt down into the floor
          const tgt = g.i < S.gates ? 1 : 0;
          g.open += (tgt - g.open) * damp(3, dt);
          g.mesh.visible = g.open < 0.98;
          g.mesh.scale.y = 2.8 * (1 - g.open) + 0.001;
          g.mesh.position.y = 1.4 * (1 - g.open);
        }
        if (W.candyU) W.candyU.uTime.value = t; // candy bob + glint (shader)
        const ng = W.gates[S.gates],
          pg = ng ? ng.prog || 0 : 0; // one shared jelly material: it follows the next gate's progress
        W.mats.gate.emissiveIntensity = 0.2 + pg * 0.6 + 0.15 * Math.sin(t * (3 + pg * 6)); // brighter + faster as the coins near the price
        // the Golden Lollipop: slow spin; after the ending it glows through the rainbow forever
        W.golden.mesh.rotation.z = t * 0.4;
        if (S.ended) {
          W.golden.mesh.material.emissive.setHSL((t * 0.15) % 1, 0.9, 0.5);
          W.golden.mesh.material.emissiveIntensity = 0.5;
        }
        // the factory lollipop grows with the Candy Score (big visible progress) and spins slowly
        const want = 0.5 + Math.min(1.6, Math.log10(1 + S.life) * 0.28);
        W.lolliS += (want - W.lolliS) * damp(2, dt);
        W.lolli.scale.setScalar(W.lolliS);
        W.lolli.rotation.z = t * 0.6;
        W.lolli.position.y = 9.8 + W.lolliS * 1.2;
      }
      const _wc = new THREE.Color();

      /* ---------- character: Kubo (repo rule 2026-10-20: Kubo is the default figure of every new game) ----------
   KUBO below is the tools/kubo core as ported for many figures in games/tiny-town-mayhem (rig per instance, meshes built
   once per look and shared, chain step without per-frame allocation). The core is copied unchanged; Candy Mine Vacuum
   only adds its own look (LOOKS below, ART.md 3: the candy miner in a pink hard hat) and drives the clips it needs:
   sit (driving the vacuum), Yes / ThumbsUp / Wave (rewards) and Dance (new land). */
      const KUBO = (() => {
        const VS = 0.5;
        const FIX = {
          eye: '#2a1a12',
          white: '#ffffff',
          mouth: '#7a2234',
          blush: '#ff9a9a',
          tooth: '#ffffff',
          gold: '#ffcc33',
          gray: '#3a3a44',
          cream: '#f1e9d8',
          sole: '#d9d2c5',
          silver: '#d8dde4',
          rb1: '#ffd23f',
          rb2: '#2fd0f0',
          rb3: '#6fe07f',
          glass: '#1e3554',
          dino: '#56c860',
          dinoS: '#ffd23f',
          cosA: '#2f8fe6',
          cosB: '#ff4fa0',
        };
        // ---------- skeleton (core) ----------
        const BONE_DEF = [
          ['root', null, [0, 0, 0]],
          ['hips', 'root', [0, 6.5, 0.5]],
          ['thL', 'hips', [-1.3, 0, 0]],
          ['snL', 'thL', [0, -3.25, 0]],
          ['thR', 'hips', [1.3, 0, 0]],
          ['snR', 'thR', [0, -3.25, 0]],
          ['spine', 'hips', [0, 1.75, 0]],
          ['chest', 'spine', [0, 1.75, 0]],
          ['head', 'chest', [0, 1.5, 0]],
          ['eye', 'head', [0, 2, 2.25]],
          ['uaL', 'chest', [-3.25, 1.5, 0]],
          ['faL', 'uaL', [0, -2.75, 0]],
          ['uaR', 'chest', [3.25, 1.5, 0]],
          ['faR', 'uaR', [0, -2.75, 0]],
          ['hairB', 'head', [0, 4.0, 0]],
          ['bandT', 'head', [0, 2.6, -2.3]],
          ['cape0', 'chest', [0, 1.1, -1.75]],
          ['cape1', 'cape0', [0, -2.0, 0]],
          ['cape2', 'cape1', [0, -2.0, 0]],
          ['tail0', 'chest', [0.75, 0.6, -2.0]],
          ['tail1', 'tail0', [0, -1.5, 0]],
        ];
        function rig() {
          // one skeleton per figure (kubo.html builds its single figure at module level)
          const root = new THREE.Group(),
            bone = {},
            bones = [];
          for (const [name, parent, p] of BONE_DEF) {
            const b = new THREE.Bone();
            b.name = name;
            b.position.set(...p);
            (parent ? bone[parent] : root).add(b);
            bone[name] = b;
            bones.push(b);
          }
          root.updateMatrixWorld(true);
          return { root, bone, bones, skeleton: new THREE.Skeleton(bones) };
        }
        const BI = Object.fromEntries(BONE_DEF.map(([n], i) => [n, i]));
        const ss = (a, b, x) => {
          const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
          return t * t * (3 - 2 * t);
        };
        const W = {
          legL: (X, Y) => {
            const t = ss(2.6, 3.9, Y);
            return [BI.thL, t, BI.snL, 1 - t];
          },
          legR: (X, Y) => {
            const t = ss(2.6, 3.9, Y);
            return [BI.thR, t, BI.snR, 1 - t];
          },
          armL: (X, Y) => {
            const t = ss(8.1, 9.4, Y);
            return [BI.uaL, t, BI.faL, 1 - t];
          },
          armR: (X, Y) => {
            const t = ss(8.1, 9.4, Y);
            return [BI.uaR, t, BI.faR, 1 - t];
          },
          torso: (X, Y) => {
            if (Y <= 8.25) {
              const t = ss(7.0, 8.0, Y);
              return [BI.hips, 1 - t, BI.spine, t];
            }
            const t = ss(8.6, 9.8, Y);
            return [BI.spine, 1 - t, BI.chest, t];
          },
          chest: () => [BI.chest, 1, 0, 0],
          head: () => [BI.head, 1, 0, 0],
          eye: () => [BI.eye, 1, 0, 0],
          hair: (X, Y) => {
            const t = ss(15.4, 17.4, Y);
            return [BI.head, 1 - t, BI.hairB, t];
          },
          bandT: (X, Y) => {
            const t = 1 - ss(13.3, 14.4, Y);
            return [BI.head, 1 - t, BI.bandT, t];
          },
          cape: (X, Y) => {
            if (Y > 10.0) {
              const t = 1 - ss(10.4, 11.2, Y);
              return [BI.chest, 1 - t, BI.cape0, t];
            }
            if (Y > 8.1) {
              const t = 1 - ss(8.6, 9.6, Y);
              return [BI.cape0, 1 - t, BI.cape1, t];
            }
            const t = 1 - ss(6.6, 7.6, Y);
            return [BI.cape1, 1 - t, BI.cape2, t];
          },
          tail: (X, Y) => {
            if (Y > 9.6) {
              const t = 1 - ss(10.0, 10.8, Y);
              return [BI.chest, 1 - t, BI.tail0, t];
            }
            const t = 1 - ss(8.6, 9.6, Y);
            return [BI.tail0, 1 - t, BI.tail1, t];
          },
        };
        // core STIFF set + Tiny Town's gear keys (hats, belts, gloves, boots, badges stay put in the wind)
        const STIFF = new Set([
          'skin',
          'eye',
          'white',
          'mouth',
          'blush',
          'tooth',
          'screen',
          'glass',
          'gold',
          'gray',
          'shoe',
          'boot',
          'boot2',
          'lens',
          'sole',
          'brow',
          'must',
          'cap',
          'hat',
          'hard',
          'straw',
          'band',
          'belt',
          'glove',
          'silver',
          'cosA',
          'bead1',
          'bead2',
          'accent',
          'dino',
          'dinoS',
        ]);
        const FLEX = {
          leg: (X, Y) => 0.2 + 0.6 * (1 - ss(1.2, 2.8, Y)),
          torso: (X, Y) => 0.12 + 0.5 * (1 - ss(6.6, 7.8, Y)),
          arm: (X, Y) => 0.15 + 0.4 * (1 - ss(7.4, 9.0, Y)),
          head: (X, Y) => 0.9 * ss(15.4, 17.6, Y),
          full: () => 1,
        };
        // ---------- materials (core): grain texture without edges + wind flutter after skinning ----------
        function bevelTexture() {
          const s = 64,
            c = document.createElement('canvas');
          c.width = c.height = s;
          const g = c.getContext('2d'),
            img = g.createImageData(s, s);
          for (let y = 0; y < s; y++)
            for (let x = 0; x < s; x++) {
              const a = (Math.PI * 2 * x) / s,
                b2 = (Math.PI * 2 * y) / s;
              const v =
                0.97 +
                0.015 * Math.sin(a * 3 + Math.cos(b2 * 2)) +
                0.015 * Math.cos(b2 * 5 + Math.sin(a * 2));
              const i = (y * s + x) * 4,
                b = Math.round(255 * Math.min(1, v));
              img.data[i] = img.data[i + 1] = img.data[i + 2] = b;
              img.data[i + 3] = 255;
            }
          g.putImageData(img, 0, 0);
          const tex = new THREE.CanvasTexture(c);
          tex.colorSpace = THREE.SRGBColorSpace;
          tex.anisotropy = 4;
          return tex;
        }
        const MAT = {},
          AIR = { uTime: { value: 0 }, uAir: { value: new THREE.Vector3() } };
        function makeMats() {
          const bevel = bevelTexture();
          MAT.lit = new THREE.MeshStandardMaterial({
            map: bevel,
            vertexColors: true,
            roughness: 0.72,
            metalness: 0,
          });
          MAT.metal = new THREE.MeshStandardMaterial({
            map: bevel,
            vertexColors: true,
            roughness: 0.34,
            metalness: 0.55,
          });
          MAT.glow = new THREE.MeshBasicMaterial({
            map: bevel,
            vertexColors: true,
            toneMapped: false,
          });
          MAT.lit.onBeforeCompile = (sh) => {
            Object.assign(sh.uniforms, AIR);
            sh.vertexShader =
              'attribute float flex;\nuniform float uTime;\nuniform vec3 uAir;\n' +
              sh.vertexShader.replace(
                '#include <skinning_vertex>',
                `#include <skinning_vertex>
    float ph = uTime * 6.0 + position.y * 2.3 + position.x * 1.7 + position.z * 1.3;
    float fl = sin(ph) * 0.6 + sin(ph * 1.7 + 1.3) * 0.4;
    float a = length(uAir);
    vec3 side = normalize(cross(uAir + vec3(1e-4, 0.0, 0.0), vec3(0.0, 1.0, 0.0)));
    transformed += flex * (uAir * (0.2 + 0.08 * fl) + side * fl * a * 0.07 + vec3(0.0, fl * a * 0.04, 0.0));`
              );
          };
        }
        // ---------- voxel mesher (core) ----------
        const DIRS = [
          [1, 0, 0],
          [-1, 0, 0],
          [0, 1, 0],
          [0, -1, 0],
          [0, 0, 1],
          [0, 0, -1],
        ];
        const tmpC = new THREE.Color(),
          va = new THREE.Vector3(),
          vb = new THREE.Vector3(),
          vn = new THREE.Vector3();
        function newLayer() {
          return { pos: [], nor: [], col: [], uv: [], si: [], sw: [], fx: [], idx: [] };
        }
        function colorOf(k, pal) {
          const dark = k.endsWith('D'),
            base = dark ? k.slice(0, -1) : k;
          tmpC.set(pal[base] !== undefined ? pal[base] : FIX[base]);
          if (dark) tmpC.multiplyScalar(0.62);
          return tmpC;
        }
        function meshPart(L, part, pal) {
          const { w, h, d, min, fn, weight } = part,
            keys = new Map();
          for (let x = 0; x < w; x++)
            for (let y = 0; y < h; y++)
              for (let z = 0; z < d; z++) {
                const k = fn(x, y, z);
                if (k) keys.set(x + ',' + y + ',' + z, k);
              }
          let vox = 0;
          for (const [id, raw] of keys) {
            const [x, y, z] = id.split(',').map(Number);
            let layer = 'lit',
              k = raw,
              wf = weight;
            if (raw[0] === '*') {
              layer = 'glow';
              k = raw.slice(1);
            } else if (raw[0] === '$') {
              layer = 'metal';
              k = raw.slice(1);
            } else if (raw[0] === 'E') {
              k = raw.slice(1);
              wf = W.eye;
            } else if (raw[0] === 'G') {
              layer = 'glow';
              k = raw.slice(1);
              wf = W.eye;
            }
            if (part.wk) {
              const o = part.wk(k, x, y, z);
              if (o) wf = o;
            }
            const base = k.endsWith('D') ? k.slice(0, -1) : k,
              fl = STIFF.has(base) ? null : part.flex;
            const col = colorOf(k, pal),
              T = L[layer];
            let exposed = false;
            for (const n of DIRS) {
              if (keys.has(x + n[0] + ',' + (y + n[1]) + ',' + (z + n[2]))) continue;
              exposed = true;
              const ax = n.findIndex((v) => v !== 0),
                u = (ax + 1) % 3,
                v = (ax + 2) % 3;
              const corners = [
                [0, 0],
                [1, 0],
                [1, 1],
                [0, 1],
              ].map(([cu, cv]) => {
                const c = [x, y, z];
                c[ax] += n[ax] > 0 ? 1 : 0;
                c[u] += cu;
                c[v] += cv;
                return [min[0] + c[0] * VS, min[1] + c[1] * VS, min[2] + c[2] * VS];
              });
              va.fromArray(corners[1]).sub(vb.fromArray(corners[0]));
              vn.fromArray(corners[2]).sub(vb);
              if (va.cross(vn).dot(vb.set(...n)) < 0) corners.reverse();
              const b0i = T.pos.length / 3;
              corners.forEach((c, i) => {
                T.pos.push(...c);
                T.nor.push(...n);
                T.col.push(col.r, col.g, col.b);
                T.uv.push(i === 1 || i === 2 ? 1 : 0, i >= 2 ? 1 : 0);
                const [b0, w0, b1, w1] = wf(c[0], c[1], c[2]);
                T.si.push(b0, b1, 0, 0);
                T.sw.push(w0, w1, 0, 0);
                T.fx.push(fl ? fl(c[0], c[1], c[2]) : 0);
              });
              T.idx.push(b0i, b0i + 1, b0i + 2, b0i, b0i + 2, b0i + 3);
            }
            if (exposed) vox++;
          }
          return vox;
        }
        function toGeo(T) {
          // core toMesh without the SkinnedMesh: the geometry is shared by every figure wearing the look
          if (!T.idx.length) return null;
          const g = new THREE.BufferGeometry();
          g.setAttribute('position', new THREE.Float32BufferAttribute(T.pos, 3));
          g.setAttribute('normal', new THREE.Float32BufferAttribute(T.nor, 3));
          g.setAttribute('color', new THREE.Float32BufferAttribute(T.col, 3));
          g.setAttribute('uv', new THREE.Float32BufferAttribute(T.uv, 2));
          g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(T.si, 4));
          g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(T.sw, 4));
          g.setAttribute('flex', new THREE.Float32BufferAttribute(T.fx, 1));
          g.setIndex(T.idx);
          return g;
        }
        // ---------- Tiny Town data: face, heads, hats, outfits, accessories (ART.md 3) ----------
        // face rows top to bottom = head y 8..0 on the front layer (z = 8); the mouth is its own small mesh (3 expressions)
        // brows (y 7) and eyes (y 5..4) keep a skin row apart so they never merge into one dark mass on screen
        const FACE = [
          '.........',
          '.BB...BB.',
          '.........',
          '.wE...wE.',
          '.EE...EE.',
          'b.......b',
          '.........',
          '.........',
          '.........',
        ];
        const FACE_M = [
          '.........',
          '.BB...BB.',
          '.........',
          '.wE...wE.',
          '.EE...EE.',
          'b..MMM..b',
          '.........',
          '.........',
          '.........',
        ]; // mustache
        const faceAt = (f, x, y) => (y <= 8 ? f[8 - y][x] : '.');
        // the eyes are a thin slab in front of the face (eye bone) with skin behind it, so a blink or a held laugh never opens a hole
        const skinFace = (c) =>
          ({ '.': 'skin', E: 'skin', w: 'skin', b: 'blush', B: 'brow', M: 'must' })[c];
        const MOUTHS = {
          // 3 rows (head y 2..0), under the mustache when there is one
          smile: ['..m...m..', '...mmm...', '.........'],
          open: ['..mtttm..', '..mmmmm..', '...mmm...'],
          oh: ['...mmm...', '...m.m...', '...mmm...'],
        };
        const HAIR = {
          // hair above the scalp (y > 8) and the fringe on the front layer (z 8, y 6)
          curls: (x, y, z) =>
            (y === 9 && z <= 7) ||
            (y === 10 && z >= 1 && z <= 6 && x >= 1 && x <= 7 && (x + z) % 2 === 0),
          puffs: (x, y, z) =>
            (y === 9 && z <= 6 && x >= 2 && x <= 6) ||
            ((x <= 2 || x >= 6) &&
              y >= 9 &&
              y <= 11 &&
              z >= 2 &&
              z <= 5 &&
              !(y === 11 && (z === 2 || z === 5)) &&
              !(y === 11 && (x === 0 || x === 8))),
          short: (x, y, z) => y === 9 && z <= 6 && x >= 1 && x <= 7,
          ponytail: (x, y, z) => y === 9 && z <= 6 && x >= 1 && x <= 7,
          swoop: (x, y, z) =>
            (y === 9 && z <= 7) || (y === 10 && z >= 3 && z <= 7 && x >= 2 && x <= 7),
        };
        const FRINGE = {
          curls: (x) => x === 0 || x === 8,
          puffs: (x) => x === 0 || x === 8,
          short: (x) => x === 0 || x === 8,
          ponytail: (x) => x === 0 || x === 8,
          swoop: (x) => x === 0 || (x >= 3 && x <= 5) || x === 8,
        };
        const HATS = {
          // undefined = not a hat cell (the hair shows); null = empty
          police: (x, y, z) => {
            if (z === 9) return y === 7 && x >= 1 && x <= 7 ? 'capD' : undefined;
            if (z === 8 && y === 8 && x === 4) return '$gold'; // star badge
            if (y === 7 || y === 8) return 'cap';
            if (y === 9) return x >= 1 && x <= 7 && z >= 1 && z <= 7 ? 'cap' : null;
            return y > 9 ? null : undefined;
          },
          star: (x, y, z) => {
            // the Star Cap cosmetic, in the level colour
            if (z === 9) return y === 7 && x >= 1 && x <= 7 ? 'cosAD' : undefined;
            if (
              z === 8 &&
              ((y === 8 && x >= 3 && x <= 5) || (y === 7 && x === 4) || (y === 9 && x === 4))
            )
              return '$gold';
            if (y === 7 || y === 8) return 'cosA';
            if (y === 9) return x >= 1 && x <= 7 && z >= 1 && z <= 7 ? 'cosA' : null;
            return y > 9 ? null : undefined;
          },
          straw: (x, y, z) => {
            if (y === 8) return z <= 9 ? 'straw' : undefined;
            if (y === 9) return x >= 1 && x <= 7 && z >= 1 && z <= 7 ? 'band' : null;
            if (y === 10) return x >= 2 && x <= 6 && z >= 2 && z <= 6 ? 'straw' : null;
            if (y === 11) return x >= 3 && x <= 5 && z >= 3 && z <= 5 ? 'straw' : null;
            return y > 11 ? null : undefined;
          },
          top: (x, y, z) => {
            // Mayor Pip's tall hat with a gold band
            if (y === 8) return 'hat';
            if (y >= 9)
              return x >= 2 && x <= 6 && z >= 2 && z <= 6 ? (y === 9 ? '$gold' : 'hat') : null;
            return undefined;
          },
          crown: (x, y, z) => {
            // wardrobe: gold crown with glowing gems, sits on the hair
            if (y < 9) return undefined;
            const ring =
              x >= 1 && x <= 7 && z >= 1 && z <= 7 && (x === 1 || x === 7 || z === 1 || z === 7);
            if (!ring) return null;
            if (y === 9) return '$gold';
            if (y === 10) return (x + z) % 2 === 0 ? '$gold' : null;
            if (y === 11) return [1, 4, 7].includes(x) && [1, 4, 7].includes(z) ? '*cosA' : null;
            return null;
          },
          bunny: (x, y, z) => {
            // wardrobe: bunny-ear headband
            if (y < 9) return undefined;
            if (y === 9) return x >= 1 && x <= 7 && z === 4 ? 'cosA' : null;
            if ((x === 2 || x === 3 || x === 5 || x === 6) && z >= 4 && z <= 5)
              return (x === 3 || x === 5) && z === 5 ? 'blush' : 'white';
            return null;
          },
          dino: (x, y, z) => {
            // wardrobe: dino hood with spikes and eyes
            if (z === 9) return undefined;
            if (y === 8) return z === 8 && (x === 2 || x === 6) ? 'white' : 'dino';
            if (y === 7 && z < 8) return 'dino';
            if (y === 9)
              return x === 4 && z % 2 === 1
                ? 'dinoS'
                : x >= 1 && x <= 7 && z >= 1 && z <= 7
                  ? 'dino'
                  : null;
            if (y === 10) return x === 4 && (z === 2 || z === 5) ? 'dinoS' : null;
            return y > 10 ? null : undefined;
          },
          hard: (x, y, z) => {
            if (z === 9) return y === 7 && x >= 1 && x <= 7 ? 'hard' : undefined;
            if (y === 8 || y === 9)
              return z <= 8 && !(y === 9 && (x === 0 || x === 8 || z === 0 || z === 8))
                ? 'hard'
                : null;
            if (y === 10) return x >= 3 && x <= 5 && z >= 1 && z <= 7 ? 'hard' : null;
            return y > 10 ? null : undefined;
          },
        };
        function headFn(look, hatKey) {
          const hat = hatKey && HATS[hatKey],
            hair = HAIR[look.hair] || HAIR.short,
            fringe = FRINGE[look.hair] || FRINGE.short;
          return (x, y, z, f) => {
            const hv = hat ? hat(x, y, z) : undefined;
            if (hv !== undefined) return hv;
            if (z === 9) return null;
            if (y > 8) return !hat && hair(x, y, z) ? 'hair' : null;
            if (!hat && look.hair === 'puffs' && y === 8 && z === 5 && (x === 1 || x === 7))
              return x === 1 ? 'bead1' : 'bead2'; // bead ties
            if (y >= 8 || (y === 7 && z < 8)) return 'hair'; // hairline at y 8 on the face, the brows sit on y 7
            if (z <= 2 && y >= 2) return 'hair';
            if ((x === 0 || x === 8) && y >= 4 && z <= 5) return 'hair';
            if (z === 8 && y === 7 && faceAt(f, x, y) === '.' && fringe(x)) return 'hair';
            return z === 8 ? skinFace(faceAt(f, x, y)) : 'skin';
          };
        }
        // outfits: torso 10x10x6 (front z 5, y 0 = waist), arm 3x11x3 (y 0 = hand), leg 4x13x5 (y 0 = sole, front z 4)
        const legFn = (o) => (x, y, z) => {
          if (y === 0) return 'sole';
          if (o.boot && y <= 3) return 'boot';
          if (y <= 2) return y === 1 && (z === 4 || x === 0) ? 'accent' : 'shoe'; // sneaker with an accent panel
          const p = o.pants;
          if (o.shorts) {
            if (y === 3) return 'white';
            if (y <= 6) return 'skin';
            return y === 7 ? p + 'D' : p;
          }
          return y === 3 ? p + 'D' : p;
        };
        const sleeve = (kind) => (x, y) => {
          if (kind === 'short') return y >= 8 ? (y === 8 ? 'mainD' : 'main') : 'skin';
          if (y <= 1) return kind === 'glove' ? 'glove' : kind === 'wglove' ? 'white' : 'skin';
          return y === 2 ? (kind === 'wglove' ? 'sash' : 'mainD') : 'main';
        };
        const STAR = [
          '....aa....',
          '...aaaa...',
          '.aaaaaaaa.',
          '..aaaaaa..',
          '..aa..aa..',
          '.aa....aa.',
        ];
        const BOLT = ['....aa....', '...aa.....', '..aaaaa...', '....aa....', '...aa.....'];
        const OUTFITS = {
          hoodie: {
            pants: 'dark',
            shorts: true,
            arm: sleeve('long'),
            torso(x, y, z) {
              if (y <= 1) return 'mainD'; // ribbed hem
              if (z === 5 && y >= 2 && y <= 4 && x >= 2 && x <= 7)
                return y === 4 || x === 2 || x === 7 ? 'accentD' : 'accent'; // kangaroo pocket
              if (z === 5 && y >= 6 && y <= 8 && (x === 3 || x === 6)) return 'white'; // drawstrings
              if (z <= 1 && y >= 6) return 'mainD'; // hood on the back
              return 'main';
            },
          },
          overalls: {
            pants: 'over',
            shorts: true,
            arm: sleeve('short'),
            torso(x, y, z) {
              if (y <= 1) return 'over';
              if (z === 5 && x >= 2 && x <= 7 && y <= 7)
                return y === 7 && (x === 2 || x === 7)
                  ? '$gold'
                  : y === 4 && x >= 4 && x <= 5
                    ? 'overD'
                    : 'over';
              if ((x === 2 || x === 7) && (z === 5 || z === 0) && y >= 7) return 'over'; // straps
              if (z === 0 && y <= 4) return 'over';
              return 'main';
            },
          },
          police: {
            pants: 'main',
            arm: (x, y, z) =>
              y <= 1
                ? 'skin'
                : y === 2
                  ? 'mainD'
                  : (y === 8 || y === 9) && z === 2 && x === 1
                    ? 'patch'
                    : 'main',
            torso(x, y, z) {
              if (y === 1) return z === 5 && x >= 4 && x <= 5 ? '$gold' : 'belt';
              if (y === 0) return 'main';
              if (z === 5 && y === 7 && x === 7) return '$gold'; // badge
              if (z === 5 && y === 9 && x >= 3 && x <= 6) return 'mainD'; // collar
              if (z === 5 && y >= 2 && y <= 8 && x === 4) return 'mainD'; // button placket
              return 'main';
            },
          },
          cafe: {
            pants: 'dark',
            arm: sleeve('long'),
            torso(x, y, z) {
              if (z === 5 && y <= 8 && x >= 1 && x <= 8)
                return y >= 4 && y <= 5 && x >= 4 && x <= 5 ? 'white' : 'apron'; // apron with a cup
              if (z === 5 && y === 9 && (x === 2 || x === 7)) return 'apron';
              if (z === 0 && y === 2) return 'apron'; // apron ties
              return 'main';
            },
          },
          builder: {
            pants: 'jeans',
            boot: true,
            arm: sleeve('glove'),
            torso(x, y, z) {
              if (y === 0) return 'belt';
              const vest = z === 0 || x === 0 || x === 9 || (z === 5 && (x <= 3 || x >= 6));
              if (vest) return y === 3 ? '$silver' : 'vest';
              return 'main';
            },
          },
          ped: {
            pants: 'khaki',
            shorts: true,
            arm: sleeve('short'),
            torso(x, y, z) {
              if (z === 5 && x >= 3 && x <= 6 && y <= 8) return 'white'; // tee under the open shirt
              if (z === 5 && y === 9 && x >= 2 && x <= 7) return 'mainD';
              if (y === 0) return 'mainD';
              return 'main';
            },
          },
          // ---- wardrobe tops (player): the kid keeps its own trousers / shorts ----
          jacket: {
            arm: (x, y) => (y <= 1 ? 'skin' : y === 2 ? 'mainD' : y === 3 ? 'accent' : 'main'),
            torso(x, y, z) {
              if (y === 0) return 'mainD';
              if (y === 1) return 'accent';
              if (z === 5 && x >= 4 && x <= 5) return 'white'; // zip
              if (z === 5 && (x === 3 || x === 6)) return 'mainD';
              if (z === 5 && x >= 1 && x <= 2 && y >= 5 && y <= 6) return 'accent'; // pocket
              if (y === 9) return 'mainD';
              return 'main';
            },
          },
          startee: {
            arm: sleeve('short'),
            torso(x, y, z) {
              if (y === 9 && z === 5 && x >= 3 && x <= 6) return 'skin';
              if (y === 9 && (z === 5 || z === 0)) return 'mainD';
              if (z === 5 && y >= 3 && y <= 8 && STAR[8 - y][x] === 'a') return 'accent';
              if (y === 0) return 'mainD';
              return 'main';
            },
          },
          raincoat: {
            arm: sleeve('long'),
            torso(x, y, z) {
              if (y <= 1) return 'mainD';
              if (z === 5 && x === 4 && (y === 3 || y === 5 || y === 7)) return 'white'; // buttons
              if (z <= 1 && y >= 7) return 'mainD'; // hood
              return 'main';
            },
          },
          bolt: {
            arm: sleeve('short'),
            torso(x, y, z) {
              if (z === 5 && y >= 3 && y <= 7 && BOLT[7 - y][x] === 'a') return 'accent';
              if (x === 0 || x === 9) return 'mainD';
              return 'main';
            },
          },
          stripes: {
            arm: (x, y) => (y <= 1 ? 'skin' : y % 2 ? 'main' : 'white'),
            torso(x, y, z) {
              if (y === 9) return 'accent'; // sailor collar
              return y % 2 ? 'main' : 'white';
            },
          },
          mayor: {
            pants: 'dark',
            arm: sleeve('wglove'),
            torso(x, y, z) {
              if (y <= 1) return 'mainD';
              if ((z === 5 || z === 0) && y >= 1 && (x === y || x === y + 1)) return 'sash'; // gold sash
              if (z === 5 && y === 9 && x >= 3 && x <= 6) return 'white'; // shirt collar
              if (z === 5 && x === 2 && (y === 4 || y === 6)) return '$gold';
              return 'main';
            },
            extra: {
              w: 10,
              h: 10,
              d: 1,
              min: [-2.5, 6.0, -1.5],
              bone: 'torso',
              wk: () => W.cape,
              flex: () => 1, // festival cape
              fn(x, y) {
                return x === 0 || x === 9 || y === 0 ? '$gold' : 'cape';
              },
            },
          },
        };
        const ACCS = {
          pack: {
            bone: 'torso',
            w: 8,
            h: 8,
            d: 3,
            min: [-2, 7, -2.5],
            fn(x, y, z) {
              // Rainbow Backpack (cosmetic)
              if (y >= 6) return y === 6 && z === 0 ? 'cosBD' : 'cosB';
              if (z === 0 && y >= 1 && y <= 3 && x >= 1 && x <= 6) return 'rb' + y;
              return 'cosB';
            },
          },
          phones: {
            bone: 'head',
            w: 11,
            h: 7,
            d: 3,
            min: [-2.75, 13, -0.25],
            fn(x, y, z) {
              // headphones
              const side = x === 0 || x === 10;
              if (side && y <= 3) return y >= 1 && y <= 2 && z === 1 ? 'cosB' : 'cosA';
              if (side && y >= 4 && z === 1) return 'gray';
              if (y === 6 && z === 1) return 'gray';
              return null;
            },
          },
          scarf: {
            bone: 'chest',
            w: 12,
            h: 8,
            d: 8,
            min: [-3, 7.5, -1.5],
            flex: (X, Y) => (Y < 10.4 ? 1 : 0.35),
            wk: (k, x, y, z) => (z === 0 && x >= 7 && x <= 8 && y <= 5 ? W.tail : null),
            fn(x, y, z) {
              if (y >= 6)
                return x === 0 || x === 11 || z === 0 || z === 7
                  ? y === 7
                    ? 'cosA'
                    : 'cosAD'
                  : null;
              if (z === 0 && x >= 7 && x <= 8)
                return y === 0 ? 'cosBD' : (y >> 1) % 2 ? 'cosB' : 'cosA';
              return null;
            },
          },
          jetpack: {
            bone: 'torso',
            w: 8,
            h: 9,
            d: 3,
            min: [-2, 7, -2.5],
            fn(x, y, z) {
              if (x <= 2 || x >= 5) {
                if (y === 0) return (x === 1 || x === 6) && z === 1 ? '*cosB' : null;
                if (y === 8) return 'cosA';
                return y === 4 ? 'cosAD' : '$silver';
              }
              return y >= 2 && y <= 6 ? 'gray' : null;
            },
          },
          glasses: {
            bone: 'head',
            w: 9,
            h: 3,
            d: 1,
            min: [-2.25, 13.5, 2.8],
            fn(x, y) {
              // cool shades over the eyes
              if (y === 2) return 'eye';
              if (y === 1 && (x === 0 || x === 8 || x === 4)) return 'eye';
              if ((x >= 1 && x <= 3) || (x >= 5 && x <= 7))
                return y === 1 && (x === 1 || x === 5) ? 'white' : '$glass';
              return null;
            },
          },
          cape: {
            bone: 'torso',
            w: 10,
            h: 10,
            d: 1,
            min: [-2.5, 6.0, -1.5],
            wk: () => W.cape,
            flex: () => 1,
            fn(x, y) {
              return x === 0 || x === 9 || y === 0 ? 'cosB' : 'cosA';
            },
          },
          ponytail: {
            bone: 'head',
            w: 3,
            h: 7,
            d: 2,
            min: [-0.75, 11.6, -2.75],
            wk: () => W.bandT,
            fn(x, y) {
              return y === 5 ? 'tie' : 'hair';
            },
          },
        };
        // build every voxel part of a look (+ cosmetics) into shared geometries: lit / metal / glow + 3 mouths
        // dress (wardrobe, player only): { hat, top, acc, col: [main, accent] | null, badge, cosA, cosB }; null = the look as drawn
        function dressed(look0, d) {
          if (!d) return { look: look0, o: OUTFITS[look0.kind], acc: null, hatPart: null };
          const base = OUTFITS[look0.kind],
            o = d.top
              ? Object.assign({}, OUTFITS[d.top], {
                  pants: base.pants,
                  shorts: base.shorts,
                  boot: base.boot,
                })
              : base;
          const look = Object.assign({}, look0, {
            hat: d.hat && HATS[d.hat] ? d.hat : look0.hat,
            pal: Object.assign({}, look0.pal, d.col ? { main: d.col[0], accent: d.col[1] } : null, {
              cosA: d.cosA,
              cosB: d.cosB,
            }),
          });
          return {
            look,
            o,
            acc: d.acc && ACCS[d.acc],
            hatPart: d.hat && !HATS[d.hat] && ACCS[d.hat],
          };
        }
        function build(look0, dress) {
          const D = dressed(look0, dress),
            look = D.look,
            o = D.o,
            pal = Object.assign({ brow: look.pal.hair }, look.pal);
          const face = look.pal.must ? FACE_M : FACE,
            head = headFn(look, look.hat);
          const torso =
            dress && dress.badge
              ? (x, y, z) => (z === 5 && y === 7 && x === 2 ? '$gold' : o.torso(x, y, z))
              : o.torso;
          const leg = legFn(o);
          const L = { lit: newLayer(), metal: newLayer(), glow: newLayer() };
          const parts = [
            { w: 4, h: 13, d: 5, min: [-2.3, 0, -0.75], fn: leg, weight: W.legL, flex: FLEX.leg },
            {
              w: 4,
              h: 13,
              d: 5,
              min: [0.3, 0, -0.75],
              fn: (x, y, z) => leg(3 - x, y, z),
              weight: W.legR,
              flex: FLEX.leg,
            },
            {
              w: 10,
              h: 10,
              d: 6,
              min: [-2.5, 6.5, -1],
              fn: torso,
              weight: W.torso,
              flex: FLEX.torso,
            },
            { w: 3, h: 11, d: 3, min: [-4, 6, -0.25], fn: o.arm, weight: W.armL, flex: FLEX.arm },
            { w: 3, h: 11, d: 3, min: [2.5, 6, -0.25], fn: o.arm, weight: W.armR, flex: FLEX.arm },
            {
              w: 9,
              h: 13,
              d: 10,
              min: [-2.25, 11.5, -1.75],
              fn: (x, y, z) => head(x, y, z, face),
              weight: W.head,
              flex: FLEX.head,
              wk: (k) => (k === 'hair' || k === 'hairD' ? W.hair : null),
            },
          ];
          const accs = [o.extra, look.hair === 'ponytail' && ACCS.ponytail, D.acc, D.hatPart];
          for (const a of accs)
            if (a && a.fn) parts.push({ ...a, weight: a.bone === 'torso' ? W.torso : W[a.bone] });
          parts.push({
            w: 9,
            h: 2,
            d: 1,
            min: [-2.25, 13.5, 2.29],
            weight: W.head,
            flex: null,
            fn: (x, y) => ({ E: 'Eeye', w: 'Ewhite' })[faceAt(face, x, y + 4)] || null,
          });
          const vox = parts.reduce((n, p) => n + meshPart(L, p, pal), 0);
          const mouths = {};
          for (const k in MOUTHS) {
            const T = { lit: newLayer() },
              rows = MOUTHS[k];
            // just in front of the face layer (z 8 front = 2.75): only the front faces show, no z-fighting with the skin
            meshPart(
              T,
              {
                w: 9,
                h: 3,
                d: 1,
                min: [-2.25, 11.5, 2.29],
                fn: (x, y) => ({ m: 'mouth', t: 'tooth' })[rows[2 - y][x]] || null,
                weight: W.head,
                flex: null,
              },
              pal
            );
            mouths[k] = toGeo(T.lit);
          }
          const T2 = { lit: newLayer() };
          meshPart(
            T2,
            {
              w: 9,
              h: 1,
              d: 1,
              min: [-2.25, 13.5, 2.33],
              weight: W.head,
              flex: null,
              fn: (x) => ('.ee...ee.'[x] === 'e' ? 'eye' : null),
            },
            pal
          );
          mouths.shut = toGeo(T2.lit);
          // which Verlet chains this outfit needs (cape, scarf tail, ponytail, hair tops)
          const chains = {
            cape: !!(o.extra || (dress && dress.acc === 'cape')),
            tail: !!(dress && dress.acc === 'scarf'),
            band: look.hair === 'ponytail',
            hair: !look.hat && ['curls', 'puffs', 'swoop'].includes(look.hair),
          };
          return {
            lit: toGeo(L.lit),
            metal: toGeo(L.metal),
            glow: toGeo(L.glow),
            mouths,
            vox,
            chains,
          };
        }
        // ---------- procedural clips (core clip builder; Tiny Town's verbs as pose functions) ----------
        const ANIM_BONES = [
          'hips',
          'spine',
          'chest',
          'head',
          'uaL',
          'faL',
          'uaR',
          'faR',
          'thL',
          'snL',
          'thR',
          'snR',
        ];
        const TAU = Math.PI * 2;
        function blank() {
          const r = {};
          ANIM_BONES.forEach((b) => {
            r[b] = [0, 0, 0];
          });
          r.uaL[2] = -0.08;
          r.uaR[2] = 0.08;
          return { r, x: 0, lift: 0 };
        }
        const SEG = 3.25,
          HIP_Y = 6.5;
        const legH = (th, sn) => SEG * Math.cos(th) + SEG * Math.cos(th + sn);
        const noDrop = (P) => {
          P.lift = 2 * SEG - Math.max(legH(P.r.thL[0], P.r.snL[0]), legH(P.r.thR[0], P.r.snR[0]));
        }; // airborne / seated: no hip drop
        // gait leg over one cycle u 0..1: stance (u < 0.5) moves the foot backward at a CONSTANT ground speed (z = A(1 - 4u),
        // straight leg, so the planted foot does not slide when the cycle rate = speed / 4A); swing lifts the knee and brings it forward
        function gaitLeg(u, A, knee, flex) {
          const L2 = 2 * SEG;
          if (u < 0.5) return [-Math.asin(clamp((A * (1 - 4 * u)) / L2, -1, 1)), 0.04];
          const w = (u - 0.5) / 0.5,
            k = w * w * (3 - 2 * w),
            a = Math.asin(clamp(A / L2, -1, 1));
          return [a + -2 * a * k - flex * Math.sin(Math.PI * w), knee * Math.sin(Math.PI * w)];
        }
        const GAIT_A = { walk: 3.2, run: 4.8 };
        function gaitPose(u, run) {
          const P = blank(),
            A = run ? GAIT_A.run : GAIT_A.walk,
            c = Math.cos(TAU * u);
          const L = gaitLeg(u, A, run ? 1.7 : 1.1, run ? 0.45 : 0.22),
            R2 = gaitLeg((u + 0.5) % 1, A, run ? 1.7 : 1.1, run ? 0.45 : 0.22);
          P.r.thL[0] = L[0];
          P.r.snL[0] = L[1];
          P.r.thR[0] = R2[0];
          P.r.snR[0] = R2[1];
          const a = run ? 0.85 : 0.42; // arms opposite the legs (left arm back while the left foot is ahead), elbows bent
          P.r.uaL[0] = a * c;
          P.r.uaR[0] = -a * c;
          P.r.uaL[2] = -0.12;
          P.r.uaR[2] = 0.12;
          P.r.faL[0] = (run ? -1.25 : -0.35) - 0.2 * Math.max(0, -c);
          P.r.faR[0] = (run ? -1.25 : -0.35) - 0.2 * Math.max(0, c);
          P.r.hips[2] = 0.03 * Math.sin(TAU * u);
          P.r.spine[1] = 0.06 * c;
          P.r.chest[1] = -0.1 * c;
          P.r.head[1] = 0.05 * c;
          if (run) {
            P.r.spine[0] = 0.2;
            P.r.head[0] = -0.14;
          }
          return P;
        }
        const UPPER = ['spine', 'chest', 'head', 'uaL', 'faL', 'uaR', 'faR']; // gestures play on the upper body only (the legs keep walking)
        const POSES = {
          idle: {
            T: 2.4,
            fn(t, T) {
              // core idle: breath, head look, arms sway
              const P = blank(),
                p = (TAU * t) / T,
                s = Math.sin(p);
              P.r.spine[0] = 0.03 * s;
              P.r.chest[0] = 0.03 * s;
              P.r.head = [0.05 * Math.sin(2 * p), 0.22 * s, 0];
              P.r.uaL[2] = -0.08 - 0.03 * s;
              P.r.uaR[2] = 0.08 + 0.03 * s;
              P.r.faL[0] = P.r.faR[0] = -0.15;
              return P;
            },
          },
          walk: { T: 1, fn: (t) => gaitPose(t, false) },
          run: { T: 1, fn: (t) => gaitPose(t, true) },
          air: {
            T: 1,
            fn(t) {
              // scrubbed by the jump arc: tuck at the top, legs reach down again for the landing; arms open to the side
              const P = blank(),
                a = Math.sin(Math.PI * t);
              P.r.thL[0] = -0.35 - 0.7 * a;
              P.r.snL[0] = 0.5 + 0.9 * a;
              P.r.thR[0] = -0.1 - 0.45 * a;
              P.r.snR[0] = 0.4 + 0.7 * a;
              P.r.uaL[2] = -0.3 - 0.6 * a;
              P.r.uaR[2] = 0.3 + 0.6 * a;
              P.r.uaL[0] = P.r.uaR[0] = -0.25 * a;
              P.r.faL[0] = P.r.faR[0] = -0.5;
              P.r.spine[0] = 0.08 * a;
              P.r.head[0] = -0.1 * a;
              noDrop(P);
              return P;
            },
          },
          land: {
            T: 1,
            fn(t) {
              // 0.3 s knee absorb: the hips drop (feet stay planted), arms swing forward a little
              const P = blank(),
                c = Math.sin(Math.PI * t);
              P.r.thL[0] = P.r.thR[0] = -0.75 * c;
              P.r.snL[0] = P.r.snR[0] = 1.4 * c;
              P.r.spine[0] = 0.3 * c;
              P.r.head[0] = -0.15 * c;
              P.r.uaL[0] = P.r.uaR[0] = -0.45 * c;
              P.r.faL[0] = P.r.faR[0] = -0.4 - 0.3 * c;
              return P;
            },
          },
          sit: {
            T: 1,
            fn() {
              // in the car: thighs forward, shins down, hands on the wheel
              const P = blank();
              P.r.thL[0] = P.r.thR[0] = -1.45;
              P.r.snL[0] = P.r.snR[0] = 1.4;
              P.r.uaL[0] = P.r.uaR[0] = -0.85;
              P.r.faL[0] = P.r.faR[0] = -0.55;
              P.r.uaL[2] = -0.12;
              P.r.uaR[2] = 0.12;
              P.r.spine[0] = -0.05;
              noDrop(P);
              return P;
            },
          },
          Wave: {
            T: 2.0,
            upper: true,
            fn(t, T) {
              // core wave
              const P = blank(),
                u = t / T,
                e = ss(0, 0.15, u) * (1 - ss(0.85, 1, u));
              P.r.uaR[2] = 0.08 + 2.45 * e;
              P.r.uaR[0] = -0.3 * e;
              P.r.faR[2] = (0.3 + 0.45 * Math.sin(8 * Math.PI * u)) * e;
              P.r.head[2] = 0.15 * e;
              P.r.head[1] = 0.2 * e;
              P.r.chest[2] = -0.06 * e;
              return P;
            },
          },
          Yes: {
            T: 1.1,
            upper: true,
            fn(t, T) {
              // fist pump + nod
              const P = blank(),
                u = t / T,
                e = ss(0, 0.18, u) * (1 - ss(0.8, 1, u)),
                pump = Math.sin(6 * Math.PI * u);
              P.r.uaR[0] = (-1.2 - 0.25 * pump) * e;
              P.r.uaR[2] = 0.08 + 0.25 * e;
              P.r.faR[0] = -1.7 * e;
              P.r.uaL[0] = 0.2 * e;
              P.r.faL[0] = -0.5 * e;
              P.r.head[0] = (0.12 + 0.12 * pump) * e;
              P.r.chest[1] = -0.12 * e;
              P.r.spine[0] = -0.06 * e;
              return P;
            },
          },
          ThumbsUp: {
            T: 1.3,
            upper: true,
            fn(t, T) {
              const P = blank(),
                u = t / T,
                e = ss(0, 0.2, u) * (1 - ss(0.82, 1, u));
              P.r.uaR[0] = -1.05 * e;
              P.r.uaR[2] = 0.08 + 0.2 * e;
              P.r.faR[0] = -1.3 * e;
              P.r.faR[1] = 0.4 * e;
              P.r.head[2] = 0.12 * e;
              P.r.head[1] = 0.1 * e;
              P.r.chest[1] = -0.1 * e;
              return P;
            },
          },
          Dance: {
            T: 1.6,
            fn(t, T) {
              // core dance (full body)
              const P = blank(),
                p = (TAU * t) / T,
                s = Math.sin(p),
                b = 4 * p,
                k = 0.5 + 0.5 * Math.cos(b);
              P.r.thL[0] = P.r.thR[0] = -0.5 * k;
              P.r.snL[0] = P.r.snR[0] = 1.0 * k;
              P.x = 0.5 * s;
              P.r.hips[2] = -0.1 * s;
              P.r.spine[2] = 0.12 * s;
              P.r.chest[2] = 0.1 * s;
              P.r.chest[1] = 0.2 * Math.sin(2 * p);
              P.r.uaL[2] = -(0.25 + 1.8 * Math.max(0, s));
              P.r.uaR[2] = 0.25 + 1.8 * Math.max(0, -s);
              P.r.faL[0] = P.r.faR[0] = -0.6;
              P.r.head = [0.1 * Math.cos(b), 0, -0.1 * s];
              return P;
            },
          },
        };
        const qTmp = new THREE.Quaternion(),
          eTmp = new THREE.Euler();
        function makeClip(name, { T, fn }) {
          // core
          const fps = 30,
            n = Math.round(T * fps) + 1,
            times = [],
            q = {},
            hp = [];
          ANIM_BONES.forEach((b) => {
            q[b] = [];
          });
          for (let i = 0; i < n; i++) {
            const t = (i / (n - 1)) * T,
              P = fn(t, T);
            times.push(t);
            ANIM_BONES.forEach((b) => {
              qTmp.setFromEuler(eTmp.set(...P.r[b]));
              q[b].push(qTmp.x, qTmp.y, qTmp.z, qTmp.w);
            });
            const drop =
              Math.max(legH(P.r.thL[0], P.r.snL[0]), legH(P.r.thR[0], P.r.snR[0])) - 2 * SEG;
            hp.push(P.x, HIP_Y + drop + P.lift, 0.5);
          }
          const tracks = ANIM_BONES.map(
            (b) => new THREE.QuaternionKeyframeTrack(b + '.quaternion', times, q[b])
          );
          tracks.push(new THREE.VectorKeyframeTrack('hips.position', times, hp));
          return new THREE.AnimationClip(name, T, tracks);
        }
        const clips = {};
        function makeClips() {
          for (const name in POSES) {
            const c = makeClip(name, POSES[name]);
            if (POSES[name].upper)
              c.tracks = c.tracks.filter((t) => UPPER.includes(t.name.split('.')[0]));
            clips[name] = c;
          }
        }
        // ---------- secondary motion (core Verlet chains; scratch vectors instead of per-step clones) ----------
        const G = 70,
          DRAG = 1.3;
        const CHAIN_DEF = [
          // core CHAINS
          {
            key: 'cape',
            bones: ['cape0', 'cape1', 'cape2'],
            len: [2, 2, 2],
            dir: -1,
            stiff: 0,
            collide: -1.2,
          },
          {
            key: 'tail',
            bones: ['tail0', 'tail1'],
            len: [1.5, 1.5],
            dir: -1,
            stiff: 0,
            collide: -1.6,
          },
          { key: 'band', bones: ['bandT'], len: [1.3], dir: -1, stiff: 0, collide: -2.0 },
          { key: 'hair', bones: ['hairB'], len: [2.0], dir: 1, stiff: 55, collide: null },
        ];
        function chainsFor(bone, need) {
          // need = build(...).chains
          for (const b of ['cape0', 'cape1', 'cape2', 'tail0', 'tail1', 'bandT', 'hairB'])
            bone[b].quaternion.identity();
          return CHAIN_DEF.filter((c) => need[c.key]).map((c) => ({
            ...c,
            B: c.bones.map((n) => bone[n]),
            pts: null,
          }));
        }
        const qInv = new THREE.Quaternion(),
          qPar = new THREE.Quaternion(),
          wp = new THREE.Vector3(),
          tmp = new THREE.Vector3(),
          acc = new THREE.Vector3(),
          airW = new THREE.Vector3(),
          fwdW = new THREE.Vector3(),
          restW = new THREE.Vector3(),
          up = new THREE.Vector3(0, 1, 0),
          cP = new THREE.Vector3(),
          cPrev = new THREE.Vector3(),
          cNx = new THREE.Vector3(),
          cD = new THREE.Vector3(),
          cRef = new THREE.Vector3(),
          cPerp = new THREE.Vector3();
        function restDir(b, dir, out) {
          b.parent.getWorldQuaternion(qPar);
          return out.set(0, dir, 0).applyQuaternion(qPar);
        }
        function stepChain(root, c, h, t) {
          c.B[0].getWorldPosition(wp);
          cP.copy(wp);
          cPrev.copy(wp);
          c.pts.forEach((p, i) => {
            const b = c.B[i];
            tmp.copy(p.x).sub(p.px).divideScalar(h);
            acc.set(0, -G, 0).addScaledVector(airW, DRAG).addScaledVector(tmp, -DRAG);
            acc.x += Math.sin(t * 4.1 + i * 1.9) * airW.length() * 0.1;
            acc.y += Math.sin(t * 3.3 + i * 2.7) * airW.length() * 0.06;
            if (c.stiff) {
              restDir(b, c.dir, restW).multiplyScalar(c.len[i]).add(cP);
              acc.addScaledVector(restW.sub(p.x), c.stiff);
            }
            cNx
              .copy(p.x)
              .sub(p.px)
              .multiplyScalar(0.94)
              .add(p.x)
              .addScaledVector(acc, h * h);
            p.px.copy(p.x);
            p.x.copy(cNx);
            // bend limit: a segment may turn at most BEND from the one above it (the first from its rest)
            cD.copy(p.x).sub(cP).normalize();
            if (i === 0) restDir(b, c.dir, cRef);
            else cRef.copy(cP).sub(cPrev).normalize();
            const lim = i === 0 ? (c.stiff ? 0.5 : 1.2) : 0.55,
              cd = cD.dot(cRef);
            if (cd < Math.cos(lim)) {
              cPerp.copy(cD).addScaledVector(cRef, -cd);
              if (cPerp.lengthSq() < 1e-8) cPerp.set(0, 0, -1);
              cD.copy(cRef)
                .multiplyScalar(Math.cos(lim))
                .addScaledVector(cPerp.normalize(), Math.sin(lim));
            }
            p.x.copy(cP).addScaledVector(cD, c.len[i]);
            if (c.collide !== null) {
              tmp.copy(p.x);
              root.worldToLocal(tmp);
              if (tmp.z > c.collide) {
                tmp.z = c.collide;
                root.localToWorld(tmp);
                p.x.copy(tmp);
              }
            }
            cPrev.copy(cP);
            cP.copy(p.x);
          });
        }
        function aimChain(c) {
          c.B.forEach((b, i) => {
            b.getWorldPosition(wp);
            const d = tmp.copy(c.pts[i].x).sub(wp).normalize();
            b.parent.getWorldQuaternion(qPar).invert();
            d.applyQuaternion(qPar);
            b.quaternion.setFromUnitVectors(up.set(0, c.dir, 0), d);
            b.updateMatrixWorld(true);
          });
        }
        const kdamp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
        // gait = the figure's air speed in core units (core GAIT idle 0 / walk 4 / run 9); wind = core slider 0..100
        function updateSprings(C, dt, t, gait, wind, setAir) {
          if (!(dt > 1e-4) || !C.chains.length) return;
          const root = C.model;
          root.updateMatrixWorld(true);
          const gust = 0.7 + 0.2 * Math.sin(t * 0.9) + 0.1 * Math.sin(t * 3.7 + 1.2);
          C.fwd = kdamp(C.fwd || 0, gait, 3, dt);
          root.getWorldQuaternion(qInv);
          fwdW.set(0, 0, 1).applyQuaternion(qInv);
          airW
            .set(-0.45, 0, -0.9)
            .normalize()
            .multiplyScalar((wind / 100) * 18 * gust)
            .addScaledVector(fwdW, -C.fwd);
          qInv.invert();
          if (setAir) {
            AIR.uTime.value = t;
            AIR.uAir.value.copy(airW).applyQuaternion(qInv).multiplyScalar(0.12);
          }
          for (const c of C.chains) {
            if (!c.pts) {
              c.B[0].getWorldPosition(wp);
              cP.copy(wp);
              c.pts = c.len.map((L, i) => {
                const x = restDir(c.B[i], c.dir, new THREE.Vector3()).multiplyScalar(L).add(cP);
                cP.copy(x);
                return { x, px: x.clone() };
              });
            }
            for (let s = 0; s < 3; s++) stepChain(root, c, dt / 3, t);
            if (c.pts.some((p) => !Number.isFinite(p.x.x + p.x.y + p.x.z))) {
              c.pts = null;
              C.nanResets = (C.nanResets || 0) + 1;
              continue;
            }
            aimChain(c);
          }
        }
        function restChains(C) {
          // off-screen / far: chains rest straight (no simulation), restart fresh when near again
          for (const c of C.chains)
            if (c.pts) {
              c.pts = null;
              for (const b of c.B) b.quaternion.identity();
            }
        }
        return {
          VS,
          rig,
          build,
          clips,
          MAT,
          AIR,
          makeMats,
          makeClips,
          chainsFor,
          updateSprings,
          restChains,
          GAIT_A,
          SEG,
          HIP_Y,
        };
      })();

      /* ---------- Candy Mine Vacuum look (ART.md 3): candy miner, pink hard hat, mint vest over a cream shirt ---------- */
      const KUBO_H = 1.13; // figure height in metres (16 Kubo units)
      const LOOKS = {
        CH_MINER: {
          kind: 'builder',
          hair: 'short',
          hat: 'hard',
          pal: {
            skin: '#f0c4a0',
            hair: '#5a3020',
            main: '#fff1dc',
            vest: '#3fd0a0',
            jeans: '#ff6fae',
            glove: '#ffd23f',
            boot: '#8a4a7a',
            shoe: '#8a4a7a',
            accent: '#5a2a5a',
            belt: '#5a2a5a',
            hard: '#ff5fa8',
            eye: '#3a1a30',
          },
        },
      };
      const _I4 = new THREE.Matrix4();
      function makeCharacter(lookId) {
        const look = LOOKS[lookId],
          geo = KUBO.build(look, null);
        const R0 = KUBO.rig();
        const k = KUBO_H / 16;
        R0.root.scale.setScalar(k);
        const mixer = new THREE.AnimationMixer(R0.root),
          act = {};
        for (const n in KUBO.clips) {
          const a = mixer.clipAction(KUBO.clips[n]);
          a.enabled = n === 'sit';
          a.setEffectiveWeight(n === 'sit' ? 1 : 0);
          a.play();
          if (['walk', 'run', 'air', 'land', 'sit'].includes(n)) a.timeScale = 0;
          if (['Wave', 'Yes', 'ThumbsUp'].includes(n)) {
            a.setLoop(THREE.LoopOnce, 1);
            a.clampWhenFinished = true;
          }
          act[n] = a;
        }
        const root = new THREE.Group();
        root.add(R0.root);
        const C = {
          root,
          model: R0.root,
          bone: R0.bone,
          skeleton: R0.skeleton,
          mixer,
          act,
          look,
          k,
          gesture: null,
          gT: 0,
          gDur: 0,
          actList: Object.keys(act),
          hat: 'hard',
          steer: 0,
          lean: 0,
          blinkT: 2,
          face: { expr: 'smile', exprT: 0, mouths: {} },
          meshes: [],
          chains: KUBO.chainsFor(R0.bone, geo.chains),
        };
        const add = (g, mat) => {
          if (!g) return null;
          const m = new THREE.SkinnedMesh(g, mat);
          m.bind(C.skeleton, _I4);
          m.frustumCulled = false;
          C.model.add(m);
          C.meshes.push(m);
          return m;
        };
        add(geo.lit, KUBO.MAT.lit);
        add(geo.metal, KUBO.MAT.metal);
        add(geo.glow, KUBO.MAT.glow);
        for (const key in geo.mouths) C.face.mouths[key] = add(geo.mouths[key], KUBO.MAT.lit);
        setExpr(C, 'smile');
        return C;
      }
      function setExpr(C, ex, dur) {
        const F = C.face,
          M = F.mouths;
        F.expr = ex;
        F.exprT = dur || 1.2;
        if (M.smile) M.smile.visible = ex === 'smile';
        if (M.open) M.open.visible = ex === 'laugh' || ex === 'happy';
        if (M.oh) M.oh.visible = ex === 'oh';
        if (M.shut) M.shut.visible = ex === 'laugh';
      }
      function gesture(C, name, ex) {
        // Wave / Yes / ThumbsUp on the upper body (still seated); Dance full body
        const a = C.act[name];
        if (!a || (C.gesture && C.gT > 0.3)) return;
        a.reset();
        a.enabled = true;
        a.play();
        C.gesture = name;
        C.gDur = C.gT = name === 'Dance' ? 2.6 : a.getClip().duration * 0.95;
        if (ex) setExpr(C, ex, C.gT);
      }
      function setW(a, w) {
        a.enabled = w > 0.001;
        a.setEffectiveWeight(w);
      } // module scope: no closure per frame
      function charUpdate(C, dt, t, speed) {
        if (C.gesture) {
          C.gT -= dt;
          if (C.gT <= 0) {
            C.act[C.gesture].enabled = false;
            C.gesture = null;
          }
        }
        const ge = C.gesture ? Math.min(1, (C.gDur - C.gT) / 0.2, C.gT / 0.25) : 0,
          gw = ge * (C.gesture === 'Dance' ? 0.92 : 0.85);
        const A = C.act;
        for (let i = 0; i < C.actList.length; i++) {
          const n = C.actList[i];
          if (n !== 'sit' && n !== C.gesture) setW(A[n], 0);
        }
        setW(A.sit, 1);
        if (C.gesture) setW(A[C.gesture], gw / Math.max(0.08, 1 - gw));
        C.mixer.update(dt);
        // driving on top of the seated clip (the mixer rewrites these bones every frame, so the offsets never accumulate):
        // head + chest look into the turn, the arms turn the wheel, the spine leans forward on BOOST
        const st = C.steer || 0,
          ln = C.lean || 0,
          B = C.bone;
        B.head.rotation.y += st * 0.45;
        B.chest.rotation.y += st * 0.18;
        B.uaL.rotation.x += st * 0.35;
        B.uaR.rotation.x -= st * 0.35;
        B.faL.rotation.z -= st * 0.2;
        B.faR.rotation.z -= st * 0.2;
        B.spine.rotation.x += ln * 0.28;
        B.head.rotation.x -= ln * 0.2;
        KUBO.updateSprings(C, dt, t, Math.min(10, speed * 1.2), 30, true); // hat-free chains: hair/cape only when the look has them
        C.blinkT -= dt;
        const blink = C.blinkT < 0.13 && C.blinkT > 0;
        C.bone.eye.scale.y = C.face.expr === 'laugh' ? 0.01 : blink ? 0.12 : 1;
        if (C.blinkT <= 0) C.blinkT = 2.5 + R() * 2;
        const F = C.face;
        if (F.exprT > 0) {
          F.exprT -= dt;
          if (F.exprT <= 0 && F.expr !== 'smile') setExpr(C, 'smile');
        }
      }

      /* ---------- candy: physical piles (2026-10-23, owner: "Zombie Miner looks and plays better") ----------
   2,000+ pieces per land packed into domes; worker 0 simulates them (10_threads: Verlet, grid, sleep / wake, the cart
   body shoves them, the suction drags them along the floor into the nozzle, candy rain falls onto the piles). The main
   thread draws one InstancedMesh per land from a 16-byte pose per piece (x, y, z, packed roll angle) instead of a
   64-byte matrix, and uploads only the runs of pieces that moved. */
      const CANDY = { lands: [], fly: [], nFly: 0, nRain: 0, rainT: 0, popT: 0 };
      const GOLD_C = 0xffc81f,
        CS = 6,
        PILE_MUL = 3.75,
        HIDE_Y = -14,
        PIECE_S = 1.55;
      // pose = Int16 x4 (8 bytes): x, y, z relative to the land centre (mesh.position) x 2048, roll word x 32
      const POSE_Q = 2048,
        POSE_W = 32,
        pq = (v) => Math.max(-32767, Math.min(32767, Math.round(v * POSE_Q))); // PIECE_S: chunky pieces read as a mountain, not sprinkles   // colour index 4 = rare golden piece (x10); CS = pos stride
      function candyGeoMid(i) {
        // the active land's pieces (2,000+ per land): the silhouette in 30-80 triangles
        const parts = [];
        const add = (g, x, y, z, sx, sy, sz) => {
          g.scale(sx, sy, sz);
          g.translate(x, y, z);
          parts.push(g.index ? g.toNonIndexed() : g);
        };
        if (i === 0) {
          const g = new THREE.CapsuleGeometry(0.11, 0.16, 1, 5);
          g.rotateZ(Math.PI / 2);
          add(g, 0, 0.1, 0, 1, 1, 1.05);
        } else if (i === 1) {
          add(new THREE.SphereGeometry(0.13, 5, 3), 0, 0.13, 0, 1, 1.15, 0.85);
          add(new THREE.SphereGeometry(0.1, 5, 3), 0, 0.31, 0.02, 1, 1, 0.9);
        } else if (i === 2) add(new THREE.BoxGeometry(0.34, 0.12, 0.26), 0, 0.07, 0, 1, 1, 1);
        else if (i === 3) {
          add(new THREE.SphereGeometry(0.12, 5, 3), 0, 0.12, 0, 1, 1, 1);
          for (const s of [-1, 1]) {
            const c = new THREE.ConeGeometry(0.09, 0.14, 3);
            c.rotateZ((s * Math.PI) / 2);
            add(c, s * 0.18, 0.12, 0, 1, 1, 1);
          }
        } else if (i === 4) add(new THREE.OctahedronGeometry(0.17, 0), 0, 0.17, 0, 1, 1.3, 1);
        else if (i === 5) add(new THREE.CylinderGeometry(0.13, 0.14, 0.2, 5), 0, 0.1, 0, 1, 1, 1);
        else if (i === 6) {
          const c = new THREE.ConeGeometry(0.09, 0.22, 4);
          c.rotateX(Math.PI);
          add(c, 0, 0.11, 0, 1, 1, 1);
          add(new THREE.SphereGeometry(0.11, 5, 3), 0, 0.26, 0, 1, 0.9, 1);
        } else if (i === 7) add(new THREE.IcosahedronGeometry(0.14, 0), 0, 0.3, 0, 1, 0.9, 1);
        else if (i === 8) add(new THREE.SphereGeometry(0.13, 5, 3), 0, 0.11, 0, 1, 0.75, 1);
        else {
          const g = new THREE.CylinderGeometry(0.16, 0.16, 0.06, 6);
          g.rotateX(Math.PI / 2);
          add(g, 0, 0.17, 0, 1, 1, 1);
        }
        const g = ADD.mergeGeometries(parts, false);
        g.computeVertexNormals();
        return g;
      }
      function candyGeoLo(i) {
        // neighbour lands (seen through a gate, 15-40 m away): one primitive in the land's shape
        const g =
          i === 2
            ? new THREE.BoxGeometry(0.34, 0.12, 0.26)
            : i === 9
              ? new THREE.CylinderGeometry(0.16, 0.16, 0.06, 6).rotateX(Math.PI / 2)
              : i === 4
                ? new THREE.OctahedronGeometry(0.17, 0).scale(1, 1.3, 1)
                : new THREE.IcosahedronGeometry(0.14, 0).scale(
                    i === 0 ? 1.4 : 1,
                    i === 8 ? 0.75 : 1,
                    1
                  );
        return g.index ? g.toNonIndexed() : g;
      }
      const _col = new THREE.Color();
      function centered(g) {
        g.computeBoundingBox();
        const c = new THREE.Vector3();
        g.boundingBox.getCenter(c);
        g.translate(-c.x, -c.y, -c.z);
        g.computeBoundingBox();
        return g;
      }
      async function candyPrepare() {
        // geometry per land (sets the physics radius), then the piles in the workers (in parallel)
        CANDY.geo = LANDS.map((L, i) => {
          const hi = centered(candyGeoMid(i)),
            lo = centered(candyGeoLo(i));
          const z = new THREE.Vector3();
          hi.boundingBox.getSize(z);
          return { hi, lo, rb: ((z.x + z.y + z.z) / 6) * 1.25 * PIECE_S * 0.9 };
        });
        CANDY.pos = await Promise.all(
          LANDS.map((L, i) => {
            const F = FIELD(i);
            return job({
              t: 'pile',
              count: Math.round(L.count * PILE_MUL),
              seed: 1000 + i * 97,
              x0: F.x0,
              x1: F.x1,
              z0: F.z0,
              z1: F.z1,
              rb: CANDY.geo[i].rb,
            });
          })
        );
      }
      function buildCandy(scene) {
        const mat = new THREE.MeshStandardMaterial({
          map: W.tex[6].map,
          normalMap: W.tex[6].nrm,
          normalScale: new THREE.Vector2(0.5, 0.5),
          roughness: 0.22,
          metalness: 0,
        });
        // pose per instance in the shader (Int16, decoded below): yaw + scale (static aMeta), position + roll about a horizontal axis (w packs
        // axis index * 16 + angle); a travelling glint keeps the piles alive
        const CU = { uTime: { value: 0 } };
        mat.onBeforeCompile = (sh) => {
          sh.uniforms.uTime = CU.uTime;
          sh.vertexShader = sh.vertexShader
            .replace(
              '#include <common>',
              `#include <common>
uniform float uTime;
attribute vec4 aPose;
attribute vec4 aMeta;
varying float vGlint;
vec3 cmRot(vec3 v) {
  float cy = cos(aMeta.x), sy = sin(aMeta.x);
  v = vec3(cy * v.x + sy * v.z, v.y, -sy * v.x + cy * v.z);
  float pw = aPose.w / 32.0, q = floor(pw / 16.0), a = pw - q * 16.0, th = q / 64.0 * 6.2831853;
  vec3 k = vec3(cos(th), 0.0, sin(th));
  float ca = cos(a), sa = sin(a);
  return v * ca + cross(k, v) * sa + k * dot(k, v) * (1.0 - ca);
}`
            )
            .replace(
              '#include <beginnormal_vertex>',
              'vec3 objectNormal = cmRot(vec3(normal));\n#ifdef USE_TANGENT\n  vec3 objectTangent = vec3(tangent.xyz);\n#endif'
            )
            .replace(
              '#include <begin_vertex>',
              `vec3 pp = aPose.xyz / 2048.0;
  vec3 transformed = cmRot(vec3(position) * aMeta.y) + pp;
  vGlint = pow(max(0.0, sin(uTime * 1.3 + pp.x * 5.1 + pp.z * 6.9)), 24.0);`
            );
          sh.fragmentShader =
            'varying float vGlint;\n' +
            sh.fragmentShader.replace(
              '#include <emissivemap_fragment>',
              '#include <emissivemap_fragment>\n  totalEmissiveRadiance += diffuseColor.rgb * 0.3 + vec3(vGlint * 0.6);'
            );
        };
        W.mats.candy = mat;
        W.candyU = CU;
        LANDS.forEach((L, i) => {
          const pos = CANDY.pos[i],
            n = pos.length / CS,
            alive = new Uint8Array(n),
            G = CANDY.geo[i];
          const pose = new Int16Array(n * 4),
            meta = new Float32Array(n * 4),
            zc = zS(i) - LAND_D / 2;
          const kill = 1 - S.left[i]; // a returning player sees their land as they left it (saved fraction left)
          for (let k = 0; k < n; k++) {
            alive[k] = pos[k * CS + 5] > HIDE_Y + 1 && R() >= kill ? 1 : 0;
            if (!alive[k]) pos[k * CS + 5] = HIDE_Y;
            pose[k * 4] = pq(pos[k * CS]);
            pose[k * 4 + 1] = pq(pos[k * CS + 5]);
            pose[k * 4 + 2] = pq(pos[k * CS + 1] - zc);
            pose[k * 4 + 3] = Math.round(pos[k * CS + 2] * POSE_W);
            const gold = pos[k * CS + 4] === 4;
            meta[k * 4] = R() * 6.2832;
            meta[k * 4 + 1] = pos[k * CS + 3] * (gold ? 1.7 : 1.25) * PIECE_S;
          }
          const pa = new THREE.InstancedBufferAttribute(pose, 4),
            ma = new THREE.InstancedBufferAttribute(meta, 4);
          pa.setUsage(THREE.DynamicDrawUsage);
          for (const g of [G.hi, G.lo]) {
            g.setAttribute('aPose', pa);
            g.setAttribute('aMeta', ma);
          }
          const mesh = new THREE.InstancedMesh(G.hi, mat, n); // instance matrices stay identity (uploaded once)
          for (let k = 0; k < n; k++)
            mesh.setColorAt(
              k,
              _col.set(pos[k * CS + 4] === 4 ? GOLD_C : L.col[pos[k * CS + 4] | 0])
            );
          mesh.instanceColor.needsUpdate = true;
          mesh.frustumCulled = false; // poses live in a custom attribute; visibility is per land (candyVis)
          mesh.position.z = zc;
          scene.add(mesh);
          simInitLand(i, pos, alive, FIELD(i), G.rb);
          CANDY.lands.push({
            zc,
            mesh,
            pos,
            alive,
            n,
            nAlive: alive.reduce((a, b) => a + b, 0),
            pose,
            pa,
            dirty: new Uint8Array(n),
            dl: new Int32Array(n),
            nd: 0,
            gHi: G.hi,
            gLo: G.lo,
          });
        });
      }
      const RANGES = [];
      function markPiece(C, k) {
        if (!C.dirty[k]) {
          C.dirty[k] = 1;
          C.dl[C.nd++] = k;
        }
      }
      function candyFlush() {
        // upload only the runs of moved pieces (16 bytes each), never the whole buffer
        for (let li = 0; li < CANDY.lands.length; li++) {
          const C = CANDY.lands[li];
          if (!C.nd) continue;
          const a = C.pa,
            d = C.dl.subarray(0, C.nd);
          d.sort();
          a.clearUpdateRanges();
          let s0 = d[0],
            e0 = d[0],
            runs = 0;
          for (let j = 1; j <= C.nd; j++) {
            const k = j < C.nd ? d[j] : -1;
            if (k >= 0 && (k - e0 <= 8 || runs >= 23)) {
              e0 = k;
              continue;
            } // at most 24 bufferSubData calls a frame (many small uploads stall some mobile drivers)
            const rg = RANGES[runs] || (RANGES[runs] = { start: 0, count: 0 }); // pooled range objects: no garbage per frame
            rg.start = s0 * 4;
            rg.count = (e0 - s0 + 1) * 4;
            a.updateRanges.push(rg);
            runs++;
            s0 = e0 = k;
          }
          a.needsUpdate = true;
          for (let j = 0; j < C.nd; j++) C.dirty[d[j]] = 0;
          C.nd = 0;
        }
      }
      // physics: apply last frame's answer (moved pieces, pieces taken by the nozzle), then send this frame's cart + suction
      function candySimTick(dt, land, space, r, son) {
        const res = simTake();
        if (res) {
          const nr = Math.floor(res.n / 1024),
            nc = res.n % 1024,
            rec = res.rec;
          for (let j = 0; j < nr; j++) {
            const C = CANDY.lands[rec[j * 6]],
              k = rec[j * 6 + 1];
            if (!C) continue;
            const y = rec[j * 6 + 3];
            C.pos[k * CS] = rec[j * 6 + 2];
            C.pos[k * CS + 1] = rec[j * 6 + 4];
            C.pos[k * CS + 5] = y;
            C.pose[k * 4] = pq(rec[j * 6 + 2]);
            C.pose[k * 4 + 1] = pq(y < 0 ? HIDE_Y : y);
            C.pose[k * 4 + 2] = pq(rec[j * 6 + 4] - C.zc);
            C.pose[k * 4 + 3] = Math.round(rec[j * 6 + 5] * POSE_W);
            markPiece(C, k);
          }
          const C = CANDY.lands[CANDY.simLand];
          if (C)
            for (let j = 0; j < nc; j++) {
              const k = res.col[j];
              if (!C.alive[k]) continue;
              C.alive[k] = 0;
              C.nAlive--;
              const type = C.pos[k * CS + 4] | 0;
              VAC.gain(
                CANDY.simLand,
                type === 4,
                type,
                C.pos[k * CS],
                C.pos[k * CS + 5],
                C.pos[k * CS + 1]
              );
            }
        }
        CANDY.simLand = land;
        simSend(
          land,
          dt,
          VAC.pos.x,
          VAC.pos.z,
          VAC.yaw,
          VAC.vx,
          VAC.vz,
          TRUNK.mouth.x,
          TRUNK.mouth.z,
          r,
          Math.min(space, 14),
          son && space > 0 && !ECO.unloading
        );
      }
      // candy rain: dead pieces come back high above new spots and fall onto the piles (the worker simulates the fall)
      function candyRain(land, frac) {
        const C = CANDY.lands[land],
          F = FIELD(land),
          idx = [],
          xz = [];
        const want = Math.floor(C.n * frac);
        for (let k = 0; k < C.n && idx.length < want && idx.length < 700; k++) {
          if (C.alive[k]) continue;
          idx.push(k);
          xz.push(F.x0 + 0.4 + R() * (F.x1 - F.x0 - 0.8), F.z0 + 0.4 + R() * (F.z1 - F.z0 - 0.8));
        }
        if (!idx.length) return 0;
        simReviveLand(land, new Int32Array(idx), new Float32Array(xz));
        for (const k of idx) {
          C.alive[k] = 1;
          C.nAlive++;
        }
        CANDY.nRain = idx.length;
        CANDY.rainT = 3;
        return idx.length;
      }
      function candyRainTick(dt) {
        if (CANDY.rainT > 0) {
          CANDY.rainT -= dt;
          if (CANDY.rainT <= 0) CANDY.nRain = 0;
        }
      }
      function candyFlyTick() {}
      function candyVis(land) {
        // current land full detail, neighbours LOD, the rest hidden
        for (let i = 0; i < CANDY.lands.length; i++) {
          const C = CANDY.lands[i],
            d = Math.abs(i - land);
          C.mesh.visible = d <= 1;
          const g = d === 0 ? C.gHi : C.gLo;
          if (C.mesh.geometry !== g) C.mesh.geometry = g;
        }
      }
      function candyWarm(lo) {
        for (let i = 0; i < CANDY.lands.length; i++) {
          const C = CANDY.lands[i];
          C.mesh.visible = true;
          C.mesh.geometry = lo ? C.gLo : C.gHi;
        }
      } // boot: both LODs of every land uploaded
      function landFrac(i) {
        const C = CANDY.lands[i];
        return C ? C.nAlive / C.n : 1;
      }

      /* ---------- the vacuum cart (ART.md 5) + Kubo driving it, movement, tank, boost, camera ----------
   Input is screen space (stick right = cart goes right on screen, quality-mandate 0o). The play camera looks diagonally
   (2026-10-23, Zombie Miner style 3/4 view) from a fixed yaw CAM_YAW that never changes, so screen up = world
   (-sin CAM_YAW, -cos CAM_YAW) and screen right = (cos CAM_YAW, -sin CAM_YAW). Forward = (sin yaw, 0, cos yaw). */
      const CAM_YAW = 0.6,
        CAM_UPX = -Math.sin(CAM_YAW),
        CAM_UPZ = -Math.cos(CAM_YAW),
        CAM_RX = Math.cos(CAM_YAW),
        CAM_RZ = -Math.sin(CAM_YAW);
      const VAC = {
        pos: new THREE.Vector3(0, 0, -5),
        yaw: Math.PI,
        v: 0,
        vx: 0,
        vz: 0,
        tank: 0,
        tankV: 0,
        land: 0,
        boostT: 0,
        boostCd: 0,
        root: null,
        body: null,
        fill: null,
        tankCandyMesh: null,
        tankCandyLand: -1,
        suctionCone: null,
        suctionRings: null,
        axF: null,
        axR: null,
        C: null,
        nozzle: new THREE.Vector3(),
        full: false,
        wheel: 0,
        squash: 0,
        power: { mega: 0, turbo: 0, magnet: 0 },
        hum: 0,
        turn: 0,
        gain(land, rare, type, x, y, z) {
          if (VAC.tank >= cap()) return; // a piece that arrives after the tank filled is spilled (no overfill)
          const sweet = PRO_LOGIC.isDailySweet(type, S.sweetType, S.sweetCount);
          VAC.tank++;
          VAC.tankV +=
            LANDS[land].value * CFG.economy.valueMul * (S.ended ? 2 : 1) * proEventValueMul(rare, sweet); // daily sweet stays inside the unchanged event cap
          if (sweet) {
            S.sweetCount++;
            saveSoon();
            sfx('ding', 0.52, 1.35);
            burst(VAC.nozzle.x, 1.0, VAC.nozzle.z, 5, [LANDS[land].col[type], 0xffffff], 1.6, 0.11, 3);
            dailySweetRender();
          }
          if (Number.isFinite(x)) spawnSuckCandy(x, y, z, rare ? GOLD_C : LANDS[land].col[type & 3]);
          proOnSuck(rare);
          VAC.squash = Math.min(1, VAC.squash + (rare ? 0.6 : 0.12));
          if (rare) {
            // the golden piece: bell, sparkle burst, a happy face and a short buzz
            sfx('ding', 0.8, 1);
            burst(VAC.nozzle.x, 0.8, VAC.nozzle.z, 16, GOLD_FX, 3, 0.14, 4);
            setExpr(VAC.C, 'laugh', 0.8);
            buzz(25);
            coinPop(VAC.pos.x, 2.6, VAC.pos.z, 'x10', true);
            FT('reward', 'golden');
            goldenFound(land);
          }
          trunkGulp(rare);
          if (CANDY.popT <= 0) {
            popSfx();
            CANDY.popT = 0.05;
            FT('reward', 'suck');
          }
        },
      };
      const GOLD_FX = [0xffd23f, 0xfff0a0, 0xffffff];
      const cap = () =>
        Math.floor((CFG.vacuum.tank + 12 * S.lv.tank + 2 * S.lv.tank * S.lv.tank * 0.25) * TANK_K);
      const suckR = () =>
        Math.min(5.2, CFG.vacuum.radius + 0.24 * S.lv.suck) * (VAC.power.mega > 0 ? 1.9 : 1);
      const maxV = () =>
        CFG.vacuum.speed *
        Math.min(2.2, 1 + 0.07 * S.lv.speed) *
        (VAC.power.turbo > 0 ? 1.45 : 1) *
        (VAC.boostT > 0 ? 1.7 : 1);
      function landAt(z) {
        return clamp(Math.floor(-z / LAND_D), 0, NLAND - 1);
      }
      function buildVac(scene) {
        const root = new THREE.Group(),
          M = W.mats;
        const parts = [],
          glow = [];
        const P = (geo, c, x, y, z, sx, sy, sz, rx) => {
          const g = geo.clone();
          g.scale(sx, sy, sz);
          if (rx) g.rotateX(rx);
          g.translate(x, y, z);
          const col = new THREE.Color(c),
            n = g.attributes.position.count,
            a = new Float32Array(n * 3);
          for (let i = 0; i < n; i++) {
            a[i * 3] = col.r;
            a[i * 3 + 1] = col.g;
            a[i * 3 + 2] = col.b;
          }
          g.setAttribute('color', new THREE.BufferAttribute(a, 3));
          return g.index ? g.toNonIndexed() : g;
        };
        parts.push(P(G.rbox, 0xfff1dc, 0, 0.98, -0.15, 1.2, 0.18, 1.0)); // seat cushion
        parts.push(P(G.rbox, 0xffd23f, 0, 0.36, 1.25, 1.9, 0.22, 0.4)); // bumper
        parts.push(P(G.sph, 0xb06ae0, 0, 0.62, 1.2, 0.62, 0.62, 0.5)); // trunk socket (the trunk itself: 52_trunk)
        parts.push(P(G.cyl, 0xfff1dc, 0, 1.15, 0.55, 0.12, 0.6, 0.12)); // steering column
        parts.push(P(G.tor, 0xffd23f, 0, 1.42, 0.5, 0.42, 0.42, 0.6, -1.1)); // steering wheel
        parts.push(P(G.cyl, 0xfff1dc, 0, 0.94, -1.0, 1.1, 0.12, 1.1)); // tank base ring
        glow.push(P(G.sph, 0xfff6a0, -0.6, 0.72, 1.18, 0.26, 0.26, 0.12)); // headlights
        glow.push(P(G.sph, 0xfff6a0, 0.6, 0.72, 1.18, 0.26, 0.26, 0.12));
        const body = new THREE.Mesh(ADD.mergeGeometries(parts, false), M.deco);
        // the painted shell has its own material: the garage paint is one colour change (no rebuild)
        const paint = new THREE.MeshStandardMaterial({
          map: W.tex[6].map,
          normalMap: W.tex[6].nrm,
          normalScale: new THREE.Vector2(0.4, 0.4),
          color: 0xff6fae,
          roughness: 0.32,
        });
        const shell = new THREE.Mesh(G.rbox, paint);
        shell.scale.set(1.7, 0.62, 2.2);
        shell.position.set(0, 0.62, 0.05);
        root.add(shell);
        const gl = new THREE.Mesh(ADD.mergeGeometries(glow, false), M.glow);
        root.add(body, gl);
        // glass tank with the candy fill level (the fill IS the progress bar, kids read it without text)
        const glass = new THREE.Mesh(
          new THREE.CylinderGeometry(0.5, 0.5, 0.8, 24, 1, true),
          new THREE.MeshStandardMaterial({
            color: 0xe8f8ff,
            transparent: true,
            opacity: 0.18,
            roughness: 0.05,
            side: THREE.DoubleSide,
            forceSinglePass: true,
            depthWrite: false,
          })
        ); // single pass: a two-pass transparent material re-versions every frame (three program lookup = garbage)
        glass.position.set(0, 1.32, -1.0);
        const fill = new THREE.Mesh(
          new THREE.CylinderGeometry(0.45, 0.45, 1, 20),
          new THREE.MeshStandardMaterial({
            map: W.tex[6].map,
            color: 0xff6fae,
            roughness: 0.3,
            emissive: 0xff6fae,
            emissiveIntensity: 0.15,
            transparent: true,
            opacity: 0.14,
            depthWrite: false,
          })
        );
        fill.position.set(0, 1.32, -1.0);
        const lid = new THREE.Mesh(G.sph, M.deco);
        lid.geometry = P(G.sph, 0xffd23f, 0, 0, 0, 1.06, 0.3, 1.06);
        lid.position.set(0, 1.76, -1.0);
        const tankCandyMesh = new THREE.InstancedMesh(
          new THREE.DodecahedronGeometry(0.13, 0),
          new THREE.MeshStandardMaterial({ roughness: 0.24, metalness: 0.02, emissive: 0x342044, emissiveIntensity: 0.2 }),
          24
        );
        tankCandyMesh.frustumCulled = false;
        const tankMatrix = new THREE.Matrix4(), tankColor = new THREE.Color();
        for (let i = 0; i < 24; i++) {
          const layer = (i / 6) | 0, n = i % 6, a = n * Math.PI / 3 + layer * 0.31, r = layer ? 0.24 : 0.16;
          tankMatrix.makeScale(0, 0, 0); tankCandyMesh.setMatrixAt(i, tankMatrix);
          tankCandyMesh.setColorAt(i, tankColor.set(LANDS[0].col[i % 4]));
          tankCandyMesh.userData['p' + i] = [Math.cos(a) * r, 0.99 + layer * 0.17, -1 + Math.sin(a) * r];
        }
        tankCandyMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
        tankCandyMesh.instanceColor.setUsage(THREE.DynamicDrawUsage);
        root.add(fill, tankCandyMesh, glass, lid);
        VAC.glass = glass;
        VAC.tankCandyMesh = tankCandyMesh;
        buildTrunk(root);
        buildKit(root, scene);
        const suctionCone = new THREE.Mesh(
          new THREE.ConeGeometry(1, 1, 32, 1, true),
          new THREE.MeshBasicMaterial({ color: LANDS[0].col[0], transparent: true, opacity: 0.11, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, toneMapped: false })
        );
        suctionCone.renderOrder = 2;
        const suctionRings = new THREE.Group();
        for (let i = 0; i < 3; i++) {
          const ring = new THREE.Mesh(new THREE.TorusGeometry(1, 0.018, 5, 36), new THREE.MeshBasicMaterial({ color: LANDS[0].col[i], transparent: true, opacity: 0.34, depthWrite: false, toneMapped: false }));
          ring.rotation.x = Math.PI / 2 + (i - 1) * 0.09;
          suctionRings.add(ring);
        }
        suctionCone.visible = false; suctionRings.visible = false;
        scene.add(suctionCone, suctionRings);
        VAC.suctionCone = suctionCone; VAC.suctionRings = suctionRings;
        const wheelG = (z) => {
          const ws = [];
          for (const sx of [-1, 1]) {
            const g = new THREE.CylinderGeometry(0.5, 0.5, 1, 18, 1, false);
            g.scale(0.6, 0.32, 0.6);
            g.rotateZ(Math.PI / 2);
            g.translate(sx * 0.92, 0, 0);
            const c = new THREE.Color(0x3a2a40),
              n = g.attributes.position.count,
              a = new Float32Array(n * 3);
            for (let i = 0; i < n; i++) {
              const pp = g.attributes.position,
                hub =
                  Math.abs(g.attributes.normal.getX(i)) > 0.9 &&
                  Math.hypot(pp.getY(i), pp.getZ(i)) < 0.2
                    ? 1
                    : 0;
              a[i * 3] = hub ? 1 : c.r;
              a[i * 3 + 1] = hub ? 0.82 : c.g;
              a[i * 3 + 2] = hub ? 0.25 : c.b;
            }
            g.setAttribute('color', new THREE.BufferAttribute(a, 3));
            ws.push(g.toNonIndexed());
          }
          const m = new THREE.Mesh(ADD.mergeGeometries(ws, false), M.deco);
          m.position.set(0, 0.3, z);
          return m;
        };
        const axF = wheelG(0.75),
          axR = wheelG(-0.7);
        root.add(axF, axR);
        // Kubo sits in the seat, facing forward
        const C = makeCharacter('CH_MINER');
        C.root.position.set(0, 0.7, -0.05);
        root.add(C.root);
        const blob = new THREE.Mesh(W.blobGeo, M.blob);
        blob.scale.set(1.5, 1, 1.9);
        blob.position.y = 0.02;
        scene.add(root, blob);
        Object.assign(VAC, { root, body, fill, axF, axR, C, blob, lid, paint, shell });
        VAC.pos.set(0, 0, -6);
        VAC.yaw = Math.PI;
      }
      const _fwd = new THREE.Vector3();
      function vacTick(dt, t) {
        const play = GAME.phase === 'play';
        let ix = play ? IN.mx : 0,
          iz = play ? IN.mz : 0;
        if (GAME.auto) {
          ix = GAME.auto[0];
          iz = GAME.auto[1];
        }
        const mag = Math.min(1, Math.hypot(ix, iz));
        const PWR = VAC.power;
        PWR.mega = Math.max(0, PWR.mega - dt);
        PWR.turbo = Math.max(0, PWR.turbo - dt);
        PWR.magnet = Math.max(0, PWR.magnet - dt);
        VAC.boostT = Math.max(0, VAC.boostT - dt);
        VAC.boostCd = Math.max(0, VAC.boostCd - dt);
        const yaw0 = VAC.yaw;
        let face = 1;
        if (mag > 0.08) {
          // screen -> world through the fixed camera yaw
          const want = Math.atan2(ix * CAM_RX + iz * CAM_UPX, ix * CAM_RZ + iz * CAM_UPZ);
          let d = want - VAC.yaw;
          d = Math.atan2(Math.sin(d), Math.cos(d));
          if (GAME.oldSteer)
            VAC.yaw += clamp(d, -9 * dt, 9 * dt) * Math.min(1, 0.35 + mag); // QA BROKEN mode only
          else {
            // phone report 2026-10-23: the cart turns to the stick fast and slows while facing away, so a flip pivots instead of arcing
            VAC.yaw += clamp(d * damp(12, dt), -18 * dt, 18 * dt);
            d -= VAC.yaw - yaw0;
            face = clamp(Math.cos(d), 0.15, 1);
          }
        }
        const target = mag > 0.08 ? maxV() * (0.35 + 0.65 * mag) * face : 0;
        VAC.v += (target - VAC.v) * damp(target > VAC.v ? 5 : 7, dt);
        _fwd.set(Math.sin(VAC.yaw), 0, Math.cos(VAC.yaw));
        let nx = VAC.pos.x + _fwd.x * VAC.v * dt,
          nz = VAC.pos.z + _fwd.z * VAC.v * dt;
        // walls: sides, factory front, north walls with gates (open gate: only through the 7 m gap)
        nx = clamp(nx, -11.0, 11.0);
        nz = Math.min(nz, -1.9); // the south wall: the cart tail (tank + rockets) stays out of it
        for (let i = 0; i < NLAND; i++) {
          const zb = zN(i);
          const open = i < S.gates && i < NLAND - 1;
          if (open && Math.abs(VAC.pos.z - zb) < 1.0) nx = clamp(nx, -2.6, 2.6); // inside the gate gap: slide along it
          if (!open || Math.abs(nx) > 2.6) {
            if (VAC.pos.z >= zb && nz < zb + 1.0) nz = zb + 1.0;
            if (VAC.pos.z < zb && nz > zb - 1.0) nz = zb - 1.0;
          }
        }
        const lastFree = zN(Math.min(S.gates, NLAND - 1)) + 1.0;
        nz = Math.max(nz, lastFree);
        for (let fi = 0, f = W.funnels[0]; fi < W.funnels.length; f = W.funnels[++fi]) {
          // funnel pedestal is solid (radius 1.1 + cart 0.9)
          const dx = nx - f.pos.x,
            dz = nz - f.pos.z,
            d = Math.hypot(dx, dz);
          if (d < 2.0 && d > 1e-4) {
            nx = f.pos.x + (dx / d) * 2.0;
            nz = f.pos.z + (dz / d) * 2.0;
          }
        }
        VAC.vx = (nx - VAC.pos.x) / Math.max(dt, 1e-4);
        VAC.vz = (nz - VAC.pos.z) / Math.max(dt, 1e-4);
        VAC.pos.set(nx, 0, nz);
        VAC.land = landAt(nz);
        // visuals: lean into turns and speed, wheels roll, squash when candy lands in the tank, hum pitch
        VAC.root.position.set(nx, Math.sin(t * 18) * 0.015 * Math.min(1, VAC.v / 3), nz);
        VAC.root.rotation.y = VAC.yaw;
        VAC.squash = Math.max(0, VAC.squash - dt * 3);
        const sq = 1 + VAC.squash * 0.08;
        VAC.root.scale.set(sq, 1 / sq, sq);
        VAC.wheel += (VAC.v * dt) / 0.3;
        VAC.axF.rotation.x = VAC.axR.rotation.x = VAC.wheel;
        VAC.body.rotation.x = VAC.shell.rotation.x = -Math.min(0.06, VAC.v * 0.008);
        const fr = clamp(VAC.tank / cap(), 0, 1);
        const puff = (1 + fr * 0.16 + TRUNK.S[TS_GULP] * 0.12) * KIT.tankS * kitE('tank'); // grows with the tank level   // the tank swells as it fills and bumps on every gulp (kembung)
        VAC.glass.scale.set(puff, 1 + TRUNK.S[TS_GULP] * 0.05, puff);
        VAC.fill.scale.x = VAC.fill.scale.z = puff;
        VAC.fill.scale.y = Math.max(0.02, fr * 0.76);
        VAC.fill.position.y = 0.94 + VAC.fill.scale.y / 2;
        VAC.fill.material.color.lerp(_wc.set(LANDS[VAC.land].col[0]), damp(3, dt));
        VAC.fill.material.emissive.copy(VAC.fill.material.color);
        const tankCandy = VAC.tankCandyMesh;
        if (tankCandy) {
          if (VAC.tankCandyLand !== VAC.land) {
            VAC.tankCandyLand = VAC.land;
            for (let i = 0; i < 24; i++) tankCandy.setColorAt(i, _wc.set(LANDS[VAC.land].col[i % 4]));
            tankCandy.instanceColor.needsUpdate = true;
          }
          const nCandy = Math.min(24, Math.ceil(fr * 24));
          tankCandy.count = nCandy;
          for (let i = 0; i < nCandy; i++) {
            const p = tankCandy.userData['p' + i];
            _fm.makeScale(0.92, 0.76, 0.92);
            _fm.setPosition(p[0], p[1] + Math.sin(t * 3 + i) * 0.015 * fr, p[2]);
            tankCandy.setMatrixAt(i, _fm);
          }
          if (nCandy) tankCandy.instanceMatrix.needsUpdate = true;
        }
        VAC.lid.position.y =
          1.76 + (VAC.full ? Math.abs(Math.sin(t * 9)) * 0.12 : 0) + TRUNK.S[TS_GULP] * 0.1; // the lid hops when a gulp lands
        VAC.blob.position.set(nx, 0.02, nz);
        VAC.blob.rotation.y = VAC.yaw;
        // nozzle point (world) for the suction query
        trunkTick(dt, t);
        kitTick(dt, t);
        VAC.nozzle.copy(TRUNK.mouth);
        VAC.turn += ((VAC.yaw - yaw0) / Math.max(dt, 1e-4) - VAC.turn) * damp(8, dt); // eased yaw rate drives the steering pose
        VAC.C.steer = clamp(VAC.turn / 4, -1, 1);
        VAC.C.lean += ((VAC.boostT > 0 ? 1 : 0) - VAC.C.lean) * damp(6, dt);
        charUpdate(VAC.C, dt, t, VAC.v);
      }
      /* ---------- camera: fixed angle, damped follow, never rolls; title = slow orbit around the factory ---------- */
      const CAM = {
        cam: null,
        pos: new THREE.Vector3(),
        look: new THREE.Vector3(),
        shake: 0,
        orbit: 0,
        intro: 0,
        lx: 0,
        lz: 0,
        show: 0,
      };
      const _cl = new THREE.Vector3(),
        _cp = new THREE.Vector3();
      function camTick(dt, t) {
        const cam = CAM.cam;
        if (GAME.phase === 'title') {
          CAM.orbit += dt * 0.12;
          _cl.set(0, 2, -9);
          _cp.set(
            Math.sin(CAM.orbit) * 17,
            9.5 + Math.sin(t * 0.3) * 0.6,
            -9 + Math.cos(CAM.orbit) * 17
          );
        } else if (GAME.phase === 'cine') {
          // ending: slow orbit around the Golden Lollipop
          const p = W.golden.pos,
            a = CINE.t * 0.35;
          _cl.set(p.x, p.y - 3, p.z);
          _cp.set(p.x + Math.sin(a) * 18, 9 + (7 - CINE.t) * 0.6, p.z + Math.cos(a) * 18 + 6);
        } else {
          // look-ahead from the driven velocity, smoothed: wall and funnel pushes spike vx/vz and used to jolt the camera
          CAM.lx += (Math.sin(VAC.yaw) * VAC.v - CAM.lx) * damp(4, dt);
          CAM.lz += (Math.cos(VAC.yaw) * VAC.v - CAM.lz) * damp(4, dt);
          _cl.set(
            VAC.pos.x + CAM_UPX * 2.6 + CAM.lx * 0.12,
            0.6,
            VAC.pos.z + CAM_UPZ * 2.6 + CAM.lz * 0.1
          );
          // unloading: the camera frames the cart AND the hopper (midpoint) and leans in, so the spraying trunk is always in
          // full view (owner 2026-10-23); the camera yaw never changes, so the stick keeps its screen directions
          const sp =
            GAME.phase === 'play'
              ? Math.min(1, TRUNK.S[TS_SPRAY] * 1.4) * (ECO.unloading ? 1 : 0)
              : 0;
          CAM.show += (sp - CAM.show) * damp(3, dt);
          const f = W.funnels[VAC.land],
            sh = CAM.show,
            zoom = 1 - 0.2 * sh;
          _cl.x += ((VAC.pos.x + f.pos.x) * 0.5 - _cl.x) * sh * 0.8;
          _cl.z += ((VAC.pos.z + f.pos.z) * 0.5 - _cl.z) * sh * 0.8;
          _cl.y += 1.2 * sh;
          _cp.set(
            _cl.x - CAM_UPX * 12.6 * zoom,
            0.6 + 13.6 * zoom + 1.2 * sh,
            _cl.z - CAM_UPZ * 12.6 * zoom
          );
        }
        const k = GAME.phase === 'title' ? 3 : CAM.intro < 1 ? 1.6 + CAM.intro * 4 : 5;
        CAM.intro = Math.min(1, CAM.intro + dt * 0.7);
        if (GAME.camHold) {
          _cp.set(VAC.pos.x + GAME.camHold[0], GAME.camHold[1], VAC.pos.z + GAME.camHold[2]);
          _cl.set(VAC.pos.x, 1.0, VAC.pos.z);
          CAM.snap = true;
        } // QA lookdev only
        if (CAM.snap) {
          CAM.pos.copy(_cp);
          CAM.look.copy(_cl);
          CAM.snap = false;
        }
        CAM.pos.lerp(_cp, damp(k, dt));
        CAM.look.lerp(_cl, damp(k * 1.2, dt));
        cam.position.copy(CAM.pos);
        cam.lookAt(CAM.look);
        if (S.settings.reduceMotion) CAM.shake = 0;
        if (CAM.shake > 0) {
          // smooth translation shake after lookAt (no roll, quality-mandate 0u)
          CAM.shake = Math.max(0, CAM.shake - dt * 2.5);
          const a = CAM.shake * CAM.shake * 0.25;
          cam.position.x += Math.sin(t * 37) * a;
          cam.position.y += Math.sin(t * 29 + 1) * a * 0.6;
        }
      }
      function boostPress() {
        if (GAME.phase !== 'play' || VAC.boostCd > 0) return;
        VAC.boostT = 1.8;
        VAC.boostCd = 4.2;
        TRUNK.S[TS_TOOT] = 1;
        sfx('boost', 0.7);
        CAM.shake = Math.min(1, CAM.shake + 0.35);
        gesture(VAC.C, 'Yes', 'happy');
        FT('action', 'boost');
      }

      /* ---------- the elephant-trunk hose (owner 2026-10-23: "cara vakum nyedot permen harus full animatif kayak belalai gajah
   nyedot air sampe kembung ... setor ... kayak belalai gajah nyembur air") ----------
   One tube mesh bent along a cubic Bezier in the vertex shader (control points are uniforms: no geometry upload, no
   material re-versioning). Every candy the mouth swallows becomes a gulp bulge that rides up the trunk; when it reaches
   the cart the glass tank puffs up (kembung). At the grinder the trunk rears up, aims at the hopper and spurts: bulges
   ride out to the tip, the tip recoils, candy arcs into the hopper and the tank shrinks back. */
      // hot per-frame state lives in typed arrays (no boxed doubles): P = 4 control points (uniform), UB = bulges (uniform),
      // S = toot, spray, sway, recoil, wig, gulp, spurt timer
      const TRUNK = {
        len: 2.5,
        mesh: null,
        U: null,
        P: new Float32Array(12),
        UB: new Float32Array(16),
        S: new Float32Array(7),
        bul: null,
        mouth: new THREE.Vector3(0, 0.25, 0),
      };
      const TS_TOOT = 0,
        TS_SPRAY = 1,
        TS_SWAY = 2,
        TS_REC = 3,
        TS_WIG = 4,
        TS_GULP = 5,
        TS_SPURT = 6;
      const TR_SEG = 30,
        TR_RAD = 10,
        TR_NB = 8;
      const TR_BX = 0,
        TR_BY = 0.62,
        TR_BZ = 1.2;
      function buildTrunk(root) {
        const n = (TR_SEG + 1) * (TR_RAD + 1),
          ua = new Float32Array(n * 2),
          idx = [];
        for (let i = 0; i <= TR_SEG; i++)
          for (let j = 0; j <= TR_RAD; j++) {
            const k = i * (TR_RAD + 1) + j;
            ua[k * 2] = i / TR_SEG;
            ua[k * 2 + 1] = (j / TR_RAD) * Math.PI * 2;
          }
        for (let i = 0; i < TR_SEG; i++)
          for (let j = 0; j < TR_RAD; j++) {
            const a = i * (TR_RAD + 1) + j,
              b = a + TR_RAD + 1;
            idx.push(a, a + 1, b, b, a + 1, b + 1);
          }
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
        g.setAttribute('aUA', new THREE.BufferAttribute(ua, 2));
        g.setIndex(idx);
        TRUNK.bul = new Float32Array(TR_NB * 3); // per bulge: u, amplitude, direction (-1 up the trunk to the tank, +1 out to the tip; 0 = free)
        const U = { uP: { value: TRUNK.P }, uB: { value: TRUNK.UB }, uR: { value: 0.24 } };
        const mat = new THREE.MeshStandardMaterial({
          color: 0xb06ae0,
          roughness: 0.38,
          side: THREE.DoubleSide,
        });
        mat.onBeforeCompile = (sh) => {
          sh.uniforms.uP = U.uP;
          sh.uniforms.uB = U.uB;
          sh.uniforms.uR = U.uR;
          sh.vertexShader = sh.vertexShader
            .replace(
              '#include <common>',
              `#include <common>
attribute vec2 aUA;
uniform vec3 uP[4];
uniform vec2 uB[${TR_NB}];
uniform float uR;
varying float vU;
vec3 trP;
vec3 bez(float u) { float v = 1.0 - u; return v * v * v * uP[0] + 3.0 * v * v * u * uP[1] + 3.0 * v * u * u * uP[2] + u * u * u * uP[3]; }
vec3 dbez(float u) { float v = 1.0 - u; return 3.0 * v * v * (uP[1] - uP[0]) + 6.0 * v * u * (uP[2] - uP[1]) + 3.0 * u * u * (uP[3] - uP[2]); }`
            )
            .replace(
              '#include <beginnormal_vertex>',
              `float u = aUA.x;
  vec3 T = normalize(dbez(u) + vec3(0.0, 1e-4, 0.0));
  vec3 N = normalize(cross(T, vec3(1.0, 0.0, 0.0)) + vec3(0.0, 0.0, 1e-4));
  vec3 Bv = cross(T, N);
  vec3 dir = N * cos(aUA.y) + Bv * sin(aUA.y);
  float r = uR * (1.0 - 0.4 * u) + 0.14 * smoothstep(0.8, 1.0, u) + 0.016 * sin(u * 72.0);   // taper, flared mouth, wrinkles
  for (int k = 0; k < ${TR_NB}; k++) { float d = (u - uB[k].x) / 0.075; r += uB[k].y * exp(-d * d); }
  trP = bez(u) + dir * r;
  vU = u;
  vec3 objectNormal = dir;`
            )
            .replace('#include <begin_vertex>', 'vec3 transformed = trP;');
          sh.fragmentShader =
            'varying float vU;\n' +
            sh.fragmentShader.replace(
              '#include <color_fragment>',
              `#include <color_fragment>
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1.0, 0.45, 0.72), smoothstep(0.78, 0.95, vU));
  // the open mouth shows a dark inside
  if (!gl_FrontFacing) diffuseColor.rgb *= 0.3;`
            );
        };
        const m = new THREE.Mesh(g, mat);
        m.frustumCulled = false;
        root.add(m);
        TRUNK.mesh = m;
        TRUNK.U = U;
        trunkPose(0, 0);
      }
      function trunkGulp(rare) {
        // a swallowed candy: a bulge enters at the mouth and rides to the tank
        const B = TRUNK.bul;
        for (let k = 0; k < TR_NB; k++)
          if (B[k * 3 + 2] === 0) {
            B[k * 3] = 1;
            B[k * 3 + 1] = rare ? 0.18 : 0.07 + R() * 0.03;
            B[k * 3 + 2] = -1;
            TRUNK.S[TS_WIG] = 1;
            if (R() < 0.35)
              spawnP(
                TRUNK.mouth.x,
                0.35,
                TRUNK.mouth.z,
                (R() - 0.5) * 1.5,
                1.6,
                (R() - 0.5) * 1.5,
                0.35,
                0.09,
                0xffffff,
                6
              );
            return;
          } // a sugar sparkle at the mouth
      }
      function trunkSpurt() {
        // unloading: a bulge leaves the tank and rides out to the tip
        const B = TRUNK.bul;
        for (let k = 0; k < TR_NB; k++)
          if (B[k * 3 + 2] === 0) {
            B[k * 3] = 0;
            B[k * 3 + 1] = 0.16;
            B[k * 3 + 2] = 1;
            return;
          }
      }
      function trunkPose(dt, t) {
        const P = TRUNK.P,
          S = TRUNK.S,
          s = S[TS_SPRAY],
          sw = S[TS_SWAY],
          rc = S[TS_REC],
          wig = S[TS_WIG];
        // suck pose: arches forward and dips the mouth to the floor, sniffing side to side; gulps make it wiggle
        P[0] = TR_BX;
        P[1] = TR_BY;
        P[2] = TR_BZ;
        P[3] = 0;
        P[4] = 1.3;
        P[5] = 1.75;
        P[6] = sw * 0.4;
        P[7] = 0.8;
        P[8] = TRUNK.len - 0.15;
        P[9] = sw + Math.sin(t * 31) * 0.05 * wig;
        P[10] = 0.22 + Math.sin(t * 7) * 0.04;
        P[11] = TRUNK.len;
        if (s > 0.001) {
          // spray pose: rears up and aims at the hopper (cart local), the tip kicks back on every spurt
          let vx = 0,
            vy = 2.6 - TR_BY,
            vz = 4 - TR_BZ; // trumpet (BOOST): straight up and ahead
          if (ECO.unloading) {
            const f = W.funnels[VAC.land],
              cs = Math.cos(VAC.yaw),
              sn = Math.sin(VAC.yaw),
              dx = f.pos.x - VAC.pos.x,
              dz = f.pos.z - VAC.pos.z;
            vx = dx * cs - dz * sn - TR_BX;
            vz = dx * sn + dz * cs - TR_BZ;
          }
          const il = 1 / Math.max(0.5, Math.sqrt(vx * vx + vy * vy + vz * vz));
          vx *= il;
          vz *= il;
          P[3] += (0 - P[3]) * s;
          P[4] += (2.1 - P[4]) * s;
          P[5] += (1.35 - P[5]) * s;
          P[6] += (vx * 0.9 - P[6]) * s;
          P[7] += (2.7 + rc * 0.15 - P[7]) * s;
          P[8] += (1.35 + vz * 0.9 - P[8]) * s;
          P[9] += (vx * (1.9 - rc * 0.3) - P[9]) * s;
          P[10] += (2.95 + rc * 0.25 - P[10]) * s;
          P[11] += (1.35 + vz * (1.9 - rc * 0.3) - P[11]) * s;
        }
        // the mouth in world space (rotation.y = yaw: local +z = forward)
        const cs = Math.cos(VAC.yaw),
          sn = Math.sin(VAC.yaw);
        TRUNK.mouth.set(
          VAC.pos.x + P[9] * cs + P[11] * sn,
          P[10],
          VAC.pos.z - P[9] * sn + P[11] * cs
        );
      }
      function trunkTick(dt, t) {
        if (!TRUNK.mesh) return;
        const S = TRUNK.S,
          spraying = ECO.unloading && GAME.phase === 'play';
        S[TS_TOOT] = Math.max(0, S[TS_TOOT] - dt * 1.4); // BOOST: the trunk swings up like a trumpeting elephant, then back down
        const up = spraying ? 1 : Math.sin(Math.min(1, S[TS_TOOT]) * Math.PI) * 0.75;
        S[TS_SPRAY] += (up - S[TS_SPRAY]) * damp(spraying || S[TS_TOOT] > 0 ? 7 : 4, dt);
        S[TS_SWAY] +=
          (Math.sin(t * 2.1) * 0.22 * Math.min(1, VAC.v / 2 + 0.3) - S[TS_SWAY]) * damp(5, dt);
        S[TS_REC] = Math.max(0, S[TS_REC] - dt * 6);
        S[TS_WIG] = Math.max(0, S[TS_WIG] - dt * 3);
        S[TS_GULP] = Math.max(0, S[TS_GULP] - dt * 2.2);
        if (spraying) {
          S[TS_SPURT] -= dt;
          if (S[TS_SPURT] <= 0) {
            S[TS_SPURT] = 0.16;
            trunkSpurt();
          }
        }
        const B = TRUNK.bul,
          UB = TRUNK.UB;
        for (let k = 0; k < TR_NB; k++) {
          const dir = B[k * 3 + 2];
          if (dir !== 0) {
            B[k * 3] += dir * dt * (dir < 0 ? 2.4 : 3.2);
            if (dir < 0 && B[k * 3] < 0) {
              B[k * 3 + 2] = 0;
              S[TS_GULP] = Math.min(1, S[TS_GULP] + 0.35);
              VAC.squash = Math.min(1, VAC.squash + 0.12);
            } // arrived: the tank puffs up
            else if (dir > 0 && B[k * 3] > 1) {
              B[k * 3 + 2] = 0;
              S[TS_REC] = 1;
            } // spurt left the tip: kick back
          }
          UB[k * 2] = B[k * 3 + 2] === 0 ? -9 : B[k * 3];
          UB[k * 2 + 1] = B[k * 3 + 1];
        }
        trunkPose(dt, t);
      }

      /* ---------- visible upgrades (owner 2026-10-23: "upgrade pad harus memperlihatkan ada fitur tambahan, kayak zombie miner,
   keliatan banget impact upgrade nya"). Zombie Miner re-tools the dozer on every tier (Mk1..Mk10: wider, deeper scoop);
   here every level visibly rebuilds the cart:
   - tank: the glass tank grows each level, a gold band joins every 5 levels (up to 4);
   - suction: the trunk gets thicker and longer with a wider mouth, and a floor ring shows the suction reach;
   - speed: bigger wheels, rear rockets (2 from level 3, 4 from level 10) that spit flames at speed.
   Every purchase plays a transform: the part springs up with an elastic overshoot, sparkles, the reach ring flashes.
   Draw calls: +3 (ring, bands and rockets are InstancedMeshes whose count follows the level). */
      const KIT = {
        pop: { tank: 0, suck: 0, speed: 0 },
        tankS: 1,
        wheelS: 1,
        ring: null,
        bands: null,
        rockets: null,
        flameT: 0,
      };
      const _coneAxisY = new THREE.Vector3(0, 1, 0), _coneAxisZ = new THREE.Vector3(0, 0, 1), _coneDir = new THREE.Vector3();
      const KIT_ROCKETS = [
        [-0.4, 0.5],
        [0.4, 0.5],
        [-0.85, 0.42],
        [0.85, 0.42],
      ]; // local x, y behind the tank
      function buildKit(root, scene) {
        const M = W.mats,
          col = (g, c) => {
            const cc = new THREE.Color(c),
              n = g.attributes.position.count,
              a = new Float32Array(n * 3);
            for (let k = 0; k < n; k++) {
              a[k * 3] = cc.r;
              a[k * 3 + 1] = cc.g;
              a[k * 3 + 2] = cc.b;
            }
            g.setAttribute('color', new THREE.BufferAttribute(a, 3));
            if (!g.attributes.uv)
              g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
            return g.index ? g.toNonIndexed() : g;
          };
        // suction reach ring on the floor (world space, follows the trunk mouth)
        const rg = new THREE.RingGeometry(0.9, 1.0, 56);
        rg.rotateX(-Math.PI / 2);
        KIT.ring = new THREE.Mesh(
          rg,
          new THREE.MeshBasicMaterial({
            color: 0x9fe8ff,
            transparent: true,
            opacity: 0.3,
            depthWrite: false,
            toneMapped: false,
          })
        );
        KIT.ring.position.y = 0.05;
        scene.add(KIT.ring);
        // gold bands around the glass tank
        const band = col(new THREE.TorusGeometry(0.54, 0.05, 8, 28).rotateX(Math.PI / 2), 0xffd23f);
        KIT.bands = new THREE.InstancedMesh(band, M.deco, 4);
        for (let k = 0; k < 4; k++)
          KIT.bands.setMatrixAt(k, new THREE.Matrix4().makeTranslation(0, 1.0 + k * 0.17, -1.0));
        // rear rockets: a candy-striped body + a dark nozzle
        const rb = new THREE.CylinderGeometry(0.16, 0.16, 0.7, 12);
        rb.rotateX(Math.PI / 2);
        const rn = new THREE.CylinderGeometry(0.2, 0.13, 0.22, 12);
        rn.rotateX(Math.PI / 2);
        rn.translate(0, 0, -0.45);
        const rt = new THREE.ConeGeometry(0.16, 0.3, 12);
        rt.rotateX(Math.PI / 2);
        rt.translate(0, 0, 0.5);
        KIT.rockets = new THREE.InstancedMesh(
          ADD.mergeGeometries([col(rb, 0xff5fa8), col(rn, 0x3a2a40), col(rt, 0xffffff)], false),
          M.deco,
          4
        );
        for (let k = 0; k < 4; k++)
          KIT.rockets.setMatrixAt(
            k,
            new THREE.Matrix4().makeTranslation(KIT_ROCKETS[k][0], KIT_ROCKETS[k][1], -2.0)
          );
        KIT.bands.frustumCulled = KIT.rockets.frustumCulled = false;
        root.add(KIT.bands, KIT.rockets); // count = 4 until kitApply (the warm-up uploads every instance)
      }
      function kitApply() {
        // the cart's look from the saved levels (boot, every purchase)
        const T = Math.min(S.lv.tank, 20),
          U = Math.min(S.lv.suck, 20),
          V = Math.min(S.lv.speed, 20);
        KIT.tankS = 1 + 0.03 * T;
        KIT.bands.count = Math.min(4, Math.floor(S.lv.tank / 5));
        TRUNK.U.uR.value = 0.22 + 0.009 * U;
        TRUNK.len = 2.5 + 0.035 * U;
        KIT.wheelS = 1 + 0.025 * V;
        KIT.rockets.count = S.lv.speed >= 10 ? 4 : S.lv.speed >= 3 ? 2 : 0;
      }
      function kitUpgrade(u) {
        // the transform moment: the part springs up, sparkles around it
        KIT.pop[u] = 1;
        kitApply();
        const cs = Math.cos(VAC.yaw),
          sn = Math.sin(VAC.yaw);
        const lz = u === 'tank' ? -1.0 : u === 'speed' ? -2.0 : 2.2,
          ly = u === 'tank' ? 1.5 : 0.7;
        burst(
          VAC.pos.x + lz * sn,
          ly,
          VAC.pos.z + lz * cs,
          22,
          u === 'tank'
            ? [0xffd23f, 0xffffff]
            : u === 'suck'
              ? [0x9fe8ff, 0xb06ae0]
              : [0xff9a3f, 0xffd23f],
          4,
          0.15,
          5
        );
      }
      const kitE = (u) => {
        const p = KIT.pop[u];
        return 1 + Math.sin(p * Math.PI * 3) * p * 0.35;
      }; // elastic overshoot
      function kitTick(dt, t) {
        if (!KIT.ring) return;
        for (const u in KIT.pop) KIT.pop[u] = Math.max(0, KIT.pop[u] - dt * 1.5);
        // wheels grow with speed (the axle rises so they stay on the floor)
        const ws = KIT.wheelS * kitE('speed');
        VAC.axF.scale.setScalar(ws);
        VAC.axR.scale.setScalar(ws);
        VAC.axF.position.y = VAC.axR.position.y = 0.3 * ws;
        const rs = kitE('speed');
        KIT.rockets.scale.set(rs, rs, rs);
        KIT.bands.scale.set(KIT.tankS * kitE('tank'), 1, KIT.tankS * kitE('tank'));
        // suction reach ring at the mouth (hidden while spraying at the grinder)
        const play = GAME.phase === 'play' && !ECO.unloading && !VAC.full;
        KIT.ring.visible = play;
        if (play) {
          const r = (VAC.power.magnet > 0 ? 9 : suckR()) * (1 + KIT.pop.suck * 0.35);
          KIT.ring.position.x = TRUNK.mouth.x;
          KIT.ring.position.z = TRUNK.mouth.z;
          KIT.ring.scale.set(r, 1, r);
          KIT.ring.material.opacity = 0.16 + 0.1 * Math.sin(t * 5) + KIT.pop.suck * 0.6;
        }
        const cone = VAC.suctionCone, vortex = VAC.suctionRings;
        if (cone && vortex) {
          cone.visible = vortex.visible = play;
          if (play) {
            const r = Math.min(5.4, suckR()) * (1 + KIT.pop.suck * 0.12), len = Math.min(3.6, 2.0 + r * 0.28);
            const fx = Math.sin(VAC.yaw), fz = Math.cos(VAC.yaw);
            _coneDir.set(-fx, 0, -fz);
            cone.position.set(TRUNK.mouth.x + fx * len * 0.5, TRUNK.mouth.y, TRUNK.mouth.z + fz * len * 0.5);
            cone.quaternion.setFromUnitVectors(_coneAxisY, _coneDir);
            cone.scale.set(r * 0.62, len, r * 0.62);
            const landCol = LANDS[VAC.land].col;
            cone.material.color.set(PRO.gold.on ? 0xffcc36 : landCol[0]);
            cone.material.opacity = (S.settings.reduceMotion ? 0.11 : 0.19) + 0.035 * Math.sin(t * 5);
            vortex.position.copy(TRUNK.mouth);
            vortex.quaternion.setFromUnitVectors(_coneAxisZ, _coneDir);
            const spin = t * (S.settings.reduceMotion ? 0.35 : 2.1);
            for (let i = 0; i < vortex.children.length; i++) {
              const ring = vortex.children[i], a = spin + i * (TAU / 3), rad = r * (0.22 + i * 0.18), dist = len * (0.17 + i * 0.23);
              ring.position.set(Math.cos(a) * rad * 0.25, Math.sin(a) * rad * 0.25, -dist);
              ring.scale.setScalar(rad);
              ring.material.color.set(PRO.gold.on ? 0xffd34f : landCol[i % 4]);
            }
          }
        }
        // rocket flames at speed
        if (KIT.rockets.count && GAME.phase === 'play' && VAC.v > maxV() * 0.55) {
          KIT.flameT -= dt;
          if (KIT.flameT <= 0) {
            KIT.flameT = 0.03;
            const k = Math.floor(R() * KIT.rockets.count),
              cs = Math.cos(VAC.yaw),
              sn = Math.sin(VAC.yaw),
              lx = KIT_ROCKETS[k][0],
              lz = -2.5;
            spawnP(
              VAC.pos.x + lx * cs + lz * sn,
              KIT_ROCKETS[k][1],
              VAC.pos.z - lx * sn + lz * cs,
              -sn * 4 + (R() - 0.5),
              0.4,
              -cs * 4 + (R() - 0.5),
              0.28,
              0.14,
              R() < 0.5 ? 0xff9a3f : 0xffd23f,
              -1
            );
          }
        }
      }

      /* ---------- fx: pooled particles (one InstancedMesh, count = live), coin pops, chimney puffs, pipe pellets ----------
   Hierarchy (quality-mandate): routine = suck pop + sparkle, important = unload fountain + coins, critical = upgrade
   burst, climax = new land (confetti + dance + fanfare). The screen never stands still: puffs, pellets, sugar motes. */
      const BOOST_COL = [0xff6fae, 0xffd23f, 0x6fc8ff];
      const FX = {
        mesh: null,
        n: 0,
        max: 700,
        renderLimit: 700,
        spawnLimit: 400,
        flyMesh: null,
        flyCursor: 0,
        fly: Array.from({ length: 24 }, () => ({ on: false, t: 0, x: 0, y: 0, z: 0, c: 0xffffff, phase: 0 })),
        pops: [],
        popI: 0,
        pellets: null,
        pel: [],
        busy: false,
        acc: 0,
        snowT: 0,
        trailT: 0,
        sp: null,
        spn: 0,
        spare: null,
        m: null,
        c: null,
        ok: false,
      };
      const _fm = new THREE.Matrix4(),
        _fc = new THREE.Color(),
        _flyE = new THREE.Euler(),
        _flyQ = new THREE.Quaternion(),
        _flyP = new THREE.Vector3(),
        _flyS = new THREE.Vector3();
      const SP_MAX = 400; // spawns queued between two worker steps
      function makeFx(scene) {
        const g = new THREE.IcosahedronGeometry(0.1, 0);
        const m = new THREE.MeshBasicMaterial({ toneMapped: false });
        FX.mesh = new THREE.InstancedMesh(g, m, FX.max);
        FX.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
        for (let i = 0; i < FX.max; i++) FX.mesh.setColorAt(i, _fc.set(0xffffff));
        FX.mesh.instanceColor.setUsage(THREE.DynamicDrawUsage);
        FX.mesh.count = 0;
        FX.mesh.frustumCulled = false;
        scene.add(FX.mesh);
        // the particle simulation runs in a worker (quality-mandate 0ad): spawn queue + matrix/colour buffers travel as
        // transferables and come back each step (ping-pong, no allocation); no worker = the same kernel on the main thread
        FX.sp = new Float32Array(SP_MAX * 12);
        FX.spare = new Float32Array(SP_MAX * 12);
        FX.m = new Float32Array(FX.max * 16);
        FX.c = new Float32Array(FX.max * 3);
        FX.ok = THREADS.ok;
        // pipe pellets: glowing candies riding the east pipe to the factory
        FX.pellets = new THREE.InstancedMesh(
          new THREE.SphereGeometry(0.22, 8, 6),
          new THREE.MeshBasicMaterial({ toneMapped: false }),
          48
        );
        FX.pellets.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
        for (let i = 0; i < 48; i++) {
          FX.pellets.setColorAt(i, _fc.set(0xffffff));
          FX.pel.push({ z: 0, on: false });
        }
        FX.pellets.count = 0;
        FX.pellets.frustumCulled = false;
        scene.add(FX.pellets);
        FX.flyMesh = new THREE.InstancedMesh(
          new THREE.DodecahedronGeometry(0.16, 0),
          new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.26, metalness: 0.02, emissive: 0x24102d, emissiveIntensity: 0.13 }),
          FX.fly.length
        );
        FX.flyMesh.frustumCulled = false;
        for (let i = 0; i < FX.fly.length; i++) {
          _fm.makeScale(0, 0, 0); FX.flyMesh.setMatrixAt(i, _fm);
          FX.flyMesh.setColorAt(i, _fc.set(0xffffff));
        }
        FX.flyMesh.count = FX.fly.length;
        FX.flyMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
        FX.flyMesh.instanceColor.setUsage(THREE.DynamicDrawUsage);
        scene.add(FX.flyMesh);
        for (let i = 0; i < 10; i++) {
          // DOM coin pops (pooled)
          const d = document.createElement('div');
          d.className = 'pop num';
          $('pops').appendChild(d);
          FX.pops.push({ el: d, t: 9, x: 0, y: 0, z: 0 });
        }
      }
      function spawnP(x, y, z, vx, vy, vz, life, size, col, grav) {
        if (FX.spn >= Math.min(SP_MAX, FX.spawnLimit)) return;
        const o = FX.spn * 12,
          q = FX.sp;
        _fc.set(col);
        q[o] = x;
        q[o + 1] = y;
        q[o + 2] = z;
        q[o + 3] = vx;
        q[o + 4] = vy;
        q[o + 5] = vz;
        q[o + 6] = life;
        q[o + 7] = size;
        q[o + 8] = grav;
        q[o + 9] = _fc.r;
        q[o + 10] = _fc.g;
        q[o + 11] = _fc.b;
        FX.spn++;
      }
      function spawnSuckCandy(x, y, z, color) {
        if (!FX.flyMesh) return;
        const i = FX.flyCursor++ % FX.fly.length, p = FX.fly[i];
        p.on = true; p.t = 0; p.x = x; p.y = Math.max(0.08, y); p.z = z; p.c = color; p.phase = R() * TAU;
        FX.flyMesh.setColorAt(i, _fc.set(color));
        FX.flyMesh.instanceColor.needsUpdate = true;
      }
      function suckFlyTick(dt) {
        const mesh = FX.flyMesh;
        if (!mesh) return;
        for (let i = 0; i < FX.fly.length; i++) {
          const p = FX.fly[i];
          if (p.on) {
            p.t += dt;
            if (p.t >= 0.24) p.on = false;
          }
          if (p.on) {
            const u = clamp(p.t / 0.24, 0, 1), e = 1 - Math.pow(1 - u, 2.2), swirl = Math.sin(u * Math.PI * 2 + p.phase) * 0.18 * (1 - u);
            _flyP.set(
              p.x + (VAC.nozzle.x - p.x) * e + swirl,
              p.y + (VAC.nozzle.y - p.y) * e + Math.sin(u * Math.PI) * 0.24,
              p.z + (VAC.nozzle.z - p.z) * e + Math.cos(u * Math.PI * 2 + p.phase) * 0.18 * (1 - u)
            );
            _flyE.set(u * TAU * 2 + p.phase, u * TAU * 3, u * TAU * 1.5, 'XYZ');
            _flyQ.setFromEuler(_flyE);
            const stretch = 1 + Math.sin(u * Math.PI) * 0.7;
            _flyS.set(0.14 * stretch * (1 - 0.55 * u), 0.13 / Math.sqrt(stretch), 0.14 * (1 - 0.55 * u));
            _fm.compose(_flyP, _flyQ, _flyS);
          } else _fm.makeScale(0, 0, 0);
          mesh.setMatrixAt(i, _fm);
        }
        mesh.instanceMatrix.needsUpdate = true;
      }
      function fxSend(dt) {
        // once per frame: the queued spawns + the free buffers go to the particle worker
        FX.acc += dt;
        if (FX.busy) return;
        const sp = FX.sp,
          n = FX.spn;
        FX.sp = FX.spare;
        FX.spare = null;
        FX.spn = 0;
        if (FX.ok) {
          FX.busy = true;
          const w = THREADS.workers[THREADS.workers.length > 1 ? 1 : 0];
          w.postMessage(
            { t: 'p', dt: FX.acc, sp, spn: n, m: FX.m, c: FX.c, ts: performance.now() },
            [sp.buffer, FX.m.buffer, FX.c.buffer]
          );
          FX.m = FX.c = null;
        } else fxResult({ n: CM_KERNEL.pStep(FX.acc, sp, n, FX.m, FX.c), m: FX.m, c: FX.c, sp });
        FX.acc = 0;
      }
      function fxResult(d) {
        // copy the visible prefix of pooled particles; the watchdog lowers this before sacrificing backbuffer sharpness
        FX.busy = false;
        FX.m = d.m;
        FX.c = d.c;
        FX.spare = d.sp;
        const n = Math.min(d.n, FX.renderLimit);
        FX.n = n;
        const im = FX.mesh.instanceMatrix,
          ic = FX.mesh.instanceColor;
        FX.mesh.count = n;
        if (n) {
          im.array.set(d.m.subarray(0, n * 16));
          im.clearUpdateRanges();
          im.addUpdateRange(0, n * 16);
          im.needsUpdate = true;
          ic.array.set(d.c.subarray(0, n * 3));
          ic.clearUpdateRanges();
          ic.addUpdateRange(0, n * 3);
          ic.needsUpdate = true;
        }
      }
      function burst(x, y, z, n, cols, spd, size, up) {
        for (let i = 0; i < n; i++) {
          const a = R() * TAU,
            s = spd * (0.4 + R() * 0.6);
          spawnP(
            x,
            y,
            z,
            Math.cos(a) * s,
            (up || 4) * (0.5 + R()),
            Math.sin(a) * s,
            0.6 + R() * 0.6,
            size * (0.6 + R() * 0.7),
            cols[i % cols.length],
            9
          );
        }
      }
      function fxTick(dt, t) {
        // Pooled nozzle candies, soft sprinkle snowfall, a combo/golden trail, and chimney cotton-candy puffs.
        suckFlyTick(dt);
        FX.snowT -= dt;
        if (GAME.phase === 'play' && FX.snowT <= 0) {
          FX.snowT = S.settings.reduceMotion ? 0.34 : 0.16;
          const c = LANDS[VAC.land].col[Math.floor(R() * 4)];
          spawnP(VAC.pos.x + (R() - 0.5) * 24, 7 + R() * 3, VAC.pos.z - 8 - R() * 20,
            (R() - 0.5) * 0.25, -0.35, 0.35, 4.1, 0.075, R() < 0.22 ? 0xffffff : c, 0);
        }
        const streak = PRO.combo.n;
        if (GAME.phase === 'play' && (streak >= 3 || PRO.gold.on)) {
          FX.trailT -= dt;
          if (FX.trailT <= 0) {
            FX.trailT = S.settings.reduceMotion ? 0.18 : Math.max(0.06, 0.17 - Math.min(50, streak) * 0.0018);
            const count = S.settings.reduceMotion ? 1 : 1 + Math.floor(Math.min(50, streak) / 16);
            const rainbow = [0xff5fa8, 0xff983b, 0xffd23f, 0x65d993, 0x55baff, 0xb06ae0];
            for (let i = 0; i < count; i++) {
              const a = i * 2.4 + t * 3, col = PRO.gold.on ? GOLD_FX[i % GOLD_FX.length] : rainbow[(Math.floor(t * 12) + i) % rainbow.length];
              spawnP(VAC.pos.x - Math.sin(VAC.yaw) * 1.7 + Math.cos(a) * 0.22, 0.55 + (i % 2) * 0.12,
                VAC.pos.z - Math.cos(VAC.yaw) * 1.7 + Math.sin(a) * 0.22, 0, 0.15, 0, 0.7, 0.095, col, -0.08);
            }
          }
        }
        if (R() < dt * (ECO.unloading ? 9 : 3))
          spawnP(
            W.smoke.x + (R() - 0.5) * 0.6,
            W.smoke.y,
            W.smoke.z,
            (R() - 0.5) * 0.4,
            1.4,
            0.3,
            2.4,
            0.45,
            ECO.unloading ? 0xffd7f4 : 0xfff6ff,
            -0.2
          );
        if (R() < dt * 4)
          spawnP(
            VAC.pos.x + (R() - 0.5) * 12,
            0.3 + R() * 2,
            VAC.pos.z - 2 - R() * 10,
            0,
            0.4,
            0,
            2.2,
            0.08,
            0xfff6c0,
            -0.05
          );
        if (GAME.phase === 'play' && !VAC.full && R() < dt * 26) {
          const a = R() * TAU,
            r = suckR();
          const x = VAC.nozzle.x + Math.cos(a) * r,
            z = VAC.nozzle.z + Math.sin(a) * r;
          spawnP(
            x,
            0.2,
            z,
            (VAC.nozzle.x - x) * 2.6,
            0.6,
            (VAC.nozzle.z - z) * 2.6,
            0.36,
            0.06,
            0xffffff,
            0
          );
        }
        if (VAC.boostT > 0 && R() < 0.8)
          spawnP(
            VAC.pos.x - Math.sin(VAC.yaw) * 1.3,
            0.4,
            VAC.pos.z - Math.cos(VAC.yaw) * 1.3,
            R() - 0.5,
            1,
            R() - 0.5,
            0.5,
            0.18,
            BOOST_COL[Math.floor(R() * 3)],
            2
          );
        fxSend(dt);
        // pellets ride the pipe south (x PIPE_X, y 2.4) and vanish into the factory
        let c = 0;
        for (let pi = 0, p = FX.pel[0]; pi < FX.pel.length; p = FX.pel[++pi]) {
          if (!p.on) continue;
          p.z += dt * 16;
          if (p.z > 9) {
            p.on = false;
            continue;
          }
          _fm.makeScale(1, 1, 1);
          _fm.setPosition(PIPE_X, 2.4, p.z);
          FX.pellets.setMatrixAt(c, _fm);
          FX.pellets.setColorAt(c, _fc.set(p.col));
          c++;
        }
        if (c || FX.pellets.count) {
          FX.pellets.count = c;
          const im = FX.pellets.instanceMatrix;
          im.clearUpdateRanges();
          im.addUpdateRange(0, Math.max(1, c) * 16);
          im.needsUpdate = true;
          const ic = FX.pellets.instanceColor;
          ic.clearUpdateRanges();
          ic.addUpdateRange(0, Math.max(1, c) * 3);
          ic.needsUpdate = true;
        }
        // DOM coin pops follow their world point and float up
        for (let qi = 0, p = FX.pops[0]; qi < FX.pops.length; p = FX.pops[++qi]) {
          if (p.t > 1.1) continue;
          p.t += dt;
          _hv.set(p.x, p.y + p.t * 1.6, p.z).project(CAM.cam);
          setTf(
            p.el,
            'translate(' +
              Math.round((_hv.x * 0.5 + 0.5) * 405) +
              'px,' +
              Math.round((-_hv.y * 0.5 + 0.5) * 720) +
              'px) translate(-50%,-50%) scale(' +
              (p.t < 0.15 ? Math.round((p.t / 0.15) * 10) / 10 : 1) +
              ')'
          );
          setNum(
            p.el,
            'opacity',
            p.t > 0.8 ? Math.round(Math.max(0, (1.1 - p.t) / 0.3) * 10) / 10 : 1
          );
        }
      }
      function pellet(col) {
        for (const p of FX.pel)
          if (!p.on) {
            p.on = true;
            p.z = W.funnels[VAC.land].pos.z;
            p.col = col;
            return;
          }
      }
      function coinPop(x, y, z, txt, big) {
        const p = FX.pops[FX.popI++ % FX.pops.length];
        p.t = 0;
        p.x = x;
        p.y = y;
        p.z = z;
        setTx(p.el, txt);
        setCls(p.el, 'gold', !!big); // not 'big': that class is the panel button (white, full width)
      }
      const _hv = new THREE.Vector3();
      /* ---------- audio: buffers from the worker PCM; music = one pre-rendered loop (no nodes per beat) ---------- */
      const AU = {
        ctx: null,
        buf: {},
        pcm: {},
        mGain: null,
        sGain: null,
        lay: [],
        layT: [1, 0, 0],
        paused: false,
        combo: 0,
        comboT: 0,
        humOsc: null,
        humGain: null,
        humFreq: 70,
        humLevel: 0,
      };
      async function audioPrepare() {
        const names = [
          'pop',
          'coin',
          'buy',
          'gate',
          'boost',
          'power',
          'full',
          'whoosh',
          'rain',
          'step',
          'ding',
          'chest',
        ];
        const sr = 22050;
        const res = await Promise.all(
          names
            .map((n) => job({ t: 'sfx', name: n, sr }))
            .concat([0, 1, 2].map((l) => job({ t: 'music', sr, layer: l })))
        );
        names.forEach((n, i) => {
          AU.pcm[n] = res[i];
        });
        AU.music = [res[names.length], res[names.length + 1], res[names.length + 2]];
        AU.sr = sr;
        if (AU.ctx) unlockAudio();
      }
      function unlockAudio() {
        try {
          if (!AU.ctx) {
            AU.ctx = new (window.AudioContext || window.webkitAudioContext)();
            AU.mGain = AU.ctx.createGain();
            AU.sGain = AU.ctx.createGain();
            AU.mGain.connect(AU.ctx.destination);
            AU.sGain.connect(AU.ctx.destination);
            const humFilter = AU.ctx.createBiquadFilter();
            AU.humOsc = AU.ctx.createOscillator();
            AU.humGain = AU.ctx.createGain();
            humFilter.type = 'lowpass'; humFilter.frequency.value = 420;
            AU.humOsc.type = 'triangle'; AU.humOsc.frequency.value = AU.humFreq;
            AU.humGain.gain.value = 0;
            AU.humOsc.connect(humFilter); humFilter.connect(AU.humGain); AU.humGain.connect(AU.sGain);
            AU.humOsc.start();
          }
          // Audio may finish preparing after the first visual frame; attach its buffers when the user has activated audio.
          for (const n in AU.pcm) if (!AU.buf[n]) {
            const p = AU.pcm[n], b = AU.ctx.createBuffer(1, p.length, AU.sr);
            b.copyToChannel(p, 0); AU.buf[n] = b;
          }
          if (AU.music && AU.music.length === 3 && AU.lay.length === 0) {
            const t0 = AU.ctx.currentTime + 0.05;
            for (let l = 0; l < 3; l++) {
              const b = AU.ctx.createBuffer(1, AU.music[l].length, AU.sr);
              b.copyToChannel(AU.music[l], 0);
              const source = AU.ctx.createBufferSource(), g = AU.ctx.createGain();
              source.buffer = b; source.loop = true; g.gain.value = l === 0 ? 1 : 0;
              source.connect(g); g.connect(AU.mGain); source.start(t0); AU.lay.push(g);
            }
          }
          audioVol();
          if (AU.ctx.state !== 'running' && !AU.paused) AU.ctx.resume();
        } catch (e) { log('audio failed: ' + e.message); }
      }
      function musicTick(dt) {
        // adaptive mix: rhythm while hoovering / the tank is filling, festive on boost, rain, power-ups, new land
        if (!AU.ctx || !AU.lay.length) return;
        const play = GAME.phase === 'play' || GAME.phase === 'cine';
        const suction = play && !ECO.unloading && !VAC.full
          ? clamp(0.12 + VAC.tank / Math.max(1, cap()) * 0.55 + VAC.v * 0.025, 0, 0.85)
          : 0;
        if (AU.humGain && Math.abs(suction - AU.humLevel) > 0.025) {
          AU.humLevel = suction;
          AU.humGain.gain.setTargetAtTime(suction * 0.16, AU.ctx.currentTime, 0.09);
        }
        const humFreq = 62 + suction * 105;
        if (AU.humOsc && Math.abs(humFreq - AU.humFreq) > 4) {
          AU.humFreq = humFreq;
          AU.humOsc.frequency.setTargetAtTime(humFreq, AU.ctx.currentTime, 0.09);
        }
        const want1 = play && (VAC.v > 1.5 || VAC.tank > cap() * 0.4) ? 1 : 0;
        const want2 =
          play &&
          (VAC.boostT > 0 ||
            VAC.power.mega > 0 ||
            VAC.power.turbo > 0 ||
            VAC.power.magnet > 0 ||
            CANDY.nRain > 0 ||
            GAME.phase === 'cine' ||
            celeT > 0)
            ? 1
            : 0;
        AU.comboT -= dt;
        if (AU.comboT <= 0) AU.combo = 0;
        for (let l = 1; l < 3; l++) {
          const w = l === 1 ? want1 : want2;
          if (AU.layT[l] !== w) {
            AU.layT[l] = w;
            AU.lay[l].gain.setTargetAtTime(
              w * (l === 1 ? 0.9 : 0.8),
              AU.ctx.currentTime,
              w ? 0.25 : 0.8
            );
          }
        }
      }
      function audioVol() {
        if (!AU.ctx) return;
        AU.mGain.gain.value = S.settings.music * 0.55;
        AU.sGain.gain.value = S.settings.sfx;
      }
      function audioPause(p) {
        AU.paused = p;
        if (AU.ctx) {
          if (p) AU.ctx.suspend();
          else AU.ctx.resume();
        }
      }
      const COMBO = [1, 1.122, 1.26, 1.498, 1.682, 2, 2.245, 2.52, 2.997]; // pentatonic steps: a suction streak climbs the scale
      function popSfx() {
        sfx('pop', 0.35, COMBO[Math.min(COMBO.length - 1, AU.combo)] * (0.97 + R() * 0.06));
        AU.combo++;
        AU.comboT = 0.45;
      }
      function buzz(ms) {
        haptic({ intensity: Math.min(1, 0.35 + ms / 80), sharpness: 0.6, duration: ms > 35 ? ms : 0 });
      } // platform haptics (lib.haptics), no-op where unsupported
      function sfx(name, vol, rate) {
        if (!AU.ctx || !AU.buf[name] || AU.ctx.state !== 'running') return;
        const s = AU.ctx.createBufferSource(),
          g = AU.ctx.createGain();
        s.buffer = AU.buf[name];
        s.playbackRate.value = rate || 1;
        g.gain.value = vol === undefined ? 0.7 : vol;
        s.connect(g);
        g.connect(AU.sGain);
        s.start();
      }

      /* ---------- input: one floating stick, BOOST button, keys ----------
   Gestures must reach Astrocade's tracker: no preventDefault on pointerdown/up, no stopPropagation on touch/mouse
   (quality-mandate 0n); scrolling is off through CSS touch-action:none.
   Phone report 2026-10-23 (Android Astrocade app), gate tools/qa/stick.cjs:
   - the stick rests visibly at its home spot (where the move hint drags), so kids see where the thumb goes;
   - a touch anywhere below the top HUD row grabs it (the cart sits at mid screen, kids touch it);
   - a new touch always takes the stick over: a WebView that loses a pointerup can never lock it;
   - pointer capture + lostpointercapture, base clamped on screen, knob written once per frame. */
      const IN = {
        mx: 0,
        mz: 0,
        id: null,
        ox: 0,
        oy: 0,
        dx: 0,
        dy: 0,
        dirty: true,
        keys: {},
        kx: 0,
        kz: 0,
      };
      const STICK_R = 56; // stage units (= 100 CSS px in the 720 x 1280 frame)
      const STICK_TOP = 720 * 0.16; // the top HUD row (coins, tank, land strip) stays out of the stick zone
      const STICK_HOME = [150, 620]; // resting spot = centre of the move hint
      const STICK_DEAD = 0.1; // dead zone, rescaled so the first push past it already moves
      function stagePt(e) {
        const k = window.__stageK || 1,
          r = $('stage').getBoundingClientRect();
        return [(e.clientX - r.left) / k, (e.clientY - r.top) / k];
      }
      function stickRelease() {
        IN.id = null;
        IN.mx = IN.mz = 0;
        IN.dx = IN.dy = 0;
        IN.ox = STICK_HOME[0];
        IN.oy = STICK_HOME[1];
        IN.dirty = true;
      }
      function stickAxes() {
        const d = Math.hypot(IN.dx, IN.dy) / STICK_R;
        if (d < STICK_DEAD) {
          IN.mx = IN.mz = 0;
          return;
        }
        const m = Math.min(1, (d - STICK_DEAD) / (1 - STICK_DEAD)) / d;
        IN.mx = (IN.dx / STICK_R) * m;
        IN.mz = (-IN.dy / STICK_R) * m; // mz > 0 = up on screen
      }
      function inputFrame() {
        // one DOM write per frame, only when the stick changed
        if (!IN.dirty) return;
        IN.dirty = false;
        $('stick').style.transform =
          'translate(' + IN.ox.toFixed(1) + 'px,' + IN.oy.toFixed(1) + 'px)';
        $('knob').style.transform =
          'translate(' + IN.dx.toFixed(1) + 'px,' + IN.dy.toFixed(1) + 'px)';
        setCls($('stick'), 'on', IN.id !== null);
      }
      function inputInit() {
        const st = $('stage');
        stickRelease();
        st.addEventListener('pointerdown', (e) => {
          onFirstGesture();
          if (e.target.closest && e.target.closest('.hit')) return; // buttons answer their own taps
          if (GAME.phase === 'title') {
            startPlay();
            return;
          }
          if (GAME.phase !== 'play' || PANEL.open) return;
          const [x, y] = stagePt(e);
          if (y < STICK_TOP) return;
          if (IN.id !== null) {
            try {
              st.releasePointerCapture(IN.id);
            } catch (_) {}
          } // takeover: a lost pointerup never locks the stick
          IN.id = e.pointerId;
          try {
            st.setPointerCapture(e.pointerId);
          } catch (_) {}
          IN.ox = clamp(x, STICK_R, 405 - STICK_R);
          IN.oy = clamp(y, STICK_TOP, 720 - STICK_R); // whole base on screen
          IN.dx = x - IN.ox;
          IN.dy = y - IN.oy;
          stickAxes();
          IN.dirty = true;
          FT('action', 'stick');
        });
        st.addEventListener('pointermove', (e) => {
          if (e.pointerId !== IN.id) return;
          const [x, y] = stagePt(e);
          let dx = x - IN.ox,
            dy = y - IN.oy;
          const d = Math.hypot(dx, dy);
          if (d > STICK_R) {
            // the base follows a finger that runs away (never stuck at the rim)
            IN.ox += (dx / d) * (d - STICK_R);
            IN.oy += (dy / d) * (d - STICK_R);
            dx = x - IN.ox;
            dy = y - IN.oy;
          }
          IN.dx = dx;
          IN.dy = dy;
          stickAxes();
          IN.dirty = true;
        });
        const end = (e) => {
          if (e.pointerId === IN.id) stickRelease();
        };
        st.addEventListener('pointerup', end);
        st.addEventListener('pointercancel', end);
        st.addEventListener('lostpointercapture', end);
        addEventListener('keydown', (e) => {
          onFirstGesture();
          IN.keys[e.code] = true;
          keyAxes();
          if (GAME.phase === 'title' && (e.code === 'Space' || e.code === 'Enter')) startPlay();
          else if (e.code === 'Space' || e.code === 'ShiftLeft') boostPress();
          else if (e.code === 'Escape') {
            if (PANEL.open) closePanels();
            else if (GAME.phase === 'play') openPanel('pnPause');
          }
        });
        addEventListener('keyup', (e) => {
          IN.keys[e.code] = false;
          keyAxes();
        });
        $('bBoost').addEventListener('pointerdown', () => {
          boostPress();
        });
        addEventListener('blur', () => {
          IN.keys = {};
          IN.kx = IN.kz = 0;
          stickRelease();
        });
      }
      function keyAxes() {
        const K = IN.keys;
        IN.kx = (K.KeyD || K.ArrowRight ? 1 : 0) - (K.KeyA || K.ArrowLeft ? 1 : 0);
        IN.kz = (K.KeyW || K.ArrowUp ? 1 : 0) - (K.KeyS || K.ArrowDown ? 1 : 0);
        if (IN.id === null) {
          const d = Math.hypot(IN.kx, IN.kz) || 1;
          IN.mx = IN.kx / d;
          IN.mz = IN.kz / d;
        }
      }

      /* ---------- economy (GDD 5, numbers from tools/econ.py): unload, upgrade pads, gates, power-ups, candy rain, guide ----------
   Small reward <= 10 s (every candy pops, every unload pays), big reward <= 60 s (an upgrade, a candy rain or a power-up
   lands at least once a minute: the director below forces one when the player has had none for 45 s). */
      const PUFF = [0xffffff, 0xf4e8f0];
      const ECO = {
        unloading: false,
        chestT: 50,
        chest: null,
        unloadAcc: 0,
        cascadeT: 0,
        popAcc: 0,
        popT: 0,
        padCd: 0,
        lastBig: 0,
        rainT: 30,
        puT: 12,
        pu: null,
        puMesh: {},
        arrow: null,
        edge: null,
        guideT: 0,
        moved: 0,
        sinceBuy: 0,
      };
      const UP_BASE = { tank: 30, suck: 45, speed: 40 },
        UP_GROW = 1.62;
      // physical piles (2026-10-23) hold 3.75x the pieces and the tank holds TANK_K x as many, so every price scales by ECO_K
      // (tuned with tools/qa/kid.cjs: same reward gaps and the same ~55 min to the ending)
      const TANK_K = 3,
        ECO_K = 1.9,
        PMUL = () => CFG.economy.priceMul * ECO_K;
      const price = (u) => Math.ceil(UP_BASE[u] * Math.pow(UP_GROW, S.lv[u]) * PMUL());
      const gatePrice = (i) => Math.ceil(LANDS[i].gate * PMUL());
      function buildEco(scene) {
        // guide arrow: a big bouncing candy-striped arrow above the target (glow, readable on every land)
        const shaft = new THREE.CylinderGeometry(0.22, 0.22, 0.9, 12);
        shaft.translate(0, 0.95, 0);
        const head = new THREE.ConeGeometry(0.55, 0.75, 16);
        head.rotateX(Math.PI);
        head.translate(0, 0.2, 0);
        const g = ADD.mergeGeometries([shaft.toNonIndexed(), head.toNonIndexed()], false);
        ECO.arrow = new THREE.Mesh(
          g,
          new THREE.MeshBasicMaterial({ color: 0x5fffb0, toneMapped: false })
        );
        ECO.arrow.visible = false;
        scene.add(ECO.arrow);
        // power-up bubbles: the shape inside says what it does (pink swirl = mega suck, yellow bolt = turbo, blue horseshoe = magnet)
        const bubble = new THREE.Mesh(
          new THREE.SphereGeometry(0.85, 20, 14),
          new THREE.MeshStandardMaterial({
            color: 0xffffff,
            transparent: true,
            opacity: 0.35,
            roughness: 0.05,
            depthWrite: false,
          })
        );
        const pu = new THREE.Group();
        pu.add(bubble);
        const mk = (geo, col) => {
          const m = new THREE.Mesh(
            geo,
            new THREE.MeshBasicMaterial({ color: col, toneMapped: false })
          );
          m.visible = false;
          pu.add(m);
          return m;
        };
        ECO.puMesh.mega = mk(new THREE.TorusGeometry(0.38, 0.13, 10, 28), 0xff5fa8);
        const bolt = new THREE.ConeGeometry(0.28, 0.9, 4);
        bolt.rotateZ(0.5);
        ECO.puMesh.turbo = mk(bolt, 0xffd23f);
        ECO.puMesh.magnet = mk(new THREE.TorusGeometry(0.36, 0.14, 10, 24, Math.PI), 0x4fa8ff);
        pu.visible = false;
        scene.add(pu);
        ECO.pu = { g: pu, kind: null, t: 0, x: 0, z: 0, land: 0 };
        // treasure chest (every ~85 s in the cart's land): drive into it, the lid flips open and coins rain out
        const ch = new THREE.Group(),
          gold = new THREE.MeshStandardMaterial({
            map: W.tex[6].map,
            color: 0xffc81f,
            roughness: 0.3,
            metalness: 0.6,
          });
        const body = new THREE.Mesh(
          G.rbox,
          new THREE.MeshStandardMaterial({ map: W.tex[6].map, color: 0xff5fa8, roughness: 0.4 })
        );
        body.scale.set(1.4, 0.8, 1.0);
        body.position.y = 0.4;
        const band = new THREE.Mesh(G.rbox, gold);
        band.scale.set(1.46, 0.18, 1.06);
        band.position.y = 0.55;
        const lidP = new THREE.Group();
        lidP.position.set(0, 0.8, -0.5);
        const lid = new THREE.Mesh(G.rbox, gold);
        lid.scale.set(1.44, 0.34, 1.04);
        lid.position.set(0, 0.12, 0.5);
        lidP.add(lid);
        ch.add(body, band, lidP);
        ch.visible = false;
        scene.add(ch);
        ECO.chest = { g: ch, lid: lidP, on: false, open: 0, x: 0, z: 0, land: 0, t: 0, daily: 0 };
      }
      function onCoins(v, x, y, z) {
        S.coins += v;
        S.life += v;
        proMission('coins', v);
        ECO.popAcc += v;
        if (ECO.popT <= 0) {
          coinPop(x, y, z, '+' + fmt(ECO.popAcc));
          sfx('coin', 0.45, 0.95 + R() * 0.2);
          ECO.popAcc = 0;
          ECO.popT = 0.22;
        }
      }
      function ecoTick(dt, t) {
        if (GAME.phase !== 'play') return;
        ECO.popT -= dt;
        ECO.padCd = Math.max(0, ECO.padCd - dt);
        ECO.sinceBuy += dt;
        const land = VAC.land,
          f = W.funnels[land];
        // ---- tank + suction (the worker answers next frame) ----
        const space = cap() - VAC.tank;
        VAC.full = space <= 0;
        if (VAC.full && !VAC.wasFull) {
          // full tank, told without words: a puff at the nozzle, the lid bounces, Kubo points the way
          sfx('full', 0.6);
          gesture(VAC.C, 'Wave', 'oh');
          burst(VAC.nozzle.x, 0.5, VAC.nozzle.z, 10, PUFF, 1.5, 0.2, 2);
          FT('event', 'tankFull');
        }
        VAC.wasFull = VAC.full;
        const r = VAC.power.magnet > 0 ? 9 : suckR();
        candySimTick(dt, land, Math.max(0, space), r, true);
        // ---- unload at this land's funnel: candy streams into the bowl, coins per piece ----
        const fd = Math.hypot(VAC.pos.x - f.pos.x, VAC.pos.z - f.pos.z);
        RING.pulse = 0.55 + 0.35 * Math.sin(t * 5);
        const wasUnloading = ECO.unloading;
        ECO.unloading = fd < 3.0 && VAC.tank > 0;
        if (ECO.unloading) {
          if (!wasUnloading) { sfx('whoosh', 0.55, 0.85); ECO.cascadeT = 0; }
          ECO.cascadeT -= dt;
          if (ECO.cascadeT <= 0) { sfx('coin', 0.18, 0.85 + Math.min(0.5, VAC.tank / 160)); ECO.cascadeT = 0.13; }
          ECO.unloadAcc += dt * (18 + VAC.tank * 1.6);
          if (R() < dt * 4)
            spawnP(
              GR_X - 1.3 + (R() - 0.5) * 0.3,
              4.2,
              f.pos.z - 1.1,
              (R() - 0.5) * 0.4,
              1.5,
              0.2,
              1.2,
              0.2,
              0xffffff,
              -0.2
            ); // grinder chimney puffs
          const per = VAC.tankV / VAC.tank;
          while (ECO.unloadAcc >= 1 && VAC.tank > 0) {
            ECO.unloadAcc -= 1;
            VAC.tank--;
            VAC.tankV -= per;
            onCoins(per, f.pos.x, 2.4, f.pos.z);
            const c = LANDS[land].col[Math.floor(R() * 4)];
            const m = TRUNK.mouth,
              T = 0.42 + R() * 0.12,
              hx = f.pos.x + (R() - 0.5) * 1.2,
              hz = f.pos.z + (R() - 0.5) * 1.2; // ballistic arc into the hopper
            spawnP(
              m.x,
              m.y,
              m.z,
              (hx - m.x) / T,
              (2.2 - m.y) / T + 6 * T,
              (hz - m.z) / T,
              T + 0.05,
              0.2,
              c,
              12
            );
            if (R() < 0.25) pellet(c);
          }
          if (VAC.tank <= 0) {
            // one unload done: the important reward
            VAC.tank = 0;
            VAC.tankV = 0;
            S.unloads++;
            sfx('rain', 0.72, 1.15);
            sfx('ding', 0.55, 1.35);
            proMission('unload', 1);
            burst(f.pos.x, 2.4, f.pos.z, 18, LANDS[land].col, 3, 0.16, 5);
            gesture(VAC.C, 'ThumbsUp', 'happy');
            FT('reward', 'unload');
            if (S.tut === 2) S.tut = 3;
            saveSoon();
            submitSoon();
          }
        } else ECO.unloadAcc = 0;
        // ---- upgrade pads (this land's three) ----
        let near = null,
          nd = 1.6; // the nearest pad within 1.6 m is the one the cart stands on (no speed limit: kids hold the stick)
        for (let pi = 0, p = W.pads[0]; pi < W.pads.length; p = W.pads[++pi])
          if (p.i === land) {
            const d = Math.hypot(VAC.pos.x - p.pos.x, VAC.pos.z - p.pos.z);
            if (d < nd) {
              nd = d;
              near = p;
            }
          }
        for (let pj = 0, p = W.pads[0]; pj < W.pads.length; p = W.pads[++pj]) {
          const here = p.i === land;
          if (!here) continue;
          const pr = price(p.up),
            can = S.coins >= pr;
          const on = p === near;
          p.fill = on && can ? Math.min(1, p.fill + dt / 0.45) : Math.max(0, p.fill - dt * 1.5);
          p.can = can;
          p.rs = 1.2 * (1 + (can ? 0.06 * Math.sin(t * 6) : 0) + p.fill * 0.2);
          if (on && !can && !p.nope) {
            p.nope = true;
            sfx('step', 0.4, 0.6);
          }
          if (!on) p.nope = false;
          if (p.fill >= 1 && ECO.padCd <= 0) {
            S.coins -= pr;
            S.lv[p.up]++;
            p.fill = 0.35;
            ECO.padCd = 0.55;
            ECO.sinceBuy = 0;
            sfx('buy', 0.75, 1 + S.lv[p.up] * 0.015);
            burst(p.pos.x, 0.6, p.pos.z, 26, [0xffd23f, 0xff6fae, 0x6fc8ff, 0xffffff], 4, 0.16, 6);
            gesture(VAC.C, 'Yes', 'laugh');
            CAM.shake = Math.min(1, CAM.shake + 0.25);
            buzz(30);
            cele(p.up);
            kitUpgrade(p.up);
            proMission('upgrade', 1);
            big('upgrade');
            if (S.tut === 3) S.tut = 4;
            saveSoon(true);
          }
        }
        // ---- gate pad: enough coins + stand in front = the gate melts, a new land ----
        const g = W.gates[S.gates];
        if (g && g.i === land) {
          const gp = gatePrice(g.i),
            d = Math.hypot(VAC.pos.x - g.pad.x, VAC.pos.z - g.pad.z);
          g.prog = Math.min(1, S.coins / gp); // the jelly glows brighter as the coins get close (worldTick)
          if (d < 2.4 && S.coins >= gp) {
            S.coins -= gp;
            S.gates++;
            sfx('gate', 0.9);
            sfx('chest', 0.55, 1.2);
            setTimeout(() => sfx('ding', 0.7, 1.5), 110);
            CAM.shake = 1;
            buzz(60);
            for (let k = 0; k < 4; k++)
              burst(
                g.pad.x + (k - 1.5) * 1.6,
                2.5,
                g.z,
                22,
                LANDS[g.i + 1].col.concat([0xffffff]),
                5,
                0.2,
                8
              );
            gesture(VAC.C, 'Dance', 'laugh');
            celeLand(g.i + 1);
            big('gate');
            saveSoon(true);
            submitScore();
          }
        }
        endingPadTick(land);
        puTick(dt, t, land);
        rainTick(dt, land);
        chestTick(dt, t, land);
        // ---- director: no big reward for 45 s -> bring the next power-up right now ----
        if (GAME.t - ECO.lastBig > 45 && !P.kind && ECO.puT > 0.5) ECO.puT = 0.5;
        guideTick(dt, t);
      }
      function big(kind) {
        ECO.lastBig = GAME.t;
        FT('reward', kind);
      }

      /* ---------- bonuses (split from 70_eco): power-up bubbles, candy rain, the treasure chest ----------
   Each is a big reward the director can count on (eco: no big reward for 45 s -> the next bubble comes now). */
      function puTick(dt, t, land) {
        // power-ups: one bubble at a time in the cart's land
        const P = ECO.pu;
        ECO.puT -= dt;
        if (!P.kind && ECO.puT <= 0) {
          const F = FIELD(land);
          P.kind = ['mega', 'turbo', 'magnet'][Math.floor(R() * 3)];
          P.t = 0;
          P.land = land;
          P.x = lerp(F.x0 + 2, F.x1 - 2, R());
          P.z = lerp(F.z0 + 1, F.z1, R());
          for (const k in ECO.puMesh) ECO.puMesh[k].visible = k === P.kind;
          P.g.visible = true;
        }
        if (P.kind) {
          P.t += dt;
          const s = Math.min(1, P.t * 3) * (P.t > 22 ? Math.max(0, 1 - (P.t - 22)) : 1);
          P.g.position.set(P.x, 1.2 + Math.sin(t * 2.5) * 0.25, P.z);
          P.g.scale.setScalar(s + 0.001);
          ECO.puMesh[P.kind].rotation.y = t * 3;
          if (Math.hypot(VAC.pos.x - P.x, VAC.pos.z - P.z) < 1.9 && s > 0.5) {
            VAC.power[P.kind] = CFG.powerups.duration;
            sfx('power', 0.8);
            burst(P.x, 1.2, P.z, 24, [0xffffff, 0xff6fae, 0xffd23f], 4, 0.14, 4);
            toast(P.kind);
            gesture(VAC.C, 'Yes', 'laugh');
            big('power');
            P.kind = null;
            P.g.visible = false;
            ECO.puT = CFG.powerups.every;
          } else if (P.t > 23 || P.land !== land) {
            P.kind = null;
            P.g.visible = false;
            ECO.puT = 6;
          }
        }
      }
      function rainTick(dt, land) {
        // candy rain: a land never runs dry (low = soon; a gift every ~70 s anyway)
        ECO.rainT -= dt;
        const fr = landFrac(land);
        if (fr < 0.5 && ECO.rainT > 3) ECO.rainT = 3;
        if (ECO.rainT <= 0) {
          const n = fr < 0.9 ? candyRain(land, fr < 0.5 ? 0.45 : 0.25) : 0;
          if (n) {
            toast('candyRain');
            sfx('rain', 0.7);
            big('rain');
          }
          ECO.rainT = 70;
        }
      }
      function chestTick(dt, t, land) {
        const C = ECO.chest;
        ECO.chestT -= dt;
        if (!C.on && ECO.chestT <= 0) {
          const F = FIELD(land);
          C.on = true;
          C.open = 0;
          C.t = 0;
          C.land = land;
          C.x = lerp(F.x0 + 2, F.x1 - 2, R());
          C.z = lerp(F.z0 + 1, F.z1, R());
          C.g.position.set(C.x, 0, C.z);
          C.g.visible = true;
          C.lid.rotation.x = 0;
        }
        if (!C.on) return;
        C.t += dt;
        const pop = Math.min(1, C.t * 3);
        C.g.scale.setScalar(pop * (1 + Math.sin(t * 5) * 0.04) + 0.001);
        C.g.rotation.y = Math.sin(t * 1.5) * 0.3;
        if (C.open === 0 && C.land === land && Math.hypot(VAC.pos.x - C.x, VAC.pos.z - C.z) < 2.0) {
          // opened: about 15 s of income at once
          C.open = 0.001;
          const v =
            Math.max(price('tank') * 0.7, LANDS[land].value * cap() * 1.6) *
            CFG.economy.valueMul *
            (C.daily ? 1 + C.daily : 1); // daily gift: x(1 + streak)
          onCoins(v, C.x, 2.2, C.z);
          coinPop(C.x, 2.8, C.z, '+' + fmt(v), true);
          sfx('chest', 0.9);
          burst(C.x, 1.2, C.z, 30, GOLD_FX.concat(LANDS[land].col), 5, 0.18, 7);
          gesture(VAC.C, 'Yes', 'laugh');
          buzz(40);
          big('chest');
        }
        if (C.open > 0) {
          C.open += dt;
          C.lid.rotation.x = -Math.min(1.9, C.open * 8);
          if (C.open > 2.2) {
            C.on = false;
            C.daily = 0;
            C.g.visible = false;
            ECO.chestT = 80 + R() * 15;
          }
        } else if (C.t > 40 || C.land !== land) {
          C.on = false;
          C.g.visible = false;
          ECO.chestT = 10;
          if (C.daily) {
            META.gift = true;
            META.giftAt = 3;
            C.daily = 0;
          }
        } // a missed daily gift comes back
      }

      /* ---------- guide (FTUE without words): stick hint -> candy -> funnel -> pad -> gate; one arrow at a time ---------- */
      const _gt = new THREE.Vector3();
      function guideTarget() {
        const land = VAC.land;
        if (S.tut === 0) return null;
        if (VAC.full || (S.tut === 2 && VAC.tank >= Math.min(cap(), 12)))
          return _gt.copy(W.funnels[land].pos).setY(3.2);
        const gi = S.gates;
        if (gi < NLAND - 1 && S.coins >= gatePrice(gi)) return _gt.copy(W.gates[gi].pad).setY(1.2);
        if (!S.ended && gi >= NLAND - 1 && land === NLAND - 1 && S.coins >= GOLDEN * PMUL())
          return _gt.copy(W.golden.pad).setY(1.2);
        let best = null,
          bp = 1e18;
        for (let pi = 0, p = W.pads[0]; pi < W.pads.length; p = W.pads[++pi])
          if (p.i === land) {
            const pr = price(p.up);
            if (pr <= S.coins && pr < bp) {
              bp = pr;
              best = p;
            }
          }
        const saving =
          gi < NLAND - 1
            ? S.coins >= gatePrice(gi) * 0.6
            : !S.ended && S.coins >= GOLDEN * PMUL() * 0.6; // close to the gate: the arrow stops pulling to pads
        if (best && !saving && (S.tut === 3 || ECO.sinceBuy > 20))
          return _gt.copy(best.pos).setY(1.0);
        if (S.tut === 1 || (landFrac(land) > 0.05 && VAC.tank === 0 && ECO.idle > 6)) {
          // nearest candy (sampled)
          const C = CANDY.lands[land];
          let bd = 1e9,
            bk = -1;
          for (let k = 0; k < C.n; k += 7)
            if (C.alive[k]) {
              const d = Math.hypot(C.pos[k * CS] - VAC.pos.x, C.pos[k * CS + 1] - VAC.pos.z);
              if (d < bd) {
                bd = d;
                bk = k;
              }
            }
          if (bk >= 0 && bd > 3) return _gt.set(C.pos[bk * CS], 1.0, C.pos[bk * CS + 1]);
        }
        return null;
      }
      function tapHandTarget() {
        // first upgrade and first gate: a pointing hand over the pad / gate (FTUE without words)
        const land = VAC.land;
        if (S.tut === 3) {
          let best = null,
            bp = 1e18;
          for (let i = 0, p = W.pads[0]; i < W.pads.length; p = W.pads[++i])
            if (p.i === land) {
              const pr = price(p.up);
              if (pr <= S.coins && pr < bp) {
                bp = pr;
                best = p;
              }
            }
          if (best) return _gt.copy(best.pos).setY(0.4);
        }
        if (S.gates === 0 && land === 0 && S.coins >= gatePrice(0))
          return _gt.copy(W.gates[0].pad).setY(0.4);
        return null;
      }
      function guideTick(dt, t) {
        ECO.moved += VAC.v * dt;
        ECO.idle = VAC.v < 0.3 ? (ECO.idle || 0) + dt : 0;
        if (S.tut === 0 && ECO.moved > 3) {
          S.tut = 1;
          FT('tip', 'move');
        }
        if (S.tut === 1 && VAC.tank >= 5) {
          S.tut = 2;
          FT('tip', 'suck');
        }
        setCls(el('hintMove'), 'on', S.tut === 0 || (ECO.idle > 8 && IN.id === null));
        const tg = guideTarget();
        ECO.arrow.visible = !!tg;
        if (tg) {
          ECO.arrow.position.set(tg.x, tg.y + 0.8 + Math.abs(Math.sin(t * 4)) * 0.6, tg.z);
          ECO.arrow.rotation.y = t * 2;
          ECO.arrow.material.color.setHSL((t * 0.25) % 1, 0.9, 0.62);
        }
        // off-screen target: a pointer on the screen edge (ui); the tap hand for the first upgrade and the first gate
        edgePointer(tg);
        tapHand(tapHandTarget());
      }

      /* ---------- the ending (owner pop-up 2026-10-22): the Golden Lollipop lights up, fireworks, Kubo dances, play goes on ---------- */
      const CINE = { t: 0, fw: 0 };
      function startEnding() {
        GAME.phase = 'cine';
        CINE.t = 7;
        CINE.fw = 0;
        sfx('gate', 1);
        CAM.shake = 1;
        gesture(VAC.C, 'Dance', 'laugh');
        FT('reward', 'ending');
        big('ending');
        saveSoon(true);
        submitScore();
      }
      function cineTick(dt) {
        if (GAME.phase !== 'cine') return;
        CINE.t -= dt;
        CINE.fw -= dt;
        const p = W.golden.pos;
        if (CINE.fw <= 0) {
          // fireworks around the lollipop every 0.35 s
          CINE.fw = 0.35;
          burst(
            p.x + (R() - 0.5) * 10,
            p.y + R() * 4,
            p.z + (R() - 0.5) * 4,
            30,
            LANDS[Math.floor(R() * NLAND)].col.concat([0xffffff]),
            7,
            0.22,
            6
          );
          sfx('pop', 0.6, 0.6 + R() * 0.8);
        }
        if (CINE.t < 6.5 && !CINE.shown) {
          CINE.shown = true;
          celeEnd();
        }
        if (CINE.t <= 0) {
          GAME.phase = 'play';
          CINE.shown = false;
          CAM.intro = 0;
          gesture(VAC.C, 'Wave', 'happy');
        }
      }
      function endingPadTick(land) {
        // the Golden Lollipop pad in the Vault
        if (!S.ended && land === NLAND - 1 && S.gates >= NLAND - 1) {
          const gp = Math.ceil(GOLDEN * PMUL()),
            d = Math.hypot(VAC.pos.x - W.golden.pad.x, VAC.pos.z - W.golden.pad.z);
          if (d < 2.6 && S.coins >= gp) {
            S.coins -= gp;
            S.ended = true;
            startEnding();
          }
        }
      }

      /* ---------- meta (package C): sticker book, garage (cart paint + Kubo hats), daily gift with a streak ----------
   Kids collect and dress up: a sticker per land for 10 golden candies there (+ the Golden Lollipop sticker), paints and
   hats bought with coins (priced from the furthest land, so a few tanks of candy), one gift box per day. */
      const PAINTS = [0xff6fae, 0x3fd0a0, 0x4fa8ff, 0xffd23f, 0xb06ae0, 0xff8a3a]; // p0 pink is free
      const HATS = ['hard', 'crown', 'bunny', 'star', 'top', 'dino']; // h0 hard hat is free
      const STK_NEED = 10;
      const cosPrice = () => Math.ceil(LANDS[Math.min(S.gates, NLAND - 1)].value * 600 * PMUL());
      const META = { hatGeo: {}, giftAt: 20, gift: false };
      function metaPrepare() {
        // each hat look is meshed on first use; the rest are built right after the first frame (lateBuild)
        const made = {};
        META.hatGeo = new Proxy(made, {
          get(t, h) {
            if (!(h in t) && HATS.includes(h))
              t[h] = KUBO.build(LOOKS.CH_MINER, h === 'hard' ? null : { hat: h, cosA: '#ff5fa8', cosB: '#ffd23f' });
            return t[h];
          },
        });
      }
      function setHat(h) {
        const C = VAC.C,
          g = META.hatGeo[h];
        if (!g || C.hat === h) return;
        for (const m of C.meshes) C.model.remove(m);
        C.meshes = [];
        const add = (geo, mat) => {
          if (!geo) return null;
          const m = new THREE.SkinnedMesh(geo, mat);
          m.bind(C.skeleton, _I4);
          m.frustumCulled = false;
          C.model.add(m);
          C.meshes.push(m);
          return m;
        };
        add(g.lit, KUBO.MAT.lit);
        add(g.metal, KUBO.MAT.metal);
        add(g.glow, KUBO.MAT.glow);
        for (const k in g.mouths) C.face.mouths[k] = add(g.mouths[k], KUBO.MAT.lit);
        setExpr(C, 'smile');
        C.hat = h;
      }
      function setPaint(i) {
        VAC.paint.color.set(PAINTS[i] || PAINTS[0]);
      }
      function metaApply() {
        setPaint(S.paint);
        setHat(HATS[S.hat] || 'hard');
      }
      /* ---------- daily gift: the first gift box of a new day appears 20 s into play; the streak (max 7) multiplies it ---------- */
      const dayNow = () => Math.floor(Date.now() / 86400000);
      function dailySweetCheck() {
        const d = dayNow();
        if (S.sweetDay >= d) return;
        S.sweetDay = d;
        S.sweetType = PRO_LOGIC.sweetTypeForDay(d);
        S.sweetCount = 0;
        UI.sweetDay = -2;
        saveSoon();
      }
      function dailySweetRender() {
        if (UI.sweetDay === S.sweetDay && UI.sweetType === S.sweetType && UI.sweetCount === S.sweetCount && UI.sweetLand === VAC.land) return;
        UI.sweetDay = S.sweetDay; UI.sweetType = S.sweetType; UI.sweetCount = S.sweetCount; UI.sweetLand = VAC.land;
        const color = LANDS[VAC.land].col[S.sweetType] >>> 0,
          colorCss = '#' + color.toString(16).padStart(6, '0'),
          label = T('dailySweetFull') + ' · ' + S.sweetCount + '/' + PRO_LOGIC.SWEET_DAILY_CAP;
        el('sweetDot').style.backgroundColor = colorCss;
        setTx(el('sweetCount'), S.sweetCount + '/' + PRO_LOGIC.SWEET_DAILY_CAP);
        setCls(el('dailySweet'), 'done', S.sweetCount >= PRO_LOGIC.SWEET_DAILY_CAP);
        el('dailySweet').setAttribute('aria-label', label);
        el('dailySweet').title = label;
      }
      function dailyCheck() {
        const d = dayNow();
        if (S.day === d) return;
        S.streak = S.day === d - 1 ? Math.min(7, S.streak + 1) : 1;
        S.day = d;
        META.gift = true;
        META.giftAt = 20;
        saveSoon();
      }
      function metaTick(dt) {
        if (GAME.phase !== 'play') return;
        if (META.gift && (META.giftAt -= dt) <= 0 && !ECO.chest.on) {
          // the gift rides the chest: bigger, with the streak
          META.gift = false;
          ECO.chest.daily = S.streak;
          ECO.chestT = 0;
          toast('dailyGift');
        }
      }
      /* ---------- stickers: golden candies per land (from VAC.gain) ---------- */
      function goldenFound(land) {
        if (S.gold[land] >= STK_NEED) return;
        S.gold[land]++;
        if (S.gold[land] === STK_NEED) {
          celeSticker(land);
          sfx('chest', 0.9, 1.2);
          buzz(50);
          big('sticker');
          saveSoon(true);
          setCls(el('bStickers'), 'new', true);
        }
      }
      function renderStickers() {
        const rows = LANDS.map((L, i) => {
          const got = S.gold[i] >= STK_NEED;
          return (
            '<div class="stk' +
            (got ? ' got' : '') +
            '"><span class="ic">' +
            ico('candy' + i) +
            '</span><i class="sb"><b style="transform:scaleX(' +
            Math.min(1, S.gold[i] / STK_NEED) +
            ')"></b></i></div>'
          );
        });
        rows.push(
          '<div class="stk' +
            (S.ended ? ' got' : '') +
            '"><span class="ic">' +
            ico('golden') +
            '</span><i class="sb"><b style="transform:scaleX(' +
            (S.ended ? 1 : 0) +
            ')"></b></i></div>'
        );
        $('stkGrid').innerHTML = rows.join('');
        setCls(el('bStickers'), 'new', false);
      }
      function renderGarage() {
        const pr = cosPrice(),
          own = (id) => S.own.includes(id);
        $('garPaint').innerHTML = PAINTS.map((c, i) => {
          const id = 'p' + i,
            has = i === 0 || own(id);
          return (
            '<button class="gar hit' +
            (S.paint === i ? ' on' : '') +
            (has ? '' : ' lock') +
            (has || S.coins >= pr ? '' : ' poor') +
            '" data-k="' +
            id +
            '"><span class="sw" style="background:#' +
            c.toString(16).padStart(6, '0') +
            '"></span>' +
            (has ? '' : '<span class="pr num">' + ico('coin') + fmt(pr) + '</span>') +
            '</button>'
          );
        }).join('');
        $('garHat').innerHTML = HATS.map((h, i) => {
          const id = 'h' + i,
            has = i === 0 || own(id);
          return (
            '<button class="gar hit' +
            (S.hat === i ? ' on' : '') +
            (has ? '' : ' lock') +
            (has || S.coins >= pr ? '' : ' poor') +
            '" data-k="' +
            id +
            '"><span class="ic">' +
            ico('hat_' + h) +
            '</span>' +
            (has ? '' : '<span class="pr num">' + ico('coin') + fmt(pr) + '</span>') +
            '</button>'
          );
        }).join('');
      }
      function garageTap(id) {
        // owned: wear it; not owned + enough coins: buy and wear; else a soft "no" bump
        const i = +id.slice(1),
          kind = id[0],
          pr = cosPrice(),
          has = i === 0 || S.own.includes(id);
        if (!has) {
          if (S.coins < pr) {
            sfx('step', 0.5, 0.6);
            return;
          }
          S.coins -= pr;
          S.own.push(id);
          sfx('buy', 0.8);
          buzz(30);
        } else sfx('pop', 0.5, 1.4);
        if (kind === 'p') {
          S.paint = i;
          setPaint(i);
        } else {
          S.hat = i;
          setHat(HATS[i]);
        }
        REND.dirty = true;
        saveSoon(true);
        renderGarage();
      }

      /* ---------- PRO pack (owner 2026-11 "para top pakar"): combo streaks, Golden Hour, mini missions, candy ranks ----------
   Pure rules between the PRO-LOGIC markers (tests/pro.test.mjs extracts and runs them); the shell below wires them to the
   cart (VAC.gain), the funnel (onCoins / unload), the pads and the HUD. */
      
      const PRO = {
        combo: PRO_LOGIC.comboNew(),
        gold: PRO_LOGIC.goldNew(),
        m: null,
        mi: 0,
        mNext: 0, // seconds until the next mission card after one completes
        rank: -1,
        sparkT: 0,
        shownN: -1,
      };
      window.__pro = PRO; // QA peek
      const M_IC = { suck: 'suck', unload: 'tank', combo: 'boost', coins: 'coin', upgrade: 'speed' };
      const M_KEY = { suck: 'mSuck', unload: 'mUnload', combo: 'mCombo', coins: 'mCoins', upgrade: 'mUpgrade' };
      function haptic(e) {
        if (S.settings.haptics === false) return;
        try {
          window.lib && window.lib.haptics && window.lib.haptics.play(e);
        } catch (er) {
          /* haptics are optional */
        }
      }
      // Only event bonuses share the safety cap; the editor-configured economy.valueMul stays independent.
      function proEventValueMul(rare, dailySweet = false) {
        return PRO_LOGIC.eventValueMul({
          rare,
          ended: S.ended,
          comboTier: PRO.combo.tier,
          golden: PRO.gold.on,
          dailySweet,
        });
      }
      function proCheapest() {
        let p = Infinity;
        for (const u of ['tank', 'suck', 'speed']) p = Math.min(p, price(u));
        return isFinite(p) ? p : 50;
      }
      function proNewMission() {
        PRO.m = PRO_LOGIC.makeMission(PRO.mi++, { cap: cap(), price: proCheapest() });
        const m = PRO.m;
        $('mIc').innerHTML = ico(M_IC[m.kind]);
        $('mTx').textContent = T(M_KEY[m.kind], { n: fmt(m.goal) });
        $('mRw').textContent = '+' + fmt(m.reward);
        el('mission').classList.remove('hide', 'done');
        setTf(el('mBar'), 'scaleX(0)');
      }
      function proMission(kind, v) {
        const m = PRO.m;
        if (!m || m.done) return;
        const fin = PRO_LOGIC.missionEvent(m, kind, v);
        setTf(el('mBar'), 'scaleX(' + (m.have / m.goal).toFixed(2) + ')');
        if (fin) {
          el('mission').classList.add('done');
          onCoins(m.reward, VAC.pos.x, 2.8, VAC.pos.z);
          sfx('buy', 0.7, 1.25);
          burst(VAC.pos.x, 1.6, VAC.pos.z, 22, [0x7fe0a8, 0xffd23f, 0xffffff], 4, 0.15, 5);
          haptic('success');
          toastTx('missionDone', 'trophy');
          big('mission');
          PRO.mNext = 2.2;
          saveSoon();
        }
      }
      // a toast with a custom icon (the generic toast() picks icons by key)
      function toastTx(key, icon) {
        TOAST_IC[key] = icon;
        toastAt = -9;
        toast(key);
      }
      // called from VAC.gain for every piece that lands in the tank
      function proOnSuck(rare) {
        const up = PRO_LOGIC.comboHit(PRO.combo);
        proMission('suck', 1);
        proMission('combo', PRO.combo.n);
        if (up >= 0) {
          const tr = PRO_LOGIC.COMBO_TIERS[up];
          $('cTx').textContent = T(tr.key);
          $('cMul').textContent = 'x' + tr.mul;
          const c = el('combo');
          c.className = 'on t' + (up + 1);
          void c.offsetWidth; // restart the pop animation
          c.classList.add('cpop');
          sfx('ding', 0.45 + up * 0.12, 1.1 + up * 0.18);
          burst(VAC.nozzle.x, 1.0, VAC.nozzle.z, 10 + up * 8, [0xffd23f, 0xff6fae, 0x7fffd0, 0xffffff], 3 + up, 0.13, 4);
          CAM.shake = Math.min(1, CAM.shake + 0.12 + up * 0.08);
          haptic({ intensity: 0.5 + up * 0.2, sharpness: 0.7 });
          if (up >= 1) setExpr(VAC.C, 'laugh', 0.6);
        }
      }
      function proTick(dt) {
        if (GAME.phase !== 'play') return;
        // combo decay + meter
        const ended = PRO_LOGIC.comboStep(PRO.combo, dt);
        const C = PRO.combo,
          c = el('combo');
        if (ended) {
          c.className = '';
          PRO.shownN = -1;
        } else if (C.n >= 5) {
          if (C.tier < 0 && !c.classList.contains('on')) {
            c.className = 'on';
            $('cTx').textContent = '';
            $('cMul').textContent = '';
          }
          if (PRO.shownN !== C.n) {
            PRO.shownN = C.n;
            setTx(el('cN'), String(C.n));
          }
          setTf(el('cBar'), 'scaleX(' + (C.t / PRO_LOGIC.COMBO_GAP).toFixed(2) + ')');
        }
        // Golden Hour
        const ev = PRO_LOGIC.goldStep(PRO.gold, dt);
        if (ev === 'start') {
          // The persistent countdown chip is the Golden Hour callout; skip a duplicate toast in the same lane.
          sfx('power', 0.9, 0.85);
          sfx('ding', 0.7, 1.4);
          haptic([{ duration: 60 }, { delay: 50, duration: 90 }]);
          big('golden');
        }
        setCls(el('goldVeil'), 'on', PRO.gold.on);
        setCls(el('goldChip'), 'on', PRO.gold.on);
        if (PRO.gold.on) {
          setTx(el('goldS'), Math.ceil(PRO.gold.t) + 's');
          if ((PRO.sparkT -= dt) <= 0) {
            PRO.sparkT = 0.2;
            burst(VAC.pos.x + (R() - 0.5) * 3, 0.4, VAC.pos.z + (R() - 0.5) * 3, 3, GOLD_FX, 1.5, 0.12, 3);
          }
        }
        // missions
        if (!PRO.m || (PRO.m.done && (PRO.mNext -= dt) <= 0)) proNewMission();
        // candy rank title
        const rk = PRO_LOGIC.rankOf(S.life);
        if (rk !== PRO.rank) {
          const first = PRO.rank < 0;
          PRO.rank = rk;
          $('rankTx').textContent = T('rank' + rk);
          el('rankT').classList.remove('hide');
          if (!first) {
            hideLandShare();
            $('celeIc').innerHTML = ico('trophy');
            $('celeTx').textContent = T('newRank');
            $('celeLv').textContent = T('rank' + rk);
            $('cele').className = 'on land';
            celeT = 2.6;
            sfx('gate', 0.6, 1.2);
            haptic('success');
          }
        }
      }
      /* ---------- UI: HUD, price tags over pads, toasts, celebrations, panels, Ranks with real Astrocade accounts ---------- */
      const PANEL = { open: null };
      const PANELS = ['pnPause', 'pnRanks', 'pnStickers', 'pnGarage'];
      function openPanel(id) {
        if (id === 'pnRanks') {
          renderRanks();
          fetchBoard();
        }
        if (id === 'pnStickers') renderStickers();
        if (id === 'pnGarage') renderGarage();
        for (const p of PANELS) $(p).classList.toggle('on', p === id);
        $('veil').classList.add('on');
        PANEL.open = id;
        PANEL.at = performance.now();
        if (id === 'pnPause') syncToggles();
        stickRelease();
        sfx('pop', 0.4, 1.3);
      }
      function closePanels() {
        for (const p of PANELS) $(p).classList.remove('on');
        $('veil').classList.remove('on');
        PANEL.open = null;
      }
      let toastT = 0,
        toastAt = -9;
      const TOAST_IC = {
        dailyGift: 'gift',
        full: 'tank',
        candyRain: 'rain',
        mega: 'suck',
        turbo: 'speed',
        magnet: 'magnet',
        noSave: 'lock',
      };
      function toast(key) {
        const now = performance.now() / 1000;
        if (now - toastAt < 1.2) return; // never two toasts within 1.2 s
        toastAt = now;
        $('toastIc').innerHTML = ico(TOAST_IC[key] || 'candy0');
        $('toastTx').textContent = T(key);
        $('toast').classList.add('on');
        toastT = 2.2;
      }
      let celeT = 0;
      const SHARE = { land: -1, busy: false };
      function hideLandShare() {
        SHARE.land = -1;
        SHARE.busy = false;
        const b = el('shareLand');
        if (b) {
          b.classList.remove('on');
          b.disabled = false;
        }
      }
      function showLandShare(i) {
        SHARE.land = clamp(i | 0, 0, NLAND - 1);
        SHARE.busy = false;
        const b = el('shareLand'), name = T(LANDS[SHARE.land].key);
        b.classList.add('on');
        b.disabled = false;
        b.setAttribute('aria-label', T('share') + ' ' + name);
        b.title = T('share') + ' ' + name;
      }
      function makeLandShareCard(i) {
        const card = document.createElement('canvas');
        card.width = 720;
        card.height = 1080;
        const c = card.getContext('2d');
        if (!c) return card;
        c.fillStyle = '#ffe6f3';
        c.fillRect(0, 0, card.width, card.height);
        try {
          if (REND.r && REND.scene && CAM.cam) REND.r.render(REND.scene, CAM.cam);
          const src = REND.r && REND.r.domElement;
          if (src && src.width && src.height) {
            const ar = 2 / 3;
            let sw = src.width, sh = sw / ar;
            if (sh > src.height) { sh = src.height; sw = sh * ar; }
            c.drawImage(src, (src.width - sw) / 2, (src.height - sh) / 2, sw, sh, 0, 0, 720, 1080);
          }
        } catch (e) {
          log('share card scene capture used fallback: ' + e.message);
        }
        const top = c.createLinearGradient(0, 0, 0, 310);
        top.addColorStop(0, 'rgba(58,26,64,.78)'); top.addColorStop(1, 'rgba(58,26,64,0)');
        c.fillStyle = top; c.fillRect(0, 0, 720, 310);
        const bot = c.createLinearGradient(0, 680, 0, 1080);
        bot.addColorStop(0, 'rgba(58,26,64,0)'); bot.addColorStop(1, 'rgba(58,26,64,.86)');
        c.fillStyle = bot; c.fillRect(0, 680, 720, 400);
        c.textAlign = 'center'; c.textBaseline = 'middle'; c.direction = LG === 'ar' ? 'rtl' : 'ltr';
        const font = LG === 'ar' ? 'Baloo Bhaijaan 2' : LG === 'bn' ? 'Baloo 2' : 'Chewy';
        c.lineJoin = 'round'; c.strokeStyle = '#3a1a40';
        c.font = 'bold 34px "' + font + '", sans-serif'; c.lineWidth = 9;
        c.strokeText('CANDY MINE VACUUM', 360, 92, 650); c.fillStyle = '#fff6fb'; c.fillText('CANDY MINE VACUUM', 360, 92, 650);
        const name = T(LANDS[i].key), label = T('landLabel') + ' ' + (i + 1) + ' / ' + NLAND;
        c.font = 'bold 62px "' + font + '", sans-serif'; c.lineWidth = 12;
        c.strokeText(name, 360, 890, 650); c.fillStyle = '#ffdc55'; c.fillText(name, 360, 890, 650);
        c.font = 'bold 36px "' + font + '", sans-serif'; c.lineWidth = 8;
        c.strokeText(label, 360, 970, 620); c.fillStyle = '#fff6fb'; c.fillText(label, 360, 970, 620);
        c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = 10;
        c.strokeRect(18, 18, 684, 1044);
        return card;
      }
      async function shareNewLand() {
        const i = SHARE.land, button = el('shareLand');
        if (i < 0 || SHARE.busy) return;
        if (!window.lib || typeof window.lib.share !== 'function') { toast('shareFail'); return; }
        SHARE.busy = true; button.disabled = true;
        try {
          const name = T(LANDS[i].key);
          await window.lib.share({
            title: name + ' · Candy Mine Vacuum',
            description: T('shareDesc', { land: name }),
            text: T('shareDesc', { land: name }),
          });
        } catch (e) {
          log('land share failed: ' + ((e && e.message) || e));
          toast('shareFail');
        } finally {
          SHARE.busy = false;
          if (button.isConnected) button.disabled = false;
        }
      }
      const UP_IC = { tank: 'tank', suck: 'suck', speed: 'speed' };
      function cele(up) {
        hideLandShare();
        // upgrade bought: big icon + level number, no reading needed
        $('celeIc').innerHTML = ico(UP_IC[up]);
        $('celeTx').textContent = T('upgrade');
        $('celeLv').textContent = 'Lv ' + (S.lv[up] + 1);
        $('cele').className = 'on up';
        celeT = 1.4;
      }
      function celeSticker(i) {
        hideLandShare();
        // a sticker for 10 golden candies in a land
        $('celeIc').innerHTML = ico('candy' + i);
        $('celeTx').textContent = T('newSticker');
        $('celeLv').textContent = '';
        $('cele').className = 'on land';
        celeT = 2.4;
      }
      function celeEnd() {
        hideLandShare();
        // the ending banner: the golden lollipop + "You did it!"
        $('celeIc').innerHTML = ico('golden');
        $('celeTx').textContent = T('youDidIt');
        $('celeLv').textContent = 'x2';
        $('cele').className = 'on land';
        celeT = 5.5;
      }
      function celeLand(i) {
        // new land: preserve the unlock celebration and add a one-tap share card.
        showLandShare(i);
        $('celeIc').innerHTML = ico('candy' + i);
        $('celeTx').textContent = T(LANDS[i].key);
        $('celeLv').textContent = '';
        $('cele').className = 'on land';
        celeT = 2.8;
        stripRender();
      }
      const esc = (s) =>
        String(s).replace(
          /[&<>"']/g,
          (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]
        );
      function cleanName(n) {
        // sanitized + clipped (14 chars), no emoji / symbol glyphs from the account name
        const s = String(n || '')
          .replace(/[\u2190-\u2bff\u{1f000}-\u{1ffff}\ufe0f\u200d]/gu, '')
          .replace(/\s+/g, ' ')
          .trim();
        return s.length > 14 ? s.slice(0, 13) + '…' : s;
      }
      function initialsSvg(name) {
        const t = (
          cleanName(name)
            .replace(/[^\p{L}\p{N}]/gu, '')
            .slice(0, 2) || '?'
        ).toUpperCase();
        const hue = [...String(name)].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 360, 7);
        return (
          'data:image/svg+xml,' +
          encodeURIComponent(
            '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40"><circle cx="20" cy="20" r="20" fill="hsl(' +
              hue +
              ',70%,62%)"/><text x="20" y="26" font-size="16" font-family="Baloo 2,sans-serif" font-weight="800" text-anchor="middle" fill="#3a1a40">' +
              esc(t) +
              '</text></svg>'
          )
        );
      }
      function avatar(url, name) {
        // https: profile pictures only; a broken image falls back to the initials avatar
        const fb = initialsSvg(name);
        const src = typeof url === 'string' && /^https:\/\//i.test(url) ? url : fb;
        return (
          '<img class="av" loading="lazy" referrerpolicy="no-referrer" alt="" src="' +
          esc(src) +
          '" onerror="this.onerror=null;this.src=\'' +
          fb +
          '\'">'
        );
      }
      function renderRanks() {
        const E = board.entries || [],
          me = board.userRank;
        const rows = E.slice(0, 20).map((e, i) => {
          const rank = i + 1,
            mine = me != null && me === rank;
          const nm = cleanName(e.username) || 'Player ' + rank;
          return (
            '<div class="row' +
            (mine ? ' me' : '') +
            '"><span class="rk num">' +
            rank +
            '</span>' +
            avatar(e.profilePicture, nm) +
            '<span class="nm">' +
            esc(nm) +
            '</span><span class="sc num">' +
            fmt(e.score || 0) +
            '</span></div>'
          );
        });
        if (me == null || me > E.length)
          rows.push(
            '<div class="row me"><span class="rk num">' +
              (me ? T('rankFmt', { n: me }) : '-') +
              '</span>' +
              avatar(null, T('you')) +
              '<span class="nm">' +
              esc(T('you')) +
              '</span><span class="sc num">' +
              fmt(S.life) +
              '</span></div>'
          );
        $('rList').innerHTML = rows.join('');
      }
      function onBoard() {
        if (board.userRank) {
          $('rankPill').classList.remove('hide');
          $('rank').textContent = T('rankFmt', { n: board.userRank });
        }
        if (PANEL.open === 'pnRanks') renderRanks();
      }
      function syncToggles() {
        $('tMusic').classList.toggle('off', S.settings.music <= 0);
        $('tSound').classList.toggle('off', S.settings.sfx <= 0);
        $('tFps').classList.toggle('off', !S.settings.showFps);
        $('tCalm').classList.toggle('off', !S.settings.reduceMotion);
        $('tHaptics').classList.toggle('off', !S.settings.haptics);
        $('tCalm').setAttribute('aria-pressed', String(S.settings.reduceMotion));
        $('tHaptics').setAttribute('aria-pressed', String(S.settings.haptics));
        $('stage').classList.toggle('reduce-motion', S.settings.reduceMotion);
        $('fps').classList.toggle('hide', !S.settings.showFps);
      }
      function uiInit() {
        const on = (id, fn) => $(id).addEventListener('click', fn);
        $('bPlay').addEventListener('pointerdown', () => startPlay()); // the lollipop starts play on touch (no wait for click)
        on('bPause', () => {
          if (GAME.phase === 'play') openPanel('pnPause');
        });
        on('bResume', closePanels);
        on('shareLand', shareNewLand);
        on('bRanks', () => openPanel('pnRanks'));
        on('bStickers', () => openPanel('pnStickers'));
        on('bGarage', () => openPanel('pnGarage'));
        for (const id of ['garPaint', 'garHat'])
          $(id).addEventListener('click', (e) => {
            const b = e.target.closest('[data-k]');
            if (b) garageTap(b.getAttribute('data-k'));
          });
        on('veil', () => {
          if (performance.now() - (PANEL.at || 0) > 450) closePanels();
        });
        for (const b of document.querySelectorAll('[data-close]'))
          b.addEventListener('click', closePanels);
        on('tMusic', () => {
          S.settings.music = S.settings.music > 0 ? 0 : 0.6;
          audioVol();
          syncToggles();
          saveSoon();
        });
        on('tSound', () => {
          S.settings.sfx = S.settings.sfx > 0 ? 0 : 0.85;
          audioVol();
          syncToggles();
          saveSoon();
        });
        on('tFps', () => {
          S.settings.showFps = !S.settings.showFps;
          syncToggles();
          saveSoon();
        });
        on('tCalm', () => {
          S.settings.reduceMotion = !S.settings.reduceMotion;
          if (S.settings.reduceMotion) CAM.shake = 0;
          syncToggles();
          saveSoon();
        });
        on('tHaptics', () => {
          S.settings.haptics = !S.settings.haptics;
          syncToggles();
          saveSoon();
        });
        // price tags: one per pad of a land (3) + the gate tag; positioned each frame over their world point
        const box = $('tags');
        UI.tags = UPS.map((u) => {
          const d = document.createElement('div');
          d.className = 'tag';
          d.innerHTML = ico(UP_IC[u]) + '<span class="num"></span>';
          box.appendChild(d);
          return d;
        });
        UI.gateTag = document.createElement('div');
        UI.gateTag.className = 'tag gate';
        UI.gateTag.innerHTML = ico('lock') + '<i class="bar"><b></b></i><span class="num"></span>';
        box.appendChild(UI.gateTag);
        UI.gateBar = UI.gateTag.querySelector('b');
        stripRender();
      }
      const UI = { tags: [], gateTag: null, coins: -1, shown: 0, tankF: -1, land: -1, sweetDay: -2, sweetType: -1, sweetCount: -1, sweetLand: -1 };
      function stripRender() {
        // a 3-land window (previous, current ringed, next: its candy behind a lock) + the Golden Lollipop progress
        const a = clamp(VAC.land - 1, 0, NLAND - 3),
          h = [];
        for (let i = a; i < a + 3; i++)
          h.push(
            '<span class="ld' +
              (i > S.gates ? ' lock' : '') +
              (i === VAC.land ? ' cur' : '') +
              '">' +
              ico('candy' + i) +
              (i > S.gates ? '<b class="lk">' + ico('lock') + '</b>' : '') +
              '</span>'
          );
        const f = S.ended ? 1 : S.gates / NLAND;
        h.push(
          '<span class="ld lol" style="--f:' + f.toFixed(2) + '">' + ico('golden') + '</span>'
        );
        $('strip').innerHTML = h.join('');
        UI.land = VAC.land;
        UI.gates = S.gates;
      }
      const _tv = new THREE.Vector3();
      /* DOM writes only when the value changes (no style recalc / layout per frame: 2026-10-22 audit, tools/qa/heap.cjs) */
      function setTx(el, v) {
        if (el.__tx !== v) {
          el.__tx = v;
          el.textContent = v;
        }
      }
      function setCls(el, c, on) {
        const m = el.__c || (el.__c = {});
        if (m[c] !== on) {
          m[c] = on;
          el.classList.toggle(c, on);
        }
      }
      function setTf(el, v) {
        if (el.__tf !== v) {
          el.__tf = v;
          el.style.transform = v;
        }
      }
      function setSt(el, p, v) {
        const m = el.__s || (el.__s = {});
        if (m[p] !== v) {
          m[p] = v;
          el.style.setProperty(p, v);
        }
      }
      function setNum(el, p, v) {
        const m = el.__n || (el.__n = {});
        if (m[p] !== v) {
          m[p] = v;
          el.style.setProperty(p, String(v));
        }
      } // numeric: no string unless it changed
      const EL = {}; // elements looked up once
      function el(id) {
        return EL[id] || (EL[id] = $(id));
      }
      function placeTag(e, x, y, z) {
        _tv.set(x, y, z).project(CAM.cam);
        let on = _tv.z < 1 && Math.abs(_tv.x) < 1.1 && Math.abs(_tv.y) < 1.1;
        if (on) {
          // Keep tags below the mission/map/Golden Hour/toast band, with safe side margins.
          const px = clamp((_tv.x * 0.5 + 0.5) * 405, 84, 321);
          const py = clamp((-_tv.y * 0.5 + 0.5) * 720, 240, 690);
          // Keep the lower thumb-control band clear, and give the combo its right-middle lane.
          if (py > 520 || (el('combo').classList.contains('on') && px > 185 && py < 360)) on = false;
          if (on) setTf(e, 'translate(' + Math.round(px) + 'px,' + Math.round(py) + 'px) translate(-50%,-100%)');
        }
        setCls(e, 'on', on);
        return on;
      }
      const PW = ['mega', 'turbo', 'magnet'];
      function hudTick(dt, raw) {
        const play = GAME.phase === 'play';
        setCls(el('hud'), 'on', play);
        setCls(el('stage'), 'reduce-motion', S.settings.reduceMotion);
        // rolling coin counter (eased, never snaps)
        UI.shown += (S.coins - UI.shown) * damp(10, dt);
        if (Math.abs(S.coins - UI.shown) < 0.5) UI.shown = S.coins;
        const c = Math.floor(UI.shown);
        if (c !== UI.coins) {
          UI.coins = c;
          setTx(el('coins'), fmt(c));
        }
        const f = clamp(VAC.tank / cap(), 0, 1);
        if (Math.abs(f - UI.tankF) > 0.01 || (f === 0 && UI.tankF !== 0)) {
          UI.tankF = f;
          setTf(el('tankBar'), 'scaleX(' + f.toFixed(2) + ')');
        }
        setCls(el('tankPill'), 'full', VAC.full);
        if (S.sweetDay < dayNow()) dailySweetCheck();
        dailySweetRender();
        if (UI.land !== VAC.land || UI.gates !== S.gates) stripRender();
        // boost charge ring + power-up chips
        setCls(el('bBoost'), 'cd', VAC.boostCd > 0);
        setNum(el('boostRing'), 'stroke-dashoffset', Math.round(301.6 * (VAC.boostCd / 4.2)));
        for (let ki = 0, k = PW[0]; ki < PW.length; k = PW[++ki]) {
          const e = el('pw_' + k),
            v = VAC.power[k];
          setCls(e, 'on', v > 0);
          if (v > 0) setNum(e, '--p', Math.round((v / CFG.powerups.duration) * 50) / 50);
        }
        // price tags over this land's pads and its gate
        if (play) {
          const land = VAC.land;
          let j = 0;
          for (let pi = 0, p = W.pads[0]; pi < W.pads.length; p = W.pads[++pi])
            if (p.i === land) {
              const e = UI.tags[j++],
                pr = price(p.up);
              if (e.__pr !== pr) {
                e.__pr = pr;
                setTx(e.lastChild, fmt(pr));
              }
              setCls(e, 'ok', S.coins >= pr);
              placeTag(e, p.pos.x, 1.3, p.pos.z);
            }
          const g = W.gates[S.gates],
            G2 = UI.gateTag;
          if (g && g.i === land) {
            const gp = gatePrice(g.i);
            if (G2.__pr !== gp) {
              G2.__pr = gp;
              setTx(G2.lastChild, fmt(gp));
            }
            setCls(G2, 'ok', S.coins >= gp);
            setTf(UI.gateBar, 'scaleX(' + Math.round(Math.min(1, S.coins / gp) * 40) / 40 + ')'); // coins vs price: readable without numbers
            placeTag(G2, 0, 3.4, g.z);
          } else if (!S.ended && S.gates >= NLAND - 1 && land === NLAND - 1) {
            // the Golden Lollipop price over its pad
            const gp = Math.ceil(GOLDEN * PMUL());
            if (G2.__pr !== gp) {
              G2.__pr = gp;
              setTx(G2.lastChild, fmt(gp));
            }
            setCls(G2, 'ok', S.coins >= gp);
            setTf(UI.gateBar, 'scaleX(' + Math.round(Math.min(1, S.coins / gp) * 40) / 40 + ')');
            placeTag(G2, 0, 2.2, W.golden.pad.z);
          } else setCls(G2, 'on', false);
        } else {
          for (let i = 0; i < UI.tags.length; i++) setCls(UI.tags[i], 'on', false);
          setCls(UI.gateTag, 'on', false);
        }
        if (toastT > 0) {
          toastT -= dt;
          if (toastT <= 0) el('toast').classList.remove('on');
        }
        if (celeT > 0) {
          celeT -= dt;
          if (celeT <= 0) el('cele').className = '';
        }
        if (S.settings.showFps) frameStats(raw);
      }
      function edgePointer(tg) {
        // target off screen: an arrow on the screen edge points at it
        const e = el('edge');
        if (!tg || GAME.phase !== 'play') {
          setCls(e, 'on', false);
          return;
        }
        _tv.copy(tg).project(CAM.cam);
        const behind = _tv.z > 1;
        let x = _tv.x,
          y = _tv.y;
        if (behind) {
          x = -x;
          y = -y;
        }
        if (!behind && Math.abs(x) < 0.85 && Math.abs(y) < 0.85) {
          setCls(e, 'on', false);
          return;
        }
        const a = Math.atan2(-y, x),
          m = Math.max(Math.abs(x), Math.abs(y)) || 1;
        const px = ((x / m) * 0.82 * 0.5 + 0.5) * 405,
          py = ((-y / m) * 0.82 * 0.5 + 0.5) * 720;
        setCls(e, 'on', true);
        setTf(
          e,
          'translate(' +
            Math.round(px) +
            'px,' +
            Math.round(clamp(py, 120, 600)) +
            'px) translate(-50%,-50%) rotate(' +
            Math.round(a * 50) / 50 +
            'rad)'
        );
      }
      /* Show FPS overlay (Pause -> FPS): fps + p95 frame ms + frames over 33 ms in the last 2 s, for testing on a real phone */
      const FS = { buf: new Float32Array(240), n: 0, t: 0, slow: 0 };
      function frameStats(raw) {
        FS.buf[FS.n % 240] = raw * 1000;
        FS.n++;
        FS.t += raw;
        if (raw > 0.0334) FS.slow++;
        if (FS.t < 2) return;
        const m = Math.min(FS.n, 240),
          a = Array.prototype.slice.call(FS.buf, 0, m).sort((x, y) => x - y);
        setTx(
          el('fps'),
          Math.round(m / FS.t) +
            ' FPS  p95 ' +
            a[Math.floor(m * 0.95)].toFixed(1) +
            ' ms  >33ms ' +
            FS.slow +
            (SPIKE.n ? '  freeze ' + SPIKE.ms + 'ms ' + SPIKE.at : '')
        );
        FS.n = 0;
        FS.t = 0;
        FS.slow = 0;
      }
      function tapHand(tg) {
        // a big pointing hand bouncing over the first pad / the first gate (CSS animation, placed by projection)
        const e = el('tapHand');
        if (!tg || GAME.phase !== 'play') {
          setCls(e, 'on', false);
          return;
        }
        _tv.copy(tg).project(CAM.cam);
        const on = _tv.z < 1 && Math.abs(_tv.x) < 0.95 && Math.abs(_tv.y) < 0.95;
        setCls(e, 'on', on);
        if (on)
          setTf(
            e,
            'translate(' +
              Math.round((_tv.x * 0.5 + 0.5) * 405) +
              'px,' +
              Math.round((-_tv.y * 0.5 + 0.5) * 720) +
              'px)'
          );
      }

      /* ---------- boot, renderer, quality watchdog, main loop, run() ---------- */
      const GAME = { phase: 'loading', t: 0, auto: null };
      const REND = { r: null, scene: null };
      const QUAL = {
        tier: 0,
        scales: [1, 0.8, 0.6],
        slow: 0,
        fast: 0,
        hz: 60,
        half: false,
        n: 0,
        probeAt: -1e9,
        wait: 600,
      };
      let MODE = 'play',
        bootDone = false,
        paramsShown = false,
        saveReadOk = false;
      function setProgress(f) {
        $('loadRing').style.strokeDashoffset = String(326.7 * (1 - clamp(f, 0, 1)));
      }
      function setTier(t) {
        QUAL.tier = clamp(t, 0, QUAL.scales.length - 1);
        const s = QUAL.scales[QUAL.tier];
        REND.r.setSize(Math.round(720 * s), Math.round(1280 * s), false);
      }
      async function boot() {
        try {
          setProgress(0.05);
          threadsInit();
          const N = (navigator.hardwareConcurrency || 4) <= 4 ? 128 : 256;
          let done = 0;
          const tick = () => setProgress(0.1 + (++done / 3) * 0.6);
          KUBO.makeMats();
          KUBO.makeClips();
          metaPrepare();
          const [, , ok] = await Promise.all([
            makeTextures(N).then(tick),
            candyPrepare().then(tick),
            loadSave().then((r) => {
              tick();
              return r;
            }),
          ]);
          saveReadOk = ok;
          saveReady = ok || !window.lib;
          if (!ok && window.lib && window.lib.getUserGameState)
            setTimeout(() => toast('noSave'), 3500);
          // Audio and optional locale-font jobs never hold first play behind the splash.
          document.fonts.load('400 40px "Chewy"', 'CANDY').catch(() => 0);
          if (LG === 'ar') document.fonts.load('800 20px "Baloo Bhaijaan 2"', 'مرحبا').catch(() => 0);
          if (LG === 'bn') document.fonts.load('800 20px "Baloo 2"', 'বাংলা').catch(() => 0);
          readConfig();
          makeMaterials();
          // no MSAA on any device (quality-mandate 0s); fixed 720x1280 backbuffer tiers, the host scales the iframe
          const r = new THREE.WebGLRenderer({
            canvas: $('cv'),
            antialias: false,
            powerPreference: 'high-performance',
            stencil: false,
          });
          r.setPixelRatio(1);
          r.outputColorSpace = THREE.SRGBColorSpace;
          r.toneMapping = THREE.ACESFilmicToneMapping;
          r.toneMappingExposure = 1.0;
          r.info.autoReset = false;
          REND.r = r;
          const scene = new THREE.Scene();
          REND.scene = scene;
          W.scene = scene;
          CAM.cam = new THREE.PerspectiveCamera(52, 405 / 720, 0.3, 75);
          skyAndLights(scene);
          buildWorld(scene);
          buildLandLife(scene);
          flushBuckets(scene);
          buildCandy(scene);
          buildVac(scene);
          buildEco(scene);
          buildRings(scene);
          metaApply();
          dailyCheck();
          dailySweetCheck();
          makeFx(scene);
          setProgress(0.85);
          setTier(N >= 256 ? 0 : 1);
          applyLang();
          syncToggles();
          inputInit();
          uiInit();
          if (S.tut > 0 || S.gates > 0 || S.life > 0) VAC.pos.set(0, 0, -6);
          camTick(0, 0);
          CAM.snap = true;
          camTick(0, 0);
          // warm every program: power-up shapes, fx and the arrow are hidden until play, so show them for the compile
          ECO.pu.g.visible = true;
          for (const k in ECO.puMesh) ECO.puMesh[k].visible = true;
          ECO.arrow.visible = true;
          r.compile(scene, CAM.cam);
          const quickFirst = saveReadOk && !hasExistingSave;
          if (quickFirst) {
            // First-time path: draw the playable world immediately; defer the exhaustive hidden-asset warm-up until later sessions.
            r.render(scene, CAM.cam);
          } else {
          // Returning saves retain the full warm-up: culling off so entering a new land never uploads anything mid-session.
          const culled = [];
          scene.traverse((o) => {
            if (o.isMesh && o.frustumCulled) {
              culled.push(o);
              o.frustumCulled = false;
            }
          });
          ECO.chest.g.visible = true;
          const hatW = []; // every hat look as a temporary figure: its buffers upload now, not when a kid buys the hat
          for (const h of HATS) {
            const g = META.hatGeo[h];
            for (const geo of [g.lit, g.metal, g.glow].concat(Object.values(g.mouths)))
              if (geo) {
                const m = new THREE.SkinnedMesh(geo, KUBO.MAT.lit);
                m.bind(VAC.C.skeleton, _I4);
                m.frustumCulled = false;
                VAC.C.model.add(m);
                hatW.push(m);
              }
          }
          const hidden = []; // every hidden object too (face mouths per expression, power-up shapes...): shown for the warm renders
          scene.traverse((o) => {
            if (!o.visible) {
              hidden.push(o);
              o.visible = true;
            }
          });
          candyWarm(true);
          r.render(scene, CAM.cam);
          candyWarm(false);
          r.render(scene, CAM.cam);
          for (const o of hidden) o.visible = false;
          for (const m of hatW) VAC.C.model.remove(m);
          ECO.chest.g.visible = false;
          for (const o of culled) o.frustumCulled = true;
          }
          ECO.pu.g.visible = false;
          ECO.arrow.visible = false;
          kitApply(); // after the warm-up rendered every instance: the cart now shows the saved upgrade levels
          setProgress(1);
          GAME.phase = 'title';
          $('title').classList.add('on');
          $('load').classList.add('out');
          setTimeout(() => $('load').classList.add('hide'), 700);
          bootDone = true;
          log('boot ok, tier ' + QUAL.tier + ', threads ' + THREADS.workers.length);
          fetchBoard();
          requestAnimationFrame(frame);
          setTimeout(lateBuild, 250);
          audioPrepare().catch((e) => log('audio prep failed: ' + e.message));
          drainRun();
        } catch (e) {
          log('boot failed: ' + ((e && e.stack) || e));
          $('err').classList.remove('hide');
          $('err').textContent = T('retry');
          $('err').onclick = () => {
            $('err').classList.add('hide');
            boot();
          }; // retry in place: no self-navigation (algo A5)
        }
      }
      function startPlay() {
        // the first tap anywhere on the title starts play; the camera glides from the orbit to the cart
        if (GAME.phase !== 'title') return;
        GAME.phase = 'play';
        CAM.intro = 0;
        $('title').classList.remove('on');
        FT('start');
        sfx('whoosh', 0.6);
        gesture(VAC.C, 'Wave', 'happy');
        submitSoon();
      }
      function showParams() {
        // non-empty game_config.json: one showGameParameters call in run(), both modes (dev guide)
        if (paramsShown || !window.lib || !window.lib.showGameParameters) return;
        paramsShown = true;
        try {
          window.lib.showGameParameters({
            name: 'Candy Mine Vacuum',
            params: {
              'Cart Speed': { key: 'vacuum.speed', type: 'slider', min: 3, max: 9, step: 0.1 },
              'Suction Radius': { key: 'vacuum.radius', type: 'slider', min: 1, max: 4, step: 0.1 },
              'Tank Size': { key: 'vacuum.tank', type: 'slider', min: 10, max: 80, step: 1 },
              'Price Multiplier': {
                key: 'economy.priceMul',
                type: 'slider',
                min: 0.25,
                max: 3,
                step: 0.05,
              },
              'Candy Value Multiplier': {
                key: 'economy.valueMul',
                type: 'slider',
                min: 0.25,
                max: 5,
                step: 0.05,
              },
              'Power-up Every (s)': {
                key: 'powerups.every',
                type: 'slider',
                min: 8,
                max: 60,
                step: 1,
              },
              'Power-up Duration (s)': {
                key: 'powerups.duration',
                type: 'slider',
                min: 4,
                max: 20,
                step: 1,
              },
            },
          });
        } catch (e) {
          log('params failed: ' + e.message);
        }
      }
      function run(m) {
        MODE = m === 'edit' ? 'edit' : 'play';
        showParams();
        readConfig();
        // First-time players see the vacuum loop immediately; existing saves keep the familiar title screen.
        if (MODE === 'play' && saveReadOk && !hasExistingSave && !S.firstLaunchSeen && GAME.phase === 'title') {
          S.firstLaunchSeen = true;
          saveSoon(true);
          requestAnimationFrame(() => {
            if (MODE === 'play' && GAME.phase === 'title') startPlay();
          });
        }
        return Promise.resolve();
      }
      window.run = run;
      function drainRun() {
        // The HTML shell queues any host call made before this module finishes loading.
        for (const [m, res] of window.__runQ.splice(0)) run(m).then(res);
      }
      function onFirstGesture() {
        unlockAudio();
      }
      let last = 0,
        cfgT = 0,
        saveTick = 0,
        FRAMES = 0;
      // spike recorder (owner 2026-10-23: "tiba2 freeze diem beberapa detik"): a frame gap over 0.4 s while playing is kept
      // (the worst one) with the last game event before it, the physics worker state and the quality tier; Settings -> FPS
      // shows it and lib.log sends it, so a freeze on a real phone names its cause
      const SPIKE = { ms: 0, at: '', n: 0 };
      function spikeNote(raw) {
        const F = window.__ftue,
          e = F && F.ev.length ? F.ev[F.ev.length - 1] : null;
        const at = (e ? e[2] || e[1] : '-') + (THREADS.sBusy ? '/w' : '') + '/t' + QUAL.tier;
        SPIKE.n++;
        if (raw * 1000 > SPIKE.ms) {
          SPIKE.ms = Math.round(raw * 1000);
          SPIKE.at = at;
        }
        log('spike ' + Math.round(raw * 1000) + ' ms after ' + at);
      }
      const hzSamples = [];
      function frame(now) {
        requestAnimationFrame(frame);
        const raw = last ? (now - last) / 1000 : 1 / 60;
        if (hzSamples.length < 90) {
          hzSamples.push(raw);
          if (hzSamples.length === 90) {
            const s = hzSamples.slice().sort((a, b) => a - b);
            QUAL.hz = Math.round(1 / s[45]);
          }
        }
        // title / panels: cap at ~60 fps on high-refresh screens (quality-mandate 0l); full rate in play
        if ((GAME.phase !== 'play' || PANEL.open) && QUAL.hz > 75 && raw < 1 / 70) return;
        if (QUAL.half && raw < (1 / (QUAL.hz / 2)) * 0.9) return;
        last = now;
        if (document.hidden) return;
        if (raw > 0.4 && GAME.phase === 'play') spikeNote(raw);
        const dt = Math.min(0.05, raw * (window.__ts || 1)); // __ts: QA-only time scale (kid bot), 1 in the game
        const jt0 = performance.now();
        watchdog(raw);
        if (PANEL.open || window.__frozen) {
          hudTick(0, raw);
          return;
        } // panels (and QA freeze): simulation and rendering stop (no heat)
        GAME.t += dt;
        if (MODE === 'edit' && (cfgT += dt) > 0.5) {
          cfgT = 0;
          readConfig();
        }
        vacTick(dt, GAME.t);
        ecoTick(dt, GAME.t);
        cineTick(dt);
        candyRainTick(dt);
        candyFlush();
        camTick(dt, GAME.t);
        worldTick(GAME.t, dt, VAC.land);
        rollerTick(dt, VAC.land, ECO.unloading);
        ringTick(VAC.land);
        candyVis(VAC.land);
        landVis(GAME.phase === 'cine' ? NLAND - 1 : VAC.land);
        fxTick(dt, GAME.t);
        musicTick(dt);
        metaTick(dt);
        proTick(dt);
        inputFrame();
        hudTick(dt, raw);
        CANDY.popT -= dt;
        if (GAME.phase === 'play' && (saveTick += dt) > 20) {
          // the land fractions ride along with the periodic save
          saveTick = 0;
          for (let i = 0; i < NLAND; i++) S.left[i] = Math.max(0.2, landFrac(i));
          saveSoon();
        }
        FRAMES++;
        REND.r.info.reset();
        if (!window.__noRender) REND.r.render(REND.scene, CAM.cam);
        if (window.__jsT && window.__jsT.length < 5000) window.__jsT.push(performance.now() - jt0);
      }
      // Steps the backbuffer tier down on sustained slow frames and probes back up later. A probe that fails within ~8 s
      // doubles the wait before the next one (up to ~160 s): a phone that cannot hold the sharper tier no longer flips
      // sharp / blurry every 11 s (owner 2026-10-23 "layar kedip2"; Zombie Miner's ceiling + backoff). Gate tools/qa/wdog.cjs.
      function watchdog(raw) {
        QUAL.n++;
        const budget = 1 / Math.max(55, Math.min(QUAL.hz, 120));
        if (raw > budget * 1.35) {
          QUAL.slow++;
          QUAL.fast = 0;
        } else if (raw < budget * 1.05) {
          QUAL.fast++;
          QUAL.slow = Math.max(0, QUAL.slow - 1);
        }
        if (QUAL.slow > 45) {
          QUAL.slow = 0;
          if (GAME.phase === 'play') {
            FX.renderLimit = Math.max(180, FX.renderLimit - 120);
            FX.spawnLimit = Math.max(120, FX.spawnLimit - 64);
            if (W.mats.blob) W.mats.blob.opacity = Math.max(0.09, W.mats.blob.opacity - 0.035);
          }
          if (!GAME.oldWdog && QUAL.n - QUAL.probeAt < 480)
            QUAL.wait = Math.min(QUAL.wait * 2, 9600);
          if (QUAL.tier < QUAL.scales.length - 1) setTier(QUAL.tier + 1);
          else if (QUAL.hz >= 105) QUAL.half = true;
        }
        if (QUAL.fast > QUAL.wait) {
          QUAL.fast = 0;
          if (GAME.phase === 'play') {
            FX.renderLimit = Math.min(FX.max, FX.renderLimit + 64);
            FX.spawnLimit = Math.min(SP_MAX, FX.spawnLimit + 32);
            if (W.mats.blob) W.mats.blob.opacity = Math.min(0.28, W.mats.blob.opacity + 0.02);
          }
          QUAL.probeAt = QUAL.n;
          if (QUAL.half) QUAL.half = false;
          else if (QUAL.tier > 0) setTier(QUAL.tier - 1);
        }
      }
      document.addEventListener('visibilitychange', () => {
        if (document.hidden) {
          audioPause(true);
          IN.keys = {};
          stickRelease();
          if (bootDone) {
            for (let i = 0; i < NLAND; i++) S.left[i] = Math.max(0.2, landFrac(i));
            saveNow();
            submitScore();
          }
        } else {
          audioPause(false);
          last = 0;
        }
      });

      boot();
