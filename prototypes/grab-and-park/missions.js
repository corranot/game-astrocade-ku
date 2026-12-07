// Daily Missions + streak + achievements layer over the game (DOM, 720x1280 design space scaled to the window).
// Reads the game through the bridge: window.__sacFx (events), wasm_exports.sac_save (lifetime coins = field 2),
// window.__qa(0) (2 = playing), sac_mus(5) (paused). Saved with the game slot via window.__sacExtra / __sacExtraLoad.
import {
  freshState, rollDay, addProgress, checkAchievements, parseState, mergeStates, missionById, ACHIEVEMENTS, syncLifetimeCoins, recordPark, observeCoinMilestone,
} from './missions_logic.js';

const T = {
  en: {
    code: 'en', title: 'Daily Missions', streak: 'Day streak', best: 'Best', badges: 'Achievements', close: 'Let\u2019s go!', open: 'Open missions', chest: 'Daily reward chest', chestOpen: 'Chest opened!',
    earn: (n) => `Earn ${n} coins`, pick: (n) => `Pick up ${n} coins`, play: (n) => `Play for ${n / 60} minutes`,
    done: 'Mission complete!', badge: 'Achievement unlocked!',
    reset: 'New missions every day', allDone: 'All done today! Come back tomorrow \u2728', coinMilestone: (n) => `${n} coins!`, parked: (n) => `${n} cars parked!`,
    ach: { first: 'First mission', ten: '10 missions', fifty: '50 missions', streak3: '3-day streak', streak7: '7-day streak',
      coins1k: '1,000 coins earned', coins10k: '10,000 coins earned', coins100k: '100,000 coins earned', allday: 'Perfect day' },
  },
  id: {
    code: 'id', title: 'Misi Harian', streak: 'Hari beruntun', best: 'Terbaik', badges: 'Pencapaian', close: 'Ayo!', open: 'Buka misi', chest: 'Peti hadiah harian', chestOpen: 'Peti terbuka!',
    earn: (n) => `Hasilkan ${n} koin`, pick: (n) => `Pungut ${n} koin`, play: (n) => `Main selama ${n / 60} menit`,
    done: 'Misi selesai!', badge: 'Pencapaian terbuka!',
    reset: 'Misi baru setiap hari', allDone: 'Semua beres hari ini! Kembali besok \u2728', coinMilestone: (n) => `${n} koin!`, parked: (n) => `${n} mobil terparkir!`,
    ach: { first: 'Misi pertama', ten: '10 misi', fifty: '50 misi', streak3: '3 hari beruntun', streak7: '7 hari beruntun',
      coins1k: '1.000 koin terkumpul', coins10k: '10.000 koin terkumpul', coins100k: '100.000 koin terkumpul', allday: 'Hari sempurna' },
  },
  es: {
    code: 'es', title: 'Misiones diarias', streak: 'Días seguidos', best: 'Récord', badges: 'Logros', close: '¡A jugar!', open: 'Abrir misiones', chest: 'Cofre diario', chestOpen: '¡Cofre abierto!',
    earn: (n) => `Gana ${n} monedas`, pick: (n) => `Recoge ${n} monedas`, play: (n) => `Juega ${n / 60} minutos`,
    done: '¡Misión completada!', badge: '¡Logro desbloqueado!',
    reset: 'Nuevas misiones cada día', allDone: '¡Todo listo hoy! Vuelve mañana \u2728', coinMilestone: (n) => `¡${n} monedas!`, parked: (n) => `¡${n} autos aparcados!`,
    ach: { first: 'Primera misión', ten: '10 misiones', fifty: '50 misiones', streak3: 'Racha de 3 días', streak7: 'Racha de 7 días',
      coins1k: '1.000 monedas', coins10k: '10.000 monedas', coins100k: '100.000 monedas', allday: 'Día perfecto' },
  },
  fr: {
    code: 'fr', title: 'Missions du jour', streak: 'Jours de suite', best: 'Record', badges: 'Succès', close: 'On y va!', open: 'Mes missions', chest: 'Coffre bonus', chestOpen: 'Coffre ouvert!',
    earn: (n) => `Gagne ${n} pièces`, pick: (n) => `Ramasse ${n} pièces`, play: (n) => `Joue ${n / 60} minutes`,
    done: 'Mission réussie!', badge: 'Succès débloqué!',
    reset: 'Missions neuves chaque jour', allDone: 'Tout est fini! Reviens demain \u2728', coinMilestone: (n) => `${n} pièces!`, parked: (n) => `${n} voitures garées!`,
    ach: { first: '1re mission', ten: '10 missions', fifty: '50 missions', streak3: 'Série de 3 jours', streak7: 'Série de 7 jours',
      coins1k: '1\u00a0000 pièces', coins10k: '10\u00a0000 pièces', coins100k: '100\u00a0000 pièces', allday: 'Jour parfait' },
  },
  vi: {
    code: 'vi', title: 'Nhiệm vụ hằng ngày', streak: 'Ngày liên tiếp', best: 'Kỷ lục', badges: 'Thành tựu', close: 'Chơi thôi!', open: 'Mở nhiệm vụ', chest: 'Rương thưởng hằng ngày', chestOpen: 'Rương đã mở!',
    earn: (n) => `Kiếm ${n} xu`, pick: (n) => `Nhặt ${n} xu`, play: (n) => `Chơi trong ${n / 60} phút`,
    done: 'Hoàn thành nhiệm vụ!', badge: 'Mở khóa thành tựu!',
    reset: 'Nhiệm vụ mới mỗi ngày', allDone: 'Hôm nay xong hết rồi! Mai quay lại nhé \u2728', coinMilestone: (n) => `${n} xu!`, parked: (n) => `${n} xe đã đỗ!`,
    ach: { first: 'Nhiệm vụ đầu tiên', ten: '10 nhiệm vụ', fifty: '50 nhiệm vụ', streak3: 'Chuỗi 3 ngày', streak7: 'Chuỗi 7 ngày',
      coins1k: 'Kiếm 1.000 xu', coins10k: 'Kiếm 10.000 xu', coins100k: 'Kiếm 100.000 xu', allday: 'Ngày hoàn hảo' },
  },
  bn: {
    code: 'bn', title: 'দৈনিক মিশন', streak: 'টানা দিন', best: 'সেরা', badges: 'অর্জন', close: 'চলো খেলি!', open: 'মিশন দেখুন', chest: 'দৈনিক পুরস্কারের সিন্দুক', chestOpen: 'সিন্দুক খোলা হয়েছে!',
    earn: (n) => `${n} কয়েন আয় করুন`, pick: (n) => `${n} কয়েন কুড়ান`, play: (n) => `${n / 60} মিনিট খেলুন`,
    done: 'মিশন সম্পন্ন!', badge: 'অর্জন আনলক হয়েছে!',
    reset: 'প্রতিদিন নতুন মিশন', allDone: 'আজকের সব মিশন শেষ! কাল আবার আসুন \u2728', coinMilestone: (n) => `${n} কয়েন!`, parked: (n) => `${n}টি গাড়ি পার্ক!`,
    ach: { first: 'প্রথম মিশন', ten: '১০টি মিশন', fifty: '৫০টি মিশন', streak3: '৩ দিনের ধারা', streak7: '৭ দিনের ধারা',
      coins1k: '১,০০০ কয়েন আয়', coins10k: '১০,০০০ কয়েন আয়', coins100k: '১,০০,০০০ কয়েন আয়', allday: 'নিখুঁত দিন' },
  },
  hi: {
    code: 'hi', title: 'दैनिक मिशन', streak: 'लगातार दिन', best: 'सर्वश्रेष्ठ', badges: 'उपलब्धियाँ', close: 'चलो खेलें!', open: 'मिशन खोलें', chest: 'दैनिक इनाम संदूक', chestOpen: 'संदूक खुल गया!',
    earn: (n) => `${n} सिक्के कमाएँ`, pick: (n) => `${n} सिक्के उठाएँ`, play: (n) => `${n / 60} मिनट खेलें`,
    done: 'मिशन पूरा!', badge: 'उपलब्धि अनलॉक हुई!',
    reset: 'हर दिन नए मिशन', allDone: 'आज के सभी मिशन पूरे! कल फिर आएँ \u2728', coinMilestone: (n) => `${n} सिक्के!`, parked: (n) => `${n} कारें पार्क!`,
    ach: { first: 'पहला मिशन', ten: '10 मिशन', fifty: '50 मिशन', streak3: '3 दिन की लड़ी', streak7: '7 दिन की लड़ी',
      coins1k: '1,000 सिक्के कमाए', coins10k: '10,000 सिक्के कमाए', coins100k: '1,00,000 सिक्के कमाए', allday: 'परफेक्ट दिन' },
  },
  ar: {
    code: 'ar', dir: 'rtl', title: 'المهام اليومية', streak: 'أيام متتالية', best: 'الأفضل', badges: 'الإنجازات', close: 'هيا بنا!', open: 'افتح المهام', chest: 'صندوق المكافأة اليومية', chestOpen: 'تم فتح الصندوق!',
    earn: (n) => `اجمع ${n} قطعة نقدية`, pick: (n) => `التقط ${n} قطعة نقدية`, play: (n) => `العب ${n / 60} دقائق`,
    done: 'اكتملت المهمة!', badge: 'تم فتح إنجاز!',
    reset: 'مهام جديدة كل يوم', allDone: 'أنهيت كل شيء اليوم! عُد غدًا \u2728', coinMilestone: (n) => `${n} عملة!`, parked: (n) => `${n} سيارات متوقفة!`,
    ach: { first: 'المهمة الأولى', ten: '10 مهام', fifty: '50 مهمة', streak3: '3 أيام متتالية', streak7: '7 أيام متتالية',
      coins1k: 'جمع 1,000 قطعة', coins10k: 'جمع 10,000 قطعة', coins100k: 'جمع 100,000 قطعة', allday: 'يوم مثالي' },
  },
};
function pickLang() {
  const q = /[?&]lang=([a-z]{2})/.exec(location.search || '');
  const l = (q ? q[1] : (navigator.language || 'en')).slice(0, 2).toLowerCase();
  return T[l] ? T[l] : T.en;
}
const today = () => Math.floor(Date.now() / 86400000);

