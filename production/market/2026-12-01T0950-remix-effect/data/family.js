// Remix family co-occurrence: do a base and its remix ever appear in the same served list (web rows, app rows, feed)?
const z=require('zlib'),fs=require('fs'),c=require('crypto');const sl=ms=>new Promise(r=>setTimeout(r,ms));
const rows=JSON.parse(z.gunzipSync(fs.readFileSync('rows-6-languages.json.gz')));const G={};for(const x of Object.values(rows))for(const v of Object.values(x))Object.assign(G,v.games);
const H=()=>{const g='guest-'+c.randomUUID();return {'x-guest-id':g,authorization:g,origin:'https://www.astrocade.com'}};
const get=id=>fetch('https://astrocade-api-prod.com/v3/games?gameId='+id,{headers:H()}).then(r=>r.json()).then(j=>j.game||j).catch(()=>null);
(async()=>{const t=Date.now()/1e3;
// all remixes in rows with >= 5K plays (families that matter)
const rm=Object.entries(G).filter(([i,g])=>g.rm&&g.p>=5000).sort((a,b)=>b[1].p-a[1].p).slice(0,250);const fam=[];
for(const [id,g] of rm){const x=await get(id);await sl(250);if(x&&x.baseGameId)fam.push({id,base:x.baseGameId,root:x.remixRootGameId,self:null,t:g.t,owner:x.ownerId})}
const ids=new Set(Object.keys(G));
const lists=[];for(const [cat,ls] of Object.entries(rows))for(const [l,v] of Object.entries(ls))lists.push(['web:'+cat+':'+l,v.ids]);
try{JSON.parse(z.gunzipSync(fs.readFileSync('app-rows.json.gz'))).forEach(o=>lists.push(['app:'+o.plat+':'+o.cat,o.ids]))}catch(e){}
for(const f of ['feed-US-25x3.json.gz','feed-ID-25x3.json.gz']){const a=JSON.parse(z.gunzipSync(fs.readFileSync(f)));const by={};a.forEach(x=>(by[x.s]=by[x.s]||[]).push(x.id));Object.values(by).forEach(v=>lists.push(['feed:'+f.slice(5,7),v]))}
for(const f of ['feed-android-US-15x3.json','feed-ios-US-10x3.json']){const a=require('./'+f);const by={};a.forEach(x=>(by[x.s]=by[x.s]||[]).push(x.id));Object.values(by).forEach(v=>lists.push(['appfeed',v]))}
let both=0,baseOnly=0,remixOnly=0,pairsSeenTogether=new Set(),checks=0;const ex=[];
for(const f of fam){for(const [name,l] of lists){const s=new Set(l);const hb=s.has(f.base),hr=s.has(f.id);if(hb&&hr){both++;pairsSeenTogether.add(f.id);if(ex.length<8)ex.push(name+' '+f.t)}else if(hb)baseOnly++;else if(hr)remixOnly++}}
const res={families:fam.length,lists:lists.length,listsWithBoth:both,listsBaseOnly:baseOnly,listsRemixOnly:remixOnly,pairsEverTogether:pairsSeenTogether.size,examples:ex};
console.log(JSON.stringify(res,null,1));fs.writeFileSync('family-cooccurrence.json',JSON.stringify({res,fam},null,1));})();
