// Golem personality: which emote bubble the Golem shows when its state changes (pure, unit-tested).
// rage = the hero reached the base, dizzy = knocked out, huh = fooled by a decoy, haha = caught the hero.
export const EMOTE_DUR = { rage: 1.5, dizzy: 2.0, huh: 1.4, haha: 1.6 };
const ON_ENTER = { stop: 'rage', stun: 'dizzy', decoy: 'huh' };

/** emote to show when the Golem goes from `prev` to `next` state, or null */
export function emoteOnState(prev, next) {
  if (prev === next) return null;
  return ON_ENTER[next] || null;
}

/** bubble pop-in/out scale for time t into an emote of duration d: overshoot pop, hold, shrink */
export function bubbleScale(t, d) {
  if (t < 0 || t >= d) return 0;
  if (t < 0.18) {
    const k = t / 0.18;
    return 1.25 * k - 0.25 * k * k * k; // 0 -> ~1 with a little overshoot feel
  }
  if (t > d - 0.2) return Math.max(0, (d - t) / 0.2);
  return 1;
}
