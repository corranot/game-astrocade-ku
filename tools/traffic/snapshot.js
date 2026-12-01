#!/usr/bin/env node
// Traffic snapshot: total plays, likes, comments and remixes of every public Astrocade game we can see as a
// guest, so windowed numbers (daily, weekly, monthly) can be computed by diffing two snapshots.
// Sources (public, guest, one request per DELAY_MS):
//   1. every home row (tools/row-crawl.js) to discover games and creators;
//   2. the public profile of every known creator (GET /v3/games?view=profile&username=&pageSize=100).
// Known creators are kept in <dir>/creators.json so a game that leaves the rows is still tracked.
// Usage: node tools/traffic/snapshot.js <dataDir>        -> writes <dataDir>/snapshots/<UTC>.json.gz + meta.json
//        node tools/traffic/snapshot.js --selftest       -> no network
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const crypto = require('crypto');
const { row } = require('../row-crawl.js');

const DELAY_MS = 500;
const MIN_CREATOR_PLAYS = 20000; // creators below this are dropped unless seen in a row this run
const MIN_GAME_PLAYS = 2000;     // smaller games from profiles are skipped (keeps the data branch small)
const KEEP_DAYS = 35;            // older snapshots are deleted, except one per week
const ALWAYS = ['Larisha'];
const ROWS = ['recommended_for_you', 'trending', 'top_picks', 'action', 'adventure', 'arcade', 'cooking', 'farm',
  'horror', 'meme', 'platformer', 'puzzle', 'rhythm', 'simulation', 'sports', 'survival', 'tactics', 'zen',
  'incremental', 'creative', 'educational', 'merge', 'chat', 'toys'];
// The "Multiple Players" jam row (local multiplayer). Larisha publishes Jelly Bump Party only once this row is no
// longer filled by one creator (standardcombo), so its creator mix is recorded every run, even while it is empty.
const MP_ROWS = ['game_jam_local_multiplayer', 'local_multiplayer'];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const readJson = (f, d) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return d; } };

/** One creator's public games, all pages. */
async function profile(guest, username) {
  const games = [];
  let tok = null;
  for (let i = 0; i < 20; i++) {
    await sleep(DELAY_MS);
    const u = `https://astrocade-api-prod.com/v3/games?view=profile&pageSize=100&username=${encodeURIComponent(username)}` +
      (tok ? `&paginationToken=${encodeURIComponent(tok)}` : '');
    const r = await fetch(u, { headers: { authorization: guest, 'x-guest-id': guest, origin: 'https://www.astrocade.com' } });
    if (!r.ok) throw new Error(`profile ${username}: HTTP ${r.status}`);
    const j = await r.json();
    games.push(...(j.games || []));
    tok = j.paginationToken;
    if (!tok || !(j.games || []).length) break;
  }
  return games;
}

/** Folds one API game object into the snapshot and meta tables. */
function add(snap, meta, g, always) {
  // `draft` is also true for a public game with unsaved edits (Draw It Alive), so only isPublic decides.
  if (!g || !g.gameId || g.isPublic === false) return;
  if (g.username) snap.c[g.username] = [g.ownerTotalPlays || 0, g.ownerFollowerCount || 0];
  if (!always && (g.plays || 0) < MIN_GAME_PLAYS && g.username !== ALWAYS[0]) return;
  snap.g[g.gameId] = [g.plays || 0, g.likeCount || 0, g.commentsCount || 0, g.remixCount || 0];
  meta[g.gameId] = { t: g.title, u: g.username, r: g.isRemix ? 1 : 0, c: g.firstPublishedTimestamp || g.createdAt || 0 };
}

