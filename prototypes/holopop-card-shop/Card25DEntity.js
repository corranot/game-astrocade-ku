// HoloPop Card Shop: one collectible card as a 5-layer 2.5D mesh stack.
// L0 back (z -), L1 element background + rarity frame, L2 foil sheen, L3 character (Frame Break from tier 2),
// L4 printed info + sparkles, L5 laminate gloss. Under them: a soft drop shadow on the table, a rarity glow rim and
// an extruded slab that gives the card real thickness when it tilts. Tilt swings the stack so the layers part like a
// real parallax card; tier 3+ spreads the layers further and breathes; every card idles with a small sway. All layers
// share one uniform set, so one call moves the whole card.
// THREE is the global the page's library script sets (window.THREE), read only at call time.
import { CARDS, ELEMENTS, EFFECTS, RARITY_COLOR } from './CardCatalog.js';
import { makeCardUniforms, baseMaterial, sheenMaterial, charMaterial, infoMaterial, backMaterial, glossMaterial, slabMaterial } from './CardHoloShader.js';
import { texture } from './AssetBank.js';
import { drawIcon, hasIcon } from './HoloIcons.js';

const geoCache = new Map();
/** A plane of w x h whose `cardPos` attribute maps each corner into card space (0..1 across the card). */
function plane(w, h, cx, cy, cardW, cardH) {
  const g = new THREE.PlaneGeometry(w, h);
  const pos = g.attributes.position;
  const cp = new Float32Array(pos.count * 2);
  for (let i = 0; i < pos.count; i++) {
    cp[i * 2] = (pos.getX(i) + cx) / cardW + 0.5;
    cp[i * 2 + 1] = (pos.getY(i) + cy) / cardH + 0.5;
  }
  g.setAttribute('cardPos', new THREE.BufferAttribute(cp, 2));
  g.translate(cx, cy, 0);
  return g;
}
function cardPlane(w, h) {
  const k = `${w}x${h}`;
  if (!geoCache.has(k)) geoCache.set(k, plane(w, h, 0, 0, w, h));
  return geoCache.get(k);
}

