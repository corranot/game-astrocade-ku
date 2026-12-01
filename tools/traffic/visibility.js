#!/usr/bin/env node
// Daily visibility of the owner's games on the Astrocade WEB and APP (android, ios), read as fresh guests.
// The app runs its own recommender, split per guest over several experiments (playbook §16), and one seed is
// noise, so each platform x device language gets GUESTS fresh guests with random seeds. Every home row (up to
// PAGES pages) and the swipe feed (FEED_PAGES pages) are read; each appearance of one of the owner's games is
// stored with its row, position, language and the recsys arm (expName/expGroup) that served it.
// Usage: node tools/traffic/visibility.js <dataDir> [owner]  -> <dataDir>/visibility/<UTC date>.json.gz
//                                                              + <dataDir>/board/visibility.json (one row per game)
//        node tools/traffic/visibility.js --selftest          -> no network
// Env: VIS_GUESTS (5), VIS_LANGS (en,id,fr), VIS_PLATS (web,android,ios), VIS_FORCE=1 (run even if <20 h old).
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const crypto = require('crypto');
const { profile } = require('./snapshot.js');

const DELAY_MS = 350;      // per platform stream; the three platforms run side by side
const PAGES = 2;           // gallery pages per row (web 50 per page; app special rows 10-13, theme rows 40-80)
const FEED_PAGES = 2;      // swipe feed pages (20 cards each)
const MIN_GAP_H = 20;      // daily: skip when the last run is younger than this (the workflow runs every 6 h)
const GUESTS = +(process.env.VIS_GUESTS || 5);
const LANGS = (process.env.VIS_LANGS || 'en,id,fr').split(',');
const PLATS = (process.env.VIS_PLATS || 'web,android,ios').split(',');
const COUNTRY = { en: 'US', id: 'ID', fr: 'FR', es: 'ES', ar: 'SA' };
const ROWS = ['recommended_for_you', 'trending', 'top_picks', 'action', 'adventure', 'arcade', 'cooking', 'farm',
  'horror', 'meme', 'platformer', 'puzzle', 'rhythm', 'simulation', 'sports', 'survival', 'tactics', 'zen',
  'incremental', 'creative', 'educational', 'merge', 'chat', 'toys'];
const enc = (o) => Buffer.from(JSON.stringify(o)).toString('base64');
const dec = (s) => JSON.parse(Buffer.from(s, 'base64').toString());
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function headers(guest, plat, lang) {
  return { 'x-guest-id': guest, authorization: guest, 'client-device-language': lang, 'user-country': COUNTRY[lang] || 'US',
    'user-timezone': 'UTC', 'user-day-n': '0', 'x-app-platform': plat, 'content-type': 'application/json', origin: 'https://www.astrocade.com' };
}

async function post(url, h, body) {
  for (let i = 0; i < 3; i++) {
    await sleep(DELAY_MS * (i + 1));
    try {
      const r = await fetch(url, { method: 'POST', headers: h, body: JSON.stringify(body) });
      if (r.ok) return r.json();
      if (r.status < 500 && r.status !== 429) return {};
    } catch { /* retry */ }
  }
  return {};
}

/** One row for one guest: game ids in served order, plus the arm that served it. */
async function readRow(guest, plat, lang, cat) {
  const h = headers(guest, plat, lang), ids = [];
  let tok = { category: cat, offset: 0, algorithm_metadata: { seed: Math.floor(Math.random() * 2 ** 31) } }, arm = null;
  for (let p = 0; p < PAGES; p++) {
    const u = `https://astrocade-api-prod.com/v4/feed?filter=gallery&compactToken=1&categoryPageSize=50&category=${cat}&paginationToken=${encodeURIComponent(enc(tok))}`;
    const j = await post(u, h, { version: 1, sentAt: Date.now(), history: [] });
    if (!j.games) break; // unknown or empty row
    arm = arm || [j.expName, j.expGroup].filter(Boolean).join('/') || null;
    for (const g of j.games) if (!ids.includes(g.gameId)) ids.push(g.gameId);
    if (!j.hasMore || !j.games.length || !j.paginationToken) break;
    tok = dec(j.paginationToken);
  }
  return { ids, arm };
}

