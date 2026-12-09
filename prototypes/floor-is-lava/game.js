/**
 * Floor is Lava: Pajama Party Jump!
 * Party survival rounds: pick a room, climb the giant furniture before the lava rises, last to the top.
 * Floating joystick (left half), swipe the right half to turn the camera, JUMP button, WASD/arrows + Space.
 * Lava burns health and bounces you up; health at zero ends the round. Round 1 is short and gentle.
 */
import { CFG, PAL, ROOMS, NAMES, rng, roundPlan, route } from './config.js';
import { makeLava, makeMaterials, makeFurniture, makeRoom, makeKid, nameTag, makeArrow, makeBeacon } from './world.js';
import { Bursts, Sfx } from './fx.js';
import { t, applyStrings } from './strings.js';

const THREE_URL = 'https://cdnjs.cloudflare.com/ajax/libs/three.js/0.187.0/three.module.min.js';
let started = false;

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/** Pure step of vertical speed (falls faster than it rises), exported for tests. */
export function stepVertical(vy, dt, c = CFG) {
  return vy - (vy > 0 ? c.gravityUp : c.gravityDown) * dt;
}

/** Stars on the result card: health left at the end of a won round. */
export function starsFor(hp) { return hp > 0.8 ? 3 : hp > 0.4 ? 2 : 1; }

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
  scene.background = new THREE.Color(PAL.sky);
  const cam = new THREE.PerspectiveCamera(62, 1, 1.5, 80);
  scene.add(new THREE.HemisphereLight(0xffffff, 0xffc9a8, 1.7));
  const sun = new THREE.DirectionalLight(0xfff1d6, 1.4); sun.position.set(6, 14, 8); scene.add(sun);
  const lavaLight = new THREE.PointLight(0xff7a3a, 20, 10, 1.6); scene.add(lavaLight);

  function fit() {
    const w = cv.clientWidth, h = cv.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix();
  }
  new ResizeObserver(fit).observe(cv); fit();

  const mat = makeMaterials(THREE);
  const lava = makeLava(THREE); scene.add(lava);
  const heroMat = makeMaterials(THREE);
  /** Pajama outfits: price in coins, onesie colour. */
  const OUTFITS = [
    { id: 'blue', price: 0, color: 0x4a7cff },
    { id: 'pink', price: 60, color: 0xff7eb3 },
    { id: 'mint', price: 120, color: 0x3fc47a },
    { id: 'gold', price: 200, color: 0xffb020 },
    { id: 'purple', price: 300, color: 0x8a5cf0 },
  ];
  const H = makeKid(THREE, heroMat, { skin: 0xffd7b0, hair: 0x4a7cff, shirt: 0x4a7cff, pants: 0x4a7cff }, true);
  scene.add(H.kid);
  function wear(id) {
    const o = OUTFITS.find((x) => x.id === id) || OUTFITS[0];
    heroMat(0x4a7cff).color.setHex(o.color);
  }
  const arrow = makeArrow(THREE); scene.add(arrow);
  const beacon = makeBeacon(THREE); scene.add(beacon);
  const starGeo = (() => {
    const s = new THREE.Shape();
    for (let i = 0; i < 10; i++) { const r = i % 2 ? 0.14 : 0.32, a = i / 10 * Math.PI * 2 + Math.PI / 2; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); }
    return new THREE.ExtrudeGeometry(s, { depth: 0.1, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 1 });
  })();
  const starMat = new THREE.MeshLambertMaterial({ color: PAL.gold, emissive: 0x664400 });
  const fx = new Bursts(THREE, scene);
  const sfx = new Sfx();

  const st = { round: 0, wins: 0, best: 0, coins: 0, mis: null, owned: ['blue'], outfit: 'blue', ftue: 0, gift: '',
    roomIdx: 0, boxes: [], pieces: [], stars: [], roomMesh: null, plan: null,
    phase: 'warn', stage: 0, phaseT: 0, lavaFrom: -0.3, lavaY: -0.3, hp: 1, hurtCd: 0, flash: 0,
    pos: new THREE.Vector3(), vy: 0, ground: -1, node: -1, coyote: 0, buffer: 0,
    over: true, got: 0, t: 0, runT: 0, combo: 0, alive: 0, safe: false, nextBox: -1 };

  async function load() {
    try {
      const r = await lib.getUserGameState();
      const s = r && r.state;
      if (s && s.v === 2) {
        st.round = s.round | 0; st.wins = s.wins | 0; st.best = s.best | 0; st.coins = s.coins | 0;
        if (Array.isArray(s.owned)) st.owned = s.owned.slice(0, 10);
        if (typeof s.outfit === 'string') st.outfit = s.outfit;
        st.ftue = s.ftue | 0; if (s.mis && typeof s.mis.day === 'string') st.mis = s.mis; st.gift = typeof s.gift === 'string' ? s.gift : '';
      } else if (s) {
        // Older save (path levels): keep coins, outfits, tutorial and daily state.
        st.coins = s.coins | 0; if (Array.isArray(s.owned)) st.owned = s.owned.slice(0, 10);
        if (typeof s.outfit === 'string') st.outfit = s.outfit; st.ftue = s.ftue | 0; st.round = s.lvl ? 1 : 0;
      }
    } catch (e) { /* fresh save */ }
  }
  function save() { try { lib.saveUserGameState({ v: 2, round: st.round, wins: st.wins, best: st.best, coins: st.coins, owned: st.owned, outfit: st.outfit, ftue: st.ftue, gift: st.gift, mis: st.mis }); } catch (e) { /* offline */ } }

  const goalEl = $('goal');
  let goalTxt = '';
  function goal(s) { if (s === goalTxt) return; goalTxt = s; goalEl.textContent = s; goalEl.classList.remove('pop'); void goalEl.offsetWidth; goalEl.classList.add('pop'); }
  function hud() {
    $('roundL').textContent = t('roundN', st.round + 1);
    $('coinN').textContent = st.coins;
    $('aliveN').textContent = st.alive + '/' + (bots.length + 1);
    $('hpBar').style.transform = `scaleX(${clamp(st.hp, 0, 1)})`;
    $('wardBtn').classList.toggle('glow', OUTFITS.some((o) => !st.owned.includes(o.id) && st.coins >= o.price));
  }

  // ---------- Party bots: blocky kids that hop up the furniture, some get caught. ----------
  const R = rng(4242);
  const bots = [];
  const SKIN = [0xffd7b0, 0xe8b48a, 0xc68a5e, 0x8d5a3b, 0xffe2c6];
  const HAIR = [0x2b2350, 0x6b3b1f, 0xffc83d, 0xff7eb3, 0x2ec4c4, 0x1b1b1b];
  const SHIRT = [PAL.coral, PAL.mint, PAL.gold, PAL.purple, PAL.teal, PAL.pink, 0xffffff, 0x4a7cff];
  for (let i = 0; i < CFG.bots; i++) {
    const look = { skin: SKIN[i % SKIN.length], hair: HAIR[(i * 3) % HAIR.length], shirt: SHIRT[i % SHIRT.length], pants: SHIRT[(i + 3) % SHIRT.length] };
    const p = makeKid(THREE, mat, look, false);
    p.kid.add(nameTag(THREE, NAMES[i % NAMES.length]));
    scene.add(p.kid);
    bots.push({ p, pos: new THREE.Vector3(), node: -1, hop: null, queue: [], delay: 0, alive: true, idle: 0, face: 0 });
  }
  function botPlace(b, i) {
    const a = i / bots.length * Math.PI * 2;
    b.pos.set(Math.cos(a) * 3.2, 0, 4 + Math.sin(a) * 2.4); b.node = -1; b.hop = null; b.queue = []; b.alive = true;
    b.p.kid.visible = true; b.p.kid.scale.setScalar(1);
  }
  function pointIn(box) {
    return [box.x + (R() - 0.5) * Math.max(0, box.w - 1), box.z + (R() - 0.5) * Math.max(0, box.d - 1)];
  }
  /** Give every live bot a climb plan for the coming stage; a few hesitate (they get caught). */
  function botsPlan() {
    const minTop = st.plan.stages[st.stage] + 0.25;
    const slipP = st.stage === 0 ? 0 : 0.12 + Math.min(0.1, st.round * 0.02);
    for (const b of bots) {
      if (!b.alive) continue;
      const safeIdx = st.boxes.map((x, i) => (x.top > minTop ? i : -1)).filter((i) => i >= 0);
      const want = safeIdx[Math.floor(R() * safeIdx.length)];
      b.queue = route(st.boxes, b.node, minTop, want) || [];
      b.delay = 0.3 + R() * 2.4;
      if (R() < slipP) b.delay = st.plan.warn + CFG.rise + 2;
    }
  }
  function botHop(b, x, z, y, node) {
    const dx = x - b.pos.x, dz = z - b.pos.z, d = Math.hypot(dx, dz);
    if (d > 3.2) { const k = 2.8 / d; x = b.pos.x + dx * k; z = b.pos.z + dz * k; y = b.pos.y; node = b.node; b.queue.unshift(b.pending); }
    b.hop = { fx: b.pos.x, fy: b.pos.y, fz: b.pos.z, x, y, z, node, t: 0, dur: 0.42 + Math.min(d, 3) * 0.07, h: 0.9 + Math.max(0, y - b.pos.y) };
    b.face = Math.atan2(dx, dz);
  }
  function botsUpdate(dt) {
    for (const b of bots) {
      if (!b.alive) continue;
      if (b.hop) {
        const h = b.hop; h.t += dt / h.dur;
        const k = Math.min(1, h.t);
        b.pos.set(h.fx + (h.x - h.fx) * k, h.fy + (h.y - h.fy) * k + h.h * 4 * k * (1 - k), h.fz + (h.z - h.fz) * k);
        if (k >= 1) { b.node = h.node; b.hop = null; b.p.rig.scale.set(1.15, 0.8, 1.15); }
      } else if (b.delay > 0) {
        b.delay -= dt;
      } else if (b.queue.length) {
        const i = b.queue.shift(); b.pending = i;
        const [x, z] = pointIn(st.boxes[i]);
        botHop(b, x, z, st.boxes[i].top, i);
      } else if ((b.idle -= dt) <= 0) {
        b.idle = 1.5 + R() * 3;
        if (b.node >= 0) { const [x, z] = pointIn(st.boxes[b.node]); botHop(b, x, z, st.boxes[b.node].top, b.node); b.hop.h = 0.5; }
        else if (st.phase !== 'end') b.face = Math.atan2(st.pos.x - b.pos.x, st.pos.z - b.pos.z);
      }
      // Caught by the lava: a sizzling puff and out of the round.
      if (b.pos.y < st.lavaY - 0.05 && st.lavaY > 0.05 && (!b.hop || b.hop.t > 0.8)) {
        b.alive = false; b.p.kid.visible = false; st.alive--;
        fx.emit(b.pos.x, st.lavaY + 0.4, b.pos.z, 18, 0xdddddd, 1.6, 4, -1, 1.5);
        fx.emit(b.pos.x, st.lavaY + 0.3, b.pos.z, 12, PAL.coral, 3, 5, 9, 1);
        hud();
      }
      b.p.kid.position.copy(b.pos);
      b.p.kid.rotation.y += (b.face - b.p.kid.rotation.y) * Math.min(1, dt * 8);
      b.p.rig.scale.lerp(ONE, Math.min(1, dt * 10));
      b.p.arms.rotation.z = b.hop ? Math.sin(st.t * 20) * 0.2 : 0;
    }
  }
  const ONE = new THREE.Vector3(1, 1, 1);

  // ---------- Room and round ----------
  function clearRoom() {
    for (const g of st.pieces) {
      scene.remove(g);
      g.traverse((o) => { if (o.isMesh && o.geometry !== starGeo) o.geometry.dispose(); });
    }
    if (st.roomMesh) scene.remove(st.roomMesh);
    st.pieces = []; st.stars = [];
  }
  function buildRound(roomIdx) {
    clearRoom();
    st.roomIdx = roomIdx; const room = ROOMS[roomIdx];
    st.boxes = room.boxes;
    st.roomMesh = makeRoom(THREE, mat, room); scene.add(st.roomMesh);
    for (const b of st.boxes) {
      const g = makeFurniture(THREE, mat, b); scene.add(g); st.pieces.push(g);
      if (b.kind !== 'lamp') {
        const s = new THREE.Mesh(starGeo, starMat); s.position.set(b.x, b.top + 0.8, b.z);
        scene.add(s); st.pieces.push(s); st.stars.push({ mesh: s, got: false });
      }
    }
    st.plan = roundPlan(st.wins === 0 ? 0 : st.round);
    st.stage = 0; st.phase = 'warn'; st.phaseT = st.plan.countdown;
    st.lavaY = st.lavaFrom = -0.3; st.hp = 1; st.hurtCd = 0; st.over = false; st.got = 0; st.runT = 0; st.combo = 0;
    st.pos.set(0, 0, 3.5); st.vy = 0; st.ground = -1; st.node = -1; camYaw = 0;
    bots.forEach(botPlace); st.alive = bots.length + 1;
    botsPlan();
    winEl.hidden = true;
    hud();
    goal(t('climb', Math.ceil(st.phaseT)));
  }

  // ---------- Input: stick (left half), camera swipe (right half), JUMP, keyboard ----------
  const stickEl = $('stick'), knob = $('knob');
  const inp = { id: null, ox: 0, oy: 0, x: 0, y: 0, keys: {}, camId: null, camX: 0 };
  let camYaw = 0;
  const app = $('app');
  app.addEventListener('pointerdown', (e) => {
    sfx.unlock();
    if (e.target.closest('button') || e.target.closest('.card') || e.target.closest('.panel')) return;
    if (e.clientX > innerWidth * 0.5) { inp.camId = e.pointerId; inp.camX = e.clientX; return; }
    inp.id = e.pointerId; inp.ox = e.clientX; inp.oy = e.clientY; inp.x = inp.y = 0;
    stickEl.hidden = false; app.classList.add('stick-on'); stickEl.style.left = e.clientX + 'px'; stickEl.style.top = e.clientY + 'px';
    knob.style.transform = '';
  });
  app.addEventListener('pointermove', (e) => {
    if (e.pointerId === inp.camId) { camYaw -= (e.clientX - inp.camX) * CFG.camYawSpeed; inp.camX = e.clientX; return; }
    if (e.pointerId !== inp.id) return;
    let dx = e.clientX - inp.ox, dy = e.clientY - inp.oy;
    const L = Math.hypot(dx, dy), Rr = 60;
    if (L > Rr) { dx *= Rr / L; dy *= Rr / L; }
    knob.style.transform = `translate(${dx}px,${dy}px)`;
    const m = Math.min(L, Rr) / Rr, dz = 0.12;
    const s = m < dz ? 0 : (m - dz) / (1 - dz) / (m || 1);
    inp.x = dx / Rr * s; inp.y = dy / Rr * s;
  });
  const endPtr = (e) => {
    if (e.pointerId === inp.id) { inp.id = null; inp.x = inp.y = 0; stickEl.hidden = true; app.classList.remove('stick-on'); }
    if (e.pointerId === inp.camId) inp.camId = null;
  };
  app.addEventListener('pointerup', endPtr); app.addEventListener('pointercancel', endPtr);
  const jumpBtn = $('jump');
  jumpBtn.addEventListener('pointerdown', (e) => {
    e.preventDefault(); sfx.unlock(); st.buffer = CFG.buffer; jumpBtn.classList.add('down');
  });
  const up = () => jumpBtn.classList.remove('down');
  jumpBtn.addEventListener('pointerup', up); jumpBtn.addEventListener('pointerleave', up);
  addEventListener('keydown', (e) => { sfx.unlock(); inp.keys[e.code] = true; if (e.code === 'Space') st.buffer = CFG.buffer; });
  addEventListener('keyup', (e) => { inp.keys[e.code] = false; });
  const drop = () => { inp.keys = {}; inp.id = null; inp.camId = null; inp.x = inp.y = 0; stickEl.hidden = true; app.classList.remove('stick-on'); };
  addEventListener('blur', drop);
  document.addEventListener('visibilitychange', drop);

  const winEl = $('win'), ouchEl = $('ouch'), countEl = $('count');
  // FTUE: one step per real action, hand + spotlight on the control, celebrated, skippable, saved.
  const FTUE = [
    { text: 'fMove', target: 'zone' },
    { text: 'fJump', target: 'jump' },
    { text: 'fClimb', target: null },
    { text: 'fSurvive', target: null },
  ];
  const ftueEl = $('ftue');
  function ftueShow() {
    if (st.ftue >= 4 || mode !== 'play') { ftueEl.hidden = true; return; }
    const f = FTUE[st.ftue];
    ftueEl.hidden = false; $('ftueT').textContent = t(f.text);
    ftueEl.dataset.target = f.target || 'none';
  }
  function ftueStep(n) {
    if (n <= st.ftue) return;
    st.ftue = n; save();
    if (n < 4) { sfx.star(n); const c = $('ftueT'); c.classList.remove('pop'); void c.offsetWidth; c.classList.add('pop'); }
    ftueShow();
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
    disarm();
    try { lib.deleteUserGameState(); } catch (e) { /* none */ }
    Object.assign(st, { round: 0, wins: 0, best: 0, coins: 0, mis: null, owned: ['blue'], outfit: 'blue', ftue: 0, gift: '' });
    wear('blue'); save(); $('settings').hidden = true; $('vote').hidden = true; voting = false; buildRound(0); ftueShow();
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

  // Share: 720x1080 card with a live frame and the round result; PLAY band kept clear.
  function shareCard() {
    try {
      renderer.render(scene, cam);
      const c = document.createElement('canvas'); c.width = 720; c.height = 1080;
      const x = c.getContext('2d');
      const g = x.createLinearGradient(0, 0, 0, 1080); g.addColorStop(0, '#4a7cff'); g.addColorStop(1, '#ff5a36');
      x.fillStyle = g; x.fillRect(0, 0, 720, 1080);
      const sw = cv.width, sh = cv.height, k = Math.max(640 / sw, 680 / sh);
      x.save(); x.beginPath(); x.roundRect(40, 170, 640, 680, 28); x.clip();
      x.drawImage(cv, 360 - sw * k / 2, 510 - sh * k / 2, sw * k, sh * k); x.restore();
      x.fillStyle = '#ffc83d'; x.font = '800 64px "Baloo 2", sans-serif'; x.textAlign = 'center';
      x.fillText('Floor is Lava!', 360, 120);
      x.fillStyle = '#fff'; x.font = '800 44px "Baloo 2", sans-serif';
      x.fillText($('winH').textContent + '  ' + $('winStars').textContent, 360, 910);
      return c;
    } catch (e) { return undefined; }
  }
  async function share() {
    const image = shareCard();
    const opts = { title: 'I survived the lava!', description: 'Climb the giant furniture before the lava rises!', text: 'I survived the Floor is Lava party! Can you?' };
    try { await lib.share?.({ ...opts, image }); } catch (e) { try { await lib.share?.(opts); } catch (er) { /* closed */ } }
  }
  $('share').addEventListener('click', share);
  let lastSheet = -1e9;
  $('shareGo').addEventListener('click', () => { if (performance.now() - (+$('shareSheet').dataset.openAt || 0) < 300) return; $('shareSheet').hidden = true; share(); });
  $('shareLater').addEventListener('click', () => { $('shareSheet').hidden = true; });
  $('shareSheet').addEventListener('pointerdown', (e) => { if (e.target === $('shareSheet')) { e.stopPropagation(); e.preventDefault(); $('shareSheet').hidden = true; } });

  // Room vote between rounds: the party bots vote too; auto-picks after 6 s.
  let voting = false, voteT = 0, votes = [0, 0], myVote = -1;
  function startVote() {
    voting = true; voteT = 6; votes = [0, 0]; myVote = -1;
    $('v0').classList.remove('on'); $('v1').classList.remove('on');
    openPanel($('vote'));
  }
  for (const i of [0, 1]) {
    $('v' + i).addEventListener('click', () => {
      if (myVote >= 0 || performance.now() - (+$('vote').dataset.openAt || 0) < 300) return;
      myVote = i; votes[i]++; $('v' + i).classList.add('on'); sfx.star(1); voteT = Math.min(voteT, 1.2);
    });
  }
  function voteTick(dt) {
    voteT -= dt;
    if (R() < dt * 2.2 && votes[0] + votes[1] < bots.length + (myVote >= 0 ? 1 : 0)) votes[R() < 0.5 ? 0 : 1]++;
    $('vc0').textContent = votes[0]; $('vc1').textContent = votes[1];
    $('voteT').textContent = Math.max(0, Math.ceil(voteT));
    if (voteT <= 0) {
      voting = false; $('vote').hidden = true;
      buildRound(myVote >= 0 ? myVote : votes[1] > votes[0] ? 1 : 0);
    }
  }

  $('next').addEventListener('click', () => {
    if (performance.now() - (+winEl.dataset.openAt || 0) < 300) return;
    winEl.hidden = true; startVote();
  });

  function endRound(won) {
    if (st.over) return;
    st.over = true; st.phase = 'end'; countEl.hidden = true;
    const survived = Math.round(st.runT);
    const stars = won ? starsFor(st.hp) : 0;
    const coins = won ? 20 + st.got * 5 + stars * 5 : 5 + st.got * 5 + Math.floor(survived / 6);
    st.coins += coins; st.round++;
    if (won) { st.wins++; misAdd('levels'); }
    if (survived > st.best) st.best = survived;
    save();
    if (won) {
      try { lib.haptics.play('success'); } catch (e) { /* none */ }
      sfx.win(); squash = 1.4;
      fx.emit(st.pos.x, st.pos.y + 1.2, st.pos.z, 60, PAL.gold, 5, 6, 8, 1.4);
      fx.emit(st.pos.x, st.pos.y + 1.2, st.pos.z, 40, PAL.pink, 4, 5, 8, 1.2);
      try { lib.addPlayerScoreToLeaderboard(st.wins, 5); } catch (e) { /* none */ }
    } else {
      try { lib.haptics.play('error'); } catch (e) { /* none */ }
      sfx.sizzle();
    }
    $('winH').textContent = won ? t('survived') : t('caught');
    $('winStars').textContent = won ? '★'.repeat(stars) + '☆'.repeat(3 - stars) : '';
    $('winT').textContent = won ? t('roundN', st.round) + ' · ' + t('left', st.alive) : t('lasted', survived) + ' ' + t('whyLose');
    $('winCoins').textContent = '+' + coins;
    setTimeout(() => { openPanel(winEl); }, won ? 900 : 700);
    // Peak moment: the first win and every 3rd win open a dismissible share sheet with the card.
    if (won && (st.wins === 1 || st.wins % 3 === 0) && performance.now() - lastSheet > 90000) {
      lastSheet = performance.now();
      setTimeout(() => {
        const c = shareCard(); const pv = $('sharePv'); pv.textContent = '';
        if (c) { c.style.width = '100%'; c.style.borderRadius = '12px'; pv.appendChild(c); }
        openPanel($('shareSheet'));
      }, 1700);
    }
    if (won) setTimeout(maybeGift, 2600);
    hud();
  }

  // ---------- Round clock: warn (climb!) -> rise -> hold, per stage ----------
  let lastCount = -1;
  function roundTick(dt) {
    st.phaseT -= dt;
    const stages = st.plan.stages;
    if (st.phase === 'warn') {
      const n = Math.ceil(st.phaseT);
      $('timeN').textContent = n;
      if (n <= 3 && n !== lastCount && n > 0) {
        lastCount = n; countEl.hidden = false; countEl.textContent = n;
        countEl.classList.remove('pop'); void countEl.offsetWidth; countEl.classList.add('pop'); sfx.tick?.();
        try { lib.haptics.play('tick'); } catch (e) { /* none */ }
      }
      if (st.phaseT <= 0) {
        st.phase = 'rise'; st.phaseT = CFG.rise; st.lavaFrom = st.lavaY; countEl.hidden = true; lastCount = -1;
        shake = 0.35; try { lib.haptics.play('warning'); } catch (e) { /* none */ }
      }
    } else if (st.phase === 'rise') {
      const k = 1 - clamp(st.phaseT / CFG.rise, 0, 1);
      st.lavaY = st.lavaFrom + (stages[st.stage] - st.lavaFrom) * (k * k * (3 - 2 * k));
      $('timeN').textContent = '0';
      if (st.phaseT <= 0) { st.phase = 'hold'; st.phaseT = CFG.hold; }
    } else if (st.phase === 'hold') {
      $('timeN').textContent = '0';
      if (st.phaseT <= 0) {
        if (st.stage === 0 && st.ftue === 3) ftueStep(4);
        st.stage++;
        if (st.stage >= stages.length) { endRound(true); return; }
        st.phase = 'warn'; st.phaseT = st.plan.warn; botsPlan();
      }
    }
  }

  // ---------- Hero physics on giant furniture ----------
  /** Highest box whose footprint holds (x,z) with top <= maxTop; -1 = floor. */
  function boxUnder(x, z, maxTop) {
    let best = -1, top = 0;
    for (let i = 0; i < st.boxes.length; i++) {
      const b = st.boxes[i];
      if (Math.abs(x - b.x) <= b.w / 2 + 0.15 && Math.abs(z - b.z) <= b.d / 2 + 0.15 && b.top <= maxTop && b.top > top) { best = i; top = b.top; }
    }
    return best;
  }
  /** Is (x,z) inside a box that rises more than stepUp above y? (a wall to the hero) */
  function blocked(x, z, y) {
    for (const b of st.boxes) {
      if (Math.abs(x - b.x) < b.w / 2 + 0.2 && Math.abs(z - b.z) < b.d / 2 + 0.2 && b.top > y + CFG.stepUp && (b.on || 0) < y + 1.2) return true;
    }
    return false;
  }
  const fwd = new THREE.Vector3(), right = new THREE.Vector3();
  let squash = 1, shake = 0;
  function update(dt) {
    st.t += dt;
    if (st.over) return;
    st.runT += dt;
    roundTick(dt);
    if (st.over) return;
    botsUpdate(dt);
    let mx = inp.x, my = inp.y;
    if (inp.keys.KeyA || inp.keys.ArrowLeft) mx = -1;
    if (inp.keys.KeyD || inp.keys.ArrowRight) mx = 1;
    if (inp.keys.KeyW || inp.keys.ArrowUp) my = -1;
    if (inp.keys.KeyS || inp.keys.ArrowDown) my = 1;
    // Camera-relative and 1:1 with the stick direction.
    cam.getWorldDirection(fwd); fwd.y = 0; fwd.normalize(); right.set(-fwd.z, 0, fwd.x);
    const vx = (right.x * mx - fwd.x * my) * CFG.moveSpeed, vz = (right.z * mx - fwd.z * my) * CFG.moveSpeed;
    const nx = clamp(st.pos.x + vx * dt, -17.2, 17.2), nz = clamp(st.pos.z + vz * dt, -17.2, 17.2);
    if (!blocked(nx, st.pos.z, st.pos.y)) st.pos.x = nx;
    if (!blocked(st.pos.x, nz, st.pos.y)) st.pos.z = nz;
    const moving = Math.hypot(vx, vz) > 0.1;
    if (moving) H.kid.rotation.y = Math.atan2(vx, vz);
    if (st.ftue === 0 && moving) ftueStep(1);

    st.coyote = st.ground ? CFG.coyote : st.coyote - dt;
    st.buffer -= dt;
    if (st.buffer > 0 && st.coyote > 0) {
      st.vy = CFG.jumpSpeed; st.buffer = 0; st.coyote = 0; squash = 1.3; sfx.jump();
      if (st.ftue === 1) ftueStep(2);
      misAdd('jumps');
      fx.emit(st.pos.x, st.pos.y + 0.05, st.pos.z, 8, PAL.cream, 1.6, 0.6, 3, 0.9);
    }
    st.vy = stepVertical(st.vy, dt);
    st.pos.y += st.vy * dt;
    const gi = boxUnder(st.pos.x, st.pos.z, st.pos.y + 0.5 + Math.max(0, -st.vy * dt));
    const gTop = gi >= 0 ? st.boxes[gi].top : 0;
    const wasAir = !st.ground;
    st.ground = false;
    if (st.vy <= 0 && st.pos.y <= gTop + 0.02) {
      if (wasAir && st.vy < -3) {
        squash = 0.7; sfx.land();
        try { lib.haptics.play('tap'); } catch (e) { /* none */ }
        fx.emit(st.pos.x, gTop + 0.05, st.pos.z, 12, PAL.cream, 2.4, 0.8, 4, 1);
      }
      st.pos.y = gTop; st.vy = 0; st.ground = true; st.node = gi;
      if (gi >= 0 && st.ftue === 2) ftueStep(3);
    }
    // Stars on furniture tops.
    for (const s of st.stars) {
      if (s.got) continue;
      if (s.mesh.position.distanceToSquared(tmp.set(st.pos.x, st.pos.y + 0.7, st.pos.z)) < 0.9) {
        s.got = true; s.mesh.visible = false; st.got++;
        misAdd('stars'); sfx.star(st.combo++);
        fx.emit(s.mesh.position.x, s.mesh.position.y, s.mesh.position.z, 14, PAL.gold, 2.5, 2.5, 5, 1.1);
        st.coins += 1; hud();
      }
    }
    // Lava: burns health and bounces the hero up; health at zero ends the round.
    st.hurtCd -= dt;
    if (st.pos.y < st.lavaY + 0.02) {
      if (st.hurtCd <= 0) {
        st.hp -= st.wins === 0 ? CFG.lavaHit * 0.7 : CFG.lavaHit;
        st.hurtCd = 0.45; st.vy = CFG.lavaBounce; st.flash = 0.6; ouchEl.hidden = false; shake = 0.4; sfx.sizzle(); st.combo = 0;
        try { lib.haptics.play('thud'); } catch (e) { /* none */ }
        fx.emit(st.pos.x, st.lavaY + 0.2, st.pos.z, 16, 0xdddddd, 1.5, 4, -1, 1.5);
        fx.emit(st.pos.x, st.lavaY + 0.2, st.pos.z, 14, PAL.coral, 3, 5, 9, 1);
      }
      hud();
      if (st.hp <= 0) { st.alive--; endRound(false); return; }
    }
    st.flash -= dt; if (st.flash <= 0) ouchEl.hidden = true;
    // Guidance: next hop toward a spot above the coming lava.
    const minTop = st.plan.stages[Math.min(st.stage, st.plan.stages.length - 1)] + 0.25;
    const r = route(st.boxes, st.node, minTop);
    st.safe = !!r && r.length === 0 && st.ground;
    st.nextBox = r && r.length ? r[0] : -1;
    if (st.phase === 'warn') goal(st.safe ? t('safe') : t('climb', Math.ceil(st.phaseT)));
    else goal(st.safe ? t('safe') : t('rising2'));
    // Hero life: walk swing, arms up in the air, squash recovery.
    const sw = st.ground && moving ? Math.sin(st.t * 14) * 0.7 : 0;
    const air = st.ground ? 0 : -2.4;
    H.limbs[0].rotation.x = air || sw; H.limbs[1].rotation.x = air || -sw;
    H.limbs[2].rotation.x = -sw; H.limbs[3].rotation.x = sw;
  }
  const tmp = new THREE.Vector3();

  // Stuck detector: no move and not safe for 8 s shows a labelled, animated hint; 16 s rings JUMP.
  const stuckEl = $('stuckHint');
  let idleT = 0;
  const unstick = () => { idleT = 0; stuckEl.hidden = true; jumpBtn.classList.remove('beckon'); };
  app.addEventListener('pointerdown', unstick, true);
  addEventListener('keydown', unstick, true);
  function stuckTick(dt) {
    if (st.over || st.safe) { unstick(); return; }
    idleT += dt;
    if (idleT > 8 && stuckEl.hidden) { stuckEl.hidden = false; $('stuckT').textContent = t('fClimb'); }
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

  const PANELS = [$('shareSheet'), $('ward'), $('mis'), $('settings'), $('gift'), $('vote'), winEl];
  const camPos = new THREE.Vector3(), look = new THREE.Vector3();
  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.1, (now - last) / 1000); last = now;
    const busy = PANELS.some((p) => !p.hidden);
    app.classList.toggle('busy', busy);
    if (voting) voteTick(dt);
    if (mode === 'play' && !busy) { update(dt); stuckTick(dt); adapt(dt); }
    H.kid.position.copy(st.pos);
    squash += (1 - squash) * Math.min(1, dt * 12);
    H.rig.scale.set(1 / Math.sqrt(squash), squash, 1 / Math.sqrt(squash));
    lava.position.y = st.lavaY; lava.material.uniforms.t.value = st.t;
    lavaLight.position.set(st.pos.x, st.lavaY + 1.6, st.pos.z);
    for (const s of st.stars) if (!s.got) { s.mesh.rotation.y += dt * 2.5; }
    // Guide: a gold arrow floats beside the hero and points at the next hop; a ring pulses on it.
    const nb = st.over ? -1 : st.nextBox;
    arrow.visible = beacon.visible = nb >= 0;
    if (nb >= 0) {
      const b = st.boxes[nb];
      look.set(b.x - st.pos.x, b.top - st.pos.y, b.z - st.pos.z);
      const d = Math.hypot(look.x, look.z) || 1;
      arrow.position.set(st.pos.x + look.x / d * 1.3, st.pos.y + 1.0 + Math.sin(st.t * 6) * 0.08, st.pos.z + look.z / d * 1.3);
      arrow.lookAt(b.x, b.top + 0.3, b.z);
      beacon.position.set(b.x, b.top + 0.04, b.z);
      const p = 1 + (st.t * 1.5 % 1) * 0.8; beacon.scale.set(p, p, p); beacon.material.opacity = 0.9 - (st.t * 1.5 % 1) * 0.7;
    }
    fx.update(dt);
    shake = Math.max(0, shake - dt);
    const tr = shake * shake * 0.6;
    camPos.set(st.pos.x + Math.sin(camYaw) * CFG.camDist, st.pos.y + CFG.camHeight, st.pos.z + Math.cos(camYaw) * CFG.camDist);
    camPos.x = clamp(camPos.x, -17.4, 17.4); camPos.z = clamp(camPos.z, -17.4, 17.4);
    cam.position.lerp(camPos, Math.min(1, dt * 6));
    cam.position.x += (Math.random() - 0.5) * tr; cam.position.y += (Math.random() - 0.5) * tr;
    cam.lookAt(st.pos.x, st.pos.y + 1.1, st.pos.z);
    renderer.render(scene, cam);
    requestAnimationFrame(frame);
  }
  applyStrings();
  $('ouch').textContent = t('ouch');
  await load();
  wear(st.outfit);
  buildRound(0);
  ftueShow();
  setTimeout(maybeGift, 1500);
  cam.position.set(st.pos.x, st.pos.y + CFG.camHeight, st.pos.z + CFG.camDist);
  requestAnimationFrame(frame);
  // dev:start
  window.__game = st;
  st.fail = () => endRound(false);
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
