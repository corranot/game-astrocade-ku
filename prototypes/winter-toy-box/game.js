import { clamp, lerp, smoothstep, ballRadius, growSnowball, bankSnowball, movePlayer, terrainHeight, rankRace, canRivalRam, coinDropAmount, upgradeCost, magnetPullRadius, growthMultiplier, coinMultiplier, avalancheActiveAt, shapeJoystickInput, dampJoystickAxis, dampAngle, cameraRelativeInput, keyboardMoveInput, cameraSwipeDelta, chooseCompetitiveTarget, rivalBankThreshold, nextUpgradeOffer, isNewBankBest } from './src/winter-logic.mjs';

/* Winter Toy-Box: Snowball Arena — a mobile-first 3D diorama. Roll through four raised
   winter zones to grow a snowball, then sweep back through the golden home pad
   to trade its size for coins. Move with the lower-left joystick or WASD/arrow keys; swipe the
   rest of the screen to orbit the camera.
   Edit mode lets creators select and drag the major landmarks; every move is
   stored in gameConfig.layout. */

let teardownCurrent = null;
let sessionNumber = 0;
const THREE_CDN = 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.min.js';
const SNOW_SKINS = [
  { id: 'classic', name: 'Classic Snow', icon: '❄', cost: 0, color: 0xf6fdff, glow: 0x8fdff3, metal: 0.06, rough: 0.18 },
  { id: 'candy', name: 'Candy-Cane Swirl', icon: '🍭', cost: 140, color: 0xfff7ec, glow: 0xff6474, metal: 0.12, rough: 0.22 },
  { id: 'cyber', name: 'Neon Cyber-Ice', icon: '⚡', cost: 320, color: 0x51dfff, glow: 0x1aa9ff, metal: 0.36, rough: 0.14 },
  { id: 'magma', name: 'Magma Core', icon: '🔥', cost: 520, color: 0xff7a38, glow: 0xf33214, metal: 0.25, rough: 0.2 },
  { id: 'royal', name: 'Royal Gold', icon: '👑', cost: 900, color: 0xffd85e, glow: 0xff9d1e, metal: 0.78, rough: 0.15 },
  { id: 'aurora', name: 'Mythic Rainbow Aurora', icon: '🌈', cost: 1800, color: 0x9b87ff, glow: 0x55ecff, metal: 0.35, rough: 0.12 },
];
const TOY_PETS = [
  { id: 'penguin', name: 'Mini Penguin', icon: '🐧', cost: 220, coat: 0x263b58, belly: 0xf7fdff, accent: 0xffa544 },
  { id: 'fox', name: 'Arctic Fox', icon: '🦊', cost: 520, coat: 0xffa557, belly: 0xfff6e8, accent: 0x9c5231 },
  { id: 'yeti', name: 'Baby Yeti', icon: '☃', cost: 920, coat: 0x92e9f2, belly: 0xf3ffff, accent: 0x62bce8 },
];
const WINTER_COPY = {
  en: {
    trail: 'FOLLOW THE SNOW TRAIL • GROW TO 5M', bank: 'HEAD HOME • BANK YOUR SNOW',
    regrow: 'TWO MORE PILES • BOP BOP!', bowl: 'BOWL BOP OFF THE ISLAND!',
    share: 'SHARE', launchTitle: 'SUMO LAUNCH!', bankTitle: 'NEW BEST BANK!',
    launchBody: 'RIVAL {name} IS AIRBORNE', bankBody: 'BANKED {amount} GOLD',
    shareTitle: 'Winter Toy-Box: Snowball Arena', shareFailed: 'SHARE IS UNAVAILABLE RIGHT NOW',
    size: 'SNOWBALL {size}M', gold: 'BANK {amount} GOLD',
  },
  id: {
    trail: 'IKUTI JEJAK SALJU • TUMBUH KE 5M', bank: 'PULANG • SETORKAN SALJUMU',
    regrow: 'AMBIL DUA TUMPUK LAGI • TABRAK BOP!', bowl: 'LONTARKAN BOP DARI PULAU!',
    share: 'BAGIKAN', launchTitle: 'LONTARAN SUMO!', bankTitle: 'REKOR SETORAN BARU!',
    launchBody: 'RIVAL {name} TERBANG', bankBody: 'MENYETOR {amount} KOIN',
    shareTitle: 'Winter Toy-Box: Arena Bola Salju', shareFailed: 'FITUR BAGIKAN SEDANG TIDAK TERSEDIA',
    size: 'BOLA SALJU {size}M', gold: 'SETORAN {amount} KOIN',
  },
  ar: {
    trail: 'اتبع أثر الثلج • كبّرها إلى ٥ م', bank: 'عُد إلى المنزل • أودِع الثلج',
    regrow: 'اجمع كومتين أخريين • اقذف بوب!', bowl: 'اقذف بوب خارج الجزيرة!',
    share: 'مشاركة', launchTitle: 'إطلاق سومو!', bankTitle: 'أفضل إيداع جديد!',
    launchBody: 'المنافس {name} يحلّق!', bankBody: 'أودعت {amount} ذهبًا',
    shareTitle: 'Winter Toy-Box: Snowball Arena', shareFailed: 'المشاركة غير متاحة الآن',
    size: 'كرة الثلج {size} م', gold: 'الإيداع {amount} ذهبًا',
  },
};

function resolveWinterLocale(config = {}) {
  const candidates = [config.language, config.locale, window.navigator?.language, document.documentElement.lang, 'en'];
  const raw = String(candidates.find(value => value && value !== 'auto') || 'en').toLowerCase();
  return raw.startsWith('id') ? 'id' : raw.startsWith('ar') ? 'ar' : 'en';
}
function winterText(locale, key, values = {}) {
  const template = WINTER_COPY[locale]?.[key] || WINTER_COPY.en[key] || key;
  return template.replace(/\{(\w+)\}/g, (_, name) => String(values[name] ?? ''));
}

function loadThree() {
  if (window.THREE?.WebGLRenderer) return Promise.resolve(window.THREE);
  return new Promise((resolve, reject) => {
    const existing = document.querySelector('script[data-winter-three]');
    if (existing) {
      existing.addEventListener('load', () => window.THREE ? resolve(window.THREE) : reject(new Error('Three.js did not load')),{once:true});
      existing.addEventListener('error', () => reject(new Error('Three.js could not be loaded')), { once: true });
      return;
    }
    const script = document.createElement('script');
    script.dataset.winterThree = 'true';
    script.src = THREE_CDN;
    script.onload = () => window.THREE ? resolve(window.THREE) : reject(new Error('Three.js did not load'));
    script.onerror = () => reject(new Error('Three.js could not be loaded'));
    document.head.appendChild(script);
  });
}

function cssText() {
  return `
    *{box-sizing:border-box;-webkit-tap-highlight-color:transparent;user-select:none}
    html,body{margin:0;width:100%;height:100%;overflow:hidden;background:#9fe7fa;font-family:ui-rounded,system-ui,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif}
    #winter-root{position:fixed;inset:0;overflow:hidden;background:linear-gradient(180deg,#b3f0ff 0%,#e6fbff 74%,#9ed8f3 100%);color:#fff;touch-action:none}
    #winter-root canvas{position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:none;outline:none}
    .winter-ui{position:absolute;inset:0;pointer-events:none}
    .topbar{position:absolute;top:max(22px,env(safe-area-inset-top));left:22px;right:22px;display:flex;align-items:flex-start;justify-content:space-between;gap:14px}
    .brand{padding:11px 15px 10px;border:1px solid rgba(255,255,255,.72);border-radius:18px;background:rgba(17,63,105,.37);box-shadow:0 7px 22px rgba(24,91,143,.14);backdrop-filter:blur(12px);text-shadow:0 2px 6px rgba(22,62,103,.25)}
    .brand strong{display:block;font-size:17px;letter-spacing:.075em;font-weight:900;line-height:1.1}
    .brand small{display:block;margin-top:5px;font-size:11px;letter-spacing:.09em;font-weight:700;opacity:.88}
    .hud{display:flex;gap:9px;align-items:stretch}
    .hud-card{min-width:105px;padding:10px 13px;border-radius:17px;border:1px solid rgba(255,255,255,.77);background:rgba(22,76,121,.43);backdrop-filter:blur(12px);box-shadow:0 7px 22px rgba(24,91,143,.15);text-shadow:0 2px 5px rgba(22,62,103,.24)}
    .hud-card .label{display:block;font-weight:800;font-size:10px;letter-spacing:.13em;text-transform:uppercase;opacity:.86;margin-bottom:3px}
    .hud-card strong{font-size:20px;line-height:1;font-weight:900;white-space:nowrap}
    #coin-total.bump{animation:bump .36s ease-out}
    @keyframes bump{40%{transform:scale(1.25);color:#fff2a3}}
    .grow-track{height:5px;background:rgba(255,255,255,.28);border-radius:8px;margin-top:8px;overflow:hidden}
    #grow-fill{height:100%;width:0%;border-radius:8px;background:linear-gradient(90deg,#c9ffff,#ffd75e);box-shadow:0 0 8px #afffff;transition:width .22s ease}
    .toast{position:absolute;top:15%;left:50%;transform:translate(-50%,-5px) scale(.96);padding:12px 18px;border-radius:18px;background:rgba(10,49,84,.72);border:1px solid rgba(255,255,255,.55);box-shadow:0 9px 28px rgba(21,79,120,.22);font-weight:900;letter-spacing:.07em;font-size:16px;opacity:0;transition:opacity .24s,transform .24s;white-space:nowrap;text-shadow:0 2px 6px rgba(0,0,0,.16)}
    .toast.show{opacity:1;transform:translate(-50%,0) scale(1)}
    .race-card{position:absolute;right:18px;top:110px;width:206px;padding:10px 12px;border-radius:17px;border:1px solid rgba(255,255,255,.76);background:rgba(17,63,105,.47);backdrop-filter:blur(12px);box-shadow:0 7px 22px rgba(24,91,143,.15);text-shadow:0 2px 5px rgba(22,62,103,.24)}
    .race-head{display:flex;justify-content:space-between;align-items:center;font-size:10px;letter-spacing:.12em;font-weight:900;opacity:.92}
    #race-rank{font-size:14px;color:#fff5aa;letter-spacing:.03em}
    #race-target{margin:5px 0 7px;font-size:11px;font-weight:900;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;color:#d8fbff}
    #race-rows{display:grid;gap:3px}
    .race-row{display:grid;grid-template-columns:19px 1fr auto;gap:5px;align-items:center;font-size:10px;line-height:1.2;font-weight:800;opacity:.86}
    .race-row .race-medal{color:#ffe47a}
    .race-row .race-score{font-variant-numeric:tabular-nums}
    .race-row.you{color:#aafff1;opacity:1}
    .collection-shortcuts{position:absolute;left:18px;top:112px;display:flex;flex-direction:column;gap:10px;pointer-events:auto}
    .collection-shortcut{width:96px;height:96px;border:1px solid rgba(255,255,255,.83);border-radius:24px;color:#fff;background:rgba(19,74,124,.5);box-shadow:0 7px 20px rgba(22,79,130,.18),inset 0 0 15px rgba(255,255,255,.12);backdrop-filter:blur(9px);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;font-weight:900;letter-spacing:.1em;font-size:10px;touch-action:manipulation}
    .collection-shortcut span{font-size:28px;line-height:1}
    .collection-modal{position:absolute;inset:0;z-index:9;display:none;align-items:center;justify-content:center;padding:18px;background:rgba(5,35,72,.44);backdrop-filter:blur(4px);pointer-events:none}
    .collection-modal.visible{display:flex;pointer-events:auto}
    .collection-card{width:min(600px,94vw);max-height:min(82vh,900px);overflow:auto;border-radius:26px;padding:18px;color:#fff;background:linear-gradient(145deg,rgba(32,108,161,.96),rgba(21,58,109,.97));border:1px solid rgba(255,255,255,.65);box-shadow:0 20px 60px rgba(7,36,73,.38)}
    .collection-head{display:flex;align-items:center;justify-content:space-between;margin-bottom:12px}
    .collection-head strong{font-size:17px;letter-spacing:.08em}
    .collection-close{width:54px;height:54px;border-radius:17px;border:1px solid rgba(255,255,255,.5);color:white;background:rgba(255,255,255,.12);font-size:24px;touch-action:manipulation}
    .collection-balance{font-size:12px;font-weight:800;opacity:.86;margin:-3px 0 11px}
    .collection-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:9px}
    .collection-choice{min-height:100px;border:1px solid rgba(255,255,255,.46);border-radius:18px;padding:10px;display:grid;grid-template-columns:42px 1fr;align-items:center;gap:8px;text-align:left;color:white;background:rgba(255,255,255,.12);touch-action:manipulation}
    .collection-choice.selected{border-color:#fff2a1;background:rgba(255,218,99,.23);box-shadow:inset 0 0 0 1px rgba(255,240,168,.24)}
    .collection-choice.locked{background:rgba(12,40,77,.3)}
    .collection-icon{font-size:28px;text-align:center}
    .collection-name{display:block;font-size:12px;line-height:1.15;font-weight:900}
    .collection-cost{display:block;margin-top:5px;font-size:10px;letter-spacing:.05em;color:#ffe79a;font-weight:900}
    .collection-note{margin:12px 2px 2px;font-size:11px;line-height:1.35;opacity:.76}
    .event-banner{position:absolute;top:104px;left:50%;transform:translate(-50%,-8px) scale(.92);min-width:270px;text-align:center;padding:11px 18px;border-radius:19px;border:1px solid rgba(255,243,162,.92);background:linear-gradient(105deg,rgba(255,154,39,.86),rgba(255,216,72,.86));box-shadow:0 0 24px rgba(255,192,62,.45);color:#fffdf1;text-shadow:0 2px 7px rgba(130,67,21,.42);opacity:0;transition:opacity .25s,transform .25s}
    .event-banner.active{opacity:1;transform:translate(-50%,0) scale(1)}
    .event-banner strong{display:block;font-size:15px;letter-spacing:.13em;font-weight:1000}
    .event-banner small{display:block;margin-top:3px;font-size:10px;font-weight:900;letter-spacing:.11em}
    .controls{position:absolute;left:0;right:0;bottom:max(24px,env(safe-area-inset-bottom));height:176px;display:flex;align-items:center;justify-content:flex-start;padding:0 30px 0 38px;pointer-events:none}
    .right-actions{position:absolute;right:22px;bottom:max(24px,env(safe-area-inset-bottom));display:flex;flex-direction:column;gap:13px;pointer-events:none}
    .ability-button{width:112px;height:112px;border:1px solid rgba(255,255,255,.85);border-radius:29px;position:relative;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px;overflow:hidden;color:white;background:linear-gradient(145deg,rgba(54,177,234,.86),rgba(31,84,146,.85));box-shadow:0 8px 22px rgba(15,70,126,.26),inset 0 1px 12px rgba(255,255,255,.25);backdrop-filter:blur(10px);pointer-events:auto;touch-action:manipulation;cursor:pointer}
    .ability-button.frost{background:linear-gradient(145deg,rgba(110,244,255,.86),rgba(71,112,203,.88))}
    .ability-button:after{content:"";position:absolute;inset:0;border-radius:inherit;background:conic-gradient(from -90deg,rgba(239,255,255,.92) 0deg var(--cooldown-angle,360deg),rgba(255,255,255,.12) var(--cooldown-angle,360deg) 360deg);-webkit-mask:radial-gradient(farthest-side,transparent calc(100% - 6px),#000 calc(100% - 4px));mask:radial-gradient(farthest-side,transparent calc(100% - 6px),#000 calc(100% - 4px));pointer-events:none}
    .ability-button:disabled{filter:saturate(.6);opacity:.72}
    .ability-icon{font-size:29px;line-height:1;text-shadow:0 2px 7px rgba(6,52,95,.3)}
    .ability-name{font-size:9px;font-weight:1000;letter-spacing:.075em;text-shadow:0 2px 5px rgba(6,52,95,.38)}
    .ability-count{position:absolute;top:8px;right:9px;min-width:21px;height:21px;padding:0 4px;border-radius:11px;display:grid;place-items:center;background:rgba(13,51,91,.5);font-size:10px;font-weight:900;font-variant-numeric:tabular-nums}
    .controls #joystick{margin-top:0}
    .controls{position:absolute;left:0;right:0;bottom:max(24px,env(safe-area-inset-bottom));height:176px;display:flex;align-items:center;justify-content:space-between;padding:0 30px 0 38px;pointer-events:none}
    #joystick{width:176px;height:176px;border-radius:50%;position:relative;pointer-events:auto;touch-action:none;background:radial-gradient(circle at 38% 33%,rgba(255,255,255,.35),rgba(135,222,255,.18) 58%,rgba(20,75,126,.24));border:2px solid rgba(255,255,255,.72);box-shadow:inset 0 0 23px rgba(255,255,255,.17),0 7px 24px rgba(15,75,126,.18);backdrop-filter:blur(4px)}
    #joystick:before{content:"";position:absolute;inset:17px;border-radius:50%;border:1px dashed rgba(255,255,255,.43)}
    #joy-knob{position:absolute;left:50%;top:50%;width:72px;height:72px;margin:-36px 0 0 -36px;border-radius:50%;background:linear-gradient(145deg,#fff,#a9edff);border:2px solid rgba(255,255,255,.95);box-shadow:0 7px 17px rgba(20,86,137,.28),inset 0 -4px 8px rgba(56,174,220,.2);will-change:transform;transition:transform .035s linear}
    .touch-badge{width:74px;height:74px;border-radius:25px;display:flex;align-items:center;justify-content:center;flex-direction:column;background:rgba(16,64,107,.37);border:1px solid rgba(255,255,255,.65);box-shadow:0 8px 20px rgba(17,70,118,.15);font-size:26px;line-height:1;backdrop-filter:blur(9px);opacity:.84}
    .touch-badge small{font-size:9px;letter-spacing:.1em;font-weight:900;margin-top:5px}
    .edit-banner{position:absolute;left:50%;bottom:194px;transform:translateX(-50%);padding:10px 16px;border-radius:15px;border:1px solid rgba(255,255,255,.75);background:rgba(26,57,103,.68);font-size:12px;letter-spacing:.08em;font-weight:900;white-space:nowrap;text-shadow:0 2px 7px #244b76}
    #edit-reset{position:absolute;right:27px;bottom:max(34px,env(safe-area-inset-bottom));pointer-events:auto;border:1px solid rgba(255,255,255,.72);border-radius:18px;padding:16px 19px;color:white;background:rgba(27,66,111,.6);font-weight:900;font-size:12px;letter-spacing:.08em;box-shadow:0 8px 20px rgba(21,66,111,.16);touch-action:manipulation}
    #loading{position:absolute;inset:0;display:grid;place-items:center;color:#245b85;font-size:18px;font-weight:900;letter-spacing:.08em}
    #loading.loading-screen{overflow:hidden;isolation:isolate;padding:28px 24px;color:#eefbff;font:600 14px/1.4 ui-rounded,system-ui,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;letter-spacing:normal;background:radial-gradient(ellipse at 50% 40%,rgba(38,115,160,.34),transparent 47%),linear-gradient(180deg,#07192d 0%,#0d2d4b 49%,#081b30 100%)}
    #loading:before{content:"";position:absolute;inset:0;z-index:-2;opacity:.72;background-image:radial-gradient(1.5px 1.5px at 11% 13%,#efffff 65%,transparent 100%),radial-gradient(1px 1px at 82% 18%,#fff5d7 65%,transparent 100%),radial-gradient(1.4px 1.4px at 68% 38%,#c5faff 65%,transparent 100%),radial-gradient(1px 1px at 23% 56%,#efffff 65%,transparent 100%),radial-gradient(1.2px 1.2px at 91% 69%,#d4f8ff 65%,transparent 100%),radial-gradient(1px 1px at 35% 85%,#fff1cf 65%,transparent 100%),radial-gradient(1px 1px at 74% 92%,#f2ffff 65%,transparent 100%);background-size:100% 100%;animation:loaderTwinkle 4.5s ease-in-out infinite alternate;pointer-events:none}
    #loading:after{content:"";position:absolute;z-index:-1;left:-20%;top:14%;width:140%;height:28%;background:linear-gradient(110deg,transparent 8%,rgba(72,236,206,.08) 31%,rgba(75,175,255,.2) 49%,rgba(202,126,255,.12) 63%,transparent 87%);filter:blur(32px);transform:rotate(-11deg);animation:loaderAurora 9s ease-in-out infinite alternate;pointer-events:none}
    .loading-stage{position:relative;z-index:1;width:min(100%,540px);display:flex;flex-direction:column;align-items:center;text-align:center;gap:16px}
    .loading-kicker{display:flex;align-items:center;gap:9px;color:#a8dce9;font-size:10px;line-height:1;letter-spacing:.24em;font-weight:900;text-transform:uppercase}
    .loading-kicker:before,.loading-kicker:after{content:"";width:27px;height:1px;background:linear-gradient(90deg,transparent,rgba(170,233,246,.68))}.loading-kicker:after{transform:rotate(180deg)}
    .loading-globe-wrap{position:relative;width:min(64vw,390px);aspect-ratio:1;margin:3px 0 1px;display:grid;place-items:center;animation:loaderGlobeFloat 5s ease-in-out infinite}
    .loading-orbit{position:absolute;inset:17% -6%;border:1px solid rgba(151,244,248,.22);border-radius:50%;transform:rotate(-20deg) scaleY(.78);box-shadow:0 0 16px rgba(104,226,238,.08);animation:loaderOrbit 18s linear infinite}
    .loading-orbit-dot{position:absolute;top:18%;right:11%;width:9px;height:9px;border-radius:50%;background:#ffe39a;box-shadow:0 0 14px 4px rgba(255,215,126,.62)}
    .loading-globe{position:relative;width:86%;height:86%;overflow:hidden;border-radius:50%;border:5px solid rgba(231,252,255,.88);background:#8ddde9;box-shadow:0 0 0 1px rgba(135,235,255,.22),0 0 38px rgba(74,220,242,.24),0 25px 60px rgba(0,5,20,.42),inset 0 0 28px rgba(7,39,66,.28)}
    .loading-globe:before{content:"";position:absolute;z-index:5;inset:1%;border-radius:50%;background:linear-gradient(128deg,rgba(255,255,255,.42),transparent 24% 64%,rgba(255,255,255,.08) 76%,transparent 86%);pointer-events:none}
    .loading-globe:after{content:"";position:absolute;z-index:6;inset:0;border-radius:50%;border:1px solid rgba(255,255,255,.54);box-shadow:inset 0 0 25px rgba(11,56,80,.22);pointer-events:none}
    .loading-globe-sky{position:absolute;inset:0;background:radial-gradient(ellipse at 71% 22%,rgba(255,231,167,.92) 0 3%,transparent 3.5%),linear-gradient(180deg,#70c4e3 0%,#80d9e5 50%,#c8f7f2 100%)}
    .loading-globe-sky:before{content:"";position:absolute;left:-12%;top:15%;width:125%;height:27%;background:linear-gradient(110deg,transparent 4%,rgba(130,255,216,.42) 30%,rgba(83,202,237,.48) 56%,rgba(178,151,255,.28) 75%,transparent 94%);filter:blur(12px);transform:rotate(-14deg);animation:loaderAurora 7s ease-in-out infinite alternate}
    .loading-peak{position:absolute;left:-8%;width:116%;clip-path:polygon(0 92%,16% 43%,28% 66%,48% 15%,63% 59%,78% 29%,100% 86%,100% 100%,0 100%)}
    .loading-peak.back{bottom:18%;height:44%;background:linear-gradient(160deg,#e8ffff 1%,#a9e8ef 39%,#4a9bb7 100%)}
    .loading-peak.front{left:-14%;bottom:14%;height:34%;opacity:.92;transform:scaleX(-1);background:linear-gradient(160deg,#d4fbf6 3%,#72c6d1 48%,#277394 100%)}
    .loading-island{position:absolute;left:13%;bottom:12%;width:74%;height:21%;border-radius:50%;background:linear-gradient(180deg,#f3ffff 0 15%,#86dce1 17% 35%,#337d9d 37% 63%,#174d72 65% 100%);box-shadow:0 15px 18px rgba(5,54,78,.24),inset 0 -8px 12px rgba(7,47,74,.28)}
    .loading-island:before{content:"";position:absolute;left:12%;right:13%;top:-9%;height:28%;border-radius:50%;background:linear-gradient(180deg,#fff,#d1f8f5);box-shadow:0 4px 8px rgba(31,116,135,.18)}
    .loading-tree{position:absolute;z-index:2;left:24%;bottom:27%;width:35px;height:68px;clip-path:polygon(50% 0,95% 36%,75% 36%,100% 65%,71% 64%,91% 91%,9% 91%,29% 64%,0 65%,25% 36%,5% 36%);background:linear-gradient(90deg,#157c78,#c2f9e7 48%,#146875);filter:drop-shadow(0 5px 4px rgba(9,64,78,.2))}
    .loading-cabin{position:absolute;z-index:2;right:23%;bottom:28%;width:43px;height:31px;border-radius:4px;background:linear-gradient(90deg,#a95448,#f3bd80);box-shadow:0 5px 8px rgba(11,57,70,.19)}
    .loading-cabin:before{content:"";position:absolute;left:-6px;top:-18px;width:55px;height:25px;clip-path:polygon(50% 0,100% 82%,94% 100%,6% 100%,0 82%);background:linear-gradient(120deg,#f8ffff,#b9e6ed 65%,#6aafc5)}
    .loading-cabin:after{content:"";position:absolute;right:8px;bottom:0;width:9px;height:16px;border-radius:5px 5px 0 0;background:#ffe3a0;box-shadow:0 0 9px 2px rgba(255,226,152,.55)}
    .loading-snowball{position:absolute;z-index:3;left:42%;bottom:24%;width:67px;height:67px;border-radius:50%;background:radial-gradient(circle at 32% 25%,#fff 0 12%,#e6fbff 40%,#a8e7f2 74%,#5ab3d1 100%);box-shadow:0 12px 19px rgba(14,66,94,.3),inset -8px -9px 15px rgba(60,160,191,.19),0 0 20px rgba(216,255,255,.42);animation:loaderBallBob 2.4s ease-in-out infinite}
    .loading-flake{position:absolute;z-index:4;color:#f2ffff;font-size:20px;text-shadow:0 0 10px #fff;animation:loaderSnowfall 4s ease-in-out infinite}
    .loading-flake.one{left:24%;top:31%;animation-delay:-1.3s}.loading-flake.two{left:72%;top:45%;font-size:14px;animation-delay:-2.1s}.loading-flake.three{left:39%;top:20%;font-size:12px;animation-delay:-.4s}.loading-flake.four{left:81%;top:60%;font-size:18px;animation-delay:-2.8s}
    .loading-title{display:flex;flex-direction:column;align-items:center;gap:2px;margin:0;text-transform:uppercase;text-shadow:0 3px 24px rgba(79,201,235,.18)}
    .loading-title strong{font-size:clamp(34px,6vw,48px);line-height:.96;font-weight:1000;letter-spacing:.16em;padding-left:.16em;background:linear-gradient(180deg,#fff 0%,#caeff9 54%,#86cadf 100%);-webkit-background-clip:text;background-clip:text;color:transparent}
    .loading-title span{color:#b4ddea;font-size:clamp(13px,2.5vw,17px);line-height:1.3;letter-spacing:.36em;font-weight:900;padding-left:.36em}
    .loading-title i{font-style:normal;color:#ffe6a0}
    .loading-status-card{position:relative;width:min(100%,430px);min-height:73px;display:grid;grid-template-columns:44px 1fr;align-items:center;gap:13px;padding:13px 16px 18px;text-align:left;border:1px solid rgba(190,239,250,.2);border-radius:18px;background:linear-gradient(125deg,rgba(31,75,102,.56),rgba(12,40,67,.7));box-shadow:0 14px 34px rgba(0,7,20,.22),inset 0 1px rgba(255,255,255,.09);backdrop-filter:blur(12px)}
    .loading-status-mark{width:40px;height:40px;display:grid;place-items:center;border:1px solid rgba(196,247,249,.28);border-radius:14px;color:#e9ffff;background:linear-gradient(145deg,rgba(125,226,238,.2),rgba(68,130,173,.17));font-size:22px;animation:loaderMarkSpin 7s linear infinite}
    .loading-status-copy{display:flex;flex-direction:column;gap:4px;min-width:0}
    .loading-status-copy strong{color:#effbff;font-size:10px;letter-spacing:.16em;font-weight:900}
    .loading-status-copy span{color:#9fcbdc;font-size:11px;letter-spacing:.03em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
    .loading-meter{position:absolute;left:17px;right:17px;bottom:8px;height:3px;overflow:hidden;border-radius:4px;background:rgba(179,225,239,.15)}
    .loading-meter i{display:block;width:34%;height:100%;border-radius:inherit;background:linear-gradient(90deg,#68e9e4,#b2fff2,#ffe39a);box-shadow:0 0 10px rgba(111,238,233,.6);animation:loaderMeter 1.9s cubic-bezier(.55,.06,.45,.94) infinite}
    @keyframes loaderAurora{0%{translate:-2% 0;opacity:.55}100%{translate:3% -4%;opacity:1}}
    @keyframes loaderTwinkle{0%{opacity:.42}100%{opacity:.9}}
    @keyframes loaderGlobeFloat{0%,100%{transform:translateY(0)}50%{transform:translateY(-9px)}}
    @keyframes loaderOrbit{from{rotate:0deg}to{rotate:360deg}}
    @keyframes loaderBallBob{0%,100%{transform:translateY(0) rotate(-4deg)}50%{transform:translateY(-5px) rotate(4deg)}}
    @keyframes loaderSnowfall{0%,100%{transform:translate3d(0,-4px,0) rotate(0);opacity:.45}50%{transform:translate3d(8px,11px,0) rotate(90deg);opacity:1}}
    @keyframes loaderMarkSpin{to{rotate:360deg}}
    @keyframes loaderMeter{0%{transform:translateX(-145%)}100%{transform:translateX(330%)}}
    @media(max-width:520px){.loading-stage{gap:12px}.loading-globe-wrap{width:min(71vw,320px)}.loading-status-card{width:min(100%,350px)}.loading-kicker{font-size:9px}}
    @media(max-height:800px){#loading.loading-screen{padding-block:14px}.loading-stage{gap:9px}.loading-globe-wrap{width:min(44vh,300px)}.loading-status-card{min-height:65px}}
    @media(prefers-reduced-motion:reduce){#loading:before,#loading:after,.loading-globe-wrap,.loading-orbit,.loading-snowball,.loading-flake,.loading-status-mark,.loading-meter i{animation-duration:.01ms!important;animation-iteration-count:1!important}}
    .error-card{position:absolute;left:8%;right:8%;top:40%;padding:22px;border-radius:18px;color:#194e78;background:rgba(255,255,255,.83);font-weight:800;text-align:center}
    @media(max-width:410px){.brand{padding:9px 10px}.brand strong{font-size:14px}.brand small{font-size:9px}.hud-card{min-width:88px;padding:9px 10px}.hud-card strong{font-size:18px}.topbar{left:14px;right:14px}.controls{padding-left:23px;padding-right:24px}.race-card{right:13px;top:105px;width:188px;padding:8px 10px}.ability-button{width:102px;height:102px;border-radius:26px}.right-actions{right:16px;gap:10px;bottom:max(20px,env(safe-area-inset-bottom))}}

    /* Frostline HUD: high-contrast glass, warm gold, clear action hierarchy. */
    .winter-ui{--ice:#c8f8ff;--ink:#f5fbff;--muted:#9ebdd4;--navy:#082842;--gold:#ffd976}
    .topbar{top:max(20px,env(safe-area-inset-top));left:20px;right:20px;align-items:center;gap:12px}
    .brand{display:flex;align-items:center;gap:11px;padding:9px 15px 9px 10px;min-height:58px;border-radius:20px;border:1px solid rgba(217,250,255,.34);background:linear-gradient(135deg,rgba(7,40,67,.9),rgba(28,84,119,.78));box-shadow:0 10px 28px rgba(5,31,57,.22),inset 0 1px rgba(255,255,255,.16);backdrop-filter:blur(18px) saturate(1.3);text-shadow:none}
    .brand-mark{width:39px;height:39px;display:grid;place-items:center;border-radius:14px;color:#0b3b5b;font-size:22px;background:linear-gradient(145deg,#f7ffff,#a3edfa);box-shadow:0 4px 14px rgba(103,220,244,.34),inset 0 1px #fff}
    .brand-copy{display:flex;flex-direction:column;gap:4px}
    .brand strong{font-size:14px;line-height:1;letter-spacing:.11em;font-weight:1000;white-space:nowrap}
    .brand small{margin:0;color:#bfeefa;font-size:10px;line-height:1;letter-spacing:.14em;font-weight:800;text-transform:uppercase;opacity:.9}
    .hud{gap:8px;align-items:stretch}
    .hud-card{min-width:104px;padding:9px 12px;border-radius:18px;border:1px solid rgba(211,247,255,.35);background:linear-gradient(150deg,rgba(8,42,70,.88),rgba(21,75,111,.78));box-shadow:0 9px 24px rgba(5,31,57,.2),inset 0 1px rgba(255,255,255,.15);backdrop-filter:blur(16px) saturate(1.25);text-shadow:none}
    .snow-card{width:148px}.coin-card{width:112px}
    .stat-cap{display:flex;align-items:center;justify-content:space-between;margin-bottom:3px}
    .hud-card .label{margin:0;color:#b8d6e6;font-size:10px;letter-spacing:.16em;font-weight:900}
    .stat-glyph{color:#c7f8ff;font-size:13px;line-height:1;text-shadow:0 0 10px rgba(99,224,255,.7)}
    .gold-glyph{color:#ffe49c;text-shadow:0 0 10px rgba(255,204,93,.6)}
    .hud-card strong{font-size:23px;line-height:1.05;font-weight:950;font-variant-numeric:tabular-nums;letter-spacing:-.025em}
    .stat-unit{margin-left:4px;color:#add5e6;font-size:11px;font-weight:800}
    .grow-track{height:4px;margin-top:7px;background:rgba(225,248,255,.18);box-shadow:inset 0 1px 2px rgba(0,0,0,.18)}
    #grow-fill{background:linear-gradient(90deg,#78e8f7,#f9dc8d);box-shadow:0 0 10px rgba(112,232,250,.65)}
    .collection-shortcuts{top:119px;left:20px;gap:9px}
    .collection-shortcut{width:96px;height:96px;border-radius:23px;border:1px solid rgba(222,248,255,.4);background:linear-gradient(150deg,rgba(10,52,83,.83),rgba(17,92,128,.69));box-shadow:0 10px 24px rgba(5,31,57,.2),inset 0 1px rgba(255,255,255,.16);backdrop-filter:blur(15px);gap:2px;letter-spacing:.12em;font-size:10px;transition:transform .15s,border-color .15s,background .15s}
    .collection-shortcut:hover,.collection-shortcut:focus-visible{transform:translateY(-2px);border-color:rgba(220,250,255,.82);background:linear-gradient(150deg,rgba(16,73,108,.92),rgba(27,115,149,.8))}
    .collection-shortcut:active{transform:scale(.96)}
    .collection-shortcut .shortcut-icon{font-size:25px;line-height:1.1}
    .collection-shortcut strong{font-size:11px;line-height:1.1;letter-spacing:.15em}
    .collection-shortcut small{color:#b9e5ef;font-size:9px;line-height:1;letter-spacing:.16em;font-weight:800}
    .race-card{top:119px;right:20px;width:190px;padding:11px 12px 10px;border-radius:19px;border:1px solid rgba(214,246,255,.35);background:linear-gradient(145deg,rgba(8,40,67,.84),rgba(22,73,106,.76));box-shadow:0 10px 25px rgba(5,31,57,.18),inset 0 1px rgba(255,255,255,.13);backdrop-filter:blur(15px);text-shadow:none}
    .race-head{color:#b7d5e4;font-size:10px;letter-spacing:.15em}
    .race-head>span{display:flex;align-items:center;gap:6px}
    .race-mark{color:#ffe09a;font-style:normal;font-size:13px}
    #race-rank{padding:4px 7px;border-radius:9px;color:#fff1bb;background:rgba(255,213,112,.13);font-size:11px;font-variant-numeric:tabular-nums}
    #race-target{margin:7px 0 8px;padding:6px 8px;border-radius:10px;color:#bff7f3;background:rgba(104,225,218,.11);font-size:10px;letter-spacing:.04em}
    #race-rows{gap:5px}
    .race-row{grid-template-columns:19px 1fr auto;gap:6px;color:#d6e8f1;font-size:10px}
    .race-row.you{color:#9af4e3}
    .race-row .race-medal{width:18px;height:18px;display:grid;place-items:center;border-radius:6px;color:#ffe49c;background:rgba(255,255,255,.08)}
    .event-banner{top:111px;min-width:230px;padding:9px 15px;border-radius:15px;border:1px solid rgba(255,237,181,.65);background:linear-gradient(110deg,rgba(188,111,38,.92),rgba(220,164,58,.92));box-shadow:0 8px 24px rgba(137,83,32,.25),0 0 20px rgba(255,204,95,.22);transform:translate(-50%,-7px) scale(.96);text-shadow:0 1px 5px rgba(74,44,19,.46)}
    .event-banner strong{font-size:12px;letter-spacing:.13em}
    .event-banner small{font-size:9px;letter-spacing:.12em}
    .toast{top:19%;padding:12px 20px;border-radius:16px;border:1px solid rgba(214,248,255,.45);background:linear-gradient(135deg,rgba(5,34,58,.94),rgba(24,85,117,.9));box-shadow:0 14px 35px rgba(4,29,53,.27);font-size:13px;letter-spacing:.08em}
    .controls{bottom:max(20px,env(safe-area-inset-bottom));height:176px;padding-left:26px}
    #joystick{border:1px solid rgba(222,250,255,.58);background:radial-gradient(circle at 34% 28%,rgba(235,253,255,.25),rgba(75,174,207,.18) 56%,rgba(5,36,65,.47));box-shadow:inset 0 0 0 7px rgba(255,255,255,.045),inset 0 0 28px rgba(176,240,255,.14),0 14px 32px rgba(6,35,61,.22);backdrop-filter:blur(12px)}
    #joystick:before{inset:13px;border:1px solid rgba(226,251,255,.34);box-shadow:inset 0 0 12px rgba(255,255,255,.05)}
    #joy-knob{background:linear-gradient(150deg,#fff,#b8f2fa 70%,#8bd9ed);border:1px solid rgba(255,255,255,.96);box-shadow:0 8px 22px rgba(4,48,79,.28),inset 0 2px 6px rgba(255,255,255,.92),inset 0 -5px 10px rgba(65,167,203,.22)}
    .right-actions{right:22px;bottom:max(23px,env(safe-area-inset-bottom));gap:12px}
    .ability-button{width:108px;height:108px;border-radius:31px;border:1px solid rgba(224,249,255,.55);background:linear-gradient(145deg,rgba(65,192,235,.94),rgba(19,91,145,.94));box-shadow:0 12px 26px rgba(4,44,82,.26),inset 0 1px 0 rgba(255,255,255,.55),inset 0 -11px 22px rgba(8,60,108,.17);transition:transform .14s,filter .14s}
    .ability-button.frost{background:linear-gradient(145deg,rgba(115,238,245,.95),rgba(69,120,197,.94))}
    .ability-button:active{transform:scale(.94);filter:brightness(1.12)}
    .ability-button:disabled{opacity:.72;filter:saturate(.65)}
    .ability-icon{font-size:27px}.ability-name{font-size:10px;letter-spacing:.12em}.ability-count{border:1px solid rgba(255,255,255,.2);background:rgba(6,38,67,.66)}
    .collection-modal{z-index:20;padding:22px;background:rgba(3,20,40,.58);backdrop-filter:blur(9px)}
    .collection-card{width:min(590px,94vw);max-height:min(850px,calc(100dvh - 48px));padding:22px;border-radius:28px;border:1px solid rgba(211,247,255,.42);background:linear-gradient(150deg,rgba(12,51,82,.98),rgba(9,34,62,.985));box-shadow:0 28px 85px rgba(0,15,34,.48),inset 0 1px rgba(255,255,255,.15);overscroll-behavior:contain}
    .collection-head{margin-bottom:14px}
    .collection-heading{display:flex;flex-direction:column;gap:5px}
    .collection-heading small{color:#9dc6da;font-size:9px;font-weight:900;letter-spacing:.18em}
    .collection-head strong{font-size:18px;letter-spacing:.11em}
    .collection-close{width:52px;height:52px;border-radius:17px;border:1px solid rgba(222,250,255,.28);background:rgba(219,245,255,.09);font-size:25px;transition:background .15s,transform .15s}
    .collection-close:hover,.collection-close:focus-visible{background:rgba(219,245,255,.2);transform:rotate(5deg)}
    .collection-tabs{display:grid;grid-template-columns:1fr 1fr;gap:7px;padding:5px;margin-bottom:13px;border-radius:15px;border:1px solid rgba(216,246,255,.1);background:rgba(2,23,43,.47)}
    .collection-tab{min-height:58px;border:1px solid transparent;border-radius:11px;color:#a9c8da;background:transparent;font:900 11px/1 system-ui,sans-serif;letter-spacing:.13em;touch-action:manipulation;transition:background .15s,color .15s,border-color .15s}
    .collection-tab.active{color:#f6fdff;border-color:rgba(188,241,248,.28);background:linear-gradient(145deg,rgba(74,165,194,.36),rgba(65,119,163,.3));box-shadow:inset 0 1px rgba(255,255,255,.12)}
    .collection-balance{margin:0 0 13px;padding:9px 12px;border-radius:12px;border:1px solid rgba(255,221,139,.19);color:#ffe3a2;background:rgba(255,204,95,.08);font-size:10px;font-weight:900;letter-spacing:.08em}
    .collection-grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}
    .collection-choice{min-height:96px;padding:12px;border-radius:17px;border:1px solid rgba(199,232,245,.2);background:linear-gradient(145deg,rgba(220,248,255,.08),rgba(185,226,245,.035));box-shadow:inset 0 1px rgba(255,255,255,.06);transition:transform .14s,border-color .14s,background .14s}
    .collection-choice:active{transform:scale(.98)}
    .collection-choice.selected{border-color:rgba(149,244,227,.73);background:linear-gradient(135deg,rgba(70,216,194,.19),rgba(101,179,205,.1));box-shadow:inset 0 0 0 1px rgba(149,244,227,.15),0 0 18px rgba(72,217,192,.08)}
    .collection-choice.locked{border-color:rgba(255,219,145,.18);background:linear-gradient(135deg,rgba(255,221,153,.06),rgba(255,255,255,.025))}
    .collection-icon{width:42px;height:48px;display:grid;place-items:center;border-radius:13px;background:rgba(225,248,255,.09);font-size:25px}
    .collection-name{font-size:12px;letter-spacing:.02em}.collection-cost{font-size:10px;letter-spacing:.08em;color:#ffe3a2}
    .collection-note{margin:13px 1px 0;padding:11px 12px;border-left:2px solid rgba(141,229,236,.65);border-radius:0 10px 10px 0;color:#b6d2e1;background:rgba(195,233,247,.055);font-size:11px;line-height:1.45}
    .edit-banner{bottom:205px;padding:13px 18px;border-radius:16px;border:1px solid rgba(211,247,255,.35);background:linear-gradient(135deg,rgba(8,42,70,.9),rgba(21,81,116,.82));box-shadow:0 12px 30px rgba(5,31,57,.2);display:flex;align-items:center;gap:9px;font-size:10px;letter-spacing:.13em}
    .edit-banner>span{color:#ffe09a;font-size:16px}.edit-banner small{color:#b5d4e3;font-size:8px;letter-spacing:.1em}
    #edit-reset{width:96px;height:96px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;padding:8px;border-radius:24px;border:1px solid rgba(211,247,255,.36);background:linear-gradient(145deg,rgba(8,42,70,.88),rgba(25,82,115,.78));backdrop-filter:blur(12px);font-size:9px;letter-spacing:.12em}
    #edit-reset>span{font-size:25px;line-height:1}#edit-reset small{font-size:8px;line-height:1.25;font-weight:900}
    .winter-ui button{font-family:inherit;cursor:pointer}
    .winter-ui button:focus-visible{outline:2px solid #fff0b0;outline-offset:3px}
    @media(max-width:560px){.topbar{left:12px;right:12px;gap:6px}.brand{gap:7px;padding-right:9px}.brand-mark{width:32px;height:32px}.brand strong{font-size:10px}.brand small{font-size:8px}.hud{gap:5px}.hud-card{min-width:84px;padding:8px}.snow-card{width:112px}.coin-card{width:88px}.hud-card strong{font-size:19px}.race-card{right:12px;width:174px}.collection-shortcuts{left:12px}.right-actions{right:12px}.collection-card{padding:16px}}

    /* A continuous, gentle motion language across the HUD and collection flow. */
    @keyframes uiEnterTop{from{opacity:0;transform:translateY(-18px) scale(.97)}to{opacity:1;transform:translateY(0) scale(1)}}
    @keyframes uiEnterLeft{from{opacity:0;transform:translateX(-22px)}to{opacity:1;transform:translateX(0)}}
    @keyframes uiEnterRight{from{opacity:0;transform:translateX(20px)}to{opacity:1;transform:translateX(0)}}
    @keyframes uiEnterBottom{from{opacity:0;transform:translateY(24px)}to{opacity:1;transform:translateY(0)}}
    @keyframes emblemFloat{0%,100%{transform:translateY(0) rotate(-4deg)}50%{transform:translateY(-3px) rotate(4deg)}}
    @keyframes iconFloat{0%,100%{transform:translateY(0)}50%{transform:translateY(-3px)}}
    @keyframes cardSheen{0%,72%,100%{transform:translateX(-140%) skewX(-18deg)}88%{transform:translateX(260%) skewX(-18deg)}}
    @keyframes abilityGlow{0%,100%{box-shadow:0 12px 26px rgba(4,44,82,.26),inset 0 1px 0 rgba(255,255,255,.55),inset 0 -11px 22px rgba(8,60,108,.17)}50%{box-shadow:0 14px 32px rgba(24,135,193,.35),0 0 18px rgba(139,236,255,.17),inset 0 1px 0 rgba(255,255,255,.65),inset 0 -11px 22px rgba(8,60,108,.17)}}
    @keyframes eventGlow{0%,100%{filter:saturate(1);box-shadow:0 8px 24px rgba(137,83,32,.25),0 0 20px rgba(255,204,95,.22)}50%{filter:saturate(1.14);box-shadow:0 10px 28px rgba(137,83,32,.28),0 0 30px rgba(255,220,111,.4)}}
    @keyframes collectionPop{from{opacity:0;transform:translateY(22px) scale(.96)}to{opacity:1;transform:translateY(0) scale(1)}}
    @keyframes tilePop{from{opacity:0;transform:translateY(12px) scale(.97)}to{opacity:1;transform:translateY(0) scale(1)}}
    @keyframes sizeTick{0%{transform:scale(1)}40%{transform:scale(1.18);color:#d9ffff;text-shadow:0 0 16px rgba(103,238,255,.85)}100%{transform:scale(1)}}
    @keyframes rankTick{0%{transform:scale(1);filter:brightness(1)}45%{transform:scale(1.08);filter:brightness(1.35)}100%{transform:scale(1);filter:brightness(1)}}
    .brand{animation:uiEnterTop .62s cubic-bezier(.2,.85,.2,1) both}
    .brand-mark{animation:emblemFloat 3.8s ease-in-out 1s infinite}
    .hud-card{position:relative;overflow:hidden;animation:uiEnterTop .62s cubic-bezier(.2,.85,.2,1) both}
    .snow-card{animation-delay:.09s}.coin-card{animation-delay:.17s}
    .hud-card:after{content:"";position:absolute;top:-15%;bottom:-15%;left:0;width:34%;pointer-events:none;background:linear-gradient(90deg,transparent,rgba(219,250,255,.075),transparent);transform:translateX(-140%) skewX(-18deg);animation:cardSheen 7.4s ease-in-out 1.5s infinite}
    .collection-shortcuts{animation:uiEnterLeft .62s cubic-bezier(.2,.85,.2,1) .16s both}
    .collection-shortcut .shortcut-icon{display:block;animation:iconFloat 3.2s ease-in-out infinite}
    .collection-shortcut:nth-child(2) .shortcut-icon{animation-delay:.55s}
    .race-card{animation:uiEnterRight .62s cubic-bezier(.2,.85,.2,1) .22s both}
    .controls{animation:uiEnterBottom .72s cubic-bezier(.2,.85,.2,1) .12s both}
    .right-actions{animation:uiEnterRight .7s cubic-bezier(.2,.85,.2,1) .2s both}
    .ability-button:not(:disabled){animation:abilityGlow 3.2s ease-in-out .8s infinite}
    .ability-icon{display:inline-block;animation:iconFloat 2.8s ease-in-out infinite}
    .ability-button.frost .ability-icon{animation-delay:.4s}
    .event-banner.active{animation:eventGlow 2.2s ease-in-out infinite}
    #size-total.bump{animation:sizeTick .38s cubic-bezier(.2,.8,.2,1)}
    #race-rank.tick{animation:rankTick .34s cubic-bezier(.2,.8,.2,1)}
    #race-target.tick{animation:rankTick .34s cubic-bezier(.2,.8,.2,1)}
    .collection-modal{display:flex;visibility:hidden;opacity:0;pointer-events:none;transition:opacity .24s ease,visibility .24s ease}
    .collection-modal.visible{display:flex;visibility:visible;opacity:1;pointer-events:auto}
    .collection-modal.visible .collection-card{animation:collectionPop .34s cubic-bezier(.18,.88,.25,1) both}
    .collection-modal.visible .collection-tab{animation:tilePop .28s ease both}
    .collection-modal.visible .collection-tab:nth-child(2){animation-delay:.05s}
    .collection-modal.visible .collection-choice{animation:tilePop .28s ease both}
    .collection-modal.visible .collection-choice:nth-child(2){animation-delay:.035s}
    .collection-modal.visible .collection-choice:nth-child(3){animation-delay:.07s}
    .collection-modal.visible .collection-choice:nth-child(4){animation-delay:.105s}
    .collection-modal.visible .collection-choice:nth-child(5){animation-delay:.14s}
    .collection-modal.visible .collection-choice:nth-child(6){animation-delay:.175s}
    .edit-banner{animation:uiEnterBottom .55s cubic-bezier(.2,.85,.2,1) .12s both}
    .leaderboard-modal{z-index:22}
    .leaderboard-card{width:min(520px,94vw);max-height:min(820px,calc(100dvh - 48px));display:flex;flex-direction:column;gap:12px}
    .leaderboard-personal{display:flex;align-items:center;justify-content:space-between;padding:14px 16px;border:1px solid rgba(255,220,133,.26);border-radius:17px;background:linear-gradient(120deg,rgba(255,210,103,.13),rgba(104,173,194,.08));box-shadow:inset 0 1px rgba(255,255,255,.08)}
    .leaderboard-personal>span{display:flex;flex-direction:column;gap:5px}.leaderboard-personal small{color:#b7d4e2;font-size:9px;font-weight:900;letter-spacing:.16em}.leaderboard-personal strong{color:#ffe9a6;font-size:28px;line-height:1;font-variant-numeric:tabular-nums;text-shadow:0 0 20px rgba(255,210,103,.17)}
    .leaderboard-personal i{color:#b7d4e2;font-size:9px;font-style:normal;font-weight:900;letter-spacing:.12em;line-height:1.6;text-align:right}
    .leaderboard-status{min-height:18px;color:#96c5d8;font-size:9px;font-weight:900;letter-spacing:.14em}
    .leaderboard-list{display:grid;gap:7px;max-height:min(43vh,440px);overflow:auto;overscroll-behavior:contain;padding-right:3px}
    .leaderboard-row{min-height:54px;display:grid;grid-template-columns:34px minmax(0,1fr) auto;align-items:center;gap:10px;padding:8px 12px;border:1px solid rgba(202,235,245,.14);border-radius:14px;background:linear-gradient(120deg,rgba(208,240,248,.075),rgba(208,240,248,.025));color:#eafbff}
    .leaderboard-row:first-child{border-color:rgba(255,221,129,.38);background:linear-gradient(120deg,rgba(255,211,107,.16),rgba(191,226,236,.035))}
    .leaderboard-rank{width:30px;height:30px;display:grid;place-items:center;border-radius:10px;background:rgba(216,246,255,.09);color:#b6dce8;font-size:10px;font-weight:1000}
    .leaderboard-row:first-child .leaderboard-rank{color:#ffe39b;background:rgba(255,212,111,.15)}
    .leaderboard-name{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:12px;font-weight:900;letter-spacing:.04em}
    .leaderboard-score{color:#ffe6a0;font-size:12px;font-weight:1000;font-variant-numeric:tabular-nums;white-space:nowrap}
    .leaderboard-empty{padding:23px 14px;border:1px dashed rgba(188,229,240,.22);border-radius:14px;color:#b3d1de;text-align:center;font-size:12px;line-height:1.5}
    .leaderboard-note{color:#87b1c4;font-size:9px;line-height:1.4;letter-spacing:.04em}
    .share-toast{position:absolute;z-index:18;left:50%;bottom:205px;width:min(520px,84vw);min-height:112px;display:grid;grid-template-columns:72px minmax(0,1fr) 96px;align-items:center;gap:13px;padding:9px;border:1px solid rgba(198,244,255,.34);border-radius:20px;background:linear-gradient(125deg,rgba(14,45,70,.92),rgba(31,82,110,.88));box-shadow:0 16px 42px rgba(0,7,22,.34),inset 0 1px rgba(255,255,255,.1);backdrop-filter:blur(12px);pointer-events:none;opacity:0;visibility:hidden;transform:translate(-50%,14px) scale(.97);transition:opacity .2s,transform .2s,visibility .2s}
    .share-toast.visible{opacity:1;visibility:visible;transform:translate(-50%,0) scale(1)}
    .share-preview{width:72px;height:92px;object-fit:cover;border-radius:12px;border:1px solid rgba(208,248,255,.42);background:linear-gradient(160deg,#79c6df,#173959)}
    .share-copy{min-width:0;display:flex;flex-direction:column;gap:5px;text-align:left}.share-copy strong{color:#fff1bb;font-size:11px;line-height:1.25;letter-spacing:.09em}.share-copy small{color:#c3e3ef;font-size:10px;line-height:1.4;overflow-wrap:anywhere}
    .share-button{pointer-events:auto;min-width:96px;min-height:96px;padding:8px;border:1px solid rgba(255,232,157,.68);border-radius:16px;background:linear-gradient(145deg,#ffe88f,#efae42);color:#51350d;font:1000 11px/1.15 ui-rounded,system-ui,sans-serif;letter-spacing:.08em;box-shadow:0 7px 18px rgba(240,171,53,.2);touch-action:manipulation;cursor:pointer}
    .share-button:active{transform:scale(.95)}
    .share-toast[dir=rtl] .share-copy{text-align:right}.share-toast[dir=rtl]{direction:rtl}
    @media(max-width:560px){.leaderboard-card{gap:10px;padding:16px}.leaderboard-personal{padding:12px}.leaderboard-list{max-height:40vh}.share-toast{width:min(94vw,500px);grid-template-columns:60px minmax(0,1fr) 96px;gap:8px;padding:8px;bottom:198px}.share-preview{width:60px;height:84px}.share-copy strong{font-size:10px}.share-copy small{font-size:9px}}
    #edit-reset{animation:uiEnterRight .55s cubic-bezier(.2,.85,.2,1) .2s both;transition:transform .16s,filter .16s}
    #edit-reset:active{transform:scale(.95);filter:brightness(1.15)}
    @media(prefers-reduced-motion:reduce){.winter-ui *, .winter-ui *:before, .winter-ui *:after{animation-duration:.01ms!important;animation-iteration-count:1!important;transition-duration:.01ms!important;scroll-behavior:auto!important}}
  `;
}

