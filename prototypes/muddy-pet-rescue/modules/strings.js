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
  'goal.free.bunny': ['Help the bunny!', 'Tolong kelincinya!', '¡Ayuda al conejito!', 'ساعد الأرنب!', 'Aide le lapin !', 'खरगोश की मदद करो!', 'Giúp thỏ con!', 'খরগোশটাকে বাঁচাও!'],
  'goal.free.pig': ['Help the piglet!', 'Tolong anak babinya!', '¡Ayuda al cerdito!', 'ساعد الخنزير الصغير!', 'Aide le porcelet !', 'सूअर के बच्चे की मदद करो!', 'Giúp heo con!', 'শূকরছানাকে বাঁচাও!'],
  'goal.free.duck': ['Help the duckling!', 'Tolong anak bebeknya!', '¡Ayuda al patito!', 'ساعد البطة الصغيرة!', 'Aide le caneton !', 'बत्तख के बच्चे की मदद करो!', 'Giúp vịt con!', 'হাঁসছানাকে বাঁচাও!'],
  'goal.free.lamb': ['Help the lamb!', 'Tolong anak dombanya!', '¡Ayuda al corderito!', 'ساعد الحمل الصغير!', 'Aide l’agneau !', 'मेमने की मदद करो!', 'Giúp cừu con!', 'ভেড়াছানাকে বাঁচাও!'],
  'goal.free.chick': ['Help the chick!', 'Tolong anak ayamnya!', '¡Ayuda al pollito!', 'ساعد الكتكوت!', 'Aide le poussin !', 'चूज़े की मदद करो!', 'Giúp gà con!', 'মুরগিছানাকে বাঁচাও!'],
  'goal.free.calf': ['Help the calf!', 'Tolong anak sapinya!', '¡Ayuda al ternerito!', 'ساعد العجل!', 'Aide le veau !', 'बछड़े की मदद करो!', 'Giúp bê con!', 'বাছুরটাকে বাঁচাও!'],
  'goal.burrs': ['Pick off the burrs!', 'Cabut durinya!', '¡Quita los abrojos!', 'انزع الأشواك!', 'Retire les épines !', 'काँटे हटाओ!', 'Gỡ gai ra!', 'কাঁটা তোলো!'],
  'goal.shampoo': ['Lather it up!', 'Kasih sampo!', '¡Pon champú!', 'ضع الشامبو!', 'Fais mousser !', 'शैम्पू लगाओ!', 'Xoa dầu gội!', 'শ্যাম্পু লাগাও!'],
  'goal.snack': ['Give a treat!', 'Beri camilan!', '¡Dale un premio!', 'أعطه حلوى!', 'Donne une friandise !', 'नाश्ता दो!', 'Cho ăn vặt!', 'খাবার দাও!'],
  'goal.patch': ['Patch the sore!', 'Tempel plesternya!', '¡Pon una tirita!', 'ضع اللاصقة!', 'Mets un pansement !', 'पट्टी लगाओ!', 'Dán băng cá nhân!', 'ব্যান্ডেজ লাগাও!'],
  'tut.burrs': ['Tap each burr!', 'Ketuk tiap duri!', '¡Toca cada abrojo!', 'اضغط على كل شوكة!', 'Touche chaque épine !', 'हर काँटे पर टैप करो!', 'Chạm từng cái gai!', 'প্রতিটা কাঁটায় চাপো!'],
  'tut.shampoo': ['Swipe to make bubbles!', 'Usap biar berbusa!', '¡Desliza para hacer espuma!', 'اسحب لتصنع الفقاعات!', 'Frotte pour la mousse !', 'झाग बनाने को रगड़ो!', 'Vuốt để tạo bọt!', 'ঘষে ফেনা বানাও!'],
  'tut.snack': ['Drag it to the mouth!', 'Geser ke mulutnya!', '¡Llévalo a la boca!', 'اسحبها إلى فمه!', 'Glisse-la vers la bouche !', 'मुँह तक खींचो!', 'Kéo tới miệng!', 'মুখের কাছে টানো!'],
  'tut.patch': ['Drag it onto the red spot!', 'Geser ke titik merah!', '¡Llévala al punto rojo!', 'اسحبها إلى البقعة الحمراء!', 'Glisse-le sur la tache rouge !', 'लाल जगह पर खींचो!', 'Kéo tới chỗ đỏ!', 'লাল দাগে টানো!'],
  'ui.place.farm': ['Farm Puddle', 'Kubangan Peternakan', 'Charco de la Granja', 'بركة المزرعة', 'Mare de la Ferme', 'खेत का पोखर', 'Vũng Nông Trại', 'খামারের ডোবা'],
  'ui.golden': ['Golden pet!', 'Hewan emas!', '¡Mascota dorada!', 'حيوان ذهبي!', 'Animal doré !', 'सुनहरा दोस्त!', 'Thú vàng!', 'সোনালি বন্ধু!'],
  'praise.yum': ['Yum!', 'Nyam!', '¡Ñam!', 'لذيذ!', 'Miam !', 'स्वादिष्ट!', 'Ngon quá!', 'মজা!'],
  'praise.better': ['All better!', 'Sudah sembuh!', '¡Ya está mejor!', 'أصبح بخير!', 'Tout guéri !', 'ठीक हो गया!', 'Khỏe rồi!', 'সেরে গেছে!'],
  'praise.bubbly': ['So bubbly!', 'Busanya banyak!', '¡Cuánta espuma!', 'فقاعات كثيرة!', 'Plein de mousse !', 'कितना झाग!', 'Nhiều bọt quá!', 'কত ফেনা!'],
  'praise.pop': ['Pop!', 'Plop!', '¡Pop!', 'بوب!', 'Pop !', 'पॉप!', 'Bốp!', 'পপ!'],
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
  'tut.tapBox': ['Tap the box!', 'Ketuk kardusnya!', '¡Toca la caja!', 'اضغط على الصندوق!', 'Touche la boîte !', 'डिब्बे को दबाओ!', 'Chạm vào hộp!', 'বাক্সে চাপো!'],
  'tut.rub': ['Swipe back and forth!', 'Usap bolak-balik!', '¡Desliza de un lado a otro!', 'اسحب ذهاباً وإياباً!', 'Frotte d’avant en arrière !', 'आगे-पीछे घुमाओ!', 'Vuốt qua lại!', 'এদিক-ওদিক ঘষো!'],
  'tut.drag': ['Drag the water over him!', 'Geser air ke badannya!', '¡Arrastra el agua sobre él!', 'اسحب الماء فوقه!', 'Fais glisser l’eau sur lui !', 'पानी उस पर खींचो!', 'Kéo nước lên người bé!', 'জল ওর ওপর টানো!'],
  'tut.look': ['Tap a card!', 'Ketuk satu kartu!', '¡Toca una carta!', 'اضغط على بطاقة!', 'Touche une carte !', 'एक कार्ड दबाओ!', 'Chạm một thẻ!', 'একটা কার্ডে চাপো!'],
  'tut.adopt': ['Tap the hug!', 'Ketuk pelukannya!', '¡Toca el abrazo!', 'اضغط على العناق!', 'Touche le câlin !', 'गले लगने पर दबाओ!', 'Chạm vào cái ôm!', 'আলিঙ্গনে চাপো!'],
  'tut.fluff': ['Swipe over the fur!', 'Usap bulunya!', '¡Desliza sobre el pelo!', 'مرّر إصبعك على الفرو!', 'Glisse sur les poils !', 'फर पर उँगली फेरो!', 'Vuốt lên bộ lông!', 'লোমের ওপর আঙুল বোলাও!'],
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
