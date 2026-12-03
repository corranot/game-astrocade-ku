// PROTOTYPE - NOT FOR PRODUCTION
// Every player-facing string in 7 languages (en, ar RTL, es, vi, hi, bn, id). T(key, vars) fills {name} slots.

import { LANGS } from './dsf-config.js';

const EN = {
  title: 'Dish Stack Frenzy', coins: 'Coins', trips: 'Trips', tripsLeft: 'Trips left', kitchen: 'Kitchen {n}', fever: 'Fever', feverReady: 'FEVER!',
  feverActive: 'Fever {s}s', shelfIt: 'SHELF IT!', drop: 'Drop', upperTray: 'Upper Tray', kitchens: 'Kitchens', upgrades: 'Upgrades',
  sets: 'Sets', rank: 'Rank', vault: 'Vault', sound: 'Sound', muted: 'Muted', close: 'Close', skip: 'Skip', share: 'Share',
  buy: 'Buy', equip: 'Use', equipped: 'In use', locked: 'Locked', max: 'Max', open: 'Open', active: 'Here', go: 'Go', lv: 'Lv.{n}',
  shiftClear: 'Load {n} clear!', shiftClearSub: '+{c} coins', shiftWrap: 'Rack {p}% cleared!', wrapSub: '+{c} coins earned',
  nextLoad: 'Next Load', bonusTrip: '+1 Bonus Trip!', freeTrip: 'Free trip!', wobbleWarn: 'Wobbly!', safe: 'Steady', softSpill: 'Oops! Spill!',
  stack: 'Stack!', niceStack: 'Nice Stack!', greatStack: 'Great Stack!', megaStack: 'Mega Stack!', legendStack: 'Legend Stack!',
  plate: 'Plates', bowl: 'Bowls', mug: 'Mugs', platter: 'Platters', crystal: 'Crystal', espresso: 'Espresso', gold: 'Gold Plate',
  need: 'Shelf the {t} first!', tapDish: 'Tap a dish first', full: 'Stack full! Shelf it!', pcs: '{n} pcs',
  k1: 'Sunny Studio', k2: 'Family Farmhouse', k3: 'Glass Bistro', k4: 'Penthouse Chef',
  k1t: 'Plates, bowls, mugs', k2t: 'Upper tray + platters', k3t: 'Crystal + espresso', k4t: 'Gold plates + rush',
  up_steady: 'Steady Hands', up_steady_d: '+1 safe stack', up_trips: 'Extra Trips', up_trips_d: 'More trips per load',
  up_fever: 'Sparkle Charger', up_fever_d: 'Faster, longer Fever', up_polish: 'Porcelain Polish', up_polish_d: '+18% coins',
  up_magnet: 'Magnet Shelf', up_magnet_d: 'Pulls an extra dish',
  set_classic: 'Classic Cream', set_cobalt: 'Cobalt Blue', set_mint: 'Mint Speckle', set_terracotta: 'Terracotta Sun',
  set_terrazzo: 'Terrazzo Pop', set_sakura: 'Sakura Blush', set_checker: 'Checkered Bistro', set_jade: 'Jade Ceramic',
  set_copper: 'Copper Artisan', set_midnight: 'Midnight Starlight', set_prism: 'Crystal Prism', set_royal: 'Royal Gold Leaf',
  perk_score: '+{n}% Score', perk_coins: '+{n}% Coins', perk_fever: '+{n}% Fever', perk_steady: '+{n}% Steady', perk_all: '+{n}% All', perk_none: 'Starter set',
  ftue1: 'Tap matching plates to stack!', ftue2: 'Swipe up or tap the {t} shelf!', ftue3: 'Stack 5+ dishes for a MEGA bonus & Bonus Trip!',
  b_mega: 'Shelf {n} Mega Stacks (5+)', b_loads: 'Clear {n} loads', b_fever: 'Start Sparkle Fever {n}x', b_points: 'Bank {n} points',
  b_dishes: 'Shelf {n} dishes', dailyTitle: 'Daily Bounties', weeklyTitle: 'Weekly Combo Rank', yourRank: 'Your rank',
  weekScore: 'This week', noRank: 'Shelf stacks to get ranked!', best: 'Best stack', you: 'You',
  vaultTitle: 'Daily Rinse Vault', vaultLocked: 'Clear 2 loads to open', vaultWait: 'Ready tomorrow!', vaultReady: 'Vault ready!',
  vaultClaim: 'Claim', vaultPreview: 'Next: +{c} coins & 5-min 2x Rinse!', vaultGot: '+{c} coins! 2x Golden Rinse!', streak: 'Day {n} streak',
  frenzy: '2x Rinse {t}',
  gStack: 'Tap matching dishes to stack', gShelf: 'Swipe up or tap the {t} shelf', gFever: 'Tap FEVER! for free trips',
  scrollMore: 'Scroll for more', gKitchen: '{k}: {c}/{n} coins', gUpgrade: 'Tap Upgrades to spend coins', gFree: 'Stack high, shelf fast!', gTray: 'Tap Upper Tray for more dishes',
  gWrap: 'Tap Next Load', gFeverOn: 'Fever! Free trips, no wobble!',
  shareTitle: 'Dish Stack Frenzy: Cozy Kitchen', shareText: 'I stacked a {n}-dish tower & hit {s} pts in Dish Stack Frenzy! Can you beat my weekly rank?',
  kitchenUnlocked: '{k} open!', upgraded: '{u} Lv.{n}!', setOn: '{s} on!', needCoins: 'Need {n} coins', bountyDone: 'Bounty done! +{c}',
  rushWave: 'Rush wave! +{n} trips', masterRush: 'Master Rush load!', goldenDish: 'Golden dish 2.5x!', lang: 'Language', newBest: 'New best stack!',
  ready: 'Ready!', unlockFor: 'Open for {n}'
};