function makeUI(root, mode, locale = 'en') {
  root.innerHTML = `
    <div class="winter-ui">
      <div class="topbar">
        <div class="brand"><span class="brand-mark">❄</span><span class="brand-copy"><strong>WINTER TOY-BOX</strong><small id="status-line">SNOWBALL ARENA</small></span></div>
        ${mode === 'play' ? `<div class="hud">
          <div class="hud-card snow-card"><div class="stat-cap"><span class="label">SNOWBALL</span><span class="stat-glyph">❄</span></div><strong><span id="size-total">0.5</span><small class="stat-unit">m</small></strong><div class="grow-track"><div id="grow-fill"></div></div></div>
          <div class="hud-card coin-card"><div class="stat-cap"><span class="label">GOLD</span><span class="stat-glyph gold-glyph">✦</span></div><strong><span id="coin-total">0</span></strong></div>
        </div>` : ''}
      </div>
      <div class="toast" id="toast"></div>
      ${mode === 'play' ? `
        <div class="controls"><div id="joystick"><div id="joy-knob"></div></div></div>
        <div class="right-actions">
          <button id="boost-action" class="ability-button" type="button" aria-label="Boost Dash"><span class="ability-icon">⚡</span><span class="ability-name">BOOST DASH</span><span class="ability-count" id="boost-count"></span></button>
          <button id="frost-action" class="ability-button frost" type="button" aria-label="Frost Blast"><span class="ability-icon">❄</span><span class="ability-name">FROST BLAST</span><span class="ability-count" id="frost-count"></span></button>
        </div>
        <div class="collection-shortcuts">
          <button id="skins-open" class="collection-shortcut" type="button" aria-label="Open Snowball Skins"><span class="shortcut-icon">🌈</span><strong>SKINS</strong><small>STYLE</small></button>
          <button id="pets-open" class="collection-shortcut" type="button" aria-label="Open Toy Pets"><span class="shortcut-icon">🐾</span><strong>PETS</strong><small>CREW</small></button>
          <button id="leaderboard-open" class="collection-shortcut" type="button" aria-label="Open Global Best Bank Leaderboard" aria-controls="leaderboard-modal" aria-expanded="false"><span class="shortcut-icon">🏆</span><strong>GLOBAL</strong><small>BEST BANK</small></button>
        </div>
        <div class="collection-modal" id="collection-modal">
          <div class="collection-card" role="dialog" aria-modal="true">
            <div class="collection-head"><span class="collection-heading"><small>TOY-BOX COLLECTION</small><strong id="collection-title">SNOWBALL SKINS</strong></span><button id="collection-close" class="collection-close" type="button" aria-label="Close">×</button></div>
            <div class="collection-tabs" id="collection-tabs" role="tablist"><button class="collection-tab active" type="button" data-collection-tab="skins" role="tab" aria-selected="true">✧ &nbsp; SKINS</button><button class="collection-tab" type="button" data-collection-tab="pets" role="tab" aria-selected="false">🐾 &nbsp; PETS</button></div>
            <div class="collection-balance" id="collection-balance"></div><div class="collection-grid" id="collection-grid"></div><div class="collection-note" id="collection-note"></div>
          </div>
        </div>
        <div class="collection-modal leaderboard-modal" id="leaderboard-modal">
          <div class="collection-card leaderboard-card" role="dialog" aria-modal="true" aria-labelledby="leaderboard-title">
            <div class="collection-head"><span class="collection-heading"><small>GLOBAL LEADERBOARD</small><strong id="leaderboard-title">BIGGEST BANK</strong></span><button id="leaderboard-close" class="collection-close" type="button" aria-label="Close leaderboard">×</button></div>
            <div class="leaderboard-personal"><span><small>YOUR PERSONAL BEST</small><strong id="best-bank">0</strong></span><i>BASE GOLD<br>ONE BANK</i></div>
            <div class="leaderboard-status" id="leaderboard-status" aria-live="polite">TOP HAULS • ONE BANK AT A TIME</div>
            <div class="leaderboard-list" id="leaderboard-list" role="list" aria-label="Top single-bank scores"></div>
            <div class="leaderboard-note">Only the biggest single bank counts. Multipliers are excluded.</div>
          </div>
        </div>
        <div class="share-toast" id="share-toast" role="status" aria-live="polite" dir="${locale === 'ar' ? 'rtl' : 'ltr'}">
          <img id="share-preview" alt="" />
          <div class="share-copy"><strong id="share-heading"></strong><small id="share-detail"></small></div>
          <button id="share-button" type="button" aria-label="${WINTER_COPY[locale]?.share || WINTER_COPY.en.share}">${WINTER_COPY[locale]?.share || WINTER_COPY.en.share}</button>
        </div>
        <div class="event-banner" id="event-banner"><strong>❄ &nbsp; AVALANCHE FRENZY!</strong><small id="event-countdown">30 • SUMMIT SNOWFALL</small></div>
        <div class="race-card"><div class="race-head"><span><i class="race-mark">✦</i> COIN RACE</span><strong id="race-rank">#1 / 11</strong></div><div id="race-target">+1 ◉ TO PASS</div><div id="race-rows"></div></div>
      ` : `<div class="edit-banner" id="edit-hint"><span>✦</span> EDITOR MODE <small>DRAG TO REARRANGE THE ARENA</small></div><button id="edit-reset" type="button"><span>↺</span><small>RESET<br>LAYOUT</small></button>`}
    </div>`;
  return {
    size: root.querySelector('#size-total'), coins: root.querySelector('#coin-total'),
    fill: root.querySelector('#grow-fill'), toast: root.querySelector('#toast'),
    status: root.querySelector('#status-line'), hint: root.querySelector('#play-hint'),
    joystick: root.querySelector('#joystick'), knob: root.querySelector('#joy-knob'),
    boostButton: root.querySelector('#boost-action'), frostButton: root.querySelector('#frost-action'),
    boostCount: root.querySelector('#boost-count'), frostCount: root.querySelector('#frost-count'),
    raceRank: root.querySelector('#race-rank'), raceTarget: root.querySelector('#race-target'), raceRows: root.querySelector('#race-rows'),
    skinOpen: root.querySelector('#skins-open'), petOpen: root.querySelector('#pets-open'),
    leaderboardOpen: root.querySelector('#leaderboard-open'), leaderboardModal: root.querySelector('#leaderboard-modal'),
    leaderboardClose: root.querySelector('#leaderboard-close'), leaderboardList: root.querySelector('#leaderboard-list'),
    leaderboardStatus: root.querySelector('#leaderboard-status'), bestBank: root.querySelector('#best-bank'),
    shareToast: root.querySelector('#share-toast'), sharePreview: root.querySelector('#share-preview'),
    shareHeading: root.querySelector('#share-heading'), shareDetail: root.querySelector('#share-detail'), shareButton: root.querySelector('#share-button'),
    collectionModal: root.querySelector('#collection-modal'), collectionTitle: root.querySelector('#collection-title'),
    collectionBalance: root.querySelector('#collection-balance'), collectionGrid: root.querySelector('#collection-grid'),
    collectionTabs: root.querySelector('#collection-tabs'), collectionNote: root.querySelector('#collection-note'), collectionClose: root.querySelector('#collection-close'),
    eventBanner: root.querySelector('#event-banner'), eventCountdown: root.querySelector('#event-countdown'),
    editHint: root.querySelector('#edit-hint'), reset: root.querySelector('#edit-reset'),
  };
}

function showToast(ui, text, time = 1350) {
  if (!ui.toast) return;
  ui.toast.textContent = text;
  ui.toast.classList.add('show');
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => ui.toast?.classList.remove('show'), time);
}

