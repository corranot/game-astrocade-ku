// DOM overlay: title, HUD, shop, help, results. Cartoon arcade styling.
const CSS = `
#ui{position:absolute;inset:0;pointer-events:none;font-family:'Fredoka','Baloo 2','Arial Rounded MT Bold',system-ui,sans-serif;color:#fff;user-select:none;-webkit-user-select:none;overflow:hidden}
#ui *{box-sizing:border-box}
.scr{position:absolute;inset:0;display:none;pointer-events:auto}
.scr.on{display:flex}
.ol{-webkit-text-stroke:0;text-shadow:0 3px 0 #13284d,2px 0 0 #13284d,-2px 0 0 #13284d,0 -2px 0 #13284d,2px 2px 0 #13284d,-2px 2px 0 #13284d,2px -2px 0 #13284d,-2px -2px 0 #13284d}
.btn{pointer-events:auto;border:5px solid #13284d;border-radius:28px;font:inherit;font-weight:700;color:#fff;cursor:pointer;
 background:linear-gradient(#ffd34d,#ff9a1f);box-shadow:0 8px 0 #13284d,inset 0 6px 0 rgba(255,255,255,.45);transition:transform .12s cubic-bezier(.3,1.8,.5,1)}
.btn:active,.btn.press{transform:translateY(5px) scale(.96);box-shadow:0 3px 0 #13284d,inset 0 6px 0 rgba(255,255,255,.45)}
.btn.blue{background:linear-gradient(#6fe0ff,#2f8cff)}
.btn.red{background:linear-gradient(#ff8296,#e8243c)}
.btn.green{background:linear-gradient(#8bf08f,#22b35a)}
.btn.gray{background:linear-gradient(#c9d4e3,#8a99ae)}
#title{flex-direction:column;align-items:center;justify-content:flex-end;padding-bottom:150px;background:linear-gradient(rgba(20,60,120,0) 40%,rgba(20,60,120,.35))}
#logo{position:absolute;top:150px;left:0;right:0;text-align:center;animation:bob 2.4s ease-in-out infinite}
#logo .l1{font-size:120px;font-weight:700;line-height:.95;color:#fff;transform:rotate(-4deg)}
#logo .l2{font-size:132px;font-weight:700;line-height:.95;color:#ffd23a;transform:rotate(3deg)}
@keyframes bob{50%{transform:translateY(-14px)}}
#playBtn{font-size:68px;padding:22px 110px}
#best{margin-top:34px;font-size:34px;font-weight:700}
.iconBtn{position:absolute;width:104px;height:104px;font-size:54px;padding:0;border-radius:50%;display:flex;align-items:center;justify-content:center}
#hud{display:none;position:absolute;inset:0;pointer-events:none}
#hud.on{display:block}
#topbar{position:absolute;top:22px;left:20px;right:20px;display:flex;justify-content:space-between;align-items:flex-start}
.pill{display:flex;align-items:center;gap:10px;background:linear-gradient(#3aa0ff,#1f62d6);border:5px solid #13284d;border-radius:40px;padding:6px 22px 6px 10px;font-size:40px;font-weight:700;box-shadow:0 6px 0 #13284d;min-width:150px}
.pill .ic{width:52px;height:52px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:34px;border:4px solid #13284d}
i.coin{display:inline-block;width:38px;height:38px;border-radius:50%;background:radial-gradient(circle at 35% 35%,#fff6b0,#ffd23a 45%,#e89a00);border:4px solid #13284d;vertical-align:-6px;margin-right:6px}
.coinIc{background:radial-gradient(circle at 35% 35%,#fff6b0,#ffd23a 45%,#e89a00);color:#b86e00;font-size:30px!important;font-weight:700}
#timerPill{background:linear-gradient(#ffffff,#d6ecff);color:#13284d;justify-content:center;padding:6px 26px;min-width:160px}
#timerPill.hot{background:linear-gradient(#ff8296,#e8243c);color:#fff;animation:pulse .6s infinite}
@keyframes pulse{50%{transform:scale(1.08)}}
.bump{animation:bump .35s cubic-bezier(.3,1.8,.5,1)}
@keyframes bump{40%{transform:scale(1.25)}}
#board{position:absolute;top:122px;right:20px;width:250px;background:rgba(19,40,77,.72);border:4px solid #13284d;border-radius:22px;padding:8px 10px}
.row{display:flex;align-items:center;gap:8px;font-size:26px;font-weight:700;height:40px;transition:transform .3s}
.row .dot{width:22px;height:22px;border-radius:6px;border:3px solid #13284d}
.row .nm{flex:1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.row.me{color:#ffd23a}
#actions{position:absolute;right:28px;bottom:60px;width:330px;height:360px}
.act{position:absolute;border-radius:50%;padding:0;display:flex;align-items:center;justify-content:center;flex-direction:column}
.act .em{font-size:66px;line-height:1;filter:drop-shadow(0 3px 0 #13284d)}
.act .cd{position:absolute;inset:-5px;border-radius:50%;pointer-events:none}
.act .badge{position:absolute;top:-10px;right:-10px;min-width:52px;height:52px;border-radius:26px;background:#fff;color:#13284d;border:4px solid #13284d;font-size:30px;font-weight:700;display:flex;align-items:center;justify-content:center}
#dashBtn{width:190px;height:190px;right:0;bottom:0}
#throwBtn{width:140px;height:140px;right:200px;bottom:10px}
#shieldBtn{width:124px;height:124px;right:30px;bottom:210px}
.act.off{filter:grayscale(.85) brightness(.85)}
#joy{position:absolute;width:220px;height:220px;margin:-110px 0 0 -110px;border-radius:50%;background:rgba(255,255,255,.22);border:6px solid rgba(19,40,77,.5);display:none}
#joy .k{position:absolute;left:50%;top:50%;width:100px;height:100px;margin:-50px;border-radius:50%;background:linear-gradient(#ffffff,#bfe4ff);border:5px solid #13284d}
#carryTag{position:absolute;top:140px;left:20px;font-size:34px;font-weight:700;padding:8px 20px;border-radius:24px;background:linear-gradient(#ffd34d,#ff9a1f);border:4px solid #13284d;display:none;animation:pulse 1s infinite}
#aurBanner{position:absolute;top:118px;left:-20px;right:-20px;height:170px;display:flex;flex-direction:column;align-items:center;justify-content:center;
 background:linear-gradient(90deg,#ff3b4e,#ff9a1f,#ffd23a,#33cc66,#2fd0ff,#8a5cff,#ff3bd0,#ff3b4e);background-size:300% 100%;
 border-top:6px solid #13284d;border-bottom:6px solid #13284d;box-shadow:0 10px 0 rgba(19,40,77,.5);transform:translateY(-420px) rotate(-3deg);opacity:0;
 transition:transform .45s cubic-bezier(.3,1.6,.5,1),opacity .3s;animation:aurflow 2s linear infinite;z-index:5}
#aurBanner.on{transform:translateY(0) rotate(-3deg);opacity:1}
#aurBanner .t1{font-size:40px;font-weight:700;letter-spacing:6px}
#aurBanner .t2{font-size:72px;font-weight:700;line-height:1;animation:pulse .5s infinite}
@keyframes aurflow{to{background-position:300% 0}}
#aurPill{position:absolute;top:118px;left:50%;width:180px;margin-left:-120px;height:62px;border-radius:31px;border:5px solid #13284d;overflow:hidden;display:none;
 background:#13284d;box-shadow:0 6px 0 rgba(19,40,77,.6)}
#aurPill .bar{position:absolute;left:0;top:0;bottom:0;background:linear-gradient(90deg,#ff3bd0,#8a5cff,#2fd0ff,#33cc66,#ffd23a);background-size:200% 100%;animation:aurflow 1s linear infinite}
#aurPill .lbl{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-size:36px;font-weight:700}
#aurWarn{position:absolute;top:118px;left:46.7%;width:225px;margin-left:-112px;height:62px;border-radius:31px;border:5px solid #13284d;display:none;align-items:center;justify-content:center;
 font-size:26px;font-weight:700;white-space:nowrap;background:linear-gradient(#d38bff,#8a5cff);animation:pulse .5s infinite}
#aurGlow{position:absolute;inset:0;pointer-events:none;opacity:0;transition:opacity .6s;
 box-shadow:inset 0 0 120px 30px rgba(180,120,255,.55),inset 0 0 40px 10px rgba(80,255,200,.45);animation:aurglow 1.6s ease-in-out infinite alternate}
#aurGlow.on{opacity:1}
@keyframes aurglow{to{box-shadow:inset 0 0 160px 40px rgba(255,80,220,.5),inset 0 0 50px 14px rgba(80,200,255,.5)}}
#toast{position:absolute;top:330px;left:0;right:0;text-align:center;font-size:64px;font-weight:700;opacity:0;transition:opacity .2s, transform .3s cubic-bezier(.3,1.8,.5,1);transform:scale(.6)}
#toast.on{opacity:1;transform:scale(1)}
#floats{position:absolute;inset:0}
.flt{position:absolute;font-size:46px;font-weight:700;transform:translate(-50%,-50%);animation:flt 1.1s ease-out forwards;white-space:nowrap}
@keyframes flt{0%{opacity:0;transform:translate(-50%,-30%) scale(.5)}20%{opacity:1;transform:translate(-50%,-60%) scale(1.15)}100%{opacity:0;transform:translate(-50%,-220%) scale(1)}}
.modal{align-items:center;justify-content:center;background:rgba(10,30,70,.55)}
.card{position:relative;width:640px;background:linear-gradient(#eaf7ff,#bfe4ff);border:6px solid #13284d;border-radius:40px;padding:34px 28px 30px;box-shadow:0 12px 0 #13284d;color:#13284d;animation:pop .35s cubic-bezier(.3,1.8,.5,1)}
@keyframes pop{0%{transform:scale(.5);opacity:0}}
.card h2{margin:-80px auto 18px;width:max-content;font-size:58px;padding:6px 40px;border-radius:30px;background:linear-gradient(#ffd34d,#ff9a1f);border:6px solid #13284d;color:#fff}
.close{position:absolute;top:-30px;right:-24px;width:96px;height:96px;font-size:48px;border-radius:50%;padding:0}
.items{display:grid;grid-template-columns:1fr 1fr;gap:18px}
.item{background:#fff;border:5px solid #13284d;border-radius:28px;padding:14px;display:flex;flex-direction:column;align-items:center;gap:6px}
.item .ie{font-size:76px;line-height:1.1}
.item .in{font-size:30px;font-weight:700}
.item .desc{min-height:40px;display:flex;align-items:center;justify-content:center;text-align:center;font-size:20px;font-weight:600;line-height:1.1;color:#355578}
.item .lv{display:flex;gap:6px;height:18px}
.item .lv i{width:22px;height:14px;border-radius:7px;background:#c9d4e3;border:2px solid #13284d}
.item .lv i.f{background:#ffd23a}
.item .btn{font-size:34px;padding:8px 18px;min-width:180px;min-height:96px;border-radius:24px}
.coinsLine{text-align:center;font-size:40px;font-weight:700;margin-bottom:16px}
.help{display:grid;grid-template-columns:110px 1fr;gap:16px 14px;align-items:center;font-size:32px;font-weight:600}
.help .e{font-size:70px;text-align:center}
#help .card{max-height:90vh;overflow-y:auto;padding-top:120px}
.controlsLine{margin:0 0 22px;padding:14px 18px;border:4px solid #13284d;border-radius:20px;background:#fff;color:#13284d;text-align:center;font-size:25px;line-height:1.15;font-weight:700}
#results .card{text-align:center}
.place{font-size:96px;font-weight:700;margin:4px 0 10px;color:#ff9a1f}
.res .row{font-size:38px;height:62px;color:#13284d;padding:0 16px;border-radius:18px}
.res .row.me{background:#ffe680}
.res .row .dot{width:32px;height:32px}
.resBtns{display:flex;justify-content:center;gap:24px;margin-top:24px}
.resBtns .btn{height:104px;font-size:48px;padding:0 40px}
`;

