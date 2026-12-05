// PROTOTYPE - NOT FOR PRODUCTION
// Node guards for the 5 Dec 2026 pre-release audit (stack chips, BGM, low-GPU tiers, SDK calls, haptics, share).
// Run: node --test prototypes/dish-stack-frenzy/tests/audit-guards.test.mjs
// The browser half (chips visible, BGM one track, panel guard, one WebGL context) is tests/audit-steps.js.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DEFAULT_CFG, lowGpu, pickTier } from '../dsf-config.js';
import { SaveBridge, HAPTIC_PRESETS } from '../dsf-save.js';

const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const src = (f) => fs.readFileSync(path.join(dir, f), 'utf8');
const code = (f) => src(f).split('\n').map((l) => l.replace(/\/\/.*$/, '')).join('\n'); // comments out

test('lowGpu: budget Android and software GPUs are low; the weakest are ultra', () => {
  for (const n of ['Mali-G57 MC2', 'Mali-G68', 'Mali-G71', 'Mali-G72 MP3', 'Mali-G52', 'Mali-T830', 'Adreno (TM) 512', 'Adreno (TM) 610', 'Adreno (TM) 619', 'Adreno (TM) 620', 'PowerVR Rogue GE8320', 'IMG BXM-8-256', 'Google SwiftShader', 'llvmpipe (LLVM 15)', 'Mesa Intel(R) UHD']) assert.equal(lowGpu(n).low, true, n);
  for (const n of ['Adreno (TM) 650', 'Adreno (TM) 730', 'Mali-G78 MP14', 'Apple GPU', 'NVIDIA GeForce RTX 3060']) assert.equal(lowGpu(n).low, false, n);
  for (const n of ['PowerVR Rogue GE8320', 'Mali-G31', 'Adreno (TM) 506', 'Google SwiftShader']) assert.equal(lowGpu(n).ultra, true, n);
  assert.equal(lowGpu('Mali-G57').ultra, false);
});

test('pickTier: the pixel ratio is capped per tier at boot (low 1-1.25, med 1.5, high 2)', () => {
  const q = DEFAULT_CFG.quality;
  assert.deepEqual(pickTier({ gpu: 'Mali-G57', coarse: true, cores: 8, mem: 6 }, q), { quality: 'low', dprCap: 1.25, ultra: false });
  assert.deepEqual(pickTier({ gpu: 'PowerVR Rogue GE8320', coarse: true, cores: 8, mem: 6 }, q), { quality: 'low', dprCap: 1, ultra: true });
  assert.equal(pickTier({ gpu: 'Adreno (TM) 730', coarse: true, cores: 4, mem: 8 }, q).quality, 'low'); // 4 cores
  assert.equal(pickTier({ gpu: 'Adreno (TM) 730', coarse: true, cores: 8, mem: 3 }, q).quality, 'low'); // 3 GB
  assert.deepEqual(pickTier({ gpu: 'Adreno (TM) 730', coarse: true, cores: 8, mem: 8 }, q), { quality: 'med', dprCap: 1.5, ultra: false });
  assert.deepEqual(pickTier({ gpu: 'NVIDIA', coarse: false, cores: 8, mem: 8 }, q), { quality: 'high', dprCap: 2, ultra: false });
  for (const t of ['low', 'med']) assert.ok(pickTier({ gpu: 'Mali-G57', coarse: true, forced: t }, q).dprCap <= 1.5, t);
  // the potato gate's buffer budget: 360x780 at the low cap stays under 631,800 px
  assert.ok(360 * 780 * q.dprLow ** 2 <= 631800);
});

