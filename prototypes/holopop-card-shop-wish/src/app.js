// App shell: canvas, main loop, input routing, title screen, save/load, leaderboard, edit mode.
import { CARDS } from './cards/catalog.js';
import * as L from './gameplay/shopLogic.js';
import { loadImages, img, unlockAudio, play, setVolumes, stopAllAudio, hapticStop, suspendAudio } from './engine/assets.js';
import { W, H, text, button, resetButtons, hitTest, setPressed, updateFx, drawFx, drawImageFit, rr, burst, RAINBOW, addHit } from './engine/draw.js';
import { G, cfg, closeOverlay } from './ui/context.js';
import { drawHud, drawNav, drawShop, drawPacks, drawAlbum, drawBox, updateCustomers, bgGradient } from './ui/screens.js';
import { drawOverlay, updateOverlay, overlayDown, overlayMove, overlayUp, openPackOverlay, openReward } from './ui/overlays.js';
import { drawCard } from './cards/cardRenderer.js';
import { setLanguage, t } from './i18n/locale.js';
import { LANGUAGES } from './i18n/locale.js';

let canvas = null;
let ctx = null;
let raf = 0;
let lastTs = 0;
let saveTimer = 0;
let heartbeat = 0;
let lastScoreSent = 0;
let lastScoreAt = 0;
let edit = { drag: null };
let listeners = [];

function lib() {
  return window.lib;
}

export async function start(mode) {
  stop();
  G.mode = mode;
  G.overlay = null;
  G.overlayQueue = [];
  G.customer = null;
  G.pick = null;
  G.screen = mode === 'edit' ? 'shop' : 'title';
  G.loading = 0;
  setupCanvas();
  registerSettings(mode);
  setVolumes({ music: cfg().music, sfx: cfg().sfx });
  raf = requestAnimationFrame(frame);
  if (mode === 'edit') {
    G.state = demoState();
    G.customer = { who: 1, want: 2, offer: 40, raised: false, clash: true, anim: -10, patience: 999 };
  } else {
    G.state = L.createState({ startCoins: cfg().startCoins });
    try {
      const res = await lib()?.getUserGameState?.();
      if (res && res.state && res.state.v) G.state = L.normalizeState(res.state, { startCoins: cfg().startCoins });
    } catch (e) { /* first play or offline */ }
  }
  await loadImages((k) => (G.loading = k));
  G.loading = 1;
}

export function stop() {
  cancelAnimationFrame(raf);
  listeners.forEach(([t, e, f]) => t.removeEventListener(e, f));
  listeners = [];
  stopAllAudio();
  hapticStop();
  if (canvas && canvas.parentNode) canvas.parentNode.removeChild(canvas);
  canvas = null;
}

function demoState() {
  const s = L.createState();
  [0, 1, 2, 3, 5, 11, 17].forEach((id, i) => (s.owned[id] = [2, Math.min(6, 1 + i)]));
  s.display = [5, 11, 17];
  s.coins = 250;
  s.flakes = 60;
  s.level = 3;
  return s;
}

function setupCanvas() {
  canvas = document.createElement('canvas');
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = W * dpr;
  canvas.height = H * dpr;
  Object.assign(canvas.style, {
    position: 'fixed', left: '0', top: '0', width: '100vw', height: '100vh',
    objectFit: 'contain', touchAction: 'none', background: '#1d0b3f',
  });
  document.body.style.margin = '0';
  document.body.style.background = '#1d0b3f';
  document.body.style.overflow = 'hidden';
  document.body.appendChild(canvas);
  ctx = canvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.imageSmoothingQuality = 'high';
  on(canvas, 'pointerdown', onDown);
  on(window, 'pointermove', onMove);
  on(window, 'pointerup', onUp);
  on(window, 'pointercancel', onUp);
  on(document, 'visibilitychange', () => {
    if (document.hidden) flushSave();
    suspendAudio(document.hidden);
  });
  on(window, 'keydown', onKey);
}

function on(t, e, f) {
  t.addEventListener(e, f, { passive: false });
  listeners.push([t, e, f]);
}

function toGame(e) {
  const r = canvas.getBoundingClientRect();
  const s = Math.min(r.width / W, r.height / H);
  const ox = r.left + (r.width - W * s) / 2;
  const oy = r.top + (r.height - H * s) / 2;
  return { x: (e.clientX - ox) / s, y: (e.clientY - oy) / s };
}

let down = null;
function onDown(e) {
  e.preventDefault();
  if (G.mode === 'play') unlockAudio();
  const p = toGame(e);
  down = { x: p.x, y: p.y, moved: false, id: e.pointerId };
  if (G.mode === 'edit') return editDown(p);
  down.captured = overlayDown(p);
  const b = hitTest(p.x, p.y);
  setPressed(b);
  down.btn = b;
}

function onMove(e) {
  if (!down || e.pointerId !== down.id) return;
  const p = toGame(e);
  if (Math.hypot(p.x - down.x, p.y - down.y) > 14) down.moved = true;
  if (G.mode === 'edit') return editMove(p);
  overlayMove(p);
}

