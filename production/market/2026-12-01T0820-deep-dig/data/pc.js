const {pg}=require('./meta.js');const crypto=require('crypto');const fs=require('fs');const sl=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{const out={};for(const lang of ['en','id']){out[lang]=[];for(let i=0;i<25;i++){const seed=Math.floor(Math.random()*2**31);const j=await pg('guest-'+crypto.randomUUID(),'top_picks',lang,lang=='id'?'ID':'US',seed);
out[lang].push((j.games||[]).map(g=>({id:g.gameId,t:g.title,u:g.username,p:g.plays,fp:g.firstPublishedTimestamp,lk:g.likeCount,sh:g.shares,rm:g.isRemix,d:(g.description||'').slice(0,80)})));await sl(500);}}
fs.writeFileSync('pc.json',JSON.stringify(out));})();