test('lowGpu reads the renderer\'s own context: game.js makes no second WebGL context', () => {
  const g = code('game.js');
  assert.ok(!/getContext\(\s*['"](webgl2?|experimental-webgl)['"]/.test(g), 'no getContext(\'webgl\') in game.js');
  assert.ok(/gpuName\(r\.getContext\(\)\)/.test(g), 'GPU name read from the renderer context');
  assert.ok(/this\.emergency = true; this\.dprCap = Math\.min\(this\.dprCap, Q\.emergencyDpr\)/.test(g), 'one-way emergency step-down present');
});

test('transparent DoubleSide glass draws in a single pass', () => {
  const w = code('dsf-world.js');
  for (const m of w.match(/new THREE\.MeshPhysicalMaterial\(\{[^}]*transparent: true[^}]*\}/g)) {
    if (/DoubleSide/.test(m)) assert.ok(/forceSinglePass: true/.test(m), m.slice(0, 80));
  }
});

test('stack chips are toggled by live code, not a comment', () => {
  const g = code('game.js');
  assert.ok(/const chips = bar && has && !this\.ftue;/.test(g), 'chips follow the stack, the bar and the tutorial');
  assert.ok(/this\.setHidden\(e\.chipN, !chips\)/.test(g), 'chip-n toggled');
  assert.ok(/this\.setHidden\(e\.chipW, !chips\)/.test(g), 'chip-w toggled');
});

test('SDK: French chef, showGameParameters in play and edit, auto-only panel guard, rumble stops', () => {
  const g = code('game.js');
  assert.ok(/fr: 'French'/.test(g), 'askChef knows French');
  assert.ok(/if \(typeof lib !== 'undefined' && lib\.showGameParameters\)/.test(g) && !/isEdit && typeof lib !== 'undefined' && lib\.showGameParameters/.test(g), 'showGameParameters not gated on edit');
  const om = g.slice(g.indexOf('  openModal(kind, auto = false) {'), g.indexOf('  closeModal()'));
  assert.ok(/if \(auto\) armPanelGuard\(\)/.test(om), 'openModal arms the guard only when auto');
  assert.ok(/openModal\('share', true\)/.test(g) && /openModal\(k, true\)/.test(g), 'pumpShare and pumpSheets open with auto');
  assert.equal((g.match(/openModal\([^)]*true\)/g) || []).length, 2, 'only the two self-opening sheets pass auto');
  const body = (name) => g.slice(g.indexOf('  ' + name + '() {'), g.indexOf('\n  }\n', g.indexOf('  ' + name + '() {')));
  for (const f of ['destroy', 'resetProgress']) assert.ok(/this\.rumble\(false\)/.test(body(f)), f + ' stops the rumble');
  assert.ok(/const away = \(\) => \{[^}]*this\.rumble\(false\)/.test(g), 'hidden/blur/pagehide stop the rumble');
  assert.ok(/'blur', away\)/.test(g) && /'pagehide', away\)/.test(g), 'blur and pagehide silence the game');
  assert.ok(/'dsf-fever', 'dsf-rinse', 'panel-open'/.test(g), 'destroy clears panel-open');
  assert.ok(!/window\.lib\s*[;,)]|=\s*window\.lib\b|=\s*globalThis\.lib\b/.test(src('game.js').replace(/\/\/ dev:start[\s\S]*?\/\/ dev:end/g, '')), 'window.lib never aliased');
});

test('haptics: only valid Astrocade presets reach lib.haptics.play, 50 ms apart', () => {
  const played = []; let t = 0;
  globalThis.lib = { haptics: { play: (p) => played.push(p) } };
  const now = performance.now; performance.now = () => t;
  try {
    const b = new SaveBridge();
    for (const k of ['tap', 'bogus', 'thud', 'success', 'warning', 'error', 'tick']) { t += 60; b.haptic(k); }
    t += 10; b.haptic('impact'); // not a preset: dropped
    t += 10; b.haptic('tap'); // inside 50 ms: dropped
    assert.deepEqual(played, ['tap', 'thud', 'success', 'warning', 'error', 'tick']);
    assert.deepEqual([...HAPTIC_PRESETS].sort(), ['error', 'success', 'tap', 'thud', 'tick', 'warning'].sort());
  } finally { delete globalThis.lib; performance.now = now; }
  // every haptic('...') call in the game names a valid preset
  for (const f of ['game.js', 'dsf-save.js', 'dsf-audio.js', 'dsf-vfx.js']) {
    for (const m of code(f).matchAll(/haptic\('([a-z]+)'\)/g)) assert.ok(HAPTIC_PRESETS.has(m[1]), f + ': ' + m[1]);
    for (const m of code(f).matchAll(/haptics\.play\('([a-z]+)'\)/g)) assert.ok(HAPTIC_PRESETS.has(m[1]), f + ': ' + m[1]);
  }
  const g = code('game.js');
  assert.ok(/this\.audio\.spill\(\); this\.haptic\('thud'\)/.test(g), 'a spill thuds');
  assert.ok((g.match(/this\.haptic\('success'\)/g) || []).length >= 4, 'unlock, upgrade and vault claim celebrate');
  assert.ok((g.match(/this\.haptic\('warning'\)/g) || []).length >= 2, 'a mismatch warns');
});

test('share: a refused card image retries without the image', async () => {
  const calls = [];
  globalThis.lib = { share: (o) => { calls.push(Object.keys(o).sort().join(',')); return o.image ? Promise.reject(new Error('no image')) : Promise.resolve(); } };
  try {
    assert.equal(new SaveBridge().shareMoment({ image: 'data:x', title: 't', text: 'x' }), true);
    await new Promise((r) => setTimeout(r, 10));
    assert.deepEqual(calls, ['image,text,title', 'text,title']);
  } finally { delete globalThis.lib; }
});

