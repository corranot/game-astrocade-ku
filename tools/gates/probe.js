// Plan helper: boots a game with the gates' host shim, screenshots it and lists visible buttons and canvases,
// so a plan (tools/gates/plans/<game>.json) can name the start taps and the stick. Usage: node tools/gates/probe.js <gameDir> [outJpg]
const { open, startFlow } = require('./common');
(async () => {
  const A = await open(process.argv[2]); await startFlow(A);
  const info = await A.ev(() => { const v = (e) => { const r = e.getBoundingClientRect(), s = getComputedStyle(e); return r.width > 4 && r.height > 4 && s.visibility !== 'hidden' && s.display !== 'none' && +s.opacity > 0.05 && r.bottom > 0 && r.top < innerHeight; };
    const T = window.__gates; return { cam: !!T.cam, sceneKids: T.scene && T.scene.children.length, pr: T.renderer && T.renderer.getPixelRatio(),
      buttons: [...document.querySelectorAll('button,[role=button],.btn,.kit-btn')].filter(v).map((e) => { const r = e.getBoundingClientRect(); return [(e.id || String(e.className).slice(0, 24)), (e.innerText || e.getAttribute('aria-label') || '').trim().slice(0, 18), Math.round(r.x + r.width / 2), Math.round(r.y + r.height / 2)]; }).slice(0, 40) }; });
  await A.shot(process.argv[3] || '/tmp/probe.jpg');
  console.log(JSON.stringify(Object.assign(info, { errs: A.errs.concat(await A.ev(() => window.__errs)) })));
  await A.close();
})();