function run(mode = 'play') {
  const serial = ++sessionNumber;
  const locale = resolveWinterLocale(window.gameConfig || {});
  const copy = (key, values) => winterText(locale, key, values);
  teardownCurrent?.();
  teardownCurrent = null;
  document.getElementById('winter-style')?.remove();
  const style = document.createElement('style');
  style.id = 'winter-style';
  style.textContent = cssText();
  document.head.appendChild(style);
  const root = document.createElement('div');
  root.id = 'winter-root';
  root.innerHTML = `<div id="loading" class="loading-screen" role="status" aria-label="Loading Winter Toy-Box: Snowball Arena">
    <div class="loading-stage">
      <div class="loading-kicker">Frostline toy works</div>
      <div class="loading-globe-wrap" aria-hidden="true">
        <div class="loading-orbit"></div><span class="loading-orbit-dot"></span>
        <div class="loading-globe"><div class="loading-globe-sky">
          <div class="loading-peak back"></div><div class="loading-peak front"></div>
          <div class="loading-island"></div><div class="loading-tree"></div><div class="loading-cabin"></div><div class="loading-snowball"></div>
          <span class="loading-flake one">✧</span><span class="loading-flake two">❄</span><span class="loading-flake three">✦</span><span class="loading-flake four">✧</span>
        </div></div>
      </div>
      <h1 class="loading-title"><strong>WINTER</strong><span>TOY-BOX <i>SNOWBALL ARENA</i></span></h1>
      <div class="loading-status-card"><span class="loading-status-mark" aria-hidden="true">❄</span><div class="loading-status-copy"><strong>THE SNOW GLOBE IS WAKING</strong><span>Gathering snowflakes &amp; rivals…</span></div><div class="loading-meter" aria-hidden="true"><i></i></div></div>
    </div>
  </div>`;
  document.body.appendChild(root);

  let cancelled = false;
  let shareToastTimer = 0;
  let winterMusicTimer = 0;
  let effectAudioTimers = [];
  let localCleanup = () => {
    cancelled = true;
    clearTimeout(shareToastTimer); clearTimeout(winterMusicTimer);
    for (const timer of effectAudioTimers) clearTimeout(timer); effectAudioTimers = [];
    root.remove();
    style.remove();
  };
  teardownCurrent = localCleanup;
  const savedStatePromise = mode === 'play' && typeof window.lib?.getUserGameState === 'function'
    ? Promise.resolve().then(() => window.lib.getUserGameState()).then(response => ({ ok: true, response })).catch(error => ({ ok: false, error }))
    : Promise.resolve({ ok: true, response: null, unavailable: true });

  (async () => {
    try {
      const THREE = await loadThree();
      if (cancelled || serial !== sessionNumber) return;
      const loadingSplash = root.querySelector('#loading');
      const ui = makeUI(root, mode, locale);
      if (loadingSplash) root.appendChild(loadingSplash);
      let shareCanvas = null;
      let pendingShareMoment = null;
      const cfg = window.gameConfig || {};
      const values = {
        moveSpeed: clamp(Number(cfg.moveSpeed) || 5.4, 2, 9),
        iceBoost: clamp(Number(cfg.iceBoost) || 1.6, 1.1, 2.4),
        snowGrowth: clamp(Number(cfg.snowGrowth) || 0.18, 0.06, 0.5),
        pickupCount: Math.round(clamp(Number(cfg.pickupCount) || 88, 80, 120)),
      };
      if (mode === 'edit' && !window.gameConfig) window.gameConfig = {};
      const layout = cfg.layout || {};
      const positionFor = (key, fallback) => ({
        x: Number.isFinite(layout[key]?.x) ? layout[key].x : fallback.x,
        z: Number.isFinite(layout[key]?.z) ? layout[key].z : fallback.z,
      });
      const editPositions = {
        home: positionFor('home', { x: -17.5, z: 18.2 }),
        tree: positionFor('tree', { x: 0, z: 0 }),
        iceLake: positionFor('iceLake', { x: 14, z: 14 }),
        canyonBridge: positionFor('canyonBridge', { x: 14, z: -14 }),
        summit: positionFor('summit', { x: -14, z: -14 }),
      };

      if (window.lib?.showGameParameters) {
        try {
          window.lib.showGameParameters({
            name: 'Winter Toy-Box: Snowball Arena',
            params: {
              'Move speed': { key: 'moveSpeed', type: 'slider', min: 2, max: 9, step: 0.2 },
              'Ice speed boost': { key: 'iceBoost', type: 'slider', min: 1.1, max: 2.4, step: 0.1 },
              'Growth per flake': { key: 'snowGrowth', type: 'slider', min: 0.06, max: 0.5, step: 0.02 },
              'Snow piles': { key: 'pickupCount', type: 'slider', min: 80, max: 120, step: 4 },
              'Cozy winter music': { key: 'musicEnabled', type: 'checkbox' }
            },
          });
        } catch (error) { window.lib.log?.(`Settings panel: ${error.message}`); }
      }

      const scene = new THREE.Scene();
      scene.background = new THREE.Color(0xaeeaff);
      scene.fog = new THREE.Fog(0xc8f1ff, 58, 116);
      const camera = new THREE.PerspectiveCamera(54, root.clientWidth / Math.max(1, root.clientHeight), 0.1, 180);
      const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'high-performance' });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      renderer.setSize(root.clientWidth, root.clientHeight);
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.14;
      renderer.domElement.setAttribute('aria-label', 'Winter Toy-Box: Snowball Arena 3D game');
      root.prepend(renderer.domElement);

      scene.add(new THREE.HemisphereLight(0xe4fbff, 0x506895, 2.1));
      const sun = new THREE.DirectionalLight(0xfff7dc, 3.1);
      sun.castShadow = true;
      sun.shadow.mapSize.set(1024, 1024);
      sun.shadow.camera.left = -20; sun.shadow.camera.right = 20;
      sun.shadow.camera.top = 20; sun.shadow.camera.bottom = -20;
      sun.shadow.camera.near = 1; sun.shadow.camera.far = 82;
      sun.shadow.bias = -0.00025; sun.shadow.normalBias = 0.035; sun.shadow.radius = 3;
      sun.position.set(-17, 34, 21);
      scene.add(sun); scene.add(sun.target);
      const cyanRim = new THREE.PointLight(0x66e8ff, 1.25, 90, 2);
      cyanRim.position.set(6, 23, -9);
      scene.add(cyanRim);
      const auroraFill = new THREE.PointLight(0x3fe9ed, 4.2, 32, 2);
      scene.add(auroraFill);

      const mats = {
        snow: new THREE.MeshStandardMaterial({ color: 0xf6fdff, roughness: 0.32, metalness: 0.04 }),
        snowShade: new THREE.MeshStandardMaterial({ color: 0xc7eafb, roughness: 0.54 }),
        cyan: new THREE.MeshStandardMaterial({ color: 0x49d9ed, roughness: 0.22, metalness: 0.12, emissive: 0x0b697c, emissiveIntensity: 0.16 }),
        ice: new THREE.MeshStandardMaterial({ color: 0x65e8f5, roughness: 0.14, metalness: 0.24, transparent: true, opacity: 0.78 }),
        gold: new THREE.MeshStandardMaterial({ color: 0xffc83d, roughness: 0.25, metalness: 0.72, emissive: 0x95500a, emissiveIntensity: 0.12 }),
        warm: new THREE.MeshStandardMaterial({ color: 0xff8d39, roughness: 0.28, metalness: 0.12, emissive: 0xa54110, emissiveIntensity: 0.22 }),
        wood: new THREE.MeshStandardMaterial({ color: 0x9b5934, roughness: 0.5, metalness: 0.04 }),
        woodLight: new THREE.MeshStandardMaterial({ color: 0xd18b53, roughness: 0.38 }),
        red: new THREE.MeshStandardMaterial({ color: 0xf04e54, roughness: 0.33 }),
        mint: new THREE.MeshStandardMaterial({ color: 0x42d4b9, roughness: 0.26, metalness: 0.08, emissive: 0x067763, emissiveIntensity: 0.22 }),
        purple: new THREE.MeshStandardMaterial({ color: 0x9387ff, roughness: 0.25, metalness: 0.12, emissive: 0x3833aa, emissiveIntensity: 0.22 }),
        charcoal: new THREE.MeshStandardMaterial({ color: 0x17344d, roughness: 0.35 }),
      };

      const shared = {
        shadow: new THREE.MeshBasicMaterial({ color: 0x0b2944, transparent: true, opacity: 0.22, depthWrite: false }),
        softShadow: new THREE.MeshBasicMaterial({ color: 0x14507a, transparent: true, opacity: 0.14, depthWrite: false }),
      };
      const floorGeo = new THREE.CircleGeometry(1, 24);
      const shadowMesh = (radius, material = shared.shadow) => {
        const mesh = new THREE.Mesh(floorGeo, material);
        mesh.rotation.x = -Math.PI / 2;
        mesh.scale.set(radius, radius * 0.78, 1);
        mesh.renderOrder = 2;
        return mesh;
      };
      const box = (parent, size, material, position, options = {}) => {
        const mesh = new THREE.Mesh(new THREE.BoxGeometry(size[0], size[1], size[2]), material);
        mesh.position.set(position[0], position[1], position[2]);
        if (options.rotation) mesh.rotation.set(...options.rotation);
        if (options.cast) mesh.castShadow = true;
        if (options.receive) mesh.receiveShadow = true;
        parent.add(mesh);
        return mesh;
      };
      const cylinder = (parent, radiusTop, radiusBottom, height, material, position, sides = 12) => {
        const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radiusTop, radiusBottom, height, sides), material);
        mesh.position.set(position[0], position[1], position[2]);
        mesh.castShadow = true;
        parent.add(mesh);
        return mesh;
      };
      const torus = (parent, radius, tube, material, position, rotation = [Math.PI / 2, 0, 0], segments = 12) => {
        const mesh = new THREE.Mesh(new THREE.TorusGeometry(radius, tube, 6, segments), material);
        mesh.position.set(position[0], position[1], position[2]);
        mesh.rotation.set(...rotation);
        parent.add(mesh);
        return mesh;
      };

      const terrain = makeTerrain(THREE, scene, mats);
      const editableRoots = new Map();
      const registerEditable = (key, title, group) => {
        group.userData.editKey = key;
        group.userData.editTitle = title;
        editableRoots.set(key, group);
        scene.add(group);
      };
      createIslandDressing(THREE, scene, mats, box, cylinder, torus, shadowMesh);

      const homeRoot = new THREE.Group();
      homeRoot.position.set(editPositions.home.x, terrainHeight(editPositions.home.x, editPositions.home.z), editPositions.home.z);
      createHomePad(THREE, homeRoot, mats, cylinder, torus, shadowMesh);
      registerEditable('home', 'HOME BASE', homeRoot);

      const treeRoot = new THREE.Group();
      treeRoot.position.set(editPositions.tree.x, terrainHeight(editPositions.tree.x, editPositions.tree.z), editPositions.tree.z);
      createAuroraTree(THREE, treeRoot, mats, cylinder, torus, shadowMesh);
      registerEditable('tree', 'CRYSTAL AURORA TREE', treeRoot);
      auroraFill.position.set(treeRoot.position.x, treeRoot.position.y + 6.5, treeRoot.position.z);
      scene.userData.shimmers = [{ object: treeRoot.userData.shimmer[0], base: 1.8, speed: 2.4, phase: 0 }];

      const lakeRoot = new THREE.Group();
      lakeRoot.position.set(editPositions.iceLake.x, terrainHeight(editPositions.iceLake.x, editPositions.iceLake.z), editPositions.iceLake.z);
      createIceLake(THREE, lakeRoot, mats, box, torus, shadowMesh);
      registerEditable('iceLake', 'FROZEN GLACIER LAKE', lakeRoot);

      const bridgeRoot = new THREE.Group();
      bridgeRoot.position.set(editPositions.canyonBridge.x, terrainHeight(editPositions.canyonBridge.x, editPositions.canyonBridge.z), editPositions.canyonBridge.z);
      createCanyon(THREE, bridgeRoot, mats, box, cylinder, torus, shadowMesh);
      registerEditable('canyonBridge', 'CANDY-CANE BRIDGE', bridgeRoot);

      const summitRoot = new THREE.Group();
      summitRoot.position.set(editPositions.summit.x, terrainHeight(editPositions.summit.x, editPositions.summit.z), editPositions.summit.z);
      createSummit(THREE, summitRoot, mats, cylinder, torus, shadowMesh);
      registerEditable('summit', 'AURORA SUMMIT', summitRoot);

      createCanesAndPinesInstanced(THREE, scene, mats, terrainHeight);
      createZoneLabels(THREE, scene, terrainHeight);
      addFloatingSnow(THREE, scene);
      const snowfall = makeAmbientSnowPool(THREE, scene, 84);

      const groundY = (x, z) => {
        let y = terrainHeight(x, z);
        const distance = (group) => Math.hypot(x - group.position.x, z - group.position.z);
        if (distance(homeRoot) < 3.08) y = Math.max(y, homeRoot.position.y + 0.56);
        const lakeDX = Math.abs(x - lakeRoot.position.x), lakeDZ = Math.abs(z - lakeRoot.position.z);
        if (lakeDX < 11 && lakeDZ < 10) y = Math.max(y, lakeRoot.position.y + 0.14);
        const summitDX = x - summitRoot.position.x, summitDZ = z - summitRoot.position.z;
        const summitR = Math.hypot(summitDX, summitDZ);
        if (summitR < 9.35) y = Math.max(y, summitRoot.position.y + (summitR < 3.45 ? 1.17 : 0.53));
        const yaw = -0.42, dx = x - bridgeRoot.position.x, dz = z - bridgeRoot.position.z;
        const localX = Math.cos(yaw) * dx - Math.sin(yaw) * dz;
        const localZ = Math.sin(yaw) * dx + Math.cos(yaw) * dz;
        if (Math.abs(localX) < 4.4 && Math.abs(localZ) < 10.5) y = Math.max(y, bridgeRoot.position.y + 0.56);
        return y;
      };
      const pickupRoot = new THREE.Group();
      scene.add(pickupRoot);
      const pickups = createInstancedPickups(THREE, pickupRoot, mats, groundY, values.pickupCount);

      const player = createPlayer(THREE, scene, mats, groundY);
      const snowBall = createSnowball(THREE, scene, mats, shared, groundY, 0xa7f8ff);
      addSnowballStrata(THREE, snowBall.mesh);
      const snowballToys = createSnowballToyBits(THREE, snowBall.mesh);
      const rivals = createRivals(THREE, scene, mats, groundY, shared, mode === 'play');
      const freezeMaterial = new THREE.MeshStandardMaterial({ color: 0xb8fbff, transparent: true, opacity: 0.53, roughness: 0.14, metalness: 0.25, emissive: 0x45daf0, emissiveIntensity: 0.38, depthWrite: false });
      const freezeGeometry = new THREE.IcosahedronGeometry(1, 1);
      for (const rival of rivals) {
        rival.freezeMesh = new THREE.Mesh(freezeGeometry, freezeMaterial);
        rival.freezeMesh.visible = false; rival.freezeMesh.frustumCulled = false; scene.add(rival.freezeMesh);
      }
      const guideArrows = createGuideArrows(THREE, scene);
      const particles = makeParticlePool(THREE, scene);
      const starParticles = makeShardPool(THREE, scene, 24, 0xffe995);
      const iceShards = makeShardPool(THREE, scene, 42, 0x8cefff);
      const groundRings = makeGroundRingPool(THREE, scene, 8);
      const rollingTracks = makeRollingTrackPool(THREE, scene, 52);
      const coinVisualPool = makeCoinInstancePool(THREE, scene, mats.gold, 256);
      const coinsInAir = Array.from({ length: 72 }, () => ({ active: false, slot: -1, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, life: 0, age: 0, rx: 0, ry: 0, rz: 0, scale: 1 }));
      const droppedCoinPickups = Array.from({ length: 120 }, () => ({ active: false, slot: -1, x: 0, z: 0, value: 0, life: 0, phase: 0, ry: 0 }));
      const frostBlasts = makeFrostBlastPool(THREE, scene, 4);
      const avalancheVisuals = makeAvalanchePilePool(THREE, scene, mats, 40);
      const eventPiles = avalancheVisuals.items;
      const petFollowers = [];
      const playerCrown = createPlayerCrown(THREE, player.group, mats);
      const state = {
        x: editPositions.home.x + 3.3, z: editPositions.home.z - 1.0,
        vx: 0, vz: 0, faceX: 0, faceZ: -1,
        size: 0.5, coins: 0, bestBankHaul: 0, onboardingV3Completed: true, onboardingV3Banked: false, onboardingV3Launched: false,
        firstRunTutorialActive: false, tutorialLaunchPromptShown: false, tutorialBuddyOriginal: null, slowMoTimer: 0, ballRadius: ballRadius(0.5),
        walkTime: 0, trailClock: 0, pickupFlash: 0, ballBounce: 0, starTrailClock: 0, snowPilesGathered: 0, clearToysAfterFrame: false,
        dashTimer: 0, dashCooldown: 0, frostCooldown: 0, boostTrailClock: 0, dashDirection: { x: 0, z: -1 },
        knockTimer: 0, knockVelocity: { x: 0, z: 0 }, hitStopTimer: 0, cameraShakeTimer: 0, cameraShakeStrength: 0.16,
        magnetLevel: 0, growthLevel: 0, prestige: 0, skinId: 'classic', ownedSkins: ['classic'], ownedPets: [], progressTouched: false,
        avalancheActive: false, avalancheEndsAt: 0, avalancheSpawnTimer: 0,
        upgradeTimer: 0, upgradePadCooldown: { magnet: 0, growth: 0, prestige: 0 },
      };
      const tutorialRivalId = 'rival-1';
      function activateFirstRunTutorial() {
        if (mode !== 'play' || state.firstRunTutorialActive || state.onboardingV3Completed) return;
        state.firstRunTutorialActive = true;
        state.tutorialLaunchPromptShown = false;
        state.tutorialBuddyOriginal = null;
        const trailCount = Math.min(25, pickups.length);
        for (let i = 0; i < pickups.length; i++) {
          const pickup = pickups[i];
          if (i < trailCount) {
            const x = clamp(state.x + 0.28 + Math.sin(i * 0.46) * 0.2, -21, 21);
            const z = clamp(state.z - 1.55 - i * 0.008, -21, 21);
            pickup.x = x; pickup.z = z; pickup.tutorial = true; pickup.active = true; pickup.respawn = 0; pickup.grow = 1;
            pickup.group.position.set(x, groundY(x, z) + 0.25, z); pickup.group.visible = true; pickup.group.scale.setScalar(1);
            pickup.shadow.position.set(x, groundY(x, z) + 0.045, z); pickup.shadow.visible = true;
          }
        }
        const buddy = rivals.find(rival => rival.id === tutorialRivalId);
        if (buddy) {
          state.tutorialBuddyOriginal = { startX: buddy.startX, startZ: buddy.startZ, size: buddy.baseSize, speed: buddy.baseSpeed };
          buddy.startX = clamp(state.x + 1.2, -21, 21);
          buddy.startZ = clamp(state.z - 2.5, -21, 21);
          buddy.x = buddy.startX; buddy.z = buddy.startZ; buddy.vx = 0; buddy.vz = 0;
          buddy.size = 0.5; buddy.radius = ballRadius(0.5); buddy.speed = 1.05;
          buddy.faceX = -0.7; buddy.faceZ = -0.7; buddy.targetTimer = 0; buddy.goal = null; buddy.returning = false;
        }
        updatePickupInstances(THREE, pickups, pickupRoot.userData.pickupInstancing);
      }
      function finishFirstRunTutorial() {
        if (!state.firstRunTutorialActive) return;
        state.firstRunTutorialActive = false; state.onboardingV3Completed = true;
        const buddy = rivals.find(rival => rival.id === tutorialRivalId);
        if (buddy && state.tutorialBuddyOriginal) {
          buddy.startX = state.tutorialBuddyOriginal.startX; buddy.startZ = state.tutorialBuddyOriginal.startZ;
          buddy.size = state.tutorialBuddyOriginal.size; buddy.radius = ballRadius(buddy.size);
          buddy.speed = state.tutorialBuddyOriginal.speed; buddy.returning = false; buddy.targetTimer = 0; buddy.goal = null;
        }
        state.tutorialBuddyOriginal = null; state.progressTouched = true; saveProgress();
      }
      const aiPlayerTarget = { id: 'player', x: state.x, z: state.z, size: state.size, speed: 0, status: 'active' };
      let cameraYaw = Math.atan2(state.faceX, state.faceZ);
      let cameraPitch = 0.43;
      let cameraManual = false;
      let cameraPointer = null;
      let cameraInputActive = false;
      let cameraReleaseTimer = 0;
      let audioContext = null;
      let elapsed = 0;
      let previous = performance.now();
      let raf = 0;
      let lastCoinDisplay = -1;
      let lastSizeDisplay = -1;
      let countersDirty = true;
      let counterRefreshTimer = 0;
      let abilityHudRefresh = 0;
      let lastPickupAt = -10;
      let toastCooldown = 0;
      let homeHintShown = false;
      let guideTargetTimer = 0;
      let guideTarget = null;
      let raceRefresh = 0;
      let displayedAvalancheSeconds = -1;
      let playerBallX = state.x, playerBallZ = state.z, playerBallGround = groundY(state.x, state.z);
      let playerActualSpeed = 0;
      let joyPointer = null;
      let joystickInput = { x: 0, z: 0 };
      const joystickTarget = { x: 0, z: 0 };
      const pressedKeys = new Set();
      let joyCenterX = 0, joyCenterY = 0, joyRadius = 1;
      let selectedKey = null;
      let editDrag = null;
      const raycaster = new THREE.Raycaster();
      const pointerNdc = new THREE.Vector2();
      const dragPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
      const dragHit = new THREE.Vector3();
      const effectFrustum = new THREE.Frustum();
      const effectViewProjection = new THREE.Matrix4();
      const effectPoint = new THREE.Vector3();
      const cameraTarget = new THREE.Vector3();
      const cameraLook = new THREE.Vector3();
      const desiredCamera = new THREE.Vector3();
      function refreshEffectFrustum() {
        camera.updateMatrixWorld(true);
        effectViewProjection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
        effectFrustum.setFromProjectionMatrix(effectViewProjection);
      }
      function effectVisible(x, y, z) {
        if ((x - state.x) ** 2 + (z - state.z) ** 2 > 52 * 52) return false;
        effectPoint.set(x, y, z);
        return effectFrustum.containsPoint(effectPoint);
      }
      const marker = new THREE.Mesh(new THREE.TorusGeometry(1.6, 0.08, 6, 40), new THREE.MeshBasicMaterial({ color: 0xffe072, transparent: true, opacity: 0.92 }));
      marker.rotation.x = Math.PI / 2;
      marker.visible = false;
      marker.renderOrder = 4;
      scene.add(marker);

      if (ui.coins) ui.coins.textContent = String(state.coins);
      applySkin();
      updateCoinUI();
      updatePetFollowers();
      if (mode === 'play') {
        const loadedState = await savedStatePromise;
        if (!cancelled && serial === sessionNumber && !state.progressTouched) {
          if (!loadedState.ok) {
            window.lib?.log?.(`Saved progress could not be read: ${loadedState.error?.message || 'unavailable'}`);
          } else {
            const saved = loadedState.response?.state;
            const hasSavedProfile = Boolean(saved && typeof saved === 'object' && Object.keys(saved).length > 0);
            if (!hasSavedProfile) {
              state.onboardingV3Completed = false;
              state.onboardingV3Banked = false; state.onboardingV3Launched = false;
              activateFirstRunTutorial();
              state.progressTouched = true;
              saveProgress();
            } else {
              state.onboardingV3Completed = typeof saved.onboardingV3Completed === 'boolean' ? saved.onboardingV3Completed : true;
              state.onboardingV3Banked = saved.onboardingV3Banked === true;
              state.onboardingV3Launched = saved.onboardingV3Launched === true;
              state.coins = Math.max(0, Math.floor(Number(saved.coins) || 0));
              state.bestBankHaul = Math.max(0, Math.floor(Number(saved.bestBankHaul) || 0));
              state.magnetLevel = clamp(Math.floor(Number(saved.magnetLevel) || 0), 0, 6);
              state.growthLevel = clamp(Math.floor(Number(saved.growthLevel) || 0), 0, 6);
              state.prestige = clamp(Math.floor(Number(saved.prestige) || 0), 0, 12);
              state.skinId = SNOW_SKINS.some(skin => skin.id === saved.skinId) ? saved.skinId : 'classic';
              state.ownedSkins = Array.isArray(saved.ownedSkins) ? [...new Set(['classic', ...saved.ownedSkins.filter(id => SNOW_SKINS.some(skin => skin.id === id))])] : ['classic'];
              state.ownedPets = Array.isArray(saved.ownedPets) ? TOY_PETS.filter(pet => saved.ownedPets.includes(pet.id)).map(pet => pet.id) : [];
              state.progressTouched = true;
              if (!state.onboardingV3Completed) activateFirstRunTutorial();
              applySkin();
              updatePetFollowers();
              updateCoinUI();
              updateNextUpgradeHint();
              renderCollection();
            }
          }
        }
      }
      if (mode === 'edit') {
        ui.status.textContent = 'VISUAL EDITOR';
        ui.editHint.querySelector('small').textContent = 'DRAG TO REARRANGE THE ARENA';
        ui.reset?.addEventListener('click', resetLayout);
      } else {
        updateRaceBoard();
        updateAbilityHud();
      }

      function resetLayout() {
        const defaults = {
          home: { x: -17.5, z: 18.2 }, tree: { x: 0, z: 0 },
          iceLake: { x: 14, z: 14 }, canyonBridge: { x: 14, z: -14 }, summit: { x: -14, z: -14 },
        };
        for (const [key, pos] of Object.entries(defaults)) {
          const group = editableRoots.get(key);
          group.position.set(pos.x, terrainHeight(pos.x, pos.z), pos.z);
          writeLayout(key, group.position);
        }
        selectedKey = null;
        ui.editHint.querySelector('small').textContent = 'LAYOUT RESET • DRAG A LANDMARK TO MOVE IT';
        marker.visible = false;
      }

      function writeLayout(key, position) {
        if (mode !== 'edit') return;
        const gameConfig = window.gameConfig || (window.gameConfig = {});
        if (!gameConfig.layout || typeof gameConfig.layout !== 'object') gameConfig.layout = {};
        gameConfig.layout[key] = { x: Math.round(position.x * 100) / 100, z: Math.round(position.z * 100) / 100 };
      }

      function syncEditMarker() {
        if (mode !== 'edit' || !selectedKey) return;
        const group = editableRoots.get(selectedKey);
        const lift = selectedKey === 'home' ? 0.68 : selectedKey === 'summit' ? 1.3 : 0.28;
        marker.position.set(group.position.x, group.position.y + lift, group.position.z);
      }

      function resize() {
        if (cancelled) return;
        const width = Math.max(1, root.clientWidth);
        const height = Math.max(1, root.clientHeight);
        camera.aspect = width / height;
        camera.updateProjectionMatrix();
        renderer.setSize(width, height);
      }

      let snowNoiseBuffer = null;
      function noiseBurst(ac, duration, cutoff, volume, filterType = 'lowpass') {
        if (!ac) return;
        if (!snowNoiseBuffer || snowNoiseBuffer.sampleRate !== ac.sampleRate) {
          const buffer = ac.createBuffer(1, Math.max(1, Math.floor(ac.sampleRate * 0.32)), ac.sampleRate);
          const data = buffer.getChannelData(0);
          for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length * 0.32);
          snowNoiseBuffer = buffer;
        }
        const source = ac.createBufferSource(), filter = ac.createBiquadFilter(), gain = ac.createGain(), now = ac.currentTime;
        source.buffer = snowNoiseBuffer; filter.type = filterType; filter.frequency.setValueAtTime(cutoff, now);
        gain.gain.setValueAtTime(0.0001, now); gain.gain.exponentialRampToValueAtTime(Math.max(0.001, volume), now + 0.012);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
        source.connect(filter); filter.connect(gain); gain.connect(ac.destination); source.start(now); source.stop(now + duration + 0.02);
      }

      function playTone(ac, frequency, duration, volume, type = 'sine', endFrequency = frequency) {
        if (!ac) return;
        const now = ac.currentTime, osc = ac.createOscillator(), gain = ac.createGain();
        osc.type = type; osc.frequency.setValueAtTime(Math.max(30, frequency), now);
        osc.frequency.exponentialRampToValueAtTime(Math.max(30, endFrequency), now + duration);
        gain.gain.setValueAtTime(0.0001, now); gain.gain.exponentialRampToValueAtTime(Math.max(0.001, volume), now + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
        osc.connect(gain); gain.connect(ac.destination); osc.start(now); osc.stop(now + duration + 0.02);
      }

      function playCrunch(size) {
        const ac = wakeAudio(); if (!ac) return;
        const depth = clamp((size - 0.5) / 14.5, 0, 1);
        noiseBurst(ac, 0.13, 1150 - depth * 620, 0.035 + depth * 0.02, 'lowpass');
        playTone(ac, 178 - depth * 95, 0.11, 0.028, 'triangle', 64 - depth * 20);
      }

      function scheduleAudioCue(callback, delay) {
        const timer = window.setTimeout(() => { effectAudioTimers = effectAudioTimers.filter(item => item !== timer); if (!cancelled) callback(); }, delay);
        effectAudioTimers.push(timer);
      }

      function playLaunchSound() {
        const ac = wakeAudio(); if (!ac) return;
        noiseBurst(ac, 0.32, 760, 0.105, 'lowpass');
        playTone(ac, 126, 0.36, 0.09, 'sine', 38);
        playTone(ac, 540, 0.12, 0.035, 'triangle', 880);
        scheduleAudioCue(() => playTone(ac, 760, 0.17, 0.028, 'triangle', 520), 95);
      }

      function playIceCrack() {
        const ac = wakeAudio(); if (!ac) return;
        noiseBurst(ac, 0.17, 2500, 0.055, 'highpass');
        playTone(ac, 1450, 0.055, 0.025, 'square', 720);
        scheduleAudioCue(() => playTone(ac, 980, 0.08, 0.021, 'triangle', 450), 45);
      }

      function playAvalancheRumble() {
        const ac = wakeAudio(); if (!ac) return;
        noiseBurst(ac, 1.1, 180, 0.045, 'lowpass');
        playTone(ac, 67, 1.05, 0.04, 'triangle', 44);
      }

      function playWinterNote(frequency) {
        const ac = audioContext; if (!ac || ac.state !== 'running') return;
        playTone(ac, frequency, 0.72, 0.012, 'sine', frequency * 0.995);
        playTone(ac, frequency * 2.01, 0.34, 0.0045, 'triangle', frequency * 2.0);
      }

      function startWinterMusic() {
        if (cfg.musicEnabled === false || winterMusicTimer || mode !== 'play') return;
        const notes = [392, 523.25, 659.25, 523.25, 440, 587.33, 698.46, 587.33];
        let noteIndex = 0;
        const tick = () => {
          if (cancelled || cfg.musicEnabled === false || !audioContext) { clearTimeout(winterMusicTimer); winterMusicTimer = 0; return; }
          playWinterNote(notes[noteIndex++ % notes.length]);
          winterMusicTimer = window.setTimeout(tick, 790);
        };
        winterMusicTimer = window.setTimeout(tick, 240);
      }

      function wakeAudio() {
        if (!audioContext) {
          const AudioCtor = window.AudioContext || window.webkitAudioContext;
          if (!AudioCtor) return null;
          try { audioContext = new AudioCtor(); } catch { return null; }
        }
        if (audioContext.state === 'suspended') audioContext.resume().catch(() => {});
        startWinterMusic();
        return audioContext;
      }

      function playChime(size, bank = false) {
        const ac = wakeAudio();
        if (!ac) return;
        const base = bank ? 740 : 450 + size * 30;
        const now = ac.currentTime;
        [1, 1.25, 1.5].forEach((ratio, index) => {
          const osc = ac.createOscillator();
          const gain = ac.createGain();
          osc.type = index === 0 ? 'sine' : 'triangle';
          osc.frequency.setValueAtTime(base * ratio, now + index * 0.045);
          gain.gain.setValueAtTime(0.0001, now + index * 0.045);
          gain.gain.exponentialRampToValueAtTime(bank ? 0.08 : 0.045, now + index * 0.045 + 0.018);
          gain.gain.exponentialRampToValueAtTime(0.0001, now + index * 0.045 + (bank ? 0.43 : 0.22));
          osc.connect(gain); gain.connect(ac.destination);
          osc.start(now + index * 0.045); osc.stop(now + index * 0.045 + (bank ? 0.45 : 0.24));
        });
      }

      function haptic(effect) {
        try { window.lib?.haptics?.play?.(effect); } catch { /* unsupported in this shell */ }
      }

      function toast(text, duration) { showToast(ui, text, duration); }

      function setSnowSize(value) {
        state.size = clamp(value, 0.5, 15);
        state.ballRadius = ballRadius(state.size);
        if (Math.abs(lastSizeDisplay - state.size) > 0.001) countersDirty = true;
      }

      function currentCoinMultiplier() { return coinMultiplier(state.prestige, state.ownedPets.length); }

      function saveProgress() {
        if (!window.lib?.saveUserGameState) return;
        const snapshot = {
          coins: state.coins, bestBankHaul: state.bestBankHaul, onboardingV3Completed: state.onboardingV3Completed, onboardingV3Banked: state.onboardingV3Banked, onboardingV3Launched: state.onboardingV3Launched,
          magnetLevel: state.magnetLevel, growthLevel: state.growthLevel, prestige: state.prestige, skinId: state.skinId, ownedSkins: [...state.ownedSkins], ownedPets: [...state.ownedPets],
        };
        Promise.resolve(window.lib.saveUserGameState(snapshot)).catch(() => {});
      }

      function updateCoinUI() { countersDirty = true; }

      function flushCounters() {
        if (!countersDirty) return;
        const displayedSize = state.size.toFixed(1);
        if (ui.size && ui.size.textContent !== displayedSize) {
          ui.size.textContent = displayedSize;
          ui.size.classList.remove('bump'); void ui.size.offsetWidth; ui.size.classList.add('bump');
        }
        if (ui.fill) ui.fill.style.width = `${((state.size - 0.5) / 14.5) * 100}%`;
        const displayedCoins = String(state.coins);
        if (ui.coins && ui.coins.textContent !== displayedCoins) {
          ui.coins.textContent = displayedCoins;
          if (lastCoinDisplay >= 0) { ui.coins.classList.remove('bump'); void ui.coins.offsetWidth; ui.coins.classList.add('bump'); }
        }
        if (ui.collectionBalance) ui.collectionBalance.textContent = `GOLD • ${state.coins.toLocaleString()}   ·   EARNINGS ×${currentCoinMultiplier().toFixed(2)}`;
        if (ui.skinOpen) ui.skinOpen.setAttribute('aria-label', `Skins. ${state.coins} gold`);
        if (ui.petOpen) ui.petOpen.setAttribute('aria-label', `Pets. ${state.coins} gold`);
        lastSizeDisplay = state.size; lastCoinDisplay = state.coins;
        countersDirty = false;
      }

      function changeCoins(amount, persist = true) {
        state.coins = Math.max(0, Math.floor(state.coins + amount));
        state.progressTouched = true;
        updateCoinUI();
        if (mode === 'play') updateNextUpgradeHint();
        if (persist) saveProgress();
      }

      function awardCoins(baseAmount) {
        const earned = Math.max(0, Math.round(baseAmount * currentCoinMultiplier()));
        changeCoins(earned);
        return earned;
      }

      function applySkin() {
        const skin = SNOW_SKINS.find(item => item.id === state.skinId) || SNOW_SKINS[0];
        snowBall.mesh.material.color.setHex(skin.color);
        snowBall.mesh.material.emissive.setHex(skin.glow);
        snowBall.mesh.material.emissiveIntensity = skin.id === 'aurora' ? 0.5 : 0.12;
        snowBall.mesh.material.metalness = skin.metal;
        snowBall.mesh.material.roughness = skin.rough;
        snowBall.band.material.color.setHex(skin.id === 'candy' ? 0xf23f59 : skin.id === 'royal' ? 0xfff0a1 : skin.glow);
        snowBall.band.material.emissive.setHex(skin.glow);
        snowBall.band.visible = skin.id !== 'classic';
      }

      function updatePetFollowers() {
        for (const petInfo of TOY_PETS) {
          if (state.ownedPets.includes(petInfo.id) && !petFollowers.some(pet => pet.id === petInfo.id)) {
            petFollowers.push(createPetCompanion(THREE, scene, petInfo, petFollowers.length));
          }
        }
      }

      function renderCollection(tab = 'skins') {
        if (!ui.collectionGrid) return;
        ui.collectionTitle.textContent = tab === 'skins' ? 'SNOWBALL SKINS' : 'HATCHABLE TOY PETS';
        updateCoinUI();
        if (tab === 'skins') {
          ui.collectionGrid.innerHTML = SNOW_SKINS.map(skin => {
            const owned = state.ownedSkins.includes(skin.id);
            const equipped = state.skinId === skin.id;
            const action = equipped ? 'EQUIPPED' : owned ? 'EQUIP SKIN' : `UNLOCK • ${skin.cost} ◉`;
            return `<button class="collection-choice${equipped ? ' selected' : ''}${owned ? '' : ' locked'}" data-skin-choice="${skin.id}" type="button"><span class="collection-icon">${skin.icon}</span><span><span class="collection-name">${skin.name}</span><span class="collection-cost">${action}</span></span></button>`;
          }).join('');
          ui.collectionNote.textContent = 'Choose a snowball finish. Mythic Aurora leaves a sparkling star trail.';
        } else {
          ui.collectionGrid.innerHTML = TOY_PETS.map(pet => {
            const owned = state.ownedPets.includes(pet.id);
            return `<button class="collection-choice${owned ? ' selected' : ' locked'}" data-pet-choice="${pet.id}" type="button"><span class="collection-icon">${pet.icon}</span><span><span class="collection-name">${pet.name}</span><span class="collection-cost">${owned ? 'HATCHED • +12% GOLD' : `HATCH • ${pet.cost} ◉`}</span></span></button>`;
          }).join('');
          ui.collectionNote.textContent = 'Hatched pals bounce along beside you. Every pet boosts all gold earnings.';
        }
        ui.collectionModal.dataset.tab = tab;
        for (const button of ui.collectionTabs?.querySelectorAll('[data-collection-tab]') || []) {
          const selected = button.dataset.collectionTab === tab;
          button.classList.toggle('active', selected);
          button.setAttribute('aria-selected', String(selected));
        }
      }

      function onCollectionTabClick(event) {
        const button = event.target.closest?.('[data-collection-tab]');
        if (button) renderCollection(button.dataset.collectionTab);
      }

      function openCollection(tab) {
        if (!ui.collectionModal) return;
        renderCollection(tab);
        ui.collectionModal.classList.add('visible');
        ui.collectionClose?.focus({ preventScroll: true });
      }

      function closeCollection() {
        if (!ui.collectionModal?.classList.contains('visible')) return;
        const tab = ui.collectionModal.dataset.tab;
        ui.collectionModal.classList.remove('visible');
        (tab === 'pets' ? ui.petOpen : ui.skinOpen)?.focus({ preventScroll: true });
      }

      let leaderboardRequest = 0;
      function openLeaderboard() {
        if (!ui.leaderboardModal) return;
        pressedKeys.clear(); joystickTarget.x = joystickTarget.z = 0;
        ui.bestBank.textContent = state.bestBankHaul.toLocaleString();
        ui.leaderboardModal.classList.add('visible');
        ui.leaderboardOpen?.setAttribute('aria-expanded', 'true');
        ui.leaderboardClose?.focus({ preventScroll: true });
        refreshLeaderboard();
      }

      function closeLeaderboard() {
        if (!ui.leaderboardModal?.classList.contains('visible')) return;
        ui.leaderboardModal.classList.remove('visible');
        ui.leaderboardOpen?.setAttribute('aria-expanded', 'false');
        leaderboardRequest++;
        ui.leaderboardOpen?.focus({ preventScroll: true });
      }

      function onLeaderboardBackdropClick(event) {
        if (event.target === ui.leaderboardModal) closeLeaderboard();
      }

      async function refreshLeaderboard() {
        if (!ui.leaderboardList || !ui.leaderboardStatus) return;
        const request = ++leaderboardRequest;
        ui.bestBank.textContent = state.bestBankHaul.toLocaleString();
        ui.leaderboardStatus.textContent = 'FETCHING THE BIGGEST BANKS…';
        ui.leaderboardList.replaceChildren();
        try {
          const fetchTop = window.lib?.getTopNEntriesFromLeaderboard;
          if (typeof fetchTop !== 'function') throw new Error('Global leaderboard is unavailable.');
          const response = await fetchTop(10);
          if (cancelled || request !== leaderboardRequest) return;
          const entries = Array.isArray(response?.entries) ? response.entries.slice(0, 10) : [];
          for (const [index, entry] of entries.entries()) {
            const row = document.createElement('div');
            row.className = 'leaderboard-row'; row.setAttribute('role', 'listitem');
            const rank = document.createElement('span'); rank.className = 'leaderboard-rank'; rank.textContent = String(index + 1);
            const name = document.createElement('span'); name.className = 'leaderboard-name'; name.textContent = String(entry?.username || `SNOWBALLER ${index + 1}`);
            const score = document.createElement('strong'); score.className = 'leaderboard-score'; score.textContent = `${Math.max(0, Math.floor(Number(entry?.score) || 0)).toLocaleString()} G`;
            row.append(rank, name, score); ui.leaderboardList.appendChild(row);
          }
          if (!entries.length) {
            const empty = document.createElement('div'); empty.className = 'leaderboard-empty';
            empty.textContent = 'No bank records yet. Make the first giant haul!'; ui.leaderboardList.appendChild(empty);
          }
          ui.leaderboardStatus.textContent = response?.userRank != null ? `YOUR GLOBAL RANK • #${response.userRank}` : 'TOP 10 • BASE GOLD PER SINGLE BANK';
        } catch (error) {
          if (cancelled || request !== leaderboardRequest) return;
          const unavailable = document.createElement('div'); unavailable.className = 'leaderboard-empty';
          unavailable.textContent = 'The global board is unavailable right now. Your personal best is still saved.';
          ui.leaderboardList.appendChild(unavailable);
          ui.leaderboardStatus.textContent = 'OFFLINE • PERSONAL BEST SAVED';
          window.lib?.log?.(`Leaderboard fetch unavailable: ${error?.message || error}`);
        }
      }

      function recordBankHaul(score) {
        const best = Math.max(0, Math.floor(Number(score) || 0));
        if (!isNewBankBest(best, state.bestBankHaul)) return false;
        state.bestBankHaul = best; state.progressTouched = true;
        saveProgress();
        if (ui.bestBank) ui.bestBank.textContent = best.toLocaleString();
        if (ui.leaderboardOpen) ui.leaderboardOpen.setAttribute('aria-label', `Global leaderboard. Personal best bank ${best} gold.`);
        const submitScore = window.lib?.addPlayerScoreToLeaderboard;
        if (typeof submitScore === 'function') {
          Promise.resolve().then(() => submitScore(best, 10)).then(() => {
            if (ui.leaderboardModal?.classList.contains('visible')) refreshLeaderboard();
          }).catch(error => {
            window.lib?.log?.(`Leaderboard submit unavailable: ${error?.message || error}`);
            if (ui.leaderboardModal?.classList.contains('visible')) ui.leaderboardStatus.textContent = 'SCORE SAVED • BOARD UNAVAILABLE';
          });
        }
        return true;
      }

      function queueShareMoment(moment) {
        if (mode !== 'play') return;
        pendingShareMoment = { ...moment, frames: moment.type === 'launch' ? 1 : 0 };
      }

      function presentShareMoment(moment) {
        if (!ui.shareToast || !ui.sharePreview) return;
        if (!shareCanvas) { shareCanvas = document.createElement('canvas'); shareCanvas.width = 720; shareCanvas.height = 1280; }
        const context = shareCanvas.getContext('2d');
        if (!context) return;
        const width = shareCanvas.width, height = shareCanvas.height;
        try { context.drawImage(renderer.domElement, 0, 0, width, height); }
        catch { context.fillStyle = '#102d4b'; context.fillRect(0, 0, width, height); }
        const shade = context.createLinearGradient(0, 0, 0, height);
        shade.addColorStop(0, 'rgba(4,20,43,.60)'); shade.addColorStop(.48, 'rgba(4,20,43,0)'); shade.addColorStop(1, 'rgba(4,20,43,.86)');
        context.fillStyle = shade; context.fillRect(0, 0, width, height);
        context.direction = locale === 'ar' ? 'rtl' : 'ltr';
        context.textAlign = locale === 'ar' ? 'right' : 'left';
        const pad = 46, anchor = locale === 'ar' ? width - pad : pad;
        context.fillStyle = '#d2f8ff'; context.font = '900 23px system-ui, sans-serif';
        context.fillText('WINTER TOY-BOX', anchor, 86, width - pad * 2);
        context.fillStyle = '#fff0b0'; context.font = '1000 43px system-ui, sans-serif';
        const headline = moment.type === 'launch' ? copy('launchTitle') : copy('bankTitle');
        context.fillText(headline, anchor, height - 154, width - pad * 2);
        context.fillStyle = '#ffffff'; context.font = '800 30px system-ui, sans-serif';
        const stat = moment.type === 'launch' ? copy('size', { size: Number(moment.size || 0).toFixed(1) }) : copy('gold', { amount: new Intl.NumberFormat(locale).format(moment.value || 0) });
        context.fillText(stat, anchor, height - 98, width - pad * 2);
        context.strokeStyle = 'rgba(210,249,255,.58)'; context.lineWidth = 5; context.strokeRect(16, 16, width - 32, height - 32);
        const heading = moment.type === 'launch' ? copy('launchTitle') : copy('bankTitle');
        const detail = moment.type === 'launch' ? copy('launchBody', { name: moment.name || 'BOP' }) : copy('bankBody', { amount: new Intl.NumberFormat(locale).format(moment.value || 0) });
        ui.shareHeading.textContent = heading;
        ui.shareDetail.textContent = detail;
        ui.sharePreview.alt = `${heading} — ${detail}`;
        try { ui.sharePreview.src = shareCanvas.toDataURL('image/png'); } catch { ui.sharePreview.removeAttribute('src'); }
        ui.shareToast.classList.add('visible');
        clearTimeout(shareToastTimer);
        shareToastTimer = window.setTimeout(() => ui.shareToast?.classList.remove('visible'), 9000);
      }

      function processShareMomentAfterRender() {
        if (!pendingShareMoment) return;
        if (pendingShareMoment.frames > 0) { pendingShareMoment.frames--; return; }
        const moment = pendingShareMoment; pendingShareMoment = null;
        presentShareMoment(moment);
      }

      async function shareCurrentMoment() {
        if (!shareCanvas) return;
        const share = window.lib?.share;
        if (typeof share !== 'function') { toast(copy('shareFailed'), 1500); return; }
        try {
          const result = await share({
            title: copy('shareTitle'),
            description: ui.shareHeading?.textContent || copy('shareTitle'),
            text: ui.shareDetail?.textContent || '',
          });
          if (result?.success === false) toast(copy('shareFailed'), 1500);
        } catch (error) {
          window.lib?.log?.(`Share unavailable: ${error?.message || error}`);
          toast(copy('shareFailed'), 1500);
        }
      }

      function chooseSkin(id) {
        const skin = SNOW_SKINS.find(item => item.id === id);
        if (!skin) return;
        if (!state.ownedSkins.includes(id)) {
          if (state.coins < skin.cost) { toast(`NEED ${skin.cost - state.coins} MORE GOLD`); return; }
          changeCoins(-skin.cost, false);
          state.ownedSkins.push(id);
        }
        state.skinId = id; state.progressTouched = true; state.ballBounce = 0.22;
        applySkin(); saveProgress(); renderCollection('skins');
        toast(`${skin.name.toUpperCase()} EQUIPPED`);
      }

      function hatchPet(id) {
        const pet = TOY_PETS.find(item => item.id === id);
        if (!pet) return;
        if (state.ownedPets.includes(id)) { toast(`${pet.name.toUpperCase()} IS YOUR PAL`); return; }
        if (state.coins < pet.cost) { toast(`NEED ${pet.cost - state.coins} MORE GOLD`); return; }
        changeCoins(-pet.cost, false);
        state.ownedPets.push(id); state.progressTouched = true;
        updatePetFollowers(); saveProgress(); renderCollection('pets');
        addSnowBurst(state.x, groundY(state.x, state.z) + 1, state.z, pet.accent, 18, 3.4);
        haptic({ intensity: 0.62, sharpness: 0.7 });
        toast(`${pet.name.toUpperCase()} HATCHED • +12% GOLD`, 1600);
      }

      function updateUpgradePads(dt) {
        if (mode !== 'play') return;
        state.upgradeTimer += dt;
        for (const pad of homeRoot.userData.upgradePads || []) {
          pad.cooldown = Math.max(0, pad.cooldown - dt);
          pad.mesh.scale.y = 1 + Math.sin(elapsed * 4 + pad.phase) * 0.06;
          pad.ring.material.emissiveIntensity = 0.35 + Math.sin(elapsed * 5 + pad.phase) * 0.18;
          const px = homeRoot.position.x + pad.offset.x, pz = homeRoot.position.z + pad.offset.z;
          if (Math.hypot(state.x - px, state.z - pz) > 0.88 || pad.cooldown > 0) continue;
          if (pad.kind === 'magnet' && state.magnetLevel < 6) {
            const cost = upgradeCost('magnet', state.magnetLevel);
            if (state.coins >= cost) {
              changeCoins(-cost, false); state.magnetLevel++; state.progressTouched = true; state.ballBounce = 0.28; updateNextUpgradeHint();
              pad.cooldown = 0.82; saveProgress(); updateCoinUI();
              addSnowBurst(px, groundY(px, pz) + 0.5, pz, 0x8affff, 12, 3.2); haptic({ intensity: 0.48, sharpness: 0.55 });
              toast(`MAGNET RADIUS • LV ${state.magnetLevel}`);
            }
          } else if (pad.kind === 'growth' && state.growthLevel < 6) {
            const cost = upgradeCost('growth', state.growthLevel);
            if (state.coins >= cost) {
              changeCoins(-cost, false); state.growthLevel++; state.progressTouched = true; state.ballBounce = 0.32; updateNextUpgradeHint();
              pad.cooldown = 0.82; saveProgress(); updateCoinUI();
              addSnowBurst(px, groundY(px, pz) + 0.5, pz, 0x9cffdc, 12, 3.2); haptic({ intensity: 0.52, sharpness: 0.6 });
              toast(`GROWTH & SPEED • LV ${state.growthLevel}`);
            }
          } else if (pad.kind === 'prestige' && state.prestige < 12) {
            const cost = upgradeCost('prestige', state.prestige);
            if (state.coins >= cost) {
              state.coins = 0; state.prestige++; state.progressTouched = true; playerCrown.visible = true; updateNextUpgradeHint();
              state.ballBounce = 0.45; pad.cooldown = 1.25; saveProgress(); updateCoinUI();
              addSnowBurst(state.x, groundY(state.x, state.z) + 2, state.z, 0xffd753, 28, 6); addIceShatter(state.x, groundY(state.x, state.z) + 1, state.z, 12);
              haptic({ intensity: 1, sharpness: 1 }); toast(`REBIRTH! GOLD ×${currentCoinMultiplier().toFixed(0)}`, 1900);
            }
          }
        }
      }

      function tossCoins(earned) {
        const origin = homeRoot.position;
        const count = Math.min(28, 8 + Math.ceil(earned / 8));
        for (let i = 0; i < count; i++) {
          const coin = coinsInAir.find(item => !item.active);
          if (!coin) break;
          const slot = coinVisualPool.acquire();
          if (slot < 0) break;
          coin.active = true; coin.slot = slot;
          coin.x = origin.x + (Math.random() - 0.5) * 1.6;
          coin.y = origin.y + 1.0 + Math.random() * 0.8;
          coin.z = origin.z + (Math.random() - 0.5) * 1.6;
          coin.vx = (Math.random() - 0.5) * 5.5; coin.vy = 3.5 + Math.random() * 5; coin.vz = (Math.random() - 0.5) * 5.5;
          coin.life = 1.6 + Math.random() * 0.3; coin.age = 0;
          coin.rx = Math.PI / 2 + Math.random() * 0.5; coin.ry = Math.random() * Math.PI; coin.rz = Math.random() * Math.PI; coin.scale = 1;
          coinVisualPool.set(slot, coin.x, coin.y, coin.z, coin.rx, coin.ry, coin.rz, coin.scale);
        }
      }

      function updateNextUpgradeHint() {
        if (mode !== 'play' || !ui.status) return;
        const offer = nextUpgradeOffer(state.coins, { magnet: state.magnetLevel, growth: state.growthLevel, prestige: state.prestige });
        ui.status.textContent = offer ? `${offer.affordable ? 'READY' : 'NEXT'} ${offer.kind.toUpperCase()} • ${offer.cost} GOLD` : 'ALL UPGRADES MAXED';
      }

      function bankNow() {
        const result = bankSnowball(state.size, 0);
        if (!result.earned) return;
        const earned = Math.round(result.earned * currentCoinMultiplier());
        const newBankRecord = recordBankHaul(result.earned);
        if (newBankRecord) queueShareMoment({ type: 'bank', value: result.earned, size: state.size });
        const firstTutorialBank = state.firstRunTutorialActive && !state.onboardingV3Banked;
        if (firstTutorialBank) {
          state.onboardingV3Banked = true; state.progressTouched = true; saveProgress();
          guideTargetTimer = 0; guideTarget = null;
          if (state.onboardingV3Launched) finishFirstRunTutorial();
        }
        changeCoins(earned);
        setSnowSize(result.size);
        state.clearToysAfterFrame = true;
        if (firstTutorialBank) {
          for (let i = 0; i < 2; i++) {
            const pickup = pickups[i];
            pickup.x = state.x + 0.18 + i * 0.28; pickup.z = state.z - 0.95 - i * 0.34;
            pickup.tutorial = true; pickup.active = true; pickup.respawn = 0; pickup.grow = 1;
            pickup.group.position.set(pickup.x, groundY(pickup.x, pickup.z) + 0.25, pickup.z); pickup.group.visible = true;
            pickup.shadow.position.set(pickup.x, groundY(pickup.x, pickup.z) + 0.045, pickup.z); pickup.shadow.visible = true;
          }
          updatePickupInstances(THREE, pickups, pickupRoot.userData.pickupInstancing);
        }
        updateNextUpgradeHint();
        playChime(state.size, true);
        haptic({ intensity: 0.85, sharpness: 0.9 });
        tossCoins(earned);
        if (firstTutorialBank) toast(copy('regrow'), 2600);
        else toast(newBankRecord ? `✦ +${earned} GOLD • NEW BANK BEST ${result.earned}` : `✦ +${earned} GOLD ✦`, newBankRecord ? 2200 : 1700);
      }

      function addSnowBurst(x, y, z, color, count = 7, power = 3.5) {
        if (!effectVisible(x, y, z)) return;
        for (let i = 0; i < count; i++) {
          const p = particles.items[particles.next++ % particles.items.length];
          p.mesh.visible = true;
          p.mesh.position.set(x, y, z);
          const spread = 0.6 + Math.random() * 0.7;
          p.mesh.scale.setScalar(0.07 + Math.random() * 0.12);
          p.mesh.material.color.set(color);
          p.mesh.material.opacity = 0.95;
          p.vx = (Math.random() - 0.5) * power * spread;
          p.vy = 0.6 + Math.random() * power;
          p.vz = (Math.random() - 0.5) * power * spread;
          p.life = 0.5 + Math.random() * 0.45;
          p.maxLife = p.life;
        }
      }

      function consumePickup(pickup) {
        if (!pickup.active) return false;
        pickup.active = false;
        pickup.grow = 0;
        pickup.respawn = 8 + Math.random() * 4;
        pickup.group.visible = false;
        pickup.shadow.visible = false;
        return true;
      }

      function emitShardParticles(pool, x, y, z, count, color, power = 3) {
        if (!effectVisible(x, y, z)) return;
        for (let i = 0; i < count; i++) {
          const shard = pool.items[pool.next++ % pool.items.length];
          shard.mesh.visible = true;
          shard.mesh.position.set(x, y, z);
          const scale = 0.08 + Math.random() * 0.14;
          shard.mesh.scale.set(scale, scale * (1.15 + Math.random()), scale);
          shard.mesh.rotation.set(Math.random() * 3, Math.random() * 3, Math.random() * 3);
          shard.mesh.material.color.setHex(color);
          shard.mesh.material.opacity = 0.95;
          shard.vx = (Math.random() - 0.5) * power;
          shard.vy = 0.8 + Math.random() * power;
          shard.vz = (Math.random() - 0.5) * power;
          shard.life = 0.42 + Math.random() * 0.44; shard.maxLife = shard.life;
        }
      }

      function addIceShatter(x, y, z, count = 14) {
        emitShardParticles(iceShards, x, y, z, count, 0xa8f7ff, 4.8);
        addSnowBurst(x, y, z, 0xcaffff, Math.ceil(count * 0.6), 4.1);
        state.hitStopTimer = Math.max(state.hitStopTimer, 0.05);
        state.cameraShakeTimer = Math.max(state.cameraShakeTimer, 0.25);
        state.cameraShakeStrength = Math.max(state.cameraShakeStrength, 0.19);
      }

      function revealSnowToy() {
        state.snowPilesGathered++;
        if (state.snowPilesGathered % 3 !== 0) return;
        const toy = snowballToys[Math.floor(state.snowPilesGathered / 3) - 1];
        if (toy) { toy.visible = true; toy.scale.setScalar(1); }
      }

      function clearSnowToys() {
        state.snowPilesGathered = 0;
        state.clearToysAfterFrame = false;
        for (const toy of snowballToys) toy.visible = false;
      }

      function addSnowGatherSpray(x, y, z, count = 7) {
        if (!effectVisible(x, y, z)) return;
        const dx = playerBallX - x, dy = playerBallGround + state.ballRadius - y, dz = playerBallZ - z;
        const length = Math.max(0.1, Math.hypot(dx, dy, dz));
        for (let i = 0; i < count; i++) {
          const particle = particles.items[particles.next++ % particles.items.length];
          particle.mesh.visible = true; particle.mesh.position.set(x + (Math.random() - 0.5) * 0.45, y + Math.random() * 0.35, z + (Math.random() - 0.5) * 0.45);
          particle.mesh.scale.setScalar(0.035 + Math.random() * 0.04); particle.mesh.material.color.setHex(i % 3 ? 0xf5ffff : 0x9df3ff); particle.mesh.material.opacity = 0.9;
          const speed = 2.6 + Math.random() * 2.3;
          particle.vx = dx / length * speed + (Math.random() - 0.5) * 0.5;
          particle.vy = dy / length * speed + 0.6 + Math.random() * 0.6;
          particle.vz = dz / length * speed + (Math.random() - 0.5) * 0.5;
          particle.life = 0.28 + Math.random() * 0.15; particle.maxLife = particle.life;
        }
      }

      function collectPickup(pickup) {
        if (!consumePickup(pickup)) return;
        revealSnowToy();
        setSnowSize(growSnowball(state.size, values.snowGrowth * growthMultiplier(state.growthLevel)));
        state.ballBounce = 0.24;
        state.pickupFlash = 0.28;
        lastPickupAt = elapsed;
        addSnowBurst(pickup.x, groundY(pickup.x, pickup.z) + 0.35, pickup.z, pickup.crystal ? 0x9ffcff : 0xf4fdff, 9, 4.5);
        addSnowGatherSpray(pickup.x, groundY(pickup.x, pickup.z) + 0.35, pickup.z);
        playCrunch(state.size);
        playChime(state.size);
        haptic({ intensity: 0.28, sharpness: 0.38 });
        if (elapsed - toastCooldown > 2.8) {
          toast(state.size >= 14.7 ? '❄ MAXIMUM SNOWBALL!' : '❄ SNOWBALL GROWING', 950);
          toastCooldown = elapsed;
        }
        if (!homeHintShown && state.size >= 5) {
          homeHintShown = true;
          toast(copy('bank'), 2200);
        }
        if (state.firstRunTutorialActive && state.onboardingV3Banked && !state.tutorialLaunchPromptShown && state.size >= 0.85) {
          state.tutorialLaunchPromptShown = true;
          toast(copy('bowl'), 2500);
        }
      }

      function dropRivalCoins(rival) {
        const amount = coinDropAmount(rival.coins);
        rival.coins -= amount;
        if (amount <= 0) return;
        const pieces = Math.min(9, Math.max(1, Math.ceil(amount / 11)));
        for (let i = 0; i < pieces; i++) {
          const value = Math.floor(amount / pieces) + (i < amount % pieces ? 1 : 0);
          const angle = (i / pieces) * Math.PI * 2 + Math.random() * 0.25;
          const spread = 0.48 + Math.random() * 0.95;
          const x = rival.x + Math.cos(angle) * spread;
          const z = rival.z + Math.sin(angle) * spread;
          const coin = droppedCoinPickups.find(item => !item.active);
          if (!coin) break;
          const slot = coinVisualPool.acquire();
          if (slot < 0) break;
          coin.active = true; coin.slot = slot; coin.x = x; coin.z = z; coin.value = value; coin.life = 48; coin.phase = Math.random() * 6; coin.ry = Math.random() * 0.5;
          coinVisualPool.set(slot, x, groundY(x, z) + 0.3 + Math.random() * 0.18, z, Math.PI / 2, coin.ry, angle, 1);
        }
      }

      function animateHudText(element, value) {
        if (!element || element.textContent === value) return;
        element.textContent = value;
        element.classList.remove('tick'); void element.offsetWidth; element.classList.add('tick');
      }

      function updateRaceBoard() {
        if (!ui.raceRank || !ui.raceRows) return;
        const standing = rankRace([
          { id: 'player', name: 'YOU', coins: state.coins },
          ...rivals.map(rival => ({ id: rival.id, name: rival.name, coins: rival.coins })),
        ]);
        animateHudText(ui.raceRank, `#${standing.rank} / ${standing.sorted.length}`);
        if (standing.nextRival) {
          animateHudText(ui.raceTarget, `+${standing.coinsToPass} ◉ TO PASS ${standing.nextRival.name}`);
        } else {
          animateHudText(ui.raceTarget, `LEAD BY ${standing.lead} ◉`);
        }
        ui.raceRows.innerHTML = standing.sorted.slice(0, 3).map((entry, index) =>
          `<div class="race-row${entry.id === 'player' ? ' you' : ''}"><span class="race-medal">${index + 1}</span><span>${entry.name}</span><span class="race-score">${entry.coins} ◉</span></div>`
        ).join('');
      }

      function updateAbilityHud() {
        const dashReady = state.dashCooldown <= 0;
        const frostReady = state.frostCooldown <= 0;
        if (ui.boostButton) {
          ui.boostButton.disabled = !dashReady;
          ui.boostButton.style.setProperty('--cooldown-angle', `${dashReady ? 360 : 360 * (1 - state.dashCooldown / 5)}deg`);
          ui.boostCount.textContent = dashReady ? '' : `${Math.ceil(state.dashCooldown)}`;
        }
        if (ui.frostButton) {
          ui.frostButton.disabled = !frostReady;
          ui.frostButton.style.setProperty('--cooldown-angle', `${frostReady ? 360 : 360 * (1 - state.frostCooldown / 8)}deg`);
          ui.frostCount.textContent = frostReady ? '' : `${Math.ceil(state.frostCooldown)}`;
        }
      }

      function activateBoost() {
        if (mode !== 'play' || state.dashCooldown > 0) return;
        state.dashTimer = 0.82;
        state.dashCooldown = 5;
        state.dashDirection = { x: state.faceX, z: state.faceZ };
        state.boostTrailClock = 0;
        haptic({ intensity: 0.62, sharpness: 0.72 });
        addSnowBurst(playerBallX, playerBallGround + 0.45, playerBallZ, 0x86f7ff, 12, 4.2);
      }

      function activateFrost() {
        if (mode !== 'play' || state.frostCooldown > 0) return;
        state.frostCooldown = 8;
        const direction = Math.hypot(state.faceX, state.faceZ) > 0.1 ? { x: state.faceX, z: state.faceZ } : { x: 0, z: -1 };
        const startX = playerBallX + direction.x * 0.65;
        const startZ = playerBallZ + direction.z * 0.65;
        const blast = frostBlasts.find(item => !item.active);
        if (!blast) return;
        blast.active = true; blast.x = startX; blast.z = startZ; blast.dirX = direction.x; blast.dirZ = direction.z;
        blast.age = 0; blast.life = 1.45; blast.hit.clear(); blast.group.visible = true; blast.group.scale.setScalar(1);
        blast.group.position.set(startX, groundY(startX, startZ) + 1.15, startZ);
        spawnGroundRing(groundRings, startX, startZ, groundY(startX, startZ), 0x72ecff, 2.15, 0.64);
        addSnowBurst(startX, playerBallGround + 0.8, startZ, 0xaafaff, 10, 3.8);
        haptic({ intensity: 0.45, sharpness: 0.55 });
      }

      function freezeRival(rival) {
        if (rival.status !== 'active') return;
        rival.freezeTimer = 2.5;
        rival.freezeMesh.visible = true;
        rival.ballBounce = 0.28;
        const freezeX = rival.x + rival.faceX * (rival.radius + 0.48);
        const freezeZ = rival.z + rival.faceZ * (rival.radius + 0.48);
        addIceShatter(freezeX, groundY(freezeX, freezeZ) + rival.radius, freezeZ, 18);
        spawnGroundRing(groundRings, rival.x, rival.z, groundY(rival.x, rival.z), 0x90f5ff, 2.6, 0.82);
        addSnowBurst(rival.x, groundY(rival.x, rival.z) + 1, rival.z, 0x9ef9ff, 12, 3.4);
        playIceCrack();
        haptic({ intensity: 0.72, sharpness: 0.76 });
      }

      function allInput() {
        const keyboard = keyboardMoveInput(pressedKeys);
        const screenX = clamp(joystickInput.x + keyboard.x, -1, 1);
        const screenY = clamp(joystickInput.z + keyboard.z, -1, 1);
        const strength = Math.hypot(screenX, screenY);
        cameraInputActive = strength > 0.025;
        if (state.dashTimer > 0 && strength < 0.12) return { x: state.dashDirection.x, z: state.dashDirection.z };
        return cameraRelativeInput(screenX, screenY, cameraYaw);
      }

      function updateRivals(dt) {
        aiPlayerTarget.x = playerBallX; aiPlayerTarget.z = playerBallZ;
        aiPlayerTarget.size = state.size; aiPlayerTarget.speed = playerActualSpeed;
        for (const rival of rivals) {
          rival.hitCooldown = Math.max(0, rival.hitCooldown - dt);
          if (rival.status === 'gone') {
            rival.respawnTimer -= dt;
            if (rival.respawnTimer <= 0) {
              rival.status = 'active';
              rival.x = rival.startX; rival.z = rival.startZ;
              rival.vx = 0; rival.vz = 0; rival.flightY = 0;
              rival.avatar.group.visible = true; rival.snow.mesh.visible = true; rival.avatar.shadow.visible = true; rival.snow.shadow.visible = true;
              rival.targetTimer = 0; rival.hitCooldown = 1.5;
              addSnowBurst(rival.x, groundY(rival.x, rival.z) + 0.8, rival.z, rival.palette.accent, 8, 2.6);
            }
          } else if (rival.status === 'flying') {
            rival.flightAge += dt;
            rival.flightVy -= 11.8 * dt;
            rival.flightY += rival.flightVy * dt;
            rival.x += rival.flightVx * dt;
            rival.z += rival.flightVz * dt;
            rival.avatar.group.position.set(rival.x, groundY(clamp(rival.x, -24, 24), clamp(rival.z, -24, 24)) + Math.max(-2, rival.flightY), rival.z);
            rival.avatar.group.rotation.z += dt * 10.5 * Math.sign(rival.flightVx || 1);
            rival.avatar.group.rotation.x += dt * 8;
            const radius = rival.radius;
            rival.snow.mesh.position.set(rival.x + rival.faceX * (radius + 0.48), rival.avatar.group.position.y + radius + 0.55 + Math.max(0, rival.flightY), rival.z + rival.faceZ * (radius + 0.48));
            rival.snow.mesh.rotation.x += dt * 11;
            rival.snow.mesh.rotation.z += dt * 7;
            if (Math.abs(rival.x) > 25.4 || Math.abs(rival.z) > 25.4 || rival.flightY < -1.8 || rival.flightAge > 1.8) {
              rival.status = 'gone'; rival.respawnTimer = 1.15;
              rival.avatar.group.visible = false; rival.snow.mesh.visible = false; rival.avatar.shadow.visible = false; rival.snow.shadow.visible = false;
              if (rival.freezeMesh) rival.freezeMesh.visible = false;
              addSnowBurst(clamp(rival.x, -24, 24), groundY(clamp(rival.x, -24, 24), clamp(rival.z, -24, 24)) + 0.5, clamp(rival.z, -24, 24), 0xf3ffff, 12, 5.2);
            }
          } else {
            if (rival.freezeTimer > 0) {
              rival.freezeTimer = Math.max(0, rival.freezeTimer - dt);
              rival.vx *= Math.exp(-10 * dt); rival.vz *= Math.exp(-10 * dt);
              if (rival.freezeTimer === 0 && rival.freezeMesh) {
                rival.freezeMesh.visible = false;
                emitShardParticles(iceShards, rival.x, groundY(rival.x, rival.z) + rival.radius, rival.z, 12, 0x9ef3ff, 3.1);
                addSnowBurst(rival.x, groundY(rival.x, rival.z) + 0.8, rival.z, 0xbafaff, 8, 2.3);
                playIceCrack();
              }
            } else {
              rival.targetTimer -= dt;
              if (rival.targetTimer <= 0 || !rival.goal) {
                rival.targetTimer = state.avalancheActive ? 0.17 + (1 - rival.skill) * 0.08 : 0.22 + (1 - rival.skill) * 0.12;
                if (state.firstRunTutorialActive && rival.id === tutorialRivalId) {
                  const wobble = elapsed * 0.82;
                  rival.goal = { x: rival.startX + Math.sin(wobble) * 0.32, z: rival.startZ + Math.cos(wobble * 0.72) * 0.24 };
                  rival.returning = false;
                } else {
                  const homeDistance = Math.hypot(homeRoot.position.x - rival.x, homeRoot.position.z - rival.z);
                  rival.returning = rival.size >= rivalBankThreshold(homeDistance, rival.coins, state.coins, rival.skill);
                  if (rival.returning) rival.goal = { x: homeRoot.position.x, z: homeRoot.position.z };
                  else if (state.avalancheActive) {
                    const prize = chooseCompetitiveTarget(rival, eventPiles, rivals, aiPlayerTarget, rival.goal, elapsed);
                    if (prize) rival.goal = { x: prize.x, z: prize.z };
                    else {
                      const angle = elapsed * 0.75 + rival.index * 2.4;
                      const radius = 2.5 + (rival.index % 3) * 1.7;
                      rival.goal = { x: summitRoot.position.x + Math.cos(angle) * radius, z: summitRoot.position.z + Math.sin(angle) * radius };
                    }
                  } else {
                    const pickup = chooseCompetitiveTarget(rival, pickups, rivals, aiPlayerTarget, rival.goal, elapsed, state.firstRunTutorialActive ? 20 : 6);
                    rival.goal = pickup ? { x: pickup.x, z: pickup.z } : { x: Math.sin(elapsed + rival.index) * 18, z: Math.cos(elapsed * 0.8 + rival.index) * 18 };
                  }
                }
              }
              const dx = rival.goal.x - rival.x, dz = rival.goal.z - rival.z;
              const distance = Math.hypot(dx, dz);
              const nudge = distance > 0.5 ? 1 : 0;
              const target = distance > 0.4 ? { x: dx / distance, z: dz / distance } : { x: 0, z: 0 };
              const onIce = rival.x > 4 && rival.x < 23 && rival.z > 4 && rival.z < 23;
              const move = movePlayer({ x: rival.x, z: rival.z }, { x: rival.vx, z: rival.vz }, target, dt, rival.speed * (onIce ? 1.35 : 1), onIce, 1.45);
              rival.x = clamp(move.position.x, -23.7, 23.7); rival.z = clamp(move.position.z, -23.7, 23.7);
              rival.vx = move.velocity.x; rival.vz = move.velocity.z;
              const speed = Math.hypot(rival.vx, rival.vz);
              if (speed > 0.18) {
                const turnBlend = Math.min(1, dt * (10 + rival.skill * 2.5));
                rival.faceX = lerp(rival.faceX, rival.vx / speed, turnBlend);
                rival.faceZ = lerp(rival.faceZ, rival.vz / speed, turnBlend);
              }
              rival.walkTime += dt * speed * 2.3;
              const rivalMoveBlend = Math.min(1, speed / 2.5);
              for (let armIndex = 0; armIndex < rival.avatar.arms.length; armIndex++) {
                const arm = rival.avatar.arms[armIndex];
                arm.rotation.z = arm.userData.restZ + Math.sin(rival.walkTime + armIndex * Math.PI) * (0.29 * rivalMoveBlend + 0.028 * (1 - rivalMoveBlend) * Math.sin(elapsed * 1.6 + rival.index));
              }
              rival.avatar.scarfTail.rotation.z = rival.avatar.scarfTail.userData.restZ + Math.sin(elapsed * 2.1 + rival.walkTime) * (0.025 + rivalMoveBlend * 0.12);
              rival.avatar.pom.position.y = 2.3 + Math.sin(elapsed * 2.8 + rival.walkTime) * (0.018 + rivalMoveBlend * 0.04);
              rival.avatar.leftFoot.position.y = 0.18 + Math.max(0, Math.sin(rival.walkTime)) * 0.1 * Math.min(1, speed / 2.5);
              rival.avatar.rightFoot.position.y = 0.18 + Math.max(0, Math.sin(rival.walkTime + Math.PI)) * 0.1 * Math.min(1, speed / 2.5);
              if (rival.returning && distance < 3.5 + rival.radius * 0.25) {
                const earned = Math.max(1, Math.round(rival.size * 9));
                rival.coins += earned; rival.size = 0.5; rival.returning = false; rival.targetTimer = 0;
                addSnowBurst(homeRoot.position.x, homeRoot.position.y + 1, homeRoot.position.z, rival.palette.accent, 5, 2.1);
              }
              for (const pickup of pickups) {
                if (!pickup.active || (pickup.tutorial && elapsed < (state.firstRunTutorialActive ? 20 : 6))) continue;
                const ballX = rival.x + rival.faceX * (rival.radius + 0.48);
                const ballZ = rival.z + rival.faceZ * (rival.radius + 0.48);
                const px = pickup.x - ballX, pz = pickup.z - ballZ;
                if (px * px + pz * pz < (rival.radius + 0.76) ** 2) {
                  if (consumePickup(pickup)) {
                    rival.size = growSnowball(rival.size, values.snowGrowth);
                    rival.ballBounce = 0.25;
                    rival.targetTimer = 0;
                    addSnowBurst(pickup.x, groundY(pickup.x, pickup.z) + 0.3, pickup.z, rival.palette.accent, 3, 1.7);
                  }
                  break;
                }
              }
              if (state.avalancheActive) {
                for (const pile of eventPiles) {
                  if (!pile.active || !pile.landed || pile.taken) continue;
                  const ballX = rival.x + rival.faceX * (rival.radius + 0.48);
                  const ballZ = rival.z + rival.faceZ * (rival.radius + 0.48);
                  if (Math.hypot(pile.x - ballX, pile.z - ballZ) < rival.radius + pile.radius + 0.9) {
                    collectAvalanchePile(pile, rival); break;
                  }
                }
              }
            }
            const ground = groundY(rival.x, rival.z);
            rival.radius = lerp(rival.radius, ballRadius(rival.size), 1 - Math.exp(-7 * dt));
            rival.ballBounce = Math.max(0, rival.ballBounce - dt * 1.8);
            const rivalSquash = rival.ballBounce > 0 ? Math.sin((rival.ballBounce / 0.42) * Math.PI) * 0.12 : Math.sin(rival.walkTime * 0.7) * Math.min(1, Math.hypot(rival.vx, rival.vz) / 4) * 0.035;
            rival.avatar.group.position.set(rival.x, ground + (rival.flightY || 0) + Math.max(0, rival.ballBounce) * 0.18, rival.z);
            rival.avatar.group.scale.set(1 - rivalSquash * 0.35, 1 + rivalSquash, 1 - rivalSquash * 0.35);
            rival.avatar.group.rotation.y = Math.atan2(rival.faceX, rival.faceZ);
            rival.avatar.group.rotation.x = 0; rival.avatar.group.rotation.z = 0;
            const ballX = rival.x + rival.faceX * (rival.radius + 0.48);
            const ballZ = rival.z + rival.faceZ * (rival.radius + 0.48);
            const rivalBallStretch = rival.ballBounce > 0 ? Math.sin((rival.ballBounce / 0.42) * Math.PI) * 0.08 : 0;
            rival.snow.mesh.scale.set(rival.radius * (1 + rivalBallStretch * 0.5), rival.radius * (1 - rivalBallStretch), rival.radius * (1 + rivalBallStretch * 0.5));
            rival.snow.mesh.position.set(ballX, groundY(ballX, ballZ) + rival.radius, ballZ);
            rival.snow.mesh.rotation.x += Math.hypot(rival.vx, rival.vz) * dt * rival.faceZ / Math.max(0.4, rival.radius);
            rival.snow.mesh.rotation.z -= Math.hypot(rival.vx, rival.vz) * dt * rival.faceX / Math.max(0.4, rival.radius);
            rival.avatar.shadow.position.set(rival.x, ground + 0.04, rival.z);
            rival.snow.shadow.position.set(ballX, groundY(ballX, ballZ) + 0.04, ballZ);
            rival.snow.shadow.scale.set(rival.radius * 1.2, rival.radius * 0.95, 1);
            if (rival.freezeMesh) {
              rival.freezeMesh.position.set(ballX, groundY(ballX, ballZ) + rival.radius, ballZ);
              const size = rival.radius * 2 + 0.5;
              rival.freezeMesh.scale.set(size, size * 1.2, size);
              rival.freezeMesh.visible = rival.freezeTimer > 0;
            }
          }
        }

        const launch = (rival, sourceX, sourceZ, playerLaunch = false) => {
          if (rival.status !== 'active') return;
          dropRivalCoins(rival);
          const awayX = rival.x - sourceX, awayZ = rival.z - sourceZ;
          const awayLength = Math.max(0.001, Math.hypot(awayX, awayZ));
          const radialLength = Math.max(0.001, Math.hypot(rival.x, rival.z));
          const dirX = awayX / awayLength * 0.58 + rival.x / radialLength * 0.42;
          const dirZ = awayZ / awayLength * 0.58 + rival.z / radialLength * 0.42;
          const dirLength = Math.max(0.001, Math.hypot(dirX, dirZ));
          rival.status = 'flying'; rival.flightAge = 0; rival.flightY = 0;
          rival.flightVx = dirX / dirLength * 12.5; rival.flightVy = 9.2; rival.flightVz = dirZ / dirLength * 12.5;
          rival.hitCooldown = 2.5; rival.freezeTimer = 0; rival.ballBounce = 0.4;
          if (rival.freezeMesh) rival.freezeMesh.visible = false;
          addIceShatter(rival.x + rival.faceX * rival.radius, groundY(rival.x, rival.z) + rival.radius, rival.z + rival.faceZ * rival.radius, 22);
          addSnowBurst(rival.x, groundY(rival.x, rival.z) + 0.7, rival.z, 0xffffff, 18, 6);
          haptic({ intensity: 0.78, sharpness: 0.72 });
          spawnGroundRing(groundRings, rival.x, rival.z, groundY(rival.x, rival.z), 0xffffff, 3.5, 0.82);
          emitShardParticles(starParticles, rival.x, groundY(rival.x, rival.z) + rival.radius, rival.z, 7, 0xffef9a, 2.8);
          state.hitStopTimer = Math.max(state.hitStopTimer, 0.055);
          state.slowMoTimer = Math.max(state.slowMoTimer, 0.48);
          playLaunchSound();
          if (playerLaunch) {
            queueShareMoment({ type: 'launch', name: rival.name, size: state.size });
            if (state.firstRunTutorialActive) {
              state.onboardingV3Launched = true; state.progressTouched = true; saveProgress();
              if (state.onboardingV3Banked) finishFirstRunTutorial();
            }
          }
        };

        // The player's rolling boulder can bowl over a smaller rival; heavier rivals can also clash with one another.
        if (playerActualSpeed > 2.2) {
          for (const rival of rivals) {
            if (rival.status !== 'active' || rival.freezeTimer > 0 || rival.hitCooldown > 0 || !canRivalRam(state.size, rival.size)) continue;
            const rivalBallX = rival.x + rival.faceX * (rival.radius + 0.48);
            const rivalBallZ = rival.z + rival.faceZ * (rival.radius + 0.48);
            if (Math.hypot(playerBallX - rivalBallX, playerBallZ - rivalBallZ) < state.ballRadius + rival.radius + 0.62) launch(rival, playerBallX, playerBallZ, true);
          }
        }
        for (let i = 0; i < rivals.length; i++) for (let j = i + 1; j < rivals.length; j++) {
          const a = rivals[i], b = rivals[j];
          if (a.status !== 'active' || b.status !== 'active' || a.freezeTimer > 0 || b.freezeTimer > 0) continue;
          const aSpeed = Math.hypot(a.vx, a.vz), bSpeed = Math.hypot(b.vx, b.vz);
          const ax = a.x + a.faceX * (a.radius + 0.48), az = a.z + a.faceZ * (a.radius + 0.48);
          const bx = b.x + b.faceX * (b.radius + 0.48), bz = b.z + b.faceZ * (b.radius + 0.48);
          if (aSpeed > 2.6 && a.hitCooldown <= 0 && canRivalRam(a.size, b.size) && Math.hypot(ax - bx, az - bz) < a.radius + b.radius + 0.45) launch(b, ax, az);
          else if (bSpeed > 2.6 && b.hitCooldown <= 0 && canRivalRam(b.size, a.size) && Math.hypot(ax - bx, az - bz) < a.radius + b.radius + 0.45) launch(a, bx, bz);
        }
      }

      function updateDroppedCoins(dt) {
        for (const coin of droppedCoinPickups) {
          if (!coin.active) continue;
          coin.life -= dt; coin.phase += dt; coin.ry += dt * 2.8;
          const visualY = groundY(coin.x, coin.z) + 0.28 + Math.sin(coin.phase * 3) * 0.08;
          coinVisualPool.set(coin.slot, coin.x, visualY, coin.z, Math.PI / 2, coin.ry, coin.phase * 1.4, 1);
          const magnetDX = coin.x - playerBallX, magnetDZ = coin.z - playerBallZ;
          const magnetRadius = magnetPullRadius(state.magnetLevel);
          if (magnetRadius > 0 && Math.hypot(magnetDX, magnetDZ) < magnetRadius) {
            const pull = clamp(dt * (1.8 + state.magnetLevel * 1.4), 0, 0.25);
            coin.x = lerp(coin.x, playerBallX, pull); coin.z = lerp(coin.z, playerBallZ, pull);
          }
          if (Math.hypot(coin.x - playerBallX, coin.z - playerBallZ) < state.ballRadius + 0.92) {
            awardCoins(coin.value);
            coin.active = false; coinVisualPool.release(coin.slot); coin.slot = -1;
            addSnowBurst(coin.x, groundY(coin.x, coin.z) + 0.3, coin.z, 0xffd348, 8, 2.6);
            haptic({ intensity: 0.48, sharpness: 0.65 });
          } else if (coin.life <= 0) {
            coin.active = false; coinVisualPool.release(coin.slot); coin.slot = -1;
          }
        }
      }

      function updateFrostBlasts(dt) {
        for (const blast of frostBlasts) {
          if (!blast.active) continue;
          blast.age += dt; blast.life -= dt;
          blast.x += blast.dirX * 17 * dt; blast.z += blast.dirZ * 17 * dt;
          blast.group.position.set(blast.x, groundY(blast.x, blast.z) + 1.15, blast.z);
          blast.group.rotation.y += dt * 4;
          blast.group.scale.setScalar(0.82 + Math.sin(blast.age * 9) * 0.12 + blast.age * 0.24);
          for (const rival of rivals) {
            if (blast.hit.has(rival.id) || rival.status !== 'active') continue;
            const dx = rival.x + rival.faceX * (rival.radius + 0.48) - blast.x;
            const dz = rival.z + rival.faceZ * (rival.radius + 0.48) - blast.z;
            const forward = dx * blast.dirX + dz * blast.dirZ;
            const lateral = Math.abs(dx * -blast.dirZ + dz * blast.dirX);
            if (forward > -1.0 && forward < 1.5 + rival.radius && lateral < 1.55 + rival.radius) {
              blast.hit.add(rival.id); freezeRival(rival);
            }
          }
          if (blast.life <= 0 || Math.abs(blast.x) > 26 || Math.abs(blast.z) > 26) {
            blast.active = false; blast.group.visible = false;
          }
        }
      }

      function spawnAvalanchePile() {
        const pile = eventPiles.find(item => !item.active);
        if (!pile) return;
        const angle = Math.random() * Math.PI * 2;
        const spread = 1.2 + Math.sqrt(Math.random()) * 6.2;
        pile.x = summitRoot.position.x + Math.cos(angle) * spread;
        pile.z = summitRoot.position.z + Math.sin(angle) * spread;
        pile.scale = 0.9 + Math.random() * 0.5;
        pile.floor = groundY(pile.x, pile.z); pile.y = pile.floor + 13 + Math.random() * 5;
        pile.vy = 0; pile.rx = 0; pile.ry = 0; pile.rz = 0; pile.landed = false; pile.taken = false; pile.active = true; pile.sparkTimer = 0;
        pile.radius = pile.scale; pile.life = 16; pile.phase = Math.random() * 8;
      }

      function collectAvalanchePile(pile, rival = null) {
        if (pile.taken) return;
        pile.taken = true; pile.active = false;
        if (rival) {
          rival.size = growSnowball(rival.size, 0.48, 15); rival.coins += 22; rival.ballBounce = 0.42; rival.targetTimer = 0;
          addSnowBurst(pile.x, pile.floor + 0.7, pile.z, rival.palette.accent, 10, 3.2);
        } else {
          revealSnowToy();
          setSnowSize(growSnowball(state.size, 0.48 * growthMultiplier(state.growthLevel), 15));
          state.ballBounce = 0.4;
          const earned = awardCoins(24);
          addSnowBurst(pile.x, pile.floor + 0.7, pile.z, 0xffd34f, 18, 4.8);
          addIceShatter(pile.x, pile.floor + 0.65, pile.z, 9);
          toast(`GOLDEN AVALANCHE • +${earned}`, 1100);
        }
      }

      function updateWorldEvent(dt) {
        if (mode !== 'play') return;
        if (!state.avalancheActive && avalancheActiveAt(elapsed)) {
          state.avalancheActive = true;
          state.avalancheEndsAt = elapsed + (30 - ((elapsed - 90) % 90));
          state.avalancheSpawnTimer = 0;
          ui.eventBanner?.classList.add('active');
          playAvalancheRumble();
          haptic({ intensity: 0.32, sharpness: 0.4 });
        }
        if (state.avalancheActive && !avalancheActiveAt(elapsed)) {
          state.avalancheActive = false;
          ui.eventBanner?.classList.remove('active');
        }
        if (state.avalancheActive) {
          const remainingSeconds = Math.ceil(state.avalancheEndsAt - elapsed);
          if (remainingSeconds !== displayedAvalancheSeconds) {
            displayedAvalancheSeconds = remainingSeconds;
            ui.eventCountdown.textContent = `${remainingSeconds} • SUMMIT SNOWFALL`;
          }
          state.avalancheSpawnTimer -= dt;
          if (state.avalancheSpawnTimer <= 0) { spawnAvalanchePile(); state.avalancheSpawnTimer = 0.78; }
        }
        for (const pile of eventPiles) {
          if (!pile.active) continue;
          if (!pile.landed) {
            pile.vy -= 17 * dt; pile.y += pile.vy * dt;
            pile.rx += dt * 1.6; pile.rz += dt * 1.1;
            pile.sparkTimer -= dt;
            if (pile.sparkTimer <= 0) { pile.sparkTimer = 0.09; emitShardParticles(starParticles, pile.x, pile.y, pile.z, 2, 0xffd466, 0.8); }
            if (pile.y <= pile.floor + pile.radius) {
              pile.y = pile.floor + pile.radius; pile.vy = 0; pile.landed = true;
              addSnowBurst(pile.x, pile.floor + 0.5, pile.z, 0xffdf70, 10, 4.2);
              state.cameraShakeTimer = Math.max(state.cameraShakeTimer, 0.1);
            }
          } else {
            pile.life -= dt; pile.phase += dt;
            const magnetRadius = magnetPullRadius(state.magnetLevel);
            const dx = playerBallX - pile.x, dz = playerBallZ - pile.z;
            if (magnetRadius > 0 && Math.hypot(dx, dz) < magnetRadius) {
              const pull = clamp(dt * (1 + state.magnetLevel), 0, 0.12);
              pile.x = lerp(pile.x, playerBallX, pull); pile.z = lerp(pile.z, playerBallZ, pull);
              pile.floor = groundY(pile.x, pile.z);
            }
            pile.y = pile.floor + pile.radius + Math.sin(pile.phase * 3) * 0.1; pile.ry += dt * 0.55;
            if (Math.hypot(pile.x - playerBallX, pile.z - playerBallZ) < state.ballRadius + pile.radius + 0.82) collectAvalanchePile(pile);
            else if (pile.life <= 0) { pile.taken = true; pile.active = false; }
          }
        }
        updateAvalanchePileInstances(avalancheVisuals);
      }

      function updatePetMotion(dt) {
        const rightX = state.faceZ, rightZ = -state.faceX;
        const count = petFollowers.length;
        for (let i = 0; i < count; i++) {
          const pet = petFollowers[i];
          pet.phase += dt * (4.5 + i * 0.28);
          const side = (i - (count - 1) / 2) * 1.0;
          const targetX = state.x - state.faceX * (1.4 + (i % 2) * 0.45) + rightX * side;
          const targetZ = state.z - state.faceZ * (1.4 + (i % 2) * 0.45) + rightZ * side;
          const targetY = groundY(targetX, targetZ) + 0.16 + Math.abs(Math.sin(pet.phase)) * 0.38;
          const ease = 1 - Math.exp(-7 * dt);
          pet.group.position.x += (targetX - pet.group.position.x) * ease;
          pet.group.position.y += (targetY - pet.group.position.y) * ease;
          pet.group.position.z += (targetZ - pet.group.position.z) * ease;
          pet.group.rotation.y = Math.atan2(state.faceX, state.faceZ);
          const squash = Math.sin(pet.phase * 2) * 0.045;
          pet.group.scale.set(0.66 * (1 - squash * 0.35), 0.66 * (1 + squash), 0.66 * (1 - squash * 0.35));
          pet.shadow.position.set(targetX, groundY(targetX, targetZ) + 0.035, targetZ);
          pet.shadow.scale.setScalar(0.58 * (1 + Math.abs(Math.sin(pet.phase)) * 0.2));
        }
      }

      function updateGuide(dt) {
        if (mode !== 'play') { for (const arrow of guideArrows) arrow.visible = false; return; }
        guideTargetTimer -= dt;
        if (guideTargetTimer <= 0 || !guideTarget || (state.size >= 5 && guideTarget.type !== 'home') || (state.size < 5 && guideTarget.type === 'home') || (state.firstRunTutorialActive && state.onboardingV3Banked && state.size >= 0.85 && guideTarget.type !== 'rival')) {
          guideTargetTimer = 0.28;
          if (state.size >= 5) guideTarget = { x: homeRoot.position.x, z: homeRoot.position.z, type: 'home' };
          else if (state.firstRunTutorialActive && state.onboardingV3Banked && state.size >= 0.85) {
            const buddy = rivals.find(rival => rival.id === tutorialRivalId && rival.status === 'active');
            if (buddy) guideTarget = { x: buddy.x, z: buddy.z, type: 'rival' };
            else guideTarget = null;
          }
          if (!guideTarget && state.size < 5) {
            let nearest = null, best = Infinity;
            for (const pickup of pickups) {
              if (!pickup.active) continue;
              const dx = pickup.x - playerBallX, dz = pickup.z - playerBallZ;
              const distance = Math.hypot(dx, dz);
              const ahead = dx * state.faceX + dz * state.faceZ;
              if (ahead < 1.45) continue;
              const tutorialBias = pickup.tutorial && elapsed < 12 ? -3.5 : 0;
              const score = distance + Math.max(0, -ahead) * 2 + tutorialBias;
              if (score < best) { best = score; nearest = pickup; }
            }
            if (!nearest) {
              for (const pickup of pickups) {
                if (!pickup.active) continue;
                const dx = pickup.x - playerBallX, dz = pickup.z - playerBallZ;
                const d = dx * dx + dz * dz;
                if (d < best) { best = d; nearest = pickup; }
              }
            }
            guideTarget = nearest ? { x: nearest.x, z: nearest.z, type: 'snow' } : { x: playerBallX + state.faceX * 6, z: playerBallZ + state.faceZ * 6, type: 'snow' };
          }
        }
        const dx = guideTarget.x - playerBallX, dz = guideTarget.z - playerBallZ;
        const length = Math.hypot(dx, dz);
        const dirX = length > 0.01 ? dx / length : state.faceX;
        const dirZ = length > 0.01 ? dz / length : state.faceZ;
        const yaw = Math.atan2(-dirX, -dirZ);
        const arrowCount = Math.min(5, Math.max(2, Math.ceil(length / 2.6)));
        for (let i = 0; i < guideArrows.length; i++) {
          const arrow = guideArrows[i];
          const fraction = (i + 1) / (arrowCount + 1);
          const visible = length > 2.0 && i < arrowCount && fraction * length < Math.min(length - 0.35, 14);
          arrow.visible = visible;
          if (!visible) continue;
          const x = playerBallX + dx * fraction, z = playerBallZ + dz * fraction;
          arrow.position.set(x, groundY(x, z) + 0.1 + Math.sin(elapsed * 4.1 - i * 0.8) * 0.06, z);
          arrow.rotation.y = yaw;
          arrow.scale.setScalar(1.02 + Math.sin(elapsed * 4.6 - i * 0.7) * 0.08);
          const material = arrow.children[0].material;
          const haloMaterial = arrow.children[1].material;
          const targetPalette = guideTarget.type === 'home' ? [0xffdd68, 0xf99f20, 0xffd34e, 0xffcf4b, 0xe78e1e, 0xffe18b, 0xffb52d]
            : guideTarget.type === 'rival' ? [0xffcf62, 0xff8b31, 0xffdd72, 0xffcf62, 0xe97624, 0xffe59b, 0xf29a35]
              : [0x82f5ff, 0x05cfff, 0x49efff, 0x8bfbff, 0x00d9ff, 0xe5ffff, 0x2ae9ff];
          material.color.set(targetPalette[0]);
          material.emissive.set(targetPalette[1]);
          material.emissiveIntensity = 0.92 + Math.sin(elapsed * 5 - i) * 0.3;
          material.opacity = 0.96 - i * 0.075;
          haloMaterial.color.set(targetPalette[2]);
          haloMaterial.opacity = 0.43 + Math.sin(elapsed * 4.8 - i) * 0.12;
          arrow.children[2].material.color.set(targetPalette[3]);
          arrow.children[2].material.emissive.set(targetPalette[4]);
          arrow.children[3].material.color.set(targetPalette[5]);
          arrow.children[3].material.emissive.set(targetPalette[6]);
        }
      }

      function animate(now) {
        if (cancelled || serial !== sessionNumber) return;
        raf = requestAnimationFrame(animate);
        const elapsedMs = now - previous;
        if (elapsedMs < (1000 / 60) - 0.25) return;
        const frameDt = clamp(elapsedMs / 1000, 0, 0.11);
        previous = now;
        let dt = frameDt;
        if (state.hitStopTimer > 0) { state.hitStopTimer = Math.max(0, state.hitStopTimer - frameDt); dt = 0; }
        else if (state.slowMoTimer > 0) { state.slowMoTimer = Math.max(0, state.slowMoTimer - frameDt); dt = frameDt * 0.38; }
        elapsed += dt;
        if (mode === 'play' && state.firstRunTutorialActive && elapsed >= 40) finishFirstRunTutorial();
        const ambienceTime = now * 0.001;
        updateAmbientSnow(snowfall, mode === 'play' ? state.x : 0, mode === 'play' ? state.z : 0, frameDt, ambienceTime);
        const auroraMotion = treeRoot.userData.auroraMotion;
        if (auroraMotion) {
          auroraMotion.goldOrbit.rotation.y += frameDt * 0.16;
          auroraMotion.cyanOrbit.rotation.z -= frameDt * 0.13;
          auroraMotion.star.rotation.x += frameDt * 0.24;
          auroraMotion.star.rotation.y += frameDt * 0.48;
          const starY = 10.05 + Math.sin(ambienceTime * 1.35) * 0.22;
          auroraMotion.star.position.y = starY; auroraMotion.glow.position.y = starY;
          auroraMotion.glow.scale.setScalar(1 + Math.sin(ambienceTime * 2.1) * 0.075);
          auroraMotion.goldOrnaments.rotation.y = Math.sin(ambienceTime * 0.22) * 0.24;
          auroraMotion.snowOrnaments.rotation.y = -Math.sin(ambienceTime * 0.19) * 0.18;
        }
        const iceMotion = lakeRoot.userData.iceMotion;
        if (iceMotion) {
          iceMotion.lineMaterial.opacity = 0.42 + Math.sin(ambienceTime * 1.8) * 0.11;
          iceMotion.ring.scale.setScalar(1 + Math.sin(ambienceTime * 1.3) * 0.016);
          iceMotion.redBuoys.rotation.y = Math.sin(ambienceTime * 0.3) * 0.1;
          iceMotion.snowBuoys.rotation.y = -Math.sin(ambienceTime * 0.27) * 0.1;
        }
        counterRefreshTimer -= frameDt;
        if (counterRefreshTimer <= 0) { counterRefreshTimer = 0.2; flushCounters(); }
        abilityHudRefresh -= frameDt;
        if (abilityHudRefresh <= 0) { abilityHudRefresh = 0.2; updateAbilityHud(); }
        joystickInput.x = dampJoystickAxis(joystickInput.x, joystickTarget.x, frameDt, 20);
        joystickInput.z = dampJoystickAxis(joystickInput.z, joystickTarget.z, frameDt, 20);
        state.dashTimer = Math.max(0, state.dashTimer - dt);
        state.dashCooldown = Math.max(0, state.dashCooldown - dt);
        state.frostCooldown = Math.max(0, state.frostCooldown - dt);
        const sellCue = homeRoot.userData.sellCue;
        if (sellCue) { sellCue.position.y = 2.05 + Math.sin(elapsed * 2.8) * 0.16; sellCue.rotation.y += dt * 0.48; sellCue.scale.setScalar(1 + Math.sin(elapsed * 4.2) * 0.035); }

        for (const pickup of pickups) {
          if (!pickup.active) {
            pickup.respawn -= dt;
            if (pickup.respawn <= 0) {
              pickup.active = true;
              pickup.group.visible = true;
              pickup.shadow.visible = true;
              pickup.grow = 0;
              pickup.group.scale.setScalar(0.05);
              addSnowBurst(pickup.x, groundY(pickup.x, pickup.z) + 0.25, pickup.z, 0xaffaff, 3, 1.5);
            }
          } else {
            pickup.phase += dt;
            pickup.group.position.y = groundY(pickup.x, pickup.z) + 0.25 + Math.sin(pickup.phase * 2.2) * 0.09;
            pickup.group.rotation.y += dt * (pickup.crystal ? 0.8 : 0.18);
            if (pickup.grow < 1) { pickup.grow = Math.min(1, pickup.grow + dt * 4); pickup.group.scale.setScalar(smoothstep(pickup.grow)); }
          }
        }

        if (mode === 'play') {
          const input = allInput();
          const onIce = state.x > 4 && state.x < 23 && state.z > 4 && state.z < 23;
          const effectiveSpeed = (values.moveSpeed + state.growthLevel * 0.72) * (state.dashTimer > 0 ? 2.65 : 1);
          const move = movePlayer({ x: state.x, z: state.z }, { x: state.vx, z: state.vz }, input, dt, effectiveSpeed, onIce, values.iceBoost);
          state.vx = move.velocity.x;
          state.vz = move.velocity.z;
          state.x = clamp(move.position.x, -23.6, 23.6);
          state.z = clamp(move.position.z, -23.6, 23.6);
          const actualSpeed = Math.hypot(state.vx, state.vz);
          playerActualSpeed = actualSpeed;
          if (actualSpeed > 0.18) {
            state.faceX = lerp(state.faceX, state.vx / actualSpeed, Math.min(1, dt * 13));
            state.faceZ = lerp(state.faceZ, state.vz / actualSpeed, Math.min(1, dt * 13));
          }
          const radius = lerp(snowBall.mesh.scale.x, state.ballRadius, 1 - Math.exp(-8 * dt));
          state.ballBounce = Math.max(0, state.ballBounce - dt * 1.8);
          const hop = state.ballBounce > 0 ? Math.sin((state.ballBounce / 0.45) * Math.PI) * 0.2 : 0;
          const movementBlend = Math.min(1, actualSpeed / 3.5);
          const walkSquash = Math.sin(state.walkTime * 0.7) * Math.min(1, actualSpeed / 5) * 0.035;
          const idleBreath = Math.sin(ambienceTime * 2.15) * 0.025 * (1 - movementBlend);
          player.group.position.set(state.x, groundY(state.x, state.z) + hop + idleBreath, state.z);
          player.group.scale.set(1 - walkSquash * 0.4, 1 + walkSquash + idleBreath * 0.18, 1 - walkSquash * 0.4);
          player.group.rotation.y = Math.atan2(state.faceX, state.faceZ);
          player.group.rotation.x = Math.sin(ambienceTime * 1.4) * 0.008 * (1 - movementBlend);
          player.group.rotation.z = Math.sin(ambienceTime * 1.8) * 0.014 * (1 - movementBlend);
          state.walkTime += dt * actualSpeed * 2.6;
          for (let armIndex = 0; armIndex < player.arms.length; armIndex++) {
            const arm = player.arms[armIndex];
            arm.rotation.z = arm.userData.restZ + Math.sin(state.walkTime + armIndex * Math.PI) * (0.31 * movementBlend + 0.035 * (1 - movementBlend) * Math.sin(ambienceTime * 1.7));
          }
          player.scarfTail.rotation.z = player.scarfTail.userData.restZ + Math.sin(ambienceTime * 2.8 + state.walkTime) * (0.025 + movementBlend * 0.14);
          player.pom.position.y = 2.3 + Math.sin(ambienceTime * 3.1 + state.walkTime) * (0.018 + movementBlend * 0.045);
          player.leftFoot.position.y = 0.18 + Math.max(0, Math.sin(state.walkTime)) * 0.11 * Math.min(1, actualSpeed / 3);
          player.rightFoot.position.y = 0.18 + Math.max(0, Math.sin(state.walkTime + Math.PI)) * 0.11 * Math.min(1, actualSpeed / 3);
          player.shadow.position.set(state.x - state.faceX * 0.18, groundY(state.x, state.z) + 0.035, state.z - state.faceZ * 0.18);
          const ballX = state.x + state.faceX * (radius + 0.53);
          const ballZ = state.z + state.faceZ * (radius + 0.53);
          const ballGround = groundY(ballX, ballZ);
          playerBallX = ballX; playerBallZ = ballZ; playerBallGround = ballGround;
          const ballStretch = state.ballBounce > 0 ? Math.sin((state.ballBounce / 0.45) * Math.PI) * 0.09 : 0;
          const idleBallPulse = Math.sin(ambienceTime * 2.15) * 0.007 * (1 - movementBlend);
          snowBall.mesh.scale.set(radius * (1 + ballStretch * 0.55 + idleBallPulse), radius * (1 - ballStretch - idleBallPulse * 0.5), radius * (1 + ballStretch * 0.55 + idleBallPulse));
          if (snowBall.band.visible) snowBall.band.rotation.y += frameDt * 0.16;
          if (state.skinId === 'aurora') snowBall.mesh.material.emissiveIntensity = 0.43 + Math.sin(ambienceTime * 2.3) * 0.12;
          snowBall.mesh.position.set(ballX, ballGround + radius, ballZ);
          snowBall.mesh.rotation.x += actualSpeed * dt / Math.max(0.35, radius) * state.faceZ;
          snowBall.mesh.rotation.z -= actualSpeed * dt / Math.max(0.35, radius) * state.faceX;
          snowBall.shadow.position.set(ballX, ballGround + 0.04, ballZ);
          snowBall.shadow.scale.set(radius * 1.25, radius * 0.98, 1);
          snowBall.shadow.material.opacity = 0.2;

          for (const pickup of pickups) {
            if (!pickup.active) continue;
            let dx = pickup.x - ballX, dz = pickup.z - ballZ;
            let dist = Math.hypot(dx, dz);
            const pickupContact = radius + 0.84;
            const magnetRadius = magnetPullRadius(state.magnetLevel);
            if (magnetRadius > 0 && dist < magnetRadius && dist > pickupContact * 0.72) {
              const pull = clamp(dt * (1.5 + state.magnetLevel * 1.2), 0, 0.22);
              pickup.x = lerp(pickup.x, ballX, pull); pickup.z = lerp(pickup.z, ballZ, pull);
              pickup.group.position.x = pickup.x; pickup.group.position.z = pickup.z;
              pickup.shadow.position.x = pickup.x; pickup.shadow.position.z = pickup.z;
              pickup.group.position.y = groundY(pickup.x, pickup.z) + 0.25 + Math.sin(pickup.phase * 2.2) * 0.09;
              dx = pickup.x - ballX; dz = pickup.z - ballZ; dist = Math.hypot(dx, dz);
            }
            if (dist < pickupContact) collectPickup(pickup);
          }

          if (actualSpeed > 1.4) {
            state.trailClock += dt;
            if (state.trailClock > (onIce ? 0.12 : 0.17)) {
              state.trailClock = 0;
              const back = radius + 0.45;
              const trackX = ballX - state.faceX * back, trackZ = ballZ - state.faceZ * back;
              stampRollingTrack(rollingTracks, trackX, groundY(trackX, trackZ) + 0.035, trackZ, state.faceX, state.faceZ, radius, onIce ? 0x82c2d8 : 0x6e8fa6);
              addSnowBurst(trackX, ballGround + Math.max(0.16, radius * 0.2), trackZ, state.dashTimer > 0 ? 0x69edff : onIce ? 0xa7fbff : 0xf7fdff, state.dashTimer > 0 ? 3 : 1, state.dashTimer > 0 ? 2.4 : 1.4);
            }
          }
          if (state.dashTimer > 0) {
            state.boostTrailClock += dt;
            if (state.boostTrailClock > 0.075) {
              state.boostTrailClock = 0;
              addSnowBurst(ballX - state.faceX * (radius + 0.9), ballGround + 0.45, ballZ - state.faceZ * (radius + 0.9), 0x6deeff, 2, 2.8);
            }
          }
          const homeDX = ballX - homeRoot.position.x, homeDZ = ballZ - homeRoot.position.z;
          if (state.size >= 0.95 && homeDX * homeDX + homeDZ * homeDZ < (3.4 + radius * 0.38) ** 2) bankNow();
          updateUpgradePads(dt);
          updateWorldEvent(dt);
          updateRivals(dt);
          updateFrostBlasts(dt);
          updateDroppedCoins(dt);
          updatePetMotion(dt);
          updateGuide(dt);
          raceRefresh -= frameDt;
          if (raceRefresh <= 0) { raceRefresh = 0.2; updateRaceBoard(); }

          // Close third-person chase camera: aim just past the snowball, trail the facing direction.
          if (cameraManual) cameraReleaseTimer = 0;
          else {
            if (cameraInputActive) cameraReleaseTimer = 0;
            else {
              cameraReleaseTimer += frameDt;
              if (cameraReleaseTimer > 0.16) cameraYaw = dampAngle(cameraYaw, Math.atan2(state.faceX, state.faceZ), frameDt, 5.5, 4.5);
            }
            cameraPitch = lerp(cameraPitch, 0.43, 1 - Math.exp(-3.2 * frameDt));
          }
          const facingX = Math.sin(cameraYaw), facingZ = Math.cos(cameraYaw);
          const cameraDistance = 14.2 + radius * 2.6;
          const lookAhead = radius + 1.8;
          const aimX = state.x + facingX * lookAhead;
          const aimZ = state.z + facingZ * lookAhead;
          cameraTarget.set(aimX, groundY(aimX, aimZ) + 1.65 + radius * 0.42, aimZ);
          const shoulder = 1.25;
          desiredCamera.set(
            cameraTarget.x - facingX * cameraDistance - facingZ * shoulder,
            cameraTarget.y + cameraDistance * Math.tan(cameraPitch),
            cameraTarget.z - facingZ * cameraDistance + facingX * shoulder,
          );
          if (state.cameraShakeTimer > 0) {
            state.cameraShakeTimer = Math.max(0, state.cameraShakeTimer - dt);
            const shake = state.cameraShakeStrength * (state.cameraShakeTimer / 0.25);
            desiredCamera.x += Math.sin(elapsed * 82) * shake;
            desiredCamera.y += Math.cos(elapsed * 71) * shake * 0.45;
          }
          const cameraEase = 1 - Math.exp(-6.5 * Math.max(dt, frameDt * 0.1));
          camera.position.lerp(desiredCamera, cameraEase);
          cameraLook.lerp(cameraTarget, cameraEase);
          camera.lookAt(cameraLook);
          const shadowGround = groundY(state.x, state.z);
          sun.target.position.set(state.x, shadowGround, state.z);
          sun.position.set(state.x - 17, shadowGround + 34, state.z + 21);
          sun.target.updateMatrixWorld();
          sun.shadow.camera.updateProjectionMatrix();
          if (state.skinId === 'aurora') {
            snowBall.mesh.material.color.setHSL((elapsed * 0.12) % 1, 0.88, 0.62);
            snowBall.band.material.color.setHSL((elapsed * 0.18 + 0.3) % 1, 0.95, 0.64);
          }
          if (state.skinId === 'magma') snowBall.mesh.material.emissiveIntensity = 0.16 + Math.sin(elapsed * 5.2) * 0.08;
          playerCrown.rotation.y += dt * 1.4;
          playerCrown.position.y = 2.68 + Math.sin(elapsed * 2.5) * 0.05;
          for (let toyIndex = 0; toyIndex < snowballToys.length; toyIndex++) {
            const toy = snowballToys[toyIndex];
            if (toy.visible) { toy.rotation.y += dt * (2.8 + toyIndex * 0.16); toy.rotation.x += dt * 1.3; }
          }
          if (state.skinId === 'aurora' && playerActualSpeed > 0.7) {
            state.starTrailClock += dt;
            if (state.starTrailClock > 0.09) { state.starTrailClock = 0; emitShardParticles(starParticles, playerBallX - state.faceX * (radius + 0.8), playerBallGround + 0.12, playerBallZ - state.faceZ * (radius + 0.8), 2, 0xffe995, 2.2); }
          }

        } else {
          // Edit mode is a still, selectable diorama; there is no player movement, score, or pickup logic.
          const t = elapsed * 0.12;
          camera.position.set(41 + Math.sin(t) * 1.3, 34, 42 + Math.cos(t) * 1.3);
          camera.lookAt(0, 0.5, 0);
          syncEditMarker();
        }

        refreshEffectFrustum();
        for (const p of particles.items) {
          if (!p.mesh.visible) continue;
          if (!effectVisible(p.mesh.position.x, p.mesh.position.y, p.mesh.position.z)) { p.mesh.visible = false; continue; }
          p.life -= dt;
          if (p.life <= 0) { p.mesh.visible = false; continue; }
          p.mesh.position.x += p.vx * dt;
          p.mesh.position.y += p.vy * dt;
          p.mesh.position.z += p.vz * dt;
          p.vy -= 5.4 * dt;
          p.mesh.material.opacity = clamp(p.life / p.maxLife, 0, 1);
        }
        for (const pool of [starParticles, iceShards]) for (const shard of pool.items) {
          if (!shard.mesh.visible) continue;
          if (!effectVisible(shard.mesh.position.x, shard.mesh.position.y, shard.mesh.position.z)) { shard.mesh.visible = false; continue; }
          shard.life -= dt;
          if (shard.life <= 0) { shard.mesh.visible = false; continue; }
          shard.mesh.position.x += shard.vx * dt; shard.mesh.position.y += shard.vy * dt; shard.mesh.position.z += shard.vz * dt;
          shard.vy -= 6.8 * dt;
          shard.mesh.rotation.x += dt * 8; shard.mesh.rotation.y += dt * 6;
          shard.mesh.material.opacity = clamp(shard.life / shard.maxLife, 0, 1);
        }
        for (const coin of coinsInAir) {
          if (!coin.active) continue;
          coin.age += dt; coin.vy -= 7.2 * dt;
          coin.x += coin.vx * dt; coin.y += coin.vy * dt; coin.z += coin.vz * dt;
          coin.ry += dt * 8; coin.rx += dt * 2.5;
          if (coin.age > coin.life) {
            coin.active = false; coinVisualPool.release(coin.slot); coin.slot = -1;
          } else coinVisualPool.set(coin.slot, coin.x, coin.y, coin.z, coin.rx, coin.ry, coin.rz, coin.scale);
        }
        coinVisualPool.flush();
        updateGroundRingPool(groundRings, dt, groundY);
        for (const shimmer of scene.userData.shimmers || []) {
          shimmer.object.material.emissiveIntensity = shimmer.base + (0.16 + Math.sin(elapsed * shimmer.speed + shimmer.phase) * 0.18);
        }
        updatePickupInstances(THREE, pickups, pickupRoot.userData.pickupInstancing);
        renderer.render(scene, camera);
        processShareMomentAfterRender();
        if (state.clearToysAfterFrame) clearSnowToys();
      }

      function pointerWorld(event, y = 0) {
        const rect = renderer.domElement.getBoundingClientRect();
        pointerNdc.set(((event.clientX - rect.left) / rect.width) * 2 - 1, -((event.clientY - rect.top) / rect.height) * 2 + 1);
        raycaster.setFromCamera(pointerNdc, camera);
        dragPlane.constant = -y;
        return raycaster.ray.intersectPlane(dragPlane, dragHit) ? dragHit.clone() : null;
      }

      function pickEditable(event) {
        const rect = renderer.domElement.getBoundingClientRect();
        pointerNdc.set(((event.clientX - rect.left) / rect.width) * 2 - 1, -((event.clientY - rect.top) / rect.height) * 2 + 1);
        raycaster.setFromCamera(pointerNdc, camera);
        const hits = raycaster.intersectObjects([...editableRoots.values()], true);
        for (const hit of hits) {
          let node = hit.object;
          while (node && !node.userData.editKey) node = node.parent;
          if (node?.userData.editKey) return { key: node.userData.editKey, hit: hit.point };
        }
        return null;
      }

      function onCanvasDown(event) {
        if (event.button !== undefined && event.button !== 0) return;
        if (mode === 'edit') {
          const found = pickEditable(event);
          if (!found) { selectedKey = null; marker.visible = false; ui.editHint.textContent = 'DRAG A HOME PAD, TREE, OR ZONE LANDMARK'; return; }
          selectedKey = found.key;
          const group = editableRoots.get(selectedKey);
          marker.visible = true;
          marker.scale.setScalar(selectedKey === 'tree' ? 3.2 : selectedKey === 'summit' ? 4.5 : 2.4);
          ui.editHint.textContent = `${group.userData.editTitle} • DRAG TO MOVE`;
          const at = pointerWorld(event, group.position.y);
          editDrag = { key: selectedKey, dx: at ? group.position.x - at.x : 0, dz: at ? group.position.z - at.z : 0 };
          renderer.domElement.setPointerCapture?.(event.pointerId);
          event.preventDefault();
        } else {
          if (event.target.closest?.('#joystick') || event.target.closest?.('.touch-badge')) return;
          const rect = renderer.domElement.getBoundingClientRect();
          const localX = event.clientX - rect.left, localY = event.clientY - rect.top;
          if (event.pointerType === 'touch' && localX <= rect.width * 0.42 && localY >= rect.height * 0.62) {
            beginJoystick(event, renderer.domElement);
            return;
          }
          wakeAudio();
          cameraPointer = { pointerId: event.pointerId, startX: event.clientX, startY: event.clientY, lastX: event.clientX, lastY: event.clientY, moved: false };
          renderer.domElement.setPointerCapture?.(event.pointerId);
          event.preventDefault();
        }
      }

      function onPointerMove(event) {
        if (mode === 'edit' && editDrag) {
          const group = editableRoots.get(editDrag.key);
          const at = pointerWorld(event, group.position.y);
          if (!at) return;
          const x = clamp(at.x + editDrag.dx, -24, 24);
          const z = clamp(at.z + editDrag.dz, -24, 24);
          group.position.set(x, terrainHeight(x, z), z);
          writeLayout(editDrag.key, group.position);
          syncEditMarker();
          return;
        }
        if (joyPointer === event.pointerId && ui.joystick) {
          updateJoystickFromPointer(event);
        } else if (cameraPointer?.pointerId === event.pointerId) {
          const dx = event.clientX - cameraPointer.lastX;
          const dy = event.clientY - cameraPointer.lastY;
          cameraPointer.lastX = event.clientX; cameraPointer.lastY = event.clientY;
          if (Math.hypot(event.clientX - cameraPointer.startX, event.clientY - cameraPointer.startY) > 4) {
            cameraPointer.moved = true; cameraManual = true;
            const cameraDelta = cameraSwipeDelta(dx, dy);
            cameraYaw += cameraDelta.yaw;
            cameraPitch = clamp(cameraPitch + cameraDelta.pitch, 0.18, 0.98);
          }
        }
      }

      function updateJoystickFromPointer(event) {
        const dx = event.clientX - joyCenterX;
        const dy = event.clientY - joyCenterY;
        const distance = Math.hypot(dx, dy);
        const travel = Math.min(distance, joyRadius);
        const knobX = distance > 0 ? dx / distance * travel : 0;
        const knobY = distance > 0 ? dy / distance * travel : 0;
        ui.knob.style.transform = `translate3d(${knobX}px,${knobY}px,0)`;
        const shaped = shapeJoystickInput(dx, dy, joyRadius);
        joystickTarget.x = shaped.x;
        joystickTarget.z = shaped.z;
      }

      function onPointerUp(event) {
        if (editDrag) { editDrag = null; return; }
        if (joyPointer === event.pointerId) {
          joyPointer = null; joystickTarget.x = 0; joystickTarget.z = 0;
          if (ui.knob) ui.knob.style.transform = 'translate3d(0px,0px,0)';
          if (ui.joystick) ui.joystick.style.transform = 'translate3d(0px,0px,0)';
        }
        if (cameraPointer?.pointerId === event.pointerId) {
          if (!cameraPointer.moved) { cameraManual = false; cameraReleaseTimer = 0; }
          cameraPointer = null;
        }
      }

      function beginJoystick(event, captureTarget) {
        // a new finger takes over the stick: a lost lift must not leave it dead
        if (mode !== 'play') return;
        event.preventDefault(); event.stopPropagation(); wakeAudio();
        joyPointer = event.pointerId;
        captureTarget.setPointerCapture?.(event.pointerId);
        const stickRect = ui.joystick.getBoundingClientRect();
        const baseX = stickRect.left + stickRect.width / 2;
        const baseY = stickRect.top + stickRect.height / 2;
        joyCenterX = event.clientX;
        joyCenterY = event.clientY;
        ui.joystick.style.transform = `translate3d(${joyCenterX - baseX}px,${joyCenterY - baseY}px,0)`;
        joyRadius = Math.min(stickRect.width, stickRect.height) * 0.295;
        updateJoystickFromPointer(event);
      }

      function onJoyDown(event) { beginJoystick(event, ui.joystick); }

      function onCollectionGridClick(event) {
        const button = event.target.closest?.('[data-skin-choice], [data-pet-choice]');
        if (!button) return;
        if (button.dataset.skinChoice) chooseSkin(button.dataset.skinChoice);
        else if (button.dataset.petChoice) hatchPet(button.dataset.petChoice);
      }

      function onModalBackdropClick(event) { if (event.target === ui.collectionModal) closeCollection(); }
      function onKeyDown(event) {
        const key = event.key.toLowerCase();
        const collectionOpen = ui.collectionModal?.classList.contains('visible');
        const leaderboardOpen = ui.leaderboardModal?.classList.contains('visible');
        const modalOpen = collectionOpen || leaderboardOpen;
        if (event.key === 'Escape' && collectionOpen) closeCollection();
        if (event.key === 'Escape' && leaderboardOpen) closeLeaderboard();
        if (['ArrowUp','ArrowDown','ArrowLeft','ArrowRight',' '].includes(event.key)) event.preventDefault();
        if (mode === 'play' && !modalOpen) {
          if (['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright'].includes(key)) {
            pressedKeys.add(key);
            event.preventDefault();
          }
          if (!event.repeat && event.key === ' ') { wakeAudio(); activateBoost(); }
          else if (!event.repeat && key === 'f') { wakeAudio(); activateFrost(); }
          else if (event.key === 'Enter') wakeAudio();
        }
      }
      function onKeyUp(event) { pressedKeys.delete(event.key.toLowerCase()); }
      function onBlur() { pressedKeys.clear(); cameraPointer = null; joyPointer = null; joystickInput.x = joystickInput.z = 0; joystickTarget.x = joystickTarget.z = 0; if (ui.knob) ui.knob.style.transform = 'translate3d(0px,0px,0)'; if (ui.joystick) ui.joystick.style.transform = 'translate3d(0px,0px,0)'; }
      function onResize() { resize(); }

      // while the browser still counts another finger as down, a tap gets no click: turn it into one on its button
      let tapButton = null, tapId = -1, tapX = 0, tapY = 0;
      function onTapDown(event) {
        const backdrop = event.target === ui.collectionModal || event.target === ui.leaderboardModal ? event.target : null;
        tapButton = event.pointerType === 'touch' && !event.isPrimary ? event.target.closest?.('button') || backdrop : null;
        tapId = event.pointerId; tapX = event.clientX; tapY = event.clientY;
      }
      function onTapUp(event) {
        const button = tapButton; tapButton = null;
        if (!button || event.pointerId !== tapId || Math.hypot(event.clientX - tapX, event.clientY - tapY) > 24) return;
        const hit = document.elementFromPoint(event.clientX, event.clientY);
        // a window's dark backdrop counts only when the finger is still on the backdrop itself, never on its panel
        if (button.tagName === 'BUTTON' ? button.contains(hit) : hit === button) button.click();
      }
      window.addEventListener('pointerdown', onTapDown, true);
      window.addEventListener('pointerup', onTapUp, true);
      ui.joystick?.addEventListener('pointerdown', onJoyDown, { passive: false });
      ui.skinOpen?.addEventListener('click', () => openCollection('skins'));
      ui.petOpen?.addEventListener('click', () => openCollection('pets'));
      ui.leaderboardOpen?.addEventListener('click', openLeaderboard);
      ui.leaderboardClose?.addEventListener('click', closeLeaderboard);
      ui.leaderboardModal?.addEventListener('click', onLeaderboardBackdropClick);
      ui.shareButton?.addEventListener('click', shareCurrentMoment);
      ui.collectionClose?.addEventListener('click', closeCollection);
      ui.collectionTabs?.addEventListener('click', onCollectionTabClick);
      ui.collectionGrid?.addEventListener('click', onCollectionGridClick);
      ui.collectionModal?.addEventListener('click', onModalBackdropClick);
      ui.boostButton?.addEventListener('click', activateBoost);
      ui.frostButton?.addEventListener('click', activateFrost);
      renderer.domElement.addEventListener('pointerdown', onCanvasDown, { passive: false });
      window.addEventListener('pointermove', onPointerMove, { passive: false });
      window.addEventListener('pointerup', onPointerUp);
      window.addEventListener('pointercancel', onPointerUp);
      window.addEventListener('lostpointercapture', onPointerUp);
      window.addEventListener('keydown', onKeyDown, { passive: false });
      window.addEventListener('keyup', onKeyUp);
      window.addEventListener('blur', onBlur);
      window.addEventListener('resize', onResize);
      if (mode === 'play') {
        const initialRadius = state.ballRadius;
        const initialFacingX = Math.sin(cameraYaw), initialFacingZ = Math.cos(cameraYaw);
        const initialAhead = initialRadius + 1.8;
        const initialAimX = state.x + initialFacingX * initialAhead, initialAimZ = state.z + initialFacingZ * initialAhead;
        cameraTarget.set(initialAimX, groundY(initialAimX, initialAimZ) + 1.65 + initialRadius * 0.42, initialAimZ);
        cameraLook.copy(cameraTarget);
        const initialDistance = 14.2 + initialRadius * 2.6, initialShoulder = 1.25;
        desiredCamera.set(cameraTarget.x - initialFacingX * initialDistance - initialFacingZ * initialShoulder,
          cameraTarget.y + initialDistance * Math.tan(cameraPitch),
          cameraTarget.z - initialFacingZ * initialDistance + initialFacingX * initialShoulder);
        camera.position.copy(desiredCamera); camera.lookAt(cameraLook);
      }
      resize();
      updateAbilityHud();
      updatePickupInstances(THREE, pickups, pickupRoot.userData.pickupInstancing);
      refreshEffectFrustum();
      renderer.render(scene, camera);
      loadingSplash?.remove();
      if (mode === 'play' && state.firstRunTutorialActive) showToast(ui, copy('trail'), 4200);
      previous = performance.now();
      raf = requestAnimationFrame(animate);
      window.lib?.log?.(`Winter Toy-Box: Snowball Arena ready (${mode})`);

      const dispose = () => {
        cancelled = true;
        cancelAnimationFrame(raf);
        renderer.domElement.removeEventListener('pointerdown', onCanvasDown);
        ui.joystick?.removeEventListener('pointerdown', onJoyDown);
        ui.collectionTabs?.removeEventListener('click', onCollectionTabClick);
        window.removeEventListener('pointermove', onPointerMove);
        window.removeEventListener('pointerup', onPointerUp);
        window.removeEventListener('pointercancel', onPointerUp);
        window.removeEventListener('lostpointercapture', onPointerUp);
        window.removeEventListener('pointerdown', onTapDown, true);
        window.removeEventListener('pointerup', onTapUp, true);
        window.removeEventListener('keydown', onKeyDown);
        window.removeEventListener('keyup', onKeyUp);
        window.removeEventListener('blur', onBlur);
        window.removeEventListener('resize', onResize);
        try { audioContext?.close(); } catch {}
        scene.traverse(object => {
          if (object.isMesh && object.geometry && !object.userData.sharedGeometry) object.geometry.dispose();
        });
        renderer.dispose();
        renderer.domElement.remove();
        root.remove(); style.remove();
      };
      localCleanup = dispose;
      teardownCurrent = dispose;
    } catch (error) {
      if (cancelled || serial !== sessionNumber) return;
      root.innerHTML = `<div class="error-card">The Winter Toy-Box: Snowball Arena couldn't open its 3D view. Please reload to try again.<br><small>${String(error?.message || error)}</small></div>`;
      window.lib?.log?.(`Winter Toy-Box: Snowball Arena error: ${error?.stack || error}`);
    }
  })();
}

