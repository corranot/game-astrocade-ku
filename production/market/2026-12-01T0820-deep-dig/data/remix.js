// For the top young remixes: who owns the base game (self-remix series vs remix of someone else's hit).
const fs=require('fs'),c=require('crypto');const sl=ms=>new Promise(r=>setTimeout(r,ms));
const now=JSON.parse(require('zlib').gunzipSync(require('fs').readFileSync(__dirname+'/rows-6-languages.json.gz')));const G={};for(const x of Object.values(now))for(const v of Object.values(x))Object.assign(G,v.games);
const t=Date.now()/1e3;const y=Object.entries(G).filter(([i,g])=>g.c&&(t-g.c)/86400<7&&(t-g.c)/86400>0.3).map(([id,g])=>({id,...g,ppd:g.p/((t-g.c)/86400)})).sort((a,b)=>b.ppd-a.ppd).slice(0,100).filter(g=>g.rm);
const H=()=>{const g='guest-'+c.randomUUID();return {'x-guest-id':g,authorization:g,origin:'https://www.astrocade.com'}};
const get=id=>fetch('https://astrocade-api-prod.com/v3/games?gameId='+id,{headers:H()}).then(r=>r.json()).then(j=>j.game||j);
(async()=>{const out=[];for(const g of y){const x=await get(g.id);await sl(300);let b=null;if(x.baseGameId){b=await get(x.baseGameId);await sl(300)}
const r={t:g.t,u:g.u,ppd:Math.round(g.ppd),base:b&&b.title,baseOwner:b&&b.username,basePlays:b&&b.plays,self:b&&b.ownerId===x.ownerId,root:x.remixRootGameId===x.baseGameId};out.push(r);console.log(JSON.stringify(r))}
fs.writeFileSync('remix-top.json',JSON.stringify(out));console.log('self',out.filter(r=>r.self).length,'of',out.length)})();