const AR = {
  title: 'جنون رصّ الأطباق', coins: 'عملات', trips: 'رحلات', tripsLeft: 'الرحلات المتبقية', kitchen: 'مطبخ {n}', fever: 'حماس', feverReady: 'حماس!',
  feverActive: 'حماس {s}ث', shelfIt: 'إلى الرف!', drop: 'إرجاع', upperTray: 'الرف العلوي', kitchens: 'المطابخ', upgrades: 'ترقيات',
  sets: 'أطقم', rank: 'الترتيب', vault: 'الخزنة', sound: 'الصوت', muted: 'صامت', close: 'إغلاق', skip: 'تخطٍّ', share: 'مشاركة',
  buy: 'شراء', equip: 'استخدام', equipped: 'مستخدم', locked: 'مقفل', max: 'الأقصى', open: 'افتح', active: 'هنا', go: 'اذهب', lv: 'مستوى {n}',
  shiftClear: 'الحمولة {n} انتهت!', shiftClearSub: '+{c} عملة', shiftWrap: 'أُفرغ {p}% من الرف!', wrapSub: 'ربحت +{c} عملة',
  nextLoad: 'الحمولة التالية', bonusTrip: '+1 رحلة إضافية!', freeTrip: 'رحلة مجانية!', wobbleWarn: 'يتمايل!', safe: 'ثابت', softSpill: 'أوه! انسكاب!',
  stack: 'رصّة!', niceStack: 'رصّة رائعة!', greatStack: 'رصّة ممتازة!', megaStack: 'رصّة عملاقة!', legendStack: 'رصّة أسطورية!',
  plate: 'صحون', bowl: 'أوعية', mug: 'أكواب', platter: 'أطباق كبيرة', crystal: 'كريستال', espresso: 'إسبريسو', gold: 'صحن ذهبي',
  need: 'ضع {t} على الرف أولًا!', tapDish: 'المس طبقًا أولًا', full: 'الرصّة ممتلئة! إلى الرف!', pcs: '{n} قطع',
  k1: 'استوديو مشمس', k2: 'بيت المزرعة', k3: 'بيسترو زجاجي', k4: 'مطبخ الشيف',
  k1t: 'صحون وأوعية وأكواب', k2t: 'رف علوي + أطباق كبيرة', k3t: 'كريستال + إسبريسو', k4t: 'صحون ذهبية + اندفاع',
  up_steady: 'يد ثابتة', up_steady_d: '+1 ارتفاع آمن', up_trips: 'رحلات إضافية', up_trips_d: 'رحلات أكثر لكل حمولة',
  up_fever: 'شاحن البريق', up_fever_d: 'حماس أسرع وأطول', up_polish: 'تلميع البورسلين', up_polish_d: '+18% عملات',
  up_magnet: 'رف مغناطيسي', up_magnet_d: 'يسحب طبقًا إضافيًا',
  set_classic: 'كريمي كلاسيكي', set_cobalt: 'أزرق كوبالت', set_mint: 'نعناع منقّط', set_terracotta: 'شمس التيراكوتا',
  set_terrazzo: 'تيرازو مرح', set_sakura: 'ساكورا وردي', set_checker: 'بيسترو مربعات', set_jade: 'خزف اليشم',
  set_copper: 'نحاس حرفي', set_midnight: 'نجوم منتصف الليل', set_prism: 'منشور كريستالي', set_royal: 'ورق ذهب ملكي',
  perk_score: '+{n}% نقاط', perk_coins: '+{n}% عملات', perk_fever: '+{n}% حماس', perk_steady: '+{n}% ثبات', perk_all: '+{n}% الكل', perk_none: 'طقم البداية',
  ftue1: 'المس الصحون المتشابهة لترصّها!', ftue2: 'اسحب لأعلى أو المس رف {t}!', ftue3: 'رصّ 5+ أطباق لمكافأة عملاقة ورحلة إضافية!',
  b_mega: 'ضع {n} رصّات عملاقة (5+)', b_loads: 'أنهِ {n} حمولات', b_fever: 'شغّل الحماس {n} مرات', b_points: 'اجمع {n} نقطة',
  b_dishes: 'ضع {n} طبقًا على الرف', dailyTitle: 'مهام يومية', weeklyTitle: 'ترتيب الأسبوع', yourRank: 'ترتيبك',
  weekScore: 'هذا الأسبوع', noRank: 'ضع رصّات لتدخل الترتيب!', best: 'أفضل رصّة', you: 'أنت',
  vaultTitle: 'خزنة الشطف اليومية', vaultLocked: 'أنهِ حمولتين لفتحها', vaultWait: 'جاهزة غدًا!', vaultReady: 'الخزنة جاهزة!',
  vaultClaim: 'استلم', vaultPreview: 'التالي: +{c} عملة وشطف 2x لـ5 دقائق!', vaultGot: '+{c} عملة! شطف ذهبي 2x!', streak: 'سلسلة يوم {n}',
  frenzy: 'شطف 2x {t}',
  gStack: 'المس الأطباق المتشابهة لترصّها', gShelf: 'اسحب لأعلى أو المس رف {t}', gFever: 'المس حماس! لرحلات مجانية',
  scrollMore: 'مرّر لرؤية المزيد', gKitchen: '{k}: {c}/{n} عملة', gUpgrade: 'المس ترقيات لصرف العملات', gFree: 'ارصص عاليًا وأسرع إلى الرف!', gTray: 'المس الرف العلوي لأطباق أكثر',
  gWrap: 'المس الحمولة التالية', gFeverOn: 'حماس! رحلات مجانية بلا تمايل!',
  shareTitle: 'Dish Stack Frenzy: Cozy Kitchen', shareText: 'رصصت برجًا من {n} أطباق وجمعت {s} نقطة في Dish Stack Frenzy! هل تتفوق على ترتيبي الأسبوعي؟',
  kitchenUnlocked: 'فُتح {k}!', upgraded: '{u} مستوى {n}!', setOn: 'طقم {s} مفعّل!', needCoins: 'تحتاج {n} عملة', bountyDone: 'مهمة منجزة! +{c}',
  rushWave: 'موجة اندفاع! +{n} رحلات', masterRush: 'حمولة اندفاع الشيف!', goldenDish: 'طبق ذهبي 2.5x!', lang: 'اللغة', newBest: 'أفضل رصّة جديدة!',
  ready: 'جاهز!', unlockFor: 'افتح بـ{n}'
};

