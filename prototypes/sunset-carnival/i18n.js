// PROTOTYPE - NOT FOR PRODUCTION
// Sunset Carnival: every player-facing string in 8 languages (en, id, ar RTL, es, fr, vi, hi, bn).
// Pure module: no DOM, no THREE. t(key, params) fills {name} slots; numbers stay Latin digits (isolated LTR in the HUD).

export const LANGS = ['en', 'id', 'ar', 'es', 'fr', 'vi', 'hi', 'bn'];
export const LANG_NAME = { en: 'English', id: 'Indonesia', ar: 'العربية', es: 'Español', fr: 'Français', vi: 'Tiếng Việt', hi: 'हिन्दी', bn: 'বাংলা' };

/* eslint-disable max-len */
export const STR = {
  en: {
    title: 'Sunset Carnival', subtitle: 'Theme Park Revival',
    a_grab: 'GRAB', a_spray: 'SPRAY', a_weld: 'WELD', a_paint: 'PAINT', a_power: 'POWER', a_board: 'BOARD', a_cut: 'CUT', a_place: 'PLACE', a_cheer: 'CHEER', a_walk: 'WALK', a_launch: 'LAUNCH',
    b_shop: 'Shop', b_decor: 'Decor', b_night: 'Night', b_day: 'Day', b_photo: 'Photo', b_ride: 'Ride', b_vault: 'Vault', b_menu: 'Menu', b_hint: 'Hint', b_map: 'Map', b_rank: 'Rank', b_run: 'Speedrun', b_sound: 'Sound', b_mute: 'Muted', b_lang: 'Language', b_close: 'Close', b_share: 'Share', b_snap: 'Snap', b_buy: 'Buy', b_max: 'Max', b_skip: 'Skip', b_exit: 'Exit', b_eye: 'Eye View', b_drone: 'Drone', b_claim: 'Claim', b_open: 'Open Park!', b_start: 'Start Run', b_quit: 'Quit Run', b_done: 'Done', b_rotate: 'Turn', b_back: 'Back', b_tasks: 'Tasks', b_ferris: 'Ferris', col_coral: 'Coral', col_gold: 'Gold', col_teal: 'Teal', col_pink: 'Pink', col_violet: 'Violet', col_mint: 'Mint', col_star: 'Star Gold', b_coaster: 'Coaster',
    g_clear: 'Clear Midway {n}/{t}', g_wash: 'Power Clean Plaza {p}%', g_repair: 'Repair Rides {n}/{t}', g_paint: 'Paint Attractions {p}%', g_power: 'Pull the Power Switch', g_testride: 'Board the Coaster', g_open: 'Cut the Ribbon', g_tycoon: 'Grow your park', g_run: 'Speedrun {t}',
    h_clear: 'Aim at the glowing junk and tap GRAB.', h_wash: 'Hold SPRAY and sweep across the dirty stones.', h_repair: 'Aim at a broken part and hold WELD.', h_paint: 'Pick a color, then hold PAINT on the rides.', h_power: 'Walk to the power tower and tap POWER.', h_testride: 'Follow the arrow to the coaster gate.', h_open: 'Walk to the entrance arch and tap CUT.', h_tycoon: 'Guests pay to ride. Buy decor and upgrades!',
    ftue_move: 'Drag on the left to walk', ftue_look: 'Drag on the right to look', ftue_act: 'Tap GRAB on the glowing junk', ftue_hold: 'Hold SPRAY to clean',
    t_midway: 'Midway Cleared!', t_plaza: 'Plaza Sparkling!', t_rides: 'Rides Repaired!', t_paint: 'Fresh Paint!', t_power: 'Power On!', t_certified: 'Coaster Certified!', t_open: 'Grand Opening!', t_tool: 'New tool: {n}', t_saved: 'Park saved', t_bought: 'Bought {n}', t_poor: 'Need ${n}', t_full: 'Decor limit reached', t_task: 'Task done! +${n}', t_rush: '2x Golden Rush!', t_flash: 'Ride photo!', t_firework: 'Fireworks!', t_newbest: 'New best time!', t_nofree: 'Not enough room here',
    tool_vac: 'Vacuum', tool_wash: 'Washer', tool_weld: 'Welder', tool_paint: 'Sprayer', tool_shears: 'Shears',
    s_cash: 'Cash', s_rating: 'Rating', s_guests: 'Guests',
    shop_title: 'Upgrades', up_coaster: 'Coaster Thrill', up_stalls: 'Midway Stalls', up_vip: 'VIP Gate', up_coaster_d: 'Faster trains, bigger tips', up_stalls_d: 'Snack booths, more spending', up_vip_d: 'More guests, higher tickets', lvl: 'Lv {n}',
    decor_title: 'Decorations', d_umbrella: 'Umbrella', d_bench: 'Bench', d_cypress: 'Cypress', d_palm: 'Palm Tree', d_flower_arch: 'Flower Arch', d_lantern_lamp: 'Lamp', d_balloon_cluster: 'Balloons', d_cotton_cart: 'Candy Cart', d_golden_fountain: 'Fountain', d_firework_mortar: 'Fireworks',
    place_hint: 'Drag to move, tap PLACE.',
    vault_title: 'Daily Vault', vault_ready: 'Ready to open!', vault_wait: 'Next in {t}', vault_streak: 'Day {n} of 7', vault_reward: '+${n} and 2x Golden Rush for 5 min', vault_gold: 'Starlight Gold paint unlocked!',
    tasks_title: 'Daily Tasks', task_ride: 'Ride the Coaster {n}x', task_fireworks: 'Launch {n} fireworks', task_earn: 'Earn ${n} from guests', task_decor: 'Place {n} decorations', task_ferris: 'Ride the Ferris Wheel', task_photo: 'Snap {n} photo', task_done: 'Done',
    map_title: 'Park Map', park1: 'Sunset Carnival', park2: 'Frostbite Carnival', park_active: 'Your park', park_soon: 'Big Update: coming soon',
    lb_title: 'Weekly Speedrun', lb_best: 'Your best: {t}', lb_none: 'No run yet this week', lb_rank: 'Rank #{n}', lb_info: 'Restore a fresh park as fast as you can. Your park stays safe.', lb_empty: 'Be the first this week!', sr_done: 'Run time {t}',
    ph_caption: 'SUNSET CARNIVAL', ph_share_title: 'My Sunset Carnival', ph_share_text: 'I brought a whole carnival back to life! Can you beat my park?',
    ba_before: 'BEFORE', ba_after: 'AFTER', ba_drag: 'Drag to compare',
    ride_exit: 'Exit', ride_hint: 'Swipe to look, tap CHEER!', menu_title: 'Menu', guests_n: '{n} guests',
  },
  id: {
    title: 'Sunset Carnival', subtitle: 'Theme Park Revival',
    a_grab: 'AMBIL', a_spray: 'SEMPROT', a_weld: 'LAS', a_paint: 'CAT', a_power: 'LISTRIK', a_board: 'NAIK', a_cut: 'GUNTING', a_place: 'TARUH', a_cheer: 'SORAK', a_walk: 'JALAN', a_launch: 'LUNCUR',
    b_shop: 'Toko', b_decor: 'Hiasan', b_night: 'Malam', b_day: 'Siang', b_photo: 'Foto', b_ride: 'Naik', b_vault: 'Brankas', b_menu: 'Menu', b_hint: 'Petunjuk', b_map: 'Peta', b_rank: 'Peringkat', b_run: 'Adu Cepat', b_sound: 'Suara', b_mute: 'Senyap', b_lang: 'Bahasa', b_close: 'Tutup', b_share: 'Bagikan', b_snap: 'Jepret', b_buy: 'Beli', b_max: 'Maks', b_skip: 'Lewati', b_exit: 'Keluar', b_eye: 'Mata', b_drone: 'Drone', b_claim: 'Ambil', b_open: 'Buka Taman!', b_start: 'Mulai', b_quit: 'Berhenti', b_done: 'Selesai', b_rotate: 'Putar', b_back: 'Kembali', b_tasks: 'Tugas', b_ferris: 'Kincir', col_coral: 'Koral', col_gold: 'Emas', col_teal: 'Toska', col_pink: 'Merah Muda', col_violet: 'Ungu', col_mint: 'Mint', col_star: 'Emas Bintang', b_coaster: 'Coaster',
    g_clear: 'Bersihkan Jalur {n}/{t}', g_wash: 'Cuci Alun-alun {p}%', g_repair: 'Perbaiki Wahana {n}/{t}', g_paint: 'Cat Wahana {p}%', g_power: 'Tarik Tuas Listrik', g_testride: 'Naik Roller Coaster', g_open: 'Gunting Pita', g_tycoon: 'Kembangkan tamanmu', g_run: 'Adu Cepat {t}',
    h_clear: 'Bidik sampah yang bersinar lalu ketuk AMBIL.', h_wash: 'Tahan SEMPROT dan sapu batu yang kotor.', h_repair: 'Bidik bagian rusak lalu tahan LAS.', h_paint: 'Pilih warna, lalu tahan CAT pada wahana.', h_power: 'Jalan ke menara listrik dan ketuk LISTRIK.', h_testride: 'Ikuti panah ke gerbang coaster.', h_open: 'Jalan ke gapura masuk dan ketuk GUNTING.', h_tycoon: 'Tamu bayar untuk naik. Beli hiasan dan upgrade!',
    ftue_move: 'Geser di kiri untuk jalan', ftue_look: 'Geser di kanan untuk melihat', ftue_act: 'Ketuk AMBIL pada sampah bersinar', ftue_hold: 'Tahan SEMPROT untuk mencuci',
    t_midway: 'Jalur Bersih!', t_plaza: 'Alun-alun Kinclong!', t_rides: 'Wahana Diperbaiki!', t_paint: 'Cat Baru!', t_power: 'Listrik Menyala!', t_certified: 'Coaster Lulus Uji!', t_open: 'Pembukaan Akbar!', t_tool: 'Alat baru: {n}', t_saved: 'Taman tersimpan', t_bought: 'Dibeli: {n}', t_poor: 'Butuh ${n}', t_full: 'Batas hiasan penuh', t_task: 'Tugas selesai! +${n}', t_rush: 'Demam Emas 2x!', t_flash: 'Foto wahana!', t_firework: 'Kembang api!', t_newbest: 'Waktu terbaik baru!', t_nofree: 'Tidak muat di sini',
    tool_vac: 'Penyedot', tool_wash: 'Penyemprot', tool_weld: 'Alat Las', tool_paint: 'Semprot Cat', tool_shears: 'Gunting',
    s_cash: 'Uang', s_rating: 'Nilai', s_guests: 'Tamu',
    shop_title: 'Upgrade', up_coaster: 'Coaster Seru', up_stalls: 'Kios Jajan', up_vip: 'Gerbang VIP', up_coaster_d: 'Kereta lebih cepat, tip lebih besar', up_stalls_d: 'Kios jajan, belanja lebih banyak', up_vip_d: 'Lebih banyak tamu, tiket lebih mahal', lvl: 'Lv {n}',
    decor_title: 'Hiasan', d_umbrella: 'Payung', d_bench: 'Bangku', d_cypress: 'Cemara', d_palm: 'Palem', d_flower_arch: 'Gapura Bunga', d_lantern_lamp: 'Lampu', d_balloon_cluster: 'Balon', d_cotton_cart: 'Gerobak Gula', d_golden_fountain: 'Air Mancur', d_firework_mortar: 'Kembang Api',
    place_hint: 'Geser untuk pindah, ketuk TARUH.',
    vault_title: 'Brankas Harian', vault_ready: 'Siap dibuka!', vault_wait: 'Lagi dalam {t}', vault_streak: 'Hari {n} dari 7', vault_reward: '+${n} dan Demam Emas 2x selama 5 menit', vault_gold: 'Cat Emas Bintang terbuka!',
    tasks_title: 'Tugas Harian', task_ride: 'Naik coaster {n}x', task_fireworks: 'Luncurkan {n} kembang api', task_earn: 'Dapatkan ${n} dari tamu', task_decor: 'Pasang {n} hiasan', task_ferris: 'Naik kincir ria', task_photo: 'Jepret {n} foto', task_done: 'Selesai',
    map_title: 'Peta Taman', park1: 'Sunset Carnival', park2: 'Frostbite Carnival', park_active: 'Tamanmu', park_soon: 'Update Besar: segera hadir',
    lb_title: 'Adu Cepat Mingguan', lb_best: 'Terbaikmu: {t}', lb_none: 'Belum ada lari minggu ini', lb_rank: 'Peringkat #{n}', lb_info: 'Pulihkan taman baru secepatnya. Tamanmu tetap aman.', lb_empty: 'Jadilah yang pertama minggu ini!', sr_done: 'Waktu lari {t}',
    ph_caption: 'SUNSET CARNIVAL', ph_share_title: 'Sunset Carnival-ku', ph_share_text: 'Aku menghidupkan lagi satu karnaval! Bisa kalahkan tamanku?',
    ba_before: 'SEBELUM', ba_after: 'SESUDAH', ba_drag: 'Geser untuk membandingkan',
    ride_exit: 'Keluar', ride_hint: 'Geser untuk melihat, ketuk SORAK!', menu_title: 'Menu', guests_n: '{n} tamu',
  },
  ar: {
    title: 'Sunset Carnival', subtitle: 'Theme Park Revival',
    a_grab: 'التقط', a_spray: 'رش', a_weld: 'لحام', a_paint: 'طلاء', a_power: 'الكهرباء', a_board: 'اركب', a_cut: 'قص', a_place: 'ضع', a_cheer: 'هتاف', a_walk: 'امشِ', a_launch: 'أطلق',
    b_shop: 'المتجر', b_decor: 'زينة', b_night: 'ليل', b_day: 'نهار', b_photo: 'صورة', b_ride: 'اركب', b_vault: 'الخزنة', b_menu: 'القائمة', b_hint: 'تلميح', b_map: 'الخريطة', b_rank: 'الترتيب', b_run: 'سباق', b_sound: 'الصوت', b_mute: 'صامت', b_lang: 'اللغة', b_close: 'إغلاق', b_share: 'مشاركة', b_snap: 'التقط', b_buy: 'شراء', b_max: 'الأقصى', b_skip: 'تخطٍّ', b_exit: 'خروج', b_eye: 'عين', b_drone: 'درون', b_claim: 'استلم', b_open: 'افتح الحديقة!', b_start: 'ابدأ', b_quit: 'إنهاء', b_done: 'تم', b_rotate: 'تدوير', b_back: 'رجوع', b_tasks: 'المهام', b_ferris: 'العجلة', col_coral: 'مرجاني', col_gold: 'ذهبي', col_teal: 'فيروزي', col_pink: 'وردي', col_violet: 'بنفسجي', col_mint: 'نعناعي', col_star: 'ذهب النجوم', b_coaster: 'الأفعوانية',
    g_clear: 'نظّف الممر {n}/{t}', g_wash: 'اغسل الساحة {p}%', g_repair: 'أصلح الألعاب {n}/{t}', g_paint: 'لوّن الألعاب {p}%', g_power: 'اسحب مفتاح الكهرباء', g_testride: 'اركب الأفعوانية', g_open: 'قص الشريط', g_tycoon: 'طوّر حديقتك', g_run: 'سباق {t}',
    h_clear: 'صوّب نحو الخردة المضيئة واضغط التقط.', h_wash: 'اضغط مطولًا على رش ومرّر فوق الحجارة.', h_repair: 'صوّب نحو القطعة المكسورة واضغط لحام.', h_paint: 'اختر لونًا ثم اضغط طلاء على الألعاب.', h_power: 'امشِ إلى برج الكهرباء واضغط الكهرباء.', h_testride: 'اتبع السهم إلى بوابة الأفعوانية.', h_open: 'امشِ إلى قوس المدخل واضغط قص.', h_tycoon: 'الزوار يدفعون للركوب. اشترِ الزينة والترقيات!',
    ftue_move: 'اسحب يمينًا للمشي', ftue_look: 'اسحب يسارًا للنظر', ftue_act: 'اضغط التقط على الخردة المضيئة', ftue_hold: 'اضغط مطولًا على رش للتنظيف',
    t_midway: 'الممر نظيف!', t_plaza: 'الساحة تلمع!', t_rides: 'الألعاب تعمل!', t_paint: 'طلاء جديد!', t_power: 'الكهرباء تعمل!', t_certified: 'الأفعوانية جاهزة!', t_open: 'الافتتاح الكبير!', t_tool: 'أداة جديدة: {n}', t_saved: 'تم حفظ الحديقة', t_bought: 'تم شراء {n}', t_poor: 'تحتاج ${n}', t_full: 'وصلت حد الزينة', t_task: 'تمت المهمة! +${n}', t_rush: 'حمى ذهبية ×2!', t_flash: 'صورة اللعبة!', t_firework: 'ألعاب نارية!', t_newbest: 'أفضل وقت جديد!', t_nofree: 'لا مكان هنا',
    tool_vac: 'مكنسة', tool_wash: 'غسالة', tool_weld: 'لحّام', tool_paint: 'بخاخ', tool_shears: 'مقص',
    s_cash: 'المال', s_rating: 'التقييم', s_guests: 'الزوار',
    shop_title: 'الترقيات', up_coaster: 'إثارة الأفعوانية', up_stalls: 'أكشاك الوجبات', up_vip: 'بوابة VIP', up_coaster_d: 'قطارات أسرع وإكراميات أكبر', up_stalls_d: 'أكشاك وجبات وإنفاق أكثر', up_vip_d: 'زوار أكثر وتذاكر أغلى', lvl: 'مستوى {n}',
    decor_title: 'الزينة', d_umbrella: 'مظلة', d_bench: 'مقعد', d_cypress: 'سرو', d_palm: 'نخلة', d_flower_arch: 'قوس زهور', d_lantern_lamp: 'مصباح', d_balloon_cluster: 'بالونات', d_cotton_cart: 'عربة حلوى', d_golden_fountain: 'نافورة', d_firework_mortar: 'ألعاب نارية',
    place_hint: 'اسحب للتحريك واضغط ضع.',
    vault_title: 'الخزنة اليومية', vault_ready: 'جاهزة للفتح!', vault_wait: 'التالية بعد {t}', vault_streak: 'اليوم {n} من 7', vault_reward: '+${n} وحمى ذهبية ×2 لمدة 5 دقائق', vault_gold: 'فُتح طلاء الذهب النجمي!',
    tasks_title: 'المهام اليومية', task_ride: 'اركب الأفعوانية {n} مرات', task_fireworks: 'أطلق {n} ألعاب نارية', task_earn: 'اربح ${n} من الزوار', task_decor: 'ضع {n} زينة', task_ferris: 'اركب عجلة الملاهي', task_photo: 'التقط {n} صورة', task_done: 'تم',
    map_title: 'خريطة الحديقة', park1: 'Sunset Carnival', park2: 'Frostbite Carnival', park_active: 'حديقتك', park_soon: 'تحديث كبير: قريبًا',
    lb_title: 'سباق الأسبوع', lb_best: 'أفضل وقت: {t}', lb_none: 'لا سباق هذا الأسبوع', lb_rank: 'الترتيب #{n}', lb_info: 'أعد إحياء حديقة جديدة بأسرع ما يمكن. حديقتك تبقى آمنة.', lb_empty: 'كن الأول هذا الأسبوع!', sr_done: 'وقت السباق {t}',
    ph_caption: 'SUNSET CARNIVAL', ph_share_title: 'كرنفالي', ph_share_text: 'أعدت كرنفالًا كاملًا إلى الحياة! هل تتفوق على حديقتي؟',
    ba_before: 'قبل', ba_after: 'بعد', ba_drag: 'اسحب للمقارنة',
    ride_exit: 'خروج', ride_hint: 'اسحب للنظر واضغط هتاف!', menu_title: 'القائمة', guests_n: '{n} زائر',
  },
  es: {
    title: 'Sunset Carnival', subtitle: 'Theme Park Revival',
    a_grab: 'AGARRAR', a_spray: 'ROCIAR', a_weld: 'SOLDAR', a_paint: 'PINTAR', a_power: 'ENERGÍA', a_board: 'SUBIR', a_cut: 'CORTAR', a_place: 'PONER', a_cheer: 'GRITAR', a_walk: 'CAMINAR', a_launch: 'LANZAR',
    b_shop: 'Tienda', b_decor: 'Decorar', b_night: 'Noche', b_day: 'Día', b_photo: 'Foto', b_ride: 'Montar', b_vault: 'Cofre', b_menu: 'Menú', b_hint: 'Pista', b_map: 'Mapa', b_rank: 'Ranking', b_run: 'Carrera', b_sound: 'Sonido', b_mute: 'Silencio', b_lang: 'Idioma', b_close: 'Cerrar', b_share: 'Compartir', b_snap: 'Foto', b_buy: 'Comprar', b_max: 'Máx', b_skip: 'Saltar', b_exit: 'Salir', b_eye: 'Ojos', b_drone: 'Dron', b_claim: 'Reclamar', b_open: '¡Abrir parque!', b_start: 'Empezar', b_quit: 'Abandonar', b_done: 'Listo', b_rotate: 'Girar', b_back: 'Volver', b_tasks: 'Tareas', b_ferris: 'Noria', col_coral: 'Coral', col_gold: 'Oro', col_teal: 'Turquesa', col_pink: 'Rosa', col_violet: 'Violeta', col_mint: 'Menta', col_star: 'Oro Estelar', b_coaster: 'Montaña',
    g_clear: 'Limpia la feria {n}/{t}', g_wash: 'Lava la plaza {p}%', g_repair: 'Repara atracciones {n}/{t}', g_paint: 'Pinta atracciones {p}%', g_power: 'Baja la palanca', g_testride: 'Sube a la montaña rusa', g_open: 'Corta la cinta', g_tycoon: 'Haz crecer tu parque', g_run: 'Carrera {t}',
    h_clear: 'Apunta a la basura brillante y toca AGARRAR.', h_wash: 'Mantén ROCIAR y barre las piedras sucias.', h_repair: 'Apunta a una pieza rota y mantén SOLDAR.', h_paint: 'Elige un color y mantén PINTAR en las atracciones.', h_power: 'Camina a la torre y toca ENERGÍA.', h_testride: 'Sigue la flecha a la entrada.', h_open: 'Camina al arco de entrada y toca CORTAR.', h_tycoon: 'Los visitantes pagan. ¡Compra adornos y mejoras!',
    ftue_move: 'Arrastra a la izquierda para caminar', ftue_look: 'Arrastra a la derecha para mirar', ftue_act: 'Toca AGARRAR sobre la basura', ftue_hold: 'Mantén ROCIAR para limpiar',
    t_midway: '¡Feria limpia!', t_plaza: '¡Plaza reluciente!', t_rides: '¡Atracciones reparadas!', t_paint: '¡Pintura nueva!', t_power: '¡Energía encendida!', t_certified: '¡Montaña rusa aprobada!', t_open: '¡Gran apertura!', t_tool: 'Nueva herramienta: {n}', t_saved: 'Parque guardado', t_bought: 'Compraste {n}', t_poor: 'Necesitas ${n}', t_full: 'Límite de adornos', t_task: '¡Tarea lista! +${n}', t_rush: '¡Fiebre dorada x2!', t_flash: '¡Foto en la atracción!', t_firework: '¡Fuegos artificiales!', t_newbest: '¡Nuevo récord!', t_nofree: 'No cabe aquí',
    tool_vac: 'Aspiradora', tool_wash: 'Hidrolavadora', tool_weld: 'Soldador', tool_paint: 'Pistola', tool_shears: 'Tijeras',
    s_cash: 'Dinero', s_rating: 'Nota', s_guests: 'Visitas',
    shop_title: 'Mejoras', up_coaster: 'Montaña Rusa', up_stalls: 'Puestos', up_vip: 'Puerta VIP', up_coaster_d: 'Trenes más rápidos, más propinas', up_stalls_d: 'Puestos de comida, más gasto', up_vip_d: 'Más visitas, entradas más caras', lvl: 'Nv {n}',
    decor_title: 'Adornos', d_umbrella: 'Sombrilla', d_bench: 'Banco', d_cypress: 'Ciprés', d_palm: 'Palmera', d_flower_arch: 'Arco floral', d_lantern_lamp: 'Farol', d_balloon_cluster: 'Globos', d_cotton_cart: 'Carrito', d_golden_fountain: 'Fuente', d_firework_mortar: 'Fuegos',
    place_hint: 'Arrastra para mover, toca PONER.',
    vault_title: 'Cofre diario', vault_ready: '¡Listo para abrir!', vault_wait: 'Próximo en {t}', vault_streak: 'Día {n} de 7', vault_reward: '+${n} y Fiebre dorada x2 por 5 min', vault_gold: '¡Pintura Oro Estelar desbloqueada!',
    tasks_title: 'Tareas diarias', task_ride: 'Sube a la montaña rusa {n} veces', task_fireworks: 'Lanza {n} fuegos', task_earn: 'Gana ${n} con visitas', task_decor: 'Pon {n} adornos', task_ferris: 'Sube a la noria', task_photo: 'Toma {n} foto', task_done: 'Listo',
    map_title: 'Mapa del parque', park1: 'Sunset Carnival', park2: 'Frostbite Carnival', park_active: 'Tu parque', park_soon: 'Gran actualización: pronto',
    lb_title: 'Carrera semanal', lb_best: 'Tu mejor: {t}', lb_none: 'Sin carrera esta semana', lb_rank: 'Puesto #{n}', lb_info: 'Restaura un parque nuevo lo más rápido posible. Tu parque está a salvo.', lb_empty: '¡Sé el primero esta semana!', sr_done: 'Tiempo {t}',
    ph_caption: 'SUNSET CARNIVAL', ph_share_title: 'Mi Sunset Carnival', ph_share_text: '¡Devolví la vida a una feria entera! ¿Superas mi parque?',
    ba_before: 'ANTES', ba_after: 'DESPUÉS', ba_drag: 'Arrastra para comparar',
    ride_exit: 'Salir', ride_hint: 'Desliza para mirar, ¡toca GRITAR!', menu_title: 'Menú', guests_n: '{n} visitas',
  },
  fr: {
    title: 'Sunset Carnival', subtitle: 'Theme Park Revival',
    a_grab: 'ATTRAPER', a_spray: 'ARROSER', a_weld: 'SOUDER', a_paint: 'PEINDRE', a_power: 'COURANT', a_board: 'MONTER', a_cut: 'COUPER', a_place: 'POSER', a_cheer: 'HOURRA', a_walk: 'MARCHER', a_launch: 'LANCER',
    b_shop: 'Boutique', b_decor: 'Déco', b_night: 'Nuit', b_day: 'Jour', b_photo: 'Photo', b_ride: 'Manège', b_vault: 'Coffre', b_menu: 'Menu', b_hint: 'Aide', b_map: 'Carte', b_rank: 'Classement', b_run: 'Course', b_sound: 'Son', b_mute: 'Muet', b_lang: 'Langue', b_close: 'Fermer', b_share: 'Partager', b_snap: 'Clic', b_buy: 'Acheter', b_max: 'Max', b_skip: 'Passer', b_exit: 'Sortir', b_eye: 'Yeux', b_drone: 'Drone', b_claim: 'Prendre', b_open: 'Ouvrir le parc !', b_start: 'Partir', b_quit: 'Abandon', b_done: 'Fini', b_rotate: 'Tourner', b_back: 'Retour', b_tasks: 'Tâches', b_ferris: 'Grande roue', col_coral: 'Corail', col_gold: 'Or', col_teal: 'Turquoise', col_pink: 'Rose', col_violet: 'Violet', col_mint: 'Menthe', col_star: 'Or Étoilé', b_coaster: 'Grand 8',
    g_clear: 'Nettoie l’allée {n}/{t}', g_wash: 'Lave la place {p}%', g_repair: 'Répare les manèges {n}/{t}', g_paint: 'Peins les manèges {p}%', g_power: 'Tire le levier', g_testride: 'Monte dans les montagnes russes', g_open: 'Coupe le ruban', g_tycoon: 'Fais grandir ton parc', g_run: 'Course {t}',
    h_clear: 'Vise les déchets brillants et touche ATTRAPER.', h_wash: 'Maintiens ARROSER et balaie les pierres sales.', h_repair: 'Vise une pièce cassée et maintiens SOUDER.', h_paint: 'Choisis une couleur, puis maintiens PEINDRE.', h_power: 'Va à la tour électrique et touche COURANT.', h_testride: 'Suis la flèche jusqu’à la gare.', h_open: 'Va à l’arche d’entrée et touche COUPER.', h_tycoon: 'Les visiteurs paient. Achète déco et améliorations !',
    ftue_move: 'Glisse à gauche pour marcher', ftue_look: 'Glisse à droite pour regarder', ftue_act: 'Touche ATTRAPER sur les déchets', ftue_hold: 'Maintiens ARROSER pour laver',
    t_midway: 'Allée propre !', t_plaza: 'Place étincelante !', t_rides: 'Manèges réparés !', t_paint: 'Peinture neuve !', t_power: 'Courant rétabli !', t_certified: 'Montagnes russes validées !', t_open: 'Grande ouverture !', t_tool: 'Nouvel outil : {n}', t_saved: 'Parc sauvegardé', t_bought: 'Acheté : {n}', t_poor: 'Il faut ${n}', t_full: 'Limite de déco atteinte', t_task: 'Tâche finie ! +${n}', t_rush: 'Ruée dorée x2 !', t_flash: 'Photo du manège !', t_firework: 'Feux d’artifice !', t_newbest: 'Nouveau record !', t_nofree: 'Pas de place ici',
    tool_vac: 'Aspirateur', tool_wash: 'Nettoyeur', tool_weld: 'Soudeur', tool_paint: 'Pistolet', tool_shears: 'Ciseaux',
    s_cash: 'Argent', s_rating: 'Note', s_guests: 'Visiteurs',
    shop_title: 'Améliorations', up_coaster: 'Frissons', up_stalls: 'Stands', up_vip: 'Porte VIP', up_coaster_d: 'Trains plus rapides, plus de pourboires', up_stalls_d: 'Stands gourmands, plus de dépenses', up_vip_d: 'Plus de visiteurs, billets plus chers', lvl: 'Nv {n}',
    decor_title: 'Décorations', d_umbrella: 'Parasol', d_bench: 'Banc', d_cypress: 'Cyprès', d_palm: 'Palmier', d_flower_arch: 'Arche fleurie', d_lantern_lamp: 'Lampadaire', d_balloon_cluster: 'Ballons', d_cotton_cart: 'Chariot', d_golden_fountain: 'Fontaine', d_firework_mortar: 'Feux',
    place_hint: 'Glisse pour bouger, touche POSER.',
    vault_title: 'Coffre du jour', vault_ready: 'Prêt à ouvrir !', vault_wait: 'Prochain dans {t}', vault_streak: 'Jour {n} sur 7', vault_reward: '+${n} et Ruée dorée x2 pendant 5 min', vault_gold: 'Peinture Or Étoilé débloquée !',
    tasks_title: 'Tâches du jour', task_ride: 'Fais {n} tours de montagnes russes', task_fireworks: 'Lance {n} feux', task_earn: 'Gagne ${n} grâce aux visiteurs', task_decor: 'Pose {n} décorations', task_ferris: 'Monte dans la grande roue', task_photo: 'Prends {n} photo', task_done: 'Fini',
    map_title: 'Carte du parc', park1: 'Sunset Carnival', park2: 'Frostbite Carnival', park_active: 'Ton parc', park_soon: 'Grande mise à jour : bientôt',
    lb_title: 'Course de la semaine', lb_best: 'Ton record : {t}', lb_none: 'Pas de course cette semaine', lb_rank: 'Rang #{n}', lb_info: 'Restaure un parc neuf au plus vite. Ton parc reste intact.', lb_empty: 'Sois le premier cette semaine !', sr_done: 'Temps {t}',
    ph_caption: 'SUNSET CARNIVAL', ph_share_title: 'Mon Sunset Carnival', ph_share_text: 'J’ai ramené toute une fête foraine à la vie ! Tu bats mon parc ?',
    ba_before: 'AVANT', ba_after: 'APRÈS', ba_drag: 'Glisse pour comparer',
    ride_exit: 'Sortir', ride_hint: 'Glisse pour regarder, touche HOURRA !', menu_title: 'Menu', guests_n: '{n} visiteurs',
  },
  vi: {
    title: 'Sunset Carnival', subtitle: 'Theme Park Revival',
    a_grab: 'NHẶT', a_spray: 'XỊT', a_weld: 'HÀN', a_paint: 'SƠN', a_power: 'BẬT ĐIỆN', a_board: 'LÊN TÀU', a_cut: 'CẮT', a_place: 'ĐẶT', a_cheer: 'HÒ REO', a_walk: 'ĐI', a_launch: 'BẮN',
    b_shop: 'Cửa hàng', b_decor: 'Trang trí', b_night: 'Đêm', b_day: 'Ngày', b_photo: 'Ảnh', b_ride: 'Chơi', b_vault: 'Rương', b_menu: 'Menu', b_hint: 'Gợi ý', b_map: 'Bản đồ', b_rank: 'Xếp hạng', b_run: 'Đua giờ', b_sound: 'Âm thanh', b_mute: 'Tắt tiếng', b_lang: 'Ngôn ngữ', b_close: 'Đóng', b_share: 'Chia sẻ', b_snap: 'Chụp', b_buy: 'Mua', b_max: 'Tối đa', b_skip: 'Bỏ qua', b_exit: 'Thoát', b_eye: 'Mắt', b_drone: 'Flycam', b_claim: 'Nhận', b_open: 'Mở cửa!', b_start: 'Bắt đầu', b_quit: 'Bỏ cuộc', b_done: 'Xong', b_rotate: 'Xoay', b_back: 'Quay lại', b_tasks: 'Nhiệm vụ', b_ferris: 'Đu quay', col_coral: 'San hô', col_gold: 'Vàng', col_teal: 'Xanh ngọc', col_pink: 'Hồng', col_violet: 'Tím', col_mint: 'Bạc hà', col_star: 'Vàng sao', b_coaster: 'Tàu lượn',
    g_clear: 'Dọn lối đi {n}/{t}', g_wash: 'Rửa quảng trường {p}%', g_repair: 'Sửa trò chơi {n}/{t}', g_paint: 'Sơn trò chơi {p}%', g_power: 'Kéo cần điện', g_testride: 'Lên tàu lượn', g_open: 'Cắt băng khánh thành', g_tycoon: 'Phát triển công viên', g_run: 'Đua giờ {t}',
    h_clear: 'Nhắm vào rác phát sáng và chạm NHẶT.', h_wash: 'Giữ XỊT và quét qua nền đá bẩn.', h_repair: 'Nhắm vào phần hỏng và giữ HÀN.', h_paint: 'Chọn màu, rồi giữ SƠN lên trò chơi.', h_power: 'Đi tới tháp điện và chạm BẬT ĐIỆN.', h_testride: 'Theo mũi tên tới cổng tàu lượn.', h_open: 'Đi tới cổng vào và chạm CẮT.', h_tycoon: 'Khách trả tiền để chơi. Mua đồ trang trí và nâng cấp!',
    ftue_move: 'Kéo bên trái để đi', ftue_look: 'Kéo bên phải để nhìn', ftue_act: 'Chạm NHẶT vào rác phát sáng', ftue_hold: 'Giữ XỊT để rửa',
    t_midway: 'Lối đi sạch!', t_plaza: 'Quảng trường sáng bóng!', t_rides: 'Đã sửa trò chơi!', t_paint: 'Sơn mới!', t_power: 'Có điện rồi!', t_certified: 'Tàu lượn đạt chuẩn!', t_open: 'Khai trương!', t_tool: 'Dụng cụ mới: {n}', t_saved: 'Đã lưu công viên', t_bought: 'Đã mua {n}', t_poor: 'Cần ${n}', t_full: 'Đã đủ đồ trang trí', t_task: 'Xong nhiệm vụ! +${n}', t_rush: 'Cơn sốt vàng x2!', t_flash: 'Ảnh trên tàu!', t_firework: 'Pháo hoa!', t_newbest: 'Kỷ lục mới!', t_nofree: 'Không đủ chỗ',
    tool_vac: 'Máy hút', tool_wash: 'Máy xịt', tool_weld: 'Máy hàn', tool_paint: 'Bình sơn', tool_shears: 'Kéo',
    s_cash: 'Tiền', s_rating: 'Sao', s_guests: 'Khách',
    shop_title: 'Nâng cấp', up_coaster: 'Tàu lượn', up_stalls: 'Quầy ăn', up_vip: 'Cổng VIP', up_coaster_d: 'Tàu nhanh hơn, tiền bo nhiều hơn', up_stalls_d: 'Quầy ăn vặt, khách chi nhiều hơn', up_vip_d: 'Nhiều khách hơn, vé đắt hơn', lvl: 'Cấp {n}',
    decor_title: 'Trang trí', d_umbrella: 'Ô dù', d_bench: 'Ghế', d_cypress: 'Cây bách', d_palm: 'Cây cọ', d_flower_arch: 'Cổng hoa', d_lantern_lamp: 'Đèn', d_balloon_cluster: 'Bóng bay', d_cotton_cart: 'Xe kẹo', d_golden_fountain: 'Đài phun', d_firework_mortar: 'Pháo hoa',
    place_hint: 'Kéo để di chuyển, chạm ĐẶT.',
    vault_title: 'Rương mỗi ngày', vault_ready: 'Sẵn sàng mở!', vault_wait: 'Lần tới sau {t}', vault_streak: 'Ngày {n}/7', vault_reward: '+${n} và Cơn sốt vàng x2 trong 5 phút', vault_gold: 'Đã mở sơn Vàng Sao!',
    tasks_title: 'Nhiệm vụ ngày', task_ride: 'Đi tàu lượn {n} lần', task_fireworks: 'Bắn {n} pháo hoa', task_earn: 'Kiếm ${n} từ khách', task_decor: 'Đặt {n} đồ trang trí', task_ferris: 'Đi đu quay', task_photo: 'Chụp {n} ảnh', task_done: 'Xong',
    map_title: 'Bản đồ', park1: 'Sunset Carnival', park2: 'Frostbite Carnival', park_active: 'Công viên của bạn', park_soon: 'Bản cập nhật lớn: sắp ra',
    lb_title: 'Đua giờ tuần', lb_best: 'Tốt nhất: {t}', lb_none: 'Chưa chạy tuần này', lb_rank: 'Hạng #{n}', lb_info: 'Hồi sinh công viên mới nhanh nhất có thể. Công viên của bạn vẫn an toàn.', lb_empty: 'Hãy là người đầu tiên tuần này!', sr_done: 'Thời gian {t}',
    ph_caption: 'SUNSET CARNIVAL', ph_share_title: 'Sunset Carnival của tôi', ph_share_text: 'Tôi đã hồi sinh cả một hội chợ! Bạn vượt được không?',
    ba_before: 'TRƯỚC', ba_after: 'SAU', ba_drag: 'Kéo để so sánh',
    ride_exit: 'Thoát', ride_hint: 'Vuốt để nhìn, chạm HÒ REO!', menu_title: 'Menu', guests_n: '{n} khách',
  },
  hi: {
    title: 'Sunset Carnival', subtitle: 'Theme Park Revival',
    a_grab: 'उठाओ', a_spray: 'स्प्रे', a_weld: 'वेल्ड', a_paint: 'रंगो', a_power: 'बिजली', a_board: 'बैठो', a_cut: 'काटो', a_place: 'रखो', a_cheer: 'हुर्रे', a_walk: 'चलो', a_launch: 'छोड़ो',
    b_shop: 'दुकान', b_decor: 'सजावट', b_night: 'रात', b_day: 'दिन', b_photo: 'फ़ोटो', b_ride: 'सवारी', b_vault: 'तिजोरी', b_menu: 'मेनू', b_hint: 'संकेत', b_map: 'नक्शा', b_rank: 'रैंक', b_run: 'रेस', b_sound: 'आवाज़', b_mute: 'म्यूट', b_lang: 'भाषा', b_close: 'बंद', b_share: 'शेयर', b_snap: 'खींचो', b_buy: 'खरीदो', b_max: 'अधिकतम', b_skip: 'छोड़ें', b_exit: 'बाहर', b_eye: 'आँख', b_drone: 'ड्रोन', b_claim: 'लो', b_open: 'पार्क खोलो!', b_start: 'शुरू', b_quit: 'रोको', b_done: 'हो गया', b_rotate: 'घुमाओ', b_back: 'वापस', b_tasks: 'काम', b_ferris: 'झूला', col_coral: 'मूंगा', col_gold: 'सुनहरा', col_teal: 'फ़िरोज़ी', col_pink: 'गुलाबी', col_violet: 'बैंगनी', col_mint: 'पुदीना', col_star: 'तारा सोना', b_coaster: 'कोस्टर',
    g_clear: 'रास्ता साफ़ करो {n}/{t}', g_wash: 'चौक धोओ {p}%', g_repair: 'झूले ठीक करो {n}/{t}', g_paint: 'झूले रंगो {p}%', g_power: 'बिजली का लीवर खींचो', g_testride: 'रोलर कोस्टर पर बैठो', g_open: 'फ़ीता काटो', g_tycoon: 'अपना पार्क बढ़ाओ', g_run: 'रेस {t}',
    h_clear: 'चमकते कबाड़ पर निशाना लगाकर उठाओ दबाओ।', h_wash: 'स्प्रे दबाए रखो और गंदे पत्थरों पर घुमाओ।', h_repair: 'टूटे हिस्से पर निशाना लगाकर वेल्ड दबाए रखो।', h_paint: 'रंग चुनो, फिर झूलों पर रंगो दबाए रखो।', h_power: 'बिजली टावर तक जाओ और बिजली दबाओ।', h_testride: 'तीर के पीछे कोस्टर गेट तक जाओ।', h_open: 'मुख्य द्वार तक जाओ और काटो दबाओ।', h_tycoon: 'मेहमान सवारी के पैसे देते हैं। सजावट और अपग्रेड खरीदो!',
    ftue_move: 'चलने के लिए बाएँ खींचो', ftue_look: 'देखने के लिए दाएँ खींचो', ftue_act: 'चमकते कबाड़ पर उठाओ दबाओ', ftue_hold: 'धोने के लिए स्प्रे दबाए रखो',
    t_midway: 'रास्ता साफ़!', t_plaza: 'चौक चमक उठा!', t_rides: 'झूले ठीक!', t_paint: 'नया रंग!', t_power: 'बिजली चालू!', t_certified: 'कोस्टर पास!', t_open: 'भव्य उद्घाटन!', t_tool: 'नया औज़ार: {n}', t_saved: 'पार्क सेव हुआ', t_bought: 'खरीदा: {n}', t_poor: '${n} चाहिए', t_full: 'सजावट की सीमा पूरी', t_task: 'काम पूरा! +${n}', t_rush: '2x सुनहरी भीड़!', t_flash: 'सवारी की फ़ोटो!', t_firework: 'आतिशबाज़ी!', t_newbest: 'नया बेस्ट टाइम!', t_nofree: 'यहाँ जगह नहीं',
    tool_vac: 'वैक्यूम', tool_wash: 'वॉशर', tool_weld: 'वेल्डर', tool_paint: 'स्प्रेयर', tool_shears: 'कैंची',
    s_cash: 'पैसे', s_rating: 'रेटिंग', s_guests: 'मेहमान',
    shop_title: 'अपग्रेड', up_coaster: 'कोस्टर रोमांच', up_stalls: 'नाश्ता स्टॉल', up_vip: 'VIP गेट', up_coaster_d: 'तेज़ ट्रेन, ज़्यादा टिप', up_stalls_d: 'नाश्ते के स्टॉल, ज़्यादा खर्च', up_vip_d: 'ज़्यादा मेहमान, महँगे टिकट', lvl: 'लेवल {n}',
    decor_title: 'सजावट', d_umbrella: 'छाता', d_bench: 'बेंच', d_cypress: 'सरू', d_palm: 'ताड़', d_flower_arch: 'फूलों का द्वार', d_lantern_lamp: 'लैंप', d_balloon_cluster: 'गुब्बारे', d_cotton_cart: 'कैंडी गाड़ी', d_golden_fountain: 'फ़व्वारा', d_firework_mortar: 'आतिशबाज़ी',
    place_hint: 'खींचकर हिलाओ, रखो दबाओ।',
    vault_title: 'रोज़ की तिजोरी', vault_ready: 'खोलने को तैयार!', vault_wait: 'अगली {t} में', vault_streak: 'दिन {n} / 7', vault_reward: '+${n} और 5 मिनट 2x सुनहरी भीड़', vault_gold: 'स्टारलाइट गोल्ड रंग खुला!',
    tasks_title: 'आज के काम', task_ride: 'कोस्टर पर {n} बार बैठो', task_fireworks: '{n} आतिशबाज़ी छोड़ो', task_earn: 'मेहमानों से ${n} कमाओ', task_decor: '{n} सजावट रखो', task_ferris: 'बड़े झूले की सवारी करो', task_photo: '{n} फ़ोटो खींचो', task_done: 'पूरा',
    map_title: 'पार्क नक्शा', park1: 'Sunset Carnival', park2: 'Frostbite Carnival', park_active: 'तुम्हारा पार्क', park_soon: 'बड़ा अपडेट: जल्द आ रहा',
    lb_title: 'साप्ताहिक रेस', lb_best: 'तुम्हारा बेस्ट: {t}', lb_none: 'इस हफ़्ते कोई रेस नहीं', lb_rank: 'रैंक #{n}', lb_info: 'नया पार्क जितनी जल्दी हो सके ठीक करो। तुम्हारा पार्क सुरक्षित रहेगा।', lb_empty: 'इस हफ़्ते पहले बनो!', sr_done: 'रेस टाइम {t}',
    ph_caption: 'SUNSET CARNIVAL', ph_share_title: 'मेरा Sunset Carnival', ph_share_text: 'मैंने पूरा मेला फिर से ज़िंदा कर दिया! क्या तुम मेरा पार्क हरा सकते हो?',
    ba_before: 'पहले', ba_after: 'बाद में', ba_drag: 'तुलना के लिए खींचो',
    ride_exit: 'बाहर', ride_hint: 'देखने के लिए स्वाइप करो, हुर्रे दबाओ!', menu_title: 'मेनू', guests_n: '{n} मेहमान',
  },
  bn: {
    title: 'Sunset Carnival', subtitle: 'Theme Park Revival',
    a_grab: 'তোলো', a_spray: 'স্প্রে', a_weld: 'ঝালাই', a_paint: 'রং করো', a_power: 'বিদ্যুৎ', a_board: 'ওঠো', a_cut: 'কাটো', a_place: 'রাখো', a_cheer: 'হুররে', a_walk: 'হাঁটো', a_launch: 'ছাড়ো',
    b_shop: 'দোকান', b_decor: 'সাজ', b_night: 'রাত', b_day: 'দিন', b_photo: 'ছবি', b_ride: 'রাইড', b_vault: 'সিন্দুক', b_menu: 'মেনু', b_hint: 'ইঙ্গিত', b_map: 'মানচিত্র', b_rank: 'র‍্যাংক', b_run: 'দৌড়', b_sound: 'শব্দ', b_mute: 'নীরব', b_lang: 'ভাষা', b_close: 'বন্ধ', b_share: 'শেয়ার', b_snap: 'তোলো', b_buy: 'কেনো', b_max: 'সর্বোচ্চ', b_skip: 'বাদ দাও', b_exit: 'বের হও', b_eye: 'চোখ', b_drone: 'ড্রোন', b_claim: 'নাও', b_open: 'পার্ক খোলো!', b_start: 'শুরু', b_quit: 'থামো', b_done: 'হয়েছে', b_rotate: 'ঘোরাও', b_back: 'ফিরে যাও', b_tasks: 'কাজ', b_ferris: 'নাগরদোলা', col_coral: 'প্রবাল', col_gold: 'সোনালি', col_teal: 'ফিরোজা', col_pink: 'গোলাপি', col_violet: 'বেগুনি', col_mint: 'পুদিনা', col_star: 'তারা সোনা', b_coaster: 'কোস্টার',
    g_clear: 'পথ পরিষ্কার {n}/{t}', g_wash: 'চত্বর ধোও {p}%', g_repair: 'রাইড সারাও {n}/{t}', g_paint: 'রাইড রং করো {p}%', g_power: 'বিদ্যুতের লিভার টানো', g_testride: 'রোলার কোস্টারে ওঠো', g_open: 'ফিতা কাটো', g_tycoon: 'তোমার পার্ক বাড়াও', g_run: 'দৌড় {t}',
    h_clear: 'জ্বলজ্বলে জঞ্জালে তাক করে তোলো চাপো।', h_wash: 'স্প্রে চেপে ধরে নোংরা পাথরে বোলাও।', h_repair: 'ভাঙা অংশে তাক করে ঝালাই চেপে ধরো।', h_paint: 'রং বেছে নাও, তারপর রাইডে রং করো চেপে ধরো।', h_power: 'বিদ্যুৎ টাওয়ারে গিয়ে বিদ্যুৎ চাপো।', h_testride: 'তীর ধরে কোস্টার গেটে যাও।', h_open: 'প্রবেশ তোরণে গিয়ে কাটো চাপো।', h_tycoon: 'অতিথিরা টাকা দিয়ে চড়ে। সাজ আর আপগ্রেড কেনো!',
    ftue_move: 'হাঁটতে বাঁদিকে টানো', ftue_look: 'দেখতে ডানদিকে টানো', ftue_act: 'জ্বলজ্বলে জঞ্জালে তোলো চাপো', ftue_hold: 'ধুতে স্প্রে চেপে ধরো',
    t_midway: 'পথ পরিষ্কার!', t_plaza: 'চত্বর ঝকঝকে!', t_rides: 'রাইড সারানো হলো!', t_paint: 'নতুন রং!', t_power: 'বিদ্যুৎ চালু!', t_certified: 'কোস্টার পাস!', t_open: 'জমকালো উদ্বোধন!', t_tool: 'নতুন যন্ত্র: {n}', t_saved: 'পার্ক সেভ হলো', t_bought: 'কেনা হলো: {n}', t_poor: '${n} দরকার', t_full: 'সাজের সীমা পূর্ণ', t_task: 'কাজ শেষ! +${n}', t_rush: '2x সোনালি ভিড়!', t_flash: 'রাইডের ছবি!', t_firework: 'আতশবাজি!', t_newbest: 'নতুন সেরা সময়!', t_nofree: 'এখানে জায়গা নেই',
    tool_vac: 'ভ্যাকুয়াম', tool_wash: 'ওয়াশার', tool_weld: 'ঝালাই যন্ত্র', tool_paint: 'স্প্রেয়ার', tool_shears: 'কাঁচি',
    s_cash: 'টাকা', s_rating: 'রেটিং', s_guests: 'অতিথি',
    shop_title: 'আপগ্রেড', up_coaster: 'কোস্টার রোমাঞ্চ', up_stalls: 'খাবার স্টল', up_vip: 'VIP গেট', up_coaster_d: 'দ্রুত ট্রেন, বেশি বকশিশ', up_stalls_d: 'খাবারের স্টল, বেশি খরচ', up_vip_d: 'বেশি অতিথি, দামি টিকিট', lvl: 'লেভেল {n}',
    decor_title: 'সাজসজ্জা', d_umbrella: 'ছাতা', d_bench: 'বেঞ্চ', d_cypress: 'সাইপ্রেস', d_palm: 'তালগাছ', d_flower_arch: 'ফুলের তোরণ', d_lantern_lamp: 'বাতি', d_balloon_cluster: 'বেলুন', d_cotton_cart: 'ক্যান্ডি গাড়ি', d_golden_fountain: 'ফোয়ারা', d_firework_mortar: 'আতশবাজি',
    place_hint: 'টেনে সরাও, রাখো চাপো।',
    vault_title: 'রোজের সিন্দুক', vault_ready: 'খোলার জন্য তৈরি!', vault_wait: 'পরেরটি {t} পরে', vault_streak: 'দিন {n} / 7', vault_reward: '+${n} আর 5 মিনিট 2x সোনালি ভিড়', vault_gold: 'স্টারলাইট গোল্ড রং খুলেছে!',
    tasks_title: 'আজকের কাজ', task_ride: 'কোস্টারে {n} বার চড়ো', task_fireworks: '{n}টি আতশবাজি ছাড়ো', task_earn: 'অতিথিদের থেকে ${n} আয় করো', task_decor: '{n}টি সাজ রাখো', task_ferris: 'নাগরদোলায় চড়ো', task_photo: '{n}টি ছবি তোলো', task_done: 'শেষ',
    map_title: 'পার্কের মানচিত্র', park1: 'Sunset Carnival', park2: 'Frostbite Carnival', park_active: 'তোমার পার্ক', park_soon: 'বড় আপডেট: শীঘ্রই আসছে',
    lb_title: 'সাপ্তাহিক দৌড়', lb_best: 'তোমার সেরা: {t}', lb_none: 'এই সপ্তাহে কোনো দৌড় নেই', lb_rank: 'র‍্যাংক #{n}', lb_info: 'নতুন পার্ক যত দ্রুত পারো সারাও। তোমার পার্ক নিরাপদ থাকবে।', lb_empty: 'এই সপ্তাহে প্রথম হও!', sr_done: 'দৌড়ের সময় {t}',
    ph_caption: 'SUNSET CARNIVAL', ph_share_title: 'আমার Sunset Carnival', ph_share_text: 'আমি একটা পুরো মেলা আবার জাগিয়ে তুলেছি! আমার পার্ককে হারাতে পারবে?',
    ba_before: 'আগে', ba_after: 'পরে', ba_drag: 'তুলনা করতে টানো',
    ride_exit: 'বের হও', ride_hint: 'দেখতে সোয়াইপ করো, হুররে চাপো!', menu_title: 'মেনু', guests_n: '{n} অতিথি',
  },
};
/* eslint-enable max-len */

let cur = 'en';

/** Picks the first supported language from a navigator.language-like string list. */
export function detectLang(list) {
  for (const l of list || []) {
    const k = String(l || '').toLowerCase().split(/[-_]/)[0];
    if (k === 'in') return 'id'; // legacy Indonesian code
    if (LANGS.includes(k)) return k;
  }
  return 'en';
}
export function setLang(l) { cur = LANGS.includes(l) ? l : 'en'; return cur; }
export function getLang() { return cur; }
export const isRTL = (l = cur) => l === 'ar';

/** Localised string with {slot} params; falls back to English, then the key itself. */
export function t(key, params) {
  let s = (STR[cur] && STR[cur][key]) ?? STR.en[key] ?? key;
  if (params) for (const k in params) s = s.split('{' + k + '}').join(String(params[k]));
  return s;
}
