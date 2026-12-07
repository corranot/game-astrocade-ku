// Frosty Heist — core runtime: round setup, racers (player + bots), guards, eggs, snowballs, shop, HUD.
const THREE = window.THREE;
import {
  ARENA, EGG_TYPES, PLAYER, basePos, shopPos, deliveryReward, passiveIncome, upgradeCost, tryPurchase,
  moveSpeed, angleTo, turnToward, inVisionCone, resolveTerrain, pushOutCircles, planWaypoint,
  rankings, nestDesirability, formatTime, wrapAngle, guidePath,
  AURORA, auroraState, STEALTH, canTackle, loosePosition, springStep, comboReward,
} from './logic.js';
import { createGuide } from './guide.js';
import { createFtue, nextFtueStep, clampToward, FTUE_STEPS } from './ftue.js';
import { makeCharacter, makeAlertIcon, animateCharacter, makeSnowman, makePenguin, makeVisionCone, makeEgg, TEAM_COLORS, TEAM_NAMES, mat } from './models.js';
const BOT_SKILL = { easy: 0.84, normal: 1, hard: 1.12 };
const css = (c) => '#' + c.toString(16).padStart(6, '0');

export function createGame({ scene, camera, world, ui, audio, lib, config, container }) {
  function haptic(effect) { if (config.hapticsEnabled !== false) lib.haptics?.play(effect); }
  const dyn = new THREE.Group();
  scene.add(dyn);
  const obstacles = world.obstacles;
  const teamBases = [0, 1, 2, 3].map((team) => basePos(team));
  const homeBase = teamBases[0], shopPad = shopPos(), fountainPoint = { x: 0, z: 0 };
  const moveCollisionOut = { x: 0, z: 0 }, moveTerrainOut = { x: 0, z: 0 };
  const guardCollisionOut = { x: 0, z: 0 }, guardTerrainOut = { x: 0, z: 0 };
  const skill = BOT_SKILL[config.botSkill] || 1;
  const guardMult = Number(config.guardSpeed) || 1;

  let S = null; // round state
  let phase = 'title'; // title | intro | play | shop | over
  let t = 0, juiceT = 0, hitStop = 0, shakeT = 0, shakePower = 0;
  const shakeOffset = { x: 0, y: 0, z: 0 };

  function popSquash(char, impulse = -4) {
    if (!char || !char.squash) return;
    char.squash.v = Math.max(-9, Math.min(9, char.squash.v + impulse));
  }
  function impactJuice(x, y, z, power = 1) {
    if (S) { const dx = x - S.racers[0].x, dz = z - S.racers[0].z; if (dx * dx + dz * dz > 1600) return; }
    hitStop = Math.max(hitStop, 0.05);
    shakeT = Math.max(shakeT, 0.22);
    shakePower = Math.max(shakePower, power);
    shatterIce(x, y, z, 24);
  }

  // ---------- sparkles ----------
  const sparkGeo = new THREE.OctahedronGeometry(0.18);
  const sparks = [];
  for (let i = 0; i < 90; i++) {
    const m = new THREE.Mesh(sparkGeo, new THREE.MeshBasicMaterial({ color: 0xffffff }));
    m.visible = false; scene.add(m); sparks.push({ m, life: 0 });
  }
  let sparkIdx = 0;
  function spark(x, y, z, color, vy = 0.8) {
    if (S) { const dx = x - S.racers[0].x, dz = z - S.racers[0].z; if (dx * dx + dz * dz > 3600) return; }
    const s = sparks[sparkIdx++ % sparks.length];
    s.m.position.set(x, y, z); s.m.material.color.setHex(color); s.life = 1; s.vy = vy; s.m.visible = true;
  }
  function burst(x, y, z, color, n = 14) {
    for (let i = 0; i < n; i++) spark(x + (Math.random() - 0.5) * 2, y + Math.random() * 1.5, z + (Math.random() - 0.5) * 2, color, 2 + Math.random() * 3);
  }

  // Recycled translucent ice shards (kept in the scene pool to make impacts allocation-free).
  const iceShards = [];
  const iceGeos = [new THREE.TetrahedronGeometry(0.32, 0), new THREE.OctahedronGeometry(0.24, 0), new THREE.IcosahedronGeometry(0.2, 0)];
  for (let i = 0; i < 42; i++) {
    const material = new THREE.MeshPhysicalMaterial({ color: 0xbff8ff, emissive: 0x58dfff, emissiveIntensity: 0.28, roughness: 0.12, metalness: 0.05, clearcoat: 1, transparent: true, opacity: 0.95, flatShading: true });
    const m = new THREE.Mesh(iceGeos[i % iceGeos.length], material);
    m.visible = false; m.castShadow = false; m.receiveShadow = false; scene.add(m);
    iceShards.push({ m, life: 0, max: 1, vx: 0, vy: 0, vz: 0, rx: 0, ry: 0, rz: 0 });
  }
  let shardIdx = 0;
  function shatterIce(x, y, z, n = 24) {
    for (let i = 0; i < n; i++) {
      const q = iceShards[shardIdx++ % iceShards.length];
      const a = Math.random() * Math.PI * 2, speed = 2.5 + Math.random() * 6;
      q.m.visible = true; q.m.position.set(x + (Math.random() - 0.5) * 0.5, y + (Math.random() - 0.5) * 0.5, z + (Math.random() - 0.5) * 0.5);
      q.m.scale.setScalar(0.65 + Math.random() * 1.15);
      q.m.material.color.setHex(Math.random() < 0.32 ? 0xffffff : Math.random() < 0.5 ? 0x8ff2ff : 0x5ad8ff);
      q.m.material.opacity = 0.95; q.life = q.max = 0.45 + Math.random() * 0.45;
      q.vx = Math.sin(a) * speed; q.vz = Math.cos(a) * speed; q.vy = 2 + Math.random() * 6;
      q.rx = (Math.random() - 0.5) * 14; q.ry = (Math.random() - 0.5) * 14; q.rz = (Math.random() - 0.5) * 14;
    }
    burst(x, y, z, 0xbff4ff, 12);
  }
  function updateIceShards(dt) {
    const player = S && S.racers[0];
    for (const q of iceShards) {
      if (q.life <= 0) continue;
      q.life -= dt;
      if (player) { const dx = q.m.position.x - player.x, dz = q.m.position.z - player.z; if (dx * dx + dz * dz > 3600) { if (q.life <= 0) q.m.visible = false; continue; } }
      q.vy -= 12 * dt; q.m.position.x += q.vx * dt; q.m.position.y += q.vy * dt; q.m.position.z += q.vz * dt;
      q.m.rotation.x += q.rx * dt; q.m.rotation.y += q.ry * dt; q.m.rotation.z += q.rz * dt;
      q.m.material.opacity = Math.max(0, q.life / q.max);
      if (q.life <= 0) q.m.visible = false;
    }
  }

  // 3D physical coin fountain, recycled after it arcs into the player.
  const coinGeo = new THREE.CylinderGeometry(0.36, 0.36, 0.12, 14);
  const coinMat = new THREE.MeshPhysicalMaterial({ color: 0xffcb32, metalness: 0.68, roughness: 0.2, clearcoat: 0.9, emissive: 0x8b4c00, emissiveIntensity: 0.18 });
  const coinsFx = [];
  for (let i = 0; i < 56; i++) {
    const m = new THREE.Mesh(coinGeo, coinMat);
    m.visible = false; m.castShadow = false; m.receiveShadow = false; scene.add(m);
    coinsFx.push({ m, live: false, p: 0, duration: 0.8, from: new THREE.Vector3(), to: new THREE.Vector3(), arc: 3, spin: 14, combo: 1, note: 0 });
  }
  let coinIdx = 0;
  const coinStartTmp = new THREE.Vector3(), coinEndTmp = new THREE.Vector3();
  const snowballGeometry = new THREE.IcosahedronGeometry(0.4, 1);
  const snowballMaterial = mat(0xffffff, { emissive: 0xbff4ff, emissiveIntensity: 0.4 });
  const snowballPool = [];
  for (let i = 0; i < 16; i++) {
    const m = new THREE.Mesh(snowballGeometry, snowballMaterial);
    m.visible = false; m.castShadow = false; m.receiveShadow = false; scene.add(m);
    snowballPool.push({ m, active: false, x: 0, z: 0, vx: 0, vz: 0, owner: null, life: 0 });
  }

  function coinFountain(r, combo) {
    coinStartTmp.set(homeBase.x, 0.55, homeBase.z);
    coinEndTmp.set(r.x, 1.35, r.z);
    const count = Math.min(14, 8 + combo);
    for (let i = 0; i < count; i++) {
      const c = coinsFx[coinIdx++ % coinsFx.length];
      c.live = true; c.p = 0; c.duration = 0.52 + i * 0.045 + Math.random() * 0.004;
      c.from.copy(coinStartTmp); c.from.x += (Math.random() - 0.5) * 1.8; c.from.z += (Math.random() - 0.5) * 1.8;
      c.to.copy(coinEndTmp); c.to.x += (Math.random() - 0.5) * 1.2; c.to.z += (Math.random() - 0.5) * 1.2;
      c.arc = 2.1 + Math.random() * 2.0; c.spin = 15 + Math.random() * 15; c.combo = combo; c.note = i;
      c.m.position.copy(c.from); c.m.rotation.set(Math.PI / 2, 0, Math.random() * Math.PI * 2); c.m.visible = true;
    }
  }
  function updateCoins(dt) {
    for (const c of coinsFx) {
      if (!c.live) continue;
      c.p += dt / c.duration;
      const p = Math.min(1, c.p), eased = p * p * (3 - 2 * p);
      c.m.position.lerpVectors(c.from, c.to, eased);
      c.m.position.y += Math.sin(p * Math.PI) * c.arc;
      c.m.rotation.z += c.spin * dt; c.m.rotation.x = Math.PI / 2 + Math.sin(p * Math.PI) * 0.35;
      if (p >= 1) {
        c.live = false; c.m.visible = false;
        audio.coinChime?.(c.note, c.combo);
        spark(c.to.x, c.to.y, c.to.z, 0xffd23a, 0.8);
      }
    }
  }

  // FTUE guidance: ground trail + beacons over the home nest and the upgrade pad
  const guide = createGuide(scene, { home: homeBase, shop: shopPad });
  let guideTarget = null, guideT = 0;
  const INTRO_TIME = 2;
  let introT = 0;

  // ---------- round setup ----------
  function newRound() {
    hitStop = 0; shakeT = 0; shakePower = 0;
    for (const c of coinsFx) { c.live = false; c.m.visible = false; }
    for (const b of snowballPool) { b.active = false; b.m.visible = false; b.owner = null; }
    for (const q of iceShards) { q.life = 0; q.m.visible = false; }
    while (dyn.children.length) dyn.remove(dyn.children[0]);
    const racers = [];
    for (let team = 0; team < 4; team++) {
      const b = basePos(team, ARENA.baseRadius - 5);
      const char = makeCharacter(TEAM_COLORS[team]);
      char.root.position.set(b.x, 0, b.z);
      dyn.add(char.root);
      racers.push({
        team, name: TEAM_NAMES[team], isBot: team !== 0, x: b.x, z: b.z, px: b.x, pz: b.z,
        angle: angleTo(b, { x: 0, z: 0 }), char, carrying: null, stun: 0, shield: 0, dash: 0, dashCd: 0,
        throwCd: team === 0 ? 0 : 4 + Math.random() * 4, points: 0, delivered: 0, moving: false,
        goal: null, retarget: 0, stuckT: 0, sideT: 0, sideDir: 1, think: Math.random(), turnRate: 0, aiAccum: 0,
        rackSpring: { pitch: { x: 0, v: 0 }, yaw: { x: 0, v: 0 }, roll: { x: 0, v: 0 }, hop: { x: 0, v: 0 } },
      });
    }
    const eggs = [];
    const perNest = Math.max(1, Math.min(8, Number(config.eggsPerNest) || 4));
    for (let team = 0; team < 4; team++) {
      for (let i = 0; i < perNest; i++) addEgg(eggs, i === 0 ? 'rare' : 'common', team);
    }
    const goldenEgg = addEgg(eggs, 'golden', -1);
    const roundSeconds = Number(config.roundSeconds) || 300;
    const mythicPool = [];
    for (let i = 0; i < Math.min(8, Math.ceil(roundSeconds / AURORA.interval)); i++) {
      const def = EGG_TYPES.mythic, mesh = makeEgg('mythic', def.color, def.scale);
      mesh.visible = false; dyn.add(mesh);
      const e = { type: 'mythic', mesh, nest: null, from: -1, carrier: null, baseScale: def.scale, loose: false, dormant: true, home: null };
      eggs.push(e); mythicPool.push(e);
    }
    // Pre-warm the Incubator's one-shot hatch pair; they are hidden until purchased.
    const petHatchEgg = makeEgg('rare', 0xffb944, 0.75); petHatchEgg.visible = false; dyn.add(petHatchEgg);
    const petChick = makePenguin(); petChick.root.scale.setScalar(0.42); petChick.root.visible = false; dyn.add(petChick.root);

    const guards = [];
    for (let i = 0; i < 2; i++) {
      guards.push(makeGuard('snowman', { cx: 0, cz: 0, r: 10.5, leash: 19.5 }, -1, i * Math.PI, i ? -1 : 1, 10, 0.5, 2.6, 6.0));
    }
    for (let team = 0; team < 4; team++) {
      const b = basePos(team);
      guards.push(makeGuard('penguin', { cx: b.x, cz: b.z, r: 6, leash: 13 }, team, team * 1.7, team % 2 ? 1 : -1, 8.5, 0.55, 3.0, 6.5));
    }

    S = {
      racers, eggs, guards, balls: snowballPool, time: roundSeconds,
      coins: Number(config.startingCoins) || 0, speedLevel: 0, incubator: 0, shields: 0,
      snowballs: Number(config.startingSnowballs ?? 3), incomeT: 5, goldenT: 0, stepT: 0, boardT: 0,
      onPad: false, lastTimerSec: -1, elapsed: 0, auroraIdx: 0, warnIdx: 0, frenzy: false,
      combo: 0, comboT: 0, pet: null, petHatch: null, petHatched: false,
      goldenEgg, mythicPool, petHatchEgg, petChick,
    };
    renderHud(true);
  }

  function addEgg(eggs, type, nest) {
    const def = EGG_TYPES[type];
    const mesh = makeEgg(type, def.color, def.scale);
    dyn.add(mesh);
    const e = { type, mesh, nest, from: nest, carrier: null, baseScale: def.scale, loose: false };
    eggs.push(e);
    placeEggs(eggs, nest, true);
    return e;
  }

  function nestCenter(nest) {
    if (nest === -1) return fountainPoint;
    return teamBases[nest];
  }

  function placeEggs(eggs, nest, snap) {
    const list = eggs.filter((e) => e.nest === nest && !e.carrier);
    const c = nestCenter(nest);
    list.forEach((e, i) => {
      let x = c.x, z = c.z, y = 0.25;
      if (nest === -1) { y = 3.9; if (list.length > 1) x += (i - (list.length - 1) / 2) * 1.5; }
      else if (list.length > 1) {
        const a = (i / list.length) * Math.PI * 2;
        const r = list.length > 5 ? 1.35 : 1.05;
        x += Math.sin(a) * r; z += Math.cos(a) * r;
      }
      e.home = { x, y, z };
      if (snap) e.mesh.position.set(x, y, z);
    });
  }

  function makeGuard(kind, zone, owner, phase0, dir, range, halfAngle, speed, chase) {
    const g = kind === 'snowman' ? makeSnowman() : makePenguin();
    const cone = makeVisionCone(range, halfAngle);
    g.root.add(cone);
    const alert = makeAlertIcon();
    alert.position.y = kind === 'snowman' ? 6.6 : 4.4;
    alert.visible = false;
    g.root.add(alert);
    dyn.add(g.root);
    const x = zone.cx + Math.sin(phase0) * zone.r, z = zone.cz + Math.cos(phase0) * zone.r;
    g.root.position.set(x, 0, z);
    return {
      kind, g, cone, zone, owner, phase: phase0, dir, range, halfAngle, x, z, angle: 0,
      speed: speed * guardMult, chase: chase * guardMult, state: 'patrol', target: null, chaseT: 0, frozen: 0, ignore: new Map(),
      look: Math.random() * 10, alertT: 0, alert, alertBase: alert.position.y, aiAccum: 0,
    };
  }

  // ---------- helpers ----------
  const tmpV = new THREE.Vector3();
  function screenPos(x, y, z) {
    tmpV.set(x, y, z).project(camera);
    return { x: (tmpV.x + 1) * 360, y: (1 - tmpV.y) * 640 };
  }
  function floatAt(x, y, z, text, color) {
    const p = screenPos(x, y, z);
    ui.float(p.x, p.y, text, color);
  }

  function moveRacer(r, dx, dz, speed, dt) {
    r.px = r.x; r.pz = r.z;
    let nx = r.x + dx * speed * dt, nz = r.z + dz * speed * dt;
    let p = pushOutCircles(nx, nz, PLAYER.radius, obstacles, moveCollisionOut);
    p = resolveTerrain(p.x, p.z, r.x, r.z, PLAYER.radius, moveTerrainOut);
    r.x = p.x; r.z = p.z;
  }

  function dropEgg(r) {
    const e = r.carrying;
    if (!e) return;
    e.carrier = null; e.nest = e.from; e.loose = false;
    r.carrying = null; r.char.carrying = false; r.char.eggRack.visible = false;
    e.mesh.scale.setScalar(e.baseScale); if (e.mesh.userData.contactShadow) e.mesh.userData.contactShadow.visible = true;
    dyn.attach(e.mesh);
    placeEggs(S.eggs, e.nest, false);
  }

  function knockLoose(r, ang) {
    const e = r.carrying;
    if (!e) return null;
    r.carrying = null; r.char.carrying = false; r.char.eggRack.visible = false;
    dyn.attach(e.mesh);
    e.mesh.scale.setScalar(e.baseScale); if (e.mesh.userData.contactShadow) e.mesh.userData.contactShadow.visible = true;
    e.carrier = null; e.nest = null; e.loose = true; e.looseT = STEALTH.looseReturn;
    e.noGrab = r; e.noGrabT = STEALTH.regrabDelay; e.popT = 0;
    const lp = loosePosition(r, ang);
    e.home = { x: lp.x, y: 0.25, z: lp.z };
    burst(lp.x, 1, lp.z, EGG_TYPES[e.type].color, 12);
    return e;
  }

  function stunRacer(r, by, opts = {}) {
    if (r.stun > 0) return;
    r.stun = PLAYER.stunTime;
    const had = !!r.carrying;
    if (opts.loose && had) {
      knockLoose(r, opts.angle ?? r.angle + Math.PI);
      if (by && by.team === 0) { floatAt(r.x, 4.5, r.z, 'LOOSE!', '#ffd23a'); haptic('thud'); }
    } else dropEgg(r);
    burst(r.x, 2, r.z, 0xbff4ff, 10);
    if (r.team === 0) {
      audio.play('sfx_alert', { volume: 0.7, rate: 0.8 });
      haptic('error');
      ui.toast(had ? 'EGG LOST!' : 'BONK!', '#ff8296');
    }
  }

  function pickUp(r, e) {
    const wasLoose = !!e.loose;
    if (!wasLoose) e.from = e.nest;
    e.carrier = r; e.nest = null; e.loose = false; e.mesh.visible = true; e.noGrab = null; e.noGrabT = 0;
    r.carrying = e; r.char.carrying = true; r.char.eggRack.visible = true;
    const eggColor = EGG_TYPES[e.type].color;
    for (const ce of r.char.cargoDecor) { ce.shell.material.color.setHex(eggColor); ce.shell.material.emissive.setHex(eggColor); ce.band.material.color.setHex(0xffffff); }
    e.mesh.scale.setScalar(e.baseScale * 0.68);
    if (e.mesh.userData.contactShadow) e.mesh.userData.contactShadow.visible = false;
    r.char.carrySlot.attach(e.mesh);
    e.mesh.position.set(0, 0, 0);
    if (!wasLoose) placeEggs(S.eggs, e.from, false);
    popSquash(r.char, -4.5);
    if (r.team === 0) {
      audio.play('sfx_pop', { volume: 0.9, rate: wasLoose ? 1.2 : 1 });
      haptic('tap');
      const label = wasLoose ? 'STOLEN!' : e.type === 'mythic' ? 'MYTHIC!' : e.type === 'golden' ? 'GOLDEN!' : 'GOT IT!';
      floatAt(r.x, 4, r.z, label, css(EGG_TYPES[e.type].color));
      ui.toast('BRING IT HOME!', '#ffd23a');
      ftueMark('grab');
    }
  }

  function nearestLoose(r, maxD) {
    let best = null, bd = maxD;
    for (const e of S.eggs) {
      if (!e.loose || (e.noGrab === r && e.noGrabT > 0)) continue;
      const d = Math.hypot(e.home.x - r.x, e.home.z - r.z);
      if (d < bd) { bd = d; best = e; }
    }
    return best;
  }

  function deliver(r) {
    const e = r.carrying;
    r.carrying = null; r.char.carrying = false; r.char.eggRack.visible = false;
    e.carrier = null; e.nest = r.team; e.from = r.team; e.loose = false;
    e.mesh.scale.setScalar(e.baseScale); if (e.mesh.userData.contactShadow) e.mesh.userData.contactShadow.visible = true;
    dyn.attach(e.mesh);
    placeEggs(S.eggs, r.team, false);
    const rw = deliveryReward(e.type, r.team === 0 ? S.incubator : 0);
    let score = rw.points, coinReward = rw.coins, combo = 1;
    if (r.team === 0) {
      combo = S.comboT > 0 ? S.combo + 1 : 1;
      S.combo = combo; S.comboT = 6;
      const comboPay = comboReward(rw, combo);
      score = comboPay.points; coinReward = comboPay.coins;
      S.coins += coinReward;
      r.points += score; r.delivered++;
      coinFountain(r, combo);
      popSquash(r.char, -4.8);
      audio.play('sfx_score', { volume: 0.9 });
      haptic('success');
      floatAt(r.x, 4.5, r.z, `+${score}`, '#ffd23a');
      if (combo > 1) { floatAt(r.x + 1.3, 5.3, r.z, `COMBO ${combo}!`, '#ff9a1f'); audio.coinChime?.(combo, combo); }
      ui.bump('coinPill'); ui.bump('eggPill');
      renderHud();
      ui.toast(`BANKED +${score} · +${coinReward} COINS`, '#ffd23a');
      ftueMark('bank');
    }
    if (r.team !== 0) { r.points += score; r.delivered++; }
    burst(r.x, 1.5, r.z, EGG_TYPES[e.type].color, 20);
  }

  function bestEggIn(nest) {
    let best = null;
    for (const e of S.eggs) if (e.nest === nest && !e.carrier && (!best || EGG_TYPES[e.type].points > EGG_TYPES[best.type].points)) best = e;
    return best;
  }

  // Incubator purchase hatches the player's first cosmetic chick companion.
  function startPetHatch() {
    if (!S || S.petHatched || S.petHatch) return;
    const b = homeBase, hatchEgg = S.petHatchEgg, chick = S.petChick;
    hatchEgg.visible = true; hatchEgg.position.set(b.x - 2.3, 0.25, b.z + 0.6); hatchEgg.scale.setScalar(0.75);
    chick.root.visible = false; chick.root.position.set(b.x - 2.3, 0, b.z + 0.6);
    S.petHatch = { egg: hatchEgg, chick, age: 0, x: b.x - 2.3, z: b.z + 0.6 };
    S.petHatched = true;
    popSquash(S.racers[0].char, 4.5);
    burst(b.x - 2.3, 1.4, b.z + 0.6, 0xffd23a, 24);
    audio.play('sfx_buy', { volume: 0.75, rate: 1.4 });
    haptic('success');
  }

  function updatePet(dt) {
    if (!S) return;
    if (S.petHatch) {
      const h = S.petHatch; h.age += dt;
      h.egg.position.y = 0.25 + Math.sin(h.age * 15) * 0.1;
      h.egg.rotation.z = Math.sin(h.age * 11) * Math.min(0.45, h.age * 0.4);
      const pulse = 0.75 + Math.sin(h.age * 14) * 0.08;
      h.egg.scale.setScalar(pulse);
      if (h.age > 0.58 && !h.chick.root.visible) {
        h.chick.root.visible = true;
        h.chick.root.position.set(h.x, 1.3, h.z);
        popSquash(S.racers[0].char, 5.5);
        ui.toast('🐧 NEW PAL!', '#ffd23a');
        audio.play('sfx_pop', { volume: 0.8, rate: 1.45 });
        haptic('success');
      }
      if (h.age > 0.58) {
        h.chick.root.position.y = 0.15 + Math.abs(Math.sin((h.age - 0.58) * 8)) * Math.max(0, 1.1 - (h.age - 0.58) * 1.4);
      }
      if (h.age > 1.45) {
        h.egg.visible = false;
        S.pet = { root: h.chick.root, model: h.chick.model, x: h.x, z: h.z, phase: Math.random() * 10 };
        S.petHatch = null;
      }
    }
    if (S.pet && !S.petHatch) {
      const pet = S.pet, p = S.racers[0];
      const tx = p.x - Math.sin(p.angle) * 2.3, tz = p.z - Math.cos(p.angle) * 2.3;
      const f = 1 - Math.exp(-dt * 4.5);
      pet.x += (tx - pet.x) * f; pet.z += (tz - pet.z) * f;
      pet.root.position.set(pet.x, Math.abs(Math.sin(t * 5 + pet.phase)) * (p.moving ? 0.22 : 0.09), pet.z);
      pet.root.rotation.y = angleTo(pet, p);
      pet.model.rotation.z = Math.sin(t * 4 + pet.phase) * 0.05;
    }
  }

  function throwSnowball(r, target) {
    let ang = r.angle;
    if (target) {
      const lead = 0.25;
      ang = angleTo(r, { x: target.x + (target.vx || 0) * lead, z: target.z + (target.vz || 0) * lead });
      r.angle = ang;
    }
    let b = null;
    for (const item of snowballPool) if (!item.active) { b = item; break; }
    if (!b) return;
    b.active = true; b.x = r.x; b.z = r.z; b.vx = Math.sin(ang) * 24; b.vz = Math.cos(ang) * 24; b.owner = r; b.life = 0.75;
    b.m.position.set(r.x, 2.4, r.z); b.m.visible = true;
    if (r.team === 0 || Math.hypot(r.x - S.racers[0].x, r.z - S.racers[0].z) < 20) audio.play('sfx_snowball', { volume: r.team === 0 ? 0.8 : 0.4 });
  }

  function findAimTarget(r) {
    let best = null, bestD = 17;
    const cands = [...S.guards.filter((g) => g.frozen <= 0), ...S.racers.filter((o) => o !== r && o.stun <= 0)];
    for (const c of cands) {
      const d = Math.hypot(c.x - r.x, c.z - r.z);
      const off = Math.abs(wrapAngle(angleTo(r, c) - r.angle));
      const score = d + off * 8 - (c.carrying ? 4 : 0) - (c.state === 'chase' ? 5 : 0);
      if (off < 1.3 && d < 17 && score < bestD) { best = c; bestD = score; }
    }
    return best;
  }

  // ---------- player actions ----------
  const input = { x: 0, z: 0, keys: new Set() };
  function doDash() {
    const p = S && S.racers[0];
    if (phase !== 'play' || !p || p.dashCd > 0 || p.stun > 0) return;
    p.dash = PLAYER.dashTime; p.dashCd = PLAYER.dashCooldown;
    popSquash(p.char, 4.6);
    audio.play('sfx_dash', { volume: 0.7 });
    haptic('tick');
    burst(p.x, 0.6, p.z, 0xffffff, 8);
  }
  function doThrow() {
    const p = S && S.racers[0];
    if (phase !== 'play' || !p || p.throwCd > 0 || p.stun > 0) return;
    if (S.snowballs <= 0) { ui.toast('NO SNOWBALLS', '#bff4ff'); return; }
    S.snowballs--; p.throwCd = PLAYER.throwCooldown;
    throwSnowball(p, findAimTarget(p));
    ftueMark('throw');
    haptic('tick');
    renderHud();
  }
  function doShield() {
    const p = S && S.racers[0];
    if (phase !== 'play' || !p || S.shields <= 0 || p.shield > 0) return;
    S.shields--; p.shield = PLAYER.shieldTime;
    audio.play('sfx_buy', { volume: 0.6, rate: 1.3 });
    haptic('tap');
    renderHud();
  }

  // ---------- shop ----------
  const SHOP_ITEMS = [
    { id: 'speed', em: '👟', name: 'Speed', desc: 'Move 11% faster per level', lvKey: 'speedLevel', max: 5 },
    { id: 'shield', em: '🛡️', name: 'Ice Shield', desc: 'Block hits for 10 seconds', countKey: 'shields' },
    { id: 'snowballs', em: '❄️', name: 'Snowballs +3', desc: 'Freeze guards or rivals', countKey: 'snowballs' },
    { id: 'incubator', em: '🐣', name: 'Incubator', desc: 'More coin income + a chick', lvKey: 'incubator', max: 3 },
  ];
  function renderShop() {
    ui.$('shopCoins').textContent = S.coins;
    ui.$('shopItems').innerHTML = SHOP_ITEMS.map((it) => {
      const level = it.lvKey ? S[it.lvKey] : 0;
      const cost = upgradeCost(it.id, level);
      const pips = it.lvKey ? `<div class="lv">${Array.from({ length: it.max }, (_, i) => `<i class="${i < level ? 'f' : ''}"></i>`).join('')}</div>` : `<div class="lv" style="font-size:24px;font-weight:700">×${S[it.countKey]}</div>`;
      const label = cost == null ? 'MAX' : `<i class="coin"></i>${cost}`;
      const cls = cost == null || S.coins < cost ? 'gray' : 'green';
      return `<div class="item"><div class="ie">${it.em}</div><div class="in">${it.name}</div><div class="desc">${it.desc}</div>${pips}<button class="btn ${cls} ol" data-buy="${it.id}">${label}</button></div>`;
    }).join('');
  }
  ui.$('shopItems').addEventListener('pointerdown', (ev) => {
    const b = ev.target.closest('[data-buy]');
    if (!b || phase !== 'shop') return;
    const res = tryPurchase(S, b.dataset.buy);
    if (res.ok) {
      Object.assign(S, res.state);
      audio.play('sfx_buy', { volume: 0.8 });
      popSquash(S.racers[0].char, -3.8);
      if (b.dataset.buy === 'incubator' && !S.petHatched) startPetHatch();
      haptic('success');
    } else {
      haptic('error');
      b.classList.add('press'); setTimeout(() => b.classList.remove('press'), 150);
    }
    renderShop(); renderHud();
  });
  function openShop() { ftueMark('shop'); phase = 'shop'; popSquash(S.racers[0].char, -4.2); audio.play('sfx_buy', { volume: 0.42, rate: 0.86 }); haptic('tap'); renderShop(); ui.show('shop', true); resetJoy(); }
  function closeShop() { if (phase !== 'shop') return; ui.show('shop', false); phase = 'play'; }
  ui.$('shopClose').addEventListener('click', closeShop);

  // ---------- HUD ----------
  function renderHud() {
    if (!S) return;
    ui.$('coins').textContent = S.coins;
    ui.$('eggs').textContent = S.racers[0].delivered;
    ui.$('timer').textContent = formatTime(S.time);
    ui.$('timerPill').classList.toggle('hot', S.time <= 10);
    ui.$('ammoN').textContent = S.snowballs;
    ui.$('shieldN').textContent = S.shields;
    ui.$('shieldBtn').classList.toggle('off', S.shields <= 0);
    ui.$('throwBtn').classList.toggle('off', S.snowballs <= 0);
    renderBoard();
  }
  function renderBoard() {
    const rows = rankings(S.racers).map((r) => ({ team: r.team, name: r.name, points: r.points, css: css(TEAM_COLORS[r.team]) }));
    ui.renderBoard(rows, 0);
  }

  // ---------- update: player ----------
  function updatePlayer(p, dt) {
    let ix = input.x, iz = input.z;
    const k = input.keys;
    if (k.has('a') || k.has('arrowleft')) ix -= 1;
    if (k.has('d') || k.has('arrowright')) ix += 1;
    if (k.has('w') || k.has('arrowup')) iz -= 1;
    if (k.has('s') || k.has('arrowdown')) iz += 1;
    const len = Math.hypot(ix, iz);
    if (len > 1) { ix /= len; iz /= len; }
    p.moving = false; p.turnRate = 0;
    if (p.stun > 0) return;
    if (p.dash > 0 && len < 0.1) { ix = Math.sin(p.angle); iz = Math.cos(p.angle); }
    const mag = Math.min(1, Math.hypot(ix, iz));
    if (mag > 0.08) {
      const oldAngle = p.angle;
      p.angle = turnToward(p.angle, Math.atan2(ix, iz), dt * 14);
      p.turnRate = wrapAngle(p.angle - oldAngle) / Math.max(dt, 0.001);
      const sp = moveSpeed(S.speedLevel, !!p.carrying, p.dash > 0) * Math.max(mag, p.dash > 0 ? 1 : 0) * (S.frenzy ? AURORA.speedMult : 1);
      moveRacer(p, ix / mag, iz / mag, sp, dt);
      p.moving = true;
      S.stepT -= dt * (p.dash > 0 ? 2 : 1);
      if (S.stepT <= 0) { S.stepT = 0.3; audio.play('sfx_step', { volume: 0.28, rate: 0.9 + Math.random() * 0.3 }); }
    }
    // shop pad
    const onPad = Math.hypot(p.x - shopPad.x, p.z - shopPad.z) < ARENA.shopRadius;
    if (onPad && !S.onPad && !p.carrying) openShop();
    S.onPad = onPad;
  }

  // ---------- update: bots ----------
  function chooseGoal(r) {
    let best = null, bestScore = 0;
    for (let n = -1; n < 4; n++) {
      if (n === r.team) continue;
      const e = bestEggIn(n);
      if (!e) continue;
      const c = nestCenter(n);
      const d = Math.hypot(c.x - r.x, c.z - r.z);
      let threat = 0;
      for (const g of S.guards) if (g.frozen <= 0 && Math.hypot(g.x - c.x, g.z - c.z) < 9) threat += 0.15;
      let sc = nestDesirability(EGG_TYPES[e.type].points, d, threat) * (0.7 + Math.random() * 0.6);
      if (n === 0) sc *= 1.1;
      if (n === -1) sc *= 0.35 + Math.random() * 0.3; // rivals love to pester the player
      if (sc > bestScore) { bestScore = sc; best = n; }
    }
    r.goal = best;
    r.retarget = 4 + Math.random() * 3;
  }

  function updateBot(r, dt) {
    r.moving = false; r.turnRate = 0;
    if (r.stun > 0) return;
    r.retarget -= dt;
    let dest;
    const loose = r.carrying ? null : nearestLoose(r, 16);
    if (r.carrying) dest = teamBases[r.team];
    else if (loose) dest = loose.home;
    else {
      if (r.goal == null || r.retarget <= 0 || !bestEggIn(r.goal)) chooseGoal(r);
      if (r.goal == null) { dest = basePos(r.team, ARENA.baseRadius - 6); }
      else dest = nestCenter(r.goal);
    }
    let wp = planWaypoint(r, dest);
    // the fountain egg is reached from the plaza edge
    if (!r.carrying && r.goal === -1 && Math.hypot(wp.x, wp.z) < 5.5) {
      const a = Math.atan2(r.x, r.z); wp = { x: Math.sin(a) * 5.2, z: Math.cos(a) * 5.2 };
    }
    let dx = wp.x - r.x, dz = wp.z - r.z;
    const d = Math.hypot(dx, dz);
    if (d < 0.3) return;
    dx /= d; dz /= d;
    if (r.sideT > 0) {
      r.sideT -= dt;
      const sx = dz * r.sideDir, sz = -dx * r.sideDir;
      dx = dx * 0.3 + sx; dz = dz * 0.3 + sz;
      const l = Math.hypot(dx, dz); dx /= l; dz /= l;
    }
    const sp = 6.4 * skill * (r.carrying ? PLAYER.carrySlow : 1) * (r.dash > 0 ? PLAYER.dashMult : 1) * (S.frenzy ? AURORA.speedMult : 1);
    const ox = r.x, oz = r.z;
    moveRacer(r, dx, dz, sp, dt);
    const oldAngle = r.angle;
    r.angle = turnToward(r.angle, Math.atan2(dx, dz), dt * 10);
    r.turnRate = wrapAngle(r.angle - oldAngle) / Math.max(dt, 0.001);
    r.moving = true;
    const moved = Math.hypot(r.x - ox, r.z - oz);
    if (moved < sp * dt * 0.35) { r.stuckT += dt; if (r.stuckT > 0.35) { r.sideT = 0.7; r.sideDir = Math.random() < 0.5 ? -1 : 1; r.stuckT = 0; } }
    else r.stuckT = Math.max(0, r.stuckT - dt);

    // dash away from a chasing guard
    if (r.dashCd <= 0 && S.guards.some((g) => g.target === r && Math.hypot(g.x - r.x, g.z - r.z) < 3.5) && Math.random() < 0.5 * skill) {
      r.dash = PLAYER.dashTime; r.dashCd = 5;
    }
    // snowball rivals carrying eggs
    if (r.throwCd <= 0) {
      for (const o of S.racers) {
        if (o === r || !o.carrying || o.stun > 0 || o.shield > 0) continue;
        const od = Math.hypot(o.x - r.x, o.z - r.z);
        if (od < 11) { throwSnowball(r, o); r.throwCd = (9 + Math.random() * 5) / skill; break; }
      }
    }
  }

  // ---------- update: guards ----------
  function updateGuard(g, dt) {
    for (const [k, v] of g.ignore) { if (v - dt <= 0) g.ignore.delete(k); else g.ignore.set(k, v - dt); }
    if (g.frozen > 0) {
      g.frozen -= dt;
      g.cone.visible = false;
      g.g.model.rotation.z = Math.sin(t * 40) * 0.03;
      if (g.frozen <= 0) { g.cone.visible = true; g.state = 'return'; g.target = null; setGuardTint(g, false); }
      return;
    }
    const z = g.zone;
    let tx, tz, sp;
    if (g.state === 'patrol') {
      g.phase += g.dir * (g.speed / z.r) * dt;
      tx = z.cx + Math.sin(g.phase) * z.r; tz = z.cz + Math.cos(g.phase) * z.r;
      sp = g.speed;
      // spot intruders
      for (const r of S.racers) {
        if (r.team === g.owner || r.stun > 0 || r.shield > 0 || g.ignore.has(r)) continue;
        if (Math.hypot(r.x - z.cx, r.z - z.cz) > z.leash) continue;
        if (inVisionCone(g, r)) {
          g.state = 'alert'; g.target = r; g.chaseT = 0; g.alertT = STEALTH.alertTime;
          g.alert.visible = true; g.alertPop = 0;
          const near = Math.hypot(g.x - S.racers[0].x, g.z - S.racers[0].z);
          if (r.team === 0) { audio.play('sfx_whistle', { volume: 0.9 }); haptic('warning'); }
          else if (near < 22) audio.play('sfx_whistle', { volume: 0.35, rate: 1.1 });
          break;
        }
      }
    } else if (g.state === 'alert') {
      // freeze for a beat, glare at the intruder, then give chase
      const r = g.target;
      tx = g.x; tz = g.z; sp = 0;
      g.angle = turnToward(g.angle, angleTo(g, r), dt * 12);
      g.alertT -= dt;
      if (g.alertT <= 0) { g.state = 'chase'; g.chaseT = 0; }
    } else if (g.state === 'chase') {
      const r = g.target;
      g.chaseT += dt;
      tx = r.x; tz = r.z; sp = g.chase;
      const out = Math.hypot(r.x - z.cx, r.z - z.cz) > z.leash + 2;
      if (out || r.shield > 0 || r.stun > 0 || g.chaseT > 6) { g.state = 'return'; g.ignore.set(r, 1.5); g.target = null; g.alert.visible = false; }
      else if (Math.hypot(r.x - g.x, r.z - g.z) < 1.5) {
        stunRacer(r, g);
        g.ignore.set(r, 3); g.state = 'return'; g.target = null; g.alert.visible = false;
      }
    }
    if (g.state === 'return') {
      tx = z.cx + Math.sin(g.phase) * z.r; tz = z.cz + Math.cos(g.phase) * z.r;
      sp = g.speed * 1.5;
      if (Math.hypot(tx - g.x, tz - g.z) < 0.6) { g.state = 'patrol'; g.alert.visible = false; }
    }
    const dx = tx - g.x, dz = tz - g.z;
    const d = Math.hypot(dx, dz);
    if (d > 0.05 && sp > 0) {
      const step = Math.min(d, sp * dt);
      let nx = g.x + (dx / d) * step, nz = g.z + (dz / d) * step;
      let p = pushOutCircles(nx, nz, 0.9, obstacles, guardCollisionOut);
      p = resolveTerrain(p.x, p.z, g.x, g.z, 0.9, guardTerrainOut);
      g.x = p.x; g.z = p.z;
      const look = g.state === 'patrol' ? Math.sin(t * 1.3 + g.look) * 0.55 : 0;
      g.angle = turnToward(g.angle, Math.atan2(dx, dz) + look, dt * (g.state === 'chase' ? 10 : 3));
    }
    g.g.model.position.y = Math.abs(Math.sin(t * (g.state === 'chase' ? 14 : 7) + g.look)) * (g.kind === 'penguin' ? 0.25 : 0.12);
    g.g.model.rotation.z = Math.sin(t * 7 + g.look) * (g.kind === 'penguin' ? 0.12 : 0.04);
    const hot = g.state === 'chase' || g.state === 'alert';
    g.cone.material.opacity = hot ? 0.5 + Math.sin(t * 22) * 0.12 : 0.26 + Math.sin(t * 2 + g.look) * 0.04;
    if (g.alert.visible) {
      g.alertPop = Math.min(1, (g.alertPop || 0) + dt * 7);
      const pop = g.alertPop < 1 ? 1.6 - 0.6 * g.alertPop : 1 + Math.sin(t * 10) * 0.08;
      g.alert.scale.set(1.8 * pop, 1.8 * pop, 1);
      g.alert.position.y = g.alertBase + Math.abs(Math.sin(t * 8)) * 0.3;
    }
  }

  function setGuardTint(g, frozen) {
    g.g.model.traverse((o) => {
      if (!o.isMesh) return;
      if (frozen) { if (!o.userData.orig) { o.userData.orig = o.material; o.material = iceMat; } }
      else if (o.userData.orig) { o.material = o.userData.orig; o.userData.orig = null; }
    });
  }
  const iceMat = new THREE.MeshStandardMaterial({ color: 0x9ff3ff, emissive: 0x3ab8ff, emissiveIntensity: 0.5, flatShading: true, transparent: true, opacity: 0.85 });

  // ---------- update: snowballs ----------
  function updateSnowballs(dt) {
    for (let i = S.balls.length - 1; i >= 0; i--) {
      const b = S.balls[i];
      if (!b.active) continue;
      b.life -= dt;
      b.x += b.vx * dt; b.z += b.vz * dt;
      b.m.position.set(b.x, 1.4 + b.life * 1.6, b.z);
      let hit = b.life <= 0;
      if (!hit) for (const o of obstacles) { const dx = o.x - b.x, dz = o.z - b.z, r = o.r + 0.2; if (dx * dx + dz * dz < r * r) { hit = true; break; } }
      if (!hit) for (const g of S.guards) {
        { const dx = g.x - b.x, dz = g.z - b.z; if (dx * dx + dz * dz >= 2.25) continue; }
          hit = true;
          g.frozen = 4; g.state = 'frozen'; g.target = null; setGuardTint(g, true);
          g.alert.visible = false;
          impactJuice(g.x, 2.3, g.z, 0.48);
          if (b.owner.team === 0) { floatAt(g.x, 4, g.z, 'FROZEN!', '#9ff3ff'); haptic('thud'); }
          break;
      }
      if (!hit) for (const r of S.racers) {
        const dx = r.x - b.x, dz = r.z - b.z;
        if (r === b.owner || dx * dx + dz * dz > 1.69) continue;
        hit = true;
        if (r.shield > 0) { if (r.team === 0) floatAt(r.x, 4, r.z, 'BLOCKED', '#9ff3ff'); }
        else {
          const had = !!r.carrying;
          stunRacer(r, b.owner, { loose: true, angle: Math.atan2(b.vx, b.vz) });
          impactJuice(r.x, 2.0, r.z, b.owner.team === 0 ? 0.55 : 0.36);
          if (b.owner.team === 0 && !had) { floatAt(r.x, 4, r.z, 'SPLAT!', '#ffffff'); haptic('thud'); }
        }
        break;
      }
      if (hit) { burst(b.x, 1.5, b.z, 0xffffff, 8); b.active = false; b.m.visible = false; b.owner = null; }
    }
  }

  // counter-steal: a dash into a rival knocks them over (and their egg loose)
  function tackleCheck(r) {
    if (r.dash <= 0) return;
    for (const o of S.racers) {
      if (!canTackle(r, o)) continue;
      const had = !!o.carrying;
      stunRacer(o, r, { loose: true, angle: angleTo(r, o) });
      audio.play('sfx_bonk', { volume: 0.9 });
      if (!had) { floatAt(o.x, 4, o.z, 'BONK!', '#ffffff'); haptic('thud'); }
      burst(o.x, 1.5, o.z, 0xffffff, 10);
    }
  }

  // ---------- loose eggs (counter-steal) ----------
  function updateLoose(dt) {
    for (const e of S.eggs) {
      if (!e.loose) continue;
      e.noGrabT -= dt;
      e.looseT -= dt;
      if (e.looseT <= 0) {
        e.loose = false; e.nest = e.from; e.mesh.visible = true;
        placeEggs(S.eggs, e.nest, false);
      }
    }
  }

  // ---------- Blizzard Aurora Event ----------
  function updateAurora(dt) {
    S.elapsed += dt;
    const st = auroraState(S.elapsed);
    if (st.warning && S.time > st.nextIn) {
      if (S.warnIdx <= st.index) {
        S.warnIdx = st.index + 1;
        haptic('warning');
      }
      ui.auroraWarn(true, Math.ceil(st.nextIn));
    } else ui.auroraWarn(false);
    if (st.index > S.auroraIdx) {
      S.auroraIdx = st.index;
      ui.auroraWarn(false);
      ui.auroraBanner();
      audio.play('sfx_blizzard', { volume: 1 });
      haptic([{ intensity: 1, sharpness: 0.3, duration: 250 }, { delay: 80, intensity: 0.8, sharpness: 0.8 }, { delay: 80, intensity: 1, sharpness: 0.9 }]);
      const e = S.mythicPool[st.index - 1];
      if (e) { e.dormant = false; e.nest = -1; e.from = -1; e.carrier = null; e.loose = false; e.mesh.visible = true; e.mesh.scale.setScalar(e.baseScale); placeEggs(S.eggs, -1, true); }
      burst(0, 4.5, 0, 0xff66ff, 30); burst(0, 4.5, 0, 0x7dffcf, 30);
    }
    const was = S.frenzy;
    S.frenzy = st.frenzy;
    world.setBlizzard(S.frenzy ? 1 : 0);
    ui.auroraFrenzy(S.frenzy, st.frenzyLeft / AURORA.frenzy);
    if (was && !S.frenzy) haptic('tick');
    if (S.frenzy) {
      // frenzy speed lines: extra sparkle trails behind every racer
      for (const r of S.racers) if (r.moving && Math.random() < 0.5) spark(r.x, 0.4 + Math.random(), r.z, 0x9ff3ff, 0.2);
    }
  }

  // ---------- main step ----------
  function step(dt) {
    juiceT += dt;
    shakeT = Math.max(0, shakeT - dt);
    if (shakeT <= 0) shakePower = 0;
    if (hitStop > 0) { hitStop = Math.max(0, hitStop - dt); return; }
    t += dt;
    updateIceShards(dt); updateCoins(dt); updatePet(dt);
    if (phase === 'play') {
      if (S.comboT > 0 && (S.comboT -= dt) <= 0) S.combo = 0;
      S.time -= dt;
      for (const r of S.racers) {
        r.stun = Math.max(0, r.stun - dt); r.shield = Math.max(0, r.shield - dt);
        const dashWas = r.dash;
        r.dash = Math.max(0, r.dash - dt);
        if (dashWas > 0 && r.dash <= 0) popSquash(r.char, -4.5); r.dashCd = Math.max(0, r.dashCd - dt); r.throwCd = Math.max(0, r.throwCd - dt);
        const ox = r.x, oz = r.z;
        let moveDt = dt;
        if (!r.isBot && r.stun <= 0) tackleCheck(r);
        if (r.isBot) {
          const px = S.racers[0].x - r.x, pz = S.racers[0].z - r.z;
          if (px * px + pz * pz > 1296 && r.stun <= 0) {
            r.aiAccum += dt;
            if (r.aiAccum < 0.1) { r.moving = false; r.turnRate = 0; moveDt = 0; }
            else { moveDt = r.aiAccum; r.aiAccum = 0; updateBot(r, moveDt); }
          } else { r.aiAccum = 0; updateBot(r, dt); }
        } else updatePlayer(r, dt);
        if (moveDt > 0) { r.vx = (r.x - ox) / moveDt; r.vz = (r.z - oz) / moveDt; }
        else { r.vx = 0; r.vz = 0; }
        // pickups & deliveries
        if (r.stun <= 0) {
          if (r.team === 0) tackleCheck(r);
          const le = r.carrying ? null : nearestLoose(r, STEALTH.looseGrabRadius);
          if (le) pickUp(r, le);
          else if (!r.carrying) {
            for (let n = -1; n < 4; n++) {
              if (n === r.team) continue;
              const c = nestCenter(n);
              const reach = n === -1 ? 6.2 : ARENA.nestRadius + 0.6;
              { const dx = c.x - r.x, dz = c.z - r.z; if (dx * dx + dz * dz < reach * reach) { const e = bestEggIn(n); if (e) { pickUp(r, e); break; } } }
            }
          } else {
            const c = teamBases[r.team];
            { const dx = c.x - r.x, dz = c.z - r.z, reach = ARENA.nestRadius + 0.8; if (dx * dx + dz * dz < reach * reach) deliver(r); }
          }
        }
      }
      const player = S.racers[0];
      for (const g of S.guards) {
        const gx = player.x - g.x, gz = player.z - g.z;
        if (gx * gx + gz * gz > 1600 && g.state === 'patrol' && g.frozen <= 0) {
          g.aiAccum += dt;
          if (g.aiAccum < 0.1) continue;
          const gdt = g.aiAccum; g.aiAccum = 0; updateGuard(g, gdt);
        } else { g.aiAccum = 0; updateGuard(g, dt); }
      }
      updateSnowballs(dt);
      updateLoose(dt);
      updateAurora(dt);
      // passive incubator income
      S.incomeT -= dt;
      if (S.incomeT <= 0) {
        S.incomeT = 5;
        const n = S.eggs.filter((e) => e.nest === 0).length;
        const inc = passiveIncome(n, S.incubator);
        if (inc > 0) { S.coins += inc; floatAt(homeBase.x, 3, homeBase.z, `+${inc}`, '#ffd23a'); renderHud(); }
      }
      // golden egg respawn
      if (!S.eggs.some((e) => e.type === 'golden' && e.from === -1 && (e.nest === -1 || e.carrier || e.loose))) {
        S.goldenT += dt;
        if (S.goldenT > 20) {
          S.goldenT = 0;
          const e = S.goldenEgg; e.nest = -1; e.from = -1; e.carrier = null; e.loose = false; e.mesh.visible = true;
          e.mesh.scale.setScalar(e.baseScale); if (e.mesh.userData.contactShadow) e.mesh.userData.contactShadow.visible = true;
          placeEggs(S.eggs, -1, true); burst(0, 4, 0, 0xffd23a, 24); ui.toast('🌟 GOLDEN EGG!', '#ffd23a');
        }
      } else S.goldenT = 0;
      // HUD timers
      const p = S.racers[0];
      ui.setCooldown('dashBtn', p.dashCd / PLAYER.dashCooldown);
      ui.setCooldown('throwBtn', p.throwCd / PLAYER.throwCooldown);
      ui.setCooldown('shieldBtn', p.shield / PLAYER.shieldTime);
      const sec = Math.ceil(S.time);
      if (sec !== S.lastTimerSec) {
        S.lastTimerSec = sec;
        ui.$('timer').textContent = formatTime(S.time);
        ui.$('timerPill').classList.toggle('hot', S.time <= 10);
        if (S.time <= 10 && S.time > 0) haptic('tick');
      }
      const objective = ui.$('carryTag');
      const objectiveText = p.carrying ? '🥚 BRING IT HOME' : '🥚 STEAL AN EGG';
      if (objective.textContent !== objectiveText) objective.textContent = objectiveText;
      if (objective.style.display !== 'block') objective.style.display = 'block';
      S.boardT -= dt;
      if (S.boardT <= 0) { S.boardT = 0.3; renderBoard(); }
      if (S.time <= 0) endRound();
    }
    if (phase === 'intro') { introT += dt; if (introT >= INTRO_TIME) finishIntro(); }
    if (S) syncVisuals(dt);
  }

  function syncVisuals(dt) {
    for (const r of S.racers) {
      const c = r.char;
      c.root.position.set(r.x, 0, r.z);
      c.root.rotation.y = r.angle;
      const pdx = r.x - S.racers[0].x, pdz = r.z - S.racers[0].z;
      if (r.team !== 0 && pdx * pdx + pdz * pdz > 2500) continue;
      animateCharacter(c, t + r.team, r.moving, r.dash > 0 ? 1.6 : 1);
      c.squash = springStep(c.squash, 0, dt, 145, 18);
      const sy = Math.max(0.72, Math.min(1.27, 1 + c.squash.x));
      c.body.scale.set(1 - (sy - 1) * 0.32, sy, 1 - (sy - 1) * 0.32);
      const rs = r.rackSpring;
      const turn = Math.max(-1, Math.min(1, r.turnRate / 8));
      rs.pitch = springStep(rs.pitch, r.moving ? -0.08 - (r.dash > 0 ? 0.2 : 0) : 0, dt, 85, 16);
      rs.yaw = springStep(rs.yaw, -turn * 0.22, dt, 105, 17);
      rs.roll = springStep(rs.roll, -turn * 0.28, dt, 90, 15);
      const hop = r.dash > 0 ? Math.sin((1 - r.dash / PLAYER.dashTime) * Math.PI) * 0.32 : (r.moving ? Math.max(0, Math.sin(t * 13) * 0.12) : 0);
      rs.hop = springStep(rs.hop, hop, dt, 100, 16);
      c.eggRack.rotation.x = rs.pitch.x;
      c.eggRack.rotation.y = rs.yaw.x;
      c.eggRack.rotation.z = rs.roll.x;
      c.eggRack.position.y = 1.52 + rs.hop.x;
      c.shield.visible = r.shield > 0;
      if (c.shield.visible) c.shield.rotation.y = t;
      c.stars.visible = r.stun > 0;
      c.body.rotation.z = r.stun > 0 ? Math.sin(t * 18) * 0.15 : 0;
      if (r.carrying) {
        r.carrying.mesh.rotation.y += dt * 2;
        r.sparkT = (r.sparkT || 0) - dt;
        if (r.sparkT <= 0) { r.sparkT = 0.05; spark(r.x + (Math.random() - 0.5) * 1.2, 0.3 + Math.random() * 2.5, r.z + (Math.random() - 0.5) * 1.2, EGG_TYPES[r.carrying.type].color, 0.6); }
      }
    }
    for (const e of S.eggs) {
      if (e.type === 'mythic' && !e.dormant) {
        const body = e.mesh.children[0];
        body.material.color.setHSL((t * 0.35) % 1, 1, 0.62);
        body.material.emissive.setHSL((t * 0.35 + 0.1) % 1, 1, 0.45);
        e.mesh.userData.halo.material.color.setHSL((t * 0.35 + 0.5) % 1, 1, 0.6);
      }
      if (e.carrier || !e.home) continue;
      const m = e.mesh;
      m.position.x += (e.home.x - m.position.x) * Math.min(1, dt * 8);
      m.position.z += (e.home.z - m.position.z) * Math.min(1, dt * 8);
      if (e.loose) {
        // pop arc out of the victim's hands, then a hopping bounce on the snow
        e.popT = Math.min(1, (e.popT || 0) + dt * 2.2);
        const arc = e.popT < 1 ? Math.sin(e.popT * Math.PI) * 3.2 : Math.abs(Math.sin(t * 6)) * 0.35;
        m.position.y = e.home.y + arc;
        m.visible = e.looseT > 3 || Math.sin(t * 20) > -0.3;
        m.rotation.y += dt * 4;
        continue;
      }
      m.position.y = e.home.y + Math.sin(t * 2.5 + e.home.x) * 0.12;
      m.rotation.y += dt * 0.8;
      if (m.userData.ring) { m.userData.ring.rotation.x = t * 1.7; m.userData.ring2.rotation.y = t * 2.1; m.userData.ring2.rotation.x = 1.2; }
      if (m.userData.rings) m.userData.rings.forEach((rg, i) => { rg.rotation.x = t * (1 + i * 0.4) + i; rg.rotation.y = t * (0.7 + i * 0.3); });
    }
    for (const g of S.guards) { g.g.root.position.set(g.x, 0, g.z); g.g.root.rotation.y = g.angle; }
    for (const s of sparks) {
      if (s.life <= 0) continue;
      s.life -= dt * 1.1;
      const px = S.racers[0].x - s.m.position.x, pz = S.racers[0].z - s.m.position.z;
      if (px * px + pz * pz > 3600) { if (s.life <= 0) s.m.visible = false; continue; }
      s.m.position.y += s.vy * dt;
      s.m.rotation.y += dt * 4;
      s.m.scale.setScalar(Math.max(0.01, s.life));
      if (s.life <= 0) s.m.visible = false;
    }
    updateGuide(dt);
    updateFtue(dt);
  }

  // ---------- flow ----------
  function startRound() {
    newRound();
    phase = 'intro'; introT = 0; guideTarget = null; guideT = 0;
    ui.resetAurora(); world.setBlizzard(0);
    ui.show('title', false); ui.show('results', false);
    ui.$('hud').classList.add('on');
    ui.$('carryTag').textContent = '🥚 STEAL AN EGG';
    ui.$('carryTag').style.display = 'block';
    audio.startMusic();
  }
  function finishIntro() {
    if (phase !== 'intro') return;
    phase = 'play';
    ui.toast('STEAL AN EGG!', '#ffd23a');
    haptic('tap');
  }

  // ---------- guidance ----------
  function nestGuarded(n) {
    const c = nestCenter(n);
    for (const g of S.guards) {
      if (g.frozen > 0) continue;
      if (n === -1 ? g.owner !== -1 : g.owner !== n) continue;
      if (g.state === 'chase' || inVisionCone(g, c)) return true;
    }
    return false;
  }
  function guidePoint(n, from) {
    if (n !== -1) return nestCenter(n);
    const a = Math.atan2(from.x, from.z);
    return { x: Math.sin(a) * 6, z: Math.cos(a) * 6 };
  }
  function pickGuideTarget(p) {
    if (p.carrying) return { n: 0, pt: homeBase }
    const le = nearestLoose(p, 22);
    if (le) return { n: 'loose', pt: { x: le.home.x, z: le.home.z }, egg: le };
    if (S.eggs.some((e) => e.type === 'mythic' && e.nest === -1)) return { n: -1, pt: guidePoint(-1, p) };
    let best = null, bestD = Infinity, any = null, anyD = Infinity;
    for (let n = -1; n < 4; n++) {
      if (n === 0 || !bestEggIn(n)) continue;
      const pt = guidePoint(n, p);
      const d = guidePath(p, pt, { count: 0 }).total;
      if (d < anyD) { anyD = d; any = { n, pt }; }
      if (!nestGuarded(n) && d < bestD) { bestD = d; best = { n, pt }; }
    }
    return best || any;
  }
  function updateGuide(dt) {
    const p = S.racers[0];
    const active = phase === 'play' || phase === 'intro';
    guideT -= dt;
    const wantHome = !!p.carrying;
    if (guideT <= 0 || !guideTarget || (guideTarget.n === 0) !== wantHome || (guideTarget.egg && !guideTarget.egg.loose)) {
      guideT = 0.7;
      guideTarget = phase === 'play' && p.stun <= 0 ? pickGuideTarget(p) : null;
    }
    if (guideTarget && guideTarget.n === -1) guideTarget.pt = guidePoint(-1, p);
    // tutorial shop step: the ground trail leads from the hero to the shop pad
    if (ftueGoal === 'shop' && !wantHome && phase === 'play' && p.stun <= 0) guideTarget = { n: 'shop', pt: shopPad };
    guide.update({
      from: p, target: guideTarget && guideTarget.pt, carrying: wantHome, dt, t,
      homeFocus: wantHome, shopFocus: !wantHome && S.coins >= 20, visible: active,
    });
  }

  async function endRound() {
    phase = 'over';
    ui.resetAurora(); world.setBlizzard(0);
    resetJoy();
    const order = rankings(S.racers);
    const place = order.findIndex((r) => r.team === 0) + 1;
    ui.$('place').textContent = ['1st 🏆', '2nd 🥈', '3rd 🥉', '4th'][place - 1];
    ui.$('resRows').innerHTML = order.map((r) => `<div class="row ${r.team === 0 ? 'me' : ''}"><div class="dot" style="background:${css(TEAM_COLORS[r.team])}"></div><div class="nm">${r.name}</div><div>${r.points}</div></div>`).join('');
    ui.show('results', true);
    ui.$('hud').classList.remove('on');
    audio.play('sfx_score', { volume: 1, rate: place === 1 ? 1.1 : 0.85 });
    haptic(place === 1 ? 'success' : 'thud');
    const score = S.racers[0].points;
    lastResult = { place, score };
    try { await lib.addPlayerScoreToLeaderboard(score, 10); } catch (e) { lib.log('leaderboard: ' + e); }
    if (score > best) {
      best = score;
      saved = { ...saved, best };
      try { await lib.saveUserGameState(saved); } catch (e) {}
    }
    showBest();
  }

  let best = 0;
  let saved = {}; // full saved state; every save keeps fields it does not change
  let ftueDone = false, ftueGoal = null;
  function showBest() { ui.$('best').textContent = best > 0 ? `🏆 ${best}` : ''; }
  (async () => {
    try {
      const s = await lib.getUserGameState();
      if (s && s.state && typeof s.state === 'object') {
        saved = { ...s.state };
        if (saved.best) { best = saved.best; showBest(); }
        // returning players (a saved score) already know the loop
        if (saved.ftueDone || saved.best > 0) ftueDone = true;
      }
    } catch (e) {}
  })();

  // ---------- first-time tutorial ----------
  const ftueSteps = {};
  const ftue = createFtue(ui.root, (skipped) => finishFtue(skipped));
  function ftueMark(id) {
    if (ftueDone || ftueSteps[id]) return;
    ftueSteps[id] = true;
    if (!nextFtueStep(ftueSteps)) finishFtue(false);
  }
  function finishFtue(skipped) {
    if (ftueDone) return;
    ftueDone = true; ftue.hide();
    if (!skipped) { ui.toast('YOU GOT IT!', '#7dffcf'); audio.coinChime?.(3, 3); haptic('success'); }
    saved = { ...saved, ftueDone: true };
    Promise.resolve().then(() => lib.saveUserGameState(saved)).catch(() => {});
  }
  // Free play band between the top HUD (pills, scoreboard, carry tag) and the bottom action buttons,
  // measured from the live layout so world spotlights and hints never sit under the HUD.
  const FTUE_GAP = 16, FTUE_R = 100;
  const ftueBand = { t: 322, b: 844 }, ftueRect = { l: 0, r: 0, t: 0, b: 0 };
  const ftueButtons = []; // bottom buttons in stage coordinates, so markers can drop between them
  let ftueBandT = 0;
  function measureFtueBand() {
    const rc = container.getBoundingClientRect();
    if (!rc.height) return;
    const toY = (v) => ((v - rc.top) / rc.height) * 1280;
    const toX = (v) => ((v - rc.left) / rc.width) * 720;
    let top = 0, bottom = 1280;
    ftueButtons.length = 0;
    for (const id of ['topbar', 'board', 'carryTag']) {
      const b = ui.$(id).getBoundingClientRect();
      if (b.height > 0) top = Math.max(top, toY(b.bottom));
    }
    for (const id of ['shieldBtn', 'throwBtn', 'dashBtn']) {
      const b = ui.$(id).getBoundingClientRect();
      if (b.height > 0) bottom = Math.min(bottom, toY(b.top) - 12); // badges stick out 10 px above the buttons
      if (b.height > 0) ftueButtons.push({ l: toX(b.left), r: toX(b.right) + 10, t: toY(b.top) - 12 });
    }
    const sk = ui.root.querySelector('#ftueSkip').getBoundingClientRect();
    if (sk.height > 0) ftueButtons.push({ l: toX(sk.left), r: toX(sk.right), t: toY(sk.top) });
    ftueBand.t = Math.round(top + FTUE_GAP); ftueBand.b = Math.round(bottom - FTUE_GAP);
  }
  /** Lowest y a world marker of radius r may reach at stage x without touching a bottom button. */
  function ftueBottomAt(x, r) {
    let b = 1280 - FTUE_GAP;
    for (const k of ftueButtons) if (x + r + FTUE_GAP > k.l && x - r - FTUE_GAP < k.r) b = Math.min(b, k.t - FTUE_GAP);
    return b - r;
  }
  function updateFtue(dt) {
    if (ftueDone || phase !== 'play' || !S) { ftueGoal = null; ftue.hide(); return; }
    const p = S.racers[0];
    if (S.snowballs <= 0 && !ftueSteps.throw) ftueSteps.throw = true; // nothing to throw: skip that step
    let step = nextFtueStep(ftueSteps);
    if (!step) { finishFtue(false); return; }
    if (step.id === 'bank' && !p.carrying) step = FTUE_STEPS[0]; // dropped the egg: grab one again
    if (step.id === 'grab' && p.carrying) step = FTUE_STEPS[1];
    if ((ftueBandT -= dt) <= 0) { ftueBandT = 0.5; measureFtueBand(); }
    ftueGoal = step.target;
    let center = null, radius = FTUE_R, from = screenPos(p.x, 1.4, p.z), area = ftueBand;
    if (step.target === 'throwBtn') {
      const rc = container.getBoundingClientRect(), b = ui.$('throwBtn').getBoundingClientRect();
      center = { x: ((b.left + b.width / 2 - rc.left) / rc.width) * 720, y: ((b.top + b.height / 2 - rc.top) / rc.height) * 1280 };
      radius = ((b.width / rc.width) * 720) / 2 + 6; // hug the button so the ring stays off its neighbours
      // the hint stays in the free band, just above the button cluster (default `area`)
    } else {
      const w = step.target === 'home' ? homeBase : step.target === 'shop' ? shopPad
        : guideTarget && guideTarget.n !== 0 ? guideTarget.pt : null;
      if (!w) { ftue.hide(); return; }
      const hero = screenPos(p.x, 1, p.z), goal = screenPos(w.x, 1, w.z);
      ftueRect.l = 24 + FTUE_R; ftueRect.r = 696 - FTUE_R;
      ftueRect.t = ftueBand.t + FTUE_R; ftueRect.b = Math.max(ftueRect.t, ftueBand.b - FTUE_R);
      center = clampToward(hero, goal, ftueRect);
      if (center.edge) {
        // off-screen goal: a small labelled marker may sit lower, in the gaps between the bottom buttons
        radius = 56;
        ftueRect.l = 24 + radius; ftueRect.r = 696 - radius; ftueRect.t = ftueBand.t + radius;
        ftueRect.b = 1280 - FTUE_GAP - radius;
        for (let i = 0; i < 4; i++) {
          center = clampToward(hero, goal, ftueRect);
          const lim = Math.max(ftueRect.t, ftueBottomAt(center.x, radius + 32));
          if (center.y <= lim + 0.5) break;
          ftueRect.b = lim;
        }
        center.y = Math.min(center.y, Math.max(ftueRect.t, ftueBottomAt(center.x, radius + 32)));
      }
    }
    ftue.update({ step, center, radius, from, area, dt });
  }

  // ---------- input ----------
  const joy = ui.$('joy'), knob = joy.querySelector('.k');
  let joyId = null, joyX = 0, joyY = 0;
  function toLocal(ev) {
    const rc = container.getBoundingClientRect();
    return { x: ((ev.clientX - rc.left) / rc.width) * 720, y: ((ev.clientY - rc.top) / rc.height) * 1280 };
  }
  function resetJoy() { joyId = null; input.x = 0; input.z = 0; joy.style.display = 'none'; }
  container.addEventListener('pointerdown', (ev) => {
    if (phase === 'intro' && !(ev.target.closest && ev.target.closest('button'))) { finishIntro(); }
    // a new finger takes over the stick, so a lost lift can never leave it dead
    if (phase !== 'play') return;
    if (ev.target.closest && ev.target.closest('button')) return;
    const p = toLocal(ev);
    if (p.y < 200) return;
    joyId = ev.pointerId; joyX = p.x; joyY = p.y;
    joy.style.display = 'block'; joy.style.left = p.x + 'px'; joy.style.top = p.y + 'px';
    knob.style.transform = 'translate(0,0)';
    audio.unlock();
  });
  container.addEventListener('pointermove', (ev) => {
    if (ev.pointerId !== joyId) return;
    const p = toLocal(ev);
    let dx = p.x - joyX, dy = p.y - joyY;
    const d = Math.hypot(dx, dy), max = 90;
    if (d > max) { dx *= max / d; dy *= max / d; }
    knob.style.transform = `translate(${dx}px,${dy}px)`;
    const m = Math.min(1, d / max);
    input.x = d > 6 ? (dx / Math.max(d, 1e-3)) * m * (d > max ? 1 : 1) : 0;
    input.z = d > 6 ? (dy / Math.max(d, 1e-3)) * m : 0;
    if (d > max * 0.5) { const mm = Math.hypot(input.x, input.z); if (mm > 0) { input.x /= mm; input.z /= mm; } }
  });
  const endJoy = (ev) => { if (ev.pointerId === joyId) resetJoy(); };
  container.addEventListener('pointerup', endJoy);
  container.addEventListener('pointercancel', endJoy);
  window.addEventListener('blur', resetJoy);

  const press = (id, fn) => ui.$(id).addEventListener('pointerdown', (ev) => { ev.stopPropagation(); ev.preventDefault(); fn(); });
  press('dashBtn', doDash); press('throwBtn', doThrow); press('shieldBtn', doShield);
  // a tap made while another finger is down gets no click from the browser: replay it for buttons
  let tapBtn = null, tapX = 0, tapY = 0;
  container.addEventListener('pointerdown', (e) => { tapBtn = !e.isPrimary && e.pointerType === 'touch' && e.target.closest ? e.target.closest('button') : null; tapX = e.clientX; tapY = e.clientY; }, true);
  container.addEventListener('pointerup', (e) => {
    const b = tapBtn; tapBtn = null;
    if (!b || e.isPrimary || Math.hypot(e.clientX - tapX, e.clientY - tapY) > 24) return;
    const t = document.elementFromPoint(e.clientX, e.clientY); if (t && b.contains(t)) b.click();
  }, true);

  window.addEventListener('keydown', (ev) => {
    if (!container.isConnected) return;
    if (phase === 'intro') finishIntro();
    const k = ev.key.toLowerCase();
    input.keys.add(k);
    if (k === ' ' || k === 'shift') doDash();
    if (k === 'j' || k === 'f' || k === 'e') doThrow();
    if (k === 'q' || k === 'k') doShield();
    if (k === 'escape') closeShop();
    if (k.startsWith('arrow') || k === ' ') ev.preventDefault();
    audio.unlock();
  });
  window.addEventListener('keyup', (ev) => input.keys.delete(ev.key.toLowerCase()));

  ui.$('playBtn').addEventListener('click', () => { audio.unlock(); haptic('tap'); startRound(); });
  ui.$('againBtn').addEventListener('click', () => { haptic('tap'); startRound(); });
  let lastResult = null;
  ui.$('shareBtn').addEventListener('click', () => {
    haptic('tap');
    const r = lastResult || { place: 1, score: 0 };
    const placeTxt = ['1st', '2nd', '3rd', '4th'][r.place - 1] || '';
    try {
      Promise.resolve(lib.share?.({
        title: 'Frosty Heist',
        text: r.score > 0
          ? `I stole ${r.score} points of eggs and finished ${placeTxt} in Frosty Heist! Can you sneak past the snowmen and beat me?`
          : 'Sneak into snow forts, dodge the snowmen and steal glowing eggs in Frosty Heist!',
      })).catch(() => {});
    } catch (e) {}
  });
  ui.$('helpBtn').addEventListener('click', () => ui.show('help', true));
  ui.$('helpClose').addEventListener('click', () => ui.show('help', false));

  // title preview: populate the island
  newRound();
  ui.show('title', true);

  return {
    step,
    get phase() { return phase; },
    focus() {
      if (phase === 'title' || !S) return null;
      return S.racers[0];
    },
    /** 0..INTRO_TIME while the opening camera pan runs, else null. */
    get intro() { return phase === 'intro' ? introT : null; },
    get cameraShake() {
      if (config.reduceCameraShake || shakeT <= 0) { shakeOffset.x = 0; shakeOffset.y = 0; shakeOffset.z = 0; return shakeOffset; }
      const a = shakePower * Math.min(1, shakeT / 0.22);
      shakeOffset.x = Math.sin(juiceT * 119) * a * 0.22;
      shakeOffset.y = Math.cos(juiceT * 91) * a * 0.13;
      shakeOffset.z = Math.sin(juiceT * 71) * a * 0.08;
      return shakeOffset;
    },
    debug: () => S,
  };
}
