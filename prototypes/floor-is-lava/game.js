/**
 * Floor is Lava: Pajama Party Jump!
 * Jump across sofas, beds and pillow forts to the trophy before the lava rises.
 * Floating joystick (left side), JUMP button (right), WASD/arrows + Space on keyboard.
 * Touching lava = cartoon "OUCH" hop and respawn on the last cushion (never back to start).
 * Level 1 has no rising lava, so it cannot be failed.
 */
import { CFG, PAL, ROOMS, LEVEL_COUNT, makeLevel } from './config.js';
import { makeLava, makeMaterials, makeFurniture, makeRoom, makeHero } from './world.js';
import { Bursts, Sfx } from './fx.js';
import { t, applyStrings } from './strings.js';

const THREE_URL = 'https://cdnjs.cloudflare.com/ajax/libs/three.js/0.187.0/three.module.min.js';
let started = false;

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/** Pure step of vertical speed (falls faster than it rises), exported for tests. */
export function stepVertical(vy, dt, c = CFG) {
  return vy - (vy > 0 ? c.gravityUp : c.gravityDown) * dt;
}

/** Stars earned for a level from respawns: 0 -> 3, 1-2 -> 2, more -> 1. */
export function starsFor(ouches) { return ouches === 0 ? 3 : ouches <= 2 ? 2 : 1; }

