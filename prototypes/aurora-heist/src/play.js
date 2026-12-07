// Aurora Heist — play mode: steal eggs, stack them, bank them, upgrade, hatch pets, rebirth.
import {
  TIERS, upgradeCost, capacityFor, moveSpeed, iceBoost, PETS, canIncubate, hatchTime,
  addPet, coinMultiplier, bankValue, rebirthCost, rollTier, streakNote, padFlowRate,
} from './logic/economy.js';
import { rankEntries, gapToNext, fmt } from './logic/standings.js';
import { resolveCollisions, dirTo, dist, angleDiff, springStepStable } from './logic/steer.js';
import { buildWorld, setBaseLevel, PAD_LOCAL, TURRET_LOCAL, ISLAND_R } from './world.js';
import { makeEgg, makeBeam, makeNest, makeKid, makePenguin, makeSnowman, makePet, makeIceCube, makeCoin, makeContactShadow, updateTwoLimbBatch, prim, toyMat } from './models.js';
import { createHud } from './hud.js';
import { inVisionCone, coneRange, stepGuardState, eventPhase, spillVelocity, FRENZY_PLAYER, FRENZY_RIVAL, FRENZY_GUARD, CONE_HALF } from './logic/stealth.js';
import { pickGuideTarget, introPose, INTRO_DUR, smoothstep } from './logic/guide.js';
import { createInput } from './input.js';
import { resolvePreferences } from './logic/preferences.js';
import { isFreshPlayer, withStarterNestsNearHome } from './logic/first-play.js';
import { languageCode, copyFor } from './logic/locales.js';
import { sfx, initAudio, setMusic } from './audio.js';

const TIER_CSS = ['#f4f8ff', '#6fd8ff', '#ff3b5c', '#9b4dff', '#ffc21a', '#ff66ff'];
const PET_ICON = { penguin: '🐧', fox: '🦊', yeti: '🐻‍❄️', aurora: '🌈' };
const RESPAWN = [5, 8, 12, 18, 26, 55];

