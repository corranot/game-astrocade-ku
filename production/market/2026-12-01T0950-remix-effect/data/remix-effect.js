// Natural experiment: remixes first published inside the snapshot window (30 Nov 01:48 - 1 Dec 08:16 UTC).
// For each, the base game's play pace before vs after the remix appeared, against the same-interval change of all
// tracked games with similar plays (control). Also records whether base and remix are by the same creator.
const z=require('zlib'),fs=require('fs'),c=require('crypto');const sl=ms=>new Promise(r=>setTimeout(r,ms));
const S=fs.readdirSync('snaps').sort().map(f=>JSON.parse(z.gunzipSync(fs.readFileSync('snaps/'+f))));
const T=S.map(s=>s.t/1e3);
const rows=JSON.parse(z.gunzipSync(fs.readFileSync('rows-6-languages.json.gz')));const G={};for(const x of Object.values(rows))for(const v of Object.values(x))Object.assign(G,v.games);
const H=()=>{const g='guest-'+c.randomUUID();return {'x-guest-id':g,authorization:g,origin:'https://www.astrocade.com'}};
const get=id=>fetch('https://astrocade-api-prod.com/v3/games?gameId='+id,{headers:H()}).then(r=>r.json()).then(j=>j.game||j).catch(()=>null);
const pace=(id,a,b)=>{const x=S[a].g[id],y=S[b].g[id];return x&&y?(y[0]-x[0])/((T[b]-T[a])/86400):null};
// control: median ratio pace(after)/pace(before) of tracked games in a plays band
const ctrl=(a,b,c2,d,lo,hi)=>{const r=[];for(const id in S[a].g){const p=S[a].g[id][0];if(p<lo||p>hi)continue;const pb=pace(id,a,b),pa=pace(id,c2,d);if(pb>20&&pa!=null)r.push(pa/pb)}r.sort((x,y)=>x-y);return {n:r.length,med:r[r.length>>1]}};
(async()=>{const cand=Object.entries(G).filter(([i,g])=>g.rm&&g.c>T[0]+3600&&g.c<T[3]);const out=[];
for(const [id,g] of cand){const x=await get(id);await sl(300);if(!x||!x.baseGameId)continue;const b=await get(x.baseGameId);await sl(300);if(!b)continue;
// interval index: before = [0, k], after = [k+1.., 4] where k = last snapshot before remix publish
let k=0;while(k+1<T.length&&T[k+1]<=g.c)k++;if(k<1)continue; // need a before-interval
const pb=pace(b.gameId,0,k),pa=pace(b.gameId,Math.min(k+1,3),4);if(pb==null||pa==null||pb<20)continue;
const ct=ctrl(0,k,Math.min(k+1,3),4,b.plays*0.5,b.plays*2);
out.push({remix:x.title,ru:x.username,base:b.title,bu:b.username,self:b.ownerId===x.ownerId,basePlays:b.plays,remixPlays:x.plays,pub:new Date(g.c*1000).toISOString().slice(5,16),baseBefore:Math.round(pb),baseAfter:Math.round(pa),ratio:+(pa/pb).toFixed(2),ctrlRatio:+ct.med.toFixed(2),ctrlN:ct.n,rel:+((pa/pb)/ct.med).toFixed(2)});
console.log(JSON.stringify(out[out.length-1]))}
fs.writeFileSync('remix-effect.json',JSON.stringify(out,null,1));
const rel=out.map(o=>o.rel).sort((a,b)=>a-b);console.log('pairs',out.length,'median rel (base vs control, 1 = no effect)',rel[rel.length>>1],'self',out.filter(o=>o.self).length);
const rs=out.filter(o=>o.self).map(o=>o.rel).sort((a,b)=>a-b);console.log('self median rel',rs[rs.length>>1]);
const ro=out.filter(o=>!o.self).map(o=>o.rel).sort((a,b)=>a-b);console.log('other median rel',ro[ro.length>>1]);})();
