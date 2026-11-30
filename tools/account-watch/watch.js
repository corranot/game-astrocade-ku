#!/usr/bin/env node
/**
 * Account watch: diff one list_my_games result against the previous snapshot.
 *
 * Usage: node tools/account-watch/watch.js <list_my_games.json> [stateDir]
 *   stateDir defaults to /mnt/project-files/account-snapshots/
 *
 * Appends a compact snapshot line to <stateDir>/<UTC date>.jsonl, keeps
 * per-game streak state in <stateDir>/state.json, and prints JSON:
 *   { ts, games, total, events: [{type, id, title, ...}] }
 * Event types: new_game, removed_game, visibility, review_status,
 *   edits_pending_90m (public game with unpublished_edits true >= 90 min;
 *   caller checks list_versions to tell a stuck publish from a plain draft),
 *   spike (hour gain >= 3x the game's average hourly gain and >= 300),
 *   stalled (game that gained >= 50/h on average gained 0 for >= 3 h),
 *   account_swing (account hourly gain off by >= 50% from its 6 h average).
 * Observations only; the caller decides what to report.
 */
'use strict';
const fs = require('fs');
const path = require('path');

const CFG = {
  pendingMin: 90,
  spikeRatio: 3,
  spikeMin: 300,
  stallAvgMin: 50,
  stallHours: 3,
  swingRatio: 0.5,
  swingWindowH: 6,
};

function load(file, fallback) {
  try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch { return fallback; }
}

/** Average hourly gain of one game (or the account when id is null) over the last `hours`. */
function avgPerHour(hist, id, hours, now) {
  const old = hist.find((s) => now - s.t <= hours * 3600e3 + 600e3);
  const cur = hist[hist.length - 1];
  if (!old || old === cur) return null;
  const h = (cur.t - old.t) / 3600e3;
  const v = (s) => (id ? (s.p[id] ?? null) : s.total);
  if (v(old) == null || v(cur) == null || h < 0.5) return null;
  return (v(cur) - v(old)) / h;
}

function main() {
  const [input, dirArg] = process.argv.slice(2);
  const dir = dirArg || '/mnt/project-files/account-snapshots/';
  fs.mkdirSync(dir, { recursive: true });
  const raw = load(input, null);
  if (!raw || !Array.isArray(raw.games)) throw new Error('input is not a list_my_games result');
  const now = Date.now();
  const ts = new Date(now).toISOString();
  const games = {};
  for (const g of raw.games) {
    games[g.game_id] = { title: g.title, vis: g.visibility, ue: !!g.unpublished_edits, rs: g.review_status, plays: g.plays };
  }
  const total = Object.values(games).reduce((a, g) => a + (g.plays || 0), 0);

  const statePath = path.join(dir, 'state.json');
  const state = load(statePath, { games: {}, hist: [] });
  const prev = state.games;
  const first = Object.keys(prev).length === 0;
  const events = [];
  const ev = (type, id, extra) => events.push({ type, id, title: (games[id] || prev[id] || {}).title, ...extra });

  // Short history (48 h) of plays for rate checks.
  const p = {};
  for (const [id, g] of Object.entries(games)) p[id] = g.plays;
  state.hist = (state.hist || []).filter((s) => now - s.t <= 48 * 3600e3);
  state.hist.push({ t: now, total, p });

  for (const [id, g] of Object.entries(games)) {
    const o = prev[id];
    if (!o) { if (!first) ev('new_game', id, { vis: g.vis, rs: g.rs }); g.ueSince = g.ue ? now : null; continue; }
    if (o.vis !== g.vis) ev('visibility', id, { from: o.vis, to: g.vis });
    if (o.rs !== g.rs) ev('review_status', id, { from: o.rs, to: g.rs });
    g.ueSince = g.ue ? (o.ue && o.ueSince ? o.ueSince : now) : null;
    g.ueFlagged = g.ue ? !!o.ueFlagged : false;
    if (g.ue && g.vis === 'public' && !g.ueFlagged && now - g.ueSince >= CFG.pendingMin * 60e3) {
      g.ueFlagged = true;
      ev('edits_pending_90m', id, { since: new Date(g.ueSince).toISOString() });
    }
    // Rates: last hour vs the game's own 24 h average.
    const last = state.hist.length >= 2 ? state.hist[state.hist.length - 2] : null;
    // Normalised to per hour, so a missed run does not read as a spike.
    const gapH = last ? Math.max(1, (now - last.t) / 3600e3) : 1;
    const hourGain = last && last.p[id] != null ? Math.round((g.plays - last.p[id]) / gapH) : null;
    const avg = avgPerHour(state.hist, id, 24, now);
    g.spiked = !!o.spiked;
    if (hourGain != null && avg != null && avg > 0) {
      const isSpike = hourGain >= CFG.spikeMin && hourGain >= CFG.spikeRatio * avg;
      if (isSpike && !o.spiked) ev('spike', id, { hourGain, avgPerHour: Math.round(avg) });
      g.spiked = isSpike;
    }
    const stall = avgPerHour(state.hist, id, CFG.stallHours, now);
    const avg24 = avg;
    const isStall = stall === 0 && avg24 != null && avg24 >= CFG.stallAvgMin / 2 && (o.avg24 ?? avg24) >= CFG.stallAvgMin;
    if (isStall && !o.stalled) ev('stalled', id, { hours: CFG.stallHours, avgPerHour: Math.round(o.avg24 ?? avg24) });
    g.stalled = isStall;
    g.avg24 = avg24 != null ? Math.round(avg24) : o.avg24;
  }
  for (const id of Object.keys(prev)) if (!games[id]) ev('removed_game', id, {});

  const accHour = avgPerHour(state.hist, null, 1, now);
  const accAvg = avgPerHour(state.hist, null, CFG.swingWindowH, now);
  const swing = accHour != null && accAvg && Math.abs(accHour - accAvg) / accAvg >= CFG.swingRatio;
  if (swing && !state.swing) events.push({ type: 'account_swing', hourGain: Math.round(accHour), avgPerHour: Math.round(accAvg) });
  state.swing = !!swing;

  state.games = games;
  fs.writeFileSync(statePath, JSON.stringify(state));
  const line = { ts, games: Object.entries(games).map(([id, g]) => [id, g.title, g.vis, g.ue, g.rs, g.plays]) };
  fs.appendFileSync(path.join(dir, ts.slice(0, 10) + '.jsonl'), JSON.stringify(line) + '\n');
  process.stdout.write(JSON.stringify({ ts, games: Object.keys(games).length, total, first, events }, null, 1) + '\n');
}

main();
