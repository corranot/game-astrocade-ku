// App platforms (android/ios): which recsys arm each guest gets, page sizes, our games, sourcePool.
const {pg}=require('./meta.js');const c=require('crypto');const fs=require('fs');
const mine=new Set(fs.readFileSync('mine.txt','utf8').trim().split(/\s+/));const sl=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{const out=[];for(const plat of ['android','ios'])for(const lang of ['en','id'])for(let i=0;i<15;i++){const g='guest-'+c.randomUUID();
for(const cat of ['trending','recommended_for_you','top_picks','puzzle','cooking','farm','simulation','toys']){let ids=[],tok=0,meta=null,pools={};
for(let p=0;p<3;p++){const j=await pg(g,cat,lang,lang=='id'?'ID':'US',Math.floor(Math.random()*2**31),tok,{'x-app-platform':plat});const {games,...r}=j;meta=meta||r;(games||[]).forEach(x=>{ids.push(x.gameId);pools[x.sourcePool]=(pools[x.sourcePool]||0)+1});if(!j.hasMore)break;tok+=(games||[]).length;await sl(300)}
out.push({plat,lang,i,cat,exp:meta.expName,grp:meta.expGroup,n:ids.length,ids,pools,ours:ids.map((x,k)=>mine.has(x)?[x,k+1]:null).filter(Boolean)});await sl(300)}}
fs.writeFileSync('app-rows.json',JSON.stringify(out));
const s={};out.forEach(o=>{const k=o.plat+' '+o.exp+'/'+o.grp;s[k]=(s[k]||0)+1});console.log(s);
out.filter(o=>o.ours.length).forEach(o=>console.log(o.plat,o.lang,o.cat,o.exp,o.grp,JSON.stringify(o.ours)));})();
