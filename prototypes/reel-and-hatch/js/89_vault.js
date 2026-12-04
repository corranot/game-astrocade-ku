/* Tide Vault: a glass vault by the farm gate that fills with tide over real time and gives one Epic-or-better egg
   when full. The first one fills in 2 h, later ones in 20 h, so a returning player always finds a free egg waiting.
   Timing and odds live in vault_rules.js; this module builds the world piece, its tag, the prompt and the reveal. */
import { $, R, S, TAU, TX, fmtT, saveSoon, tagAt, tagShow } from "./00_core.js";
import { EGGS, HAND_MAX, PIER, addBoost, eggQuality, luckOf, rar } from "./05_data.js";
import { sfx } from "./10_audio.js";
import { FARM, W, mat4, toon, vcMesh } from "./20_world.js";
import { GAME, SEL, TUT, _w2s, emit, shake, worldToStage } from "./70_play.js";
import { spinEggCard, spinShow } from "./65_shop.js";
import { hudRefresh, refreshHotbar, toast } from "./80_ui.js";
import { commitHandSlot, hasHandSpace, releaseHandSlot, reserveHandSlot } from "./inventory_rules.js";
import { vaultFill, vaultLeft, vaultPick, vaultReady } from "./vault_rules.js";
import { THREE } from "./holder.js";

/** Placement and look; tuning values. */
const VCFG = { X: FARM.cx + FARM.hw + 4.2, Z: FARM.cz + 6.5, R: 3, DOME: 1.05, WATER_H: 0.85, TAG_Y: 4.3 };
const VAULT_UI = { g: null, water: null, egg: null, beam: null, tag: null, last: "", fill: -1 };

function eggOf(key) {
  const eggs = EGGS.filter((e) => e.rarity === key && !e.event);
  let x = R() * eggs.reduce((s, e) => s + e.weight, 0);
  for (const e of eggs) if ((x -= e.weight) < 0) return e;
  return eggs[0];
}

const vaultOn = () => S.vault && S.vault.at > 0;
const vaultFull = (now = Date.now()) => vaultOn() && vaultReady(S.vault, now);

/** Builds the vault by the farm gate and registers its spot and guide hook. */
export function vaultInit(scene) {
  const y0 = PIER.DECK_Y, g = new THREE.Group();
  const base = vcMesh([
    [new THREE.CylinderGeometry(1.35, 1.6, 0.7, 8), "#4f6f82", mat4(0, 0.35, 0)],
    [new THREE.CylinderGeometry(1.42, 1.42, 0.16, 8), "#ffd45a", mat4(0, 0.74, 0)],
    [new THREE.CylinderGeometry(1.15, 1.25, 0.18, 16), "#2a4b60", mat4(0, 0.86, 0)],
  ], true);
  g.add(base);
  const water = new THREE.Mesh(new THREE.CylinderGeometry(VCFG.DOME * 0.9, VCFG.DOME * 0.9, 1, 20),
    toon("#38c4ff", { transparent: true, opacity: 0.78 }));
  water.position.y = 0.95; g.add(water);
  const egg = new THREE.Mesh(new THREE.SphereGeometry(0.34, 16, 12), toon("#ffd23c", { emissive: "#7a4a00" }));
  egg.scale.set(1, 1.3, 1); egg.position.y = 1.4; g.add(egg);
  const dome = new THREE.Mesh(new THREE.SphereGeometry(VCFG.DOME, 22, 12, 0, TAU, 0, Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: "#d8f6ff", transparent: true, opacity: 0.34, depthWrite: false }));
  dome.scale.y = 1.75; dome.position.y = 0.95; g.add(dome);
  const cap = vcMesh([[new THREE.ConeGeometry(0.28, 0.4, 8), "#ffd45a", mat4(0, 2.98, 0)],
    [new THREE.SphereGeometry(0.14, 10, 8), "#fff4b0", mat4(0, 3.24, 0)]], true);
  g.add(cap);
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.6, 12, 12, 1, true),
    new THREE.MeshBasicMaterial({ color: "#ffd23c", transparent: true, opacity: 0.2, depthWrite: false,
      side: THREE.DoubleSide, blending: THREE.AdditiveBlending }));
  beam.position.y = 9.2; beam.visible = false; g.add(beam);
  beam.userData.noSolid = true; dome.userData.noSolid = true;
  g.position.set(VCFG.X, y0, VCFG.Z); scene.add(g);
  W.walls.push({ x0: VCFG.X - 1.5, x1: VCFG.X + 1.5, z0: VCFG.Z - 1.5, z1: VCFG.Z + 1.5 });
  W.spots.push({ id: "vault", x: VCFG.X, z: VCFG.Z, r: VCFG.R, sub: TX("TIDE VAULT"), lab: vaultLabel, use: vaultUse });
  W.vault = { to: [VCFG.X, VCFG.Z - 2], ready: () => vaultFull() && hasHandSpace(S.hand.length, HAND_MAX) };
  const tag = document.createElement("div");
  tag.className = "tag tx vaultTag"; tag.style.display = "none"; $("tags").appendChild(tag);
  Object.assign(VAULT_UI, { g, water, egg, beam, tag });
}

