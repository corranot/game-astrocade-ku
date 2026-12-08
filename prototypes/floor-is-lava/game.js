/**
 * Floor is Lava: Pajama Party Jump! — M1 greybox.
 * Jump across furniture to the trophy before the lava rises. Floating joystick (left side),
 * JUMP button (right). Touching lava = cartoon "OUCH" hop and respawn on the last cushion.
 * Level 1 cannot fail (no rising lava). Art, VFX, audio, FTUE come in later milestones.
 */
import { CFG, LEVELS } from './config.js';

const THREE_URL = 'https://cdnjs.cloudflare.com/ajax/libs/three.js/0.187.0/three.module.min.js';
let started = false;

/** Clamp helper. */
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/** Pure step of vertical speed (falls faster than it rises), exported for tests. */
export function stepVertical(vy, dt, c = CFG) {
  return vy - (vy > 0 ? c.gravityUp : c.gravityDown) * dt;
}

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

  const cv = document.getElementById('cv');
  const renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: false, powerPreference: 'high-performance', alpha: false, stencil: false });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.5));
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x2b2350);
  scene.fog = new THREE.Fog(0x2b2350, 18, 40);
  const cam = new THREE.PerspectiveCamera(55, 1, 1.5, 60);
  scene.add(new THREE.HemisphereLight(0xffe8c2, 0x2b2350, 1.1));
  const sun = new THREE.DirectionalLight(0xffd9a0, 1.4); sun.position.set(4, 10, 6); scene.add(sun);
  const lavaLight = new THREE.PointLight(0xff5a36, 30, 14); scene.add(lavaLight);

  function fit() {
    const w = cv.clientWidth, h = cv.clientHeight;
    renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix();
  }
  new ResizeObserver(fit).observe(cv); fit();

  const lava = new THREE.Mesh(new THREE.PlaneGeometry(80, 80),
    new THREE.MeshLambertMaterial({ color: 0xff5a36, emissive: 0xff3d1f, emissiveIntensity: 0.8 }));
  lava.rotation.x = -Math.PI / 2; scene.add(lava);

  const hero = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.32, 0.45, 4, 12), new THREE.MeshLambertMaterial({ color: 0x4a6cf7 }));
  body.position.y = 0.55; hero.add(body);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.3, 16, 12), new THREE.MeshLambertMaterial({ color: 0xffe8c2 }));
  head.position.y = 1.15; hero.add(head);
  scene.add(hero);

  const trophy = new THREE.Mesh(new THREE.TorusKnotGeometry(0.28, 0.09, 48, 8),
    new THREE.MeshLambertMaterial({ color: 0xffc83d, emissive: 0x664400 }));
  scene.add(trophy);

  const st = { lvl: 0, plats: [], meshes: [], pos: new THREE.Vector3(), vy: 0, ground: -1, lastSafe: 0,
    coyote: 0, buffer: 0, lavaY: CFG.lavaStartY, lavaOn: false, won: false, ouch: 0, t: 0 };

  async function load() {
    try {
      const r = await lib.getUserGameState();
      if (r && r.state && r.state.lvl != null) st.lvl = clamp(r.state.lvl, 0, LEVELS.length - 1);
    } catch (e) { /* fresh save */ }
  }
  function save() { try { lib.saveUserGameState({ lvl: st.lvl }); } catch (e) { /* offline */ } }

  const goalEl = document.getElementById('goal');
  function goal(t) { goalEl.textContent = t; }

  function respawn() {
    const p = st.plats[st.lastSafe];
    st.pos.set(p.x, p.top, p.z); st.vy = 0; st.ground = st.lastSafe;
  }
  function buildLevel() {
    for (const m of st.meshes) { scene.remove(m); m.geometry.dispose(); m.material.dispose(); }
    st.meshes = []; st.plats = [];
    for (const [x, z, w, d, h, c] of LEVELS[st.lvl].plats) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h + 2, d), new THREE.MeshLambertMaterial({ color: c }));
      m.position.set(x, h / 2 - 1, z); scene.add(m); st.meshes.push(m);
      st.plats.push({ x, z, w, d, top: h });
    }
    const last = st.plats[st.plats.length - 1];
    trophy.position.set(last.x, last.top + 0.7, last.z);
    st.lastSafe = 0; st.lavaY = CFG.lavaStartY; st.lavaOn = false; st.won = false;
    respawn();
    document.getElementById('lvl').textContent = 'Level ' + (st.lvl + 1);
    goal("Don't touch the lava!");
  }

  // Input: floating stick on the left side, JUMP button, keyboard.
  const stickEl = document.getElementById('stick'), knob = document.getElementById('knob');
  const inp = { id: null, ox: 0, oy: 0, x: 0, y: 0, keys: {} };
  const app = document.getElementById('app');
  app.addEventListener('pointerdown', (e) => {
    if (e.target.closest('button') || e.clientX > innerWidth * 0.55) return;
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
  const jumpBtn = document.getElementById('jump');
  jumpBtn.addEventListener('pointerdown', (e) => {
    e.preventDefault(); st.buffer = CFG.buffer; jumpBtn.classList.add('down');
    try { lib.haptics.play('tick'); } catch (er) { /* no haptics */ }
  });
  const up = () => jumpBtn.classList.remove('down');
  jumpBtn.addEventListener('pointerup', up); jumpBtn.addEventListener('pointerleave', up);
  addEventListener('keydown', (e) => { inp.keys[e.code] = true; if (e.code === 'Space') st.buffer = CFG.buffer; });
  addEventListener('keyup', (e) => { inp.keys[e.code] = false; });
  addEventListener('blur', () => { inp.keys = {}; inp.id = null; inp.x = inp.y = 0; stickEl.hidden = true; });

  const winEl = document.getElementById('win'), ouchEl = document.getElementById('ouch');
  document.getElementById('next').addEventListener('click', () => {
    winEl.hidden = true; st.lvl = (st.lvl + 1) % LEVELS.length; save(); buildLevel();
  });

  function platUnder(x, z) {
    let best = -1, top = -Infinity;
    st.plats.forEach((p, i) => {
      if (Math.abs(x - p.x) <= p.w / 2 + 0.2 && Math.abs(z - p.z) <= p.d / 2 + 0.2 && p.top > top) { best = i; top = p.top; }
    });
    return best;
  }
  function win() {
    st.won = true;
    try { lib.haptics.play('success'); } catch (e) { /* no haptics */ }
    document.getElementById('winT').textContent = 'Level ' + (st.lvl + 1) + ' cleared!';
    winEl.hidden = false;
    try { lib.addPlayerScoreToLeaderboard(st.lvl + 1); } catch (e) { /* no board */ }
  }

  const fwd = new THREE.Vector3(), right = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1);
  function update(dt) {
    st.t += dt;
    if (st.won) return;
    if (st.ouch > 0) { st.ouch -= dt; if (st.ouch <= 0) { ouchEl.hidden = true; respawn(); } return; }
    let mx = inp.x, my = inp.y;
    if (inp.keys.KeyA || inp.keys.ArrowLeft) mx = -1;
    if (inp.keys.KeyD || inp.keys.ArrowRight) mx = 1;
    if (inp.keys.KeyW || inp.keys.ArrowUp) my = -1;
    if (inp.keys.KeyS || inp.keys.ArrowDown) my = 1;
    // Camera-relative, 1:1 with the stick direction.
    cam.getWorldDirection(fwd); fwd.y = 0; fwd.normalize(); right.set(-fwd.z, 0, fwd.x);
    const vx = (right.x * mx - fwd.x * my) * CFG.moveSpeed, vz = (right.z * mx - fwd.z * my) * CFG.moveSpeed;
    const nx = st.pos.x + vx * dt, nz = st.pos.z + vz * dt;
    const wi = platUnder(nx, nz);
    if (wi < 0 || st.plats[wi].top <= st.pos.y + 0.05) { st.pos.x = nx; st.pos.z = nz; }
    if (Math.hypot(vx, vz) > 0.1) hero.rotation.y = Math.atan2(vx, vz);

    st.coyote = st.ground >= 0 ? CFG.coyote : st.coyote - dt;
    st.buffer -= dt;
    if (st.buffer > 0 && st.coyote > 0) { st.vy = CFG.jumpSpeed; st.buffer = 0; st.coyote = 0; }
    st.vy = stepVertical(st.vy, dt);
    st.pos.y += st.vy * dt;
    const gi = platUnder(st.pos.x, st.pos.z);
    st.ground = -1;
    if (gi >= 0 && st.vy <= 0 && st.pos.y <= st.plats[gi].top && st.pos.y > st.plats[gi].top - 0.6) {
      if (st.vy < -3) { body.scale.set(1.25, 0.75, 1.25); try { lib.haptics.play('tap'); } catch (e) { /* none */ } }
      st.pos.y = st.plats[gi].top; st.vy = 0; st.ground = gi;
      if (gi > st.lastSafe) st.lastSafe = gi;
      if (gi >= 1 && !st.lavaOn && LEVELS[st.lvl].lavaRise > 0) { st.lavaOn = true; goal('The lava is rising! Jump to the trophy!'); }
      if (gi === st.plats.length - 1) { win(); return; }
    }
    if (st.lavaOn) st.lavaY += LEVELS[st.lvl].lavaRise * dt;
    // Lava never rises past the current safe cushion: no unfair death.
    st.lavaY = Math.min(st.lavaY, st.plats[st.lastSafe].top - 0.3);
    if (st.pos.y < st.lavaY + 0.05) {
      st.ouch = 0.9; ouchEl.hidden = false;
      try { lib.haptics.play('thud'); } catch (e) { /* none */ }
    }
    body.scale.lerp(one, Math.min(1, dt * 12));
  }

  const camPos = new THREE.Vector3();
  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.11, (now - last) / 1000); last = now;
    if (mode === 'play') update(dt);
    hero.position.copy(st.pos);
    lava.position.y = st.lavaY;
    lavaLight.position.set(st.pos.x, st.lavaY + 1.5, st.pos.z);
    trophy.rotation.y += dt * 2;
    camPos.set(st.pos.x, st.pos.y + CFG.camHeight, st.pos.z + CFG.camDist);
    cam.position.lerp(camPos, Math.min(1, dt * 5));
    cam.lookAt(st.pos.x, st.pos.y + 0.8, st.pos.z - 2);
    renderer.render(scene, cam);
    requestAnimationFrame(frame);
  }
  await load();
  buildLevel();
  cam.position.set(st.pos.x, st.pos.y + CFG.camHeight, st.pos.z + CFG.camDist);
  requestAnimationFrame(frame);
  // dev:start
  window.__game = st;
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
