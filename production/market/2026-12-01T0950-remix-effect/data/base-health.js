// Do base games with a recent remix (0-14 days) earn less than matched games without one?
// Base pace = plays/day over 30 Nov 01:48 - 1 Dec 08:16 (snapshots). Control = row games with plays in [0.5x, 2x]
// and age in [0.7x, 1.4x] of the base, excluding every known base and remix. rel = base pace / control median.
const z=require('zlib'),fs=require('fs'),c=require('crypto');const sl=ms=>new Promise(r=>setTimeout(r,ms));
const S=fs.readdirSync('snaps').sort().map(f=>JSON.parse(z.gunzipSync(fs.readFileSync('snaps/'+f))));const T=S.map(s=>s.t/1e3);
const rows=JSON.parse(z.gunzipSync(fs.readFileSync('rows-6-languages.json.gz')));const G={};for(const x of Object.values(rows))for(const v of Object.values(x))Object.assign(G,v.games);
const {fam}=require('./family-cooccurrence.json');const H=()=>{const g='guest-'+c.randomUUID();return {'x-guest-id':g,authorization:g,origin:'https://www.astrocade.com'}};
const get=id=>fetch('https://astrocade-api-prod.com/v3/games?gameId='+id,{headers:H()}).then(r=>r.json()).then(j=>j.game||j).catch(()=>null);
const pace=id=>{const x=S[0].g[id],y=S[4].g[id];return x&&y?(y[0]-x[0])/((T[4]-T[0])/86400):null};
const excl=new Set(fam.flatMap(f=>[f.id,f.base]));const now=T[4];
const pool=Object.entries(G).filter(([i,g])=>!excl.has(i)&&!g.rm&&g.c&&pace(i)!=null).map(([i,g])=>({p:g.p,age:(now-g.c)/86400,pace:pace(i)}));
(async()=>{const out=[];for(const f of fam){const r=G[f.id];if(!r||!r.c)continue;const rAge=(now-r.c)/86400;if(rAge>14)continue;const pb=pace(f.base);if(pb==null)continue;
const b=await get(f.base);await sl(250);if(!b||!b.firstPublishedTimestamp)continue;const age=(now-b.firstPublishedTimestamp)/86400;
const m=pool.filter(g=>g.p>=b.plays*0.5&&g.p<=b.plays*2&&g.age>=age*0.7&&g.age<=age*1.4).map(g=>g.pace).sort((x,y)=>x-y);if(m.length<5)continue;
const o={base:b.title,remix:r.t,self:b.ownerId===f.owner,basePlays:b.plays,baseAge:+age.toFixed(1),remixAge:+rAge.toFixed(1),remixPaceNow:Math.round(pace(f.id)||0),basePace:Math.round(pb),ctrlMed:Math.round(m[m.length>>1]),ctrlN:m.length,rel:+(pb/m[m.length>>1]).toFixed(2)};out.push(o);console.log(JSON.stringify(o))}
fs.writeFileSync('base-health.json',JSON.stringify(out,null,1));const med=a=>{a=a.slice().sort((p,q)=>p-q);return a.length?a[a.length>>1]:null};
const q=(a,p)=>{a=a.slice().sort((x,y)=>x-y);return a[Math.floor(p*(a.length-1))]};
for(const [n,s] of [['all',out],['self',out.filter(o=>o.self)],['other',out.filter(o=>!o.self)]])console.log(n,'n',s.length,'median rel',med(s.map(o=>o.rel)),'p25',q(s.map(o=>o.rel),.25),'p75',q(s.map(o=>o.rel),.75),'share rel>=1',(s.filter(o=>o.rel>=1).length/s.length).toFixed(2));})();