function onUp(e) {
  if (!down || e.pointerId !== down.id) return;
  const p = toGame(e);
  const d = down;
  down = null;
  setPressed(null);
  if (G.mode === 'edit') return editUp();
  overlayUp(p, d.moved);
  if (d.captured && d.moved) return;
  const b = hitTest(p.x, p.y);
  if (b && d.btn && b.x === d.btn.x && b.y === d.btn.y && b.w === d.btn.w) {
    try {
      b.onTap();
    } catch (err) {
      lib()?.log?.('tap error ' + err);
    }
  }
}

function onKey(e) {
  if (G.mode !== 'play') return;
  const map = { '1': 'shop', '2': 'packs', '3': 'album', '4': 'box' };
  if (map[e.key] && !G.overlay && G.screen !== 'title') G.screen = map[e.key];
  if (e.key === 'Escape' && G.overlay && G.overlay.type !== 'pack') closeOverlay();
}

// ---------- edit mode: drag stands & customer ----------
function editDown(p) {
  const c = cfg();
  if (p.y > c.standsY - 20 && p.y < c.standsY + 240) edit.drag = { kind: 'stands', oy: p.y - c.standsY };
  else if (p.y > 300 && p.y < 650 && Math.abs(p.x - c.customerX) < 160) edit.drag = { kind: 'cust', ox: p.x - c.customerX };
}
function editMove(p) {
  if (!edit.drag) return;
  const gc = window.gameConfig || (window.gameConfig = {});
  gc.layout = gc.layout || {};
  if (edit.drag.kind === 'stands') gc.layout.standsY = Math.round(Math.max(620, Math.min(820, p.y - edit.drag.oy)));
  if (edit.drag.kind === 'cust') gc.layout.customerX = Math.round(Math.max(150, Math.min(300, p.x - edit.drag.ox)));
}
function editUp() {
  edit.drag = null;
}

function registerSettings() {
  try {
    lib()?.showGameParameters?.({
      name: 'HoloPop Card Shop',
      params: {
        Language: {
          key: 'language', type: 'dropdown',
          options: [{ label: 'Auto', value: 'auto' }].concat(LANGUAGES.map((c) => ({ label: c.toUpperCase(), value: c }))),
        },
        'Starting Coins': { key: 'economy.startCoins', type: 'slider', min: 0, max: 500, step: 10 },
        'Pack Price ×': { key: 'economy.packCostMult', type: 'slider', min: 0.5, max: 2, step: 0.1 },
        'Customer Pay ×': { key: 'economy.priceMult', type: 'slider', min: 0.5, max: 3, step: 0.1 },
        'Haggle Success': { key: 'economy.raiseChance', type: 'slider', min: 0.1, max: 1, step: 0.05 },
        'Customer Gap (s)': { key: 'economy.customerInterval', type: 'slider', min: 1, max: 15, step: 1 },
        'Prism Box Hours': { key: 'economy.prismHours', type: 'slider', min: 0.01, max: 24, step: 0.01 },
        'Music Volume': { key: 'audio.music', type: 'slider', min: 0, max: 1, step: 0.05, onChange: (v) => setCfg('audio', 'music', v) },
        'SFX Volume': { key: 'audio.sfx', type: 'slider', min: 0, max: 1, step: 0.05, onChange: (v) => setCfg('audio', 'sfx', v) },
      },
    });
  } catch (e) { /* host without settings panel */ }
}

function setCfg(group, key, v) {
  const gc = window.gameConfig || (window.gameConfig = {});
  gc[group] = gc[group] || {};
  gc[group][key] = v;
  setVolumes({ music: cfg().music, sfx: cfg().sfx });
}

// ---------- save / leaderboard ----------
function scheduleSave(dt) {
  if (G.mode !== 'play' || !G.state) return;
  heartbeat += dt;
  if (heartbeat > 60 && G.screen !== 'title') {
    heartbeat = 0;
    G.dirty = true; // keeps lastSeen fresh for offline income
  }
  if (G.dirty) {
    saveTimer += dt;
    if (saveTimer > 1.2) flushSave();
  }
}
function flushSave() {
  if (G.mode !== 'play' || !G.state || !G.dirty) return;
  G.dirty = false;
  saveTimer = 0;
  G.state.lastSeen = Date.now();
  try {
    lib()?.saveUserGameState?.(G.state)?.catch?.(() => {});
  } catch (e) { /* ignore */ }
  const score = L.collectorPower(G.state);
  const now = Date.now();
  if (score > lastScoreSent && now - lastScoreAt > 15000) {
    lastScoreSent = score;
    lastScoreAt = now;
    try {
      lib()?.addPlayerScoreToLeaderboard?.(score)?.catch?.(() => {});
    } catch (e) { /* ignore */ }
  }
}

