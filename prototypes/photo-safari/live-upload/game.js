// Snowy Snapshot: walk a snowy valley, sneak up on shy animals and catch their silliest poses on an instant camera.
// This file runs the game: run(mode), the loop, input, the animals' behaviour, the photo flow, the HUD, the book
// and shop, the tutorial spotlight, cinematic beats, the day clock, daily visitors, save and share.
// Progress saves through lib.saveUserGameState. All tuning values are in game_config.json.
import * as L from './logic.js';
import { createWorld } from './world.js';
import { buildCritter, animateCritter, critterMaterials, merge } from './critters.js';
import { createFx } from './fx.js';
import { Sound } from './audio.js';

const LANGS = ['en', 'ar', 'es', 'vi', 'hi', 'bn', 'id'];
const FONTS = [
  ['font_baloo2_latin', 'Baloo 2', 'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+2074,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD'],
  ['font_baloo2_latin_ext', 'Baloo 2', 'U+0100-02AF,U+0304,U+0308,U+0329,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C0,U+2113,U+2C60-2C7F,U+A720-A7FF'],
  ['font_baloo2_vietnamese', 'Baloo 2', 'U+0102-0103,U+0110-0111,U+0128-0129,U+0168-0169,U+01A0-01A1,U+01AF-01B0,U+0300-0301,U+0303-0304,U+0308-0309,U+0323,U+0329,U+1EA0-1EF9,U+20AB'],
  ['font_baloo2_devanagari', 'Baloo 2', 'U+0900-097F,U+1CD0-1CF9,U+200C-200D,U+20A8,U+20B9,U+20F0,U+25CC,U+A830-A839,U+A8E0-A8FF,U+11B00-11B09'],
  ['font_baloo_da2_bengali', 'Baloo Da 2', 'U+0951-0952,U+0964-0965,U+0980-09FE,U+1CD0,U+1CD2,U+1CD5-1CD6,U+1CD8,U+1CE1,U+1CEA,U+1CED,U+1CF2,U+1CF5-1CF7,U+200C-200D,U+20B9,U+25CC,U+A8F1'],
  ['font_baloo_bhaijaan2_arabic', 'Baloo Bhaijaan 2', 'U+0600-06FF,U+0750-077F,U+0870-088E,U+0890-0891,U+0898-08E1,U+08E3-08FF,U+200C-200E,U+2010-2011,U+204F,U+2E41,U+FB50-FDFF,U+FE70-FE74,U+FE76-FEFC'],
];
let fontsAdded = false;
function loadFonts() {
  if (fontsAdded || typeof FontFace === 'undefined' || !document.fonts) return; fontsAdded = true;
  for (const [id, family, unicodeRange] of FONTS) {
    let a = null; try { a = lib.getAsset(id); } catch (e) { /* no asset map */ }
    if (a && a.url) try { document.fonts.add(new FontFace(family, `url(${a.url}) format('woff2')`, { weight: '800', display: 'swap', unicodeRange })); } catch (e) { /* bad face: fallback font */ }
  }
}

// ---- icons (SVG, drawn by hand so every phone shows the same ink)
const ICON = {
  flake: '<svg viewBox="0 0 56 56"><g stroke="#1a2147" stroke-width="9" stroke-linecap="round"><path d="M28 6v44M9 17l38 22M9 39l38-22"/></g><g stroke="#bff7ff" stroke-width="5" stroke-linecap="round"><path d="M28 6v44M9 17l38 22M9 39l38-22M22 9l6 6 6-6M22 47l6-6 6 6"/></g><circle cx="28" cy="28" r="6" fill="#fff" stroke="#1a2147" stroke-width="3"/></svg>',
  book: '<svg viewBox="0 0 48 48"><path d="M8 9h14a4 4 0 0 1 4 4v28a4 4 0 0 0-4-4H8z" fill="#fff6e6" stroke="#fff" stroke-width="3" stroke-linejoin="round"/><path d="M40 9H28a4 4 0 0 0-4 4v28a4 4 0 0 1 4-4h12z" fill="#cfe6ff" stroke="#fff" stroke-width="3" stroke-linejoin="round"/><path d="M33 16l1.8 3.7 4 .6-2.9 2.8.7 4-3.6-1.9-3.6 1.9.7-4-2.9-2.8 4-.6z" fill="#ffcf3a"/></svg>',
  cam: '<svg viewBox="0 0 48 48"><path d="M8 15h8l3-5h10l3 5h8a3 3 0 0 1 3 3v19a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3V18a3 3 0 0 1 3-3z"/><circle cx="24" cy="27" r="8" fill="#e8513a"/><circle cx="24" cy="27" r="4" fill="#fff"/></svg>',
  star: '<svg viewBox="0 0 48 48"><path d="M24 4l6 12.5 13.6 2-9.8 9.6 2.3 13.6L24 35.3l-12.1 6.4 2.3-13.6-9.8-9.6 13.6-2z" fill="#ffcf3a" stroke="#1a2147" stroke-width="3" stroke-linejoin="round"/></svg>',
  pose: '<svg viewBox="0 0 48 48"><path d="M24 3l4 13 13-4-8 11 11 6-13 2 3 13-10-9-10 9 3-13-13-2 11-6-8-11 13 4z" fill="#ffcf3a" stroke="#1a2147" stroke-width="2.5" stroke-linejoin="round"/><path d="M24 15v11" stroke="#1a2147" stroke-width="5" stroke-linecap="round"/><circle cx="24" cy="32" r="3" fill="#1a2147"/></svg>',
  heart: '<svg viewBox="0 0 48 48"><path d="M24 41S6 30 6 18a9 9 0 0 1 18-3 9 9 0 0 1 18 3c0 12-18 23-18 23z" fill="#ff6a8a" stroke="#1a2147" stroke-width="3"/></svg>',
  share: '<svg viewBox="0 0 48 48"><path d="M24 30V8M15 16l9-9 9 9"/><path d="M12 24v14h24V24"/></svg>',
  hand: '<svg viewBox="0 0 64 64"><path d="M22 34V12a5 5 0 0 1 10 0v16l13 3a6 6 0 0 1 4 7l-3 14a8 8 0 0 1-8 6H29a8 8 0 0 1-6-3l-11-13a4.5 4.5 0 0 1 7-6z" fill="#fff6e6" stroke="#1a2147" stroke-width="4" stroke-linejoin="round"/></svg>',
  moon: '<svg viewBox="0 0 48 48"><path d="M30 6a18 18 0 1 0 12 30A15 15 0 0 1 30 6z" fill="#cfd8ff" stroke="#1a2147" stroke-width="3"/></svg>',
  two: '<svg viewBox="0 0 48 48"><circle cx="16" cy="26" r="9" fill="#f08a3c" stroke="#1a2147" stroke-width="3"/><circle cx="32" cy="22" r="9" fill="#f4f1ee" stroke="#1a2147" stroke-width="3"/></svg>',
  map: '<svg viewBox="0 0 48 48"><path d="M6 12l12-5 12 5 12-5v29l-12 5-12-5-12 5z" fill="#cfe6ff" stroke="#1a2147" stroke-width="3" stroke-linejoin="round"/><path d="M18 7v29M30 12v29" stroke="#1a2147" stroke-width="3"/></svg>',
  lock: '<svg viewBox="0 0 48 48"><rect x="10" y="21" width="28" height="21" rx="5" fill="#ffcf3a" stroke="#1a2147" stroke-width="3"/><path d="M16 21v-6a8 8 0 0 1 16 0v6" fill="none" stroke="#1a2147" stroke-width="4"/></svg>',
};
const SPK = '<svg viewBox="0 0 48 48" aria-hidden="true"><path class="spk" d="M9 19h7l10-8v26l-10-8H9z"/><path class="wav" d="M31 17c3 2 4 4.5 4 7s-1 5-4 7M35 12c5 3.5 7 7.5 7 12s-2 8.5-7 12"/><path class="x" d="M31 18l11 12M42 18L31 30"/></svg>';

/** Draws a treat (carrot, fish, berries, yarn) or shop icon on a 2D canvas. */
function drawIcon(cv, id, color, hat) {
  const g = cv.getContext('2d'), w = cv.width; g.clearRect(0, 0, w, w); g.save(); g.scale(w / 100, w / 100); g.lineJoin = 'round'; g.lineCap = 'round'; g.lineWidth = 6; g.strokeStyle = '#1a2147';
  const blob = (x, y, rx, ry, c) => { g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 7); g.fillStyle = c; g.fill(); g.stroke(); };
  if (id === 'carrot') { g.beginPath(); g.moveTo(30, 32); g.lineTo(74, 30); g.lineTo(48, 88); g.closePath(); g.fillStyle = '#ff8a2e'; g.fill(); g.stroke(); for (const a of [-0.5, 0, 0.5]) { g.beginPath(); g.ellipse(52 + a * 20, 18, 7, 15, a, 0, 7); g.fillStyle = '#4cc070'; g.fill(); g.stroke(); } }
  else if (id === 'fish') { g.beginPath(); g.moveTo(78, 50); g.lineTo(94, 34); g.lineTo(94, 66); g.closePath(); g.fillStyle = '#6ab8ff'; g.fill(); g.stroke(); blob(46, 50, 34, 20, '#8fd0ff'); blob(30, 45, 4, 4, '#1a2147'); }
  else if (id === 'berries') { blob(36, 58, 16, 16, '#e8384a'); blob(64, 58, 16, 16, '#e8384a'); blob(50, 36, 16, 16, '#ff5a6a'); g.beginPath(); g.ellipse(68, 22, 14, 7, -0.6, 0, 7); g.fillStyle = '#4cc070'; g.fill(); g.stroke(); }
  else if (id === 'yarn') { blob(50, 52, 34, 34, '#ff8ab8'); g.lineWidth = 4; for (const k of [-14, 0, 14]) { g.beginPath(); g.ellipse(50 + k * 0.3, 52, 30, 12, 0.6 + k * 0.03, 0, 7); g.stroke(); } g.beginPath(); g.moveTo(80, 70); g.quadraticCurveTo(92, 90, 70, 94); g.stroke(); }
  else if (id === 'zoom2' || id === 'zoom3') { blob(50, 50, 36, 36, '#2b2f38'); blob(50, 50, 24, 24, '#6ab8ff'); g.fillStyle = '#fff'; g.font = '900 30px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(id === 'zoom2' ? '2×' : '3×', 50, 52); }
  else if (id === 'flash') { blob(50, 50, 38, 38, '#3b2d6e'); g.beginPath(); g.moveTo(56, 14); g.lineTo(30, 56); g.lineTo(50, 56); g.lineTo(42, 86); g.lineTo(72, 42); g.lineTo(52, 42); g.closePath(); g.fillStyle = '#ffcf3a'; g.fill(); g.stroke(); }
  else if (id === 'slow') { blob(50, 50, 38, 38, '#fff6e6'); g.beginPath(); g.moveTo(50, 50); g.lineTo(50, 24); g.moveTo(50, 50); g.lineTo(68, 60); g.stroke(); }
  else if (id === 'owl') { blob(50, 56, 34, 38, '#c8a878'); blob(36, 48, 14, 14, '#fff'); blob(64, 48, 14, 14, '#fff'); blob(36, 49, 6, 7, '#1a2147'); blob(64, 49, 6, 7, '#1a2147'); g.beginPath(); g.moveTo(44, 62); g.lineTo(56, 62); g.lineTo(50, 72); g.closePath(); g.fillStyle = '#ffb347'; g.fill(); g.stroke(); g.beginPath(); g.moveTo(22, 26); g.lineTo(32, 34); g.lineTo(20, 36); g.moveTo(78, 26); g.lineTo(68, 34); g.lineTo(80, 36); g.stroke(); }
  // arcTo rounded boxes: canvas roundRect is missing on older phones
  else if (id === 'camera') { const rr = (x, y, w2, h, r) => { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w2, y, x + w2, y + h, r); g.arcTo(x + w2, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w2, y, r); g.closePath(); }; rr(34, 22, 22, 14, 4); g.fillStyle = '#2b2f38'; g.fill(); g.stroke(); rr(12, 32, 76, 52, 12); g.fillStyle = color || '#7fe0c8'; g.fill(); g.stroke(); blob(50, 58, 19, 19, '#2b2f38'); blob(50, 58, 10, 10, '#6ab8ff'); blob(76, 42, 4, 4, '#fff6e6'); }
  else { const h = hat || '#fff6e6'; blob(50, 46, 32, 30, color || '#e8513a'); g.beginPath(); g.ellipse(50, 22, 20, 12, 0, Math.PI, 0); g.fillStyle = h; g.fill(); g.stroke(); blob(50, 10, 9, 9, h); blob(50, 78, 26, 12, color || '#e8513a'); }
  g.restore();
}

const HTML = `
<canvas id="cv"></canvas>
<div class="hud">
  <div id="vf" class="vf"><i></i><i></i><i></i><i></i></div>
  <div id="focus" class="focus"><div class="dots"><s></s><s></s><s></s></div></div>
  <div id="bubs"></div>
  <div id="spot" class="spot"></div>
  <div id="cine" class="cine"><i></i><i></i></div>
  <canvas id="frost" class="frost"></canvas>
  <div id="flash" class="flash"></div>
  <div id="iris" class="iris"></div>
  <div id="lids" class="lids"><i></i><i></i></div>
  <div class="top"><div id="flakes" class="pill glass">${ICON.flake}<b id="flakesN">0</b><span class="cap" data-k="capFlakes"></span></div><div id="stamps" class="pill glass"><span class="clock"><svg viewBox="0 0 56 56"><circle cx="28" cy="28" r="25" fill="none" stroke="rgba(255,255,255,.25)" stroke-width="5"/><circle id="clockArc" cx="28" cy="28" r="25" fill="none" stroke="#ffcf3a" stroke-width="5" stroke-linecap="round" stroke-dasharray="157" stroke-dashoffset="157" transform="rotate(-90 28 28)"/></svg>${ICON.book.replace('viewBox="0 0 48 48"', 'viewBox="-6 -6 60 60"')}</span><b id="stampsN">0</b><span class="cap" data-k="capPhotos"></span></div></div>
  <button id="mute" class="rnd glass mute" aria-label="sound">${SPK}<span class="cap" data-k="capSound"></span></button>
  <button id="bookB" class="rnd glass bookB" aria-label="book">${ICON.book}<em class="out">!</em><span class="cap" data-k="capBook"></span></button>
  <div id="edge" class="edge" hidden><i></i></div>
  <button id="nightB" class="treat glass nightb" aria-label="night" hidden>${ICON.moon}</button>
  <button id="treat" class="treat glass" aria-label="treat" hidden><canvas width="96" height="96"></canvas><span class="lock"></span></button>
  <button id="shutter" class="shutter" aria-label="snap">${ICON.cam}<span class="cap" data-k="capSnap"></span></button>
  <div id="stick" class="stick rest" hidden><i></i><span class="cap" data-k="capWalk"></span></div>
  <div id="logo" class="logo out"></div>
  <div id="toast" class="toast" hidden><b class="out"></b><span class="out"></span><button id="share" class="share out" hidden>${ICON.share}<b></b></button></div>
  <div id="tick" class="tick glass" hidden></div>
  <div id="rays" class="rays" hidden></div>
  <div id="card" class="card" hidden><div class="nm out"></div><div class="ph"></div><div class="st"></div><div class="new"></div></div>
  <div id="coach" class="coach glass" hidden></div>
  <div id="hand" class="hand" hidden>${ICON.hand}</div>
  <button id="skip" class="skip glass" hidden></button>
  <div id="goal" class="goal glass" hidden>${ICON.lock}<b class="out"></b><i class="bar"><s></s></i><em class="out"></em></div>
  <div id="flies"></div>
  <div id="book" class="book" hidden><div class="sheet"><div class="tabs"><button data-t="pages"></button><button data-t="shop"></button><button data-t="req"></button></div><button class="close" aria-label="close">&#10005;</button>
    <div class="pane" data-p="pages"></div><div class="pane" data-p="shop" hidden></div><div class="pane" data-p="req" hidden></div></div></div>
</div>`;

