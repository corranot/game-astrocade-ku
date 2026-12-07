// Level data (pure). `solution` wins; each list in `bad` loses. The tests play both.
// Fluids: 0 water (good), 1 lava (burns; water and lava cancel as steam), 2 mud (dirties the sprout).
import { tank, pinH, fill } from './geometry.js';

const W = 0, L = 1, M = 2;
const pot = (x0, x1, need = 30) => ({ x0, x1, y0: 900, y1: 1040, need });
const potWalls = p => [[p.x0, 900, p.x0, 1040], [p.x0, 1040, p.x1, 1040], [p.x1, 900, p.x1, 1040]];
export const POT = pot(250, 470);
const ring = (o, side, d = 80) => { const p = pinH(o, side); p.ring[0] = side > 0 ? p.b[0] + d : p.b[0] - d; return p; };

// One tank straight over the pot.
function single(type) {
  const t = tank(220, 500, 300, 560, 360);
  return { walls: [...t.walls, [220, 300, 500, 300], [320, 630, 250, 900], [400, 630, 470, 900], ...potWalls(POT)], pins: [pinH(t.open, 1)],
    fluids: [{ type, at: fill(240, 400, 480, 540) }], pots: [POT] };
}
// Two tanks over one funnel. Options: a lid pin over the pot, and a fluid that rests on the lid.
function twoTanks(left, right, lid = false, rest = -1, need = 30) {
  const POT = pot(250, 470, need);
  const l = tank(90, 330, 320, 520, 210), r = tank(390, 630, 320, 520, 510);
  const walls = [...l.walls, ...r.walls, [90, 320, 330, 320], [390, 320, 630, 320], [330, 520, 390, 520], [90, 520, 90, 700], [630, 520, 630, 700],
    [90, 700, 300, 880], [630, 700, 420, 880], [300, 880, 250, 900], [420, 880, 470, 900], ...potWalls(POT)];
  const pins = [pinH(l.open, -1), pinH(r.open, 1)], fluids = [{ type: left, at: fill(110, 420, 310, 500) }, { type: right, at: fill(410, 420, 610, 500) }];
  if (lid) pins.push(pinH({ x: 360, y: 884, w: 120 }, 1));
  if (rest >= 0) fluids.push({ type: rest, at: fill(300, 820, 420, 860) });
  return { walls, pins, fluids, pots: [POT] };
}
// Three tanks over one funnel, with an optional lid.
function threeTanks(a, b, c, lid = false, need = 30) {
  const POT = pot(250, 470, need);
  const t = [tank(60, 255, 320, 500, 157, 60), tank(255, 465, 320, 500, 360, 60), tank(465, 660, 320, 500, 563, 60)]; // neighbours share a wall
  const walls = [...t[0].walls, ...t[1].walls, ...t[2].walls, [60, 320, 660, 320], [60, 500, 60, 700], [660, 500, 660, 700],
    [60, 700, 300, 880], [660, 700, 420, 880], [300, 880, 250, 900], [420, 880, 470, 900], ...potWalls(POT)];
  const pins = [ring(t[0].open, -1, 52), ring(t[1].open, 1, 52), ring(t[2].open, 1, 52)]; // 21 px stay free between the middle ring and the right pin
  const fluids = [a, b, c].map((type, i) => ({ type, at: fill([80, 285, 490][i], 400, [230, 435, 640][i], 480) }));
  if (lid) pins.push(pinH({ x: 360, y: 884, w: 120 }, -1));
  return { walls, pins, fluids, pots: [POT] };
}
// A tank over a narrow column. The column holds a second fluid on a lower pin.
function columnPart(x0, top, mid, side, p) {
  const cx = x0 + 150, t = tank(x0 + 10, x0 + 290, 280, 440, cx);
  return { walls: [...t.walls, [x0 + 10, 280, x0 + 290, 280], [cx - 40, 510, cx - 40, 860], [cx + 40, 510, cx + 40, 860], [cx - 40, 860, p.x0, 900], [cx + 40, 860, p.x1, 900], ...potWalls(p)],
    pins: [pinH(t.open, side), pinH({ x: cx, y: 860, w: 80 }, side)],
    fluids: [{ type: top, at: fill(x0 + 30, 320, x0 + 270, 420) }, { type: mid, at: fill(cx - 20, 640, cx + 20, 840) }] };
}
function singlePart(x0, type, side, p) {
  const cx = x0 + 150, t = tank(x0 + 10, x0 + 290, 300, 520, cx);
  return { walls: [...t.walls, [x0 + 10, 300, x0 + 290, 300], [cx - 40, 590, p.x0, 900], [cx + 40, 590, p.x1, 900], ...potWalls(p)], pins: [pinH(t.open, side)],
    fluids: [{ type, at: fill(x0 + 30, 400, x0 + 270, 500) }] };
}
const column = (top, mid, need = 30) => { const p = pot(250, 470, need); return { ...columnPart(210, top, mid, 1, p), pots: [p] }; };
// Two sprouts: one part on the left and one on the right, each with its own pot.
function twoPots(makeLeft, makeRight, needL = 30, needR = 30) {
  const pl = pot(90, 310, needL), pr = pot(410, 630, needR), a = makeLeft(50, -1, pl), b = makeRight(370, 1, pr);
  return { walls: [...a.walls, ...b.walls], pins: [...a.pins, ...b.pins], fluids: [...a.fluids, ...b.fluids], pots: [pl, pr] };
}
const S = type => (x0, side, p) => singlePart(x0, type, side, p), C = (top, mid) => (x0, side, p) => columnPart(x0, top, mid, side, p);
const lv = (shape, solution, bad = []) => ({ ...shape, solution, bad });

