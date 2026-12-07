// WebGL2 backend: textured quads, tinted dots and boxes, and the liquid (blobs -> field -> threshold shader).
// Colours are premultiplied. All sizes are in the 720x1280 game space.
import { WORLD_W, WORLD_H } from './geometry.js';
import { R as PR } from './sim.js';

const VS = `#version 300 es
in vec2 a; uniform vec2 uPos, uSize, uAnchor, uShake; uniform vec3 uCam; uniform float uRot; out vec2 v;
void main() { v = a; vec2 p = (a - uAnchor) * uSize; float c = cos(uRot), s = sin(uRot);
  p = vec2(p.x * c - p.y * s, p.x * s + p.y * c) + uPos + uShake; p = (p - uCam.yz) * uCam.x + uCam.yz;
  gl_Position = vec4(p.x / ${WORLD_W / 2}.0 - 1.0, 1.0 - p.y / ${WORLD_H / 2}.0, 0.0, 1.0); }`;
const FS = `#version 300 es
precision mediump float; in vec2 v; uniform sampler2D uTex; uniform vec4 uColor; out vec4 o;
void main() { o = texture(uTex, v) * vec4(uColor.rgb * uColor.a, uColor.a); }`;
// One soft blob per particle: water red, lava green, mud blue, snow in the alpha channel.
const BVS = `#version 300 es
in vec2 a; in vec3 b; out vec2 v; out float k;
void main() { v = a; k = b.z; vec2 p = b.xy + a * ${(PR * 3.1).toFixed(1)};
  gl_Position = vec4(p.x / ${WORLD_W / 2}.0 - 1.0, p.y / ${WORLD_H / 2}.0 - 1.0, 0.0, 1.0); }`;
const BFS = `#version 300 es
precision mediump float; in vec2 v; in float k; out vec4 o;
void main() { float d = max(0.0, 1.0 - dot(v, v)); d = d * d * 0.62; o = k < 0.5 ? vec4(d, 0.0, 0.0, 0.0) : k < 1.5 ? vec4(0.0, d, 0.0, 0.0) : k < 2.5 ? vec4(0.0, 0.0, d, 0.0) : vec4(0.0, 0.0, 0.0, d); }`;
// The field becomes one liquid body: a crisp edge, a dark outline, a light rim, foam on top and a moving shine.
const LFS = `#version 300 es
precision mediump float; in vec2 v; uniform sampler2D uTex; uniform float uT; out vec4 o;
void main() {
  vec2 uv = vec2(v.x, v.y + sin(v.x * 46.0 + uT * 4.0) * 0.0012);
  vec4 field = texture(uTex, uv); vec3 f = field.rgb; float snow = step(max(f.r, max(f.g, f.b)), field.a), x = max(max(f.r, max(f.g, f.b)), field.a);
  float mud = (1.0 - snow) * step(max(f.r, f.g), f.b), lava = (1.0 - snow) * (1.0 - mud) * step(f.r, f.g);
  vec4 up = texture(uTex, uv - vec2(0.0, 0.016)); float above = snow > 0.5 ? up.a : mud > 0.5 ? up.b : lava > 0.5 ? up.g : up.r;
  float T = 0.42, body = smoothstep(T - 0.025, T + 0.025, x), ink = smoothstep(T - 0.13, T - 0.08, x);
  vec3 base = mix(mix(vec3(0.16, 0.55, 0.86), vec3(0.87, 0.33, 0.10), lava), vec3(0.50, 0.33, 0.18), mud);
  vec3 deep = mix(mix(vec3(0.10, 0.40, 0.74), vec3(0.72, 0.20, 0.07), lava), vec3(0.36, 0.22, 0.11), mud);
  vec3 lite = mix(mix(vec3(0.62, 0.86, 0.98), vec3(1.00, 0.74, 0.28), lava), vec3(0.70, 0.52, 0.32), mud);
  base = mix(base, vec3(0.78, 0.92, 0.99), snow); deep = mix(deep, vec3(0.55, 0.76, 0.89), snow); lite = mix(lite, vec3(0.99, 1.0, 1.0), snow);
  vec3 c = mix(base, deep, smoothstep(0.55, 1.0, x) * 0.55);
  float rim = 1.0 - smoothstep(T + 0.03, T + 0.16, x), foam = 1.0 - smoothstep(T - 0.05, T + 0.12, above);
  c = mix(c, lite, max(rim * 0.55, foam * 0.9));
  float shine = sin(v.x * 30.0 - v.y * 22.0 + uT * (lava > 0.5 ? 1.2 : 2.2)); c += smoothstep(0.93, 1.0, shine) * 0.10 * (1.0 - mud);
  vec3 col = mix(vec3(0.10, 0.07, 0.05), c, body); float a = max(body, ink * 0.75);
  o = vec4(col * a, a);
}`;

