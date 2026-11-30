#!/usr/bin/env node
// Traffic board: turns the snapshots written by snapshot.js into the three small JSON files the private
// dashboard reads (games, creators, the owner's games by day). Pure arithmetic over the snapshots, no network.
// A window's gain = plays in the newest snapshot minus plays in the newest snapshot at least that long before it.
// While the history is shorter than a window, the oldest snapshot is the base and `hours` says how long it covers.
// Usage: node tools/traffic/build.js <dataDir> [owner]    -> writes <dataDir>/board/{games,creators,mine,info}.json
//        node tools/traffic/build.js --selftest
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const H = 3600e3, DAY = 24 * H;
const WINDOWS = { day: 1, week: 7, month: 30 };
const SLACK = 2 * H; // a snapshot up to 2 h late still counts as "a day before"
const TOP = 200;     // rows kept per window and sort

/** Newest snapshot at least `ms` older than the newest one; the oldest one if none is. */
function baseFor(snaps, ms) {
  const last = snaps[snaps.length - 1];
  let base = snaps[0];
  for (const s of snaps) if (s.t <= last.t - ms + SLACK) base = s;
  return base === last ? null : base;
}

/** Plays gained since `base`, or null when the game was unknown then (and not new since). */
function gain(id, last, base, meta) {
  if (!base) return null;
  const now = last.g[id] && last.g[id][0];
  if (now == null) return null;
  if (base.g[id]) return Math.max(0, now - base.g[id][0]);
  const pub = ((meta[id] && meta[id].c) || 0) * 1000;
  return pub > base.t ? now : null;
}

/** The multiplayer jam row's creator mix in one snapshot: the fullest probed row, its size and standardcombo's share. */
function mpSummary(snap) {
  const rows = Object.entries((snap.mp && snap.mp.rows) || {}).sort((a, b) => b[1].games - a[1].games);
  if (!rows.length) return { row: '', games: 0, standardcombo: 0, share: null, creators: 0, top: '' };
  const [row, r] = rows[0];
  const std = r.mix.standardcombo || 0;
  const top = Object.entries(r.mix).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([u, n]) => `${u} ${n}`).join(', ');
  return { row, games: r.games, standardcombo: std, share: r.games ? Math.round((100 * std) / r.games) : null, creators: Object.keys(r.mix).length, top };
}

function build(snaps, meta, owner) {
  snaps = snaps.slice().sort((a, b) => a.t - b.t);
  const last = snaps[snaps.length - 1];
  const bases = {}, windows = {};
  for (const [k, d] of Object.entries(WINDOWS)) {
    bases[k] = baseFor(snaps, d * DAY);
    windows[k] = bases[k] ? Math.round((last.t - bases[k].t) / H) : 0;
  }
  // UTC calendar days, as Astrocade counts them (00:00 UTC = 07:00 WIB): the first snapshot of each UTC day
  // (normally the 00:17 run) opens that day. "yday" = the last full UTC day, scaled to exactly 24 h.
  const anchors = [];
  for (const s of snaps) {
    const d = new Date(s.t).toISOString().slice(0, 10);
    if (!anchors.length || anchors[anchors.length - 1].d !== d) anchors.push({ d, s });
  }
  const yA = anchors.length > 1 ? anchors[anchors.length - 2] : null, yB = anchors.length > 1 ? anchors[anchors.length - 1] : null;
  const yScale = yA ? DAY / (yB.s.t - yA.s.t) : 0;
  const rows = Object.keys(last.g).map((id) => {
    const [plays, likes, comments, remixes] = last.g[id];
    const m = meta[id] || {};
    const ageDays = m.c ? Math.max(1, (last.t / 1000 - m.c) / 86400) : null;
    const r = { id, title: m.t || id, creator: m.u || '', type: m.r ? 'Remix' : 'Original', plays, likes, comments, remixes,
      perDay: ageDays ? Math.round(plays / ageDays) : null, ageDays: ageDays ? Math.round(ageDays) : null,
      mine: m.u === owner ? 1 : 0, url: 'https://www.astrocade.com/games/x/' + id };
    for (const k of Object.keys(WINDOWS)) r[k] = gain(id, last, bases[k], meta);
    const y = yA ? gain(id, yB.s, yA.s, meta) : null;
    r.yday = y == null ? null : Math.round(y * yScale);
    return r;
  });
  const pick = new Set(rows.filter((r) => r.mine).map((r) => r.id));
  for (const k of ['day', 'yday', 'week', 'month', 'plays', 'perDay']) {
    rows.filter((r) => r[k] != null).sort((a, b) => b[k] - a[k]).slice(0, TOP).forEach((r) => pick.add(r.id));
  }
  const games = rows.filter((r) => pick.has(r.id)).sort((a, b) => (b.day ?? b.perDay ?? 0) - (a.day ?? a.perDay ?? 0));

  const byC = {};
  for (const r of rows) {
    if (!r.creator) continue;
    const c = byC[r.creator] || (byC[r.creator] = { creator: r.creator, games: 0, plays: 0, day: null, yday: null, week: null, month: null, topGame: '', topPlays: -1 });
    c.games++;
    for (const k of [...Object.keys(WINDOWS), 'yday']) if (r[k] != null) c[k] = (c[k] || 0) + r[k];
    const score = r.day ?? r.plays;
    if (score > c.topPlays) { c.topPlays = score; c.topGame = r.title; }
  }
  for (const c of Object.values(byC)) {
    const s = last.c[c.creator];
    c.plays = s ? s[0] : 0;
    c.followers = s ? s[1] : 0;
    c.mine = c.creator === owner ? 1 : 0;
    delete c.topPlays;
  }
  const cPick = new Set([owner]);
  for (const k of ['day', 'yday', 'week', 'month', 'plays']) {
    Object.values(byC).filter((c) => c[k] != null).sort((a, b) => b[k] - a[k]).slice(0, TOP).forEach((c) => cPick.add(c.creator));
  }
  const creators = Object.values(byC).filter((c) => cPick.has(c.creator)).sort((a, b) => (b.day ?? b.plays) - (a.day ?? a.plays));

  // The owner's games by UTC day (same day boundaries as yday), the last 60 full days.
  const mineIds = rows.filter((r) => r.mine).map((r) => r.id);
  const mine = [];
  for (let i = Math.max(0, anchors.length - 61); i + 1 < anchors.length; i++) {
    const a = anchors[i].s, b = anchors[i + 1].s, scale = DAY / (b.t - a.t);
    for (const id of mineIds) {
      if (!b.g[id]) continue;
      const before = a.g[id] ? a.g[id][0] : 0;
      mine.push({ date: anchors[i].d, id, title: (meta[id] || {}).t || id, plays: Math.round(Math.max(0, b.g[id][0] - before) * scale) });
    }
  }
  const info = { updated: new Date(last.t).toISOString(), snapshots: snaps.length, first: new Date(snaps[0].t).toISOString(), hours: windows, owner, mp: mpSummary(last),
    yday: yA ? { date: yA.d, from: new Date(yA.s.t).toISOString(), to: new Date(yB.s.t).toISOString() } : null };
  return { games: { ...info, rows: games }, creators: { ...info, rows: creators }, mine: { ...info, rows: mine.slice(-60 * Math.max(1, mineIds.length)) } };
}

