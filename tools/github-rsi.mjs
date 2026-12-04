#!/usr/bin/env node
// Automated 24-hour GitHub health & Recursive Self-Improvement (RSI) telemetry collector.
// Measures CI pass rate, DIRTY PR conflicts, automerge failures, stale branches/PRs, and scheduled workflow freshness,
// updates docs/knowledge/rsi-scoreboard.md cleanly, writes dated digests only when metrics/anomalies warrant it, and
// emits a concise critical health alert markdown file when repeated failures or overdue schedules occur.
//
// Usage:
//   node tools/github-rsi.mjs --self-test
//   node tools/github-rsi.mjs [--repo owner/repo] [--write] [--alert-file /tmp/github-health-alert.md]
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');

export const SCHEDULED_EXPECTATIONS = Object.freeze([
  { name: 'Backend SEEN drift watch', maxAgeHours: 36 },
  { name: 'Traffic snapshot', maxAgeHours: 14 },
  { name: 'Auto Sync Game Studios & Skills', maxAgeHours: 36 },
]);

/** Aggregates 24h GitHub Actions runs, open PRs, branches, and scheduled workflow health into structured metrics. */
export function computeMetrics(data, nowMs = Date.now()) {
  const cutoff24h = nowMs - 24 * 3600 * 1000;
  const runs = data.runs || [];
  const prs = data.prs || [];
  const branches = data.branches || [];

  const recentRuns = runs.filter((r) => Date.parse(r.created_at) >= cutoff24h);
  const checks24h = recentRuns.filter((r) => r.name === 'Checks');
  const checksSuccess = checks24h.filter((r) => r.conclusion === 'success').length;
  const checksFailure = checks24h.filter((r) => r.conclusion === 'failure').length;
  const checksCancelled = checks24h.filter((r) => r.conclusion === 'cancelled').length;
  const completedChecks = checksSuccess + checksFailure;
  const checksPassRate = completedChecks ? Math.round((checksSuccess / completedChecks) * 1000) / 10 : 100;

  const dirtyPrs = prs.filter((p) => !p.draft && (p.mergeStateStatus === 'DIRTY' || p.mergeable_state === 'dirty'));
  const staleDirtyPrs = dirtyPrs.filter((p) => nowMs - Date.parse(p.updated_at || p.created_at) > 12 * 3600 * 1000);
  const stalePrs = prs.filter((p) => !p.draft && nowMs - Date.parse(p.updated_at || p.created_at) > 24 * 3600 * 1000);

  const openHeadBranches = new Set(prs.map((p) => p.headRefName || p.head?.ref).filter(Boolean));
  const orphanBranches = branches.filter((b) => !b.protected && b.name !== 'main' && b.name !== 'traffic-data' && !openHeadBranches.has(b.name));

  // Scheduled workflow health: consecutive recent failures & hours since last success
  const schedules = SCHEDULED_EXPECTATIONS.map((spec) => {
    const wfRuns = runs
      .filter((r) => r.name === spec.name && r.status === 'completed')
      .sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at));
    let consecutiveFailures = 0;
    for (const r of wfRuns) {
      if (r.conclusion === 'failure') consecutiveFailures++;
      else break;
    }
    const lastOk = wfRuns.find((r) => r.conclusion === 'success');
    const hoursSinceOk = lastOk ? Math.round(((nowMs - Date.parse(lastOk.created_at)) / 3600000) * 10) / 10 : null;
    const overdue = hoursSinceOk === null || hoursSinceOk > spec.maxAgeHours;
    return { name: spec.name, maxAgeHours: spec.maxAgeHours, consecutiveFailures, hoursSinceOk, overdue };
  });

  // Top failing workflows/titles in 24h
  const failByWorkflow = new Map();
  for (const r of recentRuns) {
    if (r.conclusion !== 'failure') continue;
    failByWorkflow.set(r.name, (failByWorkflow.get(r.name) || 0) + 1);
  }
  const topFailures = [...failByWorkflow.entries()].sort((a, b) => b[1] - a[1]).slice(0, 3);

  return {
    capturedUtc: new Date(nowMs).toISOString(),
    checks24h: { total: checks24h.length, success: checksSuccess, failure: checksFailure, cancelled: checksCancelled, passRatePct: checksPassRate },
    prs: { open: prs.length, dirty: dirtyPrs.length, dirtyNumbers: dirtyPrs.map((p) => p.number), staleDirty: staleDirtyPrs.length, stale24h: stalePrs.length },
    branches: { total: branches.length, orphan: orphanBranches.length, orphanNames: orphanBranches.map((b) => b.name) },
    schedules,
    topFailures,
    lessonCount: data.lessonCount ?? 0,
    pendingDropIns: data.pendingDropIns ?? 0,
  };
}

