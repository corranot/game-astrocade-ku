// PROTOTYPE - NOT FOR PRODUCTION
// Mow Mow Meadow: the game loop. Gardens are stacked northward along a lane; the kart drives with one thumb, the
// deck cuts the mask of the garden it is in, bales pop, the grass hides friends, toys, coins and a gift, and the
// gate opens at 90%. Rules live in logic.js, tuning and strings in game_config.json.
import * as L from './logic.js';
import { createWorld, dressGarden, lanePiece } from './world.js';
import { createLawn } from './lawn.js';
import { buildBuzzy } from './buzzy.js';
import { createLife } from './life.js';
import { createToys } from './toys.js';
import { createFx, createDirector } from './fx.js';
import { createAudio } from './audio.js';
import { createUI, ICONS, fmt } from './ui.js';
import * as Cast from './cast.js';
import * as Kit from './kit.js';
import { openAlbum, openShop } from './sheets.js';
import { createRestore } from './restore.js';

const LANE_M = 10, LANE_HALF_W = 3.4, PAD_R = 0.95;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t, ease = (t) => t * t * (3 - 2 * t);
const LANGS = ['en', 'ar', 'es', 'vi', 'hi', 'bn', 'id'];
// the first garden's layout is worked out while the 3D library is still on its way, so the first picture comes sooner
let early = null;
if (!window.THREE && window.gameConfig) { try { const src = JSON.stringify(window.gameConfig), c = JSON.parse(src); early = { src, seed: c.seed, g: L.makeGarden(c, 0, c.seed) }; } catch (e) { early = null; } }

