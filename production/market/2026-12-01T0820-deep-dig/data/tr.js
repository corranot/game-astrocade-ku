const {pg}=require('./meta.js');const crypto=require('crypto');const fs=require('fs');const sl=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{const out={};for(const cat of ['trending','recommended_for_you'])for(const lang of ['en','id','es','ar']){const k=cat+':'+lang;out[k]=[];for(let i=0;i<12;i++){const j=await pg('guest-'+crypto.randomUUID(),cat,lang,'US',Math.floor(Math.random()*2**31));out[k].push((j.games||[]).map(g=>[g.gameId,g.title,g.plays,g.firstPublishedTimestamp,g.username]));await sl(350);}}
fs.writeFileSync('tr.json',JSON.stringify(out));
const mine=new Set(fs.readFileSync('mine.txt','utf8').split(/\s+/));
for(const [k,draws] of Object.entries(out)){const c={};draws.flat().forEach(g=>{c[g[1]]=(c[g[1]]||0)+1});const ours=draws.flat().filter(g=>mine.has(g[0])).map(g=>g[1]);
const age=draws.flat().map(g=>(Date.now()/1000-g[3])/86400).sort((a,b)=>a-b);
console.log(k,'distinct',Object.keys(c).length,'medAge',age[age.length>>1].toFixed(1),'ours',JSON.stringify([...new Set(ours)].map(t=>t+':'+ours.filter(x=>x==t).length)),'clone',c['Complete the Drawing']||0);}})();
