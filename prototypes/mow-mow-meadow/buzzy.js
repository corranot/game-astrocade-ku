// PROTOTYPE - NOT FOR PRODUCTION
// Buzzy the ride-on mower and Nilo on the seat. The model faces -z (north at heading 0); the deck in front widens
// with the deck upgrade, the wheels spin, the body leans into turns and bounces, the antenna ball lags behind.
// THREE is read when the kart is built.
import { paint, xf, merge, lathe, rbox, blob, cyl, mesh } from './kit.js';
import { buildChibi, animateChibi, POSES } from './chibi.js';

export const PAINTS = { teal: ['#1f9c96', '#49c7b8'], coral: ['#e2644a', '#f59a7c'], sunflower: ['#e8a41f', '#f8d15a'], lilac: ['#9274d0', '#c1a8ee'], mint: ['#4fb787', '#93e0b4'], sky: ['#3f8fd8', '#86c2f2'], berry: ['#c2417e', '#ee86b0'], gold: ['#c9962a', '#f3d77a'] };
const CREAM = '#f4ead2', DARK = '#3a3f4d', CORAL = '#e9795b';

function wheelGeo(r, w) {
  const tyre = lathe([[r * 0.55, -w / 2], [r * 0.9, -w / 2], [r, -w * 0.3], [r, w * 0.3], [r * 0.9, w / 2], [r * 0.55, w / 2]], 14);
  const hub = lathe([[0, -w * 0.56], [r * 0.5, -w * 0.56], [r * 0.58, -w * 0.4], [r * 0.58, w * 0.4], [r * 0.5, w * 0.56], [0, w * 0.56]], 10);
  const nuts = []; for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283; nuts.push(paint(xf(blob(r * 0.09, 1, 1, 1, 0), [Math.cos(a) * r * 0.3, w * 0.58, Math.sin(a) * r * 0.3]), CORAL), paint(xf(blob(r * 0.09, 1, 1, 1, 0), [Math.cos(a) * r * 0.3, -w * 0.58, Math.sin(a) * r * 0.3]), CORAL)); }
  const g = merge([paint(tyre, '#2c2f3a', '#454957'), paint(hub, CREAM), ...nuts]); g.rotateZ(Math.PI / 2); return g;
}

/**
 * Builds Buzzy. `look` = { paint: key of PAINTS, hero: chibi look }. Returns { group, setDeck(widthM), setPaint(key),
 * update(dt, t, s), honk(), chibi }, where s = { speed (m/s), turn (-1..1), cutting 0..1, flow 0..1, wave 0..1 }.
 */