/** Starts the game in mode 'play' or 'edit' (edit: the living garden with Buzzy mowing by itself, no input, no save). Returns { destroy }. */
export function run(mode = 'play') {
  if (window.__mm) { try { window.__mm.destroy(); } catch (e) { console.warn('previous run', e); } }
  if (!window.THREE) {
    const again = () => { removeEventListener('three-ready', again); window.__mm = run(mode); };
    addEventListener('three-ready', again);
    const wait = { destroy() { removeEventListener('three-ready', again); if (window.__mm === wait) window.__mm = null; } };
    window.__mm = wait; return wait;
  }
  const cfgSrc = JSON.stringify(window.gameConfig || {}), cfg = JSON.parse(cfgSrc); // a copy: the host's config is never written
  const hasLib = typeof lib !== 'undefined', play = mode === 'play', root = document.getElementById('app'), qs = new URLSearchParams(location.search);
  if (hasLib && lib.showGameParameters) lib.showGameParameters({ name: 'Mow Mow Meadow', params: {
    'Mower speed': { key: 'upgrades.engine.from', type: 'slider', min: 2, max: 5, step: 0.1 },
    'Deck width': { key: 'upgrades.deck.from', type: 'slider', min: 0.8, max: 2, step: 0.1 },
    'Grass height': { key: 'lawn.tallM', type: 'slider', min: 0.3, max: 0.8, step: 0.05 },
    'Camera distance': { key: 'camera.dist.0', type: 'slider', min: 10, max: 20, step: 0.5 },
  } });
  root.innerHTML = '<canvas id="cv"></canvas>'; root.classList.remove('live');
  const canvas = root.querySelector('#cv');
  let world;
  try { world = createWorld(canvas, cfg, { keep: qs.has('keep') }); } catch (e) { console.warn('webgl', e); window.__load && window.__load.fail('GL'); return { destroy() {} }; }
  const THREE = window.THREE, dead = { v: false }, offs = [], timers = new Set();
  const on = (el, ev, fn, opt) => { el.addEventListener(ev, fn, opt); offs.push(() => el.removeEventListener(ev, fn, opt)); };
  const later = (fn, ms) => { const id = setTimeout(() => { timers.delete(id); if (!dead.v) fn(); }, ms); timers.add(id); };
  /** Runs fn after `secs` of game time (a stage change waits on the game clock, so slow motion and a hidden tab hold it too). */
  const after = (secs, fn) => S.ents.push({ t: 0, step(dt) { this.t += dt; if (this.t < secs) return true; fn(); return false; } });
  const calm = () => S.save.calm || (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);

  // ---- state
  const S = { save: L.newSave(cfg), slots: new Map(), cuts: {}, cur: 0, kart: { x: 0, z: 0, ang: 0, vx: 0, vz: 0, speed: 0, turn: 0 }, flow: L.newFlow(), t: 0, stick: { on: false, id: -1, ox: 0, oy: 0, sx: 0, sy: 0, dx: 0, dz: 0, mag: 0, moved: 0, t0: 0 }, keys: {}, cutting: 0, fresh: 0, frames: 0, ms: 16, slow: 0, fast: 0,
    shown: 0, squash: 1, pull: 0, glance: 0, bootQ: [], bale: { m2: 0, fs: 0, wet: 0 }, bales: [], ents: [], riders: [], noProg: 0, guide: null, guideT: 0, m2Note: 0, lastReward: 0, scale: 1, loaded: false, late: false, dirty: false, saveT: 0, moved: 0, puffT: 0, idle: 0, firstBale: false, hat: null, orn: null, touched: false, events: [], milestone: 0, pads: [], sheet: null, clock: { last: 0, kinds: {} } };
  // the Garden of the Day is one more garden at the far end of the lane, new each day; the lane map opens it early
  const today = L.ymdOf(new Date()), DAILY = cfg.gardens.length; cfg.gardens.push(L.dailyRecipe(cfg, today));
  const dOf = (n) => (cfg.gardens[n].daily ? cfg.gardens[n].district : L.districtOf(n)), nbOf = (n) => cfg.gardens[n].nb || cfg.gardens[n].id;
  const zSouth = []; { let z = 0; for (let n = 0; n < cfg.gardens.length; n++) { zSouth.push(z); z -= cfg.gardens[n].d + LANE_M; } }
  let lang = 'en';
  const T = (k) => (cfg.strings[lang] && cfg.strings[lang][k]) || (cfg.strings.en && cfg.strings.en[k]) || k;
  function detectLang() { if (S.save.lang && LANGS.includes(S.save.lang)) return S.save.lang; for (const l of navigator.languages || [navigator.language || 'en']) { const c = String(l).slice(0, 2).toLowerCase(); if (LANGS.includes(c)) return c; } return 'en'; }
  function setLang() { lang = detectLang(); ui.setDir(lang === 'ar'); ui.setText(T); }
  /** A short message chip under the top row: an icon (or a picture) and one line of words. */
  const say = (icon, text, secs = 2.6) => { const c = ui.chip(`${icon}<span></span>`, secs); c.querySelector('span').textContent = text; return c; };

  const fx = createFx(world, cfg), audio = createAudio(cfg);
  const director = createDirector(cfg, { calm, sting() { S.dragSince = 0; } });
  const RS = cfg.restore, isRest = (n) => !!(RS && cfg.gardens[n] && cfg.gardens[n].restore), restOpen = (n) => !isRest(n) || S.save.rest.st >= L.REST_OPEN, RK = (i) => RS.stages[i].k;
  const A = cfg.alive, CL = cfg.cine.len, rnd = Math.random, between = (r) => r[0] + rnd() * (r[1] - r[0]); // effects and acting only: never the rules
  const ui = createUI(root, cfg, {
    mute() { S.save.mute = !S.save.mute; audio.setMute(S.save.mute); ui.setMute(S.save.mute); audio.unlock(); audio.sfx('click'); persist(); },
    album() { audio.sfx('rustle'); ui.dot('album', false); S.newAlbum = false; openAlbum(G); if (S.save.ftue === 6) ftueNext(7); },
    shop() { audio.sfx('rustle'); ui.dot('shop', false); openShop(G); },
    gift() { tapGift(); },
    skip() { S.save.ftueDone = true; ui.showSkip(false); ui.spot(null); audio.sfx('click'); persist(); },
    click() { audio.sfx('click'); },
    sheet(name, open) { S.sheet = open ? name : null; audio.setMenu(open); if (!open) audio.sfx('rustle'); if (!open && S.next && ui.receiptOpen() && !ui.dailyOpen()) slip(cur(), true); },
  });
  setLang();

  // ---- the lane: gardens, pads, neighbours
  /** Builds (once) garden n: its data, lawn, dressing and neighbour, north of the one before it. */
  function slot(n) {
    if (S.slots.has(n)) return S.slots.get(n);
    const seed = cfg.seed + n * 7919 + (n === DAILY ? today : 0) + (S.replay && S.replay[n] ? S.replay[n] * 31 : 0), pre = n === 0 && early && early.seed === seed && early.src === cfgSrc ? early.g : null; if (pre) early = null;
    const rec = cfg.gardens[n], g = pre || L.makeGarden(cfg, n, seed), ox = -rec.w / 2, oz = zSouth[n] - rec.d, d = dOf(n), sr = S.save.gardens[n];
    // the restoration garden: its spots per tool stage, the untouched lawn (for the before picture) and the fence gaps
    const rs = isRest(n) ? [0, 1, 2, 3, 4, 5].map((i) => (i ? L.restSpots(cfg, g, i) : null)) : null, raw = g.mask.slice(); // every garden keeps its untouched lawn for the before picture
    if (rs) g.gaps = rs[RS.stages.findIndex((q) => q.k === 'fix')].map((p) => ({ side: p.side, z: p.z, h: RS.gapHalfM }));
    if (S.cuts[n]) L.unpackCut(g, S.cuts[n]); else if (sr && sr.stars > 0 && !(S.replay && S.replay[n])) L.unpackCut(g, '0.' + g.grassCount.toString(36)); // finished earlier: shown mown
    for (const f of g.finds) if (cellCut(g, f.x, f.z)) f.found = true;
    const tint = TINTS[S.save.use.tint], pal = tint ? [cfg.districts[d].grass[0], cfg.districts[d].grass[1], tint[0], tint[1]] : cfg.districts[d].grass;
    const lawn = createLawn(THREE, g, cfg, ox, oz, pal, world.tier, L.rng(g.seed + 99), cfg.districts[d].bladeH); world.scene.add(lawn.group);
    const dress = dressGarden(world, g, ox, oz, cfg, d), lane = lanePiece(world, 0, oz, oz - LANE_M, cfg.districts[d]);
    if (S.frames > 0) dress.finish(); else S.bootQ.push(() => dress.finish()); // the first picture comes first; scenery outside the fence follows a frame later
    const nb = Cast.buildNeighbour(world, nbOf(n)); nb.group.position.set(4.05, 0, oz - 1.3); nb.group.rotation.y = -0.35; world.scene.add(nb.group);
    const st = L.starsFor(cfg, g), open = st > 0 && restOpen(n), s = { n, g, ox, oz, lawn, dress, lane, nb, nbMode: 'wave', nbT: 0, nbFor: 3, nbNext: 5, gateOpen: open, gateT: open ? 1 : 0, stars: st, grow: 1, bloom: open && S.cuts[n] ? 1.2 : -1, finale: open && !!S.cuts[n], pads: [], box: null };
    if (open) dress.gate.set(1);
    if (n < cfg.gardens.length - 1) for (const [i, kind] of ['deck', 'engine', 'baler'].entries()) { const p = Cast.buildPad(world, kind); p.x = i === 1 ? 2.2 : -2.2; p.z = oz - 3 - i * 2; p.group.position.set(p.x, 0, p.z); p.t = 0; p.setFill(0); world.scene.add(p.group); s.pads.push(p); }
    s.toys = createToys(toyCtx, s);
    s.raw = raw; if (rs) { s.spots = rs; s.layers = rs.map((q, i) => (i && RS.stages[i].cover ? layerFor(g, i) : null)); s.rest = createRestore(world, cfg, s, cfg.districts[d], rs, s.layers); s.rest.show(S.save.rest.st, S.save.rest.got); if (S.save.rest.st >= L.REST_OPEN) s.visitors = visitorsIn(s, false); }
    S.slots.set(n, s); return s;
  }
  function drop(n) {
    const s = S.slots.get(n); if (!s) return; S.cuts[n] = L.packCut(s.g);
    for (const b of S.bales.filter((q) => q.n === n)) collect(b, true);
    if (s.party) { for (const m of [...s.party.nbs, ...s.party.pals]) { world.scene.remove(m.group); disposeTree(m.group); } world.scene.remove(s.party.bunting); s.party.bunting.geometry.dispose(); }
    s.toys.dispose(); world.scene.remove(s.lawn.group, s.lane, s.nb.group); s.lawn.dispose(); s.dress.dispose(); s.lane.geometry.dispose(); disposeTree(s.nb.group);
    for (const p of s.pads) { world.scene.remove(p.group); disposeTree(p.group); } if (s.box) { world.scene.remove(s.box.group); disposeTree(s.box.group); }
    if (s.rest) s.rest.dispose(); for (const v of s.visitors || []) { world.scene.remove(v.m.group); disposeTree(v.m.group); }
    S.slots.delete(n);
  }
  const disposeTree = (o) => o.traverse((m) => { if (m.geometry) m.geometry.dispose(); if (m.material && m.material.userData.own) m.material.dispose(); });
  const cellCut = (g, x, z) => { const c = clamp(Math.floor(x / g.cell), 0, g.cols - 1), r = clamp(Math.floor(z / g.cell), 0, g.rows - 1); return g.mask[(r * g.cols + c) * 4] === L.H.CUT && g.mask[(r * g.cols + c) * 4 + 3] > 0; };
  /** Cuts a small round of grass at a garden-local point (a sheep's bite). Returns the cells cut; the grass feeds the bale. */
  function cutAt(s, lx, lz, w, px = lx, pz = lz) {
    const c = L.cutSweep(cfg, s.g, px, pz, lx, lz, px === lx && pz === lz ? 0 : Math.atan2(px - lx, pz - lz), w, 0); if (c.rect) s.lawn.dirty();
    if (c.cut > 0) { for (const f of s.g.finds) if (!f.found && cellCut(s.g, f.x, f.z)) reveal(s, f); const m2 = c.cut * s.g.cell * s.g.cell; S.save.m2 += m2; S.bale.m2 += m2; if (s === cur()) { const st = L.starsFor(cfg, s.g); for (let k = s.stars + 1; k <= st; k++) { s.stars = k; onStar(s, k); } ui.setProgress(L.coverage(s.g), L.percent(s.g), s.stars); } }
    return c.cut;
  }
  const toyCtx = { world, cfg, L, fx, audio, S, award: (...a) => award(...a), reward: (k) => reward(k), reveal: (s, f) => reveal(s, f), cellCut: (g, x, z) => cellCut(g, x, z), cutAt, reach: () => L.baleReach(cfg, S.save.up.baler) };
  const TRAILS = { petals: ['petal'], daisies: ['petal', '#f1e6cf'], leaves: ['leaf'], bubbles: ['drop', '#c4e8f5'], stars: ['spark'], hearts: ['petal', '#e2533c'] };
  const TINTS = { classic: null, mint: ['#9fd8a8', '#7cc08e'], clover: ['#7fc86a', '#5fae52'], goldtip: ['#b5cc5a', '#8fb04a'], lilac: ['#a8c898', '#8fb0a8'], sunset: ['#c8c070', '#a8a058'] };

  // a hidden frame-rate readout: five quick taps on the progress bar show or hide it (frames per second, the slowest frame of the last second, the quality tier)
  const perf = { on: false, n: 0, sum: 0, worst: 0, taps: [], el: null };
  if (play) { ui.E.prog.style.pointerEvents = 'auto'; const onTap = () => { const now = performance.now(); perf.taps = perf.taps.filter((t) => now - t < 2000); perf.taps.push(now); if (perf.taps.length < 5) return; perf.taps = []; perf.on = !perf.on;
    if (!perf.el) { perf.el = document.createElement('div'); perf.el.className = 'chip paper'; perf.el.style.cssText = 'position:absolute;inset:auto;height:auto;padding:calc(var(--u)*12) calc(var(--u)*16);left:calc(var(--m));bottom:calc(var(--m));pointer-events:none;font-variant-numeric:tabular-nums'; ui.el.appendChild(perf.el); }
    perf.el.textContent = '… fps'; perf.el.style.display = perf.on ? '' : 'none'; perf.n = 0; perf.sum = 0; perf.worst = 0; }; ui.E.prog.addEventListener('pointerdown', onTap); offs.push(() => ui.E.prog.removeEventListener('pointerdown', onTap)); }
  // at dusk a soft warm glow travels with Buzzy, so the hero always reads against the dark grass
  const heroGlow = (() => { const q = new THREE.PlaneGeometry(cfg.comfort.heroGlowM, cfg.comfort.heroGlowM), uv = q.getAttribute('uv'), col = new Float32Array(uv.count * 3); for (let i = 0; i < uv.count; i++) { col[i * 3] = uv.getX(i); col[i * 3 + 1] = uv.getY(i); } q.setAttribute('color', new THREE.BufferAttribute(col, 3)); const mat = world.M.pool.clone(); mat.uniforms.uK.value = cfg.comfort.heroGlowK; const m = new THREE.Mesh(q, mat); m.rotation.x = -Math.PI / 2; m.renderOrder = 3; m.visible = false; world.scene.add(m); return m; })();
  const southLane = lanePiece(world, 0, 4.4, 0.6, cfg.districts[0]); // the way in to the first garden
  const buzzy = buildBuzzy(world, { paint: S.save.use.paint, lazy: true }); S.bootQ.push(() => { buzzy.seat(); wear(S.save.wear); }); world.scene.add(buzzy.group);
  const deckW = () => L.upValue(cfg, 'deck', S.save.up.deck), topSpeed = () => L.upValue(cfg, 'engine', S.save.up.engine) * (S.flow.v >= 1 ? cfg.flow.speedMul : 1) * (S.away ? cfg.cine.awaySpeedK : 1); // Buzzy crawls while the camera looks elsewhere
  const cur = () => S.slots.get(S.cur), rec = (n) => S.save.gardens[n] || (S.save.gardens[n] = { stars: 0, best: 0, rib: [] });
  /** Nilo and Buzzy act: a short move by name (see buzzy.act). `gap` seconds must pass before the same move plays again. */
  const acted = {};
  function act(name, len = 1, gap = 0) { if (gap && S.t - (acted[name] ?? -99) < gap) return; acted[name] = S.t; buzzy.act(name, len); if (name === 'cheer' || name === 'fist') fx.burst('spark', S.kart.x, 2.1, S.kart.z, 5, { spread: 0.35 }); if (name === 'wow') fx.ring(S.kart.x, S.kart.z, '#fff1d6', 0.3, 1.5, 0.35, 0.5); }
  /** Nilo (and Buzzy's eye-lamps) look at a world point for a moment. */
  function lookAt(x, z, secs = 1.2) { S.look = { x, z, t: secs }; }
  /** The garden's neighbour does a short move ('wave', 'cheer', 'clap', 'jump'), then goes back to watching. */
  function nbDo(s, mode, secs) { if (!s || s.nbMode === 'run' || s.nbMode === 'dance') return; s.nbMode = mode; s.nbT = 0; s.nbFor = secs; }
  const nearNb = (s, m = 11) => Math.hypot(s.nb.group.position.x - S.kart.x, s.nb.group.position.z - S.kart.z) < m;
  /**
   * For a beat that shows a place together with Buzzy: the camera swings round behind Buzzy so the place stands above
   * the hero in the tall frame, aims between the two and backs off until both fit.
   */
  const withHero = (x, z, k = 0.45, min = 0.8, max = 1.9) => { const dx = S.kart.x - x, dz = S.kart.z - z, far = Math.hypot(dx, dz), turn = far > 1.5 ? Math.atan2(dx, dz) - world.yaw : 0; return { at: () => ({ x: lerp(x, S.kart.x, k), z: lerp(z, S.kart.z, k) }), dist: clamp(far * 1.3 + 4, camDist() * min, camDist() * max), yaw: clamp(Math.atan2(Math.sin(turn), Math.cos(turn)), -1.3, 1.3) }; };
  // ---- cinematic shots: a free camera on keyframes [u, from, to]; a point may be a function, so a shot can follow what moves
  const P3 = (v) => (typeof v === 'function' ? v() : v);
  const shots = (ks) => (u) => { let i = 0; while (i < ks.length - 2 && u >= ks[i + 1][0]) i++; const a = ks[i], b = ks[i + 1], e = clamp((u - a[0]) / Math.max(1e-4, b[0] - a[0]), 0, 1), k = e * e * (3 - 2 * e), e2 = Math.min(1, e * 1.7), k2 = e2 * e2 * (3 - 2 * e2), f0 = P3(a[1]), f1 = P3(b[1]), t0 = P3(a[2]), t1 = P3(b[2]); return { from: [lerp(f0[0], f1[0], k), lerp(f0[1], f1[1], k), lerp(f0[2], f1[2], k)], to: [lerp(t0[0], t1[0], k2), lerp(t0[1], t1[1], k2), lerp(t0[2], t1[2], k2)] }; }; // the look leads the move: the camera finds its next subject first, then travels to it
  /** A camera point `front` metres ahead of Buzzy, `side` metres to one side and `up` high. It uses a heading that follows Buzzy slowly, so steering during a beat does not whip the camera round. */
  const heroCam = (front, side, up, yaw = 0) => () => { const k = S.kart, a = (S.cineAng ?? k.ang) + yaw, fx = -Math.sin(a), fz = -Math.cos(a), f = Math.max(1, (deckW() + 0.6) / 1.8), F = front * f, Sd = side * f; return [k.x + fx * F - fz * Sd, up * (1 + (f - 1) * 0.5), k.z + fz * F + fx * Sd]; }; // a wider deck moves the camera back, so Buzzy is never cropped
  /** A point on Buzzy `h` high and `ahead` metres in front, for a camera to look at. */
  const heroAim = (h = 1, ahead = 0) => () => { const k = S.kart, a = S.cineAng ?? k.ang; return [k.x - Math.sin(a) * ahead, h, k.z - Math.cos(a) * ahead]; };
  const nearHero = (x, z, m = 7) => Math.hypot(x - S.kart.x, z - S.kart.z) < m; // a find far from Buzzy (a sheep's bite) gets no camera beat
  /** The friends riding along are glad too: crawlers spin on the bonnet, fliers loop wider. */
  function joy(secs = 0.9) { S.joy = Math.max(S.joy || 0, secs); }
  function dressBuzzy() { buzzy.setDeck(deckW()); buzzy.setLevels(S.save.up); buzzy.setPaint(S.save.use.paint); wear(S.save.wear); }
  /** Puts a hat on Nilo (or an ornament on the bonnet); null puts the straw sun hat back. */
  function wear(id) {
    if (!buzzy.chibi) return; // Nilo sits down a frame after the first picture, and dresses then
    const hatId = id && !Cast.isOrnament(id) ? id : 'straw', ornId = id && Cast.isOrnament(id) ? id : null;
    if (!S.hat || S.hat.userData.id !== hatId) { if (S.hat) { S.hat.parent.remove(S.hat); S.hat.geometry.dispose(); } S.hat = Cast.buildGift(world, hatId); S.hat.userData.id = hatId; buzzy.chibi.bones.head.add(S.hat); }
    if ((S.orn ? S.orn.userData.id : null) !== ornId) { if (S.orn) { S.orn.parent.remove(S.orn); S.orn.geometry.dispose(); S.orn = null; } if (ornId) { S.orn = Cast.buildGift(world, ornId); S.orn.userData.id = ornId; S.orn.position.set(0, 0, -0.3); S.orn.scale.setScalar(0.8); buzzy.bonnet.add(S.orn); } }
  }
  function enter(n, atStart) {
    const first = S.cur !== n || atStart; S.cur = n; const s = slot(n);
    if (atStart) { S.kart.x = s.ox + s.g.start.x; S.kart.z = s.oz + s.g.start.z; S.kart.ang = 0; S.kart.vx = S.kart.vz = S.kart.speed = 0; }
    // a new player's first picture: Buzzy has already cut a short stripe and turned round to say hello, face to the camera
    if (atStart && n === 0 && S.save.ftue === 0 && s.g.cutCount === 0) { const h = cfg.ftue.hello, gx = s.g.start.x, gz = s.g.start.z; L.cutSweep(cfg, s.g, gx, gz + 0.9, gx, gz - h.stripeM, 0, deckW(), 0, 0.5); s.lawn.dirty(); S.kart.z -= h.stripeM; S.kart.ang = h.faceRad; }
    if (n > S.save.cur && n !== DAILY && rec(n - 1).stars > 0) S.save.cur = n;
    const dWas = S.dist; S.dist = dOf(n);
    world.setDistrict(dOf(n), 1); audio.setDistrict(dOf(n)); buzzy.setDeck(deckW()); if (S.life) { S.life.setDusk(dOf(n) === 2); S.life.setClouds(dOf(n) !== 2 && world.tier > 0); }
    for (const k of [...S.slots.keys()]) if (k < n - 1 || k > n + 1) drop(k);
    if (first) { S.flow.ribbon = false; S.touched = false; S.milestone = Math.floor(L.coverage(s.g) * 4); s.nbMode = s.stars > 0 ? 'dance' : 'wave'; s.nbT = 0; s.nbFor = s.stars > 0 ? 0 : 3; if (play && S.loaded && s.stars === 0 && n > 0) { greet(s); if (s.rest && S.save.rest.st === 0) later(() => { if (S.cur === n) say(ICONS.sun, T('r_intro'), 3.2); }, 3600); }
      if (play && S.frames > 20 && !atStart && s.stars === 0) arrive(s, dWas); }
    refreshHud();
  }
  /**
   * Driving into a garden that is still to be mown: the camera rises for a look over it and comes back to Buzzy. The
   * first garden of a new district gets a longer sweep with the district's name.
   */
  function arrive(s, dWas) {
    const g = s.g, d = dOf(s.n), vista = dWas !== undefined && d !== dWas && d < 3, nb = s.nb.group.position, gz = s.dress.gate.z;
    const lm = s.dress.pond ? s.dress.pond.position : s.dress.beds[0] || { x: s.ox + g.w / 2, z: s.oz + g.d * 0.45 }, push = (f, t, k) => [lerp(f[0], t[0], k), lerp(f[1], t[1], k), lerp(f[2], t[2], k)];
    // three shots: the neighbour waving by the gate (or the district's landmark against the sky), a sweep to the garden's landmark, then a cut to Buzzy from the side with a slow push in
    const nbTo = [nb.x, 0.95, nb.z], nbFrom = [nb.x - 0.9, 2.0, gz + 2.3], gTo = [lm.x, 0.5, lm.z], gFrom = [lm.x + 2.6, 3.5, lm.z + 4.6], hFrom0 = heroCam(3.3, 7.8, 2.9), hFrom = heroCam(2.8, 6.6, 2.5), hTo = heroAim(0.9, 0.2);
    nbDo(s, 'wave', 4); later(() => { act('wow', 1.2); S.wave = 1.4; }, (vista ? CL.vista : CL.intro) * 700);
    if (vista) { const m = s.dress.mark; say(ICONS.sun, T('d_' + d), 3.8); audio.sfx('rare'); fx.burst('confetti', S.kart.x, 1.6, S.kart.z - 2, 24, { spread: 1.5 });
      director.play({ id: 'vista', pri: 4, len: CL.vista, bars: true, force: true, cut: true, away: 0.7, shot: shots([[0, m.from, m.to], [0.34, push(m.from, m.to, 0.12), m.to], [0.58, gFrom, gTo], [0.66, push(gFrom, gTo, 0.08), gTo], [0.661, hFrom0, hTo], [1, hFrom, hTo]]) }); }
    else { if (s.n === DAILY) fx.burst('confetti', S.kart.x, 1.6, S.kart.z - 2, 24, { spread: 1.5 });
      director.play({ id: 'intro', pri: 2, len: CL.intro, bars: true, force: true, cut: true, away: 0.68, shot: shots([[0, nbFrom, nbTo], [0.3, push(nbFrom, nbTo, 0.15), nbTo], [0.54, gFrom, gTo], [0.64, push(gFrom, gTo, 0.08), gTo], [0.641, hFrom0, hTo], [1, hFrom, hTo]]) }); }
  }
  /** The neighbour's request chip at the start of a garden: the face, the name and the pattern asked for, if any. */
  function greet(s) { const c = ui.chip(`<span><b></b><br><small></small></span>`, 3.4), d = dOf(s.n); c.prepend(face(s.n)); c.querySelector('b').textContent = T('g_' + s.g.id); c.querySelector('small').textContent = d < 3 ? T('d_' + d) : ''; }
  const faces = {};
  function face(n) { const id = nbOf(n); if (!faces[id]) { const m = Cast.buildNeighbour(world, id); m.update(0, 0, 'idle'); faces[id] = Cast.portrait(world, m.head, 128, { yaw: 0.25, pitch: 0.1 }); disposeTree(m.group); } const c = document.createElement('canvas'); c.width = c.height = 128; c.getContext('2d').drawImage(faces[id], 0, 0, 128, 128); return c; }
  function refreshHud() { const s = cur(); ui.setProgress(L.coverage(s.g), L.percent(s.g), s.stars); ui.showButtons(S.save.friends.length + S.save.toys.length + S.save.gifts.length > 0, S.save.cur > 0 || S.save.up.deck + S.save.up.engine + S.save.up.baler > 0); ui.setMute(S.save.mute); }

  // ---- stage and projection
  let W = 1, H = 1; const v3 = new THREE.Vector3();
  /** World point to stage pixels: { x, y, on } (on = inside the frame). */
  function toScreen(x, y, z) { v3.set(x, y, z).project(world.camera); return { x: (v3.x * 0.5 + 0.5) * W, y: (-v3.y * 0.5 + 0.5) * H, on: v3.z < 1 && Math.abs(v3.x) < 1 && Math.abs(v3.y) < 1 }; }
  function camDist() { const s = cur(), k = clamp((s.g.w - 8) / 20, 0, 1), up = (S.save.up.deck + S.save.up.engine) / 18; return lerp(cfg.camera.dist[0], cfg.camera.dist[1], Math.max(k, up)); }

  // ---- save: no write before the first read; a late read is merged once
  let lastWrite = window.__mmWrite || Promise.resolve();
  function snapshot() { const s = cur(), o = JSON.parse(JSON.stringify(S.save)); { const q = [...S.slots.values()].find((x) => x.rest), i = o.rest.st; if (q && i >= 1 && i <= 5 && RS.stages[i].cover) o.rest.cov = L.layerPack(q.layers[i]); else delete o.rest.cov; } o.cut = L.packCut(s.g); o.cutFor = S.cur; o.cur = S.cur <= S.save.cur ? S.cur : S.save.cur; for (const b of S.bales) o.coins += b.coins; return o; }
  function persist() { if (!play || !hasLib || !lib.saveUserGameState) return; if (!S.loaded) { S.dirty = true; return; } S.dirty = false; const snap = snapshot(); lastWrite = window.__mmWrite = lastWrite.then(() => lib.saveUserGameState(snap)).catch(() => { S.dirty = true; }); }
  /** A new day brings a new Garden of the Day: yesterday's stars and lawn are cleared. */
  function newDay() {
    if (S.save.daily.ymd === today) return; S.save.daily = { ymd: today, done: false, stars: 0 };
    if (S.save.gardens[DAILY]) S.save.gardens[DAILY] = { stars: 0, best: 0, rib: [] }; if (S.save.cutFor === DAILY) { S.save.cut = null; S.save.cutFor = -1; }
  }
  function applySave(raw, late) {
    const mine = S.save && S.save.gardens ? S.save.gardens[DAILY] : null, old = late && !(raw && raw.daily && raw.daily.ymd === today);
    S.save = late ? L.mergeSave(cfg, S.save, raw) : L.cleanSave(cfg, raw);
    // a late save from an earlier day must not bring yesterday's daily stars into today
    if (old && S.save.gardens[DAILY]) S.save.gardens[DAILY] = mine || { stars: 0, best: 0, rib: [] };
    S.shown = S.save.coins; newDay();
    const at = S.save.cut && S.save.cutFor >= 0 ? S.save.cutFor : S.save.cur, hasCut = !!(S.save.cut && S.save.cutFor >= 0), done = S.save.gardens[at] && S.save.gardens[at].stars > 0;
    if (!late && (at !== S.cur || hasCut || done)) { // the first read, before the player has moved: rebuild the lane at the saved garden with its saved lawn (a new player keeps the lane already built)
      for (const k of [...S.slots.keys()]) dropQuiet(k); S.cuts = {}; if (hasCut) S.cuts[at] = S.save.cut;
      enter(at, true); world.follow(S.kart.x, S.kart.z, 0, 0, camDist(), 0, true);
    }
    for (const q of S.slots.values()) if (q.rest) q.rest.show(S.save.rest.st, S.save.rest.got);
    audio.setMute(S.save.mute); audio.setMusic(S.save.music); setLang(); ui.setLefty(S.save.lefty); dressBuzzy(); ui.setCoins(S.shown); refreshHud(); syncRiders();
  }
  function dropQuiet(n) { const keep = S.cuts[n]; drop(n); if (keep === undefined) delete S.cuts[n]; else S.cuts[n] = keep; }
  function load() {
    if (!play) return; if (!hasLib || !lib.getUserGameState) { S.loaded = true; return; }
    const read = () => Promise.race([Promise.resolve().then(() => lib.getUserGameState()), new Promise((res, rej) => setTimeout(() => rej(new Error('save read timed out')), 8000))]);
    const got = (r) => { if (dead.v) return; const raw = r && r.state !== undefined ? r.state : r; if (S.loaded) { if (!S.late && raw) { S.late = true; applySave(raw, true); persist(); } return; } S.loaded = true; if (raw && S.moved < 1) applySave(raw, false); else if (raw) { S.late = true; applySave(raw, true); } if (S.dirty) persist(); };
    lastWrite.then(read).then(got).catch(() => { later(() => read().then(got).catch(() => { S.loaded = true; }), 1500); });
    later(() => { if (!S.loaded) { S.loaded = true; } }, 9000);
  }

  // ---- coins
  /** Adds coins: the save has them at once, the pill counts up as the flying coins land. */
  function award(n, wx, wy, wz, label = true) { const p = toScreen(wx, wy, wz); payAt(n, clamp(p.x, 0, W), clamp(p.y, 0, H), label && p.on ? [p.x, p.y - 30 * ui.unit()] : null); }
  /** The same from a point on the stage (pixels): a task pill, the gift card. `at` is where the "+N" rises, or null for none. */
  function payAt(n, x, y, at) {
    n = Math.round(n); if (n <= 0) return; S.save.coins += n; reward('coins');
    const k = Math.min(8, Math.max(1, Math.round(n / 4))), per = n / k; let i = 0;
    if (at) ui.floatText(at[0], at[1], `${ICONS.coin}+${n}`);
    ui.coinFly(x, y, k, () => { i++; S.shown = Math.min(S.save.coins, S.shown + per); if (i >= k) S.shown = S.save.coins; ui.setCoins(S.shown, true); audio.sfx('coin', { i }); });
  }
  /** The reward clock: remembers when something good last happened and which kinds were seen. */
  function reward(kind) { S.clock.last = S.t; S.clock.kinds[kind] = S.t; S.events.push({ t: +S.t.toFixed(2), kind }); if (S.events.length > 400) S.events.shift(); }

  // ---- bales
  function popBale(force) {
    const b = S.bale; if (b.m2 < 1) return; const kt = S.kart, s = cur(), lv = S.save.up.baler, bx = Math.sin(kt.ang), bz = Math.cos(kt.ang);
    const m = Cast.buildBale(world); m.scale.setScalar(0.75 + 0.05 * lv); world.scene.add(m);
    const o = { m, n: S.cur, x: kt.x + bx * 1.0, z: kt.z + bz * 1.0, y: 0.7, vx: bx * 2.5 + kt.vx * 0.2, vz: bz * 2.5 + kt.vz * 0.2, vy: 4.2, state: 'air', age: 0, bounces: 0, r: 0.36 * (0.75 + 0.05 * lv), coins: L.baleCoins(cfg, b.m2, b.fs / b.m2, b.wet / b.m2), spin: 0, first: !S.firstBale };
    S.bales.push(o); b.m2 = b.fs = b.wet = 0; buzzy.popBale(); audio.sfx('bale'); fx.burst('dust', o.x, 0.3, o.z, 8, { spread: 0.3 }); fx.burst('straw', o.x, 0.6, o.z, 10); fx.ring(o.x, o.z, '#f1e6cf', 0.3, 1.4, 0.45); reward('bale'); lookAt(o.x, o.z, 1.1); joy(0.6); S.jump = 0.5; if (nearNb(s)) nbDo(s, 'clap', 1.3);
    if (o.first) { S.firstBale = true; director.play({ id: 'bale', pri: 2, len: 1.0, at: () => ({ x: o.x, z: o.z }), dist: camDist() * 0.74, slow: [0.08, 0.07] }); }
    void s; void force;
  }
  function collect(b, quiet) {
    const i = S.bales.indexOf(b); if (i < 0) return; S.bales.splice(i, 1); world.scene.remove(b.m); b.m.geometry.dispose();
    if (quiet) { S.save.coins += b.coins; S.shown = S.save.coins; ui.setCoins(S.shown); return; }
    fx.burst('straw', b.x, 0.4, b.z, 14); fx.burst('spark', b.x, 0.5, b.z, 5); fx.ring(b.x, b.z, '#f6b93b', 0.3, 1.6, 0.4, 0.5); award(b.coins, b.x, 0.6, b.z); audio.sfx('pop'); act('fist', 0.8, A.fistGapS); task('bale', 1);
    if (S.save.ftue === 2) ftueNext(3); persist();
  }
  function stepBales(dt) {
    const kt = S.kart, reach = L.baleReach(cfg, S.save.up.baler);
    for (const b of [...S.bales]) {
      b.age += dt;
      if (b.state === 'air') {
        b.vy -= 14 * dt; b.x += b.vx * dt; b.z += b.vz * dt; b.y += b.vy * dt; b.spin += dt * 7;
        const s = S.slots.get(b.n); if (s) { b.x = clamp(b.x, s.ox + 0.6, s.ox + s.g.w - 0.6); b.z = clamp(b.z, s.oz + 0.6, s.oz + s.g.d - 0.6); }
        if (b.y <= b.r) { b.y = b.r; b.bounces++; if (b.bounces > 2) { b.state = 'rest'; b.vx = b.vz = 0; } else { b.vy = -b.vy * 0.42; b.vx *= 0.5; b.vz *= 0.5; fx.burst('dust', b.x, 0.1, b.z, 4, { spread: 0.2 }); } }
      } else {
        const d = Math.hypot(kt.x - b.x, kt.z - b.z);
        if (d < 1.05) { collect(b); continue; }
        if (d < reach + 0.4 && b.age > 0.9) { const k = Math.min(1, 7 * dt / d); b.x += (kt.x - b.x) * k; b.z += (kt.z - b.z) * k; b.spin += dt * 9; }
        if (b.n !== S.cur && Math.abs(b.n - S.cur) >= 1 && b.age > 2 && cur().g && d > 14) { collect(b); continue; }
      }
      const sq = b.state === 'air' ? 1 : 1 + Math.sin(Math.min(1, b.age * 4) * Math.PI) * 0.0;
      b.m.position.set(b.x, b.y, b.z); b.m.rotation.set(b.spin, 0.6, 0); b.m.scale.y = b.m.scale.x * sq;
    }
  }

  // ---- finds
  function reveal(s, f) {
    if (f.found) return; f.found = true; const wx = s.ox + f.x, wz = s.oz + f.z, kt = S.kart; task('find', 1);
    fx.burst('leaf', wx, 0.3, wz, 10); fx.ring(wx, wz, '#fff1d6', 0.2, 1.3, 0.4);
    lookAt(wx, wz, 1.4); joy();
    if (f.kind === 'coins') { act('fist', 0.8, A.fistGapS); fx.burst('spark', wx, 0.5, wz, 6); award(L.findCoins(cfg, s.n + 1), wx, 0.5, wz); audio.sfx('pop'); return; }
    if (f.kind === 'friend') {
      const isNew = !S.save.friends.includes(f.id); if (isNew) { S.save.friends.push(f.id); S.save.ride = [...S.save.ride.filter((x) => x !== f.id), f.id].slice(-3); noteAlbum(); }
      const fr = Cast.buildFriend(world, f.id); fr.group.position.set(wx, 0.2, wz); world.scene.add(fr.group); audio.sfx('friend'); say(ICONS.paw, T('n_friend').replace('{x}', T('f_' + f.id))); fx.burst('spark', wx, 0.6, wz, 10); reward('friend');
      const firstEver = isNew && S.save.friends.length === 1; S.wave = 1.6; act('wow', 1.2); nbDo(s, 'clap', 1.6); fx.burst('petal', wx, 0.5, wz, 10, { spread: 0.4 }); fx.ring(wx, wz, '#f3a0b8', 0.3, 2.2, 0.6, 0.5);
      // the first friend ever: a low shot from beyond the friend, who turns to the camera with Nilo's surprise behind; then a close look at it riding on the bonnet
      let faceY = 0; if (firstEver && nearHero(wx, wz)) { const dx = wx - kt.x, dz = wz - kt.z, d = Math.max(0.5, Math.hypot(dx, dz)), c0 = [wx + dx / d * 3.4 + dz / d * 0.8, 2.1, wz + dz / d * 3.4 - dx / d * 0.8], c1 = [wx + dx / d * 3.1 + dz / d * 0.7, 1.95, wz + dz / d * 3.1 - dx / d * 0.7], mid = () => [lerp(wx, kt.x, 0.35), 0.7, lerp(wz, kt.z, 0.35)]; faceY = Math.atan2(c0[0] - wx, c0[2] - wz);
        director.play({ id: 'friend', pri: 2, len: CL.friend, bars: true, force: true, hero: true, cut: true, shot: shots([[0, c0, mid], [0.44, c1, mid], [0.68, heroCam(5.4, 1.5, 2.3), heroAim(0.9, 0.3)], [1, heroCam(5.0, 1.3, 2.1), heroAim(0.9, 0.3)]]) }); later(() => { act('cheer', 1.0); S.wave = 0; }, 1500); }
      else if (nearHero(wx, wz)) director.play({ id: 'friend', pri: 2, len: 1.1, at: () => ({ x: lerp(fr.group.position.x, kt.x, 0.4), z: lerp(fr.group.position.z, kt.z, 0.4) }), dist: camDist() * 0.7 });
      S.ents.push({ t: 0, step(dt) { this.t += dt; const t = this.t; if (t < 0.7) { const k = t / 0.7; fr.group.position.y = 0.2 + Math.sin(k * Math.PI) * 1.3; fr.group.rotation.y = k * 12.56 + faceY; fr.group.scale.setScalar(1 + Math.sin(k * Math.PI) * 0.8); } else { const k = ease(Math.min(1, (t - 0.7) / 0.5)); fr.group.position.set(lerp(wx, kt.x, k), 0.2 + k * 0.9, lerp(wz, kt.z, k)); } fr.update(S.t); if (t > 1.2) { world.scene.remove(fr.group); disposeTree(fr.group); syncRiders(); if (S.save.ftue === 3) ftueNext(4); persist(); return false; } return true; } });
      return;
    }
    if (f.kind === 'toy') {
      const isNew = !S.save.toys.includes(f.id); if (isNew) { S.save.toys.push(f.id); noteAlbum(); } if (f.golden && !S.save.golden.includes(f.id)) { S.save.golden.push(f.id); noteAlbum(); }
      const m = Cast.buildToy(world, f.id, f.golden); m.position.set(wx, 0.1, wz); world.scene.add(m); audio.sfx(f.golden ? 'rare' : 'toy'); reward(f.golden ? 'rare' : 'toy'); fx.burst('dust', wx, 0.2, wz, 6); fx.burst('spark', wx, 0.6, wz, 6); act(f.golden ? 'cheer' : 'fist', f.golden ? 1.4 : 0.9); if (f.golden) nbDo(s, 'cheer', 2);
      if (f.golden) { director.play({ id: 'rare', pri: 4, len: 1.4, at: () => ({ x: kt.x, z: kt.z }), dist: camDist() * 0.75, yaw: 0.7, orbit: true }); fx.ring(wx, wz, '#f6c95a', 0.4, 4.5, 0.9, 0.6); }
      say(ICONS.toy, T(f.golden ? 'n_gold' : 'n_toy').replace('{x}', T('t_' + f.id)) + `  ${S.save.toys.length}/${cfg.toys.length}`);
      S.ents.push({ t: 0, step(dt) { this.t += dt; const t = this.t; if (f.golden && Math.random() < 0.5) fx.burst('gold', m.position.x, m.position.y, m.position.z, 1, { spread: 0.25 });
        if (t < 0.6) { const k = t / 0.6; m.position.y = 0.1 + Math.sin(k * Math.PI) * 1.5 + k * 0.9; m.rotation.x = k * 9; m.rotation.y = k * 5; m.scale.setScalar(1 + k * 0.5); }
        else if (t < 1.0) { const k = ease((t - 0.6) / 0.4), bp = buzzy.bonnetWorld(v3); m.position.set(lerp(wx, bp.x, k), lerp(1.0, bp.y + 0.05, k), lerp(wz, bp.z, k)); m.rotation.x *= 0.8; }
        else if (t < 2.0) { const bp = buzzy.bonnetWorld(v3); m.position.set(bp.x, bp.y + 0.05 + Math.abs(Math.sin(t * 8)) * 0.04, bp.z); m.rotation.set(0, t * 2, 0); }
        else { const k = (t - 2) / 0.35, bp = buzzy.bonnetWorld(v3); m.position.set(bp.x, bp.y + k * 2.2, bp.z); m.scale.setScalar(Math.max(0.01, 1.5 * (1 - k))); if (k >= 1) { world.scene.remove(m); m.geometry.dispose(); fx.burst('spark', bp.x, bp.y + 2, bp.z, 4); persist(); return false; } }
        return true; } });
      return;
    }
    if (f.kind === 'gift') {
      const isNew = !S.save.gifts.includes(f.id), box = Cast.buildGiftBox(world), hat = Cast.buildGift(world, f.id); box.group.position.set(wx, 0, wz); box.group.scale.setScalar(0.01); world.scene.add(box.group); hat.visible = false; world.scene.add(hat);
      if (isNew) { S.save.gifts.push(f.id); noteAlbum(); } audio.sfx('toy'); reward('gift'); say(ICONS.hat, T('n_hat').replace('{x}', T('hat_' + f.id)), 3.2);
      act('wow', 1.5); nbDo(s, 'clap', 2);
      if (nearHero(wx, wz)) director.play({ id: 'gift', pri: 3, len: CL.gift, bars: true, force: true, hero: true, shot: shots([[0, heroCam(6.2, 1.9, 2.7), heroAim(1.0, 0.2)], [0.5, heroCam(5.6, 1.6, 2.4), heroAim(1.05, 0.2)], [1, heroCam(5.3, 1.5, 2.3), heroAim(1.1, 0.2)]]) }); // from the front, Buzzy whole in the frame: the hat flies in and lands on Nilo's head
      S.ents.push({ t: 0, step(dt) { this.t += dt; const t = this.t;
        if (t < 0.35) { const k = t / 0.35; box.group.scale.setScalar(k * (1 + Math.sin(k * Math.PI) * 0.3)); }
        else if (t < 0.8) { const k = (t - 0.35) / 0.45; box.lid.position.set(k * 0.7, 0.36 + Math.sin(k * Math.PI) * 0.9, 0); box.lid.rotation.z = -k * 2.4; if (!hat.visible) { hat.visible = true; audio.sfx('chime'); fx.burst('spark', wx, 0.8, wz, 12); fx.burst('confetti', wx, 0.6, wz, 14); } hat.position.set(wx, 0.3 + k * 1.3, wz); hat.rotation.y = k * 6; hat.scale.setScalar(0.3 + k * 0.5); }
        else if (t < 1.5) { const k = ease((t - 0.8) / 0.7), hp = buzzy.chibi ? buzzy.chibi.bones.head.getWorldPosition(v3) : v3.set(kt.x, 1.4, kt.z); hat.position.set(lerp(wx, hp.x, k), lerp(1.6, hp.y - 0.1, k) + Math.sin(k * Math.PI) * 0.6, lerp(wz, hp.z, k)); hat.rotation.y += dt * 8; box.group.scale.setScalar(Math.max(0.01, 1 - k)); }
        else { world.scene.remove(hat, box.group); hat.geometry.dispose(); disposeTree(box.group); S.save.wear = f.id; wear(f.id); act('hold', 1.1); later(() => act('cheer', 1.1), 700); fx.burst('spark', kt.x, 1.6, kt.z, 8); fx.burst('confetti', kt.x, 1.4, kt.z, 12); fx.ring(kt.x, kt.z, '#f6c95a', 0.4, 2.6, 0.6, 0.5); joy(1.2); audio.sfx('ribbon'); persist(); return false; }
        return true; } });
    }
  }
  function noteAlbum() { S.newAlbum = true; ui.showButtons(true, S.save.cur > 0 || S.save.up.deck + S.save.up.engine + S.save.up.baler > 0); ui.dot('album', true); }
  /** Up to three found friends ride along: crawlers sit on the bonnet, fliers circle Buzzy. */
  function syncRiders() {
    const want = S.save.ride.filter((id) => S.save.friends.includes(id)).slice(-3);
    for (const r of S.riders.filter((q) => !want.includes(q.id))) { r.f.group.parent.remove(r.f.group); disposeTree(r.f.group); } S.riders = S.riders.filter((q) => want.includes(q.id));
    for (const id of want) if (!S.riders.some((q) => q.id === id)) { const f = Cast.buildFriend(world, id); if (f.fly) buzzy.group.add(f.group); S.riders.push({ id, f }); }
    let sit = 0, fl = 0; for (const r of S.riders) { if (r.f.fly) r.k = fl++; else { buzzy.seats[sit % 3].add(r.f.group); r.f.group.position.set(0, 0, 0); r.f.group.rotation.y = Math.PI; r.k = sit++; } } // one seat each
  }

  // ---- stars, gate, finale
  function onStar(s, k) {
    const r = rec(s.n), g = s.g, paid = r.stars < k; r.stars = Math.max(r.stars, k); r.best = Math.max(r.best, L.percent(g)); reward('star'); task('star', 1); S.tipDue = k === 3 && paid ? L.tip(cfg, g, 3) : 0;
    const gx = s.dress.gate.x, gz = s.dress.gate.z; audio.sfx('star'); if (paid) later(() => award(L.tip(cfg, g, k), s.nb.group.position.x, 1, s.nb.group.position.z), 500);
    if (k === 1 && s.rest && S.save.rest.st < L.REST_OPEN) { // the restoration garden: the first star starts the tool stages, the gate waits for the opening
      if (!S.save.neighbours.includes(g.id)) { S.save.neighbours.push(g.id); noteAlbum(); }
      if (S.save.rest.st === 0) stageDone(s, 0);
    } else if (k === 1) {
      s.gateOpen = true; audio.sfx('gate'); say(ICONS.check, T('gate_open'), 3); fx.burst('spark', gx, 1, gz, 12); fx.burst('petal', gx, 1.2, gz, 16, { dz: 2 }); for (const sd of [-1, 1]) fx.burst('dust', gx + sd * L.GATE_HALF_M, 0.2, gz, 6, { spread: 0.3 }); fx.burst('confetti', gx, 2, gz, 18, { spread: 1 }); fx.ring(gx, gz, '#fff1d6', 0.5, 4, 0.8, 0.5); s.nbMode = 'cheer'; s.nbT = 0; s.nbFor = 2; act('cheer', 1.5); joy(1.2);
      if (!S.save.neighbours.includes(g.id)) { S.save.neighbours.push(g.id); noteAlbum(); }
      { // the shot looks along the fence at the gate swinging open, with the neighbour cheering just beyond it
        const cx = Math.min(3.4, g.w / 2 - 0.8), f0 = [gx - cx, 1.6, gz + 1.8], f1 = [gx - cx * 0.86, 1.45, gz + 1.6], gt = [gx + 0.5, 0.85, gz - 0.4], np = s.nb.group.position; np.set(gx + 0.7, 0, gz - 1.0); s.nbFor = CL.gate; later(() => np.set(gx + L.GATE_HALF_M + 0.9, 0, gz - 1.4), CL.gate * 1000 + 300); // the neighbour cheers in the open gateway, then steps aside
        if (!s.sweep) director.play({ id: 'gate', pri: 3, len: CL.gate, bars: true, force: true, cut: true, away: 0.78, shot: shots([[0, f0, gt], [0.78, f1, gt], [1, f1, gt]]) }); }
      if (s.n < cfg.gardens.length - 1) { const nx = slot(s.n + 1); if (nx.stars === 0 && !S.cuts[s.n + 1]) { nx.grow = 0; nx.lawn.setGrow(0); } }
    }
    if (k === 2) { say(ICONS.star, T('stars_n').replace('{n}', 2)); fx.burst('confetti', S.kart.x, 1.2, S.kart.z, 16); fx.ring(S.kart.x, S.kart.z, '#f6c95a', 0.5, 3, 0.6, 0.5); act('fist', 1); nbDo(s, 'cheer', 1.6); joy(); }
    if (s.n === DAILY) { S.save.daily.stars = Math.max(S.save.daily.stars, k); if (k === 3 && !S.save.daily.done) { S.save.daily.done = true; later(() => { award(cfg.economy.dailyCoins, S.kart.x, 1.2, S.kart.z); audio.sfx('rare'); reward('daily'); say(ICONS.sun, T('daily_gift'), 3); }, 1400); } }
    if (k === 3) { fx.burst('confetti', S.kart.x, 1, S.kart.z, 30); fx.ring(S.kart.x, S.kart.z, '#f6c95a', 0.5, 5, 0.9, 0.6); act('cheer', 1.8); joy(1.6); director.play({ id: 'stars3', pri: 4, len: 1.8, at: () => ({ x: s.ox + g.w / 2, z: s.oz + g.d / 2 }), dist: Math.max(camDist(), g.d * 1.25, g.w * 2.3), pitch: 1.2, slow: [0.5, 0.4], bars: true, force: true }); if (restOpen(s.n)) { if (!s.finale) finale(s, false); else if (s.n > 0) slip(s); } }
    persist();
  }
  /**
   * The district's garden party: every neighbour of the district gathers round Buzzy in the garden and dances, bunting
   * goes up, and confetti fireworks pop for a while. The first time it also pays the district's party gift.
   */
  function party(s) {
    if (s.party) return; const d = dOf(s.n), first = !S.save.parties.includes(d), THREE_ = THREE;
    const ids = cfg.gardens.map((q, i) => (!q.daily && L.districtOf(i) === d && i !== s.n ? q.id : null)).filter(Boolean), nbs = [];
    // the party comes to Nilo: the guests gather in an arc behind Buzzy, facing the camera in front; collected friends hop about in front
    const kt = S.kart, fx = -Math.sin(kt.ang), fz = -Math.cos(kt.ang), cx = kt.x, cz = kt.z, g = s.g;
    const spot = (lat, fwd) => { let x = cx, z = cz; for (const k of [1, 0.75, 0.55, 0.4]) { x = cx + (fx * fwd - fz * lat) * k; z = cz + (fz * fwd + fx * lat) * k; const lx = x - s.ox, lz = z - s.oz; if (lx > 0.5 && lz > 0.5 && lx < g.w - 0.5 && lz < g.d - 0.5 && L.clearAt(g, lx, lz) > 0.3) break; } return [x, z]; };
    const face = (m, x, z) => { m.group.position.x = x; m.group.position.z = z; m.group.rotation.y = Math.atan2(cx + fx * 3 - x, cz + fz * 3 - z); };
    const SPOTS = [[1.8, -0.7], [-1.6, -1.4], [1.0, -2.2], [-0.8, -2.6], [2.3, -2.0], [0.2, -3.2], [-2.3, -2.6]], PALS = [[2.0, 0.5], [-1.9, 0.8], [1.6, 1.7], [-1.5, 2.0]];
    ids.forEach((id, i) => { const m = Cast.buildNeighbour(world, id), [x, z] = spot(...SPOTS[i % 7]); face(m, x, z); m.group.scale.setScalar(0.01); world.scene.add(m.group); nbs.push(m); });
    const pals = S.save.friends.filter((id) => !S.riders.some((r) => r.id === id)).slice(-4).map((id, i) => { const f = Cast.buildFriend(world, id), [x, z] = spot(...PALS[i]); f.group.position.y = f.fly ? 1.1 : 0.05; face(f, x, z); f.group.scale.setScalar(1.5); world.scene.add(f.group); return f; });
    const cols = ['#e9795b', '#f6c443', '#8fc6d8', '#f1b9c8', '#7cc25a'];
    const line = (x0, x1) => { const fl = [], n = Math.round((x1 - x0) / 0.42); for (let i = 0; i < n; i++) { const k = (i + 0.5) / n, x = lerp(x0, x1, k), y = 2.25 - Math.sin(k * Math.PI) * 0.45; fl.push(Kit.paint(Kit.xf(new THREE_.ConeGeometry(0.16, 0.34, 3), [x, y - 0.17, 0], [Math.PI, 0, 0], [1, 1, 0.12]), cols[i % 5])); } for (const x of [x0, x1]) fl.push(Kit.paint(Kit.xf(Kit.cyl(0.04, 0.03, 2.3, 5), [x, 0, 0]), '#f6f1e4')); return Kit.merge(fl); };
    // bunting over the gate and a long line behind the guests, square to the way Buzzy faces
    const flags = [Math.hypot(cx - s.ox - g.w / 2, cz - s.oz) > 9 ? line(-L.GATE_HALF_M, L.GATE_HALF_M).translate(s.ox + g.w / 2, 0, s.oz - 0.05) : null, line(-3.6, 3.6).rotateY(Math.atan2(-fx, -fz)).translate(cx - fx * 4.2, 0, cz - fz * 4.2)]; // no gate bunting when the party is close to the gate: the camera would fly through it
    const bunting = Kit.mesh(Kit.merge(flags), world.M.leaf, false); world.scene.add(bunting);
    s.party = { nbs, pals, bunting, cx, cz, host: spot(-1.9, 0.4), t: 0, pops: first ? 16 : 8, next: 0.4 };
    audio.sfx('party'); reward('party');
    // the camera swings across the front of Nilo and Buzzy, with the guests, the bunting and the fireworks behind them
    director.play({ id: 'party', pri: 5, len: CL.party, bars: true, force: true, hero: true, shot: (u) => { const k = S.kart, e = u * u * (3 - 2 * u), a = kt.ang + Math.PI + lerp(0.95, -0.4, e), r = lerp(7.4, 6.6, e) * Math.max(1, (deckW() + 0.6) / 1.8); return { from: [k.x + Math.sin(a) * r, lerp(2.2, 2.8, e), k.z + Math.cos(a) * r], to: [k.x - fx * 0.7, 1.15, k.z - fz * 0.7] }; } }); later(() => { act('cheer', 2.4); joy(2.4); }, 500);
    if (canShare) later(() => { const c = say(ICONS.share, T('share_b'), 6); c.style.pointerEvents = 'auto'; c.addEventListener('pointerdown', (e) => { e.stopPropagation(); shareIt(T('share').replace('{g}', T('g_' + s.g.id))); }, { once: true }); }, 2600);
    if (first) { S.save.parties.push(d); later(() => { award(cfg.economy.partyCoins[Math.min(d, cfg.economy.partyCoins.length - 1)], s.ox + s.g.w / 2, 1.5, s.oz - 5); say(ICONS.star, T('party'), 3); }, 1200); persist(); }
  }
  /** Runs a party: the guests pop in and dance, the fireworks pop one by one. */
  function stepParty(s, dt) {
    const p = s.party; p.t += dt;
    p.nbs.forEach((m, i) => { const k = clamp((p.t - 0.2 - i * 0.15) / 0.4, 0, 1); m.group.scale.setScalar(Math.max(0.01, k * (1 + Math.sin(k * Math.PI) * 0.25))); m.update(dt, S.t + i * 0.37, 'dance'); });
    p.pals.forEach((f, i) => { f.update(S.t + i * 0.3); if (!f.fly) f.group.position.y = 0.05 + Math.abs(Math.sin(S.t * 6 + i * 1.3)) * 0.22; });
    for (const o of [...p.nbs, ...p.pals]) { const q = o.group.position, d = Math.hypot(q.x - S.kart.x, q.z - S.kart.z), keep = K.radiusM + 0.5; if (d < keep && d > 0.01) { q.x += (q.x - S.kart.x) / d * (keep - d); q.z += (q.z - S.kart.z) / d * (keep - d); } } // guests step out of Buzzy's way
    if (p.pops > 0) { p.next -= dt; if (p.next <= 0) { p.next = 0.35 + Math.random() * 0.4; p.pops--; const x = p.cx + (Math.random() - 0.5) * 7, z = p.cz + (Math.random() - 0.5) * 7, y = 2.6 + Math.random() * 1.8;
      fx.burst('confetti', x, y, z, calm() ? 10 : 22, { spread: 0.3, up: 2.5 }); fx.burst('spark', x, y, z, 8, { spread: 0.2 }); audio.sfx('pop'); } }
  }
  /** The flowers bloom across the lawn in the order it was mown; from garden 2 the receipt slips in. It starts at the gate, so the camera beat stays on Buzzy (who cheers) under the card, not on the garden's middle. */
  function finale(s, cam = true) {
    if (s.finale) return; s.finale = true; s.bloom = 0; s.nbMode = 'run'; s.nbT = 0; audio.sfx('grow'); reward('finale');
    const g = s.g, r = rec(s.n);
    if (g.beds.length && !S.touched && !r.rib.includes('gentle')) r.rib.push('gentle');
    if (S.flow.ribbon && !r.rib.includes('flow')) r.rib.push('flow');
    if (g.pattern && L.styleShare(g, g.pattern) >= 0.8 && !r.rib.includes('style')) r.rib.push('style');
    act('cheer', 1.8, 1); joy(1.6);
    const rev = !s.rest && !calm() ? gardenReveal(s) : 0; // the garden before and after, then the card
    if (cam && !rev) director.play({ id: 'finale', pri: 3, len: 1.6, at: () => ({ x: S.kart.x, z: S.kart.z }), dist: camDist() * 1.2, pitch: 1.05, force: true });
    const then = () => { if (s.n > 0) slip(s); ui.quiet(false); if (L.PARTY_AFTER.includes(s.n)) party(s); };
    if (rev) after(rev, then); else then();
    if (s.n === 0) board();
    persist();
  }
  const canShare = play && hasLib && typeof lib.share === 'function';
  /** Sends the lifetime square metres mown to the leaderboard, quietly; nothing competitive shows in the HUD. */
  function board() { if (!play || !hasLib || !S.loaded || typeof lib.addPlayerScoreToLeaderboard !== 'function') return; try { Promise.resolve(lib.addPlayerScoreToLeaderboard(Math.round(S.save.m2))).catch(() => {}); } catch (e) { /* no board on this host */ } }
  const shareIt = (text) => { audio.sfx('click'); Promise.resolve().then(() => lib.share({ title: T('title'), text })).catch(() => {}); };
  /**
   * The result card. It leads on: one big Next garden button whose bar runs down and then drives on by itself (only
   * while Buzzy stands still), the bar to the next upgrade, and the Shop with a dot when an upgrade can be paid.
   * `again` redraws it after the shop closed, without the sounds.
   */
  function slip(s, again) {
    if (!again) board();
    const r = rec(s.n), pct = L.percent(s.g), tip = [1, 2, 3].filter((k) => k <= s.stars).reduce((a, k) => a + L.tip(cfg, s.g, k), 0), nu = L.nextUpgrade(cfg, S.save), have = S.save.coins + (again ? 0 : S.tipDue || 0);
    const onward = play && s.n === S.cur && s.n + 1 < DAILY && s.gateOpen, auto = onward && !L.PARTY_AFTER.includes(s.n), go = () => { S.next = null; ui.receipt(null); G.travel(s.n + 1); };
    if (!again) audio.duck(0.5);
    ui.receipt({ face: face(s.n), name: T('g_' + s.g.id), pct, stars: s.stars, ribbons: r.rib, tip, tipLabel: T('tip'), shareLabel: T('share_b'), ribLabel: T('stickers'), onStar: again ? null : () => audio.sfx('star'), share: canShare ? () => { audio.sfx('click'); Promise.resolve().then(() => lib.share({ title: T('title'), text: pct === 100 ? T('share').replace('{g}', T('g_' + s.g.id)) : `${T('g_' + s.g.id)} ${pct}%` })).catch(() => {}); } : null,
      up: nu ? { kind: nu.kind, label: T('up_' + nu.kind), have, price: nu.price } : null, shop: play ? () => ui.E.shop.click() : null, shopLabel: T('b_shop'), shopDot: !!nu && have >= nu.price, next: onward ? () => { audio.sfx('click'); go(); } : null, nextLabel: T('next_g'), auto }, play ? 0 : 3.2);
    if (again) return; S.slipAt = S.t; audio.sfx('rustle'); if (play) S.next = { t: 0, len: R.nextS * (auto ? 1 : 2), auto, go, n: s.n };
  }
  /** Runs the card: the bar counts down while nothing else has the stage; driving folds the card away, standing still inside the garden lets it drive on (on the lane Buzzy is already on the way). */
  function stepCard(dt, wm) {
    const nx = S.next; if (!nx) return; if (!ui.receiptOpen() || ui.dailyOpen()) { S.next = null; return; }
    if (!S.sheet && !(S.cine > 0.05)) nx.t += dt; if (nx.auto) ui.cardBar(clamp(1 - nx.t / nx.len, 0, 1));
    if ((wm > 0.3 && nx.t > R.cardMinS) || nx.t >= nx.len) { if (nx.auto && nx.t >= nx.len && wm < 0.05 && S.cur === nx.n && !S.sheet && S.kart.z > cur().oz) nx.go(); else { S.next = null; ui.receipt(null); } }
  }

  // ---- the gift box, the little tasks and the daily gift
  const R = cfg.retain, TASK_ICON = { bale: 'baler', m2: 'grass', find: 'toy', star: 'star' }, GOLD = ['#c9962a', '#f3d77a'];
  /** The kit shows once the first tutorial steps are done, so the first seconds stay clear. */
  const kitOn = () => play && (S.save.ftueDone || S.save.ftue >= R.taskFromFtue);
  /** Counts toward the little tasks; a finished one pays at once from its pill and is swapped a moment later. */
  function task(k, n) {
    if (!kitOn()) return;
    for (const t of L.taskAdd(S.save, k, n)) { t.until = S.t + 1.3; hudKit(); const p = ui.spotOf(S.save.tasks.indexOf(t)); payAt(t.coins, p.x, p.y, [p.x, p.y + 70 * ui.unit()]); audio.sfx('ribbon'); reward('task'); act('fist', 0.9); joy(0.8); fx.burst('confetti', S.kart.x, 1.4, S.kart.z, 10); persist(); }
  }
  const dailyDue = () => (S.save.ftueDone || S.save.ftue >= 6) && (S.save.cur > 0 || cur().finale) ? L.dailyGift(cfg, S.save, today) : null;
  /** Keeps the task pills, the gift button and the Shop dot in step with the save (a few times a second). */
  function hudKit() {
    if (!kitOn()) { ui.tasks(null); ui.gift(false, 0, false, ''); return; }
    for (const t of [...S.save.tasks]) if (t.n >= t.of && !(t.until > S.t)) L.taskNext(cfg, S.save, t);
    L.fillTasks(cfg, S.save);
    ui.tasks(S.save.tasks.map((t) => ({ k: t.k, icon: TASK_ICON[t.k], text: `${t.n}/${t.of}`, pay: t.coins, label: T('q_' + t.k), done: t.n >= t.of })));
    const due = dailyDue(), ready = S.save.box >= R.boxEveryS || !!due; ui.gift(true, S.save.box / R.boxEveryS, ready, T(ready ? 'open' : 'b_gift'));
    const nu = L.nextUpgrade(cfg, S.save); ui.dot('shop', !!nu && S.save.coins >= nu.price && S.sheet !== 'shop');
    if (due && !S.dgShown && S.loaded && S.t > 3 && !ui.receiptOpen() && !S.sheet && !(S.cine > 0.05) && !director.active()) showDaily();
  }
  function tapGift() {
    if (dailyDue()) { if (!ui.dailyOpen()) showDaily(); return; }
    if (S.save.box >= R.boxEveryS) openBox(); else audio.sfx('click');
  }
  /** The play-time gift box: it lands beside Buzzy, the lid flies off and the coins burst out. */
  function openBox() {
    if (S.t - (S.boxAt ?? -9) < 1.8) return; S.boxAt = S.t; S.save.box = 0; S.save.boxes++; hudKit();
    const kt = S.kart, s = cur(), fxn = -Math.sin(kt.ang), fzn = -Math.cos(kt.ang), side = [1, -1].map((k) => [kt.x + fxn * 0.5 - fzn * 1.7 * k, kt.z + fzn * 0.5 + fxn * 1.7 * k]).map((p) => { const c = toScreen(p[0], 0.5, p[1]); return [p[0], p[1], c.y - (c.x < W * 0.15 || c.x > W * 0.85 ? H : 0)]; }).sort((p, q) => q[2] - p[2])[0], wx = side[0], wz = side[1], coins = L.boxCoins(cfg, S.save.cur); // on the side of Buzzy that faces the camera, unless that is off the edge of the screen
    const box = Cast.buildGiftBox(world), BS = 1.5; box.group.position.set(wx, 0.25, wz); box.group.scale.setScalar(0.01); world.scene.add(box.group);
    audio.sfx('toy'); reward('box'); act('wow', 1.2); lookAt(wx, wz, 1.6); nbDo(s, 'clap', 2); fx.burst('dust', wx, 0.2, wz, 8, { spread: 0.3 }); let paid = false;
    S.ents.push({ t: 0, step(dt) { this.t += dt; const t = this.t;
      if (t < 0.35) { const k = t / 0.35; box.group.scale.setScalar(BS * k * (1 + Math.sin(k * Math.PI) * 0.3)); }
      else if (t < 0.8) { const k = (t - 0.35) / 0.45; box.lid.position.set(k * 0.7, 0.36 + Math.sin(k * Math.PI) * 0.9, 0); box.lid.rotation.z = -k * 2.4; if (!paid) { paid = true; audio.sfx('chime'); fx.burst('spark', wx, 0.8, wz, 12); fx.burst('confetti', wx, 0.6, wz, 18); fx.ring(wx, wz, '#f6c95a', 0.3, 2.4, 0.6, 0.5); award(coins, wx, 0.9, wz); } }
      else if (t < 1.3) { box.group.scale.setScalar(BS * (1 + Math.sin((t - 0.8) * 12) * 0.04)); }
      else if (t < 1.7) { box.group.scale.setScalar(Math.max(0.01, BS * (1 - (t - 1.3) / 0.4))); }
      else { world.scene.remove(box.group); disposeTree(box.group); act('cheer', 1.1); joy(1.2); persist(); return false; }
      return true; } });
  }
  /** The daily gift card: seven days in a row, today's gift and one Open button. */
  function showDaily() {
    const g = L.dailyGift(cfg, S.save, today); if (!g) return; S.dgShown = true; S.next = null; audio.sfx('rustle');
    ui.daily({ title: T('daily_gift'), dayLabel: T('day_n').replace('{n}', g.day), lastLabel: T('day7'), day: g.day, coins: g.coins, paint: g.paint ? GOLD : null, paintLabel: T('paint'), openLabel: T('open'), open: takeDaily });
  }
  function takeDaily() {
    const g = L.takeDaily(cfg, S.save, today); if (!g) return; const kt = S.kart, p = ui.spotOf('card');
    audio.sfx('rare'); reward('daily'); fx.burst('confetti', kt.x, 1.6, kt.z, 24, { spread: 1 }); fx.ring(kt.x, kt.z, '#f6c95a', 0.5, 3.2, 0.7, 0.5); act('cheer', 1.6); joy(1.6); nbDo(cur(), 'clap', 2);
    if (g.coins) payAt(g.coins, p.x, p.y, [p.x, p.y + 60 * ui.unit()]);
    if (g.paint) { // day seven: Buzzy's new paint pops on, with a look from the front
      audio.sfx('upgrade'); dressBuzzy(); buzzy.honk(); later(() => act('wiggle', 1.3), 300); fx.burst('spark', kt.x, 1.2, kt.z, 16, { spread: 0.6 });
      director.play({ id: 'paint', pri: 3, len: CL.upgrade, bars: true, hero: true, force: true, shot: shots([[0, heroCam(6.0, 1.3, 2.4), heroAim(0.6, 0.4)], [0.6, heroCam(5.3, 1.1, 2.0), heroAim(0.6, 0.4)], [1, heroCam(5.3, 1.1, 2.0), heroAim(0.6, 0.4)]]) });
    }
    hudKit(); persist();
  }

  // ---- upgrades
  /** Buys the next level of an upgrade if the coins are there. Returns true when bought. */
  function buy(kind, fromPad) {
    const lv = S.save.up[kind], price = L.upPrice(cfg, kind, lv); if (!(S.save.coins >= price)) return false;
    S.save.coins -= price; S.shown = S.save.coins; ui.setCoins(S.shown, true); S.save.up[kind] = lv + 1; const kt = S.kart; reward('upgrade'); say(ICONS[kind], T('up_lv').replace('{x}', T('up_' + kind)).replace('{n}', lv + 1));
    // a thin puff, then the new part pops into place with a ring and sparks while Buzzy wiggles; the camera sits where that part shows
    audio.sfx('upgrade'); { const p = buzzy.partWorld(kind, v3); fx.burst('dust', p.x, p.y, p.z, 5, { spread: 0.25 }); } act('wow', 0.6);
    later(() => { dressBuzzy(); buzzy.pop(kind); buzzy.honk(); act('wiggle', 1.3); joy(1.2); const p = buzzy.partWorld(kind, v3); fx.burst('spark', p.x, p.y + 0.1, p.z, 14, { spread: 0.35 }); fx.ring(p.x, p.z, '#f6c95a', 0.2, 1.5, 0.6, 0.7); fx.ring(S.kart.x, S.kart.z, '#fff1d6', 0.5, 3.0, 0.7, 0.4); }, 380);
    later(() => { act('cheer', 1.2); fx.burst('confetti', S.kart.x, 1.6, S.kart.z, 14); }, 900);
    const firstKind = lv === 0, big = lv + 1 === 5 || lv + 1 === 9, cams = { deck: [heroCam(6.0, 1.3, 2.4), heroCam(5.3, 1.1, 2.0), heroAim(0.6, 0.4)], engine: [heroCam(5.8, 2.0, 2.5), heroCam(5.1, 1.7, 2.1), heroAim(0.8, 0.2)], baler: [heroCam(-6.0, 1.7, 2.7), heroCam(-5.3, 1.4, 2.3), heroAim(0.75, -0.4)] }[kind];
    if (fromPad) director.play({ id: 'upgrade', pri: 3, len: CL.upgrade, bars: true, hero: true, force: firstKind || big, shot: shots([[0, cams[0], cams[2]], [0.6, cams[1], cams[2]], [1, cams[1], cams[2]]]) });
    if (S.save.ftue === 5) ftueNext(6); ui.showButtons(S.save.friends.length + S.save.toys.length + S.save.gifts.length > 0, true); persist(); return true;
  }
  function stepPads(dt) {
    const kt = S.kart; let near = null;
    for (const s of S.slots.values()) for (const p of s.pads) {
      const lv = S.save.up[p.kind], price = L.upPrice(cfg, p.kind, lv), can = S.save.coins >= price && s.gateOpen, d = Math.hypot(kt.x - p.x, kt.z - p.z), onIt = d < PAD_R && can;
      if (onIt && p.t === 0) { fx.ring(p.x, p.z, '#fff1d6', 0.5, 1.5, 0.4, 0.6); audio.sfx('click'); lookAt(p.x, p.z, 0.6); }
      if (onIt && rnd() < dt * 14) { const a = S.t * 7; fx.burst('spark', p.x + Math.cos(a) * 0.8, 0.2, p.z + Math.sin(a) * 0.8, 1, { up: 1.6 }); }
      p.t = onIt ? p.t + dt : Math.max(0, p.t - dt * 2); p.setFill(clamp(p.t / cfg.upgrades.padStayS, 0, 1)); p.emblem.scale.setScalar(1 + 0.25 * clamp(p.t / cfg.upgrades.padStayS, 0, 1));
      p.emblem.position.y = 0.3 + (can ? Math.sin(S.t * 3 + p.x) * 0.07 + 0.08 : 0); p.emblem.rotation.y += dt * (can ? 1.2 : 0.2); p.can = can; p.price = price;
      if (p.t >= cfg.upgrades.padStayS) { p.t = 0; buy(p.kind, true); }
      if (d < 9) near = near || s;
    }
    S.padSlot = near;
  }

  // ---- the restoration garden: one place fixed up over six saved stages, a tool each, then the before/after reveal and the opening
  const TOOL_ICON = { rake: 'rake', trim: 'shears', fix: 'hammer', water: 'can', plant: 'seed' };
  // where each tool rides on Buzzy's right fender: [x, y, z, turn x, turn y, turn z, scale]
  const TOOL_POSE = { rake: [0.56, 0.5, 0.62, 0.5, 0, -0.2, 0.72], trim: [0.58, 0.58, 0.3, 0.1, 0, -0.35, 0.95], fix: [0.58, 0.56, 0.42, 0.25, 0, -0.45, 0.95], water: [0.6, 0.6, 0.5, 0, -Math.PI / 2, 0, 1.05], plant: [0.6, 0.6, 0.52, 0, 0.5, 0, 1.05] };
  /** Checks Buzzy (at garden-local lx, lz) against the current stage: a spot reached is done; at the end the ribbon. */
  function restStep(s, lx0, lz0, lx, lz) {
    const r = S.save.rest; if (S.restBusy || s !== cur()) return;
    if (r.st >= 1 && r.st <= 5 && RS.stages[r.st].cover) coverStep(s, r.st, lx0, lz0, lx, lz);
    else if (r.st >= 1 && r.st <= 5) { const j = L.restHit(s.spots[r.st], r.got, lx, lz, RS.stages[r.st].r); if (j >= 0) restHitAt(s, r.st, j); }
    else if (r.st === L.REST_READY && lz < 1.1 && lz > -0.6 && Math.abs(lx - s.g.w / 2) < L.GATE_HALF_M) openGarden(s);
  }
  /** The layer of covering stage i for garden g: laid out from the seed, then as far cleared as the save says. */
  function layerFor(g, i) {
    const ly = L.layerMake(cfg, g, i), r = S.save.rest; ly.m0 = ly.m.slice();
    if (r.st > i) L.layerClear(ly); else if (r.st === i && r.cov) L.layerUnpack(ly, r.cov);
    return ly;
  }
  /** A covering stage (rake the leaves, water the dry ground): Buzzy clears the layer under its deck; every tenth pays, most of it ends the stage. */
  function coverStep(s, i, x0, z0, x1, z1) {
    const ly = s.layers[i], st = RS.stages[i], kt = S.kart, n = L.layerSweep(ly, x0, z0, x1, z1, deckW() / 2 + 0.15); if (!n) { S.coverIdle = (S.coverIdle || 0) + 1 / 60; return; }
    S.coverIdle = 0; s.rest.layerDirty(i); const fxn = -Math.sin(kt.ang), fzn = -Math.cos(kt.ang), px = kt.x + fxn * 0.8, pz = kt.z + fzn * 0.8;
    if (RK(i) === 'rake') { if (rnd() < 0.6) fx.burst('leaf', px, 0.25, pz, 2, { spread: deckW() / 2, col: ['#d9822b', '#e9b13b', '#c4552d'][Math.floor(rnd() * 3)], dx: -fxn * 1.2, dz: -fzn * 1.2 }); if (S.t - (S.rustAt ?? -9) > 0.28) { S.rustAt = S.t; audio.sfx('rustle'); } }
    else { if (rnd() < 0.7) fx.burst('drop', kt.x + Math.sin(kt.ang) * -0.2, 1.0, kt.z, 2, { spread: 0.15, dx: fxn * 2.2, dz: fzn * 2.2 }); if (rnd() < 0.25) fx.burst('spark', px, 0.2, pz, 1, { spread: deckW() / 2 }); if (S.t - (S.rustAt ?? -9) > 0.4) { S.rustAt = S.t; audio.sfx('splash'); } }
    const sh = L.layerShare(ly), step = Math.floor(sh / st.per);
    if (step > (S.coverStep ?? Math.floor((sh - n / ly.total) / st.per))) { S.coverStep = step; award(st.coins, kt.x, 1.4, kt.z); reward('fix'); act('fist', 0.8, A.fistGapS); S.swing = 1; joy(0.5); audio.sfx('chime'); fx.ring(kt.x, kt.z, RK(i) === 'rake' ? '#e9b13b' : '#9fd8ee', 0.4, 2.2, 0.5, 0.45); }
    if (sh >= st.done) { L.layerClear(ly); s.rest.layerFade(i); S.coverStep = undefined; fx.burst(RK(i) === 'rake' ? 'leaf' : 'spark', s.ox + s.g.w / 2, 0.6, s.oz + s.g.d / 2, 24, { spread: s.g.w * 0.4, col: RK(i) === 'rake' ? '#e9b13b' : undefined }); stageDone(s, i); }
  }
  /** Spot j of stage i is done: the thing is fixed with its tool's effect and sound, a few coins, and the stage ends with the last one. */
  function restHitAt(s, i, j) {
    const r = S.save.rest, p = s.spots[i][j], x = s.ox + p.x, z = s.oz + p.z, kind = RK(i), kt = S.kart; if (r.got.includes(j)) return;
    r.got.push(j); s.rest.hit(i, j); reward('fix'); lookAt(x, z, 1); joy(0.6); act('fist', 0.8, A.fistGapS); S.swing = 1; award(RS.stages[i].coins, x, 0.9, z);
    const toward = { dx: (kt.x - x) * 1.6, dz: (kt.z - z) * 1.6 };
    if (kind === 'rake') { for (const c of ['#d9822b', '#e9b13b', '#c4552d']) fx.burst('leaf', x, 0.4, z, 8, { spread: 0.5, col: c, ...toward }); fx.burst('dust', x, 0.2, z, 6, { spread: 0.4 }); audio.sfx('rustle'); later(() => audio.sfx('pop'), 160); }
    if (kind === 'trim') { const hx = p.side < 0 ? s.ox - 0.1 : s.ox + s.g.w + 0.1; for (let k = 0; k < 3; k++) later(() => { audio.sfx('cut'); fx.burst('leaf', hx, 0.9, z, 7, { spread: 0.5 }); fx.burst('clip', hx, 0.8, z, 5, { spread: 0.4 }); }, k * 130); later(() => { audio.sfx('pop'); fx.burst('spark', hx, 1.1, z, 6, { spread: 0.4 }); fx.ring(hx, z, '#fff1d6', 0.3, 1.6, 0.4, 0.5); }, 420); }
    if (kind === 'fix') { const fxp = p.side < 0 ? s.ox : s.ox + s.g.w; for (let k = 0; k < 3; k++) later(() => { audio.sfx('bump'); fx.burst('spark', fxp, 0.5 + k * 0.12, z + (k - 1) * 0.45, 6, { spread: 0.15 }); fx.burst('dust', fxp, 0.2, z + (k - 1) * 0.45, 4, { spread: 0.2 }); S.shake = calm() ? 0 : 0.35; }, k * 170); later(() => { audio.sfx('ribbon'); fx.ring(fxp, z, '#f6c95a', 0.3, 1.8, 0.5, 0.5); }, 560); }
    if (kind === 'water') { fx.burst('drop', kt.x, 1.1, kt.z, 16, { spread: 0.2, dx: (x - kt.x) * 1.4, dz: (z - kt.z) * 1.4 }); fx.burst('drop', x, 0.3, z, 12, { spread: 0.5 }); fx.ring(x, z, '#9fd8ee', 0.3, 1.8, 0.6, 0.55); audio.sfx('splash'); later(() => { fx.burst('spark', x, 0.3, z, 8, { spread: 0.5 }); fx.ring(x, z, '#a6dc7a', 0.2, 1.4, 0.6, 0.5); audio.sfx('chime'); }, 450); }
    if (kind === 'plant') { fx.burst('dust', x, 0.2, z, 6, { spread: 0.3 }); audio.sfx('pop'); later(() => { audio.sfx('grow'); fx.burst('petal', x, 0.6, z, 14, { spread: 0.5 }); fx.burst('spark', x, 0.7, z, 5, { spread: 0.3 }); fx.ring(x, z, '#f3a0b8', 0.3, 1.6, 0.6, 0.5); }, 250); }
    if (r.got.length >= s.spots[i].length) stageDone(s, i);
    persist();
  }
  /** Stage i is finished (0 is the mowing): a stamp chip, the stage's coins, the neighbour claps; then the next tool, or the reveal after the last. */
  function stageDone(s, i) {
    const kt = S.kart, r = S.save.rest; S.restBusy = true; r.st = i + 1; r.got = []; persist(); // saved at once: a reload resumes at the next stage
    say(ICONS.check, T('stage_done').replace('{n}', i + 1), 2.2); audio.sfx('ribbon'); fx.burst('confetti', kt.x, 1.6, kt.z, 18, { spread: 0.8 }); fx.ring(kt.x, kt.z, '#f6c95a', 0.5, 3.2, 0.7, 0.5);
    act('cheer', 1.4); joy(1.4); nbDo(s, 'clap', 1.8); reward('stage'); if (RS.stages[i].bonus) later(() => award(RS.stages[i].bonus, kt.x, 1.4, kt.z), 300);
    after(1.5, () => { if (r.st <= 5) newTool(r.st); else showRestored(s); });
  }
  /**
   * How many tall things (visible hedges, mounds, flowers, planks, garden trees, bushes, walls) cut the sight line from the
   * camera point c to the aim point t, closer than `near` of the way: each is a round column (x, z, radius, height), and it
   * blocks when the line passes over its footprint lower than its top. 0 means a clear foreground.
   */
  function blockers(s, c, t, near = 0.9) {
    const all = [];
    for (const it of (s.rest && s.rest.items) || []) for (const m of [it.pre, it.post]) {
      if (!m || !m.visible) continue; const g = m.geometry; if (!g.boundingBox) g.computeBoundingBox(); const bb = g.boundingBox;
      all.push([m.position.x + (bb.min.x + bb.max.x) / 2, m.position.z + (bb.min.z + bb.max.z) / 2, Math.hypot(bb.max.x - bb.min.x, bb.max.z - bb.min.z) / 2 + 0.15, bb.max.y * m.scale.y + 0.15]);
    }
    for (const p of s.g.props) if (p.kind !== 'rock') all.push([s.ox + p.x, s.oz + p.z, p.kind === 'tree' ? 1.4 : p.kind === 'wall' ? p.len / 2 : p.kind === 'fountain' ? 1.6 : 0.5, p.kind === 'tree' ? 4 : p.kind === 'fountain' ? 1.8 : 0.7]);
    const vx = t[0] - c[0], vz = t[2] - c[2], D = Math.hypot(vx, vz) || 1, fx = vx / D, fz = vz / D;
    let n = 0; for (const [x, z, r, h] of all) {
      const dx = x - c[0], dz = z - c[2], f = dx * fx + dz * fz, l = Math.abs(dx * fz - dz * fx); if (l > r || f < -r || f > D * near) continue;
      const y = c[1] + (t[1] - c[1]) * Math.max(0, f - r) / D; if (y < h) n++; // the sight line's lowest point over the footprint
    }
    return n;
  }
  /** The tool of stage i drops onto Buzzy: a look from the front, a chip that names it. */
  function newTool(i) {
    const kind = RK(i), kt = S.kart; S.restBusy = false; if (!cur().rest) return;
    say(ICONS[TOOL_ICON[kind]], T('new_tool').replace('{x}', T('tn_' + kind)), 2.8); audio.sfx('upgrade'); later(() => audio.sfx('chime'), 420); reward('tool');
    act('hold', 1.1); later(() => { act('cheer', 1.1); fx.burst('spark', kt.x, 1.3, kt.z, 12, { spread: 0.5 }); fx.ring(kt.x, kt.z, '#fff1d6', 0.4, 2.4, 0.5, 0.5); }, 450); joy(1.2);
    // a look from the front (a portrait frame suits Buzzy's narrow front, not its long side): turned a little or brought closer
    // until the camera stands inside the garden, so a tree or hedge outside never fills the frame
    // a look from the front and above (a portrait frame suits Buzzy's narrow front; Buzzy keeps driving during the beat, so a
    // camera at about 4 m stays over the hedges, mounds, posts and tall grass it passes): the first turn and distance whose
    // camera stands inside the garden with a clear sight line, else the clearest
    const s = cur();
    const E = 1.2, out = ([x, , z]) => x < s.ox - E || x > s.ox + s.g.w + E || z < s.oz - E || z > s.oz + s.g.d + E;
    const inside = (c) => () => { const [x, y, z] = c(); return [clamp(x, s.ox - E, s.ox + s.g.w + E), y, clamp(z, s.oz - E, s.oz + s.g.d + E)]; }; // Buzzy drives on during the beat: the camera never strays past the fence into the wild planting
    const keys = ([y, d, h]) => [[inside(heroCam(5.8 * d, 2.2 * d, 2.5 * h, y)), heroAim(0.75, 0.1)], [inside(heroCam(5.1 * d, 1.9 * d, 2.1 * h, y)), heroAim(0.75, 0.1)]];
    const cost = (o) => [[heroCam(5.8 * o[1], 2.2 * o[1], 2.5 * o[2], o[0]), heroAim(0.75, 0.1)], [heroCam(5.1 * o[1], 1.9 * o[1], 2.1 * o[2], o[0]), heroAim(0.75, 0.1)]].reduce((n, [c, t]) => { const p = c(); return n + (out(p) ? 5 : 0) + blockers(s, p, t()); }, 0);
    let best = null, bc = 1e9; for (const o of [[0, 1, 1.6], [0.5, 1, 1.6], [-0.5, 1, 1.6], [0, 0.85, 1.6], [0.9, 0.85, 1.6], [-0.9, 0.85, 1.6], [0, 0.9, 2]]) { const c = cost(o); if (c < bc) { bc = c; best = o; } if (!c) break; }
    const [a, b] = keys(best);
    director.play({ id: 'tool', pri: 3, len: RS.toolS, bars: true, hero: true, force: true, cut: true, shot: shots([[0, a[0], a[1]], [0.6, b[0], b[1]], [1, b[0], b[1]]]) });
  }
  /**
   * While a hero shot runs, the garden's hedges, mounds, planks and trees standing between the camera and Buzzy leave the
   * camera's layer (their visibility and animations stay as they are), so nothing near the lens hides the hero; they come back
   * the frame the shot ends.
   */
  let cutaway = new Set();
  function clearShot(on) {
    const keep = new Set(), s = on && cur();
    if (s) {
      const cp = world.camera.position, kt = S.kart, vx = kt.x - cp.x, vz = kt.z - cp.z, D = Math.hypot(vx, vz) || 1, fx = vx / D, fz = vz / D;
      for (const m of [...((s.rest && s.rest.items) || []).flatMap((it) => [it.pre, it.post]), ...((s.dress && s.dress.trees) || []).flatMap((t) => [t.leaf, t.trunk])]) {
        if (!m) continue; const g = m.geometry; if (!g.boundingSphere) g.computeBoundingSphere(); const b = g.boundingSphere, r = b.radius * m.scale.x;
        const dx = m.position.x + b.center.x - cp.x, dz = m.position.z + b.center.z - cp.z, f = dx * fx + dz * fz, l = Math.abs(dx * fz - dz * fx);
        if (f > -r && f < D - 0.6 && l < r + 0.5 + f * 0.4) keep.add(m);
      }
    }
    for (const m of cutaway) if (!keep.has(m)) m.layers.mask = 1;
    for (const m of keep) m.layers.mask = 0;
    cutaway = keep;
  }
  /** Puts the current stage's tool on Buzzy (and takes it off elsewhere); it drops in with a bounce and swings on each spot. */
  function syncTool(dt) {
    const s = cur(), r = S.save.rest, want = play && s.rest && r.st >= 1 && r.st <= 5 ? RK(r.st) : null;
    if (S.toolK !== want) { if (S.tool) { S.tool.parent.remove(S.tool); S.tool.geometry.dispose(); S.tool = null; } S.toolK = want; if (want) { S.tool = s.rest.tool(want); S.toolT = 0; buzzy.group.add(S.tool); } }
    if (!S.tool) return; S.toolT += dt; S.swing = Math.max(0, (S.swing || 0) - dt * 2.2);
    const P = TOOL_POSE[want], t = S.toolT, fall = Math.max(0, 1 - t / 0.35), land = clamp((t - 0.35) / 0.3, 0, 1), sw = Math.sin(S.swing * Math.PI * 3) * 0.45 * S.swing;
    S.tool.position.set(P[0], P[1] + fall * fall * 1.6, P[2]); S.tool.rotation.set(P[3] + sw, P[4], P[5] + Math.sin(S.t * 3) * 0.03); S.tool.scale.setScalar(P[6] * (1 + Math.sin(land * Math.PI) * 0.22));
  }
  /** The goal of the guide trail in the restoration garden: the nearest spot of the stage, then the ribbon; null when there is none. */
  function restGoal(s) {
    const r = S.save.rest, kt = S.kart; if (!s.rest || S.restBusy || r.st < 1 || r.st > L.REST_READY) return null;
    if (r.st === L.REST_READY) return { x: s.rest.ribbon.x, z: s.rest.ribbon.z + 0.4 };
    if (RS.stages[r.st].cover) { if ((S.coverIdle || 0) < cfg.guide.missAfterS && !S.botGoal) return null; const p = L.layerNearest(s.layers[r.st], kt.x - s.ox, kt.z - s.oz); return p ? { x: s.ox + p.x, z: s.oz + p.z } : null; } // like the mowing: the trail shows the nearest patch left once nothing is cleared for a moment
    let best = null, bd = 1e9; s.spots[r.st].forEach((p, j) => { if (r.got.includes(j)) return; const x = s.ox + p.x, z = s.oz + p.z, d = Math.hypot(x - kt.x, z - kt.z); if (d < bd) { bd = d; best = { x, z }; } });
    return best;
  }
  /** The progress pill during the tool stages: spots done of the stage, and the tool with the stage number. */
  function restHud() {
    const s = cur(), r = S.save.rest, on = play && s.rest && r.st >= 1 && r.st < L.REST_OPEN;
    if (!on) { if (S.stageHud) { S.stageHud = false; ui.stage(null); ui.setProgress(L.coverage(s.g), L.percent(s.g), s.stars); } return; }
    S.stageHud = true; const i = Math.min(r.st, 5), cov = r.st <= 5 && RS.stages[i].cover, of = cov ? 1 : s.spots[i].length, n = r.st === L.REST_READY ? of : cov ? Math.min(1, L.layerShare(s.layers[i]) / RS.stages[i].done) : r.got.length;
    const ready = r.st === L.REST_READY; // one number only: the current stage's own progress; the caption names the stage
    ui.stage({ frac: ready ? 1 : n / of, num: ready || cov ? `${Math.floor((ready ? 1 : n) * 100)}%` : `${n}/${of}`, cap: ready ? T('tl_open') : T('c_stage').replace('{x}', T('tl_' + RK(i))).replace('{n}', r.st + 1) });
  }
  /**
   * The garden as it was, drawn once from the reveal camera: the untouched lawn and every thing in its first look,
   * into a half-size picture. The lawn and the things are put back before the next frame.
   */
  function beforePic(s, from, to) {
    const cam = world.camera, sun = world.sun, keep = s.g.mask.slice(), hid = S.bales.map((b) => b.m).filter((m) => m.visible);
    s.g.mask.set(s.raw); s.lawn.flush(); if (s.rest) s.rest.look(true); s.lawn.setBloom(-1); for (const m of hid) m.visible = false; if (S.tool) S.tool.visible = false;
    cam.position.set(from[0], from[1], from[2]); cam.lookAt(to[0], to[1], to[2]); cam.updateMatrixWorld();
    const tp = sun.target.position, o = sun.position.clone().sub(tp); tp.set(to[0], 0, to[2] - 4); sun.position.copy(tp).add(o); world.renderer.shadowMap.needsUpdate = true;
    world.render(0); const src = world.renderer.domElement, c = document.createElement('canvas'); c.width = Math.max(2, Math.round(src.width / 2)); c.height = Math.max(2, Math.round(src.height / 2)); c.getContext('2d').drawImage(src, 0, 0, c.width, c.height);
    s.g.mask.set(keep); s.lawn.flush(); if (s.rest) s.rest.look(false, S.save.rest.st, S.save.rest.got); s.lawn.setBloom(s.bloom); for (const m of hid) m.visible = true; if (S.tool) S.tool.visible = true;
    return c;
  }
  /** A finished garden's own short reveal: the wild lawn as it was found, wiped away to the mown one. Returns its length in seconds. */
  function gardenReveal(s) {
    const g = s.g, cx = s.ox + g.w / 2, from = [cx + 8, 16.5, s.oz + g.d + 10], to = [cx - 0.4, 0, s.oz + g.d * 0.47], len = cfg.finish.revealS, push = [from[0] - 1.3, from[1] - 1.8, from[2] - 1.5];
    const pic = beforePic(s, from, to), w0 = len * 0.25, w1 = len * 0.7; reward('reveal'); ui.quiet(true);
    ui.reveal(pic, T('before'), T('after')); director.play({ id: 'reveal', pri: 6, len, bars: true, force: true, cut: true, away: 0.95, shot: shots([[0, from, to], [0.5, from, to], [1, push, to]]) });
    S.ents.push({ t: 0, step(dt) { this.t += dt; const k = clamp((this.t - w0) / (w1 - w0), 0, 1); ui.revealK(ease(k)); if (!this.sw && this.t > w0) { this.sw = true; audio.sfx('whoosh'); } if (k >= 1) { ui.reveal(null); audio.sfx('rare'); return false; } return true; } });
    return len;
  }
  /** From cfg.finish.autoAt of a garden the last tufts cut themselves, in a wave that spreads out from Buzzy: nobody hunts the last blade. */
  function autoFinish(s) {
    s.auto = true; const g = s.g, kx = S.kart.x - s.ox, kz = S.kart.z - s.oz, secs = cfg.finish.sweepS;
    const left = L.uncut(g).map((i) => { const x = (i % g.cols + 0.5) * g.cell, z = (Math.floor(i / g.cols) + 0.5) * g.cell; return { x, z, d: Math.hypot(x - kx, z - kz) }; }).sort((a, b) => a.d - b.d);
    if (!left.length) return; s.sweep = true; audio.sfx('whoosh'); director.play({ id: 'sweep', pri: 5, len: secs + 0.2, at: () => ({ x: s.ox + g.w / 2, z: s.oz + g.d / 2 }), dist: Math.max(camDist(), g.d * 1.25, g.w * 2.3), pitch: 1.2, bars: true, force: true }); fx.ring(S.kart.x, S.kart.z, '#fff1d6', 0.6, 7, secs * 0.6, 0.5); act('cheer', 1.4); reward('milestone'); // the whole garden stays in view while the wave runs; the gate's own shot is skipped
    let at = 0; S.ents.push({ t: 0, step(dt) { this.t += dt; const upTo = Math.ceil(left.length * Math.min(1, this.t / secs)); for (; at < upTo; at++) { const q = left[at]; if (cutAt(s, q.x, q.z, g.cell * 1.5) > 0 && at % 5 === 0) fx.burst('clip', s.ox + q.x, 0.25, s.oz + q.z, calm() ? 2 : 5); } if (at >= left.length) s.sweep = false; return at < left.length; } });
  }
  /** The reveal: the before picture covers the world, a glowing line wipes it away to the garden now, then fireworks. */
  function showRestored(s) {
    const g = s.g, cx = s.ox + g.w / 2, from = [cx + 8, 16.5, s.oz + g.d + 10], to = [cx - 0.4, 0, s.oz + g.d * 0.47], len = RS.revealS, push = [from[0] - 1.3, from[1] - 1.8, from[2] - 1.5];
    S.restBusy = true; reward('reveal'); audio.duck(0.6); const pic = calm() ? null : beforePic(s, from, to);
    if (pic) { ui.reveal(pic, T('before'), T('after')); director.play({ id: 'reveal', pri: 6, len, bars: true, force: true, cut: true, away: 0.95, shot: shots([[0, from, to], [0.44, from, to], [1, push, to]]) }); }
    const w0 = len * 0.16, w1 = len * 0.42;
    S.ents.push({ t: 0, step(dt) {
      this.t += dt; const t = this.t;
      if (pic) { const k = clamp((t - w0) / (w1 - w0), 0, 1); ui.revealK(ease(k)); if (!this.sw && t > w0) { this.sw = true; audio.sfx('whoosh'); } if (k >= 1 && !this.off) { this.off = true; ui.reveal(null); } }
      if (!this.st && t > w1) { this.st = true; audio.sfx('rare'); say(ICONS.star, T('restored'), 3); nbDo(s, 'cheer', 2.5); act('cheer', 1.8); joy(1.8);
        for (let i = 0; i < 7; i++) later(() => { const x = cx + (rnd() - 0.5) * g.w * 0.8, z = s.oz + g.d * (0.2 + rnd() * 0.6), y = 3 + rnd() * 2; fx.burst('confetti', x, y, z, calm() ? 10 : 24, { spread: 0.35, up: 2.5 }); fx.burst('spark', x, y, z, 8, { spread: 0.25 }); audio.sfx('pop'); }, 120 + i * 260); }
      if (t > len) { if (!this.off) ui.reveal(null); S.restBusy = false; persist(); return false; }
      return true; } });
  }
  /** The opening: Buzzy drives through the ribbon, it snaps, the gate swings open and the visitors come in and pay. */
  function openGarden(s) {
    const r = S.save.rest, gx = s.dress.gate.x, gz = s.dress.gate.z; r.st = L.REST_OPEN; r.got = []; S.restBusy = true; s.hold = S.t + RS.holdS;
    s.rest.snip(); audio.sfx('gate'); later(() => audio.sfx('party'), 250); reward('open');
    for (const sd of [-1, 1]) { fx.burst('confetti', gx + sd * L.GATE_HALF_M, 1.4, gz, 26, { spread: 0.5, up: 3 }); fx.burst('spark', gx + sd * L.GATE_HALF_M, 1.2, gz, 10, { spread: 0.3 }); }
    fx.ring(gx, gz, '#f6c95a', 0.5, 4.5, 0.8, 0.6); fx.burst('petal', gx, 1.2, gz, 16, { dz: 2 });
    s.gateOpen = true; s.gateT = 0; if (s.n < cfg.gardens.length - 1) { const nx = slot(s.n + 1); if (nx.stars === 0 && !S.cuts[s.n + 1]) { nx.grow = 0; nx.lawn.setGrow(0); } }
    say(ICONS.check, T('opened'), 2.6); later(() => say(ICONS.paw, T('visitors'), 2.8), 2700); award(RS.openCoins, gx, 1.4, gz + 1); act('cheer', 2); joy(2); nbDo(s, 'cheer', 3);
    s.visitors = [...(s.visitors || []), ...visitorsIn(s, true)];
    const mid = () => [S.kart.x * 0.65 + gx * 0.35, 0.9, S.kart.z * 0.65 + gz * 0.35 + 0.8]; // the look stays on Buzzy, with the gate beside it
    director.play({ id: 'opening', pri: 5, len: 3.6, bars: true, force: true, cut: true, away: 0.85, shot: shots([[0, [gx + 3.4, 3.4, gz - 7.2], mid], [1, [gx + 2.6, 3, gz - 6.2], mid]]) }); // from the lane outside the gate: Buzzy's face as the ribbon snaps, the restored garden behind it, the visitors walking in past the camera // high and back: Buzzy, the gate and the visitors all in frame
    if (canShare) later(() => { const c = say(ICONS.share, T('share_b'), 6); c.style.pointerEvents = 'auto'; c.addEventListener('pointerdown', (e) => { e.stopPropagation(); shareIt(T('restored') + ' ' + T('g_' + s.g.id)); }, { once: true }); }, 5600);
    after(1.2, () => { S.restBusy = false; }); persist();
  }
  /** The visitors: the district's other neighbours, walking in through the gate (`walk`) or already in the garden. */
  function visitorsIn(s, walk) {
    const g = s.g, gx = s.ox + g.w / 2, R = L.rng(g.seed + 401);
    return RS.visitors.map((id, i) => {
      const m = Cast.buildNeighbour(world, id); let tx = g.w / 2 + (i - 2) * 1.2, tz = 3 + i * 0.8;
      for (let t = 0; t < 60; t++) { const x = 1.6 + R() * (g.w - 3.2), z = 2.4 + R() * g.d * 0.6; if (L.clearAt(g, x, z) > 0.9) { tx = x; tz = z; break; } }
      const v = { m, i, tx: s.ox + tx, tz: s.oz + tz, mode: walk ? 'run' : 'idle', t: 0, pay: walk ? RS.visitorPayForS : 0, next: between(RS.visitorEveryS) + i * 0.7 };
      if (walk) m.group.position.set(gx + (i - 2) * 0.45, 0, s.oz - 2.2 - i * 1.15); else m.group.position.set(v.tx, 0, v.tz);
      m.group.rotation.y = walk ? 0 : rnd() * 6; world.scene.add(m.group); return v;
    });
  }
  function stepVisitors(s, dt) {
    for (const v of s.visitors) {
      const p = v.m.group.position; v.t += dt;
      if (v.mode === 'run') { // through the gate first, then to its spot on the lawn
        const inside = p.z > s.oz + 0.9, gx = s.ox + s.g.w / 2, side = Math.abs(S.kart.z - s.oz) < 2.5 && Math.abs(S.kart.x - gx) < 2 ? (S.kart.x < gx ? 1 : -1) * 1.25 : (v.i - 2) * 0.3, ax = inside ? v.tx : gx + side, az = inside ? v.tz : s.oz + 1.4, dx = ax - p.x, dz = az - p.z, d = Math.hypot(dx, dz);
        if (inside && d < 0.25) { v.mode = 'wave'; v.t = 0; } else if (d > 0.001) { const sp = Math.min(d, 2.7 * dt); p.x += dx / d * sp; p.z += dz / d * sp; v.m.group.rotation.y = Math.atan2(dx, dz); }
      } else { // watching Buzzy, and now and then a wave, a clap, a hop or a dance
        const to = Math.atan2(S.kart.x - p.x, S.kart.z - p.z), da = Math.atan2(Math.sin(to - v.m.group.rotation.y), Math.cos(to - v.m.group.rotation.y)); v.m.group.rotation.y += da * Math.min(1, dt * 3);
        if (v.t > (v.mode === 'idle' ? 2.5 + (v.i % 3) : 1.5)) { v.mode = v.mode === 'idle' ? ['wave', 'clap', 'jump', 'dance', 'cheer'][(v.i + Math.floor(S.t)) % 5] : 'idle'; v.t = 0; }
      }
      { const d = Math.hypot(p.x - S.kart.x, p.z - S.kart.z), keep = K.radiusM + (v.mode === 'run' ? 0.2 : 0.45); if (d < keep && d > 0.01) { p.x += (p.x - S.kart.x) / d * (keep - d); p.z += (p.z - S.kart.z) / d * (keep - d); } } // they step out of Buzzy's way
      v.m.update(dt, S.t + v.i * 0.37, v.mode);
      // pays only near Buzzy, not by current garden: Buzzy stands in the gate right after the opening
      if (v.pay > 0 && v.mode !== 'run') { v.pay -= dt; v.next -= dt; if (v.next <= 0) { v.next = between(RS.visitorEveryS); if (Math.abs(S.kart.z - p.z) < 22) { award(RS.visitorCoins, p.x, 1.7, p.z); fx.burst('spark', p.x, 1.6, p.z, 4, { spread: 0.2 }); if (v.mode === 'idle') { v.mode = 'cheer'; v.t = 0; } } } }
    }
  }

  // ---- FTUE: an interactive spotlight; each step ends when the player does the real thing, and pays a few coins
  function ftueNext(n) { if (S.save.ftue < n) { S.save.ftue = n; audio.sfx('ribbon'); if (play) later(() => award(R.ftueCoins, S.kart.x, 1.6, S.kart.z), 250); if (n >= 7) { S.save.ftueDone = true; ui.showSkip(false); } } }
  /** The nearest pad Buzzy can pay for, while on the lane and not yet driven past it; the goal line and the guide share it. */
  function padGoal() {
    const s = cur(), kt = S.kart; if (kt.z > s.oz) return null; let best = null, bd = 12;
    for (const q of S.slots.values()) for (const p of q.pads) { const d = Math.hypot(p.x - kt.x, p.z - kt.z); if (p.can && d < bd && kt.z > p.z - 2) { best = p; bd = d; } }
    return best;
  }
  /** The goal line: one short sentence for what to do now, from the tutorial step or the garden's state. */
  function goalText() {
    if (!play || S.sheet) return ''; const s = cur(), kt = S.kart, f = S.save.ftueDone ? 9 : S.save.ftue, st = cfg.stars, pc = (k) => Math.round(st[Math.min(k, 2)] * 100), last = S.cur >= cfg.gardens.length - 1;
    if (f === 0) return T('h_drag'); if (f === 1) return T('h_grass');
    if (f === 2 && S.bales.some((q) => q.state === 'rest')) return T('h_bale');
    if (f === 6 && S.newAlbum) return T('h_album');
    if (s.rest && S.save.rest.st < L.REST_OPEN) { const r = S.save.rest; return r.st === 0 ? T('h_rmow').replace('{p}', pc(0)) : r.st <= 5 ? T('h_' + RK(r.st)) : T('h_open'); }
    if (!s.gateOpen) return f === 3 && L.coverage(s.g) >= 0.3 && s.g.finds.some((q) => q.kind === 'friend' && !q.found) ? T('h_friend') : T('h_mow1').replace('{p}', pc(0));
    if (kt.z > s.oz) return s.stars < 3 && S.noProg <= 8 ? T('h_mow').replace('{p}', pc(s.stars)).replace('{n}', s.stars + 1) : T(last ? 'h_done' : 'h_gate');
    if (padGoal()) return T('h_pad');
    return T(last ? 'h_done' : 'h_next');
  }
  function ftueTarget() {
    if (!play || S.save.ftueDone || S.sheet) return null; const s = cur(), kt = S.kart, f = S.save.ftue, u = ui.unit();
    if (f === 0) { const p = toScreen(kt.x, 0.6, kt.z - 1); return { x: p.x, y: p.y, r: 250 * u, hint: S.stick.on ? null : 'thumb', hx: p.x, hy: p.y + 330 * u, dim: cfg.ftue.dimFirst, world: null }; }
    if (f === 1) { const p = toScreen(kt.x, 0.5, kt.z - 1.2); return { x: p.x, y: p.y, r: 330 * u, dim: cfg.ftue.dimFirst }; }
    if (f === 2) { const b = S.bales.find((q) => q.state === 'rest'); if (!b) return null; const p = toScreen(b.x, 0.4, b.z); return { x: p.x, y: p.y, r: 120 * u, hint: 'ring', dim: 0.4, world: b, on: p.on }; }
    if (f === 3) { const fd = s.g.finds.find((q) => q.kind === 'friend' && !q.found); if (!fd) { if (!S.ents.length) S.save.ftue = 4; return null; } if (L.coverage(s.g) < 0.3) return null; const w = { x: s.ox + fd.x, z: s.oz + fd.z }, p = toScreen(w.x, 0.4, w.z); return { x: p.x, y: p.y, r: 120 * u, hint: 'ring', dim: 0.35, world: w, on: p.on }; }
    if (f === 4) { if (!s.gateOpen || S.cur > 0) { if (S.cur > 0) S.save.ftue = 5; return null; } const w = { x: s.dress.gate.x, z: s.dress.gate.z }, p = toScreen(w.x, 0.6, w.z); return { x: p.x, y: p.y, r: 170 * u, dim: 0.3, world: w, on: p.on }; }
    if (f === 5) { const ps = [...S.slots.values()].flatMap((q) => q.pads).filter((p) => p.can); if (!ps.length) return null; const w = ps.sort((a, b) => Math.hypot(a.x - kt.x, a.z - kt.z) - Math.hypot(b.x - kt.x, b.z - kt.z))[0]; if (Math.hypot(w.x - kt.x, w.z - kt.z) > 12) return null; const p = toScreen(w.x, 0.4, w.z); return { x: p.x, y: p.y, r: 130 * u, hint: 'ring', dim: 0.35, world: w, on: p.on }; }
    if (f === 6) { if (!S.newAlbum) return null; const r = ui.E.album.getBoundingClientRect(), rr = root.getBoundingClientRect(); return { x: r.left - rr.left + r.width / 2, y: r.top - rr.top + r.height / 2, r: 70 * u, hint: 'ring', dim: 0.3 }; }
    return null;
  }

  // ---- guidance: a dotted petal trail from Buzzy to the goal, and an arrow beside Buzzy when the goal is off screen
  const dotGeo = new THREE.CircleGeometry(0.11, 10); dotGeo.rotateX(-Math.PI / 2);
  const dotMat = new THREE.MeshBasicMaterial({ color: 0xff7a59, transparent: true, opacity: 0.95, depthWrite: false }), dots = [];
  for (let i = 0; i < 12; i++) { const m = new THREE.Mesh(dotGeo, dotMat); m.visible = false; m.renderOrder = 3; world.scene.add(m); dots.push(m); }
  function stepGuide(dt, ft) {
    const s = cur(), kt = S.kart, cov = L.coverage(s.g); let goal = null, aim = false; // aim: a fix-up spot or the gate, where the arrow shows even on screen
    if (ft && ft.world) goal = ft.world;
    else if (play && !S.sheet) {
      const rg = restGoal(s);
      if (rg) { goal = rg; aim = true; }
      else if (s.gateOpen && S.cur < cfg.gardens.length - 1 && (cov >= 1 || s.stars >= 3 || S.noProg > 8) && kt.z > s.oz) { goal = { x: s.dress.gate.x, z: s.dress.gate.z - 1.5 }; aim = true; } // same test as the goal line's "Drive through the gate"
      else if (cov >= cfg.guide.missFrom && cov < 1 && S.noProg > cfg.guide.missAfterS && Math.abs(kt.z - s.oz - s.g.d / 2) < s.g.d / 2 + 1) { S.guideT -= dt; if (S.guideT <= 0 || !S.patch) { S.guideT = 0.8; const p = L.nearestUncut(s.g, kt.x - s.ox, kt.z - s.oz); S.patch = p ? { x: s.ox + p.x, z: s.oz + p.z } : null; if (S.patch) fx.burst('spark', S.patch.x, 0.3, S.patch.z, 3, { spread: 0.2 }); } goal = S.patch; }
      else if (padGoal()) { const p = padGoal(); goal = Math.hypot(p.x - kt.x, p.z - kt.z) > PAD_R ? p : null; }
      else if (S.cur < cfg.gardens.length - 1 && s.gateOpen && kt.z <= s.oz && kt.z > s.oz - LANE_M) { const nx = S.slots.get(S.cur + 1); if (nx) goal = { x: 0, z: nx.oz + nx.g.d - 1 }; }
    }
    if (S.cine > 0.05) goal = null; // a cinematic shows the moment alone: no trail, no arrow
    S.guide = goal; let shown = 0;
    if (goal) {
      const dx = goal.x - kt.x, dz = goal.z - kt.z, d = Math.hypot(dx, dz), n = Math.min(dots.length, Math.floor((d - 1.4) / 0.75));
      for (let i = 0; i < n; i++) { const k = 1.2 + (i + (S.t * 1.6) % 1) * 0.75, m = dots[i]; if (k > d - 0.3) continue; m.position.set(kt.x + dx / d * k, 0.16, kt.z + dz / d * k); m.scale.setScalar(0.7 + 0.3 * Math.sin((i / n) * Math.PI)); m.visible = true; shown = Math.max(shown, i + 1); }
      const p = toScreen(goal.x, 0.3, goal.z), top = ui.clearTop();
      const h = toScreen(kt.x, 0.8, kt.z), sd = Math.hypot(p.x - h.x, p.y - h.y), off = !p.on || p.y < top;
      if (off || (aim && d > 1.8 && sd > 90 * ui.unit())) { const a = Math.atan2(p.x - h.x, -(p.y - h.y)), rr = off ? 130 * ui.unit() : Math.min(130 * ui.unit(), sd * 0.5); ui.arrow(true, h.x + Math.sin(a) * rr, Math.max(top + 40 * ui.unit(), h.y - Math.cos(a) * rr), a); } else ui.arrow(false);
    } else ui.arrow(false);
    for (let i = 0; i < dots.length; i++) if (i >= shown || !goal) dots[i].visible = false;
  }

  // ---- input: a floating one-thumb stick anywhere on the screen, or the arrow keys / WASD
  const K = cfg.kart, HOLD_SHOTS = ['stars3', 'reveal']; // the reveal must not be cut short: its before picture is drawn from its exact camera
  if (play) {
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
    const pt = (e) => { const r = root.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    // a still tap acts on its lift, or after 450 ms still with no lift, or when the next press comes first (the app can
    // lose a lift for good); it acts once, so a late lift after that is ignored
    const tapQ = { on: false, x: 0, y: 0, t: 0 };
    const tapDrop = () => { tapQ.on = false; clearTimeout(tapQ.t); };
    const tapFire = () => { if (!tapQ.on) return; tapDrop(); tapAt(tapQ.x, tapQ.y); };
    const stickDown = (e) => { tapFire(); audio.unlock(); if (director.active() && !HOLD_SHOTS.includes(director.id()) && S.frames > 30) director.cancel(); const [x, y] = pt(e), st = S.stick; st.wait = null; st.at = performance.now(); st.on = true; st.id = e.pointerId; st.ox = st.sx = x; st.oy = st.sy = y; st.mag = 0; st.moved = 0; st.t0 = performance.now(); Object.assign(tapQ, { on: true, x, y, t: setTimeout(tapFire, 450) }); try { canvas.setPointerCapture(e.pointerId); } catch (er) { /* synthetic pointer */ } };
    on(canvas, 'pointerdown', stickDown);
    on(canvas, 'pointermove', (e) => {
      if (e.pointerId === S.stick.wait && performance.now() - S.stick.at >= 400) stickDown(e); // a touch held back by a quiet stuck finger takes over as it moves
      const st = S.stick; if (!st.on || e.pointerId !== st.id) return; st.at = performance.now();
      const u = ui.unit(), [x, y] = pt(e), dx = x - st.ox, dy = y - st.oy; // the ring stays where the thumb came down
      st.moved = Math.max(st.moved, Math.hypot(x - st.sx, y - st.sy)); if (st.moved >= 10) tapDrop(); S.dragSince = (S.dragSince || 0) + Math.hypot(x - (st.lx ?? x), y - (st.ly ?? y)); st.lx = x; st.ly = y;
      const l2 = Math.hypot(dx, dy); st.mag = l2 < K.stickDeadPx * u * 2 ? 0 : clamp(l2 / (K.stickFullPx * u * 2), 0, 1); st.dx = l2 ? dx / l2 : 0; st.dz = l2 ? dy / l2 : 0;
      if (S.dragSince > cfg.cine.cancelDragPx * u * 2 && director.active() && !HOLD_SHOTS.includes(director.id()) && !director.onHero()) director.cancel();
    });
    const up = (e) => { const st = S.stick; if (e.pointerId === st.wait) st.wait = null; if (e.pointerId !== st.id || !st.on) return; st.on = false; st.mag = 0; st.lx = st.ly = undefined; if (e.type === 'pointerup' && st.moved < 10 && performance.now() - st.t0 < 350) tapFire(); else if (e.type !== 'lostpointercapture') tapDrop(); };
    on(canvas, 'pointerup', up); on(canvas, 'pointercancel', up); on(canvas, 'lostpointercapture', up); // a new first finger above replaces one whose lift the app swallowed
    // a press off the lawn with the stick's own id means its lift was lost: stop the kart (a press on the lawn restarts it)
    on(window, 'pointerdown', (e) => { tapFire(); if (e.target !== canvas) up(e); }, true);
    on(window, 'keydown', (e) => { if (e.repeat) return; audio.unlock(); S.keys[e.code] = true; if (e.code === 'Space') honk(); if (e.code === 'KeyM') ui.E.mute.click(); if (e.code === 'Tab') { e.preventDefault(); if (ui.sheetOpen()) ui.closeSheet(); else if (!ui.E.album.hidden) ui.E.album.click(); } if (e.code === 'Escape') ui.closeSheet(); });
    for (const ev of ['pointerdown', 'pointerup', 'touchend', 'click']) on(window, ev, () => audio.unlock(), true); // any first touch starts the sound, also on a button
    on(window, 'keyup', (e) => { S.keys[e.code] = false; }); on(window, 'blur', () => { S.keys = {}; S.stick.on = false; S.stick.mag = 0; });
    on(document, 'visibilitychange', () => { audio.setHidden(document.hidden); if (document.hidden) { S.keys = {}; S.stick.on = false; S.stick.mag = 0; persist(); } });
  }
  function tapAt(x, y) { const h = toScreen(S.kart.x, 0.7, S.kart.z); if (Math.hypot(x - h.x, y - h.y) < 110 * ui.unit()) honk(); }
  function honk() { if (S.honkT > 0) return; S.honkT = K.honkCooldownS; buzzy.honk(); audio.sfx('honk'); fx.ring(S.kart.x, S.kart.z, '#fff1d6', 0.6, 2.6, 0.5, 0.5, 0.5); fx.ring(S.kart.x, S.kart.z, '#fff1d6', 0.4, 1.9, 0.6, 0.4, 0.5); S.jump = 0.5; joy(0.5); act('wow', 0.5); const s = cur(); nbDo(s, nearNb(s, 6) ? 'jump' : 'wave', nearNb(s, 6) ? 0.5 : 1.6); }
  function wish() {
    if (S.sheet) return [0, 0];
    let dx = S.stick.dx * S.stick.mag, dz = S.stick.dz * S.stick.mag; const k = S.keys;
    const kx = (k.ArrowRight || k.KeyD ? 1 : 0) - (k.ArrowLeft || k.KeyA ? 1 : 0), kz = (k.ArrowDown || k.KeyS ? 1 : 0) - (k.ArrowUp || k.KeyW ? 1 : 0);
    if (kx || kz) { const l = Math.hypot(kx, kz); dx = kx / l; dz = kz / l; }
    // the stick is read on the screen: the drag is carried through the camera onto the ground, so Buzzy travels where the thumb points.
    // While a free-camera shot plays, the stick keeps the gameplay view's directions: Buzzy holds its course instead of swinging round with the cut.
    if (!S.basis || !S.shotOn) { const kt = S.kart, p0 = toScreen(kt.x, 0, kt.z), px = toScreen(kt.x + 1, 0, kt.z), pz = toScreen(kt.x, 0, kt.z + 1); S.basis = [px.x - p0.x, pz.x - p0.x, px.y - p0.y, pz.y - p0.y]; }
    if (dx || dz) {
      const m = Math.hypot(dx, dz), B = S.basis, g = L.screenToGround(dx, dz, B[0], B[1], B[2], B[3]); dx = g[0] * m; dz = g[1] * m;
    }
    if (S.auto) { dx = S.auto.dx; dz = S.auto.dz; }
    return [dx, dz];
  }

  // ---- collision: the garden's own rule inside the fence, a wide lane outside, the gaps at the fence lines
  function blockedAt(s, lx, lz) {
    const g = s.g, rad = K.radiusM, off = Math.abs(lx - g.w / 2), inGap = off < L.GATE_HALF_M - K.bodyM, last = s.n === cfg.gardens.length - 1;
    if (lz < -rad) return off > LANE_HALF_W - rad || lz < (last ? -LANE_M / 2 : -LANE_M - 1);
    if (lz > g.d + rad) return off > LANE_HALF_W - rad || lz > g.d + (s.n === 0 || (s.n === DAILY && S.save.cur < DAILY - 1) ? 3 : LANE_M + 1);
    if (lz < rad) return !(inGap && s.gateOpen);
    if (lz > g.d - rad) return !inGap;
    return L.blocked(g, lx, lz, rad, s.gateOpen);
  }
  function slide(s, x, z, dx, dz) {
    const n = Math.max(1, Math.ceil(Math.hypot(dx, dz) / (s.g.cell * 2))); let hit = false;
    for (let i = 0; i < n; i++) {
      const sx = dx / n, sz = dz / n;
      if (!blockedAt(s, x + sx, z + sz)) { x += sx; z += sz; continue; }
      hit = true;
      if (!blockedAt(s, x + sx, z)) x += sx; else if (!blockedAt(s, x, z + sz)) z += sz;
      else if (blockedAt(s, x, z)) { // already inside something (a rounding edge): any step that gains clearance is allowed, so Buzzy is never stuck
        const c0 = L.clearAt(s.g, x, z); if (L.clearAt(s.g, x + sx, z + sz) > c0) { x += sx; z += sz; } else if (L.clearAt(s.g, x + sx, z) > c0) x += sx; else if (L.clearAt(s.g, x, z + sz) > c0) z += sz;
      }
    }
    return { x, z, hit };
  }

  // ---- one step of the game
  function step(dt) {
    S.t += dt; S.save.playS += dt; const kt = S.kart, s = cur(), g = s.g;
    const [wx, wz] = wish(), wm = Math.hypot(wx, wz), top = topSpeed();
    const ka = 1 - Math.exp(-dt / (wm > 0.01 ? K.accelS : K.stopS) * 3);
    // only the speed eases; the travel direction is the thumb's at once, so the path never curves behind the stick
    kt.speed += (wm * top - kt.speed) * ka; if (wm > 0.01) { kt.dx = wx / wm; kt.dz = wz / wm; } kt.vx = (kt.dx || 0) * kt.speed; kt.vz = (kt.dz || 0) * kt.speed;
    let turn = 0;
    if (wm > 0.05) { const want = Math.atan2(-wx, -wz); let da = want - kt.ang; da = Math.atan2(Math.sin(da), Math.cos(da)); kt.ang += clamp(da, -K.turnRate * dt, K.turnRate * dt); turn = clamp(da * 1.5, -1, 1); }
    kt.turn += (turn - kt.turn) * Math.min(1, dt * 10);
    const lx0 = kt.x - s.ox, lz0 = kt.z - s.oz, r = slide(s, lx0, lz0, kt.vx * dt, kt.vz * dt), lx = r.x, lz = r.z, went = Math.hypot(lx - lx0, lz - lz0);
    if (r.hit && kt.speed > top * A.bumpSpeedK && S.t - (S.bumpAt ?? -9) > A.bumpGapS) { // a bump: dust (or a splash at the pond), a thud, Buzzy squashes, Nilo's hand goes to the hat
      S.bumpAt = S.t; const bx = kt.x + (kt.dx || 0) * 0.9, bz = kt.z + (kt.dz || 0) * 0.9, pd = g.pond, wet = pd && Math.hypot((lx - pd.x) / (pd.rx + 1.3), (lz - pd.z) / (pd.rz + 1.3)) < 1;
      if (wet) { fx.burst('drop', bx, 0.2, bz, 12, { spread: 0.4 }); fx.ring(bx, bz, '#c4e8f5', 0.3, 1.6, 0.5, 0.5); audio.sfx('splash'); } else { fx.burst('dust', bx, 0.3, bz, 12, { spread: 0.35, scale: 1.5 }); fx.burst('leaf', bx, 0.5, bz, 5); fx.burst('spark', bx, 0.7, bz, 3); fx.ring(bx, bz, '#fff1d6', 0.2, 1.3, 0.35, 0.6); audio.sfx('bump'); }
      act('bump', 0.4); act('hold', 0.9); S.shake = calm() ? 0 : 1; if (nearNb(s, 5)) nbDo(s, 'jump', 0.5); reward('bump');
    }
    if (r.hit) kt.speed *= 0.7;
    if (wm > 0.3 && S.wmWas < 0.05 && kt.speed < 0.6) { const bx = kt.x - (kt.dx || 0) * 0.9, bz = kt.z - (kt.dz || 0) * 0.9; fx.burst('dust', bx, 0.15, bz, 5, { spread: 0.3, dx: -(kt.dx || 0) * 1.5, dz: -(kt.dz || 0) * 1.5 }); const ch = buzzy.chimneyWorld(v3); fx.burst('puff', ch.x, ch.y, ch.z, 4, { scale: 1.5 }); } // setting off: a kick of dust and a puff from the chimney
    S.wmWas = wm;
    kt.x = s.ox + lx; kt.z = s.oz + lz; S.moved += went; S.idle = went > 0.002 ? 0 : S.idle + dt;
    S.work = (S.work || 0) + (S.cutting > 0.5 ? dt : 0); if (S.idle > 0.5 && S.work > A.workWipeS) { S.work = 0; act('wipe', 1.5); } // a long stretch of mowing, then a stop: Nilo wipes the brow
    if (S.save.ftue === 0 && S.moved >= cfg.ftue.driveM) ftueNext(1);
    // cut
    S.fresh = 0; let share = 0;
    if ((went > 0.0005 || wm > 0.05) && lz > -1 && lz < g.d + 1) { // pushing against a rock or the fence still cuts what the deck faces
      const c = L.cutSweep(cfg, g, lx0, lz0, lx, lz, kt.ang, deckW(), K.deckAheadM);
      share = c.cells ? c.met / c.cells : 0;
      if (c.rect) s.lawn.dirty();
      if (c.cut > 0) {
        const m2 = c.cut * g.cell * g.cell, fxn = -Math.sin(kt.ang), fzn = -Math.cos(kt.ang), hw0 = deckW() / 2; S.fresh = c.cut; S.save.m2 += m2; S.noProg = 0; S.patch = null; S.taskM2 = (S.taskM2 || 0) + m2; if (S.taskM2 >= 1) { const w = Math.floor(S.taskM2); S.taskM2 -= w; task('m2', w); }
        S.bale.m2 += m2; S.bale.fs += m2 * S.flow.v; S.bale.wet += c.wet * g.cell * g.cell;
        S.m2Note += m2; if (S.m2Note >= 1) { S.m2Note -= 1; audio.note(); reward('note'); fx.burst('petal', kt.x - fxn * 0.9, 0.2, kt.z - fzn * 0.9, 2, { spread: hw0, up: 0.7 }); }
        const n = Math.min(6, 1 + c.cut / 14), hw = deckW() / 2;
        for (let i = 0; i < 2; i++) { const sd = i ? 1 : -1, px = kt.x + fxn * 0.9 + fzn * sd * hw * Math.random(), pz = kt.z + fzn * 0.9 - fxn * sd * hw * Math.random(); fx.burst('clip', px, 0.25, pz, n / 2, { dx: -fxn * 1.5 + kt.vx * 0.4, dz: -fzn * 1.5 + kt.vz * 0.4 }); }
        if (Math.random() < 0.35) fx.burst('mist', kt.x + fxn * 1.0, 0.2, kt.z + fzn * 1.0, 1, { spread: hw });
        if (dOf(S.cur) === 2 && Math.random() < 0.08) fx.burst('fly', kt.x + fxn, 0.3, kt.z + fzn, 1, { spread: hw });
        audio.sfx('cut');
        for (const f of g.finds) if (!f.found && cellCut(g, f.x, f.z)) reveal(s, f);
        const size = L.upValue(cfg, 'baler', S.save.up.baler); if (S.bale.m2 >= size || (!S.firstBale && S.save.ftue <= 2 && S.cur === 0 && S.bale.m2 >= cfg.finds.firstBaleM2)) popBale();
        const cov = L.coverage(g); if (S.save.ftue === 1 && cov >= cfg.ftue.cutAt) ftueNext(2);
        const ms = Math.floor(cov * 4); if (ms > S.milestone && ms < 4) { S.milestone = ms; audio.sfx('chime'); fx.ring(kt.x, kt.z, '#f6b93b', 0.6, 2.4, 0.6, 0.4); fx.ring(kt.x, kt.z, '#fff1d6', 0.4, 3.4, 0.8, 0.35); fx.burst('confetti', kt.x, 1.2, kt.z, 12); reward('milestone'); act('fist', 0.9); nbDo(s, 'cheer', 1.4); joy(); const hp = toScreen(kt.x, 2.2, kt.z); ui.floatText(hp.x, hp.y, `${ICONS.check}${ms * 25}%`); }
        const st = L.starsFor(cfg, g); for (let k = s.stars + 1; k <= st; k++) { s.stars = k; onStar(s, k); }
        ui.setProgress(cov, L.percent(g), s.stars);
        if (!s.auto && !s.rest && cov >= cfg.finish.autoAt && cov < 1) autoFinish(s); // the restoration garden keeps its own pace: 90% starts its tools
      }
    }
    if (S.fresh === 0) S.noProg += dt;
    S.cutting += ((S.fresh > 0 ? 1 : 0) - S.cutting) * Math.min(1, dt * 8);
    const wasFull = S.flow.v >= 1, hadRibbon = S.flow.ribbon; L.flowStep(cfg, S.flow, share, dt);
    if (!wasFull && S.flow.v >= 1) { audio.sfx('ribbon'); fx.ring(kt.x, kt.z, '#f3a0b8', 0.5, 2.2, 0.5, 0.5); fx.burst('petal', kt.x, 0.8, kt.z, 10, { spread: 0.5 }); reward('flow'); act('fist', 0.8, 3); joy(); }
    if (!hadRibbon && S.flow.ribbon) { say(ICONS.ribbon, T('n_rib').replace('{x}', T('rib_flow'))); audio.sfx('chime'); reward('ribbon'); }
    if (S.flow.v >= 1 && kt.speed > 1 && Math.random() < dt * 14) { const tr = TRAILS[S.save.use.trail] || TRAILS.petals; fx.burst(tr[0], kt.x + Math.sin(kt.ang) * 0.7, 0.3, kt.z + Math.cos(kt.ang) * 0.7, 1, { spread: 0.4, up: 0.5, col: tr[1] }); }
    // flower beds bow when driven through
    for (const b of s.dress.beds) { const inx = Math.abs(kt.x - b.x) < b.w / 2 + 0.3 && Math.abs(kt.z - b.z) < b.d / 2 + 0.3; if (inx && b.bow < 0.2) { if (!S.touched) audio.sfx('oops'); S.touched = true; fx.burst('petal', b.x, 0.4, b.z, 6, { spread: 0.5 }); } b.bow = inx ? 1 : Math.max(0, b.bow - dt / 2); b.mesh.scale.y = 1 - 0.6 * ease(b.bow); }
    // gate, grow wave, finale at the gate
    if (s.gateOpen && s.gateT < 1) { s.gateT = Math.min(1, s.gateT + dt / 0.8); const e = s.gateT; s.dress.gate.set(1 - Math.pow(1 - e, 3) + Math.sin(e * Math.PI) * 0.12); }
    for (const q of S.slots.values()) { q.dress.tick(S.t); if (q.grow < 1) { q.grow = Math.min(1, q.grow + dt / 1.4); q.lawn.setGrow(ease(q.grow)); } if (q.bloom >= 0 && q.bloom < 1.2) { q.bloom = Math.min(1.2, q.bloom + dt / 1.6 * 1.2); q.lawn.setBloom(q.bloom); } }
    if (s.gateOpen && !s.finale && lz < 0.6 && Math.abs(lx - g.w / 2) < L.GATE_HALF_M && !(s.hold > S.t)) finale(s);
    if (play && s.rest) restStep(s, lx0, lz0, lx, lz);
    if (S.save.ftue === 4 && S.cur === 0 && lz < -0.5) ftueNext(5);
    stepCard(dt, wm);
    if (kitOn() && S.idle < 5 && S.save.box < R.boxEveryS) { S.save.box += dt; if (S.save.box >= R.boxEveryS) { S.save.box = R.boxEveryS; audio.sfx('chime'); say(ICONS.gift, T('b_gift'), 2.2); reward('boxready'); } }
    // into the next garden (or back into the one before) once past the middle of the lane
    const lastG = S.cur === cfg.gardens.length - 1;
    if (!lastG && lz < -LANE_M / 2) enter(S.cur + 1, false); else if (S.cur > 0 && lz > g.d + LANE_M / 2 && !(S.cur === DAILY && S.save.cur < DAILY - 1)) enter(S.cur - 1, false);
    for (const q of S.slots.values()) { q.toys.update(dt, S.t, q === s); if (q.visitors) stepVisitors(q, dt); } // visitors pay: game time, not drawing
    stepBales(dt); stepPads(dt);
    for (let i = S.ents.length - 1; i >= 0; i--) if (!S.ents[i].step(dt)) S.ents.splice(i, 1);
    S.honkT = Math.max(0, (S.honkT || 0) - dt); S.jump = Math.max(0, (S.jump || 0) - dt); S.wave = Math.max(0, (S.wave || 0) - dt); S.joy = Math.max(0, (S.joy || 0) - dt); S.shake = Math.max(0, (S.shake || 0) - dt * 4); if (S.look) { S.look.t -= dt; if (S.look.t <= 0) S.look = null; }
    if (play) ambient(dt);
    // exhaust puffs in rhythm with the engine
    S.puffT -= dt * (0.6 + kt.speed / top * 1.6); if (S.puffT <= 0) { S.puffT = 0.22; const ch = buzzy.chimneyWorld(v3); fx.burst('puff', ch.x, ch.y, ch.z, 1); }
    S.saveT += dt; if (S.saveT > cfg.save.everyS && S.cutting > 0.1) { S.saveT = 0; persist(); }
  }

  // ---- the living world: pollen and gusts in the air, ripples and a leaping fish on the pond, smoke from the cottage
  const amb = { gust: 5, rip: 1, fish: 4, smoke: 0, zz: 0 };
  function ambient(dt) {
    if (world.tier === 0 && S.frames % 2) return; // the lightest quality level keeps half of it
    const kt = S.kart, s = cur(), d = dOf(S.cur), g = s.g;
    if (d !== 2 && rnd() < dt * A.pollenPerS) fx.burst('pollen', kt.x + (rnd() - 0.5) * 12, 0.5 + rnd() * 1.6, kt.z - 2 + (rnd() - 0.5) * 12, 1, { dx: 0.3 });
    amb.gust -= dt; if (amb.gust <= 0) { amb.gust = between(A.gustEveryS); S.gustT = 1.1; S.gustZ = kt.z - 5 + rnd() * 8; }
    if (S.gustT > 0) { S.gustT -= dt; if (rnd() < dt * 16) { const k = 1 - S.gustT / 1.1; fx.burst(d === 1 ? 'straw' : rnd() < 0.5 ? 'leaf' : 'petal', kt.x - 9 + k * 16, 0.4 + rnd() * 1.2, S.gustZ + (rnd() - 0.5) * 3, 1, { dx: 5, up: 0.5, life: 1.3 }); } }
    if (g.pond) { const p = g.pond, a = rnd() * 6.283, r = Math.sqrt(rnd()) * 0.75, px = s.ox + p.x + Math.cos(a) * p.rx * r, pz = s.oz + p.z + Math.sin(a) * p.rz * r;
      amb.rip -= dt; if (amb.rip <= 0) { amb.rip = between(A.rippleEveryS); fx.ring(px, pz, '#e8f6fb', 0.08, 0.5 + rnd() * 0.3, 1.1, 0.4, 0.07); }
      amb.fish -= dt; if (amb.fish <= 0 && S.life) { amb.fish = between(A.fishEveryS); S.life.fishJump(px, pz); fx.burst('drop', px, 0.1, pz, 6, { spread: 0.15, up: 0.8 }); fx.ring(px, pz, '#e8f6fb', 0.1, 0.9, 0.8, 0.5, 0.07); if (Math.hypot(px - kt.x, pz - kt.z) < 9) { audio.sfx('pop', { quiet: true }); lookAt(px, pz, 0.9); } } }
    amb.smoke -= dt; if (amb.smoke <= 0) { amb.smoke = A.smokeEveryS; fx.burst('smoke', s.dress.gate.x - L.GATE_HALF_M - 3.4, 4.3, s.dress.gate.z - 3.8, 1, { dx: 0.35 }); }
    if (S.idle > 9) { amb.zz -= dt; if (amb.zz <= 0) { amb.zz = 1.6; const ch = buzzy.chimneyWorld(v3); fx.burst('puff', ch.x, ch.y, ch.z, 2, { scale: 1.8, life: 1.6 }); } } // a dozing Buzzy breathes slow puffs
  }

  // ---- edit mode (the preview card): Buzzy mows a tidy zigzag by itself
  const demo = { dir: -1, shift: 0 };
  function demoDrive() { const s = cur(), lz = S.kart.z - s.oz, lx = S.kart.x - s.ox; if (demo.shift > 0) { S.auto = { dx: lx > s.g.w - 1.5 ? -0.7 : 0.7, dz: 0 }; demo.shift--; } else { S.auto = { dx: 0, dz: demo.dir * 0.7 }; if ((demo.dir < 0 && lz < 1.3) || (demo.dir > 0 && lz > s.g.d - 1.3)) { demo.dir = -demo.dir; demo.shift = 40; } } }

  // ---- frame
  let raf = 0, prev = 0; const padLabels = [];
  /** True when a world label would sit under the HUD's button column (labels never go under the HUD). */
  let colBox = null, colAt = -99;
  function underButtons(q, w = 0) {
    if (S.frames - colAt > 10) { colAt = S.frames; const a = ui.E.mute.getBoundingClientRect(), b = ui.E.shop.getBoundingClientRect(), rr = root.getBoundingClientRect(), pad = 48 * ui.unit(); colBox = { x0: a.left - rr.left - pad, x1: a.right - rr.left + pad, y1: Math.max(b.height ? b.bottom : a.bottom + 2 * (a.height + 40 * ui.unit()), ui.E.skip.getBoundingClientRect().bottom, ui.E.gift.getBoundingClientRect().bottom) - rr.top + pad * 0.6, m: pad * 0.6 }; }
    const m = w ? colBox.m : 0; return q.x + w / 2 > colBox.x0 + m && q.x - w / 2 < colBox.x1 - m && q.y < colBox.y1;
  }
  function frame(now) {
    if (dead.v) return; if (!S.manual) raf = requestAnimationFrame(frame);
    const raw = prev ? (now - prev) / 1000 : 0.016; prev = now; const real = clamp(raw, 0, 0.05);
    const w = root.clientWidth, h = root.clientHeight; if (w < 2 || h < 2) return; if (w !== W || h !== H) { W = w; H = h; ui.resize(w, h); } world.resize(w, h);
    const beat = director.update(real), dt = real * (beat ? beat.scale : 1);
    if (!play && !S.auto0) demoDrive();
    // dev:start
    for (let i = 0; i < (S.turbo | 0); i++) { if (window.__botTick) window.__botTick(); step(1 / 60); fx.update(1 / 60); }
    if (window.__botTick && S.turbo !== undefined) window.__botTick();
    // dev:end
    step(dt);
    const kt = S.kart; buzzy.group.position.set(kt.x, 0, kt.z); buzzy.group.rotation.y = kt.ang;
    { // the deck springs narrower when a corner would poke through a fence or a rock
      const s = cur(), f = L.deckFit(s.g, kt.x - s.ox, kt.z - s.oz, kt.ang, deckW() / 2, K.squashSteps, K.deckFrontM, K.squashPulls), e = Math.min(1, real * 14);
      S.squash += (f.k - S.squash) * e; S.pull += (f.pull - S.pull) * e; buzzy.setSquash(S.squash, S.pull);
    }
    { const fxk = -Math.sin(kt.ang), fzk = -Math.cos(kt.ang), cxk = Math.sin(world.yaw), czk = Math.cos(world.yaw), rel = Math.atan2(fxk * czk - fzk * cxk, fxk * cxk + fzk * czk); S.glance += (clamp((Math.abs(rel) > 2.6 && S.glance ? Math.sign(S.glance) * Math.abs(rel) : rel) * cfg.camera.glanceK, -cfg.camera.glanceMax, cfg.camera.glanceMax) - S.glance) * Math.min(1, real * 4); }
    let look = 0; { // what Nilo looks at: a fresh find or bale first, else a bale waiting nearby, else the neighbour when close
      let tx, tz, k = 1; if (S.look) { tx = S.look.x; tz = S.look.z; } else { const b = S.bales.find((q) => q.state === 'rest' && Math.hypot(q.x - kt.x, q.z - kt.z) < 6), p = cur().nb.group.position; if (b) { tx = b.x; tz = b.z; k = 0.7; } else if (Math.hypot(p.x - kt.x, p.z - kt.z) < 4.5 && kt.speed < 1.5) { tx = p.x; tz = p.z; k = 0.8; } }
      if (tx !== undefined) { const fxk = -Math.sin(kt.ang), fzk = -Math.cos(kt.ang), ax = tx - kt.x, az = tz - kt.z; if (Math.hypot(ax, az) > 0.7) look = clamp(Math.atan2(fxk * az - fzk * ax, fxk * ax + fzk * az), -1.2, 1.2) * k || 0.001; } }
    if (play && S.loaded && !S.hello && S.frames > 12) { S.hello = true; S.wave = 2; if (S.save.ftue === 0 && S.moved < 0.1) director.play({ id: 'hello', pri: 1, len: CL.hello, at: () => ({ x: S.kart.x, z: S.kart.z }), dist: camDist() * 0.56, pitch: 0.55, bars: true, hero: true }); } // the first hello: the camera leans in while Nilo waves
    world.setShake(S.shake > 0 ? S.shake * cfg.camera.shakeMaxPx : 0);
    buzzy.update(dt, S.t, { look, thick: S.cutting, glance: S.glance, speed: kt.speed, turn: kt.turn, cutting: S.cutting, flow: S.flow.v, wave: S.wave > 0 ? Math.min(1, S.wave * 3) : 0, fill: clamp(S.bale.m2 / L.upValue(cfg, 'baler', S.save.up.baler), 0, 1), idle: S.idle });
    for (const r of S.riders) { r.f.update(S.t + r.k * 1.7 || S.t); const jk = Math.min(1, (S.joy || 0) * 2); if (r.f.fly) { const a = S.t * (1.1 + jk * 2.2) + r.k * 2.1, rr = 1.0 + jk * 0.35; r.f.group.position.set(Math.cos(a) * rr, 1.5 + Math.sin(a * 1.7) * 0.2 + jk * 0.3, Math.sin(a) * rr); r.f.group.rotation.y = -a; } else { r.f.group.position.y = S.jump > 0 ? Math.sin((0.5 - S.jump) / 0.5 * Math.PI) * 0.25 : 0; r.f.group.rotation.y = Math.PI + (S.joy > 0 ? S.joy * 9 : Math.sin(S.t * 0.8 + r.k * 2.3) * 0.5 - look * 0.6); } }
    for (const s of S.slots.values()) {
      s.lawn.update(S.t, kt.x, kt.z, clamp(kt.speed / 2, 0.35, 1), beat && beat.dist > camDist() ? clamp(camDist() / beat.dist, cfg.lawn.wideMin, 1) : 1);
      s.nbT += dt; if (s.nbFor && s.nbT > s.nbFor && s.nbMode !== 'run' && s.nbMode !== 'dance') { s.nbFor = 0; s.nbMode = s.finale ? 'run' : 'idle'; s.nbT = 0; s.nbNext = between(A.nbGestureS); }
      if (s.nbMode === 'idle' && s.nbT > s.nbNext && s === cur() && play) nbDo(s, S.idle > 6 || rnd() < 0.5 ? 'wave' : S.cutting > 0.3 ? 'clap' : 'jump', S.idle > 6 ? 2 : 1.2); // now and then the neighbour waves, claps or hops; a wave calls a dozing Nilo
      if (s.nbMode === 'run') { const tx = s.party ? s.party.host[0] : s.ox + s.g.w / 2 + L.GATE_HALF_M + 1.0, tz = s.party ? s.party.host[1] : s.oz + 1.5, p = s.nb.group.position, d = Math.hypot(tx - p.x, tz - p.z); if (d < 0.2) { s.nbMode = 'dance'; } else { const sp = Math.min(d, 3.2 * dt); p.x += (tx - p.x) / d * sp; p.z += (tz - p.z) / d * sp; s.nb.group.rotation.y = Math.atan2(tx - p.x, tz - p.z); } }
      let nbLook = 0; if (s.nbMode !== 'dance' && s.nbMode !== 'run') { const to = Math.atan2(kt.x - s.nb.group.position.x, kt.z - s.nb.group.position.z); s.nb.group.rotation.y = to * 0.6; nbLook = clamp(to * 0.4, -0.8, 0.8) || 0.001; } // the body turns part of the way, the head the rest: the neighbour watches Buzzy
      { const p = s.nb.group.position, d = Math.hypot(p.x - kt.x, p.z - kt.z), keep = K.radiusM + 0.45; if (d < keep && d > 0.01) { p.x += (p.x - kt.x) / d * (keep - d); p.z += (p.z - kt.z) / d * (keep - d); } } // a neighbour steps out of Buzzy's way, never through it
      s.nb.update(dt, S.t, s.nbMode, nbLook); if (s.party) stepParty(s, dt);
      if (s.rest) s.rest.update(dt, S.t);
    }
    syncTool(real);
    heroGlow.visible = dOf(S.cur) === 2; if (heroGlow.visible) heroGlow.position.set(kt.x, 0.35, kt.z);
    if (dOf(S.cur) === 2) cur().lawn.setLamp(kt.x - Math.sin(kt.ang) * 2.2, kt.z - Math.cos(kt.ang) * 2.2, 4.2, 1);
    const top = topSpeed();
    // dev:start
    if (S.camHold) { const c = S.camHold; world.placeCamera(c.x, c.z, c.dist, c.pitch, c.yaw || 0, c.lift || 0); } else
    // dev:end
    {
      world.follow(kt.x, kt.z, kt.vx / top, kt.vz / top, camDist() * (1 + cfg.camera.flowPull * (S.flow.v >= 1 && !calm() ? 1 : 0)), real, S.frames < 2 || Math.hypot(kt.x - world.cam.x, kt.z - world.cam.z) > camDist() * cfg.camera.snapK && !(beat && beat.w > 0.001));
      if (beat && beat.w > 0.001 && beat.shot) { const k = beat.w, q = beat.shot, cp = world.camera.position, a = world.aim; // blend by turning round the subject at a blended distance (lifting over the top when the two views face each other), so the way in and out never dives through Buzzy
        let ax = cp.x - a.x, ay = cp.y - a.y, az = cp.z - a.z, bx = q.from[0] - q.to[0], by = q.from[1] - q.to[1], bz = q.from[2] - q.to[2]; const la = Math.hypot(ax, ay, az) || 1, lb = Math.hypot(bx, by, bz) || 1; ax /= la; ay /= la; az /= la; bx /= lb; by /= lb; bz /= lb;
        let dx = lerp(ax, bx, k), dy = lerp(ay, by, k) + Math.sin(Math.PI * k) * (1 - (ax * bx + ay * by + az * bz)) * 0.45, dz = lerp(az, bz, k); const ld = Math.hypot(dx, dy, dz) || 1, len = lerp(la, lb, k) / ld;
        v3.set(lerp(a.x, q.to[0], k), lerp(a.y, q.to[1], k), lerp(a.z, q.to[2], k)); cp.set(v3.x + dx * len, v3.y + dy * len, v3.z + dz * len); world.camera.lookAt(v3); world.camera.updateMatrixWorld();
        if (beat.away) { const sn = world.sun, tp = sn.target.position, ox = sn.position.x - tp.x, oy = sn.position.y - tp.y, oz = sn.position.z - tp.z; tp.set(lerp(tp.x, q.to[0], k), 0, lerp(tp.z, q.to[2] - 4, k)); sn.position.set(tp.x + ox, tp.y + oy, tp.z + oz); } } // the shadows follow the shot
      else if (beat && beat.w > 0.001) { const c = world.cam, k = beat.w; world.placeCamera(lerp(c.x, beat.x, k), lerp(c.z, beat.z, k), lerp(c.dist, beat.dist || c.dist, k), lerp(world.pitch, beat.pitch || world.pitch, k), world.yaw + (beat.yaw || 0) * k, 0); }
    }
    // dev:start
    if (S.camLook) { const c = S.camLook; world.camera.position.set(c.from[0], c.from[1], c.from[2]); world.camera.lookAt(c.to[0], c.to[1], c.to[2]); world.camera.updateMatrixWorld(); }
    // dev:end
    clearShot(!!(beat && beat.hero && beat.shot && beat.w > 0.001));
    ui.bars(beat ? beat.bars : 0); S.cine = beat ? beat.bars : 0; S.away = beat ? beat.away : 0; S.shotOn = !!(beat && beat.shot && beat.w > 0.001);
    if (!beat || S.cineAng === undefined) S.cineAng = kt.ang; else { const dA = Math.atan2(Math.sin(kt.ang - S.cineAng), Math.cos(kt.ang - S.cineAng)); S.cineAng += dA * Math.min(1, real * 1.2); }
    if (S.life) S.life.update(dt, S.t, S.kart.x, S.kart.z);
    fx.update(dt); world.render(real);
    audio.tick(real, kt.speed / top, S.flow.v, S.cutting, cur().gateOpen ? 0 : clamp((L.coverage(cur().g) - 0.55) / 0.3, 0, 1));
    if (play) {
      const st = S.stick; ui.stick(st.on && !S.sheet, st.ox, st.oy, st.dx * st.mag * K.stickFullPx * 2, st.dz * st.mag * K.stickFullPx * 2);
      const ft = ftueTarget(); ui.spot(ft && (ft.on !== false) ? ft : null); if (S.frames % 6 === 0) { ui.goal(goalText()); restHud(); } if (S.frames % 12 === 0) hudKit(); ui.showSkip(!S.save.ftueDone && S.save.ftue > 0 && S.save.ftue < 7); stepGuide(dt, ft);
      // price labels over the pads in view
      // price labels never sit under the two HUD rows, the button column or off the side
      // each price chip sits above its own pad; it lifts above Nilo when the hero stands there and keeps a gap from the other chips
      let li = 0; const placed = [], hero = toScreen(kt.x, 0.9, kt.z), cw0 = 104 * ui.unit(), ch = 44 * ui.unit(), heroTop = toScreen(kt.x, 2.3, kt.z).y, heroBot = toScreen(kt.x, 0, kt.z).y, heroW = Math.abs(heroBot - heroTop) * 0.75; if (S.padSlot && !S.sheet && !(S.cine > 0.05)) for (const p of S.padSlot.pads) { const q = toScreen(p.x, 1.25, p.z); if (!q.on || q.y < ui.cardBottom() + 28 * ui.unit()) continue; const minY = ui.clearTop() + 28 * ui.unit(); q.y = Math.max(q.y, minY); let el = padLabels[li]; if (!el) { el = padLabels[li] = document.createElement('div'); el.className = 'padl paper'; ui.el.insertBefore(el, ui.el.firstChild); } li++; const key = p.kind + S.save.up[p.kind] + (p.can ? 1 : 0) + lang; if (el.dataset.k !== key) { el.dataset.k = key; el.innerHTML = `<span class="kind">${ICONS[p.kind]}</span><span class="pn"></span>` + (p.price === Infinity ? ICONS.check : `${ICONS.coin}<span class="num">${fmt(p.price)}</span>`); el.querySelector('.pn').textContent = T('up_' + p.kind); el.classList.toggle('no', !p.can); el.style.display = 'flex'; el._w = el.offsetWidth; } el.style.display = 'flex'; const cw = el._w || cw0; if (underButtons(q, cw)) q.x = colBox.x0 + colBox.x1 > ui.el.offsetLeft * 2 + ui.el.clientWidth ? colBox.x0 - cw / 2 : colBox.x1 + cw / 2; q.x = clamp(q.x, ui.el.offsetLeft + cw / 2 + 32 * ui.unit() + 1, ui.el.offsetLeft + ui.el.clientWidth - cw / 2 - 32 * ui.unit() - 1); /* 1 px for the rounding of the label's width */ if (Math.abs(q.x - hero.x) < cw * 0.5 + heroW && q.y > heroTop - ch && q.y < heroBot + ch) q.y = heroTop - ch >= minY ? heroTop - ch : heroBot + ch; for (let pass = 0, lh = 56 * ui.unit() + 8; pass < 6; pass++) { const o = placed.find((r) => Math.abs(q.x - r.x) < (cw + r.w) / 2 + 8 && Math.abs(q.y - r.y) < lh - 0.5); if (!o) break; q.y = pass === 0 && o.y - lh >= minY ? o.y - lh : o.y + lh; } placed.push({ x: q.x, y: q.y, w: cw }); el.style.translate = `${Math.round(q.x)}px ${Math.round(q.y)}px`; }
      for (; li < padLabels.length; li++) padLabels[li].style.display = 'none';
    }
    // adaptive quality: step down after a slow stretch, up after a long smooth one
    S.ms += (raw * 1000 - S.ms) * 0.05; S.frames++; world.smoothFrame(raw < 0.03);
    if (perf.on) { perf.n++; perf.sum += raw; perf.worst = Math.max(perf.worst, raw); if (perf.sum >= 1) { perf.el.textContent = `${Math.round(perf.n / perf.sum)} fps · low ${Math.round(1 / perf.worst)} · q${world.tier + 1}`; perf.n = 0; perf.sum = 0; perf.worst = 0; } }
    const Q = cfg.quality, bud = Q.budgetMs[world.tier];
    if (S.frames >= 1 && S.bootQ.length) S.bootQ.shift()();
    if (S.frames === Q.bootFrames && !S.fixTier) setTier(Q.start);
    if (S.frames > 20 && !S.fixTier) { if (S.ms > bud) { S.slow += raw; S.fast = 0; } else { S.fast += raw; S.slow = Math.max(0, S.slow - raw); } }
    if (S.slow > Q.downAfterS && world.tier > 0) { setTier(world.tier - 1); S.slow = 0; } else if (S.fast > Q.upAfterS && world.tier < 2 && S.ms < Q.budgetMs[world.tier + 1] * 0.7 && !S.noUp) { setTier(world.tier + 1); S.fast = 0; }
    if (S.frames === 1) { root.classList.add('live'); S.firstFrameMs = performance.now(); if (window.__load && window.__load.done) window.__load.done(); }
  }
  function setTier(k) { if (k < world.tier) S.noUp = (S.downs = (S.downs || 0) + 1) > 1; world.setTier(k); fx.setTier(k); for (const s of S.slots.values()) s.lawn.setTier(k); if (S.life) S.life.setClouds(dOf(S.cur) !== 2 && k > 0); }

  const G = { DAILY, S, cfg, world, L, ui, fx, audio, T, Cast, buzzy, face, buy, wear, persist, setLang, dressBuzzy, syncRiders, later, award, LANGS, slip, hudKit, showDaily, openBox, task,
    /** Rebuilds the gardens in view (after a stripe tint change), keeping every lawn as it is. */
    retint() { const x = S.kart.x, z = S.kart.z; for (const k of [...S.slots.keys()]) drop(k); enter(S.cur, false); S.kart.x = x; S.kart.z = z; },
    /** Drives Buzzy to garden n through a leaf wipe (the lane map). */
    travel(n, replay) { ui.closeSheet(); audio.sfx('whoosh'); ui.wipe(() => { for (const k of [...S.slots.keys()]) drop(k); if (replay) { S.replay = S.replay || {}; S.replay[n] = (S.replay[n] || 0) + 1; delete S.cuts[n]; } for (const b of [...S.bales]) collect(b, true); enter(n, true); world.follow(S.kart.x, S.kart.z, 0, 0, camDist(), 0, true); persist(); if (cur().stars === 0) later(() => arrive(cur()), 700); }); },
  };
  // a fast first picture: boot on the lightest tier (no shadow pass, no post targets, fewer blades), then step up
  if (!qs.has('tier')) world.setTier(0);
  newDay();
  S.bootQ.push(() => { S.life = createLife(world, Cast, cfg.quality.butterflies); S.life.setDusk(dOf(S.cur) === 2); S.life.setClouds(dOf(S.cur) !== 2 && world.tier > 0); });
  enter(S.save.cur, true); dressBuzzy(); fx.setTier(world.tier);
  ui.resize(root.clientWidth || 360, root.clientHeight || 640); ui.setCoins(0); refreshHud();
  world.follow(S.kart.x, S.kart.z, 0, 0, camDist(), 0, true);
  load();
  raf = requestAnimationFrame(frame);

  const api = {
    destroy() {
      if (dead.v) return; if (play && S.loaded && S.moved > 0.5) persist();
      dead.v = true; cancelAnimationFrame(raf); for (const f of offs) f(); for (const id of timers) clearTimeout(id);
      for (const k of [...S.slots.keys()]) drop(k); for (const b of S.bales) { world.scene.remove(b.m); b.m.geometry.dispose(); }
      world.scene.remove(southLane); southLane.geometry.dispose(); world.scene.remove(heroGlow); heroGlow.geometry.dispose(); heroGlow.material.dispose();
      for (const m of dots) world.scene.remove(m); dotGeo.dispose(); dotMat.dispose();
      if (S.life) S.life.dispose(); fx.dispose(); audio.destroy(); ui.destroy(); world.destroy(); if (window.__mm === api) window.__mm = null;
    },
  };
  // dev:start
  window.__game = Object.assign(G, { frame, step, setTier, act, nbDo, arrive, honk, party, lookAt, slot: cur, director, toScreen, popBale, reveal, onStar, blockedAt, enter, ftueTarget, snapshot, cutAt, restHitAt, restGoal, stageDone, showRestored, openGarden, beforePic, buyBest() { if (cur().gateOpen) for (const k of ['deck', 'engine', 'baler']) if (S.save.up[k] < cfg.upgrades.levels && buy(k, true)) return k; return null; } });
  if (qs.has('tier')) { S.fixTier = true; setTier(+qs.get('tier')); }
  // dev:end
  window.__mm = api;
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
