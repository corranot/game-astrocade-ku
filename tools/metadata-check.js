#!/usr/bin/env node
// Metadata relevance gate (Larisha, 3 Dec 2026: "metadata wajib relevan supaya algonya mudah dikenali").
// Reads each public game's live title/description/leaderboard from the public profile API (guest, read-only) and
// private titles from a list_my_games dump. Changes nothing. Checks, each with its evidence label:
//  FAIL [SEEN CFG 1130303889 minecraft rubric; hidden_theme_rows ["minecraft","chess"]]: 'craft' / 'mine' /
//       'minecraft' in a title.
//  FAIL [SEEN ip drop, CFG 3478718458 / playbook §0.1]: a brand or franchise name in title or description.
//  FAIL [STUDIO RULE "Astrocade sees only the game"]: workflow words (AI, Claude, agent, prompt, repo, GitHub...).
//  FAIL [STUDIO RULE titles/descriptions in English]: description missing or not English.
//  WARN [SEEN toys definition, theme-taxonomy.json]: a leaderboard on a game described as a no-fail toy (mixed
//       signal: the leaderboard rules out Toys).
//  WARN [SEEN bigram drop; threshold UNKNOWN]: the title shares a two-word sequence with another of her titles.
//  WARN [SEEN knn_dedup "dedup-description"; threshold UNKNOWN, 0.5 is INFERRED]: description word-set
//       similarity >= 0.5 with another of her descriptions.
//  INFO [INFERRED]: whether the title's key nouns recur in the description (one consistent signal for the taxonomy LLM).
// Usage: node tools/metadata-check.js <my-games.json> [out.json]   (my-games.json: list_my_games result)
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const IP = /\b(minecraft|roblox|fortnite|pok[eé]mon|pikachu|mario|zelda|sonic|among us|squid game|disney|pixar|marvel|avengers|spider-?man|batman|lego|barbie|hello kitty|sanrio|peppa|paw patrol|bluey|frozen|elsa|harry potter|star wars|naruto|one piece|sesame|tetris|pac-?man|angry birds|subway surfers|candy crush|clash of clans|brawl stars|genshin|skibidi|huggy|poppy playtime|labubu|stumble guys|fall guys|geometry dash|flappy)\b/i;
const WORKFLOW = /\b(claude|anthropic|chatgpt|openai|\bai\b|agent|prompt|repo|github|codex|cursor|playwright|draft|thread|coordinator|pipeline)\b/i;
const STOP = new Set('a an the and or of to in on for with your you it its is are be by at from as this that my our we all every each one new 3d 2d game games play'.split(' '));
const words = (s) => (s || '').toLowerCase().replace(/[^a-z0-9#' ]+/g, ' ').split(/\s+/).filter((w) => w && !STOP.has(w));
const bigrams = (s) => { const w = words(s); return new Set(w.slice(1).map((x, i) => w[i] + ' ' + x)); };
const jac = (a, b) => { const A = new Set(words(a)), B = new Set(words(b)); let n = 0; for (const x of A) if (B.has(x)) n++; return A.size + B.size ? n / (A.size + B.size - n) : 0; };
const TOYISH = /\b(no (fail|losing|lose|score)|never a fail|sandbox|relax|chill|just play|free play)\b/i;

async function main() {
  const mine = JSON.parse(fs.readFileSync(process.argv[2], 'utf8')).games, out = process.argv[3];
  const g = 'guest-' + crypto.randomUUID();
  const r = await fetch('https://astrocade-api-prod.com/v3/games?view=profile&pageSize=100&username=Larisha', { headers: { authorization: g, 'x-guest-id': g, origin: 'https://www.astrocade.com' } });
  const pub = Object.fromEntries(((await r.json()).games || []).map((x) => [x.gameId, x]));
  const all = mine.map((m) => ({ id: m.game_id, title: (pub[m.game_id] || {}).title || m.title, desc: (pub[m.game_id] || {}).description || null, lb: (pub[m.game_id] || {}).hasLeaderboard, vis: m.visibility }));
  const rep = { source: 'GET astrocade-api-prod.com/v3/games?view=profile&username=Larisha (live) + list_my_games', at: new Date().toISOString(), games: [] };
  for (const x of all.filter((y) => !process.env.ONLY || process.env.ONLY.split(',').includes(y.id))) {
    const f = [], w = [], info = {}, text = x.title + ' ' + (x.desc || '');
    if (/\b(craft\w*|mine|mines|mining|minecraft)\b/i.test(x.title)) f.push('[SEEN CFG 1130303889] craft/mine word in title');
    const ip = text.match(IP); if (ip) f.push(`[SEEN ip drop] brand word "${ip[0]}"`);
    const wf = text.match(WORKFLOW); if (wf) f.push(`[STUDIO RULE] workflow word "${wf[0]}"`);
    if (x.desc == null) info.description = x.vis === 'private' ? 'NOT ASSESSED: a private draft description is not exposed (list_versions gives save notes only)' : 'missing';
    else { if (x.desc.trim().length < 40) f.push('[STUDIO RULE] description too short to say what the game is');
      const nonAscii = (x.desc.match(/[^\x00-\x7F]/g) || []).length; if (nonAscii > x.desc.length * 0.2) f.push('[STUDIO RULE] description not in English'); }
    if (x.lb && x.desc && TOYISH.test(x.desc)) w.push('[SEEN theme-taxonomy toys def.; effect INFERRED] mixed signal: described as a no-fail toy but has a leaderboard (a leaderboard rules out Toys)');
    const bg = bigrams(x.title); for (const o of all) if (o.id !== x.id) for (const b of bigrams(o.title)) if (bg.has(b)) w.push(`[SEEN bigram drop, threshold UNKNOWN] title shares "${b}" with "${o.title}"`);
    if (x.desc) for (const o of all) if (o.id !== x.id && o.desc) { const s = jac(x.desc, o.desc); if (s >= 0.5) w.push(`[SEEN knn_dedup, 0.5 INFERRED] description ${s.toFixed(2)} similar to "${o.title}"`); }
    if (x.desc) { const dw = new Set(words(x.desc)); const tn = words(x.title.split(':')[0]).filter((t) => t.length > 3); info.titleNounsInDescription = `${tn.filter((t) => dw.has(t)).length}/${tn.length}`; }
    rep.games.push({ id: x.id, title: x.title, visibility: x.vis, leaderboard: x.lb, verdict: f.length ? 'FAIL' : w.length ? 'WARN' : 'PASS', fails: f, warns: [...new Set(w)], info });
  }
  const s = JSON.stringify(rep, null, 1); if (out) fs.writeFileSync(out, s); console.log(s);
}
main();