const ES = {
  title: 'Dish Stack Frenzy', coins: 'Monedas', trips: 'Viajes', tripsLeft: 'Te quedan', kitchen: 'Cocina {n}', fever: 'Fiebre', feverReady: '¡FIEBRE!',
  feverActive: 'Fiebre {s}s', shelfIt: '¡AL ESTANTE!', drop: 'Soltar', upperTray: 'Bandeja alta', kitchens: 'Cocinas', upgrades: 'Mejoras',
  sets: 'Vajillas', rank: 'Ranking', vault: 'Cofre', sound: 'Sonido', muted: 'Silencio', close: 'Cerrar', skip: 'Saltar', share: 'Compartir',
  buy: 'Comprar', equip: 'Usar', equipped: 'En uso', locked: 'Bloqueado', max: 'Máx', open: 'Abrir', active: 'Aquí', go: 'Ir', lv: 'Nv.{n}',
  shiftClear: '¡Carga {n} lista!', shiftClearSub: '+{c} monedas', shiftWrap: '¡Rejilla {p}% vacía!', wrapSub: '+{c} monedas ganadas',
  nextLoad: 'Siguiente carga', bonusTrip: '¡+1 viaje extra!', freeTrip: '¡Viaje gratis!', wobbleWarn: '¡Se tambalea!', safe: 'Firme', softSpill: '¡Uy! ¡Se cayó!',
  stack: '¡Pila!', niceStack: '¡Buena pila!', greatStack: '¡Gran pila!', megaStack: '¡Mega pila!', legendStack: '¡Pila legendaria!',
  plate: 'Platos', bowl: 'Cuencos', mug: 'Tazas', platter: 'Fuentes', crystal: 'Cristal', espresso: 'Espresso', gold: 'Plato de oro',
  need: '¡Guarda primero {t}!', tapDish: 'Toca un plato primero', full: '¡Pila llena! ¡Guárdala!', pcs: '{n} pzs',
  k1: 'Estudio Soleado', k2: 'Casa de Campo', k3: 'Bistró de Cristal', k4: 'Chef del Ático',
  k1t: 'Platos, cuencos, tazas', k2t: 'Bandeja alta + fuentes', k3t: 'Cristal + espresso', k4t: 'Platos de oro + prisa',
  up_steady: 'Manos firmes', up_steady_d: '+1 pila segura', up_trips: 'Más viajes', up_trips_d: 'Más viajes por carga',
  up_fever: 'Cargador brillante', up_fever_d: 'Fiebre más rápida y larga', up_polish: 'Pulido de porcelana', up_polish_d: '+18% monedas',
  up_magnet: 'Estante imán', up_magnet_d: 'Atrae un plato extra',
  set_classic: 'Crema clásica', set_cobalt: 'Azul cobalto', set_mint: 'Menta moteada', set_terracotta: 'Sol de terracota',
  set_terrazzo: 'Terrazo pop', set_sakura: 'Rubor sakura', set_checker: 'Bistró a cuadros', set_jade: 'Cerámica jade',
  set_copper: 'Cobre artesano', set_midnight: 'Medianoche estelar', set_prism: 'Prisma de cristal', set_royal: 'Pan de oro real',
  perk_score: '+{n}% puntos', perk_coins: '+{n}% monedas', perk_fever: '+{n}% fiebre', perk_steady: '+{n}% firmeza', perk_all: '+{n}% todo', perk_none: 'Vajilla inicial',
  ftue1: '¡Toca platos iguales para apilar!', ftue2: '¡Desliza arriba o toca el estante {t}!', ftue3: '¡Apila 5+ para un MEGA bono y viaje extra!',
  b_mega: 'Guarda {n} mega pilas (5+)', b_loads: 'Vacía {n} cargas', b_fever: 'Activa la fiebre {n} veces', b_points: 'Suma {n} puntos',
  b_dishes: 'Guarda {n} platos', dailyTitle: 'Retos diarios', weeklyTitle: 'Ranking semanal', yourRank: 'Tu puesto',
  weekScore: 'Esta semana', noRank: '¡Guarda pilas para entrar!', best: 'Mejor pila', you: 'Tú',
  vaultTitle: 'Cofre diario', vaultLocked: 'Vacía 2 cargas para abrir', vaultWait: '¡Listo mañana!', vaultReady: '¡Cofre listo!',
  vaultClaim: 'Reclamar', vaultPreview: 'Luego: +{c} monedas y 2x por 5 min!', vaultGot: '¡+{c} monedas! ¡2x dorado!', streak: 'Racha día {n}',
  frenzy: '2x {t}',
  gStack: 'Toca platos iguales para apilar', gShelf: 'Desliza arriba o toca {t}', gFever: 'Toca ¡FIEBRE! para viajes gratis',
  scrollMore: 'Desliza para ver más', gKitchen: '{k}: {c}/{n} monedas', gUpgrade: 'Toca Mejoras para gastar', gFree: '¡Apila alto, guarda rápido!', gTray: 'Toca Bandeja alta para más platos',
  gWrap: 'Toca Siguiente carga', gFeverOn: '¡Fiebre! Viajes gratis, sin tambaleo',
  shareTitle: 'Dish Stack Frenzy: Cozy Kitchen', shareText: '¡Apilé una torre de {n} platos y logré {s} pts en Dish Stack Frenzy! ¿Superas mi puesto semanal?',
  kitchenUnlocked: '¡{k} abierta!', upgraded: '¡{u} Nv.{n}!', setOn: '¡{s} puesta!', needCoins: 'Faltan {n} monedas', bountyDone: '¡Reto hecho! +{c}',
  rushWave: '¡Oleada! +{n} viajes', masterRush: '¡Carga del chef!', goldenDish: '¡Plato dorado 2.5x!', lang: 'Idioma', newBest: '¡Nueva mejor pila!',
  ready: '¡Listo!', unlockFor: 'Abrir por {n}'
};

