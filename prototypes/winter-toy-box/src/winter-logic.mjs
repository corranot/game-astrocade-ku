// Pure rules for Winter Toy-Box: Snowball Arena. No browser or platform APIs live here.
export const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
export const lerp = (from, to, amount) => from + (to - from) * amount;
export const smoothstep = (value) => value * value * (3 - 2 * value);

export function ballRadius(sizeMeters) {
  const size = clamp(sizeMeters, 0.5, 15);
  return 0.32 + ((size - 0.5) / 14.5) * 3.55;
}

export function growSnowball(sizeMeters, growth = 0.18, maxSize = 15) {
  return clamp(sizeMeters + growth, 0.5, maxSize);
}

export function bankSnowball(sizeMeters, currentCoins) {
  const size = clamp(sizeMeters, 0.5, 15);
  if (size < 0.95) return { size: 0.5, coins: currentCoins, earned: 0 };
  const earned = Math.max(1, Math.round(size * 10));
  return { size: 0.5, coins: currentCoins + earned, earned };
}

export function movePlayer(position, velocity, input, dt, speed = 5.4, onIce = false, iceBoost = 1.55) {
  const length = Math.hypot(input.x, input.z);
  const magnitude = Math.min(1, length);
  const nx = length > 0.001 ? input.x / length : 0;
  const nz = length > 0.001 ? input.z / length : 0;
  const targetSpeed = speed * (onIce ? iceBoost : 1) * magnitude;
  const acceleration = length > 0.001 ? (onIce ? 7.5 : 22) : (onIce ? 5.0 : 16);
  const blend = 1 - Math.exp(-acceleration * dt);
  const nextVelocity = {
    x: lerp(velocity.x, nx * targetSpeed, blend),
    z: lerp(velocity.z, nz * targetSpeed, blend),
  };
  return {
    position: { x: position.x + nextVelocity.x * dt, z: position.z + nextVelocity.z * dt },
    velocity: nextVelocity,
    moving: magnitude > 0.02,
  };
}

// Convert a radial thumb-stick displacement into a clean, normalized movement vector.
export function shapeJoystickInput(dx, dy, radius, deadZone = 0.12, curve = 1.15) {
  if (!(radius > 0) || !Number.isFinite(dx) || !Number.isFinite(dy)) return { x: 0, z: 0 };
  const distance = Math.hypot(dx, dy);
  if (distance <= 0) return { x: 0, z: 0 };
  const rawStrength = Math.min(1, distance / radius);
  const dead = clamp(deadZone, 0, 0.95);
  if (rawStrength <= dead) return { x: 0, z: 0 };
  const strength = Math.pow((rawStrength - dead) / (1 - dead), Math.max(0.1, curve));
  return { x: dx / distance * strength, z: dy / distance * strength };
}

// Follow headings along the short arc and cap turn speed to avoid camera whip.
export function dampAngle(current, target, dt, response = 5.5, maxSpeed = 4.5) {
  const time = Math.max(0, dt);
  const difference = Math.atan2(Math.sin(target - current), Math.cos(target - current));
  const easedStep = difference * (1 - Math.exp(-Math.max(0, response) * time));
  const maxStep = Math.max(0, maxSpeed) * time;
  return current + clamp(easedStep, -maxStep, maxStep);
}

// Translate screen-relative movement into the current camera's horizontal world basis.
export function cameraRelativeInput(screenX, screenY, cameraYaw) {
  const forwardX = Math.sin(cameraYaw), forwardZ = Math.cos(cameraYaw);
  const rightX = -Math.cos(cameraYaw), rightZ = Math.sin(cameraYaw);
  return {
    x: rightX * screenX - forwardX * screenY,
    z: rightZ * screenX - forwardZ * screenY,
  };
}

// WASD and arrow-key movement share the joystick's screen-relative directions.
export function keyboardMoveInput(keys) {
  const has = key => keys?.has(key) ?? false;
  const right = has('d') || has('arrowright');
  const left = has('a') || has('arrowleft');
  const down = has('s') || has('arrowdown');
  const up = has('w') || has('arrowup');
  return { x: Number(right) - Number(left), z: Number(down) - Number(up) };
}

// Camera orbit keeps horizontal drag inverted, while vertical pitch follows the finger.
export function cameraSwipeDelta(dx, dy, yawSensitivity = 0.0045, pitchSensitivity = 0.0035) {
  return { yaw: -dx * yawSensitivity, pitch: dy * pitchSensitivity };
}

// Small frame-rate-independent filter for thumb-stick noise and release settling.
export function dampJoystickAxis(current, target, dt, response = 20) {
  const blend = 1 - Math.exp(-Math.max(0, response) * Math.max(0, dt));
  const next = lerp(current, target, blend);
  return Math.abs(target - next) < 0.002 ? target : next;
}

export function coinsNeededToPass(playerCoins, rivalCoins) {
  return Math.max(0, Math.floor(rivalCoins) - Math.floor(playerCoins) + 1);
}

export function rankRace(entries, playerId = 'player') {
  const sorted = [...entries].sort((a, b) => b.coins - a.coins || (a.id === playerId ? -1 : b.id === playerId ? 1 : 0));
  const index = sorted.findIndex(entry => entry.id === playerId);
  const player = sorted[index] || { id: playerId, coins: 0 };
  const nextRival = index > 0 ? sorted[index - 1] : null;
  const chasingRival = index >= 0 ? sorted[index + 1] || null : null;
  return {
    sorted,
    rank: index + 1,
    nextRival,
    coinsToPass: nextRival ? coinsNeededToPass(player.coins, nextRival.coins) : 0,
    lead: chasingRival ? Math.max(0, player.coins - chasingRival.coins) : 0,
  };
}

