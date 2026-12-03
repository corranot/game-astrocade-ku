#!/usr/bin/env node
// Alias kept for old references: the one UI lint gate is tools/ui-lint.js (same thresholds everywhere).
// Maps the old flags (--out <dir>, --sizes a,b, --langs a,b) to ui-lint.js and passes its exit code through.
// Usage: node tools/ui-lint.mjs --self-test | prototypes/<game> [--out <dir>] [--sizes ...] [--langs ...]
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const args = process.argv.slice(2), env = { ...process.env }, pos = [];
for (let i = 0; i < args.length; i++) {
  if (args[i] === '--sizes') env.SIZES = args[++i];
  else if (args[i] === '--langs') env.LANGS = args[++i];
  else if (args[i] === '--out') env.UI_LINT_OUT = args[++i];
  else pos.push(args[i]);
}
if (env.UI_LINT_OUT && pos.length === 1 && pos[0] !== '--self-test') pos.push(env.UI_LINT_OUT);
const tool = path.join(path.dirname(fileURLToPath(import.meta.url)), 'ui-lint.js');
process.exit(spawnSync(process.execPath, [tool, ...pos], { stdio: 'inherit', env }).status ?? 1);