test('BGM: asset bgm_cozy_kitchen in the asset map; no procedural music scheduler left', () => {
  const am = JSON.parse(src('asset_map.json')).bgm_cozy_kitchen;
  assert.ok(am && am.type === 'audio' && am.loop === true && /^https:\/\/d2oir5eh8rty2e\.cloudfront\.net\//.test(am.url) && am.opus_url && am.duration_secs > 20);
  const a = code('dsf-audio.js');
  assert.ok(/lib\.getAsset\(BGM_ID\)/.test(a) && /BGM_ID = 'bgm_cozy_kitchen'/.test(a));
  assert.ok(!/CHORDS|MELODY|pluck\(/.test(a), 'old chord/melody scheduler removed');
  for (const sfx of ['clink', 'pop', 'whoosh', 'latch', 'rattle', 'spill', 'mismatch', 'tray', 'arpeggio', 'coins', 'fanfare', 'kit']) assert.ok(new RegExp('\\n  ' + sfx + '\\(').test(a), 'SFX kept: ' + sfx);
  assert.ok(!/this\.music\.gain\.setTargetAtTime/.test(a), 'the music bus is never ducked (stays 1.0)');
  assert.ok(/if \(!this\.edit\) this\.audio\.loadBgm\(\)/.test(code('game.js')), 'music loads after the first picture');
});

test('README lists 8 languages', () => {
  assert.ok(/8 languages/.test(src('README.upload.md')) && /French/.test(src('README.upload.md')));
});

// ---- 5 Dec patch: BGM never warped, no navigator.vibrate, low-tier CSS, clean reset, away recovery ----
const uploadFiles = () => fs.readdirSync(dir).filter((f) => /\.(js|mjs|html)$/.test(f));

test('BGM keeps tempo and pitch at 1.0 through Sparkle Fever (owner rule)', async () => {
  const { SoundEngine } = await import('../dsf-audio.js');
  const a = new SoundEngine();
  const param = { value: 1, setTargetAtTime(v) { this.value = v; }, setValueAtTime(v) { this.value = v; }, linearRampToValueAtTime(v) { this.value = v; } };
  a.ctx = { currentTime: 0 }; a.bgmSrc = { playbackRate: param }; a.bgmEl = { playbackRate: 1 };
  for (const on of [true, false, true]) { a.setFever(on); assert.equal(param.value, 1, `bgmSrc rate with fever ${on}`); assert.equal(a.bgmEl.playbackRate, 1, `bgmEl rate with fever ${on}`); }
  const c = code('dsf-audio.js');
  assert.ok(!/FEVER_RATE/.test(c), 'no fever rate constant');
  assert.ok(!/bgm(Src|El)\.playbackRate\s*(\.\w+\s*)?(=|\.set|\(|\.linear)/.test(c.replace(/s\.playbackRate\.value = 1;/, '')), 'no playbackRate write on the BGM after it starts');
  assert.ok(/if \(!this\.hidden\)[^\n]*el\.play\(\)/.test(c), 'the <audio> fallback plays only while visible');
  assert.ok(/this\.duckT <= 0 && this\.bgmGain && this\.ctx/.test(c), 'duck restore reads ctx only when it exists');
});

test('upload set has zero navigator.vibrate (device features only through lib)', () => {
  for (const f of uploadFiles()) assert.ok(!/navigator\s*\.\s*vibrate|\.vibrate\s*\(/.test(src(f)), f);
});

test('low tier CSS: no doubled .lite .lite selector (it never matches)', () => {
  assert.ok(!/\.lite\s+\.lite\b/.test(src('index.html')));
  assert.ok(/\.lite \.big-btn\.brag[,{]/.test(src('index.html')), 'the Share button stops animating on the low tier');
});

test('resetProgress clears session leftovers and starts one shift; a press clears a stuck away flag', () => {
  const g = code('game.js');
  const body = g.slice(g.indexOf('resetProgress() {'), g.indexOf('  toggleMute() {'));
  for (const k of ['this.metaSeen.clear()', 'this.pendingShare = null', 'this.pendingSheet = null', 'this.shareAskAt = -1e9', 'this.lgoal = null', "this.chefLine = ''", 'this.pendingBanner = null', 'this.toastQ.length = 0', 'this.toastT = 0', 'this.toastOut = 0', 'this.cnt = {}']) assert.ok(body.includes(k), k);
  assert.ok(body.includes('this.switchKitchen(1, false, true)'), 'kitchen switch carries first = true');
  assert.ok(!/newShift\(/.test(body), 'no second newShift in resetProgress');
  assert.ok(/switchKitchen\(id, fx = true, first = false\)[\s\S]{0,700}this\.newShift\(first\)/.test(g), 'switchKitchen starts the shift once with first');
  const down = g.slice(g.indexOf('  onDown(e) {'), g.indexOf('  onDown(e) {') + 700);
  assert.ok(/if \(this\.away && !\(typeof document !== 'undefined' && document\.hidden\)\) this\.away = false/.test(down), 'onDown recovers away');
  const wrap = g.slice(g.indexOf("} else if (end === 'wrap') {"), g.indexOf("} else if (end === 'wrap') {") + 200);
  assert.ok(wrap.includes('this.rumble(false)'), 'wrap stops the rumble');
});

test('haptics: wrap trip upgrade and dish sets give success on buy and warning when short', () => {
  const g = code('game.js');
  const up = g.slice(g.indexOf("if (up) onTap(up"), g.indexOf("if (up) onTap(up") + 600);
  assert.ok(/!can\) \{ this\.haptic\('warning'\)/.test(up) && /buyUpgrade\(this\.s, 'trips'\)\) \{ this\.haptic\('success'\)/.test(up), '#w-up');
  const set = g.slice(g.indexOf("if (a === 'set') {"), g.indexOf("if (a === 'set') {") + 700);
  assert.ok(/if \(r\) \{ this\.haptic\('success'\)/.test(set) && /else \{ this\.haptic\('warning'\)/.test(set), 'dish sets');
});
