/* Festival HUD and share-card presentation; rendering is kept out of game rules. */
import { LG, S, TN, TX, fitTx, saveSoon } from "./00_core.js";
import { BIOMES, RAR, rar } from "./05_data.js";
import { FESTIVAL_START_MS, festivalActive, festivalDaysLeft } from "./event_rules.js";

let badge = null, offer = null, hideTimer = 0, lastBadgeText = "", lastFestTick = -1e9, lastFestPhase = "";
const esc = s => String(s || "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));

export function festivalEnsureStart() {
  if (!S.festivalStart) { S.festivalStart = FESTIVAL_START_MS; saveSoon(true); }
  return S.festivalStart;
}

export function festivalUiInit() {
  festivalEnsureStart();
  const stage = document.getElementById("stage");
  if (!stage) return;
  if (!document.getElementById("festival-ui-style")) {
    const style = document.createElement("style");
    style.id = "festival-ui-style";
    style.textContent = `#festivalHud{position:absolute;z-index:24;top:224px;left:8px;width:218px;min-height:28px;display:flex;align-items:center;padding:3px 10px;border:3px solid #f8e9b4;border-radius:13px;background:linear-gradient(120deg,rgba(24,50,102,.94),rgba(83,47,130,.94));box-shadow:0 0 14px rgba(93,231,255,.65),inset 0 0 10px rgba(255,255,255,.18);font-size:12px;line-height:1.1;white-space:normal;pointer-events:none;opacity:0;transition:opacity .25s}#festivalHud.on{opacity:1}#festivalHud .fhT{flex:1 1 0;min-width:0;white-space:nowrap;overflow:hidden}#festivalHud:before{content:'✦';color:#ffe788;margin-right:6px}#rareShare{position:absolute;z-index:85;left:10px;bottom:232px;width:252px;padding:8px;border:3px solid #f3e8ff;border-radius:16px;background:linear-gradient(145deg,rgba(15,29,67,.97),rgba(66,25,99,.97));box-shadow:0 0 22px var(--rare-glow,#e64eff),0 5px 0 rgba(2,16,30,.65);display:flex;align-items:center;gap:8px;pointer-events:auto;animation:rareIn .35s cubic-bezier(.2,1.5,.4,1)}#rareShare[hidden]{display:none!important}@keyframes rareIn{from{transform:translateY(16px) scale(.88);opacity:0}to{transform:none;opacity:1}}#rareShare .rs-art{width:86px;height:86px;flex:none;border-radius:12px;border:2px solid rgba(255,255,255,.65);background:#17224a}#rareShare .rs-copy{min-width:0;flex:1;text-align:center;font-size:10px;line-height:1.1;text-shadow:0 2px 0 #10132a}#rareShare .rs-name{display:block;margin:3px 0;font-size:13px;color:#fff;overflow-wrap:anywhere}#rareShare .rs-actions{display:flex;gap:5px;justify-content:center;margin-top:6px}#rareShare button{min-width:76px;height:56px;padding:0 7px;border:2px solid #101b39;border-radius:11px;background:linear-gradient(#ffe27a,#e8a020);color:#152343;font-size:12px;text-shadow:none;touch-action:manipulation}#rareShare button.rs-close{min-width:56px;background:linear-gradient(#c9d7ed,#7187a8)}#rareShare button:active{transform:translateY(2px) scale(.97)}#rareShare .rs-rarity{font-size:10px;color:#fff7c2}`;
    document.head.append(style);
  }
  badge = document.createElement("div"); badge.id = "festivalHud"; badge.setAttribute("aria-live", "polite");
  const hud = document.getElementById("hud"); (hud || stage).append(badge);
  hudWords();
  offer = document.createElement("div"); offer.id = "rareShare"; offer.hidden = true; offer.setAttribute("role", "status"); offer.setAttribute("aria-live", "polite"); stage.append(offer);
}

export function festivalUiUpdate(phase = "play") {
  const nowPerf = performance.now();
  if (badge && phase === lastFestPhase && nowPerf - lastFestTick < 500) return;
  lastFestTick = nowPerf; lastFestPhase = phase;
  if (!badge) festivalUiInit();
  if (!badge) return;
  festivalEnsureStart();
  // the badge waits for the end of the tutorial (step 7), so the first minutes show only the next action
  const active = phase === "play" && S.tut >= 7 && festivalActive(S.festivalStart, Date.now());
  badge.classList.toggle("on", active);
  const text = active ? TX("Festival of Lights · {d}d left", { d: festivalDaysLeft(S.festivalStart, Date.now()) }) : "";
  if (text !== lastBadgeText) {
    // one title line in every language: the title shrinks to fit instead of wrapping and orphaning the star
    const t = document.createElement("span"); t.className = "fhT"; t.textContent = text;
    badge.replaceChildren(t); lastBadgeText = text;
    t.dataset.fit = "";
  }
  const t = badge.firstChild;
  if (active && t && t.dataset && t.dataset.fit === "" && t.clientWidth > 0) {
    t.dataset.fit = "1";
    for (let fs = 12; fs > 8 && t.scrollWidth > t.clientWidth + 1;) t.style.fontSize = --fs + "px";
  }
}

// One word under the joystick and beside the bag count, in every language the game ships.
const HUD_TX = {"en":["MOVE","BAG"],"ar":["تحرك","الحقيبة"],"es":["MOVER","BOLSA"],"bn":["চলো","ব্যাগ"],"vi":["DI CHUYỂN","TÚI"],"id":["GERAK","TAS"],"hi":["चलो","थैला"],"fr":["BOUGER","SAC"],"pt":["MOVER","BOLSA"],"ur":["چلیں","تھیلا"],"tr":["YÜRÜ","ÇANTA"],"fa":["حرکت","کیف"],"fil":["GALAW","BAG"],"ml":["നീങ്ങുക","ബാഗ്"],"ru":["ИДТИ","СУМКА"],"ku":["BIMEŞE","ÇENTE"],"it":["MUOVI","BORSA"],"my":["ရွေ့","အိတ်"],"de":["LAUFEN","TASCHE"],"ko":["이동","가방"],"zh":["移动","背包"],"zh-Hant":["移動","背包"],"az":["YERİ","ÇANTA"],"ms":["GERAK","BEG"],"km":["ដើរ","កាបូប"],"uz":["YURISH","SUMKA"],"ta":["நகர்","பை"],"sw":["SOGEA","MFUKO"],"mr":["चला","पिशवी"],"th":["เดิน","กระเป๋า"],"sv":["GÅ","VÄSKA"],"am":["ሂድ","ቦርሳ"],"ja":["いどう","バッグ"],"ps":["حرکت","کڅوړه"],"si":["යන්න","බෑගය"],"nl":["LOPEN","TAS"],"ne":["हिँड","झोला"],"lo":["ຍ່າງ","ກະເປົາ"],"pl":["IDŹ","TORBA"],"uk":["ЙТИ","СУМКА"],"te":["కదులు","సంచి"],"he":["זוז","תיק"],"ro":["MERGI","GEANTĂ"],"el":["ΚΙΝΗΣΗ","ΤΣΑΝΤΑ"],"gu":["ચાલો","થેલી"],"kn":["ಚಲಿಸು","ಚೀಲ"],"pa":["ਚੱਲੋ","ਥੈਲਾ"]};
export const hudWord = i => (HUD_TX[LG] || HUD_TX.en)[i];
// Shorter gear word where the translated "Settings" cannot fit a 64 px tile at 11 px or more.
const GEAR_TX = {"id":"SETELAN","fil":"SETTING","ru":"ОПЦИИ","it":"OPZIONI","ml":"ഓപ്ഷൻ","de":"OPTIONEN","uz":"SOZLAMA","sw":"CHAGUO","ta":"அமைப்பு","nl":"OPTIES","sv":"MENY","uk":"ОПЦІЇ","pl":"OPCJE","el":"ΜΕΝΟΥ"};
function hudWords() {
  const l = document.getElementById("stkL"); if (l) l.textContent = hudWord(0);
  const g = document.querySelector("#tGear .tl"); if (g && GEAR_TX[LG]) g.textContent = GEAR_TX[LG];
  for (const t of document.querySelectorAll("#rCol .tl")) fitTx(t);
  const hb = document.getElementById("hotbar"); if (hb) hb.dataset.bag = hudWord(1);
  if (!document.getElementById("kit-hud-style")) {
    const st = document.createElement("style"); st.id = "kit-hud-style";
    st.textContent = '#stk{opacity:.8}#stkL{position:absolute;left:50%;top:calc(100% + 4px);transform:translateX(-50%);padding:2px 8px;border:2px solid var(--ink);border-radius:10px;background:rgba(8,20,38,.92);color:#fff;font-family:var(--d);font-size:11px;line-height:14px;white-space:nowrap}#hotbar:after{content:attr(data-bag) " " attr(data-count)}';
    document.head.append(st);
  }
}

function drawCard(canvas, creature, sea) {
  const ctx = canvas.getContext("2d"); if (!ctx) return;
  const w = canvas.width = 480, h = canvas.height = 300, color = creature.colour || rar(creature.rarity).colour;
  const bg = ctx.createLinearGradient(0, 0, w, h); bg.addColorStop(0, "#071a3c"); bg.addColorStop(.55, "#27336e"); bg.addColorStop(1, "#762e91");
  ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h);
  const glow = ctx.createRadialGradient(240, 133, 12, 240, 133, 155); glow.addColorStop(0, color + "ee"); glow.addColorStop(.48, color + "55"); glow.addColorStop(1, "#ffffff00"); ctx.fillStyle = glow; ctx.fillRect(60, 6, 360, 255);
  for (let i = 0; i < 30; i++) { const x = (i * 137 + 29) % w, y = (i * 83 + 17) % 235; ctx.fillStyle = i % 3 ? "#ffffff99" : "#fff0a8"; ctx.beginPath(); ctx.arc(x, y, i % 5 === 0 ? 2.6 : 1.4, 0, Math.PI * 2); ctx.fill(); }
  const g = ctx.createRadialGradient(240, 120, 4, 240, 120, 84); g.addColorStop(0, "#ffffff"); g.addColorStop(.28, color); g.addColorStop(1, color + "00"); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(240, 122, 88, 0, Math.PI * 2); ctx.fill();
  ctx.save(); ctx.translate(240, 122); ctx.fillStyle = color; ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.ellipse(0, 0, 54, 44, -.12, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = "#fff"; for (const x of [-18, 18]) { ctx.beginPath(); ctx.ellipse(x, -5, 10, 13, 0, 0, Math.PI * 2); ctx.fill(); }
  ctx.fillStyle = "#102142"; for (const x of [-16, 20]) { ctx.beginPath(); ctx.arc(x, -3, 4, 0, Math.PI * 2); ctx.fill(); }
  ctx.restore();
  ctx.textAlign = "center"; ctx.direction = document.documentElement.lang === "ar" ? "rtl" : "ltr";
  ctx.font = "bold 17px sans-serif"; ctx.fillStyle = "#ffe88c"; ctx.fillText(TX("RARE HATCH!"), 240, 221, 430);
  ctx.font = "bold 23px sans-serif"; ctx.fillStyle = "#fff"; ctx.fillText(creature.name, 240, 251, 430);
  ctx.font = "16px sans-serif"; ctx.fillStyle = "#d9edff"; ctx.fillText(`${TX("Sea {n}", { n: sea })} · ${BIOMES[sea - 1]?.name || ""} · ${rar(creature.rarity).name}`, 240, 281, 450);
}

function drawShareCard(creature, sea) {
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas;
  const w = canvas.width = 720, h = canvas.height = 1080, color = creature.colour || rar(creature.rarity).colour;
  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, "#071a3c"); bg.addColorStop(.52, "#1f326b"); bg.addColorStop(1, "#5c257d");
  ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h);
  const glow = ctx.createRadialGradient(360, 440, 24, 360, 440, 320);
  glow.addColorStop(0, color + "ee"); glow.addColorStop(.48, color + "55"); glow.addColorStop(1, "#ffffff00");
  ctx.fillStyle = glow; ctx.fillRect(0, 80, w, 740);
  for (let i = 0; i < 48; i++) {
    const x = (i * 197 + 43) % w, y = (i * 131 + 29) % 880;
    ctx.fillStyle = i % 3 ? "#ffffff99" : "#fff0a8";
    ctx.beginPath(); ctx.arc(x, y, i % 5 === 0 ? 4 : 2.2, 0, Math.PI * 2); ctx.fill();
  }
  const g = ctx.createRadialGradient(360, 440, 14, 360, 440, 190);
  g.addColorStop(0, "#ffffff"); g.addColorStop(.32, color); g.addColorStop(1, color + "00");
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(360, 440, 195, 0, Math.PI * 2); ctx.fill();
  ctx.save(); ctx.translate(360, 440); ctx.fillStyle = color; ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 10;
  ctx.beginPath(); ctx.ellipse(0, 0, 130, 106, -.12, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = "#fff"; for (const x of [-44, 44]) { ctx.beginPath(); ctx.ellipse(x, -12, 24, 31, 0, 0, Math.PI * 2); ctx.fill(); }
  ctx.fillStyle = "#102142"; for (const x of [-39, 49]) { ctx.beginPath(); ctx.arc(x, -7, 10, 0, Math.PI * 2); ctx.fill(); }
  ctx.restore();
  ctx.textAlign = "center"; ctx.direction = document.documentElement.lang === "ar" ? "rtl" : "ltr";
  ctx.font = "bold 40px sans-serif"; ctx.fillStyle = "#ffe88c"; ctx.fillText(TX("RARE HATCH!"), 360, 150, 620);
  ctx.font = "bold 54px sans-serif"; ctx.fillStyle = "#fff"; ctx.fillText(creature.name, 360, 740, 640);
  ctx.font = "bold 32px sans-serif"; ctx.fillStyle = "#d9edff";
  ctx.fillText(`${TX("Sea {n}", { n: sea })} · ${BIOMES[sea - 1]?.name || ""} · ${rar(creature.rarity).name}`, 360, 810, 640);
  return canvas;
}

