// App + web cooking row study: android/ios/web x en/id, 5 fresh guests each, 2 pages. Writes rows.json.
const crypto=require('crypto'),fs=require('fs');const enc=o=>Buffer.from(JSON.stringify(o)).toString('base64');const dec=s=>JSON.parse(Buffer.from(s,'base64').toString());const sl=ms=>new Promise(r=>setTimeout(r,ms));
const OURS={'01M4B3C16EP0FEHXZXR0ANT07A':'Dum','01M33MSKFT36P0DA6D6Q4B57WT':'Martabak','01M7Y5W8MM2NWA5KPRQN4GNRC8':'IceCream'};
async function row(g,plat,lang){const h={'x-guest-id':g,authorization:g,'client-device-language':lang,'user-country':lang=='id'?'ID':'US','user-timezone':'UTC','user-day-n':'0','x-app-platform':plat,'content-type':'application/json',origin:'https://www.astrocade.com'};
let tok={category:'cooking',offset:0,algorithm_metadata:{seed:Math.floor(Math.random()*2**31)}},out=[],arm;
for(let p=0;p<2;p++){await sl(300);const u=`https://astrocade-api-prod.com/v4/feed?filter=gallery&compactToken=1&categoryPageSize=50&category=cooking&paginationToken=${encodeURIComponent(enc(tok))}`;
const j=await (await fetch(u,{method:'POST',headers:h,body:JSON.stringify({version:1,sentAt:Date.now(),history:[]})})).json();if(!j.games)break;arm=arm||[j.expName,j.expGroup].join('/');out.push(...j.games);if(!j.hasMore||!j.paginationToken)break;tok=dec(j.paginationToken)}return {arm,games:out}}
(async()=>{const res=[];for(const plat of ['android','ios','web'])for(const lang of ['en','id'])for(let i=0;i<5;i++){const r=await row('guest-'+crypto.randomUUID(),plat,lang);res.push({plat,lang,arm:r.arm,games:r.games.map((x,k)=>({pos:k+1,id:x.gameId,t:x.title,d:x.description,p:x.plays,c:x.firstPublishedTimestamp||x.createdAt,lu:x.lastPublishedTimestamp,r:x.isRemix,u:x.username,lk:x.likeCount,sh:x.shares,tags:x.tags,sp:x.sourcePool}))})}
fs.writeFileSync('rows.json',JSON.stringify(res));
for(const r of res){const ours=r.games.filter(g=>OURS[g.id]).map(g=>OURS[g.id]+'#'+g.pos);console.log(r.plat,r.lang,r.arm,'n',r.games.length,ours.join(' '))}})();