export const LEVELS = [
  lv(single(W), [0]),                                   // 1  one pin
  lv(twoTanks(M, W), [1], [[0]]),                       // 2  mud: choose the water
  lv(twoTanks(W, M), [0], [[1]]),                       // 3
  lv(threeTanks(M, W, M), [1], [[0], [2]]),             // 4  three tanks
  lv(twoTanks(W, W, true), [0, 2]),                     // 5  a lid: two steps
  lv(twoTanks(M, W, true), [1, 2], [[0, 2]]),           // 6  mud and a lid
  lv(twoTanks(L, W), [1], [[0]]),                       // 7  lava
  lv(column(W, L), [0, 1], [[1]]),                      // 8  water puts out lava
  lv(column(L, W, 18), [1], [[0]]),                     // 9  do not touch the lava
  lv(twoTanks(L, W, true), [1, 2], [[0, 2], [0, 1]]),   // 10 lava and a lid
  lv(twoPots(S(W), S(W)), [0, 1]),                      // 11 two sprouts
  lv(twoPots(S(W), C(W, L)), [0, 1, 2], [[2]]),         // 12
  lv(threeTanks(L, M, W), [2], [[0], [1]]),             // 13
  lv(twoTanks(W, L, true), [0, 2], [[1, 2]]),           // 14
  lv(threeTanks(M, W, L, true), [1, 3], [[0, 3], [2, 3]]), // 15
  lv(twoPots(C(L, W), S(W), 18, 30), [1, 2], [[0, 1, 2]]), // 16
  lv(twoPots(C(W, L), C(W, L)), [0, 1, 2, 3], [[1], [3]]), // 17
  lv(twoTanks(M, W, true, L), [1, 2], [[2], [0, 2]]),   // 18 lava rests on the lid
  lv(twoPots(S(W), C(L, W), 30, 18), [0, 2], [[1, 0, 2]]), // 19
  lv(threeTanks(L, W, L, true), [1, 3], [[0, 3], [2, 3]]),  // 20
  // ---- world 2: the moon garden ----
  lv({ ...twoTanks(M, W, true, -1, 30), sponge: { x: 360, y: 844, w: 224, h: 72, capacity: 100 } }, [0, 1, 2]), // 21 sponge filters the mud; water reaches Kubo
  lv({ ...twoTanks(L, W, true, -1, 30), ice: { x: 360, y: 844, w: 224, h: 48, meltRequired: 32 } }, [0, 1, 2]), // 22 lava melts the ice barrier before water flows
  lv(twoTanks(W, M, true), [0, 2], [[1, 2]]),                        // 23
  lv(twoPots(C(W, L), S(W)), [0, 1, 2], [[1]]),                      // 24
  lv(threeTanks(L, W, M, true), [1, 3], [[0, 3], [2, 3]]),           // 25
  lv(twoTanks(W, M, true, L), [0, 2], [[2], [1, 2]]),                // 26
  lv(twoPots(C(L, W), C(W, L), 18, 30), [1, 2, 3], [[3]]),           // 27
  lv(threeTanks(W, L, W, true, 60), [0, 2, 3], [[1, 3]]),            // 28
  lv(twoTanks(W, W, true, L, 70), [0, 1, 2], [[2]]),                 // 29
  lv(twoPots(C(W, L), C(L, W), 30, 18), [0, 1, 3], [[1]]),           // 30
  lv(threeTanks(M, M, W), [2], [[0], [1]]),                          // 31
  lv(threeTanks(W, M, L, true), [0, 3], [[1, 3], [2, 3]]),           // 32
  lv(twoPots(C(L, W), C(L, W), 18, 18), [1, 3], [[0, 1, 3]]),        // 33
  lv(twoTanks(L, W, true, L), [1, 2], [[2], [0, 2]]),                // 34
  lv(threeTanks(L, W, W, true, 60), [1, 2, 3], [[0, 3]]),            // 35
  lv(threeTanks(W, W, L, false, 60), [0, 1], [[2]]),                 // 36
  lv(twoTanks(W, L, true, L), [0, 2], [[2], [1, 2]]),                // 37
  lv(threeTanks(L, M, W, true), [2, 3], [[0, 3], [1, 3]]),           // 38
  lv(threeTanks(W, L, M, true), [0, 3], [[1, 3], [2, 3]]),           // 39
  lv(twoTanks(W, W, true, L, 70), [1, 0, 2], [[2]]),                 // 40 the last one
 ];

