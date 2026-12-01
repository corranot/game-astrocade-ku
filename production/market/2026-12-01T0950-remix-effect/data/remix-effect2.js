// Wider natural experiment: every game that first appears in a snapshot inside the window (not in the first one)
// with >= 300 plays by the last snapshot. Keep the remixes, then compare their base game's pace before vs after.
const z=require('zlib'),fs=require('fs'),c=require('crypto');const sl=ms=>new Promise(r=>setTimeout(r,ms));
const S=fs.readdirSync('snaps').sort().map(f=>JSON.parse(z.gunzipSync(fs.readFileSync('snaps/'+f))));const T=S.map(s=>s.t/1e3);
const H=()=>{const g='guest-'+c.randomUUID();return {'x-guest-id':g,authorization:g,origin:'https://www.astrocade.com'}};
const get=id=>fetch('https://astrocade-api-prod.com/v3/games?gameId='+id,{headers:H()}).then(r=>r.json()).then(j=>j.game||j).catch(()=>null);
const pace=(id,a,b)=>{const x=S[a].g[id],y=S[b].g[id];return x&&y&&T[b]>T[a]?(y[0]-x[0])/((T[b]-T[a])/86400):null};
const ctrl=(a,b,c2,d,lo,hi)=>{const r=[];for(const id in S[a].g){const p=S[a].g[id][0];if(p<lo||p>hi)continue;const pb=pace(id,a,b),pa=pace(id,c2,d);if(pb>20&&pa!=null)r.push(pa/pb)}r.sort((x,y)=>x-y);return r[r.length>>1]};
(async()=>{const last=S[4].g;const cand=Object.keys(last).filter(id=>!S[0].g[id]&&last[id][0]>=300).sort((a,b)=>last[b][0]-last[a][0]).slice(0,400);
console.log('candidates',cand.length);const out=[];let n=0;
for(const id of cand){const x=await get(id);await sl(200);n++;if(!x||!x.isRemix||!x.baseGameId||!x.firstPublishedTimestamp)continue;
const fp=x.firstPublishedTimestamp;if(fp<T[0]+1800||fp>T[3])continue;let k=0;while(k+1<T.length&&T[k+1]<=fp)k++;
const bid=x.baseGameId;if(!S[0].g[bid])continue;const pb=pace(bid,0,k),pa=pace(bid,Math.min(k+1,3),4);if(pb==null||pa==null||pb<20)continue;
const b=await get(bid);await sl(200);if(!b)continue;const cr=ctrl(0,k,Math.min(k+1,3),4,b.plays*0.5,b.plays*2);
const o={remix:x.title,base:b.title,self:b.ownerId===x.ownerId,basePlays:b.plays,remixPlays:x.plays,pub:new Date(fp*1000).toISOString().slice(5,16),baseBefore:Math.round(pb),baseAfter:Math.round(pa),ratio:+(pa/pb).toFixed(2),ctrl:+cr.toFixed(2),rel:+((pa/pb)/cr).toFixed(2)};out.push(o);console.log(JSON.stringify(o))}
const prev=fs.existsSync('remix-effect.json')?require('./remix-effect.json'):[];const all=[...prev,...out.filter(o=>!prev.find(p=>p.remix===o.remix))];
fs.writeFileSync('remix-effect.json',JSON.stringify(all,null,1));
const med=a=>{a=a.slice().sort((p,q)=>p-q);return a.length?a[a.length>>1]:null};
console.log('checked',n,'pairs',all.length,'median rel',med(all.map(o=>o.rel)),'self n',all.filter(o=>o.self).length,'self med',med(all.filter(o=>o.self).map(o=>o.rel)),'other med',med(all.filter(o=>!o.self).map(o=>o.rel)),'base>=10K/day-before n',all.filter(o=>o.baseBefore>=1000).length,'med',med(all.filter(o=>o.baseBefore>=1000).map(o=>o.rel)));})();