/** Starts the game in mode 'play' or 'edit' (edit: the living valley, no input, no save). Returns { destroy }. */
export function run(mode = 'play') {
  if (window.__ss) { try { window.__ss.destroy(); } catch (e) { console.warn('previous run', e); } }
  if (typeof THREE === 'undefined') {
    const again = () => { removeEventListener('three-ready', again); window.__ss = run(mode); };
    addEventListener('three-ready', again);
    const wait = { destroy() { removeEventListener('three-ready', again); if (window.__ss === wait) window.__ss = null; } };
    window.__ss = wait; return wait;
  }
  const cfg = JSON.parse(JSON.stringify(window.gameConfig || {})); // a copy: the host's config is never written
  if (typeof lib !== 'undefined' && lib.showGameParameters) lib.showGameParameters({ name: 'Snowy Snapshot', params: {
    'Walk speed': { key: 'hero.speed', type: 'slider', min: 3, max: 9, step: 0.2 },
    'Camera height': { key: 'camera.height', type: 'slider', min: 6, max: 16, step: 0.5 },
    'Photo range': { key: 'photo.range', type: 'slider', min: 6, max: 14, step: 0.5 },
    'Pose window (s)': { key: 'photo.poseWindowS', type: 'slider', min: 0.8, max: 3, step: 0.1 },
  } });
  loadFonts();
  const qs = new URLSearchParams(location.search);
  const play = mode === 'play';
  let bot = false;
  const root = document.getElementById('app');
  root.innerHTML = HTML; root.classList.remove('live');
  const $ = (id) => root.querySelector('#' + id);
  const detect = () => { for (const l of navigator.languages || [navigator.language || 'en']) { const k = String(l).slice(0, 2).toLowerCase(); if (LANGS.includes(k)) return k; } return 'en'; };
  const lang = qs.get('lang') && LANGS.includes(qs.get('lang')) ? qs.get('lang') : detect();
  const T = (k, v = {}) => String((cfg.strings[lang] || cfg.strings.en)[k] || cfg.strings.en[k] || k).replace(/\{(\w)\}/g, (m, x) => (x in v ? v[x] : m));
  const name = (id) => T('s_' + id);
  root.dir = lang === 'ar' ? 'rtl' : 'ltr';
  $('logo').innerHTML = `${cfg.strings.en.title}<small>${lang === 'en' ? '' : T('title')}</small>`;
  $('skip').textContent = T('skip');
  root.querySelectorAll('.cap').forEach((c) => { c.textContent = T(c.dataset.k); });
  const tabs = root.querySelectorAll('.tabs button'); tabs[0].textContent = T('book'); tabs[1].textContent = T('shop'); tabs[2].textContent = T('req');

  // ---- world
  let W;
  try { W = createWorld($('cv'), cfg, { keep: qs.has('keep') }); } catch (e) {
    console.warn('webgl', e); root.innerHTML = ''; if (window.__load) window.__load.fail('GL'); return { destroy() {} };
  }
  const coarse = typeof lib !== 'undefined' && lib.shouldUseTouchControls ? lib.shouldUseTouchControls() : matchMedia('(pointer: coarse)').matches;
  const cores = navigator.hardwareConcurrency || 4, mem = navigator.deviceMemory || 4;
  let tier0 = coarse ? (cores <= 4 || mem <= 3 ? 0 : 1) : 2;
  if (qs.has('tier')) tier0 = Number(qs.get('tier'));
  const quality = { tier: tier0, low: 0, high: 0, capped: false };
  W.setTier(tier0);
  const fx = createFx(W.scene, cfg, cfg.quality.particles[2]);
  const mats = critterMaterials();

  // ---- state
  let S = L.createState(cfg, Date.now());
  const today = () => L.dateKey(Date.now());
  L.rollDay(cfg, S, today());
  let rareId = L.dailyRare(cfg, S.day);
  const lookOf = () => { const o = S.outfit && L.item(cfg, S.outfit), c = S.cam && L.item(cfg, S.cam); return { parka: o ? o.parka : cfg.economy.outfit0.parka, hat: o ? o.hat : cfg.economy.outfit0.hat, cam: c ? c.color : cfg.economy.cam0 }; };

  // ---- hero
  // the hero shell; pip.js (the rigged chibi) loads and builds right after the first frame, so it never delays it
  const H = { group: new THREE.Group(), ready: false, mats: { cam: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.35 }), lamp: new THREE.MeshBasicMaterial({ color: 0x8a6a40 }) } };
  W.scene.add(H.group); H.mats.cam.color.set(lookOf().cam); let animatePip = null;
  const hero = { x: 0, z: 3, y: 0, vx: 0, vz: 0, yaw: Math.PI, speed: 0, stepD: 0, side: 1, still: 0, breathT: 1, walked: 0 };
  hero.y = L.terrainH(cfg, hero.x, hero.z);
  let heroPose = null, pipKey = '', pipMod = null, pipAt = 0; // pip.js is fetched at the first frame and built a few frames later, off the first-frame path
  const startPip = () => pipMod.then((m) => { if (!alive) return; m.makePip(cfg.hero.pipHeightM, H, cfg.hero.fabric); animatePip = m.animatePip; buildPip(); const g = H.c.group, r = W.renderer, add = () => { if (!alive) return; H.group.add(g); H.inT = 0; fx.emit({ pool: 'soft', x: hero.x, y: hero.y + 0.2, z: hero.z, spread: 0.5, speed: 1.4, up: 1.2, life: 0.7, size: 0.5, color: '#f4f8ff', alpha: 0.8, grav: 1.5, drag: 1.2, grow: 1.5 }, 12); }; H.group.remove(g); (r.compileAsync ? r.compileAsync(g, W.camera, W.scene) : Promise.resolve()).then(add, add); }); const applyLook = () => { const l = lookOf(); H.mats.cam.color.set(l.cam); const k = l.parka + l.hat; if (H.ready && k !== pipKey) { pipKey = k; H.build(l); } }; // a new outfit re-dresses the rig (vertex colours)
  const buildPip = () => { const l = lookOf(); pipKey = l.parka + l.hat; H.build(l); };

  // ---- animals (area 1 now, the rest a little after the first frame)
  const R = L.rng(cfg.seed + 7);
  const animals = [];
  function makeAnimal(sp, look, isRare) {
    const parts = buildCritter(sp, mats, look); parts.phase = R() * 6.28;
    const home = look.home || sp.home;
    const a = { sp, id: look.id || sp.id, rare: isRare, parts, x: home[0], z: home[1], y: 0, yaw: R() * 6.28, home, tx: home[0], tz: home[1],
      state: 'idle', stT: 1 + R() * 3, walk: 0, pose: null, poseT: 0, poseEnd: -9, nextPose: 3 + R() * 4, cue: false, blink: 0, blinkT: 2 + R() * 3,
      hide: sp.shy ? 0.72 : 0, outT: 0, flee: 0, look: 0, present: true, voiceT: 3 + R() * 6, perch: sp.perch || 0, glowT: 0 };
    if (sp.type === 'whale') { a.yaw = Math.PI * 0.5; }
    W.scene.add(parts.group); animals.push(a); return a;
  }
  const speciesOf = (id) => L.speciesById(cfg, id);
  const buildQueue = []; let booted = false, frameN = 0;
  // only the animals the first frame shows are built now (nearest first); the rest build one per frame after it
  { const d = (sp) => Math.hypot(sp.home[0] - hero.x, sp.home[1] - hero.z);
    const order = cfg.species.slice().sort((p, q) => (p.area - q.area) || (d(p) - d(q)));
    order.forEach((sp, i) => (i < cfg.quality.bootAnimals ? (f) => f() : (f) => buildQueue.push(f))(() => makeAnimal(sp, sp, false)));
    buildQueue.push(() => W.buildGround()); } // ground cover after the animals
  // ---- Hoot's request board near the start (Hoot perches on it and hops when a request is done) and the friends board
  // by the cabin, where every new friend's photo gets pinned. Built after the first frame.
  const boards = { hoot: null, hootSp: null, hop: 0, cv: null, tex: null, drawn: new Set() };
  buildQueue.push(() => {
    const B = cfg.world.boards, q = new THREE.Quaternion(), e = new THREE.Euler();
    const M = (x, y, z, rz = 0, ry = 0) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), q.setFromEuler(e.set(0, ry, rz)), new THREE.Vector3(1, 1, 1));
    const C3 = (h) => new THREE.Color(h), wood = C3('#8a5e3c'), dark = C3('#5a3a24'), snow = C3('#f4f9ff');
    const box = (w, h, d, x, y, z, col, rz = 0, ry = 0) => ({ g: new THREE.BoxGeometry(w, h, d), m: M(x, y, z, rz, ry), col });
    /** A post-and-plank board w wide with a panel ph tall and a snowy roof; returns [items, roof top y]. */
    const board = (w, ph) => { const top = 0.7 + ph + 0.12; return [[box(0.16, top, 0.16, -w / 2, top / 2, 0, dark), box(0.16, top, 0.16, w / 2, top / 2, 0, dark), box(w + 0.1, ph, 0.1, 0, 0.7 + ph / 2, 0, wood),
      box(w + 0.6, 0.14, 0.62, 0, top + 0.07, 0.04, (n) => (n.y > 0.5 ? snow : dark))], top + 0.14]; };
    const add = (items, at) => { const y = L.terrainH(cfg, at[0], at[1]), m = new THREE.Mesh(merge(items), W.propMat); m.position.set(at[0], y, at[1]); m.rotation.y = at[2]; m.castShadow = true; W.scene.add(m); return m; };
    // Hoot's board: three paper notes with red pins
    const [rb, rTop] = board(1.5, 1.05), paper = C3('#fff6e6'), pin = C3('#e8513a');
    [[-0.45, 1.3, 0.08], [0.05, 1.42, -0.06], [0.48, 1.25, 0.1]].forEach(([x, y, r]) => { rb.push(box(0.4, 0.48, 0.02, x, y, 0.07, paper, r)); rb.push(box(0.07, 0.07, 0.05, x, y + 0.18, 0.09, pin)); });
    add(rb, B.req); W.solids.push({ x: B.req[0], z: B.req[1], hx: 0.85, hz: 0.36, yaw: B.req[2] });
    const owl = speciesOf('owl'); boards.hootSp = { ...owl, id: 'hoot', main: '#c8a878', belly: '#f2e6cc', scale: 0.62, perch: 0 };
    const hp = buildCritter(boards.hootSp, mats); hp.phase = 0; W.scene.add(hp.group);
    boards.hoot = { parts: hp, x: B.req[0], z: B.req[1], y: L.terrainH(cfg, B.req[0], B.req[1]) + rTop, yaw: B.req[2], blink: 0, blinkT: 2 };
    // the friends board: one photo sheet (an atlas canvas) under the roof
    const [fb, fTop] = board(2.6, 1.7); add(fb, B.friends); void fTop; W.solids.push({ x: B.friends[0], z: B.friends[1], hx: 1.4, hz: 0.36, yaw: B.friends[2] });
    const P = cfg.world.boardPhotos; boards.cv = document.createElement('canvas'); boards.cv.width = P.cols * P.cellW; boards.cv.height = P.rows * P.cellH;
    const g = boards.cv.getContext('2d'); g.fillStyle = '#c9a77a'; g.fillRect(0, 0, boards.cv.width, boards.cv.height);
    boards.tex = new THREE.CanvasTexture(boards.cv); boards.tex.colorSpace = THREE.SRGBColorSpace;
    const sheet = new THREE.Mesh(new THREE.PlaneGeometry(2.45, 1.55), new THREE.MeshBasicMaterial({ map: boards.tex, color: 0xe8e8e8 }));
    const fy = L.terrainH(cfg, B.friends[0], B.friends[1]) + 0.7 + 0.85, fr = B.friends[2];
    sheet.position.set(B.friends[0] + Math.sin(fr) * 0.07, fy, B.friends[1] + Math.cos(fr) * 0.07); sheet.rotation.y = fr; W.scene.add(sheet);
  });
  /** Pins one more friend's photo on the cabin board (one per call, so loading a big book never stalls a frame). */
  function pinNext() {
    if (!boards.cv) return; const P = cfg.world.boardPhotos;
    const id = cfg.species.map((q2) => q2.id).find((k) => (S.slots[k] & 1) && !boards.drawn.has(k)); if (!id || boards.drawn.size >= P.cols * P.rows) return;
    const i = boards.drawn.size, cx = (i % P.cols) * P.cellW, cy = Math.floor(i / P.cols) * P.cellH, g = boards.cv.getContext('2d'), src = (photoOf.get(id) || {}).cv || portrait(id, true);
    g.save(); g.translate(cx + P.cellW / 2, cy + P.cellH / 2); g.rotate(((i * 37) % 9 - 4) * 0.012);
    g.fillStyle = 'rgba(40,24,10,.25)'; g.fillRect(-P.cellW * 0.4 + 3, -P.cellH * 0.42 + 4, P.cellW * 0.8, P.cellH * 0.84);
    g.fillStyle = '#fffaf0'; g.fillRect(-P.cellW * 0.4, -P.cellH * 0.42, P.cellW * 0.8, P.cellH * 0.84);
    g.drawImage(src, -P.cellW * 0.34, -P.cellH * 0.37, P.cellW * 0.68, P.cellH * 0.62);
    g.fillStyle = '#e8513a'; g.beginPath(); g.arc(0, -P.cellH * 0.39, 5, 0, 7); g.fill(); g.restore();
    boards.drawn.add(id); boards.tex.needsUpdate = true;
  }
  /** Hoot: blinks, turns to Pip when close, hops twice when a request is done. */
  function updateHoot(dt, t) {
    const h = boards.hoot; if (!h) return;
    h.blinkT -= dt; if (h.blinkT <= 0) { h.blink = 0.15; h.blinkT = 2 + Math.random() * 3; } h.blink = Math.max(0, h.blink - dt);
    const d = Math.hypot(hero.x - h.x, hero.z - h.z); if (d < 14) h.yaw += angleDiff(Math.atan2(hero.x - h.x, hero.z - h.z), h.yaw) * Math.min(1, dt * 3);
    boards.hop = Math.max(0, boards.hop - dt * 1.4); const k = 1 - boards.hop, up = boards.hop > 0 ? Math.abs(Math.sin(k * Math.PI * 2)) * 0.4 : 0;
    h.parts.group.position.set(h.x, h.y + up, h.z); h.parts.group.rotation.y = h.yaw;
    animateCritter(h.parts, boards.hootSp, { t, walk: up > 0.05 ? 1 : 0, pose: null, p: 0, blink: h.blink > 0 ? 1 : 0, look: 0, hide: 0 });
  }
  // tier 0 has no shadow map: soft blob shadows ground Pip and the animals instead (one instanced quad, built after
  // the first frame)
  let blobs = null;
  buildQueue.push(() => {
    const cv = document.createElement('canvas'); cv.width = cv.height = 64; const c = cv.getContext('2d'), gr = c.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.55, 'rgba(255,255,255,.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = gr; c.fillRect(0, 0, 64, 64);
    const geo = new THREE.PlaneGeometry(1, 1); geo.rotateX(-Math.PI / 2);
    blobs = new THREE.InstancedMesh(geo, new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cv), color: cfg.grade.blob, transparent: true, opacity: cfg.grade.blobA, depthWrite: false }), 40);
    blobs.frustumCulled = false; blobs.renderOrder = 1; W.scene.add(blobs);
  });
  const blobM = new THREE.Matrix4(), blobQ = new THREE.Quaternion(), blobP = new THREE.Vector3(), blobS = new THREE.Vector3();
  function updateBlobs() {
    if (!blobs) return; blobs.visible = W.tier === 0; if (!blobs.visible) return;
    let n = 0; const put = (x, z, r) => { blobP.set(x, L.terrainH(cfg, x, z) + 0.03, z); blobS.set(r, 1, r); blobs.setMatrixAt(n++, blobM.compose(blobP, blobQ, blobS)); };
    put(hero.x, hero.z, 1.3);
    for (const a of animals) if (n < 40 && a.parts.group.visible && Math.hypot(a.x - hero.x, a.z - hero.z) < 40) put(a.x, a.z, a.parts.radius * 2.6);
    blobs.count = n; blobs.instanceMatrix.needsUpdate = true;
  }
  const placeRare = () => {
    for (const a of animals.filter((q) => q.rare)) { W.scene.remove(a.parts.group); animals.splice(animals.indexOf(a), 1); }
    const r = L.rareById(cfg, rareId), base = speciesOf(r.base);
    const home = r.area < S.open ? r.home : cfg.rares.find((x) => x.area === 0).home;
    makeAnimal(base, { ...r, home }, true);
  };
  placeRare();

  // ---- HUD helpers
  const ui = { flakes: -1, stamps: -1, bookDot: false };
  const pill = (id, v) => { const el = $(id + 'N'); if (el.textContent !== String(v)) { el.textContent = v; $(id).classList.remove('bump'); void $(id).offsetWidth; $(id).classList.add('bump'); } };
  const totalStamps = cfg.species.length * 3;
  const hud = (dt = 1 / 60) => {
    const st = L.stamps(S);
    { const f = Math.floor(S.flakes); if (f !== ui.flakes) { // the counter rolls up to a gain and snaps on a spend or a load
      if (ui.flakes < 0 || f < ui.flakes) ui.flakes = f; else { if (!ui.rolling) { ui.rolling = true; $('flakes').classList.remove('bump'); void $('flakes').offsetWidth; $('flakes').classList.add('bump'); } ui.flakes = Math.min(f, ui.flakes + Math.max(1, Math.ceil((f - ui.flakes) * Math.min(1, dt * 8)))); }
      $('flakesN').textContent = ui.flakes; } else ui.rolling = false; }
    if (st !== ui.stamps) { ui.stamps = st; pill('stamps', `${st}/${totalStamps}`); }
    { const t = root.querySelector('.top'), fN = $('flakesN'), sN = $('stampsN'), k = t && fN && sN ? fN.textContent.length + ':' + sN.textContent.length : ''; if (k && t.dataset.k !== k) { t.dataset.k = k; t.classList.remove('tight'); t.classList.toggle('tight', t.scrollWidth > t.clientWidth + 1); } } // re-fit only when a number gains or loses a digit
  };
  const muteUI = () => $('mute').classList.toggle('off', Sound.muted);
  muteUI();
  // shared "toast" at eye level
  let toastT = 0, toastQ = [];
  function toast(title, sub = '', shareKind = null) { if (!alive) return; hideLogo(); toastQ.push({ title, sub, shareKind }); if (toastT <= 0) nextToast(); }
  function nextToast() {
    if (!alive) return;
    const t = toastQ.shift(); if (!t) { $('toast').hidden = true; return; }
    const el = $('toast'); el.hidden = false; el.querySelector('b').textContent = t.title; el.querySelector('span').textContent = t.sub;
    const sh = $('share'); sh.hidden = !(t.shareKind && shareOk()); sh.querySelector('b').textContent = T('share'); sh.dataset.k = t.shareKind || '';
    placeToast(el, $('coach'));
    el.style.animation = 'none'; void el.offsetWidth; el.style.animation = '';
    toastT = sh.hidden ? 2.2 : 4.5;
  }
  /** Keeps the toast clear of the skip button (a full 8 px at 360 wide, every frame of its pop): centred when it fits,
   *  on the free side when not, a row down when even that is too narrow; a tutorial bubble up top also pushes it down. */
  function placeToast(tt, co) {
    const sk = $('skip'), W = rootRect().width, gap = 16 * unit(), tw = tt.offsetWidth;
    let aside = false, low = !co.hidden && co.offsetTop < rootRect().height * 0.3;
    if (!low && !sk.hidden) {
      const rtl = root.dir === 'rtl', m = rtl ? W - sk.offsetLeft - sk.offsetWidth : sk.offsetLeft;
      const free = rtl ? sk.offsetLeft - gap : W - (sk.offsetLeft + sk.offsetWidth) - gap; // room between the skip button and the far edge
      if ((W - tw) / 2 < W - free) { aside = tw <= free - m; low = !aside; }
    }
    tt.classList.toggle('aside', aside); tt.classList.toggle('low', low);
  }
  let tickT = 0;
  function tick(html) { if (!alive) return; const el = $('tick'); el.innerHTML = html; el.hidden = false; el.style.animation = 'none'; void el.offsetWidth; el.style.animation = ''; tickT = 2.4; }
  // the root's box, read once per resize: reading it every frame forced a layout after each HUD write
  let rootR = null; const rootRect = () => rootR || (rootR = root.getBoundingClientRect());
  const toPx = (sx, sy) => { const r = rootRect(); return [sx * r.width, sy * r.height]; };
  const unit = () => { const r = rootRect(); return Math.min(r.width, r.height * 9 / 16) / 720; }; // phone-sized HUD on any screen; the world fills it
  const layoutU = () => { root.style.setProperty('--u', String(unit())); };
  layoutU();
  /** Frost on the lens: fine ice ferns grow in from the four corners, drawn once per screen size (no cost per frame). */
  function drawFrost() {
    const cv = $('frost'), r = rootRect(), k = cfg.feel.frost, dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = Math.max(1, Math.round(r.width)), h = Math.max(1, Math.round(r.height)); cv.width = w * dpr; cv.height = h * dpr;
    const g = cv.getContext('2d'); if (!g) return; g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, w, h);
    const R = k.reach * Math.min(w, h), rnd = L.rng(cfg.seed + 41), lw = Math.max(0.6, w / 360);
    const fern = (x, y, a, len, depth) => {
      const x2 = x + Math.cos(a) * len, y2 = y + Math.sin(a) * len;
      g.lineWidth = lw * (0.5 + depth * 0.45); g.beginPath(); g.moveTo(x, y); g.lineTo(x2, y2); g.stroke();
      if (depth <= 0) return;
      for (let i = 1; i <= 3; i++) { const t = i / 4, bx = x + (x2 - x) * t, by = y + (y2 - y) * t, bl = len * (0.42 - t * 0.18);
        fern(bx, by, a + 1.05, bl, depth - 1); fern(bx, by, a - 1.05, bl, depth - 1); }
    };
    for (const [cx, cy] of [[0, 0], [w, 0], [0, h], [w, h]]) {
      const hz = g.createRadialGradient(cx, cy, 0, cx, cy, R); hz.addColorStop(0, `rgba(236,246,255,${k.haze})`); hz.addColorStop(1, 'rgba(236,246,255,0)');
      g.fillStyle = hz; g.fillRect(cx ? cx - R : 0, cy ? cy - R : 0, R, R);
      const inward = Math.atan2(h / 2 - cy, w / 2 - cx);
      for (let i = 0; i < k.ferns; i++) {
        const along = rnd() * R * 0.9, onX = rnd() < 0.5, x = onX ? Math.abs(cx - along) : cx, y = onX ? cy : Math.abs(cy - along);
        const len = R * (0.18 + 0.34 * (1 - along / R)) * (0.7 + rnd() * 0.5);
        g.strokeStyle = `rgba(255,255,255,${k.line * (0.6 + rnd() * 0.4)})`; g.lineCap = 'round';
        fern(x, y, inward + (rnd() - 0.5) * 1.3, len, 2);
      }
    }
  }
  // flying snowflakes from a screen point into the counter
  function flyFlakes(fromX, fromY, n) {
    const tgt = $('flakes').getBoundingClientRect(), r = rootRect();
    for (let i = 0; i < Math.min(8, n); i++) {
      const el = document.createElement('div'); el.className = 'fly'; el.innerHTML = ICON.flake; $('flies').appendChild(el);
      el.style.left = fromX + 'px'; el.style.top = fromY + 'px';
      const tx = tgt.left - r.left + tgt.height * 0.5, ty = tgt.top - r.top + tgt.height * 0.5, mx = (fromX + tx) / 2 + (Math.random() - 0.5) * 160, my = Math.min(fromY, ty) - 80;
      const an = el.animate([{ transform: 'translate(0,0) scale(.6)', opacity: 1 }, { transform: `translate(${mx - fromX}px,${my - fromY}px) scale(1.1)`, opacity: 1, offset: 0.45 }, { transform: `translate(${tx - fromX}px,${ty - fromY}px) scale(.7)`, opacity: 0.9 }], { duration: 700 + i * 60, delay: i * 50, easing: 'cubic-bezier(.5,0,.5,1)' });
      an.onfinish = () => { el.remove(); if (i === 0) Sound.coin(0); };
    }
  }

  // ---- save: read first, write only after the read came back (a failed read never overwrites a save)
  const canSave = play && !bot && typeof lib !== 'undefined' && !!lib.saveUserGameState;
  let loaded = !canSave, lastWrite = window.__ssWrite || Promise.resolve(), saveT = 0, dirty = false, alive = true, mailPending = false;
  function saveNow() {
    if (!canSave || !loaded) return;
    const snap = L.serialize(cfg, S); snap.mute = Sound.muted;
    dirty = false; saveT = 0;
    lastWrite = window.__ssWrite = lastWrite.then(() => lib.saveUserGameState(snap)).catch(() => { dirty = true; }); // shared by every run: a re-run reads after this write
  }
  const soon = () => { dirty = true; if (saveT < cfg.save.everyS - 1.5) saveT = cfg.save.everyS - 1.5; };
  function readSave(tries = 0) {
    const read = () => Promise.race([Promise.resolve().then(() => lib.getUserGameState()), new Promise((res, rej) => setTimeout(() => rej(new Error('save read timed out')), 8000))]);
    lastWrite.then(read).then((r) => {
      if (!alive) return;
      const st = r && r.state;
      if (st && typeof st === 'object' && st.v === cfg.save.version) {
        S = L.merge(cfg, st, S); if (play && !bot) ftue = L.ftueNow(S); if (typeof st.mute === 'boolean') { Sound.setMuted(st.mute); muteUI(); }
        const roll = L.rollDay(cfg, S, today()); mailPending = roll.mail || (S.day === today() && S.mailDay !== S.day && S.photos > 0 && st.day && st.day < today());
        rareId = L.dailyRare(cfg, S.day); placeRare(); applyLook();
        for (let i = 1; i < S.open; i++) W.openGate(i - 1);
        ui.flakes = -1; ui.stamps = -1;
      }
      loaded = true; dirty = true;
    }).catch(() => { if (alive) setTimeout(() => readSave(tries + 1), Math.min(8000, 600 * (tries + 1))); });
  }
  if (canSave) readSave();
  // in the background: save, let go of every finger (no stuck stick on return) and pause the sound; back: resume
  const onHide = () => {
    if (!alive) return; // a stale listener after this run was torn down
    if (document.hidden) { saveNow(); input.keys.clear(); releaseFingers(); try { if (Sound.ctx && Sound.ctx.state === 'running') Sound.ctx.suspend(); } catch (e) { /* no audio */ } }
    else { try { if (Sound.ctx && Sound.ctx.state === 'suspended') Sound.ctx.resume(); } catch (e) { /* no audio */ } }
  };
  document.addEventListener('visibilitychange', onHide);

  // ---- share (no image: the host card shows the game's live thumbnail)
  const canShare = play && typeof lib !== 'undefined' && typeof lib.share === 'function';
  let playT = 0, lastShare = -999;
  const shareOk = () => canShare && playT > 60 && playT - lastShare > 180;
  $('share').addEventListener('click', () => {
    lastShare = playT; $('share').hidden = true; Sound.pop();
    const k = $('share').dataset.k, text = k && k.startsWith('rare:') ? T('bragRare', { s: name(k.slice(5)) }) : T('brag');
    Promise.resolve().then(() => lib.share({ title: T('title'), text })).catch(() => { /* host has no sheet */ });
  });

  // ---- cinematic beats: one priority queue with a cooldown; never block input
  const beats = { q: [], cur: null, cool: 0 };
  /** Queues a beat. b = { pri, dur, pos(), look(), fov, slow, bars, sting, start() } */
  function beat(b) { if (!play && !bot) return; beats.q.push(b); beats.q.sort((x, y) => y.pri - x.pri); }
  let timeScale = 1;
  // players who ask their phone for less motion get no camera shake (the flashes and sounds still land)
  const calm = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const shake = (t, a) => { if (!calm) { W.shake.t = t; W.shake.a = a; } };
  function stepBeats(rdt) {
    beats.cool -= rdt;
    if (!beats.cur && beats.q.length && beats.cool <= 0 && !bookOpen) { beats.cur = beats.q.shift(); beats.cur.t = 0; beats.cur.k = 0; if (beats.cur.start) beats.cur.start(); if (beats.cur.sting) Sound.sting(beats.cur.sting); $('cine').classList.toggle('on', !!beats.cur.bars); }
    const b = beats.cur; timeScale = 1;
    if (!b) return null;
    b.t += rdt; const d = b.dur, e = 0.35;
    b.k = b.t < e ? b.t / e : b.t > d - e ? Math.max(0, (d - b.t) / e) : 1; b.k = b.k * b.k * (3 - 2 * b.k);
    if (b.slow && b.t > e && b.t < e + 0.45) timeScale = cfg.beats.slowMo;
    if (b.t >= d) { beats.cur = null; beats.cool = cfg.beats.cooldownS; $('cine').classList.remove('on'); return null; }
    return { pos: b.pos(b.t), look: b.look(b.t), fov: b.fov || 40, k: b.k, clear: !!b.clear };
  }
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  /** Where an animal sounds from: [pan -1..1 by the camera's left and right, level by distance from the hero]. */
  function earOf(a) {
    const m = W.camera.matrixWorld.elements, cp = W.camera.position, dx = a.x - cp.x, dz = a.z - cp.z, d = Math.hypot(dx, dz) || 1;
    const au = cfg.audio || {}; return [(dx * m[0] + dz * m[2]) / d * (au.panWidth || 0.8), Math.max(au.farVol || 0.3, Math.min(1, 1 - Math.hypot(a.x - hero.x, a.z - hero.z) / (au.farM || 16)))];
  }
  const beatAt = (a, opts = {}) => ({ pri: opts.pri || 2, dur: opts.dur || 1.6, bars: true, slow: !!opts.slow, sting: opts.sting,
    // the camera stands on the hero's side of the animal; when that spot would be next to Pip (a photo beat: Pip is
    // close), it steps back behind Pip instead, so the shot holds both of them and Pip never sits on the frame's edge
    ...(() => { const b = cfg.camera.beat, d0 = Math.hypot(hero.x - a.x, hero.z - a.z), r0 = 3 + a.parts.radius * 6, two = d0 < r0 + b.nearM;
      return { fov: two ? b.fov : 40,
        pos: () => { const dx = hero.x - a.x, dz = hero.z - a.z, d = Math.hypot(dx, dz) || 1, ux = dx / d, uz = dz / d;
          if (two) return V3(hero.x + ux * b.backM - uz * b.sideM, hero.y + b.upM, hero.z + uz * b.backM + ux * b.sideM);
          const r = r0; return V3(a.x + ux * r + 1.4, a.y + 1.2 + a.parts.height * 0.8, a.z + uz * r); },
        look: () => two ? V3(a.x + (hero.x - a.x) * b.lookMix, a.y + a.parts.centerY + b.lookUpM, a.z + (hero.z - a.z) * b.lookMix) : V3(a.x, a.y + a.parts.centerY, a.z) }; })() });

  // ---- tutorial (spotlight: the screen dims except a soft cutout; steps advance on the real action)
  let ftue = (play && !bot) ? L.ftueNow(S) : null, ftueT = 0;
  // the last step (walk through a new gate) waits for the second area to open, which takes a while: until then the
  // tutorial steps aside (no Skip button, no spotlight) and the rest of the game behaves as after the tutorial
  // the book step waits for a tap on the book; if the player keeps playing instead it steps aside after a while
  // (no spotlight, the guide leads on) and comes back after the next photo
  let bookWaitT = 0;
  const ftueIdle = () => S.ftueDone || (ftue === 'gate' && S.open < 2) || (ftue === 'book' && bookWaitT >= cfg.hero.ftueBookS);
  const ftueOn = () => play && !bot && loaded && ftue && !ftueIdle();
  function ftueDid(name) { if (!play || bot) return; const before = ftue; ftue = L.ftueDo(S, name); if (before !== ftue) { ftueT = 0; soon(); } }
  $('skip').addEventListener('click', () => { S.ftueDone = true; ftue = null; hideLogo(); Sound.pop(); soon(); });

  // ---- book, shop and today's requests
  let bookOpen = false, bookTab = 'pages', bookAutoClose = 0;
  const portraits = new Map();
  let studio = null;
  /** A portrait of species `id` in a small studio (a silhouette when not yet photographed). Cached. */
  function portrait(id, seen) {
    const key = id + (seen ? '' : ':s'); if (portraits.has(key)) return portraits.get(key);
    if (!studio) {
      studio = new THREE.Scene(); studio.add(new THREE.HemisphereLight(0xffffff, 0xb9d4f2, 1.4)); const d = new THREE.DirectionalLight(0xffffff, 1.8); d.position.set(2, 4, 3); studio.add(d);
      const bg = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), new THREE.MeshBasicMaterial({ color: 0xdfeaf6 })); bg.position.set(0, 0, -6); studio.add(bg);
      const fl = new THREE.Mesh(new THREE.CircleGeometry(3, 24), new THREE.MeshStandardMaterial({ color: 0xf4f9ff })); fl.rotation.x = -Math.PI / 2; studio.add(fl);
      studio.userData.sil = new THREE.MeshBasicMaterial({ color: 0x9fb0c8 });
    }
    const r = L.rareById(cfg, id), sp = r ? speciesOf(r.base) : speciesOf(id);
    const parts = buildCritter(sp, mats, r || sp); parts.phase = 0; parts.group.rotation.y = 0.55; studio.add(parts.group);
    animateCritter(parts, sp, { t: 0.3, walk: 0, pose: null, p: 0, blink: 0, look: 0, hide: 0 });
    if (!seen) parts.group.traverse((o) => { if (o.isMesh) o.material = studio.userData.sil; });
    const h = Math.max(parts.height, parts.radius * 1.4), cy = h * 0.5;
    const cv = W.capture(V3(0, cy + h * 0.25, h * 2.3 + 1.2), V3(0, cy, 0), 34, studio);
    studio.remove(parts.group); parts.group.traverse((o) => { if (o.isMesh) o.geometry.dispose(); });
    const small = document.createElement('canvas'); small.width = 128; small.height = 160; small.getContext('2d').drawImage(cv, 0, 0, 128, 160);
    portraits.set(key, small); if (portraits.size > 40) portraits.delete(portraits.keys().next().value);
    return small;
  }
  const photoOf = new Map(); // this session's best real photos per species
  function cardFor(id, b, hint) {
    const el = document.createElement('div'); el.className = 'sp' + (b ? '' : ' hint'); el.style.setProperty('--rot', ((id.length * 37) % 7 - 3) * 0.6 + 'deg');
    const cv = photoOf.get(id) ? photoOf.get(id).cv : portrait(id, !!b);
    const c2 = document.createElement('canvas'); c2.width = 128; c2.height = 160; c2.getContext('2d').drawImage(cv, 0, 0, 128, 160); el.appendChild(c2);
    el.insertAdjacentHTML('beforeend', `<span class="tape"></span><b>${b ? name(id) : '?'}</b><div class="sl"><i class="${b & 1 ? 'on' : ''}"></i><i class="p ${b & 2 ? 'on' : ''}"></i><i class="s ${b & 4 ? 'on' : ''}"></i></div>`);
    if (!b && hint) el.insertAdjacentHTML('beforeend', `<span class="ico">${hint}</span>`);
    return el;
  }
  function buildBook() {
    const P = root.querySelector('[data-p=pages]'); P.innerHTML = '';
    cfg.areas.forEach((a, i) => {
      const list = L.areaSpecies(cfg, i), got = list.filter((s) => S.slots[s.id] & 1).length;
      const pg = document.createElement('div'); pg.className = 'page' + (i < S.open ? '' : ' lockd');
      pg.innerHTML = `<h3>${T('a_' + a.id)} <small>${got}/${list.length}${i < S.open ? '' : ' · ' + T('locked', { n: a.unlock })}</small></h3>`;
      const g = document.createElement('div'); g.className = 'grid';
      for (const s of list) g.appendChild(cardFor(s.id, S.slots[s.id] | 0, s.night ? ICON.moon : s.shy ? '' : ''));
      pg.appendChild(g); P.appendChild(pg);
    });
    const rp = document.createElement('div'); rp.className = 'page'; rp.innerHTML = `<h3>${T('rare')}</h3>`; const rg = document.createElement('div'); rg.className = 'grid';
    for (const r of cfg.rares) rg.appendChild(cardFor(r.id, S.rare[r.id] ? 1 : 0, ICON.star)); rp.appendChild(rg); P.appendChild(rp);
    // the next chapter waits at the back of the book: a closed page, no date
    const ch = document.createElement('div'); ch.className = 'page ch2'; ch.innerHTML = `<div class="ch2c">${ICON.book}<b class="out">${T('ch2')}</b><em>${T('soon')}</em><span>${T('ch2Sub')}</span></div>`; P.appendChild(ch);
    // shop
    const SP = root.querySelector('[data-p=shop]'); SP.innerHTML = '<div class="items"></div>'; const items = SP.firstChild;
    for (const it of cfg.economy.shop) {
      const st = L.canBuy(cfg, S, it.id), own = st === 'owned', worn = (it.kind === 'outfit' && S.outfit === it.id) || (it.kind === 'cam' && S.cam === it.id);
      const el = document.createElement('div'); el.className = 'it'; const cv = document.createElement('canvas'); cv.width = 112; cv.height = 112;
      drawIcon(cv, it.kind === 'outfit' ? 'wear' : it.kind === 'cam' ? 'camera' : it.id, it.parka || it.color, it.hat); el.appendChild(cv);
      el.insertAdjacentHTML('beforeend', `<b>${T('i_' + it.id)}</b>`); // every coat and camera has its own name
      // a treat says who it is for (a name once photographed, "?" before), so buying has a clear reason
      if (it.kind === 'treat') for (const q of cfg.species.filter((sp) => sp.shy === it.id)) {
        // a treat shows who it is for: the animal's portrait (a silhouette until photographed) beside a heart
        const seen = !!S.slots[q.id], w = document.createElement('small'); w.innerHTML = ICON.heart;
        const pc = document.createElement('canvas'); pc.width = 48; pc.height = 60; pc.getContext('2d').drawImage(portrait(q.id, seen), 0, 0, 48, 60); w.appendChild(pc);
        if (seen) w.insertAdjacentHTML('beforeend', `<i>${name(q.id)}</i>`); el.appendChild(w);
      }
      const btn = document.createElement('button');
      if (own) { btn.className = 'own'; btn.textContent = (it.kind === 'outfit' || it.kind === 'cam') ? (worn ? T('owned') : T('wear')) : T('owned'); }
      else if (st === 'needs') { btn.className = 'poor'; btn.innerHTML = ICON.lock; }
      else { btn.className = st === 'ok' ? '' : 'poor'; btn.innerHTML = `${ICON.flake}${it.price}`; }
      btn.addEventListener('click', () => {
        if (own && (it.kind === 'outfit' || it.kind === 'cam')) { if (it.kind === 'outfit') S.outfit = it.id; else S.cam = it.id; applyLook(); Sound.pop(); soon(); buildBook(); return; }
        if (L.buy(cfg, S, it.id)) { Sound.sting('friend'); applyLook(); fx.emit({ pool: 'glow', x: hero.x, y: hero.y + 1.5, z: hero.z, spread: 1, speed: 3, up: 2, life: 1, size: 0.3, color: '#ffcf3a', shape: 'star', grav: -2 }, 18); soon(); buildBook(); hud(); }
        else Sound.pop();
      });
      el.appendChild(btn); items.appendChild(el);
    }
    // today's requests and visitor
    const RP = root.querySelector('[data-p=req]'); RP.innerHTML = '';
    const hoot = document.createElement('div'); hoot.className = 'hoot'; const oc = document.createElement('canvas'); oc.width = 112; oc.height = 112; drawIcon(oc, 'owl'); hoot.appendChild(oc);
    hoot.insertAdjacentHTML('beforeend', `<span>${T('rare')} ${name(rareId)}${S.rareDay === S.day ? ' ✓' : ''}</span>`); RP.appendChild(hoot);
    const list = document.createElement('div'); list.className = 'reqs';
    for (const q of S.req) {
      const ico = { species: ICON.cam, stars3: ICON.star, night: ICON.moon, two: ICON.two, pose: ICON.pose, area: ICON.map }[q.type];
      const txt = T('r_' + q.type, { s: q.arg ? name(q.arg) : '', a: q.type === 'area' ? T('a_' + cfg.areas[q.arg].id) : '' });
      list.insertAdjacentHTML('beforeend', `<div class="rq ${q.done ? 'done' : ''}">${ico}<span>${txt}</span><i>${q.done ? '✓' : '+' + cfg.economy.request}</i></div>`);
    }
    RP.appendChild(list);
    // what tomorrow brings: a reason to come back (no streak, nothing lost by missing a day)
    RP.insertAdjacentHTML('beforeend', `<div class="rq soon">${ICON.moon}<span>${T('tomorrow')}</span><i>✦</i></div>`);
    const reqLeft = S.req.filter((q) => !q.done).length; tabs[2].innerHTML = T('req') + (reqLeft ? `<em>${reqLeft}</em>` : '');
    for (const b of tabs) b.classList.toggle('on', b.dataset.t === bookTab);
    root.querySelectorAll('.pane').forEach((p) => { p.hidden = p.dataset.p !== bookTab; });
    root.querySelector('.sheet').classList.toggle('fit', bookTab === 'req'); // today's short list: the sheet hugs it
  }
  function openBook(tab) { if (tab) bookTab = tab; bookOpen = true; $('book').hidden = false; buildBook(); Sound.whoosh(); ftueDid('book'); ui.bookDot = false; $('bookB').classList.remove('dot'); }
  function closeBook() { bookOpen = false; $('book').hidden = true; bookAutoClose = 0; }
  $('bookB').addEventListener('click', () => { Sound.unlock(); if (bookOpen) closeBook(); else { openBook(); if (ftueT >= 0 && S.photos <= 2) bookAutoClose = 3; } });
  $('book').querySelector('.close').addEventListener('click', () => { Sound.pop(); closeBook(); });
  $('book').addEventListener('pointerdown', (e) => { bookAutoClose = 0; if (e.target === $('book')) closeBook(); });
  let turnT = 0; const turnPage = () => { clearTimeout(turnT); for (const p of root.querySelectorAll('.pane')) if (!p.hidden) { p.classList.remove('turn'); void p.offsetWidth; p.classList.add('turn'); } turnT = setTimeout(() => { for (const p of root.querySelectorAll('.pane.turn')) p.classList.remove('turn'); }, 700); }; // the cards pop in once; a later rebuild of the page must not pop them again
  for (const b of tabs) b.addEventListener('click', () => { bookTab = b.dataset.t; Sound.pop(); buzz('tap'); buildBook(); turnPage(); });
  $('mute').addEventListener('click', () => { Sound.unlock(); Sound.setMuted(!Sound.muted); muteUI(); soon(); });

  // ---- input: the walk stick lives in the bottom-left zone (bottom-right in right-to-left languages); a drag anywhere
  // else swipes the camera freely around the hero. One thumb walks, the other looks, in either order.
  const input = { id: null, x0: 0, y0: 0, dx: 0, dy: 0, drag: false, keys: new Set(), target: null };
  const look = { id: null, x0: 0, y0: 0, lx: 0, ly: 0, drag: false };
  const view = { yaw: 0, el: 0, tYaw: 0, tEl: 0 };
  let firstGesture = false;
  const gesture = () => { if (!firstGesture) { firstGesture = true; hideLogo(); } Sound.unlock(); };
  /** Turns the view by the look finger's move since its last position: yaw is free all the way round, tilt is limited. */
  function lookBy(x, y) {
    const lk = cfg.camera.look, k = lk.radPerPx / unit();
    view.tYaw -= (x - look.lx) * k; view.tEl = Math.max(-lk.elDown, Math.min(lk.elUp, view.tEl + (y - look.ly) * k));
    look.lx = x; look.ly = y; if (!(S.hints & 4)) { S.hints |= 4; dirty = true; }
  }
  /** Is this point inside the walk zone (bottom-left, mirrored for right-to-left)? */
  const inWalkZone = (x, y) => { const r = rootRect(), z = cfg.controls.walkZone, fx = (x - r.left) / r.width; return (root.dir === 'rtl' ? 1 - fx : fx) < z.w && (y - r.top) / r.height > 1 - z.h; };
  /** Shows the stick under the walking finger at (x, y), or back at rest in its corner (placed by the stylesheet). */
  function placeStick(x, y, on) { const s = $('stick'); if (!s) return; s.style.left = on ? x + 'px' : ''; s.style.top = on ? y + 'px' : ''; s.classList.toggle('rest', !on); if (!on && s.firstChild) s.firstChild.style.transform = ''; }
  function onDown(e) {
    if (!play || bot || e.target.closest('button') || bookOpen) return;
    gesture();
    if (e.isPrimary && (input.id !== null || look.id !== null)) releaseFingers(); // the first finger down again: any finger still held lost its lift to the app
    else if (!e.isPrimary) { // the browser may still count a lost finger as down: a quiet one gives its role to this touch
      const walk = inWalkZone(e.clientX, e.clientY), f = walk ? input : look;
      if (f.id !== null && f.id !== e.pointerId) { if (performance.now() - f.at < 400) { pending = e.pointerId; return; } if (walk) { input.id = null; input.drag = false; input.dx = input.dy = 0; } else { look.id = null; look.drag = false; } }
    }
    pending = null;
    if (input.id === null && inWalkZone(e.clientX, e.clientY)) {
      try { root.setPointerCapture(e.pointerId); } catch (err) { /* a synthetic pointer */ }
      Object.assign(input, { id: e.pointerId, x0: e.clientX, y0: e.clientY, dx: 0, dy: 0, drag: true, target: null, at: performance.now() });
      const r = rootRect(); placeStick(e.clientX - r.left, e.clientY - r.top, true);
    } else if (look.id === null) {
      try { root.setPointerCapture(e.pointerId); } catch (err) { /* a synthetic pointer */ }
      Object.assign(look, { id: e.pointerId, x0: e.clientX, y0: e.clientY, lx: e.clientX, ly: e.clientY, drag: false, at: performance.now() });
    }
  }
  let pending = null; // a touch held back by a stuck finger that was not yet quiet
  function onMove(e) {
    if (e.pointerId === pending) onDown(e);
    if (e.pointerId === look.id) {
      look.at = performance.now();
      if (!look.drag && Math.hypot(e.clientX - look.x0, e.clientY - look.y0) >= cfg.hero.tapMaxPx * unit()) { look.drag = true; look.lx = e.clientX; look.ly = e.clientY; }
      if (look.drag) lookBy(e.clientX, e.clientY);
    } else if (e.pointerId === input.id) {
      input.at = performance.now(); input.dx = e.clientX - input.x0; input.dy = e.clientY - input.y0;
      const m = cfg.hero.stickMaxPx * unit(), l = Math.hypot(input.dx, input.dy), k = l > m ? m / l : 1; $('stick').firstChild.style.transform = `translate(${input.dx * k}px,${input.dy * k}px)`;
    }
  }
  function onUp(e) {
    if (e.pointerId === pending) pending = null;
    if (e.pointerId === look.id) { const tapped = !look.drag; look.id = null; look.drag = false; if (tapped && ftue === 'snap' && ftueOn() && vf > 0.4) snap(); } // the first photo: a tap anywhere takes it
    else if (e.pointerId === input.id) { input.id = null; input.drag = false; input.dx = input.dy = 0; placeStick(0, 0, false); }
  }
  function releaseFingers() { input.id = null; input.drag = false; input.dx = input.dy = 0; look.id = null; look.drag = false; placeStick(0, 0, false); }
  root.addEventListener('contextmenu', (e) => e.preventDefault()); // a long press never opens the browser menu
  // A tap by a non-primary touch fires no click (the browser still counts a finger whose lift was lost as down), so
  // buttons would go dead: such a still tap clicks its target itself (and a late browser click for it is dropped).
  function tapWithoutClick() {
    if (window.__tapNoClick) return; window.__tapNoClick = true; // once per page, also when the game is rebuilt
    let el = null, x = 0, y = 0, made = null;
    addEventListener('click', (e) => { if (e.isTrusted && made && performance.now() - made.at < 400 && made.t.contains(e.target)) { e.stopImmediatePropagation(); e.preventDefault(); made = null; } }, true);
    addEventListener('pointerdown', (e) => { const g = e.target; el = e.pointerType === 'touch' && !e.isPrimary && g.closest ? g.closest('button') || (g instanceof HTMLCanvasElement ? null : g) : null; x = e.clientX; y = e.clientY; }, true);
    addEventListener('pointerup', (e) => {
      const t = el; el = null; if (!t || e.isPrimary || Math.hypot(e.clientX - x, e.clientY - y) > 24) return;
      made = { t, at: performance.now() }; t.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, clientX: x, clientY: y }));
    }, true);
  }
  tapWithoutClick();
  root.addEventListener('pointerdown', onDown); root.addEventListener('pointermove', onMove); root.addEventListener('pointerup', onUp); root.addEventListener('pointercancel', onUp); root.addEventListener('lostpointercapture', onUp);
  const onKey = (e) => {
    if (!play || bot) return;
    const k = e.key.toLowerCase();
    if (e.type === 'keydown') {
      gesture(); input.keys.add(k);
      if (k === ' ' && !e.repeat) { e.preventDefault(); snap(); }
      if (k === 't' && !e.repeat) toss();
      if (k === 'b' && !e.repeat) { if (bookOpen) closeBook(); else openBook(); }
      if (k === 'escape') closeBook();
    } else input.keys.delete(k);
  };
  addEventListener('keydown', onKey); addEventListener('keyup', onKey);
  const onBlur = () => { input.keys.clear(); releaseFingers(); }; addEventListener('blur', onBlur); // a key released in another window never sends keyup
  $('shutter').addEventListener('click', () => { gesture(); snap(); });
  $('treat').addEventListener('click', () => { gesture(); toss(); });
  // "wait for night": once every day animal is done, the clock runs fast to nightfall instead of making the player wait
  let skipTo = null, nightLeftT = 0, nightLeft = false;
  $('nightB').addEventListener('click', () => {
    gesture(); if (skipTo !== null) return;
    const day = cfg.clock.dayS, ph = cfg.clock.phases, at = ph[0][1] + ph[1][1], base = Math.floor(S.clock / day) * day;
    skipTo = base + at + 1 + (((S.clock % day) + day) % day >= at ? day : 0); Sound.whoosh(); Sound.shimmer(); buzz('snap');
  });
  function onlyNightLeft() {
    const dayLeft = animals.some((a) => !a.rare && !a.sp.night && a.sp.area < S.open && ((S.slots[a.id] | 0) & 7) !== 7 && (!a.sp.shy || L.treatOwned(S, a.sp.shy)));
    return !dayLeft && cfg.species.some((s) => s.night && s.area < S.open && ((S.slots[s.id] | 0) & 7) !== 7);
  }
  var logoT = cfg.feel.logoS; // var: toast() may hide the logo before this line runs; short, so it never sits over the first hint
  function hideLogo() { const l = $("logo"); if (l) l.classList.add("gone"); logoT = 0; }

  // ---- the viewfinder target: the nearest present animal in range
  let vf = 0, aim = null, aimA = null, vfFov = cfg.camera.vfFov, focusK = 0, focusAt = null;
  let nearLast = null; // the animal the lens chose last: it keeps a small lead, so two at nearly equal range never swing the lens back and forth
  function nearest(range) {
    let best = null, bd = 1e9;
    for (const a of animals) {
      if (!a.present || a.hide > 0.5 || !a.parts.group.visible) continue;
      const d = Math.hypot(a.x - hero.x, a.z - hero.z); if (d >= range) continue;
      // never aim through a hill or a rock: the lens would fill with snow
      if (!W.seeLine(hero.x, hero.y + cfg.camera.vfHeight, hero.z, a.x, Math.max(a.y + a.parts.centerY, L.terrainH(cfg, a.x, a.z) + 0.6), a.z)) continue;
      // an animal that still has an empty slot wins over a nearer one whose page is already full
      // the tutorial's first photo stays on its fox even when a wandering neighbour drifts a step closer
      const full = a.rare ? !!S.rare[a.id] : ((S.slots[a.id] | 0) & 7) === 7, k = d + (full ? cfg.photo.fullPenaltyM : 0) - (ftue === 'snap' && a.id === 'fox' ? cfg.photo.ftueFoxBiasM : 0) - (a === nearLast ? cfg.photo.stickyM : 0);
      if (k < bd) { bd = k; best = a; }
    }
    if (best) nearLast = best;
    return best;
  }
  /** Smart zoom: the vertical fov that frames `a` at about photo.aimCover of the narrow side, never tighter than the lens allows. */
  const narrow = (v) => { const asp = W.camera.aspect || 1; return asp >= 1 ? v : 2 * Math.atan(Math.tan(v * Math.PI / 360) * asp) * 180 / Math.PI; };
  const fovFor = (a, d) => {
    const ln = L.lens(cfg, S), asp = Math.min(1, W.camera.aspect || 1), th = 2 * Math.atan(a.parts.radius * cfg.photo.frameR / Math.max(0.5, d)) / cfg.photo.aimCover; // frameR: a side-on body with its tail is wider than its radius
    const v = 2 * Math.atan(Math.tan(th / 2) / asp) * 180 / Math.PI;
    return Math.max(ln.fov, Math.min(cfg.photo.maxFov, v));
  };
  const photoFrom = (a) => { const dx = a.x - hero.x, dz = a.z - hero.z, d = Math.hypot(dx, dz) || 1; return V3(hero.x - dx / d * cfg.camera.vfDist, hero.y + cfg.camera.vfHeight, hero.z - dz / d * cfg.camera.vfDist); };
  const inPose = (a) => (a.pose && a.poseT >= 0) || clockT - a.poseEnd < cfg.photo.poseGraceS + (S.owned.includes('slow') ? cfg.photo.poseWindowSlowS - cfg.photo.poseWindowS : 0); // a short grace after the pose: small hands react late
  /** What a photo of `a` would score now. */
  function shotOf(a) {
    const from = photoFrom(a), cy = a.y + a.parts.centerY, d = Math.hypot(a.x - from.x, cy - from.y, a.z - from.z), fov = fovFor(a, d);
    const cover = L.coverage(d, a.parts.radius, narrow(fov)), occ = L.occluded(W.trunks, from.x, from.z, a.x, a.z);
    const night = L.clockAt(cfg, S.clock).night, flash = S.owned.includes('flash');
    const others = animals.filter((o) => o !== a && o.present && o.parts.group.visible && o.hide < 0.5 && Math.hypot(o.x - hero.x, o.z - hero.z) < L.lens(cfg, S).range + 4 && Math.abs(angleDiff(Math.atan2(o.x - from.x, o.z - from.z), Math.atan2(a.x - from.x, a.z - from.z))) < fov * Math.PI / 360 * 0.9).length;
    const sh = { cover, occluded: occ, inPose: !!inPose(a), night, flash };
    return { from, at: V3(a.x, cy, a.z), fov, stars: L.rate(cfg, sh), framed: !occ && cover >= cfg.photo.minCover && cover <= cfg.photo.maxCover, inPose: sh.inPose, night, others };
  }
  const angleDiff = (a, b) => { let d = a - b; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return d; };

  // ---- snapping a photo
  let cardBusy = 0, clockT = 0, snapCool = 0;
  // the card keeps the screen's horizontal framing (the card is wider than a portrait screen)
  const cardFov = (v) => 2 * Math.atan(Math.tan(narrow(v) * Math.PI / 360) / (cfg.photo.w / cfg.photo.h)) * 180 / Math.PI;
  /** A small burst of stars from a screen point (the photo landing in the book); DOM, so it shows over the HUD. */
  function sparks(x, y, n) {
    const u = unit(), k = cfg.feel.spark;
    for (let i = 0; i < n; i++) {
      const el = document.createElement('div'); el.className = 'spark'; el.innerHTML = ICON.star; el.style.left = x + 'px'; el.style.top = y + 'px';
      $('flies').appendChild(el);
      const ang = (i / n) * 6.283 + Math.random() * 0.5, d = (k.distU[0] + Math.random() * (k.distU[1] - k.distU[0])) * u;
      const an = el.animate([{ transform: 'translate(0,0) scale(.3)', opacity: 1 }, { transform: `translate(${Math.cos(ang) * d}px,${Math.sin(ang) * d * 0.8 + 20 * u}px) scale(1) rotate(${Math.round(ang * 90)}deg)`, opacity: 0 }], { duration: k.ms + Math.random() * 160, easing: 'cubic-bezier(.15,.8,.3,1)' });
      an.onfinish = () => el.remove();
    }
  }
  /** A short phone buzz where the device allows it (tuned in config; silent when muted). */
  const buzz = (k) => { try { if (!Sound.muted && typeof lib !== 'undefined' && lib.haptics) lib.haptics.play(cfg.feel.buzz[k]); } catch (e) { /* not supported */ } };
  /** The photo camera stands at Pip's eye, so Pip steps out of the shot while it renders. */
  function capturePhoto(from, at, fov, focus) {
    const hv = H.group.visible; H.group.visible = false;
    try { return W.capture(from, at, fov, null, focus); } finally { H.group.visible = hv; }
  }
  function snap() {
    if (!play || bookOpen || snapCool > 0) return;
    snapCool = 0.45; Sound.shutter(); buzz('snap');
    $('flash').classList.remove('go'); void $('flash').offsetWidth; $('flash').classList.add('go');
    $('iris').classList.remove('go'); void $('iris').offsetWidth; $('iris').classList.add('go');
    $('lids').classList.remove('go'); void $('lids').offsetWidth; $('lids').classList.add('go'); // the shutter blinks
    $('shutter').classList.remove('bump'); void $('shutter').offsetWidth; $('shutter').classList.add('bump');
    shake(0.12, 0.04);
    const a = nearest(L.lens(cfg, S).range);
    let res, cv, stars = 1, shot = null;
    if (a) {
      shot = shotOf(a); stars = shot.stars;
      { const f = cardFov(shot.fov), d = shot.from.distanceTo(shot.at) || 1, fr = (a.parts.radius * 1.4) / (d * Math.tan(f * Math.PI / 360));
        cv = capturePhoto(shot.from, shot.at, f, { p: V3(a.x, a.y + a.parts.centerY, a.z), k: Math.max(0.3, Math.min(0.85, fr)) }); }
      res = L.applyPhoto(cfg, S, { id: a.id, stars, inPose: shot.inPose, night: shot.night, area: L.areaAt(cfg, hero.x, hero.z), others: shot.others, now: Date.now() });
      const best = photoOf.get(a.id); if (!best || best.stars <= stars) photoOf.set(a.id, { cv, stars });
      // the animal reacts: hearts and its call
      fx.emit({ pool: 'glow', x: a.x, y: a.y + a.parts.height + 0.3, z: a.z, spread: 0.6, speed: 0.8, up: 1.6, life: 1.4, size: 0.42, color: '#ff8aa8', shape: 'heart', grav: 0.2, drag: 2 }, 3 + stars);
      // flash beat: a warm ring at the animal's feet and a spray of sparkles; a 3-star shot adds a second, wider ring
      fx.ring(a.x, a.y + 0.05, a.z, 1.6 + a.parts.radius, '#fff1c4', 0.55);
      { const k = cfg.feel.snapPuff; fx.emit({ pool: 'soft', x: a.x, y: a.y + 0.15, z: a.z, spread: a.parts.radius + 0.3, speed: k.speed, up: k.up, life: k.life, size: k.size, color: '#f2f8ff', alpha: 0.9, grav: -1.4, drag: 2.6, grow: k.grow }, k.n + stars * 2);
        fx.ring(a.x, a.y + 0.03, a.z, k.ringR + a.parts.radius, '#dff3ff', k.ringS); } // the flash's shockwave across the snow
      if (stars >= 3) setTimeout(() => alive && fx.ring(a.x, a.y + 0.05, a.z, 3.2 + a.parts.radius, '#ffe48a', 0.7), 120);
      fx.emit({ pool: 'glow', x: a.x, y: a.y + a.parts.height * 0.6, z: a.z, spread: a.parts.radius + 0.4, speed: 2.2, up: 1.2, life: 0.9, size: 0.16, color: '#fff6d8', shape: 'star', grav: -1.5, drag: 2.5 }, 4 + stars * 3);
      Sound.voice(a.sp, ...earOf(a)); a.voiceT = 4;
      ftueDid('snap'); if (shot.inPose) ftueDid('pose'); bookWaitT = 0;
    } else {
      const fwd = V3(hero.x + Math.sin(hero.yaw) * 8, hero.y + 1.6, hero.z + Math.cos(hero.yaw) * 8);
      cv = capturePhoto(V3(hero.x, hero.y + 2.2, hero.z), fwd, cfg.camera.vfFov, null);
      res = L.applyPhoto(cfg, S, { id: null, stars: 1, now: Date.now() });
    }
    showCard(cv, a, stars, res);
    // a posed night photo stuck at 2 stars: say once what would make it 3
    if (shot && shot.night && shot.inPose && shot.framed && !S.owned.includes('flash') && !(S.hints & 2)) { S.hints |= 2; dirty = true; setTimeout(() => toast(T('flashHint'), T('i_flash')), 2600); }
    soon();
  }
  function showCard(cv, a, stars, res) {
    const isNew = !!(a && res.newSpecies);
    const card = $('card'); card.hidden = false; card.className = 'card' + (a && a.rare ? ' rare' : '') + (stars >= 3 ? ' gold' : '') + (isNew ? ' isnew' : '');
    card.querySelector('.new').textContent = isNew ? T('newTag') : '';
    // a new friend: gold rays turn behind the photo until it flies into the book
    { const ry = $('rays'); ry.hidden = !isNew; ry.classList.remove('fade'); if (isNew) { ry.style.animation = 'none'; void ry.offsetWidth; ry.style.animation = ''; } }
    const ph = card.querySelector('.ph'); ph.innerHTML = ''; ph.appendChild(cv); ph.style.setProperty('--dev', '1');
    card.querySelector('.nm').textContent = a ? name(a.id) : '';
    const st = card.querySelector('.st'); st.innerHTML = a ? ICON.star.repeat(3) : '';
    card.getAnimations().forEach((x) => x.cancel());
    card.animate([{ transform: 'translateY(40%) scale(.5) rotate(-6deg)', opacity: 0 }, { transform: 'translateY(0) scale(1.04) rotate(2deg)', opacity: 1, offset: 0.6 }, { transform: 'none', opacity: 1 }], { duration: 380, easing: 'cubic-bezier(.2,1.2,.4,1)' });
    Sound.develop();
    cardBusy = (a ? 2.2 : 1.4) + (res.newSpecies ? 0.3 : 0);
    const t0 = performance.now(), devMs = cfg.photo.developS * 1000;
    const dev = () => { const k = Math.min(1, (performance.now() - t0) / devMs); ph.style.setProperty('--dev', String((1 - k) * (1 - k))); if (k < 1 && alive) requestAnimationFrame(dev); };
    requestAnimationFrame(dev);
    setTimeout(() => { card.classList.add('shake'); }, 60);
    if (a) st.querySelectorAll('svg').forEach((s, i) => { if (i < stars) setTimeout(() => { s.classList.add('on'); Sound.star(i + (stars >= 3 ? 2 : 0)); if (i === stars - 1 && stars >= 3) { const r = card.getBoundingClientRect(), rr = rootRect(); confetti(r.left - rr.left + r.width / 2, r.top - rr.top + r.height * 0.4); } }, 600 + i * 220); });
    const flyAt = (a ? 1500 + stars * 120 : 900) + (res.newSpecies ? 300 : 0);
    setTimeout(() => {
      if (!alive) return;
      const r = card.getBoundingClientRect(), rr = rootRect(), b = $('bookB').getBoundingClientRect();
      if (res.flakes > 0) flyFlakes(r.left - rr.left + r.width / 2, r.top - rr.top + r.height / 2, Math.ceil(res.flakes / 10));
      const an = card.animate([{ transform: 'none', opacity: 1 }, { transform: `translate(${b.left + b.width / 2 - (r.left + r.width / 2)}px,${b.top + b.height / 2 - (r.top + r.height / 2)}px) scale(.12) rotate(18deg)`, opacity: 0.4 }], { duration: 480, easing: 'cubic-bezier(.6,0,.6,1)' });
      Sound.whoosh();
      { const ry = $('rays'); if (!ry.hidden) { ry.classList.add('fade'); setTimeout(() => { if (ry.classList.contains('fade')) ry.hidden = true; }, 320); } }
      an.onfinish = () => { card.hidden = true; card.classList.remove('shake'); $('bookB').classList.remove('bump'); void $('bookB').offsetWidth; $('bookB').classList.add('bump'); $('stamps').classList.remove('bump'); void $('stamps').offsetWidth; $('stamps').classList.add('bump'); { const bb = $('bookB').getBoundingClientRect(), r0 = rootRect(); sparks(bb.left - r0.left + bb.width / 2, bb.top - r0.top + bb.height / 2, cfg.feel.spark.n + (a ? stars * cfg.feel.spark.perStar : 0)); } hud(); if (res.filled.length) { ui.bookDot = true; $('bookB').classList.add('dot'); } };
    }, flyAt);
    // the moments this photo made
    if (a && res.newSpecies) {
      const n = Object.keys(S.slots).length + Object.keys(S.rare).length;
      buzz(a.rare ? 'big' : 'friend');
      if (a.rare) { beat({ ...beatAt(a, { pri: 5, dur: 2, slow: true, sting: 'rare' }) }); setTimeout(() => toast(T('rare'), name(a.id), 'rare:' + a.id), flyAt); }
      else if (n <= 8) { beat(beatAt(a, { pri: 3, dur: 1.4, slow: n === 1, sting: 'friend' })); setTimeout(() => toast(T('newFriend')), flyAt); }
      else setTimeout(() => toast(T('newFriend')), flyAt);
    }
    if (res.half >= 0 && res.page < 0) setTimeout(() => { toast(T('half'), '+' + cfg.economy.halfPage); Sound.sting('page'); }, flyAt + 200);
    if (res.page >= 0) setTimeout(() => { toast(T('page'), T('a_' + cfg.areas[res.page].id), 'page'); Sound.sting('page'); confetti(root.clientWidth / 2, root.clientHeight * 0.3); }, flyAt + 200);
    // the whole book done: tease the next chapter (after the page toast, from the queue)
    if (res.page >= 0 && S.pages.length >= cfg.areas.length) setTimeout(() => { toast(T('ch2') + ' · ' + T('soon'), T('ch2Sub')); }, flyAt + 400);
    if (res.requests.length) { boards.hop = 1; if (boards.hoot) setTimeout(() => alive && Sound.voice(boards.hootSp, ...earOf(boards.hoot)), 300); }
    if (res.requests.length) setTimeout(() => tick(`${ICON.star.replace('<svg', '<svg width="40" height="40"')} ✓ +${cfg.economy.request}`), flyAt + 400);
    if (res.opened >= 0) setTimeout(() => openArea(res.opened), flyAt + 600);
  }
  function confetti(x, y) {
    // screen-space confetti: a burst of glowing stars in the world in front of the camera
    const c = W.camera, d = 5, ndcX = (x / root.clientWidth) * 2 - 1, ndcY = -(y / root.clientHeight) * 2 + 1;
    const p = V3(ndcX, ndcY, 0.5).unproject(c).sub(c.position).normalize().multiplyScalar(d).add(c.position);
    for (const col of ['#ffcf3a', '#5cf2c7', '#ff8ab8', '#8fd0ff']) fx.emit({ pool: 'glow', x: p.x, y: p.y, z: p.z, spread: 0.3, speed: 4, up: 2, life: 1.2, size: 0.12, color: col, shape: 'star', grav: -4, drag: 2.5 }, 8);
  }

  // ---- areas
  function openArea(i) {
    const g = cfg.gates.find((q) => q.area === i); if (!g) return;
    const gp = V3(0, L.terrainH(cfg, 0, g.z), g.z);
    // the camera frames the gate, the shards burst, then it rises and glides through toward the new place
    const glide = (t) => { const k = Math.max(0, Math.min(1, (t - 1.2) / 1.5)); return k * k * (3 - 2 * k); };
    // it opens wide, from above the path, so the wall, the way to it and the new place beyond all read together
    beat({ pri: 6, dur: 3.2, bars: true, slow: false, sting: null, fov: 52, clear: true,
      pos: (t = 0) => V3(gp.x + 3.5, gp.y + 6.2, gp.z + 17).lerp(V3(gp.x + 0.8, gp.y + 2.8, gp.z + 3), glide(t)),
      look: (t = 0) => V3(gp.x, gp.y + 1.2, gp.z - 7).lerp(V3(gp.x, gp.y + 2.9, gp.z - 18), glide(t)),
      start: () => setTimeout(() => {
        if (!alive) return;
        W.openGate(i - 1); Sound.crack(); buzz('big'); shake(0.4, 0.12);
        fx.debris(gp.x, gp.y + 0.5, gp.z, 6, 3.5, 2.6); /* a few big chunks that drop and settle inside a second */ fx.ring(gp.x, gp.y, gp.z, 7, '#bff7ff', 0.8);
        fx.emit({ pool: 'glow', x: gp.x, y: gp.y + 1.5, z: gp.z, spread: 4, speed: 2.4, up: 2.4, life: 1.2, size: 0.22, color: '#bff7ff', shape: 'flake', grav: -1 }, 6);
        fx.emit({ pool: 'soft', x: gp.x, y: gp.y + 0.3, z: gp.z, spread: 4, speed: 1.5, up: 0.3, life: 1.2, size: 0.8, color: '#dceafb', alpha: 0.35, grav: 0.3, drag: 2, grow: 1 }, 6);
        toast(T('area'), T('a_' + cfg.areas[i].id), 'area');
      }, 900) });
  }

  // ---- treats
  let tossCool = 0;
  function shyNear() {
    let best = null, bd = 12;
    for (const a of animals) { if (!a.sp.shy || !a.present || a.hide < 0.4) continue; const d = Math.hypot(a.x - hero.x, a.z - hero.z); if (d < bd) { bd = d; best = a; } }
    return best;
  }
  function toss() {
    if (!play || tossCool > 0 || bookOpen) return;
    const a = shyNear(); if (!a) return;
    if (!L.treatOwned(S, a.sp.shy)) { openBook('shop'); return; }
    tossCool = 1; Sound.whoosh(); ftueDid('treat');
    const from = V3(hero.x, hero.y + 1.4, hero.z), to = V3(a.x, a.y + 0.3, a.z + 0.9);
    for (let i = 0; i < 10; i++) setTimeout(() => { const k = i / 9; fx.emit({ pool: 'glow', x: from.x + (to.x - from.x) * k, y: from.y + (to.y - from.y) * k + Math.sin(k * Math.PI) * 2, z: from.z + (to.z - from.z) * k, spread: 0.1, speed: 0.1, life: 0.5, size: 0.25, color: '#ffcf3a', shape: 'star', grav: 0 }, 1); }, i * 40);
    setTimeout(() => { if (!alive) return; Sound.plop(); fx.emit({ pool: 'soft', x: to.x, y: to.y, z: to.z, spread: 0.5, speed: 1.5, up: 1.5, life: 0.8, size: 0.6, color: '#f4f9ff', alpha: 0.9, grav: -3 }, 10); fx.ring(to.x, a.y + 0.05, to.z, 1.4, '#ffe9a8', 0.5); fx.emit({ pool: 'glow', x: to.x, y: to.y + 0.1, z: to.z, spread: 0.3, speed: 1.6, up: 1.4, life: 0.7, size: 0.12, color: '#ffcf3a', shape: 'star', grav: -4, drag: 2 }, 8);
      setTimeout(() => alive && fx.emit({ pool: 'glow', x: a.x, y: a.y + a.parts.height + 0.3, z: a.z, spread: 0.5, speed: 0.7, up: 1.4, life: 1.3, size: 0.36, color: '#ff8aa8', shape: 'heart', grav: 0.2, drag: 2 }, 4), 700); a.outT = 25; a.nextPose = Math.min(a.nextPose, 2.5); Sound.voice(a.sp); }, 420);
  }

  // ---- night and the rare visitor
  let wasNight = false, sawRare = false, nightSeen = false;

  // ---- per-frame updates
  const bubs = []; for (let i = 0; i < 3; i++) { const b = document.createElement('div'); b.className = 'bub'; b.hidden = true; $('bubs').appendChild(b); bubs.push(b); }
  // ---- life: wind gusts, snow puffs off the pines, a passing flock, distant sounds and idles. Cosmetic only, so it
  // draws from its own random stream and never shifts the seeded gameplay rolls.
  let cs = 9173; const CR = () => (cs = (cs * 16807) % 2147483647) / 2147483647;
  const LF = cfg.alive, span = (r) => r[0] + CR() * (r[1] - r[0]);
  const amb = { next: span(LF.gustEveryS), gT: 0, g: 0, puffT: 3, sndT: span(LF.ambEveryS), flockT: span(LF.flockEveryS), flock: null };
  buildQueue.push(() => { // a small flock far overhead: instanced bodies and wings, two draws
    const n = LF.flockN, m = new THREE.MeshBasicMaterial({ color: '#4a5576', side: THREE.DoubleSide });
    const body = new THREE.SphereGeometry(0.1, 6, 4); body.scale(1, 0.8, 2.2);
    const wing = new THREE.BufferGeometry(); wing.setAttribute('position', new THREE.BufferAttribute(new Float32Array([0, 0, -0.08, 0.85, 0.04, -0.1, 0.3, 0.02, 0.16, 0, 0, 0.14, 0, 0, -0.08, 0.3, 0.02, 0.16]), 3));
    const bm = new THREE.InstancedMesh(body, m, n), wm = new THREE.InstancedMesh(wing, m, n * 2); bm.frustumCulled = false; wm.frustumCulled = false; bm.visible = false; wm.visible = false; W.scene.add(bm, wm);
    amb.flock = { bm, wm, on: false, t: 0, x: 0, z: 0, y: 0, dx: 0, dz: 0, off: Array.from({ length: n }, (_, i) => [(i % 2 ? 1 : -1) * Math.ceil(i / 2) * 1.3, -Math.ceil(i / 2) * 1.1, CR() * 6]) };
  });
  const fe = new THREE.Euler(0, 0, 0, 'YXZ'), fq = new THREE.Quaternion(), fm = new THREE.Matrix4(), fv = new THREE.Vector3(), fs = new THREE.Vector3(1, 1, 1), fsl = new THREE.Vector3(-1, 1, 1), fwd = new THREE.Vector3();
  function updateFlock(dt, t) {
    const F = amb.flock; if (!F) return;
    if (!F.on) {
      amb.flockT -= dt; if (amb.flockT > 0 || W.night > 0.3) return;
      amb.flockT = span(LF.flockEveryS); W.camera.getWorldDirection(fwd); fwd.y = 0; fwd.normalize();
      const dir = CR() < 0.5 ? 1 : -1; F.dx = fwd.z * dir; F.dz = -fwd.x * dir; // across the view
      F.x = hero.x + fwd.x * LF.flockAheadM - F.dx * LF.flockSpeed * LF.flockS / 2; F.z = hero.z + fwd.z * LF.flockAheadM - F.dz * LF.flockSpeed * LF.flockS / 2; F.y = hero.y + LF.flockUpM;
      F.on = true; F.t = 0; F.bm.visible = true; F.wm.visible = true; if (play) Sound.amb('chirp', -dir * 0.6); return;
    }
    F.t += dt; if (F.t > LF.flockS) { F.on = false; F.bm.visible = false; F.wm.visible = false; return; }
    const yaw = Math.atan2(F.dx, F.dz), rx = F.dz, rz = -F.dx, cx = F.x + F.dx * LF.flockSpeed * F.t, cz = F.z + F.dz * LF.flockSpeed * F.t;
    F.off.forEach(([ox, oz, ph], i) => {
      fv.set(cx + rx * ox + F.dx * oz, F.y + Math.sin(t * 1.7 + ph) * 0.35, cz + rz * ox + F.dz * oz);
      fe.set(0, yaw, 0); fq.setFromEuler(fe); fm.compose(fv, fq, fs); F.bm.setMatrixAt(i, fm);
      const flap = Math.sin(t * 11 + ph) * 0.7 * (Math.sin(t * 0.8 + ph) > -0.4 ? 1 : 0.15);
      fe.set(0, yaw, flap); fq.setFromEuler(fe); fm.compose(fv, fq, fs); F.wm.setMatrixAt(i * 2, fm);
      fe.set(0, yaw, -flap); fq.setFromEuler(fe); fm.compose(fv, fq, fsl); F.wm.setMatrixAt(i * 2 + 1, fm);
    });
    F.bm.instanceMatrix.needsUpdate = true; F.wm.instanceMatrix.needsUpdate = true;
  }
  function updateLife(dt, t) {
    // a gust now and then: the pines lean, the falling snow streams sideways, powder skims the ground, the wind swells
    amb.next -= dt; if (amb.next <= 0) { amb.next = span(LF.gustEveryS); amb.gT = LF.gustS; if (play) Sound.gust(LF.gustS); }
    amb.gT = Math.max(0, amb.gT - dt); const want = amb.gT > 0 ? Math.sin(Math.PI * (1 - amb.gT / LF.gustS)) : 0;
    amb.g += (want - amb.g) * Math.min(1, dt * 2); W.uGust.value = amb.g; W.uPush.value += amb.g * LF.pushMps * dt;
    if (amb.g > 0.25 && CR() < amb.g * LF.streaksPerS * dt) { const z = hero.z + (CR() - 0.5) * 14, x = hero.x - 7 + CR() * 6; fx.emit({ pool: 'soft', x, y: L.terrainH(cfg, x, z) + 0.2 + CR() * 0.4, z, spread: 1.4, speed: 0.2, vx: 4 + amb.g * 3, up: 0.05, life: 1.6, size: 0.28, color: '#ffffff', alpha: 0.22, grav: 0, drag: 0.1, grow: 0.8 }, 3); }
    // a clump of snow slips off a pine near the hero (more often in a gust)
    amb.puffT -= dt * (1 + amb.g * 5);
    if (amb.puffT <= 0) { amb.puffT = LF.puffEveryS * (0.5 + CR());
      for (let k = 0; k < 16; k++) { const tp = W.tops[Math.floor(CR() * W.tops.length)], d = Math.hypot(tp[0] - hero.x, tp[2] - hero.z); if (d > 4 && d < 24) { fx.emit({ pool: 'soft', x: tp[0], y: tp[1], z: tp[2], spread: 0.9 * tp[3], speed: 0.3, vx: amb.g * 2, up: -0.3, life: 1.8, size: 0.55, color: '#f6faff', alpha: 0.8, grav: -1.4, drag: 0.8, grow: 0.8 }, 12); break; } } }
    // distant sounds of the place: birds in the meadow, the lake ice creaking, drips in the caves, an owl at night
    amb.sndT -= dt; if (amb.sndT <= 0) { amb.sndT = span(LF.ambEveryS); const ar = L.areaAt(cfg, hero.x, hero.z), night = W.night > 0.5;
      if (play) Sound.amb(night && (ar === 0 || CR() < 0.5) ? 'hoot' : ['chirp', 'creak', 'drip'][ar] || 'chirp', CR() * 1.6 - 0.8); }
    updateFlock(dt, t); pairPlay(dt);
    // the lake ice: a crack runs with a creak now and then while Pip is on or near the lake
    amb.crackT = (amb.crackT == null ? span(LF.crackEveryS) : amb.crackT) - dt;
    if (amb.crackT <= 0) { amb.crackT = span(LF.crackEveryS); const lk = cfg.areas[1].lake, d = Math.hypot(hero.x - lk[0], hero.z - lk[1]); if (d < lk[2] + 10) { const fw = W.camera.getWorldDirection(fwd).setY(0).normalize(), ah = LF.crackAheadM[0] + CR() * (LF.crackAheadM[1] - LF.crackAheadM[0]); // crack where the player is looking, on the ice
        let cx = hero.x + fw.x * ah + (CR() - 0.5) * 2, cz = hero.z + fw.z * ah + (CR() - 0.5) * 2; const cd = Math.hypot(cx - lk[0], cz - lk[1]), cm = lk[2] * 0.8; if (cd > cm) { cx = lk[0] + (cx - lk[0]) * cm / cd; cz = lk[1] + (cz - lk[1]) * cm / cd; }
        W.iceCrack(cx, cz); fx.emit({ pool: 'glow', x: cx, y: L.terrainH(cfg, cx, cz) + 0.15, z: cz, spread: 0.6, speed: 2.2, up: 1.6, life: 0.8, size: 0.14, color: '#d8f4ff', shape: 'flake', grav: -5, drag: 1.5 }, 10); shake(0.08, 0.02); if (play) Sound.amb('creak', Math.max(-0.8, Math.min(0.8, (lk[0] - hero.x) / 15))); } }
  }

  // now and then two idle neighbours face each other and bounce in place: play that never moves them, so pose and
  // photo timing stay as they were
  let pairT = 6;
  function pairPlay(dt) {
    pairT -= dt; if (pairT > 0) return; pairT = span(LF.playEveryS);
    const free = (a) => a.parts.group.visible && !a.pose && !a.cue && !a.idle && a.state === 'idle' && a.hide < 0.3 && a.sp.type !== 'whale' && Math.hypot(a.x - hero.x, a.z - hero.z) < 25;
    for (const a of animals) { if (!free(a)) continue; for (const b of animals) { if (b === a || !free(b) || Math.hypot(a.x - b.x, a.z - b.z) > 4) continue;
      a.idle = { k: 'play', p: 0, mate: b }; b.idle = { k: 'play', p: 0.1, mate: a }; if (play && Math.hypot(a.x - hero.x, a.z - hero.z) < 12) Sound.voice(a.sp, ...earOf(a).map((v, i) => (i ? v * 0.6 : v))); return; } }
  }
  /** The solids an animal walks around: none for a bird on its stump, a shy one in its mound or the whale in its hole. */
  const solidFor = (a) => (a.sp.perch || a.sp.shy || a.sp.type === 'whale' ? null : W.solids);
  /** Animals never stand inside each other: overlapping pairs step apart (the fixed ones stay put), then off any prop. */
  const bodies = [];
  function separateAnimals() {
    bodies.length = 0;
    for (const a of animals) if (a.parts.group.visible) bodies.push({ a, x: a.x, z: a.z, r: a.parts.radius, fixed: !solidFor(a) || !!a.pose });
    L.separate(bodies);
    for (const b of bodies) { if (b.fixed || (b.x === b.a.x && b.z === b.a.z)) continue; const n = L.slide(cfg, 3, b.a.x, b.a.z, b.x - b.a.x, b.z - b.a.z, W.solids, b.r); b.a.x = n[0]; b.a.z = n[1]; }
  }
  function updateAnimals(dt, t, cw) {
    separateAnimals();
    const night = cw.night > 0.5 || (cw.dusk > 0.6 && L.clockAt(cfg, S.clock).k > 0.8);
    const slowWin = cfg.photo.poseWindowS;
    for (const a of animals) {
      const sp = a.sp, dh = Math.hypot(a.x - hero.x, a.z - hero.z);
      // who is out: night animals only at night, the beluga in its ice hole, rares all day once their area is open
      a.present = sp.night ? night : true;
      if (sp.area >= S.open && !a.rare) a.present = a.present && dh < 60; // seen from behind the ice, not reachable
      const vis = a.present && dh < 70; a.parts.group.visible = vis;
      if (!vis) { a.pose = null; continue; }
      // shy animals hide until a treat lands
      // shy animals hide until a treat lands; while hidden they stay alive: now and then they peek (head and ears up,
      // a twitch, a puff of snow), and when Pip comes close they rise for a beat (anticipation) and duck deep with a
      // puff. Peeks stay above the photo line (hide > 0.5), so they tell without changing when a photo is possible.
      if (sp.shy) {
        const sh = cfg.shy; a.outT = Math.max(0, a.outT - dt);
        let want = a.outT > 0 ? 0 : sh.hideK;
        if (!(a.outT > 0)) {
          if (a.peekT == null) { a.peekT = sh.peekEveryS[0] + R() * (sh.peekEveryS[1] - sh.peekEveryS[0]); a.duck = 0; }
          if (dh < sh.spookM) { if (!a.spooked) { a.spooked = true; a.duck = sh.duckS; } } else a.spooked = false;
          if (a.duck > 0) { a.duck -= dt; want = a.duck > sh.duckS - sh.riseS ? sh.peekK : sh.deepK; if (a.duck <= sh.duckS - sh.riseS && !a.puffed) { a.puffed = true; fx.emit({ pool: 'soft', x: a.x, y: a.y + 0.2, z: a.z, spread: 0.5, speed: 1.6, up: 0.9, life: 0.8, size: 0.4, color: '#eef6ff', alpha: 0.85, grav: -1.5, drag: 2.5, grow: 0.8 }, 8); } }
          else if (a.spooked) want = sh.deepK;
          else { a.puffed = false; a.peekT -= dt;
            if (a.peekT < 0) { want = sh.peekK; a.look = Math.sin(clockT * 9) * 0.35; // ears up, a quick look left and right
              if (!a.peekFx) { a.peekFx = true; fx.emit({ pool: 'soft', x: a.x, y: a.y + 0.25, z: a.z, spread: 0.3, speed: 0.8, up: 0.6, life: 0.6, size: 0.3, color: '#eef6ff', alpha: 0.8, grav: -1.2, drag: 2.5, grow: 0.6 }, 4); }
              if (a.peekT < -sh.peekS) { a.peekT = sh.peekEveryS[0] + R() * (sh.peekEveryS[1] - sh.peekEveryS[0]); a.peekFx = false; } } }
        }
        a.hide += (want - a.hide) * Math.min(1, dt * (a.duck > 0 ? sh.duckRate : 3));
      }
      // skittish ones keep their distance
      if (sp.skittish && dh < sp.skittish * 2.6 && !a.pose) { a.flee = 1.2; const dx = a.x - hero.x, dz = a.z - hero.z, d = dh || 1; a.tx = a.home[0] + dx / d * sp.wander; a.tz = a.home[1] + dz / d * sp.wander; a.state = 'walk'; }
      a.flee = Math.max(0, a.flee - dt);
      // wander around home
      a.stT -= dt;
      if (!a.pose && sp.wander > 0 && a.hide < 0.3 && sp.type !== 'whale') {
        if (a.state === 'idle' && a.stT <= 0) { const an = R() * 6.28, r = R() * sp.wander; const nx = a.home[0] + Math.cos(an) * r, nz = a.home[1] + Math.sin(an) * r; if (L.walkable(cfg, 3, nx, nz) || sp.area === 1) { a.tx = nx; a.tz = nz; a.state = 'walk'; } a.stT = 2 + R() * 3; }
        if (a.state === 'walk') {
          const dx = a.tx - a.x, dz = a.tz - a.z, d = Math.hypot(dx, dz), spd = (a.flee > 0 ? 3.2 : 1.1) * (sp.scale || 1);
          if (d < 0.15) { a.state = 'idle'; a.stT = 1.5 + R() * 3; }
          else { const st = Math.min(d, spd * dt), n = L.slide(cfg, 3, a.x, a.z, dx / d * st, dz / d * st, solidFor(a), a.parts.radius); if (Math.hypot(n[0] - a.x, n[1] - a.z) < st * 0.3) a.state = 'idle'; /* blocked by a prop: pick another spot */ a.x = n[0]; a.z = n[1]; a.yaw += angleDiff(Math.atan2(dx, dz), a.yaw) * Math.min(1, dt * 6); }
        }
      } else a.state = 'idle';
      if (solidFor(a)) { const n = L.pushOut(W.solids, a.x, a.z, a.parts.radius); a.x = n[0]; a.z = n[1]; } // never inside a rock, a tree or a prop, even on the lake shore
      // personal space: an animal never walks into the lens (the hero pushes it gently back)
      { const ps = cfg.photo.personalM + a.parts.radius, dx = (a.x - hero.x) || 0.01, dz = a.z - hero.z, d = Math.hypot(dx, dz);
        if (d < ps && sp.type !== 'whale') { const k = Math.min(ps - d, 2.5 * dt), n = L.slide(cfg, 3, a.x, a.z, dx / d * k, dz / d * k, solidFor(a), a.parts.radius), left = k - Math.hypot(n[0] - a.x, n[1] - a.z); a.x = n[0]; a.z = n[1]; // never pushed off the valley floor, out of the hero's reach
          if (left > 0.01) { const h = L.slide(cfg, S.open, hero.x, hero.z, -dx / d * left, -dz / d * left, W.solids, cfg.hero.radius); hero.x = h[0]; hero.z = h[1]; } // backed against the edge: the hero steps back instead
          if (a.state === 'walk' && ((a.tx - hero.x) * dx + (a.tz - hero.z) * dz) < 0) a.state = 'idle'; }
        // a whale in its ice hole cannot move: the hero stops at the edge instead, so the photo still frames it
        else if (d < ps && a.present && a.hide < 0.5) { const k = Math.min(ps - d, 4 * dt), n = L.slide(cfg, S.open, hero.x, hero.z, -dx / d * k, -dz / d * k, W.solids, cfg.hero.radius); hero.x = n[0]; hero.z = n[1]; } }
      a.walk += ((a.state === 'walk' ? 1 : 0) - a.walk) * Math.min(1, dt * 6);
      // look at the hero when near
      const wantLook = dh < 9 && !a.pose ? Math.max(-1, Math.min(1, angleDiff(Math.atan2(hero.x - a.x, hero.z - a.z), a.yaw))) : 0;
      a.look += (wantLook - a.look) * Math.min(1, dt * 4);
      if (dh < 9 && a.state === 'idle' && !a.pose && Math.abs(angleDiff(Math.atan2(hero.x - a.x, hero.z - a.z), a.yaw)) > 1.2 && sp.type !== 'whale') a.yaw += angleDiff(Math.atan2(hero.x - a.x, hero.z - a.z), a.yaw) * Math.min(1, dt * 1.5);
      // poses: a cue, then the pose (the photo window)
      if (dh < 18 && a.hide < 0.3) {
        a.nextPose -= dt;
        a.cue = !a.pose && a.nextPose < cfg.photo.poseCueS && a.nextPose > 0;
        if (!a.pose && a.nextPose <= 0) { a.pose = sp.pose; a.poseT = 0; a.state = 'idle'; if (sp.pose === 'sneeze') a.sneezed = false; }
      } else a.cue = false;
      if (a.pose) {
        a.poseT += dt; const p = a.poseT / slowWin;
        if (a.pose === 'slide') { const n = L.slide(cfg, 3, a.x, a.z, Math.sin(a.yaw) * dt * 3.2, Math.cos(a.yaw) * dt * 3.2, solidFor(a), a.parts.radius); a.x = n[0]; a.z = n[1]; if (R() < 0.5) fx.emit({ pool: 'soft', x: a.x, y: a.y + 0.1, z: a.z, spread: 0.3, speed: 0.8, up: 0.8, life: 0.6, size: 0.35, color: '#f4f9ff', alpha: 0.8, grav: -2 }, 1); }
        if (a.pose === 'sneeze' && p > 0.6 && !a.sneezed) { a.sneezed = true; const hx = a.x + Math.sin(a.yaw) * 1.2, hz = a.z + Math.cos(a.yaw) * 1.2; fx.emit({ pool: 'soft', x: hx, y: a.y + a.parts.headY * (sp.scale || 1), z: hz, spread: 0.3, speed: 2.4, life: 0.9, size: 0.6, color: '#f4f9ff', alpha: 0.9, grav: -0.5, grow: 1 }, 14); Sound.hiss && Sound.ok && Sound.hiss(Sound.ctx.currentTime, 0.2, { f: 3000, g: 0.1 }); }
        if ((a.pose === 'hop' || a.pose === 'jump') && p > 0.92 && !a.landed) { a.landed = true; fx.emit({ pool: 'soft', x: a.x, y: a.y + (a.pose === 'jump' ? 0 : 0.05), z: a.z, spread: 0.6, speed: 1.6, up: 0.8, life: 0.7, size: 0.5, color: a.pose === 'jump' ? '#bfeaff' : '#f4f9ff', alpha: 0.85, grav: -3 }, 10); if (a.pose === 'jump') fx.ring(a.x, a.y - 0.1, a.z, 2.6, '#bfeaff', 0.7); }
        if (p >= 1) { a.pose = null; a.poseEnd = clockT; a.landed = false; const want = !a.rare && (((S.slots[a.id] | 0) & 6) !== 6), pe = want && dh < L.lens(cfg, S).range ? cfg.photo.poseEveryNearS : cfg.photo.poseEveryS; a.nextPose = pe[0] + R() * (pe[1] - pe[0]); } // poses come sooner while someone waits for one
      }
      // voices now and then, blinks
      a.voiceT -= dt; if (a.voiceT <= 0 && dh < 12 && play) { a.voiceT = 6 + R() * 8; Sound.voice(sp, ...earOf(a)); }
      a.blinkT -= dt; if (a.blinkT <= 0) { a.blink = 0.12; a.blinkT = 2.5 + R() * 3; } a.blink = Math.max(0, a.blink - dt);
      // place and animate
      a.y = sp.type === 'whale' ? 0 : L.terrainH(cfg, a.x, a.z) + a.perch;
      a.parts.group.position.set(a.x, a.y, a.z); a.parts.group.rotation.y = a.yaw;
      // small idles between poses (sniff the snow, shake it off, look around) and a curious tilt when Pip stands close
      if (!a.pose && !a.cue && a.state === 'idle' && a.hide < 0.3 && sp.type !== 'whale') {
        if (a.idle) { if (a.idle.mate) a.yaw += angleDiff(Math.atan2(a.idle.mate.x - a.x, a.idle.mate.z - a.z), a.yaw) * Math.min(1, dt * 5); a.idle.p += dt / (a.idle.k === 'flick' ? LF.flickS : a.idle.k === 'play' ? LF.playS : LF.idleS); if (a.idle.k === 'shake' && !a.idle.puff && a.idle.p > 0.3) { a.idle.puff = 1; fx.emit({ pool: 'soft', x: a.x, y: a.y + a.parts.height * 0.6 * (sp.scale || 1), z: a.z, spread: (a.parts.radius || 0.4) * 1.2, speed: 1.2, up: 0.6, life: 0.7, size: 0.3, color: '#f6faff', alpha: 0.8, grav: -3 }, 10); } if (a.idle.p >= 1) a.idle = null; }
        else { a.idleT = (a.idleT == null ? span(LF.idleEveryS) : a.idleT) - dt; if (a.idleT <= 0 && dh < 30) { a.idleT = span(LF.idleEveryS); a.idle = { k: ['sniff', 'shake', 'scan', 'flick', 'flick'][Math.floor(CR() * 5)], p: 0 }; } }
      } else a.idle = null;
      if (a.idle && a.idle.k === 'play' && (a.pose || a.cue)) a.idle = null;
      a.tilt = (a.tilt || 0) + ((dh < 7 && hero.still > 0.6 && !a.pose ? 1 : 0) - (a.tilt || 0)) * Math.min(1, dt * 3);
      animateCritter(a.parts, sp, { t, walk: a.walk, pose: a.pose, p: a.pose ? Math.min(1, a.poseT / slowWin) : 0, blink: a.blink, look: a.look, hide: sp.shy ? a.hide : 0, tilt: a.tilt, idle: a.idle });
      // the rare visitor shimmers
      if (a.rare && dh < 45) { a.glowT -= dt; if (a.glowT <= 0) { a.glowT = 0.12; fx.emit({ pool: 'glow', x: a.x, y: a.y + 0.2, z: a.z, spread: 1.4, speed: 0.2, up: 1.6, life: 1.4, size: 0.16, color: '#ffe48a', shape: 'star', grav: 0.6, drag: 1 }, 1); } }
    }
  }

  function updateHero(dt, t) {
    let mx = 0, mz = 0;
    const stick = input.drag;
    if (stick) { const m = cfg.hero.stickMaxPx * unit(), l = Math.hypot(input.dx, input.dy); if (l > 4) { const k = Math.min(1, l / m); mx = input.dx / l * k; mz = input.dy / l * k; } }
    const K = input.keys; const kx = (K.has('d') || K.has('arrowright') ? 1 : 0) - (K.has('a') || K.has('arrowleft') ? 1 : 0), kz = (K.has('s') || K.has('arrowdown') ? 1 : 0) - (K.has('w') || K.has('arrowup') ? 1 : 0);
    if (kx || kz) { const l = Math.hypot(kx, kz); mx = kx / l; mz = kz / l; input.target = null; }
    if (mx || mz) { const c = Math.cos(view.yaw), sn = Math.sin(view.yaw), rx = mx * c + mz * sn; mz = -mx * sn + mz * c; mx = rx; } // screen-relative under the player's look yaw
    if (stick) input.target = null;
    if (!mx && !mz && input.target) { const dx = input.target[0] - hero.x, dz = input.target[1] - hero.z, d = Math.hypot(dx, dz); if (d < 0.35) input.target = null; else { const k = Math.min(1, d / 1.2); mx = dx / d * k; mz = dz / d * k; } }
    const sp = cfg.hero.speed, tvx = mx * sp, tvz = mz * sp, acc = 1 - Math.exp(-dt * 10);
    hero.vx += (tvx - hero.vx) * acc; hero.vz += (tvz - hero.vz) * acc;
    const [nx, nz] = L.slide(cfg, S.open, hero.x, hero.z, hero.vx * dt, hero.vz * dt, W.solids, cfg.hero.radius); // walls of the valley and every solid prop
    const moved = Math.hypot(nx - hero.x, nz - hero.z); hero.speed = moved / Math.max(dt, 1e-4);
    if (moved < hero.speed * 0) input.target = null;
    hero.x = nx; hero.z = nz; hero.y = L.terrainH(cfg, hero.x, hero.z);
    if (hero.speed > 0.4) { hero.yaw += angleDiff(Math.atan2(hero.vx, hero.vz), hero.yaw) * Math.min(1, dt * 10); hero.still = 0; }
    else { hero.still += dt; if (aimA && vf > 0.3) hero.yaw += angleDiff(Math.atan2(aimA.x - hero.x, aimA.z - hero.z), hero.yaw) * Math.min(1, dt * 6); }
    hero.walked += moved;
    if (input.target && moved < 1e-4 && hero.still > 0.4) input.target = null;
    // footprints, snow kicks and steps
    hero.stepD += moved;
    if (hero.stepD > 0.55) { hero.stepD = 0; hero.side = -hero.side; fx.footprint(hero.x, hero.z, hero.yaw, hero.side); fx.emit({ pool: 'soft', x: hero.x, y: hero.y + 0.08, z: hero.z, spread: 0.2, speed: 0.6, up: 0.5, life: 0.5, size: 0.28, color: '#f4f9ff', alpha: 0.7, grav: -2 }, 2); Sound.step(); }
    // brushing past an edge pine shakes a clump of snow off its lower boughs
    hero.shakeT = (hero.shakeT || 0) - dt;
    if (hero.shakeT <= 0 && hero.stepD > 0.3) for (const t of W.trunks) { const dx = t[0] - hero.x, dz = t[1] - hero.z; if (dx * dx + dz * dz < 6.5) { hero.shakeT = 2.5; const y = L.terrainH(cfg, t[0], t[1]); fx.emit({ pool: 'soft', x: t[0], y: y + 2.6, z: t[1], spread: 0.9, speed: 0.4, up: 0, life: 1.2, size: 0.45, color: '#f4f9ff', alpha: 0.85, grav: -5, drag: 0.6 }, 9); fx.emit({ pool: 'glow', x: t[0], y: y + 2.4, z: t[1], spread: 1.2, speed: 0.3, life: 1.6, size: 0.12, color: '#ffffff', shape: 'flake', grav: -0.8, drag: 1 }, 6); Sound.hiss && Sound.ok && Sound.hiss(Sound.ctx.currentTime, 0.35, { f: 2200, g: 0.05 }); break; } }
    hero.breathT -= dt; if (hero.breathT <= 0) { hero.breathT = 2.4; fx.emit({ pool: 'soft', x: hero.x + Math.sin(hero.yaw) * 0.35, y: hero.y + 1.45, z: hero.z + Math.cos(hero.yaw) * 0.35, spread: 0.05, speed: 0.15, vx: Math.sin(hero.yaw) * 0.4, vz: Math.cos(hero.yaw) * 0.4, life: 1.1, size: 0.3, color: '#ffffff', alpha: 0.45, grav: 0.15, drag: 1, grow: 1.6 }, 1); }
    H.group.position.set(hero.x, hero.y, hero.z); H.group.rotation.y = hero.yaw; { const cp = W.camera.position; H.group.visible = vf < cfg.camera.heroOffVf && Math.hypot(cp.x - hero.x, cp.y - hero.y - 1, cp.z - hero.z) > cfg.camera.heroHideM; } // the lens never passes through Pip while the viewfinder eases in or out
    // Pip glances at the nearest animal, and fidgets when left standing (rub the mitts, stamp, check the camera)
    { let best = 10, ang = 0; for (const a of animals) { if (!a.parts.group.visible) continue; const d = Math.hypot(a.x - hero.x, a.z - hero.z); if (d < best) { best = d; ang = angleDiff(Math.atan2(a.x - hero.x, a.z - hero.z), hero.yaw); } }
      const want = best < 10 && Math.abs(ang) < 1.6 ? Math.max(-0.8, Math.min(0.8, ang)) : 0; hero.look = (hero.look || 0) + (want - (hero.look || 0)) * Math.min(1, dt * 4);
      if (hero.still > LF.heroIdleAfterS && !bot) { if (hero.idle) { hero.idle.p += dt / LF.idleS; if (hero.idle.p >= 1) { hero.idle = null; hero.idleT = span(LF.heroIdleEveryS); } } else { hero.idleT = (hero.idleT || 0) - dt; if (hero.idleT <= 0) hero.idle = { k: ['warm', 'stamp', 'peek'][Math.floor(CR() * 3)], p: 0 }; } }
      else { hero.idle = null; hero.idleT = 0; } }
    if (animatePip) { H.wave = heroPose && heroPose.wave || 0; animatePip(H, t, dt, heroPose && heroPose.walk != null ? heroPose.walk : Math.min(1, hero.speed / cfg.hero.speed), heroPose ? heroPose.vf : vf, hero.look, heroPose ? heroPose.idle : hero.idle); }
    // walking into a newly opened area
    const ar = L.areaAt(cfg, hero.x, hero.z);
    if (ar >= S.entered) { S.entered = ar + 1; ftueDid('gate'); toast(T('a_' + cfg.areas[ar].id)); Sound.sting('area'); soon(); }
  }

  // ---- the guide and the tutorial spotlight
  const edge = $('edge');
  function ftueTarget() {
    if (!ftueOn()) return null;
    const fox = animals.find((a) => a.id === 'fox'), hare = animals.find((a) => a.id === 'hare');
    if (ftue === 'snap') return fox ? { x: fox.x, z: fox.z, y: fox.y, a: fox } : null;
    if (ftue === 'walk') { const a = nextFriend(); return a ? { x: a.x, z: a.z, y: a.y, a } : null; }
    if (ftue === 'treat') return hare ? { x: hare.x, z: hare.z, y: hare.y, a: hare } : null;
    if (ftue === 'pose') { const a = animals.find((q) => q.cue || q.pose) || nearest(18); return a ? { x: a.x, z: a.z, y: a.y, a } : null; }
    if (ftue === 'gate') { if (S.open < 2) return null; const g = cfg.gates[S.entered - 1]; return g ? { x: 0, z: g.z - cfg.camera.gateInM, y: 0, gate: true } : null; }
    return null;
  }
  /** The nearest friend in the open areas with no photo yet (no shy or night ones): where the walk lesson leads. */
  function nextFriend() {
    let best = null, bd = 1e9;
    for (const a of animals) {
      if (a.rare || a.sp.shy || a.sp.night || !a.present || a.sp.area >= S.open || S.slots[a.id]) continue;
      const d = Math.hypot(a.x - hero.x, a.z - hero.z); if (d < bd) { bd = d; best = a; }
    }
    return best;
  }
  function guide() {
    const ft = ftueTarget();
    const rare = animals.find((a) => a.rare);
    const rareGoal = rare && S.rareDay !== S.day && rare.present && L.walkable(cfg, S.open, rare.x, rare.z) ? { x: rare.x, z: rare.z, y: rare.y, rare: true } : null;
    const gateGoal = S.entered < S.open ? { x: 0, z: cfg.gates[S.entered - 1].z - cfg.camera.gateInM, y: 0, gate: true } : null;
    const list = animals.filter((a) => !a.rare).map((a) => ({ id: a.id, x: a.x, z: a.z, y: a.y, night: !!a.sp.night, avail: a.present && a.sp.area < S.open && (!a.sp.shy || L.treatOwned(S, a.sp.shy)) }));
    const noStar = L.clockAt(cfg, S.clock).night && !S.owned.includes('flash') && cfg.photo.nightCapNoFlash < 3;
    const goal = L.guideTarget(S, { hero: [hero.x, hero.z], ftue: ft, rare: rareGoal, gate: gateGoal, animals: list, noStar });
    if (!goal || ft) return goal;
    const via = L.routeVia(cfg, [hero.x, hero.z], goal); // through the gate when the goal is in another area
    return via === goal ? goal : { ...via, y: 0, gate: true, rare: goal.rare };
  }
  function updateGuide(t, goal) {
    const near = goal && Math.hypot(goal.x - hero.x, goal.z - hero.z) < (goal.gate ? 3 : L.lens(cfg, S).range * 0.8);
    const show = !!goal && !near && vf < 0.5 && !beats.cur && !bookOpen;
    fx.setTrail(hero.x, hero.z, goal ? goal.x : hero.x, goal ? goal.z : hero.z, t, show, goal && goal.rare);
    // off-screen goal: an arrow on the hero's side of the screen pointing toward it
    if (show) {
      const gy = (goal.y || L.terrainH(cfg, goal.x, goal.z)) + 1;
      const hs = W.toScreen(hero.x, hero.y + 1, hero.z), gs = W.toScreen(goal.x, gy, goal.z);
      const e = L.edgeArrow(hs, gs, 0.1);
      if (e) { const [px, py] = toPx(e.x, Math.max(0.2, Math.min(0.72, e.y))); edge.hidden = false; edge.style.left = px + 'px'; edge.style.top = py + 'px'; edge.style.setProperty('--a', e.a + 'rad'); edge.classList.toggle('gold', !!goal.rare); }
      else edge.hidden = true;
    } else edge.hidden = true;
  }
  const spot = $('spot'), coach = $('coach'), hand = $('hand');
  let coachKey = '';
  function updateSpot(dt) {
    const on = ftueOn() && !bookOpen && !beats.cur && $('card').hidden;
    ftueT += dt;
    let tgt = null, hint = '', icon = '', handOn = false, handDrag = false, atStick = false;
    const rr = rootRect(), u = unit();
    const elC = (id) => { const b = $(id).getBoundingClientRect(); return [b.left - rr.left + b.width / 2, b.top - rr.top + b.height / 2, b.width * 0.62]; };
    const world = (x, y, z, r) => { const s = W.toScreen(x, y, z); return s[2] && s[0] > 0.06 && s[0] < 0.94 && s[1] > 0.1 && s[1] < 0.9 ? [s[0] * rr.width, s[1] * rr.height, r * u] : null; };
    if (on) {
      if (ftue === 'walk') { const f = ftueTarget(); tgt = world(hero.x, hero.y + 1, hero.z, 150);
        // the cutout holds both the hero and the first animal, so the opening shows who to walk to
        const fs = f && world(f.x, f.y + 0.6, f.z, 0); if (tgt && fs) { const d = Math.hypot(fs[0] - tgt[0], fs[1] - tgt[1]); tgt = [(tgt[0] + fs[0]) / 2, (tgt[1] + fs[1]) / 2, d / 2 + 110 * u]; } hint = T('move'); icon = ICON.hand; handOn = true; handDrag = true; atStick = true; if (hero.walked > cfg.hero.ftueWalkM && (!f || Math.hypot(f.x - hero.x, f.z - hero.z) < L.lens(cfg, S).range * 0.8)) ftueDid('walk'); } // done on reaching the next friend
      else if (ftue === 'snap') { if (vf > 0.4) { tgt = elC('shutter'); hint = T('snap'); icon = ICON.cam.replace('<svg', '<svg fill="#fff"'); handOn = true; } else if (hero.speed >= 0.6 && nearest(L.lens(cfg, S).range)) { tgt = world(hero.x, hero.y + 1, hero.z, 150); hint = T('still'); icon = ICON.cam.replace('<svg', '<svg fill="#fff"'); } // in range but still walking: aiming needs a stop
      else if (!nearest(L.lens(cfg, S).range)) { tgt = world(hero.x, hero.y + 1, hero.z, 150); hint = T('move'); icon = ICON.hand; handOn = true; handDrag = true; atStick = true; } } // a friend in range: the lens is coming up, no walk hint
      else if (ftue === 'book') { if (S.photos >= 1 && $('card').hidden) { bookWaitT += dt; tgt = elC('bookB'); hint = T('book'); icon = ICON.book; handOn = true; } }
      else if (ftue === 'treat') { const sh = shyNear(); if (sh && sh.id === 'hare') { tgt = elC('treat'); hint = T('treat'); handOn = true; icon = ''; } else { const f = ftueTarget(); if (f && Math.hypot(f.x - hero.x, f.z - hero.z) < 25) { tgt = world(f.x, f.y + 0.5, f.z, 120); hint = T('walk'); icon = ICON.hand; } } }
      else if (ftue === 'pose') { const f = ftueTarget(); if (f && f.a && Math.hypot(f.x - hero.x, f.z - hero.z) < L.lens(cfg, S).range && (f.a.cue || f.a.pose)) { tgt = world(f.x, f.y + f.a.parts.centerY, f.z, 140); hint = T('pose'); icon = ICON.pose; } }
      else if (ftue === 'gate') { const f = ftueTarget(); if (f) { tgt = world(f.x, L.terrainH(cfg, f.x, f.z) + 1.5, f.z, 160); hint = T('gate'); icon = ICON.map; } }
    }
    spot.classList.toggle('on', !!tgt);
    // while the viewfinder is up the subject stays bright: the snap step dims the rest only lightly
    spot.classList.toggle('lite', ftue === 'snap' && vf > 0.4);
    $('skip').hidden = !on;
    if (tgt) {
      spot.style.setProperty('--x', tgt[0] + 'px'); spot.style.setProperty('--y', tgt[1] + 'px'); spot.style.setProperty('--r', Math.max(60 * u, tgt[2]) + 'px');
      const key = hint + icon; if (key !== coachKey) { coachKey = key; coach.innerHTML = icon + `<b class="out">${hint}</b>`; }
      coach.hidden = false;
      const cy = tgt[1] - tgt[2] - 110 * u; const y = cy < 230 * u || ftue === 'walk' ? tgt[1] + tgt[2] + 30 * u : cy;
      const half = coach.offsetWidth / 2 + 24 * u; coach.style.left = Math.max(half, Math.min(rr.width - half, tgt[0])) + 'px'; coach.style.top = Math.min(rr.height - 360 * u, y) + 'px';
      // the snap hint sits beside the shutter, below the viewfinder brackets, never over the frame
      if (ftue === 'snap' && vf > 0.4) { const rtl = root.dir === 'rtl', side = tgt[2] / 0.62 / 2 + 16 * u + coach.offsetWidth / 2; coach.style.left = (tgt[0] + (rtl ? side : -side)) + 'px'; coach.style.top = (tgt[1] - coach.offsetHeight / 2) + 'px'; }
      hand.hidden = !handOn; hand.classList.toggle('drag', handDrag); if (handOn) { hand.style.left = (handDrag ? tgt[0] : tgt[0]) + 'px'; hand.style.top = (handDrag ? tgt[1] + 60 * u : tgt[1]) + 'px'; }
      // walking is taught on the stick itself: the hand drags it in its corner and the hint sits just above it
      if (atStick && !$('stick').hidden) { const st = elC('stick'); hand.style.left = st[0] + 'px'; hand.style.top = st[1] + 'px'; coach.style.left = Math.max(coach.offsetWidth / 2 + 24 * u, Math.min(rr.width - coach.offsetWidth / 2 - 24 * u, st[0])) + 'px'; coach.style.top = (st[1] - 120 * u - coach.offsetHeight) + 'px'; }
    } else if (lookHint(dt)) {
      // one-time swipe-to-look hint after the tutorial: a hand sweeps across the right half, no dimming
      const key = 'look'; if (key !== coachKey) { coachKey = key; coach.innerHTML = ICON.hand + `<b class="out">${T('look')}</b>`; }
      coach.hidden = false; const x = rr.width * 0.72, y = rr.height * 0.4, half = coach.offsetWidth / 2 + 24 * u;
      coach.style.left = Math.max(half, Math.min(rr.width - half, x)) + 'px'; coach.style.top = (y - 150 * u) + 'px';
      hand.hidden = false; hand.classList.remove('drag'); hand.classList.add('swipe'); hand.style.left = x + 'px'; hand.style.top = y + 'px';
    } else { coach.hidden = true; hand.hidden = true; hand.classList.remove('swipe'); coachKey = ''; }
    // the tapping hand sits on the button's caption; the coach bubble beside it says the same word
    const tap = on && !hand.hidden && !hand.classList.contains('drag');
    $('shutter').classList.toggle('coached', tap && ftue === 'snap'); $('bookB').classList.toggle('coached', tap && ftue === 'book');
  }
  let lookHintT = 0;
  /** True while the one-time swipe hint shows: after the tutorial, in free walking, until the first look swipe. */
  function lookHint(dt) {
    if (!play || bot || !ftueIdle() || (S.hints & 4) || vf > 0.05 || bookOpen || beats.cur || !$('card').hidden) { lookHintT = Math.min(lookHintT, cfg.camera.look.hintAfterS); return false; }
    lookHintT += dt; const lk = cfg.camera.look;
    if (lookHintT > lk.hintAfterS + lk.hintMaxS) { S.hints |= 4; dirty = true; return false; } // shown long enough: never again
    return lookHintT > lk.hintAfterS;
  }

  // ---- viewfinder HUD, pose cues, treat button
  const focus = $('focus'), dots = focus.querySelectorAll('s');
  function updateHud(dt) {
    hud(dt);
    // the goal line: what the photos are for right now, the next place and how far it is (after the first photo,
    // whenever no tutorial hint, toast or card holds the top of the screen)
    { const gl = $('goal'), nx = cfg.areas[S.open], st = L.stamps(S);
      const show = !!nx && S.photos >= 1 && $('skip').hidden && $('coach').hidden && $('toast').hidden && $('card').hidden && !bookOpen && !beats.cur;
      if (show) { const k = lang + nx.id + ':' + st; if (gl.dataset.k !== k) { const grew = gl.dataset.k && gl.dataset.k.startsWith(lang + nx.id + ':'); gl.dataset.k = k;
        gl.querySelector('b').textContent = T('goalOpen', { a: T('a_' + nx.id) }); gl.querySelector('em').textContent = `${Math.min(st, nx.unlock)}/${nx.unlock}`;
        gl.querySelector('s').style.width = (100 * Math.min(1, st / nx.unlock)) + '%';
        if (grew) { gl.classList.remove('bump'); void gl.offsetWidth; gl.classList.add('bump'); } } }
      gl.hidden = !show; }
    $('stick').hidden = !(play && !bot && loaded && !bookOpen); // the walk stick waits in its corner whenever the valley is in play
    $('vf').classList.toggle('on', vf > 0.5 && $('card').hidden && !beats.cur);
    if (aimA && vf >= cfg.camera.heroOffVf && !beats.cur) { // no focus pill during a cinematic beat, and only once Pip has stepped out of view (never over the hero)
      // the focus pill sits under the animal's feet, never on it
      const s = W.toScreen(aimA.x, aimA.y, aimA.z), [px, py0] = toPx(s[0], s[1]), py = Math.min(py0 + 24 * unit(), rootRect().height - 300 * unit());
      const sh = shotOf(aimA);
      focus.classList.add('on'); focus.classList.toggle('ok', sh.framed); focus.style.left = px + 'px'; focus.style.top = py + 'px';
      dots.forEach((d, i) => d.classList.toggle('on', i < sh.stars));
      $('shutter').classList.toggle('ready', true);
    } else { focus.classList.remove('on'); $('shutter').classList.remove('ready'); }
    // pose cue bubbles over the three nearest cued or posing animals
    const rr = rootRect(), u = unit(), cued = animals.filter((a) => (a.cue || a.pose) && a.parts.group.visible && Math.hypot(a.x - hero.x, a.z - hero.z) < 16).sort((a, b) => Math.hypot(a.x - hero.x, a.z - hero.z) - Math.hypot(b.x - hero.x, b.z - hero.z));
    bubs.forEach((b, i) => {
      const a = cued[i]; if (!a || bookOpen) { b.hidden = true; return; }
      const s = W.toScreen(a.x, a.y + a.parts.height + 0.5, a.z); if (!s[2]) { b.hidden = true; return; }
      const key = a.id + (a.pose ? 'p' : 'c'); if (b.dataset.k !== key) { b.dataset.k = key; b.innerHTML = a.pose ? ICON.pose : ICON.pose; b.classList.toggle('gold', !!a.pose); }
      b.hidden = false; b.style.left = (s[0] * rr.width) + 'px'; b.style.top = Math.max(200 * u, Math.min(rr.height - 300 * u, s[1] * rr.height)) + 'px';
    });
    // treat button: shows when a shy animal is near
    const sh = shyNear(), tb = $('treat');
    if (sh) {
      if (tb.dataset.k !== sh.sp.shy + L.treatOwned(S, sh.sp.shy)) { tb.dataset.k = sh.sp.shy + L.treatOwned(S, sh.sp.shy); drawIcon(tb.querySelector('canvas'), sh.sp.shy); tb.classList.toggle('need', !L.treatOwned(S, sh.sp.shy)); const it = L.item(cfg, sh.sp.shy); tb.querySelector('.lock').innerHTML = it ? `${it.price}` : ''; }
      tb.hidden = false; tb.classList.toggle('glow', L.treatOwned(S, sh.sp.shy));
    } else { tb.hidden = true; tb.dataset.k = ''; }
    nightLeftT -= 0.1; if (nightLeftT <= 0) { nightLeftT = 1; nightLeft = onlyNightLeft(); }
    { const tt = $('toast'), co = $('coach'); if (!tt.hidden) placeToast(tt, co); }
    const nb = $('nightB'), wantNight = !sh && play && ftueIdle() && !beats.cur && W.night < 0.3 && skipTo === null && nightLeft;
    if (wantNight && nb.hidden && !(S.hints & 1)) { S.hints |= 1; dirty = true; toast(T('nightB')); } // once ever; then the moon button's glow carries it
    nb.hidden = !wantNight;
    // the day clock arc on the stamps pill
    const cl = L.clockAt(cfg, S.clock), day = cfg.clock.dayS, k = ((S.clock % day) + day) % day / day;
    $('clockArc').setAttribute('stroke-dashoffset', String(157 * (1 - k))); $('clockArc').setAttribute('stroke', cl.night ? '#cfd8ff' : cl.name === 'dusk' ? '#ffb070' : '#ffcf3a');
  }


  // ---- the loop
  let last = performance.now(), raf = 0, t = 0, fpsT = 0, fpsN = 0, fpsV = 60, first = true, mailT = 1.5;
  const ro = new ResizeObserver(() => { rootR = null; const r = rootRect(); W.resize(Math.max(1, Math.round(r.width)), Math.max(1, Math.round(r.height))); layoutU(); drawFrost(); });
  ro.observe(root);
  { const r = rootRect(); W.resize(Math.max(1, Math.round(r.width)), Math.max(1, Math.round(r.height))); }
  W.snapCamera(hero);
  const ftRing = new Float32Array(240), jsRing = new Float32Array(240), tierLog = []; let ftN = 0, realT = 0;
  function frame(now, manual = false, draw = true) {
    if (!alive) return;
    if (!manual) raf = requestAnimationFrame(frame);
    // frame times (ms) for the quality self-check, kept in a small ring
    if (!manual && t > 0) { ftRing[ftN % ftRing.length] = now - last; ftN++; }
    // the quality check counts real seconds (a pause over 0.25 s is not a slow frame); the game itself steps at most 50 ms
    const realDt = Math.max(0, Math.min(0.25, (now - last) / 1000)); realT += realDt;
    const rdt = Math.max(0, Math.min(0.05, (now - last) / 1000)); last = now;
    const b = stepBeats(rdt);
    const dt = rdt * timeScale; t += dt; clockT += dt;
    if (play || mode === 'edit') S.clock += dt;
    if (skipTo !== null) { S.clock = Math.min(skipTo, S.clock + rdt * cfg.clock.skipRate); if (S.clock >= skipTo) skipTo = null; }
    if (play) playT += rdt;
    // day clock and light
    const cl = L.clockAt(cfg, S.clock); W.setTod(cl.w); W.uTime.value = t; mats.night.value = W.night; mats.lamp.value.copy(W.lamp.value); H.mats.lamp.color.setRGB(0.55 + W.night * 2.4, 0.42 + W.night * 1.5, 0.25 + W.night * 0.6);
    if (cl.night && !wasNight && play && !nightSeen) { nightSeen = true; beat({ pri: 1, dur: 2, bars: true, sting: 'night', fov: 50, pos: () => V3(hero.x, hero.y + 2.5, hero.z + 6), look: () => V3(hero.x, hero.y + 6, hero.z - 26) }); toast(T('night')); }
    wasNight = cl.night;
    // simulation
    updateHero(dt, t);
    updateAnimals(dt, t, cl.w);
    updateBlobs();
    // viewfinder
    const a = nearest(L.lens(cfg, S).range);
    const wantVf = a && ftue !== 'walk' && hero.speed < 0.6 && hero.still > 0.15 && !bookOpen && !look.drag ? 1 : 0; // a look swipe lowers the lens; it comes back up when the swipe ends
    vf += (wantVf - vf) * Math.min(1, rdt / cfg.camera.vfEase * 2.2); if (vf < 0.01) vf = 0; Sound.lensDuck(vf, (cfg.audio || {}).lensMusic);
    if (a) { aimA = a; aim = V3(a.x, a.y + a.parts.centerY, a.z); vfFov = fovFor(a, Math.hypot(a.x - hero.x, a.z - hero.z)); } else if (vf === 0) { aimA = null; aim = null; }
    // treat moments: a shy animal close by pulls the camera in so both read at a glance
    const shy = vf < 0.05 && !bookOpen ? shyNear() : null;
    focusK += ((shy ? 1 : 0) - focusK) * Math.min(1, rdt * 2.5); if (shy) focusAt = shy;
    W.fogK = 1 - (b && b.clear ? cfg.beats.clearFog * b.k : 0); // the unlock beat looks across the valley: thin the haze
    { // swipe-to-look: ease toward the target; the view stays where the player leaves it
      const lk = cfg.camera.look;
      const k = 1 - Math.exp(-rdt * lk.ease); view.yaw += (view.tYaw - view.yaw) * k; view.el += (view.tEl - view.el) * k; W.setLook(view.yaw, view.el);
    }
    W.updateCamera(rdt, hero, vf, aim, vfFov, b, focusAt && focusK > 0.001 ? { x: focusAt.x, y: focusAt.y, z: focusAt.z, k: focusK * (1 - vf) } : null);
    // the rare visitor's first sighting
    const rare = animals.find((q) => q.rare);
    // never in the opening seconds or the tutorial: the player first gets the hero and the valley, then the rare, facing them
    if (rare && !sawRare && play && loaded && !ftueOn() && realT > cfg.feel.rareBeatAfterS && rare.parts.group.visible && Math.hypot(rare.x - hero.x, rare.z - hero.z) < 20 && S.rareDay !== S.day) { sawRare = true; rare.yaw = Math.atan2(hero.x - rare.x, hero.z - rare.z); rare.state = 'idle'; rare.stT = Math.max(rare.stT || 0, 2); beat(beatAt(rare, { pri: 4, dur: 1.6, sting: 'rare' })); Sound.shimmer(); }
    updateHoot(rdt, t); if ((frameN = (frameN || 0) + 1) % 12 === 0) pinNext();
    // chimney smoke and world details
    if (Math.hypot(W.chimney.x - hero.x, W.chimney.z - hero.z) < 45 && R() < 0.12) fx.emit({ pool: 'soft', x: W.chimney.x, y: W.chimney.y, z: W.chimney.z, spread: 0.2, speed: 0.2, up: 0.9, life: 3, size: 0.8, color: '#e6ecf4', alpha: 0.55, grav: 0.1, drag: 0.6, grow: 2 }, 1);
    updateLife(dt, t);
    fx.update(dt);
    // deferred builds, one per frame
    if (buildQueue.length && booted) buildQueue.shift()();
    if (pipAt > 0 && --pipAt === 0) startPip();
    // HUD
    const goal = play || bot ? guide() : null; updateGuide(t, goal);
    if (play) { updateHud(rdt); updateSpot(rdt); } else hud(rdt); // edit mode: the counters still read right
    if (toastT > 0) { toastT -= rdt; if (toastT <= 0) nextToast(); }
    if (tickT > 0) { tickT -= rdt; if (tickT <= 0) $('tick').hidden = true; }
    if (cardBusy > 0) cardBusy -= rdt; if (snapCool > 0) snapCool -= rdt; if (tossCool > 0) tossCool -= rdt;
    if (bookAutoClose > 0) { bookAutoClose -= rdt; if (bookAutoClose <= 0 && bookOpen) closeBook(); }
    if (mailPending && loaded && play && !bookOpen) { mailT -= rdt; if (mailT <= 0) { mailPending = false; S.mailDay = S.day; S.flakes += cfg.economy.mail; toast(T('morning'), `${T('mail')} +${cfg.economy.mail} · ${name(rareId)}`); Sound.sting('friend'); soon(); } }
    if (play && loaded) { saveT += rdt; if (saveT >= cfg.save.everyS && dirty) saveNow(); }
    Sound.update(W.night, L.areaAt(cfg, hero.x, hero.z));
    // a new calendar day while playing
    if (play && loaded && (Math.floor(t) % 30 === 0) && L.dateKey(Date.now()) !== S.day) { if (L.rollDay(cfg, S, L.dateKey(Date.now())).mail) mailPending = true; rareId = L.dailyRare(cfg, S.day); placeRare(); sawRare = false; soon(); }
    // adaptive quality
    fpsT += realDt; fpsN++;
    if (fpsT >= 0.5) { fpsV = fpsN / fpsT; fpsT = 0; fpsN = 0; }
    if (!qs.has('tier') && realT > 5 && L.qualityStep(cfg, quality, fpsV, realDt)) { W.setTier(quality.tier); tierLog.push([Math.round(realT * 10) / 10, quality.tier, Math.round(fpsV)]); }
    if (draw) W.render();
    if (!manual) jsRing[(ftN + jsRing.length - 1) % jsRing.length] = performance.now() - now;
    if (first) { first = false; pipMod = import('./pip.js'); pipAt = cfg.hero.pipAfterFrames; setTimeout(() => { if (alive) { W.endBoot(); booted = true; } }, cfg.quality.bootS * 1000); root.classList.add('live'); if (play) setTimeout(() => { if (alive) hideLogo(); }, logoT * 1000); if (window.__load) window.__load.done(); }
  }
  // compile every shader against the target it draws into, in parallel where the driver can (capped)
  const start = () => { if (alive && !raf) { last = performance.now(); raf = requestAnimationFrame(frame); } };
  try { const p = W.warm(); if (p && p.then) { p.then(start, start); setTimeout(start, 1500); } else start(); } catch (e) { start(); }

  const api = {
    destroy() {
      // listeners go first, so nothing of this run can fire into the emptied page even if a later step throws
      document.removeEventListener('visibilitychange', onHide); removeEventListener('keydown', onKey); removeEventListener('keyup', onKey); removeEventListener('blur', onBlur);
      saveNow(); alive = false; cancelAnimationFrame(raf); ro.disconnect();
      root.removeEventListener('pointerdown', onDown); root.removeEventListener('pointermove', onMove); root.removeEventListener('pointerup', onUp); root.removeEventListener('pointercancel', onUp); root.removeEventListener('lostpointercapture', onUp);
      fx.dispose(); W.dispose(); root.innerHTML = ''; if (window.__ss === api) window.__ss = null;
    },
  };
  window.__ss = api;
  return api;
}

window.run = run;

// Outside Astrocade (?local): stand in for the host, read the config file and start.
if (typeof location !== 'undefined' && new URLSearchParams(location.search).has('local') && !window.lib) {
  const none = async () => ({});
  const store = { state: window.__seedSave || null }; window.__store = store;
  window.lib = { showGameParameters() {}, log() {}, getUserGameState: async () => ({ state: store.state }), saveUserGameState: async (s) => { store.state = JSON.parse(JSON.stringify(s)); }, addPlayerScoreToLeaderboard: none, getTopNEntriesFromLeaderboard: none,
    shouldUseTouchControls: () => matchMedia('(pointer: coarse)').matches, share: async (o) => { (window.__shares = window.__shares || []).push(o); }, haptics: { play() {}, start() {}, stop() {} }, getAsset: () => undefined };
  fetch('./game_config.json').then((r) => r.json()).then((c) => { window.gameConfig = c; run(new URLSearchParams(location.search).get('mode') || 'play'); });
}