async function boot(mode) {
  const THREE = await import(THREE_URL);
  const gc = window.gameConfig || {};
  for (const k of Object.keys(CFG)) if (typeof gc[k] === 'number') CFG[k] = gc[k];
  try {
    lib.showGameParameters({ name: 'Lava Tuning', params: {
      'Jump speed': { key: 'jumpSpeed', type: 'slider', min: 6, max: 14, step: 0.5 },
      'Move speed': { key: 'moveSpeed', type: 'slider', min: 3, max: 10, step: 0.5 },
    } });
  } catch (e) { /* host without panel */ }

  const $ = (id) => document.getElementById(id);
  const cv = $('cv');
  const renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: false, powerPreference: 'high-performance', alpha: false, stencil: false });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.5));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene();
  // Night bedroom wallpaper backdrop: gradient, soft polka dots, glowing string lights.
  const bg = document.createElement('canvas'); bg.width = 256; bg.height = 512;
  const bx = bg.getContext('2d');
  const gr = bx.createLinearGradient(0, 0, 0, 512);
  gr.addColorStop(0, '#1d1740'); gr.addColorStop(0.6, '#3a2f6b'); gr.addColorStop(1, '#5b3d8a');
  bx.fillStyle = gr; bx.fillRect(0, 0, 256, 512);
  bx.fillStyle = 'rgba(255,232,194,0.08)';
  for (let y = 0; y < 512; y += 32) for (let x = (y / 32) % 2 * 16; x < 256; x += 32) { bx.beginPath(); bx.arc(x, y, 5, 0, 7); bx.fill(); }
  for (let i = 0; i < 9; i++) {
    const x = 14 + i * 29, y = 120 + Math.sin(i * 0.8) * 14;
    bx.fillStyle = 'rgba(255,211,107,0.25)'; bx.beginPath(); bx.arc(x, y, 9, 0, 7); bx.fill();
    bx.fillStyle = '#ffd36b'; bx.beginPath(); bx.arc(x, y, 3.5, 0, 7); bx.fill();
  }
  const bgTex = new THREE.CanvasTexture(bg); bgTex.colorSpace = THREE.SRGBColorSpace;
  scene.background = bgTex;
  scene.fog = new THREE.Fog(0x4a3478, 18, 44);
  const cam = new THREE.PerspectiveCamera(55, 1, 1.8, 70);
  scene.add(new THREE.HemisphereLight(0xffe8c2, 0x2b2350, 1.25));
  const sun = new THREE.DirectionalLight(0xffd9a0, 1.3); sun.position.set(4, 10, 6); scene.add(sun);
  const lavaLight = new THREE.PointLight(0xff6a3a, 26, 12, 1.6); scene.add(lavaLight);

  function fit() {
    const w = cv.clientWidth, h = cv.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix();
  }
  new ResizeObserver(fit).observe(cv); fit();

  const mat = makeMaterials(THREE);
  const lava = makeLava(THREE); scene.add(lava);
  const heroMat = makeMaterials(THREE);
  const H = makeHero(THREE, heroMat); scene.add(H.hero);
  /** Pajama outfits: price in coins, onesie colour. */
  const OUTFITS = [
    { id: 'blue', name: 'Blue Bear', price: 0, color: 0x4a6cf7 },
    { id: 'pink', name: 'Pink Bunny', price: 60, color: 0xff7eb3 },
    { id: 'mint', name: 'Mint Frog', price: 120, color: 0x5cc76a },
    { id: 'gold', name: 'Star Cat', price: 200, color: 0xffb020 },
    { id: 'purple', name: 'Dream Dino', price: 300, color: 0x8a5cf0 },
  ];
  function wear(id) {
    const o = OUTFITS.find((x) => x.id === id) || OUTFITS[0];
    heroMat(PAL.blue).color.setHex(o.color);
  }
  const trophy = new THREE.Group();
  const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.18, 0.45, 16), new THREE.MeshLambertMaterial({ color: PAL.gold, emissive: 0x553300 }));
  cup.position.y = 0.42; trophy.add(cup);
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.26, 0.18, 12), mat(PAL.gold)); stem.position.y = 0.1; trophy.add(stem);
  scene.add(trophy);
  const starGeo = (() => {
    const s = new THREE.Shape();
    for (let i = 0; i < 10; i++) { const r = i % 2 ? 0.12 : 0.28, a = i / 10 * Math.PI * 2 + Math.PI / 2; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); }
    return new THREE.ExtrudeGeometry(s, { depth: 0.08, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 1 });
  })();
  const starMat = new THREE.MeshLambertMaterial({ color: PAL.gold, emissive: 0x664400 });
  const fx = new Bursts(THREE, scene);
  const sfx = new Sfx();

  const st = { lvl: 0, best: 0, coins: 0, mis: null, rush: false, rushBest: 0, owned: ['blue'], outfit: 'blue', ftue: 0, gift: '', plats: [], level: null, pieces: [], stars: [], room: null,
    pos: new THREE.Vector3(), vy: 0, ground: -1, lastSafe: 0, coyote: 0, buffer: 0,
    lavaY: CFG.lavaStartY, lavaOn: false, won: false, ouch: 0, ouches: 0, got: 0, t: 0, runT: 0, combo: 0 };

  async function load() {
    try {
      const r = await lib.getUserGameState();
      const s = r && r.state;
      if (s) {
        st.lvl = clamp(s.lvl | 0, 0, LEVEL_COUNT - 1); st.best = s.best | 0; st.coins = s.coins | 0;
        if (Array.isArray(s.owned)) st.owned = s.owned.slice(0, 10);
        if (typeof s.outfit === 'string') st.outfit = s.outfit;
        st.ftue = s.ftue | 0; st.rushBest = s.rushBest | 0; if (s.mis && typeof s.mis.day === 'string') st.mis = s.mis; st.gift = typeof s.gift === 'string' ? s.gift : '';
      }
    } catch (e) { /* fresh save */ }
  }
  function save() { try { lib.saveUserGameState({ v: 1, lvl: st.lvl, best: st.best, coins: st.coins, owned: st.owned, outfit: st.outfit, ftue: st.ftue, gift: st.gift, mis: st.mis, rushBest: st.rushBest }); } catch (e) { /* offline */ } }

  const goalEl = $('goal');
  function goal(t) { goalEl.textContent = t; goalEl.classList.remove('pop'); void goalEl.offsetWidth; goalEl.classList.add('pop'); }
  function hud() {
    $('lvlN').textContent = st.lvl + 1;
    $('roomN').textContent = ROOMS[st.level.room].name;
    $('starN').textContent = st.got + '/' + st.stars.length;
    $('coinN').textContent = st.coins;
    $('rushBtn').hidden = st.best < 6 || st.rush;
    $('wardBtn').classList.toggle('glow', OUTFITS.some((o) => !st.owned.includes(o.id) && st.coins >= o.price));
  }

  function respawn() {
    const p = st.plats[st.lastSafe];
    st.pos.set(p.x, p.top, p.z); st.vy = 0; st.ground = st.lastSafe;
  }
  function clearLevel() {
    for (const g of st.pieces) {
      scene.remove(g);
      g.traverse((o) => { if (o.isMesh && o.geometry !== starGeo) o.geometry.dispose(); });
    }
    if (st.room) scene.remove(st.room);
    st.pieces = []; st.stars = [];
  }
  /** Lava Rush: one long seeded run, lava never stops, score = cushions reached. */
  function makeRush() {
    const L = makeLevel(24); L.lavaRise = 0.45; L.rush = true;
    const more = makeLevel(29).plats.slice(1);
    const dz = L.plats[L.plats.length - 2].z, dy = L.plats[L.plats.length - 2].top;
    L.plats.pop();
    for (const p of more) L.plats.push({ ...p, z: p.z + dz - 2.8, top: p.top + dy - 0.6 });
    return L;
  }
  function buildLevel() {
    clearLevel();
    st.level = st.rush ? makeRush() : makeLevel(st.lvl); st.plats = st.level.plats;
    for (const p of st.plats) {
      const g = makeFurniture(THREE, mat, p); scene.add(g); st.pieces.push(g);
      if (p.star) {
        const s = new THREE.Mesh(starGeo, starMat); s.position.set(p.x, p.top + 0.9, p.z);
        scene.add(s); st.pieces.push(s); st.stars.push({ mesh: s, got: false });
      }
    }
    const last = st.plats[st.plats.length - 1];
    st.room = makeRoom(THREE, mat, st.level.room, last.z); scene.add(st.room);
    trophy.position.set(last.x, last.top, last.z);
    st.lastSafe = 0; st.lavaY = CFG.lavaStartY; st.lavaOn = st.rush; st.won = false;
    st.ouches = 0; st.got = 0; st.runT = 0; st.combo = 0;
    respawn();
    hud();
    goal(st.lvl === 0 ? t('goTrophy') : t('noLava'));
    $('lavaBar').style.transform = 'scaleX(0)';
  }

  // Input: floating stick (left 55%), JUMP button, keyboard. Any new press replaces a tracked one.
  const stickEl = $('stick'), knob = $('knob');
  const inp = { id: null, ox: 0, oy: 0, x: 0, y: 0, keys: {} };
  const app = $('app');
  app.addEventListener('pointerdown', (e) => {
    sfx.unlock();
    if (e.target.closest('button') || e.target.closest('.card') || e.clientX > innerWidth * 0.55) return;
    inp.id = e.pointerId; inp.ox = e.clientX; inp.oy = e.clientY; inp.x = inp.y = 0;
    stickEl.hidden = false; stickEl.style.left = e.clientX + 'px'; stickEl.style.top = e.clientY + 'px';
    knob.style.transform = '';
  });
  app.addEventListener('pointermove', (e) => {
    if (e.pointerId !== inp.id) return;
    let dx = e.clientX - inp.ox, dy = e.clientY - inp.oy;
    const L = Math.hypot(dx, dy), R = 48;
    if (L > R) { dx *= R / L; dy *= R / L; }
    knob.style.transform = `translate(${dx}px,${dy}px)`;
    const m = Math.min(L, R) / R, dz = 0.12;
    const s = m < dz ? 0 : (m - dz) / (1 - dz) / (m || 1);
    inp.x = dx / R * s; inp.y = dy / R * s;
  });
  const endStick = (e) => { if (e.pointerId === inp.id) { inp.id = null; inp.x = inp.y = 0; stickEl.hidden = true; } };
  app.addEventListener('pointerup', endStick); app.addEventListener('pointercancel', endStick);
  const jumpBtn = $('jump');
  jumpBtn.addEventListener('pointerdown', (e) => {
    e.preventDefault(); sfx.unlock(); st.buffer = CFG.buffer; jumpBtn.classList.add('down');
  });
  const up = () => jumpBtn.classList.remove('down');
  jumpBtn.addEventListener('pointerup', up); jumpBtn.addEventListener('pointerleave', up);
  addEventListener('keydown', (e) => { sfx.unlock(); inp.keys[e.code] = true; if (e.code === 'Space') st.buffer = CFG.buffer; });
  addEventListener('keyup', (e) => { inp.keys[e.code] = false; });
  const drop = () => { inp.keys = {}; inp.id = null; inp.x = inp.y = 0; stickEl.hidden = true; };
  addEventListener('blur', drop);
  document.addEventListener('visibilitychange', drop);

  const winEl = $('win'), ouchEl = $('ouch');
  // FTUE: one step per real action, hand + spotlight on the control, celebrated, skippable, saved.
  const FTUE = [
    { text: 'fMove', target: 'zone' },
    { text: 'fJump', target: 'jump' },
    { text: 'fStar', target: null },
    { text: 'fTrophy', target: null },
  ];
  const ftueEl = $('ftue'), handEl = $('hand');
  function ftueShow() {
    if (st.ftue >= 4 || mode !== 'play') { ftueEl.hidden = true; return; }
    const f = FTUE[st.ftue];
    ftueEl.hidden = false; $('ftueT').textContent = t(f.text);
    ftueEl.dataset.target = f.target || 'none';
    goal(st.lavaOn ? t('rising') : t('goTrophy'));
  }
  function ftueStep(n) {
    if (n <= st.ftue) return;
    st.ftue = n; save();
    if (n < 4) { sfx.star(n); const c = $('ftueT'); c.classList.remove('pop'); void c.offsetWidth; c.classList.add('pop'); }
    ftueShow();
    if (n >= 4) goal(st.lavaOn ? t('rising') : t('goTrophy'));
    if (n >= 4 && !st.won) setTimeout(maybeGift, 900);
  }
  $('skip').addEventListener('click', () => ftueStep(4));

  // Wardrobe: buy and wear pajamas with coins.
  const wardEl = $('ward');
  function renderWard() {
    const list = $('wardList'); list.textContent = '';
    for (const o of OUTFITS) {
      const b = document.createElement('button');
      const own = st.owned.includes(o.id);
      b.className = 'outfit' + (st.outfit === o.id ? ' on' : '');
      b.innerHTML = `<i style="background:#${o.color.toString(16).padStart(6, '0')}"></i><span>${t('o_' + o.id)}</span><b>${st.outfit === o.id ? t('wearing') : own ? t('wear') : o.price + ' ' + t('coins')}</b>`;
      b.disabled = !own && st.coins < o.price;
      b.addEventListener('click', () => {
        if (!st.owned.includes(o.id)) { if (st.coins < o.price) return; st.coins -= o.price; st.owned.push(o.id); sfx.win(); }
        st.outfit = o.id; wear(o.id); save(); hud(); renderWard();
        fx.emit(st.pos.x, st.pos.y + 1, st.pos.z, 24, o.color, 2.5, 3, 6, 1.1);
      });
      list.appendChild(b);
    }
  }
  function openPanel(el) { el.hidden = false; el.dataset.openAt = performance.now(); }
  $('wardBtn').addEventListener('click', () => { renderWard(); openPanel(wardEl); });
  $('wardClose').addEventListener('click', () => { wardEl.hidden = true; });
  // A press outside a panel's box closes it, on the press, and reaches nothing under it.
  for (const el of [wardEl, $('gift'), $('settings')]) {
    el.addEventListener('pointerdown', (e) => { if (e.target === el) { e.stopPropagation(); e.preventDefault(); el.hidden = true; } });
  }
  $('setBtn').addEventListener('click', () => { openPanel($('settings')); });
  const disarm = () => { $('reset').dataset.armed = ''; $('reset').textContent = t('reset'); };
  $('setClose').addEventListener('click', () => { $('settings').hidden = true; disarm(); });
  $('settings').addEventListener('pointerdown', (e) => { if (e.target === $('settings')) disarm(); });
  $('mute').addEventListener('click', () => { sfx.muted = !sfx.muted; if (bgm) bgm.muted = sfx.muted; $('mute').textContent = sfx.muted ? t('soundOff') : t('soundOn'); });
  $('reset').addEventListener('click', () => {
    if ($('reset').dataset.armed !== '1') { $('reset').dataset.armed = '1'; $('reset').textContent = t('resetSure'); return; }
    $('reset').dataset.armed = ''; $('reset').textContent = t('reset');
    try { lib.deleteUserGameState(); } catch (e) { /* none */ }
    Object.assign(st, { lvl: 0, best: 0, coins: 0, mis: null, rush: false, rushBest: 0, owned: ['blue'], outfit: 'blue', ftue: 0, gift: '' });
    wear('blue'); save(); $('settings').hidden = true; winEl.hidden = true; buildLevel(); ftueShow();
  });

  // Daily missions: three counters, reset each day, +30 coins each.
  const MIS = [{ k: 'stars', goal: 10, key: 'mStars' }, { k: 'levels', goal: 3, key: 'mLevels' }, { k: 'jumps', goal: 30, key: 'mJumps' }];
  function misToday() {
    if (!st.mis || st.mis.day !== today()) st.mis = { day: today(), stars: 0, levels: 0, jumps: 0, paid: [] };
    return st.mis;
  }
  function misAdd(k, n = 1) {
    const m = misToday(); m[k] += n;
    for (const d of MIS) {
      if (d.k === k && m[k] >= d.goal && !m.paid.includes(k)) {
        m.paid.push(k); st.coins += 30; hud(); sfx.win();
        goal(t('done') + ' ' + t(d.key, d.goal) + ' +30');
        try { lib.haptics.play('success'); } catch (e) { /* none */ }
      }
    }
  }
  function renderMis() {
    const m = misToday(), list = $('misList'); list.textContent = '';
    for (const d of MIS) {
      const row = document.createElement('div'); const ok = m[d.k] >= d.goal;
      row.className = 'mis' + (ok ? ' ok' : '');
      row.innerHTML = `<span></span><b>${Math.min(m[d.k], d.goal)}/${d.goal}</b>`;
      row.firstChild.textContent = ok ? t('done') + ' ' + t(d.key, d.goal) : t(d.key, d.goal);
      list.appendChild(row);
    }
  }
  $('misBtn').addEventListener('click', () => { renderMis(); openPanel($('mis')); });
  $('misClose').addEventListener('click', () => { $('mis').hidden = true; });
  $('mis').addEventListener('pointerdown', (e) => { if (e.target === $('mis')) { e.stopPropagation(); e.preventDefault(); $('mis').hidden = true; } });

  // Daily gift: once per calendar day.
  function today() { const d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }
  function maybeGift() {
    if (st.ftue < 4 || st.gift === today() || mode !== 'play') return;
    openPanel($('gift'));
  }
  $('giftClaim').addEventListener('click', () => {
    if (performance.now() - (+$('gift').dataset.openAt || 0) < 300) return;
    st.gift = today(); st.coins += 50; save(); hud(); sfx.win(); $('gift').hidden = true;
    try { lib.haptics.play('success'); } catch (e) { /* none */ }
  });

  // Share: 720x1080 card with a live frame, the level and stars; PLAY band kept clear.
  function shareCard() {
    try {
      renderer.render(scene, cam);
      const c = document.createElement('canvas'); c.width = 720; c.height = 1080;
      const x = c.getContext('2d');
      const g = x.createLinearGradient(0, 0, 0, 1080); g.addColorStop(0, '#2b2350'); g.addColorStop(1, '#ff5a36');
      x.fillStyle = g; x.fillRect(0, 0, 720, 1080);
      const sw = cv.width, sh = cv.height, k = 640 / sw;
      x.save(); x.beginPath(); x.rect(40, 170, 640, 680); x.clip();
      x.drawImage(cv, 40, 170, 640, sh * k); x.restore();
      x.fillStyle = '#ffc83d'; x.font = '800 64px "Baloo 2", sans-serif'; x.textAlign = 'center';
      x.fillText('Floor is Lava!', 360, 120);
      x.fillStyle = '#fff'; x.font = '800 44px "Baloo 2", sans-serif';
      x.fillText(t('cleared', st.lvl + 1) + '  ' + $('winStars').textContent, 360, 900);
      return c;
    } catch (e) { return undefined; }
  }
  async function share() {
    const image = shareCard();
    const opts = { title: 'I escaped the lava!', description: 'Jump on couches and beds before the lava rises!', text: 'I escaped the lava! Can you beat my score?' };
    try { await lib.share?.({ ...opts, image }); } catch (e) { try { await lib.share?.(opts); } catch (er) { /* closed */ } }
  }
  $('share').addEventListener('click', share);
  let lastSheet = -1e9;
  $('shareGo').addEventListener('click', () => { if (performance.now() - (+$('shareSheet').dataset.openAt || 0) < 300) return; $('shareSheet').hidden = true; share(); });
  $('shareLater').addEventListener('click', () => { $('shareSheet').hidden = true; });
  $('shareSheet').addEventListener('pointerdown', (e) => { if (e.target === $('shareSheet')) { e.stopPropagation(); e.preventDefault(); $('shareSheet').hidden = true; } });

  $('next').addEventListener('click', () => {
    winEl.hidden = true; if (st.rush) st.rush = false; else st.lvl = (st.lvl + 1) % LEVEL_COUNT;
    save(); buildLevel(); maybeGift();
  });
  $('again').addEventListener('click', () => { winEl.hidden = true; $('next').hidden = false; buildLevel(); });

  function platUnder(x, z) {
    let best = -1, top = -Infinity;
    for (let i = 0; i < st.plats.length; i++) {
      const p = st.plats[i];
      if (Math.abs(x - p.x) <= p.w / 2 + CFG.landMagnet && Math.abs(z - p.z) <= p.d / 2 + CFG.landMagnet && p.top > top) { best = i; top = p.top; }
    }
    return best;
  }
  let shake = 0;
  function rushOver() {
    st.won = true; sfx.sizzle(); shake = 0.5;
    try { lib.haptics.play('error'); } catch (e) { /* none */ }
    const score = st.lastSafe;
    st.coins += score * 2; if (score > st.rushBest) st.rushBest = score; save(); hud();
    $('winT').textContent = t('rushScore', score) + ' ' + t('why');
    $('winStars').textContent = '';
    $('winCoins').textContent = '+' + score * 2;
    winEl.hidden = false;
    try { lib.addPlayerScoreToLeaderboard(score, 5).then((r) => { if (r && r.userRank) $('winT').textContent += ' #' + r.userRank; }); } catch (e) { /* none */ }
  }
  $('rushBtn').addEventListener('click', () => { st.rush = true; winEl.hidden = true; buildLevel(); goal(t('rising')); });
  function win() {
    st.won = true;
    if (st.ftue < 4) ftueStep(4);
    misAdd('levels');
    const stars = starsFor(st.ouches), coins = 10 + st.got * 5 + stars * 5;
    st.coins += coins;
    if (st.lvl + 1 > st.best) st.best = st.lvl + 1;
    save();
    try { lib.haptics.play('success'); } catch (e) { /* none */ }
    sfx.win();
    fx.emit(trophy.position.x, trophy.position.y + 1, trophy.position.z, 60, PAL.gold, 5, 6, 8, 1.4);
    fx.emit(trophy.position.x, trophy.position.y + 1, trophy.position.z, 40, PAL.pink, 4, 5, 8, 1.2);
    $('winT').textContent = t('cleared', st.lvl + 1);
    $('winStars').textContent = '★'.repeat(stars) + '☆'.repeat(3 - stars);
    $('winCoins').textContent = '+' + coins;
    $('next').hidden = false;
    setTimeout(() => { winEl.hidden = false; }, 700);
    // Peak moment: every 3rd level cleared for the first time opens a dismissible share sheet with the card.
    if (st.lvl + 1 === st.best && (st.lvl + 1) % 3 === 0 && performance.now() - lastSheet > 90000) {
      lastSheet = performance.now();
      setTimeout(() => {
        const c = shareCard(); const pv = $('sharePv'); pv.textContent = '';
        if (c) { c.style.width = '100%'; c.style.borderRadius = '12px'; pv.appendChild(c); }
        openPanel($('shareSheet'));
      }, 1600);
    }
    hud();
  }

  const fwd = new THREE.Vector3(), right = new THREE.Vector3();
  let squash = 1;
  function update(dt) {
    st.t += dt;
    if (st.won) return;
    if (st.ouch > 0) {
      st.ouch -= dt;
      if (st.ouch <= 0) { ouchEl.hidden = true; respawn(); fx.emit(st.pos.x, st.pos.y + 0.5, st.pos.z, 16, PAL.cream, 2, 3, 6); }
      return;
    }
    st.runT += dt;
    let mx = inp.x, my = inp.y;
    if (inp.keys.KeyA || inp.keys.ArrowLeft) mx = -1;
    if (inp.keys.KeyD || inp.keys.ArrowRight) mx = 1;
    if (inp.keys.KeyW || inp.keys.ArrowUp) my = -1;
    if (inp.keys.KeyS || inp.keys.ArrowDown) my = 1;
    // Camera-relative and 1:1 with the stick direction.
    cam.getWorldDirection(fwd); fwd.y = 0; fwd.normalize(); right.set(-fwd.z, 0, fwd.x);
    const vx = (right.x * mx - fwd.x * my) * CFG.moveSpeed, vz = (right.z * mx - fwd.z * my) * CFG.moveSpeed;
    const nx = st.pos.x + vx * dt, nz = st.pos.z + vz * dt;
    const wi = platUnder(nx, nz);
    if (wi < 0 || st.plats[wi].top <= st.pos.y + 0.05) { st.pos.x = nx; st.pos.z = nz; }
    const moving = Math.hypot(vx, vz) > 0.1;
    if (moving) H.hero.rotation.y = Math.atan2(vx, vz);
    if (st.ftue === 0 && moving) ftueStep(1);

    st.coyote = st.ground >= 0 ? CFG.coyote : st.coyote - dt;
    st.buffer -= dt;
    if (st.buffer > 0 && st.coyote > 0) {
      st.vy = CFG.jumpSpeed; st.buffer = 0; st.coyote = 0; squash = 1.3; sfx.jump();
      if (st.ftue === 1) ftueStep(2);
      misAdd('jumps');
      fx.emit(st.pos.x, st.pos.y + 0.05, st.pos.z, 8, PAL.cream, 1.6, 0.6, 3, 0.9);
    }
    st.vy = stepVertical(st.vy, dt);
    st.pos.y += st.vy * dt;
    const gi = platUnder(st.pos.x, st.pos.z);
    const wasAir = st.ground < 0;
    st.ground = -1;
    if (gi >= 0 && st.vy <= 0 && st.pos.y <= st.plats[gi].top && st.pos.y > st.plats[gi].top - 0.6) {
      if (wasAir && st.vy < -3) {
        squash = 0.7; sfx.land();
        try { lib.haptics.play('tap'); } catch (e) { /* none */ }
        fx.emit(st.pos.x, st.plats[gi].top + 0.05, st.pos.z, 12, PAL.cream, 2.4, 0.8, 4, 1);
      }
      st.pos.y = st.plats[gi].top; st.vy = 0; st.ground = gi;
      if (gi > st.lastSafe) st.lastSafe = gi;
      if (gi >= 1 && !st.lavaOn && st.level.lavaRise > 0) {
        st.lavaOn = true; goal(t('rising'));
        try { lib.haptics.play('warning'); } catch (e) { /* none */ }
      }
      if (gi === st.plats.length - 1) { win(); return; }
    }
    // Stars: grab within reach.
    for (const s of st.stars) {
      if (s.got) continue;
      if (s.mesh.position.distanceToSquared(H.hero.position.set(st.pos.x, st.pos.y + 0.6, st.pos.z)) < 0.8) {
        s.got = true; s.mesh.visible = false; st.got++;
        if (st.ftue === 2) ftueStep(3);
        misAdd('stars'); sfx.star(st.combo++);
        fx.emit(s.mesh.position.x, s.mesh.position.y, s.mesh.position.z, 14, PAL.gold, 2.5, 2.5, 5, 1.1);
        $('starN').textContent = st.got + '/' + st.stars.length;
        const pill = $('starPill'); pill.classList.remove('pop'); void pill.offsetWidth; pill.classList.add('pop');
      }
    }
    if (st.lavaOn) st.lavaY += st.level.lavaRise * dt;
    // Lava never rises past the current safe cushion: always fair.
    if (!st.rush) st.lavaY = Math.min(st.lavaY, st.plats[st.lastSafe].top - 0.3);
    const lastTop = st.plats[st.plats.length - 1].top;
    $('lavaBar').style.transform = `scaleX(${clamp((st.lavaY - CFG.lavaStartY) / (lastTop - CFG.lavaStartY), 0, 1)})`;
    if (st.pos.y < st.lavaY + 0.05) {
      if (st.rush) { rushOver(); return; }
      st.ouch = 1.0; st.ouches++; st.combo = 0; ouchEl.hidden = false; shake = 0.5; sfx.sizzle();
      try { lib.haptics.play('thud'); } catch (e) { /* none */ }
      fx.emit(st.pos.x, st.lavaY + 0.2, st.pos.z, 22, 0xdddddd, 1.5, 4, -1, 1.6);
      fx.emit(st.pos.x, st.lavaY + 0.2, st.pos.z, 16, PAL.coral, 3, 5, 9, 1);
      st.vy = 7;
    }
    // Hero life: run bob, blink, squash recovery.
    const bob = st.ground >= 0 && moving ? Math.sin(st.t * 16) : 0;
    H.feet[0].position.z = 0.04 + bob * 0.12; H.feet[1].position.z = 0.04 - bob * 0.12;
    const blink = (st.t % 3.2) < 0.12 ? 0.15 : 1;
    H.eyes[0].scale.y = H.eyes[1].scale.y = blink;
  }

  // Stuck detector: no input and no new cushion for 8 s shows a labelled, animated hint on JUMP;
  // 16 s adds a pulsing ring. Any press clears it at once.
  const stuckEl = $('stuckHint');
  let idleT = 0, lastSafeSeen = -1;
  const unstick = () => { idleT = 0; stuckEl.hidden = true; jumpBtn.classList.remove('beckon'); };
  app.addEventListener('pointerdown', unstick, true);
  addEventListener('keydown', unstick, true);
  function stuckTick(dt) {
    if (st.won || !winEl.hidden) { idleT = 0; return; }
    if (st.lastSafe !== lastSafeSeen) { lastSafeSeen = st.lastSafe; idleT = 0; }
    idleT += dt;
    if (idleT > 8 && stuckEl.hidden) { stuckEl.hidden = false; $('stuckT').textContent = t('fJump'); }
    if (idleT > 16) jumpBtn.classList.add('beckon');
  }
  // Adaptive quality: after 4 s of play under 28 FPS, step DPR down once (one way, never back up).
  let perfT = 0, perfFrames = 0, stepped = false;
  function adapt(dt) {
    if (stepped) return;
    perfT += dt; perfFrames++;
    if (perfT >= 4) {
      if (perfFrames / perfT < 28) { stepped = true; renderer.setPixelRatio(1); fit(); try { lib.log('quality: dpr 1'); } catch (e) { /* none */ } }
      perfT = 0; perfFrames = 0;
    }
  }

  // Background music: one gapless loop from the game's assets, loaded after the first frame,
  // started on the first press, always at playbackRate 1.0 and full volume.
  let bgm = null;
  function loadBgm() {
    try {
      const a = lib.getAsset && lib.getAsset('bgm_party');
      if (!a || !a.url || bgm) return;
      bgm = new Audio(); bgm.crossOrigin = 'anonymous'; bgm.src = a.url; bgm.loop = true; bgm.volume = 1.0; bgm.preload = 'auto';
      bgm.muted = sfx.muted;
    } catch (e) { bgm = null; }
  }
  const playBgm = () => { if (bgm && bgm.paused) bgm.play().catch(() => {}); };
  app.addEventListener('pointerdown', playBgm, true);
  addEventListener('keydown', playBgm, true);
  document.addEventListener('visibilitychange', () => { if (!bgm) return; if (document.hidden) bgm.pause(); else playBgm(); });
  setTimeout(loadBgm, 1200);

  const PANELS = [$('shareSheet'), $('ward'), $('mis'), $('settings'), $('gift'), winEl];
  const camPos = new THREE.Vector3();
  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.11, (now - last) / 1000); last = now;
    const busy = PANELS.some((p) => !p.hidden);
    app.classList.toggle('busy', busy);
    if (mode === 'play' && !busy) { update(dt); stuckTick(dt); adapt(dt); }
    if (st.ouch > 0) { st.vy = stepVertical(st.vy, dt); st.pos.y = Math.max(st.lavaY, st.pos.y + st.vy * dt); }
    H.hero.position.copy(st.pos);
    squash += (1 - squash) * Math.min(1, dt * 12);
    H.rig.scale.set(1 / Math.sqrt(squash), squash, 1 / Math.sqrt(squash));
    H.head.rotation.z = st.ouch > 0 ? Math.sin(st.t * 40) * 0.3 : 0;
    lava.position.y = st.lavaY; lava.material.uniforms.t.value = st.t;
    lavaLight.position.set(st.pos.x, st.lavaY + 1.4, st.pos.z);
    trophy.rotation.y += dt * 1.5;
    trophy.position.y = st.plats.length ? st.plats[st.plats.length - 1].top + Math.sin(st.t * 2) * 0.08 : 0;
    for (const s of st.stars) if (!s.got) { s.mesh.rotation.y += dt * 2.5; }
    fx.update(dt);
    shake = Math.max(0, shake - dt);
    const tr = shake * shake * 0.6;
    camPos.set(st.pos.x, st.pos.y + CFG.camHeight, st.pos.z + CFG.camDist);
    cam.position.lerp(camPos, Math.min(1, dt * 5));
    cam.position.x += (Math.random() - 0.5) * tr; cam.position.y += (Math.random() - 0.5) * tr;
    cam.lookAt(st.pos.x, st.pos.y + 0.4, st.pos.z - 3.2);
    renderer.render(scene, cam);
    requestAnimationFrame(frame);
  }
  applyStrings();
  $('ouch').textContent = t('ouch');
  await load();
  wear(st.outfit);
  buildLevel();
  ftueShow();
  setTimeout(maybeGift, 1500);
  cam.position.set(st.pos.x, st.pos.y + CFG.camHeight, st.pos.z + CFG.camDist);
  requestAnimationFrame(frame);
  // dev:start
  window.__game = st;
  st.fail = () => { st.rush = true; buildLevel(); rushOver(); };
  // dev:end
}

function run(mode) {
  if (started) return;
  started = true;
  boot(mode || window.mode || 'play');
}
window.run = run;

// dev:start
if (new URLSearchParams(location.search).has('local') && !window.lib) {
  let s = null;
  window.lib = { showGameParameters() {}, log() {}, getUserGameState: async () => ({ state: s }),
    saveUserGameState: async (x) => { s = x; }, deleteUserGameState: async () => { s = null; },
    addPlayerScoreToLeaderboard: async () => ({ userRank: 1 }), getTopNEntriesFromLeaderboard: async () => ({ entries: [] }),
    share: async () => {}, shouldUseTouchControls: () => true, haptics: { play() {}, start() {}, stop() {} } };
  window.gameConfig = {}; window.mode = 'play';
  run('play');
}
// dev:end