const VI = {
  title: 'Dish Stack Frenzy', coins: 'Xu', trips: 'Lượt', tripsLeft: 'Lượt còn lại', kitchen: 'Bếp {n}', fever: 'Sốt', feverReady: 'SỐT!',
  feverActive: 'Sốt {s}s', shelfIt: 'CẤT LÊN!', drop: 'Bỏ lại', upperTray: 'Khay trên', kitchens: 'Nhà bếp', upgrades: 'Nâng cấp',
  sets: 'Bộ đĩa', rank: 'Hạng', vault: 'Rương', sound: 'Âm thanh', muted: 'Tắt tiếng', close: 'Đóng', skip: 'Bỏ qua', share: 'Chia sẻ',
  buy: 'Mua', equip: 'Dùng', equipped: 'Đang dùng', locked: 'Khóa', max: 'Tối đa', open: 'Mở', active: 'Đang ở', go: 'Đi', lv: 'Cấp {n}',
  shiftClear: 'Xong mẻ {n}!', shiftClearSub: '+{c} xu', shiftWrap: 'Đã dọn {p}% giá!', wrapSub: 'Nhận +{c} xu',
  nextLoad: 'Mẻ tiếp', bonusTrip: '+1 lượt thưởng!', freeTrip: 'Lượt miễn phí!', wobbleWarn: 'Lắc lư!', safe: 'Vững', softSpill: 'Ối! Rơi rồi!',
  stack: 'Chồng!', niceStack: 'Chồng đẹp!', greatStack: 'Chồng tuyệt!', megaStack: 'Chồng khổng lồ!', legendStack: 'Chồng huyền thoại!',
  plate: 'Đĩa', bowl: 'Bát', mug: 'Cốc', platter: 'Đĩa lớn', crystal: 'Pha lê', espresso: 'Espresso', gold: 'Đĩa vàng',
  need: 'Cất {t} trước!', tapDish: 'Chạm một đĩa trước', full: 'Đầy rồi! Cất lên!', pcs: '{n} cái',
  k1: 'Bếp Nắng', k2: 'Nhà Trang Trại', k3: 'Bistro Kính', k4: 'Bếp Đầu Bếp',
  k1t: 'Đĩa, bát, cốc', k2t: 'Khay trên + đĩa lớn', k3t: 'Pha lê + espresso', k4t: 'Đĩa vàng + mẻ gấp',
  up_steady: 'Tay vững', up_steady_d: '+1 chồng an toàn', up_trips: 'Thêm lượt', up_trips_d: 'Nhiều lượt mỗi mẻ',
  up_fever: 'Sạc lấp lánh', up_fever_d: 'Sốt nhanh và lâu hơn', up_polish: 'Đánh bóng sứ', up_polish_d: '+18% xu',
  up_magnet: 'Kệ nam châm', up_magnet_d: 'Hút thêm một đĩa',
  set_classic: 'Kem cổ điển', set_cobalt: 'Xanh coban', set_mint: 'Bạc hà lốm đốm', set_terracotta: 'Đất nung nắng',
  set_terrazzo: 'Terrazzo vui', set_sakura: 'Hồng sakura', set_checker: 'Bistro caro', set_jade: 'Gốm ngọc bích',
  set_copper: 'Đồng thủ công', set_midnight: 'Sao nửa đêm', set_prism: 'Lăng kính pha lê', set_royal: 'Lá vàng hoàng gia',
  perk_score: '+{n}% điểm', perk_coins: '+{n}% xu', perk_fever: '+{n}% sốt', perk_steady: '+{n}% vững', perk_all: '+{n}% tất cả', perk_none: 'Bộ khởi đầu',
  ftue1: 'Chạm đĩa giống nhau để xếp chồng!', ftue2: 'Vuốt lên hoặc chạm kệ {t}!', ftue3: 'Xếp 5+ đĩa để nhận thưởng lớn và lượt thêm!',
  b_mega: 'Cất {n} chồng khổng lồ (5+)', b_loads: 'Dọn {n} mẻ', b_fever: 'Bật sốt {n} lần', b_points: 'Ghi {n} điểm',
  b_dishes: 'Cất {n} đĩa', dailyTitle: 'Nhiệm vụ ngày', weeklyTitle: 'Hạng tuần', yourRank: 'Hạng của bạn',
  weekScore: 'Tuần này', noRank: 'Cất chồng đĩa để lên hạng!', best: 'Chồng cao nhất', you: 'Bạn',
  vaultTitle: 'Rương rửa hằng ngày', vaultLocked: 'Dọn 2 mẻ để mở', vaultWait: 'Mai sẵn sàng!', vaultReady: 'Rương sẵn sàng!',
  vaultClaim: 'Nhận', vaultPreview: 'Tiếp: +{c} xu & 2x trong 5 phút!', vaultGot: '+{c} xu! 2x vàng!', streak: 'Chuỗi ngày {n}',
  frenzy: '2x {t}',
  gStack: 'Chạm đĩa giống nhau để xếp', gShelf: 'Vuốt lên hoặc chạm kệ {t}', gFever: 'Chạm SỐT! để đi miễn phí',
  scrollMore: 'Vuốt để xem thêm', gKitchen: '{k}: {c}/{n} xu', gUpgrade: 'Chạm Nâng cấp để tiêu xu', gFree: 'Xếp cao, cất nhanh!', gTray: 'Chạm Khay trên để lấy thêm',
  gWrap: 'Chạm Mẻ tiếp', gFeverOn: 'Sốt! Lượt miễn phí, không lắc!',
  shareTitle: 'Dish Stack Frenzy: Cozy Kitchen', shareText: 'Mình xếp tháp {n} đĩa và đạt {s} điểm trong Dish Stack Frenzy! Bạn vượt hạng tuần của mình nổi không?',
  kitchenUnlocked: 'Đã mở {k}!', upgraded: '{u} cấp {n}!', setOn: 'Dùng {s}!', needCoins: 'Cần {n} xu', bountyDone: 'Xong nhiệm vụ! +{c}',
  rushWave: 'Đợt gấp! +{n} lượt', masterRush: 'Mẻ gấp của bếp trưởng!', goldenDish: 'Đĩa vàng 2.5x!', lang: 'Ngôn ngữ', newBest: 'Kỷ lục chồng mới!',
  ready: 'Sẵn sàng!', unlockFor: 'Mở giá {n}'
};

