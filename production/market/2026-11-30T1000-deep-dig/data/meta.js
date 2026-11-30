// per row: meta fields + first page sourcePool/badges, for a few languages
const crypto=require('crypto');const enc=o=>Buffer.from(JSON.stringify(o)).toString('base64');const fs=require('fs');
const sl=ms=>new Promise(r=>setTimeout(r,ms));
async function pg(g,cat,lang,country,seed,offset=0,extra={}){const tok={category:cat,offset,algorithm_metadata:{seed}};
const u=`https://astrocade-api-prod.com/v4/feed?filter=gallery&compactToken=1&categoryPageSize=50&category=${cat}&paginationToken=${encodeURIComponent(enc(tok))}`;
const r=await fetch(u,{method:'POST',body:JSON.stringify({version:1,sentAt:Date.now(),history:[]}),headers:{'x-guest-id':g,authorization:g,'client-device-language':lang,'user-country':country,'user-timezone':'UTC','user-day-n':'0','x-app-platform':'web','content-type':'application/json',origin:'https://www.astrocade.com',...extra}});return r.json();}
module.exports={pg};
if(require.main===module)(async()=>{const rows=process.argv.slice(2);const out={};
for(const c of rows){const g='guest-'+crypto.randomUUID();const j=await pg(g,c,'en','US',7);const {games,...rest}=j;
const sp={},bd={};(games||[]).forEach(x=>{sp[x.sourcePool]=(sp[x.sourcePool]||0)+1;if(x.cardBadges)bd[JSON.stringify(x.cardBadges)]=(bd[JSON.stringify(x.cardBadges)]||0)+1});
out[c]={...rest,n:(games||[]).length,sp,bd};console.log(c,JSON.stringify(out[c]).slice(0,400));await sl(500);}
fs.writeFileSync('meta.json',JSON.stringify(out,null,1));})();
