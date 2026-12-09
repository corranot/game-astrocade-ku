/**
 * Floor is Lava — UI strings in 8 languages (en, id, ar, es, fr, vi, hi, bn).
 * Arabic keeps the same layout; only text runs right-to-left.
 */
const S = {
  en: { o_blue: 'Blue Bear', o_pink: 'Pink Bunny', o_mint: 'Mint Frog', o_gold: 'Star Cat', o_purple: 'Dream Dino', why: 'The lava caught you! Jump sooner and keep moving.', rush: 'Lava Rush', rushScore: 'Lava Rush: {n} cushions!', level: 'Level', stars: 'Stars', coins: 'Coins', pajamas: 'Pajamas', settings: 'Settings', jump: 'JUMP',
    goTrophy: 'Jump to the trophy!', noLava: "Don't touch the lava!", rising: 'The lava is rising! Hurry!', ouch: 'OUCH! HOT HOT!',
    madeIt: 'You made it!', cleared: 'Level {n} cleared!', next: 'Next Level', again: 'Play Again', share: 'Share',
    fMove: 'Drag here to move', fJump: 'Tap JUMP to hop!', fStar: 'Grab the stars!', fTrophy: 'Reach the trophy!', skip: 'Skip tutorial',
    close: 'Close', gift: 'Daily Gift!', claim: 'Claim', soundOn: 'Sound: On', soundOff: 'Sound: Off', reset: 'Reset progress',
    resetSure: 'Tap again to reset', wearing: 'Wearing', wear: 'Wear', missions: 'Missions', mStars: 'Grab {n} stars',
    mLevels: 'Clear {n} levels', mJumps: 'Jump {n} times', done: 'Done!' },
  id: { o_blue: 'Beruang Biru', o_pink: 'Kelinci Pink', o_mint: 'Katak Mint', o_gold: 'Kucing Bintang', o_purple: 'Dino Mimpi', why: 'Lava menangkapmu! Lompat lebih cepat dan terus bergerak.', rush: 'Lava Rush', rushScore: 'Lava Rush: {n} bantal!', level: 'Level', stars: 'Bintang', coins: 'Koin', pajamas: 'Piyama', settings: 'Setelan', jump: 'LOMPAT',
    goTrophy: 'Lompat ke piala!', noLava: 'Jangan sentuh lava!', rising: 'Lava naik! Cepat!', ouch: 'ADUH! PANAS!',
    madeIt: 'Berhasil!', cleared: 'Level {n} selesai!', next: 'Level Berikut', again: 'Main Lagi', share: 'Bagikan',
    fMove: 'Geser di sini untuk jalan', fJump: 'Tap LOMPAT!', fStar: 'Ambil bintangnya!', fTrophy: 'Capai pialanya!', skip: 'Lewati tutorial',
    close: 'Tutup', gift: 'Hadiah Harian!', claim: 'Ambil', soundOn: 'Suara: Nyala', soundOff: 'Suara: Mati', reset: 'Reset progres',
    resetSure: 'Tap lagi untuk reset', wearing: 'Dipakai', wear: 'Pakai', missions: 'Misi', mStars: 'Ambil {n} bintang',
    mLevels: 'Selesaikan {n} level', mJumps: 'Lompat {n} kali', done: 'Selesai!' },
  ar: { o_blue: 'الدب الأزرق', o_pink: 'الأرنب الوردي', o_mint: 'الضفدع النعناعي', o_gold: 'قطة النجوم', o_purple: 'ديناصور الأحلام', why: 'أمسكتك الحمم! اقفز أبكر واستمر بالحركة.', rush: 'سباق الحمم', rushScore: 'سباق الحمم: {n} وسائد!', level: 'المستوى', stars: 'نجوم', coins: 'عملات', pajamas: 'بيجامات', settings: 'الإعدادات', jump: 'اقفز',
    goTrophy: 'اقفز إلى الكأس!', noLava: 'لا تلمس الحمم!', rising: 'الحمم ترتفع! أسرع!', ouch: 'آي! ساخن!',
    madeIt: 'لقد نجحت!', cleared: 'تم المستوى {n}!', next: 'المستوى التالي', again: 'العب مجددًا', share: 'شارك',
    fMove: 'اسحب هنا للتحرك', fJump: 'اضغط اقفز!', fStar: 'اجمع النجوم!', fTrophy: 'اصل إلى الكأس!', skip: 'تخطي الشرح',
    close: 'إغلاق', gift: 'هدية يومية!', claim: 'استلم', soundOn: 'الصوت: تشغيل', soundOff: 'الصوت: إيقاف', reset: 'إعادة التقدم',
    resetSure: 'اضغط مجددًا للإعادة', wearing: 'ترتديه', wear: 'ارتدِ', missions: 'المهام', mStars: 'اجمع {n} نجوم',
    mLevels: 'أنهِ {n} مستويات', mJumps: 'اقفز {n} مرة', done: 'تم!' },
  es: { o_blue: 'Oso Azul', o_pink: 'Conejita Rosa', o_mint: 'Rana Menta', o_gold: 'Gato Estrella', o_purple: 'Dino Sueño', why: '¡La lava te atrapó! Salta antes y no pares.', rush: 'Carrera de lava', rushScore: '¡Carrera: {n} cojines!', level: 'Nivel', stars: 'Estrellas', coins: 'Monedas', pajamas: 'Pijamas', settings: 'Ajustes', jump: 'SALTA',
    goTrophy: '¡Salta al trofeo!', noLava: '¡No toques la lava!', rising: '¡La lava sube! ¡Rápido!', ouch: '¡AY! ¡QUEMA!',
    madeIt: '¡Lo lograste!', cleared: '¡Nivel {n} superado!', next: 'Siguiente', again: 'Otra vez', share: 'Compartir',
    fMove: 'Arrastra aquí para moverte', fJump: '¡Toca SALTA!', fStar: '¡Atrapa las estrellas!', fTrophy: '¡Llega al trofeo!', skip: 'Saltar tutorial',
    close: 'Cerrar', gift: '¡Regalo diario!', claim: 'Reclamar', soundOn: 'Sonido: Sí', soundOff: 'Sonido: No', reset: 'Borrar progreso',
    resetSure: 'Toca otra vez', wearing: 'Puesto', wear: 'Poner', missions: 'Misiones', mStars: 'Atrapa {n} estrellas',
    mLevels: 'Supera {n} niveles', mJumps: 'Salta {n} veces', done: '¡Hecho!' },
  fr: { o_blue: 'Ours Bleu', o_pink: 'Lapin Rose', o_mint: 'Grenouille Menthe', o_gold: 'Chat Étoile', o_purple: 'Dino Rêve', why: 'La lave t\'a eu ! Saute plus tôt et avance.', rush: 'Course de lave', rushScore: 'Course : {n} coussins !', level: 'Niveau', stars: 'Étoiles', coins: 'Pièces', pajamas: 'Pyjamas', settings: 'Réglages', jump: 'SAUTE',
    goTrophy: 'Saute vers le trophée !', noLava: 'Ne touche pas la lave !', rising: 'La lave monte ! Vite !', ouch: 'AÏE ! ÇA BRÛLE !',
    madeIt: 'Tu as réussi !', cleared: 'Niveau {n} réussi !', next: 'Niveau suivant', again: 'Rejouer', share: 'Partager',
    fMove: 'Glisse ici pour bouger', fJump: 'Touche SAUTE !', fStar: 'Attrape les étoiles !', fTrophy: 'Atteins le trophée !', skip: 'Passer le tuto',
    close: 'Fermer', gift: 'Cadeau du jour !', claim: 'Prendre', soundOn: 'Son : Oui', soundOff: 'Son : Non', reset: 'Effacer la partie',
    resetSure: 'Touche encore', wearing: 'Porté', wear: 'Porter', missions: 'Missions', mStars: 'Attrape {n} étoiles',
    mLevels: 'Réussis {n} niveaux', mJumps: 'Saute {n} fois', done: 'Fait !' },
  vi: { o_blue: 'Gấu Xanh', o_pink: 'Thỏ Hồng', o_mint: 'Ếch Bạc Hà', o_gold: 'Mèo Ngôi Sao', o_purple: 'Khủng Long Mơ', why: 'Dung nham bắt kịp! Nhảy sớm hơn và đi tiếp.', rush: 'Đua dung nham', rushScore: 'Đua: {n} gối!', level: 'Màn', stars: 'Sao', coins: 'Xu', pajamas: 'Đồ ngủ', settings: 'Cài đặt', jump: 'NHẢY',
    goTrophy: 'Nhảy tới cúp!', noLava: 'Đừng chạm dung nham!', rising: 'Dung nham dâng! Nhanh lên!', ouch: 'ÁI! NÓNG QUÁ!',
    madeIt: 'Bạn làm được rồi!', cleared: 'Qua màn {n}!', next: 'Màn tiếp', again: 'Chơi lại', share: 'Chia sẻ',
    fMove: 'Kéo ở đây để đi', fJump: 'Chạm NHẢY!', fStar: 'Nhặt sao nào!', fTrophy: 'Tới chỗ cúp!', skip: 'Bỏ qua',
    close: 'Đóng', gift: 'Quà mỗi ngày!', claim: 'Nhận', soundOn: 'Âm thanh: Bật', soundOff: 'Âm thanh: Tắt', reset: 'Xóa tiến độ',
    resetSure: 'Chạm lần nữa', wearing: 'Đang mặc', wear: 'Mặc', missions: 'Nhiệm vụ', mStars: 'Nhặt {n} sao',
    mLevels: 'Qua {n} màn', mJumps: 'Nhảy {n} lần', done: 'Xong!' },
  hi: { o_blue: 'नीला भालू', o_pink: 'गुलाबी खरगोश', o_mint: 'पुदीना मेंढक', o_gold: 'तारा बिल्ली', o_purple: 'सपना डायनो', why: 'लावा ने पकड़ लिया! जल्दी कूदो, चलते रहो।', rush: 'लावा रश', rushScore: 'लावा रश: {n} तकिए!', level: 'लेवल', stars: 'तारे', coins: 'सिक्के', pajamas: 'पजामे', settings: 'सेटिंग्स', jump: 'कूदो',
    goTrophy: 'ट्रॉफी तक कूदो!', noLava: 'लावा मत छूना!', rising: 'लावा ऊपर आ रहा है! जल्दी!', ouch: 'आउच! गरम!',
    madeIt: 'तुमने कर दिखाया!', cleared: 'लेवल {n} पूरा!', next: 'अगला लेवल', again: 'फिर खेलो', share: 'शेयर',
    fMove: 'चलने के लिए यहाँ खींचो', fJump: 'कूदो दबाओ!', fStar: 'तारे पकड़ो!', fTrophy: 'ट्रॉफी तक पहुँचो!', skip: 'ट्यूटोरियल छोड़ो',
    close: 'बंद करो', gift: 'रोज़ का तोहफ़ा!', claim: 'लो', soundOn: 'आवाज़: चालू', soundOff: 'आवाज़: बंद', reset: 'प्रगति रीसेट',
    resetSure: 'फिर से दबाओ', wearing: 'पहना है', wear: 'पहनो', missions: 'मिशन', mStars: '{n} तारे पकड़ो',
    mLevels: '{n} लेवल पूरे करो', mJumps: '{n} बार कूदो', done: 'हो गया!' },
  bn: { o_blue: 'নীল ভালুক', o_pink: 'গোলাপি খরগোশ', o_mint: 'পুদিনা ব্যাঙ', o_gold: 'তারা বিড়াল', o_purple: 'স্বপ্ন ডাইনো', why: 'লাভা ধরে ফেলল! আগে লাফাও, চলতে থাকো।', rush: 'লাভা রাশ', rushScore: 'লাভা রাশ: {n}টি বালিশ!', level: 'লেভেল', stars: 'তারা', coins: 'কয়েন', pajamas: 'পাজামা', settings: 'সেটিংস', jump: 'লাফ',
    goTrophy: 'ট্রফির দিকে লাফাও!', noLava: 'লাভা ছুঁয়ো না!', rising: 'লাভা উঠছে! তাড়াতাড়ি!', ouch: 'উফ! গরম!',
    madeIt: 'তুমি পেরেছ!', cleared: 'লেভেল {n} শেষ!', next: 'পরের লেভেল', again: 'আবার খেলো', share: 'শেয়ার',
    fMove: 'চলতে এখানে টানো', fJump: 'লাফ চাপো!', fStar: 'তারা ধরো!', fTrophy: 'ট্রফিতে পৌঁছাও!', skip: 'টিউটোরিয়াল বাদ',
    close: 'বন্ধ', gift: 'আজকের উপহার!', claim: 'নাও', soundOn: 'শব্দ: চালু', soundOff: 'শব্দ: বন্ধ', reset: 'অগ্রগতি রিসেট',
    resetSure: 'আবার চাপো', wearing: 'পরা আছে', wear: 'পরো', missions: 'মিশন', mStars: '{n}টি তারা ধরো',
    mLevels: '{n}টি লেভেল শেষ করো', mJumps: '{n} বার লাফাও', done: 'হয়ে গেছে!' },
};