/** The swipe feed for one guest. */
async function readFeed(guest, plat, lang) {
  const h = headers(guest, plat, lang), ids = [];
  let tok = null, arm = null;
  for (let p = 0; p < FEED_PAGES; p++) {
    const u = 'https://astrocade-api-prod.com/v4/feed?filter=feed&pageSize=20' + (tok ? '&paginationToken=' + encodeURIComponent(tok) : '');
    const j = await post(u, h, { version: 1, sentAt: Date.now(), history: [] });
    if (!j.games) break;
    arm = arm || [j.expName, j.expGroup, j.algorithm].filter(Boolean).join('/') || null;
    for (const g of j.games) ids.push(g.gameId);
    tok = j.paginationToken;
    if (!tok) break;
  }
  return { ids, arm };
}

/** All reads for one platform: GUESTS fresh guests per language, every row and the feed. */
async function platform(plat, mine) {
  const reads = [];
  for (const lang of LANGS) {
    for (let i = 0; i < GUESTS; i++) {
      const guest = 'guest-' + crypto.randomUUID();
      for (const cat of [...ROWS, 'feed']) {
        const r = cat === 'feed' ? await readFeed(guest, plat, lang) : await readRow(guest, plat, lang, cat);
        if (!r.ids.length) continue;
        reads.push({ plat, lang, g: i, cat, arm: r.arm, n: r.ids.length,
          ours: r.ids.map((id, k) => (mine.has(id) ? [id, k + 1] : null)).filter(Boolean) });
      }
    }
    console.log(`${plat} ${lang}: ${reads.length} reads so far`);
  }
  return reads;
}

/**
 * One board row per game: appearances per 100 row reads and best position, web vs app, and per language.
 * `reads` = [{plat, lang, cat, arm, n, ours:[[id,pos]]}]; `games` = {id: title}.
 */
function summarize(reads, games) {
  const kind = (p) => (p === 'web' ? 'web' : 'app');
  const total = { web: { rows: 0, feed: 0 }, app: { rows: 0, feed: 0 } };
  for (const r of reads) total[kind(r.plat)][r.cat === 'feed' ? 'feed' : 'rows']++;
  const out = {};
  for (const [id, title] of Object.entries(games)) {
    out[id] = { id, title, webRows: 0, appRows: 0, webFeed: 0, appFeed: 0, webBest: null, appBest: null, rowsWeb: new Set(), rowsApp: new Set(), langs: new Set(), arms: new Set() };
  }
  for (const r of reads) for (const [id, pos] of r.ours) {
    const o = out[id]; if (!o) continue;
    const k = kind(r.plat), feed = r.cat === 'feed';
    o[k + (feed ? 'Feed' : 'Rows')]++;
    if (!feed) {
      o[k + 'Best'] = o[k + 'Best'] == null ? pos : Math.min(o[k + 'Best'], pos);
      o['rows' + (k === 'web' ? 'Web' : 'App')].add(`${r.cat}:${r.lang}`);
    }
    o.langs.add(r.lang);
    if (k === 'app' && r.arm) o.arms.add(r.arm);
  }
  const per100 = (x, n) => (n ? Math.round((1000 * x) / n) / 10 : 0);
  return Object.values(out).map((o) => ({ id: o.id, title: o.title,
    web: per100(o.webRows, total.web.rows), app: per100(o.appRows, total.app.rows),
    webFeed: per100(o.webFeed, total.web.feed), appFeed: per100(o.appFeed, total.app.feed),
    webBest: o.webBest, appBest: o.appBest, webIn: [...o.rowsWeb].sort().join(' '), appIn: [...o.rowsApp].sort().join(' '),
    langs: [...o.langs].sort().join(' '), arms: [...o.arms].sort().join(' '),
    url: 'https://www.astrocade.com/games/x/' + o.id }))
    .sort((a, b) => b.app - a.app || b.web - a.web || b.appFeed - a.appFeed || b.webFeed - a.webFeed);
}

