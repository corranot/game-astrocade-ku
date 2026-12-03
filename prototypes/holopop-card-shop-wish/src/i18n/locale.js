// LocaleManager: 8 languages (en, id, es, fr, ar [RTL], vi, hi, bn) for the few UI words the game shows.
// Pure module — the language is chosen by the shell via setLanguage().

const S = {
  en: {
    free: 'FREE', new: 'NEW', vip7: '7-Day VIP', max: 'MAX', top: 'Top Collectors', you: 'You', empty: 'No scores yet',
    tiers: ['Matte', 'Frame Break', '3D Depth', 'Alive FX', 'Rainbow Foil', 'Mythic Gold'],
    series: ['Pocket Paws', 'Crystal Dinos', 'Sky Dragons', 'Toybox Mechas', 'Cosmic Legends', 'Candy Kingdom'],
    missions: 'Daily Missions', welcome: 'Welcome back!', hot: 'HOT',
    shareTitle: 'My HoloPop showcase!', shareDesc: 'Come see my holo cards and beat my Collector Power!', shareText: 'Check out my card shop! ✨',
  },
  id: {
    free: 'GRATIS', new: 'BARU', vip7: 'VIP 7 Hari', max: 'MAKS', top: 'Kolektor Top', you: 'Kamu', empty: 'Belum ada skor',
    tiers: ['Kertas Matte', 'Frame Break', 'Kedalaman 3D', 'Efek Hidup', 'Foil Pelangi', 'Emas Mythic'],
    series: ['Kaki Mungil', 'Dino Kristal', 'Naga Langit', 'Robot Mainan', 'Legenda Kosmik', 'Kerajaan Permen'],
    missions: 'Misi Harian', welcome: 'Selamat datang kembali!', hot: 'LARIS',
    shareTitle: 'Etalase HoloPop-ku!', shareDesc: 'Lihat kartu holo-ku dan kalahkan Collector Power-ku!', shareText: 'Lihat toko kartuku! ✨',
  },
  es: {
    free: 'GRATIS', new: 'NUEVA', vip7: 'VIP 7 días', max: 'MÁX', top: 'Mejores coleccionistas', you: 'Tú', empty: 'Aún no hay puntos',
    tiers: ['Mate', 'Rompe Marco', 'Profundidad 3D', 'Efecto Vivo', 'Foil Arcoíris', 'Oro Mítico'],
    series: ['Patitas', 'Dinos de Cristal', 'Dragones del Cielo', 'Mechas Juguete', 'Leyendas Cósmicas', 'Reino de Dulces'],
    missions: 'Misiones diarias', welcome: '¡Bienvenido de nuevo!', hot: 'TOP',
    shareTitle: '¡Mi vitrina HoloPop!', shareDesc: '¡Mira mis cartas holo y supera mi Poder Coleccionista!', shareText: '¡Mira mi tienda de cartas! ✨',
  },
  fr: {
    free: 'GRATUIT', new: 'NOUVEAU', vip7: 'VIP 7 jours', max: 'MAX', top: 'Top collectionneurs', you: 'Toi', empty: 'Pas encore de score',
    tiers: ['Mat', 'Hors Cadre', 'Profondeur 3D', 'Effet Vivant', 'Foil Arc-en-ciel', 'Or Mythique'],
    series: ['Petites Pattes', 'Dinos Cristal', 'Dragons du Ciel', 'Méchas Jouets', 'Légendes Cosmiques', 'Royaume Bonbon'],
    missions: 'Missions du jour', welcome: 'Bon retour !', hot: 'TOP',
    shareTitle: 'Ma vitrine HoloPop !', shareDesc: 'Viens voir mes cartes holo et bats mon Pouvoir de Collection !', shareText: 'Regarde ma boutique de cartes ! ✨',
  },
  ar: {
    free: 'مجاني', new: 'جديد', vip7: 'VIP ٧ أيام', max: 'الأقصى', top: 'أفضل الجامعين', you: 'أنت', empty: 'لا نتائج بعد',
    tiers: ['مطفي', 'كسر الإطار', 'عمق ثلاثي', 'تأثير حي', 'قوس قزح', 'ذهب أسطوري'],
    series: ['كفوف صغيرة', 'ديناصورات الكريستال', 'تنانين السماء', 'روبوتات الألعاب', 'أساطير الكون', 'مملكة الحلوى'],
    missions: 'مهام يومية', welcome: '!مرحبًا بعودتك', hot: 'رائج',
    shareTitle: 'واجهة HoloPop الخاصة بي!', shareDesc: 'تعال وشاهد بطاقاتي اللامعة وتفوّق على قوتي!', shareText: 'شاهد متجر بطاقاتي! ✨',
  },
  vi: {
    free: 'MIỄN PHÍ', new: 'MỚI', vip7: 'VIP 7 ngày', max: 'TỐI ĐA', top: 'Nhà sưu tầm hàng đầu', you: 'Bạn', empty: 'Chưa có điểm',
    tiers: ['Mờ', 'Phá Khung', 'Chiều Sâu 3D', 'Hiệu Ứng Sống', 'Lá Cầu Vồng', 'Vàng Huyền Thoại'],
    series: ['Bàn Chân Nhỏ', 'Khủng Long Pha Lê', 'Rồng Bầu Trời', 'Robot Đồ Chơi', 'Huyền Thoại Vũ Trụ', 'Vương Quốc Kẹo'],
    missions: 'Nhiệm vụ hằng ngày', welcome: 'Chào mừng trở lại!', hot: 'HOT',
    shareTitle: 'Tủ trưng bày HoloPop của tôi!', shareDesc: 'Xem thẻ holo của tôi và vượt Sức Mạnh Sưu Tầm của tôi!', shareText: 'Xem cửa hàng thẻ của tôi! ✨',
  },
  hi: {
    free: 'मुफ़्त', new: 'नया', vip7: '7-दिन VIP', max: 'अधिकतम', top: 'टॉप संग्राहक', you: 'आप', empty: 'अभी कोई स्कोर नहीं',
    tiers: ['मैट', 'फ्रेम ब्रेक', '3D गहराई', 'जीवंत FX', 'इंद्रधनुष फ़ॉइल', 'मिथिक गोल्ड'],
    series: ['नन्हे पंजे', 'क्रिस्टल डायनो', 'आकाश ड्रैगन', 'खिलौना रोबोट', 'ब्रह्मांड के दिग्गज', 'कैंडी साम्राज्य'],
    missions: 'दैनिक मिशन', welcome: 'फिर से स्वागत है!', hot: 'हॉट',
    shareTitle: 'मेरा HoloPop शोकेस!', shareDesc: 'मेरे होलो कार्ड देखो और मेरी कलेक्टर पावर को हराओ!', shareText: 'मेरी कार्ड दुकान देखो! ✨',
  },
  bn: {
    free: 'ফ্রি', new: 'নতুন', vip7: '৭ দিনের VIP', max: 'সর্বোচ্চ', top: 'সেরা সংগ্রাহক', you: 'তুমি', empty: 'এখনো স্কোর নেই',
    tiers: ['ম্যাট', 'ফ্রেম ব্রেক', '3D গভীরতা', 'জীবন্ত FX', 'রংধনু ফয়েল', 'মিথিক সোনা'],
    series: ['ছোট্ট থাবা', 'ক্রিস্টাল ডাইনো', 'আকাশের ড্রাগন', 'খেলনা রোবট', 'মহাজাগতিক কিংবদন্তি', 'ক্যান্ডি রাজ্য'],
    missions: 'দৈনিক মিশন', welcome: 'আবার স্বাগতম!', hot: 'হট',
    shareTitle: 'আমার HoloPop শোকেস!', shareDesc: 'আমার হলো কার্ড দেখো আর আমার কালেক্টর পাওয়ার হারাও!', shareText: 'আমার কার্ডের দোকান দেখো! ✨',
  },
};

export const LANGUAGES = Object.keys(S);
let lang = 'en';

/** Picks a supported language from a BCP-47 tag; unknown tags fall back to 'en'. */
export function resolveLanguage(tag) {
  const base = String(tag || '').toLowerCase().split(/[-_]/)[0];
  return S[base] ? base : 'en';
}

export function setLanguage(tag) {
  lang = resolveLanguage(tag);
  return lang;
}
export function getLanguage() {
  return lang;
}
export function isRtl() {
  return lang === 'ar';
}

export function t(key) {
  const v = S[lang][key];
  return v === undefined ? S.en[key] : v;
}
export function tierName(tier) {
  return tier >= 1 && tier <= 6 ? S[lang].tiers[tier - 1] : '';
}
export function seriesName(sid) {
  return S[lang].series[sid] || S.en.series[sid];
}
export function allStrings(code) {
  return S[code];
}
