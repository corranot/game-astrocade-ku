// Game data tables: rarity colours, economy, mutations, the 30 dino species, upgrades.
// Pure module (no window/document/lib access) - imported by src/main.js and unit-tested in tests/.
const RCOL = ['#c9d2c4', '#3fa9f5', '#b04cff', '#ffb800', '#ff3b5c', '#20e3b2'];
const EGGC = ['#f3ead2', '#8fd0ff', '#d6b8ff', '#ffe07a', '#ff9a9a', '#7ff3d8'];
const EGGS = ['#a0784a', '#2a6fd8', '#7a3fd8', '#d08a00', '#c8203a', '#16a386'];
// economy (x10 of tools/econ_sim.py: idle ~38% of coins, one run ~18 s, first upgrade after ~2 steals)
const RB = [10, 50, 220, 1000, 4500, 20000]; // base value per rarity
const DELIV = 8, HATCHV = 12, PEN = 0.08, UP_R = [0.08, 0.06, 0.04, 0.02, 0.005, 0];
// mutation: [key, mult, chance]
const MUT = [
  ['', 1, 0],
  ['m1', 2, 0.06],
  ['m2', 3, 0.02],
  ['m3', 5, 0.006],
  ['m4', 10, 0.001],
];
// [name, rarity, kind, body, belly, accent]
const SP = [
  ['Stompy', 0, 'rex', '#6cc24a', '#f3e3b3', '#ff9a3c'],
  ['Trikey', 0, 'tri', '#f0a040', '#fde2b0', '#8a5a2b'],
  ['Spiky', 0, 'stego', '#3fb8a8', '#d8f3e8', '#ff6b6b'],
  ['Longo', 0, 'bronto', '#7fb8ff', '#e6f2ff', '#4b6bd8'],
  ['Zippy', 0, 'raptor', '#ffd23f', '#fff3c4', '#ff6b3d'],
  ['Chompo', 1, 'rex', '#2f9e5a', '#d8f5c8', '#ffd23f'],
  ['Frilla', 1, 'tri', '#ff7bb5', '#ffe0ef', '#8a3fd8'],
  ['Plato', 1, 'stego', '#5a8a2a', '#e8f5c0', '#ff7b3c'],
  ['Nessy', 1, 'bronto', '#2fd0c8', '#dffaf7', '#1f6f9a'],
  ['Flappy', 1, 'ptero', '#2fb87a', '#e0ffe8', '#ff8a3c'],
  ['Blaze', 2, 'rex', '#ff5a2e', '#ffe0b0', '#3a1a10'],
  ['Clubby', 2, 'ankylo', '#c08a4a', '#f5e0c0', '#6b4520'],
  ['Hornix', 2, 'tri', '#9a2a1a', '#ffd0a0', '#ffcf33'],
  ['Swoop', 2, 'ptero', '#4a2a2a', '#ff8a3c', '#ffe14a'],
  ['Dashy', 2, 'raptor', '#c84a1a', '#ffd8a0', '#3a1a10'],
  ['Goldtooth', 3, 'rex', '#ffcc33', '#fff2c0', '#b8860b'],
  ['Frostback', 3, 'stego', '#bfe8ff', '#ffffff', '#3fa9f5'],
  ['Thunderneck', 3, 'bronto', '#4a5bd8', '#dfe4ff', '#ffe14a'],
  ['Snowqueen', 3, 'ptero', '#e8f6ff', '#ffffff', '#7fc8ff'],
  ['Ironclub', 3, 'ankylo', '#8e9aa8', '#dfe6ee', '#ff5a2e'],
  ['Gemjaw', 4, 'rex', '#5a2bd8', '#c9b8ff', '#7ff3ff'],
  ['Crystalhorn', 4, 'tri', '#9ff0ff', '#e8fdff', '#ff4fd8'],
  ['Voidwing', 4, 'ptero', '#2a1f4a', '#7a5cff', '#20e3b2'],
  ['Spectra', 4, 'raptor', '#e8f2ff', '#ffffff', '#7a8cff'],
  ['Shardplate', 4, 'stego', '#3a2f6b', '#b8a8ff', '#ff7bd5'],
  ['Cosmo Rex', 5, 'rex', '#1f2a6b', '#5b6cff', '#ffe14a'],
  ['Nebulo', 5, 'bronto', '#5a2bd8', '#ff7bd5', '#7ff3ff'],
  ['Glitchy', 5, 'raptor', '#ff2bd6', '#2bf5ff', '#1a1a2e'],
  ['Aurora', 5, 'ptero', '#20e3b2', '#e0fff8', '#ff7bd5'],
  ['Prism', 5, 'tri', '#ffffff', '#ffd3f5', '#7ff3ff'],
];
// dino names per language (English names are the SP list)
const SPN = {
  id: 'Hentakus|Triki|Duri|Longo|Kilat|Kunyo|Frilla|Plato|Nessi|Kepak|Bara|Gada|Tandukus|Sambar|Lesat|Gigi Emas|Punggung Es|Leher Petir|Ratu Salju|Gada Besi|Rahang Permata|Tanduk Kristal|Sayap Hampa|Spektra|Sisik Kristal|Rex Kosmos|Nebulo|Galat|Aurora|Prisma'.split('|'),
  hi: 'धमधम|ट्राइकी|काँटू|लंबू|फुर्ती|चबाऊ|फ्रिला|प्लेटो|नेस्सी|फड़फड़|ज्वाला|गदा|सींगू|झपट्टा|तेज़ू|सुनहरा दाँत|बर्फ़ पीठ|बिजली गर्दन|हिम रानी|लौह गदा|मणि जबड़ा|क्रिस्टल सींग|शून्य पंख|स्पेक्ट्रा|क्रिस्टल कवच|कॉस्मो रेक्स|नेबुलो|गड़बड़ू|अरोरा|प्रिज़्म'.split('|'),
  vi: 'Dậm Dậm|Tri Tri|Gai Gai|Cổ Dài|Vèo Vèo|Nhai Nhai|Frilla|Plato|Nessy|Vỗ Cánh|Lửa Rực|Chùy Nhỏ|Sừng Nhọn|Bổ Nhào|Lướt Nhanh|Răng Vàng|Lưng Băng|Cổ Sấm|Nữ Hoàng Tuyết|Chùy Sắt|Hàm Ngọc|Sừng Pha Lê|Cánh Hư Không|Quang Phổ|Giáp Pha Lê|Rex Vũ Trụ|Tinh Vân|Nhiễu Nhiễu|Cực Quang|Lăng Kính'.split('|'),
  es: 'Pisotón|Triqui|Pinchito|Longo|Veloz|Mordisco|Frilla|Plato|Nessy|Aletín|Llamarada|Mazito|Cuernix|Picado|Rapidín|Diente de Oro|Lomo Helado|Cuello Trueno|Reina de Nieve|Maza de Hierro|Quijada Gema|Cuerno de Cristal|Ala del Vacío|Espectra|Placa de Cuarzo|Rex Cósmico|Nébulo|Fallito|Aurora|Prisma'.split('|'),
  fr: "Piétinou|Triki|Piquou|Longo|Zoum|Croquou|Frilla|Plato|Nessy|Battou|Flamme|Massou|Cornix|Piqué|Fonceur|Dent d'Or|Dos Givré|Cou Tonnerre|Reine Flocon|Masse de Fer|Mâchoire Gemme|Corne de Cristal|Aile du Néant|Spectra|Plaque de Quartz|Rex Cosmique|Nébulo|Bugou|Aurore|Prisme".split('|'),
  bn: 'ধপধপ|ট্রাইকি|কাঁটু|লম্বু|ফুড়ুৎ|চিবু|ফ্রিলা|প্লেটো|নেসি|ঝাপটু|অগ্নি|মুগুর|শিংকু|ছোঁ|তড়িৎ|সোনাদাঁত|বরফপিঠ|বজ্রগলা|তুষাররানি|লোহামুগুর|রত্নচোয়াল|স্ফটিকশিং|শূন্যডানা|স্পেকট্রা|স্ফটিকবর্ম|কসমো রেক্স|নেবুলো|গ্লিচি|অরোরা|প্রিজম'.split('|'),
  ar: 'دقّاق|تريكي|شوكي|طويل|سريع|قضّام|فريلا|بلاتو|نيسي|رفراف|لهيب|مطرقة|قرنيكس|انقضاض|خاطف|السن الذهبي|ظهر الجليد|عنق الرعد|ملكة الثلج|الهراوة الحديدية|فك الجوهرة|قرن الكريستال|جناح الفراغ|سبكترا|درع الكوارتز|ريكس الكوني|نيبولو|غليتشي|أورورا|منشور'.split('|'),
};
const BIC = ['🌾', '🌴', '🌋', '❄️', '💎', '☁️'],
  MAMAS = [['g0', 'g6'], ['g1', 'g7'], ['g2'], ['g3'], ['g4'], ['g5']]; // mamas per biome (shown in the Index)
const UPG = [
  { k: 'u0', ic: '👟', base: 350, g: 1.27, max: 25 },
  { k: 'u1', ic: '🧺', costs: [2500, 25000, 250000, 2500000], max: 4 },
  { k: 'u2', ic: '🏡', base: 1200, g: 1.55, max: 10 },
  { k: 'u3', ic: '💨', base: 1800, g: 1.9, max: 5 },
];
const upCost = (i, l) => (l >= UPG[i].max ? Infinity : UPG[i].costs ? UPG[i].costs[l] : Math.round((UPG[i].base * Math.pow(UPG[i].g, l)) / 10) * 10);
// Roll a mutation (0 = none, 1..4 = Gold, Diamond, Rainbow, Galaxy) from a uniform q in [0,1).
// luck multiplies every mutation chance (creator setting "Mutation Luck").
function pickMutation(q, luck = 1) {
  let acc = 0;
  for (let k = MUT.length - 1; k >= 1; k--) {
    acc += MUT[k][2] * luck;
    if (q < acc) return k;
  }
  return 0;
}
export { RCOL, EGGC, EGGS, RB, DELIV, HATCHV, PEN, UP_R, MUT, SP, SPN, BIC, MAMAS, UPG, upCost, pickMutation };
