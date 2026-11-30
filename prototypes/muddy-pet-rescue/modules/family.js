// PROTOTYPE - NOT FOR PRODUCTION
/**
 * Adopting families: painted people on the human rig. They walk in (legs and arms swing on
 * the joint ranges), idle (sway, breathe), wave, and close their arms in a hug around the pet.
 */
import { buildRig, pose, drawRig, attach } from './rig.js';
import * as A from './assets.js';
import { clamp, TAU, easeInOut } from './util.js';

const SCALE = 0.5; // rig resolution relative to the painted picture

/** Build a family from its definition (art must be loaded). heights: display height per member. */
export function makeFamily(def, groundY, height) {
  return {
    def, members: def.members.map((m, i) => {
      const w = m.size[0] * SCALE, h = m.size[1] * SCALE;
      const hh = height * (i === 0 ? 1 : 1.12);
      return { m, img: A.get(m.art), rig: buildRig(m.rig, w, h, 8, 12), w, h, s: hh / h, x: 900 + i * 170, y: groundY + (i ? -8 : 0), tx: 0, walk: 0, hug: 0, t: i * 1.3, gasp: 0 };
    }),
  };
}

/** Advance walking, idle and hug poses. */
export function animate(F, dt) {
  for (const M of F.members) {
    M.t += dt;
    const moving = Math.abs(M.tx - M.x) > 2;
    if (moving) { const dir = Math.sign(M.tx - M.x); M.x += dir * Math.min(Math.abs(M.tx - M.x), 380 * dt); M.walk += dt * 9; }
    const w = moving ? Math.sin(M.walk) : 0, t = M.t;
    const hug = easeInOut(M.hug), swing = moving ? 1 : 0;
    const a = {
      spine1: Math.sin(t * 1.2) * 1.5, spine2: Math.sin(t * 1.2 + 0.5) * 1, neck: Math.sin(t * 0.9) * 4 - M.gasp * 6, head: Math.sin(t * 1.4) * 3 + M.gasp * 8,
      hipL: w * 14, kneeL: Math.max(0, -w) * 10, ankleL: w * 6, hipR: -w * 14, kneeR: Math.max(0, w) * 10, ankleR: -w * 6,
    };
    if (M.m.hug) {
      a.shoulderL = -6 * swing + Math.sin(t * 2) * 3 - 28 * hug; a.elbowL = -10 * (1 - hug) * (0.5 + 0.5 * Math.sin(t * 2)) - 118 * hug; a.wristL = -20 * hug; a.fingersL = -30 * hug;
      a.shoulderR = 6 * swing - Math.sin(t * 2) * 3 + 28 * hug; a.elbowR = 10 * (1 - hug) * (0.5 + 0.5 * Math.sin(t * 2)) + 118 * hug; a.wristR = 20 * hug; a.fingersR = 30 * hug;
    } else {
      a.shoulderR = w * 8; a.elbowR = 4;
    }
    if (M.m.wave === 'L') { a.wristL = Math.sin(t * 9) * 22; a.elbowL = -6 + Math.sin(t * 9 + 0.6) * 6; a.fingersL = -10 + Math.sin(t * 9) * 10; }
    if (M.gasp > 0) M.gasp = Math.max(0, M.gasp - dt * 0.8);
    const breathe = 1 + Math.sin(t * 2.2) * 0.01;
    M.bob = moving ? Math.abs(Math.sin(M.walk)) * -10 : 0;
    pose(M.rig, a, {}, { spine2: [1, breathe] });
  }
}

/** Where the hugger's arms meet (world), for the pet to jump into. */
export function hugPoint(F) {
  const M = F.members.find((m) => m.m.hug) || F.members[0];
  const ch = M.m.rig.find((b) => b.id === 'spine3');
  const [lx, ly] = attach(M.rig, 'spine3', ch.x * M.w, ch.y * M.h);
  return [M.x + (lx - M.w / 2) * M.s, M.y + M.bob + (ly - M.h) * M.s];
}
export const hugger = (F) => F.members.find((m) => m.m.hug) || F.members[0];

/** Draw back-to-front (furthest member first). */
export function draw(g, F) {
  const list = F.members.slice().reverse();
  for (const M of list) {
    g.save(); g.translate(M.x, M.y);
    g.globalAlpha = 0.25; g.fillStyle = '#2b1a0c'; g.beginPath(); g.ellipse(0, 0, M.w * M.s * 0.3, M.w * M.s * 0.07, 0, 0, TAU); g.fill(); g.globalAlpha = 1;
    g.translate(0, M.bob || 0); g.scale(M.s, M.s); g.translate(-M.w / 2, -M.h);
    if (M.img) drawRig(g, M.img, M.rig);
    g.restore();
  }
}

/** The hugger's open-arms box on screen (for the spotlight and the tap target). */
export function armsBox(F) {
  const M = hugger(F); const W = M.w * M.s, H = M.h * M.s;
  return [M.x - W / 2, M.y - H * 0.75, W, H * 0.5];
}
export const clampX = (v) => clamp(v, -400, 1400);
