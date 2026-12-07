// Edit mode: overview camera; drag nests, guards and ice patches; tap a nest to cycle its rarity.
import { buildWorld } from './world.js';
import { makeNest, makeEgg, makePenguin, makeSnowman, makeContactShadow } from './models.js';

export function startEdit(THREE, root, engine, cfg) {
  const { renderer, camera } = engine;
  const W = buildWorld(THREE, cfg, engine.quality);
  const scene = W.scene;
  scene.fog.near = 130; scene.fog.far = 280;
  const items = [];
  const addNest = (n, i) => {
    const g = new THREE.Group(); g.add(makeNest(n.tier)); const e = makeEgg(n.tier); e.position.y = 0.2; g.add(e);
    g.position.set(n.x, 0, n.z); scene.add(g);
    const shadow = makeContactShadow(0.7, 0.58); shadow.position.set(n.x, 0.022, n.z); scene.add(shadow);
    items.push({ type: 'nest', ref: n, i, mesh: g, shadow, r: 2 });
  };
  cfg.world.nests.forEach(addNest);
  cfg.world.guards.forEach((gd, i) => {
    const m = gd.kind === 'snowman' ? makeSnowman() : makePenguin(); m.position.set(gd.x, 0, gd.z); scene.add(m);
    items.push({ type: 'guard', ref: gd, i, mesh: m, r: 1.6 });
  });
  cfg.world.icePatches.forEach((p, i) => {
    items.push({ type: 'ice', ref: p, i, meshes: [W.icePatchMeshes[i * 2], W.icePatchMeshes[i * 2 + 1]], r: p.r });
  });
  const sel = new THREE.Mesh(new THREE.RingGeometry(2.2, 2.7, 32), new THREE.MeshBasicMaterial({ color: 0xffd84a }));
  sel.rotation.x = -Math.PI / 2; sel.position.y = 0.2; sel.visible = false; scene.add(sel);

  camera.position.set(0, 95, 62); camera.lookAt(0, 0, 4);
  const ray = new THREE.Raycaster(); const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0); const hit = new THREE.Vector3();
  function ground(e) {
    const r = root.getBoundingClientRect(); const s = r.width / 720;
    const x = ((e.clientX - r.left) / s / 720) * 2 - 1, y = -((e.clientY - r.top) / s / 1280) * 2 + 1;
    ray.setFromCamera({ x, y }, camera); return ray.ray.intersectPlane(plane, hit) ? hit.clone() : null;
  }
  let drag = null, moved = false, start = null;
  function setPos(it, x, z) {
    x = Math.round(x * 2) / 2; z = Math.round(z * 2) / 2;
    const d = Math.hypot(x, z); if (d > 49) { x *= 49 / d; z *= 49 / d; }
    it.ref.x = x; it.ref.z = z;
    if (it.mesh) it.mesh.position.set(x, 0, z);
    if (it.shadow) it.shadow.position.set(x, 0.022, z);
    if (it.meshes) { it.meshes[0].position.set(x, 0.04, z); it.meshes[1].position.set(x - it.ref.r * 0.3, 0.06, z - it.ref.r * 0.2); }
    sel.position.set(x, 0.2, z);
  }
  const down = (e) => {
    const p = ground(e); if (!p) return;
    let best = null, bd = Infinity;
    for (const it of items) { const d = Math.hypot(it.ref.x - p.x, it.ref.z - p.z); if (d < it.r + 0.5 && d < bd) { bd = d; best = it; } }
    drag = best; moved = false; start = p;
    sel.visible = !!best; if (best) { sel.position.set(best.ref.x, 0.2, best.ref.z); sel.scale.setScalar(best.type === 'ice' ? best.r / 2 : 1); }
  };
  const move = (e) => {
    if (!drag) return; const p = ground(e); if (!p) return;
    if (Math.hypot(p.x - start.x, p.z - start.z) > 0.6) moved = true;
    if (moved) setPos(drag, p.x, p.z);
  };
  const up = () => {
    if (drag && !moved && drag.type === 'nest') {
      drag.ref.tier = (drag.ref.tier + 1) % 6;
      scene.remove(drag.mesh); scene.remove(drag.shadow); const idx = items.indexOf(drag); items.splice(idx, 1);
      addNest(drag.ref, drag.i); drag = items[items.length - 1];
    }
    drag = null;
  };
  root.addEventListener('pointerdown', down); window.addEventListener('pointermove', move); window.addEventListener('pointerup', up);

  let raf = 0, t = 0, last = performance.now(), dead = false;
  function frame(now) {
    if (dead) return; raf = requestAnimationFrame(frame);
    const dt = Math.min(0.11, (now - last) / 1000); last = now; t += dt;
    engine.adapt?.(dt);
    for (const f of W.animated) f(t, dt);
    sel.material.opacity = 0.7 + Math.sin(t * 6) * 0.3;
    renderer.render(scene, camera);
  }
  raf = requestAnimationFrame(frame);
  return {
    destroy() { dead = true; cancelAnimationFrame(raf); root.removeEventListener('pointerdown', down); window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); },
  };
}
