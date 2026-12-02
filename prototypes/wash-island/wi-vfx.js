// PROTOTYPE - NOT FOR PRODUCTION
// Pooled InstancedMesh VFX (water stream, mud splats, bubbles, sparkles, hearts, confetti, coins) + camera beat queue.
// THREE is read from the global only inside functions (never at import).

const MAX_P = 220;
const MAX_COINS = 48;

export class VFXSystem {
  constructor(scene) {
    this.scene = scene;
    this.dummy = new THREE.Object3D();
    this.tmpColor = new THREE.Color();

    // Shared pooled InstancedMesh for all impact, splash, mud, bubble, heart, and confetti particles.
    const pGeo = new THREE.IcosahedronGeometry(0.16, 0);
    const pMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.35,
      metalness: 0.05
    });
    this.pMesh = new THREE.InstancedMesh(pGeo, pMat, MAX_P);
    this.pMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.pMesh.frustumCulled = false;
    this.scene.add(this.pMesh);

    this.particles = [];
    for (let i = 0; i < MAX_P; i++) {
      this.particles.push({ alive: false, x: 0, y: -50, z: 0, vx: 0, vy: 0, vz: 0, age: 0, life: 1, size: 1, grav: 12, kind: 0 });
      this.dummy.position.set(0, -50, 0);
      this.dummy.scale.setScalar(0.001);
      this.dummy.updateMatrix();
      this.pMesh.setMatrixAt(i, this.dummy.matrix);
      this.pMesh.setColorAt(i, this.tmpColor.setHex(0xffffff));
    }
    this.pCursor = 0;
    this.pCap = MAX_P;

    // Pooled magnetic Sun Coins flying from cleaned mud to hero.
    const cGeo = new THREE.CylinderGeometry(0.24, 0.24, 0.09, 12);
    cGeo.rotateX(Math.PI / 2);
    const cMat = new THREE.MeshStandardMaterial({
      color: 0xffd54f,
      emissive: 0xd48b00,
      emissiveIntensity: 0.32,
      roughness: 0.25,
      metalness: 0.55
    });
    this.cMesh = new THREE.InstancedMesh(cGeo, cMat, MAX_COINS);
    this.cMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.cMesh.frustumCulled = false;
    this.scene.add(this.cMesh);
    this.coins = [];
    for (let i = 0; i < MAX_COINS; i++) {
      this.coins.push({ alive: false, x: 0, y: -50, z: 0, vx: 0, vy: 0, vz: 0, age: 0, value: 0 });
      this.dummy.position.set(0, -50, 0);
      this.dummy.scale.setScalar(0.001);
      this.dummy.updateMatrix();
      this.cMesh.setMatrixAt(i, this.dummy.matrix);
    }

    // Pressurized 3D curved water jet stream (narrow 0.07 at nozzle -> wide 0.24 splash at target).
    const jetGeo = new THREE.CylinderGeometry(0.24, 0.07, 1, 10, 1, true);
    jetGeo.translate(0, 0.5, 0);
    jetGeo.rotateX(Math.PI / 2);
    const jetMat = new THREE.MeshBasicMaterial({
      color: 0x5ee7ff,
      transparent: true,
      opacity: 0.72,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    this.jet = new THREE.Mesh(jetGeo, jetMat);
    this.jet.visible = false;
    this.scene.add(this.jet);

    const ringGeo = new THREE.RingGeometry(0.25, 0.52, 20);
    ringGeo.rotateX(-Math.PI / 2);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0xdffbff,
      transparent: true,
      opacity: 0.78,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    this.ring = new THREE.Mesh(ringGeo, ringMat);
    this.ring.visible = false;
    this.scene.add(this.ring);

    // Expanding shockwave ring for zone restore / surge beats.
    const swGeo = new THREE.RingGeometry(0.6, 1.05, 28);
    swGeo.rotateX(-Math.PI / 2);
    const swMat = new THREE.MeshBasicMaterial({
      color: 0x7ef2ff,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    this.shockwave = new THREE.Mesh(swGeo, swMat);
    this.shockwave.visible = false;
    this.scene.add(this.shockwave);
    this.swAge = 0;
    this.swLife = 0;

    // Non-blocking cinematic camera beat queue + decaying sinusoidal micro-shake.
    this.beats = [];
    this.activeBeat = null;
    this.beatCooldown = 0;
    this.hitStop = 0;
    this.trauma = 0;
    this.time = 0;
    this.reducedMotion = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  setQualityCap(tier) {
    this.pCap = tier === 'low' ? 90 : tier === 'med' ? 150 : MAX_P;
  }

  addShake(amount) {
    if (this.reducedMotion) return;
    this.trauma = Math.min(1, this.trauma + amount);
  }

  /** Queues a short non-blocking cinematic camera beat (0.6-1.4 s) with priority and cooldown. */
  queueBeat(targetX, targetZ, dur = 0.95, zoom = 0.78, priority = 1, tint = '') {
    if (this.activeBeat && this.activeBeat.priority >= priority && this.beats.length >= 2) return;
    this.beats.push({ x: targetX, z: targetZ, dur, elapsed: 0, zoom, priority, tint });
    this.beats.sort((a, b) => b.priority - a.priority);
  }

  spawnOne(x, y, z, vx, vy, vz, life, size, hex, grav = 12) {
    const idx = this.pCursor % this.pCap;
    this.pCursor = (this.pCursor + 1) % this.pCap;
    const p = this.particles[idx];
    p.alive = true;
    p.x = x; p.y = y; p.z = z;
    p.vx = vx; p.vy = vy; p.vz = vz;
    p.age = 0; p.life = life; p.size = size; p.grav = grav;
    this.pMesh.setColorAt(idx, this.tmpColor.setHex(hex));
    if (this.pMesh.instanceColor) this.pMesh.instanceColor.needsUpdate = true;
  }

  burstMud(x, y, z, count = 8) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 1.4 + Math.random() * 2.8;
      const isSplash = i % 3 === 0;
      this.spawnOne(
        x, y + 0.15, z,
        Math.cos(a) * sp, 2.2 + Math.random() * 3.0, Math.sin(a) * sp,
        0.38 + Math.random() * 0.25,
        isSplash ? 0.85 : 1.05,
        isSplash ? 0x6ff0ff : (i % 2 ? 0x6b4423 : 0x4f321b),
        14
      );
    }
    this.spawnOne(x, y + 0.35, z, 0, 1.8, 0, 0.36, 1.25, 0xfff08a, -1.5);
  }

  burstSpray(x, y, z, surge = false) {
    const n = surge ? 5 : 2;
    const colors = surge ? [0x6cf6ff, 0xffe066, 0xff8ed4] : [0x7ef2ff, 0xe8fdff];
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 0.8 + Math.random() * (surge ? 3.2 : 1.8);
      this.spawnOne(
        x, y + 0.1, z,
        Math.cos(a) * sp, 1.5 + Math.random() * 1.8, Math.sin(a) * sp,
        0.26 + Math.random() * 0.16,
        surge ? 1.15 : 0.72,
        colors[i % colors.length],
        8
      );
    }
  }

  burstRescue(x, y, z) {
    const colors = [0xff6f91, 0xffd54f, 0x7ef2ff, 0xfff59d];
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2 + Math.random() * 0.2;
      const sp = 1.8 + Math.random() * 2.6;
      this.spawnOne(x, y + 0.5, z, Math.cos(a) * sp, 3.4 + Math.random() * 3.2, Math.sin(a) * sp, 0.75 + Math.random() * 0.35, 1.15, colors[i % colors.length], 6);
    }
    this.triggerShockwave(x, y + 0.12, z, 0xff9ec4, 0.55);
    this.hitStop = 0.055;
    this.addShake(0.32);
  }

  burstRestore(x, y, z) {
    const colors = [0x4dd0e1, 0xffd54f, 0xff7043, 0x81c784, 0xba68c8];
    for (let i = 0; i < 36; i++) {
      const a = (i / 36) * Math.PI * 2;
      const sp = 2.6 + Math.random() * 4.2;
      this.spawnOne(x, y + 0.8, z, Math.cos(a) * sp, 4.8 + Math.random() * 4.5, Math.sin(a) * sp, 0.95 + Math.random() * 0.45, 1.35, colors[i % colors.length], 9);
    }
    this.triggerShockwave(x, y + 0.14, z, 0xffe066, 0.75);
    this.hitStop = 0.065;
    this.addShake(0.45);
  }

  triggerShockwave(x, y, z, hex, life) {
    this.shockwave.position.set(x, y, z);
    this.shockwave.material.color.setHex(hex);
    this.shockwave.scale.setScalar(0.5);
    this.shockwave.visible = true;
    this.swAge = 0;
    this.swLife = life;
  }

  spawnCoins(x, y, z, count, totalCoins) {
    const slots = [];
    for (let i = 0; i < MAX_COINS && slots.length < count; i++) {
      if (!this.coins[i].alive) slots.push(this.coins[i]);
    }
    if (!slots.length) return 0;
    const total = Math.max(0, Math.round(totalCoins || 0));
    const base = Math.floor(total / slots.length);
    let rem = total - base * slots.length;
    for (const c of slots) {
      const a = Math.random() * Math.PI * 2;
      const sp = 1.6 + Math.random() * 2.2;
      c.alive = true;
      c.x = x; c.y = y + 0.45; c.z = z;
      c.vx = Math.cos(a) * sp; c.vy = 4.2 + Math.random() * 2.4; c.vz = Math.sin(a) * sp;
      c.age = 0;
      c.value = base + (rem > 0 ? 1 : 0);
      if (rem > 0) rem--;
    }
    return total;
  }

  updateJet(active, fromX, fromY, fromZ, toX, toY, toZ, widthScale, surge) {
    if (!active) {
      this.jet.visible = false;
      this.ring.visible = false;
      return;
    }
    const dx = toX - fromX, dy = toY - fromY, dz = toZ - fromZ;
    const dist = Math.max(0.3, Math.hypot(dx, dy, dz));
    this.jet.visible = true;
    this.jet.position.set(fromX, fromY, fromZ);
    this.jet.lookAt(toX, toY, toZ);
    const pulse = 1 + Math.sin(this.time * 34) * 0.14;
    this.jet.scale.set(widthScale * pulse, widthScale * pulse, dist);
    this.jet.material.color.setHex(surge ? 0xffe066 : 0x5ce8ff);
    this.jet.material.opacity = surge ? 0.84 : 0.72;

    this.ring.visible = true;
    this.ring.position.set(toX, Math.max(0.08, toY), toZ);
    const rPulse = widthScale * (0.85 + Math.sin(this.time * 26) * 0.18);
    this.ring.scale.setScalar(rPulse);
    this.ring.rotation.z = this.time * 5;
  }

  step(dt, heroX, heroY, heroZ, magnetRadius, onCollectCoin) {
    this.time += dt;
    if (this.hitStop > 0) this.hitStop = Math.max(0, this.hitStop - dt);
    if (this.trauma > 0) this.trauma = Math.max(0, this.trauma - dt * 1.9);

    // Update cinematic beat queue.
    if (this.beatCooldown > 0) this.beatCooldown = Math.max(0, this.beatCooldown - dt);
    if (this.activeBeat) {
      this.activeBeat.elapsed += dt;
      if (this.activeBeat.elapsed >= this.activeBeat.dur) {
        this.activeBeat = null;
        this.beatCooldown = 1.6;
      }
    } else if (this.beats.length && this.beatCooldown <= 0) {
      this.activeBeat = this.beats.shift();
    }

    // Update pooled particles.
    let pDirty = false;
    for (let i = 0; i < MAX_P; i++) {
      const p = this.particles[i];
      if (!p.alive) continue;
      p.age += dt;
      if (p.age >= p.life) {
        p.alive = false;
        this.dummy.position.set(0, -50, 0);
        this.dummy.scale.setScalar(0.001);
        this.dummy.updateMatrix();
        this.pMesh.setMatrixAt(i, this.dummy.matrix);
        pDirty = true;
        continue;
      }
      p.vy -= p.grav * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      if (p.y < 0.08) { p.y = 0.08; p.vy *= -0.3; p.vx *= 0.7; p.vz *= 0.7; }
      const s = p.size * (1 - p.age / p.life);
      this.dummy.position.set(p.x, p.y, p.z);
      this.dummy.rotation.set(p.age * 5, p.age * 7, 0);
      this.dummy.scale.setScalar(Math.max(0.01, s));
      this.dummy.updateMatrix();
      this.pMesh.setMatrixAt(i, this.dummy.matrix);
      pDirty = true;
    }
    if (pDirty) this.pMesh.instanceMatrix.needsUpdate = true;

    // Update magnetic coins.
    let cDirty = false;
    for (let i = 0; i < MAX_COINS; i++) {
      const c = this.coins[i];
      if (!c.alive) continue;
      c.age += dt;
      const dx = heroX - c.x, dy = (heroY + 0.9) - c.y, dz = heroZ - c.z;
      const d = Math.hypot(dx, dy, dz);
      if (c.age > 0.22 && (d < magnetRadius || c.age > 0.85)) {
        const pull = 12 + c.age * 16;
        c.x += (dx / Math.max(0.1, d)) * pull * dt;
        c.y += (dy / Math.max(0.1, d)) * pull * dt;
        c.z += (dz / Math.max(0.1, d)) * pull * dt;
      } else {
        c.vy -= 14 * dt;
        c.x += c.vx * dt;
        c.y += c.vy * dt;
        c.z += c.vz * dt;
        if (c.y < 0.25) { c.y = 0.25; c.vy *= -0.35; c.vx *= 0.7; c.vz *= 0.7; }
      }
      if (d < 0.95 || c.age > 2.2) {
        c.alive = false;
        this.dummy.position.set(0, -50, 0);
        this.dummy.scale.setScalar(0.001);
        this.dummy.updateMatrix();
        this.cMesh.setMatrixAt(i, this.dummy.matrix);
        cDirty = true;
        if (onCollectCoin) onCollectCoin(c.value);
        continue;
      }
      this.dummy.position.set(c.x, c.y, c.z);
      this.dummy.rotation.set(0, c.age * 6, 0);
      this.dummy.scale.setScalar(1);
      this.dummy.updateMatrix();
      this.cMesh.setMatrixAt(i, this.dummy.matrix);
      cDirty = true;
    }
    if (cDirty) this.cMesh.instanceMatrix.needsUpdate = true;

    // Update shockwave ring.
    if (this.shockwave.visible) {
      this.swAge += dt;
      const t = this.swAge / Math.max(0.01, this.swLife);
      if (t >= 1) {
        this.shockwave.visible = false;
      } else {
        this.shockwave.scale.setScalar(0.6 + t * 7.2);
        this.shockwave.material.opacity = (1 - t) * 0.62;
      }
    }
  }

  shakeOffset() {
    if (this.trauma <= 0.001 || this.reducedMotion) return [0, 0];
    const amp = this.trauma * this.trauma * 0.32;
    return [
      Math.sin(this.time * 43) * amp,
      Math.cos(this.time * 37) * amp * 0.7
    ];
  }

  dispose() {
    this.pMesh.geometry.dispose();
    this.pMesh.material.dispose();
    this.cMesh.geometry.dispose();
    this.cMesh.material.dispose();
    this.jet.geometry.dispose();
    this.jet.material.dispose();
    this.ring.geometry.dispose();
    this.ring.material.dispose();
    this.shockwave.geometry.dispose();
    this.shockwave.material.dispose();
  }
}