function makeTerrain(THREE, scene, mats) {
  const extent = 25, segments = 76, side = segments + 1, count = side * side;
  const positions = new Float32Array(count * 2 * 3);
  const colors = new Float32Array(count * 2 * 3);
  const indices = [];
  const colorNW = new THREE.Color('#d9f1ff');
  const colorNE = new THREE.Color('#e7f3ff');
  const colorSW = new THREE.Color('#f1fbff');
  const colorSE = new THREE.Color('#73dce9');
  const at = (i, j) => j * side + i;
  for (let j = 0; j < side; j++) {
    const z = -extent + (2 * extent * j / segments);
    for (let i = 0; i < side; i++) {
      const x = -extent + (2 * extent * i / segments);
      const index = at(i, j);
      const y = terrainHeight(x, z);
      positions[index * 3] = x; positions[index * 3 + 1] = y; positions[index * 3 + 2] = z;
      positions[(count + index) * 3] = x; positions[(count + index) * 3 + 1] = y - 2.15; positions[(count + index) * 3 + 2] = z;
      const westEast = smoothstep(clamp((x + 3) / 6, 0, 1));
      const northSouth = smoothstep(clamp((z + 3) / 6, 0, 1));
      const north = colorNW.clone().lerp(colorNE, westEast);
      const south = colorSW.clone().lerp(colorSE, westEast);
      const color = north.lerp(south, northSouth);
      const lightVariation = 0.985 + 0.025 * Math.sin(x * 0.65) * Math.sin(z * 0.48);
      colors[index * 3] = color.r * lightVariation;
      colors[index * 3 + 1] = color.g * lightVariation;
      colors[index * 3 + 2] = color.b * lightVariation;
      colors[(count + index) * 3] = color.r * lightVariation;
      colors[(count + index) * 3 + 1] = color.g * lightVariation;
      colors[(count + index) * 3 + 2] = color.b * lightVariation;
    }
  }
  for (let j = 0; j < segments; j++) for (let i = 0; i < segments; i++) {
    const a = at(i, j), b = at(i + 1, j), c = at(i, j + 1), d = at(i + 1, j + 1);
    indices.push(a, c, b, b, c, d); // upward-facing top triangles
    const ba = count + a, bb = count + b, bc = count + c, bd = count + d;
    indices.push(ba, bb, bc, bb, bd, bc);
  }
  // Close the four diorama walls so the island reads as a solid floating toy platform.
  const edgePairs = [];
  for (let i = 0; i < segments; i++) { edgePairs.push([at(i, 0), at(i + 1, 0)]); edgePairs.push([at(i + 1, segments), at(i, segments)]); }
  for (let j = 0; j < segments; j++) { edgePairs.push([at(0, j + 1), at(0, j)]); edgePairs.push([at(segments, j), at(segments, j + 1)]); }
  for (const [a, b] of edgePairs) indices.push(a, count + a, b, b, count + a, count + b);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.setIndex(indices); geo.computeVertexNormals();
  const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.38, metalness: 0.02, side: THREE.DoubleSide });
  const mesh = new THREE.Mesh(geo, material);
  mesh.receiveShadow = true;
  scene.add(mesh);
  return mesh;
}

