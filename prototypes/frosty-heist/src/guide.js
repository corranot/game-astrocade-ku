// FTUE guidance visuals: flowing ground chevron trail + pulsing icon beacons (home nest, upgrade pad).
const THREE = window.THREE;
import { guidePath } from './logic.js';

const TRAIL_N = 9;
const SPACING = 1.7;

function chevronGeometry() {
  const s = new THREE.Shape();
  s.moveTo(-0.85, -0.45); s.lineTo(0, 0.25); s.lineTo(0.85, -0.45);
  s.lineTo(0.85, 0.05); s.lineTo(0, 0.75); s.lineTo(-0.85, 0.05); s.lineTo(-0.85, -0.45);
  const g = new THREE.ShapeGeometry(s);
  g.rotateX(-Math.PI / 2); // lie flat, tip toward -z…
  g.rotateY(Math.PI);      // …then flip so the tip faces +z (our forward)
  return g;
}

/** Icon-only round badge drawn on a canvas: 'home' (down arrow into a nest) or 'upgrade' (up arrows on a coin). */
function iconTexture(kind) {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d');
  const fill = kind === 'home' ? ['#ffd08a', '#ff9a1f', '#e86a00'] : ['#fff6b0', '#ffd23a', '#e89a00'];
  g.beginPath(); g.arc(128, 128, 112, 0, Math.PI * 2);
  const grd = g.createRadialGradient(95, 85, 10, 128, 128, 120);
  grd.addColorStop(0, fill[0]); grd.addColorStop(0.5, fill[1]); grd.addColorStop(1, fill[2]);
  g.fillStyle = grd; g.fill();
  g.lineWidth = 14; g.strokeStyle = '#13284d'; g.stroke();
  g.fillStyle = '#ffffff'; g.strokeStyle = '#13284d'; g.lineWidth = 10; g.lineJoin = 'round';
  if (kind === 'home') {
    // nest bowl
    g.beginPath(); g.moveTo(58, 160); g.quadraticCurveTo(128, 232, 198, 160); g.closePath();
    g.fillStyle = '#c98a4e'; g.fill(); g.stroke();
    // egg in nest
    g.beginPath(); g.ellipse(128, 160, 26, 32, 0, 0, Math.PI * 2); g.fillStyle = '#5ff3ff'; g.fill(); g.stroke();
    // down arrow
    g.beginPath();
    g.moveTo(108, 40); g.lineTo(148, 40); g.lineTo(148, 82); g.lineTo(172, 82); g.lineTo(128, 124); g.lineTo(84, 82); g.lineTo(108, 82); g.closePath();
    g.fillStyle = '#ffffff'; g.fill(); g.stroke();
  } else {
    for (const y of [70, 128]) {
      g.beginPath(); g.moveTo(70, y + 44); g.lineTo(128, y - 10); g.lineTo(186, y + 44); g.lineTo(158, y + 44); g.lineTo(128, y + 16); g.lineTo(98, y + 44); g.closePath();
      g.fill(); g.stroke();
    }
  }
  const t = new THREE.CanvasTexture(c);
  return t;
}

function makeBeacon(scene, kind, color, x, z, ringR, height) {
  const group = new THREE.Group();
  group.position.set(x, 0, z);
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: iconTexture(kind), transparent: true, depthTest: false }));
  sprite.scale.set(2.6, 2.6, 1); sprite.position.y = height; sprite.renderOrder = 10;
  group.add(sprite);
  // steady ring + expanding pulse ring
  const ring = new THREE.Mesh(new THREE.RingGeometry(ringR - 0.35, ringR, 40), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.85, depthWrite: false }));
  ring.rotation.x = -Math.PI / 2; ring.position.y = 0.2; ring.renderOrder = 3; group.add(ring);
  const pulse = new THREE.Mesh(new THREE.RingGeometry(ringR - 0.25, ringR, 40), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.6, depthWrite: false }));
  pulse.rotation.x = -Math.PI / 2; pulse.position.y = 0.22; pulse.renderOrder = 3; group.add(pulse);
  // thin light pillar under the icon
  const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, height - 1.4, 6), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.5, depthWrite: false }));
  pillar.position.y = (height - 1.4) / 2 + 0.2; group.add(pillar);
  scene.add(group);
  return { group, sprite, ring, pulse, pillar, height, emphasis: 0 };
}

