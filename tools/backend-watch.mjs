#!/usr/bin/env node
// Daily read-only Astrocade backend drift watcher & auto-sync generator (Statsig /v1/initialize + /api/exp-vardata).
// Captures normalized guest backend configs (zero user/session IDs), generates verbatim SEEN markdown
// (docs/backend-seen-live.md), and emits a diff whenever any live backend value changes.
// Usage:
//   node tools/backend-watch.mjs --self-test
//   node tools/backend-watch.mjs <out.json> [prev.json] [drift.md] [--live-md docs/backend-seen-live.md] [--playbook docs/astrocade-distribution-playbook.md]
//   node tools/backend-watch.mjs --from-snapshot <snap.json> --live-md docs/backend-seen-live.md [--playbook docs/astrocade-distribution-playbook.md]
import fs from 'fs';
import path from 'path';
import assert from 'node:assert/strict';
import { createRequire } from 'module';

const HIGH_PRIORITY_RE = /feed|gallery|beam|rank|recsys|picks|trending|cold|theme|affinity|playlist|discovery|quality|fresh|beta|dead|play_boost|recency|leaderboard|share|fps|perf|top_creator|polish|taxonomy|quota|publish|verdict|p50|p75|plays_threshold|sig_threshold|retention|deep_spr|dedup|bigram|min_plays|max_plays|i2i_ratio|push_new_player/i;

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

/** Finds a Statsig dynamic config by matching key predicates (resilient if Statsig re-hashes IDs). */
function findConfig(cfgs, pred) {
  for (const [id, val] of Object.entries(cfgs || {})) {
    if (val && typeof val === 'object' && pred(val, id)) return { id, val };
  }
  return null;
}

