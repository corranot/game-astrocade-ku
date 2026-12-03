// Shared runtime context for the UI shell (screens, overlays, app loop).
import { DEFAULTS } from '../gameplay/shopLogic.js';

export const G = {
  mode: 'play',
  state: null,
  screen: 'title', // title | shop | packs | album | box
  overlay: null, // { type, ... }
  overlayQueue: [],
  t: 0,
  customer: null, // { who, want, offer, raised, clash, vip, day, anim, leaving, patience }
  custTimer: 2,
  albumPage: 0,
  pick: null, // { kind: 'display', slot } | { kind: 'prism' }
  rng: Math.random,
  dirty: false,
  loading: 0,
  shake: 0,
};

export function cfg() {
  const c = (typeof window !== 'undefined' && window.gameConfig) || {};
  const e = c.economy || {};
  const l = c.layout || {};
  const a = c.audio || {};
  return {
    startCoins: num(e.startCoins, DEFAULTS.startCoins),
    packCostMult: num(e.packCostMult, 1),
    priceMult: num(e.priceMult, 1),
    raiseChance: num(e.raiseChance, DEFAULTS.raiseChance),
    customerInterval: num(e.customerInterval, 4),
    prismHours: num(e.prismHours, DEFAULTS.prismHours),
    standsY: num(l.standsY, 720),
    customerX: num(l.customerX, 185),
    language: typeof c.language === 'string' ? c.language : 'auto',
    music: num(a.music, 0.45),
    sfx: num(a.sfx, 0.8),
  };
}

function num(v, d) {
  return typeof v === 'number' && isFinite(v) ? v : d;
}

export function markDirty() {
  G.dirty = true;
}

export function openOverlay(o) {
  if (G.overlay) G.overlayQueue.push(o);
  else G.overlay = { t0: G.t, ...o };
}

export function closeOverlay() {
  const prev = G.overlay;
  G.overlay = null;
  if (prev && prev.onClose) prev.onClose();
  if (!G.overlay && G.overlayQueue.length) G.overlay = { t0: G.t, ...G.overlayQueue.shift() };
}