export function buildBuzzy(world, look = {}) {
  const THREE = window.THREE, M = world.M, group = new THREE.Group(), body = new THREE.Group(), tilt = new THREE.Group();
  group.add(tilt); tilt.add(body); tilt.position.z = -0.12; tilt.scale.setScalar(0.92); // centres the body on the collision circle and keeps the nose inside it
  let [c0, c1] = PAINTS[look.paint] || PAINTS.teal;
  // chassis, hood with a friendly face, fenders, seat, tail hopper
  const shell = () => merge([
    paint(xf(rbox(0.84, 0.3, 1.36, 0.16, 3), [0, 0.2, 0.08]), c0, c1),
    paint(xf(blob(0.44, 0.92, 0.62, 1.0, 3), [0, 0.56, -0.36]), c0, c1),
    paint(xf(blob(0.3, 0.62, 0.8, 1.05, 2), [-0.47, 0.4, 0.48]), c0, c1), paint(xf(blob(0.3, 0.62, 0.8, 1.05, 2), [0.47, 0.4, 0.48]), c0, c1),
  ]);
  const hopGeo = () => merge([paint(xf(rbox(0.7, 0.34, 0.5, 0.14, 3), [0, -0.17, -0.25]), c0, c1), paint(xf(rbox(0.72, 0.08, 0.08, 0.03, 2), [0, 0.15, -0.05]), CREAM), paint(xf(blob(0.07, 1, 1, 1, 1), [-0.3, -0.03, 0.02]), '#f25c4a'), paint(xf(blob(0.07, 1, 1, 1, 1), [0.3, -0.03, 0.02]), '#f25c4a')]);
  const paintMesh = mesh(shell(), M.enamel); body.add(paintMesh);
  const trim = merge([
    paint(xf(rbox(0.5, 0.14, 0.46, 0.06, 3), [0, 0.5, 0.42]), CREAM, '#fff8e6'), paint(xf(rbox(0.5, 0.5, 0.14, 0.06, 3), [0, 0.52, 0.68], [-0.14, 0, 0]), CREAM, '#fff8e6'),
    paint(xf(rbox(0.9, 0.08, 0.1, 0.035, 2), [0, 0.2, -0.64]), CREAM),
    paint(xf(blob(0.105, 1, 1, 0.6, 2), [-0.19, 0.66, -0.72]), '#fffdf2'), paint(xf(blob(0.105, 1, 1, 0.6, 2), [0.19, 0.66, -0.72]), '#fffdf2'),
    paint(xf(blob(0.05, 1.6, 0.5, 0.5, 1), [0, 0.53, -0.79]), DARK),
    paint(xf(cyl(0.035, 0.035, 0.5, 8), [0, 0.6, -0.16], [0.75, 0, 0]), DARK), paint(xf(lathe([[0.15, -0.025], [0.185, 0], [0.15, 0.025], [0.125, 0]], 14), [0, 0.98, 0.18], [0.75 - Math.PI / 2, 0, 0]), DARK, '#5a6072'),
    paint(xf(cyl(0.012, 0.008, 0.7, 5), [-0.36, 0.6, 0.86]), '#8d94a6'),
  ]);
  body.add(mesh(trim, M.matte));
  const hopper = mesh(hopGeo(), M.enamel); hopper.position.set(0, 0.47, 1.17); body.add(hopper);
  const chimney = mesh(merge([paint(cyl(0.05, 0.05, 0.5, 8), '#8d94a6', '#c9cfdc'), paint(xf(lathe([[0.05, 0], [0.075, 0.03], [0.07, 0.1], [0.05, 0.1]], 10), [0, 0.46, 0]), CORAL)]), M.matte); chimney.position.set(0.5, 0.42, -0.1); body.add(chimney);
  const bonnet = new THREE.Group(); bonnet.position.set(0, 0.83, -0.42); body.add(bonnet);
  // three seats for small passengers, well apart and clear of Nilo's arms: the bonnet top, the hopper lid behind the seat, the left fender
  const seats = [[0, 0.84, -0.4], [0, 0.66, 1.1], [-0.5, 0.66, 0.46]].map((p) => { const s = new THREE.Group(); s.position.set(p[0], p[1], p[2]); body.add(s); return s; });
  // eyelids that droop when Buzzy is idle and blink now and then
  const lids = [-0.19, 0.19].map((x) => { const l = mesh(paint(blob(0.112, 1, 1, 0.62, 2), c0, c1), M.enamel, false); l.position.set(x, 0.665, -0.722); l.scale.y = 0.01; body.add(l); return l; });
  const pupils = [-0.19, 0.19].map((x) => { const m = mesh(paint(blob(0.05, 1, 1, 0.6, 1), DARK), M.matte, false); m.position.set(x, 0.655, -0.775); m.userData.x = x; body.add(m); return m; });
  const ball = mesh(paint(blob(0.07, 1, 1, 1, 1), '#f6b93b', '#ffd97a'), M.matte); ball.position.set(-0.36, 1.33, 0.86); body.add(ball);
  // the cutting deck: one unit wide, scaled on x to the deck width
  const DECK_Z = -0.78; // the deck's centre ahead of the body; its front corners sit kart.deckFrontM ahead of the mower's centre
  const deckGeo = merge([
    paint(xf(rbox(1, 0.2, 0.62, 0.1, 3), [0, 0.03, 0]), c0, c1),
    paint(xf(rbox(1.02, 0.07, 0.1, 0.03, 2), [0, 0.09, -0.3]), CREAM),
    paint(xf(blob(0.1, 1, 0.5, 1, 1), [-0.3, 0.22, 0]), '#f6b93b'), paint(xf(blob(0.1, 1, 0.5, 1, 1), [0.3, 0.22, 0]), '#f6b93b'),
  ]);
  const deck = mesh(deckGeo, M.enamel); deck.position.set(0, 0, DECK_Z); tilt.add(deck);
  // wheels: big at the back, small in front
  const wheels = [];
  for (const [x, z, r, w] of [[-0.5, 0.5, 0.27, 0.2], [0.5, 0.5, 0.27, 0.2], [-0.46, -0.4, 0.18, 0.15], [0.46, -0.4, 0.18, 0.15]]) { const m = mesh(wheelGeo(r, w), M.rubber); m.position.set(x, r, z); m.userData.r = r; tilt.add(m); wheels.push(m); }
  // Nilo on the seat (the chibi faces +z, so it is turned to face the front of the mower)
  let chibi = null, deckW = 1, squash = 1;
  /** Seats Nilo. With look.lazy the caller does this a frame after the first picture; otherwise it happens at once. */
  function seat() {
    if (chibi) return chibi;
    chibi = buildChibi(Object.assign({ top: { color: '#f6c443', sleeve: 0.4 }, bottom: { color: '#3f6fa8', length: 0.5 }, shoes: '#e2533c', hair: { style: 'short', color: '#6a4028' } }, look.hero || {}));
    chibi.group.scale.setScalar(0.72); chibi.group.rotation.y = Math.PI; chibi.group.position.set(0, 0.37, 0.5); body.add(chibi.group);
    chibi.group.traverse((o) => { if (o.isMesh) o.castShadow = true; });
    return chibi;
  }
  if (!look.lazy) seat();

  const partPop = { deck: 9, engine: 9, baler: 9 }, chimBase = [1, 1, 1], popK = (k) => { const t = partPop[k]; return t < 0.7 ? 1 + 0.5 * Math.sin(Math.min(1, t / 0.7) * Math.PI) * (1 - t / 0.7 * 0.5) : 1; };
  let hopBase = 1, popT = 0, blinkT = 3, eyeX = 0, eyeY = 0, lidK = 0, lookK = 0, joyK = 0;
  // short acts (a cheer, a fist pump, a hand to the hat, a wiggle): each runs once with a soft start and end
  const acts = {}, env = (n) => { const a = acts[n]; return a ? Math.max(0, Math.min(1, a.t / 0.15, (a.len - a.t) / 0.22)) : 0; };
  const ARM = ['upperArmL', 'upperArmR', 'forearmL', 'forearmR', 'forearmTwistL', 'forearmTwistR', 'handL', 'handR', 'fingersL', 'fingersR', 'thumb2L', 'thumb2R', 'spine3', 'neck'], keep = new Float32Array(ARM.length * 3);
  /** Lays a pose over the current one with weight w; `side` 'R' moves the right arm only. */
  function over(B, w, fn, t, side) {
    if (w <= 0) return; ARM.forEach((n, i) => { const r = B[n].rotation; keep[i * 3] = r.x; keep[i * 3 + 1] = r.y; keep[i * 3 + 2] = r.z; }); fn(B, 1, t);
    ARM.forEach((n, i) => { const r = B[n].rotation, k = side && n.endsWith('L') ? 0 : w; r.set(keep[i * 3] + (r.x - keep[i * 3]) * k, keep[i * 3 + 1] + (r.y - keep[i * 3 + 1]) * k, keep[i * 3 + 2] + (r.z - keep[i * 3 + 2]) * k); });
  }
  const st = { turn: 0, sp: 0, idle: 0, nod: 0, busy: 0, wave: 0, hold: 0, look: 0 };
  // chibi acting is played big so it reads from the game camera: an arm goes up and out past the hat brim and stretches, cartoon style, with a bigger mitten
  const UP = (B, w) => { POSES.armsUp(B, w); B.upperArmL.rotation.z = 0.27 + 1.95 * w; B.upperArmR.rotation.z = -(0.27 + 1.95 * w); };
  const waveUp = (B, w, t) => { UP(B, 1); B.upperArmR.rotation.z = -(2.0 + 0.3 * Math.sin(t * 9)); B.forearmR.rotation.x = -0.25 - 0.2 * Math.sin(t * 9 + 0.6); B.handR.rotation.z = 0.3 * Math.sin(t * 9 + 1); B.neck.rotation.x = 0; B.neck.rotation.z -= 0.18; };
  // the wave on the seat (right arm): out to the side and turned so the elbow bends up, the palm to the front, the head leaning away from the mitten
  const waveR = (B) => { B.upperArmR.rotation.set(0, -1.57, -1.25); B.forearmR.rotation.x = -1.12; B.forearmTwistR.rotation.y = -1.2; B.handR.rotation.z = 0; B.fingersR.rotation.z = 0.1; B.thumb2R.rotation.z = 0; B.spine3.rotation.z -= 0.06; B.neck.rotation.z -= 0.2; };
  /** Nilo's acting on top of the driving pose: steering, leaning, cheers, the hat hand, and small things to do when standing still. */
  function acting(B, t) {
    const turn = st.turn, cheer = env('cheer'), fist = env('fist'), pat = env('pat'), wipe = env('wipe'), wow = env('wow'), idle = st.idle;
    B.neck.rotation.y += st.look * 0.35; B.spine3.rotation.y += st.look * 0.25; // a look turns the shoulders too
    B.spine2.rotation.z += lean * 0.8; B.upperArmL.rotation.x += turn * 0.22; B.upperArmR.rotation.x -= turn * 0.22; B.forearmL.rotation.x -= turn * 0.14; B.forearmR.rotation.x += turn * 0.14; B.spine3.rotation.y += turn * 0.12;
    B.neck.rotation.x += Math.sin(t * 9) * 0.025 * Math.min(1, st.sp) + st.nod; B.spine1.rotation.x += env('bump') * 0.22 + pitch * 0.8;
    // standing still: look about, stretch, pat Buzzy, sway; after a long while, doze
    let fid = -1, fk = 0; if (idle > 2.5 && idle < 16) { const q = (idle - 2.5) / 3.2; fid = Math.floor(q) % 4; fk = Math.sin((q % 1) * Math.PI); fk = fk * fk * (3 - 2 * fk) * (1 - st.busy); } // an act or a wave always wins over an idle move
    if (fid === 0) { B.neck.rotation.y += Math.sin((idle - 2.5) / 3.2 * 6.283) * 0.7 * fk; B.head.rotation.y += Math.sin((idle - 2.5) / 3.2 * 6.283) * 0.35 * fk; }
    if (fid === 1) { over(B, fk * 0.9, POSES.armsUp, t); B.spine2.rotation.x -= 0.12 * fk; }
    if (fid === 3) { B.spine3.rotation.z += Math.sin(t * 4) * 0.08 * fk; B.neck.rotation.z += Math.sin(t * 4 + 0.6) * 0.1 * fk; B.forearmL.rotation.x += Math.sin(t * 8) * 0.08 * fk; B.forearmR.rotation.x -= Math.sin(t * 8) * 0.08 * fk; }
    const pk = Math.max(pat, fid === 2 ? fk : 0); if (pk > 0) { B.upperArmR.rotation.x += (-1.35 - B.upperArmR.rotation.x) * pk; B.forearmR.rotation.x += (-0.1 + Math.sin(t * 10) * 0.14 - B.forearmR.rotation.x) * pk; B.fingersR.rotation.z *= 1 - pk; B.spine1.rotation.x += 0.16 * pk; B.neck.rotation.x += 0.12 * pk; }
    if (idle >= 16) { const k = Math.min(1, (idle - 16) / 1.5) * (1 - st.busy); B.neck.rotation.x += (0.28 + Math.sin(t * 1.6) * 0.05) * k; B.neck.rotation.z += 0.12 * k; B.spine2.rotation.x += 0.08 * k; }
    // a surprise: Nilo rocks back, arms half up; a cheer: both arms right up and pumping; a fist pump: the right arm alone; a wave: the right arm high, swinging
    if (wow > 0) { over(B, wow * 0.5, UP, t); B.spine2.rotation.x -= 0.16 * wow; B.neck.rotation.x -= 0.22 * wow; }
    over(B, cheer, UP, t); if (cheer > 0) { const pm = (0.5 + 0.5 * Math.sin(t * 16)) * 0.4 * cheer; B.upperArmL.rotation.z -= pm; B.upperArmR.rotation.z += pm; B.spine2.rotation.x -= 0.14 * cheer; }
    over(B, fist, UP, t, 'R'); if (fist > 0) { B.upperArmR.rotation.z += (0.5 + 0.5 * Math.sin(t * 18)) * 0.5 * fist; B.fingersR.rotation.z += 0.9 * fist; B.spine3.rotation.z -= 0.1 * fist; }
    over(B, st.wave, waveUp, t, 'R'); over(B, st.hold, waveR, t, 'R');
    B.upperArmL.scale.setScalar(1 + 0.55 * Math.max(cheer, wow * 0.5)); B.upperArmR.scale.setScalar(1 + 0.55 * Math.max(cheer, fist, st.wave, wow * 0.5)); B.handL.scale.setScalar(1 + 0.4 * Math.max(cheer, wow * 0.5)); B.handR.scale.setScalar(1 + 0.4 * Math.max(cheer, fist, st.wave, wow * 0.5)); // big cartoon mitts while acting, so a raised hand shows past the hat brim
    // dev:start
    if (window.__pose) window.__pose(B, t);
    // dev:end
    if (wipe > 0) { B.neck.rotation.x += 0.1 * wipe; B.forearmR.rotation.x -= Math.sin(Math.min(1, acts.wipe.t / acts.wipe.len) * 6.283) * 0.08 * wipe; } // the back of the mitten passes the brow, the eyes shut
  }
  let bob = 0, lean = 0, pitchV = 0, pitch = 0, ballX = 0, ballV = 0, honkT = 0, lastSpeed = 0;
  return {
    group, seat, get chibi() { return chibi; }, deck,
    /** Sets the cutting width in metres. */
    setDeck(w) { deckW = w; deck.scale.x = w * squash; },
    /** Squeezes the deck's width (1 = full) and slides it back `pull` metres under the body, so its corners spring in beside a fence or a rock instead of passing through. */
    setSquash(k, pull = 0) { squash = k; deck.scale.x = deckW * k; deck.position.z = DECK_Z + pull / 0.92; },
    setPaint(key) { const p = PAINTS[key] || PAINTS.teal; if (c0 === p[0]) return; [c0, c1] = p; paintMesh.geometry.dispose(); paintMesh.geometry = shell(); hopper.geometry.dispose(); hopper.geometry = hopGeo(); },
    /** Shows the upgrade levels on the model: a taller chimney for the engine, a bigger hopper for the baler. */
    setLevels(up) { chimBase[0] = chimBase[2] = 1 + up.engine * 0.05; chimBase[1] = 1 + up.engine * 0.07; chimney.scale.set(chimBase[0], chimBase[1], chimBase[2]); hopBase = 1 + up.baler * 0.035; },
    /** The upgraded part ('deck', 'engine', 'baler') swells and settles, so the change is seen. */
    pop(kind) { partPop[kind] = 0; },
    /** World position of an upgradable part. */
    partWorld(kind, v) { return (kind === 'deck' ? deck : kind === 'engine' ? chimney : hopper).getWorldPosition(v); },
    seats,
    popBale() { popT = 0.3; },
    bonnet,
    /** World position of the bonnet top (for things that land on it) and of the chimney top (for puffs). */
    bonnetWorld(v) { return bonnet.getWorldPosition(v); },
    chimneyWorld(v) { return v.set(0, 0.55, 0).applyMatrix4(chimney.matrixWorld); },
    honk() { honkT = 0.35; },
    /** Starts a short act: 'cheer', 'fist', 'hold' (hand to the hat), 'wipe', 'pat', 'wow' for Nilo; 'wiggle', 'bump' for Buzzy. */
    act(name, len = 1) { if (!acts[name] || acts[name].t > 0.3) acts[name] = { t: 0, len }; },
    update(dt, t, s) {
      const sp = s.speed || 0, acc = (sp - lastSpeed) / Math.max(dt, 0.001); lastSpeed = sp;
      for (const w of wheels) w.rotation.x -= sp * dt / w.userData.r;
      lean += ((s.turn || 0) * 0.14 - lean) * Math.min(1, dt * 8);
      pitchV += ((-acc * 0.012 - pitch) * 90 - pitchV * 10) * dt; pitch += pitchV * dt; pitch = Math.max(-0.12, Math.min(0.12, pitch));
      bob = Math.sin(t * 22) * 0.008 * (0.4 + (s.cutting || 0)) + Math.sin(t * 9) * 0.006 * Math.min(1, sp);
      honkT = Math.max(0, honkT - dt); const hk = honkT > 0 ? 1 + Math.sin(honkT / 0.35 * Math.PI) * 0.12 : 1;
      for (const k in acts) { acts[k].t += dt; if (acts[k].t >= acts[k].len) delete acts[k]; }
      const wig = env('wiggle'), bmp = env('bump'), doze = Math.min(1, Math.max(0, ((s.idle || 0) - 6) / 3));
      tilt.rotation.z = -lean + Math.sin(t * 26) * 0.07 * wig; body.rotation.x = pitch + bmp * 0.08; body.rotation.y = Math.sin(t * 21) * 0.09 * wig; body.position.y = bob + Math.abs(Math.sin(t * 13)) * 0.07 * wig;
      body.scale.set(hk * (1 + bmp * 0.06), (2 - hk) * (1 - bmp * 0.08) * (1 + Math.sin(t * 1.7) * 0.012 * doze), hk);
      for (const k in partPop) partPop[k] += dt; { const m = popK('deck'), c = popK('engine'); deck.scale.set(deckW * squash * m, m, m); chimney.scale.set(chimBase[0] * c, chimBase[1] * c, chimBase[2] * c); }
      deck.position.y = Math.sin(t * 30) * 0.004 * (s.cutting || 0);
      ballV += ((-(s.turn || 0) * 0.5 - acc * 0.0 - ballX) * 60 - ballV * 5) * dt; ballX += ballV * dt; ball.position.x = -0.36 + ballX * 0.12; ball.position.y = 1.33 - Math.abs(ballX) * 0.03;
      // the hopper swells as it fills and snaps back when the bale pops; a shiver at full Flow; sleepy lids when idle
      popT = Math.max(0, popT - dt); const sw = hopBase * (0.86 + 0.26 * (s.fill || 0)) * (1 - Math.sin(popT / 0.3 * Math.PI) * 0.25); { const m = popK('baler'); hopper.scale.set(sw * m, sw * m, sw * m); }
      if ((s.flow || 0) >= 1) body.position.x = Math.sin(t * 47) * 0.004; else body.position.x = 0;
      blinkT -= dt; if (blinkT < -0.12) blinkT = 2 + Math.random() * 3; const droop = Math.min(0.6, Math.max(0, ((s.idle || 0) - 6) * 0.3)), lidT = blinkT < 0 ? 1 : Math.max(droop, 0.38 * (s.thick || 0), 0.3 * wig, bmp);
      lidK += (lidT - lidK) * Math.min(1, dt * (lidT > lidK ? 30 : 12)); for (const l of lids) { l.visible = lidK > 0.04; l.scale.y = Math.max(0.01, lidK); l.position.y = 0.777 - 0.112 * lidK; } // the lids come down from the top
      // the eye-lamps look where Buzzy steers and at what Nilo looks at
      eyeX += (Math.max(-1, Math.min(1, -(s.turn || 0) * 0.9 + (s.look || 0) * 0.7)) - eyeX) * Math.min(1, dt * 10); eyeY += (((s.cutting || 0) > 0.5 ? -0.5 : wig) - eyeY) * Math.min(1, dt * 8);
      for (const m of pupils) m.position.set(m.userData.x + eyeX * 0.034, 0.655 + eyeY * 0.026, -0.775);
      if (chibi) {
        // Nilo glances toward the camera, so the face reads even when driving away; something worth a look wins over that
        const hand = Math.max(env('hold'), env('wipe')), cheer = Math.max(env('cheer'), env('fist')), wantLook = s.look || 0, sleepy = Math.min(1, Math.max(0, ((s.idle || 0) - 16) / 1.5));
        lookK += ((wantLook ? 1 : 0) - lookK) * Math.min(1, dt * 6); joyK += (Math.max(cheer, s.wave || 0) - joyK) * Math.min(1, dt * 10);
        st.turn = s.turn || 0; st.sp = sp; st.idle = s.idle || 0; st.busy = Math.min(1, Math.max(hand, cheer, env('pat'), s.wave || 0)); st.nod = (s.cutting || 0) * 0.05 - cheer * 0.12;
        st.wave = (s.wave || 0) * (1 - hand); st.hold = hand; st.look = Math.max(-1, Math.min(1, wantLook * lookK));
        animateChibi(chibi, t, dt, { pose: 'drive', poseW: 1, seat: true, look: (-(s.turn || 0) * 0.4 + (s.glance || 0)) * (1 - lookK) + wantLook * lookK, extra: acting,
          eyes: Math.max(0.08, 1 - 0.45 * joyK - 0.9 * Math.max(bmp, env('wipe'), sleepy) + 0.5 * env('wow')) });
        // a hop in the seat with a little squash and stretch
        const hop = Math.abs(Math.sin(t * 11)) * Math.max(env('cheer'), 0.55 * env('fist'), 0.5 * (s.wave || 0), 0.6 * env('wow'));
        chibi.group.position.y = 0.37 + hop * 0.15 + bmp * 0.03; chibi.group.scale.set(0.72 * (1 - 0.07 * hop), 0.72 * (1 + 0.1 * hop), 0.72 * (1 - 0.07 * hop));
      }
    },
  };
}
