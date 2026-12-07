// User-initiated garage share moment. Captures the current WebGL canvas locally via captureStream,
// composites count/coin stats, then hands the canvas to Astrocade's built-in lib.share sheet.
// No capture, conversion, or network work occurs until the player taps Share.
const T = {
  en: { headline: 'Garage moment!', button: 'SHARE', busy: 'PREPARING…', cars: 'Cars parked', coins: 'Coins', title: 'My Grab and Park garage', desc: (c, n) => `${c} cars parked • ${n} coins in Grab and Park`, text: 'Check out my garage!' },
  id: { headline: 'Momen garasi!', button: 'BAGIKAN', busy: 'MENYIAPKAN…', cars: 'Mobil terparkir', coins: 'Koin', title: 'Garasiku di Grab and Park', desc: (c, n) => `${c} mobil terparkir • ${n} koin di Grab and Park`, text: 'Lihat garasiku!' },
  es: { headline: '¡Momento de garaje!', button: 'COMPARTIR', busy: 'PREPARANDO…', cars: 'Autos aparcados', coins: 'Monedas', title: 'Mi garaje de Grab and Park', desc: (c, n) => `${c} autos aparcados • ${n} monedas en Grab and Park`, text: '¡Mira mi garaje!' },
  fr: { headline: 'Mon super garage!', button: 'PARTAGER', busy: 'PRÉPARATION…', cars: 'Voitures garées', coins: 'Pièces', title: 'Mon garage Grab and Park', desc: (c, n) => `${c} voitures garées • ${n} pièces dans Grab and Park`, text: 'Vois mon garage!' },
  vi: { headline: 'Khoảnh khắc gara!', button: 'CHIA SẺ', busy: 'ĐANG TẠO…', cars: 'Xe đã đỗ', coins: 'Xu', title: 'Gara Grab and Park của tôi', desc: (c, n) => `${c} xe đã đỗ • ${n} xu trong Grab and Park`, text: 'Xem gara của tôi!' },
  bn: { headline: 'গ্যারেজের মুহূর্ত!', button: 'শেয়ার', busy: 'তৈরি হচ্ছে…', cars: 'পার্ক করা গাড়ি', coins: 'কয়েন', title: 'Grab and Park-এ আমার গ্যারেজ', desc: (c, n) => `${c}টি গাড়ি পার্ক • ${n} কয়েন`, text: 'আমার গ্যারেজ দেখুন!' },
  hi: { headline: 'गैरेज का पल!', button: 'शेयर', busy: 'तैयार हो रहा है…', cars: 'पार्क की गई कारें', coins: 'सिक्के', title: 'Grab and Park में मेरा गैरेज', desc: (c, n) => `${c} कारें पार्क • ${n} सिक्के`, text: 'मेरा गैरेज देखें!' },
  ar: { headline: 'لحظة في المرآب!', button: 'مشاركة', busy: 'جارٍ التجهيز…', cars: 'سيارات متوقفة', coins: 'عملات', title: 'مرآبي في Grab and Park', desc: (c, n) => `${c} سيارات متوقفة • ${n} عملة`, text: 'ألقِ نظرة على مرآبي!' },
};
function pick() {
  const q = /[?&]lang=([a-z]{2})/.exec(location.search || '');
  const l = (q ? q[1] : (navigator.language || 'en')).slice(0, 2).toLowerCase();
  return { lang: l in T ? l : 'en', text: T[l] || T.en };
}