export function startPlay(THREE, root, engine, cfg, saved, lib) {
  const S = cfg.settings;
  const locale = languageCode(cfg.language, cfg.locale, lib.language, lib.locale, navigator.language, document.documentElement.lang, S.language);
  const msg = (key, ...args) => copyFor(locale, key, ...args);
  const playerPrefs = resolvePreferences(S, saved?.prefs);
  const firstPlay = isFreshPlayer(saved);
  const baseCfg = firstPlay ? withStarterNestsNearHome(cfg) : cfg;
  const worldCfg = playerPrefs.snowfall === (S.snowfall !== false) ? baseCfg : { ...baseCfg, settings: { ...S, snowfall: playerPrefs.snowfall } };
  const { renderer, camera, project } = engine;
  const W = buildWorld(THREE, worldCfg, engine.quality);
  const scene = W.scene;
  const hud = createHud(root);
  const input = createInput(root);
  const tmpV = new THREE.Vector3();
  const cullFrustum = new THREE.Frustum(), cullPV = new THREE.Matrix4(), cullSphere = new THREE.Sphere(new THREE.Vector3(), 1);
  function updateTreeCulling() {
    camera.updateMatrixWorld(); cullPV.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); cullFrustum.setFromProjectionMatrix(cullPV);
    for (const g of W.treeGroups) { cullSphere.center.set(g.x, 2.5, g.z); cullSphere.radius = g.radius; const vis = cullFrustum.intersectsSphere(cullSphere); for (const m of g.meshes) m.visible = vis; }
  }
  let time = 0, running = false, destroyed = false, shake = 0, hitStopUntil = 0;
  const AI_STEP = 1 / 30; let aiAccumulator = 0, aiAlpha = 0, hudAccumulator = 0;

  // ---------- Persistent progress ----------
  const P = Object.assign({ coins: 0, total: 0, speed: 0, capacity: 0, turret: 0, rebirths: 0, pets: [], home: [], rivals: [], tutorial: true }, saved || {});
  P.prefs = playerPrefs;
  const firstRunGuidance = firstPlay && P.tutorial;
  function requestShake(amount) { if (!P.prefs.reduceMotion) shake = Math.max(shake, amount); }
  function visualFlash(color, opacity) { if (!P.prefs.reduceMotion) hud.flash(color, opacity); }
  const mult = () => coinMultiplier(P.rebirths, P.pets);
  let saveT = 0, lbT = 0, dirty = false;
  function save(force) { dirty = true; if (force) saveT = 99; }
  function flushSave() {
    dirty = false; saveT = 0;
    const st = { coins: Math.floor(P.coins), total: Math.floor(P.total), speed: P.speed, capacity: P.capacity, turret: P.turret, rebirths: P.rebirths,
      pets: P.pets.slice(0, 4), home: player.base.slots.filter((s) => s.egg).map((s) => s.egg.tier).slice(0, 8),
      rivals: rivals.map((r) => Math.floor(r.total)), tutorial: P.tutorial, prefs: { ...P.prefs } };
    try { lib.saveUserGameState(st)?.catch?.(() => {}); } catch (e) { /* ignore */ }
  }
  function submitScore() {
    try { lib.addPlayerScoreToLeaderboard(Math.floor(P.total), 10)?.catch?.(() => {}); } catch (e) { /* ignore */ }
  }

  // ---------- Pre-warmed instanced FX pools (constant draw calls; no per-burst meshes) ----------
  const partGeo = new THREE.BoxGeometry(0.22, 0.22, 0.22);
  const iceGeo = new THREE.OctahedronGeometry(0.25, 0);
  const PART_CAP = 260, ICE_CAP = 150;
  const partMaterial = new THREE.MeshBasicMaterial({ color: 0xffffff, vertexColors: true, transparent: true, depthWrite: false });
  const iceMaterial = new THREE.MeshBasicMaterial({ color: 0xffffff, vertexColors: true, transparent: true, opacity: 0.95, depthWrite: false });
  const partMesh = new THREE.InstancedMesh(partGeo, partMaterial, PART_CAP);
  const iceMesh = new THREE.InstancedMesh(iceGeo, iceMaterial, ICE_CAP);
  partMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); iceMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  partMesh.frustumCulled = false; iceMesh.frustumCulled = false;
  scene.add(partMesh, iceMesh);
  const fxDummy = new THREE.Object3D(), fxZero = new THREE.Vector3(0, 0, 0), fxWhite = new THREE.Color(0xffffff);
  const fxColorCache = new Map();
  function fxColor(hex) { let c = fxColorCache.get(hex); if (!c) { c = new THREE.Color(hex); fxColorCache.set(hex, c); } return c; }
  [0xffffff, 0xffe36b, 0xbff6ff, 0xd8fbff, 0xffd84a, 0xff66ff, 0x9feaff, 0xffa23a, 0x7ff3ff, 0x8fdcff, 0xff2a4a, ...TIERS.map((t) => t.color), 0x22c96a].forEach(fxColor);
  const parts = Array.from({ length: PART_CAP }, (_, i) => ({ i, on: false, t: 0, life: 0, grav: 0, v: new THREE.Vector3(), pos: new THREE.Vector3(), size: 0, rx: 0, ry: 0, rz: 0 }));
  const iceParts = Array.from({ length: ICE_CAP }, (_, i) => ({ i, on: false, t: 0, life: 0, grav: 13, v: new THREE.Vector3(), pos: new THREE.Vector3(), size: 0, rx: 0, ry: 0, rz: 0, spin: 0 }));
  const ICE_COLORS = [0xdffaff, 0x9feaff, 0xffffff, 0x7fdfff];
  let partCursor = 0, iceCursor = 0;
  function initFxInstances(mesh, count) {
    fxDummy.position.set(0, -1000, 0); fxDummy.scale.set(0, 0, 0); fxDummy.updateMatrix();
    for (let i = 0; i < count; i++) { mesh.setMatrixAt(i, fxDummy.matrix); mesh.setColorAt(i, fxWhite); }
    mesh.instanceMatrix.needsUpdate = true; if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }
  initFxInstances(partMesh, PART_CAP); initFxInstances(iceMesh, ICE_CAP);

  function takeParticle(pool, cursorName) {
    let cursor = cursorName === 'ice' ? iceCursor : partCursor;
    for (let n = 0; n < pool.length; n++) {
      const i = (cursor + n) % pool.length, p = pool[i];
      if (!p.on) {
        if (cursorName === 'ice') iceCursor = (i + 1) % pool.length; else partCursor = (i + 1) % pool.length;
        return p;
      }
    }
    return null; // full pool: skip a particle rather than allocate during play
  }
  function setFxMatrix(mesh, p, scale) {
    fxDummy.position.copy(p.pos); fxDummy.rotation.set(p.rx, p.ry, p.rz); fxDummy.scale.setScalar(scale); fxDummy.updateMatrix();
    mesh.setMatrixAt(p.i, fxDummy.matrix);
  }
  function burstIce(x, y, z, n = 30) {
    for (let i = 0; i < n; i++) {
      const p = takeParticle(iceParts, 'ice'); if (!p) break;
      const a = Math.random() * Math.PI * 2, s = 5 + Math.random() * 7;
      p.on = true; p.t = 0; p.life = 0.45 + Math.random() * 0.55; p.grav = 13;
      p.v.set(Math.cos(a) * s, 5 + Math.random() * 9, Math.sin(a) * s); p.pos.set(x, y, z);
      p.size = 0.5 + Math.random() * 1.3; p.rx = Math.random() * 6; p.ry = Math.random() * 6; p.rz = Math.random() * 6; p.spin = 5 + Math.random() * 12;
      iceMesh.setColorAt(p.i, fxColor(ICE_COLORS[(Math.random() * ICE_COLORS.length) | 0])); setFxMatrix(iceMesh, p, p.size);
    }
    iceMesh.instanceMatrix.needsUpdate = true; if (iceMesh.instanceColor) iceMesh.instanceColor.needsUpdate = true;
  }
  function burst(x, y, z, n, color, spd = 6, life = 0.8, size = 1, grav = 14) {
    const matColor = fxColor(color);
    for (let i = 0; i < n; i++) {
      const p = takeParticle(parts, 'part'); if (!p) break;
      const a = Math.random() * Math.PI * 2, u = Math.random();
      p.on = true; p.t = 0; p.life = life * (0.7 + Math.random() * 0.6); p.grav = grav;
      p.v.set(Math.cos(a) * spd * (0.3 + u), spd * (0.5 + Math.random()), Math.sin(a) * spd * (0.3 + u));
      p.pos.set(x, y, z); p.size = size * (0.6 + Math.random() * 0.8); p.rx = p.ry = p.rz = 0;
      partMesh.setColorAt(p.i, matColor); setFxMatrix(partMesh, p, p.size);
    }
    partMesh.instanceMatrix.needsUpdate = true; if (partMesh.instanceColor) partMesh.instanceColor.needsUpdate = true;
  }
  function updateParts(dt) {
    let changed = false;
    for (const p of parts) {
      if (!p.on) continue;
      p.t += dt;
      if (p.t >= p.life) { p.on = false; setFxMatrix(partMesh, p, 0); changed = true; continue; }
      p.v.y -= p.grav * dt; p.pos.addScaledVector(p.v, dt);
      if (p.pos.y < 0.1) { p.pos.y = 0.1; p.v.y *= -0.4; p.v.x *= 0.7; p.v.z *= 0.7; }
      p.rx += dt * 8; p.ry += dt * 6;
      setFxMatrix(partMesh, p, p.size * (1 - p.t / p.life)); changed = true;
    }
    if (changed) partMesh.instanceMatrix.needsUpdate = true;
  }
  function updateIceParts(dt) {
    let changed = false;
    for (const p of iceParts) {
      if (!p.on) continue;
      p.t += dt;
      if (p.t >= p.life) { p.on = false; setFxMatrix(iceMesh, p, 0); changed = true; continue; }
      p.v.y -= p.grav * dt; p.pos.addScaledVector(p.v, dt);
      p.rx += dt * p.spin; p.ry += dt * p.spin * 0.83; p.rz += dt * p.spin * 0.6;
      setFxMatrix(iceMesh, p, p.size * (1 - p.t / p.life)); changed = true;
    }
    if (changed) iceMesh.instanceMatrix.needsUpdate = true;
  }

  // Pre-warmed footprint pool; unique opacity per print preserves its soft fade.
  const PRINT_CAP = 60, prints = [];
  const printGeo = new THREE.CircleGeometry(0.22, 8); printGeo.scale(1, 1.5, 1);
  for (let i = 0; i < PRINT_CAP; i++) {
    const mesh = new THREE.Mesh(printGeo, new THREE.MeshBasicMaterial({ color: 0x9fb8e0, transparent: true, depthWrite: false }));
    mesh.rotation.x = -Math.PI / 2; mesh.visible = false; scene.add(mesh);
    prints.push({ mesh, on: false, t: 0 });
  }
  function footprint(x, z, yaw, side) {
    let f = null;
    for (let i = 0; i < PRINT_CAP; i++) if (!prints[i].on) { f = prints[i]; break; }
    if (!f) f = prints.reduce((a, b) => (a.t > b.t ? a : b));
    f.on = true; f.t = 0; f.mesh.material.opacity = 0.7;
    const ox = Math.cos(yaw) * 0.25 * side, oz = -Math.sin(yaw) * 0.25 * side;
    f.mesh.position.set(x + ox, 0.36, z + oz); f.mesh.rotation.z = yaw; f.mesh.visible = true;
  }
  function updatePrints(dt) { for (const f of prints) if (f.on) { f.t += dt; f.mesh.material.opacity = Math.max(0, 0.7 * (1 - f.t / 5)); if (f.t > 5) { f.on = false; f.mesh.visible = false; } } }

  // ---------- Eggs & nests ----------
  const eggs = [];
  const EGG_POOL_PER_TIER = 24;
  const eggPools = Array.from({ length: 6 }, () => []);
  const eggBeamProtos = { 4: makeBeam(0xffd84a, 34, 0.6), 5: makeBeam(0xff88ff, 34, 0.9) };
  const eggShadowProto = makeContactShadow(0.7, 0.58); eggShadowProto.material.vertexColors = true; eggShadowProto.material.needsUpdate = true;
  const eggShadowMesh = new THREE.InstancedMesh(eggShadowProto.geometry, eggShadowProto.material, 6 * EGG_POOL_PER_TIER);
  eggShadowMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); eggShadowMesh.frustumCulled = false; eggShadowMesh.renderOrder = 1; scene.add(eggShadowMesh);
  initFxInstances(eggShadowMesh, 6 * EGG_POOL_PER_TIER);
  const EGG_GLOW_CAP = 24;
  const eggGlowMesh = new THREE.InstancedMesh(new THREE.SphereGeometry(0.56, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffffff, vertexColors: true, transparent: true, opacity: 0.2, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }), EGG_GLOW_CAP);
  eggGlowMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); eggGlowMesh.frustumCulled = false; eggGlowMesh.castShadow = eggGlowMesh.receiveShadow = false; eggGlowMesh.renderOrder = 2; scene.add(eggGlowMesh);
  initFxInstances(eggGlowMesh, EGG_GLOW_CAP); eggGlowMesh.count = 0;
  const eggGlowFree = Array.from({ length: EGG_GLOW_CAP }, (_, i) => EGG_GLOW_CAP - 1 - i), eggGlowActive = Array(EGG_GLOW_CAP).fill(false);
  let eggGlowHigh = -1;
  const glowDummy = new THREE.Object3D(), eggBodyMeshes = [], eggBeamMeshes = [];
  function claimEggGlow(e) {
    if (e.glowSlot >= 0) return;
    const slot = eggGlowFree.pop(); if (slot === undefined) return;
    e.glowSlot = slot; eggGlowActive[slot] = true; eggGlowHigh = Math.max(eggGlowHigh, slot); eggGlowMesh.count = eggGlowHigh + 1;
    eggGlowMesh.setColorAt(slot, new THREE.Color(TIERS[e.tier].color)); if (eggGlowMesh.instanceColor) eggGlowMesh.instanceColor.needsUpdate = true;
  }
  function releaseEggGlow(e) {
    if (e.glowSlot < 0) return;
    const slot = e.glowSlot; e.glowSlot = -1; eggGlowActive[slot] = false; eggGlowFree.push(slot);
    eggGlowMesh.setMatrixAt(slot, eggZeroMatrix); eggGlowMesh.setColorAt(slot, new THREE.Color(0x000000));
    while (eggGlowHigh >= 0 && !eggGlowActive[eggGlowHigh]) eggGlowHigh--;
    eggGlowMesh.count = eggGlowHigh + 1; eggGlowMesh.instanceMatrix.needsUpdate = true;
    if (eggGlowMesh.instanceColor) eggGlowMesh.instanceColor.needsUpdate = true;
  }
  for (let tier = 0; tier < 6; tier++) {
    for (let i = 0; i < EGG_POOL_PER_TIER; i++) {
      const mesh = makeEgg(tier), body = mesh.userData.body;
      const e = { tier, poolIndex: i, mesh, body, beam: tier >= 4 ? eggBeamProtos[tier] : null, inUse: false, state: 'pooled', x: 0, z: 0, y: 0, vy: 0, vx: 0, vz: 0, t: 0, nest: null, carrier: null, slot: null, homeBase: null, sx: 0, sz: 0, sy: 0.8, svx: 0, svz: 0, svy: 0, leanX: 0, leanZ: 0, lvx: 0, lvz: 0, yawv: 0, pop: 0, glowSlot: -1, bankAnim: false, bankDelay: 0, bankT: 0, bankFromX: 0, bankFromY: 0, bankFromZ: 0, spillDelay: 0 };
      eggPools[tier].push(e);
    }
    const proto = eggPools[tier][0];
    const bodyMesh = new THREE.InstancedMesh(proto.body.geometry, proto.body.material, EGG_POOL_PER_TIER);
    bodyMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); bodyMesh.frustumCulled = false; bodyMesh.castShadow = false; bodyMesh.receiveShadow = false; scene.add(bodyMesh);
    initFxInstances(bodyMesh, EGG_POOL_PER_TIER); eggBodyMeshes.push(bodyMesh);
    if (tier >= 4) {
      const beamMesh = new THREE.InstancedMesh(eggBeamProtos[tier].geometry, eggBeamProtos[tier].material, EGG_POOL_PER_TIER);
      beamMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); beamMesh.frustumCulled = false; beamMesh.castShadow = false; beamMesh.receiveShadow = false; scene.add(beamMesh);
      initFxInstances(beamMesh, EGG_POOL_PER_TIER); eggBeamMeshes.push(beamMesh);
    }
  }
  const eggMatrix = new THREE.Matrix4(), eggScale = new THREE.Vector3(), eggZeroMatrix = new THREE.Matrix4().makeScale(0, 0, 0), eggShadowColor = new THREE.Color();
  function updateEggInstances() {
    for (let tier = 0; tier < 6; tier++) {
      const bodyBatch = eggBodyMeshes[tier], beamBatch = tier >= 4 ? eggBeamMeshes[tier - 4] : null;
      let hi = -1; for (let i = 0; i < EGG_POOL_PER_TIER; i++) if (eggPools[tier][i].inUse) hi = i;
      bodyBatch.count = hi + 1; if (beamBatch) beamBatch.count = hi + 1;
      for (let i = 0; i < EGG_POOL_PER_TIER; i++) {
        const e = eggPools[tier][i], instance = i;
        if (!e.inUse) {
          bodyBatch.setMatrixAt(instance, eggZeroMatrix);
          if (beamBatch) beamBatch.setMatrixAt(instance, eggZeroMatrix);
          eggShadowMesh.setMatrixAt(tier * EGG_POOL_PER_TIER + i, eggZeroMatrix); eggShadowMesh.setColorAt(tier * EGG_POOL_PER_TIER + i, eggShadowColor.setRGB(0, 0, 0));
          continue;
        }
        e.mesh.updateMatrix(); e.body.updateMatrix(); eggMatrix.multiplyMatrices(e.mesh.matrix, e.body.matrix); bodyBatch.setMatrixAt(instance, eggMatrix);
        if (beamBatch) {
          if (e.state === 'incubating') beamBatch.setMatrixAt(instance, eggZeroMatrix);
          else { e.beam.updateMatrix(); eggMatrix.multiplyMatrices(e.mesh.matrix, e.beam.matrix); beamBatch.setMatrixAt(instance, eggMatrix); }
        }
        const shIndex = tier * EGG_POOL_PER_TIER + i;
        if (e.state === 'carried') {
          eggShadowMesh.setMatrixAt(shIndex, eggZeroMatrix); eggShadowColor.setRGB(0, 0, 0); eggShadowMesh.setColorAt(shIndex, eggShadowColor);
          if (e.glowSlot >= 0) {
            glowDummy.position.set(e.mesh.position.x, e.mesh.position.y + 0.65 * e.mesh.scale.y, e.mesh.position.z);
            glowDummy.rotation.copy(e.mesh.rotation); glowDummy.scale.set(e.mesh.scale.x * 1.35, e.mesh.scale.y * 1.35, e.mesh.scale.z * 1.35); glowDummy.updateMatrix();
            eggGlowMesh.setMatrixAt(e.glowSlot, glowDummy.matrix);
          }
        } else {
          const h = Math.max(0, e.mesh.position.y), sc = Math.max(0.55, 1 - h * 0.18), opacity = Math.max(0.18, 1 - h * 0.12);
          eggMatrix.makeRotationX(-Math.PI / 2); eggMatrix.setPosition(e.mesh.position.x, 0.022, e.mesh.position.z);
          eggScale.set(0.7 * sc, 0.7 * sc, 1); eggMatrix.scale(eggScale); eggShadowMesh.setMatrixAt(shIndex, eggMatrix);
          eggShadowColor.setRGB(opacity, opacity, opacity); eggShadowMesh.setColorAt(shIndex, eggShadowColor);
        }
      }
      bodyBatch.instanceMatrix.needsUpdate = true;
      if (beamBatch) beamBatch.instanceMatrix.needsUpdate = true;
    }
    eggShadowMesh.instanceMatrix.needsUpdate = true; if (eggShadowMesh.instanceColor) eggShadowMesh.instanceColor.needsUpdate = true;
    if (eggGlowMesh.count > 0) eggGlowMesh.instanceMatrix.needsUpdate = true;
  }
  function createEgg(tier) {
    const pool = eggPools[tier]; let e = null;
    for (const candidate of pool) if (!candidate.inUse) { e = candidate; break; }
    if (!e) return null; // saturated rarity pool: retry without a gameplay-time allocation
    e.inUse = true; e.state = 'nest'; e.x = e.z = e.y = e.vx = e.vy = e.vz = e.t = 0;
    e.nest = e.carrier = e.slot = e.homeBase = null; e.sx = e.sz = 0; e.sy = 0.8;
    e.svx = e.svz = e.svy = e.leanX = e.leanZ = e.lvx = e.lvz = e.yawv = 0; e.pop = 0; e.glowSlot = -1; e.bankAnim = false; e.bankDelay = e.bankT = 0; e.spillDelay = 0;
    e.mesh.position.set(0, 0, 0); e.mesh.rotation.set(0, 0, 0); e.mesh.scale.setScalar(1); e.mesh.visible = true;
    eggs.push(e); return e;
  }
  function removeEgg(e) {
    if (!e?.inUse) return;
    releaseEggGlow(e); e.inUse = false; e.state = 'pooled'; e.carrier = e.slot = e.nest = e.homeBase = null; e.bankAnim = false; e.mesh.visible = false;
    const i = eggs.indexOf(e); if (i >= 0) eggs.splice(i, 1);
  }

  const nestProtos = Array.from({ length: 6 }, (_, tier) => makeNest(tier));
  const nests = worldCfg.world.nests.map((n, i) => ({ i, x: n.x, z: n.z, tier: n.tier, egg: null, timer: i < 2 && firstPlay ? 0 : (i === 0 ? 0 : Math.random() * 2), glowBatch: null, glowIndex: 0 }));
  const nestRingProto = nestProtos[0].children[0];
  const nestRings = new THREE.InstancedMesh(nestRingProto.geometry, nestRingProto.material, nests.length);
  nestRings.instanceMatrix.setUsage(THREE.StaticDrawUsage); nestRings.frustumCulled = false; nestRings.castShadow = false; nestRings.receiveShadow = false;
  const nestDummy = new THREE.Object3D();
  nests.forEach((n, i) => { nestDummy.position.set(n.x, 0.3, n.z); nestDummy.rotation.set(Math.PI / 2, 0, 0); nestDummy.scale.setScalar(1); nestDummy.updateMatrix(); nestRings.setMatrixAt(i, nestDummy.matrix); });
  nestRings.instanceMatrix.needsUpdate = true; scene.add(nestRings);
  const nestGlowBatches = [];
  for (let tier = 0; tier < 6; tier++) {
    const list = nests.filter((n) => n.tier === tier); if (!list.length) continue;
    const proto = nestProtos[tier].children[1], mat = proto.material.clone(); mat.opacity = 0.35; mat.vertexColors = true; mat.needsUpdate = true;
    const batch = new THREE.InstancedMesh(proto.geometry, mat, list.length);
    batch.instanceMatrix.setUsage(THREE.StaticDrawUsage); batch.instanceColor?.setUsage?.(THREE.DynamicDrawUsage); batch.frustumCulled = false; batch.castShadow = false; batch.receiveShadow = false;
    list.forEach((n, i) => {
      nestDummy.position.set(n.x, 0.04, n.z); nestDummy.rotation.set(-Math.PI / 2, 0, 0); nestDummy.scale.setScalar(1); nestDummy.updateMatrix(); batch.setMatrixAt(i, nestDummy.matrix);
      n.glowBatch = batch; n.glowIndex = i; batch.setColorAt(i, new THREE.Color(1, 1, 1));
    });
    batch.instanceMatrix.needsUpdate = true; if (batch.instanceColor) batch.instanceColor.needsUpdate = true; scene.add(batch); nestGlowBatches.push(batch);
  }
  const nestGlowTint = new THREE.Color();
  function spawnNestEgg(n) {
    const tier = n.tier === 5 ? 5 : rollTier(n.tier, Math.random());
    const e = createEgg(tier); if (!e) { n.timer = 0.5; return; } e.state = 'nest'; e.nest = n; e.x = n.x; e.z = n.z; n.egg = e;
    e.pop = 1;
    if (tier === 5 && running && !frenzyOn) hud.banner('🌈 MYTHIC EGG!', 'at the Aurora Fountain', 2.4);
  }

  // ---------- Characters ----------
  function makeChar(base, isPlayer) {
    const mesh = makeKid(base.def.jacket, base.def.hat); scene.add(mesh);
    const c = { isPlayer, base, def: base.def, mesh, x: base.frame.x, z: base.frame.z, prevX: base.frame.x, prevZ: base.frame.z, vx: 0, vz: 0, yaw: base.frame.yaw, lastYaw: base.frame.yaw, carried: [], frozen: 0, stun: 0, hopY: 0, hopV: 0,
      shield: 0, dashT: 0, dashCd: 0, throwCd: 0, walk: 0, squash: 0, squashV: 0, ice: null, onIce: false, stepT: 0, stepSide: 1, total: 0, dir: {}, catchDir: {}, snowballDir: {} };
    const sp = base.frame.at(0, -3.5); c.x = sp.x; c.z = sp.z; c.prevX = c.x; c.prevZ = c.z;
    return c;
  }
  const player = makeChar(W.bases[0], true);
  const rivalCount = Math.max(0, Math.min(3, S.rivalCount ?? 3));
  const rivalStart = [60, 180, 420];
  const rivals = W.bases.slice(1, 1 + rivalCount).map((b, i) => {
    const r = makeChar(b, false);
    r.total = P.rivals[i] ?? rivalStart[i];
    r.eff = [0.7, 0.85, 1.0][i];
    r.cap = 2 + (i === 2 ? 1 : 0);
    r.ai = { target: null, think: Math.random() * 0.5, side: 0, sideT: 0, lastX: r.x, lastZ: r.z, stuckT: 0, dir: {}, avoidDir: {} };
    return r;
  });
  // Hide unused bases' kids (bases still exist as scenery)
  const chars = [player, ...rivals];

  // Shield bubble
  const shieldMesh = new THREE.Mesh(new THREE.SphereGeometry(1.9, 18, 12), new THREE.MeshStandardMaterial({ color: 0x9feaff, transparent: true, opacity: 0.3, emissive: 0x44ccff, emissiveIntensity: 0.6, depthWrite: false }));
  shieldMesh.position.y = 1.6; shieldMesh.visible = false; player.mesh.add(shieldMesh);

  // ---------- Guards ----------
  // Vision cone sector (unit radius) lying flat, centred on local +z.
  const coneGeo = new THREE.CircleGeometry(1, 24, -Math.PI / 2 - CONE_HALF, CONE_HALF * 2); coneGeo.rotateX(-Math.PI / 2);
  const coneEdgeGeo = new THREE.RingGeometry(0.94, 1, 24, 1, -Math.PI / 2 - CONE_HALF, CONE_HALF * 2); coneEdgeGeo.rotateX(-Math.PI / 2);
  const bangTex = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
    g.beginPath(); g.arc(64, 64, 54, 0, Math.PI * 2); g.fillStyle = '#ff2a4a'; g.fill(); g.lineWidth = 10; g.strokeStyle = '#1d2540'; g.stroke();
    g.fillStyle = '#ffe36b'; g.font = 'bold 84px Fredoka, Arial Black, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('!', 64, 70);
    return new THREE.CanvasTexture(c);
  })();
  const guards = cfg.world.guards.map((g) => {
    const mesh = g.kind === 'snowman' ? makeSnowman() : makePenguin();
    scene.add(mesh); mesh.position.set(g.x, 0, g.z);
    const cone = new THREE.Group();
    const fill = new THREE.Mesh(coneGeo, new THREE.MeshBasicMaterial({ color: 0xff2a4a, transparent: true, opacity: 0.22, depthWrite: false }));
    const edge = new THREE.Mesh(coneEdgeGeo, new THREE.MeshBasicMaterial({ color: 0xff2a4a, transparent: true, opacity: 0.7, depthWrite: false }));
    cone.add(fill); cone.add(edge); cone.position.y = 0.33; fill.renderOrder = 1; edge.renderOrder = 1; scene.add(cone);
    const bang = new THREE.Sprite(new THREE.SpriteMaterial({ map: bangTex, transparent: true, depthWrite: false }));
    bang.visible = false; bang.renderOrder = 6; scene.add(bang);
    return { kind: g.kind, mesh, hx: g.x, hz: g.z, x: g.x, z: g.z, prevX: g.x, prevZ: g.z, renderX: g.x, renderZ: g.z, yaw: Math.random() * 6, state: 'patrol', timer: 0, target: null, frozen: 0, ice: null, wx: g.x, wz: g.z, wanderT: 0, catchCd: 0, walk: 0, stun: 0, dir: {}, catchDir: {},
      pause: 0, pauseYaw: 0, look: 0, cone, fill, edge, bang, pop: 0,
      mul: g.kind === 'penguin' ? 1.06 : 0.92 };
  });

  // ---------- Pets ----------
  const pets = [];
  function rebuildPets() {
    for (const p of pets) scene.remove(p.mesh);
    pets.length = 0;
    P.pets.forEach((t, i) => {
      const mesh = makePet(PETS[t].kind); scene.add(mesh);
      pets.push({ tier: t, mesh, x: player.x, z: player.z + 2 + i, hop: Math.random() * 6, squash: -0.38, squashV: 0, dir: {} });
    });
    hud.setPets(P.pets.map((t) => `<div class="ah-pet">${PET_ICON[PETS[t].kind]} +${Math.round(PETS[t].bonus * 100)}%</div>`).join('') + incubHtml());
  }
  const incHtmlCache = { v: '' };
  function incubHtml() { return incHtmlCache.v; }

  // ---------- Player base: pads, incubator, turrets ----------
  const pb = player.base;
  const pads = {};
  const PAD_INFO = { speed: ['⚡', 0xffd84a], capacity: ['🥚', 0x7ff3ff], turret: ['🎯', 0xff5a7a], incubator: ['🐣', 0xffa23a], rebirth: ['🏰', 0xc27bff] };
  const PAD_NAME = { speed: 'padSpeed', capacity: 'padCapacity', turret: 'padTurrets', incubator: 'padHatch', rebirth: 'padCastle' };
  const padKeys = Object.keys(PAD_LOCAL), padCount = padKeys.length;
  const padPlateProto = prim.cyl(1.8, 2.0, 0.25, 0x2a3768, 16, { flat: true });
  const padPlateBatch = new THREE.InstancedMesh(padPlateProto.geometry, padPlateProto.material, padCount);
  const padGlowMat = new THREE.MeshBasicMaterial({ color: 0xffffff, vertexColors: true, transparent: true, opacity: 0.75, depthWrite: false });
  const padGlowBatch = new THREE.InstancedMesh(new THREE.CircleGeometry(1.55, 24), padGlowMat, padCount);
  const padRingBatch = new THREE.InstancedMesh(new THREE.RingGeometry(1.6, 1.9, 24), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.6, depthWrite: false }), padCount);
  for (const batch of [padPlateBatch, padGlowBatch, padRingBatch]) { batch.instanceMatrix.setUsage(batch === padPlateBatch ? THREE.StaticDrawUsage : THREE.DynamicDrawUsage); batch.frustumCulled = false; batch.castShadow = false; batch.receiveShadow = false; }
  const padDummy = new THREE.Object3D(), padColor = new THREE.Color();
  for (let i = 0; i < padCount; i++) {
    const k = padKeys[i], [lx, lz] = PAD_LOCAL[k], w = pb.frame.at(lx, lz), label = hud.label('');
    pads[k] = { kind: k, index: i, x: w.x, z: w.z, label, paid: 0, lastHtml: '', on: false, glowFactor: 0.6 };
    padDummy.position.set(w.x, 0.12, w.z); padDummy.rotation.set(0, 0, 0); padDummy.scale.setScalar(1); padDummy.updateMatrix(); padPlateBatch.setMatrixAt(i, padDummy.matrix);
    padDummy.position.y = 0.27; padDummy.rotation.x = -Math.PI / 2; padDummy.updateMatrix(); padGlowBatch.setMatrixAt(i, padDummy.matrix);
    padDummy.position.y = 0.28; padDummy.updateMatrix(); padRingBatch.setMatrixAt(i, padDummy.matrix);
    padGlowBatch.setColorAt(i, padColor.setHex(PAD_INFO[k][1]).multiplyScalar(0.6));
  }
  for (const batch of [padPlateBatch, padGlowBatch, padRingBatch]) { batch.instanceMatrix.needsUpdate = true; scene.add(batch); }
  if (padGlowBatch.instanceColor) { padGlowBatch.instanceColor.setUsage(THREE.DynamicDrawUsage); padGlowBatch.instanceColor.needsUpdate = true; }
  function updatePadInstances() {
    for (const k of padKeys) {
      const p = pads[k], ready = k === 'incubator' ? incubator.tier < 0 && player.carried.some((e) => canIncubate(e.tier)) : k === 'rebirth' ? P.coins >= rebirthCost(P.rebirths) : isFinite(upgradeCost(k, P[k])) && P.coins + p.paid >= upgradeCost(k, P[k]);
      const pulse = p.on ? 1.1 + Math.sin(time * 10) * 0.05 : 1;
      padDummy.position.set(p.x, 0.28, p.z); padDummy.rotation.set(-Math.PI / 2, 0, 0); padDummy.scale.setScalar(pulse); padDummy.updateMatrix(); padRingBatch.setMatrixAt(p.index, padDummy.matrix);
      padDummy.position.y = 0.27; padDummy.scale.setScalar(ready ? 1.03 + Math.sin(time * 6) * 0.02 : 1); padDummy.updateMatrix(); padGlowBatch.setMatrixAt(p.index, padDummy.matrix);
      const factor = ready ? 0.82 + Math.sin(time * 6) * 0.18 : 0.6;
      padGlowBatch.setColorAt(p.index, padColor.setHex(PAD_INFO[k][1]).multiplyScalar(factor));
    }
    padRingBatch.instanceMatrix.needsUpdate = true; padGlowBatch.instanceMatrix.needsUpdate = true;
    if (padGlowBatch.instanceColor) padGlowBatch.instanceColor.needsUpdate = true;
  }
  const incubator = { tier: -1, t: 0, total: 0, mesh: null };
  const turrets = [];
  function rebuildTurrets() {
    for (const t of turrets) scene.remove(t.mesh);
    turrets.length = 0;
    for (let i = 0; i < P.turret; i++) {
      const [lx, lz] = TURRET_LOCAL[i]; const w = pb.frame.at(lx, lz);
      const g = new THREE.Group(); g.position.set(w.x, 0, w.z);
      const b = prim.cyl(0.9, 1.1, 1.0, 0xffffff, 10); b.position.y = 0.5; g.add(b);
      const head = new THREE.Group(); head.position.y = 1.3; g.add(head);
      const dome = prim.sphere(0.8, 0x5ad1ff, { emissive: 0x1a6080, ei: 0.4 }, 10, 8); head.add(dome);
      const barrel = prim.cyl(0.25, 0.3, 1.4, 0x2a3768, 8); barrel.rotation.x = Math.PI / 2; barrel.position.z = 0.8; head.add(barrel);
      scene.add(g);
      turrets.push({ mesh: g, head, x: w.x, z: w.z, cd: 1 + i * 0.4 });
    }
  }

  // ---------- Instanced, pre-warmed snowballs + coin fountain pool ----------
  const BALL_CAP = 24;
  const ballGeo = new THREE.SphereGeometry(0.35, 10, 8);
  const ballMat = toyMat(0xffffff, { emissive: 0x6fd8ff, ei: 0.3 });
  const ballMesh = new THREE.InstancedMesh(ballGeo, ballMat, BALL_CAP);
  ballMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); ballMesh.frustumCulled = false; scene.add(ballMesh);
  const BALL_POOL = Array.from({ length: BALL_CAP }, (_, i) => ({ i, active: false, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, life: 0, owner: null }));
  initFxInstances(ballMesh, BALL_CAP);
  const ballDummy = new THREE.Object3D();
  function throwBall(fromX, fromZ, tx, tz, owner) {
    let b = null; for (const q of BALL_POOL) if (!q.active) { b = q; break; }
    if (!b) return; // saturated volley: skip rather than allocate in gameplay
    const d = dirTo(fromX, fromZ, tx, tz);
    b.active = true; b.x = fromX + d.x; b.y = 1.8; b.z = fromZ + d.z;
    b.vx = d.x * 30; b.vz = d.z * 30; b.vy = 3; b.life = 0.75; b.owner = owner;
    sfx.throw();
  }
  const COIN_CAP = 144;
  const coinPrototype = makeCoin();
  const coinMesh = new THREE.InstancedMesh(coinPrototype.geometry, coinPrototype.material, COIN_CAP);
  coinMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); coinMesh.frustumCulled = false; scene.add(coinMesh);
  const coins = Array.from({ length: COIN_CAP }, (_, i) => ({ i, active: false, x: 0, y: 0, z: 0, fromX: 0, fromY: 0, fromZ: 0, vx: 0, vy: 0, vz: 0, t: 0, value: 0, spin: 0, rx: 0, ry: 0, rz: 0, pad: null }));
  initFxInstances(coinMesh, COIN_CAP);
  const coinDummy = new THREE.Object3D(); let coinCursor = 0, coinSfxI = 0;
  function acquireCoin() {
    for (let i = 0; i < COIN_CAP; i++) { const c = coins[(coinCursor + i) % COIN_CAP]; if (!c.active) { c.active = true; coinCursor = (c.i + 1) % COIN_CAP; return c; } }
    return null;
  }
  function coinFountain(x, z, total, n) {
    const per = total / n;
    for (let i = 0; i < n; i++) {
      const c = acquireCoin(); if (!c) break;
      c.x = x; c.y = 1; c.z = z; c.fromX = x; c.fromY = 1; c.fromZ = z;
      const a = Math.random() * Math.PI * 2, sp = 3 + Math.random() * 4;
      c.vx = Math.cos(a) * sp; c.vy = 12 + Math.random() * 7; c.vz = Math.sin(a) * sp;
      c.t = -i * 0.025; c.value = per; c.spin = 6 + Math.random() * 8; c.rx = c.ry = c.rz = 0; c.pad = null;
    }
  }
  function renderInstancedPool(mesh, pool, dummy, rotateCoin = false) {
    // Only draw up to the highest live slot so idle pooled instances cost no vertex work.
    let hi = -1; for (const p of pool) if (p.active && p.i > hi) hi = p.i;
    mesh.count = hi + 1;
    for (const p of pool) {
      if (p.i > hi) continue;
      if (!p.active) { dummy.position.set(0, -1000, 0); dummy.scale.set(0, 0, 0); }
      else { dummy.position.set(p.x, p.y, p.z); dummy.rotation.set(p.rx, p.ry, p.rz); dummy.scale.setScalar(1); }
      dummy.updateMatrix(); mesh.setMatrixAt(p.i, dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
    void rotateCoin;
  }
  function updateProjectiles(dt) {
    for (const b of BALL_POOL) {
      if (!b.active) continue;
      b.life -= dt; b.vy -= 9 * dt; b.x += b.vx * dt; b.z += b.vz * dt; b.y = Math.max(0.4, b.y + b.vy * dt);
      let hit = null, hitG = false;
      for (const g of guards) if (dist(b.x, b.z, g.x, g.z) < 1.4) { hit = g; hitG = true; break; }
      if (!hit) for (const r of rivals) if (dist(b.x, b.z, r.x, r.z) < 1.3) { hit = r; break; }
      if (hit) { freeze(hit, hitG, b.owner === 'player' ? player : null); if (b.owner === 'player') lib.haptics.play('thud'); }
      if (hit || b.life <= 0 || W.colliders.some((c) => dist(b.x, b.z, c.x, c.z) < c.r)) {
        burst(b.x, b.y, b.z, 8, 0xffffff, 4, 0.4); b.active = false; b.owner = null;
      }
    }
    renderInstancedPool(ballMesh, BALL_POOL, ballDummy);
  }
  let coinActiveCount = 0;
  function updateCoins(dt) {
    coinActiveCount = 0;
    for (const c of coins) {
      if (!c.active) continue;
      c.t += dt;
      if (c.pad) {
        const k = Math.min(1, c.t / 0.35);
        c.x = c.fromX + (c.pad.x - c.fromX) * k; c.z = c.fromZ + (c.pad.z - c.fromZ) * k;
        c.y = c.fromY + (0.5 - c.fromY) * k + Math.sin(k * Math.PI) * 2;
        c.ry += dt * 12;
        if (k >= 1) { c.active = false; c.pad = null; if (Math.random() < 0.5) sfx.pad(); continue; }
      } else if (c.t < 0) { c.ry += dt * c.spin; coinActiveCount++; continue; }
      else if (c.t < 0.55) { c.vy -= 30 * dt; c.x += c.vx * dt; c.y += c.vy * dt; c.z += c.vz * dt; }
      else {
        const dx = player.x - c.x, dy = 1.8 - c.y, dz = player.z - c.z, d = Math.hypot(dx, dy, dz);
        if (d < 0.8 || c.t > 2.5) {
          P.coins += c.value; P.total += c.value; c.active = false; sfx.coin(coinSfxI++); continue;
        }
        const step = Math.min(d, (18 + (c.t - 0.55) * 60) * dt);
        c.x += dx / d * step; c.y += dy / d * step; c.z += dz / d * step;
      }
      c.ry += dt * c.spin; c.rx += dt * 3; coinActiveCount++;
    }
    renderInstancedPool(coinMesh, coins, coinDummy);
  }
  const shieldPick = { mesh: null, x: 0, z: 0, active: false, t: 6 };
  {
    const g = new THREE.Group();
    const s = new THREE.Mesh(new THREE.SphereGeometry(0.8, 14, 10), new THREE.MeshStandardMaterial({ color: 0x9feaff, transparent: true, opacity: 0.55, emissive: 0x44ccff, emissiveIntensity: 0.8 }));
    s.position.y = 1.4; g.add(s);
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.4), toyMat(0xffffff, { emissive: 0x7ff3ff, ei: 0.8, flat: true })); core.position.y = 1.4; g.add(core);
    g.visible = false; scene.add(g); shieldPick.mesh = g;
  }
  const SHIELD_SPOTS = [[0, 30], [-26, 0], [26, 0], [0, -26], [-15, -12], [15, 12], [-10, 20], [10, -20]];

  // ---------- Guide arrow trail ----------
  const arrows = [];
  const chevGeo = new THREE.ShapeGeometry((() => { const s = new THREE.Shape(); s.moveTo(-0.7, -0.3); s.lineTo(0, 0.4); s.lineTo(0.7, -0.3); s.lineTo(0.7, -0.75); s.lineTo(0, -0.05); s.lineTo(-0.7, -0.75); s.closePath(); return s; })());
  chevGeo.rotateX(Math.PI / 2); // shape +y -> world +z, lying flat
  for (let i = 0; i < 12; i++) {
    const m = new THREE.Mesh(chevGeo, new THREE.MeshBasicMaterial({ color: 0x7ff3ff, transparent: true, opacity: 0.9, depthWrite: false, side: THREE.DoubleSide }));
    m.position.y = 0.4; m.renderOrder = 2; scene.add(m); arrows.push(m);
  }
  // soft glow under the trail start (player's feet)
  const footGlow = new THREE.Mesh(new THREE.RingGeometry(0.9, 1.3, 28), new THREE.MeshBasicMaterial({ color: 0x22c9ff, transparent: true, opacity: 0.7, depthWrite: false }));
  footGlow.rotation.x = -Math.PI / 2; footGlow.position.y = 0.38; scene.add(footGlow);
  // beacon ring at the trail's destination egg
  const beacon = new THREE.Mesh(new THREE.RingGeometry(1.3, 1.75, 32), new THREE.MeshBasicMaterial({ color: 0x22c9ff, transparent: true, opacity: 0.8, depthWrite: false }));
  beacon.rotation.x = -Math.PI / 2; beacon.position.y = 0.42; scene.add(beacon);

  // ---------- Floating 3D icons + pulse rings (home nest & pads) ----------
  function iconTexture(emoji, color, badge) {
    const c = document.createElement('canvas'); c.width = c.height = 256;
    const g = c.getContext('2d');
    g.beginPath(); g.arc(128, 128, 104, 0, Math.PI * 2);
    const gr = g.createRadialGradient(100, 90, 10, 128, 128, 110);
    gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.25, color); gr.addColorStop(1, color);
    g.fillStyle = gr; g.fill();
    g.lineWidth = 16; g.strokeStyle = '#1d2540'; g.stroke();
    g.font = '120px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(emoji, 128, 136);
    if (badge) {
      g.beginPath(); g.arc(200, 58, 46, 0, Math.PI * 2); g.fillStyle = badge.bg; g.fill(); g.lineWidth = 12; g.stroke();
      g.fillStyle = '#ffffff'; g.beginPath();
      if (badge.up) { g.moveTo(200, 30); g.lineTo(226, 66); g.lineTo(210, 66); g.lineTo(210, 84); g.lineTo(190, 84); g.lineTo(190, 66); g.lineTo(174, 66); }
      else { g.moveTo(200, 86); g.lineTo(226, 50); g.lineTo(210, 50); g.lineTo(210, 32); g.lineTo(190, 32); g.lineTo(190, 50); g.lineTo(174, 50); }
      g.closePath(); g.fill();
    }
    return new THREE.CanvasTexture(c);
  }
  function iconSprite(emoji, color, badge, size) {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: iconTexture(emoji, color, badge), transparent: true, depthWrite: false }));
    sp.scale.setScalar(size); sp.renderOrder = 5; scene.add(sp);
    return sp;
  }
  function pulseRing(x, z, r, color) {
    const m = new THREE.Mesh(new THREE.RingGeometry(r * 0.88, r, 40), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.8, depthWrite: false }));
    m.rotation.x = -Math.PI / 2; m.position.set(x, 0.3, z); scene.add(m);
    return m;
  }
  const HOME_COL = 0xffd84a;
  const homeMarker = {
    icon: iconSprite('🥚', '#ffb04a', { bg: '#22c96a', up: false }, 3),
    ring: pulseRing(pb.frame.x, pb.frame.z, 3.2, HOME_COL),
    arrow: new THREE.Group(),
  };
  {
    const am = toyMat(HOME_COL, { emissive: 0xff3a00, ei: 0.3, rim: 0.5 });
    const head = new THREE.Mesh(new THREE.ConeGeometry(0.9, 1.3, 4), am); head.rotation.x = Math.PI; head.position.y = 0; homeMarker.arrow.add(head);
    const shaft = new THREE.Mesh(new THREE.BoxGeometry(0.6, 1.1, 0.6), am); shaft.position.y = 1.15; homeMarker.arrow.add(shaft);
    homeMarker.arrow.position.set(pb.frame.x, 3, pb.frame.z); scene.add(homeMarker.arrow);
  }
  const PAD_CSS = { speed: '#ffd84a', capacity: '#7ff3ff', turret: '#ff7a92', incubator: '#ffb04a', rebirth: '#c27bff' };
  for (const k in pads) {
    const pad = pads[k];
    pad.icon = iconSprite(PAD_INFO[k][0], PAD_CSS[k], k === 'incubator' ? null : { bg: '#22c96a', up: true }, 2.3);
    pad.pulse = pulseRing(pad.x, pad.z, 2.1, PAD_INFO[k][1]);
  }
  function updateMarkers(dt) {
    const carrying = player.carried.length > 0;
    // home nest: big bouncing arrow when carrying, calm otherwise
    const hb = carrying ? 1 : 0.55;
    const bounce = Math.abs(Math.sin(time * (carrying ? 5 : 2.5)));
    homeMarker.arrow.position.y = 2.4 + bounce * 1.2 * hb;
    homeMarker.arrow.rotation.y = time * 1.5;
    homeMarker.arrow.scale.setScalar((0.8 + 0.5 * hb) * (1 + (1 - bounce) * 0.08));
    homeMarker.icon.position.set(pb.frame.x, 5.2 + bounce * 1.2 * hb, pb.frame.z);
    homeMarker.icon.scale.setScalar(1.6 + hb * 1.1 + Math.sin(time * 6) * 0.12 * hb);
    // fade the floating icons when the player stands right in front of them so they never hide the hero
    const near = dist(player.x, player.z, pb.frame.x, pb.frame.z);
    const fade = carrying ? 1 : Math.min(1, Math.max(0.25, (near - 3) / 5));
    homeMarker.icon.material.opacity = fade; homeMarker.arrow.visible = carrying || near > 4;
    const ringPulse = (time * (carrying ? 0.9 : 0.5)) % 1;
    homeMarker.ring.scale.setScalar(1 + ringPulse * (carrying ? 0.9 : 0.45));
    homeMarker.ring.material.opacity = (1 - ringPulse) * (carrying ? 0.85 : 0.48);
    for (const k in pads) {
      const pad = pads[k];
      let ready;
      if (k === 'incubator') ready = incubator.tier < 0 && player.carried.some((e) => canIncubate(e.tier));
      else if (k === 'rebirth') ready = P.coins >= rebirthCost(P.rebirths);
      else { const c = upgradeCost(k, P[k]); ready = isFinite(c) && P.coins + pad.paid >= c; }
      const b = Math.sin(time * (ready ? 5 : 2) + pad.x) * (ready ? 0.45 : 0.2);
      pad.icon.position.set(pad.x, 3.6 + b, pad.z);
      pad.icon.scale.setScalar((ready ? 2.6 : 1.9) + (ready ? Math.sin(time * 8) * 0.15 : 0));
      pad.icon.material.opacity = ready ? 1 : 0.75;
      const kk = (time * (ready ? 1.1 : 0.45) + pad.z * 0.1) % 1;
      pad.pulse.scale.setScalar(1 + kk * (ready ? 0.7 : 0.3));
      pad.pulse.material.opacity = (1 - kk) * (ready ? 0.95 : 0.35);
    }
    void dt;
  }

  // ---------- Camera ----------
  const camPos = new THREE.Vector3(player.x, 20, player.z + 19);
  camera.position.copy(camPos); camera.lookAt(player.x, 0, player.z - 2);

  // ---------- Base visual ----------
  setBaseLevel(THREE, pb, P.rebirths);
  W.bases.slice(1).forEach((b, i) => setBaseLevel(THREE, b, i === 2 ? 1 : 0));

  // Restore home eggs
  const bankShockwave = new THREE.Mesh(new THREE.RingGeometry(1, 1.18, 40), new THREE.MeshBasicMaterial({ color: 0xffe36b, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide }));
  bankShockwave.rotation.x = -Math.PI / 2; bankShockwave.position.set(pb.frame.x, 0.09, pb.frame.z); bankShockwave.visible = false; bankShockwave.renderOrder = 4; scene.add(bankShockwave);
  let bankShockT = -1, lastTowerTiers = [];
  function placeHome(base, e, flight = null) {
    let slot = base.slots.find((s) => !s.egg);
    if (!slot) {
      slot = base.slots.reduce((a, b) => (a.egg.tier <= b.egg.tier ? a : b));
      if (slot.egg.tier >= e.tier) { removeEgg(e); return false; }
      removeEgg(slot.egg);
    }
    releaseEggGlow(e);
    slot.egg = e; e.state = 'home'; e.slot = slot; e.homeBase = base; e.x = slot.x; e.z = slot.z; e.carrier = null; e.pop = 1;
    e.bankAnim = !!flight; e.bankDelay = flight?.delay || 0; e.bankT = 0;
    if (flight) { e.bankFromX = flight.x; e.bankFromY = flight.y; e.bankFromZ = flight.z; e.mesh.position.set(flight.x, flight.y, flight.z); }
    return true;
  }
  for (const t of P.home) { const e = createEgg(t); if (e) placeHome(pb, e); }
  rivals.forEach((r, i) => { for (let k = 0; k < 2 + i; k++) { const e = createEgg(Math.min(3, k % 3)); if (e) placeHome(r.base, e); } });

  rebuildPets();
  rebuildTurrets();

  // ---------- Actions ----------
  function grab(c, e) {
    if (e.state === 'nest' && e.nest) { e.nest.egg = null; e.nest.timer = RESPAWN[e.nest.tier]; }
    if (e.state === 'home' && e.slot) {
      e.slot.egg = null;
      if (e.homeBase === pb && !c.isPlayer) { hud.float('STOLEN!', tmpV.set(e.x, 2.5, e.z), '#ff5a7a', 44); sfx.stolen(); }
      e.slot = null;
    }
    e.state = 'carried'; e.carrier = c; e.nest = null; e.bankAnim = false; e.spillDelay = 0; claimEggGlow(e);
    const n = c.carried.length;
    e.sx = c.x; e.sz = c.z; e.sy = e.mesh.position.y; e.svx = 0; e.svz = 0; e.svy = 0; e.leanX = 0; e.leanZ = 0; e.lvx = 0; e.lvz = 0;
    c.carried.push(e);
    if (c.isPlayer) c.squashV -= 8; else c.squashV += 6;
    if (c.isPlayer) {
      if (c.carried.length >= 4) sfx.wobble(c.carried.length);
      sfx.grab(e.tier); lib.haptics.play('tap');
      if (firstRunGuidance) {
        const oneMore = c.carried.length < capacityFor(P.capacity) && nests.some((n) => n.i < 2 && n.egg?.state === 'nest');
        hud.banner(oneMore ? msg('oneMore') : msg('secured'), oneMore ? msg('followBlue') : msg('followHome'), 1.8);
      }
      hud.float(TIERS[e.tier].name + '!', tmpV.set(c.x, 3.6 + n, c.z), TIER_CSS[e.tier], 38 + e.tier * 4);
      burst(e.x, 1.2, e.z, 10 + e.tier * 4, TIERS[e.tier].color, 6);
      if (e.tier === 5) { hud.banner('🌈 MYTHIC AURORA STOLEN!', 'Get it home!', 3); visualFlash('#ffb0ff', 0.6); sfx.mythic(); requestShake(0.6); lib.haptics.play('success'); }
    } else if (e.tier === 5) {
      hud.banner(`🌈 ${c.def.name} took the MYTHIC!`, 'Freeze them! ❄️', 2.6);
    }
  }
  function spill(c, fromX, fromZ, thief) {
    if (!c.carried.length) return;
    const n = c.carried.length;
    c.carried.forEach((e, i) => {
      releaseEggGlow(e); e.bankAnim = false; e.state = 'loose'; e.carrier = null; e.t = 0;
      if (thief) { const v = spillVelocity(c.x, c.z, thief.x, thief.z, i, n, Math.random()); e.vx = v.vx; e.vz = v.vz; }
      else { const a = Math.random() * Math.PI * 2, s = 3 + Math.random() * 3; e.vx = Math.cos(a) * s; e.vz = Math.sin(a) * s; }
      const a = i * 2.4; e.x = c.x + Math.cos(a) * i * 0.055; e.z = c.z + Math.sin(a) * i * 0.055; e.y = e.mesh.position.y; e.vy = 6 + Math.random() * 3; e.spillDelay = i * 0.055;
      burst(e.x, e.y, e.z, 2, TIERS[e.tier].color, 2.4, 0.55, 6, 3);
    });
    if (c.isPlayer) sfx.tumble();
    c.carried.length = 0;
    const d = dirTo(fromX, fromZ, c.x, c.z);
    c.vx = d.x * 14; c.vz = d.z * 14; c.stun = 0.9;
  }
  /** Counter-steal: knock a rival's stack loose so the player can scoop it up. */
  function knockLoose(r, thief) {
    const n = r.carried.length;
    const hadMythic = r.carried.some((e) => e.tier === 5);
    spill(r, thief.x, thief.z, thief);
    r.stun = Math.max(r.stun, 1.3);
    r.squashV -= 8;
    sfx.knock(); lib.haptics.play('thud'); requestShake(0.45);
    burst(r.x, 2, r.z, 20, 0xffe36b, 8);
    hud.float(n ? 'KNOCKED LOOSE!' : 'BONK!', tmpV.set(r.x, 4.2, r.z), n ? '#ffe36b' : '#ffffff', n ? 46 : 36);
    if (hadMythic) hud.banner('🌈 MYTHIC KNOCKED LOOSE!', 'Grab it!', 2.4);
  }
  function freeze(t, isGuard, thief) {
    if (t.frozen > 0) { t.frozen = 2.5; return; }
    t.frozen = 2.5;
    if (!t.ice) { t.ice = makeIceCube(isGuard && t.kind === 'snowman' ? 2.6 : 2.2, isGuard && t.kind === 'snowman' ? 4.2 : 3.6); t.mesh.add(t.ice); }
    t.ice.visible = true; t.ice.scale.setScalar(0.2);
    sfx.freeze(); sfx.iceCrack(); requestShake(0.4); hitStopUntil = Math.max(hitStopUntil, performance.now() + 50);
    burst(t.x, 1.5, t.z, 18, 0xbff6ff, 7);
    burstIce(t.x, isGuard && t.kind === 'snowman' ? 2.6 : 1.8, t.z, 34);
    burst(t.x, 1.1, t.z, 10, 0xffffff, 6, 0.35, 0.65, 5);
    hud.float('FROZEN!', tmpV.set(t.x, 4, t.z), '#7ff3ff', 40);
    if (!isGuard) {
      if (thief && t.carried.length) knockLoose(t, thief);
      else spill(t, t.x, t.z + 0.01);
    }
  }
  function unfreeze(t) {
    if (t.ice) t.ice.visible = false;
    sfx.shatter(); burst(t.x, 1.6, t.z, 22, 0xd8fbff, 8, 0.7);
  }

  function bank(c) {
    const tiers = c.carried.map((e) => e.tier);
    if (c.isPlayer) {
      const value = bankValue(tiers, mult(), S.eggValueScale ?? 1);
      lastTowerTiers = tiers.slice();
      bankShockT = 0; bankShockwave.visible = true;
      const now = time;
      streak = now - lastBankT < 30 ? streak + 1 : 0; lastBankT = now;
      const n = Math.min(36, 8 + tiers.length * 5);
      coinFountain(pb.frame.x, pb.frame.z, value, n);
      const noteBase = streakNote(streak);
      const noteCount = Math.min(8, 3 + tiers.length + Math.min(2, streak));
      for (let i = 0; i < noteCount; i++) setTimeout(() => !destroyed && sfx.chime(noteBase + i), i * 92);
      hud.float('+' + fmt(value), tmpV.set(c.x, 5 + tiers.length, c.z), '#ffe36b', 64, 1.5);
      if (tiers.length > 1) hud.float(`COMBO x${tiers.length}`, tmpV.set(c.x, 7.5 + tiers.length, c.z), '#7ff3ff', 40, 1.4);
      requestShake(0.25); lib.haptics.play('success');
      burst(pb.frame.x, 1, pb.frame.z, 24, 0xffd84a, 9);
      if (streak > 0) { const confetti = [0xff4d6d, 0xffd84a, 0x6bff9e, 0x5ad1ff, 0x9b6bff]; for (let j = 0; j < confetti.length; j++) burst(pb.frame.x, 2 + j * 0.12, pb.frame.z, 5, confetti[j], 7, 1.05, 7, 5); }
      if (tiers.length >= 4) offerTowerShare(tiers, 'bank');
      const firstHeist = firstRunGuidance && P.tutorial;
      P.tutorial = false;
      if (firstHeist) hud.banner(msg('banked'), msg('upgrade'), 2.6);
    } else {
      c.total += bankValue(tiers, 1 + P.rebirths * 0.5, S.eggValueScale ?? 1) * c.eff;
    }
    const list = c.carried.slice(); c.carried.length = 0;
    for (let i = 0; i < list.length; i++) {
      const e = list[i], flight = { x: e.mesh.position.x, y: e.mesh.position.y, z: e.mesh.position.z, delay: i * 0.12 };
      placeHome(c.base, e, flight);
    }
    c.squashV += 8;
    if (c.isPlayer) save(true);
  }
  function drawTowerShareCard(tiers, reason) {
    const canvas = document.createElement('canvas'); canvas.width = 720; canvas.height = 1080;
    const ctx = canvas.getContext('2d'); if (!ctx) return canvas;
    const sky = ctx.createLinearGradient(0, 0, 0, 1080); sky.addColorStop(0, '#173b77'); sky.addColorStop(0.52, '#6bb7e8'); sky.addColorStop(1, '#dff8ff');
    ctx.fillStyle = sky; ctx.fillRect(0, 0, 720, 1080);
    // Aurora curtains and winter stars.
    for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(-40, 250 + i * 24); ctx.bezierCurveTo(120, 40 + i * 22, 430, 340 - i * 18, 770, 80 + i * 30); ctx.strokeStyle = ['rgba(76,255,211,.35)','rgba(103,192,255,.32)','rgba(196,122,255,.3)'][i]; ctx.lineWidth = 28 - i * 5; ctx.shadowColor = ctx.strokeStyle; ctx.shadowBlur = 24; ctx.stroke(); }
    ctx.shadowBlur = 0;
    for (let i = 0; i < 48; i++) { const x = (i * 137 + 31) % 720, y = (i * 89 + 41) % 610; ctx.fillStyle = i % 3 ? 'rgba(255,255,255,.7)' : 'rgba(140,250,255,.9)'; ctx.beginPath(); ctx.arc(x, y, i % 4 === 0 ? 3 : 1.7, 0, Math.PI * 2); ctx.fill(); }
    // Snowbank and bank ring.
    ctx.fillStyle = '#f8fdff'; ctx.beginPath(); ctx.ellipse(360, 920, 390, 210, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(255,211,76,.8)'; ctx.lineWidth = 13; ctx.beginPath(); ctx.ellipse(360, 880, 250, 62, 0, 0, Math.PI * 2); ctx.stroke();
    // Egg tower sits behind the runner; every rarity gets its own luminous hue.
    const shown = tiers.slice(0, 6), hex = (n) => `#${Number(n).toString(16).padStart(6, '0')}`;
    for (let i = 0; i < shown.length; i++) {
      const tier = shown[i], x = 360 + Math.sin(i * 0.72) * i * 12 + (i > 2 ? (i - 2) * 5 : 0), y = 540 - i * 80, w = 76, h = 96;
      ctx.save(); ctx.translate(x, y); ctx.rotate(Math.sin(i + shown.length) * (0.08 + i * 0.018)); ctx.shadowColor = hex(TIERS[tier].color); ctx.shadowBlur = 30;
      const eggGrad = ctx.createLinearGradient(-w * .5, -h * .4, w * .5, h * .45); eggGrad.addColorStop(0, '#ffffff'); eggGrad.addColorStop(.32, hex(TIERS[tier].color)); eggGrad.addColorStop(1, '#365188');
      ctx.fillStyle = eggGrad; ctx.beginPath(); ctx.ellipse(0, 0, w * .44, h * .49, 0, 0, Math.PI * 2); ctx.fill();
      ctx.save(); ctx.beginPath(); ctx.ellipse(0, 0, w * .44, h * .49, 0, 0, Math.PI * 2); ctx.clip();
      if (tier === 2 || tier === 5) { ctx.globalAlpha = .72; ctx.fillStyle = tier === 5 ? '#fff' : '#ff607b'; for (let b = -2; b <= 2; b++) { ctx.save(); ctx.rotate(-.45); ctx.fillRect(-w, b * 25 - 5, w * 2, 9); ctx.restore(); } }
      ctx.globalAlpha = .55; ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.ellipse(-w * .17, -h * .2, w * .1, h * .17, -.3, 0, Math.PI * 2); ctx.fill(); ctx.restore(); ctx.restore();
    }
    // Chunky runner silhouette with the game's red jacket and winter cap.
    const jacket = hex(W.bases[0].def.jacket);
    ctx.fillStyle = 'rgba(34,63,110,.2)'; ctx.beginPath(); ctx.ellipse(360, 895, 112, 28, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#26385e'; ctx.beginPath(); ctx.roundRect ? ctx.roundRect(303, 870, 44, 105, 17) : ctx.rect(303, 870, 44, 105); ctx.fill();
    ctx.beginPath(); ctx.roundRect ? ctx.roundRect(373, 870, 44, 105, 17) : ctx.rect(373, 870, 44, 105); ctx.fill();
    const coat = ctx.createLinearGradient(285, 690, 430, 850); coat.addColorStop(0, '#ff6579'); coat.addColorStop(1, jacket);
    ctx.fillStyle = coat; ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(270, 725, 180, 190, 40); else ctx.rect(270, 680, 180, 190); ctx.fill();
    ctx.fillStyle = '#ffd0a8'; ctx.beginPath(); ctx.ellipse(360, 687, 62, 72, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#26385e'; ctx.beginPath(); ctx.ellipse(360, 633, 68, 33, 0, Math.PI, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.ellipse(360, 611, 54, 22, -.06, Math.PI, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#23314e'; ctx.beginPath(); ctx.arc(340, 690, 6, 0, Math.PI * 2); ctx.arc(380, 690, 6, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#a84c55'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(360, 702, 17, .15, Math.PI - .15); ctx.stroke();
    // Brand and a compact, non-verbal rarity bar.
    ctx.direction = locale === 'ar' ? 'rtl' : 'ltr'; ctx.textAlign = 'center'; ctx.shadowColor = 'rgba(9,29,72,.4)'; ctx.shadowBlur = 12;
    ctx.fillStyle = '#a5fbff'; ctx.font = 'bold 58px system-ui,sans-serif'; ctx.fillText('AURORA', 360, 105);
    ctx.fillStyle = '#ffe36b'; ctx.font = 'bold 52px system-ui,sans-serif'; ctx.fillText('HEIST', 360, 165);
    ctx.shadowBlur = 0; ctx.fillStyle = 'rgba(23,45,82,.88)'; ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(95, 976, 530, 68, 30); else ctx.rect(95, 976, 530, 68); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.font = 'bold 29px system-ui,sans-serif'; ctx.fillText(msg('shareBadge', shown.length), 360, 1020);
    return canvas;
  }
  function offerTowerShare(tiers, reason) {
    const snapshot = tiers.length >= 4 ? tiers.slice(0, 6) : (lastTowerTiers.length >= 4 ? lastTowerTiers.slice(0, 6) : [0, 1, 2, 3]);
    lastTowerTiers = snapshot.slice();
    hud.showShare(msg('share'), () => {
      const image = drawTowerShareCard(snapshot, reason);
      const description = reason === 'rebirth' ? msg('shareRebirth') : msg('shareBank', snapshot.length);
      return lib.share({ title: msg('shareTitle'), description, text: description });
    }, locale, 14);
  }

  let streak = -1, lastBankT = -99;

  // ---------- Rebirth ----------
  let modalOpen = false, rebirthDeclined = false;
  function askRebirth() {
    modalOpen = true;
    const nextMult = (1 + 0.5 * (P.rebirths + 1)) / (1 + 0.5 * P.rebirths);
    const m = hud.modal(`<h2>🏰 Rebirth?</h2><p>Coins &amp; upgrades reset.</p><p>Home becomes an Ice Castle and coins x${(1 + 0.5 * (P.rebirths + 1)).toFixed(1)} forever!</p><div class="ah-row"><button class="ah-cbtn ah-no ah-o">✕</button><button class="ah-cbtn ah-yes ah-o">✓</button></div>`);
    void nextMult;
    m.querySelector('.ah-no').onclick = () => { m.remove(); modalOpen = false; rebirthDeclined = true; };
    m.querySelector('.ah-yes').onclick = () => {
      m.remove(); modalOpen = false; rebirthDeclined = true;
      const rebirthTower = player.carried.length >= 4 ? player.carried.map((e) => e.tier) : lastTowerTiers.length >= 4 ? lastTowerTiers.slice() : pb.slots.filter((s) => s.egg).map((s) => s.egg.tier);
      if (rebirthTower.length < 4) rebirthTower.splice(0, rebirthTower.length, 0, 1, 2, 3);
      P.rebirths++; P.coins = 0; P.speed = 0; P.capacity = 0; P.turret = 0;
      for (const k in pads) pads[k].paid = 0;
      for (const s of pb.slots) if (s.egg) { removeEgg(s.egg); s.egg = null; }
      setBaseLevel(THREE, pb, P.rebirths); rebuildTurrets();
      hud.banner('🏰 REBIRTH!', `Coins x${(1 + 0.5 * P.rebirths).toFixed(1)}`, 3);
      offerTowerShare(rebirthTower, 'rebirth');
      visualFlash('#bff6ff', 0.8); sfx.mythic(); requestShake(0.8); lib.haptics.play('success');
      burst(pb.home.position.x, 4, pb.home.position.z, 60, 0x7ff3ff, 12, 1.2);
      save(true); submitScore();
    };
  }

  // ---------- Help ----------
  hud.el.help.addEventListener('click', () => {
    if (modalOpen) return; modalOpen = true;
    const m = hud.modal(`<h2>How to Heist</h2><ul class="ah-help"><li>🕹️ Drag to run</li><li>🥚 Touch eggs to stack them</li><li>⚠️ ${msg('helpStack')}</li><li>🏠 ${msg('bankRing')}</li><li>❄️ Freeze guards &amp; rivals</li><li>💨 Dash away</li><li>⚡🥚🎯 Stand on pads to upgrade</li><li>🐣 Rare+ eggs hatch pets</li></ul><div class="ah-row"><button class="ah-cbtn ah-yes ah-o ah-pref mus" aria-pressed="${P.prefs.music}"></button><button class="ah-cbtn ah-yes ah-o ah-pref snow" aria-pressed="${P.prefs.snowfall}"></button></div><div class="ah-row"><button class="ah-cbtn ah-yes ah-o ah-pref motion" aria-pressed="${P.prefs.reduceMotion}"></button><button class="ah-cbtn ah-yes ah-o ah-pref ok">${msg('done')}</button></div>`);
    const refreshPrefs = () => {
      const mus = m.querySelector('.mus'), snow = m.querySelector('.snow'), motion = m.querySelector('.motion');
      mus.textContent = msg('music', P.prefs.music); mus.setAttribute('aria-pressed', String(P.prefs.music));
      snow.textContent = msg('snow', P.prefs.snowfall); snow.setAttribute('aria-pressed', String(P.prefs.snowfall));
      motion.textContent = msg('shake', P.prefs.reduceMotion); motion.setAttribute('aria-pressed', String(P.prefs.reduceMotion));
    };
    m.dir = locale === 'ar' ? 'rtl' : 'ltr'; m.lang = locale;
    refreshPrefs();
    m.querySelector('.ok').onclick = () => { m.remove(); modalOpen = false; };
    m.querySelector('.mus').onclick = () => { P.prefs.music = !P.prefs.music; setMusic(null, P.prefs.music); save(true); refreshPrefs(); };
    m.querySelector('.snow').onclick = () => { P.prefs.snowfall = !P.prefs.snowfall; W.setSnowfall(P.prefs.snowfall); save(true); refreshPrefs(); };
    m.querySelector('.motion').onclick = () => { P.prefs.reduceMotion = !P.prefs.reduceMotion; if (P.prefs.reduceMotion) shake = 0; save(true); refreshPrefs(); };
  });

  // ---------- Buttons ----------
  const press = (btn, fn) => btn.addEventListener('pointerdown', (e) => { e.stopPropagation(); e.preventDefault(); btn.classList.add('p'); fn(); setTimeout(() => btn.classList.remove('p'), 120); });
  press(hud.el.dash, () => { input.dash = true; });
  press(hud.el.thr, () => { input.throw = true; });
  // a tap made while another finger is down gets no click from the browser: replay it for buttons
  let tapBtn = null, tapX = 0, tapY = 0;
  root.addEventListener('pointerdown', (e) => { tapBtn = !e.isPrimary && e.pointerType === 'touch' && e.target.closest ? e.target.closest('button, .ah-help-b') : null; tapX = e.clientX; tapY = e.clientY; }, true);
  root.addEventListener('pointerup', (e) => {
    const b = tapBtn; tapBtn = null;
    if (!b || e.isPrimary || Math.hypot(e.clientX - tapX, e.clientY - tapY) > 24) return;
    const t = document.elementFromPoint(e.clientX, e.clientY); if (t && b.contains(t)) b.click();
  }, true);

  // ---------- Title screen ----------
  const title = hud.screen(`<div class="ah-logo ah-o"><b>AURORA</b><span>HEIST</span><small>SNATCH · STACK · ESCAPE</small></div><button class="ah-play ah-o">▶ PLAY</button>`);
  hud.hud.style.opacity = '0';
  title.querySelector('.ah-play').addEventListener('pointerdown', (e) => {
    e.stopPropagation();
    initAudio();
    const mu = lib.getAsset?.('music');
    setMusic(mu?.url, P.prefs.music);
    title.classList.add('hide'); setTimeout(() => title.remove(), 450);
    running = true; introT = 0;
    introStart = { px: camera.position.x, py: camera.position.y, pz: camera.position.z, lx: 0, ly: 3, lz: 0 };
    lib.haptics.play('tap');
  });

  let introT = INTRO_DUR, introStart = null, hudShown = false;
  let playT = 0, frenzyOn = false, lastEventIdx = 0;
  const mythicNest = nests.find((n) => n.tier === 5);
  function startFrenzy() {
    frenzyOn = true;
    if (mythicNest && !mythicNest.egg) { spawnNestEgg(mythicNest); }
    if (mythicNest?.egg) { mythicNest.egg.pop = 1; burst(mythicNest.x, 2, mythicNest.z, 50, 0xff66ff, 12, 1.2); }
    hud.eventBanner('❄️ BLIZZARD AURORA ❄️<small>🌈 MYTHIC EGG · ⚡ FRENZY</small>', 3.4);
    visualFlash('#d6b8ff', 0.7); sfx.blizzard(); requestShake(0.6);
    lib.haptics.play([{ intensity: 0.8, sharpness: 0.3, duration: 120 }, { delay: 80, intensity: 1, sharpness: 0.6 }]);
    W.weather.snow = 3.2; W.weather.aurora = 2.2;
  }
  function endFrenzy() {
    frenzyOn = false; W.weather.snow = 1; W.weather.aurora = 1;
  }
  const FOUNTAIN_POSE = { px: 9, py: 19, pz: 30, lx: 0, ly: 6, lz: 0 };

  // ---------- Update helpers ----------
  function onIcePatch(x, z) { return cfg.world.icePatches.some((p) => (p.x - x) ** 2 + (p.z - z) ** 2 < p.r * p.r); }
  function inSnow(x, z) { return cfg.world.snowZones.some((p) => (p.x - x) ** 2 + (p.z - z) ** 2 < p.r * p.r); }
  const carriedTiers = (c) => c.carried.map((e) => e.tier);
  function carriedAlert(c) {
    const items = c.carried; if (!items.length) return 0;
    let weight = 0, top = 0;
    for (const e of items) { const t = e.tier; weight += TIERS[t].weight; if (t > top) top = t; }
    return Math.min(1, 0.25 + weight * 0.08 + top * 0.08);
  }

  function moveChar(c, dirX, dirZ, speed, dt) {
    if (c.stun > 0) { c.stun -= dt; c.vx *= Math.pow(0.02, dt); c.vz *= Math.pow(0.02, dt); }
    else if (c.frozen > 0) { c.vx = 0; c.vz = 0; }
    else {
      c.onIce = onIcePatch(c.x, c.z);
      const top = speed * (c.onIce ? iceBoost(c.isPlayer ? P.speed : 1) : 1);
      let tx = dirX * top, tz = dirZ * top;
      if (c.dashT > 0) { c.dashT -= dt; const fx = Math.sin(c.yaw), fz = Math.cos(c.yaw); tx = fx * speed * 2.6; tz = fz * speed * 2.6; }
      const acc = c.onIce ? 2.5 : 14;
      const k = 1 - Math.exp(-acc * dt);
      c.vx += (tx - c.vx) * k; c.vz += (tz - c.vz) * k;
      if (c.onIce && Math.hypot(c.vx, c.vz) > 4 && Math.random() < dt * 20) burst(c.x, 0.2, c.z, 1, 0xd8fbff, 2, 0.4, 0.6, 4);
    }
    c.x += c.vx * dt; c.z += c.vz * dt;
    resolveCollisions(c, 0.7, W.colliders, ISLAND_R - 1);
    const sp = Math.hypot(c.vx, c.vz);
    if (sp > 0.5 && c.frozen <= 0 && c.stun <= 0) c.yaw += angleDiff(c.yaw, Math.atan2(c.vx, c.vz)) * Math.min(1, dt * 14);
    c.walk += sp * dt * 1.6;
    // footprints
    if (sp > 1 && inSnow(c.x, c.z)) { c.stepT -= dt; if (c.stepT <= 0) { c.stepT = 0.22; c.stepSide *= -1; footprint(c.x, c.z, c.yaw, c.stepSide); } }
    return sp;
  }

  function animateRig(m, walk, sp, squash, frozen) {
    const u = m.userData;
    if (frozen) return;
    const sw = Math.sin(walk) * Math.min(1, sp / 6);
    if (u.legBatch) {
      const a = u.legAnchors || [[-0.24, 0.65, 0], [0.24, 0.65, 0]], [l, r] = a;
      updateTwoLimbBatch(u.legBatch, u.legDummy, l[0], l[1], l[2], sw * 0.8, 0, 0, r[0], r[1], r[2], -sw * 0.8, 0, 0);
    }
    if (u.armBatch && !u.snowman) {
      const a = u.armAnchors || [[-0.65, 1.55, 0], [0.65, 1.55, 0]], [l, r] = a;
      const throwPose = u.throwT > 0 ? -2.6 * Math.min(1, u.throwT / 0.1) : sw * 0.7;
      updateTwoLimbBatch(u.armBatch, u.armDummy, l[0], l[1], l[2], -sw * 0.7, 0, 0, r[0], r[1], r[2], throwPose, 0, 0);
    }
    if (u.snowman) { u.rig.rotation.z = Math.sin(walk * 0.8) * 0.12 * Math.min(1, sp / 4); }
    const bob = Math.abs(Math.sin(walk)) * 0.18 * Math.min(1, sp / 6);
    u.rig.position.y = bob;
    u.rig.scale.set(1 - squash * 0.5, 1 + squash, 1 - squash * 0.5);
  }

  let stackSparkT = 0, rainbowTrailI = 0;
  const rainbowTrailColors = [0xff4d6d, 0xff9b32, 0xffe36b, 0x6bff9e, 0x5ad1ff, 0x9b6bff];
  function updateStack(c, dt) {
    let px = c.x - Math.sin(c.yaw) * 0.75, pz = c.z - Math.cos(c.yaw) * 0.75;
    const baseY = 1.75 + c.mesh.position.y + c.mesh.userData.rig.position.y + (c.mesh.userData.rig.scale.y - 1) * 1.6;
    const turnRate = dt > 1e-5 ? angleDiff(c.lastYaw, c.yaw) / dt : 0;
    c.lastYaw = c.yaw;
    c.carried.forEach((e, i) => {
      [e.sx, e.svx] = springStepStable(e.sx, e.svx, px, 105 - i * 7, 9.2, dt);
      [e.sz, e.svz] = springStepStable(e.sz, e.svz, pz, 105 - i * 7, 9.2, dt);
      const ox = e.sx - px, oz = e.sz - pz; const d = Math.hypot(ox, oz);
      if (d > 0.85) { e.sx = px + ox / d * 0.85; e.sz = pz + oz / d * 0.85; }
      // Vertical spring lags behind dash-hops; angular inertia tips each egg outwards on turns.
      const targetY = baseY + i * 1.02;
      [e.sy, e.svy] = springStepStable(e.sy, e.svy, targetY, 92 - i * 5, 8.5, dt);
      const wobble = 1 + i * 0.18, maxLean = 0.46 + i * 0.055;
      [e.leanZ, e.lvz] = springStepStable(e.leanZ, e.lvz, THREE.MathUtils.clamp(-turnRate * (0.055 + i * 0.012), -maxLean, maxLean), 42 - i * 2, 8, dt);
      [e.leanX, e.lvx] = springStepStable(e.leanX, e.lvx, THREE.MathUtils.clamp(-c.hopV * (0.035 + i * 0.007), -0.32 - i * 0.025, 0.32 + i * 0.025), 34 - i * 1.2, 7.5, dt);
      e.mesh.position.set(e.sx, e.sy, e.sz);
      e.mesh.rotation.set(e.leanX + (e.sz - pz) * 0.28, c.yaw + Math.sin(time * (12 + i * 0.7) + i) * (0.035 + i * 0.012), e.leanZ * wobble - (e.sx - px) * 0.28);
      e.mesh.scale.set(0.85, 0.85 + Math.sin(time * (15 + i) + i) * (0.025 + i * 0.004), 0.85);
      px = e.sx; pz = e.sz;
    });
    if (c.isPlayer) {
      if (!c.carried.length) stackSparkT = 0;
      else {
        stackSparkT -= dt;
        if (stackSparkT <= 0) {
          const top = c.carried[c.carried.length - 1], mythic = top.tier === 5;
          stackSparkT = mythic ? 0.085 : c.carried.length >= 3 ? 0.18 : 0.42;
          const color = mythic ? rainbowTrailColors[rainbowTrailI++ % rainbowTrailColors.length] : TIERS[top.tier].color;
          burst(top.sx, top.sy + 0.55, top.sz, mythic ? 2 : 1, color, mythic ? 1.5 : 1.1, 0.42, 7, 2.5);
        }
      }
    }
  }

  // ---------- Rival AI ----------
  function rivalThink(r) {
    const ai = r.ai;
    const cap = r.cap;
    const maxTier = frenzyOn ? 5 : Math.min(5, 1 + Math.floor((time + r.eff * 40) / 45));
    if (r.carried.length >= cap) { ai.target = { kind: 'bank' }; return; }
    let best = null, bestS = 0;
    const consider = (e, x, z, mulS) => {
      const d = dist(r.x, r.z, x, z);
      const s = Math.pow(TIERS[e.tier].value, 0.55) / (d + 8) * mulS;
      if (s > bestS) { bestS = s; best = { kind: 'egg', egg: e }; }
    };
    for (const e of eggs) {
      if (e.state === 'nest' && e.tier <= maxTier) consider(e, e.x, e.z, 1);
      else if (e.state === 'loose') consider(e, e.x, e.z, 1.6);
      else if (e.state === 'home' && e.homeBase !== r.base) consider(e, e.x, e.z, e.homeBase === pb ? 0.55 : 0.25);
    }
    if (r.carried.length > 0) {
      const dHome = dist(r.x, r.z, r.base.frame.x, r.base.frame.z);
      if (!best || bestS < 0.25 + r.carried.length * 0.15 || dHome < 12) { ai.target = { kind: 'bank' }; return; }
    }
    ai.target = best || { kind: 'wander', x: (Math.random() - 0.5) * 40, z: (Math.random() - 0.5) * 40 };
  }
  function updateRival(r, dt) {
    const ai = r.ai;
    ai.think -= dt;
    if (ai.think <= 0 || !ai.target || (ai.target.kind === 'egg' && ai.target.egg.state === 'carried')) { ai.think = 0.6 + Math.random() * 0.4; rivalThink(r); }
    let tx = r.x, tz = r.z;
    const t = ai.target;
    if (t.kind === 'bank') { tx = r.base.frame.x; tz = r.base.frame.z; }
    else if (t.kind === 'egg') { tx = t.egg.x; tz = t.egg.z; }
    else { tx = t.x; tz = t.z; }
    const d = dirTo(r.x, r.z, tx, tz, ai.dir);
    let mx = d.x, mz = d.z;
    // avoid nearby guards when carrying
    if (r.carried.length) for (const g of guards) {
      if (g.frozen > 0) continue;
      const gd = dist(r.x, r.z, g.x, g.z);
      if (gd < 6) { const a = dirTo(g.x, g.z, r.x, r.z, ai.avoidDir); mx += a.x * (6 - gd) * 0.25; mz += a.z * (6 - gd) * 0.25; }
    }
    if (ai.sideT > 0) { ai.sideT -= dt; mx += -d.z * ai.side; mz += d.x * ai.side; }
    const ml = Math.hypot(mx, mz) || 1; mx /= ml; mz /= ml;
    if (d.d < 0.6) { mx = 0; mz = 0; if (t.kind === 'wander') ai.think = 0; }
    const sp = moveSpeed((S.playerSpeed ?? 9) * 0.82, 1, carriedTiers(r)) * (frenzyOn ? FRENZY_RIVAL : 1);
    moveChar(r, mx, mz, sp, dt);
    // stuck detection
    ai.stuckT += dt;
    if (ai.stuckT > 0.5) {
      if (dist(r.x, r.z, ai.lastX, ai.lastZ) < 0.8 && d.d > 2 && r.frozen <= 0 && r.stun <= 0) { ai.side = Math.random() < 0.5 ? -1.5 : 1.5; ai.sideT = 0.8; }
      ai.stuckT = 0; ai.lastX = r.x; ai.lastZ = r.z;
    }
  }

  // ---------- Guards ----------
  function updateGuard(g, dt) {
    if (g.frozen > 0) { g.frozen -= dt; if (g.frozen <= 0) unfreeze(g); g.state = 'patrol'; g.target = null; return 0; }
    if (g.stun > 0) { g.stun -= dt; return 0; }
    g.catchCd -= dt;
    const gs = (S.guardSpeed ?? 7) * g.mul * (frenzyOn ? FRENZY_GUARD : 1);
    // who is inside the vision cone?
    let seen = null, sd = Infinity;
    if (g.catchCd <= 0) for (const c of chars) {
      if (c.frozen > 0 || (!c.isPlayer && !c.carried.length)) continue;
      if (dist(g.hx, g.hz, c.x, c.z) > 20) continue;
      const range = coneRange(carriedAlert(c));
      if (inVisionCone(g.x, g.z, g.yaw, c.x, c.z, range)) { const d = dist(g.x, g.z, c.x, c.z); if (d < sd) { sd = d; seen = c; } }
    }
    if (g.state === 'patrol' && seen) g.target = seen;
    const t = g.target;
    const inRange = !!t && t.frozen <= 0 && (t.isPlayer || t.carried.length > 0) && dist(g.hx, g.hz, t.x, t.z) < 24 &&
      dist(g.x, g.z, t.x, t.z) < coneRange(carriedAlert(t)) * 1.6;
    const r = stepGuardState(g.state, g.timer, !!seen, g.state === 'patrol' ? !!seen : inRange, dt);
    g.state = r.state; g.timer = r.timer;
    if (r.event === 'spotted') {
      g.pop = 1;
      if (g.target === player) { sfx.whistle(); lib.haptics.play('warning'); }
    }
    if (r.event === 'chase' && g.target === player) sfx.alert();
    if (r.event === 'lost') { g.target = null; g.pause = 1.2; g.pauseYaw = g.yaw; }

    let tx = g.x, tz = g.z, speed = 0;
    if (g.state === 'alert' && g.target) {
      // freeze in place, snap to face the intruder, little startled hop
      g.yaw += angleDiff(g.yaw, Math.atan2(g.target.x - g.x, g.target.z - g.z)) * Math.min(1, dt * 14);
    } else if (g.state === 'chase' && g.target) {
      tx = g.target.x; tz = g.target.z; speed = gs;
    } else {
      if (g.pause > 0) {
        g.pause -= dt; g.look += dt;
        g.yaw = g.pauseYaw + Math.sin(g.look * 1.8) * 0.9; // scan left/right
      } else {
        g.wanderT -= dt;
        if (g.wanderT <= 0 || dist(g.x, g.z, g.wx, g.wz) < 0.5) {
          if (g.wanderT > 0) { g.pause = 1.2 + Math.random(); g.pauseYaw = g.yaw; }
          g.wanderT = 3 + Math.random() * 2; const a = Math.random() * Math.PI * 2, rr = 1.5 + Math.random() * 4;
          g.wx = g.hx + Math.cos(a) * rr; g.wz = g.hz + Math.sin(a) * rr;
        }
        tx = g.wx; tz = g.wz; speed = gs * 0.35;
      }
    }
    const d = dirTo(g.x, g.z, tx, tz, g.dir);
    const step = Math.min(d.d, speed * dt);
    g.x += d.x * step; g.z += d.z * step;
    resolveCollisions(g, 0.8, W.colliders, ISLAND_R - 1);
    if (speed > 0 && d.d > 0.05) g.yaw += angleDiff(g.yaw, Math.atan2(d.x, d.z)) * Math.min(1, dt * 10);
    // catch
    if (g.state === 'chase' && g.target && dist(g.x, g.z, g.target.x, g.target.z) < 1.5) {
      const c = g.target;
      if (c.isPlayer && c.shield > 0) {
        const a = dirTo(c.x, c.z, g.x, g.z, g.catchDir); g.x += a.x * 2.5; g.z += a.z * 2.5; g.stun = 1.2; g.catchCd = 1.5;
        burst(g.x, 1.5, g.z, 12, 0x9feaff, 6); sfx.shield();
      } else {
        const had = c.carried.length;
        if (had) spill(c, g.x, g.z);
        else { const a = dirTo(g.x, g.z, c.x, c.z, g.catchDir); c.vx = a.x * 12; c.vz = a.z * 12; c.stun = 0.6; }
        g.catchCd = 2.2; g.state = 'patrol'; g.target = null; g.pause = 1; g.pauseYaw = g.yaw;
        if (c.isPlayer) { sfx.caught(); lib.haptics.play('error'); requestShake(0.5); hud.float('BUSTED!', tmpV.set(c.x, 4, c.z), '#ff5a7a', 52); }
      }
    }
    return step / Math.max(dt, 1e-4);
  }

  function updateGuardVisuals(g, dt) {
    const frozen = g.frozen > 0;
    g.cone.visible = !frozen && g.stun <= 0;
    g.cone.position.x = g.renderX ?? g.x; g.cone.position.z = g.renderZ ?? g.z; g.cone.rotation.y = g.yaw;
    g.cone.scale.setScalar(coneRange(carriedAlert(player)));
    const hot = g.state !== 'patrol';
    const flick = g.state === 'alert' ? 0.5 + Math.abs(Math.sin(time * 20)) * 0.5 : 1;
    g.fill.material.opacity = (hot ? 0.38 : 0.2) * flick;
    g.edge.material.opacity = hot ? 0.95 : 0.6;
    g.fill.material.color.setHex(g.catchCd > 0 ? 0xffa0a0 : 0xff2a4a);
    // "!" above the guard
    g.pop = Math.max(0, g.pop - dt * 3);
    g.bang.visible = hot && !frozen;
    if (g.bang.visible) {
      const h = g.kind === 'snowman' ? 4.9 : 3.3;
      g.bang.position.set(g.renderX ?? g.x, h + Math.abs(Math.sin(time * 9)) * 0.25, g.renderZ ?? g.z);
      g.bang.scale.setScalar(1.5 + Math.sin(g.pop * Math.PI) * 1.0);
    }
    if (g.state === 'alert') g.mesh.userData.rig.position.y = Math.max(g.mesh.userData.rig.position.y, Math.sin(Math.min(1, (0.6 - g.timer) / 0.25) * Math.PI) * 0.5);
  }

  // ---------- Main update ----------
  const hint = { show: true };
  const guideTargetScratch = { kind: 'egg', x: 0, z: 0, egg: null }, guideDir = {}, guideHome = { x: pb.frame.x, z: pb.frame.z };
  let lastAlert = false;
  let padHaptic = false;

  function update(dt) {
    time += dt;
    if (bankShockT >= 0) {
      bankShockT += dt; const u = Math.min(1, bankShockT / 0.62);
      bankShockwave.scale.setScalar(0.15 + u * 4.4); bankShockwave.material.opacity = (1 - u) * 0.82;
      if (u >= 1) { bankShockT = -1; bankShockwave.visible = false; }
    }
    hudAccumulator += dt; const hudDue = hudAccumulator >= 0.2; if (hudDue) hudAccumulator %= 0.2;
    for (const f of W.animated) f(time, dt);
    // nests respawn
    for (const n of nests) {
      if (!n.egg) { n.timer -= dt; if (n.timer <= 0) spawnNestEgg(n); }
      if (n.glowBatch) n.glowBatch.setColorAt(n.glowIndex, nestGlowTint.setScalar(n.egg ? 0.72 + Math.sin(time * 3 + n.i) * 0.25 : 0.29));
    }
    if (!running) { idleCam(dt); return; }
    // --- player ---
    const intro = introT < INTRO_DUR;
    if (intro) { introT += dt; input.dash = false; input.throw = false; }
    if (!intro && !hudShown) {
      hudShown = true; hud.hud.style.transition = 'opacity .4s'; hud.hud.style.opacity = '1';
      if (firstRunGuidance) hud.banner(msg('grab'), msg('followBlue'), 2.2);
    }
    const inp = intro ? { x: 0, z: 0 } : input.read();
    const pTiers = carriedTiers(player);
    const cap = capacityFor(P.capacity);
    if (!intro) playT += dt;
    const ev = eventPhase(playT);
    if (ev.active && !frenzyOn && ev.index !== lastEventIdx) { lastEventIdx = ev.index; startFrenzy(); }
    else if (!ev.active && frenzyOn) endFrenzy();
    hud.setChip(frenzyOn ? `⚡ ${Math.ceil(ev.remaining)}` : `🌈 ${Math.floor(ev.nextIn / 60)}:${String(Math.floor(ev.nextIn % 60)).padStart(2, '0')}`, frenzyOn);
    const speed = moveSpeed(S.playerSpeed ?? 9, P.speed, pTiers) * (frenzyOn ? FRENZY_PLAYER : 1);
    player.dashCd -= dt; player.throwCd -= dt;
    if (input.dash) { input.dash = false; if (player.dashCd <= 0 && player.frozen <= 0 && player.stun <= 0) { player.dashCd = 2.2; player.dashT = 0.28; sfx.dash(); burst(player.x, 0.5, player.z, 10, 0xffffff, 4, 0.5); player.squashV -= 5; lib.haptics.play({ intensity: 0.5, sharpness: 0.6 }); } }
    if (input.throw) {
      input.throw = false;
      if (player.throwCd <= 0 && player.stun <= 0) {
        player.throwCd = 1.1;
        let best = null, bd = 18;
        for (const g of guards) { if (g.frozen > 0) continue; const d = dist(player.x, player.z, g.x, g.z); const w = g.state === 'chase' ? d * 0.6 : d; if (w < bd) { bd = w; best = g; } }
        for (const r of rivals) { if (r.frozen > 0) continue; const d = dist(player.x, player.z, r.x, r.z); const w = r.carried.length ? d * 0.7 : d; if (w < bd) { bd = w; best = r; } }
        const tx = best ? best.x : player.x + Math.sin(player.yaw) * 10, tz = best ? best.z : player.z + Math.cos(player.yaw) * 10;
        if (best) player.yaw = Math.atan2(tx - player.x, tz - player.z);
        throwBall(player.x, player.z, tx, tz, 'player');
        player.mesh.userData.throwT = 0.18;
      }
    }
    const psp = moveChar(player, inp.x, inp.z, speed, dt);
    // Counter-steal: dashing into a rival knocks their stack loose
    if (player.dashT > 0) for (const r of rivals) {
      if (r.frozen > 0 || r.stun > 0.3) continue;
      if (dist(player.x, player.z, r.x, r.z) < 1.9) { knockLoose(r, player); player.dashT = Math.min(player.dashT, 0.05); }
    }
    if (frenzyOn && psp > 3 && Math.random() < dt * 30) burst(player.x - Math.sin(player.yaw) * 0.8, 0.8 + Math.random(), player.z - Math.cos(player.yaw) * 0.8, 1, Math.random() < 0.5 ? 0x7ff3ff : 0xff66ff, 1.5, 0.45, 0.8, 0);
    if (player.shield > 0) { player.shield -= dt; shieldMesh.visible = player.shield > 1.2 || Math.sin(time * 20) > 0; shieldMesh.scale.setScalar(1 + Math.sin(time * 6) * 0.05); } else shieldMesh.visible = false;

    // pickups: eggs
    for (const c of chars) {
      if (c.frozen > 0 || c.stun > 0) continue;
      const ccap = c.isPlayer ? cap : c.cap;
      if (c.carried.length >= ccap) continue;
      for (const e of eggs) {
        if (e.state === 'carried' || e.state === 'incubating') continue;
        if (e.state === 'home' && e.homeBase === c.base) continue;
        if (e.state === 'loose' && e.t < (c.isPlayer ? 0.2 : 0.9)) continue;
        if (!c.isPlayer && e.state === 'home' && e.homeBase === pb && c.ai.target?.egg !== e) continue;
        if (dist(c.x, c.z, e.x, e.z) < 1.7) { grab(c, e); if (c.carried.length >= ccap) break; }
      }
    }
    // bank
    for (const c of chars) if (c.carried.length && c.frozen <= 0 && dist(c.x, c.z, c.base.frame.x, c.base.frame.z) < 2.9) bank(c);

    // pads
    let draining = false;
    for (const k in pads) {
      const pad = pads[k];
      const on = dist(player.x, player.z, pad.x, pad.z) < 1.9;
      if (on && !pad.wasOn) {
        player.squashV -= 8;
        sfx.pad(); lib.haptics.play('tap');
        burst(pad.x, 0.55, pad.z, 7, PAD_INFO[k][1], 3.5, 0.35, 0.65, 4);
      }
      pad.wasOn = on;
      pad.on = on;
      if (k === 'incubator') {
        if (on && incubator.tier < 0) {
          let bi = -1; player.carried.forEach((e, i) => { if (canIncubate(e.tier) && (bi < 0 || e.tier > player.carried[bi].tier)) bi = i; });
          if (bi >= 0) {
            const e = player.carried.splice(bi, 1)[0];
            releaseEggGlow(e);
            e.state = 'incubating'; incubator.tier = e.tier; incubator.t = 0; incubator.total = hatchTime(e.tier); incubator.egg = e;
            e.mesh.position.set(pad.x, 0.4, pad.z); e.mesh.rotation.set(0, 0, 0); e.mesh.scale.setScalar(1.3);
            sfx.grab(e.tier); lib.haptics.play('tap');
          }
        }
        continue;
      }
      if (k === 'rebirth') {
        const cost = rebirthCost(P.rebirths);
        if (on && P.coins >= cost && !modalOpen && !rebirthDeclined) askRebirth();
        if (!on) rebirthDeclined = false;
        continue;
      }
      const lvl = P[k], cost = upgradeCost(k, lvl);
      if (on && isFinite(cost) && P.coins > 0) {
        const amt = Math.min(P.coins, padFlowRate(cost) * dt, cost - pad.paid);
        P.coins -= amt; pad.paid += amt; draining = true;
        if (Math.random() < dt * 25) { const c = acquireCoin(); if (c) { c.x = c.fromX = player.x; c.y = c.fromY = 2.5; c.z = c.fromZ = player.z; c.t = 0; c.value = 0; c.spin = 12; c.rx = c.ry = c.rz = 0; c.pad = pad; } }
        if (pad.paid >= cost - 0.01) {
          pad.paid = 0; P[k]++;
          sfx.upgrade(); lib.haptics.play('success');
          burst(pad.x, 1, pad.z, 30, PAD_INFO[k][1], 9);
          hud.float(`${PAD_INFO[k][0]} LV ${P[k]}!`, tmpV.set(pad.x, 3, pad.z), '#ffffff', 48, 1.4);
          player.squashV += 8;
          if (k === 'turret') rebuildTurrets();
          save(true);
        }
      }
    }
    updatePadInstances();
    if (draining !== padHaptic) { padHaptic = draining; if (draining) lib.haptics.start({ intensity: 0.25, sharpness: 0.8 }); else lib.haptics.stop(); }
    // incubator
    if (incubator.tier >= 0) {
      incubator.t += dt;
      const e = incubator.egg; const k = incubator.t / incubator.total;
      e.mesh.rotation.z = Math.sin(time * (8 + k * 20)) * 0.15 * (0.3 + k);
      e.mesh.position.y = 0.4 + Math.abs(Math.sin(time * 6)) * 0.2 * k;
      if (incubator.t >= incubator.total) {
        const tier = incubator.tier;
        removeEgg(e); incubator.tier = -1; incubator.egg = null;
        P.pets = addPet(P.pets, tier); rebuildPets(); player.squashV -= 12; player.hopV = Math.max(player.hopV, 2.6);
        const pet = PETS[tier];
        hud.banner(`${PET_ICON[pet.kind]} ${pet.name}!`, `+${Math.round(pet.bonus * 100)}% coins`, 2.6);
        sfx.hatch(); lib.haptics.play('success');
        burst(pads.incubator.x, 1, pads.incubator.z, 40, 0xffa23a, 9);
        save(true);
      }
    }

    // passive income
    let homeRate = 0;
    for (const slot of pb.slots) if (slot.egg) homeRate += TIERS[slot.egg.tier].value * 0.02;
    const pr = homeRate * mult() * (S.eggValueScale ?? 1);
    P.coins += pr * dt; P.total += pr * dt;
    for (const r of rivals) {
      let rivalRate = 0; for (const slot of r.base.slots) if (slot.egg) rivalRate += TIERS[slot.egg.tier].value * 0.02;
      r.total += rivalRate * (1 + P.rebirths * 0.5) * dt * r.eff;
    }

    // shield pickup
    shieldPick.t -= dt;
    if (!shieldPick.active && shieldPick.t <= 0) { const s = SHIELD_SPOTS[Math.floor(Math.random() * SHIELD_SPOTS.length)]; shieldPick.x = s[0]; shieldPick.z = s[1]; shieldPick.active = true; shieldPick.mesh.visible = true; shieldPick.mesh.position.set(s[0], 0, s[1]); }
    if (shieldPick.active) {
      shieldPick.mesh.rotation.y = time * 2; shieldPick.mesh.position.y = Math.sin(time * 3) * 0.3;
      if (dist(player.x, player.z, shieldPick.x, shieldPick.z) < 1.8) {
        shieldPick.active = false; shieldPick.mesh.visible = false; shieldPick.t = 22; player.shield = 7;
        sfx.shield(); lib.haptics.play('tap'); hud.float('🛡️ SHIELD!', tmpV.set(player.x, 4, player.z), '#7ff3ff', 46);
      }
    }

    // Fixed 30 Hz enemy decision / movement step; interpolate their display at render rate.
    aiAccumulator += dt;
    let aiSteps = 0;
    while (aiAccumulator >= AI_STEP && aiSteps < 4) {
      for (const r of rivals) {
        r.prevX = r.x; r.prevZ = r.z;
        if (r.frozen > 0) { r.frozen -= AI_STEP; if (r.frozen <= 0) unfreeze(r); }
        updateRival(r, AI_STEP);
      }
      for (const g of guards) {
        g.prevX = g.x; g.prevZ = g.z;
        g.lastSpeed = updateGuard(g, AI_STEP);
        g.walk += g.lastSpeed * AI_STEP * 1.8;
      }
      aiAccumulator -= AI_STEP; aiSteps++;
    }
    aiAlpha = Math.min(1, aiAccumulator / AI_STEP);
    let chasingPlayer = false;
    for (const g of guards) {
      g.renderX = g.prevX + (g.x - g.prevX) * aiAlpha; g.renderZ = g.prevZ + (g.z - g.prevZ) * aiAlpha;
      g.mesh.position.set(g.renderX, 0, g.renderZ); g.mesh.rotation.y = g.yaw;
      animateRig(g.mesh, g.walk, g.lastSpeed || 0, 0, g.frozen > 0);
      updateGuardVisuals(g, dt);
      if (g.ice && g.ice.visible) g.ice.scale.setScalar(Math.min(1, g.ice.scale.x + dt * 8));
      if (g.state === 'chase' && g.target === player) chasingPlayer = true;
    }
    // alert overhead icon
    if (chasingPlayer !== lastAlert) { lastAlert = chasingPlayer; hud.el.alert.style.opacity = chasingPlayer ? '1' : '0'; }
    if (chasingPlayer) {
      const s = project(tmpV.set(player.x, 4.6 + player.carried.length * 1.05, player.z));
      hud.el.alert.style.transform = `translate(${s.x}px,${s.y}px) scale(${1 + Math.sin(time * 14) * 0.12})`;
    }

    // turrets
    for (const t of turrets) {
      t.cd -= dt;
      let best = null, bd = 15;
      for (const r of rivals) { if (r.frozen > 0) continue; const d = dist(pb.frame.x, pb.frame.z, r.x, r.z); if (d < bd) { bd = d; best = r; } }
      for (const g of guards) { if (g.frozen > 0 || g.state !== 'chase') continue; const d = dist(pb.frame.x, pb.frame.z, g.x, g.z); if (d < bd) { bd = d; best = g; } }
      if (best) t.head.rotation.y += angleDiff(t.head.rotation.y, Math.atan2(best.x - t.x, best.z - t.z)) * Math.min(1, dt * 8);
      if (best && t.cd <= 0) { t.cd = 1.6; throwBall(t.x, t.z, best.x, best.z, 'turret'); }
    }

    // Snowballs and coin fountain update in pre-warmed instanced pools.
    updateProjectiles(dt);
    updateCoins(dt);

    // characters visuals
    for (const c of chars) {
      [c.squash, c.squashV] = springStepStable(c.squash, c.squashV, 0, 220, 9, dt);
      c.squash = Math.max(-0.35, Math.min(0.35, c.squash));
      if (c.isPlayer && !intro) {
        c.hopV -= 22 * dt; c.hopY += c.hopV * dt;
        if (c.hopY < 0) {
          if (c.airborne) { c.squashV += 13; lib.haptics.play('thud'); burst(c.x, 0.35, c.z, 8, 0xd8fbff, 3.2, 0.35, 0.55, 4); }
          c.hopY = 0; c.hopV = 0; c.airborne = false;
        } else if (c.hopY > 0.04) c.airborne = true;
      }
      const rx = c.isPlayer ? c.x : c.prevX + (c.x - c.prevX) * aiAlpha;
      const rz = c.isPlayer ? c.z : c.prevZ + (c.z - c.prevZ) * aiAlpha;
      c.mesh.position.set(rx, (c.onIce ? 0.05 : 0) + c.hopY, rz); c.mesh.rotation.y = c.yaw;
      const csh = c.mesh.userData.shadow; if (csh) { csh.position.y = 0.02 - c.mesh.position.y; csh.material.opacity = 0.64 * Math.max(0.35, 1 - c.hopY * 0.08); csh.scale.set(0.95 + c.hopY * 0.14, 0.95 + c.hopY * 0.14, 1); }
      const sp = Math.hypot(c.vx, c.vz);
      if (c.isPlayer) c.mesh.userData.throwT = Math.max(0, (c.mesh.userData.throwT || 0) - dt);
      animateRig(c.mesh, c.walk, sp, c.squash, c.frozen > 0);
      if (c.dashT > 0) c.mesh.userData.rig.rotation.x = 0.35; else c.mesh.userData.rig.rotation.x *= 0.85;
      if (c.ice && c.ice.visible) c.ice.scale.setScalar(Math.min(1, c.ice.scale.x + dt * 8));
      updateStack(c, dt);
    }
    // pets follow
    let lx = player.x, lz = player.z;
    pets.forEach((p, i) => {
      const d = dirTo(p.x, p.z, lx, lz, p.dir);
      const want = 1.8;
      if (d.d > want) { const st = (d.d - want) * Math.min(1, dt * 6); p.x += d.x * st; p.z += d.z * st; p.hop += dt * 12; }
      else p.hop += dt * 3;
      const petY = Math.abs(Math.sin(p.hop)) * 0.5;
      p.mesh.position.set(p.x, petY, p.z);
      const psh = p.mesh.userData.shadow; if (psh) { psh.position.y = 0.02 - petY; psh.material.opacity = 0.54 * (1 - petY * 0.5); }
      p.mesh.rotation.y = Math.atan2(lx - p.x, lz - p.z);
      [p.squash, p.squashV] = springStepStable(p.squash, p.squashV, 0, 190, 10, dt);
      const sq = Math.sin(p.hop * 2) * 0.12;
      p.mesh.userData.rig.scale.set(1 - sq * 0.5 - p.squash * 0.5, 1 + sq + p.squash, 1 - sq * 0.5 - p.squash * 0.5);
      lx = p.x; lz = p.z;
    });

    // eggs idle animation & loose physics
    for (let i = eggs.length - 1; i >= 0; i--) {
      const e = eggs[i];
      if (e.pop > 0) e.pop = Math.max(0, e.pop - dt * 3);
      const popS = 1 + Math.sin(e.pop * Math.PI) * 0.4;
      if (e.state === 'nest' || e.state === 'home') {
        if (e.state === 'home' && e.bankAnim) {
          if (e.bankDelay > 0) { e.bankDelay = Math.max(0, e.bankDelay - dt); e.mesh.position.set(e.bankFromX, e.bankFromY, e.bankFromZ); }
          else {
            e.bankT += dt; const u = Math.min(1, e.bankT / 0.34), eased = u * u * (3 - 2 * u);
            e.mesh.position.set(e.bankFromX + (e.x - e.bankFromX) * eased, e.bankFromY + Math.sin(u * Math.PI) * 1.45 + (0.35 - e.bankFromY) * eased, e.bankFromZ + (e.z - e.bankFromZ) * eased);
            e.mesh.rotation.set(Math.sin(u * Math.PI) * 0.18, time * 3 * (1 - u), Math.sin(u * Math.PI) * 0.2);
            if (u >= 1) { e.bankAnim = false; e.pop = 0.75; }
          }
          e.mesh.scale.setScalar(popS);
        } else {
          const hover = e.tier >= 3 ? 0.5 + Math.sin(time * 2 + e.x) * 0.2 : 0;
          e.mesh.position.set(e.x, (e.state === 'home' ? 0.35 : 0.15) + hover, e.z);
          e.mesh.rotation.set(0, time * (e.tier >= 3 ? 1 : 0.3), Math.sin(time * 2 + e.z) * 0.05);
          e.mesh.scale.setScalar(popS);
        }
      } else if (e.state === 'loose') {
        if (e.spillDelay > 0) { e.spillDelay = Math.max(0, e.spillDelay - dt); e.mesh.position.set(e.x, e.y, e.z); e.mesh.rotation.y += dt * 2; }
        else { e.t += dt; e.vy -= 25 * dt; e.x += e.vx * dt; e.z += e.vz * dt; e.y += e.vy * dt; }
        if (e.y < 0.1) { e.y = 0.1; e.vy = Math.abs(e.vy) > 2 ? -e.vy * 0.45 : 0; e.vx *= 0.8; e.vz *= 0.8; }
        const p = resolveCollisions({ x: e.x, z: e.z }, 0.4, W.colliders, ISLAND_R - 2); e.x = p.x; e.z = p.z;
        e.mesh.position.set(e.x, e.y, e.z); e.mesh.rotation.y += dt * 4; e.mesh.rotation.z = 0.4;
        e.mesh.scale.setScalar(e.t > 12 ? Math.max(0.01, 1 - (e.t - 12)) : 1);
        if (e.t > 13) removeEgg(e);
      }
      if (e.tier === 2 && e.state !== 'incubating' && Math.random() < dt * 4) burst(e.mesh.position.x + (Math.random() - 0.5), e.mesh.position.y + 1.2, e.mesh.position.z + (Math.random() - 0.5), 1, 0xffe36b, 1.2, 0.9, 0.7, -1);
      if (e.tier === 5) { e.mesh.userData.body.material.emissive.setHSL((time * 0.3) % 1, 0.8, 0.35); }
      if (e.tier === 1 && e.state !== 'carried') { e.mesh.userData.body.material.emissiveIntensity = 0.4 + Math.max(0, Math.sin(time * 5 + e.x)) * 0.6; }
    }

    updateEggInstances();
    for (const batch of nestGlowBatches) if (batch.instanceColor) batch.instanceColor.needsUpdate = true;

    // First-time guide invites one more nearby starter egg before pointing home.
    const tutorialNest = firstRunGuidance && P.tutorial && player.carried.length < capacityFor(P.capacity)
      ? nests.find((n) => n.i < 2 && n.egg?.state === 'nest' && !player.carried.includes(n.egg)) : null;
    const preferredEgg = tutorialNest?.egg || (frenzyOn && mythicNest?.egg && mythicNest.egg.state === 'nest' ? mythicNest.egg : null);
    const target = pickGuideTarget({
      px: player.x, pz: player.z, carried: player.carried.length, home: guideHome,
      eggs, homeBase: pb, guards, preferred: preferredEgg, preferWhileCarrying: !!tutorialNest && player.carried.length > 0,
    }, guideTargetScratch);
    updateArrows(intro ? null : target, dt);
    updateMarkers(dt);

    // camera
    if (intro) {
      const end = { px: player.x, py: 20, pz: player.z + 19, lx: player.x, ly: 1, lz: player.z - 2 };
      const pose = introPose(introT, introStart || FOUNTAIN_POSE, FOUNTAIN_POSE, end);
      camera.position.set(pose.px, pose.py, pose.pz); camera.lookAt(pose.lx, pose.ly, pose.lz);
      camPos.set(end.px, end.py, end.pz);
      const k = smoothstep(introT / INTRO_DUR);
      W.sun.position.set(player.x * k + 18, 40, player.z * k + 22); W.sun.target.position.set(player.x * k, 0, player.z * k);
      if (hudDue) { hud.setCoins(P.coins, mult()); updatePadLabels(); }
      return;
    }
    camPos.lerp(tmpV.set(player.x, 20, player.z + 19), 1 - Math.exp(-6 * dt));
    camera.position.copy(camPos);
    if (shake > 0) { shake = Math.max(0, shake - dt * 1.6); camera.position.x += (Math.random() - 0.5) * shake * 1.2; camera.position.y += (Math.random() - 0.5) * shake * 1.2; }
    camera.lookAt(camPos.x, 1, camPos.z - 21);
    updateTreeCulling();
    W.sun.position.set(camPos.x + 18, 40, camPos.z - 19 + 22); W.sun.target.position.set(camPos.x, 0, camPos.z - 19);

    // HUD
    if (hudDue) {
      hud.setCoins(P.coins, mult());
      hud.setPips(pTiers, cap, TIER_CSS);
      const entries = [{ id: 'you', name: 'You', score: P.total }, ...rivals.map((r) => ({ id: r.def.id, name: r.def.name, score: r.total }))];
      hud.setBoard(rankEntries(entries), gapToNext(entries, 'you'));
      hud.setCooldown(hud.el.dash, Math.max(0, player.dashCd / 2.2));
      hud.setCooldown(hud.el.thr, Math.max(0, player.throwCd / 1.1));
      incHtmlCache.v = incubator.tier >= 0 ? `<div class="ah-inc">🐣 ${Math.ceil(incubator.total - incubator.t)}s</div>` : '';
      hud.setPets(P.pets.map((t) => `<div class="ah-pet">${PET_ICON[PETS[t].kind]} +${Math.round(PETS[t].bonus * 100)}%</div>`).join('') + incHtmlCache.v);
      updatePadLabels();
    }

    // persistence
    saveT += dt; lbT += dt;
    if (dirty && saveT > 3) flushSave();
    if (lbT > 30) { lbT = 0; submitScore(); }
    void psp;
  }

  function nearestEgg(maxD) {
    let best = null, bd = maxD;
    for (const e of eggs) {
      if (!(e.state === 'nest' || e.state === 'loose' || (e.state === 'home' && e.homeBase !== pb))) continue;
      const d = dist(player.x, player.z, e.x, e.z) / (1 + e.tier * 0.08);
      if (d < bd) { bd = d; best = e; }
    }
    return best;
  }

  let trailCol = new THREE.Color(0x22c9ff);
  const tmpCol = new THREE.Color();
  function updateArrows(target, dt) {
    if (!target) { arrows.forEach((a) => (a.visible = false)); footGlow.visible = false; beacon.visible = false; return; }
    const home = target.kind === 'home';
    const d = dirTo(player.x, player.z, target.x, target.z, guideDir);
    const yaw = Math.atan2(d.x, d.z);
    const n = arrows.length;
    // smooth colour switch: cyan towards eggs, warm orange towards home
    tmpCol.setHex(home ? 0xff7a00 : 0x22c9ff);
    trailCol.lerp(tmpCol, 1 - Math.exp(-10 * dt));
    const SP = 1.25, flow = (time * 2.6) % SP;
    arrows.forEach((a, i) => {
      const dd = 0.9 + i * SP + flow;
      const endFade = Math.min(1, (d.d - (home ? 2.6 : 1.2) - dd) / 1.2);
      a.visible = endFade > 0;
      a.position.set(player.x + d.x * dd, 0.36, player.z + d.z * dd);
      a.rotation.y = yaw;
      a.material.color.copy(trailCol);
      a.material.opacity = Math.max(0, 0.95 * (1 - i / n) * Math.min(1, (dd - 0.9) / 0.8) * endFade);
      const pulse = 1 + Math.sin(time * 8 - i * 0.7) * 0.08;
      a.scale.setScalar((0.8 + Math.min(0.4, i * 0.06)) * pulse);
    });
    footGlow.visible = true; footGlow.material.color.copy(trailCol);
    footGlow.position.set(player.x, 0.38, player.z);
    footGlow.scale.setScalar(1 + Math.sin(time * 6) * 0.08);
    beacon.visible = !home; beacon.material.color.copy(trailCol);
    if (!home) {
      const k = (time * 1.3) % 1;
      beacon.position.set(target.x, 0.42, target.z); beacon.scale.setScalar(0.8 + k * 0.7); beacon.material.opacity = (1 - k) * 0.95;
    }
  }

  function updatePadLabels() {
    for (const k in pads) {
      const pad = pads[k];
      let html, frac = 0, show = true;
      const near = dist(player.x, player.z, pad.x, pad.z) < 6.5;
      const title = near ? `<span class="ah-pad-name">${PAD_INFO[k][0]} ${msg(PAD_NAME[k])}</span>` : '';
      if (k === 'incubator') {
        if (incubator.tier >= 0) { frac = incubator.t / incubator.total; html = `${near ? `<span class="ah-pad-name">🐣 ${msg('padHatching')}</span>` : ''}${Math.ceil(incubator.total - incubator.t)}s`; }
        else html = near && player.carried.some((e) => canIncubate(e.tier)) ? `<span class="ah-pad-name">🐣 ${msg('padHatch')}</span>` : '';
      }
      else if (k === 'rebirth') { const c = rebirthCost(P.rebirths); html = `${title}<span style="color:#ffe36b">$</span>${fmt(c)}`; frac = Math.min(1, P.coins / c); }
      else {
        const c = upgradeCost(k, P[k]);
        html = `${title}${isFinite(c) ? `<span style="color:#ffe36b">$</span>${fmt(c)}` : msg('max')}`;
        frac = isFinite(c) ? pad.paid / c : 1;
        pad.glowFactor = isFinite(c) && P.coins + pad.paid >= c ? 1 : 0.6;
      }
      const s = project(tmpV.set(pad.x, 0.3, pad.z));
      show = !s.behind && s.y > -50 && s.y < 1330;
      pad.label.d.style.display = show ? 'flex' : 'none';
      if (!show) continue;
      if (html !== pad.lastHtml) { pad.label.t.innerHTML = html; pad.lastHtml = html; }
      pad.label.t.style.display = html ? '' : 'none';
      pad.label.barBox.style.display = k === 'incubator' && incubator.tier < 0 ? 'none' : '';
      pad.label.bar.style.width = (frac * 100).toFixed(0) + '%';
      pad.label.d.style.transform = `translate(${s.x}px,${s.y}px) translate(-50%,-30%)`;
    }
  }

  function idleCam(dt) {
    // slow orbit preview behind the title screen
    const a = time * 0.12;
    camera.position.set(Math.sin(a) * 46, 34, Math.cos(a) * 46);
    camera.lookAt(0, 3, 0);
    updateTreeCulling();
    W.sun.position.set(18, 40, 22); W.sun.target.position.set(0, 0, 0);
    for (const c of chars) { c.mesh.position.set(c.x, 0, c.z); c.mesh.rotation.y = c.yaw; }
    for (const g of guards) { g.mesh.position.set(g.x, 0, g.z); g.mesh.rotation.y = g.yaw; updateGuardVisuals(g, dt); }
    for (const e of eggs) if (e.state === 'nest' || e.state === 'home') { e.mesh.position.set(e.x, 0.15 + (e.tier >= 3 ? 0.5 + Math.sin(time * 2 + e.x) * 0.2 : 0), e.z); e.mesh.rotation.y = time; }
    for (const k in pads) pads[k].label.d.style.display = 'none';
    updateMarkers(dt);
    arrows.forEach((m) => (m.visible = false)); footGlow.visible = false; beacon.visible = false;
  }

  // ---------- Loop ----------
  let last = performance.now(), raf = 0;
  function frame(now) {
    if (destroyed) return;
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.11, Math.max(0, (now - last) / 1000)); last = now;
    if (now < hitStopUntil) {
      renderer.render(scene, camera); // hold the exact impact pose for 50 ms
      return;
    }
    engine.adapt?.(dt);
    update(dt);
    updateParts(dt); updateIceParts(dt); updatePrints(dt);
    hud.tick(dt);
    hud.updateFloats(dt, project);
    renderer.render(scene, camera);
  }
  raf = requestAnimationFrame(frame);

  const onHide = () => { if (document.hidden && dirty) flushSave(); };
  document.addEventListener('visibilitychange', onHide);

  return {
    destroy() {
      destroyed = true; cancelAnimationFrame(raf);
      if (dirty) flushSave();
      lib.haptics.stop();
      hud.destroy?.(); input.destroy();
      document.removeEventListener('visibilitychange', onHide);
    },
    // exposed for automated checks
    debug: { P, player, rivals, guards, eggs, nests, pads, world: W, scene, language: locale, get running() { return running; }, cam: camera, get introT() { return introT; }, get playT() { return playT; }, set playT(v) { playT = v; }, get frenzy() { return frenzyOn; }, get hitStop() { return Math.max(0, hitStopUntil - performance.now()) / 1000; }, get iceShards() { return iceParts.filter((p) => p.on).length; }, get coinsInFlight() { return coinActiveCount; }, get drawCalls() { return renderer.info.render.calls; }, get quality() { return engine.qualityLevel; }, get renderScale() { return engine.renderScale; }, get triangles() { return renderer.info.render.triangles; }, incubator },
  };
}