export function hideRareShare() { if (!offer) return; offer.hidden = true; clearTimeout(hideTimer); }
export function shareRareCatch(creature, sea = creature?.biome || 1) {
  if (!creature) return;
  if (!offer) festivalUiInit(); if (!offer) return;
  clearTimeout(hideTimer);
  offer.style.setProperty("--rare-glow", rar(creature.rarity).glow);
  const canvas = document.createElement("canvas"); drawCard(canvas, creature, Math.max(1, Math.min(BIOMES.length, sea | 0)));
  offer.innerHTML = `<canvas class="rs-art" width="480" height="300" aria-label="${esc(TX("RARE HATCH!"))}"></canvas><div class="rs-copy"><span class="rs-rarity">${esc(rar(creature.rarity).name.toUpperCase())}</span><b class="rs-name">${esc(creature.name)}</b><div>${esc(TX("Sea {n}", { n: sea }))}</div><div class="rs-actions"><button class="rs-share" type="button">${esc(TX("Share"))}</button><button class="rs-close" type="button" >${esc(TX("Close"))}</button></div></div>`;
  const thumb = offer.querySelector(".rs-art"), tctx = thumb.getContext("2d"); tctx && tctx.drawImage(canvas, 0, 0, thumb.width, thumb.height);
  offer.hidden = false;
  offer.querySelector(".rs-close").addEventListener("click", hideRareShare, { once: true });
  offer.querySelector(".rs-share").addEventListener("click", async e => {
    const btn = e.currentTarget; btn.disabled = true;
    try {
      if (!window.lib?.share) throw new Error("Share unavailable");
      const shareSea = Math.max(1, Math.min(BIOMES.length, sea | 0));
      const shareImg = drawShareCard(creature, shareSea);
      await window.lib.share({
        image: shareImg,
        title: TX("Fish an Egg! — {name}", { name: creature.name }).slice(0, 48),
        text: TX("I hatched {name} in {sea}!", { name: creature.name, sea: BIOMES[shareSea - 1]?.name || "Crystal Reef" }).slice(0, 140),
      });
      hideRareShare();
    } catch { btn.textContent = TX("Share unavailable"); setTimeout(() => { if (btn.isConnected) btn.disabled = false; }, 900); }
  });
  hideTimer = setTimeout(hideRareShare, 12_000);
}
