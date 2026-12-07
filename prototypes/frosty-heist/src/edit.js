// Edit mode: overview camera; drag trees / candy canes / rocks around the island. Writes gameConfig.decor.
const THREE = window.THREE;
import { ARENA } from './logic.js';

export function createEditor({ camera, world, container, config }) {
  const ray = new THREE.Raycaster();
  const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  const hit = new THREE.Vector3();
  let drag = null;
  let zoom = 1;

  camera.position.set(0, 120 * zoom, 70 * zoom);
  camera.lookAt(0, 0, 4);

  function groundPoint(ev) {
    const rc = container.getBoundingClientRect();
    const ndc = new THREE.Vector2(((ev.clientX - rc.left) / rc.width) * 2 - 1, -((ev.clientY - rc.top) / rc.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    return ray.ray.intersectPlane(plane, hit) ? hit.clone() : null;
  }

  function writeBack() {
    window.gameConfig.decor = world.decorObjs.map((d) => ({ type: d.data.type, x: +d.data.x.toFixed(2), z: +d.data.z.toFixed(2) }));
  }

  container.addEventListener('pointerdown', (ev) => {
    const p = groundPoint(ev);
    if (!p) return;
    let best = null, bd = 4;
    for (const d of world.decorObjs) {
      const dist = Math.hypot(d.data.x - p.x, d.data.z - p.z);
      if (dist < bd) { bd = dist; best = d; }
    }
    if (best) { drag = { d: best, id: ev.pointerId }; best.mesh.scale.multiplyScalar(1.15); container.setPointerCapture?.(ev.pointerId); }
  });
  container.addEventListener('pointermove', (ev) => {
    if (!drag || ev.pointerId !== drag.id) return;
    const p = groundPoint(ev);
    if (!p) return;
    const r = Math.hypot(p.x, p.z), max = ARENA.islandRadius - 2;
    if (r > max) { p.x *= max / r; p.z *= max / r; }
    drag.d.data.x = p.x; drag.d.data.z = p.z;
    drag.d.mesh.position.set(p.x, 0, p.z);
    drag.d.ob.x = p.x; drag.d.ob.z = p.z;
  });
  const end = (ev) => {
    if (!drag || ev.pointerId !== drag.id) return;
    drag.d.mesh.scale.multiplyScalar(1 / 1.15);
    drag = null;
    writeBack();
  };
  container.addEventListener('pointerup', end);
  container.addEventListener('pointercancel', end);

  return { step() {} };
}
