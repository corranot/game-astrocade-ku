// PROTOTYPE - NOT FOR PRODUCTION
// Logic tests: skate physics (ollie, kicker launch, rail magnet, bail, banking), quests, economy, vault streak,
// weekly reset, save sanitising and 7-language string parity. Pure modules only (no THREE).
import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_CFG, ITEMS, LANGS, LETTERS, QUESTS, SPAWN, BAGS, mergeCfg, zoneAt } from '../kws-config.js';
import { BODY_R, bankCombo, blocked, comboPreview, createSkater, makeWorld, sampleGround, step } from '../kws-physics.js';
import { execFileSync } from 'node:child_process';
import { copyFileSync, mkdtempSync, readdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import {
  buyOrEquip, claimVault, completeQuest, createState, dateKey, ensureDaily, mergeLateSave, onBag, onBank, onLetter,
  playerMods, rollWeek, sanitize, unlockZone, vaultStatus, weekKey, zoneOffer, armVault, itemCost, frenzyOn, bump
} from '../kws-quests.js';
import { STRINGS, T, detectLang, isRTL, setLang } from '../kws-strings.js';
import { SaveBridge, HAPTIC_PRESETS } from '../kws-save.js';
import { readFileSync } from 'node:fs';

const cfg = mergeCfg(DEFAULT_CFG, {});
const inp = (o = {}) => ({ dx: 0, dz: 1, mag: 0, back: false, jump: false, grind: false, grindHeld: false, boost: false, ...o });
const mods = playerMods(createState(0));
const run = (W, sk, n, f) => { const ev = []; for (let i = 0; i < n; i++) { step(W, sk, f(i, sk), cfg, mods, 1 / 60); ev.push(...sk.events); sk.events.length = 0; } return ev; };

test('content counts match the plan: 16 quests, 18 items, 4 letters, 5 bags, 8 languages', () => {
  assert.equal(QUESTS.length, 16);
  assert.equal(new Set(QUESTS.map((q) => q.id)).size, 16);
  for (const cat of Object.keys(ITEMS)) assert.equal(ITEMS[cat].length, 6);
  assert.equal(LETTERS.map((l) => l.l).join(''), 'MEOW');
  assert.equal(BAGS.length, 5);
  assert.deepEqual(LANGS, ['en', 'ar', 'es', 'fr', 'vi', 'hi', 'bn', 'id']);
});

test('every language has every English key, and every quest, item and bounty has a string', () => {
  const en = Object.keys(STRINGS.en);
  for (const l of LANGS) for (const k of en) assert.ok(typeof STRINGS[l][k] === 'string' && STRINGS[l][k].length, `${l} missing ${k}`);
  for (const q of QUESTS) { assert.ok(STRINGS.en[q.id]); assert.ok(STRINGS.en[q.id + '_h']); }
  for (const cat of Object.keys(ITEMS)) for (const it of ITEMS[cat]) assert.ok(STRINGS.en['i_' + it.id], it.id);
  setLang('ar'); assert.ok(isRTL()); assert.equal(T('coinsPlus', { n: 5 }), STRINGS.ar.coinsPlus.replace('{n}', '5')); setLang('en');
  assert.equal(detectLang(['bn-BD']), 'bn'); assert.equal(detectLang(['fr-FR']), 'fr'); assert.equal(detectLang(['de-DE']), 'en');
});

test('spawn sits on flat open snow with clear ground all around, and rolling forward travels freely', () => {
  const W = makeWorld(), sk = createSkater(SPAWN), o = {};
  // 18 m of flat, unblocked ground in every direction: a first cruise hold (~10 m) never meets a wall or ramp
  for (let a = 0; a < 32; a++) for (let r = 0; r <= 18; r += 1) {
    const x = SPAWN.x + Math.sin(a / 32 * Math.PI * 2) * r, z = SPAWN.z + Math.cos(a / 32 * Math.PI * 2) * r;
    assert.ok(!blocked(W, x, z), `blocked at ${x.toFixed(1)},${z.toFixed(1)}`);
    assert.ok(Math.abs(sampleGround(W, x, z, 1, o).y) < 0.05, `not flat at ${x.toFixed(1)},${z.toFixed(1)}`);
  }
  const x0 = sk.x, z0 = sk.z;
  run(W, sk, 240, () => inp({ mag: 1 }));
  assert.ok(Math.hypot(sk.x - x0, sk.z - z0) > 8 && sk.mode !== 'BAIL', 'skater rolled away freely');
});

test('ollie pops into the air and lands without bailing', () => {
  const W = makeWorld(), sk = createSkater({ x: -10, y: 0, z: -24, yaw: 0 });
  run(W, sk, 30, () => inp({ mag: 1 }));
  const ev = run(W, sk, 120, (i) => inp({ mag: 1, jump: i === 0 }));
  assert.ok(ev.some((e) => e.type === 'ollie'));
  assert.ok(ev.some((e) => e.type === 'land'));
  assert.ok(!ev.some((e) => e.type === 'bail'));
});

test('GRIND near a rail snaps onto it (magnet) and grinds along it', () => {
  const W = makeWorld(), sk = createSkater({ x: 8.9, y: 0, z: -2, yaw: 0 });
  sk.speed = 8;
  const ev = run(W, sk, 60, (i) => inp({ mag: 1, grind: i === 2, grindHeld: true }));
  assert.ok(ev.some((e) => e.type === 'grindStart' && e.a === 'r1'), 'magnet grabbed rail r1');
  assert.ok(sk.mode === 'GRIND' || ev.some((e) => e.type === 'grindEnd'));
});

test('GRIND on flat snow starts a manual that scores and ends', () => {
  const W = makeWorld(), sk = createSkater({ x: -20, y: 0, z: -26, yaw: 1.57 }); sk.speed = 8;
  const ev = run(W, sk, 200, (i) => inp({ dx: 1, dz: 0, mag: 1, grind: i === 1, grindHeld: i < 150 }));
  assert.ok(ev.some((e) => e.type === 'manualStart'));
  assert.ok(ev.some((e) => e.type === 'manualEnd'));
});

test('landing mid-flip bails, drops only the unbanked combo, and recovers with grace', () => {
  const W = makeWorld(), sk = createSkater({ x: -10, y: 0.8, z: -24, yaw: 0 });
  sk.mode = 'AIR'; sk.vy = -2; sk.combo.sum = 500; sk.combo.uniq = 2; sk.combo.ids.push('ollie', 'kickflip');
  sk.trick = { id: 'kickflip', t: 0.05, dur: 0.45, score: 250 };
  const ev = run(W, sk, 62, () => inp());
  const bail = ev.find((e) => e.type === 'bail');
  assert.ok(bail, 'bailed'); assert.equal(bail.a, 1000);
  assert.equal(sk.combo.sum, 0);
  assert.ok(ev.some((e) => e.type === 'recover')); assert.ok(sk.graceT > 0);
});

test('assist saves one mid-flip landing as a clean trick, then bails again', () => {
  const W = makeWorld(), sk = createSkater({ x: -10, y: 0.8, z: -24, yaw: 0 });
  sk.assist = true; sk.mode = 'AIR'; sk.vy = -2;
  sk.trick = { id: 'kickflip', t: 0.05, dur: 0.45, score: 250 };
  const ev = run(W, sk, 62, () => inp());
  assert.ok(!ev.some((e) => e.type === 'bail'), 'assisted landing does not bail');
  assert.ok(ev.some((e) => e.type === 'trick'), 'the saved trick scores');
  assert.equal(sk.assist, false, 'assist is used up');
  sk.y = 0.8; sk.mode = 'AIR'; sk.vy = -2; sk.graceT = 0; sk.trick = { id: 'kickflip', t: 0.05, dur: 0.45, score: 250 };
  assert.ok(run(W, sk, 62, () => inp()).some((e) => e.type === 'bail'), 'the next mid-flip landing bails');
});

test('combo multiplier = unique tricks (capped) and frenzy doubles the bank', () => {
  const sk = createSkater(SPAWN);
  sk.combo.sum = 1000; sk.combo.uniq = 3; sk.combo.ids.push('a', 'b', 'c');
  assert.equal(comboPreview(sk, 12), 3000); assert.equal(comboPreview(sk, 2), 2000); assert.equal(comboPreview(sk, 12, true), 6000);
  bankCombo(sk, 12, true);
  assert.equal(sk.events[0].type, 'bank'); assert.equal(sk.events[0].a, 6000); assert.equal(sk.combo.sum, 0);
});

test('banking pays coins, weekly points, triple combo quest and arms the vault after 3 banks', () => {
  const s = createState(0);
  const r = onBank(s, cfg, 3000, { mult: 3, ids: ['ollie', 'kickflip', 'grind'], tricks: 2, maxManual: 0, rails: ['r1'] }, mods, 1);
  assert.equal(r.coins, 150);
  assert.ok(s.questsDone.includes('q2_combo3') && s.questsDone.includes('q4_plaza_score'));
  onBank(s, cfg, 100, { ids: [], tricks: 0, maxManual: 0, rails: [] }, mods, 2); assert.equal(s.vault.armed, false);
  onBank(s, cfg, 100, { ids: [], tricks: 0, maxManual: 0, rails: [] }, mods, 2); assert.equal(s.vault.armed, true);
  assert.equal(s.weeklyScore, 3200 + 1000 + 1500);
});

test('letters and bags complete their quests once', () => {
  const s = createState(0);
  for (const L of LETTERS) onLetter(s, L.l);
  assert.ok(s.questsDone.includes('q1_meow')); assert.equal(onLetter(s, 'M'), null);
  for (let i = 0; i < BAGS.length; i++) onBag(s, i);
  assert.ok(s.questsDone.includes('q3_bags')); assert.equal(itemCost(s, 'hats', 'crown'), 425);
});

test('zones open by coins or by quests, zone 3 needs zone 2, and gear buys and equips', () => {
  const s = createState(0);
  assert.equal(zoneOffer(s, cfg, 2).can, false);
  s.coins = 400; const z2 = unlockZone(s, cfg, 2); assert.equal(z2.spent, 350); assert.ok(s.questsDone.includes('q7_zone2'));
  const s2 = createState(0); assert.equal(zoneOffer(s2, cfg, 3).needZone2, true);
  s2.questsDone.push('q1_meow', 'q2_combo3'); assert.equal(zoneOffer(s2, cfg, 2).cost, 0);
  s.coins = 100; assert.equal(buyOrEquip(s, 'hats', 'shark'), 'poor');
  s.coins = 1000; assert.equal(buyOrEquip(s, 'hats', 'shark'), 'bought'); assert.equal(s.equipped.hat, 'shark');
  assert.equal(buyOrEquip(s, 'hats', 'cat'), 'equipped');
  assert.ok(playerMods({ ...s, equipped: { hat: 'crown', jacket: 'lilac', deck: 'frost' } }).trick > 1.1);
});

test('weekly score resets on Monday 00:00 UTC', () => {
  const sun = Date.UTC(2026, 11, 6, 23, 59), mon = Date.UTC(2026, 11, 7, 0, 1);
  assert.notEqual(weekKey(sun), weekKey(mon));
  assert.equal(weekKey(Date.UTC(2026, 11, 1)), weekKey(Date.UTC(2026, 11, 6, 12)));
  const s = createState(sun); s.weeklyScore = 500; assert.equal(rollWeek(s, mon), true); assert.equal(s.weeklyScore, 0);
});

test('frost vault: ready next day, streak grows on consecutive days, clock rollback never pays', () => {
  const s = createState(0), day1 = new Date(2026, 11, 2, 20, 0).getTime();
  armVault(s, day1);
  assert.equal(vaultStatus(s, cfg, day1 + 36e5), 'wait');
  assert.equal(vaultStatus(s, cfg, day1 - 864e5), 'wait', 'rollback');
  const day2 = new Date(2026, 11, 3, 9, 0).getTime();
  const r1 = claimVault(s, cfg, day2); assert.equal(r1.coins, 250); assert.equal(r1.streak, 1); assert.ok(frenzyOn(s, day2 + 1000));
  assert.equal(claimVault(s, cfg, day2 + 1000), null);
  const r2 = claimVault(s, cfg, new Date(2026, 11, 4, 9, 30).getTime()); assert.equal(r2.streak, 2); assert.equal(r2.coins, 325);
  const r3 = claimVault(s, cfg, new Date(2026, 11, 9, 9, 30).getTime()); assert.equal(r3.streak, 1, 'missed days reset the streak');
  assert.equal(dateKey(day2), '20261203'); assert.equal(s.daily.ids.length, 3);
});

test('daily bounties pay once', () => {
  const s = createState(0); ensureDaily(s, Date.now()); const id = s.daily.ids[0];
  const stat = { b_kick5: 'kickflip', b_grind60: 'grindM', b_score5k: 'points', b_manual10: 'manualS', b_coins30: 'pickups', b_air10: 'airTricks' }[id];
  const c0 = s.coins; bump(s, stat, 1e6, cfg); bump(s, stat, 1e6, cfg);
  assert.equal(s.coins - c0, cfg.economy.bountyCoins); assert.ok(s.daily.done.includes(id));
});

test('corrupt saves are cleaned and late saves merge without losing progress', () => {
  const s = sanitize({ coins: -5, bestCombo: 'x', zonesUnlocked: [9, 2], questsDone: ['nope', 'q1_meow'], owned: { hats: ['shark', 'zzz'] }, equipped: { hat: 'zzz' }, vault: { armedDate: 'bad', streak: 1e9 } }, 0);
  assert.equal(s.coins, 0); assert.equal(s.bestCombo, 0); assert.deepEqual(s.zonesUnlocked, [1, 2]); assert.deepEqual(s.questsDone, ['q1_meow']);
  assert.deepEqual(s.owned.hats, ['cat', 'shark']); assert.equal(s.equipped.hat, 'cat'); assert.equal(s.vault.armedDate, ''); assert.equal(s.vault.streak, 999);
  assert.deepEqual(sanitize(null, 0).zonesUnlocked, [1]);
  const live = createState(0); live.coins = 40; live.letters = ['M'];
  const m = mergeLateSave(live, { coins: 900, letters: ['E'], questsDone: ['q7_zone2'], zonesUnlocked: [2] }, 0);
  assert.equal(m.coins, 940, 'coins earned before the save read are kept'); assert.deepEqual(m.letters.sort(), ['E', 'M']); assert.deepEqual(m.zonesUnlocked, [1, 2]);
});

test('zone map: east is zone 2, north is zone 3', () => {
  assert.equal(zoneAt(40, 0), 2); assert.equal(zoneAt(0, 40), 3); assert.equal(zoneAt(0, 0), 1);
  assert.ok(completeQuest(createState(0), 'c8_mega10k').coins === 750);
});

// ---- zone 2-3 challenges are reachable with real inputs (fixed seeds of position and speed, no randomness)
const sim = (sp, f, secs) => {
  const W = makeWorld(); W.locked = { 2: false, 3: false };
  const sk = createSkater(sp); sk.speed = sp.v; const ev = [], path = [];
  for (let i = 0; i < 60 * secs; i++) {
    const t = i / 60; step(W, sk, inp({ mag: 1, ...f(t, sk) }), cfg, mods, 1 / 60);
    for (const e of sk.events) ev.push({ ...e, t, x: sk.x, y: sk.y, z: sk.z, s: sk.railS }); sk.events.length = 0; path.push([sk.x, sk.y, sk.z]);
  }
  return { sk, ev, path };
};
const at = (t, a) => Math.abs(t - a) < 0.009;

test('waterfall ramp: a backflip clears the gap and lands past the falls (c2)', () => {
  const r = sim({ x: 28, y: 0, z: -20, yaw: 1.57, v: 16 }, (t) => ({ dx: 1, dz: 0, jump: at(t, 0.75) || at(t, 1.05), back: true }), 2.6);
  assert.ok(r.ev.some((e) => e.type === 'trick' && e.a === 'backflip'), 'backflip landed');
  const land = r.ev.find((e) => e.type === 'land');
  assert.ok(land && land.x >= 50, 'landed past the falls at x ' + (land && land.x.toFixed(1)));
});

test('crane ramp launches onto the crane boom rail and grinds to the tip (c1)', () => {
  const r = sim({ x: 30, y: 0, z: 14, yaw: 1.57, v: 15 }, () => ({ dx: 1, dz: 0, grindHeld: true }), 4);
  const end = r.ev.find((e) => e.type === 'grindEnd' && e.a === 'r5');
  assert.ok(end, 'grinded r5'); assert.ok(end.s >= makeWorld().rails[4].len - 0.8, 'reached the tip');
});

test('sky mega-ramp flies through the aurora ring with two air tricks (c5)', () => {
  const r = sim({ x: 0, y: 0, z: 65, yaw: Math.PI, v: 10 }, (t) => ({ dx: 0, dz: -1, jump: at(t, 1.6) || at(t, 1.9) || at(t, 2.4) }), 4);
  const pass = r.path.some(([x, y, z], i) => i && (r.path[i - 1][2] - 36) * (z - 36) <= 0 && Math.hypot(x, y + 0.8 - 14.5) < 4);
  assert.ok(pass, 'crossed the ring plane inside the ring');
  assert.ok(r.ev.filter((e) => e.type === 'trick').length >= 2, 'two air tricks');
});

test('glacier spiral rail grinds 20 m or more in one go (c3)', () => {
  const r = sim({ x: 30.5, y: 0, z: 21, yaw: 0.8, v: 11 }, (t) => ({ dx: 0.8, dz: 0.6, grind: at(t, 0.05), grindHeld: true }), 6);
  const end = r.ev.find((e) => e.type === 'grindEnd' && e.a === 'r6');
  assert.ok(end && end.b >= 20, 'spiral grind ' + (end && end.b.toFixed(1)) + ' m');
});

test('summit rails: grinding r7 then hopping across to r8 in one combo counts as a transfer (c6)', () => {
  const r = sim({ x: 16.3, y: 0, z: 33, yaw: 0.38, v: 11 }, (t, sk) => ({ dx: sk.mode === 'AIR' ? 1 : 0.38, dz: sk.mode === 'AIR' ? 0.4 : 0.92, grind: at(t, 0.05), grindHeld: t > 0.9, jump: at(t, 0.8) }), 3);
  const rails = r.ev.filter((e) => e.type === 'grindStart').map((e) => e.a);
  assert.ok(rails.includes('r7') && rails.includes('r8'), 'grinded ' + rails.join(','));
});

// ---- regressions from the bug hunt (each failed on the code before its fix)
test('vault pays once per calendar day even after 16 h, and the streak survives', () => {
  const s = createState(0); armVault(s, new Date(2026, 11, 2, 7, 0).getTime());
  const r1 = claimVault(s, cfg, new Date(2026, 11, 3, 0, 5).getTime()); assert.equal(r1.streak, 1);
  assert.equal(vaultStatus(s, cfg, new Date(2026, 11, 3, 16, 10).getTime()), 'wait');
  assert.equal(claimVault(s, cfg, new Date(2026, 11, 3, 16, 10).getTime()), null);
  assert.equal(claimVault(s, cfg, new Date(2026, 11, 4, 9, 0).getTime()).streak, 2);
});

test('moving the clock back does not re-roll daily bounties', () => {
  const s = createState(0), d2 = new Date(2026, 11, 2, 12).getTime(), d1 = new Date(2026, 11, 1, 12).getTime();
  ensureDaily(s, d2); s.daily.done.push(s.daily.ids[0]);
  assert.equal(ensureDaily(s, d1), false); assert.equal(s.daily.date, dateKey(d2)); assert.equal(s.daily.done.length, 1);
});

test('the final flush on destroy still writes the save', async () => {
  const writes = []; globalThis.lib = { saveUserGameState: async (x) => { writes.push(x); } };
  const b = new SaveBridge(); b.readDone = true;
  b.flush({ coins: 99 }); b.dispose(); await b.writeChain;
  delete globalThis.lib;
  assert.equal(writes.length, 1); assert.equal(writes[0].coins, 99);
});

test('every game module parses as an ES module (a syntax slip never ships a game that does not boot)', () => {
  const dir = new URL('..', import.meta.url).pathname, tmp = mkdtempSync(join(tmpdir(), 'kws-'));
  for (const f of readdirSync(dir).filter((n) => n.endsWith('.js'))) {
    const m = join(tmp, f.replace(/\.js$/, '.mjs')); copyFileSync(join(dir, f), m);
    execFileSync(process.execPath, ['--check', m], { stdio: 'pipe' });
  }
});

test('pressing into a bench end glides around it toward the stick instead of sticking', () => {
  const W = makeWorld(), ax = Math.cos(0.5), az = -Math.sin(0.5);
  for (const t of [-1.15, -0.6, -0.05, 0.5, 0.95]) W.solids.c.push({ x: 26 + ax * t, z: -12 + az * t, r: 0.45, y0: 0, y1: 1.2, zone: 0 });
  const sk = createSkater({ x: 26, y: 0, z: -10.6, yaw: Math.PI });
  run(W, sk, 480, () => { const dx = 6 - sk.x, dz = -35 - sk.z, L = Math.hypot(dx, dz); return inp({ dx: dx / L, dz: dz / L, mag: 1 }); });
  assert.ok(Math.hypot(sk.x - 6, sk.z + 35) < 8, `stuck at ${sk.x.toFixed(1)}, ${sk.z.toFixed(1)}`);
});

test('the body never passes through a prop: driving into a lamp post slides around it, never inside it', () => {
  const W = makeWorld(); W.solids.c.push({ x: -10, z: -18, r: 0.2, y0: 0, y1: 4.2, zone: 0 });
  for (const off of [0, 0.15, -0.3]) { // dead-on and glancing
    const sk = createSkater({ x: -10 + off, y: 0, z: -24, yaw: 0 }); let minD = 99;
    run(W, sk, 240, () => { minD = Math.min(minD, Math.hypot(sk.x - (-10), sk.z - (-18))); return inp({ dx: 0, dz: 1, mag: 1 }); });
    assert.ok(minD >= 0.2 + BODY_R - 1e-6, `centre came within ${minD.toFixed(3)} m of the post (off ${off})`);
  }
});

test('the body never sinks into a block side: skating at the chalet wall stays BODY_R short of it (or slides past its end)', () => {
  const W = makeWorld(), sk = createSkater({ x: -18, y: 0, z: -6, yaw: -Math.PI / 2 }); let minX = 99;
  run(W, sk, 240, () => { if (sk.z > -10 && sk.z < -2) minX = Math.min(minX, sk.x - -22); return inp({ dx: -1, dz: 0, mag: 1 }); });
  assert.ok(minX >= BODY_R - 1e-6, `centre came within ${minX.toFixed(3)} m of the chalet wall`);
});

test('haptics: every preset named in the game is one Astrocade plays (tick|tap|thud|success|warning|error)', () => {
  const ok = ['tick', 'tap', 'thud', 'success', 'warning', 'error'];
  assert.deepEqual([...HAPTIC_PRESETS].sort(), [...ok].sort());
  const dir = new URL('..', import.meta.url);
  const files = readdirSync(dir).filter((f) => /\.(js|mjs|html)$/.test(f));
  const used = [];
  for (const f of files) {
    const src = readFileSync(new URL(f, dir), 'utf8');
    for (const m of src.matchAll(/(?:haptic|haptics\.play)\(\s*([^)]*?)\s*\)/g)) {
      for (const q of m[1].matchAll(/'([a-z]+)'/g)) used.push(f + ':' + q[1]);
    }
  }
  assert.ok(used.length >= 8, 'haptic calls found: ' + used.length);
  const badOnes = used.filter((u) => !ok.includes(u.split(':')[1]));
  assert.deepEqual(badOnes, [], 'invalid haptic presets');
});

