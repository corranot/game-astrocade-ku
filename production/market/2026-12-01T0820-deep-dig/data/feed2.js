const crypto=require('crypto');const fs=require('fs');
const [,,N='30',P='3',country='US',lang='en',entry='']=process.argv;
const sl=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{const out=[];for(let s=0;s<+N;s++){const G='guest-'+crypto.randomUUID();
const H={'x-guest-id':G,authorization:G,'client-device-language':lang,'user-country':country,'user-timezone':'UTC','user-day-n':'0','x-app-platform':process.env.PLAT||'web','content-type':'application/json',origin:'https://www.astrocade.com'};
let tok=null;const hist=[];for(let p=0;p<+P;p++){const u='https://astrocade-api-prod.com/v4/feed?filter=feed&pageSize=20'+(entry?'&entryGameId='+entry:'')+(tok?'&paginationToken='+encodeURIComponent(tok):'');
try{const r=await fetch(u,{method:'POST',headers:H,body:JSON.stringify({version:1,sentAt:Date.now(),history:hist})});const j=await r.json();
(j.games||[]).forEach((g,i)=>out.push({s,p,pos:p*20+i,id:g.gameId,t:g.title,u:g.username,o:g.ownerId,plays:g.plays,c:g.createdAt,fp:g.firstPublishedTimestamp,lu:g.lastPublishedTimestamp,likes:g.likeCount,sh:g.shares,alg:j.algorithm,src:g.source||g.recSource||g.reason||null,badge:g.cardBadges||null}));
tok=j.paginationToken;}catch(e){console.error(e.message)} await sl(400);}}
fs.writeFileSync(`feed-${process.env.PLAT||'web'}-${country}-${N}x${P}${entry?'-'+entry.slice(-4):''}.json`,JSON.stringify(out));console.log(out.length);})();