// ---- world 3: Snow Garden (41-60). Every warm source shares a tank with the snow it thaws. ----
const SN = 3;
function snowPile(x0, y0, x1, y1) {
  const pts = [], cx = (x0 + x1) / 2, rows = Math.max(2, Math.floor((y1 - y0) / 18)), maxHalf = (x1 - x0) / 2 - 10;
  for (let r = 0; r < rows; r++) { const half = maxHalf * (1 - r / (rows + 1)) + 15, y = y1 - 9 - r * 18; for (let x = cx - half; x <= cx + half; x += 18) pts.push(x, y); }
  return new Float32Array(pts);
}
function thermalPatch(cx, cy) { const a = []; for (let y = -18; y <= 18; y += 18) for (let x = -18; x <= 18; x += 18) a.push(cx + x, cy + y); return new Float32Array(a); }
const snowSingle = () => {
  const s = single(W); s.pots = [pot(250, 470, 10)];
  s.fluids = [{ type: SN, at: snowPile(240, 440, 480, 520) }, { type: L, at: thermalPatch(360, 400) }];
  return s;
};
function snowTwo(side = 0, lid = true, need = 60, heat = null) {
  const s = twoTanks(W, W, lid, -1, need), src = side === 0 ? [110, 420, 310, 500] : [410, 420, 610, 500], other = side === 0 ? [410, 420, 610, 500] : [110, 420, 310, 500];
  const hot = heat || [src[0] + 50, 460, src[0] + 150, 500];
  s.fluids = [{ type: SN, at: snowPile(...src) }, { type: L, at: fill(...hot) }, { type: W, at: fill(...other) }];
  const snowPin = side === 0 ? 0 : 1, waterPin = side === 0 ? 1 : 0;
  return lv(s, lid ? [snowPin, waterPin, 2] : [snowPin, waterPin]);
}
function snowThree(snowSide = 0, waterSide = 1, lid = true, need = 50) {
  const s = threeTanks(W, W, M, lid, need), c = [[80, 400, 230, 480], [285, 400, 435, 480], [490, 400, 640, 480]], mudSide = 3 - snowSide - waterSide;
  const fluids = [];
  for (let j = 0; j < 3; j++) {
    if (j === snowSide) { const q = c[j]; fluids.push({ type: SN, at: snowPile(...q) }, { type: L, at: fill(q[0] + 30, 440, q[2] - 30, 480) }); }
    else if (j === waterSide) fluids.push({ type: W, at: fill(...c[j]) });
    else fluids.push({ type: M, at: fill(...c[j]) });
  }
  s.fluids = fluids; const solution = [snowSide, waterSide]; if (lid) solution.push(3);
  return lv(s, solution);
}
function snowColumn(need = 45) {
  const s = column(W, W, need);
  s.fluids = [{ type: SN, at: snowPile(240, 320, 480, 420) }, { type: L, at: fill(320, 360, 400, 420) }, { type: W, at: fill(340, 640, 380, 840) }];
  return lv(s, [0, 1]);
}
function snowPots(side = 0, needRight = 60) {
  const s = twoPots(S(W), S(W), side === 0 ? 15 : needRight, side === 0 ? needRight : 15);
  const left = side === 0, snow = left ? [80, 400, 320, 500] : [400, 400, 640, 500], water = left ? [400, 400, 640, 500] : [80, 400, 320, 500], hot = left ? [160, 460, 240, 500] : [480, 460, 560, 500];
  s.fluids = [{ type: SN, at: snowPile(...snow) }, { type: L, at: fill(...hot) }, { type: W, at: fill(...water) }];
  return lv(s, left ? [0, 1] : [1, 0]);
}
export const SNOW_LEVELS = [
  lv(snowSingle(), [0]),                                           // 41 one warm pin, hand hint
  snowTwo(0, false, 50),                                         // 42 snow melts into water
  snowTwo(0, true, 60),                                          // 43 hold water above the gate
  snowTwo(1, true, 70),                                          // 44 mirrored flow
  snowThree(0, 1, true, 55),                                     // 45 gold bloom
  snowColumn(45),                                                // 46 snow and warm drop in a column
  snowPots(0, 60),                                               // 47 two thirsty sprouts
  snowThree(1, 0, false, 50),                                    // 48 flip the safe tank
  snowTwo(1, false, 65),                                         // 49 side swap
  snowThree(1, 0, true, 55),                                     // 50 gold bloom, avoid mud
  snowTwo(0, true, 60, [130, 440, 230, 500]),                   // 51 a smaller hot pocket
  snowColumn(50),                                                // 52 warm a drift, then open the lower pin
  snowThree(2, 1, true, 55),                                     // 53 snow at the far tank
  snowTwo(1, true, 60, [430, 440, 530, 500]),                  // 54 heat tucked high
  snowPots(1, 60),                                               // 55 gold bloom, right sprout needs thawed snow
  snowThree(0, 2, false, 55),                                    // 56 snow beside lava, water at the far side
  snowColumn(50),                                                // 57 little snowy column
  snowTwo(0, false, 60, [190, 440, 270, 500]),                  // 58 steam-bright snow
  snowThree(1, 2, true, 50),                                     // 59 mix snow with water and mud
  snowPots(0, 60),                                               // 60 final gold bloom
];
LEVELS.push(...SNOW_LEVELS);