/** Deterministically extracts verbatim SEEN backend gates from a normalized snapshot (zero assumptions). */
export function extractLiveGates(snap) {
  const cfgs = snap?.statsig?.dynamic_configs || {};
  const vd = snap?.vardata || {};
  const rows = [];

  const dead = findConfig(cfgs, (v) => 'plays_threshold' in v && 'min_p50_secs' in v);
  if (dead) rows.push({ gate: 'Dead-game / cold-start gate', val: JSON.stringify(dead.val), src: `Statsig CFG ${dead.id}` });

  const gal = findConfig(cfgs, (v) => 'cold_game_insert_fraction' in v && 'score_p50_weight' in v);
  if (gal) {
    const pick = {
      min_plays: gal.val.min_plays,
      cold_game_lower_play_threshold: gal.val.cold_game_lower_play_threshold,
      cold_game_min_p50: gal.val.cold_game_min_p50,
      cold_game_insert_fraction: gal.val.cold_game_insert_fraction,
      cold_game_insert_protected_head: gal.val.cold_game_insert_protected_head,
      min_games_for_language_filter: gal.val.min_games_for_language_filter,
      score_p50_weight: gal.val.score_p50_weight,
      score_spr_weight: gal.val.score_spr_weight,
      score_feed_ctr_weight: gal.val.score_feed_ctr_weight
    };
    rows.push({ gate: 'Gallery cold insert & score weights', val: JSON.stringify(pick), src: `Statsig CFG ${gal.id}` });
  }

  const home = findConfig(cfgs, (v) => 'top_picks' in v && 'beta_same_creator_penalty' in v);
  if (home) {
    const h = home.val;
    rows.push({
      gate: 'Home rows, beta & creator penalties',
      val: JSON.stringify({
        beta_min_day_n: h.beta_min_day_n,
        max_plays_for_beta: h.max_plays_for_beta,
        max_plays_for_new: h.max_plays_for_new,
        beta_same_creator_penalty: h.beta_same_creator_penalty,
        beta_remix_penalty: h.beta_remix_penalty,
        featured_min_p50: h.featured_min_p50,
        min_games_for_language_filter: h.min_games_for_language_filter,
        score_p50_weight: h.score_p50_weight,
        score_spr_weight: h.score_spr_weight,
        score_gallery_ctr_weight: h.score_gallery_ctr_weight,
        row_order: h.row_order,
        theme: h.theme,
        theme_row_cold_game_insert_fraction: h.theme_row_cold_game_insert_fraction,
        theme_row_cold_game_insert_protected_head: h.theme_row_cold_game_insert_protected_head,
        hidden_theme_rows: h.hidden_theme_rows,
        premium_row_dedup_themes: h.premium_row_dedup_themes
      }),
      src: `Statsig CFG ${home.id}`
    });
    rows.push({ gate: 'Players Choice (top_picks)', val: JSON.stringify(h.top_picks), src: `Statsig CFG ${home.id}` });
    rows.push({
      gate: 'Launch & update recency boosts',
      val: JSON.stringify({ play_boost: h.play_boost, update_recency_boost: h.update_recency_boost }),
      src: `Statsig CFG ${home.id}`
    });
    if (h.diversity) {
      rows.push({ gate: 'Home diversity & SPR groups', val: JSON.stringify(h.diversity), src: `Statsig CFG ${home.id}` });
    }
  }

  const priors = findConfig(cfgs, (v) => v._meta && v._meta.shrinkage_priors && v._meta.variants)
    || findConfig(cfgs, (v) => v._meta && v._meta.shrinkage_priors);
  if (priors) {
    const m = priors.val._meta;
    rows.push({
      gate: 'D0 curated shrinkage priors',
      val: JSON.stringify({
        cohort: m.cohort,
        shrinkage_priors: m.shrinkage_priors,
        score: m.variants?.d0_v0_dual_surface?.score
      }),
      src: `Statsig CFG ${priors.id}`
    });
  }

  const feed = findConfig(cfgs, (v) => v.feed_default && 'creator_reduce_min_gap' in v.feed_default);
  if (feed) {
    const f = feed.val.feed_default;
    rows.push({
      gate: 'Feed dedup & replay rules',
      val: JSON.stringify({
        creator_reduce_min_gap: f.creator_reduce_min_gap,
        remix_family_dedup_enabled: f.remix_family_dedup_enabled,
        replay_reduce_enabled: f.replay_reduce_enabled,
        replay_reduce_min_gap: f.replay_reduce_min_gap,
        replay_reduce_top_clear: f.replay_reduce_top_clear
      }),
      src: `Statsig CFG ${feed.id}`
    });
  }

  const search = findConfig(cfgs, (v) => v.ranking && 'min_game_plays' in v.ranking);
  if (search) rows.push({ gate: 'Search ranking & floor', val: JSON.stringify(search.val.ranking), src: `Statsig CFG ${search.id}` });

  const verdict = findConfig(cfgs, (v) => 'enable_verdict_enforcement' in v);
  if (verdict) rows.push({ gate: 'Review verdict enforcement', val: JSON.stringify(verdict.val), src: `Statsig CFG ${verdict.id}` });

  const revTrig = findConfig(cfgs, (v) => 'review_on_demand_enabled' in v && 'trigger_min_plays' in v);
  if (revTrig) rows.push({ gate: 'On-demand review trigger', val: JSON.stringify(revTrig.val), src: `Statsig CFG ${revTrig.id}` });

  const quotas = findConfig(cfgs, (v) => v.dimensions && v.dimensions['user:publishes:day']);
  if (quotas) {
    const d = quotas.val.dimensions;
    rows.push({
      gate: 'Server publish & upload quotas (free)',
      val: JSON.stringify({
        publishes_day: d['user:publishes:day']?.tiers?.free,
        republishes_day: d['user:republishes:day']?.tiers?.free,
        cover_uploads_day: d['user:cover_photo_uploads:day']?.tiers?.free,
        push_newgame_day: d['user:push:newgame:day']?.tiers?.free
      }),
      src: `Statsig CFG ${quotas.id}`
    });
  }

  const wallet = findConfig(cfgs, (v) => 'min_significant_plays' in v && 'rate_micro_usd_per_1000_plays' in v);
  if (wallet) rows.push({ gate: 'Creator AI Wallet payout', val: JSON.stringify(wallet.val), src: `Statsig CFG ${wallet.id}` });

  const mod = findConfig(cfgs, (v) => 'openai_moderation_model' in v && 'rekognition_min_confidence' in v);
  if (mod) {
    rows.push({
      gate: 'Cover & profile moderation',
      val: JSON.stringify({
        openai_model: mod.val.openai_moderation_model,
        openai_blocked: mod.val.openai_blocked_categories,
        rekognition_min_confidence: mod.val.rekognition_min_confidence,
        rekognition_blocked: mod.val.rekognition_blocked_labels
      }),
      src: `Statsig CFG ${mod.id}`
    });
  }

  const hb = findConfig(cfgs, (v) => 'max_heartbeat_age_in_secs' in v);
  if (hb) rows.push({ gate: 'Server heartbeat expiry', val: JSON.stringify(hb.val), src: `Statsig CFG ${hb.id}` });

  const polish = findConfig(cfgs, (v) => v.polish_level && v.polish_level.valid_values);
  if (polish) {
    rows.push({
      gate: 'LLM taxonomy polish_level rubric',
      val: JSON.stringify({
        high: polish.val.polish_level.valid_values.high,
        exceptional: polish.val.polish_level.valid_values.exceptional
      }),
      src: `Statsig CFG ${polish.id}`
    });
  }

  const tax = findConfig(cfgs, (v) => v.themes && v.themes.toys);
  if (tax) rows.push({ gate: 'Toys theme ban rule', val: tax.val.themes.toys.description, src: `Statsig CFG ${tax.id}` });

  const expPicked = {};
  for (const k of SHIPPED_EXP_KEYS) {
    if (k in vd) expPicked[k] = vd[k];
  }
  if (Object.keys(expPicked).length) {
    rows.push({ gate: 'Active exp-vardata levers', val: JSON.stringify(expPicked), src: '/api/exp-vardata/sdk/v2/vardata' });
  }

  return rows;
}