function createIslandDressing(THREE, scene, mats, box, cylinder, torus, shadowMesh) {
  const base = new THREE.Mesh(new THREE.CylinderGeometry(35.4, 33.8, 2.7, 64, 1, false), new THREE.MeshStandardMaterial({ color: 0x377895, roughness: 0.46, metalness: 0.12 }));
  base.position.y = -1.78; base.castShadow = true; base.receiveShadow = true; scene.add(base);
  const underRim = torus(scene, 34.8, 0.28, mats.cyan, [0, -1.2, 0], [0, 0, 0], 72);
  underRim.rotation.x = Math.PI / 2;
  const goldRim = torus(scene, 35.3, 0.14, mats.gold, [0, -0.52, 0], [0, 0, 0], 72);
  goldRim.rotation.x = Math.PI / 2;
  // Batch the repeated cliff facets into two colored instance draws.
  const cliffGeo = new THREE.OctahedronGeometry(1, 0);
  const cliffCyan = new THREE.InstancedMesh(cliffGeo, mats.cyan, 9);
  const cliffPurple = new THREE.InstancedMesh(cliffGeo, mats.purple, 9);
  const cliffDummy = new THREE.Object3D();
  for (const batch of [cliffCyan, cliffPurple]) { batch.frustumCulled = false; batch.castShadow = false; batch.receiveShadow = false; scene.add(batch); }
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * Math.PI * 2, x = Math.cos(a) * 32.8, z = Math.sin(a) * 32.8;
    const radius = 0.65 + (i % 3) * 0.16;
    cliffDummy.position.set(x, -0.22, z); cliffDummy.rotation.set(a, a * 0.6, 0.3); cliffDummy.scale.set(radius, radius * 1.45, radius); cliffDummy.updateMatrix();
    (i % 2 ? cliffCyan : cliffPurple).setMatrixAt(Math.floor(i / 2), cliffDummy.matrix);
  }
  cliffCyan.instanceMatrix.needsUpdate = true; cliffPurple.instanceMatrix.needsUpdate = true;
  const centralSupport = new THREE.Mesh(new THREE.CylinderGeometry(8.5, 10, 1.75, 16), new THREE.MeshStandardMaterial({ color: 0x4e98b2, roughness: 0.42, metalness: 0.12 }));
  centralSupport.position.set(0, 0.34, 0); centralSupport.receiveShadow = true; scene.add(centralSupport);
  const shadow = shadowMesh(35, new THREE.MeshBasicMaterial({ color: 0x092c48, transparent: true, opacity: 0.09, depthWrite: false }));
  shadow.position.set(0, -0.24, 0); shadow.scale.set(36, 34, 1); scene.add(shadow);
}