const HI = {
  title: 'डिश स्टैक फ्रेंज़ी', coins: 'सिक्के', trips: 'फेरे', tripsLeft: 'बचे फेरे', kitchen: 'रसोई {n}', fever: 'फीवर', feverReady: 'फीवर!',
  feverActive: 'फीवर {s}s', shelfIt: 'शेल्फ में!', drop: 'वापस', upperTray: 'ऊपरी ट्रे', kitchens: 'रसोइयाँ', upgrades: 'अपग्रेड',
  sets: 'सेट', rank: 'रैंक', vault: 'तिजोरी', sound: 'आवाज़', muted: 'म्यूट', close: 'बंद', skip: 'छोड़ें', share: 'शेयर',
  buy: 'खरीदें', equip: 'लगाएँ', equipped: 'लगा है', locked: 'लॉक', max: 'अधिकतम', open: 'खोलें', active: 'यहाँ', go: 'चलें', lv: 'स्तर {n}',
  shiftClear: 'लोड {n} पूरा!', shiftClearSub: '+{c} सिक्के', shiftWrap: 'रैक {p}% खाली!', wrapSub: '+{c} सिक्के मिले',
  nextLoad: 'अगला लोड', bonusTrip: '+1 बोनस फेरा!', freeTrip: 'मुफ़्त फेरा!', wobbleWarn: 'डगमग!', safe: 'स्थिर', softSpill: 'उफ़! गिर गया!',
  stack: 'ढेर!', niceStack: 'बढ़िया ढेर!', greatStack: 'शानदार ढेर!', megaStack: 'मेगा ढेर!', legendStack: 'लीजेंड ढेर!',
  plate: 'प्लेटें', bowl: 'कटोरे', mug: 'मग', platter: 'थाल', crystal: 'क्रिस्टल', espresso: 'एस्प्रेसो', gold: 'सोने की प्लेट',
  need: 'पहले {t} रखें!', tapDish: 'पहले एक बर्तन छुएँ', full: 'ढेर भरा! शेल्फ में रखें!', pcs: '{n} नग',
  k1: 'धूप स्टूडियो', k2: 'फ़ार्महाउस रसोई', k3: 'ग्लास बिस्ट्रो', k4: 'शेफ़ पेंटहाउस',
  k1t: 'प्लेट, कटोरे, मग', k2t: 'ऊपरी ट्रे + थाल', k3t: 'क्रिस्टल + एस्प्रेसो', k4t: 'सोने की प्लेट + रश',
  up_steady: 'स्थिर हाथ', up_steady_d: '+1 सुरक्षित ढेर', up_trips: 'अतिरिक्त फेरे', up_trips_d: 'हर लोड में ज़्यादा फेरे',
  up_fever: 'चमक चार्जर', up_fever_d: 'तेज़, लंबा फीवर', up_polish: 'पोर्सिलेन पॉलिश', up_polish_d: '+18% सिक्के',
  up_magnet: 'चुंबक शेल्फ', up_magnet_d: 'एक और बर्तन खींचे',
  set_classic: 'क्लासिक क्रीम', set_cobalt: 'कोबाल्ट नीला', set_mint: 'पुदीना चित्ती', set_terracotta: 'टेराकोटा धूप',
  set_terrazzo: 'टेराज़ो पॉप', set_sakura: 'साकुरा गुलाबी', set_checker: 'चेक बिस्ट्रो', set_jade: 'जेड सिरेमिक',
  set_copper: 'तांबा कारीगर', set_midnight: 'आधी रात तारे', set_prism: 'क्रिस्टल प्रिज़्म', set_royal: 'शाही सोना',
  perk_score: '+{n}% अंक', perk_coins: '+{n}% सिक्के', perk_fever: '+{n}% फीवर', perk_steady: '+{n}% स्थिरता', perk_all: '+{n}% सब', perk_none: 'शुरुआती सेट',
  ftue1: 'एक जैसी प्लेटें छूकर ढेर बनाएँ!', ftue2: 'ऊपर स्वाइप करें या {t} शेल्फ छुएँ!', ftue3: '5+ बर्तन जमाएँ: मेगा बोनस और बोनस फेरा!',
  b_mega: '{n} मेगा ढेर रखें (5+)', b_loads: '{n} लोड पूरे करें', b_fever: '{n} बार फीवर चलाएँ', b_points: '{n} अंक जमा करें',
  b_dishes: '{n} बर्तन रखें', dailyTitle: 'रोज़ के इनाम', weeklyTitle: 'साप्ताहिक रैंक', yourRank: 'आपकी रैंक',
  weekScore: 'इस हफ़्ते', noRank: 'रैंक के लिए ढेर रखें!', best: 'सबसे ऊँचा ढेर', you: 'आप',
  vaultTitle: 'रोज़ की तिजोरी', vaultLocked: 'खोलने के लिए 2 लोड पूरे करें', vaultWait: 'कल तैयार!', vaultReady: 'तिजोरी तैयार!',
  vaultClaim: 'लें', vaultPreview: 'अगली: +{c} सिक्के और 5 मिनट 2x!', vaultGot: '+{c} सिक्के! 2x सुनहरा!', streak: 'दिन {n} लगातार',
  frenzy: '2x {t}',
  gStack: 'एक जैसे बर्तन छूकर ढेर बनाएँ', gShelf: 'ऊपर स्वाइप करें या {t} छुएँ', gFever: 'मुफ़्त फेरों के लिए फीवर! छुएँ',
  scrollMore: 'स्क्रॉल करके और देखें', gKitchen: '{k}: {c}/{n} सिक्के', gUpgrade: 'सिक्के खर्च करने को अपग्रेड छुएँ', gFree: 'ऊँचा जमाएँ, जल्दी रखें!', gTray: 'और बर्तनों के लिए ऊपरी ट्रे छुएँ',
  gWrap: 'अगला लोड छुएँ', gFeverOn: 'फीवर! मुफ़्त फेरे, कोई डगमग नहीं!',
  shareTitle: 'Dish Stack Frenzy: Cozy Kitchen', shareText: 'मैंने Dish Stack Frenzy में {n} बर्तनों की मीनार बनाकर {s} अंक पाए! क्या आप मेरी साप्ताहिक रैंक हरा सकते हैं?',
  kitchenUnlocked: '{k} खुली!', upgraded: '{u} स्तर {n}!', setOn: '{s} लगा!', needCoins: '{n} सिक्के चाहिए', bountyDone: 'इनाम पूरा! +{c}',
  rushWave: 'रश लहर! +{n} फेरे', masterRush: 'शेफ़ रश लोड!', goldenDish: 'सुनहरा बर्तन 2.5x!', lang: 'भाषा', newBest: 'नया सबसे ऊँचा ढेर!',
  ready: 'तैयार!', unlockFor: '{n} में खोलें'
};

