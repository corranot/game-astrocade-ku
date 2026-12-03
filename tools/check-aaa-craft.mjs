#!/usr/bin/env node
// Enforces the studio AAA Craft Kit & UI quality standard across tools/kit/, .claude/rules/, hooks, and games:
//   1. Every shared JS module in tools/kit/ starts with the prototype header, contains zero banned upload words,
//      passes lint-game (no method shadowing / dead calls), and never touches THREE at import time.
//   2. .claude/rules/aaa-craft-kit.md exists with NO paths: frontmatter (loaded unconditionally everywhere) and
//      labels [SEEN] vs [STUDIO RULE]/[DESIGN CHOICE] cleanly.
//   3. .claude/settings.json hooks enforce AAA Craft Kit alongside SEEN-only backend gates.
//   4. Core docs (CLAUDE.md, ASTROCADE.md, PR template) reference the kit and tools/ui-lint.mjs.
//   5. Any changed game copying a tools/kit/*.js file keeps it byte-identical to tools/kit/.
//
// Usage: node tools/check-aaa-craft.mjs [--self-test] [prototypes/<game>/...]
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { lintSource } from './lint-game.mjs';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');

export const SHARED_KIT_FILES = Object.freeze([
  'bake.js',
  'render-preset.js',
  'fx-juice.js',
  'hud-tactile.js',
  'audio-synth.js',
]);

// Must match tools/astrocade-upload-set.sh line 29 verbatim so kit files never break uploads.
export const UPLOAD_BANNED_RE = /prototype|playtest|soak|audit|astrocade\.md|claude|anthropic|subagent|\bagent\b|\bAI\b|leanrea|caveman|ponytail|crazyharibo|cashflow|\bfeed\b|\btrend|research/i;

export function checkKitModuleSource(fileLabel, src) {
  const fails = [];
  const lines = src.split('\n');
  if (!lines[0] || !lines[0].includes('PROTOTYPE - NOT FOR PRODUCTION')) {
    fails.push(`${fileLabel}: line 1 must start with // PROTOTYPE - NOT FOR PRODUCTION`);
  }
  const shipped = lines.filter((l) => !l.includes('PROTOTYPE - NOT FOR PRODUCTION')).join('\n');
  const m = UPLOAD_BANNED_RE.exec(shipped);
  if (m) {
    fails.push(`${fileLabel}: contains banned upload word "${m[0]}"`);
  }
  if (/^(?:export\s+)?(?:const|let|var)\s+[^=\n]*=\s*new\s+THREE\./m.test(shipped)) {
    fails.push(`${fileLabel}: touches THREE at module top level`);
  }
  for (const f of lintSource(src, fileLabel)) {
    if (f.level === 'FAIL') fails.push(`${fileLabel}:${f.line} lint ${f.rule}: ${f.msg}`);
  }
  return fails;
}

export function checkCraftRuleFile(text) {
  const fails = [];
  if (/^---\s*\n[\s\S]*?^paths:/m.test(text)) {
    fails.push('.claude/rules/aaa-craft-kit.md must NOT have paths: frontmatter (must load unconditionally)');
  }
  for (const needle of ['tools/kit/render-preset.js', 'tools/kit/fx-juice.js', 'tools/kit/hud-tactile.js', 'tools/kit/audio-synth.js', 'tools/ui-lint.mjs', '[STUDIO RULE]']) {
    if (!text.includes(needle)) fails.push(`.claude/rules/aaa-craft-kit.md missing reference to ${needle}`);
  }
  return fails;
}

export function checkCraftHooks(settingsObj) {
  const fails = [];
  const hooks = settingsObj && settingsObj.hooks;
  if (!hooks) return ['.claude/settings.json has no hooks block'];
  for (const ev of ['SessionStart', 'SubagentStart']) {
    const raw = JSON.stringify(hooks[ev] || []);
    if (!/aaa-craft-kit\.md|tools\/kit\//.test(raw)) {
      fails.push(`.claude/settings.json hooks.${ev} must reference .claude/rules/aaa-craft-kit.md or tools/kit/`);
    }
  }
  return fails;
}

