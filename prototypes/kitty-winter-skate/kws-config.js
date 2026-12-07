// PROTOTYPE - NOT FOR PRODUCTION
// Skateboard Snow Park: Tricks & Grinds: every tuning value, the park layout (surfaces, rails, pickups, pads), tricks, quests and gear.
// Pure data, no THREE: the physics, quests and tests import it in Node too.

export const LANGS = ['en', 'ar', 'es', 'fr', 'vi', 'hi', 'bn', 'id'];

export const DEFAULT_CFG = {
  skate: {
    baseCruiseSpeed: 10.5,
    pushAccel: 9,
    maxSpeed: 16.5,
    boostSpeed: 22.5,
    boostDuration: 2.2,
    boostRecharge: 5,
    boostPerTrick: 0.35,
    turnRate: 6.5, // fast enough that the board points where the thumb points within a few frames
    airTurnRate: 1.6,
    gravity: -26,
    apexGravity: -20,
    ollieImpulse: 10.8,
    slopeLaunchBoost: 6.5,
    coyoteMs: 120,
    jumpBufferMs: 120,
    railMagnetXZ: 1.6,
    railMagnetY: 1.4,
    railGrindSpeed: 11.5,
    manualMaxTime: 4.5,
    manualMinTime: 1.2,
    bailMin: 0.28,
    bailMax: 0.72,
    bailDuration: 0.45,
    bailGrace: 0.8,
    comboBankDelay: 0.9,
    friction: 20, // thumb lifted on snow: tail-drag to a stop in ~0.5 s from cruise, so the kitty can stop where the player wants (ice keeps its glide)
    iceFriction: 0.26,
    stepUp: 0.55
  },
  scoring: {
    comboMultCap: 12,
    coinsPerPoints: 20,
    minCoinsPerBank: 5,
    questWeekly: 1500,
    zoneWeekly: 3000,
    coinPickup: 5,
    coinRespawnSec: 20
  },
  economy: {
    zone2Cost: 350,
    zone2Quests: 2,
    zone3Cost: 900,
    zone3Quests: 6,
    vaultBase: 250,
    vaultStep: 75,
    vaultHours: 16,
    frenzyMinutes: 5,
    bountyCoins: 60,
    crownDiscount: 0.5
  },
  // third-person camera: pitch (rad) default/min/max, minDist (m) the shortest arm, maxAutoYaw (rad/s) how fast it swings
  // behind the hero, recenterDelay / manualHold (s) how long it keeps its heading after the stick lifts / after a swipe,
  // swipeYaw / swipePitch (rad per CSS px) of a camera swipe, groundClear (m) lens height over the ground under it
  camera: { distance: 8.5, height: 4.8, fov: 58, boostFov: 63, fovMax: 6, recenterDelay: 1.4, pitch: 0.4, pitchMin: 0.18, pitchMax: 0.72, minDist: 2.6, maxAutoYaw: 3.6, manualHold: 1.4, swipeYaw: 0.0085, swipePitch: 0.005, groundClear: 0.85 },
  quality: { exposure: 0.9, shadowRefreshFrames: 2, lowFps: 45, highFps: 57, minDpr: 0.75, warmupSec: 3, bigDropFrac: 0.66, maxSubsteps: 3, adaptWindow: 0.75, potatoBootMs: 500, emergencyFps: 28 }, // potatoBootMs: world build time (ms) above which the game starts at the floor tier
  guide: { l1: 7, l2: 14, l3: 24 }, // seconds without a touch before each stuck-player hint level (updateIdleHint)
  // scene grade: lighter fog, blue sky-fill shadows on snow, warm sun, glow halos on pickups
  look: { fogColor: '#f8d9e6', fogNear: 115, fogFar: 235, hemiSky: '#ffe8f2', hemiGround: '#7c6cc0', hemiIntensity: 1.0, sunColor: '#ffd4b0', sunIntensity: 2.6, haloOpacity: 0.55 }
};