/** Round-mode strings (pick a room, climb, survive). */
const S2 = {
  en: { lasted: 'You lasted {n} s!', rBed: 'Bedroom', rToy: 'Toy Room', pickRoom: 'Pick a Room!', climb: 'Climb higher! Lava in {n}', rising2: 'The lava is rising!', safe: 'Safe! Stay up high!', survived: 'You survived!', caught: 'The lava got you!', whyLose: 'Climb before the timer ends. Follow the arrow!', roundN: 'Round {n}', left: '{n} kids left', nextRound: 'Next Round', alive: 'Alive', fClimb: 'Follow the arrow and climb!', fSurvive: 'Stay above the lava!', mLevels: 'Survive {n} rounds', mStars: 'Grab {n} stars' },
  id: { lasted: 'Bertahan {n} detik!', rBed: 'Kamar Tidur', rToy: 'Ruang Mainan', pickRoom: 'Pilih Ruangan!', climb: 'Naik lebih tinggi! Lava {n}', rising2: 'Lava naik!', safe: 'Aman! Tetap di atas!', survived: 'Kamu selamat!', caught: 'Kena lava!', whyLose: 'Naik sebelum waktu habis. Ikuti panahnya!', roundN: 'Ronde {n}', left: 'Sisa {n} anak', nextRound: 'Ronde Berikut', alive: 'Hidup', fClimb: 'Ikuti panah dan memanjat!', fSurvive: 'Tetap di atas lava!', mLevels: 'Selamat {n} ronde', mStars: 'Ambil {n} bintang' },
  ar: { lasted: 'صمدت {n} ث!', rBed: 'غرفة النوم', rToy: 'غرفة الألعاب', pickRoom: 'اختر غرفة!', climb: 'اصعد أعلى! الحمم بعد {n}', rising2: 'الحمم ترتفع!', safe: 'آمن! ابقَ في الأعلى!', survived: 'لقد نجوت!', caught: 'أمسكتك الحمم!', whyLose: 'اصعد قبل انتهاء الوقت. اتبع السهم!', roundN: 'الجولة {n}', left: 'بقي {n} أطفال', nextRound: 'الجولة التالية', alive: 'أحياء', fClimb: 'اتبع السهم واصعد!', fSurvive: 'ابقَ فوق الحمم!', mLevels: 'انجُ في {n} جولات', mStars: 'اجمع {n} نجوم' },
  es: { lasted: '¡Aguantaste {n} s!', rBed: 'Dormitorio', rToy: 'Cuarto de juegos', pickRoom: '¡Elige un cuarto!', climb: '¡Sube más! Lava en {n}', rising2: '¡La lava sube!', safe: '¡A salvo! ¡Quédate arriba!', survived: '¡Sobreviviste!', caught: '¡La lava te atrapó!', whyLose: 'Sube antes de que acabe el tiempo. ¡Sigue la flecha!', roundN: 'Ronda {n}', left: 'Quedan {n}', nextRound: 'Siguiente ronda', alive: 'Vivos', fClimb: '¡Sigue la flecha y sube!', fSurvive: '¡Quédate sobre la lava!', mLevels: 'Sobrevive {n} rondas', mStars: 'Toma {n} estrellas' },
  fr: { lasted: 'Tenu {n} s !', rBed: 'Chambre', rToy: 'Salle de jeux', pickRoom: 'Choisis une pièce !', climb: 'Grimpe ! Lave dans {n}', rising2: 'La lave monte !', safe: 'Sauvé ! Reste en haut !', survived: 'Tu as survécu !', caught: 'La lave t’a eu !', whyLose: 'Grimpe avant la fin du temps. Suis la flèche !', roundN: 'Manche {n}', left: 'Encore {n}', nextRound: 'Manche suivante', alive: 'En vie', fClimb: 'Suis la flèche et grimpe !', fSurvive: 'Reste au-dessus de la lave !', mLevels: 'Survis à {n} manches', mStars: 'Prends {n} étoiles' },
  vi: { lasted: 'Trụ được {n} giây!', rBed: 'Phòng ngủ', rToy: 'Phòng đồ chơi', pickRoom: 'Chọn phòng!', climb: 'Leo cao hơn! Dung nham sau {n}', rising2: 'Dung nham đang dâng!', safe: 'An toàn! Ở trên cao!', survived: 'Bạn sống sót!', caught: 'Dung nham bắt được bạn!', whyLose: 'Leo lên trước khi hết giờ. Đi theo mũi tên!', roundN: 'Vòng {n}', left: 'Còn {n} bạn', nextRound: 'Vòng tiếp', alive: 'Còn sống', fClimb: 'Theo mũi tên và leo lên!', fSurvive: 'Ở trên dung nham!', mLevels: 'Sống sót {n} vòng', mStars: 'Lấy {n} ngôi sao' },
  hi: { lasted: '{n} सेकंड टिके!', rBed: 'बेडरूम', rToy: 'खिलौना कमरा', pickRoom: 'कमरा चुनो!', climb: 'ऊपर चढ़ो! लावा {n} में', rising2: 'लावा बढ़ रहा है!', safe: 'सुरक्षित! ऊपर रहो!', survived: 'तुम बच गए!', caught: 'लावा ने पकड़ लिया!', whyLose: 'समय खत्म होने से पहले चढ़ो। तीर के पीछे चलो!', roundN: 'राउंड {n}', left: '{n} बच्चे बचे', nextRound: 'अगला राउंड', alive: 'ज़िंदा', fClimb: 'तीर के पीछे चढ़ो!', fSurvive: 'लावा से ऊपर रहो!', mLevels: '{n} राउंड बचो', mStars: '{n} तारे लो' },
  bn: { lasted: '{n} সেকেন্ড টিকেছ!', rBed: 'শোবার ঘর', rToy: 'খেলনা ঘর', pickRoom: 'ঘর বাছো!', climb: 'আরও উঠো! লাভা {n}', rising2: 'লাভা উঠছে!', safe: 'নিরাপদ! উপরে থাকো!', survived: 'তুমি বেঁচে গেছ!', caught: 'লাভা ধরে ফেলেছে!', whyLose: 'সময় শেষের আগে উঠো। তীর অনুসরণ করো!', roundN: 'রাউন্ড {n}', left: '{n} জন বাকি', nextRound: 'পরের রাউন্ড', alive: 'জীবিত', fClimb: 'তীর ধরে উঠো!', fSurvive: 'লাভার উপরে থাকো!', mLevels: '{n} রাউন্ড বাঁচো', mStars: '{n}টি তারা ধরো' },
};
for (const l in S2) Object.assign(S[l], S2[l]);

/** Pick the player's language (?lang= override for tests), fallback English. */
export const LANG = (() => {
  const q = new URLSearchParams(location.search).get('lang');
  const l = (q || navigator.language || 'en').slice(0, 2).toLowerCase();
  return S[l] ? l : 'en';
})();

/** Translate key with {n} substitution. */
export function t(key, n) {
  const s = (S[LANG][key] ?? S.en[key] ?? key);
  return n == null ? s : s.replace('{n}', String(n));
}

/** Fill every [data-t] element and mark RTL text (layout stays LTR). */
export function applyStrings(root = document) {
  for (const el of root.querySelectorAll('[data-t]')) el.textContent = t(el.dataset.t);
  if (LANG === 'ar') document.body.classList.add('txt-rtl');
  document.documentElement.lang = LANG;
}