function runSelfTest() {
  // 1. Kit module checker rejects missing header, banned upload word, top-level THREE, and class shadow bug.
  assert.ok(checkKitModuleSource('bad.js', 'export const x = 1;\n').some((e) => /PROTOTYPE/.test(e)));
  assert.ok(checkKitModuleSource('bad.js', '// PROTOTYPE - NOT FOR PRODUCTION\n// claude helper\nexport const x = 1;\n').some((e) => /banned upload word/.test(e)));
  assert.ok(checkKitModuleSource('bad.js', '// PROTOTYPE - NOT FOR PRODUCTION\nconst v = new THREE.Vector3();\n').some((e) => /top level/.test(e)));
  assert.ok(checkKitModuleSource('bad.js', '// PROTOTYPE - NOT FOR PRODUCTION\nclass A {\n  constructor(){ this.step = 0; }\n  step() {}\n}\n').some((e) => /shadow/.test(e)));
  assert.deepEqual(checkKitModuleSource('good.js', '// PROTOTYPE - NOT FOR PRODUCTION\nexport function ok(THREE) { return new THREE.Vector3(); }\n'), []);

  // 2. Rule checker rejects paths: frontmatter and missing kit file references.
  assert.ok(checkCraftRuleFile('---\npaths:\n  - "prototypes/**"\n---\n[STUDIO RULE]').length >= 2);
  const goodRule = '# Rule\n[STUDIO RULE] tools/kit/render-preset.js tools/kit/fx-juice.js tools/kit/hud-tactile.js tools/kit/audio-synth.js tools/ui-lint.mjs';
  assert.deepEqual(checkCraftRuleFile(goodRule), []);

  // 3. Hook checker rejects missing SessionStart / SubagentStart references.
  assert.equal(checkCraftHooks({ hooks: { SessionStart: ['only seen'] } }).length, 2);
  assert.deepEqual(checkCraftHooks({ hooks: { SessionStart: ['aaa-craft-kit.md'], SubagentStart: ['tools/kit/'] } }), []);

  console.log('ok: check-aaa-craft self-test passed');
}

function runRepoChecks(gameDirs) {
  const fails = [];
  const read = (rel) => {
    const p = path.join(ROOT, rel);
    if (!fs.existsSync(p)) { fails.push(`missing required file: ${rel}`); return ''; }
    return fs.readFileSync(p, 'utf8');
  };

  for (const name of SHARED_KIT_FILES) {
    const rel = path.join('tools', 'kit', name);
    const src = read(rel);
    if (src) fails.push(...checkKitModuleSource(rel, src));
  }

  for (const tool of ['tools/ui-lint.mjs', 'tools/optimize-assets.sh']) {
    if (!fs.existsSync(path.join(ROOT, tool))) fails.push(`missing required tool: ${tool}`);
  }

  const ruleText = read('.claude/rules/aaa-craft-kit.md');
  if (ruleText) fails.push(...checkCraftRuleFile(ruleText));

  const settingsRaw = read('.claude/settings.json');
  if (settingsRaw) {
    try { fails.push(...checkCraftHooks(JSON.parse(settingsRaw))); }
    catch (e) { fails.push(`.claude/settings.json invalid JSON: ${e.message}`); }
  }

  const claudeMd = read('CLAUDE.md');
  if (claudeMd && !/aaa-craft-kit\.md/.test(claudeMd)) fails.push('CLAUDE.md must reference .claude/rules/aaa-craft-kit.md');
  const astrocadeMd = read('ASTROCADE.md');
  if (astrocadeMd) {
    if (!/tools\/kit\//.test(astrocadeMd)) fails.push('ASTROCADE.md must reference tools/kit/');
    const lineCount = astrocadeMd.split('\n').length;
    if (lineCount > 150) fails.push(`ASTROCADE.md exceeds 150-line budget (${lineCount} lines)`);
  }
  const prTpl = read('.github/PULL_REQUEST_TEMPLATE.md');
  if (prTpl && !/ui-lint\.mjs|aaa-craft-kit\.md/.test(prTpl)) {
    fails.push('.github/PULL_REQUEST_TEMPLATE.md must include AAA Craft Kit / ui-lint check');
  }

  // Verify any changed game copying a kit module keeps it byte-identical.
  for (const rawDir of gameDirs) {
    const d = path.join(ROOT, rawDir.replace(/\/+$/, ''));
    if (!fs.existsSync(d)) continue;
    for (const name of SHARED_KIT_FILES) {
      const copy = path.join(d, name);
      if (!fs.existsSync(copy)) continue;
      const canon = fs.readFileSync(path.join(ROOT, 'tools', 'kit', name));
      const actual = fs.readFileSync(copy);
      if (!canon.equals(actual)) {
        fails.push(`${path.relative(ROOT, copy)} differs from tools/kit/${name} (copy verbatim)`);
      }
    }
  }

  if (fails.length) {
    for (const f of fails) console.log(`FAIL aaa-craft ${f}`);
    process.exit(1);
  }
  console.log('ok: aaa-craft verified');
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname);
if (isMain) {
  const args = process.argv.slice(2);
  if (args.includes('--self-test')) runSelfTest();
  else runRepoChecks(args.filter((a) => !a.startsWith('--')));
}