function updateBeacon(b, t, emphasize, dt, near) {
  b.emphasis += ((emphasize ? 1 : 0) - b.emphasis) * Math.min(1, dt * 6);
  const e = b.emphasis;
  const beat = (Math.sin(t * 5) + 1) / 2;
  const s = 2.3 + e * 0.9 + beat * (0.25 + e * 0.35);
  b.sprite.scale.set(s, s, 1);
  b.sprite.position.y = b.height + Math.sin(t * 2.6) * 0.35;
  b.fade = (b.fade ?? 1) + ((near ? 0.3 : 1) - (b.fade ?? 1)) * Math.min(1, dt * 6);
  b.sprite.material.opacity = (0.6 + e * 0.4) * b.fade;
  const p = (t * (0.8 + e * 0.6)) % 1;
  b.pulse.scale.setScalar(1 + p * 0.6);
  b.pulse.material.opacity = (1 - p) * (0.45 + e * 0.4);
  b.ring.material.opacity = 0.55 + e * 0.4;
  b.pillar.material.opacity = 0.25 + e * 0.4;
}

export function createGuide(scene, { home, shop, homeColor = 0xff9a1f, shopColor = 0xffd23a }) {
  const geo = chevronGeometry();
  const chevrons = [];
  for (let i = 0; i < TRAIL_N; i++) {
    const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: 0x5ff3ff, transparent: true, opacity: 0, depthWrite: false }));
    m.position.y = 0.18; m.renderOrder = 5; m.visible = false;
    const shade = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: 0x13284d, transparent: true, opacity: 0, depthWrite: false }));
    shade.scale.set(1.22, 1, 1.22); shade.position.set(0, -0.02, -0.08); shade.renderOrder = 4;
    m.add(shade); m.userData.shade = shade;
    scene.add(m); chevrons.push(m);
  }
  const homeBeacon = makeBeacon(scene, 'home', homeColor, home.x, home.z, 3.6, 6.2);
  const shopBeacon = makeBeacon(scene, 'upgrade', shopColor, shop.x, shop.z, 2.9, 4.8);
  let flow = 0, pathTimer = 0, wasShowing = false;
  const cachedPoints = new Array(TRAIL_N).fill(null);
  const col = new THREE.Color();

  /**
   * from: player {x,z}; target: {x,z} or null; carrying: bool; dt, t.
   * homeFocus / shopFocus: emphasize the beacons.
   */
  function update({ from, target, carrying, dt, t, homeFocus, shopFocus, visible }) {
    flow = (flow + dt * 2.6) % SPACING;
    const show = visible && !!target;
    if (show !== wasShowing) { pathTimer = 0; wasShowing = show; }
    pathTimer -= dt;
    if (show && pathTimer <= 0) {
      const points = guidePath(from, target, { count: TRAIL_N, spacing: SPACING, offset: flow }).points;
      for (let i = 0; i < TRAIL_N; i++) cachedPoints[i] = points[i] || null;
      pathTimer = 0.06;
    } else if (!show) {
      for (let i = 0; i < TRAIL_N; i++) cachedPoints[i] = null;
    }
    col.setHex(carrying ? 0xff8a00 : 0x14c8ff);
    for (let i = 0; i < TRAIL_N; i++) {
      const m = chevrons[i];
      const p = cachedPoints[i];
      if (!p) { m.visible = false; continue; }
      m.visible = true;
      m.position.set(p.x, 0.18, p.z);
      m.rotation.y = p.angle;
      // fade in near the feet, fade out along the trail
      const near = Math.min(1, (p.d - 1.2) / 1.2);
      const far = 1 - (p.d - 1.4) / (SPACING * TRAIL_N);
      m.material.opacity = Math.max(0, Math.min(near, far)) * (0.85 + Math.sin(t * 8 - p.d) * 0.15);
      m.material.color.copy(col);
      m.userData.shade.material.opacity = m.material.opacity * 0.3;
      const sc = carrying ? 1.25 : 1.1;
      m.scale.set(sc, 1, sc);
    }
    homeBeacon.group.visible = visible;
    shopBeacon.group.visible = visible;
    const hx = from.x - homeBeacon.group.position.x, hz = from.z - homeBeacon.group.position.z;
    const sx = from.x - shopBeacon.group.position.x, sz = from.z - shopBeacon.group.position.z;
    updateBeacon(homeBeacon, t, homeFocus, dt, hx * hx + hz * hz < 56.25);
    updateBeacon(shopBeacon, t + 1.3, shopFocus, dt, sx * sx + sz * sz < 56.25);
  }

  function hide() { for (const m of chevrons) m.visible = false; }

  return { update, hide };
}