/** Copies the defaults and lays the host's values over them (never writes to the host's frozen object). */
export function mergeCfg(defaults, override) {
  if (!override || typeof override !== 'object') return JSON.parse(JSON.stringify(defaults));
  const out = {};
  for (const k of Object.keys(defaults)) {
    const d = defaults[k], o = override[k];
    if (o === undefined || o === null) out[k] = typeof d === 'object' ? JSON.parse(JSON.stringify(d)) : d;
    else if (typeof d === 'object') out[k] = mergeCfg(d, o);
    else out[k] = typeof o === typeof d && (typeof o !== 'number' || Number.isFinite(o)) ? o : d;
  }
  return out;
}

// ---- park layout (metres; +x east, +y up, +z south; yaw 0 faces +z)
export const BOUNDS = 66;
export const ZONE_EDGE = 28; // zone 2 is x > 28, zone 3 is z > 28 (x <= 28)
// open snow at the south-west edge of the park, facing the chalet and plaza: 18 m of flat, clear ground in every
// direction (a cruise hold covers ~10 m), so the first drags never meet a wall or a ramp
export const SPAWN = { x: -24, y: 0, z: -48, yaw: 0.5 };
export const zoneAt = (x, z) => (x > ZONE_EDGE ? 2 : z > ZONE_EDGE ? 3 : 1);

/**
 * Solid skate surfaces. ramp: centre line (x0,z0)->(x1,z1), width w, height h0->h1, profile lin|cos|kick|qp
 * (qp = quarter pipe, vert lip). box/cyl: flat tops. dish (sunk bowl) and trough (sunk channel) lower the base ground.
 */
export const SURFACES = [
  { id: 'roof', zone: 1, type: 'box', x0: -7, x1: 7, z0: -34, z1: -26, h: 4.2, col: 'roof' },
  { id: 'roofRamp', zone: 1, type: 'ramp', x0: 0, z0: -26, x1: 0, z1: -16, w: 14, h0: 4.2, h1: 0, prof: 'cos', col: 'teal' },
  { id: 'kicker', zone: 1, type: 'ramp', x0: 0, z0: -8, x1: 0, z1: -4, w: 5, h0: 0, h1: 1.8, prof: 'kick', col: 'coral' },
  { id: 'globe', zone: 1, type: 'cyl', x: 0, z: 14, r: 4, h: 6, col: 'gold' },
  { id: 'qpN', zone: 1, type: 'ramp', x0: 0, z0: 7.5, x1: 0, z1: 10, w: 5, h0: 0, h1: 2.2, prof: 'qp', col: 'teal' },
  { id: 'qpS', zone: 1, type: 'ramp', x0: 0, z0: 20.5, x1: 0, z1: 18, w: 5, h0: 0, h1: 2.2, prof: 'qp', col: 'teal' },
  { id: 'qpE', zone: 1, type: 'ramp', x0: 6.5, z0: 14, x1: 4, z1: 14, w: 5, h0: 0, h1: 2.2, prof: 'qp', col: 'coral' },
  { id: 'qpW', zone: 1, type: 'ramp', x0: -6.5, z0: 14, x1: -4, z1: 14, w: 5, h0: 0, h1: 2.2, prof: 'qp', col: 'coral' },
  { id: 'spineW', zone: 1, type: 'ramp', x0: 9, z0: -14, x1: 14, z1: -14, w: 10, h0: 0, h1: 1.6, prof: 'lin', col: 'ice' },
  { id: 'spineE', zone: 1, type: 'ramp', x0: 19, z0: -14, x1: 14, z1: -14, w: 10, h0: 0, h1: 1.6, prof: 'lin', col: 'ice', noCope: true },
  { id: 'hpW', zone: 1, type: 'ramp', x0: -16, z0: 14, x1: -20, z1: 14, w: 16, h0: 0, h1: 3, prof: 'qp', col: 'hp' },
  { id: 'hpE', zone: 1, type: 'ramp', x0: -12, z0: 14, x1: -8, z1: 14, w: 16, h0: 0, h1: 3, prof: 'qp', col: 'hp' },
  { id: 'chalet', zone: 1, type: 'box', x0: -30, x1: -22, z0: -10, z1: -2, h: 5, col: 'chalet' },
  { id: 'kiosk', zone: 1, type: 'cyl', x: -30, z: 14, r: 1.2, h: 2.2, col: 'vault' },
  { id: 'gearStand', zone: 1, type: 'box', x0: -32, x1: -29, z0: -16, z1: -13, h: 2, col: 'coral' },
  { id: 'bowl2', zone: 2, type: 'dish', x: 42, z: -1, r: 11, r0: 4.5, depth: 4.5 },
  { id: 'channel', zone: 2, type: 'trough', x0: 44, x1: 51, z0: -24, z1: -16, depth: 1.2 },
  { id: 'fallRamp', zone: 2, type: 'ramp', x0: 34, z0: -20, x1: 42, z1: -20, w: 6, h0: 0, h1: 3.5, prof: 'kick', col: 'coral' },
  { id: 'fallLand', zone: 2, type: 'box', x0: 51, x1: 58, z0: -23, z1: -17, h: 0.3, col: 'teal' },
  { id: 'craneRamp', zone: 2, type: 'ramp', x0: 34, z0: 14, x1: 42, z1: 14, w: 4, h0: 0, h1: 4.5, prof: 'lin', col: 'gold' },
  { id: 'craneTower', zone: 2, type: 'cyl', x: 61, z: 9, r: 1.3, h: 14, col: 'navy' },
  { id: 'megaRamp', zone: 3, type: 'ramp', x0: 0, z0: 58, x1: 0, z1: 42, w: 7, h0: 0, h1: 9.5, prof: 'lin', col: 'coral' },
  { id: 'lodge', zone: 3, type: 'box', x0: -12, x1: -6, z0: 60, z1: 64, h: 3.5, col: 'chalet' }
];

