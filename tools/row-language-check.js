#!/usr/bin/env node
// Row language check: crawls one home row as fresh guests with different device languages and countries, and
// prints where a game sits in each. Rows are filtered by the game's language (seen 30 Nov 2026: Reel & Hatch,
// Indonesian description, was in Farm for id devices only). Every device language gets its own rows (30 Nov deep dig),
// so it checks en, id, es, ar, fr and pt. Usage: node tools/row-language-check.js [row] [gameId]
const crypto=require('crypto');const enc=o=>Buffer.from(JSON.stringify(o)).toString('base64');const dec=s=>JSON.parse(Buffer.from(s,'base64').toString());
async function row(cat,lang,country,seed){const g='guest-'+crypto.randomUUID();let tok={category:cat,offset:0,algorithm_metadata:{seed}},ids=[];
for(let i=0;i<5;i++){const u=`https://astrocade-api-prod.com/v4/feed?filter=gallery&compactToken=1&categoryPageSize=50&category=${cat}&paginationToken=${encodeURIComponent(enc(tok))}`;
const r=await fetch(u,{method:'POST',body:JSON.stringify({version:1,sentAt:Date.now(),history:[]}),headers:{'x-guest-id':g,authorization:g,'client-device-language':lang,'user-country':country,'user-timezone':'Asia/Jakarta','user-day-n':'0','x-app-platform':'web','content-type':'application/json',origin:'https://www.astrocade.com'}});const j=await r.json();if(!j.games)break;ids.push(...j.games.map(x=>x.gameId));if(!j.hasMore||!j.paginationToken)break;tok=dec(j.paginationToken);await new Promise(r=>setTimeout(r,600));}
return ids;}
const CAT=process.argv[2]||'farm',GID=process.argv[3]||'01M6H8H0CNN2WGAA3VE9GEAFF9';
(async()=>{for(const [l,c] of [['en','US'],['en','ID'],['id','ID'],['es','US'],['ar','US'],['fr','US'],['pt','US']])for(const s of [1,777]){const ids=await row(CAT,l,c,s);console.log(l,c,'seed',s,'games',ids.length,'pos',ids.indexOf(GID));}})();
