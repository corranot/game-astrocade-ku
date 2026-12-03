// PROTOTYPE - NOT FOR PRODUCTION
// HoloPop Card Shop: the card shaders. One material per card layer, all sharing the card-space helpers:
// rounded-card mask, the art window, the rub mask (Polish Bench preview) and the 6 visual tiers:
// 1 Matte Paper, 2 Frame Break, 3 3D Depth, 4 Alive FX, 5 Rainbow Prism Foil, 6 Mythic Gold / Starry Ink.
// THREE is the global the page's library script sets (window.THREE), read only at call time.

const COMMON = /* glsl */ `
uniform float uTime; uniform vec2 uTilt; uniform float uTier; uniform float uAlpha;
uniform vec2 uCardSize; uniform sampler2D uMask; uniform float uUseMask;
varying vec2 vUv; varying vec2 vCard;
float sdRound(vec2 p, vec2 b, float r){ vec2 q = abs(p) - b + r; return length(max(q,0.0)) + min(max(q.x,q.y),0.0) - r; }
float cardMask(){ vec2 p = (vCard - 0.5) * uCardSize; float d = sdRound(p, uCardSize * 0.5, uCardSize.x * 0.085); return 1.0 - smoothstep(-1.0, 0.8, d); }
// the art window, in card space: x 0.07..0.93, y 0.27..0.91
float windowMask(){ vec2 p = vCard; return step(0.07,p.x)*step(p.x,0.93)*step(0.27,p.y)*step(p.y,0.91); }
float rub(){ return uUseMask > 0.5 ? texture2D(uMask, vCard).r : 1.0; }
float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }
float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x), mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x), f.y); }
float fbm(vec2 p){ float a = 0.5, s = 0.0; for (int i = 0; i < 4; i++){ s += a*noise(p); p *= 2.03; a *= 0.5; } return s; }
vec3 hue(float h){ return clamp(abs(mod(h*6.0+vec3(0,4,2),6.0)-3.0)-1.0, 0.0, 1.0); }
`;

const VERT = /* glsl */ `
uniform vec2 uCardSize; uniform float uBreath; uniform float uTime;
varying vec2 vUv; varying vec2 vCard;
attribute vec2 cardPos;
void main(){
  vUv = uv;
  vCard = cardPos;
  vec3 p = position;
  p.y += uBreath * sin(uTime * 2.2) * 0.012 * uCardSize.y * (cardPos.y - 0.27);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
}`;

