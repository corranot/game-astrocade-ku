#!/usr/bin/env node
// Enforces Larisha's standing rule (2 Dec 2026): Astrocade backend requirements in this repo MUST be directly
// verified SEEN evidence (docs/astrocade-distribution-playbook.md §0.1), never unmarked assumptions.
// Usage: node tools/check-seen-gates.mjs [--self-test] [prototypes/<game>/...]
import fs from 'fs';
import path from 'path';
import assert from 'node:assert/strict';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');

// Lines matching these patterns are proven-false backend myths UNLESS explicitly labeled as non-backend / banned.
const BANNED_MYTHS = [
  { id: 'sig-80-myth', re: /\bsignificant(?:\s+plays?)?\s*(?:>=|≥)\s*80%/i, desc: 'unmarked "significant >= 80%" myth (SEEN prior is p_sig: 0.266 at 90 s)' },
  { id: 'spacing-days-myth', re: /\bspace\s+(?:new\s+)?launches?\s*(?:>=|≥)?\s*\d+\s*[-–]\s*\d+\s*days?\b/i, desc: 'unmarked multi-day launch spacing myth (SEEN rule is beta_same_creator_penalty: 0.25 at max_plays_for_beta: 75)' },
  { id: 'timeline-10-40-myth', re: /(?:rewards?\s+at|hadiah\s+di)\s+±?10\/20\/30\/40/i, desc: 'unmarked "rewards at 10/20/30/40 s" myth (DESIGN CHOICE, not backend gate)' },
  { id: 'no-end-60s-myth', re: /\bno\s+end\s+or\s+menu\s+before\s+60\s*s\b/i, desc: 'unmarked "no end or menu before 60 s" myth (DESIGN CHOICE, not backend gate)' },
  { id: 'two-per-day-myth', re: /\b(?:2-per-day\s+quota|maks(?:imal)?\s+2\s+game\s+baru\/hari)\b/i, desc: 'unmarked "2 new games/day" myth (STUDIO RULE, not backend gate)' }
];

const EXEMPT_LABEL_RE = /\b(?:INFERRED|DESIGN CHOICE|STUDIO RULE|UNKNOWN|banned|never cite|outside this table|not a (?:backend|platform)|old(?:er)?|example)\b/i;