const infoCache = new Map();
/** The printed layer: power badge, element, effect and name, drawn once per card into a canvas texture. */
function infoTexture(card, named = true) {
  const key = `${card.id}|${named ? 1 : 0}`; // stand-size cards print no name: their label sits under the stand instead
  if (infoCache.has(key)) return infoCache.get(key);
  const W = 256, H = 358;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const g = c.getContext('2d');
  const font = (s) => `800 ${s}px "Baloo 2","Baloo Da 2","Noto Sans",system-ui,sans-serif`;
  const paint = () => {
  g.clearRect(0, 0, W, H);
  // power badge: a faceted gem with a soft drop shadow, a dark rim, a gold bezel and a gloss cap
  const r = 31, bx = 44, by = 44;
  const gem = (rad) => {
    g.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
      g.lineTo(bx + Math.cos(a) * rad, by + Math.sin(a) * rad);
    }
    g.closePath();
  };
  g.save();
  g.shadowColor = 'rgba(20,0,40,0.6)';
  g.shadowBlur = 8;
  g.shadowOffsetY = 3;
  g.fillStyle = '#3a0f6a';
  gem(r + 3);
  g.fill();
  g.restore();
  const bez = g.createLinearGradient(bx, by - r, bx, by + r);
  bez.addColorStop(0, '#fff1b0');
  bez.addColorStop(0.5, '#e2a21c');
  bez.addColorStop(1, '#8a4a00');
  g.fillStyle = bez;
  gem(r);
  g.fill();
  const grd = g.createRadialGradient(bx - 8, by - 10, 3, bx, by, r - 5);
  grd.addColorStop(0, '#fff6c8');
  grd.addColorStop(0.5, '#ffb52e');
  grd.addColorStop(1, '#c75a00');
  g.fillStyle = grd;
  gem(r - 5);
  g.fill();
  // facet lines and a gloss cap
  g.strokeStyle = 'rgba(255,255,255,0.28)';
  g.lineWidth = 1.5;
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
    g.beginPath();
    g.moveTo(bx + Math.cos(a) * (r - 5), by + Math.sin(a) * (r - 5));
    g.lineTo(bx + Math.cos(a) * (r - 13), by + Math.sin(a) * (r - 13));
    g.stroke();
  }
  g.fillStyle = 'rgba(255,255,255,0.35)';
  g.beginPath();
  g.ellipse(bx - 4, by - 13, 15, 7, -0.2, 0, Math.PI * 2);
  g.fill();
  g.font = font(34);
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.lineWidth = 7;
  g.lineJoin = 'round';
  g.strokeStyle = '#4a1580';
  g.strokeText(String(card.power), bx, by + 3);
  g.fillStyle = '#fff';
  g.fillText(String(card.power), bx, by + 3);
  // element badge: a dark disc with the element's colour as the ring, so the glyph never sinks into its own colour
  const el = ELEMENTS[card.element];
  g.fillStyle = '#2a0c4e';
  g.beginPath();
  g.arc(W - 40, 40, 24, 0, Math.PI * 2);
  g.fill();
  g.lineWidth = 5;
  g.strokeStyle = el.color;
  g.stroke();
  g.lineWidth = 2;
  g.strokeStyle = '#fff';
  g.beginPath();
  g.arc(W - 40, 40, 27.5, 0, Math.PI * 2);
  g.stroke();
  drawIcon(g, el.glyph, W - 40, 40, 32);
  // name
  if (named) {
    g.font = font(card.name.length > 12 ? 24 : 28);
    g.lineWidth = 5;
    g.strokeStyle = 'rgba(30,6,60,0.9)';
    g.strokeText(card.name, W / 2, H * 0.818, W - 36);
    g.fillStyle = '#fff';
    g.fillText(card.name, W / 2, H * 0.818, W - 36);
  }
  // rarity pips and effect badge
  const pips = { common: 1, rare: 2, epic: 3, mythic: 4 }[card.rarity];
  for (let i = 0; i < pips; i++) {
    g.fillStyle = RARITY_COLOR[card.rarity];
    g.beginPath();
    g.arc(W / 2 - (pips - 1) * 9 + i * 18, H * 0.9, 5, 0, Math.PI * 2);
    g.fill();
  }
  const eff = EFFECTS[card.effect].glyph;
  g.fillStyle = 'rgba(255,255,255,0.92)';
  const ew = 56;
  g.beginPath();
  g.roundRect(W - ew - 22, H * 0.9 - 13, ew, 26, 13);
  g.fill();
  if (hasIcon(eff)) drawIcon(g, eff, W - ew / 2 - 22, H * 0.9, 22);
  else {
    g.font = font(20);
    g.fillStyle = '#5a1f9a';
    g.fillText(eff, W - ew / 2 - 22, H * 0.9 + 1);
  }
  };
  paint();
  const t = new THREE.CanvasTexture(c);
  // the first cards can be drawn before the web font arrives: repaint once it is in (capped, so a missing font never waits)
  if (document.fonts && document.fonts.check && !document.fonts.check(font(28))) {
    Promise.race([document.fonts.load(font(28)), new Promise((r) => setTimeout(r, 1500))]).then(() => {
      paint();
      t.needsUpdate = true;
    }, () => {});
  }
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  infoCache.set(card.id, t);
  return t;
}