function createHomePad(THREE, root, mats, cylinder, torus, shadowMesh) {
  const shadow = shadowMesh(3.75);
  shadow.position.y = 0.035; root.add(shadow);
  cylinder(root, 3.1, 3.35, 0.42, mats.gold, [0, 0.17, 0], 12);
  cylinder(root, 2.78, 2.92, 0.16, mats.warm, [0, 0.43, 0], 12);
  cylinder(root, 1.98, 2.32, 0.05, new THREE.MeshStandardMaterial({ color: 0xffbd5a, emissive: 0xa84910, emissiveIntensity: 0.25, roughness: 0.28 }), [0, 0.54, 0], 12);
  torus(root, 2.43, 0.13, mats.gold, [0, 0.55, 0], [Math.PI / 2, 0, 0], 24);
  const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.45, 0), mats.snow);
  crystal.position.set(0, 0.82, 0); crystal.scale.y = 0.76; root.add(crystal);
  for (let i = 0; i < 4; i++) {
    const angle = (i / 4) * Math.PI * 2;
    const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.2, 0), mats.gold);
    star.position.set(Math.cos(angle) * 2.1, 0.78, Math.sin(angle) * 2.1); root.add(star);
  }
  const upgradePads = [];
  const addPad = (kind, offset, color, phase) => {
    const group = new THREE.Group(); group.position.set(offset.x, 0, offset.z); root.add(group);
    const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.77, 0.84, 0.12, 12), new THREE.MeshStandardMaterial({ color: 0x315f82, roughness: 0.25, metalness: 0.38, emissive: color, emissiveIntensity: 0.16 }));
    plate.position.y = 0.59; group.add(plate);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.75, 0.07, 6, 24), new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.45, metalness: 0.3, roughness: 0.18 }));
    ring.rotation.x = Math.PI / 2; ring.position.y = 0.67; group.add(ring);
    if (kind === 'magnet') {
      const red = new THREE.MeshStandardMaterial({ color: 0xff536e, emissive: 0x8d1e35, emissiveIntensity: 0.2 });
      const blue = new THREE.MeshStandardMaterial({ color: 0x67eaff, emissive: 0x157ab4, emissiveIntensity: 0.2 });
      const left = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.48, 0.2), red); left.position.set(-0.2, 0.94, 0); group.add(left);
      const right = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.48, 0.2), blue); right.position.set(0.2, 0.94, 0); group.add(right);
      const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.49, 0.16, 0.2), mats.snow); bridge.position.set(0, 0.73, 0); group.add(bridge);
      const pole1 = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.17, 0.22), mats.snow); pole1.position.set(-0.2, 1.23, 0); group.add(pole1);
      const pole2 = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.17, 0.22), mats.snow); pole2.position.set(0.2, 1.23, 0); group.add(pole2);
    } else if (kind === 'growth') {
      const stem = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.63, 0.17), new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.34 })); stem.position.set(0, 0.99, 0); group.add(stem);
      for (const side of [-1, 1]) {
        const chevron = new THREE.Mesh(new THREE.ConeGeometry(0.23, 0.38, 4), new THREE.MeshStandardMaterial({ color: 0xf8ffff, emissive: color, emissiveIntensity: 0.5 }));
        chevron.position.set(side * 0.24, 1.22, 0); chevron.rotation.z = side * -0.65; group.add(chevron);
      }
    } else {
      const crownBase = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.18, 0.34), mats.gold); crownBase.position.y = 0.82; group.add(crownBase);
      for (let i = 0; i < 3; i++) {
        const point = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.48, 4), mats.gold);
        point.position.set(-0.24 + i * 0.24, 1.12 + (i === 1 ? 0.1 : 0), 0); group.add(point);
      }
    }
    upgradePads.push({ kind, offset, group, mesh: plate, ring, phase, cooldown: 0 });
  };
  addPad('magnet', { x: -1.55, z: 0.35 }, 0x52f1ff, 0.2);
  addPad('growth', { x: 1.55, z: 0.35 }, 0x61f0bd, 1.7);
  addPad('prestige', { x: 0, z: -1.68 }, 0xffd54c, 3.3);
  root.userData.upgradePads = upgradePads;
  const sellCue = new THREE.Group();
  sellCue.position.set(0, 2.0, 0);
  root.add(sellCue);
  const outerRing = new THREE.Mesh(new THREE.TorusGeometry(1.2, 0.07, 8, 32), new THREE.MeshStandardMaterial({ color: 0xffd64a, emissive: 0xffa522, emissiveIntensity: 0.65, metalness: 0.45, roughness: 0.22 }));
  outerRing.rotation.x = Math.PI / 2;
  sellCue.add(outerRing);
  const tiltRing = new THREE.Mesh(new THREE.TorusGeometry(0.92, 0.045, 8, 32), new THREE.MeshStandardMaterial({ color: 0x96faff, emissive: 0x38dff3, emissiveIntensity: 0.75, metalness: 0.25, roughness: 0.2 }));
  tiltRing.rotation.set(0.6, 0.45, 0.28);
  sellCue.add(tiltRing);
  const sellBall = new THREE.Mesh(new THREE.SphereGeometry(0.3, 14, 10), new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xb6f8ff, emissiveIntensity: 0.35, roughness: 0.16 }));
  sellBall.position.set(-0.42, 0.35, 0);
  sellCue.add(sellBall);
  const sellCoin = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.09, 16), mats.gold);
  sellCoin.rotation.x = Math.PI / 2;
  sellCoin.position.set(0.42, 0.35, 0);
  sellCue.add(sellCoin);
  root.userData.sellCue = sellCue;
}

