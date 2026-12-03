// PROTOTYPE - NOT FOR PRODUCTION
// HoloPop Card Shop: the card shaders. One material per card layer, all sharing the card-space helpers:
// rounded-card mask, the art window, the rub mask (Polish Bench preview) and the 6 visual tiers:
// 1 Matte Paper, 2 Frame Break, 3 3D Depth, 4 Alive FX, 5 Rainbow Prism Foil, 6 Mythic Gold / Starry Ink.
// Frames climb paper, silver, gold, crystal, prism, cosmic gold; one key light that follows the finger lights the
// bevels, the character's rim, the slab's edge and the specular sweep, so the whole card reads as one object.
// THREE is the global the page's library script sets (window.THREE), read only at call time.

const COMMON = /* glsl */ `
uniform float uTime; uniform vec2 uTilt; uniform float uTier; uniform float uAlpha;
uniform vec2 uCardSize; uniform sampler2D uMask; uniform float uUseMask;
varying vec2 vUv; varying vec2 vCard;
float sdRound(vec2 p, vec2 b, float r){ vec2 q = abs(p) - b + r; return length(max(q,0.0)) + min(max(q.x,q.y),0.0) - r; }
float sdCard(vec2 c){ return sdRound(c, uCardSize * 0.5, uCardSize.x * 0.085); }
float cardMask(){ float d = sdCard((vCard - 0.5) * uCardSize); return 1.0 - smoothstep(-1.0, 0.8, d); }
// the art window, in card space: x 0.07..0.93, y 0.27..0.91, softly rounded; < 0 inside (px)
float winSdAt(vec2 p){ return sdRound((p - vec2(0.5, 0.59)) * uCardSize, vec2(0.43, 0.32) * uCardSize, uCardSize.x * 0.03); }
float winSd(){ return winSdAt(vCard); }
float windowMask(){ return 1.0 - smoothstep(-0.6, 0.6, winSd()); }
float rub(){ return uUseMask > 0.5 ? texture2D(uMask, vCard).r : 1.0; }
float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }
// a round twinkling star field: density d (0..1 kept), grid size g
float stars(vec2 p, float g, float keepAbove, float sp){ vec2 c = p * g; vec2 i = floor(c); float h = hash(i);
  float r = length(fract(c) - 0.5 - (vec2(hash(i + 1.7), hash(i + 4.3)) - 0.5) * 0.4);
  return step(keepAbove, h) * smoothstep(0.32, 0.0, r) * (0.55 + 0.45 * sin(uTime * sp + h * 30.0)); }
float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x), mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x), f.y); }
float fbm(vec2 p){ float a = 0.5, s = 0.0; for (int i = 0; i < 4; i++){ s += a*noise(p); p *= 2.03; a *= 0.5; } return s; }
vec3 hue(float h){ return clamp(abs(mod(h*6.0+vec3(0,4,2),6.0)-3.0)-1.0, 0.0, 1.0); }
// one key light that swings with the finger, so bevels, foil and rims all catch the same light
vec3 keyLight(){ return normalize(vec3(-0.45 + uTilt.x * 0.9, 0.55 - uTilt.y * 0.7, 0.75)); }
// the moving specular band: an automatic sweep every few seconds plus the finger's tilt
float sweepBand(vec2 p){ float pos = mix(-0.7, 2.3, fract(uTime * 0.17)); return (p.x * 0.8 + p.y * 0.55) - (pos + uTilt.x * 0.9 - uTilt.y * 0.4); }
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

/**
 * Layer 1: element background behind a parallax window, and the bevelled frame around it. The frame's material
 * climbs with the visual tier: paper, silver, gold, crystal, prism, cosmic gold. A glowing line in the rarity
 * colour runs around the window; the key light rakes across the bevels.
 */
const BASE_FRAG = /* glsl */ `${COMMON}
uniform vec3 uElem; uniform vec3 uRare; uniform float uElemKind; uniform float uRareLvl;
vec3 envMetal(vec3 n, vec3 dark, vec3 lite, vec2 p){
  float k = clamp(0.5 + 0.5 * n.y + 0.2 * n.x, 0.0, 1.0);
  float band = 0.5 + 0.5 * sin((p.x * 1.3 - p.y * 2.1) * 7.0 + uTilt.x * 5.0 - uTilt.y * 3.0);
  return mix(dark, lite, clamp(k * 0.55 + band * 0.6, 0.0, 1.0));
}
void main(){
  float m = cardMask();
  if (m < 0.01) discard;
  vec2 p = vCard;
  float W = uCardSize.x;
  vec2 c = (p - 0.5) * uCardSize;
  vec2 e = vec2(1.0, 0.0);
  float dO = -sdCard(c);
  vec2 gO = vec2(sdCard(c + e.xy) - sdCard(c - e.xy), sdCard(c + e.yx) - sdCard(c - e.yx));
  vec2 ec = e / uCardSize;
  float dW = winSdAt(p);
  vec2 gW = vec2(winSdAt(p + ec.xy) - winSdAt(p - ec.xy), winSdAt(p + vec2(0.0, ec.x * uCardSize.x / uCardSize.y)) - winSdAt(p - vec2(0.0, ec.x * uCardSize.x / uCardSize.y)));
  vec2 pc = (p - vec2(0.5, 0.1475)) * uCardSize; vec2 pb = vec2(0.44, 0.0875) * uCardSize;
  float dP = sdRound(pc, pb, W * 0.04);
  vec2 gP = vec2(sdRound(pc + e.xy, pb, W * 0.04) - sdRound(pc - e.xy, pb, W * 0.04), sdRound(pc + e.yx, pb, W * 0.04) - sdRound(pc - e.yx, pb, W * 0.04));
  // ---- window: element background, shifted against the tilt so it sits deeper than the frame
  float depth = uTier >= 3.0 ? 1.0 : 0.4;
  vec2 pp = p + vec2(-uTilt.x * 0.07, uTilt.y * 0.06) * depth;
  float alive = uTier >= 4.0 ? 1.0 : (uTier >= 3.0 ? 0.25 : 0.0);
  float t = uTime * alive;
  vec2 q = pp * vec2(3.0, 4.2);
  float n;
  if (uElemKind < 0.5) n = fbm(q + vec2(0.0, -t * 1.2));
  else if (uElemKind < 1.5) n = fbm(q * 0.8 + vec2(t * 0.3, t * 0.5));
  else if (uElemKind < 2.5) n = abs(fract((q.x + q.y * 0.6) * 1.4 - t * 0.8) - 0.5) * 2.0;
  else n = fbm(q * 1.3 + t * 0.15);
  vec3 bg = mix(uElem * 0.5, mix(uElem, vec3(1.0), 0.45), n);
  bg = mix(bg, vec3(1.0, 0.97, 0.9), 0.24 * (1.0 - pp.y));
  if (uElemKind > 1.5 && uElemKind < 2.5) bg = mix(bg, vec3(1.0, 0.95, 0.6), smoothstep(0.85, 1.0, 1.0 - n) * 0.5);
  if (uElemKind > 2.5) bg += stars(pp, 40.0, 0.9, 3.0);
  if (uTier >= 6.0) {
    vec3 night = mix(vec3(0.05, 0.03, 0.18), vec3(0.22, 0.08, 0.38), fbm(q * 0.7 + uTime * 0.05));
    bg = night + stars(pp, 46.0, 0.86, 4.0) * vec3(1.0, 0.95, 0.8) + uElem * 0.15;
  }
  // a soft light pool from above and an inner shadow under the frame lip
  bg *= 0.6 + 0.4 * smoothstep(0.0, W * 0.07, -dW);
  bg *= 0.9 + 0.18 * smoothstep(0.3, 0.9, pp.y);
  if (uTier < 2.0) bg = mix(bg, vec3(dot(bg, vec3(0.3, 0.59, 0.11))), 0.12) + (noise(p * 170.0) - 0.5) * 0.05;
  // ---- frame height field: outer bevel, window bevel, plate bevel
  float bO = W * 0.045, bI = W * 0.03;
  float hO = smoothstep(0.0, bO, dO), hI = smoothstep(0.0, bI, dW), hP = smoothstep(0.0, bI, dP);
  vec2 nxy = normalize(gO + 1e-5) * (1.0 - hO) * 1.3 - normalize(gW + 1e-5) * (1.0 - hI) * 1.1 - normalize(gP + 1e-5) * (1.0 - hP) * 0.9;
  vec3 nr = normalize(vec3(nxy, 1.0));
  vec3 L = keyLight();
  float dif = clamp(dot(nr, L), 0.0, 1.0);
  float spec = pow(max(dot(reflect(-L, nr), vec3(0.0, 0.0, 1.0)), 0.0), 18.0);
  vec3 fr; float sk;
  if (uTier < 1.5) { fr = mix(vec3(0.96, 0.93, 0.86), uRare, 0.32) + (noise(p * 160.0) - 0.5) * 0.08; fr *= 0.72 + 0.36 * dif; sk = 0.1; }
  else if (uTier < 2.5) { fr = envMetal(nr, vec3(0.4, 0.43, 0.53), vec3(0.98, 0.99, 1.0), p); fr = mix(fr, fr * (uRare * 0.6 + 0.6), 0.35); sk = 0.75; }
  else if (uTier < 3.5) { fr = envMetal(nr, vec3(0.48, 0.26, 0.04), vec3(1.0, 0.88, 0.5), p); sk = 0.85; }
  else if (uTier < 4.5) {
    vec2 fq = p * vec2(7.0, 10.0);
    float fac = abs(sin(fq.x + fq.y * 0.6 + uTilt.x * 2.0)) * abs(sin(fq.x * 0.7 - fq.y + uTilt.y * 2.0));
    fr = mix(uRare * 0.55 + 0.12, vec3(0.88, 0.97, 1.0), fac * 0.65 + 0.2 * nr.y); sk = 1.0;
  } else if (uTier < 5.5) {
    float h = fract(p.x * 0.7 + p.y * 0.45 + uTilt.x * 0.6 - uTilt.y * 0.3 + uTime * 0.04);
    fr = envMetal(nr, hue(h) * 0.5 + 0.08, hue(h + 0.12) * 0.4 + 0.62, p); sk = 1.0;
  } else {
    fr = envMetal(nr, vec3(0.52, 0.3, 0.04), vec3(1.0, 0.93, 0.6), p);
    fr += vec3(1.0, 0.95, 0.75) * stars(p * vec2(1.0, 1.4), 34.0, 0.86, 4.0) * 0.8;
    sk = 1.1;
  }
  fr += spec * sk;
  // ---- the name plate: dark glass with a gloss line along its top
  float inP = 1.0 - smoothstep(-0.6, 0.6, dP);
  float py = clamp((p.y - 0.06) / 0.175, 0.0, 1.0);
  vec3 plate = mix(vec3(0.05, 0.01, 0.13), vec3(0.2, 0.07, 0.34), py) + uRare * 0.1;
  plate += exp(-pow((0.235 - p.y) * uCardSize.y - 3.0, 2.0) / 5.0) * 0.22;
  plate *= 0.8 + 0.25 * smoothstep(0.0, W * 0.05, -dP);
  vec3 col = mix(fr, plate, inP);
  // ---- glowing rarity line around the window (pulses on epic and mythic)
  float line = 1.0 - smoothstep(0.7, 1.9, abs(dW - bI * 1.05));
  float pulse = uRareLvl >= 2.0 ? 0.8 + 0.35 * sin(uTime * 3.0) : 1.0;
  col = mix(col, uRare * 1.2 + 0.18, line * 0.9 * pulse * step(0.5, uRareLvl + 0.5 * step(2.0, uTier)));
  // ---- window over all of it, then a crisp dark outline at the card's edge
  col = mix(col, bg, windowMask());
  col *= mix(0.45, 1.0, smoothstep(0.0, 1.6, dO));
  gl_FragColor = vec4(col, m * uAlpha * rub());
}`;

/** Layer 2: foil over the background (not the character): rainbow holo with sparkle cells, gold glitter. */
const SHEEN_FRAG = /* glsl */ `${COMMON}
void main(){
  float m = cardMask();
  if (m < 0.01 || uTier < 3.0) discard;
  vec2 p = vCard;
  float b = sweepBand(p);
  float tl = clamp(length(uTilt), 0.0, 1.0);
  vec3 col = vec3(1.0, 0.97, 0.9) * exp(-b * b * 4.0) * 0.06 * (0.4 + tl);
  // soft four-point star glints in a cell grid, each catching the light at its own angle
  vec2 gc = p * vec2(30.0, 42.0);
  vec2 gi = floor(gc), gf = fract(gc) - 0.5;
  float cell = hash(gi);
  vec2 off = (vec2(hash(gi + 7.1), hash(gi + 3.7)) - 0.5) * 0.5;
  vec2 d = gf - off;
  float star = max(0.0, 1.0 - length(d) * 6.0) + max(0.0, 1.0 - abs(d.x) * 22.0 - abs(d.y) * 3.2) * 0.6 + max(0.0, 1.0 - abs(d.y) * 22.0 - abs(d.x) * 3.2) * 0.6;
  float catchL = pow(max(0.0, sin(uTilt.x * 9.0 + uTilt.y * 7.0 + cell * 40.0 + uTime * 1.5)), 10.0);
  if (uTier >= 5.0 && uTier < 6.0) {
    float h = fract(p.x * 1.6 - p.y * 1.1 + uTilt.x * 1.4 + uTilt.y * 0.8 + uTime * 0.05);
    float lines = 0.8 + 0.2 * sin((p.x + p.y) * 70.0);
    float strength = 0.24 + 0.4 * tl;
    col += hue(h) * strength * lines * (0.6 + exp(-b * b * 30.0) * 1.6);
    col += vec3(1.0) * step(0.8, cell) * star * catchL * 0.9;
  }
  if (uTier >= 6.0) {
    // mythic gold: warm glitter that flares as the light passes, no rainbow
    float g2 = exp(-b * b * 18.0);
    col += vec3(1.0, 0.82, 0.4) * (0.06 + 0.2 * g2) * (0.7 + 0.3 * noise(p * 60.0 + uTilt * 4.0));
    col += vec3(1.0, 0.9, 0.6) * step(0.78, cell) * star * (catchL + 0.25 * pow(0.5 + 0.5 * sin(uTime * 4.0 + cell * 30.0), 6.0)) * 1.1;
  }
  gl_FragColor = vec4(col * m * uAlpha * rub(), 1.0);
}`;

/** Layer 3: the character. Clipped to the window at tier 1; from Frame Break up its top bursts out of the card. */
const CHAR_FRAG = /* glsl */ `${COMMON}
uniform sampler2D uArt; uniform float uHasArt;
void main(){
  vec2 p = vCard;
  float inWin = windowMask();
  float breakOut = uTier >= 2.0 ? step(0.0, p.x) * step(p.x, 1.0) * step(0.9, p.y) * step(p.y, 1.24) : 0.0;
  float keep = max(inWin, breakOut);
  if (keep < 0.01 || uHasArt < 0.5) discard;
  vec4 a = texture2D(uArt, vUv);
  a.a *= keep;
  // soft drop shadow that falls on the window and on the frame under a Frame Break head; it slides with the light
  vec3 L = keyLight();
  vec2 so = vec2(L.x, L.y) * vec2(0.04, -0.035);
  float sh = texture2D(uArt, vUv + so).a * keep * cardMask() * (uTier >= 3.0 ? 0.48 : 0.36);
  vec3 col = a.rgb;
  if (uTier < 2.0) col = mix(col, vec3(dot(col, vec3(0.3, 0.59, 0.11))), 0.08) * 0.97;
  // rim light on the edges that face the key light
  float edge = clamp((a.a - texture2D(uArt, vUv + normalize(L.xy) * 0.014).a) * 2.5, 0.0, 1.0);
  vec3 rimCol = vec3(1.0, 0.95, 0.85) * (uTier >= 3.0 ? 0.6 : uTier >= 2.0 ? 0.32 : 0.0);
  if (uTier >= 5.0) rimCol = hue(fract(p.y * 1.2 + uTilt.x * 0.8 + uTime * 0.08)) * 0.55 + 0.35;
  col += rimCol * edge;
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

/** Layer 5: the laminate gloss over everything: the specular sweep and a hotspot that follows the light. */
const GLOSS_FRAG = /* glsl */ `${COMMON}
void main(){
  float m = cardMask();
  if (m < 0.01 || uTier < 2.0) discard;
  vec2 p = vCard;
  float b = sweepBand(p);
  vec3 L = keyLight();
  vec2 hp = p - vec2(0.5 + L.x * 0.45, 0.5 + L.y * 0.4);
  float hot = exp(-dot(hp, hp) * 9.0) * 0.09;
  float streak = exp(-b * b * 55.0) * (uTier >= 5.0 ? 0.34 : uTier >= 3.0 ? 0.28 : 0.2) + exp(-b * b * 6.0) * 0.04;
  vec3 col = vec3(1.0, 0.98, 0.94) * (streak + hot);
  gl_FragColor = vec4(col * m * uAlpha * rub(), 1.0);
}`;

/** Layer 0: the card back, a foil star pattern. */
const BACK_FRAG = /* glsl */ `${COMMON}
uniform vec3 uGlow;
void main(){
  float m = cardMask();
  if (m < 0.01) discard;
  vec2 p = vCard;
  vec2 c = (p - 0.5) * uCardSize;
  float d = -sdCard(c);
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
  col *= mix(0.5, 1.0, smoothstep(0.0, 1.6, d));
  gl_FragColor = vec4(col + sweep, m * uAlpha);
}`;

/** The card's thickness: the side walls of an extruded rounded slab, lit by the same key light. */
const SLAB_VERT = /* glsl */ `
varying vec3 vN;
void main(){ vN = normalize(normalMatrix * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
const SLAB_FRAG = /* glsl */ `
uniform vec3 uEdge; uniform float uAlpha; uniform vec2 uTilt;
varying vec3 vN;
void main(){
  vec3 L = normalize(vec3(-0.45 + uTilt.x * 0.9, 0.55 - uTilt.y * 0.7, 0.75));
  vec3 n = normalize(vN);
  float d = 0.4 + 0.6 * max(dot(n, L), 0.0);
  float s = pow(max(dot(reflect(-L, n), vec3(0.0, 0.0, 1.0)), 0.0), 14.0) * 0.55;
  gl_FragColor = vec4(uEdge * d + s, uAlpha);
}`;

const ELEM_KIND = { fire: 0, water: 1, bolt: 2, star: 3 };
const RARE_LVL = { common: 0, rare: 1, epic: 2, mythic: 3 };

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
  return mat(u, { uElem: { value: new THREE.Color(elemColor) }, uRare: { value: new THREE.Color(rareColor) }, uElemKind: { value: ELEM_KIND[card.element] }, uRareLvl: { value: RARE_LVL[card.rarity] } }, BASE_FRAG);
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
export function glossMaterial(u) {
  return mat(u, {}, GLOSS_FRAG, { blending: THREE.AdditiveBlending });
}
export function slabMaterial(u, edge) {
  return new THREE.ShaderMaterial({
    uniforms: { uEdge: { value: new THREE.Color(edge) }, uAlpha: u.uAlpha, uTilt: u.uTilt },
    vertexShader: SLAB_VERT, fragmentShader: SLAB_FRAG, transparent: true, depthWrite: false, depthTest: false,
  });
}
export function backMaterial(u, glow) {
  return mat(u, { uGlow: { value: new THREE.Color(glow) } }, BACK_FRAG);
}