export function canRivalRam(attackerSize, defenderSize) {
  return attackerSize >= defenderSize + 0.35;
}

// Pick a good target while avoiding pile-ons and dangerous player proximity.
export function chooseCompetitiveTarget(position, targets, rivals, player, currentGoal = null, elapsed = Infinity, tutorialProtectionSeconds = 6) {
  let bestTarget = null;
  let bestScore = Infinity;
  for (const target of targets) {
    if (!target?.active || target.taken || target.landed === false || (target.tutorial && elapsed < tutorialProtectionSeconds)) continue;
    const selfDistance = Math.hypot(target.x - position.x, target.z - position.z);
    let score = selfDistance;
    if (currentGoal && Math.hypot(target.x - currentGoal.x, target.z - currentGoal.z) < 1.35) score -= 1.05;
    for (const rival of rivals) {
      if (rival === position || rival.id === position.id || rival.status !== 'active') continue;
      const rivalDistance = Math.hypot(target.x - rival.x, target.z - rival.z);
      if (rival.goal && Math.hypot(target.x - rival.goal.x, target.z - rival.goal.z) < 1.3) {
        score += 2.2 + (position.skill || 0.8) * 1.4;
      }
      if (rivalDistance + 0.8 < selfDistance) score += 1.0 + Math.min(2.5, (selfDistance - rivalDistance) * 0.38);
    }
    if (player && player.status === 'active' && player.size > position.size + 0.35 && player.speed > 1.5) {
      const threatDistance = Math.hypot(target.x - player.x, target.z - player.z);
      const danger = clamp((7 - threatDistance) / 7, 0, 1) * clamp((player.size - position.size) / 3, 0.2, 1);
      score += danger * 2.4;
    }
    if (score < bestScore) { bestScore = score; bestTarget = target; }
  }
  return bestTarget;
}

// Strong NPCs bank more cautiously when carrying value, but adapt to distance and race pressure.
export function rivalBankThreshold(distanceToHome, rivalCoins, playerCoins, skill = 0.85) {
  const distancePressure = clamp(distanceToHome / 26, 0, 1);
  const raceDeficit = clamp((playerCoins - rivalCoins) / 120, -1, 1);
  const expertise = clamp(skill, 0, 1);
  return clamp(4.95 - distancePressure * 0.75 + raceDeficit * 0.25 - (expertise - 0.8) * 0.25, 3.8, 5.4);
}

export function coinDropAmount(coins) {
  return Math.floor(Math.max(0, coins) / 2);
}

export function isNewBankBest(candidate, currentBest = 0) {
  const score = Math.max(0, Math.floor(Number(candidate) || 0));
  const best = Math.max(0, Math.floor(Number(currentBest) || 0));
  return score > best;
}

export function upgradeCost(kind, level) {
  const tier = Math.max(0, Math.floor(level));
  if (kind === 'magnet') return Math.round(80 * 1.75 ** tier);
  if (kind === 'growth') return Math.round(120 * 1.85 ** tier);
  if (kind === 'prestige') return 1000 * 2 ** tier;
  return Infinity;
}

// Pick the cheapest remaining upgrade so the HUD can surface one clear next goal.
export function nextUpgradeOffer(coins, levels = {}) {
  const currentLevels = levels && typeof levels === 'object' ? levels : {};
  const definitions = [
    { kind: 'magnet', maxLevel: 6 },
    { kind: 'growth', maxLevel: 6 },
    { kind: 'prestige', maxLevel: 12 },
  ];
  const offers = definitions.flatMap(({ kind, maxLevel }) => {
    const level = Math.min(maxLevel, Math.max(0, Math.floor(Number(currentLevels[kind]) || 0)));
    return level < maxLevel ? [{ kind, cost: upgradeCost(kind, level), level }] : [];
  });
  if (!offers.length) return null;
  offers.sort((a, b) => a.cost - b.cost || definitions.findIndex(item => item.kind === a.kind) - definitions.findIndex(item => item.kind === b.kind));
  return { ...offers[0], affordable: Math.max(0, Math.floor(Number(coins) || 0)) >= offers[0].cost };
}

export function magnetPullRadius(level) {
  return level <= 0 ? 0 : 3 + Math.max(0, level - 1) * 2.1;
}

export function growthMultiplier(level) {
  return 1 + Math.max(0, level) * 0.3;
}

export function coinMultiplier(prestige, petCount = 0) {
  return 2 ** Math.max(0, Math.min(12, Math.floor(prestige))) * (1 + Math.max(0, petCount) * 0.12);
}

export function avalancheActiveAt(seconds) {
  const elapsed = Math.max(0, seconds);
  return elapsed >= 90 && ((elapsed - 90) % 90) < 30;
}

export function terrainHeight(x, z) {
  // Four zone heights blend into the raised central aurora island through broad ramps.
  const westEast = smoothstep(clamp((x + 3) / 6, 0, 1));
  const northSouth = smoothstep(clamp((z + 3) / 6, 0, 1));
  const north = lerp(1.65, 2.55, westEast);
  const south = lerp(0.22, 0.32, westEast);
  const zoneHeight = lerp(north, south, northSouth);
  const radius = Math.hypot(x, z);
  const ramp = smoothstep(clamp((radius - 6) / 12, 0, 1));
  return lerp(1.25, zoneHeight, ramp);
}
