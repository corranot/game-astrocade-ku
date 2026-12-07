// Threads: the physics runs in a Web Worker, so the main thread only reads input and draws.
// - The Worker is made from the text of simFactory() (a classic worker from a Blob URL, then a data: URL).
// - One message goes to the Worker each frame (the number of steps) and one comes back (the new positions).
// - The position buffers travel back and forth as transferables, so no frame allocates memory.
// - A boot probe checks the Worker. When there is no Worker, the same simulation runs on the main thread.
import { simFactory } from './sim.js';

const LOCAL = simFactory();
// SIM arrives as a parameter, so a minifier that renames it keeps both texts in step.
const WORKER_SRC = `(${function (SIM) {
  let w = null, id = 0;
  self.onmessage = e => {
    const m = e.data;
    if (m.t === 'probe') { self.postMessage({ t: 'ready' }); return; }
    if (m.t === 'new') { w = SIM.createWorld(m.level, m.cfg); id = m.id; self.postMessage({ t: 'type', id, type: w.type }); return; }
    if (!w || m.id !== id) return;
    if (m.t === 'pull') { SIM.pullPin(w, m.i); return; }
    if (m.t === 'step') {
      const before = w.puffN, beforeSnow = w.snowMelted;
      for (let k = 0; k < m.n; k++) SIM.step(w, m.dt);
      const x = m.x && m.x.length === w.n ? m.x : new Float32Array(w.n), y = m.y && m.y.length === w.n ? m.y : new Float32Array(w.n), alive = m.alive && m.alive.length === w.n ? m.alive : new Uint8Array(w.n);
      x.set(w.x); y.set(w.y); alive.set(w.alive);
      const puffs = []; for (let k = before; k < w.puffN; k++) puffs.push(w.puffs[k * 4], w.puffs[k * 4 + 1]); w.puffN = 0;
      self.postMessage({ t: 'state', id, x, y, alive, type: w.snowMelted !== beforeSnow ? w.type : null, puffs, status: w.status, reason: w.reason, endT: w.endT, delivered: w.delivered, moved: w.moved, got: Array.from(w.got), time: w.time, spongeAbsorbed: w.sponge?.absorbed ?? 0, iceAbsorbed: w.ice?.absorbed ?? 0, iceMelted: !!w.ice?.melted, snowMelted: w.snowMelted, snowLandings: w.snowLandings }, [x.buffer, y.buffer, alive.buffer]);
    }
  };
}.toString()})((${simFactory.toString()})());`;

let worker = null, mode = 'starting', current = null, nextId = 1;
function boot() {
  const make = url => { const k = new Worker(url); return k; };
  try {
    try { worker = make(URL.createObjectURL(new Blob([WORKER_SRC], { type: 'text/javascript' }))); }
    catch (e) { worker = make('data:text/javascript;charset=utf-8,' + encodeURIComponent(WORKER_SRC)); }
    worker.onmessage = onMessage;
    worker.onerror = () => fallback('worker error');
    worker.postMessage({ t: 'probe' });
    setTimeout(() => { if (mode === 'starting') fallback('no answer from the worker'); }, 1500);
  } catch (e) { fallback('no worker: ' + e.message); }
}
function fallback(why) {
  if (mode === 'main') return;
  mode = 'main'; try { worker && worker.terminate(); } catch (e) { } worker = null;
  try { window.lib?.log?.('threads: main thread only (' + why + ')'); } catch (e) { }
  if (current && current.remote) current.onLost && current.onLost(); // the level starts again on the main thread
}
function onMessage(e) {
  const m = e.data, w = current;
  if (m.t === 'ready') { if (mode === 'starting') mode = 'worker'; return; }
  if (!w || !w.remote || m.id !== w.id) return;
  if (m.t === 'type') { w.type.set(m.type); return; }
  if (m.t === 'state') {
    w.pending--;
    w.spare = [w.qx, w.qy, w.alive]; w.qx = w.cx; w.qy = w.cy; w.cx = m.x; w.cy = m.y; w.alive = m.alive; // three buffer sets go round: previous, current, and one on its way to the Worker
    w.status = m.status; w.reason = m.reason; w.endT = m.endT; w.delivered = m.delivered; w.moved = m.moved; w.time = m.time;
    for (let k = 0; k < m.got.length; k++) w.got[k] = m.got[k];
    if (w.sponge) w.sponge.absorbed = m.spongeAbsorbed ?? w.sponge.absorbed;
    if (w.ice) { w.ice.absorbed = m.iceAbsorbed ?? w.ice.absorbed; w.ice.melted = !!m.iceMelted; }
    if (m.type) w.type.set(m.type);
    w.snowMelted = m.snowMelted || 0; w.snowLandings = m.snowLandings || 0;
    for (let k = 0; k < m.puffs.length && w.puffN < 16; k += 2) { const q = w.puffN++ * 4; w.puffs[q] = m.puffs[k]; w.puffs[q + 1] = m.puffs[k + 1]; w.puffs[q + 2] = 0; w.puffs[q + 3] = 1; }
  }
}

