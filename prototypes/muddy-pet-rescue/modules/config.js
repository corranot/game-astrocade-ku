// PROTOTYPE - NOT FOR PRODUCTION
/**
 * Every tuning value of the game, each with value, min, max and step. The creator panel
 * (game_config.json, key `tuning`) may override any value; read values only through tune().
 */
export const CONFIG = {
  'step.mud.clearPct': { value: 92, min: 80, max: 99, step: 1 },
  'step.mud.brushPx': { value: 44, min: 24, max: 80, step: 2 },       // brush radius in reference CSS px (360 wide)
  'step.rinse.clearPct': { value: 92, min: 80, max: 100, step: 1 },
  'step.rinse.sprayPx': { value: 52, min: 24, max: 96, step: 2 },
  'step.fluff.rubPx': { value: 2200, min: 800, max: 6000, step: 100 }, // finger travel over the pet for 100% dry
  'hint.idleS': { value: 4, min: 2, max: 10, step: 0.5 },
  'adopt.autoS': { value: 3, min: 1.5, max: 8, step: 0.5 },
  'next.autoS': { value: 2.5, min: 1, max: 6, step: 0.5 },
  'look.hintS': { value: 6, min: 2, max: 12, step: 0.5 },
  'golden.chance': { value: 0.125, min: 0, max: 0.5, step: 0.025 },
  'gift.firstS': { value: 60, min: 20, max: 300, step: 10 },
  'gift.everyS': { value: 120, min: 40, max: 600, step: 10 },
  'fx.glowMax': { value: 0.35, min: 0.1, max: 0.6, step: 0.05 },
  'fx.particleScale': { value: 1, min: 0.2, max: 1.5, step: 0.05 },
  'cam.shakeMaxPx': { value: 4, min: 0, max: 10, step: 1 },
  'cam.workZoom': { value: 1.18, min: 1, max: 1.4, step: 0.02 },
  'beat.cooldownS': { value: 8, min: 2, max: 30, step: 1 },
  'audio.music': { value: 0.32, min: 0, max: 1, step: 0.02 },
  'audio.sfx': { value: 0.8, min: 0, max: 1, step: 0.02 },
  'perf.dprMax': { value: 2, min: 1, max: 3, step: 0.25 },
  'perf.slowMs': { value: 20, min: 14, max: 40, step: 1 },
  seed: { value: 1, min: 1, max: 99999, step: 1 },
};

/** The current value of a tuning key: the creator's override when valid, else the default. */
export function tune(key, gameConfig = (typeof window !== 'undefined' ? window.gameConfig : null)) {
  const c = CONFIG[key];
  if (!c) throw new Error('unknown tuning key ' + key);
  const o = gameConfig && gameConfig.tuning ? gameConfig.tuning[key] : undefined;
  if (typeof o === 'number' && o >= c.min && o <= c.max) return o;
  return c.value;
}
