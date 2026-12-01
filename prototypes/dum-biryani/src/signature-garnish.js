/**
 * Eight tiny, static recipe signature garnishes. One pooled InstancedMesh is reused;
 * no new draw calls per topping and no animation/update cost during cooking.
 */
export const DISH_SIGNATURES = Object.freeze([
  { id: 'hyd', kind: 'saffron', color: '#df721b' },
  { id: 'dha', kind: 'mint', color: '#328648' },
  { id: 'kol', kind: 'potato', color: '#d89a39' },
  { id: 'luc', kind: 'cashew', color: '#efd09a' },
  { id: 'man', kind: 'rose', color: '#c55763' },
  { id: 'nas', kind: 'egg', color: '#fff2d5' },
  { id: 'sin', kind: 'plum', color: '#5b1a26' },
  { id: 'mal', kind: 'raisin', color: '#8a4a16' },
]);

const signatureFor = (recipeIndex) => DISH_SIGNATURES[Math.max(0, Math.min(DISH_SIGNATURES.length - 1, recipeIndex | 0))];

export function createSignatureGarnish(THREE, parent, topY) {
  const geometry = new THREE.SphereGeometry(1, 10, 8);
  const material = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.65, metalness: 0.02 });
  const mesh = new THREE.InstancedMesh(geometry, material, 16);
  mesh.count = 0;
  mesh.visible = false;
  mesh.frustumCulled = false;
  mesh.castShadow = false;
  mesh.receiveShadow = false;
  parent.add(mesh);
  const dummy = new THREE.Object3D();
  const color = new THREE.Color();
  const identity = new THREE.Matrix4();

  function place(index, x, z, sx, sy, sz, hex, yaw = 0, y = topY) {
    dummy.position.set(x, y, z);
    dummy.rotation.set(0, yaw, 0);
    dummy.scale.set(sx, sy, sz);
    dummy.updateMatrix();
    mesh.setMatrixAt(index, dummy.matrix);
    color.set(hex);
    mesh.setColorAt(index, color);
  }

  function clear() {
    mesh.visible = false;
    mesh.count = 0;
  }

  function show(recipeIndex) {
    const sig = signatureFor(recipeIndex);
    let count = 0;
    if (sig.kind === 'egg') {
      for (let i = 0; i < 4; i++) {
        const angle = i * Math.PI * 0.5 + 0.24;
        const radius = 0.062 + (i % 2) * 0.012;
        const x = Math.cos(angle) * radius, z = Math.sin(angle) * radius;
        place(count++, x, z, 0.022, 0.009, 0.017, '#fff8e5', angle);
        place(count++, x + 0.003, z - 0.001, 0.009, 0.003, 0.008, '#f4b732', angle, topY + 0.009);
      }
    } else if (sig.kind === 'plum' || sig.kind === 'raisin') {
      // Two-part garnish on the same pool: Sindhi = dried plums + green chilli slivers,
      // Malabar = golden raisins + cashews. 10-12 instances, well under the 16-slot pool.
      const n = sig.kind === 'plum' ? 5 : 6;
      for (let i = 0; i < n; i++) {
        const a = i * (Math.PI * 2 / n) + 0.4;
        const r = 0.05 + (i % 2) * 0.03;
        const x = Math.cos(a) * r, z = Math.sin(a) * r;
        if (sig.kind === 'plum') {
          place(count++, x, z, 0.013, 0.011, 0.012, sig.color, a);
          const b = a + Math.PI / n;
          place(count++, Math.cos(b) * 0.075, Math.sin(b) * 0.075, 0.026, 0.003, 0.0045, '#3f8f2a', b + 0.6);
        } else {
          place(count++, x, z, 0.008, 0.006, 0.006, sig.color, a);
          const b = a + Math.PI / n, rc = 0.07 + (i % 2) * 0.02;
          place(count++, Math.cos(b) * rc, Math.sin(b) * rc, 0.02, 0.006, 0.008, '#efd09a', b);
        }
      }
    } else {
      const n = sig.kind === 'saffron' ? 12 : sig.kind === 'mint' ? 8 : sig.kind === 'potato' ? 8 : sig.kind === 'cashew' ? 9 : 10;
      for (let i = 0; i < n; i++) {
        const a = i * 2.399963 + 0.35;
        const r = 0.038 + 0.067 * Math.sqrt((i + 0.5) / n);
        const length = sig.kind === 'saffron' ? 0.032 : sig.kind === 'mint' ? 0.025 : sig.kind === 'potato' ? 0.023 : sig.kind === 'cashew' ? 0.022 : 0.018;
        const width = sig.kind === 'saffron' ? 0.0027 : sig.kind === 'mint' ? 0.009 : sig.kind === 'potato' ? 0.014 : sig.kind === 'cashew' ? 0.008 : 0.011;
        const depth = sig.kind === 'rose' ? 0.0024 : sig.kind === 'saffron' ? 0.002 : 0.006;
        const hex = sig.kind === 'rose' && i % 3 === 0 ? '#e79a9b' : sig.color;
        place(count++, Math.cos(a) * r, Math.sin(a) * r, length, depth, width, hex, a);
      }
    }
    // Update just the handful of live matrices; the rest of the single pool stays inert.
    mesh.count = count;
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    mesh.visible = true;
  }

  // Touch the otherwise-unused matrix once so older three.js builds allocate it eagerly.
  mesh.setMatrixAt(0, identity);
  return { show, clear, mesh };
}
