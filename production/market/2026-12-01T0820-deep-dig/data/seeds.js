// Presence of our games in key theme rows over several random seeds, per language.
const {row}=require('./lang.js');const fs=require('fs');
const mine=new Set(fs.readFileSync('mine.txt','utf8').trim().split(/\s+/));
(async()=>{const rows=['cooking','puzzle','farm','incremental','arcade','action','simulation','toys','creative','zen'],langs=['en','id','es'];const out={};
for(const c of rows)for(const l of langs){const k=c+':'+l;out[k]=[];for(let s=0;s<5;s++){const seed=Math.floor(Math.random()*2**31);const r=await row(c,l,'US',seed);out[k].push({seed,n:r.ids.length,ours:r.ids.map((id,i)=>mine.has(id)?[id,i+1,r.games[id].t]:null).filter(Boolean)})}
console.log(k,out[k].map(d=>d.ours.map(o=>o[2].slice(0,12)+'#'+o[1]).join(',')||'-').join(' | '))}
fs.writeFileSync('rows-seeds.json',JSON.stringify(out));})();
