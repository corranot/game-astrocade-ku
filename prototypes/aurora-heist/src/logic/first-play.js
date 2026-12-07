// Identify first-run defaults without resetting or rewriting any persisted progress.
export function isFreshPlayer(saved) {
  if (!saved || typeof saved !== 'object') return true;
  if (saved.tutorial === false) return false;
  const hasNumber = (key) => Number.isFinite(Number(saved[key])) && Number(saved[key]) > 0;
  return !(hasNumber('coins') || hasNumber('total') || hasNumber('speed') || hasNumber('capacity') || hasNumber('turret') || hasNumber('rebirths') ||
    (Array.isArray(saved.home) && saved.home.length > 0) || (Array.isArray(saved.pets) && saved.pets.length > 0));
}

/** Only clone and reposition the two tutorial eggs. The source config and all other nests are untouched. */
export function withStarterNestsNearHome(config) {
  const nests = Array.isArray(config?.world?.nests) ? config.world.nests : [];
  return {
    ...config,
    world: {
      ...config.world,
      nests: nests.map((nest, i) => i === 0 ? { ...nest, x: -3.5, z: 34.5, timer: 0 } :
        i === 1 ? { ...nest, x: 3.5, z: 34.5, timer: 0 } : nest),
    },
  };
}
