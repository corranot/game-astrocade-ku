// PROTOTYPE - NOT FOR PRODUCTION
/**
 * Every player-facing string in 8 languages: en, id, es, ar (right to left), fr, hi, vi, bn.
 * Keys are short; {name} and {n} are filled by t(). Pet names stay the same in every language.
 */
export const LANGS = ['en', 'id', 'es', 'ar', 'fr', 'hi', 'vi', 'bn'];
export const RTL = { ar: true };

const S = {
  'goal.free.dog': ['Help the puppy!', 'Tolong anak anjingnya!', '¡Ayuda al cachorro!', 'ساعد الجرو!', 'Aide le chiot !', 'पिल्ले की मदद करो!', 'Giúp cún con!', 'কুকুরছানাকে বাঁচাও!'],
  'goal.free.cat': ['Help the kitten!', 'Tolong anak kucingnya!', '¡Ayuda al gatito!', 'ساعد القطة!', 'Aide le chaton !', 'बिल्ली के बच्चे की मदद करो!', 'Giúp mèo con!', 'বিড়ালছানাকে বাঁচাও!'],
  'goal.mud': ['Rub the mud off!', 'Gosok lumpurnya!', '¡Frota el barro!', 'امسح الطين!', 'Frotte la boue !', 'कीचड़ रगड़कर हटाओ!', 'Chà sạch bùn!', 'কাদা ঘষে তোলো!'],
  'goal.rinse': ['Rinse with water!', 'Bilas dengan air!', '¡Enjuaga con agua!', 'اشطفه بالماء!', 'Rince à l’eau !', 'पानी से धोओ!', 'Xả nước sạch!', 'জল দিয়ে ধোও!'],
  'goal.fluff': ['Dry the fur!', 'Keringkan bulunya!', '¡Seca el pelo!', 'جفف الفرو!', 'Sèche les poils !', 'फर सुखाओ!', 'Sấy khô lông!', 'লোম শুকাও!'],
  'goal.look': ['Pick a look!', 'Pilih gaya!', '¡Elige un look!', 'اختر إطلالة!', 'Choisis un look !', 'एक स्टाइल चुनो!', 'Chọn phong cách!', 'একটা সাজ বাছো!'],
  'goal.adopt': ['Find a home!', 'Carikan rumah!', '¡Busca un hogar!', 'جد له بيتاً!', 'Trouve un foyer !', 'घर ढूँढो!', 'Tìm một mái nhà!', 'একটা বাড়ি খোঁজো!'],
  'step.free': ['Free', 'Bebas', 'Libera', 'حرّر', 'Libère', 'छुड़ाओ', 'Giải cứu', 'মুক্ত'],
  'step.mud': ['Mud', 'Lumpur', 'Barro', 'طين', 'Boue', 'कीचड़', 'Bùn', 'কাদা'],
  'step.rinse': ['Rinse', 'Bilas', 'Enjuaga', 'شطف', 'Rince', 'धोओ', 'Xả', 'ধোও'],
  'step.fluff': ['Dry', 'Kering', 'Seca', 'جفف', 'Sèche', 'सुखाओ', 'Sấy', 'শুকাও'],
  'step.look': ['Look', 'Gaya', 'Look', 'إطلالة', 'Look', 'स्टाइल', 'Kiểu', 'সাজ'],
  'step.adopt': ['Home', 'Rumah', 'Hogar', 'بيت', 'Foyer', 'घर', 'Nhà', 'বাড়ি'],
  'ui.home': ['Home', 'Rumah', 'Inicio', 'الرئيسية', 'Accueil', 'होम', 'Nhà', 'হোম'],
  'ui.album': ['Album', 'Album', 'Álbum', 'الألبوم', 'Album', 'एल्बम', 'Album', 'অ্যালবাম'],
  'ui.gift': ['Gift', 'Hadiah', 'Regalo', 'هدية', 'Cadeau', 'तोहफ़ा', 'Quà', 'উপহার'],
  'ui.hint': ['Hint', 'Petunjuk', 'Pista', 'تلميح', 'Indice', 'संकेत', 'Gợi ý', 'সংকেত'],
  'ui.settings': ['Settings', 'Atur', 'Ajustes', 'الإعدادات', 'Réglages', 'सेटिंग', 'Cài đặt', 'সেটিংস'],
  'ui.skip': ['Skip', 'Lewati', 'Saltar', 'تخطٍّ', 'Passer', 'छोड़ो', 'Bỏ qua', 'বাদ দাও'],
  'ui.adopted': ['Adopted!', 'Diadopsi!', '¡Adoptado!', 'تم التبني!', 'Adopté !', 'गोद लिया!', 'Có nhà rồi!', 'দত্তক হলো!'],
  'ui.share': ['Share', 'Bagikan', 'Compartir', 'شارك', 'Partager', 'शेयर करो', 'Chia sẻ', 'শেয়ার করো'],
  'ui.next': ['Next', 'Lanjut', 'Siguiente', 'التالي', 'Suivant', 'अगला', 'Tiếp', 'পরেরটা'],
  'ui.nextDog': ['Next: a puppy!', 'Berikutnya: anak anjing!', 'Ahora: ¡un cachorro!', 'التالي: جرو!', 'Ensuite : un chiot !', 'अगला: पिल्ला!', 'Tiếp: cún con!', 'পরের: কুকুরছানা!'],
  'ui.nextCat': ['Next: a kitten!', 'Berikutnya: anak kucing!', 'Ahora: ¡un gatito!', 'التالي: قطة!', 'Ensuite : un chaton !', 'अगला: बिल्ली का बच्चा!', 'Tiếp: mèo con!', 'পরের: বিড়ালছানা!'],
  'ui.nextMore': ['More pets soon!', 'Hewan baru segera!', '¡Pronto más!', 'المزيد قريباً!', 'D’autres bientôt !', 'और जल्द आएँगे!', 'Sắp có thêm!', 'শিগগিরই আরও!'],
  'ui.before': ['Before', 'Sebelum', 'Antes', 'قبل', 'Avant', 'पहले', 'Trước', 'আগে'],
  'ui.after': ['After', 'Sesudah', 'Después', 'بعد', 'Après', 'बाद', 'Sau', 'পরে'],
  'ui.music': ['Music', 'Musik', 'Música', 'الموسيقى', 'Musique', 'संगीत', 'Nhạc', 'গান'],
  'ui.sounds': ['Sounds', 'Suara', 'Sonidos', 'الأصوات', 'Sons', 'आवाज़', 'Âm thanh', 'শব্দ'],
  'ui.haptics': ['Vibration', 'Getar', 'Vibración', 'الاهتزاز', 'Vibration', 'कंपन', 'Rung', 'কম্পন'],
  'ui.motion': ['Less motion', 'Kurangi gerak', 'Menos movimiento', 'حركة أقل', 'Moins d’effets', 'कम हलचल', 'Giảm chuyển động', 'কম নড়াচড়া'],
  'ui.language': ['Language', 'Bahasa', 'Idioma', 'اللغة', 'Langue', 'भाषा', 'Ngôn ngữ', 'ভাষা'],
  'ui.on': ['On', 'Nyala', 'Sí', 'تشغيل', 'Oui', 'चालू', 'Bật', 'চালু'],
  'ui.off': ['Off', 'Mati', 'No', 'إيقاف', 'Non', 'बंद', 'Tắt', 'বন্ধ'],
  'ui.close': ['Close', 'Tutup', 'Cerrar', 'إغلاق', 'Fermer', 'बंद करो', 'Đóng', 'বন্ধ'],
  'ui.rescued': ['Rescued {n}/40', 'Diselamatkan {n}/40', 'Rescatados {n}/40', 'تم إنقاذ {n}/40', 'Sauvés {n}/40', 'बचाए {n}/40', 'Đã cứu {n}/40', 'উদ্ধার {n}/40'],
  'ui.place.rainy': ['Rainy Street', 'Jalan Hujan', 'Calle Lluviosa', 'شارع المطر', 'Rue de la Pluie', 'बारिश वाली गली', 'Phố Mưa', 'বৃষ্টির গলি'],
  'praise.clean': ['So clean!', 'Bersih sekali!', '¡Qué limpio!', 'نظيف جداً!', 'Tout propre !', 'एकदम साफ़!', 'Sạch quá!', 'কী পরিষ্কার!'],
  'praise.fluffy': ['So fluffy!', 'Lembut sekali!', '¡Qué suave!', 'ناعم جداً!', 'Tout doux !', 'कितना मुलायम!', 'Mềm quá!', 'কী তুলতুলে!'],
  'praise.cute': ['So cute!', 'Lucu sekali!', '¡Qué lindo!', 'لطيف جداً!', 'Trop mignon !', 'कितना प्यारा!', 'Dễ thương quá!', 'কী মিষ্টি!'],
  'tut.tapBox': ['Tap to help him!', 'Ketuk untuk menolongnya!', '¡Toca para ayudarlo!', 'اضغط لمساعدته!', 'Touche pour l’aider !', 'मदद के लिए टैप करो!', 'Chạm để giúp bé!', 'সাহায্য করতে ছোঁও!'],
  'tut.rub': ['Rub the mud off!', 'Gosok lumpurnya!', '¡Frota el barro!', 'امسح الطين!', 'Frotte la boue !', 'कीचड़ रगड़कर हटाओ!', 'Chà sạch bùn!', 'কাদা ঘষে তোলো!'],
  'tut.drag': ['Drag the water over him!', 'Geser air ke badannya!', '¡Arrastra el agua sobre él!', 'اسحب الماء فوقه!', 'Fais glisser l’eau sur lui !', 'पानी उस पर खींचो!', 'Kéo nước lên người bé!', 'জল ওর ওপর টানো!'],
  'tut.look': ['Pick a look!', 'Pilih gaya!', '¡Elige un look!', 'اختر إطلالة!', 'Choisis un look !', 'एक स्टाइल चुनो!', 'Chọn phong cách!', 'একটা সাজ বাছো!'],
  'tut.adopt': ['Tap to find him a home!', 'Ketuk untuk mencarikan rumah!', '¡Toca para darle un hogar!', 'اضغط لتجد له بيتاً!', 'Touche pour lui trouver un foyer !', 'घर दिलाने के लिए टैप करो!', 'Chạm để tìm nhà cho bé!', 'বাড়ি খুঁজতে ছোঁও!'],
  'tut.fluff': ['Rub to dry her fur!', 'Gosok untuk mengeringkan!', '¡Frota para secarla!', 'افرك لتجفيف فروها!', 'Frotte pour la sécher !', 'रगड़कर फर सुखाओ!', 'Chà để sấy lông!', 'ঘষে লোম শুকাও!'],
  'look.bow': ['Bow', 'Pita', 'Lazo', 'فيونكة', 'Nœud', 'रिबन', 'Nơ', 'ফিতে'],
  'look.collar': ['Collar', 'Kalung', 'Collar', 'طوق', 'Collier', 'पट्टा', 'Vòng cổ', 'কলার'],
  'look.crown': ['Crown', 'Mahkota', 'Corona', 'تاج', 'Couronne', 'मुकुट', 'Vương miện', 'মুকুট'],
  'look.glasses': ['Glasses', 'Kacamata', 'Gafas', 'نظارة', 'Lunettes', 'चश्मा', 'Kính', 'চশমা'],
  'look.bandana': ['Scarf', 'Syal', 'Pañuelo', 'وشاح', 'Foulard', 'दुपट्टा', 'Khăn', 'স্কার্ফ'],
  'share.title': ['I rescued {name}!', 'Aku menyelamatkan {name}!', '¡Rescaté a {name}!', 'أنقذت {name}!', 'J’ai sauvé {name} !', 'मैंने {name} को बचाया!', 'Mình đã cứu {name}!', 'আমি {name}-কে বাঁচিয়েছি!'],
  'share.text': ['From muddy to fluffy! Can you rescue them all?', 'Dari berlumpur jadi lembut! Bisa selamatkan semuanya?', '¡De embarrado a esponjoso! ¿Los rescatas a todos?', 'من الطين إلى النعومة! هل تنقذهم كلهم؟', 'De boueux à tout doux ! Tu les sauves tous ?', 'कीचड़ से मुलायम तक! सबको बचा पाओगे?', 'Từ lấm bùn thành mềm mượt! Bạn cứu hết được không?', 'কাদামাখা থেকে তুলতুলে! সবাইকে বাঁচাতে পারবে?'],
  'lang.name': ['English', 'Indonesia', 'Español', 'العربية', 'Français', 'हिन्दी', 'Tiếng Việt', 'বাংলা'],
};

let cur = 0;
/** Set the language by code; unknown codes fall back to English. */
export function setLang(code) { const i = LANGS.indexOf(code); cur = i < 0 ? 0 : i; return LANGS[cur]; }
export const lang = () => LANGS[cur];
export const isRtl = () => !!RTL[LANGS[cur]];
/** The string for key in the current language, with {name}/{n} filled. */
export function t(key, vars) {
  const row = S[key];
  let s = row ? row[cur] || row[0] : key;
  if (vars) for (const k in vars) s = s.replace('{' + k + '}', vars[k]);
  return s;
}
/** Device language to one of ours. */
export function detect(nav = (typeof navigator !== 'undefined' ? navigator : null)) {
  const list = nav ? [...(nav.languages || []), nav.language || ''] : [];
  for (const l of list) { const c = String(l).slice(0, 2).toLowerCase(); if (LANGS.includes(c)) return c; }
  return 'en';
}
export const KEYS = Object.keys(S);
export const table = S;
