#!/usr/bin/env node
// Deterministic zero-conflict lesson merger & drop-in compiler for docs/lessons/ and docs/lessons-log.md.
// Eliminates the #1 cause of DIRTY PRs across parallel threads (concurrent tail appends to docs/lessons-log.md).
//
// Subcommands:
//   node tools/lessons-merge.mjs --self-test
//   node tools/lessons-merge.mjs --rollup [lessonsDir] [logPath]
//   node tools/lessons-merge.mjs --resolve-conflict <path>
//   node tools/lessons-merge.mjs --resolve-scoreboard <path>
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const ENTRY_RE = /(?:^|\n)(\d+)\.\s+/g;

/** Finds the highest top-level numbered lesson in markdown text. */
export function maxLessonNumber(text) {
  let max = 0;
  const re = /^(\d+)\.\s+/gm;
  let m;
  while ((m = re.exec(text))) {
    const n = parseInt(m[1], 10);
    if (n > max) max = n;
  }
  return max;
}

/** Splits a chunk of append-only numbered lessons into individual lesson blocks. Returns null if non-lesson text found. */
export function parseLessonBlocks(chunk) {
  const trimmed = chunk.trim();
  if (!trimmed) return [];
  if (!/^\d+\.\s+/.test(trimmed)) return null;
  const lines = trimmed.split('\n');
  const blocks = [];
  let cur = null;
  for (const line of lines) {
    const m = /^(\d+)\.\s+(.*)$/.exec(line);
    if (m) {
      if (cur) blocks.push(cur);
      cur = { num: parseInt(m[1], 10), firstLine: m[2], rest: [] };
    } else if (cur) {
      cur.rest.push(line);
    } else {
      return null;
    }
  }
  if (cur) blocks.push(cur);
  return blocks;
}

function titleFingerprint(block) {
  const m = /\*\*([^*]{8,})\*\*/.exec(block.firstLine);
  return (m ? m[1] : block.firstLine).toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
}

function formatBlock(block, newNum) {
  const head = `${newNum}. ${block.firstLine}`;
  const tail = block.rest.join('\n').replace(/\s+$/, '');
  return tail ? `${head}\n${tail}` : head;
}

/**
 * Resolves standard git conflict markers in docs/lessons-log.md when every conflict block consists solely of
 * append-only numbered lessons. Always preserves the `main` side's canonical numbering and renumbers the PR branch's
 * lessons sequentially after it (deduplicating identical bold titles). Returns { ok, text, added, reason }.
 */
export function resolveLessonsConflictText(rawText) {
  const conflictRe = /^<<<<<<< ([^\n]*)\n([\s\S]*?)^=======\n([\s\S]*?)^>>>>>>> ([^\n]*)\n?/gm;
  const matches = [...rawText.matchAll(conflictRe)];
  if (!matches.length) {
    return { ok: true, text: rawText, added: 0, reason: 'no conflicts' };
  }

  // Ensure every conflict sits at/near the end and contains only pure numbered lesson entries.
  let out = '';
  let lastIdx = 0;
  let runningMax = 0;
  let totalRenumbered = 0;

  for (const m of matches) {
    const prefix = rawText.slice(lastIdx, m.index);
    out += prefix;
    runningMax = Math.max(runningMax, maxLessonNumber(out));

    const oursLabel = m[1].trim();
    const oursBody = m[2];
    const theirsBody = m[3];
    const theirsLabel = m[4].trim();

    const oursBlocks = parseLessonBlocks(oursBody);
    const theirsBlocks = parseLessonBlocks(theirsBody);
    if (oursBlocks === null || theirsBlocks === null) {
      return { ok: false, text: rawText, added: 0, reason: 'non-append or mid-paragraph conflict; refusing to guess' };
    }

    // Decide which side is canonical `main` so main's already-merged lesson numbers NEVER shift.
    const theirsIsMain = /\bmain\b/.test(theirsLabel) && !/\bmain\b/.test(oursLabel);
    const canonicalBlocks = theirsIsMain ? theirsBlocks : oursBlocks;
    const incomingBlocks = theirsIsMain ? oursBlocks : theirsBlocks;

    const seenTitles = new Set();
    // Collect existing bold titles from canonical side and preceding file tail
    for (const b of canonicalBlocks) seenTitles.add(titleFingerprint(b));

    const rendered = [];
    for (const b of canonicalBlocks) {
      runningMax = Math.max(runningMax, b.num);
      rendered.push(formatBlock(b, b.num));
    }
    for (const b of incomingBlocks) {
      const fp = titleFingerprint(b);
      if (fp && seenTitles.has(fp)) continue;
      seenTitles.add(fp);
      runningMax += 1;
      totalRenumbered += 1;
      rendered.push(formatBlock(b, runningMax));
    }

    if (out.length && !out.endsWith('\n\n')) out = out.replace(/\n*$/, '\n\n');
    out += rendered.join('\n\n') + '\n';
    lastIdx = m.index + m[0].length;
  }

  out += rawText.slice(lastIdx);
  if (/^(?:<<<<<<<|=======|>>>>>>>)/m.test(out)) {
    return { ok: false, text: rawText, added: 0, reason: 'unmatched conflict marker remained' };
  }
  return { ok: true, text: out, added: totalRenumbered, reason: 'resolved' };
}