async function main(dir, owner) {
  const board = path.join(dir, 'board', 'visibility.json');
  const vd = path.join(dir, 'visibility');
  fs.mkdirSync(vd, { recursive: true });
  fs.mkdirSync(path.dirname(board), { recursive: true });
  const last = fs.readdirSync(vd).filter((f) => f.endsWith('.json.gz')).sort().pop();
  if (last && !process.env.VIS_FORCE) {
    const t = Date.parse(last.slice(0, 13).replace(/T(\d\d)$/, 'T$1:00:00Z'));
    if (Date.now() - t < MIN_GAP_H * 3600e3) { console.log(`visibility: last run ${last} is < ${MIN_GAP_H} h old, skipped`); return; }
  }
  const guest = 'guest-' + crypto.randomUUID();
  const games = {};
  for (const g of await profile(guest, owner)) if (g.isPublic !== false) games[g.gameId] = g.title;
  const mine = new Set(Object.keys(games));
  if (!mine.size) throw new Error('no public games for ' + owner);
  const t = Date.now();
  const reads = (await Promise.all(PLATS.map((p) => platform(p, mine)))).flat();
  const rows = summarize(reads, games);
  const stamp = new Date(t).toISOString().slice(0, 13);
  fs.writeFileSync(path.join(vd, stamp + '.json.gz'), zlib.gzipSync(JSON.stringify({ t, owner, guests: GUESTS, langs: LANGS, plats: PLATS, games, reads })));
  fs.writeFileSync(board, JSON.stringify(rows.map((r) => ({ ...r, at: new Date(t).toISOString() }))));
  const seen = (k) => rows.filter((r) => r[k] > 0).length;
  console.log(`visibility ${stamp}: ${reads.length} reads, ${mine.size} games; in rows web ${seen('web')}, app ${seen('app')}; feed web ${seen('webFeed')}, app ${seen('appFeed')}`);
}

if (process.argv[2] === '--selftest') {
  const reads = [
    { plat: 'web', lang: 'en', cat: 'puzzle', arm: 'beam-web/stream', n: 50, ours: [['a', 7]] },
    { plat: 'web', lang: 'fr', cat: 'puzzle', arm: 'beam-web/stream', n: 50, ours: [['a', 3]] },
    { plat: 'android', lang: 'en', cat: 'cooking', arm: 'rebeam/x', n: 12, ours: [['b', 5]] },
    { plat: 'ios', lang: 'en', cat: 'cooking', arm: 'beam-ranker-v2/w2', n: 12, ours: [] },
    { plat: 'android', lang: 'en', cat: 'feed', arm: 'f', n: 40, ours: [['b', 2]] },
  ];
  const s = summarize(reads, { a: 'A', b: 'B', c: 'C' });
  const a = s.find((r) => r.id === 'a'), b = s.find((r) => r.id === 'b'), c = s.find((r) => r.id === 'c');
  if (a.web !== 100 || a.webBest !== 3 || a.app !== 0 || a.webIn !== 'puzzle:en puzzle:fr' || a.langs !== 'en fr') throw new Error('a wrong ' + JSON.stringify(a));
  if (b.app !== 50 || b.appFeed !== 100 || b.appBest !== 5 || b.arms !== 'f rebeam/x' || s[0].id !== 'b') throw new Error('b wrong ' + JSON.stringify(b));
  if (c.web || c.app || c.webBest !== null) throw new Error('c wrong');
  console.log('selftest ok');
} else if (require.main === module) {
  main(process.argv[2] || 'traffic-data', process.argv[3] || 'Larisha').catch((e) => { console.error(e); process.exit(1); });
}
module.exports = { summarize };
