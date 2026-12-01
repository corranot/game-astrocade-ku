// Our games' row placements per language, and diff vs 30 Nov.
const fs=require('fs');const zlib=require('zlib');
const now=JSON.parse(require('zlib').gunzipSync(require('fs').readFileSync(__dirname+'/rows-6-languages.json.gz')));const old=require('../../2026-11-30T1000-deep-dig/data/rows-6-languages-ids.json');
const mine=new Set(fs.readFileSync('mine.txt','utf8').trim().split(/\s+/));const pub=require('./ours-public.json');const T={};pub.forEach(g=>T[g.id]=g.t);
const place=(rows,getIds)=>{const r={};for(const [cat,langs] of Object.entries(rows))for(const [l,v] of Object.entries(langs)){const ids=getIds(v);ids.forEach((id,i)=>{if(mine.has(id)){(r[id]=r[id]||[]).push(`${cat}:${l}#${i+1}/${ids.length}`)}})}return r};
const pn=place(now,v=>v.ids),po=place(old,v=>Array.isArray(v)?v:(v.ids||[]));
const all=new Set([...Object.keys(pn),...Object.keys(po)]);
for(const id of all)console.log((T[id]||id).slice(0,26).padEnd(26),'| NOW',(pn[id]||[]).join(' '),'| 30Nov',(po[id]||[]).join(' '));
// catalogue size per language
const L=['en','id','es','ar','fr','pt'];const u={};L.forEach(l=>{u[l]=new Set();for(const c of Object.values(now))(c[l]?.ids||[]).forEach(x=>u[l].add(x))});
console.log('union',L.map(l=>l+':'+u[l].size+' notInEn:'+[...u[l]].filter(x=>!u.en.has(x)).length).join(' '));