/** Layer 1: element background inside the art window and the rarity frame around it. */
const BASE_FRAG = /* glsl */ `${COMMON}
uniform vec3 uElem; uniform vec3 uRare; uniform float uElemKind;
void main(){
  float m = cardMask();
  if (m < 0.01) discard;
  float w = windowMask();
  vec2 p = vCard;
  float alive = uTier >= 4.0 ? 1.0 : (uTier >= 3.0 ? 0.25 : 0.0);
  float t = uTime * alive;
  // element background
  vec2 q = p * vec2(3.0, 4.2);
  float n;
  if (uElemKind < 0.5) n = fbm(q + vec2(0.0, -t * 1.2));            // fire: rising flames
  else if (uElemKind < 1.5) n = fbm(q * 0.8 + vec2(t * 0.3, t * 0.5)); // water: drifting bubbles
  else if (uElemKind < 2.5) n = abs(fract((q.x + q.y * 0.6) * 1.4 - t * 0.8) - 0.5) * 2.0; // bolt: zigzag
  else n = fbm(q * 1.3 + t * 0.15);                                  // star: nebula
  vec3 bg = mix(uElem * 0.55, mix(uElem, vec3(1.0), 0.45), n);
  bg = mix(bg, vec3(1.0, 0.97, 0.9), 0.28 * (1.0 - p.y));
  if (uElemKind > 1.5 && uElemKind < 2.5) bg = mix(bg, vec3(1.0, 0.95, 0.6), smoothstep(0.85, 1.0, 1.0 - n) * 0.5);
  if (uElemKind > 2.5) { float s = step(0.985, hash(floor(p * 90.0))) * (0.6 + 0.4 * sin(uTime * 3.0 + hash(floor(p*90.0)) * 20.0)); bg += s; }
  // tier 6 swaps the backdrop for a starry ink night
  if (uTier >= 6.0) {
    vec3 night = mix(vec3(0.05, 0.03, 0.18), vec3(0.22, 0.08, 0.38), fbm(q * 0.7 + uTime * 0.05));
    float st = step(0.975, hash(floor(p * 120.0))) * (0.5 + 0.5 * sin(uTime * 4.0 + hash(floor(p * 120.0)) * 30.0));
    bg = night + st * vec3(1.0, 0.95, 0.8) + uElem * 0.15;
  }
  // frame by rarity, with a soft bevel toward the window
  vec2 c = (p - 0.5) * uCardSize;
  float edge = -sdRound(c, uCardSize * 0.5, uCardSize.x * 0.085) / (uCardSize.x * 0.07);
  vec3 frame = uRare * (0.75 + 0.35 * smoothstep(0.0, 1.0, edge));
  float paper = (noise(p * 160.0) - 0.5) * 0.08;
  if (uTier < 2.0) frame = mix(frame, vec3(0.96, 0.93, 0.86), 0.45) + paper;
  if (uTier >= 5.0) { float h = fract(p.x * 0.7 + p.y * 0.45 + uTilt.x * 0.6 - uTilt.y * 0.3 + uTime * 0.04); frame = mix(frame, hue(h) * 0.9 + 0.25, 0.75); }
  if (uTier >= 6.0) { float g = 0.55 + 0.45 * sin((p.x + p.y) * 9.0 + uTilt.x * 4.0 + uTime * 0.6); frame = mix(vec3(0.75, 0.5, 0.08), vec3(1.0, 0.92, 0.55), g); }
  // name plate band under the window
  float plate = step(0.06, p.y) * step(p.y, 0.235) * step(0.06, p.x) * step(p.x, 0.94);
  vec3 col = mix(frame, frame * 0.45 + vec3(0.12, 0.04, 0.2), plate * 0.75);
  // window rim shadow
  float rim = w * (1.0 - smoothstep(0.0, 0.02, min(min(p.x - 0.07, 0.93 - p.x), min(p.y - 0.27, 0.91 - p.y))));
  col = mix(col, bg * (1.0 - rim * 0.45), w);
  if (uTier < 2.0) col += paper * 0.6;
  gl_FragColor = vec4(col, m * uAlpha * rub());
}`;

/** Layer 2: the foil sheen, added on top of the background (not the character). */
const SHEEN_FRAG = /* glsl */ `${COMMON}
void main(){
  float m = cardMask();
  if (m < 0.01 || uTier < 3.0) discard;
  vec2 p = vCard;
  float band = p.x * 0.8 + p.y * 0.55 - (0.65 + uTilt.x * 0.9 - uTilt.y * 0.4) - sin(uTime * 0.35) * 0.25;
  float streak = exp(-band * band * 60.0) * 0.55;
  vec3 col = vec3(1.0, 0.97, 0.9) * streak;
  if (uTier >= 5.0) {
    float h = fract(p.x * 1.6 - p.y * 1.1 + uTilt.x * 1.4 + uTilt.y * 0.8 + uTime * 0.05);
    float lines = 0.55 + 0.45 * sin((p.x + p.y) * 90.0);
    col += hue(h) * 0.38 * lines * (0.6 + streak * 2.0);
  }
  if (uTier >= 6.0) {
    vec2 g = floor(p * vec2(60.0, 84.0));
    float tw = step(0.93, hash(g)) * pow(0.5 + 0.5 * sin(uTime * 5.0 + hash(g + 3.1) * 40.0), 6.0);
    col += vec3(1.0, 0.9, 0.55) * tw * 1.4;
  }
  gl_FragColor = vec4(col * m * uAlpha * rub(), 1.0);
}`;

/** Layer 3: the character. Clipped to the window at tier 1; from Frame Break up its top may burst out of the card. */
const CHAR_FRAG = /* glsl */ `${COMMON}
uniform sampler2D uArt; uniform float uHasArt;
void main(){
  vec2 p = vCard;
  float inWin = step(0.07,p.x)*step(p.x,0.93)*step(0.27,p.y)*step(p.y,0.91);
  float breakOut = uTier >= 2.0 ? step(0.0,p.x)*step(p.x,1.0)*step(0.91,p.y)*step(p.y,1.22) : 0.0;
  float keep = max(inWin, breakOut);
  if (keep < 0.5 || uHasArt < 0.5) discard;
  vec4 a = texture2D(uArt, vUv);
  // soft drop shadow inside the window
  float sh = texture2D(uArt, vUv + vec2(-0.025, 0.03)).a * inWin * 0.38;
  vec3 col = a.rgb;
  if (uTier < 2.0) col = mix(col, vec3(dot(col, vec3(0.3,0.59,0.11))), 0.08) * 0.97;
  if (uTier >= 6.0) {
    float e = a.a - texture2D(uArt, vUv + vec2(0.01, -0.012)).a;
    col += vec3(1.0, 0.82, 0.35) * clamp(e * 3.0, 0.0, 1.0) * (0.7 + 0.3 * sin(uTime * 3.0));
  }
  float alpha = max(a.a, sh);
  col = mix(vec3(0.08, 0.02, 0.16), col, a.a / max(alpha, 0.001));
  gl_FragColor = vec4(col, alpha * uAlpha * rub());
}`;