const CSS = `
#msn{position:fixed;left:0;top:0;width:720px;height:1280px;transform-origin:0 0;pointer-events:none;z-index:4;
 font-family:'Arial Rounded MT Bold','Nunito','Trebuchet MS',system-ui,sans-serif;font-weight:900;color:#fff}
#msn[lang="ar"]{font-family:'Noto Naskh Arabic','Noto Sans Arabic',FreeSerif,serif;font-weight:700}
#msn .btn{position:absolute;left:8px;top:452px;width:96px;height:96px;pointer-events:auto;display:none;cursor:pointer;
 -webkit-tap-highlight-color:transparent;border:0;background:none;padding:0}
#msn .btn i{position:absolute;left:14px;top:14px;width:68px;height:68px;border-radius:50%;background:rgba(40,38,48,.72);
 display:flex;align-items:center;justify-content:center;font-size:36px;font-style:normal;transition:transform .15s}
#msn .btn:active i{transform:scale(.88)}
#msn .btn b{position:absolute;left:66px;top:10px;min-width:30px;height:30px;border-radius:15px;background:#ffd23c;color:#3a2a00;
 font-size:18px;display:flex;align-items:center;justify-content:center;padding:0 6px;box-sizing:border-box;box-shadow:0 2px 0 #b8860b}
#msn .btn.pulse i{animation:mpulse 1.2s ease-in-out infinite}
@keyframes mpulse{0%,100%{transform:scale(1)}50%{transform:scale(1.12)}}
#msn .btn .lb{position:absolute;left:-8px;top:84px;width:112px;text-align:center;pointer-events:none}
#msn .btn .lb span{display:inline-block;padding:2px 6px;border-radius:12px;background:rgba(40,38,48,.85);font-size:19px;line-height:24px;white-space:nowrap;color:#fff;font-weight:900;font-family:'Arial Rounded MT Bold','Nunito','Trebuchet MS',system-ui,sans-serif}
#msn[lang="ar"] .btn .lb span{font-family:'Noto Naskh Arabic','Noto Sans Arabic',FreeSerif,serif;font-weight:700}
#msn .btn:focus:not(:focus-visible){outline:none}
#msn .toast{position:absolute;left:110px;width:500px;top:236px;padding:16px 20px;border-radius:24px;background:linear-gradient(#ffe066,#ffb703);
 color:#3a2400;font-size:26px;text-align:center;box-shadow:0 6px 0 #c77d00,0 10px 30px rgba(0,0,0,.3);
 transform:translateY(-40px) scale(.8);opacity:0;transition:transform .35s cubic-bezier(.2,1.6,.4,1),opacity .25s}
#msn .toast.on{transform:none;opacity:1}
#msn .toast small{display:block;font-size:20px;opacity:.85;margin-top:4px}
#msn .shade{position:absolute;inset:0;background:rgba(10,14,40,.55);pointer-events:auto;display:none;align-items:center;justify-content:center}
#msn .shade.on{display:flex}
#msn .card{width:620px;max-height:calc(100% - 40px);overflow-y:auto;overscroll-behavior:contain;scrollbar-width:none;border-radius:36px;background:linear-gradient(#3d7bff,#2a56d6);box-shadow:0 10px 0 #1b3a9a,0 20px 60px rgba(0,0,0,.4);
 padding:30px 30px 34px;box-sizing:border-box;animation:mpop .24s cubic-bezier(.2,.8,.3,1)}
#msn .card::-webkit-scrollbar{display:none}
#msn .row .tx{min-width:0;overflow-wrap:anywhere}
#msn[dir="rtl"] .row{direction:rtl}
#msn[dir="rtl"] .num{text-align:left}
@keyframes mpop{from{transform:scale(.94);opacity:0}to{transform:scale(1);opacity:1}}
#msn h2{margin:0 0 6px;font-size:44px;text-align:center;text-shadow:0 4px 0 #1b3a9a}
#msn .sub{text-align:center;font-size:20px;opacity:.8;margin-bottom:12px;display:flex;align-items:center;justify-content:center;gap:14px}
#msn .daily-chest{position:relative;display:inline-block;width:58px;height:44px;flex:0 0 58px}
#msn .daily-chest .box{position:absolute;left:8px;bottom:0;width:42px;height:27px;border-radius:5px 5px 10px 10px;background:linear-gradient(#d99136,#9d561c);border:3px solid #ffe066;box-sizing:border-box}
#msn .daily-chest .lid{position:absolute;left:5px;top:5px;width:48px;height:16px;border-radius:8px 8px 4px 4px;background:linear-gradient(#ffe066,#ffb703);border:2px solid #fff0a3;box-sizing:border-box;transform-origin:left bottom;transition:transform .3s ease}
#msn .daily-chest.open .lid{transform:translateY(-15px) rotate(-18deg)}
#msn .daily-chest .lock{position:absolute;left:25px;bottom:8px;font-size:14px;color:#fff5bd}
#msn .daily-chest.open{filter:drop-shadow(0 0 12px rgba(255,220,80,.9))}
#msn .daily-chest.open .lock{opacity:0}
#msn .row{background:rgba(255,255,255,.14);border-radius:22px;padding:16px 18px;margin-bottom:14px;display:flex;align-items:center;gap:14px}
#msn .row .ic{font-size:40px;width:52px;text-align:center}
#msn .row .tx{flex:1;font-size:24px}
#msn .bar{height:16px;border-radius:8px;background:rgba(0,0,0,.25);margin-top:8px;overflow:hidden}
#msn .bar u{display:block;height:100%;background:linear-gradient(90deg,#7dff6a,#2fd15a);border-radius:8px;transition:width .4s;position:relative;overflow:hidden}
#msn .bar u::after{content:'';position:absolute;top:0;bottom:0;left:0;width:28%;transform:translateX(-150%) skewX(-20deg);background:linear-gradient(90deg,transparent,rgba(255,255,255,.85),transparent);animation:barspark 2.6s ease-in-out infinite}
@keyframes barspark{0%,65%{transform:translateX(-150%) skewX(-20deg);opacity:0}75%{opacity:1}100%{transform:translateX(500%) skewX(-20deg);opacity:0}}
#msn .row.ok{background:rgba(125,255,106,.25)}
#msn .num{font-size:20px;opacity:.85;min-width:92px;text-align:right}
#msn .stk{display:flex;gap:12px;margin:8px 0 14px}
#msn .stk div{flex:1;background:rgba(255,255,255,.14);border-radius:20px;padding:12px;text-align:center;font-size:20px}
#msn .stk div span{display:block;font-size:40px;color:#ffd23c}
#msn .flame{display:inline!important;font-style:normal;font-size:38px;vertical-align:middle}
#msn .flame.warm{font-size:48px;text-shadow:0 0 14px #ff8d2d}
#msn .flame.hot{font-size:58px;text-shadow:0 0 18px #ff552c,0 0 28px #ffd23c}
#msn .bdg{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin:10px 0 20px}
#msn .bdg div{aspect-ratio:1.2;border-radius:18px;background:rgba(0,0,0,.2);display:flex;flex-direction:column;align-items:center;justify-content:center;
 font-size:40px;filter:grayscale(1);opacity:.75}
#msn .bdg div.on{filter:none;opacity:1;background:rgba(255,210,60,.3)}
#msn .bdg div em{font-size:20px;font-style:normal;text-align:center;line-height:1.1;margin-top:2px;padding:0 3px;overflow-wrap:anywhere}
#msn h3{margin:6px 0 0;font-size:24px}
#msn .go{display:block;width:100%;height:96px;border:0;border-radius:30px;background:linear-gradient(#5ce65c,#25b84a);color:#fff;
 font:inherit;font-size:34px;box-shadow:0 7px 0 #17853a;cursor:pointer;text-shadow:0 3px 0 #17853a}
#msn .go:active{transform:translateY(4px);box-shadow:0 3px 0 #17853a}
@media(prefers-reduced-motion:reduce){#msn *,#msn *::before,#msn *::after{animation-duration:.01ms!important;animation-iteration-count:1!important;scroll-behavior:auto!important;transition-duration:.01ms!important}}
`;