const BN = {
  title: 'ডিশ স্ট্যাক ফ্রেঞ্জি', coins: 'কয়েন', trips: 'ট্রিপ', tripsLeft: 'বাকি ট্রিপ', kitchen: 'রান্নাঘর {n}', fever: 'ফিভার', feverReady: 'ফিভার!',
  feverActive: 'ফিভার {s}s', shelfIt: 'তাকে রাখো!', drop: 'ফেরত', upperTray: 'উপরের ট্রে', kitchens: 'রান্নাঘর', upgrades: 'আপগ্রেড',
  sets: 'সেট', rank: 'র‍্যাঙ্ক', vault: 'সিন্দুক', sound: 'শব্দ', muted: 'নীরব', close: 'বন্ধ', skip: 'বাদ দাও', share: 'শেয়ার',
  buy: 'কেনো', equip: 'ব্যবহার', equipped: 'চালু', locked: 'তালা', max: 'সর্বোচ্চ', open: 'খোলো', active: 'এখানে', go: 'চলো', lv: 'স্তর {n}',
  shiftClear: 'লোড {n} শেষ!', shiftClearSub: '+{c} কয়েন', shiftWrap: 'র‍্যাক {p}% খালি!', wrapSub: '+{c} কয়েন পেলে',
  nextLoad: 'পরের লোড', bonusTrip: '+1 বোনাস ট্রিপ!', freeTrip: 'ফ্রি ট্রিপ!', wobbleWarn: 'টলমল!', safe: 'স্থির', softSpill: 'উফ! পড়ে গেল!',
  stack: 'স্তূপ!', niceStack: 'দারুণ স্তূপ!', greatStack: 'চমৎকার স্তূপ!', megaStack: 'মেগা স্তূপ!', legendStack: 'কিংবদন্তি স্তূপ!',
  plate: 'প্লেট', bowl: 'বাটি', mug: 'মগ', platter: 'থালা', crystal: 'ক্রিস্টাল', espresso: 'এসপ্রেসো', gold: 'সোনার প্লেট',
  need: 'আগে {t} রাখো!', tapDish: 'আগে একটি থালা ছোঁও', full: 'স্তূপ ভর্তি! তাকে রাখো!', pcs: '{n}টি',
  k1: 'রোদেলা স্টুডিও', k2: 'খামারবাড়ি', k3: 'কাচের বিস্ট্রো', k4: 'শেফের পেন্টহাউস',
  k1t: 'প্লেট, বাটি, মগ', k2t: 'উপরের ট্রে + থালা', k3t: 'ক্রিস্টাল + এসপ্রেসো', k4t: 'সোনার প্লেট + রাশ',
  up_steady: 'স্থির হাত', up_steady_d: '+1 নিরাপদ স্তূপ', up_trips: 'বাড়তি ট্রিপ', up_trips_d: 'প্রতি লোডে বেশি ট্রিপ',
  up_fever: 'ঝলক চার্জার', up_fever_d: 'দ্রুত, দীর্ঘ ফিভার', up_polish: 'পোর্সেলিন পালিশ', up_polish_d: '+18% কয়েন',
  up_magnet: 'চুম্বক তাক', up_magnet_d: 'আরেকটি থালা টানে',
  set_classic: 'ক্লাসিক ক্রিম', set_cobalt: 'কোবাল্ট নীল', set_mint: 'পুদিনা ছিট', set_terracotta: 'টেরাকোটা রোদ',
  set_terrazzo: 'টেরাজো পপ', set_sakura: 'সাকুরা গোলাপি', set_checker: 'চেক বিস্ট্রো', set_jade: 'জেড সিরামিক',
  set_copper: 'তামার কারিগর', set_midnight: 'মাঝরাতের তারা', set_prism: 'ক্রিস্টাল প্রিজম', set_royal: 'রাজকীয় সোনা',
  perk_score: '+{n}% পয়েন্ট', perk_coins: '+{n}% কয়েন', perk_fever: '+{n}% ফিভার', perk_steady: '+{n}% স্থিরতা', perk_all: '+{n}% সব', perk_none: 'শুরুর সেট',
  ftue1: 'একই প্লেট ছুঁয়ে স্তূপ বানাও!', ftue2: 'উপরে সোয়াইপ করো বা {t} তাক ছোঁও!', ftue3: '5+ থালা সাজাও: মেগা বোনাস ও বোনাস ট্রিপ!',
  b_mega: '{n}টি মেগা স্তূপ রাখো (5+)', b_loads: '{n}টি লোড শেষ করো', b_fever: '{n} বার ফিভার চালাও', b_points: '{n} পয়েন্ট জমাও',
  b_dishes: '{n}টি থালা রাখো', dailyTitle: 'দৈনিক পুরস্কার', weeklyTitle: 'সাপ্তাহিক র‍্যাঙ্ক', yourRank: 'তোমার র‍্যাঙ্ক',
  weekScore: 'এই সপ্তাহ', noRank: 'র‍্যাঙ্ক পেতে স্তূপ রাখো!', best: 'সেরা স্তূপ', you: 'তুমি',
  vaultTitle: 'দৈনিক সিন্দুক', vaultLocked: 'খুলতে 2টি লোড শেষ করো', vaultWait: 'কাল তৈরি!', vaultReady: 'সিন্দুক তৈরি!',
  vaultClaim: 'নাও', vaultPreview: 'পরের: +{c} কয়েন ও 5 মিনিট 2x!', vaultGot: '+{c} কয়েন! 2x সোনালি!', streak: 'দিন {n} টানা',
  frenzy: '2x {t}',
  gStack: 'একই থালা ছুঁয়ে স্তূপ বানাও', gShelf: 'উপরে সোয়াইপ করো বা {t} ছোঁও', gFever: 'ফ্রি ট্রিপের জন্য ফিভার! ছোঁও',
  scrollMore: 'আরও দেখতে স্ক্রল করো', gKitchen: '{k}: {c}/{n} কয়েন', gUpgrade: 'কয়েন খরচে আপগ্রেড ছোঁও', gFree: 'উঁচু সাজাও, দ্রুত রাখো!', gTray: 'আরও থালার জন্য উপরের ট্রে ছোঁও',
  gWrap: 'পরের লোড ছোঁও', gFeverOn: 'ফিভার! ফ্রি ট্রিপ, টলমল নেই!',
  shareTitle: 'Dish Stack Frenzy: Cozy Kitchen', shareText: 'Dish Stack Frenzy-তে আমি {n} থালার টাওয়ার বানিয়ে {s} পয়েন্ট পেয়েছি! আমার সাপ্তাহিক র‍্যাঙ্ক হারাতে পারবে?',
  kitchenUnlocked: '{k} খুলল!', upgraded: '{u} স্তর {n}!', setOn: '{s} চালু!', needCoins: '{n} কয়েন লাগবে', bountyDone: 'পুরস্কার শেষ! +{c}',
  rushWave: 'রাশ ঢেউ! +{n} ট্রিপ', masterRush: 'শেফ রাশ লোড!', goldenDish: 'সোনালি থালা 2.5x!', lang: 'ভাষা', newBest: 'নতুন সেরা স্তূপ!',
  ready: 'তৈরি!', unlockFor: '{n}-এ খোলো'
};