/**
 * Resolves append-only markdown table conflicts (e.g. docs/knowledge/rsi-scoreboard.md).
 * Keeps canonical main rows first, appends unique new rows, and refuses conflicts on table headers.
 */
export function resolveScoreboardConflictText(rawText) {
  const conflictRe = /^<<<<<<< ([^\n]*)\n([\s\S]*?)^=======\n([\s\S]*?)^>>>>>>> ([^\n]*)\n?/gm;
  const matches = [...rawText.matchAll(conflictRe)];
  if (!matches.length) return { ok: true, text: rawText, added: 0, reason: 'no conflicts' };

  let out = '';
  let lastIdx = 0;
  let added = 0;

  for (const m of matches) {
    out += rawText.slice(lastIdx, m.index);
    const oursLabel = m[1].trim();
    const theirsLabel = m[4].trim();
    const theirsIsMain = /\bmain\b/.test(theirsLabel) && !/\bmain\b/.test(oursLabel);
    const canonLines = (theirsIsMain ? m[3] : m[2]).split('\n').map((l) => l.trimEnd()).filter(Boolean);
    const incLines = (theirsIsMain ? m[2] : m[3]).split('\n').map((l) => l.trimEnd()).filter(Boolean);

    const isDataRow = (l) => l.startsWith('|') && l.endsWith('|') && !/^\|\s*-+/.test(l) && !/^\|\s*Date\s*\|/i.test(l);
    if (!canonLines.every(isDataRow) || !incLines.every(isDataRow)) {
      return { ok: false, text: rawText, added: 0, reason: 'conflict touches non-row or header lines' };
    }

    const norm = (l) => l.replace(/\s+/g, ' ').trim();
    const seen = new Set(canonLines.map(norm));
    const merged = [...canonLines];
    for (const row of incLines) {
      if (!seen.has(norm(row))) {
        seen.add(norm(row));
        merged.push(row);
        added++;
      }
    }
    if (out.length && !out.endsWith('\n')) out += '\n';
    out += merged.join('\n') + '\n';
    lastIdx = m.index + m[0].length;
  }

  out += rawText.slice(lastIdx);
  if (/^(?:<<<<<<<|=======|>>>>>>>)/m.test(out)) {
    return { ok: false, text: rawText, added: 0, reason: 'unmatched conflict marker remained' };
  }
  return { ok: true, text: out, added, reason: 'resolved' };
}

/**
 * Rolls up drop-in lesson files from docs/lessons/*.md (excluding README.md) into docs/lessons-log.md
 * sequentially and removes the processed drop-in files.
 */
