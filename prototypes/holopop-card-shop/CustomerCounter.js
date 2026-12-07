// HoloPop Card Shop: the visitor at the shop window. The visitor is a painted sprite clipped to the window opening
// (they walk past the glass and stop at the sill, legs hidden behind it). They breathe, blink by squash, look at
// the card you hold up, hop when happy, droop when a deal misses, and leave with a wave. The request bubble shows
// the wanted card, the offer and how many spares you have; the haggle row has Sell, Ask more and Swap.
// THREE is the global the page's library script sets (window.THREE), read only at call time.
import { texture, assetUrl } from './AssetBank.js';
import { CARDS, RARITY_COLOR } from './CardCatalog.js';
import { t } from './LocaleManager.js';
import { esc, img, fmt } from './LayeredHud.js';

export const VISITORS = ['cust_bunny', 'cust_panda', 'cust_owl', 'vip_milo', 'vip_rexy', 'vip_bubu', 'vip_volt', 'vip_luma', 'vip_kiki', 'vip_astral'];

const VERT = `varying vec2 vUv; varying vec3 vW; void main(){ vUv=uv; vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`;
const FRAG = `uniform sampler2D map; uniform vec4 clip; uniform float alpha; uniform float hit; varying vec2 vUv; varying vec3 vW;
void main(){ if(vW.x<clip.x||vW.x>clip.z||vW.y>clip.w) discard; vec4 c=texture2D(map,vUv); if(c.a<.02) discard;
  float rim=smoothstep(.0,.9,1.-vUv.x)*.0; c.rgb=mix(c.rgb,vec3(1.,.95,.8),hit*.45); c.rgb*=vec3(1.02,.98,.94);
  gl_FragColor=vec4(c.rgb,c.a*alpha); }`;

export class Visitor {
  constructor(stage) {
    this.stage = stage;
    this.mat = new THREE.ShaderMaterial({
      uniforms: { map: { value: null }, clip: { value: new THREE.Vector4() }, alpha: { value: 0 }, hit: { value: 0 } },
      vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthTest: false, depthWrite: false,
    });
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), this.mat);
    this.mesh.geometry.translate(0, 0.5, 0); // pivot at the feet for squash and hops
    this.mesh.renderOrder = 10;
    stage.visitorGroup.add(this.mesh);
    this.key = null;
    this.state = 'away'; // away | in | here | out
    this.t = 0;
    this.x = 0;
    this.hop = 0;
    this.sad = 0;
    this.lookX = 0;
    this.layout();
  }

  layout() {
    const s = this.stage;
    const a = s.bgPos(0.325, 0.0), b = s.bgPos(0.742, s.sillY + 0.006);
    this.mat.uniforms.clip.value.set(a.x, b.y, b.x, s.FH);
    this.home = s.bgPos(0.53, 0.64);
    this.hgt = s.bgH * 0.4;
  }

  /** Walks a visitor in; cb when they reach the counter. */
  arrive(key, cb) {
    this.key = key;
    this.ready = false;
    texture(key, (tex) => {
      if (this.key !== key) return;
      this.mat.uniforms.map.value = tex;
      const ar = tex && tex.image ? tex.image.width / tex.image.height : 0.8;
      this.ar = ar;
      this.state = 'in';
      this.t = 0;
      this.cb = cb;
      this.ready = true;
    }, 700);
  }
  leave(cb) {
    if (this.state === 'away') {
      if (cb) cb();
      return;
    }
    this.state = 'out';
    this.t = 0;
    this.cb = cb;
  }
  happy() {
    this.hop = 1;
    this.mat.uniforms.hit.value = 1;
  }
  droop() {
    this.sad = 1;
  }
  /** Where the bubble anchors: just right of the head, in world units. */
  anchor() {
    return { x: this.x + this.hgt * this.ar * 0.22, y: this.home.y + this.hgt * 0.92 };
  }
  get here() {
    return this.state === 'here';
  }

  update(dt, time) {
    const h = this.hgt, w = h * (this.ar || 0.8);
    let x = this.home.x, a = 1, bob = 0;
    const walk = (k) => Math.abs(Math.sin(k * Math.PI * 5)) * h * 0.025;
    if (this.state === 'in') {
      this.t = Math.min(1, this.t + dt / 1.1);
      const e = 1 - Math.pow(1 - this.t, 3);
      x = this.home.x + (1 - e) * w * 1.3;
      bob = walk(this.t) * (1 - e);
      if (this.t >= 1) {
        this.state = 'here';
        const f = this.cb;
        this.cb = null;
        if (f) f();
      }
    } else if (this.state === 'out') {
      this.t = Math.min(1, this.t + dt / 0.9);
      const e = this.t * this.t;
      x = this.home.x - e * w * 1.4;
      bob = walk(this.t);
      if (this.t >= 1) {
        this.state = 'away';
        const f = this.cb;
        this.cb = null;
        if (f) f();
      }
    } else if (this.state === 'away') a = 0;
    this.x = x + this.lookX;
    this.hop = Math.max(0, this.hop - dt * 1.8);
    this.sad = Math.max(0, this.sad - dt * 0.8);
    this.mat.uniforms.hit.value = Math.max(0, this.mat.uniforms.hit.value - dt * 3);
    const hopY = Math.sin(this.hop * Math.PI) * h * 0.09;
    const breathe = 1 + Math.sin(time * 2.2) * 0.012;
    const blink = Math.pow(Math.max(0, Math.sin(time * 0.9 + 1.3)), 60) * 0.03; // a periodic squash reads as a blink
    const squash = 1 + Math.sin(this.hop * Math.PI * 2) * 0.06 * this.hop;
    this.mesh.position.set(this.x, this.home.y + bob + hopY - this.sad * h * 0.03, 0.5);
    this.mesh.scale.set(w * (2 - squash) * (1 + blink * 0.5), h * squash * breathe * (1 - blink), 1);
    this.mesh.rotation.z = Math.sin(time * 1.1) * 0.015 + (this.state === 'here' ? this.lookX * -0.0004 : 0);
    this.mat.uniforms.alpha.value = a;
  }
  dispose() {
    this.mesh.removeFromParent();
    this.mesh.geometry.dispose();
    this.mat.dispose();
  }
}

/** The request bubble (DOM), placed next to the visitor's head. */
export function bubbleHtml(cu, have) {
  const c = CARDS[cu.want];
  const art = assetUrl(c.art);
  const sil = have <= 0;
  return `<div class="bubble in" id="bubble">
    <div class="tag">${esc(t('b_want'))}</div>
    <div class="mini${sil ? ' sil' : ''}" style="--rc:${RARITY_COLOR[c.rarity]};background:radial-gradient(circle at 50% 40%,#fff,${RARITY_COLOR[c.rarity]})">${art ? `<img src="${art}" alt="">` : ''}<span class="nm">${esc(c.name)}</span><span class="have num" style="background:${sil ? '#a04a7a' : '#1f9e5a'}">${sil ? '✕' : '×' + have}</span></div>
    <div class="offer">${img('icon_coin') || '🪙'}<span class="num" id="offer">${fmt(cu.offer)}</span></div>
    <div class="havet">${esc(sil ? t('b_none') : t('b_have', { n: have }))}</div>
  </div>`;
}
