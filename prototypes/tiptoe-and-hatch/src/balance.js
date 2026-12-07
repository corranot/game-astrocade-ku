// Player-experience balance rules: first-run assist, fair-failure assist, mutation pity timer, date-driven events
// and funnel milestones.
// Pure module (no window/document/lib access) - imported by src/main.js and unit-tested in tests/.

// ---- first runs + comeback assist: mama dinos run a little slower for brand-new players and after a losing streak
// A 65% first-trip movement boost makes the first egg reachable quickly; it ends on the first successful delivery.
export const firstTripSpeed = (steals, hatched, runs) => (steals === 0 && hatched === 0 && runs === 0 ? 1.65 : 1);
export const FTUE_STEALS = 3; // the first 3 delivered eggs get a gentler chase
export function guardScale(steals, fails, assist = true) {
  if (!assist) return 1;
  let k = 1;
  if (steals < FTUE_STEALS) k *= 0.8 + (0.2 * steals) / FTUE_STEALS; // 0.80, 0.87, 0.93, then 1
  if (fails >= 2) k *= Math.max(0.82, 1 - 0.06 * (fails - 1)); // 2 catches in a row: -6 %, 3: -12 %, cap -18 %
  return Math.max(0.7, k);
}

// ---- pity timer: after PITY hatches without any mutation the next hatch is guaranteed Gold (or better)
export const PITY = 25;
export function applyPity(m, sinceMut) {
  return m === 0 && sinceMut >= PITY - 1 ? 1 : m;
}
export const nextSinceMut = (m, sinceMut) => (m > 0 ? 0 : sinceMut + 1);

// ---- rotating events by the player's local calendar (offline, no server):
// weekend = coins x2, Wednesday = mutation luck x2
export function eventFor(date) {
  const d = date.getDay();
  if (d === 0 || d === 6) return { id: 'evCoin', coin: 2, luck: 1 };
  if (d === 3) return { id: 'evLuck', coin: 1, luck: 2 };
  return { id: '', coin: 1, luck: 1 };
}

// ---- funnel milestones (logged once per player through lib.log so drop-off points are visible)
export const FUNNEL = ['loaded', 'play', 'grab', 'caught', 'deposit', 'hatch', 'buy', 'gate', 'rebirth'];
// returns the new bitmask and whether this milestone is new
export function markFunnel(mask, name) {
  const i = FUNNEL.indexOf(name);
  if (i < 0) return { mask, fresh: false };
  const b = 1 << i;
  return { mask: mask | b, fresh: !(mask & b) };
}
