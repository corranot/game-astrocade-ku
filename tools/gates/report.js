// Writes production/qa/evidence/feel-gates/report.md from the per-game gate JSONs and the metadata report.
// Usage: node tools/gates/report.js [metadata.json]
const fs = require('fs'), path = require('path'); const { ROOT } = require('./common');
const D = path.join(ROOT, 'production/qa/evidence/feel-gates'), G = ['joystick', 'perf', 'panel', 'ftue', 'findings'];
const meta = process.argv[2] ? JSON.parse(fs.readFileSync(process.argv[2], 'utf8')).games : [];
const rd = (g, k) => { try { return JSON.parse(fs.readFileSync(path.join(D, g, k + '.json'), 'utf8')); } catch { return null; } };
let sum = {}; try { sum = JSON.parse(fs.readFileSync(path.join(D, 'summary.json'), 'utf8')); } catch {} // per-game JSONs are the source; summary.json only fills gaps
const games = [...new Set(Object.keys(sum).concat(fs.readdirSync(D).filter((g) => G.some((k) => rd(g, k)))))].filter((g) => g !== 'mow-mow-meadow').sort();
const line = (g, k) => { const r = rd(g, k), s = sum[g] && sum[g][k]; if (!r && !s) return k === 'joystick' ? 'N/A (no joystick)' : '-'; const v = (r || s).verdict;
  if (k === 'joystick' && r && r.maxScreenErrDeg != null) return `${v} (${r.anglesOver || 0}/${r.measured} off, worst ${r.maxScreenErrDeg} deg)`;
  if (k === 'perf' && r && r.mainThreadMs) return `${v} (p50 ${r.mainThreadMs.p50} / p95 ${r.mainThreadMs.p95} ms, DPR ${r.before ? r.before.firstPr : '?'})`;
  if (k === 'panel' && r && r.panels) { const f = r.panels.filter((p) => p.verdict === 'FAIL'); return `${v} (${r.panels.length - f.length}/${r.panels.length} panels ok)`; }
  if (k === 'ftue' && r && r.checks) { const bad = Object.entries(r.checks).filter(([, x]) => x === false).map(([n]) => n); return `${v}${bad.length ? ' (' + bad.join(', ') + ')' : ''}`; }
  if (k === 'findings' && r && r.fail) return `${v}${r.fail.length ? ' (' + r.fail.map((f) => f.split(':')[0]).join(', ') + ')' : ''}${r.warn && r.warn.length ? ' +' + r.warn.length + ' warn' : ''} @${r.commit}`;
  return v; };
const out = ['# Feel gates: per-game results', '', `Run ${new Date().toISOString().slice(0, 16)} UTC. Tools: \`tools/feel-gates.js\` (real CDP touch, 360x780, no game code touched). Standard: \`.claude/rules/aaa-studio-standard.md\`. Real-device FPS: NOT ASSESSED.`, '',
  '| Game | Joystick 1:1 | Perf (4x CPU) | Tap outside closes | FTUE + guidance | Past findings |', '|---|---|---|---|---|---|'];
for (const g of games) out.push(`| ${g} | ` + G.map((k) => line(g, k)).join(' | ') + ' |');
if (meta.length) { out.push('', '## Metadata (`tools/metadata-check.js`, live profile API)', '', '| Game | Verdict | Findings |', '|---|---|---|');
  for (const m of meta) out.push(`| ${m.title} | ${m.verdict} | ${m.fails.concat(m.warns).join('; ') || (m.info.description || '')} |`); }
fs.writeFileSync(path.join(D, 'report.md'), out.join('\n') + '\n'); console.log(out.join('\n'));
