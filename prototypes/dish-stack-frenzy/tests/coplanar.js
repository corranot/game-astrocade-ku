// PROTOTYPE - NOT FOR PRODUCTION
// Z-fight guard: finds same-facing coplanar overlapping triangles that face the camera in every kitchen (tray shut and
// open) and fails on any with an area over 0.01 m2 (the 5 Dec dishwasher-door flicker was 0.12). Run:
//   node prototypes/dish-stack-frenzy/tests/coplanar.js prototypes/dish-stack-frenzy
const { open, startFlow } = require('../../../tools/gates/common');
(async () => {
  let bad = 0;
  for (const [K, OPEN] of [[1, false], [2, false], [2, true], [3, true], [4, true]]) {
  const A = await open(process.argv[2], { dpr: 1 });
  try { await startFlow(A); await A.wait(1200);
    const r = await A.p.evaluate(({K, OPEN}) => {
      const g = window.__game; g.endFtue(true, false); g.s.kitchensUnlocked.push(2, 3, 4); g.switchKitchen(+K, false); if (OPEN) { g.setTray(true); g.kitchen.trayK = 1; g.kitchen.update && g.kitchen.update(1); }
      g.scene.updateMatrixWorld(true);
      const V = g.camera.position.constructor; const tris = [];
      g.scene.traverse(o => {
        if (!o.isMesh) return; let vis = true; for (let p = o; p; p = p.parent) if (!p.visible) vis = false; if (!vis) return;
        if (o.material && o.material.polygonOffset) return;
        const pos = o.geometry.attributes.position, idx = o.geometry.index, n = idx ? idx.count : pos.count;
        const insts = o.isInstancedMesh ? o.count : 1; const M = new o.matrixWorld.constructor(), IM = new o.matrixWorld.constructor();
        for (let k = 0; k < insts; k++) {
          if (o.isInstancedMesh) { o.getMatrixAt(k, IM); M.multiplyMatrices(o.matrixWorld, IM); } else M.copy(o.matrixWorld);
          for (let t = 0; t < n; t += 3) {
            const v = [0, 1, 2].map(j => new V().fromBufferAttribute(pos, idx ? idx.getX(t + j) : t + j).applyMatrix4(M));
            const nr = new V().subVectors(v[1], v[0]).cross(new V().subVectors(v[2], v[0])); const ar = nr.length() / 2; if (ar < 1e-5) continue; nr.normalize();
            tris.push({ v, nr, d: nr.dot(v[0]), ar, m: (o.name || o.uuid.slice(0, 4)) + (o.isInstancedMesh ? '#' + k : ''), t, src: o });
          }
        }
      });
      const key = (x) => [Math.round(x.nr.x * 1000), Math.round(x.nr.y * 1000), Math.round(x.nr.z * 1000), Math.round(x.d * 500)].join(',');
      const B = new Map(); for (const x of tris) { const k = key(x); if (!B.has(k)) B.set(k, []); B.get(k).push(x); }
      const inside = (p, v, nr) => { for (let i = 0; i < 3; i++) { const a = v[i], b = v[(i + 1) % 3]; const e = new V().subVectors(b, a), q = new V().subVectors(p, a); if (e.cross(q).dot(nr) < 1e-7) return false; } return true; };
      const hits = [];
      for (const [k, L] of B) { if (L.length < 2 || L.length > 3000) continue;
        for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) {
          const a = L[i], b = L[j]; if (a.src === b.src && Math.abs(a.t - b.t) <= 3 && !a.src.isInstancedMesh) continue;
          const ca = a.v[0].clone().add(a.v[1]).add(a.v[2]).multiplyScalar(1 / 3), cb = b.v[0].clone().add(b.v[1]).add(b.v[2]).multiplyScalar(1 / 3);
          const cp = g.camera.position; if (a.nr.dot(new V().subVectors(cp, ca)) <= 0) continue;
          if (inside(ca, b.v, b.nr) || inside(cb, a.v, a.nr)) hits.push({ k, a: a.m + ':' + (a.src.material.name || a.src.material.type), b: b.m, c: [ca.x, ca.y, ca.z].map(x => +x.toFixed(3)), ar: +Math.min(a.ar, b.ar).toFixed(4) });
        }
      }
      return { n: tris.length, hits: hits.sort((x, y) => y.ar - x.ar).slice(0, 40) };
    }, { K: String(K), OPEN });
    const big = r.hits.filter(h => h.ar > 0.01); bad += big.length;
    console.log(`kitchen ${K}${OPEN ? ' tray open' : ''}: ${r.n} tris, ${big.length} coplanar pairs over 0.01`); big.slice(0, 6).forEach(h => console.log('  ', h.ar, h.k, JSON.stringify(h.c)));
  } catch (e) { console.log('ERR', e.message.slice(0, 400)); bad++; } finally { await A.close(); }
  }
  console.log(bad ? 'coplanar: FAIL' : 'coplanar: ok'); process.exit(bad ? 1 : 0);
})();