let sparkTex = null;
function sparkTexture() {
  if (sparkTex) return sparkTex;
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  const grd = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grd.addColorStop(0, 'rgba(255,255,255,1)');
  grd.addColorStop(0.25, 'rgba(255,240,200,0.8)');
  grd.addColorStop(1, 'rgba(255,200,255,0)');
  g.fillStyle = grd;
  g.fillRect(0, 0, 64, 64);
  g.fillStyle = 'rgba(255,255,255,0.9)';
  g.fillRect(30, 4, 4, 56);
  g.fillRect(4, 30, 56, 4);
  sparkTex = new THREE.CanvasTexture(c);
  return sparkTex;
}
let haloTex = null;
function haloTexture() {
  if (haloTex) return haloTex;
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  const grd = g.createRadialGradient(64, 64, 10, 64, 64, 64);
  grd.addColorStop(0, 'rgba(255,255,255,0.9)');
  grd.addColorStop(0.5, 'rgba(255,255,255,0.35)');
  grd.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grd;
  g.fillRect(0, 0, 128, 128);
  haloTex = new THREE.CanvasTexture(c);
  return haloTex;
}

const slabCache = new Map();
/** The card body as a thin extruded rounded slab (side walls only matter: the faces sit over it). */
function slabGeo(w, h) {
  const k = `${w}x${h}`;
  if (slabCache.has(k)) return slabCache.get(k);
  const r = w * 0.085, x = -w / 2, y = -h / 2;
  const sh = new THREE.Shape();
  sh.moveTo(x + r, y);
  sh.lineTo(x + w - r, y);
  sh.quadraticCurveTo(x + w, y, x + w, y + r);
  sh.lineTo(x + w, y + h - r);
  sh.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  sh.lineTo(x + r, y + h);
  sh.quadraticCurveTo(x, y + h, x, y + h - r);
  sh.lineTo(x, y + r);
  sh.quadraticCurveTo(x, y, x + r, y);
  const d = Math.max(3, w * 0.03);
  const g = new THREE.ExtrudeGeometry(sh, { depth: d, bevelEnabled: false, curveSegments: 2 });
  g.translate(0, 0, -d - 1.5);
  slabCache.set(k, g);
  return g;
}
let shadowTex = null;
/** A soft rounded-rect shadow (the card's footprint, blurred once into a canvas). */
function shadowTexture() {
  if (shadowTex) return shadowTex;
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 168;
  const g = c.getContext('2d');
  g.shadowColor = 'rgba(12,2,24,1)';
  g.shadowBlur = 16;
  g.fillStyle = 'rgba(12,2,24,1)';
  g.beginPath();
  g.roundRect(20, 20, 88, 128, 9);
  g.fill();
  shadowTex = new THREE.CanvasTexture(c);
  return shadowTex;
}
let rimTex = null;
/** A glowing rounded-rect outline, tinted per rarity: the card's frame glow. */
function rimTexture() {
  if (rimTex) return rimTex;
  const c = document.createElement('canvas');
  c.width = 160;
  c.height = 208;
  const g = c.getContext('2d');
  g.shadowColor = '#fff';
  g.shadowBlur = 18;
  g.strokeStyle = 'rgba(255,255,255,0.95)';
  g.lineWidth = 5;
  for (let i = 0; i < 2; i++) {
    g.beginPath();
    g.roundRect(24, 26, 112, 156, 10);
    g.stroke();
  }
  rimTex = new THREE.CanvasTexture(c);
  return rimTex;
}
const RIM = { common: 0, rare: 0.32, epic: 0.5, mythic: 0.66 };
const EDGE = ['#d9ccb2', '#d9ccb2', '#c7cfdc', '#e7b64c', null, '#f2c2ff', '#ffd76a'];

