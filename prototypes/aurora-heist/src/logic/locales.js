// Copy for the new first-run cues and tower-share surface only; existing game copy is unchanged.
export function languageCode(...candidates) {
  for (const c of candidates) {
    if (typeof c !== 'string') continue;
    const v = c.toLowerCase();
    if (v.startsWith('ar')) return 'ar';
    if (v.startsWith('id')) return 'id';
    if (v.startsWith('en')) return 'en';
  }
  return 'en';
}

const COPY = {
  en: {
    grab: 'GRAB AN EGG', followBlue: 'Follow the cyan trail', oneMore: 'GRAB ONE MORE', secured: 'EGG SECURED', followHome: 'Follow the orange trail home',
    banked: 'FIRST HAUL BANKED', upgrade: 'Stand on a glowing pad to upgrade', share: '📸 SHARE TOWER',
    shareTitle: 'Aurora Heist: Egg Snatcher', shareBank: (n) => `Banked a wobbling tower of ${n} eggs!`, shareRebirth: 'Reborn with a legendary egg tower!',
    helpStack: 'Bigger stacks attract guards', bankRing: 'Bank at your gold ring to secure your haul',
    music: (on) => `🎵 MUSIC: ${on ? 'ON' : 'OFF'}`, snow: (on) => `❄ SNOW: ${on ? 'ON' : 'OFF'}`, shake: (off) => `📳 SHAKE: ${off ? 'OFF' : 'ON'}`,
    shareBadge: (n) => `HAUL SECURED · ${n} EGGS`, done: 'DONE', padSpeed: 'SPEED', padCapacity: 'CAPACITY', padTurrets: 'TURRETS', padHatch: 'HATCH RARE+', padHatching: 'HATCHING', padCastle: 'ICE CASTLE', max: 'MAX',
  },
  id: {
    grab: 'AMBIL TELUR', followBlue: 'Ikuti jejak biru', oneMore: 'AMBIL SATU LAGI', secured: 'TELUR DIDAPAT', followHome: 'Ikuti jejak oranye pulang',
    banked: 'HASIL PERTAMA DISIMPAN', upgrade: 'Injak pad bercahaya untuk upgrade', share: '📸 BAGIKAN MENARA',
    shareTitle: 'Aurora Heist: Egg Snatcher', shareBank: (n) => `Menara ${n} telur berhasil disimpan!`, shareRebirth: 'Terlahir kembali dengan menara telur legendaris!',
    helpStack: 'Tumpukan besar menarik penjaga', bankRing: 'Simpan di lingkaran emas untuk mengamankan telur',
    music: (on) => `🎵 MUSIK: ${on ? 'NYALA' : 'MATI'}`, snow: (on) => `❄ SALJU: ${on ? 'NYALA' : 'MATI'}`, shake: (off) => `📳 GOYANGAN: ${off ? 'MATI' : 'NYALA'}`,
    shareBadge: (n) => `${n} TELUR TERSIMPAN`, done: 'SELESAI', padSpeed: 'KECEPATAN', padCapacity: 'KAPASITAS', padTurrets: 'TURRET', padHatch: 'TETASKAN LANGKA+', padHatching: 'MENETAS', padCastle: 'KASTIL ES', max: 'MAKS',
  },
  ar: {
    grab: 'التقط بيضة', followBlue: 'اتبع المسار الأزرق', oneMore: 'التقط بيضة أخرى', secured: 'تم أخذ البيضة', followHome: 'اتبع المسار البرتقالي إلى المنزل',
    banked: 'تم إيداع أول غنيمة', upgrade: 'قف على منصة مضيئة للترقية', share: '📸 شارك البرج',
    shareTitle: 'Aurora Heist: Egg Snatcher', shareBank: (n) => `أودعت برجاً متمايلاً من ${n} بيضات!`, shareRebirth: 'ولادة جديدة مع برج بيض أسطوري!',
    helpStack: 'الأكوام الكبيرة تجذب الحراس', bankRing: 'أودع الغنيمة في الحلقة الذهبية',
    music: (on) => `🎵 الموسيقى: ${on ? 'تشغيل' : 'إيقاف'}`, snow: (on) => `❄ الثلج: ${on ? 'تشغيل' : 'إيقاف'}`, shake: (off) => `📳 اهتزاز الكاميرا: ${off ? 'إيقاف' : 'تشغيل'}`,
    shareBadge: (n) => `${n} بيضات مؤمّنة`, done: 'تم', padSpeed: 'السرعة', padCapacity: 'السعة', padTurrets: 'الأبراج', padHatch: 'فقس نادر+', padHatching: 'يفقس', padCastle: 'قلعة الجليد', max: 'الحد الأقصى',
  },
};

export function copyFor(lang, key, ...args) {
  const set = COPY[lang] || COPY.en;
  const value = set[key] ?? COPY.en[key];
  return typeof value === 'function' ? value(...args) : value;
}
