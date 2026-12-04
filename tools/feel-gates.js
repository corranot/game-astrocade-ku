#!/usr/bin/env node
// Runs the feel gates over games and writes one summary (production/qa/evidence/feel-gates/summary.json + .md).
// Usage: node tools/feel-gates.js <gate,gate,...|all> <gameDir> [gameDir ...]
//   gates: joystick (only games whose plan names a stick), perf, panel, ftue, findings (tools/findings-check.js), guidance (tools/guidance-check.js), ghost (tools/ghost-check.js), visible (tools/hero-visible-check.js, only games whose plan has visible.visit). PAR=n games at once (perf always 1).
const path = require('path'), fs = require('fs'); const { outDir, ROOT } = require('./gates/common');
const G = { joystick: require('./joystick-check'), perf: require('./perf-gate'), panel: require('./panel-close-check'), ftue: require('./ftue-check'), findings: require('./findings-check'), guidance: require('./guidance-check'), ghost: require('./ghost-check'), visible: require('./hero-visible-check') };
const [list, ...dirs] = process.argv.slice(2), gates = list === 'all' ? Object.keys(G) : list.split(',');
const sumF = path.join(ROOT, 'production/qa/evidence/feel-gates/summary.json'), sum = fs.existsSync(sumF) ? JSON.parse(fs.readFileSync(sumF, 'utf8')) : {};
const commit = () => { try { return require('child_process').execSync('git rev-parse --short HEAD', { cwd: ROOT }).toString().trim(); } catch (e) { return 'unknown'; } }; // stale results (lesson 213)
const plan = (d) => { const f = path.join(__dirname, 'gates/plans', path.basename(d) + '.json'); return fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : {}; };
async function one(g, d) {
  const name = path.basename(d); if (g === 'joystick' && !plan(d).stick) { sum[name] = Object.assign(sum[name] || {}, { joystick: { verdict: 'N/A', why: plan(d).notes || 'no movement joystick' } }); return; }
  if (g === 'visible' && !(plan(d).visible && plan(d).visible.visit)) { sum[name] = Object.assign(sum[name] || {}, { visible: { verdict: 'N/A', why: 'plan has no visible.visit (props to steer into)' } }); return; }
  const t = Date.now(); let r; try { r = await G[g].run(d); } catch (e) { r = { verdict: 'NOT ASSESSED', why: 'runner: ' + e.message }; }
  fs.writeFileSync(path.join(outDir(g, name), g + '.json'), JSON.stringify(r, null, 1));
  const why = Array.isArray(r.why) ? r.why.join('; ') : r.why || (r.panels ? r.panels.filter((p) => p.verdict === 'FAIL').map((p) => p.button + ': ' + p.why).join('; ') : '');
  sum[name] = Object.assign(sum[name] || {}, { [g]: { verdict: r.verdict, why, secs: Math.round((Date.now() - t) / 1000), at: new Date().toISOString(), commit: commit() } });
  fs.writeFileSync(sumF, JSON.stringify(sum, null, 1)); console.log(name, g, r.verdict, why);
}
(async () => {
  const par = +process.env.PAR || 2;
  for (const g of gates) { const q = dirs.slice(), n = g === 'perf' ? 1 : par; await Promise.all(Array.from({ length: n }, async () => { while (q.length) await one(g, q.shift()); })); }
  const md = ['| Game | ' + Object.keys(G).join(' | ') + ' |', '|---|' + Object.keys(G).map(() => '---').join('|') + '|']
    .concat(Object.keys(sum).sort().map((k) => `| ${k} | ` + Object.keys(G).map((g) => (sum[k][g] ? sum[k][g].verdict : '-')).join(' | ') + ' |'));
  fs.writeFileSync(sumF.replace('.json', '.md'), md.join('\n') + '\n'); console.log(md.join('\n'));
})();