export function createUI(root) {
  const style = document.createElement('style'); style.textContent = CSS; document.head.appendChild(style);
  const ui = document.createElement('div'); ui.id = 'ui';
  ui.innerHTML = `
  <div id="floats"></div>
  <div id="hud">
    <div id="aurGlow"></div>
    <div id="topbar">
      <div class="pill ol" id="coinPill"><div class="ic coinIc">$</div><span id="coins">0</span></div>
      <div class="pill" id="timerPill"><span id="timer">3:00</span></div>
      <div class="pill ol" id="eggPill"><div class="ic" style="background:#5ff3ff">🥚</div><span id="eggs">0</span></div>
    </div>
    <div id="board"></div>
    <div id="carryTag" class="ol">🥚 ➜ 🏠</div>
    <div id="toast" class="ol"></div>
    <div id="aurWarn" aria-live="polite">🌨️ AURORA IN 8</div>
    <div id="aurPill"><div class="bar"></div><div class="lbl ol">⚡🌈</div></div>
    <div id="aurBanner"><div class="t1 ol">BLIZZARD AURORA</div><div class="t2 ol">EVENT!</div></div>
    <div id="joy"><div class="k"></div></div>
    <div id="actions">
      <button class="btn blue act off" id="shieldBtn"><span class="em">🛡️</span><div class="cd"></div><div class="badge" id="shieldN">0</div></button>
      <button class="btn act" id="throwBtn"><span class="em">❄️</span><div class="cd"></div><div class="badge" id="ammoN">3</div></button>
      <button class="btn red act" id="dashBtn"><span class="em">💨</span><div class="cd"></div></button>
    </div>
  </div>
  <div class="scr" id="title">
    <div id="logo"><div class="l1 ol">FROSTY</div><div class="l2 ol">HEIST</div></div>
    <button class="btn blue iconBtn ol" id="helpBtn" style="top:30px;right:30px">?</button>
    <button class="btn ol" id="playBtn">PLAY</button>
    <div id="best" class="ol"></div>
  </div>
  <div class="scr modal" id="shop"><div class="card">
    <h2 class="ol">SHOP</h2>
    <button class="btn red close ol" id="shopClose">✕</button>
    <div class="coinsLine"><i class="coin"></i> <span id="shopCoins">0</span></div>
    <div class="items" id="shopItems"></div>
  </div></div>
  <div class="scr modal" id="help"><div class="card">
    <h2 class="ol">HOW TO</h2>
    <button class="btn red close ol" id="helpClose">✕</button>
    <div class="controlsLine">MOVE: DRAG / WASD / ARROWS &nbsp; • &nbsp; DASH: SPACE / SHIFT &nbsp; • &nbsp; SNOWBALL: J / F &nbsp; • &nbsp; SHIELD: Q</div>
    <div class="help">
      <div class="e">🥚</div><div>Steal eggs from rival nests</div>
      <div class="e">🏠</div><div>Bring them to your blue nest</div>
      <div class="e">👀</div><div>Stay out of guard vision cones</div>
      <div class="e">❄️</div><div>Snowballs freeze guards &amp; rivals</div>
      <div class="e">🪙</div><div>Spend coins on the golden pad</div>
      <div class="e">🌟</div><div>Golden egg in the fountain = 100</div>
      <div class="e">💥</div><div>Dash or snowball rivals to knock their egg loose</div>
      <div class="e">🌈</div><div>Every 90s: Mythic egg + speed frenzy</div>
    </div>
  </div></div>
  <div class="scr modal" id="results"><div class="card">
    <h2 class="ol">TIME!</h2>
    <div class="place" id="place">1st</div>
    <div class="res" id="resRows"></div>
    <div class="resBtns"><button class="btn blue ol" id="shareBtn" aria-label="Share">📣 SHARE</button><button class="btn green ol" id="againBtn">AGAIN</button></div>
  </div></div>`;
  root.appendChild(ui);
  const $ = (id) => ui.querySelector('#' + id);

  function show(id, on) { $(id).classList.toggle('on', on); }

  function bump(id) { const e = $(id); e.classList.remove('bump'); void e.offsetWidth; e.classList.add('bump'); }

  function setCooldown(id, frac) {
    const cd = $(id).querySelector('.cd');
    cd.style.background = frac > 0 ? `conic-gradient(rgba(19,40,77,.6) ${frac * 360}deg, transparent 0)` : 'none';
  }

  let toastT = 0;
  function toast(text, color = '#fff') {
    const t = $('toast'); t.textContent = text; t.style.color = color; t.classList.add('on');
    clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 1300);
  }

  const floatPool = [];
  let floatIndex = 0;
  for (let i = 0; i < 28; i++) {
    const d = document.createElement('div'); d.className = 'flt ol'; d.style.display = 'none';
    d.addEventListener('animationend', () => { d.style.display = 'none'; });
    $('floats').appendChild(d); floatPool.push(d);
  }
  function float(x, y, text, color) {
    const d = floatPool[floatIndex++ % floatPool.length];
    d.style.animation = 'none'; d.style.display = 'block';
    d.textContent = text; d.style.color = color; d.style.left = x + 'px'; d.style.top = y + 'px';
    void d.offsetWidth; d.style.animation = '';
  }

  let bannerT = 0;
  function auroraBanner() {
    const b = $('aurBanner'); b.classList.add('on');
    clearTimeout(bannerT); bannerT = setTimeout(() => b.classList.remove('on'), 2800);
  }
  let auroraWarning = false, auroraSeconds = -1;
  function auroraWarn(on, seconds = 0) {
    const el = $('aurWarn');
    if (!on) {
      if (auroraWarning) el.style.display = 'none';
      auroraWarning = false; auroraSeconds = -1;
      return;
    }
    const n = Math.max(0, Math.ceil(Number(seconds) || 0));
    if (!auroraWarning) { el.style.display = 'flex'; auroraWarning = true; }
    if (n !== auroraSeconds) { el.textContent = `🌨️ AURORA IN ${n}s`; auroraSeconds = n; }
  }
  let lastFrenzy = null;
  function auroraFrenzy(on, frac) {
    if (on !== lastFrenzy) {
      lastFrenzy = on;
      $('aurPill').style.display = on ? 'block' : 'none';
      $('aurGlow').classList.toggle('on', on);
    }
    if (on) $('aurPill').querySelector('.bar').style.width = (frac * 100).toFixed(1) + '%';
  }
  function resetAurora() {
    $('aurBanner').classList.remove('on'); auroraWarn(false); lastFrenzy = null; auroraFrenzy(false, 0);
  }

  function renderBoard(rows, meIdx) {
    $('board').innerHTML = rows.map((r) => `<div class="row ol ${r.team === meIdx ? 'me' : ''}"><div class="dot" style="background:${r.css}"></div><div class="nm">${r.name}</div><div>${r.points}</div></div>`).join('');
  }

  return { root: ui, $, show, bump, setCooldown, toast, float, renderBoard, auroraBanner, auroraWarn, auroraFrenzy, resetAurora };
}
