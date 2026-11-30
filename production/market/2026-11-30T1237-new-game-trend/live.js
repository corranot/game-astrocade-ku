// Live check of young risers: re-reads each creator profile and compares plays with the traffic board.
// Usage: node live.js <board/games.json from origin/traffic-data>   (guest reads, one request per 0.7 s)
const crypto=require('crypto');const g=require(require('path').resolve(process.argv[2]));
const guest='guest-'+crypto.randomUUID();const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const young=g.filter(x=>x.ageDays<=10&&x.day).sort((a,b)=>b.day-a.day).slice(0,45);
const creators=[...new Set(young.map(x=>x.creator))];
(async()=>{const now={};for(const c of creators){await sleep(700);
 const r=await fetch(`https://astrocade-api-prod.com/v3/games?view=profile&pageSize=100&username=${encodeURIComponent(c)}`,{headers:{authorization:guest,'x-guest-id':guest,origin:'https://www.astrocade.com'}});
 if(!r.ok){console.error(c,r.status);continue}const j=await r.json();for(const x of j.games||[])now[x.gameId]=x;}
 const t=Date.now(),h=(t-Date.parse('2026-11-30T09:49:36Z'))/36e5;
 const out=young.map(x=>{const n=now[x.id];const p=n?(n.plays):null;return {t:x.title.slice(0,45),c:x.creator,age:x.ageDays,gainH:p?Math.round((p-x.plays)/h):null,sh:n?n.shares:null,lk:n?n.likeCount:null,old8h:Math.round(x.day/8),plays:p}}).sort((a,b)=>(b.gainH||0)-(a.gainH||0));
 console.log('hours',h.toFixed(2));for(const o of out)console.log(JSON.stringify(o));
 if(Object.values(now)[0])console.log(Object.keys(Object.values(now)[0]).join(','));})();