/** A card in the scene. `w` is its width in world px; height is w * 1.4. */
export class Card25D {
  /** opts.name false: no printed name (small stand cards get a readable HUD label instead). */
  constructor(id, tier = 1, w = 150, opts = {}) {
    this.named = opts.name !== false;
    this.id = id;
    this.card = CARDS[id];
    this.w = w;
    this.h = Math.round(w * 1.4);
    this.tier = 0;
    this.faceUp = true;
    this.flipT = 1; // 0..1, 1 = settled
    this.flipFrom = 0;
    this.flipTo = 0;
    this.tiltTarget = new THREE.Vector2();
    this.u = makeCardUniforms({ w: this.w, h: this.h });
    this.group = new THREE.Group();
    this.spin = new THREE.Object3D(); // flip rotation lives here, tilt on the group (Object3D, not Group: a Group would reset the render order)
    this.group.add(this.spin);
    const geo = cardPlane(this.w, this.h);
    const rare = RARITY_COLOR[this.card.rarity];
    // halo behind rare cards (a cheap selective glow)
    this.halo = new THREE.Mesh(new THREE.PlaneGeometry(this.w * 1.9, this.h * 1.7), new THREE.MeshBasicMaterial({ map: haloTexture(), color: rare, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false, opacity: 0 }));
    this.halo.position.z = -6;
    this.spin.add(this.halo);
    // drop shadow on the table (on the card's group, so it stays put while the card flips over it)
    this.shadow = new THREE.Mesh(new THREE.PlaneGeometry(this.w * 1.45, this.h * 1.31), new THREE.MeshBasicMaterial({ map: shadowTexture(), transparent: true, depthWrite: false, depthTest: false, opacity: 0.5 }));
    this.shadow.renderOrder = -5;
    this.group.add(this.shadow);
    // glowing rarity rim and the card's thickness
    this.rim = new THREE.Mesh(new THREE.PlaneGeometry(this.w * (160 / 112), this.h * (208 / 156)), new THREE.MeshBasicMaterial({ map: rimTexture(), color: rare, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false, opacity: 0 }));
    this.rim.position.set(0, this.h * 0.0045, -2);
    this.rim.renderOrder = -3;
    this.spin.add(this.rim);
    this.slabMat = slabMaterial(this.u, rare);
    this.slab = new THREE.Mesh(slabGeo(this.w, this.h), this.slabMat);
    this.slab.renderOrder = -1;
    this.spin.add(this.slab);
    this.halo.renderOrder = -4;
    this.lift = 0; // 0 on the table .. 1 held high: the shadow drifts and softens
    this.swayAmp = 1;
    this.seed = Math.random() * 6.28;
    this.back = new THREE.Mesh(geo, backMaterial(this.u, rare));
    this.back.rotation.y = Math.PI;
    this.back.position.z = -1;
    this.base = new THREE.Mesh(geo, baseMaterial(this.u, this.card, ELEMENTS[this.card.element].color, rare));
    this.sheen = new THREE.Mesh(geo, sheenMaterial(this.u));
    this.charMat = charMaterial(this.u, null);
    this.char = new THREE.Mesh(new THREE.BufferGeometry(), this.charMat);
    this.info = new THREE.Mesh(geo, infoMaterial(this.u, infoTexture(this.card, this.named)));
    this.gloss = new THREE.Mesh(geo, glossMaterial(this.u));
    [this.back, this.base, this.sheen, this.char, this.info, this.gloss].forEach((m, i) => {
      m.renderOrder = i;
      this.spin.add(m);
    });
    this.art = null;
    texture(this.card.art, (tex) => {
      if (!tex) return;
      this.art = tex;
      this.charMat.uniforms.uArt.value = tex;
      this.charMat.uniforms.uHasArt.value = 1;
      this.layoutChar();
    });
    // sparkles for Alive FX and up
    const n = 14;
    const pg = new THREE.BufferGeometry();
    const pp = new Float32Array(n * 3);
    this.sparkSeed = Array.from({ length: n }, () => Math.random());
    pg.setAttribute('position', new THREE.BufferAttribute(pp, 3));
    this.sparks = new THREE.Points(pg, new THREE.PointsMaterial({ map: sparkTexture(), size: w * 0.11, transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, color: 0xfff0c8 }));
    this.sparks.renderOrder = 7;
    this.sparks.frustumCulled = false;
    this.spin.add(this.sparks);
    this.hit = this.base;
    this.setTier(tier);
  }