// Shipped 100%-global exp-vardata levers (per-guest randomized A/B tests like push_new_player_v2 / recsys_cold_games_v2
// are excluded here so fresh guest device_ids never cause noisy daily PR churn).
const SHIPPED_EXP_KEYS = [
  'beam-web',
  'weekly-leaderboard-2',
  'leaderboard-share-experiment',
  'share-on-replay',
  'top-picks-realtime-v2',
  'theme-affinity-ordering',
  'play-without-reload-mobile',
  'play-without-reload-web',
  'show-thumbnail-in-feed-experiment'
];
const SHIPPED_EXP_SET = new Set(SHIPPED_EXP_KEYS);

/** True for deterministic global backend changes (all Statsig dynamic_configs + shipped 100% exp-vardata flags). */
export function isDeterministicChange(c) {
  return c.section === 'statsig.dynamic_configs' || (c.section === 'exp-vardata' && SHIPPED_EXP_SET.has(c.key));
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

/** Renders the auto-synced, machine-extracted live SEEN markdown mirror (zero assumptions). */
export function renderLiveMarkdown(snap, changes = []) {
  const rows = extractLiveGates(snap);
  const esc = (s) => String(s).replace(/\|/g, '\\|').replace(/\n/g, ' ');
  const lines = [
    '# Astrocade Backend Live `SEEN` Snapshot (Auto-Synced)',
    '',
    '<!-- AUTO-GENERATED by tools/backend-watch.mjs via .github/workflows/backend-watch.yml — DO NOT hand-add assumptions -->',
    '',
    `- **Captured UTC:** \`${snap.capturedAt}\``,
    `- **Counts:** \`${snap.counts.vardata}\` \`exp-vardata\` flags, \`${snap.counts.statsigConfigs}\` \`Statsig\` dynamic configs, \`${snap.counts.statsigGates}\` \`Statsig\` feature gates`,
    '- **Evidence guarantee:** 100% verbatim read-only guest payloads from live Astrocade (`Statsig /v1/initialize` + `/api/exp-vardata`). Paired with runtime JS/API telemetry in `docs/astrocade-distribution-playbook.md` §0.1.',
    '',
    '## Live Verbatim `SEEN` Backend Gates',
    '',
    '| Gate / Mechanism | Verbatim Live `SEEN` Value | Source |',
    '|---|---|---|'
  ];
  for (const r of rows) {
    lines.push(`| ${esc(r.gate)} | \`${esc(r.val)}\` | ${esc(r.src)} |`);
  }
  const detChanges = changes.filter(isDeterministicChange);
  lines.push('', '## Latest Live Drift Log', '');
  if (!detChanges.length) {
    lines.push('- Baseline synced cleanly (0 deterministic global backend changes vs previous snapshot).');
  } else {
    for (const c of detChanges.slice(0, 40)) {
      const tag = c.priority ? '[HIGH]' : '[INFO]';
      const b = JSON.stringify(c.before)?.slice(0, 220) ?? 'undefined';
      const a = JSON.stringify(c.after)?.slice(0, 220) ?? 'undefined';
      lines.push(`- ${tag} \`${c.section}\` \`${c.key}\`: \`${b}\` to \`${a}\``);
    }
  }
  return lines.join('\n') + '\n';
}

/** Extracts only the verbatim Live SEEN Backend Gates table so volatile timestamps and previous drift logs never trigger noisy PRs. */
export function stableGatesTable(md) {
  const s = String(md || '');
  const i = s.indexOf('## Live Verbatim');
  if (i < 0) return '';
  const j = s.indexOf('\n## Latest Live Drift Log', i);
  return (j >= 0 ? s.slice(i, j) : s.slice(i)).trim();
}

/** True only when live SEEN gate rows changed, a deterministic global Statsig dynamic_config drifted, or no file exists yet. */
export function shouldUpdateLiveMd(oldMd, nextMd, changes = []) {
  if (!oldMd) return true;
  if (stableGatesTable(oldMd) !== stableGatesTable(nextMd)) return true;
  return changes.some((c) => c.section === 'statsig.dynamic_configs' && c.priority);
}

export function formatDriftMarkdown(changes, meta) {
  const det = changes.filter(isDeterministicChange);
  const high = det.filter((c) => c.priority);
  const lines = [
    `## Astrocade Backend Drift Auto-Synced (${meta.date})`,
    '',
    `Captured live read-only guest snapshot at \`${meta.capturedAt}\`: **${det.length}** deterministic backend change(s) (**${high.length}** high-priority), plus ${changes.length - det.length} per-guest A/B bucket variance(s) ignored.`,
    '',
    '- `exp-vardata` flags captured: `' + meta.counts.vardata + '`',
    '- `Statsig` dynamic configs captured: `' + meta.counts.statsigConfigs + '`',
    '- `Statsig` feature gates captured: `' + meta.counts.statsigGates + '`',
    '',
    '### Verbatim `SEEN` Diff',
    ''
  ];
  for (const c of det.slice(0, 60)) {
    const tag = c.priority ? '[HIGH]' : '[INFO]';
    const b = JSON.stringify(c.before)?.slice(0, 260) ?? 'undefined';
    const a = JSON.stringify(c.after)?.slice(0, 260) ?? 'undefined';
    lines.push(`- ${tag} \`${c.section}\` \`${c.key}\``);
    lines.push(`  - before: \`${b}\``);
    lines.push(`  - after:  \`${a}\``);
  }
  if (det.length > 60) lines.push(`\n_...and ${det.length - 60} more changes in \`traffic-data:backend-snapshot.json\`._`);
  return lines.join('\n') + '\n';
}

function updatePlaybookDate(playbookPath, isoDate) {
  if (!playbookPath || !fs.existsSync(playbookPath)) return false;
  const src = fs.readFileSync(playbookPath, 'utf8');
  const next = src.replace(/(Last verified:\*{0,2}\s*`)\d{4}-\d{2}-\d{2}(`)/, `$1${isoDate}$2`);
  if (next !== src) {
    fs.writeFileSync(playbookPath, next);
    return true;
  }
  return false;
}

function runSelfTest() {
  const v1 = normalizeVardata({ b: { value: 'on', payload: { z: 1, a: 2 } }, 'weekly-leaderboard-2': { value: 'tabs-default-weekly' } });
  const v2 = normalizeVardata({ 'weekly-leaderboard-2': { value: 'tabs-default-weekly' }, b: { value: 'on', payload: { a: 2, z: 1 } } });
  assert.deepEqual(v1, v2, 'key order must not cause false drift');

  const s1 = normalizeStatsig({
    dynamic_configs: { '288433364': { value: { plays_threshold: 200, min_p50_secs: 40 }, time: 111, rule_id: 'r1' } },
    feature_gates: { '999': { value: true, time: 111 } }
  });
  const s2 = normalizeStatsig({
    dynamic_configs: { '288433364': { value: { min_p50_secs: 40, plays_threshold: 200 }, time: 999, rule_id: 'r2' } },
    feature_gates: { '999': { value: true, time: 999 } }
  });
  assert.deepEqual(diffSnapshots({ vardata: v1, statsig: s1 }, { vardata: v2, statsig: s2 }), [], 'volatile timestamps/rule_ids must produce zero diff');

  const s3 = normalizeStatsig({
    dynamic_configs: { '288433364': { value: { plays_threshold: 250, min_p50_secs: 45 } } },
    feature_gates: { '999': { value: false } }
  });
  const d = diffSnapshots({ vardata: v1, statsig: s1 }, { vardata: v2, statsig: s3 });
  assert.equal(d.length, 2, 'must detect both dynamic_config and feature_gate value changes');
  assert.equal(d[0].priority, true, 'plays_threshold/p50 drift must be flagged high priority');

  // Day 1 -> Day 2 (drift) -> Day 3 (unchanged or random per-guest A/B bucket flip): Day 3 must NOT churn main.
  const snapDay1 = { capturedAt: '2026-12-02T01:00:00Z', counts: { vardata: 2, statsigConfigs: 1, statsigGates: 1 }, vardata: v1, statsig: s1 };
  const snapDay2 = { capturedAt: '2026-12-03T01:00:00Z', counts: { vardata: 2, statsigConfigs: 1, statsigGates: 1 }, vardata: v2, statsig: s3 };
  const snapDay3 = { capturedAt: '2026-12-04T01:00:00Z', counts: { vardata: 2, statsigConfigs: 1, statsigGates: 1 }, vardata: v2, statsig: s3 };
  const mdDay1 = renderLiveMarkdown(snapDay1, []);
  const mdDay2 = renderLiveMarkdown(snapDay2, d);
  const mdDay3 = renderLiveMarkdown(snapDay3, []);
  assert.equal(shouldUpdateLiveMd('', mdDay1, []), true, 'initial creation must write');
  assert.equal(shouldUpdateLiveMd(mdDay1, mdDay2, d), true, 'Day 2 gate drift must update');
  assert.equal(shouldUpdateLiveMd(mdDay2, mdDay3, []), false, 'Day 3 unchanged must NOT rewrite or wipe Day 2 drift log');
  assert.equal(shouldUpdateLiveMd(mdDay2, mdDay3, [
    { section: 'exp-vardata', key: 'push_new_player_v2', priority: true },
    { section: 'statsig.feature_gates', key: '4008484849', priority: false }
  ]), false, 'per-guest randomized A/B bucket flip must NOT churn main');
  assert.ok(mdDay1.includes('Dead-game / cold-start gate') && mdDay1.includes('tabs-default-weekly') && !/\b(?:INFERRED|UNKNOWN)\b/.test(mdDay1));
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

function getOpt(args, flag) {
  const i = args.indexOf(flag);
  return i >= 0 && i + 1 < args.length ? args[i + 1] : null;
}

const args = process.argv.slice(2);
if (args.includes('--self-test')) {
  runSelfTest();
} else {
  const fromSnap = getOpt(args, '--from-snapshot');
  const liveMdPath = getOpt(args, '--live-md');
  const playbookPath = getOpt(args, '--playbook');
  const positional = [];
  for (let i = 0; i < args.length; i++) {
    if (['--from-snapshot', '--live-md', '--playbook'].includes(args[i])) { i++; continue; }
    if (!args[i].startsWith('--')) positional.push(args[i]);
  }
  const [outPath, prevPath, driftPath] = positional;

  const snap = fromSnap ? JSON.parse(fs.readFileSync(fromSnap, 'utf8')) : await captureLive();
  if (!fromSnap) {
    if (!outPath) {
      console.error('Usage: node tools/backend-watch.mjs <out.json> [prev.json] [drift.md] [--live-md FILE] [--playbook FILE]');
      process.exit(1);
    }
    if (snap.counts.vardata === 0 && snap.counts.statsigConfigs === 0) {
      console.error('WARN: captured 0 vardata flags and 0 Statsig configs — refusing to overwrite baseline');
      process.exit(2);
    }
    fs.mkdirSync(path.dirname(path.resolve(outPath)), { recursive: true });
    fs.writeFileSync(outPath, JSON.stringify(snap, null, 2) + '\n');
  }

  let prev = null;
  if (prevPath && fs.existsSync(prevPath)) {
    try { prev = JSON.parse(fs.readFileSync(prevPath, 'utf8')); } catch { prev = null; }
  }
  const changes = diffSnapshots(prev, snap);
  const detChanges = changes.filter(isDeterministicChange);
  if (driftPath && detChanges.length > 0) {
    const md = formatDriftMarkdown(changes, {
      date: snap.capturedAt.slice(0, 10),
      capturedAt: snap.capturedAt,
      counts: snap.counts
    });
    fs.writeFileSync(driftPath, md);
  }

  let liveUpdated = false;
  if (liveMdPath) {
    const nextMd = renderLiveMarkdown(snap, changes);
    const oldMd = fs.existsSync(liveMdPath) ? fs.readFileSync(liveMdPath, 'utf8') : '';
    if (shouldUpdateLiveMd(oldMd, nextMd, changes)) {
      fs.mkdirSync(path.dirname(path.resolve(liveMdPath)), { recursive: true });
      fs.writeFileSync(liveMdPath, nextMd);
      updatePlaybookDate(playbookPath, snap.capturedAt.slice(0, 10));
      liveUpdated = true;
    }
  }

  console.log(JSON.stringify({
    capturedAt: snap.capturedAt,
    counts: snap.counts,
    changedCount: changes.length,
    deterministicChangedCount: detChanges.length,
    highPriorityCount: detChanges.filter((c) => c.priority).length,
    liveUpdated
  }));
}