/** The action button label at the vault; null hides the button (tutorial still running). */
function vaultLabel() {
  if (!vaultOn()) return null;
  const now = Date.now();
  return vaultFull(now) ? TX("Open") : TX("Ready in {t}", { t: fmtT(vaultLeft(S.vault, now)) });
}

/** Opens a full vault: a spin reveal of an Epic-or-better egg, then the next vault starts filling. */
function vaultUse() {
  const now = Date.now();
  if (!vaultOn()) return;
  if (!vaultFull(now)) { toast(TX("Ready in {t}", { t: fmtT(vaultLeft(S.vault, now)) }), "aqua"); sfx("deny", 0.5); return; }
  const token = hasHandSpace(S.hand.length, HAND_MAX) && reserveHandSlot(S.hand.length, HAND_MAX);
  if (!token) { toast(TX("Hands full! Store an egg or move/sell a pet first."), "bad"); return; }
  const e = eggOf(vaultPick(R()));
  S.vault = { n: S.vault.n + 1, at: now };
  saveSoon(true); refreshHotbar(); sfx("gift", 1); shake(0.25, 0.3);
  for (let i = 0; i < 26; i++) {
    const a = R() * TAU;
    emit(VCFG.X, PIER.DECK_Y + 1.6, VCFG.Z, Math.cos(a) * 3, 3 + R() * 4, Math.sin(a) * 3, 1.1, i % 3 ? "#7fe8ff" : "#ffd23c", i % 2 ? "droplet" : "star");
  }
  spinShow(TX("TIDE VAULT"), TX("Epic or better - every day!"), e, () => {
    const item = { kind: "egg", id: e.id, q: eggQuality(luckOf(Date.now()), false) };
    if (!commitHandSlot(token, S.hand, item, HAND_MAX)) {
      (S.pendingItems || (S.pendingItems = [])).push(item); releaseHandSlot(token); refreshHotbar();
      toast(TX("Reward saved: free a hand slot to collect it."), "gold");
    }
    const now2 = Date.now();
    addBoost("luck2", now2); addBoost("speed2", now2);
    SEL.idx = S.hand.length; refreshHotbar(); saveSoon(true); hudRefresh(true);
    toast(TX("TIDE FRENZY! x2 Luck + x2 Speed"), "gold"); sfx("perfect", 0.5, 1.3);
  }, { pick: () => eggOf(vaultPick(R())), card: spinEggCard });
}

/** Per frame: starts the first vault once the tutorial is done, animates the water, egg and beacon, places the tag. */
export function vaultUpdate(dt, t) {
  const U = VAULT_UI;
  if (!U.g) return;
  const now = Date.now();
  if (!vaultOn() && S.tut >= TUT.DONE && GAME.phase === "play") {
    S.vault = { n: S.vault ? S.vault.n : 0, at: now }; saveSoon(true);
    U.sayAt = now + 20000; /* one message at a time: the tutorial's own cards end first, then the vault is named */
  }
  if (U.sayAt && now >= U.sayAt && !document.querySelector(".cutting,.panel.on,.card.on")) {
    U.sayAt = 0; toast(TX("Tide Vault is filling: a free egg soon!"), "aqua");
  }
  const on = vaultOn(), f = on ? vaultFill(S.vault, now) : 0, full = f >= 1;
  if (Math.abs(f - U.fill) > 1e-4) {
    U.fill = f; U.water.scale.y = Math.max(0.02, f) * VCFG.WATER_H; U.water.position.y = 0.95 + U.water.scale.y / 2;
  }
  U.egg.position.y = 0.95 + U.water.scale.y + 0.44 + Math.sin(t * 2.2) * 0.06;
  U.egg.rotation.y = t * (full ? 2.4 : 0.6);
  U.beam.visible = full; if (full) { U.beam.material.opacity = 0.16 + 0.07 * Math.sin(t * 4); U.beam.rotation.y = t * 0.6; }
  if (GAME.phase === "play" && R() < dt * (full ? 10 : on ? 3 : 0)) {
    const a = R() * TAU, r = R() * 0.8;
    emit(VCFG.X + Math.cos(a) * r, PIER.DECK_Y + 1 + f, VCFG.Z + Math.sin(a) * r, 0, 1.2 + R(), 0, 0.8, full ? "#ffd23c" : "#bff4ff", full ? "star" : "droplet");
  }
  const s = worldToStage(VCFG.X, PIER.DECK_Y + VCFG.TAG_Y, VCFG.Z, _w2s);
  const vis = on && GAME.phase === "play" && s.vis && s.x > 50 && s.x < 355 && s.y > 110 && s.y < 560;
  tagShow(U.tag, vis);
  if (!vis) return;
  const tx = full ? TX("TIDE VAULT FULL!") : TX("TIDE VAULT") + " " + Math.floor(f * 100) + "%";
  if (U.last !== tx) { U.last = tx; U.tag.textContent = tx; U.tag.classList.toggle("full", full); }
  tagAt(U.tag, s.x, s.y);
}

export { VAULT_UI, VCFG, vaultUse };