  /** Sizes the character plane: inside the window at tier 1, bigger and bursting out of the top from tier 2. */
  layoutChar() {
    if (!this.art || !this.art.image) return;
    const ar = this.art.image.width / this.art.image.height;
    const winW = this.w * 0.86;
    const winH = this.h * 0.64;
    const big = this.tier >= 2;
    let ch = big ? this.h * 0.86 : winH * 0.98;
    let cw = ch * ar;
    const maxW = big ? this.w * 1.16 : winW;
    if (cw > maxW) {
      cw = maxW;
      ch = cw / ar;
    }
    const bottom = -this.h / 2 + this.h * 0.27 + (big ? 0 : (winH - ch) * 0.35);
    const g = plane(cw, ch, 0, bottom + ch / 2, this.w, this.h);
    this.char.geometry.dispose();
    this.char.geometry = g;
  }

  setTier(t) {
    if (t === this.tier) return;
    this.tier = t;
    this.u.uTier.value = t;
    this.u.uBreath.value = t >= 3 ? 1 : 0;
    // the 3D Depth tier spreads the layers apart so a tilt parts them
    const k = (t >= 3 ? 2.4 : 1) * (this.w / 150);
    this.base.position.z = 0;
    this.sheen.position.z = 0.6 * k;
    this.char.position.z = 5 * k;
    this.info.position.z = 7 * k;
    this.gloss.position.z = 7.5 * k;
    this.sparks.visible = t >= 4;
    this.haloBase = t >= 5 ? 0.55 : t >= 2 || this.card.rarity === 'mythic' || this.card.rarity === 'epic' ? 0.3 : 0;
    this.halo.material.opacity = this.haloBase;
    this.rimBase = Math.min(0.85, RIM[this.card.rarity] + (t >= 5 ? 0.2 : t >= 3 ? 0.08 : 0));
    this.slabMat.uniforms.uEdge.value.set(EDGE[t] || RARITY_COLOR[this.card.rarity]);
    this.layoutChar();
  }

  setTilt(x, y) {
    this.tiltTarget.set(Math.max(-1, Math.min(1, x)), Math.max(-1, Math.min(1, y)));
  }

  /** Flips to face up (or down); animated unless instant. */
  flip(faceUp, instant = false) {
    this.faceUp = faceUp;
    this.flipFrom = this.spin.rotation.y;
    this.flipTo = faceUp ? 0 : Math.PI;
    this.flipT = instant ? 1 : 0;
    if (instant) this.spin.rotation.y = this.flipTo;
  }

  setMask(tex) {
    this.u.uMask.value = tex;
    this.u.uUseMask.value = tex ? 1 : 0;
    // a rub-masked card is the next tier laid over the same card: it shares that card's body, shadow and glow
    this.masked = !!tex;
    [this.slab, this.shadow, this.rim, this.halo, this.back].forEach((m) => (m.visible = !tex));
  }

  setAlpha(a) {
    this.u.uAlpha.value = a;
    this.sparks.material.opacity = a;
  }

  /** Sets how far the card is held above the table (0..1): drives the shadow. */
  setLift(l) {
    this.lift = Math.max(0, Math.min(1.5, l));
  }