/** Game ids and creator mix from a server-rendered category page (cards carry alt="<title> by <creator>"). */
function categoryPage(html) {
  const ids = [...new Set([...html.matchAll(/href="\/games\/[^"\/]+\/([0-9A-Z]{26})"/g)].map((m) => m[1]))];
  const mix = {};
  for (const k of new Set([...html.matchAll(/alt="([^"]+?) by ([^"]+?)"/g)].map((m) => m[1] + '\u0000' + m[2]))) {
    const u = k.split('\u0000')[1]; mix[u] = (mix[u] || 0) + 1;
  }
  return { ids, mix };
}

/** Deletes snapshots older than KEEP_DAYS, keeping the first one of each ISO week for long trends. */
function prune(sd, now) {
  const weeks = new Set();
  for (const f of fs.readdirSync(sd).filter((x) => x.endsWith('.json.gz')).sort()) {
    const t = Date.parse(f.slice(0, 10) + 'T' + f.slice(11, 13) + ':00:00Z');
    if (now - t < KEEP_DAYS * 864e5) continue;
    const wk = Math.floor(t / (7 * 864e5));
    if (weeks.has(wk)) fs.unlinkSync(path.join(sd, f)); else weeks.add(wk);
  }
}

async function main(dir) {
  fs.mkdirSync(path.join(dir, 'snapshots'), { recursive: true });
  const guest = 'guest-' + crypto.randomUUID();
  const meta = readJson(path.join(dir, 'meta.json'), {});
  const known = readJson(path.join(dir, 'creators.json'), []);
  const snap = { t: Date.now(), g: {}, c: {}, rows: {} };

  const seen = new Set(ALWAYS);
  for (const cat of ROWS) {
    try {
      const r = await row(guest, cat);
      snap.rows[cat] = r.ids;
      for (const id of r.ids) { add(snap, meta, r.games[id], true); seen.add(r.games[id].username); }
    } catch (e) { console.error('row', cat, e.message); }
  }
  snap.mp = { at: snap.t, rows: {} };
  for (const cat of MP_ROWS) {
    try {
      const r = await row(guest, cat);
      const mix = {};
      for (const id of r.ids) { const u = r.games[id].username || '?'; mix[u] = (mix[u] || 0) + 1; add(snap, meta, r.games[id], true); }
      if (!r.ids.length) { // the feed API serves this row empty to guests; the category page renders it server-side
        await sleep(DELAY_MS);
        const page = await fetch(`https://www.astrocade.com/category/${cat}`);
        const p = categoryPage(await page.text());
        snap.mp.rows[cat] = { label: r.label, games: p.ids.length, mix: p.mix, source: 'page' };
        continue;
      }
      snap.mp.rows[cat] = { label: r.label, games: r.ids.length, mix };
    } catch (e) { console.error('mp row', cat, e.message); }
  }
  const creators = [...new Set([...known, ...seen])].filter(Boolean);
  let fails = 0;
  for (const u of creators) {
    try { for (const g of await profile(guest, u)) add(snap, meta, g); } catch (e) { fails++; console.error(e.message); }
  }
  if (fails > creators.length / 4) throw new Error(`too many profile failures: ${fails}/${creators.length}`);

  const keep = creators.filter((u) => seen.has(u) || (snap.c[u] && snap.c[u][0] >= MIN_CREATOR_PLAYS)).sort();
  const stamp = new Date(snap.t).toISOString().slice(0, 13).replace(/:/g, '');
  fs.writeFileSync(path.join(dir, 'snapshots', stamp + '.json.gz'), zlib.gzipSync(JSON.stringify(snap)));
  for (const id of Object.keys(meta)) if (!snap.g[id]) delete meta[id];
  fs.writeFileSync(path.join(dir, 'meta.json'), JSON.stringify(meta));
  prune(path.join(dir, 'snapshots'), snap.t);
  fs.writeFileSync(path.join(dir, 'creators.json'), JSON.stringify(keep, null, 0));
  console.log(`snapshot ${stamp}: ${Object.keys(snap.g).length} games, ${keep.length} creators kept, ${fails} profile failures`);
}

if (process.argv[2] === '--selftest') {
  const s = { g: {}, c: {} }, m = {};
  add(s, m, { gameId: 'a', plays: 5000, likeCount: 1, username: 'x', ownerTotalPlays: 9, isPublic: true });
  add(s, m, { gameId: 'b', plays: 5, isPublic: false });
  add(s, m, { gameId: 'c', plays: 5, username: 'y' });
  add(s, m, { gameId: 'd', plays: 5, username: 'Larisha' });
  if (!s.g.a || s.g.b || s.g.c || !s.g.d || !s.c.y || s.c.x[0] !== 9 || m.a.u !== 'x') throw new Error('add failed');
  const cp = categoryPage('<a href="/games/x-party/01M7934930B8FCCGT166XAW8QD"><img alt="X Party by standardcombo"></a>' +
    '<a href="/games/x-party/01M7934930B8FCCGT166XAW8QD"><img alt="X Party by standardcombo"></a><a href="/games/y/01M7RSPPZ1AWJ17X45VNS504G8"><img alt="Y by Larisha"></a>');
  if (cp.ids.length !== 2 || cp.mix.standardcombo !== 1 || cp.mix.Larisha !== 1) throw new Error('categoryPage failed ' + JSON.stringify(cp));
  console.log('selftest ok');
} else if (require.main === module) {
  main(process.argv[2] || 'traffic-data').catch((e) => { console.error(e); process.exit(1); });
}
module.exports = { add, categoryPage, profile };
