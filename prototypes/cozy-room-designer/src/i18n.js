// I18N: 8 languages (Arabic RTL). Exposes window.I18N for the UI.
/* ===================== I18N (7 bahasa, Arab RTL, 6 tombol swap) ===================== */
window.I18N = (function () {
  const LANGS = ['en', 'id', 'hi', 'vi', 'es', 'bn', 'ar', 'fr'];
  const NATIVE = {
    en: 'English',
    id: 'Indonesia',
    hi: 'हिन्दी',
    vi: 'Tiếng Việt',
    es: 'Español',
    bn: 'বাংলা',
    ar: 'العربية',
    fr: 'Français',
  };
  const NOUN_FIRST = { id: 1, vi: 1, es: 1, ar: 1, fr: 1 };
  const CASED = { en: 1, id: 1, vi: 1, es: 1, fr: 1 };
  const RAW_DICT = `Drag it into the room|Seret ke dalam ruangan|इसे कमरे में खींचें|Kéo vào phòng|Arrástralo a la habitación|এটা ঘরে টেনে আনো|اسحبها إلى الغرفة|Glisse-le dans la pièce
Your first guest!|Tamu pertamamu!|तुम्हारा पहला मेहमान!|Vị khách đầu tiên!|¡Tu primer invitado!|তোমার প্রথম অতিথি!|ضيفك الأول!|Ton premier invité !
Place 2 on the floor and 1 on the wall|Taruh 2 di lantai dan 1 di dinding|2 फ़र्श पर और 1 दीवार पर रखो|Đặt 2 món trên sàn và 1 món trên tường|Pon 2 en el suelo y 1 en la pared|মেঝেতে 2টি আর দেয়ালে 1টি রাখো|ضع 2 على الأرض و1 على الجدار|Mets 2 au sol et 1 au mur
Skip|Lewati|छोड़ें|Bỏ qua|Saltar|বাদ দাও|تخطٍّ|Passer
Share|Bagikan|शेयर|Chia sẻ|Compartir|শেয়ার|مشاركة|Partager
Star milestone!|Pencapaian bintang!|स्टार माइलस्टोन!|Cột mốc sao!|¡Hito de estrellas!|তারার মাইলফলক!|إنجاز النجوم!|Palier d'étoiles !
Undo|Urungkan|पूर्ववत|Hoàn tác|Deshacer|পূর্বাবস্থা|تراجع|Annuler
Redo|Ulangi|फिर से करें|Làm lại|Rehacer|আবার করো|إعادة|Refaire
Inspiration|Inspirasi|प्रेरणा|Cảm hứng|Inspiración|অনুপ্রেরণা|إلهام|Inspiration
Tidy up|Rapikan|सजाओ|Dọn dẹp|Ordenar|গুছিয়ে নাও|رتّب|Ranger
build me a room|buatkan ruangan|मेरे लिए कमरा बनाओ|xây phòng cho tôi|créame una habitación|আমার জন্য একটা ঘর বানাও|اصنع لي غرفة|crée-moi une pièce
Photo mode|Mode foto|फ़ोटो मोड|Chế độ ảnh|Modo foto|ছবি মোড|وضع التصوير|Mode photo
My designs|Desainku|मेरे डिज़ाइन|Thiết kế của tôi|Mis diseños|আমার ডিজাইন|تصاميمي|Mes déco
Clear room|Kosongkan ruangan|कमरा खाली करें|Dọn trống phòng|Vaciar habitación|ঘর খালি করো|أفرغ الغرفة|Vider la pièce
Sound on/off|Suara nyala/mati|आवाज़ चालू/बंद|Bật/tắt âm|Sonido sí/no|শব্দ চালু/বন্ধ|تشغيل/إيقاف الصوت|Son oui/non
Zoom out|Perkecil|छोटा करें|Thu nhỏ|Alejar|ছোট করো|تصغير|Dézoomer
Zoom in|Perbesar|बड़ा करें|Phóng to|Acercar|বড় করো|تكبير|Zoomer
Drag a piece from below into the room|Seret perabot dari bawah ke ruangan|नीचे से कोई चीज़ कमरे में खींचें|Kéo đồ từ bên dưới vào phòng|Arrastra un mueble desde abajo a la habitación|নিচ থেকে একটা জিনিস টেনে ঘরে রাখো|اسحب قطعة من الأسفل إلى الغرفة|Glisse un meuble d'en bas dans la pièce
Inspiration Card|Kartu Inspirasi|प्रेरणा कार्ड|Thẻ cảm hứng|Carta de inspiración|অনুপ্রেরণা কার্ড|بطاقة إلهام|Carte inspiration
Cosy up the floor and keep the lights low.|Bikin lantai nyaman dan redupkan lampunya.|फ़र्श को आरामदायक बनाओ और रोशनी धीमी रखो।|Làm sàn thật ấm cúng và giữ đèn dịu.|Haz el suelo acogedor y deja la luz tenue.|মেঝেটা আরামদায়ক করো আর আলো কম রাখো।|اجعل الأرضية دافئة وخفّف الإضاءة.|Sol douillet et lumière tamisée.
Build It|Bangun|बनाओ|Xây ngay|Construir|বানাও|ابنِها|Construire
Look|Tampilan|लुक|Phong cách|Estilo|লুক|المظهر|Style
Got it|Siap|ठीक है|Đã hiểu|Entendido|বুঝেছি|فهمت|Compris
Maybe later|Nanti saja|शायद बाद में|Để sau|Quizás luego|পরে|ربما لاحقًا|Plus tard
Rotate|Putar|घुमाएँ|Xoay|Girar|ঘোরাও|تدوير|Tourner
Recolor|Ganti warna|रंग बदलें|Đổi màu|Cambiar color|রং বদলাও|تغيير اللون|Couleur
Duplicate|Gandakan|कॉपी करें|Nhân đôi|Duplicar|কপি করো|تكرار|Dupliquer
Remove|Hapus|हटाएँ|Xóa|Quitar|সরাও|إزالة|Retirer
Furniture Picks|Pilihan Perabot|फ़र्नीचर चुनिंदा|Đồ nội thất chọn lọc|Muebles elegidos|আসবাবের বাছাই|قطع أثاث مختارة|Meubles choisis
New Picks|Pilihan Baru|नए चुनिंदा|Gợi ý mới|Nuevas ideas|নতুন বাছাই|اختيارات جديدة|Nouveautés
New picks|Pilihan baru|नए चुनिंदा|Gợi ý mới|Nuevas ideas|নতুন বাছাই|اختيارات جديدة|Nouveautés
Frame|Bingkai|फ़्रेम|Khung|Marco|ফ্রেম|إطار|Cadre
Filter|Filter|फ़िल्टर|Bộ lọc|Filtro|ফিল্টার|فلتر|Filtre
Stickers|Stiker|स्टिकर|Nhãn dán|Pegatinas|স্টিকার|ملصقات|Stickers
Caption|Keterangan|कैप्शन|Chú thích|Texto|ক্যাপশন|تعليق|Texte
Save photo|Simpan foto|फ़ोटो सेव करें|Lưu ảnh|Guardar foto|ছবি সেভ করো|حفظ الصورة|Garder photo
Photo album|Album foto|फ़ोटो एल्बम|Album ảnh|Álbum de fotos|ফটো অ্যালবাম|ألبوم الصور|Album photo
Photo Album|Album Foto|फ़ोटो एल्बम|Album ảnh|Álbum de fotos|ফটো অ্যালবাম|ألبوم الصور|Album photo
Close|Tutup|बंद करें|Đóng|Cerrar|বন্ধ করো|إغلاق|Fermer
Clear Room?|Kosongkan Ruangan?|कमरा खाली करें?|Dọn trống phòng?|¿Vaciar la habitación?|ঘর খালি করবে?|إفراغ الغرفة؟|Vider la pièce ?
Remove all placed pieces?|Hapus semua perabot yang terpasang?|सारी रखी चीज़ें हटाएँ?|Xóa mọi món đồ đã đặt?|¿Quitar todos los muebles colocados?|সাজানো সব জিনিস সরিয়ে দেবে?|إزالة كل القطع الموضوعة؟|Retirer tous les meubles posés ?
Cancel|Batal|रद्द करें|Hủy|Cancelar|বাতিল|إلغاء|Annuler
Clear|Kosongkan|खाली करें|Dọn|Vaciar|খালি করো|إفراغ|Vider
Sticker Album|Album Stiker|स्टिकर एल्बम|Album nhãn dán|Álbum de pegatinas|স্টিকার অ্যালবাম|ألبوم الملصقات|Album de stickers
Today's Wish|Permintaan Hari Ini|आज की इच्छा|Điều ước hôm nay|Deseo de hoy|আজকের ইচ্ছা|أمنية اليوم|Vœu du jour
Global Ranks|Peringkat Global|ग्लोबल रैंक|Bảng xếp hạng toàn cầu|Clasificación global|গ্লোবাল র‍্যাঙ্ক|الترتيب العالمي|Classement mondial
Lifetime hearts earned|Total hati yang didapat|कुल कमाए गए दिल|Tổng tim đã nhận|Corazones ganados en total|সারা জীবনে পাওয়া হার্ট|إجمالي القلوب المكتسبة|Cœurs gagnés au total
Loading ranks…|Memuat peringkat…|रैंक लोड हो रही है…|Đang tải xếp hạng…|Cargando clasificación…|র‍্যাঙ্ক লোড হচ্ছে…|جارٍ تحميل الترتيب…|Chargement du classement…
Be the first on the board!|Jadilah yang pertama di papan!|बोर्ड पर पहले बनो!|Hãy là người đầu tiên trên bảng!|¡Sé el primero en la tabla!|বোর্ডে প্রথম হও!|كن الأول في اللوحة!|Sois le premier au classement !
Ranks are live in Play mode|Peringkat aktif di mode Main|रैंक प्ले मोड में चालू हैं|Xếp hạng hoạt động ở chế độ Chơi|La clasificación funciona en modo Jugar|র‍্যাঙ্ক শুধু খেলার মোডে চালু|الترتيب يعمل في وضع اللعب|Le classement marche en mode Jouer
You|Kamu|आप|Bạn|Tú|তুমি|أنت|Toi
Guest Book|Buku Tamu|अतिथि पुस्तिका|Sổ khách|Libro de visitas|অতিথি খাতা|دفتر الزوار|Livre d'or
Welcome visitors to earn hearts, then unlock new pieces in the tray tabs|Sambut tamu untuk dapat hati, lalu buka perabot baru di tab bawah|मेहमानों का स्वागत कर दिल कमाओ, फिर नीचे के टैब में नई चीज़ें खोलो|Đón khách để nhận tim, rồi mở khóa đồ mới ở các thẻ bên dưới|Recibe visitas para ganar corazones y desbloquea muebles en las pestañas|অতিথিদের স্বাগত জানিয়ে হার্ট জিতো, তারপর ট্রে-র ট্যাবে নতুন জিনিস খোলো|استقبل الزوار لتكسب القلوب، ثم افتح قطعًا جديدة من التبويبات|Reçois des invités pour gagner des cœurs et débloque des meubles
My Designs|Desainku|मेरे डिज़ाइन|Thiết kế của tôi|Mis diseños|আমার ডিজাইন|تصاميمي|Mes déco
Save up to three dream homes|Simpan hingga tiga rumah impian|तीन सपनों के घर तक सेव करें|Lưu tối đa ba ngôi nhà mơ ước|Guarda hasta tres casas de ensueño|তিনটি পর্যন্ত স্বপ্নের বাড়ি সেভ করো|احفظ حتى ثلاثة بيوت أحلام|Garde jusqu'à trois maisons de rêve
My Dream Home|Rumah Impianku|मेरा सपनों का घर|Ngôi nhà mơ ước|Mi casa de ensueño|আমার স্বপ্নের বাড়ি|بيت أحلامي|Ma maison de rêve
Four rooms, one house — tap to visit|Empat ruangan, satu rumah — ketuk untuk berkunjung|चार कमरे, एक घर — देखने के लिए टैप करें|Bốn phòng, một ngôi nhà — chạm để ghé thăm|Cuatro habitaciones, una casa: toca para visitar|চারটি ঘর, একটি বাড়ি — ঘুরে দেখতে ট্যাপ করো|أربع غرف في بيت واحد — المس للزيارة|Quatre pièces, une maison : touche pour visiter
No photos yet|Belum ada foto|अभी कोई फ़ोटो नहीं|Chưa có ảnh|Aún no hay fotos|এখনও কোনো ছবি নেই|لا صور بعد|Aucune photo
Heart Room|Desainer|हार्ट रूम|Nhà thiết kế|Diseño de|হার্ট রুম|تصميم|Déco de la
Designer|Kamar Hati|डिज़ाइनर|Phòng Trái Tim|Cuarto Corazón|ডিজাইনার|غرفة القلوب|Chambre Cœur
Language|Bahasa|भाषा|Ngôn ngữ|Idioma|ভাষা|اللغة|Langue
Something went wrong — the game recovered|Ada kendala — game pulih otomatis|कुछ गड़बड़ हुई — गेम संभल गया|Có lỗi nhỏ — trò chơi đã tự khôi phục|Algo falló: el juego se recuperó|কিছু একটা গোলমাল হয়েছে — গেম নিজেই সামলে নিয়েছে|حدث خطأ — واستعادت اللعبة نفسها|Petit souci : le jeu a repris
Fluffing the cushions…|Mengembangkan bantal…|कुशन फुला रहे हैं…|Đang vỗ phồng gối…|Mullendo los cojines…|কুশনগুলো ফুলিয়ে নিচ্ছি…|ننفش الوسائد…|On gonfle les coussins…
Painting the walls pink…|Mengecat dinding pink…|दीवारें गुलाबी रंग रहे हैं…|Đang sơn tường màu hồng…|Pintando las paredes de rosa…|দেয়ালে গোলাপি রং করছি…|نطلي الجدران بالوردي…|On peint les murs en rose…
Hanging the fairy lights…|Memasang lampu tumbler…|फेयरी लाइट्स टाँग रहे हैं…|Đang treo đèn dây…|Colgando las lucecitas…|পরীর আলো ঝুলিয়ে দিচ্ছি…|نعلّق الأضواء الخيالية…|On accroche les guirlandes…
Polishing the gold trim…|Mengilapkan hiasan emas…|सुनहरी किनारी चमका रहे हैं…|Đang đánh bóng viền vàng…|Puliendo los detalles dorados…|সোনালি কিনারা পালিশ করছি…|نلمّع الحواف الذهبية…|On fait briller les dorures…
Brewing tea for visitors…|Menyeduh teh untuk tamu…|मेहमानों के लिए चाय बना रहे हैं…|Đang pha trà đãi khách…|Preparando té para las visitas…|অতিথিদের জন্য চা বানাচ্ছি…|نحضّر الشاي للزوار…|On prépare le thé des invités…
Sprinkling a little sparkle…|Menaburkan sedikit kilau…|थोड़ी चमक छिड़क रहे हैं…|Đang rắc chút lấp lánh…|Espolvoreando un poco de brillo…|একটু ঝিকিমিকি ছিটিয়ে দিচ্ছি…|ننثر قليلًا من البريق…|Un peu de paillettes…
Almost home…|Hampir sampai rumah…|बस घर पहुँचने वाले हैं…|Sắp về tới nhà…|Casi en casa…|প্রায় ঘরে পৌঁছে গেছি…|اقتربنا من البيت…|Presque là…
Welcome home!|Selamat datang di rumah!|घर में स्वागत है!|Chào mừng về nhà!|¡Bienvenida a casa!|ঘরে স্বাগতম!|أهلًا بك في بيتك!|Bienvenue chez toi !
Canopy Bed|Ranjang Kanopi|छतरी वाला पलंग|Giường màn|Cama con dosel|চাঁদোয়া খাট|سرير بمظلة|Lit à baldaquin
Vanity|Meja Rias|ड्रेसिंग टेबल|Bàn trang điểm|Tocador|সাজঘর|تسريحة|Coiffeuse
Armchair|Kursi Berlengan|आरामकुर्सी|Ghế bành|Sillón|আরামকেদারা|كرسي بذراعين|Fauteuil
Side Table|Meja Samping|साइड टेबल|Bàn phụ|Mesita auxiliar|পাশের টেবিল|طاولة جانبية|Table d'appoint
Pink Plant|Tanaman Pink|गुलाबी पौधा|Cây hồng|Planta rosa|গোলাপি গাছ|نبتة وردية|Plante rose
Floor Lamp|Lampu Berdiri|फ़्लोर लैंप|Đèn cây|Lámpara de pie|স্ট্যান্ড ল্যাম্প|مصباح أرضي|Lampadaire
Fluffy Rug|Karpet Bulu|रोएँदार गलीचा|Thảm lông|Alfombra esponjosa|তুলতুলে কার্পেট|سجادة ناعمة|Tapis tout doux
Bookshelf|Rak Buku|किताबों की अलमारी|Kệ sách|Estantería|বইয়ের তাক|رف كتب|Bibliothèque
Bean Bag|Bean Bag|बीन बैग|Ghế lười|Puf|বিন ব্যাগ|كيس جلوس|Pouf
Desk|Meja Belajar|डेस्क|Bàn học|Escritorio|ডেস্ক|مكتب|Bureau
Cushions|Bantal Duduk|कुशन|Gối ngồi|Cojines|কুশন|وسائد|Coussins
Stool|Bangku|स्टूल|Ghế đẩu|Taburete|টুল|كرسي صغير|Tabouret
Nightstand|Nakas|साइड दराज़|Tủ đầu giường|Mesita de noche|শিয়রের টেবিল|منضدة سرير|Table de chevet
Table Lamp|Lampu Meja|टेबल लैंप|Đèn bàn|Lámpara de mesa|টেবিল ল্যাম্প|مصباح طاولة|Lampe de table
Kitty Bed|Kasur Kucing|बिल्ली का बिस्तर|Ổ mèo|Cama de gatito|বেড়ালের বিছানা|سرير قطة|Lit de chaton
Balloons|Balon|गुब्बारे|Bóng bay|Globos|বেলুন|بالونات|Ballons
Piano|Piano|पियानो|Đàn piano|Piano|পিয়ানো|بيانو|Piano
Record Player|Pemutar Piringan|रिकॉर्ड प्लेयर|Máy hát đĩa|Tocadiscos|রেকর্ড প্লেয়ার|مشغل أسطوانات|Tourne-disque
Tea Set|Set Teh|चाय सेट|Bộ ấm trà|Juego de té|চায়ের সেট|طقم شاي|Service à thé
Photo Frame|Bingkai Foto|फ़ोटो फ़्रेम|Khung ảnh|Portarretratos|ছবির ফ্রেম|إطار صورة|Cadre photo
Cake Stand|Tatakan Kue|केक स्टैंड|Kệ bánh|Soporte de tartas|কেক স্ট্যান্ড|حامل كعك|Présentoir à gâteaux
Pastry Cart|Troli Kue|पेस्ट्री ट्रॉली|Xe bánh ngọt|Carrito de pasteles|পেস্ট্রি ট্রলি|عربة حلويات|Chariot à gâteaux
Cloud Sofa|Sofa Awan|बादल सोफ़ा|Sofa mây|Sofá nube|মেঘ সোফা|أريكة سحابية|Sofa nuage
Sakura Tree|Pohon Sakura|साकुरा पेड़|Cây anh đào|Árbol de sakura|সাকুরা গাছ|شجرة ساكورا|Cerisier sakura
Wall Mirror|Cermin Dinding|दीवार का शीशा|Gương treo tường|Espejo de pared|দেয়ালের আয়না|مرآة حائط|Miroir mural
Wall Art|Lukisan Dinding|दीवार कला|Tranh treo tường|Cuadro|দেয়ালের ছবি|لوحة حائط|Tableau
Fairy Lights|Lampu Tumbler|फेयरी लाइट्स|Đèn dây|Lucecitas|পরীর আলো|أضواء خيالية|Guirlandes
Window|Jendela|खिड़की|Cửa sổ|Ventana|জানালা|نافذة|Fenêtre
Wall Shelf|Rak Dinding|दीवार की शेल्फ़|Kệ treo tường|Repisa|দেয়ালের তাক|رف حائط|Étagère
Neon Heart|Hati Neon|नियॉन दिल|Trái tim neon|Corazón de neón|নিয়ন হার্ট|قلب نيون|Cœur néon
Sakura Branch|Ranting Sakura|साकुरा डाली|Cành anh đào|Rama de sakura|সাকুরা ডাল|غصن ساكورا|Branche de sakura
Bakery Sweets|Manisan Toko Roti|बेकरी मिठाइयाँ|Tiệm bánh ngọt|Dulces de pastelería|বেকারির মিষ্টি|حلويات المخبز|Douceurs de pâtisserie
Cloud Kawaii|Awan Kawaii|क्लाउड कवाई|Mây Kawaii|Nube kawaii|মেঘ কাওয়াই|سحابة كاواي|Nuage kawaii
Sakura Dream|Mimpi Sakura|साकुरा सपना|Giấc mơ anh đào|Sueño sakura|সাকুরা স্বপ্ন|حلم الساكورا|Rêve sakura
Picks|Pilihan|चुनिंदा|Gợi ý|Ideas|বাছাই|مختارات|Idées
Room Look|Tampilan Ruang|कमरे का लुक|Diện mạo phòng|Estilo del cuarto|ঘরের লুক|مظهر الغرفة|Style de la pièce
Shop|Toko|दुकान|Cửa hàng|Tienda|দোকান|المتجر|Boutique
Faves|Favorit|पसंदीदा|Yêu thích|Favoritos|প্রিয়|المفضلة|Favoris
Recent|Terbaru|हाल के|Gần đây|Recientes|সাম্প্রতিক|الأخيرة|Récents
Beds|Ranjang|पलंग|Giường|Camas|খাট|أسرّة|Lits
Seating|Kursi|बैठने की चीज़ें|Ghế|Asientos|বসার জিনিস|مقاعد|Sièges
Tables|Meja|मेज़ें|Bàn|Mesas|টেবিল|طاولات|Tables
Lights|Lampu|रोशनी|Đèn|Luces|আলো|أضواء|Lampes
Decor|Dekor|सजावट|Trang trí|Decoración|সাজসজ্জা|ديكور|Déco
Soft|Lembut|मुलायम|Đồ mềm|Textiles|নরম|مفروشات|Textiles
Bedroom|Kamar Tidur|शयनकक्ष|Phòng ngủ|Dormitorio|শোবার ঘর|غرفة النوم|Chambre
Lounge|Ruang Santai|लाउंज|Phòng khách|Salón|বসার ঘর|الصالة|Salon
Studio|Studio|स्टूडियो|Studio|Estudio|স্টুডিও|الاستوديو|Studio
Balcony|Balkon|बालकनी|Ban công|Balcón|বারান্দা|الشرفة|Balcon
Knock knock! Is this the famous dream home?|Tok tok! Ini rumah impian yang terkenal itu?|खट खट! क्या यही वो मशहूर सपनों का घर है?|Cốc cốc! Đây là ngôi nhà mơ ước nổi tiếng à?|¡Toc toc! ¿Es esta la famosa casa de ensueño?|ঠকঠক! এটাই কি সেই বিখ্যাত স্বপ্নের বাড়ি?|طق طق! هل هذا بيت الأحلام الشهير؟|Toc toc ! C'est la fameuse maison de rêve ?
Hi hi! I brought good vibes|Hai hai! Aku bawa energi positif|हाय हाय! मैं अच्छी वाइब्स लाई हूँ|Chào chào! Mình mang năng lượng tích cực tới|¡Hola, hola! Traigo buena vibra|হাই হাই! ভালো ভাইব নিয়ে এসেছি|مرحبًا مرحبًا! جلبت معي طاقة جميلة|Coucou ! J'apporte de bonnes ondes
I'm back! Show me what changed|Aku kembali! Tunjukkan apa yang berubah|मैं लौट आई! दिखाओ क्या बदला|Mình quay lại rồi! Cho xem có gì mới nào|¡He vuelto! Enséñame qué cambió|আমি আবার এসেছি! কী বদলেছে দেখাও|عدت! أرني ما الذي تغيّر|Me revoilà ! Quoi de neuf ?
Bella again — I couldn't stay away.|Bella lagi — aku nggak tahan jauh-jauh.|फिर से बेला — मुझसे दूर रहा नहीं गया।|Lại là Bella — mình chẳng thể xa nơi này.|Otra vez Bella: no pude mantenerme lejos.|বেলা আবার এসেছে — না এসে থাকতে পারলাম না।|بيلا مجددًا — لم أستطع الابتعاد.|Encore Bella : je n'ai pas pu résister.
Mrrp! I heard there are cosy spots here.|Mrrp! Katanya di sini ada tempat nyaman.|म्रर्प! सुना है यहाँ आरामदायक कोने हैं।|Mrrp! Nghe nói ở đây có chỗ ấm cúng.|¡Mrrp! Oí que aquí hay rincones acogedores.|ম্যাউ! শুনলাম এখানে আরামের কোণ আছে।|مررب! سمعت أن هنا أركانًا دافئة.|Mrrp ! Il paraît qu'il y a des coins douillets.
Purr… may I have a look around?|Purr… boleh aku lihat-lihat?|पुर्र… क्या मैं इधर-उधर देख सकती हूँ?|Grừ… mình xem quanh một chút nhé?|Purr… ¿puedo echar un vistazo?|ম্যাঁও… একটু ঘুরে দেখি?|خرخرة… هل لي أن أتجوّل قليلًا؟|Rrr… je peux jeter un coup d'œil ?
Mrrp — your best customer returns|Mrrp — pelanggan terbaikmu kembali|म्रर्प — तुम्हारी सबसे अच्छी ग्राहक लौट आई|Mrrp — vị khách ruột của bạn quay lại đây|Mrrp: vuelve tu mejor clienta|ম্যাউ — তোমার সেরা কাস্টমার ফিরে এসেছে|مررب — أفضل زبائنك عاد|Mrrp : ta cliente fidèle !
I told all the cats about this place.|Aku sudah cerita ke semua kucing soal tempat ini.|मैंने सब बिल्लियों को इस जगह के बारे में बताया।|Mình đã kể cho mọi con mèo về nơi này.|Les conté a todos los gatos de este lugar.|আমি সব বেড়ালকে এই জায়গার কথা বলে দিয়েছি।|أخبرت كل القطط عن هذا المكان.|J'ai parlé de toi à tous les chats.
A sprinkle of magic for your room!|Sedikit sihir untuk ruanganmu!|तुम्हारे कमरे के लिए थोड़ा जादू!|Một chút phép màu cho căn phòng của bạn!|¡Una pizca de magia para tu cuarto!|তোমার ঘরের জন্য একটু জাদুর ছোঁয়া!|رشّة سحر لغرفتك!|Une pincée de magie pour ta pièce !
I flew all this way to see your style.|Aku terbang jauh demi melihat gayamu.|मैं इतनी दूर उड़कर तुम्हारा स्टाइल देखने आई।|Mình bay cả chặng dài để ngắm phong cách của bạn.|Volé hasta aquí para ver tu estilo.|তোমার স্টাইল দেখতে আমি এত দূর উড়ে এসেছি।|طرت كل هذه المسافة لأرى ذوقك.|J'ai volé jusqu'ici pour voir ton style.
Back again — my favourite house|Balik lagi — rumah favoritku|फिर से आई — मेरा पसंदीदा घर|Lại tới rồi — ngôi nhà mình yêu nhất|De vuelta: mi casa favorita|আবার এলাম — আমার প্রিয় বাড়ি|عدت مجددًا — بيتي المفضل|Encore là : ma maison préférée
I brought more sparkle this time!|Kali ini aku bawa kilau lebih banyak!|इस बार मैं और चमक लाई हूँ!|Lần này mình mang thêm lấp lánh!|¡Esta vez traje más brillo!|এবার আরও ঝিকিমিকি নিয়ে এসেছি!|جلبت بريقًا أكثر هذه المرة!|J'apporte plus d'éclat !
a first cosy start — pop two pieces on the floor and hang one on the wall|awal yang nyaman — taruh dua perabot di lantai dan gantung satu di dinding|एक प्यारी शुरुआत — दो चीज़ें फ़र्श पर रखो और एक दीवार पर टाँगो|khởi đầu ấm áp — đặt hai món trên sàn và treo một món lên tường|un comienzo acogedor: dos muebles en el suelo y uno colgado en la pared|আরামের প্রথম শুরু — মেঝেতে দুটো জিনিস রাখো আর দেয়ালে একটা ঝোলাও|بداية دافئة — ضع قطعتين على الأرض وعلّق واحدة على الحائط|un début douillet : deux meubles au sol et un au mur
somewhere soft to sit and a rug under my toes|tempat duduk empuk dan karpet di bawah kakiku|बैठने को कुछ मुलायम और पैरों तले गलीचा|chỗ ngồi êm ái và tấm thảm dưới chân|un sitio blandito para sentarme y una alfombra bajo los pies|বসার মতো নরম জায়গা আর পায়ের নিচে কার্পেট|مكانًا ناعمًا للجلوس وسجادة تحت قدميّ|un coin doux pour m'asseoir et un tapis sous les pieds
three pretty things up on the walls|tiga hiasan cantik di dinding|दीवारों पर तीन सुंदर चीज़ें|ba món xinh xắn trên tường|tres cosas bonitas en las paredes|দেয়ালে তিনটে সুন্দর জিনিস|ثلاثة أشياء جميلة على الجدران|trois jolies choses sur les murs
the lights low and a lamp glowing|lampu redup dan satu lampu menyala|धीमी रोशनी और जलता हुआ लैंप|ánh sáng dịu và một chiếc đèn tỏa sáng|luz tenue y una lámpara encendida|কম আলো আর জ্বলন্ত একটা ল্যাম্প|إضاءة خافتة ومصباحًا متوهجًا|lumière tamisée et une lampe allumée
a little something placed on a table|sesuatu yang mungil di atas meja|मेज़ पर रखी कोई छोटी चीज़|một món nhỏ đặt trên bàn|algún detallito sobre una mesa|টেবিলে সাজানো ছোট্ট কিছু|شيئًا صغيرًا على طاولة|un petit objet posé sur une table
a reading nook — a chair, a shelf and a light|pojok baca — kursi, rak, dan lampu|पढ़ने का कोना — कुर्सी, शेल्फ़ और रोशनी|góc đọc sách — ghế, kệ và đèn|un rincón de lectura: silla, estante y luz|পড়ার কোণ — একটা চেয়ার, একটা তাক আর একটা আলো|ركن قراءة — كرسي ورف وضوء|un coin lecture : fauteuil, étagère, lampe
two plants, so it feels like a garden|dua tanaman, biar terasa seperti taman|दो पौधे, ताकि बगीचे जैसा लगे|hai chậu cây cho giống khu vườn|dos plantas, para que parezca un jardín|দুটো গাছ, যাতে বাগানের মতো লাগে|نبتتين لتشعر كأنها حديقة|deux plantes, comme dans un jardin
a proper full room — eight pieces at least|ruangan yang penuh — minimal delapan perabot|भरा-पूरा कमरा — कम से कम आठ चीज़ें|một căn phòng đầy đủ — ít nhất tám món|una habitación bien llena: ocho muebles como mínimo|পুরোপুরি সাজানো ঘর — অন্তত আটটা জিনিস|غرفة ممتلئة حقًا — ثماني قطع على الأقل|une vraie pièce bien remplie : huit meubles au moins
golden hour light, please|cahaya senja keemasan, ya|सुनहरी शाम की रोशनी, प्लीज़|ánh nắng hoàng hôn vàng nhé|luz de hora dorada, por favor|সোনালি বিকেলের আলো, প্লিজ|ضوء الساعة الذهبية من فضلك|l'heure dorée, s'il te plaît
a mirror so I can fix my bow|cermin supaya aku bisa merapikan pitaku|एक शीशा ताकि मैं अपना रिबन ठीक कर सकूँ|một chiếc gương để mình chỉnh nơ|un espejo para arreglarme el lazo|একটা আয়না, যাতে ফিতেটা ঠিক করতে পারি|مرآة لأعدّل فيونكتي|un miroir pour arranger mon nœud
a desk where I can write my diary|meja untuk menulis buku harian|एक डेस्क जहाँ मैं डायरी लिख सकूँ|một chiếc bàn để viết nhật ký|un escritorio para escribir mi diario|একটা ডেস্ক, যেখানে ডায়েরি লিখব|مكتبًا أكتب عليه مذكراتي|un bureau pour écrire mon journal
a real bed — I feel a nap coming|ranjang sungguhan — aku mulai ngantuk|असली पलंग — मुझे झपकी आ रही है|một chiếc giường thật — mình buồn ngủ rồi|una cama de verdad: me entra la siesta|একটা সত্যিকারের খাট — ঘুম পাচ্ছে|سريرًا حقيقيًا — أشعر بالنعاس|un vrai lit : j'ai envie d'une sieste
fairy lights and cushions for a sleepover|lampu tumbler dan bantal untuk menginap|स्लीपओवर के लिए फेयरी लाइट्स और कुशन|đèn dây và gối cho buổi ngủ lại|lucecitas y cojines para una pijamada|স্লিপওভারের জন্য পরীর আলো আর কুশন|أضواء خيالية ووسائد لسهرة مبيت|guirlandes et coussins pour une soirée pyjama
bright daytime sun on the walls|sinar matahari siang di dinding|दीवारों पर दिन की तेज़ धूप|nắng ban ngày rực rỡ trên tường|sol brillante de día en las paredes|দেয়ালে উজ্জ্বল দিনের রোদ|شمس النهار الساطعة على الجدران|un grand soleil de jour sur les murs
two little treasures resting on shelves|dua harta mungil di atas rak|शेल्फ़ पर रखे दो छोटे ख़ज़ाने|hai món bảo bối nhỏ trên kệ|dos tesoritos sobre los estantes|তাকে বসে থাকা দুটো ছোট্ট ধন|كنزين صغيرين على الرفوف|deux trésors sur des étagères
a window to daydream out of|jendela untuk melamun|सपने देखने के लिए एक खिड़की|một ô cửa sổ để mơ mộng|una ventana para soñar despierta|স্বপ্ন দেখার মতো একটা জানালা|نافذة أحلم منها|une fenêtre pour rêvasser
a vanity corner with a stool|pojok rias dengan bangku|स्टूल के साथ ड्रेसिंग कॉर्नर|góc trang điểm có ghế đẩu|un rincón tocador con taburete|টুলসহ একটা সাজঘরের কোণ|ركن تسريحة مع كرسي صغير|un coin coiffeuse avec un tabouret
First Touch|Sentuhan Pertama|पहला स्पर्श|Chạm đầu tiên|Primer toque|প্রথম ছোঁয়া|اللمسة الأولى|Premier pas
Place your first piece|Pasang perabot pertamamu|अपनी पहली चीज़ रखो|Đặt món đồ đầu tiên|Coloca tu primer mueble|তোমার প্রথম জিনিসটা রাখো|ضع قطعتك الأولى|Pose ton premier meuble
Getting Cosy|Mulai Nyaman|आरामदायक हो रहा है|Dần ấm cúng|Más acogedor|আরামদায়ক হয়ে ওঠা|بدأ الدفء|Plus douillet
5 pieces in one room|5 perabot dalam satu ruangan|एक कमरे में 5 चीज़ें|5 món trong một phòng|5 muebles en una habitación|এক ঘরে ৫টি জিনিস|5 قطع في غرفة واحدة|5 meubles dans une pièce
Gallery Wall|Dinding Galeri|गैलरी दीवार|Tường tranh|Pared galería|গ্যালারি দেয়াল|جدار المعرض|Mur galerie
Hang 3 wall pieces|Gantung 3 hiasan dinding|दीवार पर 3 चीज़ें टाँगो|Treo 3 món lên tường|Cuelga 3 piezas de pared|দেয়ালে ৩টি জিনিস ঝোলাও|علّق 3 قطع على الجدار|Accroche 3 objets au mur
Little Details|Detail Mungil|छोटी बारीकियाँ|Chi tiết nhỏ|Pequeños detalles|ছোট ছোট খুঁটিনাটি|تفاصيل صغيرة|Petits détails
Stack 2 things on surfaces|Taruh 2 barang di atas permukaan|सतहों पर 2 चीज़ें रखो|Đặt 2 món lên mặt bàn/kệ|Pon 2 cosas sobre superficies|২টি জিনিস উপরে উপরে সাজাও|ضع شيئين فوق الأسطح|Pose 2 objets sur des meubles
Night Owl|Burung Hantu|रात का उल्लू|Cú đêm|Ave nocturna|রাতের পাখি|بومة الليل|Oiseau de nuit
Try the night lighting|Coba pencahayaan malam|रात की रोशनी आज़माओ|Thử ánh sáng ban đêm|Prueba la luz de noche|রাতের আলো চেষ্টা করো|جرّب إضاءة الليل|Essaie la lumière de nuit
Floor Sampler|Pencoba Lantai|फ़र्श परखी|Thử mọi sàn|Catador de suelos|মেঝের নমুনা|مجرّب الأرضيات|Testeuse de sols
Try all four floors|Coba keempat lantai|चारों फ़र्श आज़माओ|Thử cả bốn loại sàn|Prueba los cuatro suelos|চার রকম মেঝেই চেষ্টা করো|جرّب الأرضيات الأربع|Essaie les quatre sols
Inspired|Terinspirasi|प्रेरित|Đầy cảm hứng|Inspirada|অনুপ্রাণিত|مُلهَم|Inspirée
Apply 3 inspiration looks|Terapkan 3 tampilan inspirasi|3 प्रेरणा लुक लगाओ|Áp dụng 3 phong cách cảm hứng|Aplica 3 estilos de inspiración|৩টি অনুপ্রেরণা লুক লাগাও|طبّق 3 مظاهر ملهمة|Applique 3 styles d'inspiration
Perfect Host|Tuan Rumah Sempurna|परफ़ेक्ट मेज़बान|Chủ nhà hoàn hảo|Anfitriona perfecta|সেরা আয়োজক|المضيف المثالي|Hôtesse parfaite
Make 3 visitors happy|Bahagiakan 3 tamu|3 मेहमानों को खुश करो|Làm 3 vị khách vui|Haz felices a 3 visitas|৩ জন অতিথিকে খুশি করো|أسعد 3 زوار|Rends 3 invités heureux
Say Cheese|Bilang Cheese|चीज़ बोलो|Cười lên nào|Di patata|চিজ বলো|ابتسم|Ouistiti
Save a photo in 📷 mode|Simpan foto di mode 📷|📷 मोड में फ़ोटो सेव करो|Lưu ảnh ở chế độ 📷|Guarda una foto en modo 📷|📷 মোডে একটা ছবি সেভ করো|احفظ صورة في وضع 📷|Garde une photo en mode 📷
Full House|Rumah Penuh|भरा हुआ घर|Nhà đầy ắp|Casa llena|ভরা বাড়ি|بيت ممتلئ|Maison pleine
5+ pieces in all 3 rooms|5+ perabot di ketiga ruangan|तीनों कमरों में 5+ चीज़ें|5+ món ở cả 3 phòng|5+ muebles en las 3 habitaciones|৩টি ঘরেই ৫+ জিনিস|5+ قطع في الغرف الثلاث|5+ meubles dans les 3 pièces
Colour Play|Main Warna|रंगों का खेल|Chơi màu|Juego de color|রঙের খেলা|لعبة الألوان|Jeu de couleurs
Recolour 5 pieces|Ganti warna 5 perabot|5 चीज़ों का रंग बदलो|Đổi màu 5 món|Cambia el color de 5 muebles|৫টি জিনিসের রং বদলাও|غيّر لون 5 قطع|Change la couleur de 5 meubles
Collector|Kolektor|संग्राहक|Nhà sưu tầm|Coleccionista|সংগ্রাহক|جامع التحف|Collectionneuse
Unlock 4 shop pieces|Buka 4 perabot toko|दुकान की 4 चीज़ें खोलो|Mở khóa 4 món trong cửa hàng|Desbloquea 4 muebles de la tienda|দোকান থেকে ৪টি জিনিস খোলো|افتح 4 قطع من المتجر|Débloque 4 meubles de la boutique
Close-Up|Close-Up|क्लोज़-अप|Cận cảnh|Primer plano|ক্লোজ-আপ|لقطة قريبة|Gros plan
Zoom in on your details|Perbesar detail ruanganmu|अपनी बारीकियों पर ज़ूम करो|Phóng to xem chi tiết|Acerca la cámara a tus detalles|খুঁটিনাটি দেখতে জুম করো|قرّب على تفاصيلك|Zoome sur tes détails
Photographer|Fotografer|फ़ोटोग्राफ़र|Nhiếp ảnh gia|Fotógrafa|ফটোগ্রাফার|المصوّر|Photographe
Save 3 photos to the album|Simpan 3 foto ke album|एल्बम में 3 फ़ोटो सेव करो|Lưu 3 ảnh vào album|Guarda 3 fotos en el álbum|অ্যালবামে ৩টি ছবি সেভ করো|احفظ 3 صور في الألبوم|Garde 3 photos dans l'album
Set Collector|Kolektor Set|सेट संग्राहक|Sưu tầm bộ|Coleccionista de sets|সেট সংগ্রাহক|جامع الأطقم|Collection complète
Unlock a whole themed set|Buka satu set bertema penuh|एक पूरा थीम सेट खोलो|Mở khóa trọn một bộ chủ đề|Desbloquea un set temático completo|একটা পুরো থিমের সেট খোলো|افتح طقمًا كاملًا بطابع واحد|Débloque un set à thème entier
Balcony Bloom|Balkon Bersemi|खिली बालकनी|Ban công nở hoa|Balcón en flor|বারান্দায় ফুল|شرفة مزهرة|Balcon fleuri
5 pieces on the balcony|5 perabot di balkon|बालकनी में 5 चीज़ें|5 món ở ban công|5 muebles en el balcón|বারান্দায় ৫টি জিনিস|5 قطع في الشرفة|5 meubles sur le balcon
Sugar|Gula|शक्कर|Đường|Azúcar|চিনি|السكر|Sucre
Velvet|Beludru|मख़मली|Nhung|Terciopelo|মখমল|المخمل|Velours
Cloudy|Berawan|बादली|Mây|Nublado|মেঘলা|الغيم|Nuageux
Golden|Keemasan|सुनहरा|Vàng|Dorado|সোনালি|الذهبي|Doré
Midnight|Tengah Malam|आधी रात|Nửa đêm|Medianoche|মধ্যরাত|منتصف الليل|Minuit
Peachy|Persik|आड़ू|Đào|Melocotón|পীচ|الخوخي|Pêche
Sherbet|Serbat|शरबत|Kem trái cây|Sorbete|শারবেত|الشربات|Sorbet
Moonlit|Cahaya Bulan|चाँदनी|Ánh trăng|Lunar|চাঁদনি|القمري|Lunaire
Marshmallow|Marshmallow|मार्शमैलो|Kẹo dẻo|Malvavisco|মার্শম্যালো|المارشميلو|Guimauve
Sakura|Sakura|साकुरा|Anh đào|Sakura|সাকুরা|الساكورا|Sakura
Vanilla|Vanila|वनीला|Vani|Vainilla|ভ্যানিলা|الفانيليا|Vanille
Neon|Neon|नियॉन|Neon|Neón|নিয়ন|النيون|Néon
Pearl|Mutiara|मोती|Ngọc trai|Perla|মুক্তো|اللؤلؤي|Perle
Bubblegum|Permen Karet|बबलगम|Kẹo cao su|Chicle|বাবলগাম|العلكة|Bonbon
Honey|Madu|शहद|Mật ong|Miel|মধু|العسلي|Miel
Frosted|Beku|पाले वाला|Phủ sương|Escarchado|তুষারে ঢাকা|المثلّج|Givré
Nook|Sudut|कोना|Góc nhỏ|Rincón|কোণ|ركن|Coin
Retreat|Tempat Rehat|आरामगाह|Chốn nghỉ|Refugio|আশ্রয়|ملاذ|Refuge
Hideaway|Persembunyian|छिपने की जगह|Chốn ẩn mình|Escondite|লুকানো ঠিকানা|مخبأ|Cachette
Loft|Loteng|लॉफ़्ट|Gác xép|Loft|চিলেকোঠা|علّية|Loft
Daydream|Lamunan|दिवास्वप्न|Mộng mơ|Ensueño|দিবাস্বপ্ন|حلم يقظة|Rêverie
Corner|Pojok|कोना|Góc|Esquina|কোনা|زاوية|Recoin
Suite|Suite|सुइट|Phòng suite|Suite|স্যুট|جناح|Suite
Atelier|Atelier|आटेलियर|Xưởng|Taller|আটেলিয়ে|مرسم|Atelier
Cocoon|Kepompong|कोकून|Kén ấm|Capullo|কোকুন|شرنقة|Cocon
Sanctuary|Surga Kecil|पनाहगाह|Thánh địa|Santuario|অভয়ারণ্য|ملجأ|Sanctuaire
Club|Klub|क्लब|Câu lạc bộ|Club|ক্লাব|نادي|Club
Parlour|Ruang Tamu|बैठक|Phòng tiếp khách|Salita|বৈঠকখানা|صالون|Boudoir
Pick a hero piece and let everything else whisper.|Pilih satu perabot bintang, sisanya cukup berbisik.|एक मुख्य चीज़ चुनो, बाकी सब धीमे रहें।|Chọn một món chủ đạo, phần còn lại thật nhẹ nhàng.|Elige una pieza estrella y que el resto susurre.|একটা প্রধান জিনিস বেছে নাও, বাকি সব ফিসফিস করুক।|اختر قطعة بطلة ودع الباقي يهمس.|Choisis une pièce star et que le reste chuchote.
Layer soft things low and keep the walls playful.|Susun barang lembut di bawah, dinding tetap ceria.|मुलायम चीज़ें नीचे रखो और दीवारें चंचल।|Xếp đồ mềm ở thấp và giữ tường thật vui mắt.|Capas suaves abajo y paredes divertidas.|নরম জিনিস নিচে সাজাও আর দেয়াল রাখো চঞ্চল।|ضع الأشياء الناعمة في الأسفل واجعل الجدران مرحة.|Du doux en bas et des murs rigolos.
One light, one plant, one perfect seat.|Satu lampu, satu tanaman, satu kursi sempurna.|एक रोशनी, एक पौधा, एक परफ़ेक्ट सीट।|Một đèn, một cây, một chỗ ngồi hoàn hảo.|Una luz, una planta, un asiento perfecto.|একটা আলো, একটা গাছ, একটা নিখুঁত আসন।|ضوء واحد، نبتة واحدة، مقعد مثالي.|Une lampe, une plante, un siège parfait.
Go bold on the walls, gentle on the floor.|Berani di dinding, lembut di lantai.|दीवारों पर बोल्ड, फ़र्श पर हल्का।|Táo bạo trên tường, dịu dàng dưới sàn.|Atrevida en las paredes, suave en el suelo.|দেয়ালে সাহসী হও, মেঝেতে কোমল।|جرأة على الجدران ولطف على الأرض.|Ose les murs, reste doux au sol.
Little treasures on every surface.|Harta mungil di setiap permukaan.|हर सतह पर छोटे ख़ज़ाने।|Bảo bối nhỏ trên mọi mặt kệ.|Tesoritos en cada superficie.|প্রতিটি তলে ছোট ছোট ধন।|كنوز صغيرة على كل سطح.|Des trésors sur chaque meuble.
Symmetry today — two of everything.|Hari ini simetris — semuanya dua.|आज समरूपता — हर चीज़ दो।|Hôm nay đối xứng — mọi thứ có đôi.|Hoy simetría: dos de todo.|আজ প্রতিসাম্য — সবকিছু দুটো করে।|تناظر اليوم — اثنان من كل شيء.|Symétrie : tout en double.
Warm glow, low seats, nowhere to be.|Cahaya hangat, kursi rendah, santai saja.|गर्म रोशनी, नीची सीटें, कहीं जाने की जल्दी नहीं।|Ánh sáng ấm, ghế thấp, chẳng cần đi đâu.|Luz cálida, asientos bajos, sin prisa.|উষ্ণ আলো, নিচু আসন, কোথাও যাওয়ার তাড়া নেই।|توهّج دافئ ومقاعد منخفضة ولا عجلة.|Lumière chaude, sièges bas, aucune hâte.
Fill one corner completely, leave the rest airy.|Penuhi satu pojok, biarkan sisanya lapang.|एक कोना पूरा भरो, बाकी खुला छोड़ो।|Lấp đầy một góc, để phần còn lại thoáng đãng.|Llena un rincón y deja el resto despejado.|একটা কোণ পুরো ভরো, বাকিটা খোলামেলা রাখো।|املأ زاوية واحدة بالكامل واترك الباقي فسيحًا.|Remplis un coin, laisse le reste aéré.
Hearts|Hati|दिल|Trái tim|Corazones|হার্ট|قلوب|Cœurs
Gold|Emas|सोना|Vàng|Dorado|সোনালি|ذهبي|Doré
Polaroid|Polaroid|पोलरॉइड|Polaroid|Polaroid|পোলারয়েড|بولارويد|Polaroid
None|Tanpa|कोई नहीं|Không|Ninguno|কিছু না|بدون|Aucun
Warm|Hangat|गर्म|Ấm|Cálido|উষ্ণ|دافئ|Chaud
Dreamy|Syahdu|सपनीला|Mơ màng|Soñador|স্বপ্নিল|حالم|Rêveur
Cotton|Kapas|कॉटन|Bông|Algodón|তুলো|قطني|Coton
Mono|Mono|मोनो|Đơn sắc|Mono|মনো|أحادي|Mono
home sweet home|rumahku istanaku|घर जैसा सुख कहीं नहीं|nhà là nơi ấm áp nhất|hogar, dulce hogar|হোম সুইট হোম|بيتي الحلو|home sweet home
pastel dreams|mimpi pastel|पेस्टल सपने|giấc mơ pastel|sueños pastel|প্যাস্টেল স্বপ্ন|أحلام الباستيل|rêves pastel
cosy corner|pojok nyaman|प्यारा कोना|góc ấm cúng|rincón acogedor|আরামের কোণ|ركن دافئ|coin douillet
my happy place|tempat bahagiaku|मेरी ख़ुशी की जगह|nơi hạnh phúc của tôi|mi lugar feliz|আমার সুখের জায়গা|مكاني السعيد|mon bonheur
Wood Planks|Papan Kayu|लकड़ी के तख़्ते|Ván gỗ|Tablones de madera|কাঠের তক্তা|ألواح خشب|Parquet
Pink Carpet|Karpet Pink|गुलाबी कालीन|Thảm hồng|Moqueta rosa|গোলাপি কার্পেট|سجاد وردي|Moquette rose
Marble|Marmer|संगमरमर|Đá cẩm thạch|Mármol|মার্বেল|رخام|Marbre
Checkered|Kotak-kotak|चेकदार|Ca-rô|Ajedrezado|চেক|مربعات|Damier
Plain|Polos|सादा|Trơn|Liso|সাদামাটা|سادة|Uni
Stripes|Garis|धारियाँ|Kẻ sọc|Rayas|ডোরা|خطوط|Rayé
Floral|Bunga|फूलदार|Hoa lá|Floral|ফুলেল|زهري|Fleuri
Day|Siang|दिन|Ngày|Día|দিন|نهار|Jour
Dusk|Senja|शाम|Hoàng hôn|Atardecer|গোধূলি|غروب|Crépuscule
Night|Malam|रात|Đêm|Noche|রাত|ليل|Nuit
Original|Asli|मूल|Nguyên bản|Original|আসল|أصلي|Original
Lavender|Lavender|लैवेंडर|Oải hương|Lavanda|ল্যাভেন্ডার|لافندر|Lavande
Mint|Mint|पुदीना|Bạc hà|Menta|পুদিনা|نعناعي|Menthe
Peach|Persik|आड़ू|Đào|Melocotón|পীচ|خوخي|Pêche
Sky|Langit|आसमानी|Xanh trời|Cielo|আকাশ|سماوي|Ciel
Cream|Krem|क्रीम|Kem|Crema|ক্রিম|كريمي|Crème
Blush|Merona|ब्लश|Hồng phấn|Rubor|গোলাপি আভা|وردي فاتح|Blush
Rose|Mawar|गुलाबी|Hồng|Rosa|গোলাপ|وردي|Rose
Magenta|Magenta|मैजेंटा|Đỏ tươi|Magenta|ম্যাজেন্টা|أرجواني|Magenta
Sleepover Night|Malam Menginap|स्लीपओवर की रात|Đêm ngủ lại|Noche de pijamada|স্লিপওভার নাইট|ليلة المبيت|Soirée pyjama
Soft floor, low light, everybody on the ground.|Lantai empuk, lampu redup, semua duduk di bawah.|मुलायम फ़र्श, धीमी रोशनी, सब नीचे बैठे।|Sàn êm, đèn dịu, mọi người ngồi dưới đất.|Suelo blandito, luz tenue, todas en el suelo.|নরম মেঝে, কম আলো, সবাই মাটিতে।|أرضية ناعمة وضوء خافت والجميع على الأرض.|Sol doux, lumière tamisée, tous par terre.
Glam Vanity Corner|Pojok Rias Glamor|ग्लैम ड्रेसिंग कॉर्नर|Góc trang điểm sang chảnh|Rincón tocador glam|গ্ল্যাম সাজঘরের কোণ|ركن تسريحة فاخر|Coin coiffeuse glam
Mirror, stool and a warm little lamp.|Cermin, bangku, dan lampu mungil yang hangat.|शीशा, स्टूल और एक गर्म छोटा लैंप।|Gương, ghế đẩu và một chiếc đèn nhỏ ấm áp.|Espejo, taburete y una lamparita cálida.|আয়না, টুল আর উষ্ণ ছোট্ট একটা ল্যাম্প।|مرآة وكرسي صغير ومصباح دافئ.|Miroir, tabouret et une petite lampe chaude.
Study & Daydream|Belajar & Melamun|पढ़ाई और दिवास्वप्न|Học & mộng mơ|Estudio y ensueño|পড়াশোনা ও দিবাস্বপ্ন|دراسة وأحلام يقظة|Étude et rêverie
A desk by the wall and something clever to read.|Meja di dekat dinding dan bacaan yang cerdas.|दीवार के पास डेस्क और पढ़ने को कुछ अच्छा।|Bàn sát tường và thứ gì đó hay để đọc.|Un escritorio junto a la pared y algo interesante que leer.|দেয়ালের ধারে একটা ডেস্ক আর পড়ার মতো কিছু চমৎকার।|مكتب بجانب الجدار وشيء ذكي للقراءة.|Un bureau contre le mur et un bon livre à lire.
Botanical Blush|Merona Botani|वनस्पति ब्लश|Hồng thực vật|Rubor botánico|বোটানিকাল ব্লাশ|وردي نباتي|Blush botanique
Bring the garden inside and keep it airy.|Bawa taman ke dalam dan biarkan lapang.|बगीचे को अंदर लाओ और हवादार रखो।|Đưa khu vườn vào nhà và giữ thật thoáng.|Trae el jardín dentro y mantenlo despejado.|বাগানটা ঘরে নিয়ে এসো আর খোলামেলা রাখো।|أدخل الحديقة إلى الداخل واتركها فسيحة.|Fais entrer le jardin et garde l'air léger.
Neon Sweetheart|Kekasih Neon|नियॉन स्वीटहार्ट|Người thương neon|Cariño neón|নিয়ন সুইটহার্ট|حبيب النيون|Chérie néon
Checkers, glow and zero rules.|Kotak-kotak, cahaya, dan tanpa aturan.|चेक, चमक और कोई नियम नहीं।|Ca-rô, ánh sáng và không luật lệ.|Cuadros, brillo y cero reglas.|চেক, আলো আর কোনো নিয়ম নেই।|مربعات وتوهّج وبلا قواعد.|Damier, lumière et zéro règle.
Princess Suite|Suite Putri|राजकुमारी सुइट|Phòng công chúa|Suite de princesa|প্রিন্সেস স্যুট|جناح الأميرة|Suite de princesse
Canopy bed centre stage, everything else whispers.|Ranjang kanopi jadi bintang, sisanya berbisik.|छतरी वाला पलंग बीच में, बाकी सब धीमे।|Giường màn làm trung tâm, phần còn lại thật nhẹ.|La cama con dosel en el centro, el resto susurra.|চাঁদোয়া খাট মাঝখানে, বাকি সব ফিসফিসে।|سرير المظلة في الصدارة والباقي يهمس.|Le lit à baldaquin au centre, le reste chuchote.
Minimal Cream|Krem Minimalis|मिनिमल क्रीम|Kem tối giản|Crema minimalista|মিনিমাল ক্রিম|كريمي بسيط|Crème minimaliste
Three lovely things, nothing more.|Tiga barang cantik, tidak lebih.|तीन प्यारी चीज़ें, बस।|Ba món đáng yêu, không hơn.|Tres cosas preciosas, nada más.|তিনটে সুন্দর জিনিস, আর কিছু নয়।|ثلاثة أشياء جميلة لا أكثر.|Trois jolies choses, rien de plus.
Golden Hour Lounge|Ruang Santai Senja|सुनहरी शाम लाउंज|Phòng khách giờ vàng|Salón de hora dorada|গোল্ডেন আওয়ার লাউঞ্জ|صالة الساعة الذهبية|Salon heure dorée
A window, a chair, and the light doing the work.|Jendela, kursi, dan biar cahaya yang bekerja.|एक खिड़की, एक कुर्सी, और बाकी काम रोशनी का।|Một ô cửa, một chiếc ghế, và ánh sáng lo phần còn lại.|Una ventana, una silla y que la luz haga el resto.|একটা জানালা, একটা চেয়ার, আর আলো করছে বাকি কাজ।|نافذة وكرسي ودع الضوء يقوم بالعمل.|Une fenêtre, un fauteuil et la lumière fait le reste.
Moon & Cloud|Bulan & Awan|चाँद और बादल|Trăng & mây|Luna y nube|চাঁদ ও মেঘ|قمر وغيمة|Lune et nuage
Gorgeous. Try a photo|Cantik sekali. Coba foto|शानदार। एक फ़ोटो लो|Tuyệt đẹp. Chụp ảnh thử nhé|Precioso. Prueba una foto|চমৎকার। একটা ছবি তুলে দেখো|رائع. جرّب صورة|Magnifique. Prends une photo
Drag anything in to begin|Seret apa saja untuk mulai|शुरू करने के लिए कुछ भी खींचो|Kéo món bất kỳ vào để bắt đầu|Arrastra algo para empezar|শুরু করতে যেকোনো কিছু টেনে আনো|اسحب أي شيء لتبدأ|Glisse un objet pour commencer
Hang something on a wall|Gantung sesuatu di dinding|दीवार पर कुछ टाँगो|Treo gì đó lên tường|Cuelga algo en la pared|দেয়ালে কিছু একটা ঝোলাও|علّق شيئًا على الحائط|Accroche un objet au mur
A lamp or fairy lights would glow|Lampu atau lampu tumbler akan berpendar|लैंप या फेयरी लाइट्स चमकेंगी|Một chiếc đèn hay đèn dây sẽ lung linh|Una lámpara o lucecitas darían brillo|একটা ল্যাম্প বা পরীর আলো জ্বলে উঠবে|مصباح أو أضواء خيالية ستتوهج|Une lampe ou des guirlandes brilleraient
A rug or cushions would warm it up|Karpet atau bantal akan menghangatkannya|गलीचा या कुशन इसे गर्माहट देंगे|Thảm hoặc gối sẽ làm phòng ấm hơn|Una alfombra o cojines lo harían más cálido|কার্পেট বা কুশনে উষ্ণ লাগবে|سجادة أو وسائد ستدفئها|Un tapis ou des coussins réchaufferaient
Pop a little thing on a table|Taruh barang mungil di meja|मेज़ पर कोई छोटी चीज़ रखो|Đặt một món nhỏ lên bàn|Pon algo pequeño sobre una mesa|টেবিলে ছোট্ট একটা কিছু রাখো|ضع شيئًا صغيرًا على طاولة|Pose un petit objet sur une table
Mix in another kind of piece|Tambahkan jenis perabot lain|किसी और तरह की चीज़ मिलाओ|Thêm một loại đồ khác|Mezcla otro tipo de mueble|অন্য ধরনের জিনিসও মেশাও|أضف نوعًا آخر من القطع|Ajoute un autre type de meuble
Empty|Kosong|खाली|Trống|Vacío|খালি|فارغ|Vide
Sweet|Manis|प्यारा|Ngọt ngào|Dulce|মিষ্টি|لطيف|Mignon
Cosy|Nyaman|आरामदायक|Ấm cúng|Acogedor|আরামদায়ক|دافئ|Douillet
Iconic|Ikonik|लाजवाब|Biểu tượng|Icónico|আইকনিক|أيقوني|Iconique
Hang this on a wall|Gantung ini di dinding|इसे दीवार पर टाँगो|Treo món này lên tường|Cuelga esto en la pared|এটা দেয়ালে ঝোলাও|علّق هذا على الحائط|Accroche ça au mur
No space there|Tidak ada ruang di situ|वहाँ जगह नहीं|Không đủ chỗ ở đó|No hay espacio ahí|ওখানে জায়গা নেই|لا مساحة هناك|Pas de place ici
This one goes on the floor|Yang ini ditaruh di lantai|यह फ़र्श पर जाता है|Món này đặt trên sàn|Esto va en el suelo|এটা মেঝেতে বসবে|هذه توضع على الأرض|Ça se pose au sol
That spot is taken|Tempat itu sudah terisi|वह जगह भरी है|Chỗ đó có đồ rồi|Ese sitio está ocupado|ওই জায়গা দখল হয়ে আছে|هذا المكان مشغول|Cette place est prise
Place this on the floor|Taruh ini di lantai|इसे फ़र्श पर रखो|Đặt món này trên sàn|Pon esto en el suelo|এটা মেঝেতে রাখো|ضع هذا على الأرض|Pose ça au sol
Something is already there|Sudah ada sesuatu di sana|वहाँ पहले से कुछ है|Ở đó đã có đồ|Ya hay algo ahí|সেখানে আগেই কিছু আছে|يوجد شيء هناك بالفعل|Déjà occupé
Nowhere to shuffle it|Tidak ada tempat untuk menggesernya|इसे खिसकाने की जगह नहीं|Không còn chỗ để dời|No hay dónde moverlo|সরানোর জায়গা নেই|لا مكان لتحريكها|Impossible à déplacer
Not enough room to turn|Tidak cukup ruang untuk memutar|घुमाने की जगह नहीं|Không đủ chỗ để xoay|No hay espacio para girar|ঘোরানোর মতো জায়গা নেই|لا مساحة كافية للتدوير|Pas la place de tourner
Recolour not supported here|Ganti warna tidak tersedia di sini|यहाँ रंग नहीं बदल सकते|Không đổi màu được ở đây|Aquí no se puede cambiar el color|এখানে রং বদলানো যায় না|تغيير اللون غير متاح هنا|Couleur impossible ici
No space for a copy|Tidak ada ruang untuk salinan|कॉपी के लिए जगह नहीं|Không đủ chỗ để nhân đôi|No hay espacio para una copia|কপির জন্য জায়গা নেই|لا مساحة لنسخة|Pas de place pour une copie
Nothing to tidy yet|Belum ada yang perlu dirapikan|अभी सजाने को कुछ नहीं|Chưa có gì để dọn|Aún no hay nada que ordenar|গোছানোর মতো কিছু নেই|لا شيء لترتيبه بعد|Rien à ranger pour l'instant
Tidied up|Sudah rapi|सज गया|Đã gọn gàng|Ordenado|গুছিয়ে নেওয়া হয়েছে|تم الترتيب|Rangé
Nothing to build with yet|Belum ada bahan untuk membangun|अभी बनाने को कुछ नहीं|Chưa có gì để xây|Aún no hay nada con qué construir|বানানোর মতো কিছু এখনও নেই|لا شيء للبناء بعد|Rien pour construire pour l'instant
No space left in here|Ruangan sudah penuh|यहाँ जगह नहीं बची|Hết chỗ trong phòng rồi|No queda espacio aquí|এখানে আর জায়গা নেই|لم تبقَ مساحة هنا|Plus de place ici
Room built for you|Ruangan dibuat untukmu|तुम्हारे लिए कमरा तैयार|Phòng đã được xây cho bạn|Habitación creada para ti|তোমার জন্য ঘর বানানো হলো|غرفة صُنعت لك|Pièce créée pour toi
A little something|Sesuatu yang mungil|कुछ प्यारा सा|Một chút gì đó|Un detallito|ছোট্ট একটা কিছু|لمسة صغيرة|Un petit rien
Look applied|Tampilan diterapkan|लुक लग गया|Đã áp dụng phong cách|Estilo aplicado|লুক লাগানো হয়েছে|تم تطبيق المظهر|Style appliqué
you are here|kamu di sini|तुम यहाँ हो|bạn đang ở đây|estás aquí|তুমি এখানে|أنت هنا|tu es ici
Apply look|Terapkan tampilan|लुक लगाओ|Áp dụng phong cách|Aplicar estilo|লুক লাগাও|طبّق المظهر|Appliquer
All unlocked|Semua terbuka|सब खुल गया|Đã mở khóa tất cả|Todo desbloqueado|সব খোলা|تم فتح الكل|Tout est débloqué
You own every piece in the shop. Iconic.|Kamu punya semua perabot di toko. Ikonik.|दुकान की हर चीज़ तुम्हारी है। लाजवाब।|Bạn đã sở hữu mọi món trong cửa hàng. Đỉnh thật.|Tienes todo lo de la tienda. Icónico.|দোকানের সব জিনিস তোমার। আইকনিক।|تملك كل قطعة في المتجر. أيقوني.|Tu as toute la boutique. Iconique.
Floors, wallpaper & wall colour|Lantai, wallpaper & warna dinding|फ़र्श, वॉलपेपर और दीवार का रंग|Sàn, giấy dán tường & màu tường|Suelos, papel pintado y color de pared|মেঝে, ওয়ালপেপার ও দেয়ালের রং|الأرضيات وورق الجدران ولون الجدار|Sols, papier peint et couleur des murs
Your favourites|Favoritmu|तुम्हारे पसंदीदा|Mục yêu thích|Tus favoritos|তোমার প্রিয়গুলো|مفضلاتك|Tes favoris
Recently placed|Baru dipasang|हाल में रखी|Vừa đặt gần đây|Colocados hace poco|সম্প্রতি রাখা|وُضعت مؤخرًا|Posés récemment
No faves yet|Belum ada favorit|अभी कोई पसंदीदा नहीं|Chưa có mục yêu thích|Aún no hay favoritos|এখনও কোনো প্রিয় নেই|لا مفضلات بعد|Pas encore de favoris
Tap the ☆ on any piece to keep it here.|Ketuk ☆ di perabot mana saja untuk menyimpannya di sini.|किसी भी चीज़ पर ☆ दबाकर उसे यहाँ रखो।|Chạm ☆ trên món bất kỳ để giữ ở đây.|Toca la ☆ de cualquier mueble para guardarlo aquí.|যেকোনো জিনিসে ☆ ট্যাপ করে এখানে রাখো।|المس ☆ على أي قطعة لحفظها هنا.|Touche la ☆ d'un meuble pour le garder ici.
Nothing yet|Belum ada|अभी कुछ नहीं|Chưa có gì|Nada todavía|এখনও কিছু নেই|لا شيء بعد|Rien encore
Pieces you place show up here for quick reuse.|Perabot yang kamu pasang muncul di sini agar mudah dipakai lagi.|जो चीज़ें रखोगे वो दोबारा इस्तेमाल के लिए यहाँ दिखेंगी।|Đồ bạn đặt sẽ hiện ở đây để dùng lại nhanh.|Lo que coloques aparece aquí para reutilizarlo.|তুমি যা রাখবে তা এখানে দেখা যাবে, সহজে আবার ব্যবহার করতে।|القطع التي تضعها تظهر هنا لإعادة استخدامها بسرعة.|Tes meubles posés arrivent ici pour les reprendre.
Catalogue|Katalog|कैटलॉग|Danh mục|Catálogo|ক্যাটালগ|الكتالوج|Catalogue
tap 🔒 to unlock with hearts|ketuk 🔒 untuk membuka dengan hati|दिलों से खोलने के लिए 🔒 दबाओ|chạm 🔒 để mở khóa bằng tim|toca 🔒 para desbloquear con corazones|হার্ট দিয়ে খুলতে 🔒 ট্যাপ করো|المس 🔒 للفتح بالقلوب|touche 🔒 pour débloquer avec des cœurs
Drag a piece in — or tap ✨ for an instant room|Seret perabot masuk — atau ketuk ✨ untuk ruangan instan|कोई चीज़ अंदर खींचो — या तुरंत कमरे के लिए ✨ दबाओ|Kéo đồ vào — hoặc chạm ✨ để có phòng ngay|Arrastra un mueble, o toca ✨ para una habitación al instante|একটা জিনিস টেনে আনো — অথবা তাৎক্ষণিক ঘরের জন্য ✨ ট্যাপ করো|اسحب قطعة — أو المس ✨ لغرفة فورية|Glisse un meuble, ou touche ✨ pour une pièce express
Tap a piece to turn, recolour or remove|Ketuk perabot untuk memutar, ganti warna, atau hapus|घुमाने, रंग बदलने या हटाने के लिए चीज़ पर टैप करो|Chạm vào món đồ để xoay, đổi màu hoặc xóa|Toca un mueble para girarlo, cambiar color o quitarlo|ঘোরাতে, রং বদলাতে বা সরাতে একটা জিনিসে ট্যাপ করো|المس قطعة لتدويرها أو تلوينها أو إزالتها|Touche un meuble pour le tourner, colorer ou retirer
Little things can sit on tables & shelves|Barang mungil bisa ditaruh di meja & rak|छोटी चीज़ें मेज़ और शेल्फ़ पर रखी जा सकती हैं|Đồ nhỏ có thể đặt lên bàn & kệ|Las cosas pequeñas van en mesas y estantes|ছোট ছোট জিনিস টেবিল ও তাকে বসতে পারে|الأشياء الصغيرة توضع على الطاولات والرفوف|Les petits objets vont sur les tables et étagères
Pinch or tap ＋ to zoom in on the details|Cubit atau ketuk ＋ untuk memperbesar detail|बारीकियाँ देखने के लिए पिंच करो या ＋ दबाओ|Chụm hoặc chạm ＋ để phóng to chi tiết|Pellizca o toca ＋ para ver los detalles|খুঁটিনাটি দেখতে চিমটি কাটো বা ＋ ট্যাপ করো|اقرص أو المس ＋ لتكبير التفاصيل|Pince ou touche ＋ pour zoomer sur les détails
Hang it on a wall|Gantung di dinding|इसे दीवार पर टाँगो|Treo lên tường|Cuélgalo en la pared|এটা দেয়ালে ঝোলাও|علّقها على الحائط|Accroche-le au mur
Drop it on the floor|Taruh di lantai|इसे फ़र्श पर रखो|Thả xuống sàn|Suéltalo en el suelo|এটা মেঝেতে রাখো|ضعها على الأرض|Pose-le au sol
Fresh Idea|Ide Segar|नया आइडिया|Ý tưởng mới|Idea fresca|নতুন আইডিয়া|فكرة جديدة|Idée fraîche
a light|satu lampu|एक रोशनी|một chiếc đèn|una luz|একটা আলো|ضوء واحد|une lampe
bestie|sahabat|पक्की सहेली|bạn thân|mejor amiga|সখী|صديقة مقرّبة|meilleure amie
Thanks!|Makasih!|धन्यवाद!|Cảm ơn!|¡Gracias!|ধন্যবাদ!|شكرًا!|Merci !
Ta-da!|Tada!|टा-डा!|Tèn ten!|¡Tachán!|ট্যাডা!|تادا!|Tadaa !
On it|Siap dikerjakan|अभी करते हैं|Làm ngay|Voy|করছি|حالًا|J'y vais
The way you styled those walls… chef's kiss.|Cara kamu menata dinding itu… sempurna.|तुमने दीवारें जैसे सजाई हैं… कमाल।|Cách bạn trang trí mấy bức tường… đỉnh của chóp.|Cómo decoraste esas paredes… de chef.|দেয়ালগুলো যেভাবে সাজিয়েছ… একদম অসাধারণ।|طريقة تزيينك لهذه الجدران… مذهلة.|Tes murs… un vrai chef-d'œuvre.
Those tiny things on the surfaces are the detail everyone notices.|Barang mungil di atas permukaan itu detail yang semua orang perhatikan.|सतहों पर रखी वो छोटी चीज़ें वही बारीकी हैं जिस पर सबका ध्यान जाता है।|Mấy món nhỏ trên kệ chính là chi tiết ai cũng để ý.|Esas cositas sobre las superficies son el detalle que todos notan.|ওই ছোট ছোট জিনিসগুলোই সবার চোখে পড়ে।|تلك الأشياء الصغيرة على الأسطح هي التفصيل الذي يلاحظه الجميع.|Ces petits objets sur les meubles, c'est le détail que tout le monde voit.
This night lighting is pure magic|Pencahayaan malam ini benar-benar ajaib|ये रात की रोशनी तो जादू है|Ánh sáng đêm này đúng là phép màu|Esta luz nocturna es pura magia|এই রাতের আলোটা একেবারে জাদু|إضاءة الليل هذه سحر خالص|Cette lumière de nuit, c'est magique
That golden hour glow — I never want to leave.|Cahaya senja keemasan itu — aku nggak mau pulang.|वो सुनहरी शाम की चमक — मैं कभी जाना नहीं चाहती।|Ánh hoàng hôn vàng ấy — mình chẳng muốn về.|Ese brillo de hora dorada: no quiero irme nunca.|ওই সোনালি আভা — আমি আর যেতেই চাই না।|ذلك التوهّج الذهبي — لا أريد المغادرة أبدًا.|Cette lueur d'heure dorée : je ne veux plus partir.
Minimal and dreamy — you know exactly when to stop.|Minimalis dan syahdu — kamu tahu kapan harus berhenti.|सादा और सपनीला — तुम्हें पता है कब रुकना है।|Tối giản mà mơ màng — bạn biết chính xác khi nào dừng.|Minimalista y soñador: sabes justo cuándo parar.|মিনিমাল আর স্বপ্নিল — কখন থামতে হয় তুমি ঠিক জানো।|بسيط وحالم — تعرف تمامًا متى تتوقف.|Minimaliste et rêveur : tu sais quand t'arrêter.
Can I move in? I'm asking seriously.|Boleh aku pindah ke sini? Aku serius.|क्या मैं यहाँ रह सकती हूँ? मैं सच में पूछ रही हूँ।|Mình dọn vào ở được không? Hỏi thật đấy.|¿Me puedo mudar aquí? Lo digo en serio.|আমি কি এখানে থাকতে আসতে পারি? সিরিয়াসলি জিজ্ঞেস করছি।|هل يمكنني السكن هنا؟ أسأل بجدية.|Je peux emménager ? Je suis sérieuse.
Claimed today — a new wish arrives tomorrow|Sudah diklaim hari ini — permintaan baru datang besok|आज ले लिया — नई इच्छा कल आएगी|Đã nhận hôm nay — điều ước mới sẽ đến vào ngày mai|Reclamado hoy: mañana llega un nuevo deseo|আজ নেওয়া হয়েছে — কাল নতুন একটা ইচ্ছা আসবে|تم الاستلام اليوم — أمنية جديدة غدًا|Reçu aujourd'hui : un nouveau vœu arrive demain
Claimed|Sudah diklaim|ले लिया|Đã nhận|Reclamado|নেওয়া হয়েছে|تم الاستلام|Reçu
Already claimed today|Sudah diklaim hari ini|आज पहले ही ले लिया|Hôm nay đã nhận rồi|Ya lo reclamaste hoy|আজ আগেই নেওয়া হয়েছে|تم الاستلام اليوم مسبقًا|Déjà reçu aujourd'hui
Not quite there yet|Belum sepenuhnya|अभी पूरा नहीं हुआ|Chưa đủ đâu|Todavía no|এখনও পুরোপুরি হয়নি|لم يكتمل بعد|Pas encore
No visitors yet|Belum ada tamu|अभी कोई मेहमान नहीं|Chưa có khách|Aún no hay visitas|এখনও কোনো অতিথি নেই|لا زوار بعد|Pas encore d'invités
Keep decorating — someone always drops by.|Terus menghias — pasti ada yang mampir.|सजाते रहो — कोई न कोई ज़रूर आएगा।|Cứ trang trí tiếp — thế nào cũng có người ghé.|Sigue decorando: siempre pasa alguien.|সাজাতে থাকো — কেউ না কেউ আসবেই।|واصل التزيين — دائمًا يمرّ أحدهم.|Décore encore : quelqu'un passe toujours.
Guest|Tamu|मेहमान|Khách|Invitada|অতিথি|ضيف|Invitée
Tap the photo to stamp|Ketuk foto untuk menempel|ठप्पा लगाने के लिए फ़ोटो पर टैप करो|Chạm vào ảnh để dán|Toca la foto para estampar|স্ট্যাম্প করতে ছবিতে ট্যাপ করো|المس الصورة لإضافة|Touche la photo pour tamponner
Stamping off|Stiker nonaktif|ठप्पा बंद|Tắt dán nhãn|Estampado desactivado|স্ট্যাম্প বন্ধ|الإضافة متوقفة|Tampon désactivé
Saved to your album|Tersimpan di albummu|तुम्हारे एल्बम में सेव हो गया|Đã lưu vào album|Guardado en tu álbum|তোমার অ্যালবামে সেভ হয়েছে|حُفظت في ألبومك|Gardée dans ton album
recreate a room any time|buat ulang ruangan kapan saja|कभी भी कमरा दोबारा बनाओ|tạo lại phòng bất cứ lúc nào|recrea una habitación cuando quieras|যেকোনো সময় একটা ঘর আবার বানাও|أعد إنشاء غرفة في أي وقت|recrée une pièce quand tu veux
No photos yet — open 📷 Photo Mode and tap|Belum ada foto — buka 📷 Mode Foto lalu ketuk|अभी कोई फ़ोटो नहीं — 📷 फ़ोटो मोड खोलो और दबाओ|Chưa có ảnh — mở 📷 Chế độ ảnh rồi chạm|Aún no hay fotos: abre el 📷 Modo foto y toca|এখনও কোনো ছবি নেই — 📷 ছবি মোড খুলে ট্যাপ করো|لا صور بعد — افتح 📷 وضع التصوير والمس|Aucune photo : ouvre le 📷 Mode photo et touche
Recreate|Buat ulang|दोबारा बनाओ|Tạo lại|Recrear|আবার বানাও|إعادة إنشاء|Recréer
Recreated from your album|Dibuat ulang dari albummu|तुम्हारे एल्बम से दोबारा बना|Đã tạo lại từ album|Recreado desde tu álbum|তোমার অ্যালবাম থেকে আবার বানানো হলো|أُعيد إنشاؤها من ألبومك|Recréé depuis ton album
Delete|Hapus|मिटाएँ|Xóa|Eliminar|মুছে ফেলো|حذف|Supprimer
Save|Simpan|सेव|Lưu|Guardar|সেভ|حفظ|Garder
Load|Muat|लोड|Tải|Cargar|লোড|تحميل|Charger
empty|kosong|खाली|trống|vacío|খালি|فارغ|vide
That slot is empty|Slot itu kosong|वह स्लॉट खाली है|Ô đó đang trống|Esa ranura está vacía|ওই স্লট খালি|هذه الخانة فارغة|Cet emplacement est vide
Slot data is corrupted|Data slot rusak|स्लॉट का डेटा ख़राब है|Dữ liệu ô bị lỗi|Los datos de la ranura están dañados|স্লটের ডেটা নষ্ট|بيانات الخانة تالفة|Les données sont abîmées
That design is empty or corrupted|Desain itu kosong atau rusak|वह डिज़ाइन खाली या ख़राब है|Thiết kế đó trống hoặc bị lỗi|Ese diseño está vacío o dañado|ওই ডিজাইনটা খালি বা নষ্ট|هذا التصميم فارغ أو تالف|Ce design est vide ou abîmé
Unable to save - invalid design state|Gagal menyimpan - desain tidak valid|सेव नहीं हो सका - डिज़ाइन अमान्य|Không lưu được - thiết kế không hợp lệ|No se pudo guardar: diseño no válido|সেভ করা গেল না - ডিজাইনের অবস্থা সঠিক নয়|تعذّر الحفظ - تصميم غير صالح|Sauvegarde impossible : design non valide
Sound off|Suara mati|आवाज़ बंद|Tắt âm|Sonido desactivado|শব্দ বন্ধ|الصوت متوقف|Son coupé
Sound on|Suara nyala|आवाज़ चालू|Bật âm|Sonido activado|শব্দ চালু|الصوت يعمل|Son activé
The room is already empty|Ruangan sudah kosong|कमरा पहले से खाली है|Phòng đã trống rồi|La habitación ya está vacía|ঘর আগে থেকেই খালি|الغرفة فارغة بالفعل|La pièce est déjà vide
Floor|Lantai|फ़र्श|Sàn|Suelo|মেঝে|أرضية|Sol
Paper|Wallpaper|वॉलपेपर|Giấy dán|Papel|কাগজ|ورق|Papier
Wall|Dinding|दीवार|Tường|Pared|দেয়াল|جدار|Mur
bundles & today's deals|paket & promo hari ini|बंडल और आज के ऑफ़र|combo & ưu đãi hôm nay|packs y ofertas de hoy|বান্ডেল ও আজকের অফার|الحزم وعروض اليوم|packs et offres du jour
SALE|DISKON|सेल|GIẢM GIÁ|OFERTA|সেল|تخفيض|PROMO
TOP|ATAS|ऊपर|TRÊN|ENCIMA|সেরা|فوق|DESSUS
WALL|DINDING|दीवार|TƯỜNG|PARED|দেয়াল|جدار|MUR
casual|santai|कैज़ुअल|thoải mái|casual|সাধারণ|عفوي|cool
cozy|nyaman|आरामदायक|ấm cúng|acogedor|আরামদায়ক|دافئ|douillet
cute|imut|प्यारा|dễ thương|tierno|মিষ্টি|لطيف|mignon
dreamy|syahdu|सपनीला|mơ màng|soñador|স্বপ্নিল|حالم|rêveur
elegant|elegan|शानदार|thanh lịch|elegante|মার্জিত|أنيق|élégant
minimal|minimalis|सादा|tối giản|minimalista|মিনিমাল|بسيط|minimaliste
modern|modern|मॉडर्न|hiện đại|moderno|আধুনিক|عصري|moderne
natural|alami|प्राकृतिक|tự nhiên|natural|প্রাকৃতিক|طبيعي|naturel
playful|ceria|चंचल|tinh nghịch|divertido|চঞ্চল|مرح|rigolo
sweet|manis|मीठा|ngọt ngào|dulce|মিষ্টি|حلو|doux
Vibe|Suasana|वाइब|Không khí|Vibra|ভাইব|الأجواء|Vibe
Designer Level|Level Desainer|डिज़ाइनर लेवल|Cấp nhà thiết kế|Nivel de diseñadora|ডিজাইনার লেভেল|مستوى المصمم|Niveau déco
Upgrade|Tingkatkan|अपग्रेड|Nâng cấp|Mejorar|আপগ্রেড|ترقية|Améliorer
hearts from visitors|hati dari tamu|मेहमानों से दिल|tim từ khách|corazones de visitas|অতিথিদের থেকে হার্ট|قلوب من الزوار|cœurs des invités
Combo Fever|Demam Kombo|कॉम्बो बुखार|Cơn sốt combo|Fiebre de combos|কম্বো জ্বর|حمّى الكومبو|Fièvre combo
Golden Hour Guests|Tamu Jam Emas|सुनहरे मेहमान|Khách giờ vàng|Visitas de hora dorada|সোনালি অতিথির ক্ষণ|ضيوف الساعة الذهبية|Invités heure dorée
Sparkle Day|Hari Berkilau|चमक दिवस|Ngày lấp lánh|Día brillante|ঝিকিমিকি দিন|يوم البريق|Jour d'éclat
Heart Rain|Hujan Hati|दिलों की बारिश|Mưa tim|Lluvia de corazones|হার্ট বৃষ্টি|مطر القلوب|Pluie de cœurs
Chain placements for double combo hearts|Pasang beruntun untuk hati kombo ganda|लगातार चीज़ें रखो, कॉम्बो दिल दोगुने|Đặt liên tiếp để nhân đôi tim combo|Encadena colocaciones para el doble de corazones|দ্বিগুণ কম্বো হার্টের জন্য একের পর এক রাখো|ضع القطع تباعًا لتضاعف قلوب الكومبو|Enchaîne les poses pour doubler les cœurs combo
Golden visitors bring triple hearts|Tamu emas membawa hati tiga kali lipat|सुनहरे मेहमान तिगुने दिल लाते हैं|Khách vàng mang gấp ba tim|Las visitas doradas traen el triple de corazones|সোনালি অতিথিরা তিনগুণ হার্ট আনে|الزوار الذهبيون يجلبون ثلاثة أضعاف القلوب|Les invités dorés donnent le triple de cœurs
Double XP for everything you do|XP ganda untuk semua yang kamu lakukan|हर काम पर दोगुना XP|Nhân đôi XP cho mọi việc|XP doble en todo lo que hagas|তুমি যা করো তার সবকিছুতে দ্বিগুণ XP|خبرة مضاعفة لكل ما تفعله|XP doublée pour tout
Visitors give +50% hearts|Tamu memberi +50% hati|मेहमान +50% दिल देते हैं|Khách tặng thêm 50% tim|Las visitas dan +50% de corazones|অতিথিরা +৫০% বেশি হার্ট দেয়|الزوار يمنحون قلوبًا أكثر بـ50%|Les invités donnent +50% de cœurs
Come back tomorrow for more|Kembali besok untuk bonus lagi|कल फिर आओ, और मिलेगा|Mai quay lại để nhận thêm|Vuelve mañana por más|আরও পেতে কাল ফিরে এসো|عد غدًا لتحصل على المزيد|Reviens demain pour plus
Golden Visit|Kunjungan Emas|सुनहरी मुलाक़ात|Chuyến thăm vàng|Visita dorada|সোনালি সফর|زيارة ذهبية|Visite dorée
Dream Star|Bintang Impian|सपनों का तारा|Ngôi sao mơ ước|Estrella de ensueño|ড্রিম স্টার|نجمة الأحلام|Étoile de rêve
Cute Week|Minggu Imut|क्यूट सप्ताह|Tuần dễ thương|Semana tierna|মিষ্টি সপ্তাহ|أسبوع اللطافة|Semaine mignonne
Elegant Week|Minggu Elegan|एलिगेंट सप्ताह|Tuần thanh lịch|Semana elegante|অভিজাত সপ্তাহ|أسبوع الأناقة|Semaine élégante
Dreamy Week|Minggu Mimpi|सपनों का सप्ताह|Tuần mộng mơ|Semana de ensueño|স্বপ্নিল সপ্তাহ|أسبوع الأحلام|Semaine rêveuse
Garden Week|Minggu Taman|बगीचा सप्ताह|Tuần khu vườn|Semana jardín|বাগান সপ্তাহ|أسبوع الحديقة|Semaine jardin
Playful Week|Minggu Ceria|मस्ती सप्ताह|Tuần vui nhộn|Semana divertida|মজার সপ্তাহ|أسبوع المرح|Semaine ludique
Modern Week|Minggu Modern|मॉडर्न सप्ताह|Tuần hiện đại|Semana moderna|আধুনিক সপ্তাহ|أسبوع الحداثة|Semaine moderne`;
  const RAW_PATS = `Vibe {0}/70|Suasana {0}/70|वाइब {0}/70|Không khí {0}/70|Vibra {0}/70|ভাইব {0}/70|الأجواء {0}/70|Vibe {0}/70
{0} hearts|{0} hati|{0} दिल|{0} tim|{0} corazones|{0}টি হার্ট|{0} قلب|{0} cœurs
{0} ♡ hearts|{0} ♡ hati|{0} ♡ दिल|{0} ♡ tim|{0} ♡ corazones|{0}টি ♡ হার্ট|{0} ♡ قلب|{0} ♡ cœurs
{0} stickers|{0} stiker|{0} स्टिकर|{0} nhãn dán|{0} pegatinas|{0}টি স্টিকার|{0} ملصق|{0} stickers
Claim +{0}|Klaim +{0}|लो +{0}|Nhận +{0}|Reclamar +{0}|নাও +{0}|استلم +{0}|Recevoir +{0}
{0} — built for you|{0} — dibuat untukmu|{0} — तुम्हारे लिए बना|{0} — xây cho bạn|{0}: creado para ti|{0} — তোমার জন্য বানানো|{0} — صُنع لك|{0} : créé pour toi
{0} floor|Lantai {0}|{0} फ़र्श|Sàn {0}|Suelo: {0}|{0} মেঝে|أرضية {0}|Sol : {0}
{0} wallpaper|Wallpaper {0}|{0} वॉलपेपर|Giấy dán {0}|Papel: {0}|{0} ওয়ালপেপার|ورق {0}|Papier : {0}
{0} wallpaper unlocked|Wallpaper {0} terbuka|{0} वॉलपेपर खुला|Đã mở giấy dán {0}|Papel {0} desbloqueado|{0} ওয়ালপেপার খোলা হলো|تم فتح ورق {0}|Papier {0} débloqué
Locked — earn the {0} sticker|Terkunci — dapatkan stiker {0}|बंद है — {0} स्टिकर कमाओ|Đã khóa — hãy nhận nhãn {0}|Bloqueado: consigue la pegatina {0}|বন্ধ — {0} স্টিকারটা জিতে নাও|مقفل — اكسب ملصق {0}|Verrouillé : gagne le sticker {0}
{0} added to Faves|{0} masuk Favorit|{0} पसंदीदा में जुड़ा|Đã thêm {0} vào Yêu thích|{0} añadido a Favoritos|{0} প্রিয়তে যোগ হয়েছে|أُضيف {0} إلى المفضلة|{0} ajouté aux favoris
{0} look applied|Tampilan {0} diterapkan|{0} लुक लग गया|Đã áp dụng phong cách {0}|Estilo {0} aplicado|{0} লুক লাগানো হয়েছে|تم تطبيق مظهر {0}|Style {0} appliqué
{0} more hearts for {1}|Butuh {0} hati lagi untuk {1}|{1} के लिए {0} और दिल चाहिए|Cần thêm {0} tim cho {1}|Faltan {0} corazones para {1}|{1}-এর জন্য আরও {0}টি হার্ট লাগবে|تحتاج {0} قلبًا إضافيًا لـ {1}|Encore {0} cœurs pour {1}
{0} more hearts — welcome a visitor|Butuh {0} hati lagi — sambut tamu|{0} और दिल चाहिए — मेहमान का स्वागत करो|Cần thêm {0} tim — hãy đón khách|Faltan {0} corazones: recibe una visita|আরও {0}টি হার্ট লাগবে — একজন অতিথিকে স্বাগত জানাও|تحتاج {0} قلبًا إضافيًا — استقبل زائرًا|Encore {0} cœurs : reçois un invité
{0} set unlocked!|Set {0} terbuka!|{0} सेट खुल गया!|Đã mở bộ {0}!|¡Set {0} desbloqueado!|{0} সেট খুলে গেছে!|تم فتح طقم {0}!|Set {0} débloqué !
{0} bundle|paket {0}|{0} बंडल|combo {0}|pack {0}|{0} বান্ডেল|حزمة {0}|pack {0}
Unlocked {0}|{0} terbuka|{0} खुल गया|Đã mở khóa {0}|{0} desbloqueado|{0} খোলা হলো|تم فتح {0}|{0} débloqué
Tap a wall to hang the {0}|Ketuk dinding untuk menggantung {0}|{0} टाँगने के लिए दीवार पर टैप करो|Chạm vào tường để treo {0}|Toca una pared para colgar: {0}|{0} ঝোলাতে দেয়ালে ট্যাপ করো|المس جدارًا لتعليق {0}|Touche un mur pour accrocher : {0}
Drop the {0} on a table, shelf or floor|Taruh {0} di meja, rak, atau lantai|{0} को मेज़, शेल्फ़ या फ़र्श पर रखो|Đặt {0} lên bàn, kệ hoặc sàn|Pon {0} en una mesa, estante o suelo|{0} টেবিল, তাক বা মেঝেতে রাখো|ضع {0} على طاولة أو رف أو الأرض|Pose {0} sur une table, étagère ou sol
Tap the floor to place the {0}|Ketuk lantai untuk menaruh {0}|{0} रखने के लिए फ़र्श पर टैप करो|Chạm vào sàn để đặt {0}|Toca el suelo para colocar: {0}|{0} রাখতে মেঝেতে ট্যাপ করো|المس الأرض لوضع {0}|Touche le sol pour poser : {0}
pieces {0}|perabot {0}|चीज़ें {0}|món đồ {0}|muebles {0}|জিনিস {0}|قطع {0}|meubles {0}
wall decor {0}|hiasan dinding {0}|दीवार सजावट {0}|đồ treo tường {0}|decoración de pared {0}|দেয়ালের সাজ {0}|زينة الجدار {0}|déco murale {0}
on surfaces {0}|di atas permukaan {0}|सतहों पर {0}|trên mặt kệ {0}|sobre superficies {0}|তলের ওপর {0}|على الأسطح {0}|sur les meubles {0}
beds {0}|ranjang {0}|पलंग {0}|giường {0}|camas {0}|খাট {0}|أسرّة {0}|lits {0}
seating {0}|kursi {0}|सीटें {0}|ghế {0}|asientos {0}|আসন {0}|مقاعد {0}|sièges {0}
surfaces {0}|meja & rak {0}|सतहें {0}|bàn & kệ {0}|superficies {0}|তল {0}|أسطح {0}|surfaces {0}
lighting {0}|lampu {0}|रोशनी {0}|đèn {0}|luces {0}|আলো {0}|إضاءة {0}|lampes {0}
decor {0}|dekor {0}|सजावट {0}|trang trí {0}|decoración {0}|সাজসজ্জা {0}|ديكور {0}|déco {0}
textiles {0}|kain {0}|कपड़े {0}|đồ vải {0}|textiles {0}|কাপড় {0}|مفروشات {0}|textiles {0}
bestie bonus +{0}|bonus sahabat +{0}|सहेली बोनस +{0}|thưởng bạn thân +{0}|bonus de mejor amiga +{0}|সখী বোনাস +{0}|مكافأة الصديقة +{0}|bonus meilleure amie +{0}
gift: {0}|hadiah: {0}|तोहफ़ा: {0}|quà: {0}|regalo: {0}|উপহার: {0}|هدية: {0}|cadeau : {0}
little gift +{0}|hadiah kecil +{0}|छोटा तोहफ़ा +{0}|quà nhỏ +{0}|regalito +{0}|ছোট উপহার +{0}|هدية صغيرة +{0}|cadeau +{0}
{0} I would love {1}.|{0} Aku ingin {1}.|{0} मुझे चाहिए: {1}।|{0} Mình rất muốn {1}.|{0} Me encantaría {1}.|{0} আমার {1} খুব ভালো লাগবে।|{0} أتمنى {1}.|{0} J'aimerais {1}.
That {0} up there is my favourite thing in here.|{0} di atas sana itu favoritku di sini.|ऊपर वाला वो {0} यहाँ मेरी सबसे पसंदीदा चीज़ है।|{0} trên kia là món mình thích nhất ở đây.|Ese {0} de arriba es lo que más me gusta aquí.|ওপরের ওই {0} এখানে আমার সবচেয়ে প্রিয় জিনিস।|{0} هناك في الأعلى هو المفضل لدي هنا.|Ce {0} là-haut, c'est mon préféré ici.
That {0} on the shelf is my favourite thing in here.|{0} di rak itu favoritku di sini.|शेल्फ़ पर रखा वो {0} यहाँ मेरी सबसे पसंदीदा चीज़ है।|{0} trên kệ là món mình thích nhất ở đây.|Ese {0} del estante es lo que más me gusta aquí.|তাকের ওই {0} এখানে আমার সবচেয়ে প্রিয় জিনিস।|{0} على الرف هو المفضل لدي هنا.|Ce {0} sur l'étagère, c'est mon préféré ici.
That {0} is my favourite thing in here.|{0} itu favoritku di sini.|वो {0} यहाँ मेरी सबसे पसंदीदा चीज़ है।|{0} là món mình thích nhất ở đây.|Ese {0} es lo que más me gusta aquí.|ওই {0} এখানে আমার সবচেয়ে প্রিয় জিনিস।|{0} هو المفضل لدي هنا.|Ce {0}, c'est mon préféré ici.
I cannot stop looking at the {0} up there.|Aku nggak bisa berhenti menatap {0} di atas sana.|मैं ऊपर वाले {0} से नज़रें नहीं हटा पा रही।|Mình không rời mắt khỏi {0} trên kia được.|No puedo dejar de mirar ese {0} de arriba.|ওপরের ওই {0} থেকে আমি চোখ ফেরাতে পারছি না।|لا أستطيع التوقف عن النظر إلى {0} في الأعلى.|Je n'arrête pas de regarder ce {0} là-haut.
I cannot stop looking at the {0} on the shelf.|Aku nggak bisa berhenti menatap {0} di rak.|मैं शेल्फ़ वाले {0} से नज़रें नहीं हटा पा रही।|Mình không rời mắt khỏi {0} trên kệ được.|No puedo dejar de mirar ese {0} del estante.|তাকের ওই {0} থেকে আমি চোখ ফেরাতে পারছি না।|لا أستطيع التوقف عن النظر إلى {0} على الرف.|Je n'arrête pas de regarder ce {0} sur l'étagère.
I cannot stop looking at the {0}.|Aku nggak bisa berhenti menatap {0}.|मैं {0} से नज़रें नहीं हटा पा रही।|Mình không rời mắt khỏi {0} được.|No puedo dejar de mirar ese {0}.|{0} থেকে আমি চোখ ফেরাতে পারছি না।|لا أستطيع التوقف عن النظر إلى {0}.|Je n'arrête pas de regarder ce {0}.
Okay, the {0} — perfect choice.|Oke, {0} — pilihan sempurna.|अच्छा, {0} — एकदम सही चुनाव।|Được đấy, {0} — lựa chọn hoàn hảo.|Vale, {0}: elección perfecta.|আচ্ছা, {0} — একদম নিখুঁত পছন্দ।|حسنًا، {0} — اختيار مثالي.|Bon, {0} : choix parfait.
The {0} floor with {1} walls? Genius.|Lantai {0} dengan dinding {1}? Jenius.|{0} फ़र्श के साथ {1} दीवारें? कमाल।|Sàn {0} với tường {1}? Thiên tài.|¿Suelo {0} con paredes {1}? Genial.|{0} মেঝের সাথে {1} দেয়াল? প্রতিভা।|أرضية {0} مع جدران {1}؟ عبقري.|Sol {0} et murs {1} ? Génial.
The whole {0} mood is SO you.|Suasana {0} ini kamu banget.|ये पूरा {0} मूड बिल्कुल तुम्हारे जैसा है।|Cả không khí {0} này đúng chất bạn.|Todo este ambiente {0} es MUY tú.|পুরো {0} মুডটা একদম তোমার মতো।|هذا الجو {0} يشبهك تمامًا.|Ce style {0}, c'est TOUT toi.
So much personality in {0} pieces!|Banyak sekali karakter dalam {0} perabot!|{0} चीज़ों में कितनी पर्सनैलिटी!|Thật cá tính với {0} món đồ!|¡Cuánta personalidad en {0} muebles!|{0}টি জিনিসে কত ব্যক্তিত্ব!|كم من الشخصية في {0} قطعة!|Tant de personnalité en {0} meubles !
{0} ♡ from {1}|{0} ♡ dari {1}|{1} से {0} ♡|{0} ♡ từ {1}|{0} ♡ de {1}|{1}-এর কাছ থেকে {0} ♡|{0} ♡ من {1}|{0} ♡ de {1}
{0} left you the {1}!|{0} meninggalkan {1} untukmu!|{0} तुम्हारे लिए {1} छोड़ गई!|{0} để lại {1} cho bạn!|¡{0} te dejó: {1}!|{0} তোমার জন্য {1} রেখে গেছে!|ترك لك {0} {1}!|{0} t'offre {1} !
{0} sticker! +{1}|Stiker {0}! +{1}|{0} स्टिकर! +{1}|Nhãn {0}! +{1}|¡Pegatina {0}! +{1}|{0} স্টিকার! +{1}|ملصق {0}! +{1}|Sticker {0} ! +{1}
Create {0}.|Buat {0}.|बनाओ: {0}।|Hãy tạo {0}.|Crea {0}.|{0} বানাও।|اصنع {0}.|Crée {0}.
Daily wish complete! +{0}|Permintaan harian selesai! +{0}|आज की इच्छा पूरी! +{0}|Hoàn thành điều ước hôm nay! +{0}|¡Deseo diario cumplido! +{0}|দৈনিক ইচ্ছা পূর্ণ! +{0}|اكتملت أمنية اليوم! +{0}|Vœu du jour réussi ! +{0}
{0} 🎁 left you a {1}.|{0} 🎁 meninggalkan {1} untukmu.|{0} 🎁 तुम्हारे लिए {1} छोड़ा।|{0} 🎁 để lại {1} cho bạn.|{0} 🎁 te dejó: {1}.|{0} 🎁 তোমার জন্য একটা {1} রেখে গেছে।|{0} 🎁 ترك لك {1}.|{0} 🎁 t'offre {1}.
left you a {0}.|meninggalkan {0} untukmu.|तुम्हारे लिए {0} छोड़ा।|để lại {0} cho bạn.|te dejó: {0}.|তোমার জন্য একটা {0} রেখে গেছে।|ترك لك {0}.|t'offre {0}.
{0}/9 saved|{0}/9 tersimpan|{0}/9 सेव|Đã lưu {0}/9|{0}/9 guardadas|{0}/9 সেভ|{0}/9 محفوظة|{0}/9 gardées
{0} pieces|{0} perabot|{0} चीज़ें|{0} món|{0} muebles|{0}টি জিনিস|{0} قطع|{0} meubles
{0} piece|{0} perabot|{0} चीज़|{0} món|{0} mueble|{0}টি জিনিস|قطعة {0}|{0} meuble
{0} frame|Bingkai {0}|{0} फ़्रेम|Khung {0}|Marco {0}|{0} ফ্রেম|إطار {0}|Cadre {0}
{0} filter|Filter {0}|{0} फ़िल्टर|Bộ lọc {0}|Filtro {0}|{0} ফিল্টার|فلتر {0}|Filtre {0}
Slot {0}|Slot {0}|स्लॉट {0}|Ô {0}|Ranura {0}|স্লট {0}|الخانة {0}|Place {0}
Saved to slot {0}|Tersimpan di slot {0}|स्लॉट {0} में सेव|Đã lưu vào ô {0}|Guardado en la ranura {0}|স্লট {0}-এ সেভ হয়েছে|حُفظ في الخانة {0}|Gardé à la place {0}
Loaded slot {0}|Slot {0} dimuat|स्लॉट {0} लोड हुआ|Đã tải ô {0}|Ranura {0} cargada|স্লট {0} লোড হয়েছে|تم تحميل الخانة {0}|Place {0} chargée
Vibe {0}|Suasana {0}|वाइब {0}|Không khí {0}|Vibra {0}|ভাইব {0}|الأجواء {0}|Vibe {0}
Empty {0}|Kosong {0}|खाली {0}|Trống {0}|Vacío {0}|খালি {0}|فارغ {0}|{0} vide
Sweet {0}|Manis {0}|प्यारा {0}|Ngọt ngào {0}|Dulce {0}|মিষ্টি {0}|لطيف {0}|{0} mignon
Cosy {0}|Nyaman {0}|आरामदायक {0}|Ấm cúng {0}|Acogedor {0}|আরামদায়ক {0}|دافئ {0}|{0} douillet
Dreamy {0}|Syahdu {0}|सपनीला {0}|Mơ màng {0}|Soñador {0}|স্বপ্নিল {0}|حالم {0}|{0} rêveur
Iconic {0}|Ikonik {0}|लाजवाब {0}|Biểu tượng {0}|Icónico {0}|আইকনিক {0}|أيقوني {0}|{0} iconique
Level {0}!|Level {0}!|लेवल {0}!|Cấp {0}!|¡Nivel {0}!|লেভেল {0}!|المستوى {0}!|Niveau {0} !
Lv {0}|Lv {0}|लेवल {0}|Cấp {0}|Nv {0}|লেভেল {0}|مستوى {0}|Nv {0}
Combo x{0}!|Kombo x{0}!|कॉम्बो x{0}!|Combo x{0}!|¡Combo x{0}!|কম্বো x{0}!|كومبو x{0}!|Combo x{0} !
Dream Star Lv {0}|Bintang Impian Lv {0}|सपनों का तारा लेवल {0}|Ngôi sao mơ ước cấp {0}|Estrella de ensueño nv {0}|ড্রিম স্টার লেভেল {0}|نجمة الأحلام مستوى {0}|Étoile de rêve nv {0}
Best combo {0}|Kombo terbaik {0}|सबसे अच्छा कॉम्बो {0}|Combo cao nhất {0}|Mejor combo {0}|সেরা কম্বো {0}|أفضل كومبو {0}|Meilleur combo {0}
{0}-day streak|Beruntun {0} hari|{0} दिन की लगातार जीत|Chuỗi {0} ngày|Racha de {0} días|{0} দিনের ধারা|سلسلة {0} أيام|Série de {0} jours
Today's event: {0}|Event hari ini: {0}|आज का इवेंट: {0}|Sự kiện hôm nay: {0}|Evento de hoy: {0}|আজকের ইভেন্ট: {0}|حدث اليوم: {0}|Fête du jour : {0}
Upgrade ♡ {0}|Tingkatkan ♡ {0}|अपग्रेड ♡ {0}|Nâng cấp ♡ {0}|Mejorar ♡ {0}|আপগ্রেড ♡ {0}|ترقية ♡ {0}|Améliorer ♡ {0}
{0}% hearts from visitors|{0}% hati dari tamu|मेहमानों से {0}% दिल|{0}% tim từ khách|{0}% corazones de visitas|অতিথিদের থেকে {0}% হার্ট|{0}% قلوب من الزوار|{0}% de cœurs des invités`;
  const norm = (s) => s.replace(/[‘’]/g, "'").replace(/\s+/g, ' ').trim();
  const D = new Map(),
    DL = new Map(),
    PATS = [];
  RAW_DICT.split('\n').forEach((ln) => {
    const p = ln.split('|');
    if (p.length !== LANGS.length) return;
    const k = norm(p[0]);
    D.set(k, p);
    if (!DL.has(k.toLowerCase())) DL.set(k.toLowerCase(), p);
  });
  const esc = (s) => s.replace(/[.*+?^$()|[\]\\]/g, '\\$&');
  RAW_PATS.split('\n').forEach((ln) => {
    const p = ln.split('|');
    if (p.length !== LANGS.length) return;
    const src = esc(norm(p[0]))
      .replace(/\\?\{(\d)\\?\}/g, '(.+?)')
      .replace(/ /g, '\\s+');
    PATS.push({
      re: new RegExp('^' + src + '$', 'i'),
      lit: p[0].replace(/\{\d\}/g, '').length,
      t: p,
    });
  });
  PATS.sort((a, b) => b.lit - a.lit);
  // phrase list for last-resort in-string replacement (longest first)
  const PHRASES = Array.from(D.keys())
    .filter((k) => k.length >= 3)
    .sort((a, b) => b.length - a.length);

  let lang = 'en',
    order = LANGS.slice(),
    li = 0;
  const cache = new Map();
  const lowerFirst = (s) => (CASED[lang] ? s.charAt(0).toLowerCase() + s.slice(1) : s);

  function lookup(core) {
    const k = norm(core);
    let e = D.get(k);
    if (e) return e[li];
    e = DL.get(k.toLowerCase());
    if (e) return /^[a-z]/.test(k) ? lowerFirst(e[li]) : e[li];
    return null;
  }
  function trCore(core) {
    let r = lookup(core);
    if (r !== null) return r;
    const k = norm(core);
    if (k.indexOf(' · ') !== -1) return k.split(' · ').map(tr).join(' · ');
    for (let i = 0; i < PATS.length; i++) {
      const m = PATS[i].re.exec(k);
      if (m) return PATS[i].t[li].replace(/\{(\d)\}/g, (_, n) => tr(m[+n + 1] || ''));
    }
    // modifier + noun ("lavender canopy bed", "Sugar Nook")
    const mm = /^(\S+) (.+)$/.exec(k);
    if (mm) {
      const a = lookup(mm[1]),
        b = lookup(mm[2]);
      if (a !== null && b !== null) {
        let out = NOUN_FIRST[lang] ? b + ' ' + a : a + ' ' + b;
        if (/^[a-z]/.test(k)) out = CASED[lang] ? out.toLowerCase() : out;
        return out;
      }
    }
    // several sentences glued together
    const sent = k.split(/(?<=[.!?…])\s+(?=[A-Z])/);
    if (sent.length > 1) return sent.map(tr).join(' ');
    // last resort: swap known phrases inside the string
    let out = k,
      hit = false;
    for (let i = 0; i < PHRASES.length; i++) {
      const ph = PHRASES[i];
      const idx = out.toLowerCase().indexOf(ph.toLowerCase());
      if (idx === -1) continue;
      const before = out.charAt(idx - 1),
        after = out.charAt(idx + ph.length);
      if (/[A-Za-z]/.test(before) || /[A-Za-z]/.test(after)) continue;
      out = out.slice(0, idx) + '\u0001' + i + '\u0002' + out.slice(idx + ph.length);
      hit = true;
    }
    if (!hit) return core;
    return out.replace(/\u0001(\d+)\u0002/g, (_, i) => D.get(PHRASES[+i])[li]);
  }
  const SPLIT = /^([^\p{L}\p{N}]*)([\s\S]*?[\p{L}\p{N}][.!?…]*)([^\p{L}\p{N}]*)$/u;
  function tr(s) {
    if (li === 0 || typeof s !== 'string' || !s || !/[A-Za-z]/.test(s)) return s;
    const c = cache.get(s);
    if (c !== undefined) return c;
    let out = s;
    try {
      const m = SPLIT.exec(s);
      out = m ? m[1] + trCore(m[2]) + m[3] : trCore(s);
    } catch (e) {
      out = s;
    }
    if (cache.size > 4000) cache.clear();
    cache.set(s, out);
    return out;
  }

  // ---------- DOM auto-translation ----------
  const ORIG = new WeakMap();
  const ATTRS = ['title', 'aria-label', 'placeholder', 'alt'];
  const skip = (el) =>
    !el || (el.closest && el.closest('[data-notr],script,style,textarea,input'));
  function applyText(n) {
    const cur = n.nodeValue;
    let st = ORIG.get(n);
    if (!st || (cur !== st.o && cur !== st.t)) {
      st = { o: cur, t: null };
      ORIG.set(n, st);
    }
    const t = tr(st.o);
    st.t = t;
    if (cur !== t) n.nodeValue = t;
  }
  function applyAttrs(el) {
    for (let i = 0; i < ATTRS.length; i++) {
      const a = ATTRS[i];
      if (!el.hasAttribute(a)) continue;
      const cur = el.getAttribute(a);
      const ok = 'data-o-' + a,
        tk = 'data-t-' + a;
      let o = el.getAttribute(ok);
      if (o === null || (cur !== o && cur !== el.getAttribute(tk))) {
        o = cur;
        el.setAttribute(ok, o);
      }
      const t = tr(o);
      el.setAttribute(tk, t);
      if (cur !== t) el.setAttribute(a, t);
    }
  }
  function walk(root) {
    if (!root) return;
    if (root.nodeType === 3) {
      if (!skip(root.parentElement)) applyText(root);
      return;
    }
    if (root.nodeType !== 1 || skip(root)) return;
    applyAttrs(root);
    const w = document.createTreeWalker(
      root,
      NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT,
      {
        acceptNode: (n) =>
          n.nodeType === 1 && skip(n) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT,
      }
    );
    let n;
    while ((n = w.nextNode())) {
      if (n.nodeType === 3) applyText(n);
      else applyAttrs(n);
    }
  }
  let mo = null;
  function observe() {
    const root = document.getElementById('game-world') || document.body;
    walk(root);
    mo = new MutationObserver((list) => {
      for (let i = 0; i < list.length; i++) {
        const m = list[i];
        try {
          if (m.type === 'characterData') {
            if (!skip(m.target.parentElement)) applyText(m.target);
          } else if (m.type === 'attributes') {
            if (!skip(m.target)) applyAttrs(m.target);
          } else m.addedNodes.forEach(walk);
        } catch (e) {}
      }
    });
    mo.observe(root, {
      subtree: true,
      childList: true,
      characterData: true,
      attributes: true,
      attributeFilter: ATTRS,
    });
  }

  // ---------- language state + 6-button swap ----------
  const listeners = [];
  function setLang(l, silent) {
    if (LANGS.indexOf(l) === -1) l = 'en';
    const j = order.indexOf(l);
    if (j > 0) {
      order[j] = order[0];
      order[0] = l;
    }
    lang = l;
    li = LANGS.indexOf(l);
    cache.clear();
    const h = document.documentElement;
    h.setAttribute('lang', l);
    if (l === 'ar') h.setAttribute('data-rtl', '1');
    else h.removeAttribute('data-rtl');
    walk(document.getElementById('game-world') || document.body);
    renderChips();
    if (!silent)
      listeners.forEach((f) => {
        try {
          f(l);
        } catch (e) {}
      });
  }
  function renderChips() {
    document.querySelectorAll('[data-lang-chips]').forEach((box) => {
      box.innerHTML = '';
      const withActive = box.hasAttribute('data-with-active');
      if (withActive) {
        const a = document.createElement('div');
        a.className = 'lang-active';
        a.textContent = '🌐 ' + NATIVE[order[0]];
        box.appendChild(a);
      }
      const grid = document.createElement('div');
      grid.className = 'lang-grid';
      for (let i = 1; i < order.length; i++) {
        const code = order[i];
        const b = document.createElement('button');
        b.className = 'lang-chip';
        b.textContent = NATIVE[code];
        b.addEventListener('pointerdown', (e) => {
          e.stopPropagation();
          if (e.pointerType !== 'mouse') e.preventDefault(); // mouse: biarkan sampai ke gesture tracker Astrocade
          setLang(code);
        });
        grid.appendChild(b);
      }
      box.appendChild(grid);
    });
  }
  function detect() {
    const list =
      navigator.languages && navigator.languages.length
        ? navigator.languages
        : [navigator.language || 'en'];
    const MAP = { in: 'id', ms: 'id', jv: 'id', su: 'id', ur: 'ar', fa: 'ar' };
    for (let i = 0; i < list.length; i++) {
      let c = String(list[i] || '')
        .toLowerCase()
        .split('-')[0];
      c = MAP[c] || c;
      if (LANGS.indexOf(c) !== -1) return c;
    }
    return 'en';
  }
  function restore(s) {
    if (!s || typeof s !== 'object') return false;
    // Portuguese left the set for Bengali (audience data 2026-10-04): keep the player's order + choice
    if (s.lang === 'pt') s = Object.assign({}, s, { lang: 'bn' });
    if (Array.isArray(s.order)) s = Object.assign({}, s, { order: s.order.map((c) => (c === 'pt' ? 'bn' : c)) });
    const o = Array.isArray(s.order) ? s.order.filter((c) => LANGS.indexOf(c) !== -1) : [];
    // a saved order from before French was added has 7 codes: French joins at the end
    const had = o.length;
    LANGS.forEach((c) => { if (o.indexOf(c) === -1) o.push(c); });
    const valid = had >= 7 && o.length === LANGS.length && new Set(o).size === LANGS.length;
    if (valid) order = o.slice();
    if (LANGS.indexOf(s.lang) !== -1) {
      setLang(s.lang, true);
      return true;
    }
    if (valid) setLang(order[0], true);
    return valid;
  }
  function init() {
    setLang(detect(), true);
    observe();
  }
  return {
    init,
    tr,
    setLang,
    restore,
    state: () => ({ lang: lang, order: order.slice() }),
    get lang() {
      return lang;
    },
    onChange: (f) => listeners.push(f),
  };
})();
try {
  window.I18N.init();
} catch (e) {}