export function checkPlaybookSection01(text) {
  const fails = [];
  const start = text.search(/^## 0\.1 Verified mandatory backend gates/m);
  if (start < 0) {
    return ['docs/astrocade-distribution-playbook.md is missing "## 0.1 Verified mandatory backend gates"'];
  }
  const rest = text.slice(start);
  const nextSec = rest.slice(10).search(/^## \d/m);
  const sec = nextSec >= 0 ? rest.slice(0, nextSec + 10) : rest;

  if (!/Last verified:\*{0,2}\s*`\d{4}-\d{2}-\d{2}`/.test(sec)) {
    fails.push('playbook §0.1 is missing "- **Last verified:** `YYYY-MM-DD`" freshness date');
  }
  const rows = sec.split('\n').filter((l) => l.trim().startsWith('|'));
  const dataRows = rows.slice(2); // skip header + separator
  if (dataRows.length < 8) {
    fails.push(`playbook §0.1 table has too few SEEN rows (${dataRows.length})`);
  }
  for (const row of dataRows) {
    const cols = row.split('|').slice(1, -1).map((c) => c.trim());
    if (cols.length < 3 || !cols[0] || !cols[1] || !cols[2]) {
      fails.push(`playbook §0.1 row missing Gate/Value/Source column: ${row.slice(0, 80)}`);
    }
    if (/\b(?:INFERRED|UNKNOWN)\b/.test(row)) {
      fails.push(`playbook §0.1 table must contain SEEN-only rows (found INFERRED/UNKNOWN): ${row.slice(0, 90)}`);
    }
  }
  return fails;
}

export function scanUnmarkedMyths(fileLabel, text) {
  const fails = [];
  const lines = text.split('\n');
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (EXEMPT_LABEL_RE.test(line)) continue;
    for (const m of BANNED_MYTHS) {
      if (m.re.test(line)) {
        fails.push(`${fileLabel}:${i + 1} ${m.desc}`);
      }
    }
  }
  return fails;
}

export function checkRuleFile(text) {
  const fails = [];
  if (/^---\s*\n[\s\S]*?^paths:/m.test(text)) {
    fails.push('.claude/rules/astrocade-backend-evidence.md must NOT have paths: frontmatter (must load unconditionally)');
  }
  if (!/docs\/astrocade-distribution-playbook\.md/.test(text) || !/\[SEEN\]/.test(text)) {
    fails.push('.claude/rules/astrocade-backend-evidence.md must reference playbook §0.1 and [SEEN] tagging');
  }
  return fails;
}

export function checkSettingsHooks(settingsObj) {
  const fails = [];
  const hooks = settingsObj && settingsObj.hooks;
  if (!hooks) return ['.claude/settings.json has no hooks block'];
  for (const ev of ['SessionStart', 'UserPromptSubmit', 'SubagentStart']) {
    const raw = JSON.stringify(hooks[ev] || []);
    if (!/astrocade-backend-evidence\.md|SEEN ONLY/.test(raw)) {
      fails.push(`.claude/settings.json hooks.${ev} must enforce SEEN ONLY / astrocade-backend-evidence.md`);
    }
  }
  return fails;
}

export function checkLiveSnapshotFile(text) {
  const fails = [];
  if (!/Captured UTC:\*{0,2}\s*`\d{4}-\d{2}-\d{2}T[^`]+`/.test(text)) {
    fails.push('docs/backend-seen-live.md is missing "- **Captured UTC:** `ISO-8601`" timestamp');
  }
  const rows = text.split('\n').filter((l) => l.trim().startsWith('|'));
  const dataRows = rows.slice(2);
  if (dataRows.length < 8) {
    fails.push(`docs/backend-seen-live.md has too few live SEEN rows (${dataRows.length})`);
  }
  for (const row of dataRows) {
    if (/\b(?:INFERRED|UNKNOWN)\b/.test(row)) {
      fails.push(`docs/backend-seen-live.md must contain SEEN-only rows (found INFERRED/UNKNOWN): ${row.slice(0, 90)}`);
    }
  }
  return fails;
}

function runSelfTest() {
  // 1. Playbook §0.1 rejects INFERRED rows and missing Last verified date.
  const badPlaybook = '## 0.1 Verified mandatory backend gates\n| G | V | S |\n|---|---|---|\n| Foo | bar INFERRED | src |\n';
  assert.ok(checkPlaybookSection01(badPlaybook).length >= 2, 'mutant playbook without date + with INFERRED must fail');
  const goodPlaybook = [
    '## 0.1 Verified mandatory backend gates (`SEEN` only)',
    '- **Last verified:** `2026-12-02`',
    '| Gate | Value | Source |',
    '|---|---|---|',
    ...Array.from({ length: 8 }, (_, i) => `| Gate ${i} | val ${i} | Statsig §${i} |`)
  ].join('\n');
  assert.deepEqual(checkPlaybookSection01(goodPlaybook), []);

  // 2. Myth scanner catches unmarked assumptions and allows labeled ones.
  assert.equal(scanUnmarkedMyths('x.md', 'Target significant >= 80% to pass.').length, 1);
  assert.equal(scanUnmarkedMyths('x.md', '[INFERRED] older target significant >= 80% is not a backend gate.').length, 0);
  assert.equal(scanUnmarkedMyths('x.md', 'Always space new launches >= 3-5 days apart.').length, 1);
  assert.equal(scanUnmarkedMyths('x.md', '[INFERRED] space new launches >= 3-5 days apart.').length, 0);

  // 3. Rule file check rejects paths: frontmatter.
  assert.equal(checkRuleFile('---\npaths:\n  - "docs/**"\n---\n[SEEN] docs/astrocade-distribution-playbook.md').length, 1);
  assert.equal(checkRuleFile('# Rule\n[SEEN] docs/astrocade-distribution-playbook.md').length, 0);

  // 4. Settings hook check rejects missing UserPromptSubmit SEEN rule.
  assert.ok(checkSettingsHooks({ hooks: { SessionStart: ['SEEN ONLY'] } }).length >= 2);
  assert.deepEqual(checkSettingsHooks({
    hooks: {
      SessionStart: ['SEEN ONLY'],
      UserPromptSubmit: ['astrocade-backend-evidence.md'],
      SubagentStart: ['SEEN ONLY']
    }
  }), []);

  // 5. Auto-synced docs/backend-seen-live.md rejects missing UTC or INFERRED rows.
  assert.ok(checkLiveSnapshotFile('| G | V | S |\n|---|---|---|\n| Foo | INFERRED | x |\n').length >= 2);
  const goodLive = [
    '- **Captured UTC:** `2026-12-02T12:39:12.164Z`',
    '| G | V | S |',
    '|---|---|---|',
    ...Array.from({ length: 8 }, (_, i) => `| Gate ${i} | \`{"k":${i}}\` | Statsig CFG ${i} |`)
  ].join('\n');
  assert.deepEqual(checkLiveSnapshotFile(goodLive), []);
  console.log('ok: check-seen-gates self-test passed');
}

