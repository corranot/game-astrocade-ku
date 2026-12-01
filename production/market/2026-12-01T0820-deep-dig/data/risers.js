const fs=require('fs');const crypto=require('crypto');const now=Date.now()/1000;
const a=[...JSON.parse(fs.readFileSync('feed-US-40x3.json')),...JSON.parse(fs.readFileSync('feed-ID-40x3.json'))];
const by={};for(const x of a){(by[x.id]=by[x.id]||{...x,n:0}).n++}
const L=Object.values(by).map(x=>({...x,age:(now-x.fp)/86400})).filter(x=>x.age<7).map(x=>({...x,rate:x.plays/x.age})).sort((p,q)=>q.rate-p.rate).slice(0,25);
const G='guest-'+crypto.randomUUID();
(async()=>{const out=[];for(const x of L){const r=await fetch('https://astrocade-api-prod.com/v3/games?gameId='+x.id,{headers:{'x-guest-id':G,authorization:G,origin:'https://www.astrocade.com','x-app-platform':'web'}});const g=(await r.json()).game;
let size=null;try{const h=await fetch(g.playContextCdnUrl,{method:'HEAD'});size=+h.headers.get('content-length')}catch{}
out.push({id:x.id,title:g.title,user:g.username,plays:g.plays,age:+x.age.toFixed(2),perDay:Math.round(g.plays/x.age),feedCards:x.n,likesK:+(g.likeCount/g.plays*1000).toFixed(1),sharesK:+(g.shares/g.plays*1000).toFixed(1),comments:g.commentsCount,ownerPlays:g.ownerTotalPlays,followers:g.ownerFollowerCount,remix:g.isRemix,lb:g.hasLeaderboard,thumb:g.thumbnailUrl.split('.').pop(),updatedH:+((g.lastPublishedTimestamp-g.firstPublishedTimestamp)/3600).toFixed(1),ctxKB:size&&Math.round(size/1024),desc:g.description});
await new Promise(r=>setTimeout(r,300));}
fs.writeFileSync('risers.json',JSON.stringify(out,null,1));
for(const o of out) console.log([o.perDay,o.age,o.title.slice(0,34),o.user,o.followers,o.likesK,o.sharesK,'remix:'+o.remix,'lb:'+o.lb,o.thumb,'upd+'+o.updatedH+'h',o.ctxKB+'KB'].join(' | '));})();
