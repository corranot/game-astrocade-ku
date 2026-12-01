const crypto=require('crypto');const fs=require('fs');const enc=o=>Buffer.from(JSON.stringify(o)).toString('base64');const dec=s=>JSON.parse(Buffer.from(s,'base64').toString());
const sl=ms=>new Promise(r=>setTimeout(r,ms));
async function row(cat,lang,country,seed){const g='guest-'+crypto.randomUUID();let tok={category:cat,offset:0,algorithm_metadata:{seed}},ids=[],games={};
for(let i=0;i<4;i++){const u=`https://astrocade-api-prod.com/v4/feed?filter=gallery&compactToken=1&categoryPageSize=50&category=${cat}&paginationToken=${encodeURIComponent(enc(tok))}`;
const r=await fetch(u,{method:'POST',body:JSON.stringify({version:1,sentAt:Date.now(),history:[]}),headers:{'x-guest-id':g,authorization:g,'client-device-language':lang,'user-country':country,'user-timezone':'UTC','user-day-n':'0','x-app-platform':'web','content-type':'application/json',origin:'https://www.astrocade.com'}});const j=await r.json();if(!j.games)break;
j.games.forEach(x=>{if(!games[x.gameId]){ids.push(x.gameId);games[x.gameId]={t:x.title,d:(x.description||'').slice(0,90),p:x.plays,u:x.username,o:x.ownerId,c:x.firstPublishedTimestamp,lu:x.lastUpdatedAt,lk:x.likeCount,sh:x.shares,rm:x.isRemix,lb:x.hasLeaderboard,rv:x.reviewStatus,otp:x.ownerTotalPlays}}});
if(!j.hasMore||!j.paginationToken)break;tok=dec(j.paginationToken);await sl(500);}
return {ids,games};}
module.exports={row};
if(require.main===module)(async()=>{const rows=process.argv[2].split(','),langs=process.argv[3].split(','),country=process.argv[4]||'US';const out={};
for(const c of rows){out[c]={};for(const l of langs){out[c][l]=await row(c,l,country,99);}
const en=new Set(out[c][langs[0]].ids);console.log(c,langs.map(l=>{const ids=out[c][l].ids;const ov=ids.filter(x=>en.has(x)).length;return `${l}:${ids.length}/ov${ov}`}).join(' '));}
fs.writeFileSync(process.argv[5]||'lang.json',JSON.stringify(out));})();
