#!/usr/bin/env node
// Daily read-only Astrocade backend drift watcher (Statsig /v1/initialize + /api/exp-vardata).
// Captures normalized guest backend configs (zero user/session IDs) and emits a verbatim diff when any config changes.
// Usage:
//   node tools/backend-watch.mjs --self-test
//   node tools/backend-watch.mjs <out.json> [prev.json] [drift.md]
import fs from 'fs';
import path from 'path';
import assert from 'node:assert/strict';
import { createRequire } from 'module';

const HIGH_PRIORITY_RE = /feed|gallery|beam|rank|recsys|picks|trending|cold|theme|affinity|playlist|discovery|quality|fresh|beta|dead|play_boost|recency|leaderboard|share|fps|perf|top_creator|polish|taxonomy|quota|publish|verdict|p50|p75|plays_threshold|sig_threshold|retention|deep_spr|dedup|bigram|min_plays|max_plays|i2i_ratio/i;

function sortKeys(v) {
  if (Array.isArray(v)) return v.map(sortKeys);
  if (v && typeof v === 'object') {
    const out = {};
    for (const k of Object.keys(v).sort()) out[k] = sortKeys(v[k]);
    return out;
  }
  return v;
}

/** Normalizes /api/exp-vardata response into a deterministic sorted key -> value/payload map. */
export function normalizeVardata(raw) {
  const out = {};
  if (!raw || typeof raw !== 'object') return out;
  for (const k of Object.keys(raw).sort()) {
    const v = raw[k];
    if (!v || typeof v !== 'object') continue;
    out[k] = v.payload === undefined ? sortKeys(v.value) : sortKeys({ value: v.value, payload: v.payload });
  }
  return out;
}

/** Normalizes Statsig /v1/initialize response, stripping volatile eval/session metadata and keeping only config/gate values. */
export function normalizeStatsig(raw) {
  const dynamic_configs = {};
  const feature_gates = {};
  if (raw && typeof raw === 'object') {
    if (raw.dynamic_configs && typeof raw.dynamic_configs === 'object') {
      for (const k of Object.keys(raw.dynamic_configs).sort()) {
        const entry = raw.dynamic_configs[k];
        if (entry && typeof entry === 'object' && 'value' in entry) {
          dynamic_configs[k] = sortKeys(entry.value);
        }
      }
    }
    if (raw.feature_gates && typeof raw.feature_gates === 'object') {
      for (const k of Object.keys(raw.feature_gates).sort()) {
        const entry = raw.feature_gates[k];
        if (entry && typeof entry === 'object' && 'value' in entry) {
          feature_gates[k] = Boolean(entry.value);
        }
      }
    }
  }
  return { dynamic_configs, feature_gates };
}

/** Computes deterministic diffs between two flat key->value maps. */
export function diffSection(section, before = {}, after = {}) {
  const out = [];
  const keys = [...new Set([...Object.keys(before), ...Object.keys(after)])].sort();
  for (const key of keys) {
    const a = JSON.stringify(before[key]);
    const b = JSON.stringify(after[key]);
    if (a !== b) {
      const textBlob = `${key} ${a || ''} ${b || ''}`;
      out.push({
        section,
        key,
        priority: HIGH_PRIORITY_RE.test(textBlob),
        before: before[key],
        after: after[key]
      });
    }
  }
  return out;
}

export function diffSnapshots(prev, curr) {
  if (!prev) return [];
  return [
    ...diffSection('exp-vardata', prev.vardata, curr.vardata),
    ...diffSection('statsig.dynamic_configs', prev.statsig?.dynamic_configs, curr.statsig?.dynamic_configs),
    ...diffSection('statsig.feature_gates', prev.statsig?.feature_gates, curr.statsig?.feature_gates)
  ].sort((a, b) => Number(b.priority) - Number(a.priority) || a.section.localeCompare(b.section) || a.key.localeCompare(b.key));
}

export function formatDriftMarkdown(changes, meta) {
  const high = changes.filter((c) => c.priority);
  const lines = [
    `## Astrocade Backend Drift Detected (${meta.date})`,
    '',
    `Captured live read-only guest snapshot at \`${meta.capturedAt}\`: **${changes.length}** change(s) detected (**${high.length}** high-priority ranking/gate/perf/social).`,
    '',
    '- `exp-vardata` flags captured: `' + meta.counts.vardata + '`',
    '- `Statsig` dynamic configs captured: `' + meta.counts.statsigConfigs + '`',
    '- `Statsig` feature gates captured: `' + meta.counts.statsigGates + '`',
    '',
    '### Verbatim `SEEN` Diff',
    ''
  ];
  for (const c of changes.slice(0, 60)) {
    const tag = c.priority ? '[HIGH]' : '[INFO]';
    const b = JSON.stringify(c.before)?.slice(0, 260) ?? 'undefined';
    const a = JSON.stringify(c.after)?.slice(0, 260) ?? 'undefined';
    lines.push(`- ${tag} \`${c.section}\` \`${c.key}\``);
    lines.push(`  - before: \`${b}\``);
    lines.push(`  - after:  \`${a}\``);
  }
  if (changes.length > 60) lines.push(`\n_...and ${changes.length - 60} more changes in \`traffic-data:data/backend-snapshot.json\`._`);
  lines.push(
    '',
    '### Required Next Action (`.claude/rules/astrocade-backend-evidence.md`)',
    '1. Verify whether any changed `[SEEN]` key alters a mandatory gate in `docs/astrocade-distribution-playbook.md` §0.1.',
    '2. Update `docs/astrocade-distribution-playbook.md` §0.1 + `- **Last verified:**` date via PR (never assume unverified effects).',
    '3. Close this issue once §0.1 is synced.'
  );
  return lines.join('\n') + '\n';
}

