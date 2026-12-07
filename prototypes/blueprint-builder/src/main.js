// Blueprint Builder — main game shell (three.js scene, HUD, input, audio, sim client, run()).
// Moved out of index.html. Pure logic lives in src/tuning.js and src/town.js (window.BBX, set by src/bbx.js first).
// The sim worker source still lives in index.html as <script type="text/plain" id="simsrc"> (it is booted from a Blob).
   'use strict';
   /* ============================================================
BLUEPRINT BUILDER — three.js r186 (ES modules) + addons
by larisha
============================================================ */
   (function () {
     // ---------- base utils ----------
     const $ = (id) => document.getElementById(id);
     const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
     const lerp = (a, b, t) => a + (b - a) * t;
     const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
     const easeOut = (t) => 1 - Math.pow(1 - t, 3);
     const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
     const backOut = (t) => {
       const c1 = 1.70158,
         c3 = c1 + 1;
       return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
     };
     function rng(seed) {
       let s = seed >>> 0;
       s = Math.imul(s ^ (s >>> 16), 0x45d9f3b);
       s = Math.imul(s ^ (s >>> 16), 0x45d9f3b);
       s = (s ^ (s >>> 16)) >>> 0 || 123456789;
       return () => {
         s ^= s << 13;
         s >>>= 0;
         s ^= s >>> 17;
         s ^= s << 5;
         s >>>= 0;
         return s / 4294967296;
       };
     }
     const LIB = () => (window.lib && typeof window.lib === 'object' ? window.lib : null);
     let errCount = 0;
     function log(m) {
       try {
         const l = LIB();
         if (l && l.log) l.log('[BB] ' + m);
       } catch (e) {}
     }
     function reportErr(where, e) {
       errCount++;
       const msg = where + ': ' + (e && e.message ? e.message : e);
       log(msg);
       if (errCount <= 3) {
         const el = $('err');
         if (el) el.textContent = msg;
       }
     }
     window.addEventListener('error', (e) => reportErr('win', e.error || e.message));
     window.addEventListener('unhandledrejection', (e) => reportErr('promise', e.reason));
     const wait = (ms) => new Promise((r) => setTimeout(r, ms));
     const nextFrame = () =>
       new Promise((r) => {
         let done = false;
         const f = () => {
           if (!done) {
             done = true;
             r();
           }
         };
         requestAnimationFrame(f);
         setTimeout(f, 60);
       });
     function withTimeout(p, ms) {
       return Promise.race([
         p,
         new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), ms)),
       ]);
     }

     // ---------- touch guard: CSS only (touch-action:none, user-select:none). Touch / pointer events are never
     // preventDefault-ed or stopped: Astrocade's gesture tracker must see every tap and swipe (quality-mandate 0n).
     document.addEventListener('gesturestart', (e) => e.preventDefault());
     document.addEventListener('contextmenu', (e) => e.preventDefault());
     document.addEventListener('dblclick', (e) => e.preventDefault());

     // ---------- portrait stage 405x720 ----------
     const stage = $('stage');
     // a tall phone gets a taller stage (405 x up to 900) instead of empty bands: the 3D view keeps its width
     // framing and shows more above and below, top HUD stays at the top edge, bottom HUD at the bottom edge,
     // and mid-screen layers move down by --dy (half the extra height)
     const SW = 405;
     let SH = 720,
       RH = 1280;
     let SC = 1;
     function fit() {
       const W = window.innerWidth || SW,
         H = window.innerHeight || SH;
       const sh = Math.max(720, Math.min(900, Math.round((SW * H) / W)));
       if (sh !== SH) {
         SH = sh;
         RH = Math.round((720 * SH) / SW);
         stage.style.height = SH + 'px';
         stage.style.setProperty('--dy', (SH - 720) / 2 + 'px');
         try {
           // the renderer exists only after boot (before that this throws and the first fit just sets sizes)
           if (renderer) {
             const w = renderer.domElement.width, h = Math.round((w * SH) / SW);
             renderer.setSize(w, h, false);
             if (composer) composer.setSize(w, h);
             camera.updateProjectionMatrix();
           }
         } catch (_) {}
       }
       SC = Math.min(W / SW, H / SH);
       stage.style.transform =
         'translate(' + (W - SW * SC) / 2 + 'px,' + (H - SH * SC) / 2 + 'px) scale(' + SC + ')';
     }
     window.addEventListener('resize', fit);
     fit();
     function toStage(e) {
       const r = stage.getBoundingClientRect();
       return { x: (e.clientX - r.left) / SC, y: (e.clientY - r.top) / SC };
     }

     // ---------- tap helper (pointer based; UI sits above the canvas, so no stopPropagation is needed) ----------
     function tap(el, fn) {
       if (!el) return;
       let id = null,
         tm = 0;
       const go = (e) => {
         audioUnlock();
         try {
           fn(e);
         } catch (err) {
           reportErr('tap', err);
         }
       };
       const clear = () => {
         id = null;
         clearTimeout(tm);
         removeEventListener('pointerdown', lost, true);
         el.classList.remove('down');
       };
       // a press whose lift never arrives still taps once: after 450 ms, or when the next press starts anywhere
       const lost = (e) => {
         if (id === null) return;
         clear();
         go(e);
       };
       el.addEventListener('pointerdown', (e) => {
         clear();
         id = e.pointerId;
         tm = setTimeout(() => lost(e), 450);
         addEventListener('pointerdown', lost, true);
         el.classList.add('down');
         try {
           el.setPointerCapture(e.pointerId);
         } catch (_) {}
       });
       const up = (e) => {
         if (id !== e.pointerId) return;
         clear();
         const r = el.getBoundingClientRect();
         if (
           e.type === 'pointerup' &&
           e.clientX >= r.left - 6 &&
           e.clientX <= r.right + 6 &&
           e.clientY >= r.top - 6 &&
           e.clientY <= r.bottom + 6
         ) {
           audioUnlock();
           try {
             fn(e);
           } catch (err) {
             reportErr('tap', err);
           }
         }
       };
       el.addEventListener('pointerup', up);
       el.addEventListener('pointercancel', up);
       el.addEventListener('lostpointercapture', lost);
     }
     // ============================================================
     // I18N — 7 languages, Arabic RTL
     // ============================================================
     const LANGS = ['en', 'id', 'hi', 'vi', 'es', 'bn', 'ar', 'fr'];
     const LNAME = {
       en: 'English',
       id: 'Indonesia',
       hi: 'हिन्दी',
       vi: 'Tiếng Việt',
       es: 'Español',
       bn: 'বাংলা',
       ar: 'العربية',
       fr: 'Français',
     };
     const T = {
       play: ['PLAY', 'MAIN', 'खेलें', 'CHƠI', 'JUGAR', 'খেলো', 'العب'],
       sub: [
         'Snap the dream house together!',
         'Rakit rumah impianmu!',
         'सपनों का घर जोड़ो!',
         'Ghép ngôi nhà mơ ước!',
         '¡Arma la casa de tus sueños!',
         'স্বপ্নের বাড়িটা জোড়া লাগাও!',
         'ركّب بيت أحلامك!',
       ],
       rank: ['Ranks', 'Peringkat', 'रैंक', 'Xếp hạng', 'Ranking', 'র‍্যাঙ্ক', 'الترتيب'],
       you: ['You', 'Kamu', 'आप', 'Bạn', 'Tú', 'তুমি', 'أنت'],
       rkOff: [
         'Ranks unavailable. Try again later',
         'Peringkat belum tersedia. Coba lagi nanti',
         'रैंक उपलब्ध नहीं। बाद में कोशिश करें',
         'Chưa có bảng xếp hạng. Thử lại sau',
         'Ranking no disponible. Inténtalo luego',
         'র‍্যাঙ্ক এখন পাওয়া যাচ্ছে না। পরে চেষ্টা করো',
         'الترتيب غير متاح. حاول لاحقًا',
       ],
       level: ['Level', 'Level', 'लेवल', 'Màn', 'Nivel', 'লেভেল', 'المستوى'],
       loading: [
         'Loading',
         'Memuat',
         'लोड हो रहा है',
         'Đang tải',
         'Cargando',
         'লোড হচ্ছে',
         'جارٍ التحميل',
       ],
       ready: ['READY!', 'SIAP!', 'तैयार!', 'SẴN SÀNG!', '¡LISTO!', 'তৈরি!', 'جاهز!'],
       tip1: [
         'Drag pieces onto the glowing blueprint',
         'Seret potongan ke cetak biru yang bersinar',
         'टुकड़ों को चमकते ब्लूप्रिंट पर खींचो',
         'Kéo mảnh ghép vào bản vẽ phát sáng',
         'Arrastra las piezas al plano brillante',
         'জ্বলজ্বলে নকশার ওপর টুকরো টেনে আনো',
         'اسحب القطع إلى المخطط المضيء',
       ],
       tip2: [
         'Build from the ground up!',
         'Bangun dari bawah ke atas!',
         'नीचे से ऊपर बनाओ!',
         'Xây từ dưới lên!',
         '¡Construye de abajo hacia arriba!',
         'মাটি থেকে শুরু করে বানাও!',
         'ابنِ من الأسفل إلى الأعلى!',
       ],
       tip3: [
         'Quick snaps build a combo',
         'Pasang cepat untuk combo',
         'जल्दी जोड़ो, कॉम्बो बनाओ',
         'Ghép nhanh để tạo combo',
         'Encajes rápidos hacen combo',
         'দ্রুত জোড়া লাগালে কম্বো হয়',
         'التركيب السريع يصنع كومبو',
       ],
       tip4: [
         'Every 5 houses hatch a pet egg',
         'Tiap 5 rumah menetaskan telur',
         'हर 5 घर पर पालतू अंडा',
         'Mỗi 5 ngôi nhà nở một trứng',
         'Cada 5 casas abre un huevo',
         'প্রতি ৫টা বাড়িতে একটা পোষা প্রাণীর ডিম ফোটে',
         'كل 5 بيوت تفقس بيضة',
       ],
       tip5: [
         'Drop dead-center for a Perfect snap',
         'Taruh tepat di tengah untuk Perfect',
         'बीचों-बीच छोड़ो, परफेक्ट पाओ',
         'Thả chính giữa để được Perfect',
         'Suelta en el centro para un Perfecto',
         'ঠিক মাঝখানে রাখলে নিখুঁত জোড়া হয়',
         'أفلت في المنتصف لتركيب ممتاز',
       ],
       hint: ['Hint', 'Petunjuk', 'संकेत', 'Gợi ý', 'Pista', 'ইঙ্গিত', 'تلميح'],
       shop: ['Workshop', 'Bengkel', 'वर्कशॉप', 'Xưởng', 'Taller', 'কারখানা', 'الورشة'],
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
       showfps: [
         'Show FPS',
         'Tampilkan FPS',
         'FPS दिखाएँ',
         'Hiện FPS',
         'Mostrar FPS',
         'FPS দেখাও',
         'إظهار FPS',
       ],
       topass: [
         '{n} more to pass {u}',
         '{n} lagi untuk lewati {u}',
         '{u} से आगे निकलने को {n} और',
         'Thêm {n} để vượt {u}',
         '{n} más para pasar a {u}',
         '{u}-কে ছাড়াতে আরও {n}',
         '{n} للتفوق على {u}',
       ],
       on: ['ON', 'ON', 'चालू', 'BẬT', 'SÍ', 'চালু', 'تشغيل'],
       off: ['OFF', 'OFF', 'बंद', 'TẮT', 'NO', 'বন্ধ', 'إيقاف'],
       language: ['Language', 'Bahasa', 'भाषा', 'Ngôn ngữ', 'Idioma', 'ভাষা', 'اللغة'],
       resume: [
         'Resume',
         'Lanjut',
         'जारी रखें',
         'Tiếp tục',
         'Continuar',
         'চালিয়ে যাও',
         'متابعة',
       ],
       restart: ['Restart', 'Ulangi', 'फिर से', 'Chơi lại', 'Reiniciar', 'আবার শুরু', 'إعادة'],
       home: ['Home', 'Beranda', 'होम', 'Trang chủ', 'Inicio', 'হোম', 'الرئيسية'],
       next: [
         'NEXT HOUSE',
         'RUMAH BERIKUTNYA',
         'अगला घर',
         'NHÀ TIẾP',
         'SIGUIENTE CASA',
         'পরের বাড়ি',
         'البيت التالي',
       ],
       replay: ['Replay', 'Ulang', 'दोबारा', 'Chơi lại', 'Repetir', 'আবার খেলো', 'إعادة'],
       paused: ['Paused', 'Jeda', 'रुका हुआ', 'Tạm dừng', 'Pausa', 'বিরতি', 'إيقاف مؤقت'],
       complete: [
         'House Complete!',
         'Rumah Selesai!',
         'घर तैयार!',
         'Hoàn thành!',
         '¡Casa lista!',
         'বাড়ি সম্পূর্ণ!',
         'اكتمل البيت!',
       ],
       nice: ['Nice!', 'Bagus!', 'बढ़िया!', 'Tốt!', '¡Bien!', 'ভালো!', 'جميل!'],
       great: ['Great!', 'Hebat!', 'शानदार!', 'Tuyệt!', '¡Genial!', 'দারুণ!', 'رائع!'],
       amazing: [
         'Amazing!',
         'Luar biasa!',
         'कमाल!',
         'Xuất sắc!',
         '¡Increíble!',
         'অসাধারণ!',
         'مذهل!',
       ],
       perfect: [
         'Perfect!',
         'Sempurna!',
         'परफेक्ट!',
         'Hoàn hảo!',
         '¡Perfecto!',
         'নিখুঁত!',
         'ممتاز!',
       ],
       combo: ['Combo', 'Combo', 'कॉम्बो', 'Combo', 'Combo', 'কম্বো', 'كومبو'],
       time: ['Time', 'Waktu', 'समय', 'Thời gian', 'Tiempo', 'সময়', 'الوقت'],
       target: ['Target', 'Target', 'लक्ष्य', 'Mục tiêu', 'Meta', 'লক্ষ্য', 'الهدف'],
       s1: ['Built', 'Dibangun', 'बना दिया', 'Đã xây', 'Construida', 'বানানো', 'بُني'],
       s2: [
         'Beat target',
         'Kalahkan target',
         'लक्ष्य पार',
         'Vượt mục tiêu',
         'Meta superada',
         'লক্ষ্য ছাড়াও',
         'تغلّب على الهدف',
       ],
       s3: [
         'No misses',
         'Tanpa meleset',
         'कोई चूक नहीं',
         'Không trượt',
         'Sin fallos',
         'একটাও ভুল নয়',
         'بلا أخطاء',
       ],
       drag: [
         'Drag me onto the glow!',
         'Seret aku ke cahaya!',
         'मुझे चमक पर खींचो!',
         'Kéo mình vào chỗ sáng!',
         '¡Arrástrame a la luz!',
         'আমাকে আলোর ওপর টেনে আনো!',
         'اسحبني إلى الضوء!',
       ],
       magnet: [
         'Magnet Snap',
         'Magnet Tempel',
         'मैग्नेट स्नैप',
         'Nam châm',
         'Imán',
         'চুম্বক জোড়া',
         'مغناطيس',
       ],
       magnet_d: [
         'Bigger snap zone',
         'Zona tempel lebih luas',
         'बड़ा स्नैप ज़ोन',
         'Vùng hút rộng hơn',
         'Zona de imán mayor',
         'বড় জোড়ার জায়গা',
         'منطقة جذب أكبر',
       ],
       hammer: [
         'Golden Hammer',
         'Palu Emas',
         'सुनहरा हथौड़ा',
         'Búa vàng',
         'Martillo dorado',
         'সোনার হাতুড়ি',
         'مطرقة ذهبية',
       ],
       hammer_d: [
         'More coins per house',
         'Koin lebih banyak',
         'हर घर पर ज़्यादा सिक्के',
         'Thêm xu mỗi nhà',
         'Más monedas por casa',
         'প্রতি বাড়িতে আরও কয়েন',
         'عملات أكثر لكل بيت',
       ],
       clock: [
         'Master Clock',
         'Jam Ahli',
         'मास्टर घड़ी',
         'Đồng hồ thợ cả',
         'Reloj maestro',
         'মাস্টার ঘড়ি',
         'ساعة المعلم',
       ],
       clock_d: [
         'Longer target time',
         'Waktu target lebih lama',
         'लंबा लक्ष्य समय',
         'Thời gian mục tiêu dài hơn',
         'Meta con más tiempo',
         'লক্ষ্যের সময় আরও বেশি',
         'وقت هدف أطول',
       ],
       lv: ['Lv', 'Lv', 'स्तर', 'Cấp', 'Nv', 'লেভেল', 'م'],
       need: [
         'Need {n}',
         'Kurang {n}',
         '{n} और चाहिए',
         'Thiếu {n}',
         'Faltan {n}',
         'আরও {n} লাগবে',
         'ينقص {n}',
       ],
       egg: [
         'Pet Egg!',
         'Telur Peliharaan!',
         'पालतू अंडा!',
         'Trứng thú cưng!',
         '¡Huevo de mascota!',
         'পোষা প্রাণীর ডিম!',
         'بيضة حيوان أليف!',
       ],
       tapegg: [
         'Tap to hatch!',
         'Ketuk untuk menetas!',
         'फोड़ने को टैप करो!',
         'Chạm để nở!',
         '¡Toca para abrir!',
         'ফোটাতে ট্যাপ করো!',
         'انقر للفقس!',
       ],
       newpet: [
         'New buddy!',
         'Teman baru!',
         'नया दोस्त!',
         'Bạn mới!',
         '¡Nuevo amigo!',
         'নতুন সঙ্গী!',
         'صديق جديد!',
       ],
       dupe: [
         'Already yours: +{n}',
         'Sudah punya: +{n}',
         'पहले से है: +{n}',
         'Đã có: +{n}',
         'Repetida: +{n}',
         'আগেই আছে: +{n}',
         'لديك بالفعل: +{n}',
       ],
       nextegg: [
         'Pet egg in {n} houses',
         'Telur dalam {n} rumah',
         '{n} घर बाद अंडा',
         'Trứng sau {n} nhà',
         'Huevo en {n} casas',
         '{n}টি বাড়িতে ডিম',
         'بيضة بعد {n} بيوت',
       ],
       eggnow: [
         'Pet egg ready!',
         'Telur siap!',
         'अंडा तैयार!',
         'Trứng đã sẵn sàng!',
         '¡Huevo listo!',
         'পোষা প্রাণীর ডিম তৈরি!',
         'البيضة جاهزة!',
       ],
       streak: [
         '3-star streak x{n}',
         'Beruntun 3 bintang x{n}',
         '3-स्टार सिलसिला x{n}',
         'Chuỗi 3 sao x{n}',
         'Racha 3 estrellas x{n}',
         '৩ তারার ধারা x{n}',
         'سلسلة 3 نجوم x{n}',
       ],
       daily: [
         'Daily gift +{n}',
         'Hadiah harian +{n}',
         'दैनिक उपहार +{n}',
         'Quà hằng ngày +{n}',
         'Regalo diario +{n}',
         'দৈনিক উপহার +{n}',
         'هدية يومية +{n}',
       ],
       buddies: ['Buddies', 'Teman', 'दोस्त', 'Bạn bè', 'Amigos', 'সঙ্গীরা', 'الأصدقاء'],
       ok: ['YAY!', 'ASYIK!', 'वाह!', 'TUYỆT!', '¡BIEN!', 'হুররে!', 'رائع!'],
       ev_gold: [
         'Golden Piece',
         'Potongan Emas',
         'सुनहरा टुकड़ा',
         'Mảnh vàng',
         'Pieza dorada',
         'সোনালি টুকরো',
         'قطعة ذهبية',
       ],
       ev_gold_d: [
         'Snap the gold piece: x3 coins',
         'Tempel potongan emas: koin x3',
         'सुनहरा टुकड़ा: x3 सिक्के',
         'Ghép mảnh vàng: x3 xu',
         'Pieza dorada: x3 monedas',
         'সোনালি টুকরো জোড়ো: কয়েন x৩',
         'القطعة الذهبية: عملات ×3',
       ],
       ev_rush: [
         'Rush Build',
         'Bangun Kilat',
         'रश बिल्ड',
         'Xây tốc hành',
         'Obra exprés',
         'দ্রুত বানাও',
         'بناء سريع',
       ],
       ord_perfect: ['{n} Perfect', '{n} Perfect', '{n} परफ़ेक्ट', '{n} Hoàn hảo', '{n} Perfectos', '{n} পারফেক্ট', '{n} مثالي'],
       ord_combo: ['Combo x{n}', 'Combo x{n}', 'कॉम्बो x{n}', 'Combo x{n}', 'Combo x{n}', 'কম্বো x{n}', 'كومبو ×{n}'],
       ord_speed: ['Finish by {n}', 'Selesai ≤ {n}', '{n} तक पूरा करो', 'Xong trước {n}', 'Termina en {n}', '{n}-এর মধ্যে শেষ', 'أنهِ خلال {n}'],
       ord_ok: ['Order done!', 'Pesanan beres!', 'ऑर्डर पूरा!', 'Xong đơn hàng!', '¡Pedido listo!', 'অর্ডার সম্পন্ন!', 'تم الطلب!'],
       ord_done: ['Order +{n}', 'Pesanan +{n}', 'ऑर्डर +{n}', 'Đơn hàng +{n}', 'Pedido +{n}', 'অর্ডার +{n}', 'الطلب +{n}'],
       ord_miss: ['Order missed', 'Pesanan gagal', 'ऑर्डर चूक गया', 'Lỡ đơn hàng', 'Pedido fallido', 'অর্ডার হয়নি', 'فات الطلب'],
       vib: ['Vibration', 'Getaran', 'कंपन', 'Rung', 'Vibración', 'কম্পন', 'الاهتزاز'],
       calm: ['Calm motion', 'Gerakan tenang', 'शांत गति', 'Chuyển động nhẹ', 'Movimiento suave', 'শান্ত গতি', 'حركة هادئة'],
       tab_up: ['Upgrades', 'Upgrade', 'अपग्रेड', 'Nâng cấp', 'Mejoras', 'আপগ্রেড', 'الترقيات'],
       tab_town: ['Town', 'Kota', 'शहर', 'Thị trấn', 'Pueblo', 'শহর', 'البلدة'],
       dc_flowers: ['Flower Beds', 'Taman Bunga', 'फूलों की क्यारी', 'Luống hoa', 'Jardineras', 'ফুলের বাগান', 'أحواض الزهور'],
       dc_flowers_d: ['Color for your town', 'Warna untuk kotamu', 'शहर में रंग', 'Thêm màu cho phố', 'Color para tu pueblo', 'শহরে রঙ', 'ألوان لبلدتك'],
       dc_lamps: ['Street Lamps', 'Lampu Jalan', 'स्ट्रीट लैंप', 'Đèn đường', 'Farolas', 'রাস্তার বাতি', 'مصابيح الشارع'],
       dc_lamps_d: ['They glow at night', 'Menyala saat malam', 'रात में जलते हैं', 'Sáng vào ban đêm', 'Brillan de noche', 'রাতে জ্বলে', 'تضيء ليلاً'],
       dc_fountain: ['Fountain', 'Air Mancur', 'फव्वारा', 'Đài phun nước', 'Fuente', 'ঝরনা', 'نافورة'],
       dc_fountain_d: ['The town square', 'Alun-alun kota', 'शहर का चौक', 'Quảng trường phố', 'La plaza del pueblo', 'শহরের চত্বর', 'ساحة البلدة'],
       dc_windmill: ['Windmill', 'Kincir Angin', 'पवनचक्की', 'Cối xay gió', 'Molino', 'বায়ুকল', 'طاحونة هواء'],
       dc_windmill_d: ['A landmark on the hill', 'Ikon di atas bukit', 'पहाड़ी की शान', 'Biểu tượng trên đồi', 'Un emblema en la colina', 'পাহাড়ের প্রতীক', 'معلم على التل'],
       dc_new: ['Your town just got prettier!', 'Kotamu makin cantik!', 'आपका शहर और सुंदर हुआ!', 'Phố của bạn đẹp hơn rồi!', '¡Tu pueblo está más bonito!', 'তোমার শহর আরও সুন্দর হলো!', 'أصبحت بلدتك أجمل!'],
       daily_ready: ['✨ NEW DAILY HOUSE · {n}', '✨ RUMAH HARIAN · {n}', '✨ आज का घर · {n}', '✨ NHÀ HÔM NAY · {n}', '✨ CASA DIARIA · {n}', '✨ আজকের বাড়ি · {n}', '✨ بيت اليوم · {n}'],
       daily_candy: ['Candy Cottage', 'Pondok Permen', 'कैंडी कॉटेज', 'Nhà Kẹo Ngọt', 'Cabaña Dulce', 'মিষ্টির কুটির', 'كوخ الحلوى'],
       daily_snow: ['Snow Cabin', 'Kabin Salju', 'बर्फ़ीला केबिन', 'Nhà Tuyết', 'Cabaña Nevada', 'তুষার কেবিন', 'كوخ الثلج'],
       daily_tree: ['Treehouse', 'Rumah Pohon', 'ट्रीहाउस', 'Nhà Trên Cây', 'Casa del Árbol', 'গাছের বাড়ি', 'بيت الشجرة'],
       daily_light: ['Lighthouse', 'Mercusuar', 'प्रकाशस्तंभ', 'Hải Đăng', 'Faro', 'বাতিঘর', 'المنارة'],
       daily_house: ['Daily Dream House', 'Rumah Impian Harian', 'आज का सपनों का घर', 'Nhà Mơ Ước Hôm Nay', 'Casa Soñada Diaria', 'আজকের স্বপ্নের বাড়ি', 'بيت الأحلام اليوم'],
       daily_done: ['Daily dream complete!', 'Rumah harian selesai!', 'आज का घर बन गया!', 'Đã xong nhà hôm nay!', '¡Casa diaria lista!', 'আজকের বাড়ি তৈরি!', 'اكتمل بيت اليوم!'],
       daily_reward: ['Daily bonus +{n}', 'Bonus harian +{n}', 'दैनिक बोनस +{n}', 'Thưởng ngày +{n}', 'Bono diario +{n}', 'দৈনিক বোনাস +{n}', 'مكافأة يومية +{n}'],
       daily_badge: ['Daily Dream badge', 'Lencana Rumah Harian', 'दैनिक घर बैज', 'Huy hiệu Nhà Mơ Ước', 'Insignia diaria', 'দৈনিক বাড়ির ব্যাজ', 'شارة بيت الأحلام'],
       share_unavailable: ['Sharing is unavailable right now', 'Fitur berbagi belum tersedia', 'अभी शेयर नहीं हो सकता', 'Chưa thể chia sẻ lúc này', 'No se puede compartir ahora', 'এখন শেয়ার করা যাচ্ছে না', 'المشاركة غير متاحة الآن'],
       share: ['Share', 'Bagikan', 'शेयर करें', 'Chia sẻ', 'Compartir', 'শেয়ার', 'مشاركة'],
       share_title: ['My Blueprint Builder house!', 'Rumahku di Blueprint Builder!', 'मेरा घर Blueprint Builder में!', 'Ngôi nhà Blueprint Builder của tôi!', '¡Mi casa de Blueprint Builder!', 'Blueprint Builder-এ আমার বাড়ি!', 'بيتي في Blueprint Builder!'],
       daily_share: ['I built today’s {n} and earned {s} stars!', 'Aku membangun {n} hari ini dan meraih {s} bintang!', 'आज का {n} बनाया और {s} सितारे पाए!', 'Tôi xây {n} hôm nay và đạt {s} sao!', '¡Construí {n} hoy y gané {s} estrellas!', 'আজকের {n} বানিয়ে {s} তারা পেলাম!', 'بنيت {n} اليوم وحصلت على {s} نجوم!'],
       share_text: ['I built house #{n} with {s} stars!', 'Aku membuat rumah #{n} dengan {s} bintang!', 'मैंने {s} सितारों के साथ घर #{n} बनाया!', 'Tôi xây nhà #{n} được {s} sao!', '¡Construí la casa #{n} con {s} estrellas!', 'আমি {s} তারায় বাড়ি #{n} বানিয়েছি!', 'بنيت البيت رقم {n} بـ{s} نجوم!'],
       share_unavailable: ['Sharing is unavailable right now', 'Fitur berbagi belum tersedia', 'अभी शेयर नहीं हो सकता', 'Chưa thể chia sẻ lúc này', 'No se puede compartir ahora', 'এখন শেয়ার করা যাচ্ছে না', 'المشاركة غير متاحة الآن'],
       daily_bonus_tease: ['Finish for bonus coins + a town badge!', 'Selesaikan untuk bonus koin + lencana kota!', 'बोनस सिक्के + शहर बैज के लिए पूरा करें!', 'Hoàn thành nhận xu thưởng + huy hiệu phố!', '¡Termina y gana monedas + insignia!', 'শেষ করো বোনাস কয়েন + শহরের ব্যাজের জন্য!', 'أكمل لتحصل على عملات وشارة!'],
       shutter: ['Click!', 'Klik!', 'क्लिक!', 'Tách!', '¡Clic!', 'ক্লিক!', 'انقر!'],
       mega: ['MEGA BUILD', 'BANGUNAN MEGA', 'मेगा बिल्ड', 'SIÊU CÔNG TRÌNH', 'MEGA OBRA', 'মেগা বিল্ড', 'بناء ضخم'],
       mega_d: [
         'Golden pieces · x2 coins · egg guaranteed!',
         'Potongan emas · koin x2 · telur pasti!',
         'सुनहरे टुकड़े · x2 सिक्के · अंडा पक्का!',
         'Mảnh vàng · x2 xu · chắc chắn có trứng!',
         'Piezas doradas · x2 monedas · ¡huevo seguro!',
         'সোনালি টুকরো · কয়েন x২ · ডিম নিশ্চিত!',
         'قطع ذهبية · عملات ×2 · بيضة مضمونة!',
       ],
       ev_rush_d: [
         'Tighter target, x1.5 coins',
         'Target ketat, koin x1.5',
         'कड़ा लक्ष्य, x1.5 सिक्के',
         'Mục tiêu gắt, x1.5 xu',
         'Meta corta, x1.5 monedas',
         'কড়া লক্ষ্য, কয়েন x১.৫',
         'هدف أقصر، عملات ×1.5',
       ],
       ev_night: [
         'Night Build',
         'Bangun Malam',
         'रात का निर्माण',
         'Xây ban đêm',
         'Obra nocturna',
         'রাতের বানানো',
         'بناء ليلي',
       ],
       ev_night_d: [
         'Fireflies and glowing windows',
         'Kunang-kunang & jendela menyala',
         'जुगनू और चमकती खिड़कियाँ',
         'Đom đóm và cửa sổ sáng',
         'Luciérnagas y ventanas brillantes',
         'জোনাকি আর জ্বলন্ত জানালা',
         'يراعات ونوافذ مضيئة',
       ],
       ev_rainbow: [
         'Rainbow House',
         'Rumah Pelangi',
         'इंद्रधनुष घर',
         'Nhà cầu vồng',
         'Casa arcoíris',
         'রংধনু বাড়ি',
         'بيت قوس قزح',
       ],
       ev_rainbow_d: [
         'Colorful pieces, x1.25 coins',
         'Potongan warna-warni, koin x1.25',
         'रंगीन टुकड़े, x1.25 सिक्के',
         'Mảnh sặc sỡ, x1.25 xu',
         'Piezas de colores, x1.25',
         'রঙিন টুকরো, কয়েন x১.২৫',
         'قطع ملونة، عملات ×1.25',
       ],
       h_cottage: ['Cottage', 'Pondok', 'कॉटेज', 'Nhà tranh', 'Casita', 'কুটির', 'كوخ'],
       h_cabin: [
         'Cabin',
         'Kabin Kayu',
         'लकड़ी का केबिन',
         'Nhà gỗ',
         'Cabaña',
         'কাঠের কেবিন',
         'كابينة',
       ],
       h_town: [
         'Townhouse',
         'Rumah Kota',
         'टाउनहाउस',
         'Nhà phố',
         'Casa adosada',
         'শহুরে বাড়ি',
         'منزل مدينة',
       ],
       h_villa: ['Villa', 'Vila', 'विला', 'Biệt thự', 'Villa', 'ভিলা', 'فيلا'],
       h_tower: ['Tower', 'Menara', 'मीनार', 'Tháp', 'Torre', 'মিনার', 'برج'],
       h_pagoda: ['Pagoda', 'Pagoda', 'पगोडा', 'Chùa tháp', 'Pagoda', 'প্যাগোডা', 'معبد'],
       h_tiny: [
         'Tiny House',
         'Rumah Mungil',
         'छोटा घर',
         'Nhà tí hon',
         'Casa mini',
         'ছোট্ট বাড়ি',
         'بيت صغير',
       ],
       order: [
         'Build the part under it first!',
         'Pasang bagian di bawahnya dulu!',
         'पहले नीचे वाला हिस्सा लगाओ!',
         'Lắp phần bên dưới trước!',
         '¡Primero la parte de abajo!',
         'আগে নিচের অংশটা বসাও!',
         'ركّب الجزء السفلي أولاً!',
       ],
       new_best: [
         'New record!',
         'Rekor baru!',
         'नया रिकॉर्ड!',
         'Kỷ lục mới!',
         '¡Nuevo récord!',
         'নতুন রেকর্ড!',
         'رقم قياسي جديد!',
       ],
       coins: ['Coins', 'Koin', 'सिक्के', 'Xu', 'Monedas', 'কয়েন', 'عملات'],
       retry: [
         'Retry',
         'Coba lagi',
         'फिर कोशिश',
         'Thử lại',
         'Reintentar',
         'আবার চেষ্টা',
         'أعد المحاولة',
       ],
       neterr: [
         'Connection problem. Tap to retry.',
         'Masalah koneksi. Ketuk untuk coba lagi.',
         'कनेक्शन समस्या। टैप करो।',
         'Lỗi kết nối. Chạm để thử lại.',
         'Problema de conexión. Toca para reintentar.',
         'সংযোগে সমস্যা। আবার চেষ্টা করতে ট্যাপ করো।',
         'مشكلة اتصال. انقر لإعادة المحاولة.',
       ],
     };
     const RAR = {
       common: ['Common', 'Biasa', 'साधारण', 'Thường', 'Común', 'সাধারণ', 'عادي'],
       rare: ['Rare', 'Langka', 'दुर्लभ', 'Hiếm', 'Raro', 'দুর্লভ', 'نادر'],
       epic: ['Epic', 'Epik', 'एपिक', 'Sử thi', 'Épico', 'মহাকাব্যিক', 'ملحمي'],
       legendary: [
         'Legendary',
         'Legendaris',
         'महान',
         'Huyền thoại',
         'Legendario',
         'কিংবদন্তি',
         'أسطوري',
       ],
     };
     const RARCOL = {
       common: '#35b36b',
       rare: '#2f7bff',
       epic: '#8b5cff',
       legendary: '#ff9500',
     };
     const PETS = [
       {
         id: 0,
         r: 'common',
         c: '#6fd36f',
         n: [
           'Mini Dino',
           'Dino Mini',
           'मिनी डायनो',
           'Khủng long mini',
           'Mini dino',
           'মিনি ডাইনো',
           'ديناصور صغير',
         ],
       },
       {
         id: 1,
         r: 'common',
         c: '#f2b36b',
         n: [
           'Happy Hamster',
           'Hamster Ceria',
           'खुश हैम्स्टर',
           'Hamster vui vẻ',
           'Hámster feliz',
           'হাসিখুশি হ্যামস্টার',
           'هامستر سعيد',
         ],
       },
       {
         id: 2,
         r: 'common',
         c: '#ffd84d',
         n: [
           'Chubby Chick',
           'Anak Ayam Gembul',
           'गोल-मटोल चूज़ा',
           'Gà con mũm mĩm',
           'Pollito gordito',
           'গোলগাল ছানা',
           'صوص سمين',
         ],
       },
       {
         id: 3,
         r: 'rare',
         c: '#ff8ad8',
         n: [
           'Neon Bunny',
           'Kelinci Neon',
           'नियॉन खरगोश',
           'Thỏ neon',
           'Conejo neón',
           'নিয়ন খরগোশ',
           'أرنب نيون',
         ],
       },
       {
         id: 4,
         r: 'rare',
         c: '#ff8a3d',
         n: [
           'Pixel Fox',
           'Rubah Piksel',
           'पिक्सेल लोमड़ी',
           'Cáo pixel',
           'Zorro píxel',
           'পিক্সেল শেয়াল',
           'ثعلب بكسل',
         ],
       },
       {
         id: 5,
         r: 'rare',
         c: '#4a5d8c',
         n: [
           'Sparkle Penguin',
           'Penguin Kilau',
           'चमकीला पेंगुइन',
           'Chim cánh cụt',
           'Pingüino brillante',
           'ঝিলিক পেঙ্গুইন',
           'بطريق لامع',
         ],
       },
       {
         id: 6,
         r: 'epic',
         c: '#ffc93c',
         n: [
           'Golden Husky',
           'Husky Emas',
           'सुनहरा हस्की',
           'Husky vàng',
           'Husky dorado',
           'সোনালি হাস্কি',
           'هاسكي ذهبي',
         ],
       },
       {
         id: 7,
         r: 'epic',
         c: '#f4f4f4',
         n: [
           'Bouncy Panda',
           'Panda Melompat',
           'उछलता पांडा',
           'Gấu trúc nhún nhảy',
           'Panda saltarín',
           'লাফানো পান্ডা',
           'باندا قافز',
         ],
       },
       {
         id: 8,
         r: 'epic',
         c: '#7fd8ff',
         n: [
           'Robo Puppy',
           'Anjing Robot',
           'रोबो पिल्ला',
           'Cún robot',
           'Perrito robot',
           'রোবো কুকুরছানা',
           'جرو آلي',
         ],
       },
       {
         id: 9,
         r: 'legendary',
         c: '#ff6bd6',
         n: [
           'Rainbow Kitten',
           'Kucing Pelangi',
           'इंद्रधनुषी बिल्ली',
           'Mèo cầu vồng',
           'Gatito arcoíris',
           'রংধনু বিড়ালছানা',
           'قطة قوس قزح',
         ],
       },
       {
         id: 10,
         r: 'legendary',
         c: '#8b5cff',
         n: [
           'Crystal Dragon',
           'Naga Kristal',
           'क्रिस्टल ड्रैगन',
           'Rồng pha lê',
           'Dragón de cristal',
           'স্ফটিক ড্রাগন',
           'تنين كريستالي',
         ],
       },
       {
         id: 11,
         r: 'legendary',
         c: '#bfe8ff',
         n: [
           'Cloud Unicorn',
           'Unicorn Awan',
           'बादल यूनिकॉर्न',
           'Kỳ lân mây',
           'Unicornio nube',
           'মেঘ ইউনিকর্ন',
           'يونيكورن السحاب',
         ],
       },
     ];
     // French (index 7 in every table above)
     const FR_T = {
       play: 'JOUER',
       sub: 'Monte la maison de tes rêves !',
       rank: 'Scores',
       you: 'Toi',
       rkOff: 'Classement indispo. Réessaie plus tard',
       level: 'Niveau',
       loading: 'Chargement',
       ready: 'PRÊT !',
       tip1: 'Glisse les pièces sur le plan lumineux',
       tip2: 'Construis du bas vers le haut !',
       tip3: 'Pose vite pour faire un combo',
       tip4: 'Un œuf toutes les 5 maisons',
       tip5: 'Lâche au centre pour un Parfait',
       hint: 'Aide',
       shop: 'Atelier',
       settings: 'Réglages',
       sound: 'Son',
       music: 'Musique',
       showfps: 'Voir les FPS',
       topass: 'Encore {n} pour passer {u}',
       on: 'OUI',
       off: 'NON',
       language: 'Langue',
       resume: 'Reprendre',
       restart: 'Relancer',
       home: 'Menu',
       next: 'MAISON SUIVANTE',
       replay: 'Rejouer',
       paused: 'Pause',
       complete: 'Maison finie !',
       nice: 'Bien !',
       great: 'Génial !',
       amazing: 'Incroyable !',
       perfect: 'Parfait !',
       combo: 'Combo',
       time: 'Temps',
       target: 'Cible',
       s1: 'Construite',
       s2: 'Cible battue',
       s3: 'Sans erreur',
       drag: 'Glisse-moi sur la lumière !',
       magnet: 'Aimant',
       magnet_d: 'Aimant plus grand',
       hammer: 'Marteau d\'or',
       hammer_d: 'Plus d\'or par maison',
       clock: 'Horloge magique',
       clock_d: 'Plus de temps',
       lv: 'Nv',
       need: 'Manque {n}',
       egg: 'Œuf d\'animal !',
       tapegg: 'Tape pour ouvrir !',
       newpet: 'Nouvel ami !',
       dupe: 'Déjà à toi : +{n}',
       nextegg: 'Œuf dans {n} maisons',
       eggnow: 'Œuf prêt !',
       streak: 'Série 3 étoiles x{n}',
       daily: 'Cadeau du jour +{n}',
       buddies: 'Amis',
       ok: 'TOP !',
       ev_gold: 'Pièce dorée',
       ev_gold_d: 'Pièce dorée : x3 or',
       ev_rush: 'Express',
       ord_perfect: '{n} Parfaits',
       ord_combo: 'Combo x{n}',
       ord_speed: 'Finis en {n}',
       ord_ok: 'Commande OK !',
       ord_done: 'Client +{n}',
       ord_miss: 'Commande ratée',
       vib: 'Vibration',
       calm: 'Mouvement doux',
       tab_up: 'Bonus',
       tab_town: 'Ville',
       dc_flowers: 'Massifs',
       dc_flowers_d: 'De la couleur en ville',
       dc_lamps: 'Lampadaires',
       dc_lamps_d: 'Ils brillent la nuit',
       dc_fountain: 'Fontaine',
       dc_fountain_d: 'La grand-place',
       dc_windmill: 'Moulin',
       dc_windmill_d: 'Un repère sur la colline',
       dc_new: 'Ta ville est plus jolie !',
       daily_ready: '✨ MAISON DU JOUR · {n}',
       daily_candy: 'Chalet Bonbon',
       daily_snow: 'Cabane Neige',
       daily_tree: 'Cabane Arbre',
       daily_light: 'Phare',
       daily_house: 'Maison du jour',
       daily_done: 'Maison du jour finie !',
       daily_reward: 'Bonus du jour +{n}',
       daily_badge: 'Badge du jour',
       share_unavailable: 'Partage impossible pour l\'instant',
       share: 'Partager',
       share_title: 'Ma maison Blueprint Builder !',
       daily_share: 'J\'ai construit {n} et gagné {s} étoiles !',
       share_text: 'J\'ai construit la maison #{n} : {s} étoiles !',
       daily_bonus_tease: 'Finis : or + badge !',
       shutter: 'Clic !',
       mega: 'MÉGA MAISON',
       mega_d: 'Pièces dorées · x2 or · œuf garanti !',
       ev_rush_d: 'Cible courte, x1.5 or',
       ev_night: 'Nuit magique',
       ev_night_d: 'Lucioles et fenêtres qui brillent',
       ev_rainbow: 'Arc-en-ciel',
       ev_rainbow_d: 'Pièces colorées, x1.25',
       h_cottage: 'Chalet',
       h_cabin: 'Cabane',
       h_town: 'Pavillon',
       h_villa: 'Villa',
       h_tower: 'Tour',
       h_pagoda: 'Pagode',
       h_tiny: 'Mini maison',
       order: 'Pose d\'abord la pièce du dessous !',
       new_best: 'Record battu !',
       coins: 'Or',
       retry: 'Réessayer',
       neterr: 'Problème de connexion. Touche pour réessayer.',
     };
     const FR_RAR = {
       common: 'Commun',
       rare: 'Rare',
       epic: 'Épique',
       legendary: 'Légendaire',
     };
     const FR_PET = [
       'Mini dino',
       'Hamster joyeux',
       'Poussin dodu',
       'Lapin néon',
       'Renard pixel',
       'Pingouin brillant',
       'Husky doré',
       'Panda rebondi',
       'Chiot robot',
       'Chaton irisé',
       'Dragon de cristal',
       'Licorne nuage',
     ];
     for (const k in FR_T) if (T[k]) T[k][7] = FR_T[k];
     for (const k in FR_RAR) RAR[k][7] = FR_RAR[k];
     PETS.forEach((p, i) => (p.n[7] = FR_PET[i]));
     let LI = 0;
     function t(k, n) {
       const a = T[k];
       let s = a ? a[LI] || a[0] : k;
       if (n !== undefined) s = s.replace('{n}', '⁨' + n + '⁩');
       return s;
     }
     function detectLang() {
       try {
         const arr =
           navigator.languages && navigator.languages.length
             ? navigator.languages
             : [navigator.language || 'en'];
         for (const l0 of arr) {
           const l = String(l0).toLowerCase().split('-')[0];
           if (['in', 'ms', 'jv', 'su', 'id'].includes(l)) return 'id';
           if (['ur', 'fa', 'ar'].includes(l)) return 'ar';
           if (LANGS.includes(l)) return l;
         }
       } catch (e) {}
       return 'en';
     }
     // ============================================================
     // SAVE (versioned, sanitized, blocked until loaded)
     // ============================================================
     // Browser storage is forbidden in the Astrocade sandbox (dev guide); outside 'play' (edit mode, local QA) the save lives in session memory only.
     let memSave = null;
     function defSave() {
       return {
         v: 2,
         lang: null,
         langOrder: null,
         level: 0,
         coins: 0,
         stars: 0,
         up: { mag: 0, coin: 0, clock: 0 },
         pets: [],
         sfx: 1,
         mus: 1,
         fps: 0,
         streak: 0,
         lastDay: 0,
         seed: (Math.random() * 1e9) | 0,
         houses: 0,
         best: 0,
         decor: [],
         vib: 1,
         calm: 0,
         autoStarted: 0,
         dailyDoneDay: 0,
         dailyBadges: 0,
       };
     }
     let save = defSave();
     let saveLoaded = false;
     let saveT = null;
     let MODE = 'play';
     const N0 = (x, max) => clamp(Math.round(Number(x) || 0), 0, max === undefined ? 1e12 : max);
     function sanitize(d) {
       const s = defSave();
       if (!d || typeof d !== 'object') return s;
       if (typeof d.currentLevel === 'number' && d.v === undefined) {
         s.level = N0(d.currentLevel, 99999);
         s.coins = N0(d.totalCoins);
         if (Array.isArray(d.unlockedPets)) {
           d.unlockedPets.forEach((p) => {
             const nm = typeof p === 'string' ? p : p && p.name;
             const f = PETS.find((q) => q.n[0] === nm);
             if (f && !s.pets.includes(f.id)) s.pets.push(f.id);
           });
         }
         if (d.isMuted) s.sfx = s.mus = 0;
         s.autoStarted = s.level || s.coins ? 1 : 0;
         return s;
       }
       s.level = N0(d.level, 99999);
       s.coins = N0(d.coins);
       s.stars = N0(d.stars);
       s.houses = N0(d.houses);
       s.streak = N0(d.streak, 999);
       s.lastDay = N0(d.lastDay);
       s.best = N0(d.best, 99999);
       if (d.seed !== undefined) s.seed = N0(d.seed, 2e9);
       if (d.up && typeof d.up === 'object') {
         s.up.mag = N0(d.up.mag, 500);
         s.up.coin = N0(d.up.coin, 500);
         s.up.clock = N0(d.up.clock, 500);
       }
       if (Array.isArray(d.pets))
         s.pets = [...new Set(d.pets.map((x) => N0(x, PETS.length - 1)))];
       s.sfx = d.sfx === 0 ? 0 : 1;
       s.mus = d.mus === 0 ? 0 : 1;
       s.fps = d.fps === 1 ? 1 : 0;
       s.vib = d.vib === 0 ? 0 : 1;
       s.calm = d.calm === 1 ? 1 : 0;
       s.dailyDoneDay = N0(d.dailyDoneDay, 1e9);
       s.dailyBadges = N0(d.dailyBadges, 1e6);
       const progressed = !!(s.level || s.houses || s.stars || s.best || s.coins);
       s.autoStarted = d.autoStarted === 1 || progressed ? 1 : 0;
       s.decor = window.BBX ? window.BBX.sanitizeDecor(d.decor) : [];
       // Portuguese left the set for Bengali (audience data 2026-10-04): keep the player's own choice and chip order
       if (d.lang === 'pt') d.lang = 'bn';
       if (Array.isArray(d.langOrder))
         d.langOrder = d.langOrder.map((l) => (l === 'pt' ? 'bn' : l));
       // French joined the set: older saves keep their order and get it at the end
       if (Array.isArray(d.langOrder) && !d.langOrder.includes('fr')) d.langOrder = [...d.langOrder, 'fr'];
       if (LANGS.includes(d.lang)) s.lang = d.lang;
       if (
         Array.isArray(d.langOrder) &&
         d.langOrder.length === LANGS.length &&
         LANGS.every((l) => d.langOrder.includes(l))
       )
         s.langOrder = d.langOrder.slice();
       return s;
     }
     async function loadSave() {
       let d = null;
       try {
         const l = LIB();
         if (l && l.getUserGameState && MODE === 'play') {
           const r = await withTimeout(l.getUserGameState(), 5000);
           d = r && (r.state !== undefined ? r.state : r);
         } else {
           d = memSave;
         }
       } catch (e) {
         log('load fail ' + (e && e.message));
       }
       save = sanitize(d);
       if (!save.lang) {
         save.lang = detectLang();
       }
       if (!save.langOrder) {
         save.langOrder = [save.lang, ...LANGS.filter((l) => l !== save.lang)];
       }
       if (save.langOrder[0] !== save.lang) {
         save.langOrder = [save.lang, ...save.langOrder.filter((l) => l !== save.lang)];
       }
       saveLoaded = true;
     }
     function persist(now) {
       if (!saveLoaded) return;
       clearTimeout(saveT);
       const go = () => {
         try {
           const l = LIB();
           if (l && l.saveUserGameState && MODE === 'play') {
             const p = l.saveUserGameState(JSON.parse(JSON.stringify(save)));
             if (p && p.catch) p.catch((e) => log('save fail ' + e));
           } else {
             memSave = JSON.parse(JSON.stringify(save));
           }
         } catch (e) {
           log('save err ' + e);
         }
       };
       if (now) go();
       else saveT = setTimeout(go, 700);
     }
     window.addEventListener('pagehide', () => persist(true));
     // ============================================================
     // SIM CLIENT — starts the sim worker (src/worker/*, inline <script type="text/plain" id="simsrc">) from a Blob URL,
     // then a data: URL; when neither runs (or window.__noWorker is set by QA) the same SIM source runs on the main thread.
     // Off-main jobs: level generation (prefetched one level ahead) and the BGM pre-render (audio DSP).
     // ============================================================
     const simSrc = document.getElementById('simsrc').textContent;
     const simStat = { mode: 'none', sent: 0, got: 0, rt: [], lvHit: 0, lvMiss: 0, music: 0 };
     const simCb = new Map();
     let simW = null,
       simLocal = null,
       simSeq = 0;
     function localSim() {
       if (!simLocal) simLocal = new Function(simSrc + '\nreturn SIM;')();
       return simLocal;
     }
     function simFallback(why) {
       if (simW) {
         try {
           simW.terminate();
         } catch (_) {}
       }
       simW = null;
       simStat.mode = 'main';
       log('sim worker off (' + why + '): main-thread fallback');
       const pend = [...simCb.values()];
       simCb.clear();
       pend.forEach((p) => p.res(localSim().handle(p.msg).reply));
     }
     function simStart() {
       if (simW || simStat.mode === 'main') return;
       if (window.__noWorker || typeof Worker === 'undefined') return simFallback('unavailable');
       const urls = [];
       try {
         urls.push(URL.createObjectURL(new Blob([simSrc], { type: 'text/javascript' })));
       } catch (_) {}
       urls.push('data:text/javascript;charset=utf-8,' + encodeURIComponent(simSrc));
       for (const u of urls) {
         try {
           const w = new Worker(u);
           w.onmessage = (e) => {
             const p = simCb.get(e.data && e.data.id);
             if (!p) return;
             simCb.delete(e.data.id);
             simStat.got++;
             if (simStat.rt.length < 200) simStat.rt.push(performance.now() - p.t);
             p.res(e.data);
           };
           w.onerror = (e) => simFallback('error ' + ((e && e.message) || ''));
           simW = w;
           simStat.mode = u.startsWith('blob:') ? 'blob' : 'data';
           return;
         } catch (_) {}
       }
       simFallback('blocked');
     }
     // simCall(msg) -> Promise(reply); never rejects (the fallback answers when the worker dies)
     function simCall(msg) {
       msg.id = ++simSeq;
       return new Promise((res) => {
         if (!simW) return res(localSim().handle(msg).reply);
         simCb.set(msg.id, { msg, res, t: performance.now() });
         simStat.sent++;
         simW.postMessage(msg);
       });
     }
     // ---------- textures: albedo detail + normal map per surface family, generated in the worker ----------
     const TEX = {};
     const TEX_FAM = {
       wall: 'plaster',
       wall2: 'plaster',
       trim: 'plaster',
       roof: 'shingle',
       base: 'brick',
       chim: 'brick',
       door: 'wood',
     };
     async function loadTextures() {
       const r = await simCall({ type: 'tex' });
       const aniso = Math.min(4, renderer.capabilities.getMaxAnisotropy());
       const mk = (px, n, srgb) => {
         const tx = new THREE.DataTexture(px, n, n, THREE.RGBAFormat);
         tx.wrapS = tx.wrapT = THREE.RepeatWrapping;
         tx.magFilter = THREE.LinearFilter;
         tx.minFilter = THREE.LinearMipmapLinearFilter;
         tx.generateMipmaps = true;
         tx.anisotropy = aniso;
         tx.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
         tx.needsUpdate = true;
         return tx;
       };
       ((r && r.t) || []).forEach(
         (x) => (TEX[x.name] = { map: mk(x.alb, x.n, true), nrm: mk(x.nrm, x.n, false) })
       );
       simStat.tex = Object.keys(TEX).length;
       if (ground && TEX.grass) {
         const gm = ground.material;
         gm.map = TEX.grass.map.clone();
         gm.map.repeat.set(70, 70);
         gm.normalMap = TEX.grass.nrm.clone();
         gm.normalMap.repeat.set(70, 70);
         gm.needsUpdate = true;
       }
     }
     // textured Lambert for a surface family. The textures are SHARED (never cloned, never disposed): the tiling scale
     // lives in the geometry UVs (50-geometry.js, TEX_TILE), so a new level uploads no texture and compiles no shader.
     function texMat(fam, opts) {
       const m = new THREE.MeshLambertMaterial(opts),
         T = TEX[fam];
       if (!T) return m;
       m.map = T.map;
       m.normalMap = T.nrm;
       m.normalScale.set(0.8, 0.8);
       return m;
     }
     // ---------- levels: generated in the worker one level ahead; a miss computes the same pure code locally ----------
     const lvReady = new Map(),
       lvAsk = new Map();
     // rubber band (PC row 4): two weak houses in a row (1 star) give the next level 20 % more par time; a 3-star run of
     // three tightens it by 5 %, so the player stays slightly ahead without noticing. Session only.
     const recentStars = [];
     function levelEase() {
       const r = recentStars.slice(-3);
       if (r.length >= 2 && r.slice(-2).every((s) => s <= 1)) return 1.2;
       if (r.length === 3 && r.every((s) => s === 3)) return 0.95;
       return 1;
     }
     const lvKey = (idx) => idx + '|' + save.seed + '|' + save.up.clock + '|' + levelEase();
     const lvParams = () => ({
       seed: save.seed,
       clock: save.up.clock,
       thN: TH.length,
       ease: levelEase(),
     });
     function prefetchLevel(idx) {
       const k = lvKey(idx);
       if (lvReady.has(k)) return Promise.resolve();
       if (lvAsk.has(k)) return lvAsk.get(k);
       const p = simCall(Object.assign({ type: 'level', idx }, lvParams())).then((r) => {
         lvAsk.delete(k);
         if (r && r.L) lvReady.set(k, r.L);
         if (lvReady.size > 6) lvReady.delete(lvReady.keys().next().value);
       });
       lvAsk.set(k, p);
       return p;
     }
     function levelReady(idx) {
       return withTimeout(prefetchLevel(idx), 1500).catch(() => {});
     }
     function genLevel(idx) {
       const k = lvKey(idx);
       let L = lvReady.get(k);
       if (L) {
         lvReady.delete(k);
         simStat.lvHit++;
       } else {
         L = localSim().genLevel(idx, lvParams());
         simStat.lvMiss++;
       }
       L.theme = TH[L.themeIdx] || TH[0];
       // Mega Build (src/mega.js): every 10th house — golden pieces, more time, x2 coins, guaranteed egg
       if (window.BBX && window.BBX.isMega(idx) && !L.mega) {
         L.mega = true;
         L.par = Math.round(L.par * window.BBX.MEGA.parMul);
         for (const i of window.BBX.megaGoldSlots(L.slots, window.BBX.MEGA.gold, idx + 1)) L.slots[i].gold = true;
       }
       prefetchLevel(idx + 1);
       prefetchLevel(idx);
       return L;
     }
     // ============================================================
     // FTUE LOG (quality-mandate 0x) — window.__ftue = { t0, ev: [[ms since the first tap, name, data?]] } for
     // tools/ftue/audit.mjs (same contract as skills/astrocade-proven-recipes/references/ftue-kit.js makeFtue).
     // Also the rival line of the level-complete card: the next real player above you on the global board.
     // ============================================================
     const FT = (window.__ftue = { t0: null, ev: [] }),
       ftLast = {};
     function ftue(name, data) {
       const n = performance.now();
       if (name === 'start') {
         if (FT.t0 !== null) return;
         FT.t0 = n;
       }
       if (FT.t0 === null) return;
       const ms = Math.max(0, Math.round(n - FT.t0));
       if (name === 'action') {
         if (ftLast.action !== undefined && ms - ftLast.action < 250) return;
         ftLast.action = ms;
       }
       if (name === 'tip') {
         if (ftLast['tip' + data]) return; /* each tip once per session */
         ftLast['tip' + data] = 1;
       }
       if (FT.ev.length >= 3000)
         FT.ev.splice(
           Math.max(
             0,
             FT.ev.findIndex((e) => e[1] === 'action')
           ),
           1
         );
       FT.ev.push(data === undefined ? [ms, name] : [ms, name, data]);
     }
     // rival = the lowest real score above mine in the fetched entries (names + pictures, quality-mandate 0ag)
     let rivalBoard = null;
     function rivalAbove(myScore) {
       const ent = (rivalBoard && rivalBoard.entries) || [];
       let best = null;
       for (const e of ent)
         if ((e.score || 0) > myScore && (!best || e.score < best.score)) best = e;
       return best;
     }
     function fetchBoard() {
       try {
         const l = LIB();
         if (!l || !l.getTopNEntriesFromLeaderboard) return;
         withTimeout(l.getTopNEntriesFromLeaderboard(50), 5000)
           .then((r) => {
             if (r && r.entries) {
               rivalBoard = r;
               renderHudRival();
             }
           })
           .catch(() => {});
       } catch (e) {}
     }
     function renderHudRival() {
       const el = $('hRival');
       if (!el) return;
       const r = rivalAbove(save.stars);
       el.hidden = !r;
       if (!r) return;
       const nm = cleanName(r.username);
       if (el._who === nm + r.score + save.stars) return;
       el._who = nm + r.score + save.stars;
       el.innerHTML = '';
       el.appendChild(avatarEl(nm, r.profilePicture));
       const s = document.createElement('span');
       s.textContent = t('topass', Math.round(r.score - save.stars + 1)).replace('{u}', nm);
       el.appendChild(s);
     }
     function renderRival() {
       const el = $('cRival');
       if (!el) return false;
       el.innerHTML = '';
       const r = rivalAbove(save.stars);
       if (!r) {
         el.hidden = true;
         return false;
       }
       el.hidden = false;
       const nm = cleanName(r.username);
       el.appendChild(avatarEl(nm, r.profilePicture));
       const s = document.createElement('span');
       s.innerHTML = ico('star') + ' ';
       s.appendChild(
         document.createTextNode(
           t('topass', Math.round(r.score - save.stars + 1)).replace('{u}', nm)
         )
       );
       el.appendChild(s);
       return true;
     }
     // ============================================================
     // ICONS — hand-made inline SVG (no emoji: glyphs differ per OS, quality-mandate 0k)
     // ico(name) returns markup; petIco(pd) draws the pet's head in its own colour
     // ============================================================
     const ICO_P = {
       hammer:
         '<path d="M3 7l5-4 3 3-2 2 9 9-2 2-9-9-2 2z" fill="#ffd23a" stroke="#5a3a10" stroke-width="1.2" stroke-linejoin="round"/>',
       gear: '<circle cx="12" cy="12" r="4" fill="none" stroke="currentColor" stroke-width="2.4"/><path d="M12 2v4M12 18v4M2 12h4M18 12h4M5 5l3 3M16 16l3 3M5 19l3-3M16 8l3-3" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>',
       star: '<path d="M12 2l3 6.5 7 .8-5.2 4.8 1.5 7L12 17.6 5.7 21.1l1.5-7L2 9.3l7-.8z" fill="#ffd23a" stroke="#a86a00" stroke-width="1.2" stroke-linejoin="round"/>',
       replay:
         '<path d="M19 12a7 7 0 1 1-2.1-5" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/><path d="M18 2v6h-6" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>',
       home: '<path d="M3 11l9-8 9 8v10h-6v-6H9v6H3z" fill="#fff" stroke="#2a3a66" stroke-width="1.2" stroke-linejoin="round"/>',
       sound:
         '<path d="M3 9h4l5-4v14l-5-4H3z" fill="currentColor"/><path d="M15 8a5 5 0 0 1 0 8M18 5a9 9 0 0 1 0 14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
       music:
         '<path d="M9 18V5l11-2v13" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/><circle cx="6.5" cy="18" r="3" fill="currentColor"/><circle cx="17.5" cy="16" r="3" fill="currentColor"/>',
       fire: '<path d="M12 2c1 4 6 6 6 12a6 6 0 0 1-12 0c0-3 2-5 3-6 0 2 1 3 2 3 0-4-1-6 1-9z" fill="#ff7a1a" stroke="#a83a00" stroke-width="1"/><path d="M12 13c1 2 3 3 3 5a3 3 0 0 1-6 0c0-2 2-3 3-5z" fill="#ffd23a"/>',
       egg: '<path d="M12 2c4 0 7 7 7 12a7 7 0 0 1-14 0c0-5 3-12 7-12z" fill="#fff6dc" stroke="#b08a4a" stroke-width="1.2"/><path d="M7 13l2 2 3-3 3 3 2-2" fill="none" stroke="#e8a33a" stroke-width="1.4" stroke-linejoin="round"/>',
       sparkle:
         '<path d="M12 1l2.5 8.5L23 12l-8.5 2.5L12 23l-2.5-8.5L1 12l8.5-2.5z" fill="#ffe46a"/>',
       bolt: '<path d="M13 1L4 14h7l-2 9 9-13h-7z" fill="#ffd23a" stroke="#a86a00" stroke-width="1" stroke-linejoin="round"/>',
       camera: '<path d="M4 7h3l1.5-2h7L17 7h3a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V8a1 1 0 0 1 1-1z" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="13" r="4" fill="none" stroke="currentColor" stroke-width="2"/>',
       moon: '<path d="M15 2a10 10 0 1 0 7 15A8 8 0 0 1 15 2z" fill="#cfd8ff" stroke="#5a66aa" stroke-width="1"/>',
       rainbow:
         '<path d="M2 18a10 10 0 0 1 20 0" fill="none" stroke="#ff4a4a" stroke-width="2.4"/><path d="M5 18a7 7 0 0 1 14 0" fill="none" stroke="#ffd23a" stroke-width="2.4"/><path d="M8 18a4 4 0 0 1 8 0" fill="none" stroke="#3ac46a" stroke-width="2.4"/>',
       target:
         '<circle cx="12" cy="12" r="9" fill="#fff" stroke="#e23a3a" stroke-width="2.4"/><circle cx="12" cy="12" r="5" fill="none" stroke="#e23a3a" stroke-width="2.4"/><circle cx="12" cy="12" r="1.8" fill="#e23a3a"/>',
       gift: '<rect x="3" y="9" width="18" height="12" rx="1.5" fill="#ff5a8a"/><rect x="2" y="6" width="20" height="4" rx="1" fill="#ff7aa6"/><path d="M12 6v15" stroke="#ffd23a" stroke-width="3"/><path d="M12 6c-2-4-6-4-5-1s5 1 5 1 4 2 5-1-3-3-5 1" fill="none" stroke="#ffd23a" stroke-width="1.8"/>',
       magnet:
         '<path d="M5 3h4v9a3 3 0 0 0 6 0V3h4v9a7 7 0 0 1-14 0z" fill="#e23a3a"/><path d="M5 3h4v4H5zM15 3h4v4h-4z" fill="#dfe6f2"/>',
       bulb: '<path d="M12 2a7 7 0 0 1 4 12.7V17H8v-2.3A7 7 0 0 1 12 2z" fill="#ffe46a" stroke="#a87a00" stroke-width="1.2"/><path d="M9 19h6M10 22h4" stroke="#fff" stroke-width="2" stroke-linecap="round"/>',
       hand: '<path d="M9 11V3.5a1.5 1.5 0 0 1 3 0V10h.5V8.5a1.5 1.5 0 0 1 3 0V11h.5v-1a1.5 1.5 0 0 1 3 0v6a7 7 0 0 1-7 7h-1a6 6 0 0 1-5-3l-3-5a1.5 1.5 0 0 1 2.4-1.8L9 15z" fill="#fff" stroke="#2a3a66" stroke-width="1.2" stroke-linejoin="round"/>',
       play: '<path d="M7 4l13 8-13 8z" fill="#fff" stroke="#2a3a66" stroke-width="1.2" stroke-linejoin="round"/>',
       pause:
         '<rect x="6" y="4" width="4.5" height="16" rx="1" fill="currentColor"/><rect x="13.5" y="4" width="4.5" height="16" rx="1" fill="currentColor"/>',
       clock:
         '<circle cx="12" cy="13" r="8.5" fill="#fff" stroke="#2a3a66" stroke-width="1.6"/><path d="M12 8v5l3 2" fill="none" stroke="#2a3a66" stroke-width="2" stroke-linecap="round"/><path d="M9 2h6" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/>',
       gauge:
         '<path d="M3 17a9 9 0 0 1 18 0" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/><path d="M12 17l5-6" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/><circle cx="12" cy="17" r="2" fill="currentColor"/>',
       close:
         '<path d="M5 5l14 14M19 5L5 19" stroke="currentColor" stroke-width="3.2" stroke-linecap="round"/>',
     };
     function ico(n, cls) {
       return (
         '<svg class="ico' +
         (cls ? ' ' + cls : '') +
         '" viewBox="0 0 24 24" aria-hidden="true">' +
         (ICO_P[n] || '') +
         '</svg>'
       );
     }
     // pet head: ear shape per species (round / pointy / long / spikes), body colour from PETS[i].c
     function petIco(pd) {
       const c = pd.c || '#9ad',
         k =
           [3, 0, 3, 2, 1, 0, 1, 0, 0, 1, 3, 2][pd.id] ||
           0; /* dino, hamster, chick, bunny, fox, penguin, husky, panda, robot, cat, dragon, unicorn */
       const ears = [
         '<circle cx="6" cy="6" r="3.2" fill="' +
           c +
           '"/><circle cx="18" cy="6" r="3.2" fill="' +
           c +
           '"/>',
         '<path d="M4 10L5 2l6 5zM20 10l-1-8-6 5z" fill="' + c + '"/>',
         '<path d="M7 9C6 4 6 1 8 1s2 4 2 8zM17 9c1-5 1-8-1-8s-2 4-2 8z" fill="' + c + '"/>',
         '<path d="M6 7l2-6 2 5 2-5 2 5 2-5 2 6z" fill="' + c + '"/>',
       ][k];
       return (
         '<svg class="ico pet" viewBox="0 0 24 24" aria-hidden="true">' +
         ears +
         '<circle cx="12" cy="14" r="8.5" fill="' +
         c +
         '" stroke="rgba(0,0,0,.35)" stroke-width="1"/>' +
         '<circle cx="9" cy="13" r="1.6" fill="#1a1a2a"/><circle cx="15" cy="13" r="1.6" fill="#1a1a2a"/>' +
         '<circle cx="9.5" cy="12.4" r=".5" fill="#fff"/><circle cx="15.5" cy="12.4" r=".5" fill="#fff"/>' +
         '<path d="M10 17q2 1.6 4 0" fill="none" stroke="#1a1a2a" stroke-width="1.2" stroke-linecap="round"/></svg>'
       );
     }
     const esc = (s) => String(s).replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt(0) + ';');
     const EV_ICO = { gold: 'sparkle', rush: 'bolt', night: 'moon', rainbow: 'rainbow' };
     // ============================================================
     // AUDIO — Web Audio synth SFX + BGM stems pre-rendered in the sim worker
     // ============================================================
     const AU = {
       ctx: null,
       master: null,
       sfx: null,
       mus: null,
       started: false,
       intensity: 0,
       next: 0,
       step: 0,
       bar: 0,
       prog: 0,
       timer: null,
       night: false,
     };
     // creator settings from game_config.json (Astrocade gameConfig): settings.volume 0..1, settings.muted
     function masterGainFromConfig() {
       const gs = (window.gameConfig && window.gameConfig.settings) || {};
       const vol = gs.muted
         ? 0
         : clamp(Number(gs.volume === undefined ? 1 : gs.volume) || 0, 0, 1);
       return 0.9 * vol;
     }
     // live change from the Game Config panel: store the value, then ramp the master gain
     // creator tuning (game_config.json "tuning", sanitized by src/tuning.js published as window.BBX)
     const TUN_FALLBACK = { coinMul: 1, parMul: 1, magnetMul: 1, eggLuck: 1, shake: 1, haptics: true };
     function TUN() {
       try {
         return window.BBX ? window.BBX.readTuning(window.gameConfig) : TUN_FALLBACK;
       } catch (e) {
         return TUN_FALLBACK;
       }
     }
     function setTuning(key, value) {
       const cfg = window.gameConfig;
       if (!cfg) return;
       cfg.tuning = cfg.tuning || {};
       cfg.tuning[key] = value;
       if (key === 'parMul' && G.lv) updHudTimer();
     }
     // phone vibration, keyed off the same cue names as the SFX (works even with SFX muted)
     function hap(name, a, b) {
       try {
         if (MODE === 'edit' || !window.BBX || !window.lib || !window.lib.haptics) return;
         if (!TUN().haptics || !save.vib) return;
         const e = window.BBX.hapticFor(name, a, b);
         if (e) window.lib.haptics.play(e);
       } catch (e) {}
     }
     function petPerk() {
       return window.BBX ? window.BBX.petBonus(save.pets, PETS) : 0;
     }
     function buddiesLabel() {
       const b = Math.round(petPerk() * 100);
       return (
         t('buddies') + ' (' + save.pets.length + '/' + PETS.length + ')' + (b > 0 ? '  🐾 +' + b + '% 🪙' : '')
       );
     }
     function setCreatorSetting(key, value) {
       const cfg = window.gameConfig;
       if (cfg) {
         cfg.settings = cfg.settings || {};
         cfg.settings[key] = value;
       }
       if (AU.master && AU.ctx)
         AU.master.gain.setTargetAtTime(masterGainFromConfig(), AU.ctx.currentTime, 0.02);
     }
     function audioInit() {
       if (AU.ctx) return;
       try {
         const C = window.AudioContext || window.webkitAudioContext;
         if (!C) return;
         const c = new C();
         AU.ctx = c;
         const comp = c.createDynamicsCompressor();
         comp.threshold.value = -14;
         comp.ratio.value = 4;
         comp.connect(c.destination);
         AU.master = c.createGain();
         AU.master.gain.value = masterGainFromConfig();
         AU.master.connect(comp);
         AU.sfx = c.createGain();
         AU.sfx.gain.value = save.sfx ? 1 : 0;
         AU.sfx.connect(AU.master);
         AU.mus = c.createGain();
         AU.mus.gain.value = save.mus ? 0.34 : 0;
         AU.mus.connect(AU.master);
         musicRequest();
         sfxRequest();
       } catch (e) {
         reportErr('audio', e);
       }
     }
     function audioUnlock() {
       try {
         audioInit();
         if (!AU.ctx) return;
         if (AU.ctx.state === 'suspended') AU.ctx.resume();
         if (!AU.started) {
           AU.started = true;
           musicStart();
         }
       } catch (e) {}
     }
     function setSfx(on) {
       save.sfx = on ? 1 : 0;
       if (AU.sfx && AU.ctx) AU.sfx.gain.setTargetAtTime(on ? 1 : 0, AU.ctx.currentTime, 0.02);
       persist();
     }
     function setMus(on) {
       save.mus = on ? 1 : 0;
       if (AU.mus && AU.ctx) AU.mus.gain.setTargetAtTime(on ? 0.34 : 0, AU.ctx.currentTime, 0.1);
       persist();
     }
     // SFX: clips pre-rendered in the sim worker (src/worker/25-sfx.js); one buffer source per sound, +-3 % pitch
     // variation, 40 ms minimum gap per sound. play(name, a, b) keeps the old call shape: snap(k, perfect), star(i), crack(k).
     const SFX_SR = 22050;
     const SFX_BUF = {};
     const SFX_DUCK = { complete: 1.6, hatch: 1.2 };
     function sfxRequest() {
       simCall({ type: 'sfx', sr: SFX_SR }).then((r) => {
         if (!r || !r.clips || !AU.ctx) return;
         for (const k in r.clips) {
           const a = r.clips[k],
             b = AU.ctx.createBuffer(1, a.length, r.sr);
           b.copyToChannel(a, 0);
           SFX_BUF[k] = b;
         }
         simStat.sfx = Object.keys(SFX_BUF).length;
       });
     }
     function sfxKey(name, a, b) {
       if (name === 'snap') return 'snap' + Math.max(0, Math.min(13, a | 0)) + (b ? 'p' : '');
       if (name === 'star') return 'star' + Math.max(0, Math.min(2, a | 0));
       if (name === 'crack') return 'crack' + Math.max(1, Math.min(3, a | 0));
       return name;
     }
     const sfxLast = {};
     function play(name, a, b) {
       hap(name, a, b);
       if (!AU.ctx || !save.sfx) return;
       const now = AU.ctx.currentTime;
       if (sfxLast[name] !== undefined && now - sfxLast[name] < 0.04)
         return; /* per-SFX minimum gap */
       sfxLast[name] = now;
       const buf = SFX_BUF[sfxKey(name, a, b)];
       if (!buf) return;
       try {
         const s = AU.ctx.createBufferSource();
         s.buffer = buf;
         s.playbackRate.value =
           name === 'snap' || name === 'star' ? 1 : 0.97 + Math.random() * 0.06;
         s.connect(AU.sfx);
         const delay =
           (name === 'whoosh' || name === 'coin') && typeof a === 'number'
             ? a
             : 0; /* whoosh(d) / coin(d) */
         s.start(now + delay);
         if (SFX_DUCK[name]) duck(SFX_DUCK[name]);
       } catch (e) {}
     }
     // ambience: soft synthesized birdsong by day, crickets on night levels (scheduled sparsely, src/town.js ambienceGap)
     let ambT = 3;
     function ambTick(dt) {
       if (!AU.ctx || !AU.sfx || !save.sfx || G.paused || document.hidden) return;
       if (G.state !== 'play' && G.state !== 'title') return;
       ambT -= dt;
       if (ambT > 0) return;
       const night = !!AU.night;
       ambT = window.BBX ? window.BBX.ambienceGap(Math.random(), night) : 4;
       try {
         const c = AU.ctx,
           t0 = c.currentTime + 0.02;
         const pan = c.createStereoPanner ? c.createStereoPanner() : null;
         const out = c.createGain();
         out.gain.value = night ? 0.035 : 0.045;
         if (pan) {
           pan.pan.value = Math.random() * 1.6 - 0.8;
           out.connect(pan);
           pan.connect(AU.sfx);
         } else out.connect(AU.sfx);
         const notes = night ? 3 + ((Math.random() * 3) | 0) : 2 + ((Math.random() * 4) | 0);
         const base = night ? 4300 + Math.random() * 500 : 2400 + Math.random() * 1600;
         for (let i = 0; i < notes; i++) {
           const o = c.createOscillator(),
             g = c.createGain();
           const st = t0 + i * (night ? 0.07 : 0.11 + Math.random() * 0.05),
             len = night ? 0.04 : 0.07 + Math.random() * 0.05;
           o.type = night ? 'square' : 'sine';
           o.frequency.setValueAtTime(base * (night ? 1 : 0.85), st);
           if (!night) o.frequency.exponentialRampToValueAtTime(base * (1.1 + Math.random() * 0.3), st + len);
           g.gain.setValueAtTime(0.0001, st);
           g.gain.exponentialRampToValueAtTime(night ? 0.5 : 1, st + 0.012);
           g.gain.exponentialRampToValueAtTime(0.0001, st + len);
           o.connect(g);
           g.connect(out);
           o.start(st);
           o.stop(st + len + 0.02);
         }
         setTimeout(() => {
           try {
             out.disconnect();
             pan && pan.disconnect();
           } catch (e) {}
         }, 2000);
       } catch (e) {}
     }
     function duck(sec) {
       if (!AU.ctx) return;
       const g = AU.mus.gain,
         t0 = AU.ctx.currentTime,
         base = save.mus ? 0.34 : 0;
       g.cancelScheduledValues(t0);
       g.setValueAtTime(g.value, t0);
       g.linearRampToValueAtTime(base * 0.35, t0 + 0.05);
       g.linearRampToValueAtTime(base, t0 + sec);
     }
     // BGM: chill pentatonic lo-fi, 3 progressions rotating every 8 bars. The loops are pre-rendered in the sim worker
     // (src/worker/20-music.js) as stems; here only 4 buffer sources per 20 s loop are scheduled, and the stem gains
     // follow build progress (AU.intensity) and night levels (AU.night). No audio nodes per beat.
     const MUS_SR = 22050;
     const MUS = { stems: [], g: null, cur: -1, timer: null };
     function musicRequest() {
       for (let p = 0; p < 3; p++)
         simCall({ type: 'music', p, sr: MUS_SR }).then((r) => {
           if (!r || !r.m || !AU.ctx) return;
           const m = r.m,
             c = AU.ctx,
             mk = (a) => {
               const b = c.createBuffer(1, a.length, m.sr);
               b.copyToChannel(a, 0);
               return b;
             };
           MUS.stems[m.p] = {
             base: mk(m.base),
             arp: mk(m.arp),
             hat: mk(m.hat),
             snr: mk(m.snr),
             dur: m.base.length / m.sr,
           };
           simStat.music++;
         });
     }
     function musicStart() {
       if (!AU.ctx || MUS.timer) return;
       const c = AU.ctx;
       MUS.g = {};
       ['base', 'arp', 'hat', 'snr'].forEach((k) => {
         const g = c.createGain();
         g.gain.value = 0;
         g.connect(AU.mus);
         MUS.g[k] = g;
       });
       AU.next = 0;
       MUS.timer = setInterval(musicTick, 250);
     }
     function musicTick() {
       try {
         const c = AU.ctx;
         if (!c || c.state !== 'running') return;
         const I = AU.intensity,
           nightK = AU.night ? 0.7 : 1,
           tNow = c.currentTime;
         MUS.g.base.gain.setTargetAtTime(nightK, tNow, 0.3);
         MUS.g.arp.gain.setTargetAtTime(0.6 + 0.4 * I, tNow, 0.3);
         MUS.g.hat.gain.setTargetAtTime(I > 0.25 ? I : 0, tNow, 0.3);
         MUS.g.snr.gain.setTargetAtTime(I > 0.6 ? 1 : 0, tNow, 0.3);
         if (AU.next && AU.next > tNow + 0.6) return;
         // next progression that is ready (rotation 0 -> 1 -> 2), else repeat the current one
         let p = (MUS.cur + 1) % 3;
         if (!MUS.stems[p]) p = MUS.stems[MUS.cur] ? MUS.cur : MUS.stems.findIndex(Boolean);
         const st = MUS.stems[p];
         if (!st) return;
         const at = Math.max(AU.next, tNow + 0.05);
         ['base', 'arp', 'hat', 'snr'].forEach((k) => {
           const s = c.createBufferSource();
           s.buffer = st[k];
           s.connect(MUS.g[k]);
           s.start(at);
         });
         MUS.cur = p;
         AU.next = at + st.dur;
       } catch (e) {}
     }
     // ============================================================
     // FEEDBACK — one row of juice per hit class (Players' Choice rows 20-22, 24). Power-gated: a bigger event gets
     // a longer hitstop, then a slow-mo ramp through ONE time-scale gate (fxTimeScale), more shake and FOV punch.
     // Combo ladder: label + colour per step; play() keeps a 40 ms minimum gap per SFX.
     // ============================================================
     const FEEDBACK = {
       snap: { stop: 0.045, slow: 0, shake: 0.35, fov: 0.6 },
       combo: { stop: 0.055, slow: 0, shake: 0.45, fov: 0.8 },
       perfect: { stop: 0.075, slow: 0.22, shake: 0.55, fov: 1 },
       gold: { stop: 0.09, slow: 0.3, shake: 0.7, fov: 1.1 },
       complete: { stop: 0.12, slow: 0.55, shake: 1, fov: 1.4 },
     };
     const COMBO_LADDER = [
       { n: 8, k: 'amazing', c: 'c8' },
       { n: 5, k: 'amazing', c: 'c5' },
       { n: 3, k: 'great', c: 'c3' },
       { n: 2, k: 'nice', c: 'c2' },
     ];
     const comboStep = (n) => COMBO_LADDER.find((s) => n >= s.n) || null;
     function fx(kind) {
       const f = FEEDBACK[kind];
       G.hitStop = Math.max(G.hitStop, f.stop);
       G.slow = Math.max(G.slow || 0, f.slow);
       G.slowLen = Math.max(G.slow, 0.001);
       const calmK = save.calm ? 0.25 : 1; /* player "Calm motion" setting */
       G.shake = Math.min(1, G.shake + f.shake * TUN().shake * calmK);
       G.fovPunch = Math.max(G.fovPunch || 0, f.fov * calmK);
     }
     // the only place game time is scaled: hitstop (0) first, then slow-mo easing from 0.4 back to 1
     function fxTimeScale(rawDt) {
       if (G.hitStop > 0) {
         G.hitStop -= rawDt;
         return 0;
       }
       if (G.slow > 0) {
         G.slow = Math.max(0, G.slow - rawDt);
         const k = 1 - G.slow / G.slowLen;
         return 0.4 + 0.6 * k * k;
       }
       return 1;
     }
     // ============================================================
     // DOM text refresh
     // ============================================================
     function applyLang() {
       LI = LANGS.indexOf(save.lang);
       if (LI < 0) LI = 0;
       stage.setAttribute('dir', save.lang === 'ar' ? 'rtl' : 'ltr');
       document.documentElement.lang = save.lang;
       refreshTexts();
       fitAll();
     }
     function refreshTexts() {
       $('tSub').textContent = t('sub');
       $('tPlay').textContent = t('play');
       $('tPlayLv').textContent = t('level') + ' ' + (save.level + 1);
       $('btnShopT').innerHTML = ico('hammer') + '<span>' + t('shop') + '</span>';
       $('btnSetT').innerHTML = ico('gear') + '<span>' + t('settings') + '</span>';
       $('btnRankT').innerHTML = TROPHY + '<span>' + t('rank') + '</span>';
       $('tStats').innerHTML =
         '<span>' +
         ico('star') +
         ' <span class="num">' +
         save.stars +
         '</span></span><span><span class="coin"></span> <span class="num">' +
         save.coins +
         '</span></span>' +
         (save.houses > 0 ? '<span>🏘️ <span class="num">' + Math.min(save.houses, 30) + '</span></span>' : '') +
         (save.dailyBadges > 0 ? '<span>🏅 <span class="num">' + save.dailyBadges + '</span></span>' : '');
       $('tPets').innerHTML = save.pets
         .slice(-6)
         .map((i) => petIco(PETS[i]))
         .join('');
       renderLangChips();
       $('btnNext').textContent = t('next');
       $('btnShare').innerHTML = ico('camera') + '<span>' + t('share') + '</span>';
       renderDailyRibbon();
       $('btnReplay').innerHTML = ico('replay') + '<span>' + t('replay') + '</span>';
       $('btnShopC').innerHTML = ico('hammer') + '<span>' + t('shop') + '</span>';
       $('sTitle').innerHTML = ico('hammer') + '<span>' + t('shop') + '</span>';
       $('sPetsL').textContent = buddiesLabel();
       $('stTitle').textContent = t('settings');
       $('stLangL').textContent = t('language');
       $('stSfx').innerHTML = ico('sound') + '<span>' + t('sound') + '</span>';
       $('stMus').innerHTML = ico('music') + '<span>' + t('music') + '</span>';
       $('stFps').innerHTML = ico('gauge') + '<span>' + t('showfps') + '</span>';
       $('stVib').innerHTML = ico('bolt') + '<span>' + t('vib') + '</span>';
       $('stCalm').innerHTML = ico('moon') + '<span>' + t('calm') + '</span>';
       $('tabUp').textContent = t('tab_up');
       $('tabTown').textContent = '🏘️ ' + t('tab_town');
       $('pzTitle').textContent = t('paused');
       $('btnResume').innerHTML = ico('play') + '<span>' + t('resume') + '</span>';
       $('btnRestart').innerHTML = ico('replay') + '<span>' + t('restart') + '</span>';
       $('btnHome').innerHTML = ico('home') + '<span>' + t('home') + '</span>';
       $('pzSfx').innerHTML = ico('sound') + '<span>' + t('sound') + '</span>';
       $('pzMus').innerHTML = ico('music') + '<span>' + t('music') + '</span>';
       $('eTitle').textContent = t('egg');
       $('btnEggOk').textContent = t('ok');
       $('hHintT').textContent = t('hint');
       renderToggles();
       renderShop();
       if (G && G.lv) updateHudStatic();
       const tipEl = $('ldTip');
       if (tipEl && !loaderDone) tipEl.textContent = t('tip' + (1 + (tipIdx % 5)));
       const rd = $('ldReady');
       if (rd) rd.textContent = t('ready');
     }
     function renderToggles() {
       [
         ['tgSfx', 'sfx'],
         ['tgSfx2', 'sfx'],
         ['tgMus', 'mus'],
         ['tgMus2', 'mus'],
         ['tgFps', 'fps'],
         ['tgVib', 'vib'],
         ['tgCalm', 'calm'],
       ].forEach(([id, k]) => {
         const b = $(id);
         if (!b) return;
         b.textContent = save[k] ? t('on') : t('off');
         b.classList.toggle('off', !save[k]);
       });
     }
     function renderLangChips() {
       const box = $('tLangs'),
         box2 = $('sLangs');
       const others = save.langOrder.slice(1);
       [box, box2].forEach((bx, bi) => {
         if (!bx) return;
         if (bx.children.length !== LANGS.length - 1) {
           bx.innerHTML = '';
           for (let i = 0; i < LANGS.length - 1; i++) {
             const b = document.createElement('button');
             b.className = 'chip';
             b.dataset.slot = i;
             bx.appendChild(b);
             tap(b, () => {
               const l = save.langOrder[1 + +b.dataset.slot];
               pickLang(l, +b.dataset.slot);
             });
           }
         }
         for (let i = 0; i < LANGS.length - 1; i++) {
           const b = bx.children[i];
           b.textContent = LNAME[others[i]];
           b.setAttribute('dir', others[i] === 'ar' ? 'rtl' : 'ltr');
           b.style.fontFamily =
             others[i] === 'ar'
               ? "'Baloo Bhaijaan 2','Baloo 2',sans-serif"
               : "'Baloo 2','Baloo Bhaijaan 2',sans-serif";
         }
       });
       const act = $('sLangAct');
       if (act) {
         act.textContent = LNAME[save.lang];
       }
     }
     function pickLang(l, slot) {
       const i = save.langOrder.indexOf(l);
       if (i <= 0) return;
       const o = save.langOrder;
       [o[0], o[i]] = [o[i], o[0]];
       save.lang = l;
       play('ui');
       applyLang();
       persist();
       [$('tLangs'), $('sLangs')].forEach((bx) => {
         const b = bx && bx.children[slot];
         if (b) {
           replayAnim(b, 'swap');
         }
       });
       const act = $('sLangAct');
       if (act) {
         replayAnim(act, 'swap');
       }
     }

     // fitText: a label that does not fit its box shrinks its font (down to minPx) instead of being cut or spilling, so every
     // language keeps its margins without per-language sizes. Runs on every language change and after the web fonts load.
     const FIT_SEL =
       '#tRow .btn span, .panel .row .btn, .panel .row .btn span, #hLvA, #hLvB, .tog > span, .upg .n, .upg .d, #sLangs .chip, #tSub, #banner .b, #hEvent span, #cBonus span, #cEggT span';
     function fitText(el, minPx) {
       el.style.fontSize = '';
       const box = getComputedStyle(el).display === 'inline' ? el.parentElement : el;
       if (!box || box.clientWidth === 0)
         return; /* not laid out (display:none): fitted again when it is shown */
       let fs = parseFloat(getComputedStyle(el).fontSize);
       while (box.scrollWidth > box.clientWidth + 1 && fs > minPx) {
         fs -= 0.5;
         el.style.fontSize = fs + 'px';
       }
     }
     function fitAll() {
       document.querySelectorAll(FIT_SEL).forEach((el) => fitText(el, 10));
     }
     // ============================================================
     // LOADER — weighted real tasks, never ahead of reality
     // ============================================================
     let loaderDone = false,
       tipIdx = 0,
       ldShown = 0,
       ldDone = 0,
       ldTotal = 1;
     const ldPath = $('ldPath');
     let ldLen = 600;
     try {
       ldLen = ldPath.getTotalLength();
     } catch (e) {}
     ldPath.style.strokeDasharray = ldLen;
     ldPath.style.strokeDashoffset = ldLen;
     function ldAnim() {
       if (loaderDone) return;
       ldShown = Math.min(ldDone, ldShown + Math.max(0.02, (ldDone - ldShown) * 0.12));
       const p = ldTotal ? ldShown / ldTotal : 0;
       const pct = Math.floor(p * 100 + 1e-6);
       $('ldFill').style.width = p * 100 + '%';
       $('ldPctN').textContent = pct + '%';
       ldPath.style.strokeDashoffset = ldLen * (1 - p);
       requestAnimationFrame(ldAnim);
     }
     requestAnimationFrame(ldAnim);
     const tipTimer = setInterval(() => {
       if (loaderDone) {
         clearInterval(tipTimer);
         return;
       }
       const el = $('ldTip');
       el.style.opacity = 0;
       setTimeout(() => {
         tipIdx++;
         el.textContent = t('tip' + (1 + (tipIdx % 5)));
         el.style.opacity = 1;
       }, 300);
     }, 2600);
     // ============================================================
     // THREE (r186 ESM) + addons (ESM) — same-version, CDN fallback chain
     // ============================================================
     const TV = '0.186.1';
     const CDNS = [
       {
         n: 'jsdelivr',
         core: 'https://cdn.jsdelivr.net/npm/three@' + TV + '/+esm',
         add: (p) => 'https://cdn.jsdelivr.net/npm/three@' + TV + '/examples/jsm/' + p + '/+esm',
       },
       {
         n: 'esm.sh',
         core: 'https://esm.sh/three@' + TV,
         add: (p) => 'https://esm.sh/three@' + TV + '/examples/jsm/' + p,
       },
     ];
     const ADD = [
       'postprocessing/EffectComposer.js',
       'postprocessing/RenderPass.js',
       'postprocessing/UnrealBloomPass.js',
       'postprocessing/OutputPass.js',
       'geometries/RoundedBoxGeometry.js',
     ];
     let THREE, EffectComposer, RenderPass, UnrealBloomPass, OutputPass, RoundedBoxGeometry;
     async function loadThree(onCore) {
       let last;
       for (const c of CDNS) {
         try {
           const core = await withTimeout(import(c.core), 20000);
           onCore && onCore();
           const mods = await withTimeout(Promise.all(ADD.map((p) => import(c.add(p)))), 20000);
           THREE = core;
           EffectComposer = mods[0].EffectComposer;
           RenderPass = mods[1].RenderPass;
           UnrealBloomPass = mods[2].UnrealBloomPass;
           OutputPass = mods[3].OutputPass;
           RoundedBoxGeometry = mods[4].RoundedBoxGeometry;
           if (!THREE.REVISION || !EffectComposer || !RoundedBoxGeometry)
             throw new Error('bad module');
           log('three r' + THREE.REVISION + ' via ' + c.n);
           return;
         } catch (e) {
           last = e;
           log('cdn ' + c.n + ' failed: ' + (e && e.message));
           onCore = null;
         }
       }
       throw last || new Error('three load failed');
     }
     // ============================================================
     // THEMES
     // ============================================================
     const TH = [
       {
         k: 'Cottage',
         sky: ['#4fb0ff', '#bfe6ff', '#e9f7ff'],
         lawn: '#5cc46a',
         base: '#b9855a',
         wall: '#fff1d6',
         wall2: '#ffe2b8',
         roof: '#ff6b6b',
         door: '#8e5cd9',
         trim: '#ffffff',
         glass: '#9fe0ff',
         chim: '#c96f4a',
       },
       {
         k: 'Villa',
         sky: ['#2fa8ff', '#aeeaff', '#f1fbff'],
         lawn: '#6bd47a',
         base: '#d9d4cc',
         wall: '#ffffff',
         wall2: '#eef3ff',
         roof: '#3a7bd5',
         door: '#2d4f8f',
         trim: '#6fd6ff',
         glass: '#aef3ff',
         chim: '#9aa7b8',
       },
       {
         k: 'Cabin',
         sky: ['#5a9ee6', '#cfe3f5', '#eef4f8'],
         lawn: '#4ea860',
         base: '#7b8a8a',
         wall: '#b07446',
         wall2: '#9a6238',
         roof: '#5c3a2a',
         door: '#3d2a1e',
         trim: '#e8c89a',
         glass: '#ffe29a',
         chim: '#6d7c7c',
       },
       {
         k: 'SciFi',
         sky: ['#1a2a6c', '#6a5fdf', '#c2a3ff'],
         lawn: '#3aa592',
         base: '#3a4a63',
         wall: '#dfe7f2',
         wall2: '#c9d6ea',
         roof: '#00c4f0',
         door: '#ff4fa3',
         trim: '#00ffc3',
         glass: '#7dfcff',
         chim: '#56657f',
       },
       {
         k: 'Castle',
         sky: ['#ff8f4f', '#ffd6a0', '#fff0d8'],
         lawn: '#58b35e',
         base: '#8d8f99',
         wall: '#d6d9e2',
         wall2: '#bfc3cf',
         roof: '#8a4fff',
         door: '#7a3b1f',
         trim: '#ffd34d',
         glass: '#ffb0e0',
         chim: '#8d8f99',
       },
       {
         k: 'Beach',
         sky: ['#25bdff', '#9ff0ff', '#fff6d8'],
         lawn: '#9ee07a',
         base: '#ffd59e',
         wall: '#fffbe8',
         wall2: '#ffe9c2',
         roof: '#16c2a8',
         door: '#ff8a5c',
         trim: '#ffffff',
         glass: '#8ff0ff',
         chim: '#ffb07a',
       },
       {
         k: 'Dojo',
         sky: ['#ff8fb0', '#ffd9e4', '#fff3f6'],
         lawn: '#63b86b',
         base: '#5a4636',
         wall: '#f6ead8',
         wall2: '#efe0c8',
         roof: '#4a4a5e',
         door: '#d6332f',
         trim: '#d6332f',
         glass: '#fff3c4',
         chim: '#5a4636',
       },
       {
         k: 'Arctic',
         sky: ['#6fc8ff', '#d8f3ff', '#ffffff'],
         lawn: '#dff4ff',
         base: '#6f8193',
         wall: '#eef5fb',
         wall2: '#d6e6f2',
         roof: '#00b7d6',
         door: '#ff6b6b',
         trim: '#9ff1ff',
         glass: '#c9fbff',
         chim: '#8fa3b5',
       },
       {
         k: 'Tree',
         sky: ['#7fd66a', '#d6f5c2', '#f3ffe9'],
         lawn: '#46a84f',
         base: '#6b4a2e',
         wall: '#c08b5a',
         wall2: '#aa7849',
         roof: '#4fae45',
         door: '#ffcf4d',
         trim: '#f3e1b5',
         glass: '#fff0a0',
         chim: '#6b4a2e',
       },
       {
         k: 'Crystal',
         sky: ['#7a6dff', '#c9c2ff', '#f3f0ff'],
         lawn: '#5cc48f',
         base: '#9aa6e8',
         wall: '#f7f5ff',
         wall2: '#e6e2ff',
         roof: '#ff6fd5',
         door: '#6b4fff',
         trim: '#9ffcff',
         glass: '#ffe07a',
         chim: '#9aa6e8',
       },
     ];
     const NIGHT = { sky: ['#081030', '#1f2a66', '#3d3f8f'], lawnK: 0.42 };
     const EVENTS = ['none', 'gold', 'rush', 'night', 'rainbow'];
     // ============================================================
     // GAME STATE
     // ============================================================
     const RW = 720;
     let renderer,
       scene,
       camera,
       composer,
       bloomPass,
       hemi,
       sun,
       glowL,
       sky,
       skyU,
       ground,
       pad,
       padU;
     let decor = {},
       clouds = null,
       cloudData = [];
     let quality = 0; // 0 full, 1 no bloom, 2 lite fx, 3 lower res
     let G = {
       state: 'boot',
       lv: null,
       pieces: [],
       slots: [],
       tray: [],
       queue: [],
       held: null,
       combo: 0,
       lastSnap: -9,
       time: 0,
       timerOn: false,
       misses: 0,
       shake: 0,
       hitStop: 0,
       fovPunch: 0,
       paused: false,
       hintCool: 0,
       celebrate: 0,
       idle: 0,
       firstSnapDone: false,
     };
     const cam = {
       yaw: 0,
       yawT: 0,
       yawV: 0,
       elev: 0.68,
       dist: 26,
       distT: 26,
       tgt: null,
       tgtT: null,
       fov: 38,
       orbit: 0,
     };
     let TMP = {};
     let particles = null,
       sparks = null,
       shockMesh = null,
       shockPool = [],
       beams = [],
       pets3d = [],
       fireflies = [];
     const timeU = { value: 0 };

     function col(h) {
       return new THREE.Color(h);
     }
     function hsl(h, s, l) {
       return new THREE.Color().setHSL(h, s, l);
     }

     // ---------- scene ----------
     function initScene() {
       renderer = new THREE.WebGLRenderer({
         canvas: $('gl'),
         antialias: false, // never MSAA (quality-mandate 0s)
         powerPreference: 'high-performance',
         stencil: false,
         alpha: false,
       });
       renderer.setPixelRatio(1);
       renderer.setSize(RW, RH, false);
       renderer.outputColorSpace = THREE.SRGBColorSpace;
       renderer.toneMapping = THREE.ACESFilmicToneMapping;
       renderer.toneMappingExposure = 1.02;
       renderer.info.autoReset = false;
       scene = new THREE.Scene();
       scene.fog = new THREE.Fog('#c8e1ee', 95, 205); /* soft distance fog; nearby blueprint remains crisp */
       camera = new THREE.PerspectiveCamera(38, RW / RH, 0.1, 320);
       // camera.fov stays the design value (for the 405x720 frame); the real vertical fov grows with the stage height
       // so the horizontal framing is the same on every phone
       const upm = camera.updateProjectionMatrix.bind(camera);
       camera.updateProjectionMatrix = function () {
         const f = this.fov;
         this.fov = (2 * Math.atan(Math.tan((f * Math.PI) / 360) * (SH / 720)) * 180) / Math.PI;
         this.aspect = SW / SH;
         upm();
         this.fov = f;
       };
       camera.updateProjectionMatrix();
       cam.tgt = new THREE.Vector3();
       cam.tgtT = new THREE.Vector3();
       hemi = new THREE.HemisphereLight(0xe4f4ff, 0x6a9a55, 1.35);
       sun = new THREE.DirectionalLight(0xfff0d8, 1.9);
       sun.position.set(7, 14, 9);
       glowL = new THREE.PointLight(0xffb45a, 0, 16, 1.5);
       glowL.position.set(0, 2, 0);
       scene.add(hemi, sun, glowL);
       // sky dome
       skyU = {
         top: { value: col('#4fb0ff') },
         mid: { value: col('#bfe6ff') },
         bot: { value: col('#e9f7ff') },
       };
       sky = new THREE.Mesh(
         new THREE.SphereGeometry(200, 24, 12),
         new THREE.ShaderMaterial({
           uniforms: skyU,
           side: THREE.BackSide,
           depthWrite: false,
           fog: false,
           vertexShader:
             'varying vec3 vP;void main(){vP=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
           fragmentShader:
             'uniform vec3 top,mid,bot;varying vec3 vP;void main(){float h=vP.y;vec3 c=h>0.?mix(mid,top,pow(clamp(h,0.,1.),.55)):mix(mid,bot,pow(clamp(-h,0.,1.),.5));gl_FragColor=vec4(c,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}',
         })
       );
       sky.renderOrder = -10;
       scene.add(sky);
       // ground
       const gg = new THREE.CircleGeometry(190, 72);
       gg.rotateX(-Math.PI / 2);
       const cols = [];
       const pa = gg.attributes.position;
       for (let i = 0; i < pa.count; i++) {
         const r = Math.hypot(pa.getX(i), pa.getZ(i));
         const k = 1 - clamp(r / 190, 0, 1) * 0.3;
         cols.push(k, k, k);
       }
       gg.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
       ground = new THREE.Mesh(
         gg,
         new THREE.MeshLambertMaterial({ color: 0x5cc46a, vertexColors: true })
       );
       scene.add(ground);
       // blueprint pad
       padU = {
         uT: timeU,
         uSize: { value: new THREE.Vector2(8, 8) },
         uCol: { value: col('#1d4fb8') },
         uLine: { value: col('#9fe7ff') },
         uGlow: { value: 0 },
       };
       pad = new THREE.Mesh(
         new THREE.PlaneGeometry(1, 1),
         new THREE.ShaderMaterial({
           uniforms: padU,
           transparent: true,
           depthWrite: false,
           vertexShader:
             'varying vec2 vU;void main(){vU=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
           fragmentShader:
             'uniform float uT,uGlow;uniform vec2 uSize;uniform vec3 uCol,uLine;varying vec2 vU;void main(){vec2 p=vU*uSize;vec2 g=abs(fract(p)-.5);float grid=smoothstep(.46,.5,max(g.x,g.y));vec2 e=min(vU,1.-vU)*uSize;float edge=min(e.x,e.y);float border=smoothstep(.22,.08,edge);float fadeOut=smoothstep(0.,.08,edge);float scan=smoothstep(.97,1.,sin((p.y-uT*1.5)*.9)*.5+.5)*.35;vec3 c=mix(uCol,uLine*(1.4+uGlow),clamp(grid*.55+border+scan,0.,1.));gl_FragColor=vec4(c,.9*fadeOut+border*.1);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}',
         })
       );
       pad.rotation.x = -Math.PI / 2;
       pad.position.y = 0.02;
       pad.renderOrder = 1;
       scene.add(pad);
       buildDecor();
       buildTown();
       buildParticles();
       // composer
       const rt = new THREE.WebGLRenderTarget(RW, RH, {
         type: THREE.HalfFloatType,
         samples: 0,
       }); /* never MSAA (0s) */
       composer = new EffectComposer(renderer, rt);
       composer.setPixelRatio(1);
       composer.setSize(RW, RH);
       composer.addPass(new RenderPass(scene, camera));
       // bloom blurs at half the backbuffer (a quarter of the pixels): composer.setSize keeps passing full size, so the
       // pass halves it itself; the glow is soft by nature, so the look is unchanged
       bloomPass = new UnrealBloomPass(new THREE.Vector2(RW / 2, RH / 2), 0.22, 0.35, 1.25);
       const bloomSize = bloomPass.setSize.bind(bloomPass);
       bloomPass.setSize = (w, h) => bloomSize(Math.round(w / 2), Math.round(h / 2));
       composer.addPass(bloomPass);
       // weak phones (<= 4 cores or <= 3 GB) start without bloom; the watchdog steps up when there is headroom
       if ((navigator.hardwareConcurrency || 8) <= 4 || (navigator.deviceMemory || 8) <= 3)
         quality = Math.max(quality, 1);
       composer.addPass(new OutputPass());
     }
     function buildDecor() {
       const R = rng(4242);
       const trunkG = new THREE.CylinderGeometry(0.18, 0.26, 1.2, 6);
       trunkG.translate(0, 0.6, 0);
       const crownG = new THREE.IcosahedronGeometry(1, 0);
       crownG.translate(0, 1.9, 0);
       const pineG = new THREE.ConeGeometry(1, 2.4, 7);
       pineG.translate(0, 2.3, 0);
       const bushG = new THREE.IcosahedronGeometry(0.7, 0);
       bushG.translate(0, 0.45, 0);
       const flowerG = new THREE.OctahedronGeometry(0.16, 0);
       flowerG.translate(0, 0.25, 0);
       const rockG = new THREE.DodecahedronGeometry(0.5, 0);
       rockG.translate(0, 0.2, 0);
       const mk = (geo, n) => {
         const m = new THREE.InstancedMesh(
           geo,
           new THREE.MeshLambertMaterial({ color: 0xffffff, flatShading: true }),
           n
         );
         m.instanceMatrix.setUsage(THREE.StaticDrawUsage);
         scene.add(m);
         return m;
       };
       decor.trunk = mk(trunkG, 46);
       decor.crown = mk(crownG, 26);
       decor.pine = mk(pineG, 20);
       decor.bush = mk(bushG, 50);
       decor.flower = mk(flowerG, 140);
       decor.rock = mk(rockG, 22);
       const m = new THREE.Matrix4(),
         q = new THREE.Quaternion(),
         s = new THREE.Vector3(),
         p = new THREE.Vector3(),
         e = new THREE.Euler();
       const place = (mesh, i, rmin, rmax, smin, smax) => {
         let a, r, x, z;
         for (let k = 0; k < 20; k++) {
           a = R() * Math.PI * 2;
           r = lerp(rmin, rmax, Math.sqrt(R()));
           x = Math.sin(a) * r;
           z = Math.cos(a) * r;
           if (!(z > 2 && Math.abs(x) < 9 && z < 22)) break;
         }
         const sc = lerp(smin, smax, R());
         p.set(x, 0, z);
         e.set(0, R() * 6.28, 0);
         q.setFromEuler(e);
         s.set(sc, sc * lerp(0.85, 1.2, R()), sc);
         m.compose(p, q, s);
         mesh.setMatrixAt(i, m);
         return { x, z, sc };
       };
       for (let i = 0; i < 46; i++) {
         const o = place(decor.trunk, i, 15, 55, 0.8, 1.5);
         const ci = i < 26 ? i : i - 26;
         const tm = i < 26 ? decor.crown : decor.pine;
         p.set(o.x, 0, o.z);
         s.set(o.sc, o.sc, o.sc);
         e.set(0, R() * 6.28, 0);
         q.setFromEuler(e);
         m.compose(p, q, s);
         tm.setMatrixAt(ci, m);
       }
       for (let i = 0; i < 50; i++) place(decor.bush, i, 11, 45, 0.6, 1.3);
       for (let i = 0; i < 140; i++) place(decor.flower, i, 8, 40, 0.7, 1.3);
       for (let i = 0; i < 22; i++) place(decor.rock, i, 12, 50, 0.6, 1.6);
       // clouds
       const cg = new THREE.IcosahedronGeometry(1, 1);
       clouds = new THREE.InstancedMesh(
         cg,
         new THREE.MeshLambertMaterial({
           color: 0xffffff,
           emissive: 0x8899bb,
           emissiveIntensity: 0.35,
           flatShading: true,
           fog: false,
         }),
         36
       );
       clouds.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
       for (let i = 0; i < 9; i++) {
         const cx = (R() - 0.5) * 160,
           cz = -40 - R() * 60,
           cy = 22 + R() * 14,
           sp = 0.6 + R() * 0.8;
         for (let j = 0; j < 4; j++)
           cloudData.push({
             cx,
             cy,
             cz,
             ox: (j - 1.5) * 2.6 + R(),
             oy: R() * 1.2,
             s: 2 + R() * 1.8 - (j === 0 || j === 3 ? 0.7 : 0),
             sp,
           });
       }
       scene.add(clouds);
     }
     // ---------- My Town: every finished house stays in the neighbourhood (layout: src/town.js) ----------
     const town = { body: null, roof: null, lots: [], pop: -1, popT: 1, night: false, items: {}, block: [], badge: null, birds: null, butterflies: null };
     // ---------- Town decor 3D (bought in Workshop › Town; layout from src/decor.js) ----------
     const DMAT = {};
     function dmat(hex, emissive) {
       const k = hex + (emissive || '');
       if (!DMAT[k])
         DMAT[k] = new THREE.MeshLambertMaterial({
           color: hex,
           flatShading: true,
           emissive: emissive || 0x000000,
           emissiveIntensity: emissive ? 1 : 0,
         });
       return DMAT[k];
     }
     function buildDecorPiece(id) {
       const g = new THREE.Group();
       const add = (geo, m, x, y, z) => {
         const o = new THREE.Mesh(geo, m);
         o.position.set(x, y, z);
         g.add(o);
         return o;
       };
       if (id === 'flowers') {
         add(new THREE.CylinderGeometry(0.9, 0.95, 0.22, 10), dmat('#8a5a3b'), 0, 0.11, 0);
         add(new THREE.CylinderGeometry(0.8, 0.8, 0.06, 10), dmat('#4f9a3a'), 0, 0.25, 0);
         const fg = new THREE.OctahedronGeometry(0.17, 0);
         const cs = ['#ff6fa8', '#ffd84d', '#ffffff', '#ff8a3d', '#b48cff'];
         for (let i = 0; i < 9; i++) {
           const a = i * 2.4,
             r = i === 0 ? 0 : 0.3 + (i % 3) * 0.17;
           add(fg, dmat(cs[i % cs.length]), Math.sin(a) * r, 0.42 + (i % 2) * 0.06, Math.cos(a) * r);
         }
       } else if (id === 'lamps') {
         add(new THREE.CylinderGeometry(0.08, 0.12, 2.2, 6), dmat('#39415a'), 0, 1.1, 0);
         const bulb = add(new THREE.SphereGeometry(0.24, 10, 8), dmat('#fff2b8', 0x000000), 0, 2.3, 0);
         bulb.userData.lamp = true;
         add(new THREE.ConeGeometry(0.32, 0.22, 6), dmat('#39415a'), 0, 2.55, 0);
       } else if (id === 'fountain') {
         add(new THREE.CylinderGeometry(1.5, 1.6, 0.5, 14), dmat('#b9c2d3'), 0, 0.25, 0);
         const w = add(new THREE.CylinderGeometry(1.3, 1.3, 0.08, 14), dmat('#58b8ff', 0x123a66), 0, 0.48, 0);
         w.userData.water = true;
         add(new THREE.CylinderGeometry(0.22, 0.3, 1.3, 8), dmat('#b9c2d3'), 0, 0.9, 0);
         add(new THREE.CylinderGeometry(0.6, 0.45, 0.18, 12), dmat('#b9c2d3'), 0, 1.55, 0);
         const j = add(new THREE.SphereGeometry(0.28, 10, 8), dmat('#8fd6ff', 0x1a4f80), 0, 1.85, 0);
         j.userData.jet = true;
       } else if (id === 'windmill') {
         add(new THREE.CylinderGeometry(0.9, 1.5, 5, 8), dmat('#f4ead8'), 0, 2.5, 0);
         add(new THREE.ConeGeometry(1.15, 1.4, 8), dmat('#c2473c'), 0, 5.7, 0);
         const hub = new THREE.Group();
         hub.position.set(0, 4.6, 1.15);
         hub.userData.blades = true;
         const bg = new THREE.BoxGeometry(0.42, 3.2, 0.08);
         bg.translate(0, 1.6, 0);
         for (let i = 0; i < 4; i++) {
           const b = new THREE.Mesh(bg, dmat('#ffffff'));
           b.rotation.z = (i * Math.PI) / 2;
           hub.add(b);
         }
         hub.add(new THREE.Mesh(new THREE.SphereGeometry(0.25, 8, 6), dmat('#8a5a3b')));
         g.add(hub);
         add(new THREE.BoxGeometry(0.6, 1, 0.1), dmat('#8a5a3b'), 0, 0.5, 1.3);
         g.scale.setScalar(0.72);
       }
       g.traverse((o) => {
         if (o.isMesh) o.castShadow = false;
       });
       scene.add(g);
       return g;
     }
     function syncTownDecor(clear, night) {
       if (!window.BBX) return;
       town.block = [];
       for (const it of window.BBX.DECOR) {
         const own = save.decor.includes(it.id);
         const arr = town.items[it.id] || (town.items[it.id] = []);
         const lay = own ? window.BBX.decorLayout(it.id, clear) : [];
         while (arr.length < lay.length) arr.push(buildDecorPiece(it.id));
         arr.forEach((g, i) => {
           const p = lay[i];
           g.visible = !!p;
           if (!p) return;
           g.position.set(p.x, 0, p.z);
           g.rotation.y = Math.atan2(-p.x, -p.z) + Math.PI; /* face the plot */
           town.block.push(p);
           g.traverse((o) => {
             if (o.userData && o.userData.lamp)
               o.material = night ? dmat('#fff2b8', 0xffc85a) : dmat('#fff2b8');
           });
         });
       }
     }
     function updTownDecor(dt) {
       const t = timeU.value;
       if (town.birds && (frameN & 1) === 0) {
         const m = TMP.m, q = TMP.q.identity(), p = TMP.pv, sc = TMP.sv;
         const night = !!(G.lv && G.lv.ev === 'night');
         town.birds.visible = !night;
         for (let i = 0; i < town.birds.count; i++) {
           let x = ((t * (1.8 + i * 0.13) + i * 19) % 48) - 24;
           p.set(x, 10 + Math.sin(t * 1.4 + i * 3) * 0.7, -22 - (i % 3) * 5);
           sc.setScalar(0.32 + (i % 2) * 0.08);
           town.birds.setMatrixAt(i, m.compose(p, q, sc));
         }
         town.birds.instanceMatrix.needsUpdate = true;
         const beds = town.items.flowers || [];
         const active = beds.length > 0 && save.decor.includes('flowers') && !night;
         town.butterflies.visible = active;
         if (active) {
           for (let i = 0; i < town.butterflies.count; i++) {
             const bed = beds[i % beds.length];
             const a = t * 1.7 + i * 1.6;
             p.set(bed.position.x + Math.sin(a) * 1.5, 1.2 + Math.sin(a * 2) * 0.28, bed.position.z + Math.cos(a) * 1.2);
             sc.setScalar(0.14);
             town.butterflies.setMatrixAt(i, m.compose(p, q, sc));
           }
           town.butterflies.instanceMatrix.needsUpdate = true;
         }
       }
       // Gentle canopy sway, reusing original matrices and all transforms.
       if ((frameN & 3) === 0 && quality < 3 && TMP.q2) {
         const m = TMP.m, pos = TMP.pv, rot = TMP.q, scale = TMP.sv, e = TMP.e;
         for (const key of ['crown', 'pine']) {
           const mesh = decor[key], orig = mesh && mesh.userData.orig;
           if (!orig) continue;
           for (let i = 0; i < orig.length; i++) {
             orig[i].decompose(pos, rot, scale);
             const hidden = town.lots.some((l) => Math.hypot(pos.x-l.x,pos.z-l.z) < l.w+1.6) ||
               town.block.some((b) => Math.hypot(pos.x-b.x,pos.z-b.z) < b.r+1.4);
             if (hidden) { m.makeScale(0,0,0); mesh.setMatrixAt(i,m); continue; }
             e.set(Math.sin(t*0.75+i*1.7)*0.018, 0, Math.sin(t*0.55+i)*0.028);
             TMP.q2.setFromEuler(e);
             rot.multiply(TMP.q2);
             mesh.setMatrixAt(i,m.compose(pos,rot,scale));
           }
           mesh.instanceMatrix.needsUpdate = true;
         }
       }
       for (const id in town.items)
         for (const g of town.items[id]) {
           if (!g.visible) continue;
           g.traverse((o) => {
             const u = o.userData;
             if (!u) return;
             if (u.blades) o.rotation.z -= dt * 0.9;
             if (u.jet) o.position.y = 1.85 + Math.sin(t * 3) * 0.08;
             if (u.water) o.scale.setScalar(1 + Math.sin(t * 2.2) * 0.015);
           });
         }
     }
     function buildTown() {
       const MAX = (window.BBX && window.BBX.TOWN_MAX) || 30;
       const bodyG = new THREE.BoxGeometry(1, 1, 1);
       bodyG.translate(0, 0.5, 0);
       const roofG = new THREE.ConeGeometry(0.8, 1, 4);
       roofG.rotateY(Math.PI / 4);
       roofG.translate(0, 0.5, 0);
       const mk = (g) => {
         const m = new THREE.InstancedMesh(
           g,
           new THREE.MeshLambertMaterial({ color: 0xffffff, flatShading: true }),
           MAX
         );
         m.count = 0;
         m.setColorAt(0, new THREE.Color(1, 1, 1));
         scene.add(m);
         return m;
       };
       town.body = mk(bodyG);
       town.roof = mk(roofG);
       // Permanent Daily Dream rosette, shown over the newest home in My Town.
       const bg = new THREE.Group();
       const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.12, 18), dmat('#ffd24a', 0x513200));
       disc.rotation.x = Math.PI / 2;
       bg.add(disc);
       const shape = new THREE.Shape();
       for (let i = 0; i < 10; i++) {
         const a = -Math.PI / 2 + (i * Math.PI) / 5, r = i % 2 ? 0.2 : 0.34;
         const x = Math.cos(a) * r, y = Math.sin(a) * r;
         if (!i) shape.moveTo(x, y); else shape.lineTo(x, y);
       }
       shape.closePath();
       const star = new THREE.Mesh(new THREE.ShapeGeometry(shape), dmat('#fff6c9', 0x604000));
       star.position.z = 0.08;
       bg.add(star);
       bg.visible = false;
       scene.add(bg);
       town.badge = bg;
       // Tiny instanced silhouettes: birds by day, butterflies only when flower beds are owned.
       const birdShape = new THREE.Shape();
       birdShape.moveTo(-0.7, 0.05); birdShape.quadraticCurveTo(-0.38, -0.24, 0, 0.05);
       birdShape.quadraticCurveTo(0.38, -0.24, 0.7, 0.05);
       birdShape.lineTo(0.34, -0.02); birdShape.lineTo(0, 0.17); birdShape.lineTo(-0.34, -0.02); birdShape.closePath();
       const birdGeo = new THREE.ShapeGeometry(birdShape);
       const makeFliers = (count, color) => {
         const mesh = new THREE.InstancedMesh(birdGeo,
           new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide, transparent: true, opacity: 0.9 }), count);
         mesh.count = count;
         mesh.frustumCulled = false;
         scene.add(mesh);
         return mesh;
       };
       town.birds = makeFliers(5, '#415879');
       town.butterflies = makeFliers(4, '#ff72b7');
     }
     // hide the trees/bushes/rocks that stand on a town lot (originals kept, restored when free)
     function clearDecorForTown() {
       const m = new THREE.Matrix4(),
         v = new THREE.Vector3();
       for (const k of ['trunk', 'crown', 'pine', 'bush', 'rock', 'flower']) {
         const mesh = decor[k];
         if (!mesh) continue;
         const u = mesh.userData;
         if (!u.orig) {
           u.orig = [];
           for (let i = 0; i < mesh.count; i++) {
             mesh.getMatrixAt(i, m);
             u.orig.push(m.clone());
           }
         }
         const zero = new THREE.Matrix4().makeScale(0, 0, 0);
         for (let i = 0; i < mesh.count; i++) {
           v.setFromMatrixPosition(u.orig[i]);
           const hit =
            town.lots.some((l) => Math.hypot(v.x - l.x, v.z - l.z) < l.w + 1.6) ||
            town.block.some((b) => Math.hypot(v.x - b.x, v.z - b.z) < b.r + 1.4);
           mesh.setMatrixAt(i, hit ? zero : u.orig[i]);
         }
         mesh.instanceMatrix.needsUpdate = true;
       }
     }
     function townMatrix(l, k, roof, m) {
       const q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), l.rot);
       const e = k < 1 ? 1 + Math.sin(k * Math.PI) * 0.25 : 1; /* pop overshoot */
       const kk = Math.max(0.001, Math.min(1, k * 1.4)) * e;
       const p = new THREE.Vector3(l.x, roof ? l.h * kk : 0, l.z);
       const sc = roof
         ? new THREE.Vector3(l.w * 1.08 * kk, l.w * 0.62 * kk, l.w * 0.98 * kk)
         : new THREE.Vector3(l.w * kk, l.h * kk, l.w * 0.9 * kk);
       return m.compose(p, q, sc);
     }
     function syncTown(night, clear) {
       if (!town.body || !window.BBX) return;
       const prev = town.lots.length;
       town.lots = window.BBX.townLots(save.houses, clear);
       town.night = !!night;
       const n = town.lots.length;
       if (n > prev && prev > 0) {
         town.pop = n - 1;
         town.popT = 0;
       }
       const m = new THREE.Matrix4(),
         c = new THREE.Color();
       town.lots.forEach((l, i) => {
         const k = i === town.pop ? town.popT : 1;
         town.body.setMatrixAt(i, townMatrix(l, k, false, m));
         town.roof.setMatrixAt(i, townMatrix(l, k, true, m));
         c.set(l.wall);
         if (night) c.multiplyScalar(0.55);
         town.body.setColorAt(i, c);
         c.set(l.roof);
         if (night) c.multiplyScalar(0.55);
         town.roof.setColorAt(i, c);
       });
       town.body.count = town.roof.count = n;
       for (const x of [town.body, town.roof]) {
         x.instanceMatrix.needsUpdate = true;
         if (x.instanceColor) x.instanceColor.needsUpdate = true;
       }
       syncTownDecor(clear, night);
       if (town.badge) {
         const l = town.lots[town.lots.length - 1];
         town.badge.visible = !!(save.dailyBadges > 0 && l);
         if (l) town.badge.position.set(l.x, l.h + l.w * 0.8 + 0.9, l.z);
       }
       clearDecorForTown();
     }
     function updTown(dt) {
       updTownDecor(dt);
       if (town.badge && town.badge.visible) town.badge.lookAt(camera.position);
       if (town.pop < 0 || town.popT >= 1 || !town.lots[town.pop]) return;
       town.popT = Math.min(1, town.popT + dt * 1.6);
       const m = new THREE.Matrix4(),
         l = town.lots[town.pop];
       town.body.setMatrixAt(town.pop, townMatrix(l, town.popT, false, m));
       town.roof.setMatrixAt(town.pop, townMatrix(l, town.popT, true, m));
       town.body.instanceMatrix.needsUpdate = town.roof.instanceMatrix.needsUpdate = true;
       if (town.popT >= 1) {
         burstSpark(l.x, l.h, l.z, 18, col('#ffd24a'), 4);
         play('pop');
       }
     }
     function themeDecor(th, night) {
       const lawn = col(th.lawn);
       if (night) lawn.multiplyScalar(NIGHT.lawnK);
       ground.material.color.copy(lawn);
       const hl = {};
       lawn.getHSL(hl);
       let tree = hsl(hl.h, Math.min(1, hl.s * 1.05 + 0.1), Math.max(0.18, hl.l - 0.17));
       if (hl.l > 0.75) tree = col('#2f8f6a');
       if (night) tree.multiplyScalar(0.6);
       const R = rng(99);
       const c = new THREE.Color();
       const flowerCols = [col(th.roof), col(th.door), col('#ffffff'), col('#ffd84d')];
       const setAll = (mesh, f) => {
         for (let i = 0; i < mesh.count; i++) {
           f(c, i);
           mesh.setColorAt(i, c);
         }
         mesh.instanceColor.needsUpdate = true;
       };
       setAll(decor.crown, (c) =>
         c.copy(tree).offsetHSL((R() - 0.5) * 0.04, 0, (R() - 0.5) * 0.08)
       );
       setAll(decor.pine, (c) => c.copy(tree).offsetHSL(0.02, 0, -0.06 + (R() - 0.5) * 0.06));
       setAll(decor.bush, (c) => c.copy(tree).offsetHSL(-0.02, 0, 0.04 + (R() - 0.5) * 0.08));
       setAll(decor.trunk, (c) => {
         c.set('#8a5a3b');
         if (night) c.multiplyScalar(0.6);
       });
       setAll(decor.flower, (c, i) => {
         c.copy(flowerCols[i % 4]);
         if (night) c.multiplyScalar(0.6);
       });
       setAll(decor.rock, (c) => {
         c.set('#9aa3b2').offsetHSL(0, 0, (R() - 0.5) * 0.1);
         if (night) c.multiplyScalar(0.55);
       });
     }

     // ---------- particles ----------
     class Pool {
       constructor(geo, mat, max) {
         this.mesh = new THREE.InstancedMesh(geo, mat, max);
         this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
         this.mesh.frustumCulled = false;
         this.max = max;
         this.cap = max;
         this.n = 0;
         const F = (k) => new Float32Array(max * k);
         this.p = F(3);
         this.v = F(3);
         this.r = F(3);
         this.w = F(3);
         this.life = F(1);
         this.ml = F(1);
         this.s = F(1);
         this.g = F(1);
         this.dr = F(1);
         this.kind = new Uint8Array(max);
         this.c = F(3);
         const c = new THREE.Color(1, 1, 1);
         for (let i = 0; i < max; i++) this.mesh.setColorAt(i, c);
         this.mesh.count = 0;
         this.cc = c;
         this.events = [];
       }
       spawn(x, y, z, vx, vy, vz, life, size, color, o) {
         if (this.n >= this.cap) return -1;
         o = o || {};
         const i = this.n++,
           i3 = i * 3;
         this.p[i3] = x;
         this.p[i3 + 1] = y;
         this.p[i3 + 2] = z;
         this.v[i3] = vx;
         this.v[i3 + 1] = vy;
         this.v[i3 + 2] = vz;
         this.r[i3] = Math.random() * 6;
         this.r[i3 + 1] = Math.random() * 6;
         this.r[i3 + 2] = Math.random() * 6;
         const sp = o.spin === undefined ? 8 : o.spin;
         this.w[i3] = (Math.random() - 0.5) * sp;
         this.w[i3 + 1] = (Math.random() - 0.5) * sp;
         this.w[i3 + 2] = (Math.random() - 0.5) * sp;
         this.life[i] = life;
         this.ml[i] = life;
         this.s[i] = size;
         this.g[i] = o.g === undefined ? -9 : o.g;
         this.dr[i] = o.drag === undefined ? 1.2 : o.drag;
         this.kind[i] = o.kind || 0;
         this.c[i3] = color.r;
         this.c[i3 + 1] = color.g;
         this.c[i3 + 2] = color.b;
         this.mesh.setColorAt(i, color);
         this.mesh.instanceColor.needsUpdate = true;
         return i;
       }
       kill(i) {
         const j = --this.n;
         if (i === j) return;
         const i3 = i * 3,
           j3 = j * 3;
         for (const a of [this.p, this.v, this.r, this.w, this.c]) {
           a[i3] = a[j3];
           a[i3 + 1] = a[j3 + 1];
           a[i3 + 2] = a[j3 + 2];
         }
         for (const a of [this.life, this.ml, this.s, this.g, this.dr]) a[i] = a[j];
         this.kind[i] = this.kind[j];
         this.cc.setRGB(this.c[i3], this.c[i3 + 1], this.c[i3 + 2]);
         this.mesh.setColorAt(i, this.cc);
         this.mesh.instanceColor.needsUpdate = true;
       }
       update(dt) {
         const m = TMP.m,
           q = TMP.q,
           e = TMP.e,
           pv = TMP.pv,
           sv = TMP.sv;
         for (let i = 0; i < this.n; i++) {
           this.life[i] -= dt;
           const i3 = i * 3;
           if (this.life[i] <= 0) {
             if (this.kind[i] === 1)
               this.events.push([
                 this.p[i3],
                 this.p[i3 + 1],
                 this.p[i3 + 2],
                 this.c[i3],
                 this.c[i3 + 1],
                 this.c[i3 + 2],
               ]);
             this.kill(i);
             i--;
             continue;
           }
           const k = Math.exp(-this.dr[i] * dt);
           this.v[i3] *= k;
           this.v[i3 + 1] = this.v[i3 + 1] * k + this.g[i] * dt;
           this.v[i3 + 2] *= k;
           if (this.kind[i] === 2) {
             const tt = timeU.value + i;
             this.v[i3] += Math.sin(tt * 1.3) * dt * 0.8;
             this.v[i3 + 2] += Math.cos(tt * 1.1) * dt * 0.8;
             this.v[i3 + 1] += Math.sin(tt * 2.1) * dt * 0.5;
           }
           this.p[i3] += this.v[i3] * dt;
           this.p[i3 + 1] += this.v[i3 + 1] * dt;
           this.p[i3 + 2] += this.v[i3 + 2] * dt;
           if (this.p[i3 + 1] < 0.03 && this.kind[i] === 3) {
             this.p[i3 + 1] = 0.03;
             this.v[i3 + 1] *= -0.3;
             this.v[i3] *= 0.6;
             this.v[i3 + 2] *= 0.6;
             this.w[i3] *= 0.5;
             this.w[i3 + 2] *= 0.5;
           }
           this.r[i3] += this.w[i3] * dt;
           this.r[i3 + 1] += this.w[i3 + 1] * dt;
           this.r[i3 + 2] += this.w[i3 + 2] * dt;
           const lf = this.life[i] / this.ml[i];
           let sc = this.s[i];
           if (this.kind[i] === 3) sc *= lf < 0.25 ? lf / 0.25 : 1;
           else if (this.kind[i] === 2)
             sc *=
               Math.min(1, lf * 4) *
               Math.min(1, (1 - lf) * 8) *
               (0.7 + 0.3 * Math.sin(timeU.value * 6 + i));
           else sc *= Math.sqrt(lf);
           e.set(this.r[i3], this.r[i3 + 1], this.r[i3 + 2]);
           q.setFromEuler(e);
           pv.set(this.p[i3], this.p[i3 + 1], this.p[i3 + 2]);
           sv.set(sc, this.kind[i] === 3 ? sc * 0.25 : sc, sc);
           m.compose(pv, q, sv);
           this.mesh.setMatrixAt(i, m);
         }
         this.mesh.count = this.n;
         if (this.n) this.mesh.instanceMatrix.needsUpdate = true;
       }
     }
     function buildParticles() {
       TMP = {
         m: new THREE.Matrix4(),
         q: new THREE.Quaternion(),
         q2: new THREE.Quaternion(),
         e: new THREE.Euler(),
         pv: new THREE.Vector3(),
         sv: new THREE.Vector3(),
         v1: new THREE.Vector3(),
         v2: new THREE.Vector3(),
         v3: new THREE.Vector3(),
         v4: new THREE.Vector3(),
         ray: new THREE.Raycaster(),
         ndc: new THREE.Vector2(),
         plane: new THREE.Plane(new THREE.Vector3(0, 1, 0), 0),
         c: new THREE.Color(),
         c2: new THREE.Color(),
       };
       particles = new Pool(
         new THREE.BoxGeometry(1, 1, 1),
         new THREE.MeshLambertMaterial({ color: 0xffffff }),
         420
       );
       scene.add(particles.mesh);
       const sm = new THREE.MeshBasicMaterial({
         color: 0xffffff,
         transparent: true,
         blending: THREE.AdditiveBlending,
         depthWrite: false,
         toneMapped: true,
       });
       sm.color.setRGB(1.5, 1.5, 1.5);
       sparks = new Pool(new THREE.OctahedronGeometry(1, 0), sm, 520);
       sparks.mesh.renderOrder = 5;
       scene.add(sparks.mesh);
       // Small fixed-capacity InstancedMesh pool for expanding ground rings (no per-hit geometry churn).
       const ringGeo = new THREE.TorusGeometry(1, 0.035, 5, 28);
       ringGeo.rotateX(-Math.PI / 2);
       shockMesh = new THREE.InstancedMesh(
         ringGeo,
         new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.82, depthWrite: false }),
         18
       );
       shockMesh.count = 0;
       shockMesh.renderOrder = 4;
       scene.add(shockMesh);
       shockPool = Array.from({ length: 18 }, () => ({ active: false, age: 0, life: 0.42, maxR: 2, x: 0, z: 0, c: new THREE.Color() }));
       // light beams (replaced the flat ground ring, user 2026-10-14): an open cylinder whose vertex colours fade from the
       // base to the top; additive, so black = invisible. It rises, widens a little and fades out.
       const bg = new THREE.CylinderGeometry(1, 1, 1, 28, 6, true);
       bg.translate(0, 0.5, 0);
       const bp = bg.attributes.position,
         bc = [];
       for (let i = 0; i < bp.count; i++) {
         const k = Math.pow(1 - bp.getY(i), 1.6);
         bc.push(k, k, k);
       }
       bg.setAttribute('color', new THREE.Float32BufferAttribute(bc, 3));
       for (let i = 0; i < 8; i++) {
         const mt = new THREE.MeshBasicMaterial({
           color: 0xffffff,
           vertexColors: true,
           transparent: true,
           blending: THREE.AdditiveBlending,
           depthWrite: false,
           side: THREE.DoubleSide,
         });
         const r = new THREE.Mesh(bg, mt);
         r.visible = false;
         r.userData = { life: 0, ml: 1, r0: 1, r1: 1, h: 2, c: new THREE.Color() };
         r.renderOrder = 4;
         scene.add(r);
         beams.push(r);
       }
     }
     // beam(x, y, z, width, height, life, color, intensity): a column of light rising from a snapped slot
     function beam(x, y, z, w, h, life, color, inten) {
       const r = beams.find((r) => !r.visible) || beams[0];
       r.visible = true;
       r.position.set(x, y, z);
       const u = r.userData;
       u.life = life;
       u.ml = life;
       u.r0 = w * 0.62; /* just outside the piece: the light wraps it */
       u.r1 = w * 0.8;
       u.h = h;
       u.c.copy(color).multiplyScalar((inten || 2.5) * 0.6);
     }
     function updBeams(dt) {
       for (const r of beams) {
         if (!r.visible) continue;
         const u = r.userData;
         u.life -= dt;
         if (u.life <= 0) {
           r.visible = false;
           continue;
         }
         const k = 1 - u.life / u.ml,
           rise = easeOut(Math.min(1, k * 2.2));
         const rad = lerp(u.r0, u.r1, easeOut(k));
         r.scale.set(rad, Math.max(0.01, u.h * rise), rad);
         r.material.color
           .copy(u.c)
           .multiplyScalar(k < 0.15 ? k / 0.15 : 1 - easeInOut((k - 0.15) / 0.85));
       }
     }
     function shockwave(x, z, color, radius) {
       if (!shockMesh || quality >= 3) return;
       let r = shockPool.find((q) => !q.active);
       if (!r) r = shockPool.reduce((a, b) => (a.age / a.life > b.age / b.life ? a : b));
       r.active = true; r.age = 0; r.x = x; r.z = z; r.maxR = radius || 2.2; r.c.copy(color);
     }
     function updateShockwaves(dt) {
       if (!shockMesh) return;
       let count = 0;
       for (const r of shockPool) {
         if (!r.active) continue;
         r.age += dt;
         const k = r.age / r.life;
         if (k >= 1) { r.active = false; continue; }
         const radius = 0.12 + easeOut(k) * r.maxR;
         TMP.pv.set(r.x, 0.035 + k * 0.02, r.z);
         TMP.q.identity();
         TMP.sv.set(radius, radius, radius);
         shockMesh.setMatrixAt(count, TMP.m.compose(TMP.pv, TMP.q, TMP.sv));
         shockMesh.setColorAt(count, TMP.c.copy(r.c).multiplyScalar(1 - k));
         count++;
       }
       shockMesh.count = count;
       if (count) { shockMesh.instanceMatrix.needsUpdate = true; shockMesh.instanceColor.needsUpdate = true; }
     }
     function burstDust(x, y, z, n, color, spd) {
       const c = TMP.c;
       const lim = quality >= 2 ? Math.ceil(n * 0.5) : n;
       for (let i = 0; i < lim; i++) {
         const a = Math.random() * 6.283;
         const v = (spd || 3) * (0.4 + Math.random() * 0.8);
         c.copy(color).offsetHSL(0, 0, (Math.random() - 0.5) * 0.15);
         particles.spawn(
           x + Math.cos(a) * 0.3,
           y,
           z + Math.sin(a) * 0.3,
           Math.cos(a) * v,
           1.5 + Math.random() * 2.5,
           Math.sin(a) * v,
           0.5 + Math.random() * 0.4,
           0.12 + Math.random() * 0.14,
           c,
           { g: -6, drag: 3 }
         );
       }
     }
     function burstSpark(x, y, z, n, color, spd, up) {
       const c = TMP.c;
       const lim = quality >= 2 ? Math.ceil(n * 0.5) : n;
       for (let i = 0; i < lim; i++) {
         const a = Math.random() * 6.283,
           b = Math.random() * 3.14;
         const v = (spd || 4) * (0.5 + Math.random() * 0.7);
         c.copy(color).offsetHSL((Math.random() - 0.5) * 0.08, 0, 0);
         sparks.spawn(
           x,
           y,
           z,
           Math.cos(a) * Math.sin(b) * v,
           Math.abs(Math.cos(b)) * v * (up || 1) + 1,
           Math.sin(a) * Math.sin(b) * v,
           0.45 + Math.random() * 0.5,
           0.07 + Math.random() * 0.08,
           c,
           { g: -4, drag: 2 }
         );
       }
     }
     function confetti(n) {
       const c = TMP.c;
       const lim = quality >= 2 ? Math.ceil(n * 0.5) : n;
       const cx = cam.tgt.x,
         cz = cam.tgt.z;
       for (let i = 0; i < lim; i++) {
         c.setHSL(Math.random(), 0.9, 0.6);
         particles.spawn(
           cx + (Math.random() - 0.5) * 10,
           12 + Math.random() * 6,
           cz + (Math.random() - 0.5) * 8,
           (Math.random() - 0.5) * 4,
           -1 - Math.random() * 2,
           (Math.random() - 0.5) * 4,
           4 + Math.random() * 2,
           0.22 + Math.random() * 0.1,
           c,
           { g: -2.2, drag: 1.6, spin: 10, kind: 3 }
         );
       }
     }
     function firework(x, z, delay) {
       setTimeout(() => {
         if (G.state !== 'celebrate' && G.state !== 'done') return;
         ftue('reward', 'firework');
         const c = TMP.c2.setHSL(Math.random(), 1, 0.6);
         sparks.spawn(
           x,
           1,
           z,
           (Math.random() - 0.5) * 1.5,
           13 + Math.random() * 3,
           (Math.random() - 0.5) * 1.5,
           0.9 + Math.random() * 0.2,
           0.16,
           c,
           { g: -9, drag: 0.2, kind: 1 }
         );
         play('launch');
       }, delay);
     }
     function handleFireworkEvents() {
       while (sparks.events.length) {
         const ev = sparks.events.pop();
         const c = TMP.c2.setRGB(ev[3], ev[4], ev[5]);
         const n = quality >= 2 ? 30 : 60;
         for (let i = 0; i < n; i++) {
           const a = Math.random() * 6.283,
             b = Math.acos(2 * Math.random() - 1);
           const v = 6 + Math.random() * 2;
           sparks.spawn(
             ev[0],
             ev[1],
             ev[2],
             Math.cos(a) * Math.sin(b) * v,
             Math.cos(b) * v,
             Math.sin(a) * Math.sin(b) * v,
             1 + Math.random() * 0.6,
             0.1 + Math.random() * 0.06,
             c,
             { g: -3, drag: 1.3 }
           );
         }
         play('pop');
       }
     }
     // ============================================================
     // GEOMETRY BUILDERS (per-level cache, disposed on level change)
     // ============================================================
     let geoCache = new Map();
     let levelDisposables = [];
     // UVs in metres / TEX_TILE so the shared 128 px textures tile at the same density on every piece size
     const TEX_TILE = 1.2;
     function tileUV(g, sx, sy, mode) {
       const uv = g.attributes.uv,
         nr = g.attributes.normal;
       for (let i = 0; i < uv.count; i++) {
         let ku = sx,
           kv = sy;
         if (mode === 'box') {
           const ax = Math.abs(nr.getX(i)),
             ay = Math.abs(nr.getY(i)),
             az = Math.abs(nr.getZ(i));
           /* face spans: +-x = d x h, +-y = w x d, +-z = w x h */
           if (ax >= ay && ax >= az) ((ku = sx[2]), (kv = sx[1]));
           else if (ay >= az) ((ku = sx[0]), (kv = sx[2]));
           else ((ku = sx[0]), (kv = sx[1]));
         }
         uv.setXY(i, uv.getX(i) * ku, uv.getY(i) * kv);
       }
       uv.needsUpdate = true;
     }
     function gRound(w, h, d) {
       const k = 'r' + w.toFixed(2) + '_' + h.toFixed(2) + '_' + d.toFixed(2);
       if (geoCache.has(k)) return geoCache.get(k);
       const r = Math.min(0.09, Math.min(w, h, d) * 0.35);
       const g = new RoundedBoxGeometry(w, h, d, 2, r);
       tileUV(g, [w / TEX_TILE, h / TEX_TILE, d / TEX_TILE], 0, 'box');
       geoCache.set(k, g);
       return g;
     }
     function gGable(w, d, h) {
       const k = 'g' + w.toFixed(2) + d.toFixed(2) + h.toFixed(2);
       if (geoCache.has(k)) return geoCache.get(k);
       const s = new THREE.Shape();
       s.moveTo(-w / 2, 0);
       s.lineTo(w / 2, 0);
       s.lineTo(0, h);
       s.lineTo(-w / 2, 0);
       const g = new THREE.ExtrudeGeometry(s, {
         depth: d,
         bevelEnabled: true,
         bevelThickness: 0.07,
         bevelSize: 0.07,
         bevelSegments: 2,
         curveSegments: 1,
       });
       g.translate(0, 0.07, -d / 2);
       g.computeVertexNormals();
       tileUV(g, 1 / TEX_TILE, 1 / TEX_TILE); /* extrude UVs are already in metres */
       geoCache.set(k, g);
       return g;
     }
     function gPyr(w, d, h) {
       const k = 'p' + w.toFixed(2) + d.toFixed(2) + h.toFixed(2);
       if (geoCache.has(k)) return geoCache.get(k);
       let g = new THREE.ConeGeometry(1, h, 4, 1);
       g.rotateY(Math.PI / 4);
       g.scale(w / Math.SQRT2, 1, d / Math.SQRT2);
       g.translate(0, h / 2, 0);
       g = g.toNonIndexed();
       g.computeVertexNormals();
       tileUV(g, Math.max(w, d) / TEX_TILE, h / TEX_TILE);
       geoCache.set(k, g);
       return g;
     }
     // ============================================================
     // LEVEL BUILD
     // ============================================================
     function matFor(s, L) {
       const th = L.theme;
       let hex = th[s.color] || '#ffffff';
       const c = col(hex);
       if (L.ev === 'rainbow' && s.kind !== 'base') {
         const r = rng(L.idx * 13 + L.slots.indexOf(s));
         c.setHSL(r(), 0.75, 0.62);
       }
       const m = texMat(TEX_FAM[s.color] || 'plaster', { color: c, emissive: 0x000000 });
       if (s.gold) {
         m.color.set('#ffcf3a');
         m.emissive.set('#a86a00');
         m.emissiveIntensity = 0.35;
       }
       return m;
     }
     function buildPieceObject(s, L) {
       const g = s.geo;
       const grp = new THREE.Group();
       let main, ghostGeo;
       const mats = [];
       if (g[0] === 'r') {
         ghostGeo = gRound(g[1], g[2], g[3]);
         const m = matFor(s, L);
         mats.push(m);
         main = new THREE.Mesh(ghostGeo, m);
         grp.add(main);
       } else if (g[0] === 'g') {
         ghostGeo = gGable(g[1], g[2], g[3]);
         const m = matFor(s, L);
         mats.push(m);
         main = new THREE.Mesh(ghostGeo, m);
         grp.add(main);
       } else if (g[0] === 'p') {
         ghostGeo = gPyr(g[1], g[2], g[3]);
         const m = matFor(s, L);
         mats.push(m);
         main = new THREE.Mesh(ghostGeo, m);
         grp.add(main);
       } else if (g[0] === 'win') {
         ghostGeo = gRound(g[1], g[2], g[3]);
         const m = matFor(s, L);
         mats.push(m);
         main = new THREE.Mesh(ghostGeo, m);
         grp.add(main);
         const gm = new THREE.MeshLambertMaterial({
           color: col(L.theme.glass),
           emissive: col(L.theme.glass),
           emissiveIntensity: 0.25,
         });
         mats.push(gm);
         s.glass = gm;
         const gl = new THREE.Mesh(gRound(g[1] * 0.72, g[2] * 0.72, g[3] + 0.04), gm);
         grp.add(gl);
         const bar = new THREE.Mesh(gRound(0.07, g[2] * 0.74, g[3] + 0.08), m);
         grp.add(bar);
         const bar2 = new THREE.Mesh(gRound(g[1] * 0.74, 0.07, g[3] + 0.08), m);
         grp.add(bar2);
       } else if (g[0] === 'door') {
         ghostGeo = gRound(g[1], g[2], g[3]);
         const m = matFor(s, L);
         mats.push(m);
         main = new THREE.Mesh(ghostGeo, m);
         grp.add(main);
         const km = new THREE.MeshLambertMaterial({ color: 0xffd34d, emissive: 0x664400 });
         mats.push(km);
         const knob = new THREE.Mesh(gRound(0.14, 0.14, 0.14), km);
         knob.position.set(g[1] * 0.3, -0.05, g[3] / 2 + 0.04);
         grp.add(knob);
         const pm = new THREE.MeshLambertMaterial({
           color: col(L.theme.glass),
           emissive: col(L.theme.glass),
           emissiveIntensity: 0.25,
         });
         mats.push(pm);
         s.glass = pm;
         const pane = new THREE.Mesh(gRound(g[1] * 0.5, g[2] * 0.22, g[3] + 0.03), pm);
         pane.position.y = g[2] * 0.26;
         grp.add(pane);
       }
       const bb = new THREE.Box3().setFromObject(grp);
       const sz = bb.getSize(new THREE.Vector3());
       const ctr = bb.getCenter(new THREE.Vector3());
       s.size = sz;
       s.center = ctr;
       s.mats = mats;
       s.ghostGeo = ghostGeo;
       s.main = main;
       return grp;
     }
     function ghostMat() {
       return new THREE.ShaderMaterial({
         uniforms: {
           uT: timeU,
           uCol: { value: new THREE.Color(0.35, 0.85, 1) },
           uA: { value: 0 },
           uHot: { value: 0 },
         },
         transparent: true,
         depthWrite: false,
         blending: THREE.AdditiveBlending,
         vertexShader:
           'varying vec3 vN;varying vec3 vW;varying vec3 vV;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vN=normalize(mat3(modelMatrix)*normal);vV=normalize(cameraPosition-w.xyz);gl_Position=projectionMatrix*viewMatrix*w;}',
         fragmentShader:
           'uniform vec3 uCol;uniform float uT,uA,uHot;varying vec3 vN;varying vec3 vW;varying vec3 vV;void main(){float f=pow(1.-abs(dot(normalize(vN),vV)),2.4);float ln=smoothstep(.86,1.,sin((vW.y*2.6-uT*2.4)*3.14159)*.5+.5);vec2 gp=abs(fract(vW.xz*2.)-.5);float gr=smoothstep(.44,.5,max(gp.x,gp.y));float a=min(.42,(.07+f*.3+ln*.14+gr*.06)*uA);float pulse=.85+.15*sin(uT*5.);vec3 c=uCol*(1.+uHot*.6)*pulse*(.45+f*.7);gl_FragColor=vec4(c,a);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}',
       });
     }

     function clearLevel() {
       if (!G.lv) return;
       for (const s of G.slots) {
         if (s.obj) {
           scene.remove(s.obj);
         }
         if (s.ghost) scene.remove(s.ghost);
         if (s.shadow) {
           scene.remove(s.shadow);
         }
         /* materials are NOT disposed: disposing the last user of a shader program frees it and the next level would
            compile it again (a hitch). Materials hold no GPU memory of their own; the shared textures stay resident. */
       }
       geoCache.forEach((g) => g.dispose());
       geoCache = new Map();
       G.slots = [];
       G.pieces = [];
       G.tray = [];
       G.queue = [];
       G.held = null;
     }
     let shadowTex = null,
       shadowGeo = null;
     function mkShadow() {
       if (!shadowTex) {
         const c = document.createElement('canvas');
         c.width = c.height = 64;
         const x = c.getContext('2d');
         const g = x.createRadialGradient(32, 32, 2, 32, 32, 31);
         g.addColorStop(0, 'rgba(0,0,0,.55)');
         g.addColorStop(1, 'rgba(0,0,0,0)');
         x.fillStyle = g;
         x.fillRect(0, 0, 64, 64);
         shadowTex = new THREE.CanvasTexture(c);
         shadowGeo = new THREE.PlaneGeometry(1, 1);
         shadowGeo.rotateX(-Math.PI / 2);
       }
       const m = new THREE.Mesh(
         shadowGeo,
         new THREE.MeshBasicMaterial({
           map: shadowTex,
           transparent: true,
           depthWrite: false,
           opacity: 0.6,
         })
       );
       m.renderOrder = 2;
       return m;
     }

     function loadLevel(idx, opts) {
       opts = opts || {};
       clearLevel();
       if (particles) {
         particles.n = 0;
         particles.mesh.count = 0;
         sparks.n = 0;
         sparks.mesh.count = 0;
         sparks.events.length = 0;
         beams.forEach((r) => (r.visible = false));
       }
       const L = genLevel(idx);
       G.lv = L;
       G.isDaily = !!opts.daily;
       G.dailyDay = G.isDaily ? opts.day : 0;
       G.dailySpec = G.isDaily && window.BBX ? window.BBX.dailySpec(opts.day) : null;
       if (G.isDaily) {
         L.daily = true;
         L.dailySpec = G.dailySpec;
         L.theme = G.dailySpec.palette;
         L.ev = 'none';
         L.mega = false;
         L.slots.forEach((s) => (s.gold = false));
       }
       G.misses = 0;
       G.time = 0;
       G.timerOn = false;
       G.lastSnap = -9;
       G.firstSnapDone = idx > 0;
       G.hintCool = 0;
       G.idle = 0;
       G.celebrate = 0;
       // Client Order (src/orders.js): optional request per house for bonus coins
       G.order = !G.isDaily && window.BBX ? window.BBX.orderFor(idx, L.slots.length, save.seed) : null;
       G.perfects = 0;
       G.maxCombo = 0;
       G.orderShown = false;
       updOrderHud(false);
       const night = L.ev === 'night';
       AU.night = night;
       const th = L.theme;
       const sk = night ? NIGHT.sky : th.sky;
       if (scene.fog) scene.fog.color.set(night ? NIGHT.sky[2] : th.sky[2]);
       skyU.top.value.set(sk[0]);
       skyU.mid.value.set(sk[1]);
       skyU.bot.value.set(sk[2]);
       hemi.intensity = night ? 0.5 : 1.35;
       sun.intensity = night ? 0.4 : 1.9;
       hemi.color.set(night ? '#8fa0ff' : '#e4f4ff');
       renderer.toneMappingExposure = night ? 1.15 : 1.02;
       themeDecor(th, night);
       syncTown(night, Math.max(L.w, L.d) / 2);
       padU.uSize.value.set(L.w + 2.6, L.d + 2.6);
       pad.scale.set(L.w + 2.6, L.d + 2.6, 1);
       padU.uCol.value.set(night ? '#16307a' : '#1d4fb8');
       // pieces + slots (each slot has its own piece object; key-matching makes same-key pieces interchangeable)
       for (const s of L.slots) {
         const obj = buildPieceObject(s, L);
         s.obj = obj;
         s.target = new THREE.Vector3(...s.pos);
         s.tq = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), s.rot);
         // ghost
         const gh = new THREE.Mesh(s.ghostGeo, ghostMat());
         gh.position.copy(s.target);
         gh.quaternion.copy(s.tq);
         gh.scale.setScalar(1.02);
         gh.visible = false;
         gh.renderOrder = 3;
         scene.add(gh);
         s.ghost = gh;
         s.filled = false;
         s.gA = 0;
         s.gHot = 0;
         // piece state
         const p = {
           slot: s,
           obj,
           state: 'preview',
           pos: s.target.clone(),
           q: s.tq.clone(),
           sc: 1,
           anim: null,
           sq: 0,
           sqv: 0,
           hover: 0,
           glow: 0,
           bob: Math.random() * 6,
           shadow: mkShadow(),
           home: new THREE.Vector3(),
           homeQ: new THREE.Quaternion(),
           homeS: 1,
           ready: false,
         };
         p.mats = s.mats;
         p.glass = s.glass;
         p.size = s.size;
         p.gold = !!s.gold;
         obj.traverse((o) => {
           if (o.isMesh) o.userData.pc = p;
         });
         s.piece = p;
         scene.add(obj);
         scene.add(p.shadow);
         p.shadow.visible = false;
         G.pieces.push(p);
         // rest orientation (lay flat on smallest dim)
         const sz = s.size;
         const e = new THREE.Euler();
         if (s.kind !== 'roof' && s.kind !== 'base' && s.kind !== 'floor') {
           if (sz.z <= sz.y && sz.z <= sz.x) e.x = -Math.PI / 2;
           else if (sz.x <= sz.y) e.z = Math.PI / 2;
         }
         const yawR = (Math.random() - 0.5) * 0.8;
         const q1 = new THREE.Quaternion().setFromEuler(e);
         const q0 = new THREE.Quaternion().setFromAxisAngle(
           new THREE.Vector3(0, 1, 0),
           yawR + (s.rot || 0) * 0
         );
         p.homeQ.copy(q0).multiply(q1);
         const box = new THREE.Box3().setFromObject(obj); // at identity (obj not yet transformed)
         p.rest = computeRest(obj, p.homeQ);
       }
       G.slots = L.slots;
       // tray queue: random order
       const r = rng(idx * 17 + 5);
       G.queue = G.pieces.slice();
       for (let i = G.queue.length - 1; i > 0; i--) {
         const j = Math.floor(r() * (i + 1));
         [G.queue[i], G.queue[j]] = [G.queue[j], G.queue[i]];
       }
       if (idx === 0) {
         G.queue.sort((a, b) => order(a) - order(b));
       }
       G.tray = [];
       fitCamera(L);
       for (const p of G.pieces) {
         p.obj.position.copy(p.pos);
         p.obj.quaternion.copy(p.q);
         p.obj.scale.setScalar(1);
       }
       AU.intensity = 0;
       updateHudStatic();
       updateProgress();
     }
     function order(p) {
       return (
         { base: 0, wall: 1, floor: 2, door: 3, win: 3, roof: 4, extra: 5 }[p.slot.kind] || 3
       );
     }
     function computeRest(obj, q) {
       // returns {yOff, ext(max horiz extent)} for obj at quaternion q, scale 1
       const o = obj.clone(false);
       const tmp = new THREE.Box3();
       const qq = q.clone();
       const v = new THREE.Vector3();
       let minY = 1e9,
         minX = 1e9,
         maxX = -1e9,
         minZ = 1e9,
         maxZ = -1e9;
       obj.updateMatrixWorld(true);
       obj.traverse((m) => {
         if (!m.isMesh) return;
         const pa = m.geometry.attributes.position;
         const step = Math.max(1, Math.floor(pa.count / 200));
         const mm = new THREE.Matrix4().compose(m.position, m.quaternion, m.scale);
         for (let i = 0; i < pa.count; i += step) {
           v.fromBufferAttribute(pa, i).applyMatrix4(mm).applyQuaternion(qq);
           if (v.y < minY) minY = v.y;
           if (v.x < minX) minX = v.x;
           if (v.x > maxX) maxX = v.x;
           if (v.z < minZ) minZ = v.z;
           if (v.z > maxZ) maxZ = v.z;
         }
       });
       return {
         yOff: -minY,
         cx: (minX + maxX) / 2,
         cz: (minZ + maxZ) / 2,
         ext: Math.max(maxX - minX, maxZ - minZ),
       };
     }

     // tray: 2 rows x 5 in front of the house
     const TRAY = { cols: 5, rows: 2, cell: 1.95 };
     function trayCell(i) {
       const c = i % TRAY.cols,
         r = Math.floor(i / TRAY.cols);
       const L = G.lv;
       return new THREE.Vector3(
         (c - (TRAY.cols - 1) / 2) * TRAY.cell,
         0,
         L.d / 2 + 2.3 + r * TRAY.cell * 1.05
       );
     }
     function slotAvailable(s) {
       return (
         !s.filled &&
         s.req.every((id) => {
           const dep = G.slots.find((x) => x.id === id);
           return dep && dep.filled;
         })
       );
     }
     function pieceReady(p) {
       return G.slots.some((s) => s.key === p.slot.key && slotAvailable(s));
     }
     function refillTray(animate) {
       // keep at least one placeable piece visible
       const max = TRAY.cols * TRAY.rows;
       while (G.tray.length < max && G.queue.length) {
         G.tray.push(G.queue.shift());
       }
       for (let guard = 0; guard < 4; guard++) {
         const readyN = G.tray.filter((p) => p.state !== 'held' && pieceReady(p)).length;
         if (readyN >= 3 || !G.queue.length) break;
         const qi = G.queue.findIndex(pieceReady);
         if (qi < 0) break;
         const out = G.tray.findIndex((p) => p.state === 'yard' && !pieceReady(p));
         const inP = G.queue.splice(qi, 1)[0];
         if (out >= 0) {
           const ob = G.tray[out];
           G.queue.push(ob);
           ob.anim = null;
           ob.state = 'hidden';
           ob.obj.visible = false;
           ob.shadow.visible = false;
           G.tray[out] = inP;
         } else if (G.tray.length < TRAY.cols * TRAY.rows) G.tray.push(inP);
         else {
           G.queue.unshift(inP);
           break;
         }
       }
       G.tray.forEach((p, i) => {
         const cell = trayCell(i);
         const ext = p.rest.ext || 1;
         const sc = Math.min(1, (TRAY.cell * 0.86) / ext);
         const home = new THREE.Vector3(
           cell.x - p.rest.cx * sc,
           p.rest.yOff * sc + 0.02,
           cell.z - p.rest.cz * sc
         );
         const wasHidden = p.state === 'hidden' || !p.obj.visible;
         p.home.copy(home);
         p.homeS = sc;
         p.cell = cell;
         if (p.state === 'yard' || p.state === 'hidden' || p.state === 'returning') {
           if (wasHidden) {
             p.obj.visible = true;
             p.pos.copy(home).add(new THREE.Vector3(0, -1.5, 0));
             p.q.copy(p.homeQ);
             p.sc = 0.01;
             flyTo(p, home, p.homeQ, sc, 0.45, 0.3, () => {
               p.state = 'yard';
             });
             p.state = 'returning';
           } else if (
             (p.state === 'yard' && p.pos.distanceTo(home) > 0.05) ||
             (p.state === 'returning' && p.anim && p.anim.p1.distanceTo(home) > 0.05)
           ) {
             flyTo(p, home, p.homeQ, sc, 0.35, 0.4, () => {
               p.state = 'yard';
             });
             p.state = 'returning';
           }
         }
       });
       for (const p of G.queue) {
         if (p.state !== 'hidden' && p.state !== 'placed') {
           p.state = 'hidden';
           p.obj.visible = false;
           p.shadow.visible = false;
         }
       }
       G.pieces.forEach((p) => (p.ready = pieceReady(p)));
     }
     function flyTo(p, pos, q, sc, dur, arc, done) {
       p.anim = {
         p0: p.pos.clone(),
         q0: p.q.clone(),
         s0: p.sc,
         p1: pos.clone(),
         q1: q.clone(),
         s1: sc,
         t: 0,
         dur,
         arc,
         done,
       };
     }
     // ============================================================
     // GPU WARM-UP (quality-mandate 0s: 0 shader compiles / texture uploads after loading). At boot one tiny hidden mesh per
     // material variant the game can ever draw (every texture family, gold, glass / knob emissive, ghost, contact shadow,
     // pet eyes) is compiled and every texture uploaded. The warm materials are kept in WARM so their programs are never
     // released; level changes never dispose materials either (60-levelbuild.js clearLevel).
     // ============================================================
     const WARM = [];
     function warmGpu() {
       const grp = new THREE.Group(),
         geo = gRound(0.2, 0.2, 0.2);
       const add = (m) => {
         WARM.push(m);
         const me = new THREE.Mesh(geo, m);
         me.frustumCulled = false;
         grp.add(me);
       };
       for (const fam in TEX) add(texMat(fam, { color: 0xffffff, emissive: 0x000000 }));
       const gold = texMat('plaster', { color: 0xffcf3a, emissive: 0xa86a00 });
       gold.emissiveIntensity = 0.35;
       add(gold);
       add(
         new THREE.MeshLambertMaterial({
           color: 0x9fe0ff,
           emissive: 0x9fe0ff,
           emissiveIntensity: 0.25,
         })
       );
       add(new THREE.MeshLambertMaterial({ color: 0xffd34d, emissive: 0x664400 }));
       add(ghostMat());
       add(new THREE.MeshBasicMaterial({ color: 0x1b2a4a }));
       const sh = mkShadow();
       WARM.push(sh.material);
       grp.add(sh);
       grp.position.set(0, -50, 0); /* below the ground: compiled, never visible */
       scene.add(grp);
       for (const fam in TEX) {
         renderer.initTexture(TEX[fam].map);
         renderer.initTexture(TEX[fam].nrm);
       }
       if (sh.material.map) renderer.initTexture(sh.material.map);
       if (ground && ground.material.map) {
         renderer.initTexture(ground.material.map);
         renderer.initTexture(ground.material.normalMap);
       }
       // FX pools are invisible (count 0 / visible false) at boot, so they would compile on the first celebration:
       // show one instance of each for the boot frames only (the loader still covers the canvas)
       const restore = [];
       for (const pool of [particles, sparks]) {
         const c0 = pool.mesh.count;
         pool.mesh.count = Math.max(1, c0);
         restore.push(() => (pool.mesh.count = c0));
       }
       beams[0].visible = true;
       restore.push(() => (beams[0].visible = false));
       grp.userData.restore = restore;
       simStat.warm = WARM.length;
       return grp; /* the caller runs grp.userData.restore and removes it after drawing once through the composer (linear target) AND straight to the
                        screen (sRGB): the two outputs are different shader variants */
     }
     // ============================================================
     // CAMERA
     // ============================================================
     function fitCamera(L, titleMode) {
       const pts = [];
       const hw = L.w / 2 + 0.6,
         hd = L.d / 2 + 0.6;
       for (const x of [-hw, hw])
         for (const z of [-hd, hd])
           for (const y of [0, L.H + 0.3]) pts.push(new THREE.Vector3(x, y, z));
       const rows = Math.min(TRAY.rows, Math.ceil(L.slots.length / TRAY.cols));
       const tx = (TRAY.cols / 2) * TRAY.cell,
         tz0 = L.d / 2 + 1.2,
         tz1 = L.d / 2 + 2.3 + TRAY.cell * 1.05 * (rows - 1) + 1.1;
       if (titleMode) {
         const px = L.w / 2 + 1.3,
           pz = L.d / 2 + 1.3;
         for (const x of [-px, px])
           for (const z of [-pz, pz]) pts.push(new THREE.Vector3(x, 0, z));
       }
       if (!titleMode)
         for (const x of [-tx, tx])
           for (const z of [tz0, tz1]) pts.push(new THREE.Vector3(x, 0.4, z));
       const TOP = titleMode ? 0.36 : 0.56,
         BOT = titleMode ? -0.02 : -0.8,
         XL = titleMode ? 0.66 : 0.92;
       const tgt = new THREE.Vector3(0, L.H * 0.3, titleMode ? 0 : (-L.d / 2 + tz1) / 2);
       let dist = 20;
       for (let iter = 0; iter < 3; iter++) {
         let lo = 6,
           hi = 90;
         for (let k = 0; k < 22; k++) {
           const mid = (lo + hi) / 2;
           placeCam(tgt, mid, 0, cam.elev, 38);
           let ok = true;
           for (const p of pts) {
             TMP.v2.copy(p).applyMatrix4(camera.matrixWorldInverse);
             if (TMP.v2.z > -1) {
               ok = false;
               break;
             }
             const v = TMP.v1.copy(p).project(camera);
             if (Math.abs(v.x) > XL || v.y > TOP || v.y < BOT) {
               ok = false;
               break;
             }
           }
           if (ok) hi = mid;
           else lo = mid;
         }
         dist = hi;
         placeCam(tgt, dist, 0, cam.elev, 38);
         let mnY = 9,
           mxY = -9;
         for (const p of pts) {
           const v = TMP.v1.copy(p).project(camera);
           mnY = Math.min(mnY, v.y);
           mxY = Math.max(mxY, v.y);
         }
         const want = (TOP + BOT) / 2,
           have = (mnY + mxY) / 2;
         const up = TMP.v2.set(0, 1, 0).applyQuaternion(camera.quaternion);
         tgt.addScaledVector(up, (have - want) * dist * Math.tan((19 * Math.PI) / 180) * 0.9);
       }
       cam.distT = dist;
       cam.tgtT.copy(tgt);
       if (G.state === 'boot' || G.snapCam) {
         cam.dist = dist;
         cam.tgt.copy(tgt);
         G.snapCam = false;
       }
     }
     function placeCam(tgt, dist, yaw, elev, fov) {
       camera.fov = fov;
       camera.updateProjectionMatrix();
       camera.position.set(
         tgt.x + Math.sin(yaw) * Math.cos(elev) * dist,
         tgt.y + Math.sin(elev) * dist,
         tgt.z + Math.cos(yaw) * Math.cos(elev) * dist
       );
       camera.lookAt(tgt);
       camera.updateMatrixWorld();
     }
     let camFovCur = 38;
     function updCamera(dt, rawDt) {
       cam.yaw = damp(cam.yaw, cam.yawT + cam.orbit, 4, rawDt);
       cam.dist = damp(cam.dist, cam.distT, 3, rawDt);
       cam.tgt.x = damp(cam.tgt.x, cam.tgtT.x, 3, rawDt);
       cam.tgt.y = damp(cam.tgt.y, cam.tgtT.y, 3, rawDt);
       cam.tgt.z = damp(cam.tgt.z, cam.tgtT.z, 3, rawDt);
       const sway = Math.sin(timeU.value * 0.27) * 0.015;
       const fovT = 38 - G.fovPunch * 2.2;
       if (Math.abs(camFovCur - fovT) > 0.01) {
         camFovCur = lerp(camFovCur, fovT, 0.25);
         camera.fov = camFovCur;
         camera.updateProjectionMatrix();
       }
       camDirectorFrame(rawDt);
       // effective aim = base target pulled toward the focus point / held piece; distance pushed in by the moment
       const aim = TMP.v4.copy(cam.tgt);
       if (CD.row && CD.k > 0) aim.lerp(CD.at, CD.row.aim * CD.k);
       if (CD.leanK > 0.001 && CD.lean) aim.lerp(CD.lean, 0.12 * CD.leanK);
       const dist =
         cam.dist * (1 - (CD.row ? CD.row.push * CD.k : 0) - 0.14 * CD.hero + 0.1 * CD.intro);
       const y = cam.yaw + sway,
         e = cam.elev + Math.sin(timeU.value * 0.21) * 0.01 - 0.07 * CD.hero + 0.06 * CD.intro;
       camera.position.set(
         aim.x + Math.sin(y) * Math.cos(e) * dist,
         aim.y + Math.sin(e) * dist,
         aim.z + Math.cos(y) * Math.cos(e) * dist
       );
       camera.lookAt(aim);
       if (G.shake > 0) {
         /* smooth-noise shake as a camera-space translation after lookAt: no roll, no jitter (0u) */
         const s = G.shake * G.shake * 0.3,
           tt = timeU.value;
         camera.translateX(sNoise1(tt, 1.3) * s);
         camera.translateY(sNoise1(tt, 7.9) * s);
         G.shake = Math.max(0, G.shake - rawDt * 3.2);
       }
       G.fovPunch = Math.max(0, G.fovPunch - rawDt * 3);
     }
     function toScreen(v, out) {
       const p = TMP.v3.copy(v).project(camera);
       out.x = ((p.x + 1) / 2) * SW;
       out.y = ((1 - p.y) / 2) * SH;
       out.z = p.z;
       return out;
     }
     // ============================================================
     // CAMERA DIRECTOR — cinematic focus moments layered on the base camera (65-camera.js), all damped, horizon never rolls
     // (quality-mandate 0u). Kinds:
     //   snap      : a short push-in + aim toward the slot that just filled (perfect / gold / combo push harder)
     //   celebrate : a hero dolly-in and a lower angle on the finished house while it orbits
     //   intro     : each level opens slightly wide and high, then settles (a reveal)
     //   drag lean : while a piece is held the aim leans toward it (a few percent), so the view follows the hand
     // Shake is smooth noise applied as a camera-space translation after lookAt (never random jitter).
     // ============================================================
     const CAM_FOCUS = {
       snap: { aim: 0.18, push: 0.06, hold: 0.12, out: 0.55 },
       combo: { aim: 0.24, push: 0.09, hold: 0.14, out: 0.6 },
       perfect: { aim: 0.34, push: 0.13, hold: 0.2, out: 0.75 },
       gold: { aim: 0.4, push: 0.16, hold: 0.24, out: 0.85 },
     };
     const CD = {
       at: null,
       k: 0,
       t: 0,
       row: null,
       aim: 0,
       push: 0,
       lean: null,
       leanK: 0,
       hero: 0,
       intro: 0,
     };
     function camFocus(kind, pos) {
       const row = CAM_FOCUS[kind];
       if (!row || !pos || window.__noCamFx) return; /* __noCamFx: QA broken mode */
       if (CD.row && CD.k > 0.3 && row.push < CD.row.push)
         return; /* a bigger moment is still playing */
       CD.at = CD.at || new THREE.Vector3();
       CD.at.copy(pos);
       CD.row = row;
       CD.t = 0;
     }
     function camIntro() {
       CD.intro = 1;
     }
     // returns nothing; writes the effective aim / distance / elevation offsets into CD for updCamera
     function camDirectorFrame(rawDt) {
       // focus envelope: ease in over 0.12 s, hold, ease out
       if (CD.row) {
         CD.t += rawDt;
         const r = CD.row,
           tin = 0.12;
         CD.k =
           CD.t < tin
             ? easeOut(CD.t / tin)
             : CD.t < tin + r.hold
               ? 1
               : Math.max(0, 1 - easeInOut((CD.t - tin - r.hold) / r.out));
         if (CD.t > tin + r.hold + r.out) CD.row = null;
       } else CD.k = 0;
       // drag lean toward the held piece
       const want = G.held && G.state === 'play' ? 1 : 0;
       CD.leanK = damp(CD.leanK, want, 6, rawDt);
       if (G.held) (CD.lean = CD.lean || new THREE.Vector3()).copy(G.held.pos);
       CD.hero = damp(CD.hero, G.state === 'celebrate' ? 1 : 0, 2.2, rawDt);
       CD.intro = damp(CD.intro, 0, 1.6, rawDt);
     }
     // smooth noise in [-1, 1] (three detuned sines): shake without per-frame randomness
     const sNoise1 = (t, s) =>
       Math.sin(t * 13.1 + s) * 0.5 +
       Math.sin(t * 23.7 + s * 2.1) * 0.3 +
       Math.sin(t * 41.3 + s * 3.7) * 0.2;
     // ============================================================
     // INPUT
     // ============================================================
     let ptr = { id: null, x: 0, y: 0, sx: 0, sy: 0, mode: null, moved: 0 };
     const canvas = $('gl');
     function ndcFrom(x, y) {
       TMP.ndc.set((x / SW) * 2 - 1, -(y / SH) * 2 + 1);
       return TMP.ndc;
     }
     function pickPiece(x, y) {
       TMP.ray.setFromCamera(ndcFrom(x, y), camera);
       const objs = G.tray
         .filter((p) => p.state === 'yard' || p.state === 'returning')
         .map((p) => p.obj);
       const hit = TMP.ray.intersectObjects(objs, true)[0];
       if (hit && hit.object.userData.pc) return hit.object.userData.pc;
       let best = null,
         bd = 46;
       const sp = { x: 0, y: 0, z: 0 };
       for (const p of G.tray) {
         if (p.state !== 'yard' && p.state !== 'returning') continue;
         toScreen(TMP.v1.copy(p.pos), sp);
         const d = Math.hypot(sp.x - x, sp.y - y);
         if (d < bd) {
           bd = d;
           best = p;
         }
       }
       return best;
     }
     canvas.addEventListener('pointerdown', (e) => {
       audioUnlock();
       G.idle = 0;
       if (handPair && !(G.lv && G.lv.idx === 0 && !G.firstSnapDone)) hideHand();
       if (ptr.id !== null) {
         // a finger whose lift never arrived: end it like a lift where it last was (drops a held piece), then take over
         endPtr({ pointerId: ptr.id, type: 'pointerup' });
       }
       const s = toStage(e);
       ptr = { id: e.pointerId, x: s.x, y: s.y, sx: s.x, sy: s.y, mode: null, moved: 0, t: performance.now() };
       try {
         canvas.setPointerCapture(e.pointerId);
       } catch (_) {}
       if (G.state === 'play' && !G.paused) {
         const p = pickPiece(s.x, s.y);
         if (p) {
           startHold(p, s.x, s.y);
           ptr.mode = 'hold';
           return;
         }
       }
       ptr.mode = 'orbit';
       // a still tap on the title whose lift never arrives still starts play after 450 ms; a late lift is then ignored
       if (G.state === 'title' && !openP) {
         const p0 = ptr;
         setTimeout(() => {
           if (
             ptr === p0 &&
             ptr.mode === 'orbit' &&
             ptr.moved < 12 &&
             Math.hypot(ptr.x - ptr.sx, ptr.y - ptr.sy) < 24 &&
             G.state === 'title' &&
             !openP
           )
             endPtr({ pointerId: ptr.id, type: 'pointerup' });
         }, 450);
       }
     });
     canvas.addEventListener('pointermove', (e) => {
       if (e.pointerId !== ptr.id) return;
       ptr.t = performance.now();
       if (ptr.mode === 'hold')
         ftue('action'); /* dragging is the core verb (throttled to 4 Hz in ftue) */
       const s = toStage(e);
       const dx = s.x - ptr.x;
       ptr.x = s.x;
       ptr.y = s.y;
       ptr.moved += Math.abs(dx);
       if (
         ptr.mode === 'orbit' &&
         (G.state === 'play' || G.state === 'title' || G.state === 'done')
       ) {
         cam.yawT = clamp(cam.yawT - dx * 0.0065, -0.7, 0.7);
       }
     });
     function endPtr(e) {
       if (e.pointerId !== ptr.id) return;
       if (ptr.mode === 'hold')
         releaseHold(e.type === 'pointercancel' || e.type === 'lostpointercapture');
       // a tap (no drag) anywhere on the title = PLAY (first feed tap must start play)
       const titleTap =
         e.type === 'pointerup' &&
         ptr.mode === 'orbit' &&
         ptr.moved < 12 &&
         G.state === 'title' &&
         !openP;
       ptr.id = null;
       ptr.mode = null;
       if (titleTap) {
         play('ui');
         beginLevel(true);
       }
     }
     canvas.addEventListener('pointerup', endPtr);
     canvas.addEventListener('pointercancel', endPtr);
     canvas.addEventListener('lostpointercapture', endPtr);
     function forceUp() {
       if (ptr.mode === 'hold') releaseHold(true);
       ptr.id = null;
       ptr.mode = null;
     }
     document.addEventListener('visibilitychange', () => {
       if (document.hidden) {
         forceUp();
         persist(true);
         if (G.state === 'play' && !G.paused) openPause();
         try {
           AU.ctx && AU.ctx.suspend();
         } catch (e) {}
       } else {
         try {
           AU.ctx && AU.started && AU.ctx.resume();
         } catch (e) {}
       }
     });
     window.addEventListener('blur', () => forceUp());
     // ============================================================
     // HOLD / SNAP
     // ============================================================
     function candidates(p, availOnly) {
       return G.slots.filter(
         (s) => s.key === p.slot.key && !s.filled && (!availOnly || slotAvailable(s))
       );
     }
     function startHold(p, x, y) {
       if (!G.timerOn) {
         G.timerOn = true;
       }
       G.held = p;
       ftue('action');
       p.state = 'held';
       p.anim = null;
       G.idle = 0;
       hideHand();
       const av = candidates(p, true);
       const all = av.length ? av : candidates(p, false);
       let h = all.length ? Math.min(...all.map((s) => s.target.y)) : p.slot.target.y;
       p.planeY = h;
       p.hover = 0;
       p.lastNear = null;
       p.dragOff = p.dragOff || new THREE.Vector3();
       const hit = planeHit(x, y, h);
       if (hit) {
         p.dragOff.copy(p.pos).sub(hit);
         p.dragOff.y = 0;
       }
       p.grab = 0;
       play('pick');
       burstSpark(p.pos.x, p.pos.y + 0.3, p.pos.z, 8, col('#9fe7ff'), 2.5);
       for (const s of G.slots) {
         s.hint = false;
       }
     }
     // returns a SHARED vector (no per-frame allocation): copy it if it must outlive the call
     const HIT = { v: null };
     function planeHit(x, y, h) {
       TMP.ray.setFromCamera(ndcFrom(x, y), camera);
       TMP.plane.set(TMP.v2.set(0, 1, 0), -h);
       const out = HIT.v || (HIT.v = new THREE.Vector3());
       return TMP.ray.ray.intersectPlane(TMP.plane, out) ? out : null;
     }
     function magnetR() {
       return (
         (G.lv.idx === 0 ? 2.4 : 1.15 + 1.4 * (1 - Math.pow(0.85, save.up.mag))) * TUN().magnetMul
       );
     }
     let dragTrailT = 0;
     function updHeld(dt, rawDt) {
       const p = G.held;
       if (!p) return;
       dragTrailT += rawDt;
       if (dragTrailT > 0.055 && sparks && sparks.n < (quality >= 2 ? 140 : 320)) {
         dragTrailT = 0;
         sparks.spawn(p.pos.x, p.pos.y + 0.15, p.pos.z, 0, 0.45, 0, 0.24, 0.045,
           TMP.c.set(p.gold ? '#ffd24a' : '#a9edff'), { g: 0, drag: 5, kind: 2, spin: 0 });
       }
       p.grab = Math.min(1, p.grab + rawDt * 5);
       const hit = planeHit(ptr.x, ptr.y - 34, p.planeY); // finger offset upward on screen
       if (!hit) return;
       p.dragOff.multiplyScalar(Math.exp(-rawDt * 9));
       const want = hit.add(p.dragOff);
       // magnet
       const R = magnetR();
       let near = null,
         nd = 1e9;
       for (const s of G.slots) {
         if (s.key !== p.slot.key || s.filled || !slotAvailable(s))
           continue; /* = candidates(p, true), no array per frame */
         const d = Math.hypot(want.x - s.target.x, want.z - s.target.z);
         if (d < nd) {
           nd = d;
           near = s;
         }
       }
       let lockedNear = null;
       if (!near || nd > R) {
         for (const s of G.slots) {
           if (s.key !== p.slot.key || s.filled || slotAvailable(s)) continue;
           const d = Math.hypot(want.x - s.target.x, want.z - s.target.z);
           if (d < R) lockedNear = s;
         }
       }
       const inR = near && nd < R;
       if (inR && p.lastNear !== near) {
         play('hover');
         near.gPop = 1;
       }
       if (lockedNear && p.lastLocked !== lockedNear) {
         toast(t('order'));
         play('lock');
       }
       p.lastLocked = lockedNear;
       p.lastNear = inR ? near : null;
       p.nearD = inR ? nd / R : 1;
       // mercy (PC rows 5, 26): a drop just outside the magnet (< 1.6 R) still lands as a plain snap; a far drop flies home
       p.mercy = !inR && near && nd < R * 1.6 ? near : null;
       const tgt = inR ? TMP.v1.copy(want).lerp(near.target, 0.55) : want;
       const lift = inR ? 0.15 : 0.55;
       p.pos.x = damp(p.pos.x, tgt.x, 22, rawDt);
       p.pos.z = damp(p.pos.z, tgt.z, 22, rawDt);
       p.pos.y = damp(p.pos.y, p.planeY + lift + Math.sin(timeU.value * 6) * 0.05, 14, rawDt);
       const tq = inR ? near.tq : p.slot.tq;
       p.q.slerp(tq, 1 - Math.exp(-rawDt * 12));
       p.sc = damp(p.sc, 1, 10, rawDt);
       p.glow = damp(p.glow, inR ? 1 : 0, 12, rawDt);
       // hot slots
       for (const s of G.slots) {
         s.hot = s === p.lastNear;
         s.match = s.key === p.slot.key && slotAvailable(s);
       }
     }
     function releaseHold(cancel) {
       const p = G.held;
       if (!p) return;
       G.held = null;
       for (const s of G.slots) {
         s.hot = false;
         s.match = false;
       }
       const near = p.lastNear || p.mercy;
       if (near && !cancel) {
         doSnap(p, near, !!p.lastNear && p.nearD < 0.35);
       } else {
         if (!cancel && G.timerOn) {
           G.misses++;
           play('miss');
           burstDust(p.pos.x, p.pos.y, p.pos.z, 6, col('#ffffff'), 2);
         }
         p.state = 'returning';
         flyTo(p, p.home, p.homeQ, p.homeS, 0.4, 1.2, () => {
           p.state = 'yard';
           p.sqv = -3;
           if (G.lv && G.lv.idx === 0) setTimeout(tutorialHand, 300);
         });
       }
       p.glow = 0;
     }
     function doSnap(p, slot, perfect) {
       // swap identity if interchangeable slot differs
       if (slot !== p.slot) {
         const other = slot.piece;
         const os = p.slot; // exchange slot ownership
         slot.piece = p;
         os.piece = other;
         p.slot = slot;
         other.slot = os;
       }
       slot.filled = true;
       p.state = 'snapping';
       const now = G.time;
       const quick = now - G.lastSnap < 3.2;
       G.combo = quick ? G.combo + 1 : 1;
       G.maxCombo = Math.max(G.maxCombo || 0, G.combo);
       G.lastSnap = now;
       flyTo(p, slot.target, slot.tq, 1, 0.11, 0, () => {
         ftue('reward', perfect ? 'perfect' : 'snap');
         if (perfect) G.perfects = (G.perfects || 0) + 1;
         updOrderHud(true);
         p.state = 'placed';
         p.pos.copy(slot.target);
         p.q.copy(slot.tq);
         p.sc = 1;
         p.sqv = -7;
         p.sq = 0;
         slot.ghost.visible = false;
         const top = slot.target.y + (slot.kind === 'roof' ? 0 : -(p.size.y / 2));
         const bc = col(G.lv.theme[slot.color] || '#fff');
         burstDust(
           slot.target.x,
           Math.max(0.1, top),
           slot.target.z,
           perfect ? 22 : 14,
           bc.clone().lerp(col('#ffffff'), 0.4),
           3.2
         );
         burstSpark(
           slot.target.x,
           slot.target.y,
           slot.target.z,
           perfect ? Math.min(64, 26 + G.combo * 4) : 14,
           perfect ? col('#ffd24a') : col('#8fe9ff'),
           perfect ? 4.5 + Math.min(2, G.combo * 0.08) : 4.5
         );
         shockwave(slot.target.x, slot.target.z, p.gold || perfect ? col('#ffd24a') : col('#8fe9ff'),
           1.8 + Math.min(1.2, G.combo * 0.08));
         beam(
           slot.target.x,
           Math.max(0.06, top - 0.1),
           slot.target.z,
           Math.max(p.size.x, p.size.z),
           perfect || p.gold ? 4.2 : 2.4 + Math.min(G.combo, 5) * 0.25,
           perfect ? 0.75 : 0.55,
           p.gold || perfect ? col('#ffd24a') : col('#8fe9ff'),
           perfect ? 3 : 2.2
         );
         p.flash = 1; /* the piece itself lights up and cools down to its colour */
         const moment = p.gold ? 'gold' : perfect ? 'perfect' : G.combo >= 3 ? 'combo' : 'snap';
         fx(moment);
         camFocus(moment, slot.target); /* cinematic push-in on the slot that just filled */
         // neighbors react
         for (const q of G.pieces) {
           if (q !== p && q.state === 'placed' && q.pos.distanceTo(p.pos) < 4) q.sqv -= 2.2;
         }
         play('snap', G.combo - 1 + (perfect ? 1 : 0), perfect);
         // popup
         const sp = toScreen(slot.target, { x: 0, y: 0 });
         let label = null,
           cls = 'mid';
         const step = comboStep(G.combo);
         if (perfect) {
           label = t('perfect');
           cls = 'big';
         } else if (step) {
           label = t(step.k);
           cls = 'mid ' + step.c;
         }
         if (label) popText(label, sp.x, sp.y - 20, cls);
         let gain = 1 + (perfect ? 1 : 0) + Math.floor(G.combo / 3);
         if (p.gold) {
           gain += 8;
           burstSpark(slot.target.x, slot.target.y, slot.target.z, Math.min(72, 40 + G.combo * 3), col('#ffd24a'), 6);
         }
         addCoins(gain, sp.x, sp.y);
         if (G.combo >= 2) {
           const c = $('hCombo');
           c.textContent = t('combo') + ' x' + G.combo;
           c.classList.add('on');
           clearTimeout(c._t);
           c._t = setTimeout(() => c.classList.remove('on'), 1400);
         }
         G.firstSnapDone = true;
         afterPlace();
       });
       // remove from tray
       const ti = G.tray.indexOf(p);
       if (ti >= 0) G.tray.splice(ti, 1);
     }
     function afterPlace() {
       const L = G.lv;
       G.idle = 0;
       hideHand();
       if (L.idx === 0) setTimeout(tutorialHand, 700);
       const placed = G.slots.filter((s) => s.filled).length;
       updateProgress();
       AU.intensity = placed / L.slots.length;
       // newly available ghosts pop
       for (const s of G.slots) {
         const av = slotAvailable(s);
         if (av && !s.wasAv) {
           s.gPop = 1;
         }
         s.wasAv = av;
       }
       if (placed === L.slots.length) {
         startCelebrate();
         return;
       }
       refillTray();
     }
     // ============================================================
     // CELEBRATION / COMPLETE
     // ============================================================
     let result = null;
     function startCelebrate() {
       hideHand();
       G.state = 'celebrate';
       G.celebrate = 0;
       G.timerOn = false;
       hideHand();
       const L = G.lv;
       const t3 = G.time;
       const tun = TUN();
       const s2 = t3 <= L.par * tun.parMul;
       const s3 = G.misses === 0;
       const stars = 1 + (s2 ? 1 : 0) + (s3 ? 1 : 0);
       // Standard house rewards remain unchanged. A daily run never mutates normal level/house/star streak.
       const ord = G.order;
       const ordOk =
         !!ord &&
         window.BBX.orderDone(ord, { perfects: G.perfects, maxCombo: G.maxCombo }, t3, L.par * tun.parMul);
       const ordBonus = ordOk ? Math.round(ord.reward * tun.coinMul * (1 + petPerk())) : 0;
       let coins = 0,
         dailyBonus = 0;
       if (G.isDaily) {
         const fresh = save.dailyDoneDay !== G.dailyDay;
         dailyBonus = fresh ? Math.round((100 + (stars - 1) * 25) * tun.coinMul * (1 + petPerk())) : 0;
         coins = dailyBonus;
         if (fresh) {
           save.dailyDoneDay = G.dailyDay;
           save.dailyBadges = (save.dailyBadges || 0) + 1;
         }
       } else {
         const base = 15 + L.idx * 3;
         const mult = [1, 1.3, 1.7][stars - 1];
         const evm = L.ev === 'rush' ? 1.5 : L.ev === 'rainbow' ? 1.25 : 1;
         const up = 1 + 0.2 * save.up.coin;
         if (stars === 3) save.streak++;
         else save.streak = 0;
         const strk = 1 + 0.1 * Math.min(save.streak > 1 ? save.streak - 1 : 0, 10);
         const megaM = L.mega ? window.BBX.MEGA.coinMul : 1;
         coins = Math.round(base * mult * evm * up * strk * megaM * tun.coinMul * (1 + petPerk())) + ordBonus;
         save.stars += stars;
         save.houses++;
         recentStars.push(stars);
         if (recentStars.length > 5) recentStars.shift();
         prefetchLevel(L.idx + 1);
         save.level = Math.max(save.level, L.idx + 1);
         save.best = Math.max(save.best, save.level);
       }
       save.coins += coins;
       result = {
         stars,
         coins,
         s2,
         s3,
         time: t3,
         par: Math.round(L.par * tun.parMul),
         streak: G.isDaily ? save.streak : save.streak,
         egg: !G.isDaily && (save.houses % 5 === 0 || !!L.mega),
         order: !G.isDaily && ord ? { ok: ordOk, bonus: ordBonus, client: ord.client } : null,
         daily: !!G.isDaily,
         dailyBonus,
         dailyTheme: G.isDaily && G.dailySpec ? G.dailySpec.title : null,
         houseNumber: G.isDaily ? save.houses + 1 : save.houses,
       };
       persist(true);
       if (G.lv) syncTown(AU.night, Math.max(G.lv.w, G.lv.d) / 2);
       ftue('goal');
       ftue('win');
       ftue('progress', 'stars');
       try {
         const l = LIB();
         if (!G.isDaily && l && l.addPlayerScoreToLeaderboard && MODE === 'play') {
           const pr = l.addPlayerScoreToLeaderboard(save.stars, 50);
           if (pr && pr.then)
             pr.then((r) => {
               if (r && r.entries) {
                 rivalBoard = r;
                 if (G.state === 'done') renderRival();
                 renderHudRival();
               }
             }).catch(() => {});
         }
       } catch (e) {}
       play('complete');
       fx('complete');
       flash(0.55);
       const c = cam.tgtT;
       beam(0, 0.05, 0, Math.max(L.w, L.d) * 1.15, L.H + 6, 1.4, col('#ffd24a'), 3);
       burstSpark(0, L.H * 0.6, 0, 60, col('#ffe07a'), 7, 1.4);
       confetti(L.mega ? 220 : 110);
       if (L.mega) hap('complete');
       for (let i = 0; i < (L.mega ? 12 : 5); i++)
         firework(
           (Math.random() - 0.5) * L.w * 2.2,
           -L.d / 2 - 2 - Math.random() * 4,
           300 + i * 380
         );
       G.pieces.forEach((p, i) => {
         if (p.glass)
           setTimeout(
             () => {
               p.glassOn = 1;
               play('coin');
             },
             250 + i * 60
           );
       });
       glowL.position.set(0, 1.6, 0);
       cam.orbit = 0;
       showBanner(t('complete'), null, null, 1500);
       setTimeout(() => {
         if (result && G.state === 'celebrate') showComplete();
       }, 2300);
     }
     function makeHouseShareCard() {
       const card = document.createElement('canvas');
       card.width = 720;
       card.height = 1080;
       const x = card.getContext('2d');
       if (!x) return card;
       const r = result || { stars: 1 };
       const L = G.lv;
       // Capture only the game canvas: completed Three.js house + the player's Town, no HUD clutter.
       try {
         composer && composer.render(0);
         const src = renderer.domElement;
         const sw = src.width, sh = Math.min(src.height, sw * (840 / 720));
         const sy = Math.max(0, (src.height - sh) / 2);
         x.drawImage(src, 0, sy, sw, sh, 0, 0, 720, 840);
       } catch (e) {
         // Local vector fallback for mobile GPUs that refuse WebGL canvas readback.
         const bg = x.createLinearGradient(0, 0, 0, 840);
         bg.addColorStop(0, L.theme.sky[0]); bg.addColorStop(1, L.theme.lawn);
         x.fillStyle = bg; x.fillRect(0, 0, 720, 840);
         for (let i = 0; i < 7; i++) {
           const bx = 26 + i * 100, by = 585 - (i % 3) * 30;
           x.fillStyle = ['#fff1d6','#cfe8ff','#ffe9a8'][i % 3]; x.fillRect(bx, by, 62, 72);
           x.fillStyle = ['#e2574c','#3d6fd8','#8a5a3b'][i % 3];
           x.beginPath(); x.moveTo(bx - 5, by); x.lineTo(bx + 31, by - 42); x.lineTo(bx + 67, by); x.fill();
         }
         x.fillStyle = L.theme.wall; x.fillRect(230, 340, 260, 320);
         x.fillStyle = L.theme.roof; x.beginPath(); x.moveTo(200, 355); x.lineTo(360, 210); x.lineTo(520, 355); x.fill();
         x.fillStyle = L.theme.door; x.fillRect(326, 520, 68, 140);
       }
       const g = x.createLinearGradient(0, 780, 0, 1080);
       g.addColorStop(0, 'rgba(15,34,72,0)'); g.addColorStop(0.25, 'rgba(15,34,72,.92)'); g.addColorStop(1, '#10234c');
       x.fillStyle = g; x.fillRect(0, 780, 720, 300);
       x.textAlign = 'center'; x.direction = LI === 6 ? 'rtl' : 'ltr';
       x.fillStyle = '#ffe28a'; x.font = '800 25px system-ui, sans-serif';
       x.fillText('BLUEPRINT BUILDER', 360, 904);
       x.fillStyle = '#fff'; x.font = '800 42px system-ui, sans-serif';
       const label = r.daily ? t(G.dailySpec ? G.dailySpec.title : 'daily_house') : '#' + (r.houseNumber || save.houses);
       x.fillText(label, 360, 961, 670);
       x.fillStyle = '#ffd34d'; x.font = '800 50px system-ui, sans-serif';
       x.fillText('★ '.repeat(Math.max(1, Math.min(3, r.stars || 1))).trim(), 360, 1025);
       x.fillStyle = 'rgba(255,255,255,.82)'; x.font = '600 18px system-ui, sans-serif';
       x.fillText('🏘️ ' + Math.min(save.houses, 30) + '  ·  🐾 ' + save.pets.length, 360, 1062);
       return card;
     }
     function playShutter() {
       if (!AU.ctx || !save.sfx) return;
       try {
         const c = AU.ctx, t0 = c.currentTime + 0.005;
         const o = c.createOscillator(), g = c.createGain();
         o.type = 'triangle';
         o.frequency.setValueAtTime(1650, t0);
         o.frequency.exponentialRampToValueAtTime(560, t0 + 0.06);
         g.gain.setValueAtTime(0.0001, t0);
         g.gain.exponentialRampToValueAtTime(0.14, t0 + 0.006);
         g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.09);
         o.connect(g); g.connect(AU.sfx); o.start(t0); o.stop(t0 + 0.095);
       } catch (e) {}
     }
     function shareFinishedHouse() {
       const l = LIB();
       if (!l || typeof l.share !== 'function') { toast(t('share_unavailable')); return; }
       try {
         audioUnlock();
         playShutter();
         const image = makeHouseShareCard();
         const r = result || {};
         const n = r.daily ? t(G.dailySpec ? G.dailySpec.title : 'daily_house') : (r.houseNumber || save.houses);
         const text = t(r.daily ? 'daily_share' : 'share_text').replace('{n}', n).replace('{s}', r.stars || 1);
         const p = l.share({ title: t('share_title'), text });
         if (p && typeof p.catch === 'function')
           p.catch((e) => { log('share failed ' + e); toast(t('share_unavailable')); });
       } catch (e) { log('share failed ' + e); toast(t('share_unavailable')); }
     }
     function showComplete() {
       G.state = 'done';
       const r = result;
       const L = G.lv;
       $('cTitle').textContent = r.daily ? t('daily_done') : t('complete');
       $('btnShare').innerHTML = ico('camera') + '<span>' + t('share') + '</span>';
       const st = [...document.querySelectorAll('#stars .star')];
       const labels = [t('s1'), t('s2'), t('s3')];
       const got = [true, r.s2, r.s3];
       st.forEach((el, i) => {
         el.classList.remove('on', 'miss');
         el.querySelector('small').textContent = labels[i];
       });
       $('cStats').innerHTML =
         t('time') +
         ' <span class="num">' +
         fmt(r.time) +
         '</span> · ' +
         t('target') +
         ' <span class="num">' +
         fmt(r.par) +
         '</span>';
       $('cCoinN').textContent = '0';
       $('cBonus').innerHTML =
         (r.streak >= 2 ? '<span>' + ico('fire') + '<span>' + esc(t('streak', r.streak)) + '</span></span>' : '') +
         (r.dailyBonus
           ? '<span class="ord">🏅 <span>' + esc(t('daily_reward', r.dailyBonus)) + '</span></span>'
           : '') +
         (r.order
           ? '<span class="ord' +
             (r.order.ok ? '' : ' miss') +
             '">' +
             r.order.client +
             ' <span>' +
             esc(r.order.ok ? t('ord_done', r.order.bonus) : t('ord_miss')) +
             '</span></span>'
           : '');
       const left = 5 - (save.houses % 5);
       const eggP = r.egg ? 1 : (save.houses % 5) / 5;
       $('cEggFill').style.width = eggP * 100 + '%';
       $('cEggT').innerHTML =
         ico('egg') + '<span>' + esc(r.egg ? t('eggnow') : t('nextegg', left)) + '</span>';
       const hasGap = renderRival();
       const canBuy = save.coins >= Math.min(...UPG.map(price));
       $('btnShopC').classList.toggle('pulse', canBuy);
       if (canBuy) ftue('tip', 'shop');
       ftue('end', { gap: hasGap, next: true, again: true });
       openPanel('pComplete');
       got.forEach((g, i) =>
         setTimeout(
           () => {
             const el = st[i];
             if (g) {
               el.classList.add('on');
               play('star', i);
               const rr = el.getBoundingClientRect(),
                 sr = stage.getBoundingClientRect();
               fxBurstDom(
                 (rr.left - sr.left + rr.width / 2) / SC,
                 (rr.top - sr.top + rr.height / 2) / SC
               );
             } else el.classList.add('miss');
           },
           420 + i * 330
         )
       );
       countUp($('cCoinN'), r.coins, 1400, 420);
       renderShop();
     }
     function fmt(s) {
       s = Math.max(0, Math.floor(s));
       return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
     }
     function countUp(el, to, dur, delay) {
       const t0 = performance.now() + delay;
       let lastTick = 0;
       const f = () => {
         const k = clamp((performance.now() - t0) / dur, 0, 1);
         const v = Math.round(to * easeOut(k));
         el.textContent = v;
         if (k > 0 && k < 1 && performance.now() - lastTick > 90) {
           lastTick = performance.now();
           play('coin');
         }
         if (k < 1) requestAnimationFrame(f);
       };
       requestAnimationFrame(f);
     }
     // ============================================================
     // UI HELPERS
     // ============================================================
     // DOM FX: pooled elements (no createElement / remove per event) driven by transform + opacity only, and no layout
     // reads per frame: the coin target comes from the #hCoins CSS box (right/left 16, top 16, 96 x 46 stage px).
     const fxEl = $('fx');
     const domFx = [];
     const FX_POOL = { pop: [], coin: [], burst: [] };
     const FX_CAP = { pop: 14, coin: 30, burst: 30 };
     function fxNode(type, cls) {
       const pool = FX_POOL[type];
       let d = pool.find((x) => !x._busy);
       if (!d) {
         if (pool.length >= FX_CAP[type]) {
           d = pool[0]; /* recycle the oldest */
           const i = domFx.findIndex((f) => f.el === d);
           if (i >= 0) domFx.splice(i, 1);
         } else {
           d = document.createElement('div');
           d.style.opacity = 0;
           fxEl.appendChild(d);
           pool.push(d);
         }
       }
       d._busy = true;
       if (d.className !== cls) d.className = cls;
       return d;
     }
     function fxPrewarm() {
       for (const k in FX_CAP)
         for (let i = 0; i < FX_CAP[k]; i++) fxNode(k, k === 'coin' ? 'flyc coin' : 'pop sm');
       for (const k in FX_POOL) FX_POOL[k].forEach((d) => (d._busy = false));
     }
     function popText(txt, x, y, cls) {
       const d = fxNode('pop', 'pop ' + cls);
       d.textContent = txt;
       domFx.push({ el: d, x, y, t: 0, dur: 0.95, type: 'pop' });
     }
     function addCoins(n, x, y) {
       save.coins += n;
       const k = Math.min(n, 6);
       for (let i = 0; i < k; i++) {
         domFx.push({
           el: fxNode('coin', 'flyc coin'),
           x: x + (Math.random() - 0.5) * 30,
           y: y + (Math.random() - 0.5) * 20,
           t: -i * 0.05,
           dur: 0.6,
           type: 'coin',
           n: i === k - 1 ? n : 0,
         });
       }
       popText('+' + n, x + 18, y + 8, 'sm');
       persist();
     }
     const SPARK_SVG = ico('sparkle');
     function fxBurstDom(x, y) {
       for (let i = 0; i < 10; i++) {
         const d = fxNode('burst', 'pop sm');
         if (!d._spark) {
           d.innerHTML = SPARK_SVG;
           d._spark = true;
         }
         const a = (i / 10) * 6.283;
         domFx.push({
           el: d,
           x,
           y,
           vx: Math.cos(a) * 140,
           vy: Math.sin(a) * 140,
           t: 0,
           dur: 0.55,
           type: 'burst',
         });
       }
     }
     function updDomFx(dt) {
       if (!domFx.length) return;
       const rtl = stage.getAttribute('dir') === 'rtl';
       const hx = rtl ? 16 + 22 : 405 - 16 - 96 + 22,
         hy = 16 + 23;
       for (let i = domFx.length - 1; i >= 0; i--) {
         const f = domFx[i],
           st = f.el.style;
         f.t += dt;
         const k = clamp(f.t / f.dur, 0, 1);
         if (f.t < 0) {
           st.opacity = 0;
           continue;
         }
         if (f.type === 'pop') {
           const s = k < 0.2 ? backOut(k / 0.2) : 1;
           st.transform =
             'translate(' +
             f.x +
             'px,' +
             (f.y - k * 50) +
             'px) translate(-50%,-50%) scale(' +
             s +
             ')';
           st.opacity = k > 0.7 ? (1 - k) / 0.3 : 1;
         } else if (f.type === 'coin') {
           const e = easeInOut(k);
           const x = lerp(f.x, hx, e),
             y = lerp(f.y, hy, e) - Math.sin(k * Math.PI) * 60;
           st.transform =
             'translate(' +
             x +
             'px,' +
             y +
             'px) scale(' +
             (1 + Math.sin(k * Math.PI) * 0.4) +
             ')';
           st.opacity = 1;
           if (k >= 1 && f.n) {
             updateCoinHud(true);
             play('coin');
           }
         } else {
           st.transform =
             'translate(' +
             (f.x + f.vx * k) +
             'px,' +
             (f.y + f.vy * k) +
             'px) translate(-50%,-50%) scale(' +
             (1 - k) +
             ')';
           st.opacity = 1 - k;
         }
         if (k >= 1) {
           st.opacity = 0;
           f.el._busy = false;
           domFx.splice(i, 1);
         }
       }
     }
     // restart a CSS keyframe animation without a forced reflow (no remove / offsetWidth / add)
     function replayAnim(el, cls) {
       if (!el.classList.contains(cls)) return el.classList.add(cls);
       el.getAnimations().forEach((a) => {
         a.currentTime = 0;
         a.play();
       });
     }
     function updateCoinHud(b) {
       $('hCoinN').textContent = save.coins;
       if (b) {
         /* restart the bump without a forced reflow (no offsetWidth read) */
         $('hCoins').animate(
           [{ transform: 'scale(1)' }, { transform: 'scale(1.18)' }, { transform: 'scale(1)' }],
           { duration: 300 }
         );
       }
     }
     let toastT = null;
     // the toast sits 8 px under whatever is on top: an open panel, else the HUD stack (one layout read per toast, never per frame)
     function toast(msg) {
       const el = $('toast');
       el.textContent = msg;
       const sr = stage.getBoundingClientRect(),
         pnl = document.querySelector('.panel.on'),
         hs = $('hStack'),
         ref = pnl || (G.state === 'title' ? null : hs);
       const below = ref ? (ref.getBoundingClientRect().bottom - sr.top) / SC + 8 : 152;
       el.style.top = Math.min(below, SH - 8 - 60) + 'px';
       el.classList.add('on');
       clearTimeout(toastT);
       toastT = setTimeout(() => el.classList.remove('on'), 1600);
     }
     let bannerT = null;
     function showBanner(a, b, c, ms) {
       $('bnA').textContent = a || '';
       const bb = $('bnB');
       bb.textContent = b || '';
       bb.style.display = b ? 'inline-block' : 'none';
       $('bnC').textContent = c || '';
       const el = $('banner');
       el.classList.add('on');
       clearTimeout(bannerT);
       bannerT = setTimeout(() => el.classList.remove('on'), ms || 1600);
     }
     function flash(a) {
       /* Web Animations: no forced reflow (an offsetWidth read here cost 20 ms on the celebration frame at CPU x4) */
       $('flash').animate([{ opacity: save.calm ? a * 0.35 : a }, { opacity: 0 }], {
         duration: 450,
         easing: 'ease-out',
       });
     }
     const TROPHY =
       '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M7 3h10v2h3v3a4 4 0 0 1-4 4h-.3A5 5 0 0 1 13 14.9V17h3v2H8v-2h3v-2.1A5 5 0 0 1 8.3 12H8a4 4 0 0 1-4-4V5h3zm-1 4v1a2 2 0 0 0 1 1.7V7zm12 0h-1v2.7A2 2 0 0 0 18 8z"/></svg>';
     const STAR_SVG =
       '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#ffb800" d="m12 2 3 6.6 7.2.8-5.4 4.8 1.5 7.1L12 17.7 5.7 21.3l1.5-7.1L1.8 9.4l7.2-.8z"/></svg>';
     let rankTok = 0;
     // ranked rows show the real Astrocade account: username + profile picture (quality-mandate 0ag).
     // Picture: https: only, lazy, no referrer; a broken / missing picture falls back to an initials badge in the page font.
     const AV_COL = ['#3a7bff', '#ff7a1a', '#2fbf71', '#b05cff', '#ff4f7b', '#14b8c4'];
     function cleanName(n) {
       const s = String(n || '')
         .replace(/[\u0000-\u001f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g, '')
         .replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}]/gu, '')
         .trim();
       const a = Array.from(s || '?');
       return a.length > 14 ? a.slice(0, 13).join('') + '…' : a.join('');
     }
     function initialsEl(name) {
       const d = document.createElement('span');
       d.className = 'rkAv ini';
       let h = 0;
       for (const ch of name) h = (h * 31 + ch.codePointAt(0)) >>> 0;
       d.style.background = AV_COL[h % AV_COL.length];
       d.textContent = (Array.from(name.replace(/[^\p{L}\p{N}]/gu, ''))[0] || '?').toUpperCase();
       return d;
     }
     function avatarEl(name, pic) {
       if (typeof pic !== 'string' || !/^https:\/\//i.test(pic)) return initialsEl(name);
       const im = document.createElement('img');
       im.className = 'rkAv';
       im.alt = '';
       im.loading = 'lazy';
       im.referrerPolicy = 'no-referrer';
       im.onerror = () => im.replaceWith(initialsEl(name));
       im.src = pic;
       return im;
     }
     function rkRow(rank, name, score, me, stick, pic) {
       const d = document.createElement('div');
       d.className = 'rkRow' + (me ? ' me' : '') + (stick ? ' stick' : '');
       d.innerHTML =
         '<span class="rkN"></span><span class="rkU"></span><span class="rkS"></span>';
       const nm = cleanName(name);
       d.children[0].textContent = rank;
       d.insertBefore(avatarEl(nm, pic), d.children[1]);
       d.children[2].textContent = nm;
       d.children[3].innerHTML = score + STAR_SVG;
       return d;
     }
     async function renderRank() {
       const tok = ++rankTok,
         body = $('rkBody');
       $('rkTitle').innerHTML = TROPHY + '<span>' + t('rank') + '</span>';
       body.innerHTML = '<div class="rkMsg">' + t('loading') + '...</div>';
       let res = null;
       try {
         const l = LIB();
         if (l && l.addPlayerScoreToLeaderboard && MODE === 'play' && save.stars > 0) {
           const pr = l.addPlayerScoreToLeaderboard(save.stars);
           if (pr && pr.catch) pr.catch(() => {});
         }
         if (l && l.getTopNEntriesFromLeaderboard)
           res = await withTimeout(l.getTopNEntriesFromLeaderboard(50), 4000);
       } catch (e) {
         res = null;
       }
       if (openP !== 'pRank' || tok !== rankTok) return;
       body.innerHTML = '';
       const ent = (res && res.entries) || [],
         ur = res && res.userRank;
       if (!ent.length) {
         body.innerHTML = '<div class="rkMsg">' + t('rkOff') + '</div>';
       }
       ent.forEach((e, i) =>
         body.appendChild(
           rkRow(
             i + 1,
             e.username,
             Math.round(e.score || 0),
             !!e.isCurrentPlayer || ur === i + 1,
             false,
             e.profilePicture
           )
         )
       );
       if (ent.length && !(ur && ur <= ent.length))
         body.appendChild(rkRow(ur ? '#' + ur : '50+', t('you'), save.stars, true, true));
     }
     let openP = null;
     function openPanel(id) {
       if (openP && openP !== id) $(openP).classList.remove('on');
       openP = id;
       $(id).classList.add('on');
       $('dim').classList.add('on');
       fitAll();
       play('whoosh');
     }
     function closePanel() {
       if (openP) $(openP).classList.remove('on');
       openP = null;
       $('dim').classList.remove('on');
     }
     function updateHudStatic() {
       const L = G.lv;
       if (!L) return;
       $('hLvA').innerHTML = G.isDaily
         ? '<span>' + esc(t('daily_house')) + '</span>'
         : t('level') + ' <span class="num">' + (L.idx + 1) + '</span>';
       $('hLvB').textContent = G.isDaily ? t(G.dailySpec.title) : t('h_' + L.arch);
       renderHudRival();
       fitAll();
       const he = $('hEvent');
       if (L.mega) {
         he.classList.remove('hide');
         he.innerHTML = ico('star') + '<span>' + esc(t('mega')) + '</span>';
       } else if (L.ev !== 'none') {
         he.classList.remove('hide');
         he.innerHTML = ico(EV_ICO[L.ev]) + '<span>' + esc(t('ev_' + L.ev)) + '</span>';
       } else he.classList.add('hide');
       updOrderHud(false);
       updateCoinHud();
     }
     function orderLabel(o) {
       if (o.type === 'speed') return t('ord_speed', fmt((G.lv.par * TUN().parMul * o.n) / 100));
       return t('ord_' + o.type, o.n);
     }
     function updOrderHud(live) {
       const el = $('hOrder');
       if (!el) return;
       const o = G.order;
       if (!o || !G.lv || !window.BBX) {
         el.classList.add('hide');
         return;
       }
       el.classList.remove('hide');
       const pr = window.BBX.orderProgress(o, { perfects: G.perfects, maxCombo: G.maxCombo });
       const cnt = o.type === 'speed' ? '' : ' <span class="num">' + pr.cur + '/' + pr.need + '</span>';
       el.innerHTML = '<span class="e">' + o.client + '</span><span>' + esc(orderLabel(o)) + '</span>' + cnt;
       el.classList.toggle('done', pr.done);
       if (live && pr.done && !G.orderShown) {
         G.orderShown = true;
         el.classList.remove('opop');
         void el.offsetWidth;
         el.classList.add('opop');
         play('star', 2);
         toast(o.client + ' ' + t('ord_ok'));
       }
     }
     function updateProgress() {
       const L = G.lv;
       if (!L) return;
       const n = G.slots.filter((s) => s.filled).length;
       const el = $('hProgFill');
       el.style.width = (n / L.slots.length) * 100 + '%';
     }
     let hudFrame = 0;
     // HUD clock: built once per level, then only the two numbers change, and only when their text changes
     const hudT = {
       key: null,
       now: null,
       par: null,
       sNow: '',
       sPar: '',
       over: null,
       cool: null,
     };
     function updHudTimer() {
       const L = G.lv;
       if (!L) return;
       const el = $('hTime');
       if (hudT.key !== L) {
         hudT.key = L;
         el.innerHTML =
           ico('clock') +
           ' <span class="num"></span> · ' +
           ico('target') +
           ' <span class="num"></span>';
         const n = el.querySelectorAll('.num');
         hudT.now = n[0];
         hudT.par = n[1];
         hudT.sNow = hudT.sPar = '';
       }
       const parT = L.par * TUN().parMul;
       const a = fmt(G.time),
         b = fmt(parT);
       if (a !== hudT.sNow) hudT.now.textContent = hudT.sNow = a;
       if (b !== hudT.sPar) hudT.par.textContent = hudT.sPar = b;
       const over = G.time > parT,
         cool = G.hintCool > 0;
       if (over !== hudT.over) el.classList.toggle('over', (hudT.over = over));
       if (cool !== hudT.cool) $('btnHint').classList.toggle('cool', (hudT.cool = cool));
     }

     // hand tutorial / hint
     const handEl = $('hand'),
       handTxt = $('handTxt');
     let handPair = null,
       handT = 0;
     function showHand(pair, txt) {
       if (txt) ftue('tip', 'drag');
       handPair = pair;
       handT = 0;
       handEl.classList.add('on');
       if (txt) {
         handTxt.textContent = txt;
         handTxt.classList.add('on');
       }
     }
     function hideHand() {
       handPair = null;
       if (G.slots) G.slots.forEach((s) => (s.hint = false));
       handEl.classList.remove('on');
       handTxt.classList.remove('on');
     }
     function tutorialHand() {
       if (
         G.state !== 'play' ||
         !G.lv ||
         G.lv.idx !== 0 ||
         G.firstSnapDone ||
         G.held ||
         handPair
       )
         return;
       const pr = findHintPair();
       if (pr) showHand(pr, t('drag'));
     }
     function findHintPair() {
       for (const p of G.tray) {
         if (p.state !== 'yard') continue;
         const s = candidates(p, true)[0];
         if (s) return { p, s };
       }
       return null;
     }
     function updHand(dt) {
       if (!handPair) return;
       const { p, s } = handPair;
       if (
         G.state !== 'play' ||
         G.paused ||
         G.held ||
         p.state !== 'yard' ||
         s.filled ||
         !slotAvailable(s) ||
         s.key !== p.slot.key
       ) {
         hideHand();
         return;
       }
       handT += dt;
       const k = (handT % 1.6) / 1.6;
       const a = toScreen(p.pos, { x: 0, y: 0 }),
         b = toScreen(s.target, { x: 0, y: 0 });
       const e = easeInOut(clamp((k - 0.15) / 0.6, 0, 1));
       const x = lerp(a.x, b.x, e),
         y = lerp(a.y, b.y, e);
       const sc = k < 0.15 ? 1 - k : k > 0.8 ? 0.9 : 0.85;
       // Anchor the animated cursor by the fingertip itself, not by the icon's top-left/center.
       // SVG viewBox is 24px; the index tip is ~ (10.5, 3.5), and the icon is 44px wide.
       const tipX = 44 * (10.5 / 24) * sc;
       const tipY = 44 * (3.5 / 24) * sc;
       handEl.style.transformOrigin = '0 0';
       handEl.style.transform =
         'translate(' + (x - tipX) + 'px,' + (y - tipY) + 'px) scale(' + sc + ')';
       handEl.style.opacity = k > 0.9 ? (1 - k) * 10 : 1;
       s.hint = true;
     }
     // ============================================================
     // PETS (3D buddies)
     // ============================================================
     // pet geometry is built once and shared by every pet (a hatch allocates only meshes and materials); the fur uses the
     // shared plaster detail map, so a pet compiles no new shader and uploads no new texture
     let PET_G = null;
     function petGeo() {
       if (PET_G) return PET_G;
       PET_G = {
         body: new RoundedBoxGeometry(0.7, 0.55, 0.9, 2, 0.2),
         head: new RoundedBoxGeometry(0.62, 0.55, 0.55, 2, 0.2),
         eye: new THREE.SphereGeometry(0.07, 8, 6),
         hi: new THREE.SphereGeometry(0.025, 6, 4),
         ear: new THREE.ConeGeometry(0.12, 0.25, 4),
         horn: new THREE.ConeGeometry(0.08, 0.4, 6),
         tail: new THREE.SphereGeometry(0.13, 8, 6),
         foot: new RoundedBoxGeometry(0.18, 0.22, 0.18, 1, 0.06),
       };
       return PET_G;
     }
     const PET_EYE = { eye: null, white: null, gold: null };
     function buildPet(pd) {
       const g = new THREE.Group(),
         G2 = petGeo();
       const c = col(pd.c);
       const m = texMat('plaster', { color: c });
       const m2 = texMat('plaster', { color: c.clone().offsetHSL(0, 0, -0.15) });
       const eye =
         PET_EYE.eye || (PET_EYE.eye = new THREE.MeshBasicMaterial({ color: 0x1b2a4a }));
       const w =
         PET_EYE.white || (PET_EYE.white = new THREE.MeshBasicMaterial({ color: 0xffffff }));
       const body = new THREE.Mesh(G2.body, m);
       body.position.y = 0.4;
       g.add(body);
       const head = new THREE.Mesh(G2.head, m);
       head.position.set(0, 0.85, 0.35);
       g.add(head);
       const e1 = new THREE.Mesh(G2.eye, eye);
       e1.position.set(-0.14, 0.9, 0.63);
       const e2 = e1.clone();
       e2.position.x = 0.14;
       g.add(e1, e2);
       const h1 = new THREE.Mesh(G2.hi, w);
       h1.position.set(-0.12, 0.93, 0.69);
       const h2 = h1.clone();
       h2.position.x = 0.16;
       g.add(h1, h2);
       const earG = pd.r === 'legendary' && pd.id === 11 ? G2.horn : G2.ear;
       const ea = new THREE.Mesh(earG, m2);
       ea.position.set(-0.2, 1.18, 0.3);
       const eb = ea.clone();
       eb.position.x = 0.2;
       if (pd.id === 11) {
         ea.position.x = 0;
         eb.visible = false;
         ea.material =
           PET_EYE.gold ||
           (PET_EYE.gold = new THREE.MeshLambertMaterial({
             color: 0xffd34d,
             emissive: 0x664400,
           }));
       }
       g.add(ea, eb);
       const tail = new THREE.Mesh(G2.tail, m2);
       tail.position.set(0, 0.5, -0.48);
       g.add(tail);
       const f = [
         [-0.22, 0.34],
         [0.22, 0.34],
         [-0.22, -0.3],
         [0.22, -0.3],
       ].map(([x, z]) => {
         const l = new THREE.Mesh(G2.foot, m2);
         l.position.set(x, 0.11, z);
         g.add(l);
         return l;
       });
       const sh = mkShadow();
       sh.scale.set(1.1, 1, 1.3);
       g.add(sh);
       sh.position.y = 0.02;
       g.userData = {
         body,
         head,
         tail,
         feet: f,
         ph: Math.random() * 6,
         hop: 0,
         target: new THREE.Vector3(),
         pos: new THREE.Vector3(),
         yaw: 0,
         wait: Math.random() * 2,
         blink: 2 + Math.random() * 3,
         e1,
         e2,
       };
       return g;
     }
     function syncPets() {
       while (pets3d.length) {
         const p = pets3d.pop();
         scene.remove(p);
         /* geometry is shared (petGeo) and materials keep their shader program alive: nothing to dispose */
       }
       const L = G.lv;
       if (!L) return;
       const list = save.pets.slice(-4);
       list.forEach((id, i) => {
         const g = buildPet(PETS[id]);
         const u = g.userData;
         const side = i % 2 ? 1 : -1;
         u.pos.set(side * (L.w / 2 + 1.8 + i * 0.4), 0, -L.d / 2 + i * 0.8);
         g.position.copy(u.pos);
         u.target.copy(u.pos);
         scene.add(g);
         pets3d.push(g);
       });
     }
     function updPets(dt) {
       const L = G.lv;
       if (!L) return;
       for (const g of pets3d) {
         const u = g.userData;
         u.wait -= dt;
         if (u.wait <= 0 && u.hop <= 0) {
           const side = Math.random() < 0.5 ? -1 : 1;
           u.target.set(
             side * (L.w / 2 + 1.4 + Math.random() * 3),
             0,
             -L.d / 2 - 1 + Math.random() * (L.d + 1.5)
           );
           if (Math.random() < 0.35)
             u.target.set(
               (Math.random() - 0.5) * (L.w + 4),
               0,
               -L.d / 2 - 1.5 - Math.random() * 2.5
             );
           u.wait = 1.5 + Math.random() * 3;
         }
         const dx = u.target.x - u.pos.x,
           dz = u.target.z - u.pos.z;
         const d = Math.hypot(dx, dz);
         if (d > 0.1) {
           u.hop += dt * 3.2;
           const sp = Math.min(d, dt * 1.8);
           u.pos.x += (dx / d) * sp;
           u.pos.z += (dz / d) * sp;
           u.yaw = Math.atan2(dx, dz);
         } else u.hop = damp(u.hop, Math.ceil(u.hop), 10, dt);
         const hp = Math.abs(Math.sin(u.hop * Math.PI));
         g.position.set(u.pos.x, hp * 0.35, u.pos.z);
         const yawCur = g.rotation.y;
         let dy = u.yaw - yawCur;
         while (dy > Math.PI) dy -= 6.283;
         while (dy < -Math.PI) dy += 6.283;
         g.rotation.y = yawCur + dy * (1 - Math.exp(-dt * 8));
         const land = 1 - hp;
         u.body.scale.set(
           1 + land * 0.08 * (d > 0.1 ? 1 : 0),
           1 - land * 0.08 * (d > 0.1 ? 1 : 0) + Math.sin(timeU.value * 3 + u.ph) * 0.02,
           1
         );
         u.tail.position.x = Math.sin(timeU.value * 9 + u.ph) * 0.08;
         u.head.rotation.z = Math.sin(timeU.value * 1.3 + u.ph) * 0.08;
         u.blink -= dt;
         const bl = u.blink < 0.12 ? 0.15 : 1;
         u.e1.scale.y = bl;
         u.e2.scale.y = bl;
         if (u.blink < 0) u.blink = 2 + Math.random() * 4;
         if (G.state === 'celebrate') {
           g.position.y += Math.abs(Math.sin(timeU.value * 9 + u.ph)) * 0.4;
         }
       }
     }
     // ============================================================
     // FLOW: title → preview → scatter → play
     // ============================================================
     function todayKey() {
       return Math.floor(Date.now() / 864e5);
     }
     function renderDailyRibbon() {
       const el = $('dailyRibbon');
       if (!el || !window.BBX) return;
       const ready = window.BBX.dailyAvailable(todayKey(), save.dailyDoneDay);
       el.classList.toggle('hide', !ready);
       if (ready) {
         const sp = window.BBX.dailySpec(todayKey());
         el.innerHTML = '<span>' + esc(t('daily_ready', t(sp.title))) + '</span>';
       }
     }
     function showTitle() {
       G.state = 'title';
       closePanel();
       $('hud').classList.add('gone');
       $('title').classList.remove('gone');
       hideHand();
       cam.yawT = 0;
       loadLevel(save.level);
       fitCamera(G.lv, true);
       syncPets();
       for (const p of G.pieces) {
         p.state = 'preview';
         p.obj.visible = true;
       }
       refreshTexts();
       renderDailyRibbon();
       if (dailyGift) {
         const g = document.createElement('div');
         g.id = 'tGift';
         g.innerHTML = ico('gift') + '<span>' + esc(t('daily', dailyGift)) + '</span>';
         $('title').appendChild(g);
         play('hatch');
         dailyGift = 0;
         setTimeout(() => g.remove(), 3500);
       }
     }
     function startDailyDream() {
       const day = todayKey();
       if (!window.BBX || !window.BBX.dailyAvailable(day, save.dailyDoneDay) || G.state === 'play') return;
       const idx = Math.min(Math.max(0, save.level), 8); /* familiar, manageable blueprint; does not advance progress */
       loadLevel(idx, { daily: true, day });
       $('title').classList.add('gone');
       closePanel();
       $('hud').classList.remove('gone');
       beginLevel(true, idx);
     }
     let instantStartPending = false;
     function beginLevel(fromTitle, idx) {
       ftue('start');
       if (idx === undefined) idx = save.level;
       $('title').classList.add('gone');
       closePanel();
       $('hud').classList.remove('gone');
       if (!fromTitle) {
         loadLevel(idx);
         syncPets();
       }
       const instant = instantStartPending;
       instantStartPending = false;
       G.state = 'intro';
       if (!instant) camIntro(); /* the level opens wide and high, then settles */
       const L = G.lv;
       fitCamera(L, false);
       const TP = Math.PI * 2;
       cam.yaw = ((((cam.yaw + cam.orbit) % TP) + TP + Math.PI) % TP) - Math.PI;
       cam.orbit = 0;
       cam.yawT = 0;
       const evTxt = L.ev !== 'none' ? t('ev_' + L.ev) : null;
       if (instant) $('banner').classList.remove('on');
       else if (G.isDaily)
         showBanner(t('daily_house'), t(G.dailySpec.title), t('daily_bonus_tease'), 1500);
       else
         showBanner(
           t('level') + ' ' + (L.idx + 1),
           L.mega ? '⭐ ' + t('mega') + ' ⭐' : t('h_' + L.arch),
           L.mega ? t('mega_d') : evTxt ? evTxt + ' — ' + t('ev_' + L.ev + '_d') : null,
           L.mega ? 2400 : 1700
         );
       if (L.mega) {
         flash(0.4);
         hap('hatch');
       }
       // preview built house then burst pieces into the tray
       for (const p of G.pieces) {
         p.state = 'preview';
         p.obj.visible = true;
         p.pos.copy(p.slot.target);
         p.q.copy(p.slot.tq);
         p.sc = 1;
       }
       setTimeout(() => {
         if (G.state !== 'intro') return;
         scatter(instant);
       }, instant ? 0 : 350 /* first-run fast start; normal levels keep the short house preview */);
     }
     function scatter(instant) {
       const L = G.lv;
       play('whoosh');
       G.shake = 0.4 * Math.min(1, TUN().shake) * (save.calm ? 0.25 : 1);
       burstSpark(0, L.H * 0.5, 0, 30, col('#9fe7ff'), 6);
       const ordered = G.queue.slice();
       G.tray = [];
       G.queue = ordered;
       const max = TRAY.cols * TRAY.rows;
       ordered.forEach((p, i) => {
         p.state = 'flying';
       });
       // first fill tray targets
       const trayList = ordered.slice(0, max);
       const rest = ordered.slice(max);
       G.tray = trayList.slice();
       G.queue = rest.slice();
       // ensure placeable
       if (!G.tray.some(pieceReady) && G.queue.length) {
         const qi = G.queue.findIndex(pieceReady);
         if (qi >= 0) {
           const inP = G.queue.splice(qi, 1)[0];
           G.queue.push(G.tray.pop());
           G.tray.unshift(inP);
         }
       }
       G.tray.forEach((p, i) => {
         const cell = trayCell(i);
         const sc = Math.min(1, (TRAY.cell * 0.86) / (p.rest.ext || 1));
         const home = new THREE.Vector3(
           cell.x - p.rest.cx * sc,
           p.rest.yOff * sc + 0.02,
           cell.z - p.rest.cz * sc
         );
         p.home.copy(home);
         p.homeS = sc;
         setTimeout(() => {
           flyTo(p, home, p.homeQ, sc, 0.55, 2.5 + Math.random() * 1.5, () => {
             p.state = 'yard';
             p.sqv = -4;
             burstDust(home.x, 0.05, home.z, 4, col('#ffffff'), 1.5);
           });
           if (i % 3 === 0) play('whoosh');
         }, i * 45);
       });
       G.queue.forEach((p, i) => {
         setTimeout(() => {
           const tgt = p.pos.clone().add(new THREE.Vector3((Math.random() - 0.5) * 6, 6, -4));
           flyTo(p, tgt, p.q, 0.01, 0.5, 1, () => {
             p.state = 'hidden';
             p.obj.visible = false;
           });
         }, i * 30);
       });
       for (const s of G.slots) {
         s.gA = 0;
       }
       setTimeout(
         () => {
           if (G.state !== 'intro') return;
           G.state = 'play';
           refillTray();
           if (L.idx === 0) {
             const pr = findHintPair();
             if (pr) showHand(pr, t('drag'));
           }
         },
         instant ? 560 : Math.max(G.tray.length * 45 + 420, 700)
       );
     }
     function nextLevel() {
       closePanel();
       if (result && result.daily) {
         G.isDaily = false;
         loadLevel(save.level);
         syncPets();
         beginLevel(true, save.level);
         return;
       }
       if (result && result.egg) {
         openEgg();
         return;
       }
       beginLevel(false);
     }
     function restartLevel() {
       closePanel();
       G.paused = false;
       if (G.isDaily) {
         loadLevel(G.lv.idx, { daily: true, day: G.dailyDay });
         beginLevel(true, G.lv.idx);
       } else beginLevel(false, G.lv.idx);
     }
     function openPause() {
       if (G.state !== 'play' && G.state !== 'intro') return;
       G.paused = true;
       forceUpSilent();
       openPanel('pPause');
       renderToggles();
     }
     function forceUpSilent() {
       if (G.held) {
         const p = G.held;
         G.held = null;
         p.state = 'returning';
         flyTo(p, p.home, p.homeQ, p.homeS, 0.3, 0.6, () => {
           p.state = 'yard';
         });
         for (const s of G.slots) {
           s.hot = false;
           s.match = false;
         }
       }
       ptr.id = null;
       ptr.mode = null;
     }

     // ---------- egg ----------
     let eggTaps = 0,
       eggPet = null;
     function rollPet() {
       const r = Math.random();
       const rar = window.BBX
         ? window.BBX.rollRarity(r, TUN().eggLuck)
         : r < 0.05
           ? 'legendary'
           : r < 0.2
             ? 'epic'
             : r < 0.5
               ? 'rare'
               : 'common';
       const pool = PETS.filter((p) => p.r === rar);
       const unseen = pool.filter((p) => !save.pets.includes(p.id));
       const src = unseen.length && Math.random() < 0.75 ? unseen : pool;
       return src[Math.floor(Math.random() * src.length)];
     }
     function openEgg() {
       ftue('reward', 'egg');
       eggTaps = 0;
       eggPet = rollPet();
       const e = $('egg');
       e.innerHTML = ico('egg');
       e.style.transform = '';
       $('petName').textContent = t('tapegg');
       $('petRar').textContent = '';
       $('petRar').style.background = 'transparent';
       $('petRays').classList.remove('on');
       $('btnEggOk').parentElement.style.visibility = 'hidden';
       openPanel('pEgg');
       result.egg = false;
     }
     tap($('egg'), () => {
       if (!eggPet || eggTaps >= 3) return;
       eggTaps++;
       ftue('action');
       ftue('reward', 'crack');
       const e = $('egg');
       replayAnim(e, 'wob');
       play('crack', eggTaps);
       if (eggTaps === 1) e.innerHTML = ico('egg', 'crack');
       if (eggTaps === 2) e.style.filter = 'drop-shadow(0 0 12px #ffd24a)';
       if (eggTaps >= 3) {
         const pd = eggPet;
         const dupe = save.pets.includes(pd.id);
         e.style.filter = '';
         e.innerHTML = petIco(pd);
         $('petRays').classList.add('on');
         $('petName').textContent = pd.n[LI] || pd.n[0];
         const rr = $('petRar');
         rr.textContent = RAR[pd.r][LI];
         rr.style.background = RARCOL[pd.r];
         flash(0.7);
         ftue('payoff', 'pet');
         play('hatch');
         const rct = e.getBoundingClientRect(),
           sr = stage.getBoundingClientRect();
         fxBurstDom(
           (rct.left - sr.left + rct.width / 2) / SC,
           (rct.top - sr.top + rct.height / 2) / SC
         );
         if (dupe) {
           const n = 40 * (['common', 'rare', 'epic', 'legendary'].indexOf(pd.r) + 1);
           save.coins += n;
           $('petName').textContent = pd.n[LI] || pd.n[0];
           toast(t('dupe', n));
         } else {
           save.pets.push(pd.id);
         }
         persist(true);
         $('btnEggOk').parentElement.style.visibility = 'visible';
         eggPet = null;
       }
     });
     tap($('btnEggOk'), () => {
       ftue('again');
       play('ui');
       closePanel();
       beginLevel(false);
     });

     // ---------- shop ----------
     const UPG = [
       { k: 'mag', ic: ico('magnet'), n: 'magnet', d: 'magnet_d', base: 40 },
       { k: 'coin', ic: ico('hammer'), n: 'hammer', d: 'hammer_d', base: 60 },
       { k: 'clock', ic: ico('clock'), n: 'clock', d: 'clock_d', base: 50 },
     ];
     const price = (u) => Math.round((u.base * Math.pow(1.6, save.up[u.k])) / 10) * 10;
     function upEffect(u) {
       const l = save.up[u.k];
       if (u.k === 'mag')
         return '+' + Math.round(((1.4 * (1 - Math.pow(0.85, l))) / 1.15) * 100) + '%';
       if (u.k === 'coin') return '+' + Math.round(20 * l) + '%';
       return '+' + Math.round(50 * (1 - Math.pow(0.9, l))) + '%';
     }
     function renderShop() {
       const box = $('upgs');
       if (!box) return;
       if (box.children.length !== 3) {
         box.innerHTML = '';
         UPG.forEach((u) => {
           const d = document.createElement('div');
           d.className = 'upg';
           d.innerHTML =
             '<div class="ic">' +
             u.ic +
             '</div><div class="tx"><div class="n"></div><div class="d"></div><div class="lv"></div><div class="need"></div></div><div><button class="btn y"></button></div>';
           box.appendChild(d);
           tap(d.querySelector('.btn'), () => buy(u, d));
         });
       }
       UPG.forEach((u, i) => {
         const d = box.children[i];
         const p = price(u);
         d.querySelector('.n').textContent = t(u.n);
         d.querySelector('.d').textContent = t(u.d);
         d.querySelector('.lv').innerHTML =
           t('lv') +
           ' <span class="num">' +
           save.up[u.k] +
           '</span> · <span class="num">' +
           upEffect(u) +
           '</span>';
         const b = d.querySelector('.btn');
         b.innerHTML = '<span class="coin"></span> <span class="num">' + p + '</span>';
         b.classList.toggle('off', save.coins < p);
         d.querySelector('.need').textContent = save.coins < p ? t('need', p - save.coins) : '';
       });
       $('sCoinN').textContent = save.coins;
       renderDecorShop();
       const pe = $('pets');
       if (pe) {
         pe.innerHTML = PETS.map(
           (p) =>
             '<span class="' +
             (save.pets.includes(p.id) ? '' : 'no') +
             '">' +
             petIco(p) +
             '</span>'
         ).join('');
       }
       $('sPetsL').textContent = buddiesLabel();
     }
     // ---------- Workshop tabs: Upgrades | Town (decor catalogue: src/decor.js) ----------
     let shopTab = 'up';
     function setShopTab(tb) {
       shopTab = tb;
       $('tabUp').classList.toggle('on', tb === 'up');
       $('tabTown').classList.toggle('on', tb === 'town');
       $('shopUp').classList.toggle('hide', tb !== 'up');
       $('shopTown').classList.toggle('hide', tb !== 'town');
     }
     function renderDecorShop() {
       const box = $('decorList');
       if (!box || !window.BBX) return;
       const list = window.BBX.DECOR;
       if (box.children.length !== list.length) {
         box.innerHTML = '';
         list.forEach((it) => {
           const d = document.createElement('div');
           d.className = 'upg';
           d.innerHTML =
             '<div class="ic emo"></div><div class="tx"><div class="n"></div><div class="d"></div><div class="need"></div></div><div><button class="btn y"></button></div>';
           d.querySelector('.ic').textContent = it.ic;
           box.appendChild(d);
           tap(d.querySelector('.btn'), () => buyDecor(it, d));
         });
       }
       list.forEach((it, i) => {
         const d = box.children[i];
         const own = save.decor.includes(it.id);
         d.querySelector('.n').textContent = t('dc_' + it.id);
         d.querySelector('.d').textContent = t('dc_' + it.id + '_d');
         const b = d.querySelector('.btn');
         b.classList.toggle('own', own);
         b.classList.toggle('off', !own && save.coins < it.price);
         b.innerHTML = own
           ? '✓'
           : '<span class="coin"></span> <span class="num">' + it.price + '</span>';
         d.querySelector('.need').textContent =
           !own && save.coins < it.price ? t('need', it.price - save.coins) : '';
       });
     }
     function buyDecor(it, d) {
       const r = window.BBX.canBuyDecor(save.decor, it.id, save.coins);
       if (!r.ok) {
         if (r.reason === 'coins') play('lock');
         return;
       }
       save.coins -= r.price;
       save.decor.push(it.id);
       ftue('buy', 'decor_' + it.id);
       play('buy');
       persist();
       renderShop();
       refreshTitleStats();
       updateCoinHud(true);
       d.querySelector('.ic').animate(
         [{ transform: 'scale(1)' }, { transform: 'scale(1.4) rotate(8deg)' }, { transform: 'scale(1)' }],
         { duration: 380, easing: 'cubic-bezier(.3,1.8,.5,1)' }
       );
       if (G.lv) {
         syncTown(town.night, Math.max(G.lv.w, G.lv.d) / 2);
         const pos = window.BBX.decorLayout(it.id, Math.max(G.lv.w, G.lv.d) / 2)[0];
         if (pos) burstSpark(pos.x, 1.5, pos.z, 30, col('#ffd24a'), 5);
       }
       toast(t('dc_new'));
     }
     function buy(u, d) {
       const p = price(u);
       if (save.coins < p) {
         play('lock');
         const b = d.querySelector('.btn');
         b.classList.remove('wob');
         return;
       }
       save.coins -= p;
       save.up[u.k]++;
       ftue('buy', u.k);
       play('buy');
       persist();
       renderShop();
       refreshTitleStats();
       const ic = d.querySelector('.ic');
       ic.animate(
         [
           { transform: 'scale(1)' },
           { transform: 'scale(1.35) rotate(-10deg)' },
           { transform: 'scale(1)' },
         ],
         { duration: 350, easing: 'cubic-bezier(.3,1.8,.5,1)' }
       );
       updateCoinHud(true);
       if (G.lv && u.k === 'clock' && G.state !== 'play') {
         G.lv.par = Math.round(
           (5 + G.lv.slots.length * 2.7) *
             (1 + 0.5 * (1 - Math.pow(0.9, save.up.clock))) *
             (G.lv.ev === 'rush' ? 0.75 : 1) *
             (G.lv.mega && window.BBX ? window.BBX.MEGA.parMul : 1)
         );
       }
     }
     function refreshTitleStats() {
       $('tStats').innerHTML =
         '<span>' +
         ico('star') +
         ' <span class="num">' +
         save.stars +
         '</span></span><span><span class="coin"></span> <span class="num">' +
         save.coins +
         '</span></span>' +
         (save.houses > 0
           ? '<span>🏘️ <span class="num">' + Math.min(save.houses, 30) + '</span></span>'
           : '') +
         (save.dailyBadges > 0 ? '<span>🏅 <span class="num">' + save.dailyBadges + '</span></span>' : '');
     }

     // ---------- buttons ----------
     tap($('btnPlay'), () => {
       play('ui');
       beginLevel(true);
     });
     tap($('dailyRibbon'), () => {
       play('ui');
       startDailyDream();
     });
     tap($('tabUp'), () => {
       if (shopTab === 'up') return;
       play('ui');
       setShopTab('up');
     });
     tap($('tabTown'), () => {
       if (shopTab === 'town') return;
       play('ui');
       setShopTab('town');
       renderShop();
     });
     tap($('btnShopT'), () => {
       play('ui');
       renderShop();
       openPanel('pShop');
     });
     tap($('btnSetT'), () => {
       play('ui');
       renderToggles();
       renderLangChips();
       openPanel('pSet');
     });
     tap($('btnRankT'), () => {
       play('ui');
       openPanel('pRank');
       renderRank();
     });
     tap($('rkX'), () => {
       play('ui');
       closePanel();
     });
     tap($('shopX'), () => {
       play('ui');
       if (G.state === 'done') {
         openPanel('pComplete');
       } else {
         closePanel();
         refreshTitleStats();
       }
     });
     tap($('setX'), () => {
       play('ui');
       closePanel();
     });
     tap($('btnPause'), () => {
       play('ui');
       openPause();
     });
     tap($('btnResume'), () => {
       play('ui');
       closePanel();
       G.paused = false;
     });
     tap($('btnRestart'), () => {
       play('ui');
       restartLevel();
     });
     tap($('btnHome'), () => {
       play('ui');
       G.paused = false;
       showTitle();
     });
     tap($('btnShare'), () => shareFinishedHouse());
     tap($('btnNext'), () => {
       if (!(result && result.egg))
         ftue('again'); /* with an egg the result dwell goes on until YAY */
       play('ui');
       nextLevel();
     });
     tap($('btnReplay'), () => {
       ftue('again');
       play('ui');
       closePanel();
       if (G.isDaily) {
         loadLevel(G.lv.idx, { daily: true, day: G.dailyDay });
         beginLevel(true, G.lv.idx);
       } else beginLevel(false, G.lv.idx);
     });
     tap($('btnShopC'), () => {
       play('ui');
       renderShop();
       openPanel('pShop');
     });
     [
       ['tgSfx', 'sfx'],
       ['tgSfx2', 'sfx'],
       ['tgMus', 'mus'],
       ['tgMus2', 'mus'],
       ['tgFps', 'fps'],
       ['tgVib', 'vib'],
       ['tgCalm', 'calm'],
     ].forEach(([id, k]) =>
       tap($(id), () => {
         if (k === 'vib' || k === 'calm') {
           save[k] = save[k] ? 0 : 1;
           persist();
           if (k === 'vib' && save.vib) hap('pop');
         } else if (k === 'fps') setFps(!save.fps);
         else if (k === 'sfx') setSfx(!save.sfx);
         else setMus(!save.mus);
         play('ui');
         renderToggles();
       })
     );
     tap($('btnHint'), () => {
       if (G.state !== 'play' || G.hintCool > 0) return;
       const pr = findHintPair();
       if (!pr) return;
       play('ui');
       showHand(pr, null);
       G.hintCool = 6;
       setTimeout(() => {
         if (handPair === pr) hideHand();
       }, 3400);
     });
     $('dim').addEventListener('pointerdown', () => {
       audioUnlock();
       dimExit();
     });
     function dimExit() {
       const id = openP;
       if (!id) return;
       play('ui');
       if (id === 'pShop') {
         if (G.state === 'done') openPanel('pComplete');
         else {
           closePanel();
           refreshTitleStats();
         }
       } else if (id === 'pSet' || id === 'pRank') {
         closePanel();
       } else if (id === 'pPause') {
         closePanel();
         G.paused = false;
       } else if (id === 'pComplete') {
         nextLevel();
       } else if (id === 'pEgg') {
         if (eggPet) {
           while (eggTaps < 3) {
             eggTaps++;
           }
           const pd = eggPet;
           if (save.pets.includes(pd.id)) {
             save.coins += 40 * (['common', 'rare', 'epic', 'legendary'].indexOf(pd.r) + 1);
           } else save.pets.push(pd.id);
           eggPet = null;
           persist(true);
         }
         closePanel();
         beginLevel(false);
       }
     }
     // ============================================================
     // FRAME PACING (quality-mandate 0l, 0l-b, 0l-c)
     // - Hz probe on the light loader (its own rAF, 90 samples, slow frames count as 60 Hz so it always finishes).
     // - Screens >= 105 Hz: menus / title / pause / panels render at half rate (stay cool); play runs at full rate.
     // - Watchdog both ways with hysteresis: slow for 2 s -> on >= 105 Hz first lock an even 60, then step quality down;
     //   light work for 10 s -> step back up (quality first, then unlock 60; a failed unlock re-locks at once and doubles
     //   the wait before the next try, so a phone that cannot hold full rate never flaps). Tier is kept for the session only
     //   (browser storage is forbidden by the Astrocade sandbox, 0ac).
     // - Settings -> Show FPS.
     // ============================================================
     const PACE = {
       hz: 60,
       probe: [],
       lastP: 0,
       half: false,
       flip: false,
       lock60: false,
       work: 4,
       fastT: 0,
       fpsN: 0,
       fpsT: 0,
       t: 0,
       unlockAt: -99,
       backoff: 10,
     };
     (function hzProbe(ts) {
       if (PACE.lastP) PACE.probe.push(Math.min(ts - PACE.lastP, 16.7));
       PACE.lastP = ts;
       if (PACE.probe.length < 90) return requestAnimationFrame(hzProbe);
       const s = PACE.probe.slice().sort((a, b) => a - b),
         m = s[45];
       PACE.hz = window.__forceHz || (m < 7.6 ? 144 : m < 9.4 ? 120 : m < 12.2 ? 90 : 60);
       log('display ~' + PACE.hz + ' Hz');
     })(0);
     const paceIdle = () => G.state === 'title' || G.state === 'done' || G.paused || !!openP;
     // true = skip this rAF (half rate)
     function paceSkip() {
       PACE.half = PACE.hz >= 105 && (paceIdle() || PACE.lock60);
       if (!PACE.half) return false;
       PACE.flip = !PACE.flip;
       return PACE.flip;
     }
     function undegrade() {
       if (quality === 3) {
         renderer.setSize(RW, RH, false);
         composer.setSize(RW, RH);
       } else if (quality === 2) {
         decor.flower.visible = true;
         clouds.visible = true;
         particles.cap = particles.max;
         sparks.cap = sparks.max;
       }
       quality = Math.max(0, quality - 1);
       log('quality <- ' + quality);
     }
     // called once per rendered frame while playing; ft = time since the last rendered frame, work = JS + submit ms
     function paceWatch(ft, work, rawDt) {
       if (window.__noDegrade) return;
       PACE.work = PACE.work * 0.95 + work * 0.05;
       PACE.t += rawDt;
       const budget = PACE.lock60 || PACE.hz < 90 ? 16.7 : 1000 / PACE.hz;
       ewma = ewma * 0.93 + Math.min(ft, 100) * 0.07;
       if (ewma > budget * 1.17) {
         PACE.fastT = 0;
         slowT += rawDt;
         if (slowT > 2) {
           slowT = 0;
           ewma = budget;
           const failedUnlock = PACE.t - PACE.unlockAt < 6;
           if (PACE.hz >= 105 && !PACE.lock60 && (quality >= 1 || failedUnlock)) {
             PACE.lock60 = true;
             if (failedUnlock)
               PACE.backoff = Math.min(
                 PACE.backoff * 2,
                 160
               ); /* the phone cannot hold full rate: wait longer next time */
             log('fps locked to 60');
           } else if (quality < 3) degrade();
         }
       } else {
         slowT = Math.max(0, slowT - rawDt * 0.5);
         if (PACE.work < (1000 / PACE.hz) * 0.45 && (quality > 0 || PACE.lock60)) {
           PACE.fastT += rawDt;
           if (PACE.fastT > (quality > 0 ? 10 : PACE.backoff)) {
             PACE.fastT = 0;
             if (quality > 0) undegrade();
             else {
               PACE.lock60 = false;
               PACE.unlockAt = PACE.t;
               ewma = 1000 / PACE.hz;
               log('fps unlocked');
             }
           }
         } else PACE.fastT = 0;
       }
     }
     const fpsEl = document.createElement('div');
     fpsEl.id = 'fpsL';
     fpsEl.hidden = true;
     stage.appendChild(fpsEl);
     function fpsFrame(ts) {
       if (!save.fps) return;
       PACE.fpsN++;
       if (ts - PACE.fpsT >= 500) {
         fpsEl.textContent = Math.round((PACE.fpsN * 1000) / (ts - PACE.fpsT)) + ' FPS';
         PACE.fpsN = 0;
         PACE.fpsT = ts;
       }
     }
     function setFps(on) {
       save.fps = on ? 1 : 0;
       fpsEl.hidden = !on;
       persist();
     }
     // ============================================================
     // MAIN LOOP
     // ============================================================
     let jsAvg = 0,
       jsPeak = 0;
     let last = performance.now(),
       ewma = 16.7,
       slowT = 0,
       frameN = 0,
       renderFails = 0;
     function degrade() {
       quality++;
       log('quality -> ' + quality);
       if (quality === 2) {
         decor.flower.visible = false;
         clouds.visible = false;
         particles.cap = 200;
         sparks.cap = 240;
       }
       if (quality === 3) {
         renderer.setSize(540, Math.round((540 * SH) / SW), false);
         composer.setSize(540, Math.round((540 * SH) / SW));
       }
     }
     function loop(ts) {
       requestAnimationFrame(loop);
       if (paceSkip()) return;
       const ft = ts - last;
       last = ts;
       const rawDt = clamp(ft / 1000, 0, 0.1);
       let dt = Math.min(rawDt, 0.05);
       const tJ = performance.now();
       if (window.__stall)
         for (
           const e = tJ + window.__stall;
           performance.now() < e;
         ); /* QA: synthetic slow frames */
       try {
         dt *= fxTimeScale(rawDt);
         if (
           G.paused ||
           (openP === 'pShop' && G.state !== 'done' && G.state !== 'title') ||
           (openP === 'pSet' && G.state === 'play')
         )
           dt = 0;
         timeU.value += rawDt;
         frameN++;
         updTown(rawDt);
         ambTick(rawDt);
         // perf watchdog (only while playing)
         const watch =
           (G.state === 'play' || G.state === 'celebrate') &&
           !G.paused &&
           !document.hidden &&
           !window.__paceManual;
         if (G.state === 'play' && !G.paused) {
           if (G.timerOn) G.time += Math.min(rawDt, 0.25);
           G.hintCool = Math.max(0, G.hintCool - rawDt);
           G.idle += rawDt;
           if (G.idle > 15 && !handPair && !G.held && G.lv.idx > 0) {
             const pr = findHintPair();
             if (pr) {
               showHand(pr, null);
               setTimeout(() => {
                 if (handPair === pr) hideHand();
               }, 3000);
             }
             G.idle = 0;
           }
         }
         if (G.state === 'title') {
           cam.orbit += rawDt * 0.12;
         }
         if (G.state === 'celebrate') {
           G.celebrate += rawDt;
           cam.orbit = Math.sin(G.celebrate * 0.9) * 0.5;
           glowL.intensity = damp(glowL.intensity, G.lv.ev === 'night' ? 4 : 2.5, 3, rawDt);
           if (Math.random() < rawDt * 6) {
             const c = TMP.c.set('#cfcfcf');
             const ch = G.slots.find((s) => s.id === 'chim');
             if (ch)
               particles.spawn(
                 ch.target.x,
                 ch.target.y + 0.7,
                 ch.target.z,
                 (Math.random() - 0.5) * 0.3,
                 1.2,
                 (Math.random() - 0.5) * 0.3,
                 1.6,
                 0.25,
                 c,
                 { g: 0.4, drag: 0.6, spin: 1 }
               );
           }
         } else if (G.state !== 'done') {
           glowL.intensity = damp(
             glowL.intensity,
             G.lv && G.lv.ev === 'night' ? 2.5 : 0,
             3,
             rawDt
           );
         }
         if (G.state === 'title' && G.lv) {
           glowL.intensity = G.lv.ev === 'night' ? 4 : 1.5;
         }
         updHeld(dt, rawDt);
         updPieces(dt, rawDt);
         updGhosts(rawDt);
         updPets(dt);
         updCamera(dt, rawDt);
         particles.update(dt);
         sparks.update(dt);
         updateShockwaves(rawDt);
         handleFireworkEvents();
         updBeams(dt);
         // night fireflies
         if (
           G.lv &&
           G.lv.ev === 'night' &&
           sparks.n < 60 &&
           Math.random() < rawDt * 8 &&
           quality < 2
         ) {
           const c = TMP.c.set('#d8ff6a');
           const a = Math.random() * 6.28,
             r = 6 + Math.random() * 12;
           sparks.spawn(
             Math.sin(a) * r,
             0.5 + Math.random() * 2.5,
             Math.cos(a) * r - 3,
             0,
             0,
             0,
             4 + Math.random() * 3,
             0.05,
             c,
             { g: 0, drag: 0.5, kind: 2, spin: 0 }
           );
         }
         // clouds
         if (clouds.visible && (frameN & 1) === 0) {
           const m = TMP.m,
             q = TMP.q.identity(),
             p = TMP.pv,
             s = TMP.sv;
           cloudData.forEach((c, i) => {
             let x = c.cx + c.ox + timeU.value * c.sp;
             x = ((((x + 100) % 200) + 200) % 200) - 100;
             p.set(x, c.cy + c.oy, c.cz);
             s.set(c.s, c.s * 0.7, c.s);
             m.compose(p, q, s);
             clouds.setMatrixAt(i, m);
           });
           clouds.instanceMatrix.needsUpdate = true;
         }
         updDomFx(rawDt);
         if (G.state === 'play' && G.lv && G.lv.idx === 0 && !G.firstSnapDone && !G.held && !handPair && frameN % 30 === 0)
           tutorialHand();
         updHand(rawDt);
         if (frameN % 3 === 0 && G.state === 'play') updHudTimer();
         const js = performance.now() - tJ;
         jsAvg = jsAvg * 0.97 + js * 0.03;
         if (js > jsPeak) jsPeak = js;
         renderer.info.reset();
         if (window.__noRender) {
           /* QA: game logic at wall-clock rate without the software GPU (quality-mandate 0t) */
         } else if (quality === 0) {
           composer.render(rawDt);
         } else renderer.render(scene, camera);
         renderFails = 0;
         if (watch) paceWatch(ft, performance.now() - tJ, rawDt);
         fpsFrame(ts);
       } catch (e) {
         renderFails++;
         reportErr('loop', e);
         if (renderFails > 3 && quality === 0) {
           quality = 1;
         }
       }
     }
     function updPieces(dt, rawDt) {
       for (const p of G.pieces) {
         if (p.state === 'hidden') continue;
         if (p.anim) {
           const a = p.anim;
           a.t += rawDt;
           const k = clamp(a.t / a.dur, 0, 1);
           const e = a.arc === 0 ? k * k : easeInOut(k);
           p.pos.lerpVectors(a.p0, a.p1, e);
           p.pos.y += Math.sin(k * Math.PI) * a.arc;
           p.q.slerpQuaternions(a.q0, a.q1, e);
           p.sc = lerp(a.s0, a.s1, e);
           if (k >= 1) {
             p.anim = null;
             a.done && a.done();
           }
         }
         // squash spring
         p.sqv += (-160 * p.sq - 12 * p.sqv) * rawDt;
         p.sq += p.sqv * rawDt;
         if (Math.abs(p.sq) < 0.0005 && Math.abs(p.sqv) < 0.005) {
           p.sq = 0;
           p.sqv = 0;
         }
         let bob = 0,
           yaw = 0;
         if (p.state === 'yard') {
           p.ready = pieceReady(p);
           p.bob += rawDt * (p.ready ? 3 : 1.2);
           bob = p.ready ? Math.abs(Math.sin(p.bob)) * 0.12 : 0;
         }
         const o = p.obj;
         o.position.copy(p.pos);
         o.position.y += bob;
         o.quaternion.copy(p.q);
         const sq = clamp(p.sq, -0.35, 0.35);
         const boing = G.state === 'celebrate' && G.celebrate < 1.1
           ? 1 + Math.sin(G.celebrate * Math.PI * 2) * Math.exp(-G.celebrate * 3) * 0.045
           : 1;
         o.scale.set(p.sc * (1 - sq * 0.5) * (2 - boing), p.sc * (1 + sq) * boing, p.sc * (1 - sq * 0.5) * (2 - boing));
         // glow on held / ready
         const gl =
           p.state === 'held'
             ? 0.05 + p.glow * 0.18
             : (p.state === 'yard' && p.ready ? 0.04 + Math.sin(p.bob * 2) * 0.03 : 0) +
               (p.gold ? 0.18 + Math.sin(timeU.value * 4) * 0.07 : 0);
         // snap flash: warm white light on the piece itself, cooling back to its colour (replaces the ground ring)
         const fl = p.flash > 0 ? (p.flash = Math.max(0, p.flash - rawDt * 3.2)) : 0;
         for (const m of p.mats || []) {
           if (m === p.glass) continue;
           if (!m.emissive) continue;
           if (fl > 0) {
             m.emissive.setRGB(1, 0.92, 0.75);
             m.emissiveIntensity = gl + fl * fl * 0.9;
           } else if (!p.gold) {
             m.emissive.setRGB(0.35, 0.6, 1);
             m.emissiveIntensity = gl;
           } else {
             m.emissive.setRGB(0.66, 0.42, 0);
             m.emissiveIntensity = gl;
           }
         }
         if (p.glass) {
           const gOn = p.glassOn || 0;
           p.glass.emissiveIntensity = damp(
             p.glass.emissiveIntensity,
             gOn ? (G.lv.ev === 'night' ? 1.6 : 1.0) : G.lv.ev === 'night' ? 0.6 : 0.2,
             6,
             rawDt
           );
         }
         // shadow
         const sh = p.shadow;
         if (
           p.state === 'yard' ||
           p.state === 'returning' ||
           p.state === 'held' ||
           p.state === 'flying'
         ) {
           const h = Math.max(0, p.pos.y - (p.rest ? p.rest.yOff * p.sc : 0));
           sh.visible = p.obj.visible;
           const sz = (p.rest ? p.rest.ext : 1) * p.sc * 0.9 + 0.3;
           sh.position.set(
             p.pos.x + (p.rest ? p.rest.cx * p.sc : 0),
             0.03,
             p.pos.z + (p.rest ? p.rest.cz * p.sc : 0)
           );
           const k = 1 / (1 + h * 0.25);
           sh.scale.set(sz * k + 0.2, 1, sz * k + 0.2);
           sh.material.opacity = 0.55 * k;
         } else sh.visible = false;
         // gold trail
         if (p.gold && p.state !== 'placed' && Math.random() < rawDt * 10 && p.obj.visible) {
           sparks.spawn(
             p.pos.x + (Math.random() - 0.5) * 0.6,
             p.pos.y + 0.3,
             p.pos.z + (Math.random() - 0.5) * 0.6,
             0,
             1,
             0,
             0.6,
             0.06,
             TMP.c.set('#ffd24a'),
             { g: 0, drag: 1 }
           );
         }
       }
     }
     function updGhosts(rawDt) {
       if (!G.lv) return;
       const act = G.state === 'play' || G.state === 'intro';
       for (const s of G.slots) {
         const g = s.ghost;
         if (!g) continue;
         if (s.filled || !act) {
           s.gA = damp(s.gA, 0, 10, rawDt);
         } else {
           const av = slotAvailable(s);
           const tA = s.hot ? 1.2 : s.match ? 0.82 : s.hint ? 1.1 : av ? 0.75 : 0.18;
           s.gA = damp(s.gA, tA, 8, rawDt);
         }
         s.gPop = Math.max(0, (s.gPop || 0) - rawDt * 2.5);
         s.gHot = damp(s.gHot, s.hot ? 1 : s.hint ? 0.7 : 0, 12, rawDt);
         const u = g.material.uniforms;
         u.uA.value = s.gA + s.gPop * 0.8;
         u.uHot.value = s.gHot + s.gPop;
         if (s.hot) u.uCol.value.setRGB(0.4, 1, 0.7);
         else if (!slotAvailable(s) && !s.filled) u.uCol.value.setRGB(0.45, 0.55, 0.9);
         else u.uCol.value.setRGB(0.35, 0.85, 1);
         g.visible = s.gA > 0.01;
         g.scale.setScalar(1.02 + s.gPop * 0.12 + s.gHot * 0.03);
       }
     }
     // ============================================================
     // BOOT
     // ============================================================
     let dailyGift = 0,
       autoFreshStart = false,
       started = false;
     async function boot() {
       if (started) return;
       started = true;
       // provisional language before save loads (for loader text)
       LI = LANGS.indexOf(detectLang());
       if (LI < 0) LI = 0;
       stage.setAttribute('dir', LANGS[LI] === 'ar' ? 'rtl' : 'ltr');
       $('ldTip').textContent = t('tip1');
       $('ldReady').textContent = t('ready');
       const tasks = [
         {
           w: 1,
           f: () =>
             withTimeout(
               Promise.all([
                 document.fonts.load('800 20px "Baloo 2"', 'Aaहिবাংলা'),
                 document.fonts.load('800 20px "Baloo Bhaijaan 2"', 'مرحبا'),
               ]),
               4000
             ).catch(() => log('fonts slow')),
         },
         {
           w: 1,
           f: async () => {
             await loadSave();
             autoFreshStart = !!(window.BBX && window.BBX.shouldAutoStart(save));
             if (autoFreshStart) {
               save.autoStarted = 1;
               persist(true);
             }
             simStart();
             fetchBoard();
             prefetchLevel(save.level);
           },
         },
         {
           w: 6,
           f: () =>
             loadThree(() => {
               ldDone += 3;
             }),
         },
         {
           w: 1,
           f: async () => {
             audioInit();
           },
         },
         {
           w: 2,
           f: async () => {
             initScene();
             fxPrewarm();
           },
         },
         {
           w: 1,
           f: async () => {
             applyLang();
             const day = Math.floor(Date.now() / 864e5);
             if (save.lastDay && day > save.lastDay) {
               dailyGift = 50 + save.level * 5;
               save.coins += dailyGift;
             }
             save.lastDay = day;
             await Promise.all([levelReady(save.level), loadTextures()]);
             loadLevel(save.level);
             syncPets();
             fpsEl.hidden = !save.fps;
           },
         },
         {
           w: 2,
           f: async () => {
             const warm = warmGpu();
             renderer.compile(scene, camera);
             composer.render(0);
             renderer.render(scene, camera);
             scene.remove(warm);
             warm.userData.restore.forEach((f) => f());
           },
         },
       ];
       ldTotal = tasks.reduce((a, b) => a + b.w, 0);
       for (const tk of tasks) {
         const before = ldDone;
         try {
           await tk.f();
         } catch (e) {
           reportErr('task', e);
           if (tk.w === 6) {
             $('ldErr').textContent = t('neterr');
             const le = $('loader');
             const retry = () => {
               le.removeEventListener('pointerdown', retry);
               location.reload();
             };
             le.addEventListener('pointerdown', retry);
             return;
           }
         }
         ldDone = before + tk.w;
         await nextFrame();
       }
       while (ldShown < ldTotal - 0.001) await nextFrame();
       loaderDone = true;
       $('ldPctN').textContent = '100%';
       $('ldFill').style.width = '100%';
       ldPath.style.strokeDashoffset = 0;
       $('ldFillP').style.opacity = 0.9;
       $('ldReady').classList.add('on');
       G.snapCam = true;
       fitCamera(G.lv);
       requestAnimationFrame(loop);
       await wait(900);
       $('loader').classList.add('fade');
       if (autoFreshStart) {
         instantStartPending = true;
         beginLevel(true, 0);
         setTimeout(() => { if (G.state === 'play' && G.lv && G.lv.idx === 0) tutorialHand(); }, 720);
       } else showTitle();
       setTimeout(() => $('loader').remove(), 600);
       persist();
       log('boot ok r' + THREE.REVISION);
     }
     window.run = function (mode) {
       MODE = mode || 'play';
       // Game Config rule (Astrocade guide): one showGameParameters call in run(), both modes, no mode check
       try {
         if (window.lib && window.lib.showGameParameters) {
           window.lib.showGameParameters({
             name: 'Settings',
             params: {
               Volume: {
                 key: 'settings.volume',
                 type: 'slider',
                 min: 0,
                 max: 1,
                 step: 0.05,
                 onChange: (v) => setCreatorSetting('volume', v),
               },
               Mute: {
                 key: 'settings.muted',
                 type: 'checkbox',
                 onChange: (v) => setCreatorSetting('muted', v),
               },
               'Coin Rewards ×': {
                 key: 'tuning.coinMul',
                 type: 'slider',
                 min: 0.25,
                 max: 5,
                 step: 0.25,
                 onChange: (v) => setTuning('coinMul', v),
               },
               'Star Time ×': {
                 key: 'tuning.parMul',
                 type: 'slider',
                 min: 0.5,
                 max: 3,
                 step: 0.1,
                 onChange: (v) => setTuning('parMul', v),
               },
               'Snap Magnet ×': {
                 key: 'tuning.magnetMul',
                 type: 'slider',
                 min: 0.5,
                 max: 2,
                 step: 0.1,
                 onChange: (v) => setTuning('magnetMul', v),
               },
               'Rare Pet Luck ×': {
                 key: 'tuning.eggLuck',
                 type: 'slider',
                 min: 0.5,
                 max: 4,
                 step: 0.25,
                 onChange: (v) => setTuning('eggLuck', v),
               },
               'Camera Shake': {
                 key: 'tuning.shake',
                 type: 'slider',
                 min: 0,
                 max: 2,
                 step: 0.1,
                 onChange: (v) => setTuning('shake', v),
               },
               Vibration: {
                 key: 'tuning.haptics',
                 type: 'checkbox',
                 onChange: (v) => setTuning('haptics', v),
               },
             },
           });
         }
       } catch (e) {
         reportErr('gameparams', e);
       }
       boot();
     };
     if (document.readyState === 'complete')
       setTimeout(() => {
         if (!started) boot();
       }, 1500);
     else
       window.addEventListener('load', () =>
         setTimeout(() => {
           if (!started) boot();
         }, 1500)
       );
     window.__BB = {
       G,
       simStat,
       PACE,
       paceWatch,
       get frames() {
         return frameN;
       },
       get simMode() {
         return simStat.mode;
       },
       get save() {
         return save;
       },
       cam,
       get quality() {
         return quality;
       },
       progs() {
         return renderer.info.programs.map((x) => x.cacheKey);
       },
       // QA (overlap gate): every transient HUD message at once
       stressHud() {
         $('hCoinN').textContent = '9999999';
         toast(t('order'));
         showBanner(
           t('level') + ' 888',
           t('h_pagoda'),
           t('ev_rainbow') + ' — ' + t('ev_rainbow_d'),
           99999
         );
         const ht = $('handTxt');
         ht.textContent = t('drag');
         ht.classList.add('on');
         renderHudRival();
       },
       get camera() {
         return camera;
       },
       camDist() {
         return camera.position.distanceTo(TMP.v4);
       },
       gpu() {
         return {
           programs: renderer.info.programs.length,
           tex: renderer.info.memory.textures,
           geo: renderer.info.memory.geometries,
         };
       },
       // QA: snap the next valid piece through the real code path (doSnap) - used by the perf gate
       snapNext() {
         if (G.state !== 'play' || G.held) return false;
         const pr = findHintPair();
         if (!pr) return false;
         startHold(pr.p, 0, 0);
         G.held = null;
         doSnap(pr.p, pr.s, Math.random() < 0.4);
         return true;
       },
       held() {
         const h = G.held;
         if (!h) return null;
         const a = toScreen(h.pos, { x: 0, y: 0 });
         return { x: a.x, y: a.y, near: !!h.lastNear };
       },
       pair() {
         const pr = findHintPair();
         if (!pr) return null;
         const a = toScreen(pr.p.pos, { x: 0, y: 0 }),
           b = toScreen(pr.s.target, { x: 0, y: 0 });
         return { a: { x: a.x, y: a.y }, b: { x: b.x, y: b.y }, SC };
       },
       dbgComplete() {
         result = {
           stars: 3,
           coins: 1234,
           s2: true,
           s3: true,
           time: 95,
           par: 120,
           streak: 12,
           egg: false,
           order: { ok: true, bonus: 28, client: '👵' },
         };
         G.state = 'done';
         showComplete();
       },
       dbgSnap(perfect) {
         const pr = findHintPair();
         if (!pr || G.state !== 'play' || G.held) return false;
         if (!G.timerOn) G.timerOn = true;
         doSnap(pr.p, pr.s, !!perfect);
         return true;
       },
       dbgLevel(i) {
         beginLevel(false, i);
       },
       dbgEgg() {
         result = { egg: true };
         openEgg();
       },
       dbgHatch() {
         for (let i = 0; i < 3; i++) $('egg').dispatchEvent(new PointerEvent('pointerup'));
       },
       dbgHud() {
         $('hud').classList.remove('gone');
         $('title').classList.add('gone');
         G.state = 'play';
         updateHudStatic();
         updHudTimer();
         const he = $('hEvent');
         he.classList.remove('hide');
         he.innerHTML = ico('rainbow') + '<span>' + esc(t('ev_rainbow')) + '</span>';
         showBanner(
           t('level') + ' 888',
           t('h_pagoda'),
           t('ev_rainbow') + ' — ' + t('ev_rainbow_d'),
           99999
         );
         toast(t('order'));
         const c = $('hCombo');
         c.textContent = t('combo') + ' x12';
         c.classList.add('on');
         clearTimeout(c._t);
         clearTimeout(toastT);
       },
       info() {
         return {
           jsAvg: +jsAvg.toFixed(2),
           jsPeak: +jsPeak.toFixed(2),
           calls: renderer && renderer.info.render.calls,
           tris: renderer && renderer.info.render.triangles,
           geos: renderer && renderer.info.memory.geometries,
           tex: renderer && renderer.info.memory.textures,
           parts: particles && particles.n,
           sparks: sparks && sparks.n,
           dom: document.querySelectorAll('#fx *').length,
         };
       },
     };
   })();