export function createGL(canvas) {
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, premultipliedAlpha: true, powerPreference: 'high-performance' });
  if (!gl) return null;
  const FW = WORLD_W / 2, FH = WORLD_H / 2, MAXP = 512, blobs = new Float32Array(MAXP * 3);
  let prog, bprog, lprog, quad, U, field, fbo, blobBuf, vaoQuad, vaoBlob, texes, white, dot, shake = [0, 0], cam = [1, 360, 640], lost = false;
  const compile = (vs, fs) => {
    const p = gl.createProgram();
    for (const [t, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const s = gl.createShader(t); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); gl.attachShader(p, s); }
    gl.bindAttribLocation(p, 0, 'a'); gl.bindAttribLocation(p, 1, 'b'); gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    return p;
  };
  const uni = p => { const o = {}; for (const n of ['uPos', 'uSize', 'uAnchor', 'uShake', 'uCam', 'uRot', 'uTex', 'uColor', 'uT']) o[n] = gl.getUniformLocation(p, n); return o; };
  function init() {
    prog = compile(VS, FS); bprog = compile(BVS, BFS); lprog = compile(VS, LFS); U = { s: uni(prog), l: uni(lprog) }; texes = new WeakMap();
    quad = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
    vaoQuad = gl.createVertexArray(); gl.bindVertexArray(vaoQuad); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    const cen = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, cen); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    vaoBlob = gl.createVertexArray(); gl.bindVertexArray(vaoBlob); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    blobBuf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, blobBuf); gl.bufferData(gl.ARRAY_BUFFER, blobs.byteLength, gl.DYNAMIC_DRAW);
    gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 0, 0); gl.vertexAttribDivisor(1, 1);
    field = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, field); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, FW, FH, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    for (const [k, val] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, val);
    fbo = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, field, 0); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.enable(gl.BLEND); gl.disable(gl.DEPTH_TEST);
    const w1 = document.createElement('canvas'); w1.width = w1.height = 2; const c1 = w1.getContext('2d'); c1.fillStyle = '#fff'; c1.fillRect(0, 0, 2, 2); white = w1;
    const d1 = document.createElement('canvas'); d1.width = d1.height = 64; const c2 = d1.getContext('2d'), gr = c2.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, '#fff'); gr.addColorStop(0.55, '#fff'); gr.addColorStop(1, 'rgba(255,255,255,0)'); c2.fillStyle = gr; c2.fillRect(0, 0, 64, 64); dot = d1;
  }
  init();
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); lost = true; });
  canvas.addEventListener('webglcontextrestored', () => { init(); lost = false; });
  function tex(src) {
    let t = texes.get(src);
    if (!t) {
      t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
      gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); texes.set(src, t);
    } else gl.bindTexture(gl.TEXTURE_2D, t);
  }
  function draw(src, x, y, w, h, rot, r, g, b, a, ax, ay, add) {
    if (lost) return;
    const u = U.s; gl.useProgram(prog); gl.bindVertexArray(vaoQuad); tex(src);
    gl.blendFunc(gl.ONE, add ? gl.ONE : gl.ONE_MINUS_SRC_ALPHA);
    gl.uniform2f(u.uPos, x, y); gl.uniform2f(u.uSize, w, h); gl.uniform2f(u.uAnchor, ax, ay); gl.uniform2f(u.uShake, shake[0], shake[1]);
    gl.uniform3f(u.uCam, cam[0], cam[1], cam[2]); gl.uniform1f(u.uRot, rot); gl.uniform4f(u.uColor, r, g, b, a); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }
  return {
    kind: 'webgl2',
    begin() { gl.viewport(0, 0, WORLD_W, WORLD_H); gl.clearColor(0.36, 0.58, 0.26, 1); gl.clear(gl.COLOR_BUFFER_BIT); shake[0] = shake[1] = 0; cam[0] = 1; },
    camera(z, x, y) { cam[0] = z; cam[1] = x; cam[2] = y; },
    shake(x, y) { shake[0] = x; shake[1] = y; },
    img(src, x, y, w, h, rot = 0, alpha = 1, ax = 0.5, ay = 0.5, add = false) { draw(src, x, y, w, h, rot, 1, 1, 1, alpha, ax, ay, add); },
    dot(x, y, r, c, alpha, add) { draw(dot, x, y, r * 2.6, r * 2.6, 0, c[0], c[1], c[2], alpha, 0.5, 0.5, add); },
    box(x, y, w, h, rot, c, alpha) { draw(white, x, y, w, h, rot, c[0], c[1], c[2], alpha, 0.5, 0.5, false); },
    fill(c, alpha) { const s0 = shake[0], s1 = shake[1], z = cam[0]; shake[0] = shake[1] = 0; cam[0] = 1; draw(white, 0, 0, WORLD_W, WORLD_H, 0, c[0], c[1], c[2], alpha, 0, 0, false); shake[0] = s0; shake[1] = s1; cam[0] = z; },
    setWarm() { }, warm(src) { if (!lost) tex(src); }, // upload a picture before its first draw
    // Free the GPU context now. If the browser frees it later by itself, that costs one long frame in the middle of the game.
    destroy() { lost = true; try { const e = gl.getExtension('WEBGL_lose_context'); e && e.loseContext(); } catch (e) { } },
    forget(src) { const t = texes.get(src); if (t) { gl.deleteTexture(t); texes.delete(src); } },
    liquid(w, t, box) {
      if (lost) return;
      let n = 0;
      for (let i = 0; i < w.n && n < MAXP; i++) if (w.alive[i]) { blobs[n * 3] = w.x[i]; blobs[n * 3 + 1] = w.y[i]; blobs[n * 3 + 2] = w.type[i]; n++; }
      if (!n) return;
      gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.viewport(0, 0, FW, FH); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
      gl.useProgram(bprog); gl.bindVertexArray(vaoBlob); gl.bindBuffer(gl.ARRAY_BUFFER, blobBuf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, blobs, 0, n * 3);
      gl.blendFunc(gl.ONE, gl.ONE); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, WORLD_W, WORLD_H);
      // the liquid shader runs only inside the box of the level shape (with room for the camera and the shake)
      if (box) { gl.enable(gl.SCISSOR_TEST); gl.scissor(Math.max(0, box.x - 90), Math.max(0, WORLD_H - (box.y + box.h) - 110), box.w + 180, box.h + 220); }
      const u = U.l; gl.useProgram(lprog); gl.bindVertexArray(vaoQuad); gl.bindTexture(gl.TEXTURE_2D, field); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.uniform2f(u.uPos, 0, 0); gl.uniform2f(u.uSize, WORLD_W, WORLD_H); gl.uniform2f(u.uAnchor, 0, 0); gl.uniform2f(u.uShake, shake[0], shake[1]);
      gl.uniform3f(u.uCam, cam[0], cam[1], cam[2]); gl.uniform1f(u.uRot, 0); gl.uniform1f(u.uT, t); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      gl.disable(gl.SCISSOR_TEST);
    },
  };
}