test('haptics: the bridge drops unknown presets and spaces effects >= 50 ms apart', () => {
  const calls = []; globalThis.lib = { haptics: { play: (k) => calls.push(k) } };
  try {
    const b = new SaveBridge();
    assert.equal(b.haptic('light'), false);
    assert.equal(b.haptic('tap'), true);
    assert.equal(b.haptic('tick'), false, 'second effect inside 50 ms is skipped');
    assert.deepEqual(calls, ['tap']);
  } finally { delete globalThis.lib; }
});

test('reset progress wipes and writes a fresh save even when the first read failed, and nothing old follows', async () => {
  const log = [];
  globalThis.lib = {
    getUserGameState: async () => { throw new Error('offline'); },
    deleteUserGameState: async () => { log.push('delete'); },
    saveUserGameState: async (s) => { log.push('save:' + s.coins); }
  };
  try {
    const b = new SaveBridge();
    await b.loadInto(() => ({ coins: 900 }), () => {});
    assert.equal(b.readDone, false, 'read failed');
    await b.reset({ coins: 0 });
    b.flush({ coins: 900 }); b.scheduleSave({ coins: 900 }); await b.writeChain;
    await new Promise((r) => setTimeout(r, 400)); await b.writeChain;
    assert.deepEqual(log, ['delete', 'save:0']);
  } finally { delete globalThis.lib; }
});
