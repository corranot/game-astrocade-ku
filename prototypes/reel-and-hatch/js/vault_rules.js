/* Pure, testable rules for the Tide Vault: a vault by the farm that fills with tide over real time and gives one
   guaranteed Epic-or-better egg when full. The first vault is short so a new player learns the loop on day one;
   after that it takes most of a day, so the next visit always finds it full. */
export const VAULT = Object.freeze({
  FIRST_H: 2,
  FILL_H: 20,
  ODDS: Object.freeze([["epic", 70], ["legendary", 25], ["mythic", 5]]),
});

/** Hours this vault takes to fill: the first one (n = 0) is short. */
export function vaultHours(n) {
  return n > 0 ? VAULT.FILL_H : VAULT.FIRST_H;
}

/** Fill 0..1 for a vault started at `at` (ms); 0 when it has not started. */
export function vaultFill(v, now = Date.now()) {
  if (!v || !Number.isFinite(v.at) || v.at <= 0 || !Number.isFinite(now)) return 0;
  const f = (now - v.at) / (vaultHours(v.n) * 3_600_000);
  return Math.max(0, Math.min(1, f));
}

export function vaultReady(v, now = Date.now()) {
  return vaultFill(v, now) >= 1;
}

/** Seconds until the vault is full (0 when full or not started). */
export function vaultLeft(v, now = Date.now()) {
  if (!v || !(v.at > 0)) return 0;
  return Math.max(0, (v.at + vaultHours(v.n) * 3_600_000 - now) / 1000);
}

/** A saved vault, cleaned: a start time in the future (clock moved back, or a tampered save) restarts it now. */
export function vaultSanitize(raw, now = Date.now()) {
  const r = raw && typeof raw === "object" ? raw : {};
  const n = Number.isFinite(r.n) ? Math.max(0, Math.min(1e6, Math.floor(r.n))) : 0;
  let at = Number.isFinite(r.at) ? Math.max(0, r.at) : 0;
  if (at > now) at = now;
  return { at, n };
}

/** Two sessions of one player: keep the vault that was opened more often, and on a tie the later start. */
export function vaultMerge(a, b) {
  const x = vaultSanitize(a, Infinity), y = vaultSanitize(b, Infinity);
  if (x.n !== y.n) return x.n > y.n ? x : y;
  return x.at >= y.at ? x : y;
}

/** The rarity a full vault gives, from a roll in [0, 1). */
export function vaultPick(roll) {
  const total = VAULT.ODDS.reduce((s, [, w]) => s + w, 0);
  let x = Math.max(0, Math.min(0.999999999, Number.isFinite(roll) ? roll : 0)) * total;
  for (const [r, w] of VAULT.ODDS) { if (x < w) return r; x -= w; }
  return VAULT.ODDS[VAULT.ODDS.length - 1][0];
}
