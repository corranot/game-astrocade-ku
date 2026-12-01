/** Pure adaptive quality policy: shed transient particles before lowering render resolution. */
const BASE_PARTICLE_QUALITY = [1, 0.75, 0.5, 0.35];
const TIER_MULTIPLIER = [1, 0.8, 0.6, 0.4];

export function particleQuality(resolutionTier, particleTier = 0) {
  const r = Math.max(0, Math.min(3, Math.trunc(Number(resolutionTier) || 0)));
  const p = Math.max(0, Math.min(3, Math.trunc(Number(particleTier) || 0)));
  return BASE_PARTICLE_QUALITY[r] * TIER_MULTIPLIER[p];
}

export function nextParticleTier(tier, maxTier = 3) {
  return Math.min(maxTier, Math.max(0, Math.trunc(Number(tier) || 0) + 1));
}

export function previousParticleTier(tier) {
  return Math.max(0, Math.trunc(Number(tier) || 0) - 1);
}
