// Public record of each of our games (guest), 1 req / 0.4 s
const crypto=require('crypto'),fs=require('fs');const sl=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{const ids=fs.readFileSync('mine.txt','utf8').trim().split(/\s+/);const G='guest-'+crypto.randomUUID();const out=[];
for(const id of ids){try{const r=await fetch('https://astrocade-api-prod.com/v3/games?gameId='+id,{headers:{'x-guest-id':G,authorization:G,origin:'https://www.astrocade.com'}});const j=await r.json();const x=j.game||j;
out.push({id,t:x.title,p:x.plays,lk:x.likeCount,sh:x.shares,cm:x.commentsCount,rmx:x.remixCount,fp:x.firstPublishedTimestamp,lp:x.lastPublishedTimestamp,lu:x.lastUpdatedAt,thumb:(x.thumbnailUrl||'').split('.').pop(),anim:!!x.animatedThumbnailUrl,rv:x.reviewStatus,ur:x.updatesReviewed,pub:x.isPublic,d:(x.description||'').slice(0,120)})}catch(e){out.push({id,err:e.message})}await sl(400)}
fs.writeFileSync('ours-public.json',JSON.stringify(out,null,0));console.log(out.length)})();
