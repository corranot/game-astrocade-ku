// DOM HUD: coins, stack pips, live rivals leaderboard, action buttons, banners, world labels.
import { fmt } from './logic/standings.js';

const CSS = `
@import url('https://fonts.googleapis.com/css2?family=Fredoka:wght@500;700&display=swap');
.ah-root{position:absolute;left:0;top:0;width:720px;height:1280px;overflow:hidden;font-family:'Fredoka','Arial Rounded MT Bold',system-ui,sans-serif;color:#fff;transform-origin:0 0}
.ah-root canvas{position:absolute;left:0;top:0;width:720px!important;height:1280px!important}
.ah-o{-webkit-text-stroke:0;text-shadow:0 3px 0 #1d2540,3px 0 0 #1d2540,-3px 0 0 #1d2540,0 -3px 0 #1d2540,2px 2px 0 #1d2540,-2px 2px 0 #1d2540,2px -2px 0 #1d2540,-2px -2px 0 #1d2540,0 6px 0 rgba(0,0,0,.25)}
.ah-hud{position:absolute;inset:0;pointer-events:none}
.ah-coins{position:absolute;top:28px;left:50%;transform:translateX(-50%);display:flex;align-items:center;gap:10px;background:linear-gradient(#2a3768,#1d2540);border:5px solid #1d2540;border-radius:40px;padding:6px 26px 6px 8px;box-shadow:0 6px 0 rgba(0,0,0,.25),inset 0 3px 0 rgba(255,255,255,.15)}
.ah-coin-i{width:52px;height:52px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#fff4a8,#ffc21a 45%,#d48a00);border:4px solid #8a5200;box-sizing:border-box;display:flex;align-items:center;justify-content:center;font-weight:700;color:#8a5200;font-size:26px}
.ah-coin-n{font-size:46px;font-weight:700;min-width:90px;text-align:center}
.ah-mult{position:absolute;top:22px;right:-36px;background:#9b4dff;border:4px solid #1d2540;border-radius:20px;padding:0 10px;font-size:24px;font-weight:700;transform:rotate(8deg)}
.ah-pips{position:absolute;top:118px;left:50%;transform:translateX(-50%);display:flex;gap:8px}
.ah-pip{width:30px;height:38px;border-radius:50% 50% 46% 46%/60% 60% 40% 40%;border:4px solid #1d2540;background:rgba(29,37,64,.35);box-sizing:border-box;transition:transform .15s}
.ah-pip.f{transform:scale(1.15)}
.ah-lb{position:absolute;top:24px;left:18px;width:196px;background:rgba(29,37,64,.78);border:4px solid #1d2540;border-radius:22px;padding:8px 10px;box-sizing:border-box}
.ah-lb-r{display:flex;align-items:center;gap:6px;font-size:21px;font-weight:700;height:34px;padding:0 6px;border-radius:12px;transition:transform .3s}
.ah-lb-r.me{background:#ff2a4a}
.ah-lb-r .rk{width:24px;opacity:.85}.ah-lb-r .nm{flex:1;overflow:hidden;white-space:nowrap}.ah-lb-r .sc{color:#ffe36b}
.ah-gap{margin-top:6px;font-size:19px;font-weight:700;text-align:center;color:#7ff3ff}
.ah-top-r{position:absolute;top:24px;right:18px;display:flex;flex-direction:column;align-items:flex-end;gap:10px;pointer-events:auto}
.ah-ibtn{width:76px;height:76px;border-radius:50%;background:linear-gradient(#5ad1ff,#2a8fe0);border:5px solid #1d2540;box-shadow:0 5px 0 rgba(0,0,0,.25);font-size:36px;font-weight:700;color:#fff;display:flex;align-items:center;justify-content:center;cursor:pointer}
.ah-pets{display:flex;gap:4px;flex-direction:column;align-items:flex-end}
.ah-pet{background:rgba(29,37,64,.78);border:3px solid #1d2540;border-radius:16px;padding:2px 10px;font-size:20px;font-weight:700}
.ah-inc{background:#ff9a1a;border:3px solid #1d2540;border-radius:16px;padding:2px 10px;font-size:20px;font-weight:700}
.ah-btn{position:absolute;border-radius:50%;border:6px solid #1d2540;box-shadow:0 8px 0 rgba(0,0,0,.3),inset 0 6px 0 rgba(255,255,255,.3);display:flex;align-items:center;justify-content:center;pointer-events:auto;cursor:pointer;touch-action:none;transition:transform .08s}
.ah-btn:active,.ah-btn.p{transform:scale(.92)}
.ah-btn .cd{position:absolute;inset:0;border-radius:50%;background:conic-gradient(rgba(10,15,40,.6) var(--a,0deg),transparent 0)}
.ah-btn .ic{font-size:64px;position:relative;filter:drop-shadow(0 3px 0 #1d2540)}
.ah-throw{right:40px;bottom:120px;width:180px;height:180px;background:radial-gradient(circle at 40% 30%,#d8fbff,#5ad1ff 60%,#2a8fe0)}
.ah-dash{right:236px;bottom:70px;width:136px;height:136px;background:radial-gradient(circle at 40% 30%,#ffe9a8,#ffb21a 60%,#e07a00)}
.ah-dash .ic{font-size:54px}
.ah-joy{position:absolute;left:0;top:0;width:160px;height:160px;border-radius:50%;background:rgba(255,255,255,.18);border:5px solid rgba(29,37,64,.45);opacity:0;pointer-events:none;transition:opacity .15s;box-sizing:border-box}
.ah-knob{position:absolute;left:40px;top:40px;width:70px;height:70px;border-radius:50%;background:#fff;border:5px solid #1d2540;box-sizing:border-box}
.ah-banner{position:absolute;top:300px;left:0;right:0;text-align:center;pointer-events:none;opacity:0;transform:scale(.6);transition:opacity .25s,transform .35s cubic-bezier(.3,1.8,.5,1)}
.ah-banner.on{opacity:1;transform:scale(1)}
.ah-banner .bx{display:inline-block;padding:18px 40px;border-radius:30px;border:6px solid #1d2540;font-size:52px;font-weight:700;background:linear-gradient(90deg,#ff4d6d,#ffb347,#fff36b,#6bff9e,#5ad1ff,#9b6bff,#ff4d6d);background-size:200% 100%;animation:ahrb 1.2s linear infinite;box-shadow:0 10px 0 rgba(0,0,0,.25)}
.ah-banner .sub{font-size:30px;margin-top:10px}
@keyframes ahrb{to{background-position:200% 0}}
.ah-fl{position:absolute;left:0;top:0;font-weight:700;pointer-events:none;white-space:nowrap;will-change:transform}
.ah-lbl{position:absolute;left:0;top:0;pointer-events:none;display:flex;flex-direction:column;align-items:center;will-change:transform}
.ah-lbl .t{background:rgba(29,37,64,.85);border:3px solid #1d2540;border-radius:16px;padding:2px 12px;font-size:24px;font-weight:700;display:flex;gap:6px;align-items:center}.ah-pad-name{font-size:17px;white-space:nowrap}
.ah-lbl .bar{width:90px;height:10px;border-radius:6px;background:rgba(29,37,64,.7);margin-top:4px;overflow:hidden;border:2px solid #1d2540}
.ah-lbl .bar i{display:block;height:100%;width:0;background:#ffd84a}
.ah-alert{position:absolute;left:0;top:0;width:64px;height:64px;margin:-32px 0 0 -32px;border-radius:50%;background:#ff2a4a;border:5px solid #1d2540;font-size:44px;font-weight:700;display:flex;align-items:center;justify-content:center;pointer-events:none;opacity:0;box-sizing:border-box}
.ah-arrowhint{position:absolute;left:0;top:0;width:70px;height:70px;margin:-35px 0 0 -35px;pointer-events:none;opacity:0;font-size:56px;display:flex;align-items:center;justify-content:center}
.ah-scr{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;pointer-events:auto;background:radial-gradient(circle at 50% 40%,rgba(127,212,255,.15),rgba(29,37,64,.55));transition:opacity .4s}
.ah-scr.hide{opacity:0;pointer-events:none}
.ah-logo{font-size:110px;font-weight:700;line-height:.95;text-align:center;transform:rotate(-4deg)}
.ah-logo b{display:block;color:#7ff3ff}.ah-logo span{display:block;color:#ffd84a;font-size:130px}.ah-logo small{display:block;color:#d8fbff;font-size:26px;letter-spacing:5px;line-height:1.2;margin-top:18px}
.ah-play{margin-top:110px;width:320px;height:130px;border-radius:65px;background:linear-gradient(#7dff9e,#22c96a);border:7px solid #1d2540;box-shadow:0 10px 0 rgba(0,0,0,.3),inset 0 6px 0 rgba(255,255,255,.4);font-size:64px;font-weight:700;color:#fff;cursor:pointer;font-family:inherit;animation:ahpulse 1.1s ease-in-out infinite}
@keyframes ahpulse{50%{transform:scale(1.07)}}
.ah-modal{position:absolute;inset:0;background:rgba(10,15,40,.6);display:flex;align-items:center;justify-content:center;pointer-events:auto}
.ah-card{width:560px;background:linear-gradient(#2a3768,#1d2540);border:6px solid #0c1228;border-radius:36px;padding:30px;box-sizing:border-box;text-align:center}
.ah-card h2{margin:0 0 14px;font-size:50px}
.ah-card p{font-size:26px;margin:8px 0;color:#cfe8ff}
.ah-row{display:flex;gap:20px;justify-content:center;margin-top:26px}
.ah-cbtn{min-width:180px;height:100px;border-radius:50px;border:6px solid #0c1228;font-family:inherit;font-size:38px;font-weight:700;color:#fff;cursor:pointer;box-shadow:0 7px 0 rgba(0,0,0,.3)}
.ah-yes{background:linear-gradient(#7ff3ff,#2a8fe0)}.ah-no{background:linear-gradient(#ff7a8a,#d8243e)}.ah-pref{font-size:22px;min-width:190px;padding:0 8px}.ah-pref[aria-pressed="true"]{box-shadow:0 7px 0 rgba(0,0,0,.3),0 0 18px rgba(127,243,255,.3)}
.ah-help li{font-size:26px;text-align:left;margin:10px 0;list-style:none}
.ah-evb{position:absolute;top:150px;left:0;right:0;text-align:center;pointer-events:none;opacity:0;transform:translateY(-140px) scale(.8);transition:opacity .3s,transform .5s cubic-bezier(.3,1.6,.5,1)}
.ah-evb.on{opacity:1;transform:none}
.ah-evb .bx{display:inline-block;padding:14px 34px;border-radius:28px;border:6px solid #1d2540;font-size:50px;font-weight:700;line-height:1.05;background:linear-gradient(90deg,#5ad1ff,#9b6bff,#ff66ff,#ffb347,#6bff9e,#5ad1ff);background-size:300% 100%;animation:ahrb 1.4s linear infinite;box-shadow:0 10px 0 rgba(0,0,0,.25),0 0 40px rgba(155,107,255,.7)}
.ah-evb .bx small{display:block;font-size:30px}
.ah-chip{position:absolute;top:172px;left:50%;transform:translateX(-50%);background:rgba(29,37,64,.78);border:4px solid #1d2540;border-radius:20px;padding:2px 14px;font-size:24px;font-weight:700;white-space:nowrap;transition:background .3s}
.ah-chip.hot{background:linear-gradient(90deg,#9b4dff,#ff66ff);animation:ahpulse .5s ease-in-out infinite}
.ah-share-offer{position:absolute;top:228px;right:24px;width:260px;height:100px;box-sizing:border-box;display:none;align-items:center;justify-content:center;gap:8px;padding:8px 14px;border:6px solid #1d2540;border-radius:32px;background:linear-gradient(135deg,#ffe36b,#ff9b32 48%,#8f51ff);box-shadow:0 8px 0 rgba(0,0,0,.28),0 0 24px rgba(255,211,76,.34);color:#fff;font-family:inherit;font-size:25px;font-weight:700;line-height:1.05;cursor:pointer;pointer-events:auto;z-index:12;animation:ahshare .42s cubic-bezier(.2,1.8,.4,1)}
.ah-share-offer.on{display:flex}.ah-share-offer[data-lang="ar"]{direction:rtl;font-size:23px}
@keyframes ahshare{from{transform:translateY(-18px) scale(.84);opacity:0}to{transform:translateY(0) scale(1);opacity:1}}
.ah-frenzy{position:absolute;inset:0;pointer-events:none;opacity:0;transition:opacity .6s;box-shadow:inset 0 0 120px 30px rgba(155,107,255,.55),inset 0 0 40px 8px rgba(127,243,255,.6);animation:ahfz 1.2s ease-in-out infinite}
.ah-frenzy.on{opacity:1}
@keyframes ahfz{50%{box-shadow:inset 0 0 160px 50px rgba(255,102,255,.5),inset 0 0 50px 10px rgba(127,243,255,.7)}}
.ah-flash{position:absolute;inset:0;pointer-events:none;background:#fff;opacity:0;transition:opacity .4s}
`;