/** Grindable rails: polyline points [x, y, z] (y = rail top). */
export const RAILS = [
  { id: 'r1', zone: 1, pts: [[8, 0.7, -4], [8, 0.7, 14]], col: 'candy' },
  { id: 'r2', zone: 1, pts: [[-18, 1.4, -12], [-18, 0.6, 6]], col: 'candy' },
  { id: 'r3', zone: 1, pts: [[22, 0.8, -30], [22, 0.8, -6]], col: 'gold' },
  { id: 'r4', zone: 1, pts: [[-36, 0.9, 10], [-36, 0.9, 26]], col: 'gold' },
  { id: 'r5', zone: 2, pts: [[42.5, 5.2, 14], [58, 10.5, 14]], col: 'gold', crane: true },
  { id: 'r6', zone: 2, pts: [[30, 1, 22], [40, 2.2, 28], [52, 1.2, 24], [58, 0.8, 14]], col: 'ice', spiral: true },
  { id: 'r7', zone: 3, pts: [[16, 1.2, 34], [24, 3.2, 54]], col: 'rainbow' },
  { id: 'r8', zone: 3, pts: [[20, 1.2, 34], [28, 3.2, 54]], col: 'rainbow' }
];

export const ICE_ZONES = [{ x0: 7, x1: 21, z0: -20, z1: -8 }];
export const TURBO_PADS = [{ x: 0, z: 63, r: 2.2, zone: 3 }, { x: 0, z: 52.5, r: 2.2, zone: 3 }];
export const UNLOCK_PADS = [{ zone: 2, x: 24, z: 4, r: 2.6 }, { zone: 3, x: 0, z: 26, r: 2.6 }];
export const LETTERS = [{ l: 'M', x: 0, y: 3.4, z: -3 }, { l: 'E', x: 14, y: 3.6, z: -14 }, { l: 'O', x: -18, y: 2.8, z: -3 }, { l: 'W', x: -9, y: 4.8, z: 14 }];
export const BAGS = [{ x: -33, y: 1, z: -12 }, { x: 20, y: 1, z: 18 }, { x: 46, y: 5.2, z: -20 }, { x: 58, y: 11.4, z: 14 }, { x: 22, y: 1.2, z: 57 }];
export const GATES = [{ x: -10, z: -14, yaw: 1.2 }, { x: 14, z: -26, yaw: 1.6 }, { x: 22, z: 10, yaw: 0.3 }, { x: 10, z: 24, yaw: -1.4 }, { x: -24, z: 24, yaw: -1.6 }, { x: -30, z: 4, yaw: 3.0 }];
export const COCOA = { pick: { x: -20, z: -16 }, drop: { x: 0, z: 14, r: 8 }, limit: 25 };
export const VAULT_POS = { x: -30, z: 14 };
export const RING = { x: 0, y: 14.5, z: 36, r: 4 };
export const SOCCER = { ball: { x: -18, z: 44, r: 1.3 }, pitch: { x0: -30, x1: -8, z0: 34, z1: 58 }, goal: { x0: -29, x1: -23, z0: 55, z1: 58 } };
export const WATERFALL = { rampId: 'fallRamp', landX: 51 };