/** Evaluates objective critical alert rules so alerts fire ONLY on real recurring or stuck faults. */
export function evaluateAlerts(metrics) {
  const alerts = [];
  for (const sc of metrics.schedules) {
    if (sc.consecutiveFailures >= 2) {
      alerts.push(`Scheduled workflow **${sc.name}** failed ${sc.consecutiveFailures} consecutive runs.`);
    } else if (sc.overdue) {
      alerts.push(`Scheduled workflow **${sc.name}** has no successful run in ${sc.hoursSinceOk ?? '∞'} h (limit ${sc.maxAgeHours} h).`);
    }
  }
  if (metrics.prs.staleDirty > 0) {
    alerts.push(`${metrics.prs.staleDirty} open PR(s) stayed \`DIRTY\` > 12 h (#${metrics.prs.dirtyNumbers.join(', #')}).`);
  }
  if (metrics.checks24h.success + metrics.checks24h.failure >= 4 && metrics.checks24h.passRatePct < 50) {
    alerts.push(`24 h \`Checks\` pass rate dropped to ${metrics.checks24h.passRatePct}% (${metrics.checks24h.success}/${metrics.checks24h.success + metrics.checks24h.failure}).`);
  }
  return alerts;
}

/** Updates an auto-maintained telemetry block at the bottom of docs/knowledge/rsi-scoreboard.md idempotently. */
export function updateScoreboardMarkdown(md, metrics, dateStr) {
  const startMark = '<!-- github-rsi-snapshot:start -->';
  const endMark = '<!-- github-rsi-snapshot:end -->';
  const schedSummary = metrics.schedules
    .map((s) => `${s.name}: ${s.overdue ? 'OVERDUE' : 'ok'} (${s.hoursSinceOk ?? 'n/a'}h ago, ${s.consecutiveFailures} fail)`)
    .join('; ');
  const block = [
    startMark,
    '',
    '## Automated 24 h GitHub Health Snapshot',
    '',
    `- **Date (UTC):** \`${dateStr}\``,
    `- **Checks (24 h):** ${metrics.checks24h.passRatePct}% pass (${metrics.checks24h.success} ok, ${metrics.checks24h.failure} fail, ${metrics.checks24h.cancelled} cancelled)`,
    `- **Open PRs:** ${metrics.prs.open} total, **${metrics.prs.dirty} DIRTY** (${metrics.prs.staleDirty} stuck > 12 h)`,
    `- **Branches:** ${metrics.branches.total} total, ${metrics.branches.orphan} orphan unmerged`,
    `- **Lessons log:** ${metrics.lessonCount} numbered (${metrics.pendingDropIns} pending drop-in)`,
    `- **Schedules:** ${schedSummary}`,
    '',
    endMark,
  ].join('\n');

  const re = new RegExp(`${startMark}[\\s\\S]*?${endMark}`);
  if (re.test(md)) return md.replace(re, block);
  return md.replace(/\s*$/, '\n\n') + block + '\n';
}

/** Renders a concise dated GitHub RSI markdown report. */
export function renderDailyDigest(metrics, alerts, dateStr) {
  const lines = [
    `# GitHub RSI Daily Health Digest (${dateStr})`,
    '',
    `Automated 24 h telemetry collected by \`tools/github-rsi.mjs\` (\`.claude/rules/rsi-loop.md\`).`,
    '',
    '| Metric | Value |',
    '|---|---|',
    `| Checks 24 h pass rate | ${metrics.checks24h.passRatePct}% (${metrics.checks24h.success} ok / ${metrics.checks24h.failure} fail / ${metrics.checks24h.cancelled} cancelled) |`,
    `| Open PRs (DIRTY / stuck > 12 h) | ${metrics.prs.open} (${metrics.prs.dirty} DIRTY / ${metrics.prs.staleDirty} > 12 h) |`,
    `| Branches (orphan) | ${metrics.branches.total} (${metrics.branches.orphan} orphan) |`,
    `| Numbered lessons (pending drop-ins) | ${metrics.lessonCount} (${metrics.pendingDropIns}) |`,
    '',
    '## Scheduled Workflows',
    '',
    ...metrics.schedules.map((s) => `- **${s.name}**: ${s.overdue ? 'OVERDUE' : 'healthy'} — last success \`${s.hoursSinceOk ?? 'none'} h\` ago (limit \`${s.maxAgeHours} h\`), consecutive failures: \`${s.consecutiveFailures}\``),
    '',
    '## Alerts',
    '',
    ...(alerts.length ? alerts.map((a) => `- ${a}`) : ['- None — all GitHub workflows and PR queues healthy.']),
    '',
  ];
  return lines.join('\n');
}

