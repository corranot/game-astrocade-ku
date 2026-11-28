#!/usr/bin/env node
// Mow Mow Meadow: checks that the music really plays. For each district it touches the screen once and expects the
// sound engine running and the output above a level threshold within one second, records the bed, and checks it never
// clips. It also checks the feed handover (run('edit') then run('play')), the Music switch (off, on, and kept in the
// save) and that a hidden tab pauses and a shown tab resumes.
// usage: node tools/mow-music-test.js [gameDir] [outDir] [seconds per district]   (outDir: WAV files and levels.json)
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const dir = path.resolve(process.argv[2] || 'prototypes/mow-mow-meadow'), out = process.argv[3] ? path.resolve(process.argv[3]) : null, SECS = +process.argv[4] || 20;
const MIN_DB = -34, MAX_PEAK = 0.98, OFF_DROP = 10; // dBFS RMS that counts as "audible", the clip guard, and how many dB the mix must fall when Music is off (garden sounds stay on)
if (out) fs.mkdirSync(out, { recursive: true });
const SAVE = (cur, extra = {}) => Object.assign({ v: 1, coins: 500, up: { deck: 1, engine: 1, baler: 1 }, cur, gardens: Array.from({ length: cur }, () => ({ stars: 3, best: 100, rib: [] })), ftue: 7, ftueDone: true }, extra);
const wav = (f32, rate) => { const b = Buffer.alloc(44 + f32.length * 2); b.write('RIFF', 0); b.writeUInt32LE(36 + f32.length * 2, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(rate, 24); b.writeUInt32LE(rate * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(f32.length * 2, 40); for (let i = 0; i < f32.length; i++) b.writeInt16LE(Math.max(-32767, Math.min(32767, Math.round(f32[i] * 32767))), 44 + i * 2); return b; };
const TAP = (s) => { // records what reaches the speakers
  window.__seedSave = s; window.__rec = []; const C = AudioNode.prototype.connect;
  AudioNode.prototype.connect = function (dst, ...a) { if (dst === this.context.destination && !this.context.__tap) { const sp = this.context.createScriptProcessor(4096, 1, 1); this.context.__tap = sp; window.__rate = this.context.sampleRate; sp.onaudioprocess = (e) => { if (window.__recOn) window.__rec.push(new Float32Array(e.inputBuffer.getChannelData(0))); }; C.call(this, sp); C.call(sp, dst); } return C.call(this, dst, ...a); };
};
const fails = [], rep = {}, need = (ok, what) => { if (!ok) fails.push(what); return ok; };
const srv = http.createServer((req, res) => { const f = path.join(dir, decodeURIComponent(req.url.split('?')[0])); fs.readFile(f, (e, d) => { if (e) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'content-type': f.endsWith('.js') ? 'text/javascript' : f.endsWith('.json') ? 'application/json' : 'text/html' }); res.end(d); }); }).listen(0, async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=user-gesture-required'] });
  const open = async (save) => { const p = await b.newPage({ viewport: { width: 240, height: 520 }, deviceScaleFactor: 1 }); p.on('pageerror', (e) => { console.log('[pageerror]', e.message); fails.push('page error: ' + e.message); }); await p.addInitScript(TAP, save); await p.goto(`http://localhost:${srv.address().port}/index.html?local&keep&tier=0`); await p.waitForFunction(() => window.__game && window.__game.S.frames > 3 && window.__game.S.loaded, null, { timeout: 240000 }); return p; };
  const probe = (p) => p.evaluate(() => window.__game.audio.probe()), r1 = (x) => +x.toFixed(1);
  const touch1s = async (p) => { await p.mouse.click(120, 400); await p.waitForTimeout(1000); return probe(p); };
  for (const [name, cur] of [['clover', 0], ['windmill', 6], ['lantern', 9]]) {
    const p = await open(SAVE(cur)), before = await probe(p); await p.evaluate(() => { window.__recOn = true; });
    const at1 = await touch1s(p), levels = [], t0 = Date.now(); while (Date.now() - t0 < SECS * 1000) { await p.waitForTimeout(500); levels.push((await probe(p)).db); }
    const data = await p.evaluate(() => { window.__recOn = false; const n = window.__rec.reduce((a, x) => a + x.length, 0), o = new Float32Array(n); let k = 0; for (const x of window.__rec) { o.set(x, k); k += x.length; } let pk = 0, q = 0; for (let i = 0; i < n; i++) { pk = Math.max(pk, Math.abs(o[i])); q += o[i] * o[i]; } return { rate: window.__rate, peak: pk, rms: Math.sqrt(q / Math.max(1, n)), raw: Array.from(o.filter((_, i) => i % 2 === 0)) }; });
    if (out) fs.writeFileSync(path.join(out, name + '.wav'), wav(Float32Array.from(data.raw), data.rate / 2));
    const off = await p.evaluate(async () => { const G = window.__game; G.S.save.music = false; G.audio.setMusic(false); G.persist(); await new Promise((r) => setTimeout(r, 2500)); const a = G.audio.probe(), saved = window.__store.state && window.__store.state.music; G.S.save.music = true; G.audio.setMusic(true); await new Promise((r) => setTimeout(r, 2500)); return { off: a, on: G.audio.probe(), saved }; });
    const sorted = levels.slice().sort((x, y) => x - y), db = (x) => r1(20 * Math.log10(x + 1e-9));
    rep[name] = { beforeTouch: before.state, at1s: { state: at1.state, db: r1(at1.db), musicGain: +at1.music.toFixed(2) }, rmsDb: db(data.rms), peakDb: db(data.peak), medianDb: r1(sorted[sorted.length >> 1]), quietestDb: r1(sorted[0]), musicOffDb: r1(off.off.db), musicOnAgainDb: r1(off.on.db), offKeptInSave: off.saved === false };
    need(at1.state === 'running', `${name}: sound engine is "${at1.state}" one second after the first touch`); need(at1.db > MIN_DB, `${name}: ${r1(at1.db)} dBFS one second after the first touch (need above ${MIN_DB})`);
    need(rep[name].medianDb > MIN_DB, `${name}: median level ${rep[name].medianDb} dBFS (need above ${MIN_DB})`); need(data.peak < MAX_PEAK, `${name}: peak ${data.peak.toFixed(3)} clips`);
    need(off.off.db < off.on.db - OFF_DROP && off.off.music < 0.01, `${name}: Music off still plays (${r1(off.off.db)} dBFS, gain ${off.off.music})`); need(off.on.db > MIN_DB, `${name}: Music on again stays quiet (${r1(off.on.db)} dBFS)`); need(off.saved === false, `${name}: Music off was not written to the save`);
    console.log(name, JSON.stringify(rep[name])); await p.close();
  }
  { // the feed handover: the card preview runs first, then the game; the first touch after that must start the music
    const p = await open(SAVE(0)); await p.evaluate(async () => { window.run('edit'); await new Promise((r) => setTimeout(r, 800)); window.run('play'); }); await p.waitForFunction(() => window.__game && window.__game.S.frames > 3 && window.__game.S.loaded, null, { timeout: 240000 });
    const a = await touch1s(p); rep.handover = { state: a.state, db: r1(a.db) }; need(a.state === 'running' && a.db > MIN_DB, `handover: ${a.state}, ${r1(a.db)} dBFS one second after the first touch`);
    // a hidden tab pauses the sound, a shown tab brings it back
    const hid = await p.evaluate(async () => { const set = (v) => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => v }); document.dispatchEvent(new Event('visibilitychange')); }; set(true); await new Promise((r) => setTimeout(r, 1200)); const a = window.__game.audio.probe(); set(false); window.dispatchEvent(new PointerEvent('pointerdown')); await new Promise((r) => setTimeout(r, 1500)); return [a, window.__game.audio.probe()]; });
    rep.hidden = { hiddenState: hid[0].state, shownState: hid[1].state, shownDb: r1(hid[1].db) }; need(hid[0].state !== 'running', `hidden tab: sound engine still "${hid[0].state}"`); need(hid[1].state === 'running' && hid[1].db > MIN_DB, `shown again: ${hid[1].state}, ${r1(hid[1].db)} dBFS`);
    console.log('handover', JSON.stringify(rep.handover), 'hidden', JSON.stringify(rep.hidden)); await p.close();
  }
  { // a save with Music off starts silent and stays silent
    const p = await open(SAVE(0, { music: false })), a = await touch1s(p); await p.waitForTimeout(1500); const c = await probe(p); rep.savedOff = { state: c.state, db: r1(c.db), musicGain: +c.music.toFixed(3) }; need(c.music < 0.01, `saved Music off: the bed plays anyway (gain ${c.music})`); console.log('savedOff', JSON.stringify(rep.savedOff)); void a; await p.close();
  }
  rep.thresholds = { audibleAboveDb: MIN_DB, peakBelow: MAX_PEAK, offDropsDb: OFF_DROP }; rep.fails = fails;
  if (out) fs.writeFileSync(path.join(out, 'levels.json'), JSON.stringify(rep, null, 1));
  console.log(fails.length ? 'FAIL\n' + fails.join('\n') : 'music ok'); await b.close(); srv.close(); process.exit(fails.length ? 1 : 0);
});