/** 48 snow coins: 3 above each rail, plus arcs over ramp lips and bowls. */
export function coinSpots() {
  const out = [];
  for (const r of RAILS) {
    const a = r.pts[0], b = r.pts[r.pts.length - 1];
    for (let i = 1; i <= 3; i++) {
      const t = i / 4, m = r.pts.length > 2 ? r.pts[Math.min(r.pts.length - 1, i)] : null;
      const p = m || [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
      out.push({ x: p[0], y: p[1] + 1.1, z: p[2], zone: r.zone });
    }
  }
  const arc = (x, z, dx, dz, y0, n, zone) => { for (let i = 0; i < n; i++) out.push({ x: x + dx * i, y: y0 + Math.sin((i + 0.5) / n * Math.PI) * 1.6, z: z + dz * i, zone }); };
  arc(0, -24, 0, 2.6, 2.2, 3, 1); arc(0, -2, 0, 2.2, 2.4, 3, 1); arc(10, -14, 2, 0, 2.2, 3, 1); arc(-14, 7, 0, 3.5, 1.2, 4, 1);
  arc(-36, -24, 3, 0, 0.9, 3, 1); arc(-12, -26, 3, 0, 0.9, 2, 1);
  arc(42, -9, 0, 4, -3.9, 4, 2); arc(42, -20, 3, 0, 4, 3, 2); // bowl floor coins sit at riding height (the floor is -4.5)
  arc(0, 48, 0, -3, 6, 4, 3); arc(-22, 40, 3, 0, 1, 2, 3);
  return out.slice(0, 48);
}

// ---- tricks: base score, air duration (s)
export const TRICKS = {
  ollie: { score: 100 },
  kickflip: { score: 250, dur: 0.45 },
  shuvit: { score: 300, dur: 0.45 },
  heelflip: { score: 280, dur: 0.45 },
  catgrab: { score: 350 },
  backflip: { score: 550, dur: 0.7 },
  dbackflip: { score: 1200, dur: 0.7 },
  impossible: { score: 420, dur: 0.5 },
  grind: { score: 120 }, // per second
  manual: { score: 90 }, // per second
  aurora: { score: 800, dur: 0.6 }
};
export const AIR_CYCLE = ['kickflip', 'shuvit', 'heelflip', 'impossible'];

// ---- quests: kind = main | challenge; reward coins + weekly points; at = where the guide points
export const QUESTS = [
  { id: 'q1_meow', coins: 200, weekly: 1500, zone: 1 },
  { id: 'q2_combo3', coins: 150, weekly: 1000, zone: 1 },
  { id: 'q3_bags', coins: 450, weekly: 1500, zone: 1 },
  { id: 'q4_plaza_score', coins: 220, weekly: 1500, zone: 1 },
  { id: 'q5_timetrial', coins: 260, weekly: 1800, zone: 1 },
  { id: 'q6_delivery', coins: 240, weekly: 1500, zone: 1 },
  { id: 'q7_zone2', coins: 300, weekly: 3000, zone: 1 },
  { id: 'q8_zone3', coins: 500, weekly: 3000, zone: 1 },
  { id: 'c1_crane', coins: 350, weekly: 2500, zone: 2 },
  { id: 'c2_waterfall', coins: 400, weekly: 2500, zone: 2 },
  { id: 'c3_spiral', coins: 300, weekly: 2000, zone: 2 },
  { id: 'c4_soccer', coins: 380, weekly: 2500, zone: 3 },
  { id: 'c5_aurora', coins: 550, weekly: 3500, zone: 3 },
  { id: 'c6_transfer', coins: 420, weekly: 3000, zone: 3 },
  { id: 'c7_manual', coins: 280, weekly: 2000, zone: 1 },
  { id: 'c8_mega10k', coins: 750, weekly: 5000, zone: 1 }
];

// ---- gear: 6 hats, 6 jackets, 6 decks; perk {k: stat, v: fraction}
export const ITEMS = {
  hats: [
    { id: 'cat', cost: 0, col: '#ff7a6b', col2: '#7ce8d0', perk: null },
    { id: 'bear', cost: 120, col: '#c98a4b', col2: '#7a4a24', perk: { k: 'trick', v: 0.05 } },
    { id: 'shark', cost: 220, col: '#2f5d8c', col2: '#e8f4ff', perk: { k: 'air', v: 0.08 } },
    { id: 'beanie', cost: 340, col: '#ff5f8f', col2: '#ffe066', perk: { k: 'grind', v: 0.10 } },
    { id: 'mohawk', cost: 520, col: '#7a2f8f', col2: '#ff3fbf', perk: { k: 'trick', v: 0.12 } },
    { id: 'crown', cost: 850, col: '#ffc928', col2: '#9fe8ff', perk: { k: 'all', v: 0.15 } }
  ],
  jackets: [
    { id: 'lilac', cost: 0, col: '#b49cf0', col2: '#fff6ff', perk: null },
    { id: 'berry', cost: 140, col: '#ff5a5f', col2: '#ffe0e0', perk: { k: 'speed', v: 0.05 } },
    { id: 'mint', cost: 260, col: '#2fc4a0', col2: '#ffd54f', perk: { k: 'boost', v: 0.08 } },
    { id: 'denim', cost: 400, col: '#3f5fb5', col2: '#fff1d6', perk: { k: 'balance', v: 0.10 } },
    { id: 'aurora', cost: 600, col: '#8a5cf0', col2: '#5ff0ff', perk: { k: 'boost', v: 0.12 } },
    { id: 'champ', cost: 950, col: '#1d2f6f', col2: '#ffc928', perk: { k: 'coins', v: 0.15 } }
  ],
  decks: [
    { id: 'frost', cost: 0, col: '#2ec7e6', col2: '#ff7a6b', perk: null },
    { id: 'candy', cost: 150, col: '#ffffff', col2: '#e8323c', perk: { k: 'grind', v: 0.06 } },
    { id: 'paw', cost: 280, col: '#ffd23f', col2: '#1d2f6f', perk: { k: 'ollie', v: 0.10 } },
    { id: 'neon', cost: 450, col: '#20e3ff', col2: '#ff4fd8', perk: { k: 'trick', v: 0.12 } },
    { id: 'glacier', cost: 680, col: '#a8ecff', col2: '#3c8fd6', perk: { k: 'speed', v: 0.14 } },
    { id: 'star', cost: 1100, col: '#ffc928', col2: '#ff6bd5', perk: { k: 'all', v: 0.18 } }
  ]
};
export const SLOT_OF = { hats: 'hat', jackets: 'jacket', decks: 'deck' };

export const BOUNTIES = [
  { id: 'b_kick5', stat: 'kickflip', goal: 5 },
  { id: 'b_grind60', stat: 'grindM', goal: 60 },
  { id: 'b_score5k', stat: 'points', goal: 5000 },
  { id: 'b_manual10', stat: 'manualS', goal: 10 },
  { id: 'b_coins30', stat: 'pickups', goal: 30 },
  { id: 'b_air10', stat: 'airTricks', goal: 10 }
];