function ghJson(args) {
  const out = execFileSync('gh', args, { cwd: ROOT, encoding: 'utf8', maxBuffer: 16 * 1024 * 1024, stdio: ['ignore', 'pipe', 'pipe'] });
  return JSON.parse(out);
}

function collectLive(repo) {
  const recentRuns = ghJson([
    'api', `repos/${repo}/actions/runs?per_page=100`,
    '--jq', '[.workflow_runs[] | {id, name, status, conclusion, created_at}]',
  ]);
  const byId = new Map(recentRuns.map((r) => [r.id, r]));

  // Query each scheduled workflow directly so high-volume PR days never evict daily runs from page 1.
  const wfFiles = ['backend-watch.yml', 'traffic.yml', 'auto-sync-all.yml'];
  for (const wf of wfFiles) {
    try {
      const wfRuns = ghJson([
        'api', `repos/${repo}/actions/workflows/${wf}/runs?per_page=5`,
        '--jq', '[.workflow_runs[] | {id, name, status, conclusion, created_at}]',
      ]);
      for (const r of wfRuns) byId.set(r.id, r);
    } catch {}
  }

  const prsResp = ghJson(['pr', 'list', '-R', repo, '--state', 'open', '--limit', '50', '--json', 'number,title,headRefName,mergeStateStatus,isDraft,createdAt,updatedAt']);
  const branchesResp = ghJson(['api', `repos/${repo}/branches?per_page=100`, '--jq', '[.[] | {name, protected}]']);

  const logPath = path.join(ROOT, 'docs', 'lessons-log.md');
  let lessonCount = 0;
  if (fs.existsSync(logPath)) {
    for (const m of fs.readFileSync(logPath, 'utf8').matchAll(/^(\d+)\.\s+/gm)) {
      lessonCount = Math.max(lessonCount, parseInt(m[1], 10));
    }
  }
  const dropDir = path.join(ROOT, 'docs', 'lessons');
  const pendingDropIns = fs.existsSync(dropDir)
    ? fs.readdirSync(dropDir).filter((f) => f.endsWith('.md') && f.toLowerCase() !== 'readme.md').length
    : 0;

  return {
    runs: [...byId.values()],
    prs: (prsResp || []).map((p) => ({
      number: p.number,
      draft: p.isDraft,
      mergeStateStatus: p.mergeStateStatus,
      headRefName: p.headRefName,
      created_at: p.createdAt,
      updated_at: p.updatedAt,
    })),
    branches: branchesResp || [],
    lessonCount,
    pendingDropIns,
  };
}