const ID = {
  title: 'Dish Stack Frenzy', coins: 'Koin', trips: 'Trip', tripsLeft: 'Sisa trip', kitchen: 'Dapur {n}', fever: 'Demam', feverReady: 'DEMAM!',
  feverActive: 'Demam {s}d', shelfIt: 'KE RAK!', drop: 'Taruh', upperTray: 'Rak Atas', kitchens: 'Dapur', upgrades: 'Upgrade',
  sets: 'Set', rank: 'Peringkat', vault: 'Brankas', sound: 'Suara', muted: 'Senyap', close: 'Tutup', skip: 'Lewati', share: 'Bagikan',
  buy: 'Beli', equip: 'Pakai', equipped: 'Dipakai', locked: 'Terkunci', max: 'Maks', open: 'Buka', active: 'Di sini', go: 'Pergi', lv: 'Lv.{n}',
  shiftClear: 'Muatan {n} beres!', shiftClearSub: '+{c} koin', shiftWrap: 'Rak {p}% kosong!', wrapSub: '+{c} koin didapat',
  nextLoad: 'Muatan Berikut', bonusTrip: '+1 Trip Bonus!', freeTrip: 'Trip gratis!', wobbleWarn: 'Goyang!', safe: 'Stabil', softSpill: 'Ups! Tumpah!',
  stack: 'Tumpuk!', niceStack: 'Tumpukan Bagus!', greatStack: 'Tumpukan Hebat!', megaStack: 'Tumpukan Mega!', legendStack: 'Tumpukan Legenda!',
  plate: 'Piring', bowl: 'Mangkuk', mug: 'Mug', platter: 'Piring Saji', crystal: 'Kristal', espresso: 'Espresso', gold: 'Piring Emas',
  need: 'Simpan {t} dulu!', tapDish: 'Ketuk piring dulu', full: 'Penuh! Ke rak!', pcs: '{n} buah',
  k1: 'Studio Cerah', k2: 'Rumah Pertanian', k3: 'Bistro Kaca', k4: 'Dapur Chef',
  k1t: 'Piring, mangkuk, mug', k2t: 'Rak atas + piring saji', k3t: 'Kristal + espresso', k4t: 'Piring emas + kilat',
  up_steady: 'Tangan Stabil', up_steady_d: '+1 tumpukan aman', up_trips: 'Trip Ekstra', up_trips_d: 'Trip lebih per muatan',
  up_fever: 'Pengisi Kilau', up_fever_d: 'Demam lebih cepat & lama', up_polish: 'Kilap Porselen', up_polish_d: '+18% koin',
  up_magnet: 'Rak Magnet', up_magnet_d: 'Menarik piring ekstra',
  set_classic: 'Krem Klasik', set_cobalt: 'Biru Kobalt', set_mint: 'Mint Bintik', set_terracotta: 'Terakota Mentari',
  set_terrazzo: 'Teraso Ceria', set_sakura: 'Sakura Merona', set_checker: 'Bistro Kotak', set_jade: 'Keramik Giok',
  set_copper: 'Tembaga Perajin', set_midnight: 'Bintang Malam', set_prism: 'Prisma Kristal', set_royal: 'Daun Emas Raja',
  perk_score: '+{n}% Skor', perk_coins: '+{n}% Koin', perk_fever: '+{n}% Demam', perk_steady: '+{n}% Stabil', perk_all: '+{n}% Semua', perk_none: 'Set awal',
  ftue1: 'Ketuk piring yang sama untuk ditumpuk!', ftue2: 'Geser ke atas atau ketuk rak {t}!', ftue3: 'Tumpuk 5+ untuk bonus MEGA & Trip Bonus!',
  b_mega: 'Simpan {n} Tumpukan Mega (5+)', b_loads: 'Bereskan {n} muatan', b_fever: 'Nyalakan Demam {n}x', b_points: 'Kumpulkan {n} poin',
  b_dishes: 'Simpan {n} piring', dailyTitle: 'Misi Harian', weeklyTitle: 'Peringkat Mingguan', yourRank: 'Peringkatmu',
  weekScore: 'Minggu ini', noRank: 'Simpan tumpukan agar masuk peringkat!', best: 'Tumpukan terbaik', you: 'Kamu',
  vaultTitle: 'Brankas Harian', vaultLocked: 'Bereskan 2 muatan untuk membuka', vaultWait: 'Siap besok!', vaultReady: 'Brankas siap!',
  vaultClaim: 'Ambil', vaultPreview: 'Berikut: +{c} koin & 2x selama 5 mnt!', vaultGot: '+{c} koin! 2x Emas!', streak: 'Hari ke-{n}',
  frenzy: '2x {t}',
  gStack: 'Ketuk piring yang sama untuk menumpuk', gShelf: 'Geser ke atas atau ketuk rak {t}', gFever: 'Ketuk DEMAM! untuk trip gratis',
  scrollMore: 'Geser untuk lainnya', gKitchen: '{k}: {c}/{n} koin', gUpgrade: 'Ketuk Upgrade untuk belanja koin', gFree: 'Tumpuk tinggi, simpan cepat!', gTray: 'Ketuk Rak Atas untuk piring lain',
  gWrap: 'Ketuk Muatan Berikut', gFeverOn: 'Demam! Trip gratis, tanpa goyang!',
  shareTitle: 'Dish Stack Frenzy: Cozy Kitchen', shareText: 'Aku menumpuk menara {n} piring & dapat {s} poin di Dish Stack Frenzy! Bisa kalahkan peringkat mingguanku?',
  kitchenUnlocked: '{k} terbuka!', upgraded: '{u} Lv.{n}!', setOn: '{s} dipakai!', needCoins: 'Perlu {n} koin', bountyDone: 'Misi beres! +{c}',
  rushWave: 'Gelombang kilat! +{n} trip', masterRush: 'Muatan kilat chef!', goldenDish: 'Piring emas 2.5x!', lang: 'Bahasa', newBest: 'Tumpukan terbaik baru!',
  ready: 'Siap!', unlockFor: 'Buka {n}'
};

export const STRINGS = { en: EN, ar: AR, es: ES, vi: VI, hi: HI, bn: BN, id: ID };
/** Short code shown on the language pill. */
export const LANG_LABEL = { en: 'EN', ar: 'AR', es: 'ES', vi: 'VI', hi: 'HI', bn: 'BN', id: 'ID' };

let lang = 'en';
/** Sets the current language (unknown codes fall back to English). */
export function setLang(l) { lang = LANGS.includes(l) ? l : 'en'; return lang; }
export const getLang = () => lang;
export const isRTL = () => lang === 'ar';
/** First supported language in the browser's list, else English. */
export function detectLang(list) {
  const ls = list || (typeof navigator !== 'undefined' ? (navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language]) : []);
  for (const l of ls) { const c = String(l || '').toLowerCase().split('-')[0]; if (LANGS.includes(c)) return c; }
  return 'en';
}
/** Localized string for key with {name} slots filled from vars. */
export function T(key, vars) {
  let s = (STRINGS[lang] && STRINGS[lang][key]) || EN[key] || key;
  if (vars) s = s.replace(/\{(\w+)\}/g, (m, k) => (vars[k] !== undefined ? String(vars[k]) : m));
  return s;
}