export function createHud(root) {
  const st = document.createElement('style'); st.textContent = CSS; root.appendChild(st);
  const hud = document.createElement('div'); hud.className = 'ah-hud'; root.appendChild(hud);
  hud.innerHTML = `
    <div class="ah-frenzy"></div>
    <div class="ah-flash"></div>
    <div class="ah-lb ah-o"><div class="rows"></div><div class="ah-gap"></div></div>
    <div class="ah-coins ah-o"><div class="ah-coin-i">$</div><div class="ah-coin-n">0</div><div class="ah-mult ah-o">x1</div></div>
    <div class="ah-pips"></div>
    <div class="ah-chip ah-o"></div>
    <div class="ah-evb ah-o"><div class="bx"></div></div>
    <div class="ah-top-r ah-ui"><div class="ah-ibtn ah-o ah-help-b">?</div><div class="ah-pets ah-o"></div></div>
    <div class="ah-btn ah-dash"><div class="cd"></div><div class="ic">💨</div></div>
    <div class="ah-btn ah-throw"><div class="cd"></div><div class="ic">❄️</div></div>
    <div class="ah-banner ah-o"><div class="bx"></div><div class="sub"></div></div>
    <div class="ah-alert ah-o">!</div>
    <button type="button" class="ah-share-offer ah-ui" aria-label="Share egg tower"></button>
  `;
  const $ = (s) => hud.querySelector(s);
  const el = {
    coins: $('.ah-coin-n'), mult: $('.ah-mult'), pips: $('.ah-pips'), rows: $('.rows'), gap: $('.ah-gap'),
    pets: $('.ah-pets'), dash: $('.ah-dash'), thr: $('.ah-throw'), banner: $('.ah-banner'), alert: $('.ah-alert'),
    help: $('.ah-help-b'), flash: $('.ah-flash'), coinBox: $('.ah-coins'),
    chip: $('.ah-chip'), evb: $('.ah-evb'), frenzy: $('.ah-frenzy'), share: $('.ah-share-offer'),
  };
  const api = { el, root, hud };
  let lastCoins = -1, lastPips = '', lastLb = '', bannerT = null;
  let coinBump = 0, shareTimer = null, shareAction = null;

  api.setCoins = (c, mult) => {
    const v = Math.floor(c);
    if (v !== lastCoins) { el.coins.textContent = fmt(v); if (v > lastCoins && lastCoins >= 0) coinBump = 1; lastCoins = v; }
    const mtxt = 'x' + (Math.round(mult * 100) / 100);
    if (el.mult.textContent !== mtxt) el.mult.textContent = mtxt;
  };
  api.tick = (dt) => {
    if (coinBump > 0) { coinBump = Math.max(0, coinBump - dt * 5); el.coinBox.style.transform = `translateX(-50%) scale(${1 + coinBump * 0.12})`; }
  };
  api.setPips = (carried, cap, colors) => {
    const key = carried.join(',') + '|' + cap;
    if (key === lastPips) return; lastPips = key;
    el.pips.innerHTML = '';
    for (let i = 0; i < cap; i++) {
      const p = document.createElement('div'); p.className = 'ah-pip' + (i < carried.length ? ' f' : '');
      if (i < carried.length) p.style.background = colors[carried[i]];
      el.pips.appendChild(p);
    }
  };
  api.setBoard = (ranked, gapInfo) => {
    const key = ranked.map((r) => r.id + Math.floor(r.score)).join() + gapInfo.gap;
    if (key === lastLb) return; lastLb = key;
    el.rows.innerHTML = ranked.map((r) => `<div class="ah-lb-r ${r.id === 'you' ? 'me' : ''}"><span class="rk">${r.rank}</span><span class="nm">${r.name}</span><span class="sc">${fmt(r.score)}</span></div>`).join('');
    el.gap.textContent = gapInfo.gap > 0 ? `▲ ${fmt(gapInfo.gap)} → #${gapInfo.rank - 1}` : '👑 #1';
  };
  api.setPets = (html) => { if (el.pets.innerHTML !== html) el.pets.innerHTML = html; };
  api.setCooldown = (btn, frac) => { btn.firstChild.style.setProperty('--a', (frac * 360).toFixed(0) + 'deg'); };
  api.banner = (title, sub, dur = 2.6, bg) => {
    el.banner.querySelector('.bx').textContent = title;
    el.banner.querySelector('.bx').style.background = bg || '';
    el.banner.querySelector('.sub').textContent = sub || '';
    el.banner.classList.add('on');
    clearTimeout(bannerT); bannerT = setTimeout(() => el.banner.classList.remove('on'), dur * 1000);
  };
  let evbT = null, chipTxt = '', chipHot = null;
  api.eventBanner = (html, dur = 3.2) => {
    el.evb.querySelector('.bx').innerHTML = html; el.evb.classList.add('on');
    clearTimeout(evbT); evbT = setTimeout(() => el.evb.classList.remove('on'), dur * 1000);
  };
  api.setChip = (txt, hot) => {
    if (txt !== chipTxt) { el.chip.textContent = txt; chipTxt = txt; }
    if (hot !== chipHot) { el.chip.classList.toggle('hot', hot); el.frenzy.classList.toggle('on', hot); chipHot = hot; }
  };
  api.hideShare = () => { clearTimeout(shareTimer); el.share.classList.remove('on'); shareAction = null; };
  api.showShare = (label, action, lang = 'en', seconds = 12) => {
    clearTimeout(shareTimer); shareAction = action; el.share.textContent = label; el.share.dataset.lang = lang;
    el.share.setAttribute('aria-label', label); el.share.classList.add('on'); shareTimer = setTimeout(api.hideShare, seconds * 1000);
  };
  el.share.addEventListener('click', () => {
    if (!shareAction) return;
    const action = shareAction; api.hideShare();
    try { const result = action(); result?.catch?.(() => {}); } catch (e) { /* sharing is optional; never interrupt play */ }
  });
  api.flash = (color = '#fff', o = 0.6) => {
    el.flash.style.transition = 'none'; el.flash.style.background = color; el.flash.style.opacity = o;
    requestAnimationFrame(() => { el.flash.style.transition = 'opacity .5s'; el.flash.style.opacity = 0; });
  };

  // Pre-warmed DOM pool for floating coin/damage numbers: no create/remove GC during play.
  const FLOAT_CAP = 40, floats = [];
  for (let i = 0; i < FLOAT_CAP; i++) {
    const d = document.createElement('div'); d.className = 'ah-fl ah-o'; d.style.display = 'none'; hud.appendChild(d);
    floats.push({ d, pos: { x: 0, y: 0, z: 0 }, t: 0, life: 0, on: false });
  }
  api.float = (text, pos, color = '#ffe36b', size = 40, life = 1.1) => {
    let f = null; for (const q of floats) if (!q.on) { f = q; break; }
    if (!f) { // reclaim the most expired label instead of allocating in an effect burst
      f = floats[0]; for (const q of floats) if (q.t / q.life > f.t / f.life) f = q;
    }
    f.on = true; f.t = 0; f.life = life; f.pos.x = pos.x; f.pos.y = pos.y; f.pos.z = pos.z;
    f.d.textContent = text; f.d.style.color = color; f.d.style.fontSize = size + 'px'; f.d.style.display = 'block'; f.d.style.opacity = '1';
  };
  api.updateFloats = (dt, project) => {
    for (const f of floats) {
      if (!f.on) continue;
      f.t += dt; f.pos.y += dt * 2.2;
      const s = project(f.pos);
      const k = f.t / f.life; const sc = k < 0.15 ? 0.5 + k / 0.15 * 0.7 : 1.2 - Math.min(0.2, k);
      f.d.style.transform = `translate(${s.x}px,${s.y}px) translate(-50%,-50%) scale(${sc})`;
      f.d.style.opacity = k > 0.7 ? (1 - k) / 0.3 : 1;
      if (f.t >= f.life) { f.on = false; f.d.style.display = 'none'; f.d.textContent = ''; }
    }
  };

  // World-anchored labels (pads)
  api.label = (html) => {
    const d = document.createElement('div'); d.className = 'ah-lbl ah-o';
    d.innerHTML = `<div class="t">${html}</div><div class="bar"><i></i></div>`;
    hud.insertBefore(d, hud.firstChild.nextSibling);
    return { d, t: d.querySelector('.t'), bar: d.querySelector('.bar i'), barBox: d.querySelector('.bar') };
  };

  api.screen = (html) => {
    const d = document.createElement('div'); d.className = 'ah-scr ah-ui'; d.innerHTML = html; root.appendChild(d); return d;
  };
  api.modal = (html) => {
    const d = document.createElement('div'); d.className = 'ah-modal ah-ui'; d.innerHTML = `<div class="ah-card ah-o">${html}</div>`; root.appendChild(d); return d;
  };
  api.destroy = () => { clearTimeout(bannerT); clearTimeout(evbT); clearTimeout(shareTimer); };
  return api;
}