function runRepoChecks(gameDirs) {
  const fails = [];
  const read = (rel) => {
    const p = path.join(ROOT, rel);
    if (!fs.existsSync(p)) {
      fails.push(`missing required file: ${rel}`);
      return '';
    }
    return fs.readFileSync(p, 'utf8');
  };

  // 1. Always-loaded Claude rule.
  const ruleText = read('.claude/rules/astrocade-backend-evidence.md');
  if (ruleText) fails.push(...checkRuleFile(ruleText));

  // 2. Claude Code hooks (.claude/settings.json).
  const settingsRaw = read('.claude/settings.json');
  if (settingsRaw) {
    try {
      fails.push(...checkSettingsHooks(JSON.parse(settingsRaw)));
    } catch (e) {
      fails.push(`.claude/settings.json invalid JSON: ${e.message}`);
    }
  }

  // 3. GitHub PR template, workflows, and PDF checklist boundary.
  const prTpl = read('.github/PULL_REQUEST_TEMPLATE.md');
  if (prTpl && (!/docs\/astrocade-distribution-playbook\.md/.test(prTpl) || !/SEEN/.test(prTpl))) {
    fails.push('.github/PULL_REQUEST_TEMPLATE.md must require SEEN-only backend evidence check referencing playbook §0.1');
  }
  const checksYml = read('.github/workflows/checks.yml');
  if (checksYml && !/bash tools\/ci-checks\.sh/.test(checksYml)) {
    fails.push('.github/workflows/checks.yml must run bash tools/ci-checks.sh');
  }
  const watchYml = read('.github/workflows/backend-watch.yml');
  if (watchYml) {
    if (!/tools\/backend-watch\.mjs/.test(watchYml)) {
      fails.push('.github/workflows/backend-watch.yml must run tools/backend-watch.mjs');
    }
    if (!/--live-md\s+docs\/backend-seen-live\.md/.test(watchYml) || !/auto-backend\/seen-live/.test(watchYml)) {
      fails.push('.github/workflows/backend-watch.yml must auto-sync docs/backend-seen-live.md via PR branch auto-backend/seen-live');
    }
  }
  const liveMd = read('docs/backend-seen-live.md');
  if (liveMd) fails.push(...checkLiveSnapshotFile(liveMd));
  const pdfChecklist = read('production/market/2026-11-28T2135-distribution-pdf/checklist.md');
  if (pdfChecklist && !/Evidence boundary.*astrocade-backend-evidence\.md/s.test(pdfChecklist)) {
    fails.push('28 Nov PDF checklist.md must retain its SEEN-only Evidence boundary banner');
  }

  // 4. Canonical docs cross-link rule + zero unmarked banned myths.
  const claudeMd = read('CLAUDE.md');
  const astrocadeMd = read('ASTROCADE.md');
  const playbookMd = read('docs/astrocade-distribution-playbook.md');

  for (const [label, txt] of [['CLAUDE.md', claudeMd], ['ASTROCADE.md', astrocadeMd]]) {
    if (txt && !/astrocade-backend-evidence\.md/.test(txt)) {
      fails.push(`${label} must reference .claude/rules/astrocade-backend-evidence.md`);
    }
    if (txt) fails.push(...scanUnmarkedMyths(label, txt));
  }
  if (playbookMd) {
    fails.push(...checkPlaybookSection01(playbookMd));
    fails.push(...scanUnmarkedMyths('docs/astrocade-distribution-playbook.md', playbookMd));
  }

  // 5. Any changed game dir passed in CI that has a plan.md must separate SEEN backend gates & avoid unmarked myths.
  for (const rawDir of gameDirs) {
    const d = rawDir.replace(/\/+$/, '');
    const planRel = path.join(d, 'plan.md');
    const planAbs = path.join(ROOT, planRel);
    if (!fs.existsSync(planAbs)) continue;
    const planText = fs.readFileSync(planAbs, 'utf8');
    if (!/SEEN|astrocade-distribution-playbook\.md/.test(planText)) {
      fails.push(`${planRel} must cite SEEN backend evidence (docs/astrocade-distribution-playbook.md §0.1)`);
    }
    fails.push(...scanUnmarkedMyths(planRel, planText));
  }

  if (fails.length) {
    for (const f of fails) console.log(`FAIL seen-gates ${f}`);
    process.exit(1);
  }
  console.log('ok: seen-gates verified');
}

const args = process.argv.slice(2);
if (args.includes('--self-test')) {
  runSelfTest();
} else {
  runRepoChecks(args.filter((a) => !a.startsWith('--')));
}
