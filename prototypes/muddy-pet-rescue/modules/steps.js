// PROTOTYPE - NOT FOR PRODUCTION
/**
 * The step machine. Pure functions with no canvas, so they are unit-tested.
 * A pet's rescue is its recipe: an ordered list of step ids. Each step has one verb, an auto-chosen tool
 * and a completion rule. Nothing can fail and no input moves progress backwards.
 */
export const STEPS = ['free', 'mud', 'burrs', 'shampoo', 'rinse', 'fluff', 'patch', 'snack', 'look', 'adopt'];

/** The verb each step uses: how the finger works on it. */
export const VERB = { free: 'tap', mud: 'rub', burrs: 'tap', shampoo: 'rub', rinse: 'drag', fluff: 'rub', patch: 'drag', snack: 'drag', look: 'tap', adopt: 'tap' };

/** The pet number (1-based) that first teaches each step. */
export const TEACH = { free: 1, mud: 1, rinse: 1, look: 1, adopt: 1, fluff: 2, burrs: 3, shampoo: 4, snack: 5, patch: 6 };

/** Parse a recipe code like "F M R L A" into step ids, in the fixed step order. */
export function parseRecipe(code) {
  const map = { F: 'free', M: 'mud', B: 'burrs', S: 'shampoo', R: 'rinse', D: 'fluff', P: 'patch', E: 'snack', L: 'look', A: 'adopt' };
  const ids = code.trim().split(/\s+/).map((c) => {
    const id = map[c];
    if (!id) throw new Error('bad recipe letter ' + c);
    return id;
  });
  return STEPS.filter((s) => ids.includes(s));
}

/** Validates a recipe: starts with free, ends with look then adopt, every step taught by this pet number. */
export function recipeProblems(steps, petNumber) {
  const p = [];
  if (steps[0] !== 'free') p.push('must start with free');
  if (steps[steps.length - 1] !== 'adopt' || steps[steps.length - 2] !== 'look') p.push('must end with look, adopt');
  for (const s of steps) if (TEACH[s] > petNumber) p.push(`${s} before pet ${TEACH[s]}`);
  return p;
}

/** A fresh run state for one pet. */
export function startPet(steps) {
  return { steps: steps.slice(), i: 0, progress: 0, done: false };
}

export const current = (run) => (run.done ? null : run.steps[run.i]);

/**
 * Report progress (0-1) for the current step. Progress never goes down. Returns true when this
 * call completed the step (the caller then plays the step's finish and calls advance()).
 */
export function report(run, value, threshold = 1) {
  if (run.done) return false;
  const was = run.progress;
  run.progress = Math.max(run.progress, Math.min(1, value));
  return was < threshold && run.progress >= threshold;
}

/** Move on to the next step. Returns the new step id, or null when the pet is finished. */
export function advance(run) {
  if (run.done) return null;
  run.i++;
  run.progress = 0;
  if (run.i >= run.steps.length) { run.done = true; return null; }
  return run.steps[run.i];
}

/** Steps this pet teaches for the first time (for the one-time spotlight), given what the player already learned. */
export function newSteps(steps, learned) {
  return steps.filter((s) => !learned.includes(s));
}

/** Whether the pet at this 0-based index is golden on this day. Pets 1-2 never are; pet 3 is golden on the player's first day. */
export function isGolden(index, day, firstDay, chance, rngFn) {
  if (index < 2) return false;
  if (index === 2 && day === firstDay) return true;
  const r = rngFn((day * 131 + index * 7919) >>> 0)();
  return r < chance;
}
