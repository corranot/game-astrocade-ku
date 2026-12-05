// Usage: node production/qa/evidence/kitty-winter-skate/lowgpu-perf-2026-12-05/probe.js prototypes/kitty-winter-skate <dpr> <cores> <label> [gpu name]
// usage: node probe.js <gameDir> <dpr> <cores> <label>
const path = require('path');
const { open, startFlow } = require('../../../../../tools/gates/common');
(async () => {
  const [dir, dpr, cores, label, gpu] = process.argv.slice(2);
  const init = (gpu ? `{const gp=WebGLRenderingContext.prototype.getParameter, g2=WebGL2RenderingContext.prototype.getParameter; const f=(o)=>function(p){ if(p===0x9246||p===0x1F01) return ${JSON.stringify(gpu||'')}; return o.call(this,p);}; WebGLRenderingContext.prototype.getParameter=f(gp); WebGL2RenderingContext.prototype.getParameter=f(g2);}` : '') + `Object.defineProperty(navigator,'hardwareConcurrency',{get:()=>${+cores}}); Object.defineProperty(navigator,'deviceMemory',{get:()=>${+cores<=4?2:8}});`;
  const A = await open(dir, { dpr: +dpr, init });
  await startFlow(A); await A.wait(1500);
  // move the stick a bit
  await A.down(90, 600); for (let i = 0; i < 10; i++) { await A.move(90, 560); await A.wait(100); } await A.up(90, 560); await A.wait(800);
  const r = await A.ev(() => {
    const g = window.__game, R = g.renderer, gl = R.getContext(), T = window.THREE;
    let calls = 0, tris = 0, n = 6; R.info.autoReset = false;
    for (let i = 0; i < n; i++) { R.info.reset(); R.render(g.scene, g.camera || window.__gates.cam); calls += R.info.render.calls; tris += R.info.render.triangles; }
    R.info.autoReset = true;
    const mats = new Set(); g.scene.traverse((o) => { if ((o.isMesh || o.isPoints) && o.visible) (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => mats.add(m)); });
    let disc = 0, discNames = [], ds = 0; const hasDisc = (prog, m) => { if (m && (m.alphaTest > 0 || m.alphaHash)) return true; if (!prog) return false; return gl.getAttachedShaders(prog.program).some((s) => /vKwsSee/.test(gl.getShaderSource(s))); };
    for (const m of mats) { const pr = R.properties.get(m).currentProgram; if (hasDisc(pr, m)) { disc++; discNames.push(m.type + (m.name ? ':' + m.name : '')); } if (m.side === T.DoubleSide) ds++; }
    const groundM = g.park.ground.material, gp = R.properties.get(groundM).currentProgram;
    const cam = window.__gates.cam, hp = g.skater.root.position, cL = cam.position.distanceTo(hp);
    return { tier: g.quality, potato: !!g.potato, dpr: R.getPixelRatio(), buf: [R.domElement.width, R.domElement.height], px: R.domElement.width * R.domElement.height,
      calls: Math.round(calls / n), tris: Math.round(tris / n), mats: mats.size, discardMats: disc, discNames: [...new Set(discNames)].join(','), doubleSide: ds,
      groundDiscard: hasDisc(gp, groundM), groundSide: groundM.side, shadowCast: g.sun.castShadow, shadowMap: g.sun.shadow.mapSize.x, shadowEnabled: R.shadowMap.enabled,
      lambert: !!g.lambert, gpu: g.gpu, top: (() => { const a = []; g.scene.traverse((o) => { if (!o.isMesh || !o.visible) return; const gg = o.geometry, t = (gg.index ? gg.index.count : gg.attributes.position.count) / 3 * (o.isInstancedMesh ? o.count : 1); a.push([(o.name || (o.geometry.type + ":" + o.material.type)) + (o.isInstancedMesh ? 'x' + o.count : ''), Math.round(t)]); }); return a.sort((x, y) => y[1] - x[1]).slice(0, 20); })(), cL: +cL.toFixed(2), sgCalls: g.sgPerFrame, qLog: g.qLog || null };
  });
  console.log(label, JSON.stringify(r), 'errs', A.errs.length, A.gl.length);
  await A.close();
})();