export function rollupDropIns(lessonsDir, logPath) {
  if (!fs.existsSync(lessonsDir) || !fs.existsSync(logPath)) {
    return { count: 0, numbers: [] };
  }
  const files = fs.readdirSync(lessonsDir)
    .filter((f) => f.endsWith('.md') && f.toLowerCase() !== 'readme.md')
    .sort();
  if (!files.length) return { count: 0, numbers: [] };

  let logText = fs.readFileSync(logPath, 'utf8');
  let nextNum = maxLessonNumber(logText);
  const existingTitles = new Set();
  for (const m of logText.matchAll(/^\d+\.\s+(.*)$/gm)) {
    const bm = /\*\*([^*]{8,})\*\*/.exec(m[1]);
    existingTitles.add((bm ? bm[1] : m[1]).toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim());
  }

  const appended = [];
  const numbers = [];
  for (const f of files) {
    const abs = path.join(lessonsDir, f);
    const body = fs.readFileSync(abs, 'utf8').trim();
    if (!body) { fs.unlinkSync(abs); continue; }
    // Strip optional leading number or markdown heading so drop-in stays clean
    const cleaned = body.replace(/^#+\s+/, '').replace(/^\d+\.\s+/, '');
    const firstLine = cleaned.split('\n')[0];
    const bm = /\*\*([^*]{8,})\*\*/.exec(firstLine);
    const fp = (bm ? bm[1] : firstLine).toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
    if (fp && existingTitles.has(fp)) {
      fs.unlinkSync(abs);
      continue;
    }
    existingTitles.add(fp);
    nextNum += 1;
    numbers.push(nextNum);
    const indented = cleaned.split('\n').map((ln, idx) => (idx === 0 ? `${nextNum}. ${ln}` : (ln.trim() ? `    ${ln.trimStart()}` : ''))).join('\n');
    appended.push(indented);
    fs.unlinkSync(abs);
  }

  if (appended.length) {
    logText = logText.replace(/\n*$/, '\n\n') + appended.join('\n\n') + '\n';
    fs.writeFileSync(logPath, logText, 'utf8');
  }
  return { count: appended.length, numbers };
}

function runSelfTest() {
  // 1. PR on HEAD vs origin/main: main keeps 232 & 233, PR lesson renumbered to 234.
  const conflict = [
    '231. **Older lesson** (3 Dec).',
    '    Body.',
    '',
    '<<<<<<< HEAD',
    '232. **PR lesson about potato perf** (4 Dec).',
    '    *Rule:* keep 60 fps.',
    '=======',
    '232. **Main lesson A** (4 Dec).',
    '    *Rule:* A.',
    '',
    '233. **Main lesson B** (4 Dec).',
    '    *Rule:* B.',
    '>>>>>>> origin/main',
    '',
  ].join('\n');
  const res = resolveLessonsConflictText(conflict);
  assert.equal(res.ok, true, res.reason);
  assert.equal(res.added, 1);
  assert.match(res.text, /232\. \*\*Main lesson A\*\*/);
  assert.match(res.text, /233\. \*\*Main lesson B\*\*/);
  assert.match(res.text, /234\. \*\*PR lesson about potato perf\*\*/);
  assert.ok(!/<<<<<<|======|>>>>>>/.test(res.text));

  // 2. Duplicate bold title is skipped rather than duplicated.
  const dup = [
    '231. **Base** (3 Dec).',
    '<<<<<<< HEAD',
    '232. **Main lesson A** (4 Dec).',
    '=======',
    '232. **Main lesson A** (4 Dec).',
    '>>>>>>> origin/main',
    '',
  ].join('\n');
  const dupRes = resolveLessonsConflictText(dup);
  assert.equal(dupRes.ok, true);
  assert.equal(dupRes.added, 0);
  assert.equal((dupRes.text.match(/Main lesson A/g) || []).length, 1);

  // 3. Mid-paragraph non-append conflict MUST be refused safely.
  const mid = [
    '231. **Base**',
    '<<<<<<< HEAD',
    '    edited middle line A',
    '=======',
    '    edited middle line B',
    '>>>>>>> origin/main',
  ].join('\n');
  assert.equal(resolveLessonsConflictText(mid).ok, false);

  // 4. Scoreboard append-only table conflict keeps main rows + unique PR rows, refuses header conflicts.
  const sb = [
    '| Date | Root cause | Improvement | PR | Baseline | +1 day | +3 days | Verdict |',
    '|---|---|---|---|---|---|---|---|',
    '<<<<<<< HEAD',
    '| 2026-12-04 | Cause PR | Fix PR | #615 | 4 | | | pending |',
    '=======',
    '| 2026-12-04 | Cause Main | Fix Main | #614 | 2 | | | pending |',
    '>>>>>>> origin/main',
  ].join('\n');
  const sbRes = resolveScoreboardConflictText(sb);
  assert.equal(sbRes.ok, true);
  assert.equal(sbRes.added, 1);
  assert.ok(sbRes.text.indexOf('Cause Main') < sbRes.text.indexOf('Cause PR'));

  const badSb = '<<<<<<< HEAD\n| Date | Wrong |\n=======\n| Date | Right |\n>>>>>>> origin/main\n';
  assert.equal(resolveScoreboardConflictText(badSb).ok, false);

  // 5. Drop-in rollup sequentially appends and removes processed files while preserving README.md.
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'lessons-'));
  try {
    const dropDir = path.join(dir, 'lessons');
    fs.mkdirSync(dropDir);
    const logPath = path.join(dir, 'lessons-log.md');
    fs.writeFileSync(logPath, '233. **Existing lesson** (4 Dec).\n    Details.\n');
    fs.writeFileSync(path.join(dropDir, 'README.md'), '# Drop-in lessons\n');
    fs.writeFileSync(path.join(dropDir, '2026-12-04-alpha.md'), '**Alpha zero conflict** (4 Dec).\n*Rule:* drop files here.\n');
    fs.writeFileSync(path.join(dropDir, '2026-12-04-beta.md'), '999. **Beta second** (4 Dec).\n*Rule:* auto numbered.\n');
    const rolled = rollupDropIns(dropDir, logPath);
    assert.deepEqual(rolled, { count: 2, numbers: [234, 235] });
    const updated = fs.readFileSync(logPath, 'utf8');
    assert.match(updated, /234\. \*\*Alpha zero conflict\*\*/);
    assert.match(updated, /235\. \*\*Beta second\*\*/);
    assert.deepEqual(fs.readdirSync(dropDir), ['README.md']);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }

  console.log('ok: lessons-merge self-test passed');
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname);
if (isMain) {
  const args = process.argv.slice(2);
  if (args.includes('--self-test')) {
    runSelfTest();
  } else if (args[0] === '--rollup') {
    const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
    const lessonsDir = path.resolve(args[1] || path.join(root, 'docs', 'lessons'));
    const logPath = path.resolve(args[2] || path.join(root, 'docs', 'lessons-log.md'));
    const r = rollupDropIns(lessonsDir, logPath);
    console.log(`ok: rolled up ${r.count} drop-in lesson(s)${r.numbers.length ? ` (#${r.numbers.join(', #')})` : ''}`);
  } else if (args[0] === '--resolve-conflict' && args[1]) {
    const file = path.resolve(args[1]);
    const raw = fs.readFileSync(file, 'utf8');
    const res = resolveLessonsConflictText(raw);
    if (!res.ok) {
      console.error(`FAIL lessons-merge: ${res.reason}`);
      process.exit(2);
    }
    fs.writeFileSync(file, res.text, 'utf8');
    console.log(`ok: resolved ${args[1]} (${res.added} renumbered)`);
  } else if (args[0] === '--resolve-scoreboard' && args[1]) {
    const file = path.resolve(args[1]);
    const raw = fs.readFileSync(file, 'utf8');
    const res = resolveScoreboardConflictText(raw);
    if (!res.ok) {
      console.error(`FAIL lessons-merge scoreboard: ${res.reason}`);
      process.exit(2);
    }
    fs.writeFileSync(file, res.text, 'utf8');
    console.log(`ok: resolved ${args[1]} (+${res.added} rows)`);
  } else {
    console.error('Usage: node tools/lessons-merge.mjs --self-test | --rollup [dir] [log] | --resolve-conflict <file> | --resolve-scoreboard <file>');
    process.exit(2);
  }
}