export function installShareCard() {
  if (window.__shareCardInstalled) return;
  window.__shareCardInstalled = true;
  const { lang, text: L } = pick();
  const root = document.createElement('div'); root.id = 'share-moment'; root.lang = lang; root.dir = lang === 'ar' ? 'rtl' : 'ltr';
  root.innerHTML = '<div class="sm-card"><div class="sm-copy"><strong></strong><small></small></div><button type="button" class="sm-button"></button></div>';
  const style = document.createElement('style'); style.textContent = `
    #share-moment{position:fixed;inset:0;width:720px;height:1280px;transform-origin:0 0;z-index:5;display:none;pointer-events:none;
      font-family:'Arial Rounded MT Bold','Nunito','Trebuchet MS',system-ui,sans-serif;color:#fff}
    #share-moment[lang="ar"]{font-family:'Noto Naskh Arabic','Noto Sans Arabic',FreeSerif,serif;font-weight:700}
    #share-moment .sm-card{position:absolute;left:100px;top:742px;width:520px;height:116px;box-sizing:border-box;display:flex;align-items:center;gap:12px;
      padding:8px 10px 8px 20px;border:3px solid #ffd23c;border-radius:28px;background:linear-gradient(135deg,rgba(36,55,96,.97),rgba(47,75,131,.97));
      box-shadow:0 7px 0 rgba(15,25,53,.5),0 12px 30px rgba(0,0,0,.22)}
    #share-moment .sm-copy{flex:1;min-width:0;line-height:1.15;text-shadow:0 2px 2px rgba(0,0,0,.35)}
    #share-moment .sm-copy strong{display:block;font-size:23px;color:#ffe066;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
    #share-moment .sm-copy small{display:block;font-size:17px;opacity:.94;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;margin-top:4px}
    #share-moment .sm-button{flex:0 0 128px;height:96px;border:0;border-radius:22px;background:linear-gradient(#ffe066,#ffb703);color:#352400;
      box-shadow:0 5px 0 #b77900;font-family:inherit;font-size:20px;font-weight:900;pointer-events:auto;touch-action:manipulation;cursor:pointer}
    #share-moment .sm-button:active{transform:translateY(3px);box-shadow:0 2px 0 #b77900}
    #share-moment .sm-button:disabled{opacity:.75}
    #share-moment[dir="rtl"] .sm-card{direction:rtl}
    #share-moment[dir="rtl"] .sm-copy{text-align:right}
    @media(prefers-reduced-motion:reduce){#share-moment *{animation:none!important;transition:none!important}}
  `;
  document.head.appendChild(style); document.body.appendChild(root);
  const title = root.querySelector('strong'), subtitle = root.querySelector('small'), button = root.querySelector('.sm-button');
  const fit = () => { root.style.transform = `scale(${innerWidth / 720},${innerHeight / 1280})`; };
  fit(); addEventListener('resize', fit);
  let active = false, busy = false, hideTimer = 0, lastStats = null;

  function show(stats) {
    lastStats = stats || { parked: 0, coins: 0 };
    if (busy) { subtitle.textContent = `${L.cars}: ${lastStats.parked}  •  ${L.coins}: ${Math.floor(lastStats.coins || 0).toLocaleString(lang)}`; return; }
    title.textContent = L.headline;
    subtitle.textContent = `${L.cars}: ${lastStats.parked}  •  ${L.coins}: ${Math.floor(lastStats.coins || 0).toLocaleString(lang)}`;
    button.textContent = L.button; button.disabled = false; busy = false; active = true; root.style.display = 'block';
    clearTimeout(hideTimer); hideTimer = setTimeout(() => { if (!busy) { root.style.display = 'none'; active = false; } }, 6500);
  }

  function nextFrame() { return new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))); }
  async function snapshot(stats) {
    const out = document.createElement('canvas'); out.width = 720; out.height = 1280;
    const ctx = out.getContext('2d'); if (!ctx) throw new Error('Share canvas unavailable');
    const source = document.getElementById('glcanvas'); let captured = false, stream = null, video = null;
    // captureStream snapshots the composited WebGL frame even when the core uses preserveDrawingBuffer:false.
    try {
      if (source?.captureStream) {
        stream = source.captureStream(0); let track = stream.getVideoTracks()[0];
        if (!track?.requestFrame) { stream.getTracks().forEach((t) => t.stop()); stream = source.captureStream(24); track = stream.getVideoTracks()[0]; }
        video = document.createElement('video'); video.muted = true; video.playsInline = true; video.srcObject = stream;
        await video.play(); if (track?.requestFrame) track.requestFrame(); await nextFrame();
        if (video.videoWidth && video.videoHeight) { ctx.drawImage(video, 0, 0, 720, 1280); captured = true; }
      }
    } catch (_) { captured = false; }
    finally { if (stream) stream.getTracks().forEach((t) => t.stop()); if (video) { video.srcObject = null; video.remove(); } }
    if (!captured && source) { try { ctx.drawImage(source, 0, 0, 720, 1280); captured = true; } catch (_) {} }
    if (!captured) {
      const g = ctx.createLinearGradient(0, 0, 720, 1280); g.addColorStop(0, '#24375f'); g.addColorStop(1, '#4f92db'); ctx.fillStyle = g; ctx.fillRect(0, 0, 720, 1280);
      ctx.font = '900 64px system-ui,sans-serif'; ctx.fillStyle = '#ffe066'; ctx.textAlign = 'center'; ctx.fillText('GRAB AND PARK', 360, 540);
    }
    try { if (window.__fxCanvas) ctx.drawImage(window.__fxCanvas, 0, 0, 720, 1280); } catch (_) {}
    const y = 1028, h = 252, g = ctx.createLinearGradient(0, y, 0, 1280);
    g.addColorStop(0, 'rgba(20,33,61,.72)'); g.addColorStop(1, 'rgba(15,25,47,.97)'); ctx.fillStyle = g; ctx.fillRect(0, y, 720, h);
    ctx.direction = root.dir; const canvasFont = root.dir === 'rtl' ? '"Noto Naskh Arabic",FreeSerif,serif' : 'system-ui,sans-serif';
    ctx.fillStyle = '#ffd23c'; ctx.font = `900 30px ${canvasFont}`; ctx.textAlign = root.dir === 'rtl' ? 'right' : 'left';
    const tx = root.dir === 'rtl' ? 670 : 50;
    ctx.fillText('GRAB AND PARK', tx, 1080);
    ctx.fillStyle = '#ffffff'; ctx.font = '800 26px system-ui,sans-serif'; ctx.fillText(`${L.cars}: ${lastStats.parked}`, tx, 1140);
    ctx.fillStyle = '#ffe066'; ctx.fillText(`${L.coins}: ${Math.floor(lastStats.coins || 0).toLocaleString(lang)}`, tx, 1195);
    ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.font = '600 18px system-ui,sans-serif'; ctx.fillText(L.text, tx, 1240);
    return out;
  }

  async function share() {
    if (!active || busy) return;
    busy = true; button.disabled = true; button.textContent = L.busy;
    try {
      await lib.share({ title: L.title, description: L.desc(lastStats.parked, Math.floor(lastStats.coins || 0)), text: L.text });
      root.style.display = 'none'; active = false;
    } catch (e) {
      try { lib.log(`Share snapshot unavailable: ${String(e)}`); } catch (_) {}
      button.disabled = false; button.textContent = L.button; busy = false;
      clearTimeout(hideTimer); hideTimer = setTimeout(() => { if (!busy) { root.style.display = 'none'; active = false; } }, 6500);
    }
  }
  button.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); share(); });
  button.addEventListener('pointerdown', (e) => e.stopPropagation());
  root.addEventListener('touchstart', (e) => e.stopPropagation());
  window.__sacShareMoment = show;
  window.__sacBuildShareSnapshot = snapshot;
}