function createAuroraTree(THREE, root, mats, cylinder, torus, shadowMesh) {
  const shade = shadowMesh(5.5); shade.position.y = 0.045; root.add(shade);
  cylinder(root, 0.7, 0.85, 2.5, mats.woodLight, [0, 1.35, 0], 8);
  const leafMats = [mats.mint, mats.cyan, mats.purple];
  for (let i = 0; i < 5; i++) {
    const radius = 3.8 - i * 0.57;
    const height = 3.6 - i * 0.25;
    const crown = new THREE.Mesh(new THREE.ConeGeometry(radius, height, 7, 1), leafMats[i % leafMats.length]);
    crown.position.y = 2.35 + i * 1.42; crown.rotation.y = (i % 2) * 0.16; crown.castShadow = true; root.add(crown);
  }
  const ornamentGeometry = new THREE.SphereGeometry(0.23, 10, 8);
  const goldOrnaments = new THREE.InstancedMesh(ornamentGeometry, mats.gold, 6);
  const snowOrnaments = new THREE.InstancedMesh(ornamentGeometry, mats.snow, 3);
  const ornamentDummy = new THREE.Object3D(); goldOrnaments.frustumCulled = false; snowOrnaments.frustumCulled = false;
  let goldId = 0, snowId = 0;
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2;
    ornamentDummy.position.set(Math.cos(a) * 2.25, 3.25 + (i % 4) * 1.15, Math.sin(a) * 2.25); ornamentDummy.updateMatrix();
    if (i % 3) goldOrnaments.setMatrixAt(goldId++, ornamentDummy.matrix); else snowOrnaments.setMatrixAt(snowId++, ornamentDummy.matrix);
  }
  root.add(goldOrnaments, snowOrnaments);
  const goldOrbit = torus(root, 4.3, 0.1, mats.gold, [0, 5.0, 0], [0.5, 0.2, 0.15], 48);
  const cyanOrbit = torus(root, 5.0, 0.075, mats.cyan, [0, 6.5, 0], [0.75, 0.35, 0.4], 48);
  const star = new THREE.Mesh(new THREE.OctahedronGeometry(1.05, 0), new THREE.MeshStandardMaterial({ color: 0xc6ffff, emissive: 0x56fbff, emissiveIntensity: 1.8, metalness: 0.18, roughness: 0.12 }));
  star.position.y = 10.05; star.rotation.set(0.2, 0.3, 0.1); root.add(star);
  const glow = new THREE.Mesh(new THREE.SphereGeometry(1.5, 14, 12), new THREE.MeshBasicMaterial({ color: 0x72ffff, transparent: true, opacity: 0.11, depthWrite: false }));
  glow.position.y = 10.05; root.add(glow);
  root.userData.shimmer = [star, glow];
  root.userData.auroraMotion = { goldOrbit, cyanOrbit, star, glow, goldOrnaments, snowOrnaments };
}

function createIceLake(THREE, root, mats, box, torus, shadowMesh) {
  const shade = shadowMesh(11.5, new THREE.MeshBasicMaterial({ color: 0x103f67, transparent: true, opacity: 0.11, depthWrite: false }));
  shade.position.y = 0.04; root.add(shade);
  const lake = new THREE.Mesh(new THREE.BoxGeometry(22, 0.16, 20), mats.ice);
  lake.position.set(0, 0.05, 0); lake.receiveShadow = true; root.add(lake);
  const edge = new THREE.Mesh(new THREE.BoxGeometry(22.5, 0.2, 20.5), new THREE.MeshStandardMaterial({ color: 0x53b8d6, roughness: 0.22, metalness: 0.16 }));
  edge.position.y = -0.08; root.add(edge);
  const lineMat = new THREE.MeshBasicMaterial({ color: 0xd7ffff, transparent: true, opacity: 0.55 });
  const cracks = [[-4, -3, 6, 0.1], [3, 2, 5, -0.22], [-2, 5, 6, 0.28], [5, -5, 4, 0.18]];
  for (const [x, z, len, rot] of cracks) {
    const line = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.022, len), lineMat);
    line.position.set(x, 0.145, z); line.rotation.y = rot; root.add(line);
  }
  const buoyGeometry = new THREE.SphereGeometry(0.32, 10, 8);
  const redBuoys = new THREE.InstancedMesh(buoyGeometry, mats.red, 2);
  const snowBuoys = new THREE.InstancedMesh(buoyGeometry, mats.snow, 2);
  const buoyDummy = new THREE.Object3D(); let redBuoyId = 0, snowBuoyId = 0;
  for (let i = 0; i < 4; i++) {
    const a = i / 4 * Math.PI * 2;
    buoyDummy.position.set(Math.cos(a) * 10, 0.42, Math.sin(a) * 9); buoyDummy.updateMatrix();
    if (i % 2) redBuoys.setMatrixAt(redBuoyId++, buoyDummy.matrix); else snowBuoys.setMatrixAt(snowBuoyId++, buoyDummy.matrix);
  }
  redBuoys.frustumCulled = false; snowBuoys.frustumCulled = false; root.add(redBuoys, snowBuoys);
  const shimmerRing = torus(root, 10.7, 0.08, mats.cyan, [0, 0.18, 0], [Math.PI / 2, 0, 0], 48);
  root.userData.iceMotion = { lineMaterial: lineMat, ring: shimmerRing, redBuoys, snowBuoys };
}

function createCanyon(THREE, root, mats, box, cylinder, torus, shadowMesh) {
  const shade = shadowMesh(12.2, new THREE.MeshBasicMaterial({ color: 0x183a50, transparent: true, opacity: 0.13, depthWrite: false }));
  shade.position.y = 0.04; root.add(shade);
  const bridge = new THREE.Group(); bridge.rotation.y = -0.42; root.add(bridge);
  box(bridge, [8.8, 0.42, 21], mats.wood, [0, 0.34, 0], { cast: true });
  const plankBatch = new THREE.InstancedMesh(new THREE.BoxGeometry(8.3, 0.06, 0.14), mats.woodLight, 12);
  const plankDummy = new THREE.Object3D(); plankBatch.frustumCulled = false;
  for (let i = 0; i < 12; i++) { plankDummy.position.set(0, 0.58, -9.5 + i * 1.72); plankDummy.updateMatrix(); plankBatch.setMatrixAt(i, plankDummy.matrix); }
  bridge.add(plankBatch);
  const fencePosts = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.17, 0.17, 0.8, 8), mats.snow, 18);
  const postDummy = new THREE.Object3D(); fencePosts.frustumCulled = false;
  let postId = 0;
  for (const side of [-1, 1]) {
    box(bridge, [0.3, 1.0, 21.5], mats.red, [side * 4.25, 0.78, 0], { cast: true });
    for (let i = 0; i < 9; i++) { postDummy.position.set(side * 4.25, 0.86, -9 + i * 2.25); postDummy.updateMatrix(); fencePosts.setMatrixAt(postId++, postDummy.matrix); }
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.18, 21), mats.snow);
    rail.position.set(side * 4.25, 1.28, 0); bridge.add(rail);
  }
  bridge.add(fencePosts);
  // A visible broad ramp folds back toward the center; the sculpted ground itself supplies the smooth incline.
  const ramp = new THREE.Mesh(new THREE.BoxGeometry(10.2, 0.24, 11), mats.woodLight);
  ramp.position.set(-5.4, -0.1, 5.1); ramp.rotation.y = -0.42; ramp.rotation.x = -0.06; root.add(ramp);
  const candyGeometry = new THREE.CylinderGeometry(0.22, 0.22, 2.1, 10);
  const candyRed = new THREE.InstancedMesh(candyGeometry, mats.red, 3);
  const candyWhite = new THREE.InstancedMesh(candyGeometry, mats.snow, 2);
  const candyDummy = new THREE.Object3D(); candyRed.frustumCulled = false; candyWhite.frustumCulled = false;
  let redId = 0, whiteId = 0;
  for (let i = 0; i < 5; i++) {
    candyDummy.position.set(-8.6 + i * 4.2, 1.2, 10.3); candyDummy.rotation.set(0, 0, Math.PI * 0.07); candyDummy.updateMatrix();
    if (i % 2) candyWhite.setMatrixAt(whiteId++, candyDummy.matrix); else candyRed.setMatrixAt(redId++, candyDummy.matrix);
  }
  root.add(candyRed, candyWhite);
  const sign = makeCanvasLabel(THREE, 'CANDY CANYON', '#fff5e7', '#a73f3d');
  sign.position.set(0, 1.15, -10.4); sign.scale.set(6.4, 1.3, 1); root.add(sign);
}

function createSummit(THREE, root, mats, cylinder, torus, shadowMesh) {
  const shade = shadowMesh(10.2, new THREE.MeshBasicMaterial({ color: 0x102e53, transparent: true, opacity: 0.15, depthWrite: false }));
  shade.position.y = 0.035; root.add(shade);
  cylinder(root, 9.4, 10.5, 0.72, mats.purple, [0, 0.16, 0], 10);
  cylinder(root, 8.7, 9.1, 0.22, mats.snow, [0, 0.62, 0], 10);
  torus(root, 9.05, 0.2, mats.gold, [0, 0.76, 0], [Math.PI / 2, 0, 0], 48);
  const dais = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 4.1, 0.46, 8), mats.cyan);
  dais.position.set(0, 0.93, 0); root.add(dais);
  const summitPosts = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.14, 0.2, 1.4, 8), mats.gold, 6);
  const summitJewels = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.36, 0), mats.mint, 6);
  const summitDummy = new THREE.Object3D(); summitPosts.frustumCulled = false; summitJewels.frustumCulled = false;
  for (let i = 0; i < 6; i++) {
    const a = i / 6 * Math.PI * 2;
    summitDummy.position.set(Math.cos(a) * 6.2, 1.35, Math.sin(a) * 6.2); summitDummy.updateMatrix(); summitPosts.setMatrixAt(i, summitDummy.matrix);
    summitDummy.position.set(Math.cos(a) * 6.2, 2.12, Math.sin(a) * 6.2); summitDummy.updateMatrix(); summitJewels.setMatrixAt(i, summitDummy.matrix);
  }
  root.add(summitPosts, summitJewels);
  const sign = makeCanvasLabel(THREE, 'AURORA SUMMIT', '#fff9d3', '#5a51b4');
  sign.position.set(0, 2.6, -5.3); sign.scale.set(6.5, 1.35, 1); root.add(sign);
}

function createCanesAndPinesInstanced(THREE, scene, mats, groundY) {
  const dummy = new THREE.Object3D();
  const hidden = new THREE.Object3D(); hidden.position.set(0, -100, 0); hidden.scale.setScalar(0); hidden.updateMatrix();
  const batch = (geometry, material, count, name) => {
    const mesh = new THREE.InstancedMesh(geometry, material, count);
    mesh.name = name; mesh.frustumCulled = false; mesh.castShadow = false; mesh.receiveShadow = false;
    mesh.instanceMatrix.setUsage(THREE.StaticDrawUsage);
    for (let i = 0; i < count; i++) mesh.setMatrixAt(i, hidden.matrix);
    scene.add(mesh); return mesh;
  };
  const place = (mesh, index, x, y, z, sx, sy, sz, rx = 0, ry = 0, rz = 0) => {
    dummy.position.set(x, y, z); dummy.scale.set(sx, sy, sz); dummy.rotation.set(rx, ry, rz); dummy.updateMatrix(); mesh.setMatrixAt(index, dummy.matrix);
  };
  const canePoints = [[-3, 22], [3, 22], [-21, 8], [21, 8], [-21, -8], [21, -8], [-4, -22], [4, -22], [0, 0]];
  const pinePoints = [[-25, 16, 'mint'], [25, 16, 'purple'], [-25, -16, 'purple'], [25, -16, 'mint'], [-18, 0, 'purple'], [18, 0, 'mint'], [0, 25, 'purple'], [0, -25, 'mint'], [-26, -2, 'mint']];
  const shadowMat = new THREE.MeshBasicMaterial({ color: 0x102d4b, transparent: true, opacity: 0.17, depthWrite: false });
  const shadowGeometry = new THREE.CircleGeometry(1, 18);
  const caneBody = batch(new THREE.CylinderGeometry(0.25, 0.29, 1, 10), mats.snow, canePoints.length, 'Instanced candy cane shafts');
  const caneStripes = batch(new THREE.CylinderGeometry(0.265, 0.265, 0.2, 10), mats.red, canePoints.length * 5, 'Instanced candy cane stripes');
  const caneHookWhite = batch(new THREE.TorusGeometry(0.48, 0.22, 7, 12, Math.PI * 1.5), mats.snow, canePoints.length, 'Instanced candy cane hooks');
  const caneHookRed = batch(new THREE.TorusGeometry(0.48, 0.225, 7, 12, Math.PI * 0.42), mats.red, canePoints.length, 'Instanced candy cane hook stripes');
  const pineTrunks = batch(new THREE.CylinderGeometry(0.24, 0.35, 1.55, 7), mats.woodLight, pinePoints.length, 'Instanced pine trunks');
  const pineBase = batch(new THREE.ConeGeometry(1, 2.25, 7), mats.mint, pinePoints.length, 'Instanced pine lower tiers');
  const pineMiddleCyan = batch(new THREE.ConeGeometry(1, 2.25, 7), mats.cyan, pinePoints.length, 'Instanced pine middle tiers cyan');
  const pineMiddlePurple = batch(new THREE.ConeGeometry(1, 2.25, 7), mats.purple, pinePoints.length, 'Instanced pine middle tiers purple');
  const pineTop = batch(new THREE.ConeGeometry(1, 2.25, 7), mats.cyan, pinePoints.length, 'Instanced pine top tiers');
  const pinePoms = batch(new THREE.OctahedronGeometry(0.25, 0), mats.gold, pinePoints.length, 'Instanced pine toppers');
  pineBase.castShadow = pineMiddleCyan.castShadow = pineMiddlePurple.castShadow = pineTop.castShadow = true;
  const shadows = batch(shadowGeometry, shadowMat, canePoints.length + pinePoints.length, 'Instanced prop shadows');
  for (let i = 0; i < canePoints.length; i++) {
    const [x, z] = canePoints[i], scale = 0.88 + (i % 3) * 0.045, height = 2.45 + (i % 3) * 0.25, floor = groundY(x, z);
    place(caneBody, i, x, floor + height * scale / 2, z, scale, height * scale, scale);
    for (let j = 0; j < 5; j++) place(caneStripes, i * 5 + j, x, floor + (0.27 + j * 0.43) * scale, z, scale, scale, scale);
    place(caneHookWhite, i, x + 0.27 * scale, floor + height * 0.58 * scale, z, scale, scale, scale, 0, 0, Math.PI);
    place(caneHookRed, i, x + 0.27 * scale, floor + height * 0.58 * scale, z + 0.012 * scale, scale, scale, scale, 0, 0, Math.PI);
    place(shadows, i, x, floor + 0.035, z, 0.82 * scale, 0.64 * scale, 1, -Math.PI / 2);
  }
  for (let i = 0; i < pinePoints.length; i++) {
    const [x, z, tone] = pinePoints[i], scale = 0.92 + (i % 3) * 0.09, floor = groundY(x, z);
    place(pineTrunks, i, x, floor + 0.78 * scale, z, scale, scale, scale);
    for (let tier = 0; tier < 3; tier++) {
      const radius = 1.55 - tier * 0.34, y = floor + (1.65 + tier * 1.18) * scale;
      place(tier === 0 ? pineBase : tier === 1 && tone === 'purple' ? pineMiddlePurple : tier === 1 ? pineMiddleCyan : pineTop, i, x, y, z, radius * scale, scale, radius * scale);
    }
    place(pinePoms, i, x, floor + 5.0 * scale, z, scale, scale, scale);
    place(shadows, canePoints.length + i, x, floor + 0.035, z, 1.32 * scale, 1.02 * scale, 1, -Math.PI / 2);
  }
  for (const mesh of [caneBody, caneStripes, caneHookWhite, caneHookRed, pineTrunks, pineBase, pineMiddleCyan, pineMiddlePurple, pineTop, pinePoms, shadows]) mesh.instanceMatrix.needsUpdate = true;
}

function createCanesAndPines(THREE, scene, mats, cylinder, torus, shadowMesh, groundY) {
  const cane = (x, z, height = 2.8, scale = 1) => {
    const group = new THREE.Group();
    group.position.set(x, groundY(x, z), z); group.scale.setScalar(scale); scene.add(group);
    const shadow = shadowMesh(1.15); shadow.position.y = 0.04; group.add(shadow);
    cylinder(group, 0.23, 0.26, height, mats.snow, [0, height / 2, 0], 10);
    for (let i = 0; i < 5; i++) cylinder(group, 0.255, 0.255, 0.21, mats.red, [0, 0.28 + i * 0.43, 0], 10);
    const hook = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.22, 8, 14, Math.PI), mats.snow);
    hook.position.set(0.3, height * 0.57, 0); hook.rotation.z = Math.PI; group.add(hook);
    const stripe = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.225, 8, 14, Math.PI), mats.red);
    stripe.position.set(0.3, height * 0.57, 0.015); stripe.rotation.z = Math.PI; group.add(stripe);
  };
  [[-22, 7], [-11, 7], [-22, 25], [-12, 25], [-24, 14], [-8, 14], [-20, 4], [-9, 21], [-24, 21]].forEach(([x, z], i) => cane(x, z, 2.4 + (i % 3) * 0.3, 0.9));

  const pine = (x, z, scale, tone) => {
    const group = new THREE.Group(); group.position.set(x, groundY(x, z), z); group.scale.setScalar(scale); scene.add(group);
    const shadow = shadowMesh(1.3); shadow.position.y = 0.035; group.add(shadow);
    cylinder(group, 0.28, 0.4, 1.55, mats.woodLight, [0, 0.78, 0], 7);
    for (let i = 0; i < 3; i++) {
      const mat = tone === 'purple' && i === 1 ? mats.purple : i === 0 ? mats.mint : mats.cyan;
      const layer = new THREE.Mesh(new THREE.ConeGeometry(1.55 - i * 0.34, 2.25, 7), mat);
      layer.position.y = 1.65 + i * 1.18; layer.castShadow = true; group.add(layer);
    }
    const pom = new THREE.Mesh(new THREE.OctahedronGeometry(0.25, 0), mats.gold); pom.position.y = 5.0; group.add(pom);
  };
  [[-21, 9, 0.82, 'mint'], [-9, 8, 0.7, 'mint'], [-21, 23, 0.88, 'mint'], [20, 24, 0.82, 'cyan'], [7, 21, 0.65, 'cyan'], [22, -20, 0.7, 'purple'], [9, -22, 0.86, 'mint'], [-21, -22, 0.75, 'purple'], [-8, -23, 0.65, 'cyan']].forEach(([x, z, s, c]) => pine(x, z, s, c));
}

function createZoneLabels(THREE, scene, groundY) {
  const labels = [
    ['SNOW MEADOW', -15, 9, '#27638d', '#f7ffff'],
    ['FROZEN LAKE', 14, 7, '#145876', '#c9fcff'],
    ['CANDY CANYON', 14, -8, '#844d3c', '#fff4e5'],
    ['AURORA SUMMIT', -14, -7, '#4c5685', '#f6ffff'],
  ];
  for (const [text, x, z, ink, fill] of labels) {
    const sprite = makeCanvasLabel(THREE, text, fill, ink);
    sprite.position.set(x, groundY(x, z) + 0.28, z); sprite.scale.set(6.3, 1.25, 1); scene.add(sprite);
  }
}

function makeCanvasLabel(THREE, text, color, backing) {
  const canvas = document.createElement('canvas'); canvas.width = 512; canvas.height = 110;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, 512, 110);
  ctx.fillStyle = backing;
  ctx.globalAlpha = 0.74;
  ctx.beginPath(); ctx.roundRect(8, 8, 496, 94, 30); ctx.fill();
  ctx.globalAlpha = 1;
  ctx.fillStyle = color; ctx.font = '900 46px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.letterSpacing = '4px';
  ctx.shadowColor = 'rgba(25,62,90,.22)'; ctx.shadowBlur = 5;
  ctx.fillText(text, 256, 57, 470);
  const texture = new THREE.CanvasTexture(canvas); texture.colorSpace = THREE.SRGBColorSpace;
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture, transparent: true, depthWrite: false, sizeAttenuation: true }));
  return sprite;
}

function addFloatingSnow(THREE, scene) {
  const cloudMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85, transparent: true, opacity: 0.72 });
  const positions = [[-30, 3, -12], [30, 4, -8], [-28, 2.7, 18], [28, 4.2, 17], [6, 6, -31], [-13, 5, -32]];
  const puffs = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 9, 7), cloudMat, positions.length * 4);
  const dummy = new THREE.Object3D(); puffs.frustumCulled = false; puffs.castShadow = false; puffs.receiveShadow = false;
  for (let p = 0; p < positions.length; p++) {
    const [x, y, z] = positions[p];
    for (let i = 0; i < 4; i++) {
      dummy.position.set(x + (i - 1.5) * 0.9, y + Math.sin(i) * 0.2, z + (i % 2) * 0.5);
      dummy.scale.set(1.35, 0.48, 0.7); dummy.updateMatrix(); puffs.setMatrixAt(p * 4 + i, dummy.matrix);
    }
  }
  scene.add(puffs);
}

function makeAmbientSnowPool(THREE, scene, count) {
  let seed = 78123;
  const random = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  const mesh = new THREE.InstancedMesh(
    new THREE.IcosahedronGeometry(1, 0),
    new THREE.MeshBasicMaterial({ color: 0xeafaff, transparent: true, opacity: 0.72, depthWrite: false, toneMapped: false }),
    count,
  );
  mesh.frustumCulled = false; mesh.castShadow = false; mesh.receiveShadow = false; mesh.renderOrder = 2;
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  const dummy = new THREE.Object3D();
  const flakes = [];
  for (let i = 0; i < count; i++) {
    const flake = { x: 0, y: 0, z: 0, phase: random() * Math.PI * 2, speed: 0.7 + random() * 1.25, size: 0.055 + random() * 0.07, windX: (random() - 0.5) * 0.42, windZ: (random() - 0.5) * 0.34 };
    flake.x = (random() - 0.5) * 36; flake.y = 4 + random() * 12; flake.z = (random() - 0.5) * 36;
    flakes.push(flake);
    dummy.position.set(flake.x, flake.y, flake.z); dummy.scale.setScalar(flake.size); dummy.updateMatrix(); mesh.setMatrixAt(i, dummy.matrix);
  }
  mesh.instanceMatrix.needsUpdate = true;
  scene.add(mesh);
  return { mesh, flakes, dummy, random };
}

function updateAmbientSnow(pool, centerX, centerZ, dt, time) {
  const { mesh, flakes, dummy, random } = pool;
  for (let i = 0; i < flakes.length; i++) {
    const flake = flakes[i];
    flake.phase += dt * 0.72;
    flake.x += (flake.windX + Math.sin(time * 0.7 + flake.phase) * 0.09) * dt;
    flake.y -= flake.speed * dt;
    flake.z += (flake.windZ + Math.cos(time * 0.55 + flake.phase) * 0.07) * dt;
    if (flake.y < -0.4 || Math.abs(flake.x - centerX) > 19 || Math.abs(flake.z - centerZ) > 19) {
      flake.x = centerX + (random() - 0.5) * 36;
      flake.y = 8 + random() * 10;
      flake.z = centerZ + (random() - 0.5) * 36;
    }
    const pulse = 0.86 + (Math.sin(time * 1.6 + flake.phase) + 1) * 0.08;
    dummy.position.set(flake.x, flake.y, flake.z);
    dummy.rotation.set(flake.phase * 0.3, flake.phase, flake.phase * 0.2);
    dummy.scale.setScalar(flake.size * pulse); dummy.updateMatrix(); mesh.setMatrixAt(i, dummy.matrix);
  }
  mesh.instanceMatrix.needsUpdate = true;
}

function createPickups(THREE, root, mats, shared, groundY, count) {
  const snowMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.2, metalness: 0.05, emissive: 0x9deeff, emissiveIntensity: 0.12 });
  const crystalMat = new THREE.MeshStandardMaterial({ color: 0xa6ffff, roughness: 0.12, metalness: 0.22, emissive: 0x4de6f3, emissiveIntensity: 0.45 });
  const colors = [0xdfffff, 0xb5fff3, 0xbdd8ff, 0xfff1c3];
  let seed = 93017;
  const random = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  const pickups = [];
  for (let i = 0; i < count; i++) {
    const quadrant = i % 4;
    const xSign = quadrant === 1 || quadrant === 2 ? 1 : -1;
    const zSign = quadrant === 2 || quadrant === 3 ? -1 : 1;
    let x = xSign * (5.2 + random() * 16.7);
    let z = zSign * (5.2 + random() * 16.7);
    const starterFlurry = [[-14.2, 13.8], [-14.2, 10.5], [-14.2, 7.2], [-14.2, 4.0]];
    if (i < starterFlurry.length) [x, z] = starterFlurry[i];
    const crystal = i % 4 === 1 || i % 11 === 0;
    const group = new THREE.Group(); group.position.set(x, groundY(x, z) + 0.25, z); root.add(group);
    const shadow = new THREE.Mesh(new THREE.CircleGeometry(0.73, 14), new THREE.MeshBasicMaterial({ color: 0x183e62, transparent: true, opacity: 0.19, depthWrite: false }));
    shadow.rotation.x = -Math.PI / 2; shadow.position.set(x, groundY(x, z) + 0.045, z); shadow.renderOrder = 2; root.add(shadow);
    if (crystal) {
      for (let j = 0; j < 3; j++) {
        const shard = new THREE.Mesh(new THREE.OctahedronGeometry(0.33 + random() * 0.12, 0), crystalMat);
        shard.position.set((j - 1) * 0.27, j === 1 ? 0.18 : 0.05, (random() - 0.5) * 0.22);
        shard.scale.set(0.78, 1.35 + random() * 0.4, 0.78); shard.rotation.y = random() * Math.PI; shard.castShadow = true; group.add(shard);
      }
      const halo = new THREE.Mesh(new THREE.TorusGeometry(0.44, 0.035, 5, 20), new THREE.MeshBasicMaterial({ color: colors[i % colors.length], transparent: true, opacity: 0.8 }));
      halo.rotation.x = Math.PI / 2; halo.position.y = -0.06; group.add(halo);
    } else {
      for (let j = 0; j < 4; j++) {
        const r = 0.3 + random() * 0.2;
        const mound = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), snowMat);
        mound.position.set((random() - 0.5) * 0.52, (j === 0 ? 0.0 : 0.03 + random() * 0.15), (random() - 0.5) * 0.4);
        mound.scale.set(1.15, 0.72, 1.0); mound.castShadow = true; group.add(mound);
      }
    }
    pickups.push({ x, z, group, shadow, crystal, tutorial: i < 4, active: true, respawn: 0, phase: random() * 8, grow: 1 });
  }
  return pickups;
}