function runSelfTest() {
  const v1 = normalizeVardata({ b: { value: 'on', payload: { z: 1, a: 2 } }, a: { value: 'off' } });
  const v2 = normalizeVardata({ a: { value: 'off' }, b: { value: 'on', payload: { a: 2, z: 1 } } });
  assert.deepEqual(v1, v2, 'key order must not cause false drift');

  const s1 = normalizeStatsig({
    dynamic_configs: { '123': { value: { plays_threshold: 200, min_p50_secs: 40 }, time: 111, rule_id: 'r1' } },
    feature_gates: { '999': { value: true, time: 111 } }
  });
  const s2 = normalizeStatsig({
    dynamic_configs: { '123': { value: { min_p50_secs: 40, plays_threshold: 200 }, time: 999, rule_id: 'r2' } },
    feature_gates: { '999': { value: true, time: 999 } }
  });
  assert.deepEqual(diffSnapshots({ vardata: v1, statsig: s1 }, { vardata: v2, statsig: s2 }), [], 'volatile timestamps/rule_ids must produce zero diff');

  const s3 = normalizeStatsig({
    dynamic_configs: { '123': { value: { plays_threshold: 250, min_p50_secs: 45 } } },
    feature_gates: { '999': { value: false } }
  });
  const d = diffSnapshots({ vardata: v1, statsig: s1 }, { vardata: v2, statsig: s3 });
  assert.equal(d.length, 2, 'must detect both dynamic_config and feature_gate value changes');
  assert.equal(d[0].priority, true, 'plays_threshold/p50 drift must be flagged high priority');
  const md = formatDriftMarkdown(d, { date: '2026-12-02', capturedAt: '2026-12-02T00:00:00Z', counts: { vardata: 2, statsigConfigs: 1, statsigGates: 1 } });
  assert.ok(md.includes('[HIGH]') && md.includes('docs/astrocade-distribution-playbook.md'));
  console.log('ok: backend-watch self-test passed');
}

async function captureLive() {
  const require = createRequire(import.meta.url);
  const { chromium } = require('playwright');
  const browser = await chromium.launch({ args: ['--no-sandbox'] });
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const page = await ctx.newPage();

  let vardataRaw = null;
  let statsigRaw = null;

  page.on('response', async (r) => {
    try {
      const url = r.url();
      if (r.status() !== 200) return;
      if (!vardataRaw && /exp-vardata/.test(url)) {
        const j = JSON.parse(await r.text());
        if (j && typeof j === 'object' && Object.keys(j).length > 10) vardataRaw = j;
      } else if (!statsigRaw && /\/v1\/initialize/.test(url)) {
        const j = JSON.parse(await r.text());
        if (j && typeof j === 'object' && (j.dynamic_configs || j.feature_gates)) statsigRaw = j;
      }
    } catch { /* non-JSON or aborted response */ }
  });

  await page.goto('https://www.astrocade.com/', { waitUntil: 'domcontentloaded', timeout: 60000 });
  for (let i = 0; i < 45 && !(vardataRaw && statsigRaw); i++) {
    await page.waitForTimeout(500);
  }
  await browser.close();

  const vardata = normalizeVardata(vardataRaw);
  const statsig = normalizeStatsig(statsigRaw);
  return {
    capturedAt: new Date().toISOString(),
    counts: {
      vardata: Object.keys(vardata).length,
      statsigConfigs: Object.keys(statsig.dynamic_configs).length,
      statsigGates: Object.keys(statsig.feature_gates).length
    },
    vardata,
    statsig
  };
}

const args = process.argv.slice(2);
if (args.includes('--self-test')) {
  runSelfTest();
} else {
  const [outPath, prevPath, driftPath] = args;
  if (!outPath) {
    console.error('Usage: node tools/backend-watch.mjs <out.json> [prev.json] [drift.md]');
    process.exit(1);
  }
  const snap = await captureLive();
  if (snap.counts.vardata === 0 && snap.counts.statsigConfigs === 0) {
    console.error('WARN: captured 0 vardata flags and 0 Statsig configs — refusing to overwrite baseline');
    process.exit(2);
  }
  fs.mkdirSync(path.dirname(path.resolve(outPath)), { recursive: true });
  fs.writeFileSync(outPath, JSON.stringify(snap, null, 2) + '\n');

  let prev = null;
  if (prevPath && fs.existsSync(prevPath)) {
    try { prev = JSON.parse(fs.readFileSync(prevPath, 'utf8')); } catch { prev = null; }
  }
  const changes = diffSnapshots(prev, snap);
  if (driftPath && changes.length > 0) {
    const md = formatDriftMarkdown(changes, {
      date: snap.capturedAt.slice(0, 10),
      capturedAt: snap.capturedAt,
      counts: snap.counts
    });
    fs.writeFileSync(driftPath, md);
  }
  console.log(JSON.stringify({
    capturedAt: snap.capturedAt,
    counts: snap.counts,
    changedCount: changes.length,
    highPriorityCount: changes.filter((c) => c.priority).length
  }));
}
