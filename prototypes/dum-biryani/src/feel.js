/**
 * Thin shell over window.lib for haptics, creator tuning and edit mode.
 * The kitchen bundle (src/kitchen.js) calls these hooks; all decisions live in tuning.js.
 */
import { resolveTuning, rushBonus as rushBonusBy, revealStrength, scaleCoins as scaleCoinsBy, hapticForSound, hapticForVerdict, hapticGapMs } from './tuning.js';

let editMode = false;
let hapticsEnabled = true;
let holding = false;
const lastAt = new Map();

const lib = () => (typeof window !== 'undefined' && window.lib) || null;

export function setEditMode(on) {
  editMode = !!on;
  if (editMode && holding) {
    holding = false;
    try { lib()?.haptics?.stop(); } catch {}
  }
}
export function isEditMode() {
  return editMode;
}
export function setHapticsEnabled(on) {
  hapticsEnabled = !!on;
  if (!hapticsEnabled && holding) {
    holding = false;
    try { lib()?.haptics?.stop(); } catch {}
  }
}

export function tuning() {
  return resolveTuning(typeof window !== 'undefined' ? window.gameConfig : null);
}

export function haptic(effect) {
  if (!effect || editMode || !hapticsEnabled) return;
  const key = typeof effect === 'string' ? effect : JSON.stringify(effect);
  const now = performance.now();
  if (now - (lastAt.get(key) || -1e9) < hapticGapMs(effect)) return;
  lastAt.set(key, now);
  try {
    const l = lib();
    l && l.haptics && l.haptics.play(effect);
  } catch {}
}

export const scaleCoins = (coins) => scaleCoinsBy(coins, tuning());

export const rushBonus = (seconds, stars) => rushBonusBy(seconds, stars, tuning());

/**
 * Golden screen flash on the #glowFx layer: 'perfect' (quick sparkle), 'rush' (speed streak),
 * 'reveal' (lid-open aroma bloom, strength from the dish mood).
 */
export function flash(kind, mood) {
  if (typeof document === 'undefined') return;
  const el = document.getElementById('glowFx');
  if (!el) return;
  el.style.setProperty('--fx', String(kind === 'reveal' ? revealStrength(mood) : 1));
  el.classList.remove('perfect', 'rush', 'reveal');
  void el.offsetWidth; // restart the CSS animation
  el.classList.add(kind);
}

let rushShown = '';
/** Chef Rush timer chip: seconds >= 0 shows it; < 0 hides it. */
export function rushTick(seconds, label = 'RUSH') {
  if (typeof document === 'undefined') return;
  const el = document.getElementById('rushT');
  if (!el) return;
  const settings = tuning();
  const on = seconds >= 0 && settings.chefRush;
  const sec = on ? Math.floor(seconds) : -1;
  const key = `${sec}:${label}`;
  if (key === rushShown) return;
  rushShown = key;
  el.classList.toggle('on', on);
  if (!on) return;
  el.classList.toggle('hot', sec < settings.rushFastSeconds);
  const icon = document.createElement('span');
  icon.textContent = '\u26A1';
  const name = document.createElement('span');
  name.textContent = label;
  name.dir = 'auto';
  const clock = document.createElement('span');
  clock.className = 'num';
  clock.textContent = `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`;
  el.replaceChildren(icon, name, clock);
}

export const feelSound = (name) => haptic(hapticForSound(name));
export const feelVerdict = (key) => {
  haptic(hapticForVerdict(key));
  key === 'v_perfect' && flash('perfect');
};

/** Continuous rumble while the player holds to seal the handi. Only acts on change. */
export function feelHold(on) {
  on = !!on && !editMode && hapticsEnabled;
  if (on === holding) return;
  holding = on;
  try {
    const l = lib();
    if (!l || !l.haptics) return;
    on ? l.haptics.start({ intensity: 0.45, sharpness: 0.3 }) : l.haptics.stop();
  } catch {}
}