export const threadMode = () => mode;
export function useMainThread() { fallback('asked'); }

// A world for the app. It holds what the drawing needs: x and y are the positions to draw, blended between the last two
// physics steps (blend(a), a = the part of a step that has passed). So the motion is smooth at every screen rate.
export function createSim(level, cfg, onLost) {
  if (mode === 'starting' && !worker) boot();
  let n = 0; for (const f of level.fluids) n += f.at.length / 2;
  const w = { remote: mode === 'worker', id: nextId++, n, x: new Float32Array(n), y: new Float32Array(n), cx: new Float32Array(n), cy: new Float32Array(n), qx: new Float32Array(n), qy: new Float32Array(n),
    type: new Uint8Array(n), alive: new Uint8Array(n), spare: null, pending: 0, onLost,
    walls: level.walls, pins: level.pins.map(p => ({ a: p.a, b: p.b, ring: p.ring, state: 'in', t: 0 })), pots: level.pots, sponge: level.sponge ? { ...level.sponge, absorbed: 0 } : null, ice: level.ice ? { ...level.ice, absorbed: 0, melted: false } : null, snowMelted: 0, snowLandings: 0, got: new Int16Array(level.pots.length),
    need: level.pots.reduce((a, p) => a + p.need, 0), delivered: 0, status: 'playing', reason: '', endT: 0, time: 0, moved: 0, puffs: new Float32Array(64), puffN: 0 };
  let i = 0; for (const f of level.fluids) for (let k = 0; k < f.at.length; k += 2, i++) { w.x[i] = w.cx[i] = w.qx[i] = f.at[k]; w.y[i] = w.cy[i] = w.qy[i] = f.at[k + 1]; w.type[i] = f.type; w.alive[i] = 1; }
  w.blend = a => { const { x, y, cx, cy, qx, qy } = w; for (let k = 0; k < n; k++) { x[k] = qx[k] + (cx[k] - qx[k]) * a; y[k] = qy[k] + (cy[k] - qy[k]) * a; } };
  if (!w.remote) { // main thread: the real world is inside, and its state is copied out after the steps
    const real = LOCAL.createWorld(level, cfg);
    w.pull = k => { const ok = LOCAL.pullPin(real, k); if (ok) { w.pins[k].state = 'out'; w.pins[k].t = 0; } return ok; };
    w.step = (count, dt) => {
      for (const p of w.pins) if (p.state === 'out') p.t += count * dt;
      if (!count) return;
      w.qx.set(w.cx); w.qy.set(w.cy);
      for (let k = 0; k < count; k++) LOCAL.step(real, dt);
      w.cx.set(real.x); w.cy.set(real.y); w.alive.set(real.alive); w.type.set(real.type);
      w.status = real.status; w.reason = real.reason; w.endT = real.endT; w.delivered = real.delivered; w.moved = real.moved; w.time = real.time; w.got.set(real.got); w.snowMelted = real.snowMelted; w.snowLandings = real.snowLandings; if (w.sponge && real.sponge) w.sponge.absorbed = real.sponge.absorbed; if (w.ice && real.ice) { w.ice.absorbed = real.ice.absorbed; w.ice.melted = real.ice.melted; }
      for (let k = 0; k < real.puffN && w.puffN < 16; k++) { const q = w.puffN++ * 4; w.puffs[q] = real.puffs[k * 4]; w.puffs[q + 1] = real.puffs[k * 4 + 1]; w.puffs[q + 2] = 0; w.puffs[q + 3] = 1; } real.puffN = 0;
    };
    current = w; return w;
  }
  w.pull = k => { const p = w.pins[k]; if (!p || p.state !== 'in' || w.status !== 'playing') return false; p.state = 'out'; p.t = 0; worker.postMessage({ t: 'pull', id: w.id, i: k }); return true; };
  w.step = (count, dt) => {
    for (const p of w.pins) if (p.state === 'out') p.t += count * dt;
    if (!count || w.pending > 2) return; // the Worker is behind: skip, do not pile up work
    w.pending++;
    const s = w.spare; w.spare = null;
    if (s) worker.postMessage({ t: 'step', id: w.id, n: count, dt, x: s[0], y: s[1], alive: s[2] }, [s[0].buffer, s[1].buffer, s[2].buffer]);
    else worker.postMessage({ t: 'step', id: w.id, n: count, dt });
  };
  worker.postMessage({ t: 'new', id: w.id, level: { walls: level.walls, pins: level.pins, fluids: level.fluids, pots: level.pots, sponge: level.sponge, ice: level.ice }, cfg });
  current = w; return w;
}
boot();