  update(dt, time) {
    this.u.uTime.value = time;
    const tl = this.u.uTilt.value;
    // idle sway: a card is never a still picture
    const sx = this.tiltTarget.x + Math.sin(time * 0.9 + this.seed) * 0.08 * this.swayAmp;
    const sy = this.tiltTarget.y + Math.cos(time * 0.7 + this.seed * 1.3) * 0.06 * this.swayAmp;
    tl.x += (sx - tl.x) * Math.min(1, dt * 8);
    tl.y += (sy - tl.y) * Math.min(1, dt * 8);
    this.group.rotation.y = tl.x * 0.35;
    this.group.rotation.x = -tl.y * 0.3;
    // the shadow drifts away from the key light and softens as the card lifts (flip arcs lift it too)
    const L = this.lift + this.spin.position.z / (this.w * 0.5);
    const a = this.u.uAlpha.value;
    this.shadow.position.set(this.w * (0.04 + 0.1 * L) + tl.x * this.w * 0.05, -this.h * (0.035 + 0.08 * L) - tl.y * this.h * 0.03, -10);
    this.shadow.scale.setScalar(1 + 0.12 * L);
    this.shadow.material.opacity = Math.max(0.12, 0.5 - 0.22 * L) * a;
    const pulse = 0.82 + 0.18 * Math.sin(time * 2.4 + this.seed);
    const lite = Card25D.lite;
    const showBack = Math.cos(this.spin.rotation.y) < 0;
    this.back.visible = !this.masked && showBack;
    this.base.visible = !showBack;
    this.char.visible = !showBack;
    this.info.visible = !showBack;
    this.sheen.visible = !showBack && this.tier >= 3;
    this.gloss.visible = !showBack && this.tier >= 2;
    this.rim.visible = this.halo.visible = !lite && !this.masked && !showBack;
    this.sparks.visible = !showBack && this.tier >= 4 && !lite;
    this.rim.material.opacity = this.rimBase * pulse * a;
    this.halo.material.opacity = this.haloBase * (0.85 + 0.15 * pulse) * a;
    if (this.flipT < 1) {
      this.flipT = Math.min(1, this.flipT + dt / 0.45);
      const e = 1 - Math.pow(1 - this.flipT, 3);
      this.spin.rotation.y = this.flipFrom + (this.flipTo - this.flipFrom) * e;
      this.spin.position.z = Math.sin(this.flipT * Math.PI) * this.w * 0.4;
    }
    if (this.sparks.visible) {
      const a = this.sparks.geometry.attributes.position;
      const ring = this.tier >= 6;
      for (let i = 0; i < this.sparkSeed.length; i++) {
        const s = this.sparkSeed[i];
        let x, y;
        if (ring) {
          const ang = time * 0.8 + (i / this.sparkSeed.length) * Math.PI * 2;
          x = Math.cos(ang) * this.w * 0.62;
          y = Math.sin(ang) * this.h * 0.55;
        } else {
          const ph = (time * (0.2 + s * 0.3) + s) % 1;
          x = (s - 0.5) * this.w * 1.05 + Math.sin(time * 2 + s * 9) * 6;
          y = -this.h * 0.5 + ph * this.h * 1.1;
        }
        a.setXYZ(i, x, y, 6);
      }
      a.needsUpdate = true;
      this.sparks.material.size = this.w * (0.08 + 0.04 * Math.sin(time * 5));
    }
  }

  dispose() {
    this.group.removeFromParent();
    [this.base, this.sheen, this.info, this.back, this.gloss].forEach((m) => m.material.dispose());
    this.slabMat.dispose();
    this.shadow.geometry.dispose();
    this.shadow.material.dispose();
    this.rim.geometry.dispose();
    this.rim.material.dispose();
    this.charMat.dispose();
    this.char.geometry.dispose();
    this.sparks.geometry.dispose();
    this.sparks.material.dispose();
    this.halo.geometry.dispose();
    this.halo.material.dispose();
  }
}

/** Frees module-level card caches on destroy() so a second run() binds fresh textures/geometries to the new WebGL context. */
export function clearCardCaches() {
  for (const t of infoCache.values()) if (t && t.dispose) t.dispose();
  infoCache.clear();
  for (const g of slabCache.values()) if (g && g.dispose) g.dispose();
  slabCache.clear();
  if (sparkTex) { sparkTex.dispose(); sparkTex = null; }
  if (haloTex) { haloTex.dispose(); haloTex = null; }
  if (shadowTex) { shadowTex.dispose(); shadowTex = null; }
  if (rimTex) { rimTex.dispose(); rimTex = null; }
}
/** Low quality tier: rarity glows and sparkles off (set by the game loop from the stage's tier). */
Card25D.lite = false;
