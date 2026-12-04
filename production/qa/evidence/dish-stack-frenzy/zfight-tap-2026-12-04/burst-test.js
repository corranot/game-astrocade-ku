const { open, startFlow } = require('/home/user/game-astrocade-ku/tools/gates/common');
(async () => {
  const A = await open(process.argv[2], { dpr: 1 });
  try {
    await startFlow(A); await A.wait(1200);
    await A.ev('(__game.endFtue && __game.endFtue(true), 0)'); await A.wait(500);
    await A.ev(`(window.__log=[], (()=>{const g=__game,o=g.tapDish.bind(g); g.tapDish=(i)=>{const r=o(i); __log.push(i+':'+(r&&r.kind)); return r;};})(), 0)`);
    // dish points: centre and the rim edge (full-shape check)
    const pts = await A.ev(`(()=>{const g=__game,out=[];for(let i=0;i<g.views.length;i++){const v=g.views[i];if(!v||!g.shift.slots[i]||i>=8)continue;const c=g.project(v.x,v.y+0.08,v.z),e=g.project(v.x+0.36,v.y+0.06,v.z);out.push({i,t:v.type,c,e});}return out;})()`);
    const res = {};
    // 1) burst: 10 taps at 10 taps/s on dish centres, each 30 ms down
    for (let k = 0; k < 10; k++) { const p = pts[k % pts.length].c; await A.down(p.x, p.y); await A.wait(30); await A.up(p.x, p.y); await A.wait(70); }
    await A.wait(300); res.burst = await A.ev('__log.splice(0)');
    await A.ev('(__game.dropAll&&__game.dropAll(),0)'); await A.wait(1500);
    // 2) rim taps: touch near the dish edge, not its centre
    const pts2 = await A.ev(`(()=>{const g=__game,out=[];for(let i=0;i<8;i++){const v=g.views[i];if(!v||!g.shift.slots[i])continue;const e=g.project(v.x+0.3,v.y+0.05,v.z);out.push({i,e,hit:g.hitSlot(e.x,e.y)});}return out;})()`);
    res.rim = pts2.map((p) => p.i + '->' + p.hit);
    // 3) multi-touch: finger 1 held, finger 2 taps
    const a = pts2[0].e, b = pts2[1] ? pts2[1].e : a;
    await A.ev('__log.length=0');
    await A.cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: a.x, y: a.y, id: 1 }] }); await A.wait(40);
    await A.cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: a.x, y: a.y, id: 1 }, { x: b.x, y: b.y, id: 2 }] }); await A.wait(40);
    await A.cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await A.wait(300);
    res.multi = await A.ev('__log.splice(0)');
    res.errors = A.errs;
    console.log(JSON.stringify(res));
  } finally { await A.close(); process.exit(0); }
})();