function runSelfTest() {
  const now = Date.parse('2026-12-04T02:30:00Z');
  const hrsAgo = (h) => new Date(now - h * 3600 * 1000).toISOString();

  // 1. Healthy fixture produces 0 alerts and clean scoreboard update.
  const healthy = computeMetrics({
    runs: [
      { name: 'Checks', status: 'completed', conclusion: 'success', created_at: hrsAgo(1) },
      { name: 'Checks', status: 'completed', conclusion: 'success', created_at: hrsAgo(3) },
      { name: 'Backend SEEN drift watch', status: 'completed', conclusion: 'success', created_at: hrsAgo(2) },
      { name: 'Traffic snapshot', status: 'completed', conclusion: 'success', created_at: hrsAgo(4) },
      { name: 'Auto Sync Game Studios & Skills', status: 'completed', conclusion: 'success', created_at: hrsAgo(1) },
    ],
    prs: [{ number: 700, draft: false, mergeStateStatus: 'CLEAN', headRefName: 'feat/ok', created_at: hrsAgo(1), updated_at: hrsAgo(1) }],
    branches: [{ name: 'main', protected: true }, { name: 'traffic-data', protected: false }, { name: 'feat/ok', protected: false }],
    lessonCount: 234,
    pendingDropIns: 0,
  }, now);
  assert.equal(healthy.checks24h.passRatePct, 100);
  assert.equal(healthy.prs.dirty, 0);
  assert.equal(healthy.branches.orphan, 0);
  assert.deepEqual(evaluateAlerts(healthy), []);

  // 2. Degraded fixture triggers schedule consecutive-fail, overdue, stale DIRTY PR, and low pass-rate alerts.
  const degraded = computeMetrics({
    runs: [
      { name: 'Checks', status: 'completed', conclusion: 'failure', created_at: hrsAgo(1) },
      { name: 'Checks', status: 'completed', conclusion: 'failure', created_at: hrsAgo(2) },
      { name: 'Checks', status: 'completed', conclusion: 'failure', created_at: hrsAgo(3) },
      { name: 'Checks', status: 'completed', conclusion: 'success', created_at: hrsAgo(4) },
      { name: 'Backend SEEN drift watch', status: 'completed', conclusion: 'failure', created_at: hrsAgo(1) },
      { name: 'Backend SEEN drift watch', status: 'completed', conclusion: 'failure', created_at: hrsAgo(25) },
      { name: 'Traffic snapshot', status: 'completed', conclusion: 'success', created_at: hrsAgo(20) },
      { name: 'Auto Sync Game Studios & Skills', status: 'completed', conclusion: 'success', created_at: hrsAgo(2) },
    ],
    prs: [{ number: 602, draft: false, mergeStateStatus: 'DIRTY', headRefName: 'stale/a', created_at: hrsAgo(16), updated_at: hrsAgo(16) }],
    branches: [{ name: 'main', protected: true }, { name: 'stale/a', protected: false }, { name: 'orphan/x', protected: false }],
    lessonCount: 234,
    pendingDropIns: 2,
  }, now);
  const alerts = evaluateAlerts(degraded);
  assert.equal(alerts.length, 4, `expected 4 alerts, got: ${alerts.join(' | ')}`);
  assert.equal(degraded.branches.orphan, 1);

  // 3. Scoreboard markdown update is idempotent on second application.
  const baseMd = '# RSI scoreboard\n\n| Date | Root cause |\n|---|---|\n| 2026-12-04 | x |\n';
  const once = updateScoreboardMarkdown(baseMd, healthy, '2026-12-04');
  const twice = updateScoreboardMarkdown(once, healthy, '2026-12-04');
  assert.equal(once, twice);
  assert.match(once, /100% pass/);

  const digest = renderDailyDigest(degraded, alerts, '2026-12-04');
  assert.match(digest, /GitHub RSI Daily Health Digest/);
  assert.match(digest, /#602/);

  console.log('ok: github-rsi self-test passed');
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname);
if (isMain) {
  const args = process.argv.slice(2);
  if (args.includes('--self-test')) {
    runSelfTest();
  } else {
    const flag = (k, def) => { const i = args.indexOf(k); return i >= 0 && args[i + 1] ? args[i + 1] : def; };
    const repo = flag('--repo', process.env.GITHUB_REPOSITORY || 'corranot/game-astrocade-ku');
    const write = args.includes('--write');
    const alertFile = flag('--alert-file', '');
    const data = collectLive(repo);
    const metrics = computeMetrics(data);
    const alerts = evaluateAlerts(metrics);
    const dateStr = metrics.capturedUtc.slice(0, 10);

    if (write) {
      const sbPath = path.join(ROOT, 'docs', 'knowledge', 'rsi-scoreboard.md');
      if (fs.existsSync(sbPath)) {
        const prev = fs.readFileSync(sbPath, 'utf8');
        const next = updateScoreboardMarkdown(prev, metrics, dateStr);
        if (next !== prev) fs.writeFileSync(sbPath, next, 'utf8');
      }
      if (alerts.length || metrics.checks24h.failure > 0 || metrics.prs.dirty > 0) {
        const digPath = path.join(ROOT, 'docs', 'knowledge', `${dateStr}-github-rsi.md`);
        fs.writeFileSync(digPath, renderDailyDigest(metrics, alerts, dateStr), 'utf8');
      }
    }

    if (alertFile) {
      if (alerts.length) {
        const body = [
          '<!-- github-health-alert -->',
          `## GitHub Health Alert (${dateStr})`,
          '',
          ...alerts.map((a) => `- ${a}`),
          '',
          `Snapshot: Checks ${metrics.checks24h.passRatePct}% (${metrics.checks24h.success} ok / ${metrics.checks24h.failure} fail), Open PRs: ${metrics.prs.open} (${metrics.prs.dirty} DIRTY), Orphan branches: ${metrics.branches.orphan}.`,
          '',
        ].join('\n');
        fs.writeFileSync(alertFile, body, 'utf8');
      } else if (fs.existsSync(alertFile)) {
        fs.unlinkSync(alertFile);
      }
    }

    console.log(JSON.stringify({ metrics, alerts }, null, 2));
  }
}
