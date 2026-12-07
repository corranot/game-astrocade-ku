// One-time, dismissible first-play guide. It sits above the scene, not over the game controls.
// The compiled core remains untouched; copy is based only on visible move / GRAB / coin loop.
const COPY = {
  en: { tip: 'Move with the stick. Tap GRAB near a car, then park it to earn coins.', close: 'Got it' },
  id: { tip: 'Gerakkan joystick. Ketuk AMBIL di dekat mobil, lalu parkirkan untuk mendapat koin.', close: 'Paham' },
  es: { tip: 'Muévete con el control. Pulsa AGARRAR cerca de un auto y estaciónalo para ganar monedas.', close: 'Entendido' },
  fr: { tip: 'Bouge avec le joystick. Touche GRAB près d’une voiture, puis gare-la pour gagner des pièces.', close: 'Compris' },
  vi: { tip: 'Dùng cần điều khiển để di chuyển. Nhấn LẤY gần xe, rồi đỗ xe để kiếm xu.', close: 'Đã hiểu' },
  bn: { tip: 'জয়স্টিক দিয়ে এগোন। গাড়ির কাছে গিয়ে GRAB চাপুন, তারপর কয়েন পেতে গাড়ি পার্ক করুন।', close: 'বুঝেছি' },
  hi: { tip: 'जॉयस्टिक से चलें। कार के पास GRAB दबाएँ, फिर सिक्के पाने के लिए उसे पार्क करें।', close: 'समझ गया' },
  ar: { tip: 'تحرك بعصا التحكم. اضغط على GRAB قرب سيارة، ثم أوقفها لتحصل على العملات.', close: 'فهمت' },
};

export function installOnboarding() {
  if (window.__coachInstalled) return;
  window.__coachInstalled = true;
  const q = /[?&]lang=([a-z]{2})/.exec(location.search || '');
  const lang = (q ? q[1] : (navigator.language || 'en')).slice(0, 2).toLowerCase();
  const t = COPY[lang] || COPY.en;
  const root = document.createElement('div');
  root.id = 'first-guide'; root.lang = COPY[lang] ? lang : 'en'; root.dir = lang === 'ar' ? 'rtl' : 'ltr';
  root.innerHTML = `<div class="guide-card" role="note"><span class="guide-text"></span><button type="button" class="guide-close"></button></div>`;
  root.querySelector('.guide-text').textContent = t.tip;
  const close = root.querySelector('.guide-close');
  close.textContent = '\u2713'; close.setAttribute('aria-label', t.close); close.title = t.close;
  close.innerHTML = '<span class="gk">✓</span><span class="gl"></span>'; close.querySelector('.gl').textContent = t.close;

  const style = document.createElement('style');
  style.textContent = `
    #first-guide{position:fixed;inset:0;width:720px;height:1280px;transform-origin:0 0;z-index:4;pointer-events:none;display:none;
      font-family:'Arial Rounded MT Bold','Nunito','Trebuchet MS',system-ui,sans-serif;color:#fff}
    #first-guide .guide-card{position:absolute;left:50px;top:868px;width:620px;min-height:126px;box-sizing:border-box;
      display:flex;align-items:center;gap:14px;padding:12px 14px;border:3px solid rgba(255,210,60,.95);border-radius:26px;
      background:linear-gradient(135deg,rgba(22,35,66,.96),rgba(43,63,105,.96));box-shadow:0 8px 0 rgba(0,0,0,.28),0 14px 35px rgba(0,0,0,.32)}
    #first-guide .guide-text{flex:1;min-width:0;font-size:23px;line-height:1.25;font-weight:800;text-shadow:0 2px 2px rgba(0,0,0,.4)}
    #first-guide[lang="ar"]{font-family:'Noto Naskh Arabic','Noto Sans Arabic',FreeSerif,serif;font-weight:700}
    #first-guide .guide-close{flex:0 0 132px;width:132px;height:96px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;padding:6px 8px;line-height:1.1;border:0;border-radius:24px;background:linear-gradient(#ffe066,#ffb703);
      color:#352400;font-size:38px;font-weight:900;box-shadow:0 5px 0 #b77900;pointer-events:auto;touch-action:manipulation;cursor:pointer}
    #first-guide .guide-close:active{transform:translateY(3px);box-shadow:0 2px 0 #b77900}
    #first-guide .guide-close .gk{font-size:34px}
    #first-guide .guide-close .gl{font-size:22px;white-space:nowrap}
    #first-guide[dir="rtl"] .guide-card{direction:rtl}
    @media(prefers-reduced-motion:reduce){#first-guide *{scroll-behavior:auto!important;animation:none!important;transition:none!important}}
  `;
  document.head.appendChild(style); document.body.appendChild(root);
  const fit = () => { root.style.transform = `scale(${innerWidth / 720},${innerHeight / 1280})`; };
  fit(); addEventListener('resize', fit);
  let dismissed = false, visible = false;
  function hide(save) {
    if (dismissed) return;
    dismissed = true; visible = false; root.style.display = 'none';
    if (save) { try { if (window.__sacCoachSeenSet) window.__sacCoachSeenSet(); } catch (_) {} }
  }
  window.__coachHide = (save = true) => hide(save);
  close.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); hide(true); });
  close.addEventListener('pointerdown', (e) => e.stopPropagation());

  function check() {
    if (dismissed) return;
    try { if (window.__sacCoachSeen && window.__sacCoachSeen()) { hide(false); return; } } catch (_) {}
    let state = 0;
    try { state = window.__qa ? window.__qa(0) : 0; } catch (_) {}
    const wantVisible = state === 2 && !document.hidden;
    if (wantVisible !== visible) { root.style.display = wantVisible ? 'block' : 'none'; visible = wantVisible; }
  }
  requestAnimationFrame(function loop() { check(); requestAnimationFrame(loop); });
}