function createInstancedPickups(THREE, root, mats, groundY, count) {
  const snowMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.2, metalness: 0.05, emissive: 0x9deeff, emissiveIntensity: 0.12 });
  const crystalMat = new THREE.MeshStandardMaterial({ color: 0xa6ffff, roughness: 0.12, metalness: 0.22, emissive: 0x4de6f3, emissiveIntensity: 0.45 });
  const snowBatch = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), snowMat, count * 4);
  const crystalBatch = new THREE.InstancedMesh(new THREE.OctahedronGeometry(1, 0), crystalMat, count * 3);
  const haloBatch = new THREE.InstancedMesh(new THREE.TorusGeometry(0.44, 0.035, 5, 20), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.8 }), count);
  const shadowBatch = new THREE.InstancedMesh(new THREE.CircleGeometry(1, 14), new THREE.MeshBasicMaterial({ color: 0x183e62, transparent: true, opacity: 0.19, depthWrite: false }), count);
  const dummy = new THREE.Object3D();
  const hidden = new THREE.Object3D(); hidden.position.set(0, -100, 0); hidden.scale.setScalar(0); hidden.updateMatrix();
  for (const batch of [snowBatch, crystalBatch, haloBatch, shadowBatch]) {
    batch.frustumCulled = false; batch.castShadow = false; batch.receiveShadow = false;
    batch.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    for (let i = 0; i < batch.count; i++) batch.setMatrixAt(i, hidden.matrix);
    root.add(batch);
  }
  shadowBatch.renderOrder = 2;
  const colors = [0xdfffff, 0xb5fff3, 0xbdd8ff, 0xfff1c3];
  let seed = 93017;
  const random = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  const starterFlurry = [[-14.2, 13.8], [-14.2, 10.5], [-14.2, 7.2], [-14.2, 4.0]];
  let snowId = 0, crystalId = 0, haloId = 0;
  const pickups = [];
  for (let i = 0; i < count; i++) {
    const quadrant = i % 4;
    const xSign = quadrant === 1 || quadrant === 2 ? 1 : -1;
    const zSign = quadrant === 2 || quadrant === 3 ? -1 : 1;
    let x = xSign * (5.2 + random() * 16.7), z = zSign * (5.2 + random() * 16.7);
    if (i < starterFlurry.length) [x, z] = starterFlurry[i];
    const crystal = i % 4 === 1 || i % 11 === 0;
    const group = new THREE.Object3D(); group.position.set(x, groundY(x, z) + 0.25, z);
    const shadow = new THREE.Object3D(); shadow.position.set(x, groundY(x, z) + 0.045, z); shadow.scale.set(0.73, 0.57, 1); shadow.rotation.x = -Math.PI / 2;
    const parts = [];
    let ownHalo = -1;
    if (crystal) {
      for (let j = 0; j < 3; j++) {
        const radius = 0.33 + random() * 0.12;
        parts.push({ batch: crystalBatch, id: crystalId++, p: [(j - 1) * 0.27, j === 1 ? 0.18 : 0.05, (random() - 0.5) * 0.22], s: [radius * 0.78, radius * (1.35 + random() * 0.4), radius * 0.78], r: [0, random() * Math.PI, 0] });
      }
      ownHalo = haloId++;
      haloBatch.setColorAt(ownHalo, new THREE.Color(colors[i % colors.length]));
    } else {
      for (let j = 0; j < 4; j++) {
        const radius = 0.3 + random() * 0.2;
        parts.push({ batch: snowBatch, id: snowId++, p: [(random() - 0.5) * 0.52, j === 0 ? 0 : 0.03 + random() * 0.15, (random() - 0.5) * 0.4], s: [radius * 1.15, radius * 0.72, radius] , r: [0, 0, 0] });
      }
    }
    pickups.push({ x, z, group, shadow, crystal, tutorial: i < 4, active: true, respawn: 0, phase: random() * 8, grow: 1, parts, haloId: ownHalo });
  }
  if (haloBatch.instanceColor) haloBatch.instanceColor.needsUpdate = true;
  const batches = { snow: snowBatch, crystal: crystalBatch, halo: haloBatch, shadow: shadowBatch, dummy };
  root.userData.pickupInstancing = batches;
  updatePickupInstances(THREE, pickups, batches);
  return pickups;
}

function updatePickupInstances(THREE, pickups, batches) {
  if (!batches) return;
  const { dummy, snow, crystal, halo, shadow } = batches;
  for (let i = 0; i < pickups.length; i++) {
    const pickup = pickups[i], group = pickup.group, visible = pickup.active && group.visible;
    const gs = visible ? group.scale.x : 0;
    const cos = Math.cos(group.rotation.y), sin = Math.sin(group.rotation.y);
    for (const part of pickup.parts) {
      if (gs > 0) {
        const lx = part.p[0] * gs, lz = part.p[2] * gs;
        dummy.position.set(group.position.x + lx * cos + lz * sin, group.position.y + part.p[1] * gs, group.position.z - lx * sin + lz * cos);
        dummy.rotation.set(part.r[0], part.r[1] + group.rotation.y, part.r[2]);
        dummy.scale.set(part.s[0] * gs, part.s[1] * gs, part.s[2] * gs);
      } else dummy.scale.setScalar(0);
      dummy.updateMatrix(); part.batch.setMatrixAt(part.id, dummy.matrix);
    }
    if (pickup.haloId >= 0) {
      if (gs > 0) {
        dummy.position.set(group.position.x, group.position.y - 0.06 * gs, group.position.z);
        dummy.rotation.set(Math.PI / 2, group.rotation.y, 0); dummy.scale.setScalar(gs);
      } else dummy.scale.setScalar(0);
      dummy.updateMatrix(); halo.setMatrixAt(pickup.haloId, dummy.matrix);
    }
    if (pickup.shadow.visible) {
      dummy.position.copy(pickup.shadow.position); dummy.rotation.copy(pickup.shadow.rotation); dummy.scale.copy(pickup.shadow.scale);
    } else dummy.scale.setScalar(0);
    dummy.updateMatrix(); shadow.setMatrixAt(i, dummy.matrix);
  }
  snow.instanceMatrix.needsUpdate = true; crystal.instanceMatrix.needsUpdate = true;
  halo.instanceMatrix.needsUpdate = true; shadow.instanceMatrix.needsUpdate = true;
}

function createPlayer(THREE, scene, mats, groundY, palette = null) {
  const group = new THREE.Group(); scene.add(group);
  const shadow = new THREE.Mesh(new THREE.CircleGeometry(0.82, 22), new THREE.MeshBasicMaterial({ color: 0x08243c, transparent: true, opacity: 0.23, depthWrite: false }));
  shadow.rotation.x = -Math.PI / 2; shadow.renderOrder = 3; scene.add(shadow);
  const coat = new THREE.MeshStandardMaterial({ color: palette?.coat ?? 0x2686d4, roughness: 0.28, metalness: 0.06 });
  const face = new THREE.MeshStandardMaterial({ color: 0xffe4bd, roughness: 0.58 });
  const boots = new THREE.MeshStandardMaterial({ color: palette?.boots ?? 0x283d62, roughness: 0.37 });
  const scarf = new THREE.MeshStandardMaterial({ color: palette?.scarf ?? 0xff5b63, roughness: 0.34 });
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.82, 0.56), coat); body.position.y = 0.82; body.castShadow = true; group.add(body);
  const trim = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.19, 0.61), scarf); trim.position.set(0, 1.02, 0); group.add(trim);
  const scarfTail = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.6, 0.13), scarf); scarfTail.position.set(-0.27, 0.57, -0.27); scarfTail.rotation.x = -0.2; group.add(scarfTail);
  scarfTail.userData.restZ = scarfTail.rotation.z;
  const arms = [];
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.64, 0.62), face); head.position.y = 1.49; head.castShadow = true; group.add(head);
  const hat = new THREE.Mesh(new THREE.BoxGeometry(0.77, 0.18, 0.69), scarf); hat.position.y = 1.85; group.add(hat);
  const hatTop = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.34, 0.5), new THREE.MeshStandardMaterial({ color: palette?.hat ?? 0x386bd8, roughness: 0.3 })); hatTop.position.set(0, 2.08, -0.02); group.add(hatTop);
  const pom = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 8), mats.snow); pom.position.set(0, 2.3, -0.02); group.add(pom);
  const eyeMat = new THREE.MeshStandardMaterial({ color: 0x17334b, roughness: 0.25 });
  for (const x of [-0.17, 0.17]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 8), eyeMat); eye.position.set(x, 1.52, 0.322); group.add(eye);
  }
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.3, 6), new THREE.MeshStandardMaterial({ color: 0xff9c39, roughness: 0.38 }));
  nose.rotation.x = Math.PI / 2; nose.position.set(0, 1.42, 0.42); group.add(nose);
  const armMat = new THREE.MeshStandardMaterial({ color: 0x4da7ec, roughness: 0.3 });
  for (const side of [-1, 1]) {
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.5, 0.2), armMat);
    arm.position.set(side * 0.48, 1.05, 0.22); arm.rotation.x = -0.64; arm.rotation.z = side * -0.18; arm.userData.restZ = arm.rotation.z; group.add(arm); arms.push(arm);
  }
  const leftFoot = new THREE.Mesh(new THREE.BoxGeometry(0.31, 0.36, 0.48), boots); leftFoot.position.set(-0.22, 0.18, 0.04); leftFoot.castShadow = true; group.add(leftFoot);
  const rightFoot = new THREE.Mesh(new THREE.BoxGeometry(0.31, 0.36, 0.48), boots); rightFoot.position.set(0.22, 0.18, 0.04); rightFoot.castShadow = true; group.add(rightFoot);
  group.traverse(object => { if (object.isMesh) object.castShadow = false; });
  return { group, shadow, leftFoot, rightFoot, arms, scarfTail, pom };
}

function createRivals(THREE, scene, mats, groundY, shared, visible = true) {
  const names = ['PIP', 'BOP', 'MINTY', 'ZIP', 'GLACIER', 'PEBBLE', 'BLIZZ', 'TUNDRA', 'JINGLE', 'FROST'];
  const starts = [[-21, 10], [-9, 21], [10, 19], [20, 11], [8, 22], [18, -18], [8, -21], [21, -9], [-18, -17], [-8, -20]];
  const palettes = [
    { coat: 0xf04e54, scarf: 0xffe06c, hat: 0xa8374c, boots: 0x55384e, accent: 0xff91ac },
    { coat: 0xff9c39, scarf: 0x6f50cf, hat: 0xf05543, boots: 0x5c3b4c, accent: 0xffbb75 },
    { coat: 0x42d4a4, scarf: 0x2d8b67, hat: 0x147e70, boots: 0x245947, accent: 0x8effce },
    { coat: 0x9559ee, scarf: 0xffd552, hat: 0x563bb4, boots: 0x483d7d, accent: 0xd4acff },
    { coat: 0xf36ca7, scarf: 0x58c8ed, hat: 0xa33b83, boots: 0x5b416d, accent: 0xffa8d1 },
    { coat: 0x3ac7db, scarf: 0x326fb3, hat: 0x217f9c, boots: 0x315b81, accent: 0x98f6ff },
    { coat: 0xffce4b, scarf: 0xf45d63, hat: 0xbd7e2b, boots: 0x664856, accent: 0xffee94 },
    { coat: 0x6484ef, scarf: 0xff8359, hat: 0x3b4fb1, boots: 0x37446f, accent: 0xa9bdff },
    { coat: 0x8cce4b, scarf: 0x54a1d6, hat: 0x5a9d3b, boots: 0x456744, accent: 0xd5ff9d },
    { coat: 0xe36a4e, scarf: 0x50d5c8, hat: 0xa34556, boots: 0x5c414f, accent: 0xffb6a2 },
  ];
  return starts.map(([x, z], index) => {
    const palette = palettes[index];
    const skill = 0.8 + (index % 4) * 0.045;
    const baseSize = 0.5 + (index % 3) * 0.09;
    const baseSpeed = 4.05 + (index % 4) * 0.22 + skill * 0.28;
    const avatar = createPlayer(THREE, scene, mats, groundY, palette);
    const snow = createSnowball(THREE, scene, mats, shared, groundY, palette.accent);
    avatar.group.visible = visible; avatar.shadow.visible = visible;
    snow.mesh.visible = visible; snow.shadow.visible = visible;
    return {
      id: `rival-${index}`, name: names[index], index, palette, avatar, snow,
      startX: x, startZ: z, x, z, vx: 0, vz: 0, faceX: 0, faceZ: index % 2 ? 1 : -1,
      size: baseSize, baseSize, radius: ballRadius(baseSize), coins: 0,
      skill, baseSpeed, speed: baseSpeed, goal: null, targetTimer: index * 0.05, ballBounce: 0,
      returning: false, walkTime: index * 0.7, hitCooldown: 0, freezeTimer: 0, freezeMesh: null,
      status: 'active', flightY: 0, flightAge: 0, flightVx: 0, flightVy: 0, flightVz: 0, respawnTimer: 0,
    };
  });
}

function createGuideArrows(THREE, scene) {
  const shape = new THREE.Shape();
  shape.moveTo(0, 1.0); shape.lineTo(0.57, 0.28); shape.lineTo(0.23, 0.33);
  shape.lineTo(0.23, -0.78); shape.lineTo(-0.23, -0.78); shape.lineTo(-0.23, 0.33);
  shape.lineTo(-0.57, 0.28); shape.closePath();
  const geometry = new THREE.ShapeGeometry(shape);
  const arrows = [];
  for (let i = 0; i < 5; i++) {
    const group = new THREE.Group();
    const arrowMaterial = new THREE.MeshStandardMaterial({ color: 0x82f5ff, emissive: 0x05cfff, emissiveIntensity: 1.15, transparent: true, opacity: 0.96, side: THREE.DoubleSide, depthWrite: false, roughness: 0.18, metalness: 0.12 });
    const mesh = new THREE.Mesh(geometry, arrowMaterial);
    mesh.rotation.x = -Math.PI / 2; mesh.position.y = 0.025; group.add(mesh);
    const halo = new THREE.Mesh(new THREE.RingGeometry(0.48, 0.78, 20), new THREE.MeshBasicMaterial({ color: 0x49efff, transparent: true, opacity: 0.44, side: THREE.DoubleSide, depthWrite: false }));
    halo.rotation.x = -Math.PI / 2; halo.position.y = 0.012; group.add(halo);
    const arrow3dMat = new THREE.MeshStandardMaterial({ color: 0x8bfbff, emissive: 0x00d9ff, emissiveIntensity: 1.45, roughness: 0.12, metalness: 0.1 });
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.58, 7), arrow3dMat);
    shaft.rotation.x = -Math.PI / 2; shaft.position.set(0, 0.26, -0.22); group.add(shaft);
    const pointer = new THREE.Mesh(new THREE.ConeGeometry(0.38, 0.48, 5), new THREE.MeshStandardMaterial({ color: 0xe5ffff, emissive: 0x2ae9ff, emissiveIntensity: 1.15, roughness: 0.12 }));
    pointer.rotation.x = -Math.PI / 2; pointer.position.set(0, 0.26, -0.57); group.add(pointer);
    group.visible = false; group.renderOrder = 5; scene.add(group); arrows.push(group);
  }
  return arrows;
}

function createPlayerCrown(THREE, parent, mats) {
  const group = new THREE.Group(); group.position.set(0, 2.68, 0); group.visible = false; parent.add(group);
  const gold = new THREE.MeshStandardMaterial({ color: 0xffd24b, emissive: 0xd68c1b, emissiveIntensity: 0.42, metalness: 0.7, roughness: 0.18 });
  const band = new THREE.Mesh(new THREE.TorusGeometry(0.43, 0.085, 8, 20), gold); band.rotation.x = Math.PI / 2; group.add(band);
  for (let i = 0; i < 5; i++) {
    const point = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.45 + (i === 2 ? 0.12 : 0), 4), gold);
    const a = (i / 5) * Math.PI * 2; point.position.set(Math.cos(a) * 0.34, 0.27 + (i === 2 ? 0.06 : 0), Math.sin(a) * 0.34); group.add(point);
  }
  const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.15, 0), new THREE.MeshStandardMaterial({ color: 0x78edff, emissive: 0x36cfee, emissiveIntensity: 0.6 }));
  gem.position.set(0, 0.26, 0.41); group.add(gem);
  return group;
}

function createPetCompanion(THREE, scene, petInfo, index = 0) {
  const group = new THREE.Group(); scene.add(group);
  const coat = new THREE.MeshStandardMaterial({ color: petInfo.coat, roughness: 0.34 });
  const belly = new THREE.MeshStandardMaterial({ color: petInfo.belly, roughness: 0.45 });
  const accent = new THREE.MeshStandardMaterial({ color: petInfo.accent, roughness: 0.32, emissive: petInfo.accent, emissiveIntensity: 0.08 });
  const eye = new THREE.MeshStandardMaterial({ color: 0x17334b, roughness: 0.25 });
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.66, 0.48), coat); body.position.y = 0.58; group.add(body);
  const tummy = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.42, 0.12), belly); tummy.position.set(0, 0.56, 0.27); group.add(tummy);
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.45, 0.48), coat); head.position.set(0, 1.08, 0.04); group.add(head);
  const leftEye = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 6), eye); leftEye.position.set(-0.12, 1.12, 0.285); group.add(leftEye);
  const rightEye = leftEye.clone(); rightEye.position.x = 0.12; group.add(rightEye);
  const leftFoot = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.18, 0.27), accent); leftFoot.position.set(-0.19, 0.16, 0.06); group.add(leftFoot);
  const rightFoot = leftFoot.clone(); rightFoot.position.x = 0.19; group.add(rightFoot);
  if (petInfo.id === 'penguin') {
    const beak = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.22, 5), accent); beak.rotation.x = Math.PI / 2; beak.position.set(0, 1.02, 0.33); group.add(beak);
    for (const side of [-1, 1]) { const flipper = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.4, 0.22), coat); flipper.position.set(side * 0.37, 0.58, 0.02); flipper.rotation.z = side * -0.24; group.add(flipper); }
  } else if (petInfo.id === 'fox') {
    for (const side of [-1, 1]) { const ear = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.42, 4), coat); ear.position.set(side * 0.17, 1.48, 0); group.add(ear); }
    const snout = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.18, 0.24), belly); snout.position.set(0, 1.0, 0.34); group.add(snout);
    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.72, 5), belly); tail.rotation.x = Math.PI / 2; tail.position.set(0, 0.56, -0.45); group.add(tail);
  } else {
    const horn1 = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.34, 5), belly); horn1.position.set(-0.18, 1.42, 0); group.add(horn1);
    const horn2 = horn1.clone(); horn2.position.x = 0.18; group.add(horn2);
    const smile = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.06, 0.08), accent); smile.position.set(0, 0.96, 0.28); group.add(smile);
  }
  const shadow = new THREE.Mesh(new THREE.CircleGeometry(0.58, 14), new THREE.MeshBasicMaterial({ color: 0x123650, transparent: true, opacity: 0.16, depthWrite: false }));
  shadow.rotation.x = -Math.PI / 2; shadow.renderOrder = 3; scene.add(shadow);
  group.scale.setScalar(0.66);
  return { id: petInfo.id, index, group, shadow, phase: index * 1.7 };
}

function createSnowball(THREE, scene, mats, shared, groundY, accent = 0x8fdff3) {
  const material = new THREE.MeshStandardMaterial({ color: 0xf6fdff, roughness: 0.18, metalness: 0.06, emissive: accent, emissiveIntensity: 0.08 });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 18), material);
  mesh.castShadow = false; mesh.receiveShadow = false; scene.add(mesh);
  for (let i = 0; i < 10; i++) {
    const a = i * 2.399;
    const dot = new THREE.Mesh(new THREE.SphereGeometry(0.035 + (i % 3) * 0.012, 6, 5), new THREE.MeshBasicMaterial({ color: i % 2 ? 0xa7f8ff : 0xffffff, transparent: true, opacity: 0.9 }));
    const y = 0.66 - ((i * 0.137) % 1.32);
    const ring = Math.sqrt(Math.max(0.01, 1 - y * y));
    dot.position.set(Math.cos(a) * ring, y, Math.sin(a) * ring);
    dot.userData.unitPosition = dot.position.clone(); mesh.add(dot);
  }
  const band = new THREE.Mesh(new THREE.TorusGeometry(0.83, 0.025, 5, 24), new THREE.MeshStandardMaterial({ color: accent, emissive: accent, emissiveIntensity: 0.44, transparent: true, opacity: 0.85 }));
  band.rotation.set(0.82, 0.35, 0.28); mesh.add(band);
  const shadow = new THREE.Mesh(new THREE.CircleGeometry(1, 28), new THREE.MeshBasicMaterial({ color: 0x0a263e, transparent: true, opacity: 0.2, depthWrite: false }));
  shadow.rotation.x = -Math.PI / 2; shadow.renderOrder = 3; scene.add(shadow);
  return { mesh, shadow, band };
}

function addSnowballStrata(THREE, parent) {
  const accents = [0xe7fdff, 0xc8f4ff, 0xffffff];
  const rings = [];
  for (let i = 0; i < 3; i++) {
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.82 - i * 0.1, 0.018 + i * 0.004, 5, 28),
      new THREE.MeshStandardMaterial({ color: accents[i], emissive: 0x9deeff, emissiveIntensity: 0.08, roughness: 0.32, transparent: true, opacity: 0.62 })
    );
    ring.rotation.set(0.56 + i * 0.7, i * 1.2, 0.32 + i * 0.4); ring.renderOrder = 3; parent.add(ring); rings.push(ring);
  }
  return rings;
}

function createSnowballToyBits(THREE, parent) {
  const colors = [0xffd45b, 0xff687b, 0x58e0d0, 0x9a82ff, 0xffa24e, 0x8cefff];
  const points = [[0.28,0.82,0.49],[-0.72,0.48,0.5],[0.82,0.18,-0.47],[-0.22,-0.7,0.68],[0.48,-0.52,-0.7],[-0.77,-0.14,-0.62]];
  return points.map((point, index) => {
    const material = new THREE.MeshStandardMaterial({ color: colors[index], emissive: colors[index], emissiveIntensity: 0.28, roughness: 0.3, metalness: 0.12 });
    const mesh = new THREE.Mesh(new THREE.OctahedronGeometry(0.105, 0), material);
    const length = Math.hypot(...point); mesh.position.set(point[0] / length * 1.01, point[1] / length * 1.01, point[2] / length * 1.01);
    mesh.scale.setScalar(0); mesh.visible = false; mesh.castShadow = false; parent.add(mesh); return mesh;
  });
}

function makeRollingTrackPool(THREE, scene, capacity) {
  const material = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.19, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, side: THREE.DoubleSide });
  const mesh = new THREE.InstancedMesh(new THREE.CircleGeometry(1, 20), material, capacity);
  mesh.frustumCulled = false; mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); mesh.renderOrder = 2;
  const dummy = new THREE.Object3D(), hidden = new THREE.Object3D(); hidden.position.set(0,-100,0); hidden.scale.setScalar(0); hidden.updateMatrix();
  for (let i = 0; i < capacity; i++) mesh.setMatrixAt(i, hidden.matrix);
  scene.add(mesh);
  const flat = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1,0,0), -Math.PI / 2);
  const axis = new THREE.Vector3(0,1,0);
  return { mesh, capacity, next: 0, dummy, flat, axis, color: new THREE.Color() };
}

function stampRollingTrack(pool, x, y, z, faceX, faceZ, radius, color = 0x799bb3) {
  if (!pool?.mesh) return;
  const index = pool.next++ % pool.capacity, dummy = pool.dummy;
  const yaw = Math.atan2(faceX, -faceZ);
  dummy.position.set(x, y, z); dummy.quaternion.setFromAxisAngle(pool.axis, yaw).multiply(pool.flat);
  dummy.scale.set(Math.max(0.18, radius * 1.28), Math.max(0.24, radius * 1.95), 1); dummy.updateMatrix();
  pool.mesh.setMatrixAt(index, dummy.matrix);
  pool.color.setHex(color); pool.mesh.setColorAt(index, pool.color);
  pool.mesh.instanceMatrix.needsUpdate = true;
  if (pool.mesh.instanceColor) pool.mesh.instanceColor.needsUpdate = true;
}

function makeGroundRingPool(THREE, scene, count) {
  const geometry = new THREE.RingGeometry(0.6, 0.74, 32);
  return Array.from({ length: count }, () => {
    const material = new THREE.MeshBasicMaterial({ color: 0xc7fbff, transparent: true, opacity: 0.8, depthWrite: false, side: THREE.DoubleSide });
    const mesh = new THREE.Mesh(geometry, material); mesh.rotation.x = -Math.PI / 2; mesh.visible = false; mesh.renderOrder = 4; scene.add(mesh);
    return { mesh, active: false, age: 0, life: 0.72, maxScale: 3.2, x: 0, z: 0 };
  });
}

function spawnGroundRing(pool, x, z, y, color = 0xc7fbff, maxScale = 3.2, life = 0.72) {
  if (!pool?.length) return;
  const ring = pool.find(item => !item.active) || pool[0];
  ring.active = true; ring.age = 0; ring.life = life; ring.maxScale = maxScale; ring.x = x; ring.z = z;
  ring.mesh.position.set(x, y + 0.055, z); ring.mesh.material.color.setHex(color); ring.mesh.material.opacity = 0.82;
  ring.mesh.scale.setScalar(0.18); ring.mesh.visible = true;
}

function updateGroundRingPool(pool, dt, groundY) {
  for (const ring of pool) {
    if (!ring.active) continue;
    ring.age += dt; const progress = clamp(ring.age / ring.life, 0, 1);
    ring.mesh.position.y = groundY(ring.x, ring.z) + 0.055;
    ring.mesh.scale.setScalar(0.18 + progress * ring.maxScale);
    ring.mesh.material.opacity = (1 - progress) * 0.82;
    ring.mesh.rotation.z += dt * 0.5;
    if (progress >= 1) { ring.active = false; ring.mesh.visible = false; }
  }
}

function makeCoinInstancePool(THREE, scene, material, capacity) {
  const geometry = new THREE.CylinderGeometry(0.22, 0.22, 0.09, 12);
  const mesh = new THREE.InstancedMesh(geometry, material, capacity);
  mesh.count = capacity; mesh.frustumCulled = false; mesh.castShadow = false; mesh.receiveShadow = false;
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  const dummy = new THREE.Object3D();
  const free = new Array(capacity);
  for (let i = 0; i < capacity; i++) {
    free[i] = capacity - 1 - i;
    dummy.position.set(0, -100, 0); dummy.scale.setScalar(0); dummy.updateMatrix(); mesh.setMatrixAt(i, dummy.matrix);
  }
  scene.add(mesh);
  let dirty = true;
  return {
    mesh,
    acquire() { return free.length ? free.pop() : -1; },
    set(slot, x, y, z, rx, ry, rz, scale) {
      if (slot < 0) return;
      dummy.position.set(x, y, z); dummy.rotation.set(rx, ry, rz); dummy.scale.setScalar(scale); dummy.updateMatrix();
      mesh.setMatrixAt(slot, dummy.matrix); dirty = true;
    },
    release(slot) {
      if (slot < 0) return;
      dummy.position.set(0, -100, 0); dummy.scale.setScalar(0); dummy.rotation.set(0, 0, 0); dummy.updateMatrix();
      mesh.setMatrixAt(slot, dummy.matrix); free.push(slot); dirty = true;
    },
    flush() { if (dirty) { mesh.instanceMatrix.needsUpdate = true; dirty = false; } },
  };
}

function makeAvalanchePilePool(THREE, scene, mats, capacity) {
  const goldSnow = new THREE.MeshStandardMaterial({ color: 0xffd95b, emissive: 0xf29e20, emissiveIntensity: 0.58, metalness: 0.22, roughness: 0.22 });
  const shell = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 14, 12), goldSnow, capacity);
  const shards = new THREE.InstancedMesh(new THREE.OctahedronGeometry(1, 0), mats.gold, capacity * 4);
  const shadow = new THREE.InstancedMesh(new THREE.CircleGeometry(1.3, 20), new THREE.MeshBasicMaterial({ color: 0x845516, transparent: true, opacity: 0.2, depthWrite: false }), capacity);
  const hidden = new THREE.Object3D(); hidden.position.set(0, -100, 0); hidden.scale.setScalar(0); hidden.updateMatrix();
  for (const batch of [shell, shards, shadow]) {
    batch.frustumCulled = false; batch.castShadow = false; batch.receiveShadow = false;
    batch.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    for (let i = 0; i < batch.count; i++) batch.setMatrixAt(i, hidden.matrix);
    scene.add(batch);
  }
  shadow.renderOrder = 2;
  const items = Array.from({ length: capacity }, () => ({ active: false, landed: false, taken: false, x: 0, y: 0, z: 0, floor: 0, scale: 1, radius: 1, vy: 0, rx: 0, ry: 0, rz: 0, life: 0, phase: 0, shardSpecs: Array.from({ length: 4 }, (_, i) => { const angle = i * Math.PI * 0.5; return [Math.cos(angle) * 0.62, 0.46 + Math.random() * 0.24, Math.sin(angle) * 0.62, 0.28 + Math.random() * 0.16]; }) }));
  return { items, shell, shards, shadow, dummy: new THREE.Object3D() };
}

function updateAvalanchePileInstances(pool) {
  const { items, shell, shards, shadow, dummy } = pool;
  for (let i = 0; i < items.length; i++) {
    const pile = items[i], visible = pile.active;
    if (visible) {
      dummy.position.set(pile.x, pile.y, pile.z); dummy.rotation.set(pile.rx, pile.ry, pile.rz); dummy.scale.set(pile.scale * 1.08, pile.scale * 0.9, pile.scale * 1.02); dummy.updateMatrix(); shell.setMatrixAt(i, dummy.matrix);
      for (let j = 0; j < 4; j++) {
        const spec = pile.shardSpecs[j];
        dummy.rotation.set(pile.rx, pile.ry, pile.rz);
        dummy.position.set(spec[0], spec[1], spec[2]).applyEuler(dummy.rotation).multiplyScalar(pile.scale);
        dummy.position.x += pile.x; dummy.position.y += pile.y; dummy.position.z += pile.z;
        dummy.rotation.set(pile.rx, pile.ry, pile.rz); dummy.scale.set(pile.scale * spec[3], pile.scale * spec[3] * 1.5, pile.scale * spec[3]);
        dummy.updateMatrix(); shards.setMatrixAt(i * 4 + j, dummy.matrix);
      }
      if (pile.landed) {
        dummy.position.set(pile.x, pile.floor + 0.05, pile.z); dummy.rotation.set(-Math.PI / 2, 0, 0); dummy.scale.setScalar(pile.scale * 1.2); dummy.updateMatrix(); shadow.setMatrixAt(i, dummy.matrix);
      } else { dummy.position.set(0, -100, 0); dummy.scale.setScalar(0); dummy.updateMatrix(); shadow.setMatrixAt(i, dummy.matrix); }
    } else {
      dummy.position.set(0, -100, 0); dummy.scale.setScalar(0); dummy.rotation.set(0, 0, 0); dummy.updateMatrix();
      shell.setMatrixAt(i, dummy.matrix); shadow.setMatrixAt(i, dummy.matrix);
      for (let j = 0; j < 4; j++) shards.setMatrixAt(i * 4 + j, dummy.matrix);
    }
  }
  shell.instanceMatrix.needsUpdate = true; shards.instanceMatrix.needsUpdate = true; shadow.instanceMatrix.needsUpdate = true;
}

function makeFrostBlastPool(THREE, scene, count) {
  const shellGeometry = new THREE.IcosahedronGeometry(1, 1);
  const haloGeometry = new THREE.TorusGeometry(1.18, 0.12, 8, 24);
  const shellMaterial = new THREE.MeshStandardMaterial({ color: 0xbaffff, emissive: 0x56eaff, emissiveIntensity: 0.85, transparent: true, opacity: 0.72, roughness: 0.12, metalness: 0.2 });
  const haloMaterial = new THREE.MeshBasicMaterial({ color: 0xc9ffff, transparent: true, opacity: 0.9 });
  return Array.from({ length: count }, () => {
    const group = new THREE.Group();
    const shell = new THREE.Mesh(shellGeometry, shellMaterial); shell.scale.set(1.25, 0.65, 1.5); group.add(shell);
    const halo = new THREE.Mesh(haloGeometry, haloMaterial); halo.rotation.x = Math.PI / 2; group.add(halo);
    group.visible = false; scene.add(group);
    return { group, x: 0, z: 0, dirX: 0, dirZ: -1, age: 0, life: 0, hit: new Set(), active: false };
  });
}

function makeShardPool(THREE, scene, count, color) {
  const items = [];
  const geometry = new THREE.OctahedronGeometry(0.2, 0);
  for (let i = 0; i < count; i++) {
    const material = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.9, depthWrite: false });
    const mesh = new THREE.Mesh(geometry, material); mesh.visible = false; mesh.castShadow = false; scene.add(mesh);
    items.push({ mesh, life: 0, maxLife: 1, vx: 0, vy: 0, vz: 0 });
  }
  return { items, next: 0 };
}

function makeParticlePool(THREE, scene) {
  const items = [];
  const geometry = new THREE.SphereGeometry(1, 7, 6);
  for (let i = 0; i < 60; i++) {
    const material = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9, depthWrite: false });
    const mesh = new THREE.Mesh(geometry, material); mesh.visible = false; scene.add(mesh);
    items.push({ mesh, life: 0, maxLife: 1, vx: 0, vy: 0, vz: 0 });
  }
  return { items, next: 0 };
}

window.run = run;