// ---------- title ----------
function drawTitle(ctx) {
  bgGradient(ctx);
  const t = G.t;
  // fan of hero cards
  const ids = [2, 11, 29, 17, 24];
  ids.forEach((id, i) => {
    const a = (i - 2) * 0.22 + Math.sin(t * 0.8 + i) * 0.02;
    ctx.save();
    ctx.translate(360, 900);
    ctx.rotate(a);
    drawCard(ctx, id, [3, 5, 6, 4, 5][i], -110, -560 + Math.abs(i - 2) * 30, 220, 308, t, {});
    ctx.restore();
  });
  const lb = Math.sin(t * 2) * 8;
  drawImageFit(ctx, img('title_logo'), 60, 60 + lb, 600, 380);
  if (G.loading < 1) {
    ctx.fillStyle = 'rgba(255,255,255,0.2)';
    rr(ctx, 160, 1040, 400, 30, 15);
    ctx.fill();
    ctx.fillStyle = '#ffd166';
    rr(ctx, 160, 1040, Math.max(30, 400 * G.loading), 30, 15);
    ctx.fill();
    return;
  }
  const pulse = 1 + Math.sin(t * 5) * 0.04;
  ctx.save();
  ctx.translate(360, 1060);
  ctx.scale(pulse, pulse);
  button(ctx, -170, -65, 340, 130, '▶', null, { c1: '#ff5fa8', c2: '#c2307a', size: 80 });
  ctx.restore();
  resetButtons();
  // whole screen starts the game — the first gesture also unlocks audio
  addHit(0, 0, W, H, startGame);
}

function startGame() {
  unlockAudio();
  play('sfx_bell', 0.7);
  G.screen = 'shop';
  G.custTimer = G.state.packs === 0 ? 6 : 1.5;
  burst(360, 1060, 40, RAINBOW, {});
  const now = Date.now();
  const away = L.offlineEarnings(G.state, now);
  L.ensureMissions(G.state, L.todayKey(new Date()), G.rng);
  G.state.lastSeen = now;
  G.dirty = true;
  if (away > 0) {
    G.state.coins += away;
    play('sfx_coins');
    openReward({ title: t('welcome'), portrait: 0, lines: [{ img: 'icon_coin', text: '+' + away }] });
  }
  if (G.state.packs === 0 && L.buyPack(G.state, 0)) {
    openPackOverlay(0, G.state.level);
  }
}

// ---------- loop ----------
function frame(ts) {
  raf = requestAnimationFrame(frame);
  const dt = Math.min(0.11, Math.max(0, (ts - (lastTs || ts)) / 1000));
  lastTs = ts;
  G.t += dt;
  try {
    update(dt);
    render();
  } catch (err) {
    lib()?.log?.('frame error ' + (err && err.stack ? err.stack : err));
  }
}

function update(dt) {
  if (!G.state) return;
  updateFx(dt);
  if (G.mode === 'play' && G.screen !== 'title') {
    updateCustomers(dt);
    updateOverlay(dt);
  }
  if (G.shake > 0) G.shake = Math.max(0, G.shake - dt);
  scheduleSave(dt);
}

function applyLanguage() {
  const l = cfg().language;
  setLanguage(l && l !== 'auto' ? l : (navigator.language || 'en'));
}

function render() {
  applyLanguage();
  resetButtons();
  ctx.save();
  if (G.shake > 0) ctx.translate((Math.random() - 0.5) * G.shake * 30, (Math.random() - 0.5) * G.shake * 30);
  ctx.clearRect(-50, -50, W + 100, H + 100);
  if (!G.state) {
    bgGradient(ctx);
    ctx.restore();
    return;
  }
  if (G.screen === 'title') {
    drawTitle(ctx);
  } else {
    if (G.screen === 'shop') drawShop(ctx, G.mode === 'edit');
    else if (G.screen === 'packs') drawPacks(ctx);
    else if (G.screen === 'album') drawAlbum(ctx);
    else if (G.screen === 'box') drawBox(ctx);
    drawHud(ctx);
    if (G.mode === 'play') drawNav(ctx);
    else drawEditHints(ctx);
    if (G.overlay) {
      resetButtons();
      drawOverlay(ctx);
    }
  }
  drawFx(ctx);
  if (G.flash && G.t - G.flash < 0.35) {
    ctx.fillStyle = `rgba(255,255,255,${0.8 * (1 - (G.t - G.flash) / 0.35)})`;
    ctx.fillRect(0, 0, W, H);
  }
  ctx.restore();
}

function drawEditHints(ctx) {
  const c = cfg();
  ctx.save();
  ctx.setLineDash([14, 10]);
  ctx.strokeStyle = 'rgba(255,209,102,0.9)';
  ctx.lineWidth = 4;
  rr(ctx, 50, c.standsY - 20, 620, 260, 20);
  ctx.stroke();
  rr(ctx, c.customerX - 150, 330, 300, 310, 20);
  ctx.stroke();
  ctx.restore();
  text(ctx, '↕', 690, c.standsY + 110, 44, '#ffd166');
  text(ctx, '↔', c.customerX, 665, 44, '#ffd166');
  void CARDS;
}