function load(dir) {
  const sd = path.join(dir, 'snapshots');
  const files = fs.readdirSync(sd).filter((f) => f.endsWith('.json.gz')).sort();
  return files.map((f) => JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(sd, f)))));
}

if (process.argv[2] === '--selftest') {
  const t0 = Date.UTC(2026, 10, 1);
  const s = (t, a, b) => ({ t, g: { a: [a, 0, 0, 0], ...(b != null ? { b: [b, 0, 0, 0] } : {}) }, c: { me: [a, 1] } });
  const meta = { a: { t: 'A', u: 'me', c: t0 / 1000 - 9e5 }, b: { t: 'B', u: 'me', c: (t0 + 30 * H) / 1000 } };
  const out = build([s(t0, 100), s(t0 + 25 * H, 160, 40), s(t0 + 49 * H, 200, 90)], meta, 'me');
  const a = out.games.rows.find((r) => r.id === 'a'), b = out.games.rows.find((r) => r.id === 'b');
  if (a.day !== 40 || b.day !== 50 || a.week !== 100 || b.week !== 90 || out.games.hours.day !== 24) throw new Error('window gains wrong ' + JSON.stringify([a, b, out.games.hours]));
  if (out.creators.rows[0].day !== 90) throw new Error('creator sum wrong');
  if (a.yday !== 40 || b.yday !== 50 || out.games.yday.date !== '2026-11-02') throw new Error('yday wrong ' + JSON.stringify([a.yday, b.yday, out.games.yday]));
  if (out.mine.rows.length !== 4 || out.mine.rows[0].plays !== Math.round(60 * 24 / 25)) throw new Error('mine wrong ' + JSON.stringify(out.mine.rows));
  if (build([s(t0, 1)], meta, 'me').games.rows[0].day !== null) throw new Error('single snapshot must give null');
  const mp = mpSummary({ mp: { rows: { a: { games: 0, mix: {} }, b: { games: 4, mix: { standardcombo: 3, x: 1 } } } } });
  if (mp.row !== 'b' || mp.share !== 75 || mp.creators !== 2 || mpSummary({}).share !== null) throw new Error('mp summary wrong ' + JSON.stringify(mp));
  console.log('selftest ok');
} else if (require.main === module) {
  const dir = process.argv[2] || 'traffic-data', owner = process.argv[3] || 'Larisha';
  const out = build(load(dir), JSON.parse(fs.readFileSync(path.join(dir, 'meta.json'), 'utf8')), owner);
  fs.mkdirSync(path.join(dir, 'board'), { recursive: true });
  // Plain row arrays, so the dashboard reads each file as rows with no loader; info.json is one row.
  for (const k of ['games', 'creators', 'mine']) fs.writeFileSync(path.join(dir, 'board', k + '.json'), JSON.stringify(out[k].rows));
  const i = out.games;
  fs.writeFileSync(path.join(dir, 'board', 'info.json'), JSON.stringify([{ updated: i.updated, first: i.first, snapshots: i.snapshots,
    dayHours: i.hours.day, weekHours: i.hours.week, monthHours: i.hours.month, owner: i.owner,
    ydayDate: i.yday ? i.yday.date : null, ydayFrom: i.yday ? i.yday.from : null, ydayTo: i.yday ? i.yday.to : null,
    mpRow: i.mp.row, mpGames: i.mp.games, mpStandardcombo: i.mp.standardcombo, mpShare: i.mp.share, mpCreators: i.mp.creators, mpTop: i.mp.top }]));
  console.log(`board: ${out.games.rows.length} games, ${out.creators.rows.length} creators, ${out.mine.rows.length} day rows; windows ${JSON.stringify(out.games.hours)} h`);
}
module.exports = { build, baseFor, gain, mpSummary };