export function installMissions() {
  if (window.__msnInstalled) return;
  window.__msnInstalled = 1;
  const L = pickLang();
  let st = freshState(today());
  let ready = false;            // tracking starts after the save slot answered (or a 15 s fallback for unsaved sessions)
  let lastLife = -1, playAcc = 0, lastT = performance.now(), lastPoll = 0, playing = false, paused = false, missionButtonVisible = false;

  const style = document.createElement('style'); style.textContent = CSS; document.head.appendChild(style);
  const root = document.createElement('div'); root.id = 'msn';
  root.innerHTML = '<button class="btn" aria-label="missions"><i>\u{1F3AF}</i><b>0/3</b><span class="lb"><span></span></span></button>' +
    '<div class="toast"></div><div class="shade"><div class="card"></div></div>';
  document.body.appendChild(root);
  root.lang = L.code || 'en'; root.dir = L.dir || 'ltr';
  const btn = root.querySelector('.btn'), badge = btn.querySelector('b'), toast = root.querySelector('.toast');
  btn.setAttribute('aria-label', L.open);
  // one lasting close button: progress redraws the card every second, and a button that is replaced mid-tap loses its tap
  const goBtn = document.createElement('button'); goBtn.className = 'go'; goBtn.textContent = L.close; goBtn.addEventListener('click', () => close());
  btn.querySelector('.lb span').textContent = ({ en: 'Missions', id: 'Misi', es: 'Misiones', fr: 'Missions', vi: 'Nhiệm vụ', bn: 'মিশন', hi: 'मिशन', ar: 'المهام' })[L.code] || 'Missions';
  const shade = root.querySelector('.shade'), card = root.querySelector('.card');
  const fit = () => { root.style.transform = `scale(${innerWidth / 720},${innerHeight / 1280})`; };
  fit(); addEventListener('resize', fit);

  function haptic(h) { try { lib.haptics.play(h); } catch (_) {} }
  function celebrate() { if (window.__polishBurst) window.__polishBurst(40); }

  function text(id) { const m = missionById(id); return L[m.kind](m.goal); }
  const ICON = { earn: '\u{1F4B0}', pick: '\u{1FA99}', play: '\u23F1\uFE0F' };

  let toastQ = [], toastBusy = false;
  function showToast(main, sub) {
    toastQ.push([main, sub]);
    if (!toastBusy) nextToast();
  }
  function nextToast() {
    const t = toastQ.shift();
    if (!t) { toastBusy = false; return; }
    toastBusy = true;
    toast.innerHTML = `${t[0]}<small>${t[1]}</small>`;
    toast.classList.add('on');
    setTimeout(() => { toast.classList.remove('on'); setTimeout(nextToast, 350); }, 2600);
  }

  function refreshButton() {
    const n = st.claimed.filter(Boolean).length;
    badge.textContent = `${n}/3`;
    btn.setAttribute('aria-label', `${L.open}: ${n}/3`);
    btn.classList.toggle('pulse', n < 3 && !window.__msnSeen);
  }

  function render() {
    const rows = st.list.map((id, i) => {
      const m = missionById(id), p = st.prog[i], ok = st.claimed[i];
      const shown = m.kind === 'play' ? `${Math.floor(p / 60)}/${m.goal / 60}` : `${Math.floor(p)}/${m.goal}`;
      return `<div class="row${ok ? ' ok' : ''}"><div class="ic">${ok ? '\u2705' : ICON[m.kind]}</div>` +
        `<div class="tx">${text(id)}<div class="bar"><u style="width:${(100 * p / m.goal).toFixed(1)}%"></u></div></div>` +
        `<div class="num">${shown}</div></div>`;
    }).join('');
    const all = st.claimed.every(Boolean);
    const chest = `<span class="daily-chest${all ? ' open' : ''}" role="img" aria-label="${all ? L.chestOpen : L.chest}"><i class="lid"></i><i class="box"></i><i class="lock">\u25c6</i></span>`;
    const flame = st.streak >= 7 ? 'hot' : st.streak >= 3 ? 'warm' : '';
    const bdg = ACHIEVEMENTS.map((a) => `<div class="${st.ach.includes(a.id) ? 'on' : ''}">${a.icon}<em>${L.ach[a.id]}</em></div>`).join('');
    card.innerHTML = `<h2>\u{1F3AF} ${L.title}</h2><div class="sub"><span>${all ? L.allDone : L.reset}</span>${chest}</div>${rows}` +
      `<div class="stk"><div><span><i class="flame ${flame}">\u{1F525}</i> ${st.streak}</span>${L.streak}</div><div><span>\u2B50 ${st.best}</span>${L.best}</div></div>` +
      `<h3>${L.badges}</h3><div class="bdg">${bdg}</div>`;
    card.setAttribute('role', 'dialog'); card.setAttribute('aria-modal', 'true'); card.setAttribute('aria-label', L.title);
    card.appendChild(goBtn);
  }
  function open() { window.__msnSeen = 1; if (window.__coachHide) window.__coachHide(); render(); card.setAttribute('tabindex', '-1'); shade.classList.add('on'); card.focus(); haptic('tap'); refreshButton(); }
  function close() { shade.classList.remove('on'); haptic('tick'); btn.focus(); }
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && shade.classList.contains('on')) close(); });
  btn.addEventListener('click', open);
  shade.addEventListener('click', (e) => { if (e.target === shade) close(); });
  // touches on the layer never reach the game canvas
  for (const ev of ['pointerdown', 'pointerup', 'touchstart']) root.addEventListener(ev, (e) => e.stopPropagation());

  function after(finished) {
    if (!finished.length) return;
    finished.forEach((id) => showToast(`\u{1F3AF} ${L.done}`, text(id)));
    checkAchievements(st).forEach((a) => showToast(`${ACHIEVEMENTS.find((x) => x.id === a).icon} ${L.badge}`, L.ach[a]));
    haptic('success'); celebrate(); refreshButton();
    if (st.claimed.every(Boolean) && !st.chestCelebrated) { st.chestCelebrated = true; window.__polishChest?.(); }
    if (shade.classList.contains('on')) render();
  }
  function progress(kind, amount) {
    if (!ready) return;
    const before = st.prog.join(',');
    const finished = addProgress(st, kind, amount);
    if (finished.length) after(finished);
    else if (before !== st.prog.join(',') && shade.classList.contains('on')) render();
  }

  // save slot integration (bridge in index.html)
  window.__sacExtra = () => (ready ? JSON.stringify(st) : '');
  window.__sacCoachSeen = () => st.coachSeen === true;
  window.__sacCoachSeenSet = () => { st.coachSeen = true; };
  window.__sacExtraLoad = (str) => {
    const saved = parseState(str);
    st = rollDay(ready ? mergeStates(saved, st) : (saved || st), today());
    ready = true; lastLife = -1; refreshButton();
    if (st.coachSeen && window.__coachHide) window.__coachHide(false);
  };
  setTimeout(() => { if (!ready) { ready = true; refreshButton(); } }, 15000);

  let lastParkAt = 0;
  function shareMoment(reason, milestone = 0) {
    if (!window.__sacShareMoment) return;
    window.__sacShareMoment({ reason, milestone, parked: st.parkedTotal, coins: currentWallet() });
  }
  const prevFx = window.__sacFx;
  window.__sacFx = (id) => {
    if (prevFx) prevFx(id);
    if (!playing || !ready) return;
    if (id === 0) progress('pick', 1);
    // s2 is the existing short park/impact cue; debounce multi-frame duplicate reports from one park.
    if (id === 2 && performance.now() - lastParkAt > 700) {
      lastParkAt = performance.now();
      const milestone = recordPark(st);
      if (milestone) { window.__showCollectorMilestone?.(milestone); haptic('success'); }
      shareMoment('park');
      if (shade.classList.contains('on')) render();
    }
  };
  const prevFrame = window.__sacFrame;
  window.__sacFrame = (M) => { if (prevFrame) prevFrame(M); paused = M(5) > 0.5; };

  function saveFields() {
    const w = window.wasm_exports;
    if (!w || !w.sac_save) return [];
    try {
      const n = w.sac_save(), p = w.sac_buf_ptr();
      const s = new TextDecoder().decode(new Uint8Array(window.wasm_memory.buffer, p, n));
      return s.split(';');
    } catch (_) { return []; }
  }
  function lifetimeCoins() { const v = parseInt(saveFields()[2], 10); return Number.isFinite(v) && v >= 0 ? v : -1; }
  function currentWallet() { const v = parseInt(saveFields()[1], 10); return Number.isFinite(v) && v >= 0 ? v : 0; }

  function loop(now) {
    requestAnimationFrame(loop);
    const dt = Math.min(0.11, (now - lastT) / 1000); lastT = now;
    let q = 0;
    try { q = window.__qa ? window.__qa(0) : 0; } catch (_) {}
    playing = q === 2 && !document.hidden;
    const wantMissionButton = playing && ready && !paused;
    if (wantMissionButton !== missionButtonVisible) { btn.style.display = wantMissionButton ? 'block' : 'none'; missionButtonVisible = wantMissionButton; }
    if (!playing || !ready) return;
    if (!paused) playAcc += dt;
    if (now - lastPoll < 1000) return;
    lastPoll = now;
    if (st.day !== today()) { st = rollDay(st, today()); refreshButton(); }
    if (playAcc >= 1) { const s = Math.floor(playAcc); playAcc -= s; progress('play', s); }
    const life = lifetimeCoins();
    if (life >= 0) {
      const seen = syncLifetimeCoins(st, life, lastLife);
      lastLife = seen.last;
      // Seed legacy milestone thresholds silently; never treat already-owned coins as a new reward.
      if (seen.initialized) observeCoinMilestone(st, st.coins, true);
      if (!seen.initialized && seen.earned > 0) {
        progress('earn', seen.earned);
        const coinMilestone = observeCoinMilestone(st, st.coins);
        if (coinMilestone) { window.__showCoinMilestone?.(coinMilestone); shareMoment('coins', coinMilestone); }
      }
    }
    const fresh = checkAchievements(st);
    if (fresh.length) { fresh.forEach((a) => showToast(`${ACHIEVEMENTS.find((x) => x.id === a).icon} ${L.badge}`, L.ach[a])); haptic('success'); celebrate(); }
  }
  requestAnimationFrame(loop);
  refreshButton();
}