// True when level i brings something the player has not met before: a new fluid, more pots, more pins or a thirstier pot.
export function isNovel(i, levels = LEVELS) {
  if (i <= 0 || i >= levels.length) return false;
  const seen = new Set(); let pots = 0, pins = 0, need = 0;
  for (let k = 0; k < i; k++) { const l = levels[k]; for (const f of l.fluids) seen.add(f.type); pots = Math.max(pots, l.pots.length); pins = Math.max(pins, l.pins.length); for (const p of l.pots) need = Math.max(need, p.need); }
  const l = levels[i], spongeSeen = levels.slice(0, i).some(q => !!q.sponge), iceSeen = levels.slice(0, i).some(q => !!q.ice);
  return l.fluids.some(f => !seen.has(f.type)) || l.pots.length > pots || l.pins.length > pins || l.pots.some(p => p.need > need) || (!!l.sponge && !spongeSeen) || (!!l.ice && !iceSeen);
}

// The pots a miss is about. Lava or mud: the pots that hold a live drop of it. Dry or stuck: the pots that still miss water.
// Falls back to every pot, so a bubble always shows.
// Derived unlock that keeps pre-Snow saves intact: finishing legacy level 40 is enough, even if the old save's unlocked count is still 40.
export function snowWorldUnlocked(p = {}) { return !!(p.snowUnlocked || (Array.isArray(p.done) && p.done.includes(39)) || (p.unlocked | 0) >= 41); }

export function potsToBlame(w) {
  const type = w.reason === 'lava' ? 1 : w.reason === 'mud' ? 2 : -1, out = [];
  for (let k = 0; k < w.pots.length; k++) {
    const p = w.pots[k];
    if (type < 0) { if (w.got[k] < p.need) out.push(k); continue; }
    for (let i = 0; i < w.n; i++) if (w.alive[i] && w.type[i] === type && w.x[i] > p.x0 - 4 && w.x[i] < p.x1 + 4 && w.y[i] > p.y0 - 20 && w.y[i] < p.y1 + 4) { out.push(k); break; }
  }
  return out.length ? out : w.pots.map((_, k) => k);
}