/** Layer 4: printed info (power badge, element, effect, name) from a canvas texture. */
const INFO_FRAG = /* glsl */ `${COMMON}
uniform sampler2D uInfo;
void main(){
  vec4 a = texture2D(uInfo, vUv);
  if (a.a < 0.01) discard;
  gl_FragColor = vec4(a.rgb, a.a * uAlpha * rub());
}`;

/** Layer 0: the card back, a foil star pattern. */
const BACK_FRAG = /* glsl */ `${COMMON}
uniform vec3 uGlow;
void main(){
  float m = cardMask();
  if (m < 0.01) discard;
  vec2 p = vCard;
  vec2 c = (p - 0.5) * uCardSize;
  float d = -sdRound(c, uCardSize * 0.5, uCardSize.x * 0.085);
  vec3 col = mix(vec3(0.2, 0.07, 0.42), vec3(0.42, 0.16, 0.7), p.y);
  vec2 g = fract(p * vec2(6.0, 8.4)) - 0.5;
  float st = 1.0 - smoothstep(0.08, 0.12, length(g) + 0.06 * sin(atan(g.y, g.x) * 5.0));
  col += st * 0.12;
  vec2 cc = (p - 0.5) * vec2(1.0, 1.4);
  float star = 1.0 - smoothstep(0.17, 0.19, length(cc) + 0.07 * sin(atan(cc.y, cc.x) * 5.0 + 1.57));
  col = mix(col, uGlow, star * 0.9);
  float border = 1.0 - smoothstep(4.0, 6.0, d);
  float h = fract(p.x * 0.8 + p.y * 0.5 + uTime * 0.1);
  col = mix(col, mix(uGlow, hue(h), 0.35) + 0.15, border);
  float sweep = exp(-pow(p.x + p.y * 0.6 - fract(uTime * 0.25) * 2.2 + 0.3, 2.0) * 50.0) * 0.35;
  gl_FragColor = vec4(col + sweep, m * uAlpha);
}`;

const ELEM_KIND = { fire: 0, water: 1, bolt: 2, star: 3 };

/** Shared uniform objects so every material of one card moves together. */
export function makeCardUniforms(size) {
  return {
    uTime: { value: 0 }, uTilt: { value: new THREE.Vector2() }, uTier: { value: 1 }, uAlpha: { value: 1 },
    uCardSize: { value: new THREE.Vector2(size.w, size.h) }, uMask: { value: null }, uUseMask: { value: 0 },
    uBreath: { value: 0 },
  };
}

function mat(u, extra, frag, opts = {}) {
  return new THREE.ShaderMaterial({
    uniforms: { ...u, ...extra },
    vertexShader: VERT,
    fragmentShader: frag,
    transparent: true,
    depthWrite: false,
    depthTest: false,
    side: opts.side || THREE.FrontSide,
    blending: opts.blending || THREE.NormalBlending,
  });
}

export function baseMaterial(u, card, elemColor, rareColor) {
  return mat(u, { uElem: { value: new THREE.Color(elemColor) }, uRare: { value: new THREE.Color(rareColor) }, uElemKind: { value: ELEM_KIND[card.element] } }, BASE_FRAG);
}
export function sheenMaterial(u) {
  return mat(u, {}, SHEEN_FRAG, { blending: THREE.AdditiveBlending });
}
export function charMaterial(u, tex) {
  return mat(u, { uArt: { value: tex }, uHasArt: { value: tex ? 1 : 0 } }, CHAR_FRAG);
}
export function infoMaterial(u, tex) {
  return mat(u, { uInfo: { value: tex } }, INFO_FRAG);
}
export function backMaterial(u, glow) {
  return mat(u, { uGlow: { value: new THREE.Color(glow) } }, BACK_FRAG);
}
